// modules/career/offer-compare/compute.js -- PURE. The job you have against up to three offers, on everything they pay:
// salary, bonus, a sign-on bonus, stock, the employer's retirement match and health-account money, other benefits, less
// the health premiums you pay; then after the household's tax (the job's pay swapped into the federal estimate, Social
// Security and Medicare, the state's rate), less commuting, per hour of your time, and over the years you compare.
import { compute as computeIncome } from "../../cashflow/income/compute.js";
import { careInputsWith } from "../../taxes/federal/compute.js";
import { taxView } from "../../taxes/federal/known.js";
import { FEDERAL } from "../../taxes/federal/data/federal.js";
import { compute as computeState } from "../../taxes/state/compute.js";
import { maximumEarnings } from "../../retirement/social-security/compute.js";
import { compute as computeEquity } from "../../investments/employer-stock/compute.js";
import { limitsFor } from "../../retirement/contributions/compute.js";
import { benefitsFor } from "../benefits/data/benefits.js";
import { federalTax, paramsFor } from "../../../core/math/tax.js";
import { addMonths } from "../../../core/math/dates.js";

export const MAX_OFFERS = 3;
/** Employee Social Security (to the wage base) and Medicare on pay (IRC 3101); health premiums paid through a cafeteria plan are free of both (IRC 125, 3121(a)(5)(G)). */
export const PAYROLL = { ss: 0.062, medicare: 0.0145, extraMedicare: 0.009 };
/**
 * Starting values a blank field falls back to (offers take the job now's). Days off: the private-industry average after a
 * year of service for workers who get paid time off, 11 paid vacation days (BLS National Compensation Survey, Employee
 * Benefits in the United States, March 2026) and 8 paid holidays (2025; BLS The Economics Daily, 10 Feb 2026); hours
 * and office days are plain examples, said so on the form.
 */
export const DEFAULTS = { years: 4, hoursWeek: 40, ptoDays: 19, officeDays: 5 };
/** Two jobs whose kept money a year (net over the years / years) is within this many dollars read "about the same". */
export const SAME_WITHIN = 250;
/** What an offer's blank boxes leave at nothing while the job now counts something for it (the verdict says so). */
export const LEFT_OUT = Object.freeze(["match", "stock", "hsa", "other"]);

const num = (v) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
const pos = (v) => Math.max(0, num(v) ?? 0);

/**
 * The employer's retirement money a year: typed as an amount, else match rate x what you put in up to the cap, where
 * the cap is the share of pay counted only up to the compensation limit (IRC 401(a)(17)) and what you can put in at
 * most the year's deferral limit (IRC 402(g)). You are assumed to put in at least the cap.
 */
export function matchFor(o, { compLimit = Infinity, deferralLimit = Infinity } = {}) {
  if (num(o.matchYearly) !== null) return pos(o.matchYearly);
  return pos(o.matchRate) * Math.min(pos(o.matchUpTo) * Math.min(pos(o.salary), compLimit), deferralLimit);
}
/** The time a job takes a year: weeks worked = 52 - days off / 5; hours at work and on the road. */
export function timeFor(o) {
  const weeks = Math.max(0, 52 - pos(o.ptoDays) / 5);
  const work = pos(o.hoursWeek) * weeks;
  const days = Math.min(7, pos(o.officeDays)) * weeks;
  return { weeks, work, commuteHours: days * 2 * pos(o.commuteMinutes) / 60, commuteCost: days * pos(o.commuteCost), commuteDays: days };
}

/**
 * One year of the household's tax with this job's `pay` (salary, bonus, stock, sign-on, less premiums paid before tax)
 * in it. Federal: the household's income tax on `otherWages` + pay (`federalTax` without its own 0.9% extra Medicare
 * tax, which it works on wages after 401(k) saving). Payroll: Social Security to the wage base, Medicare 1.45%, and
 * the household's 0.9% on Medicare wages (pay before 401(k) saving: `otherMedicare` + pay) above the filing status's
 * threshold (IRC 3101(b)(2)). State: the job's state rate on its pay. `careAt(pay)` (optional) gives the child and
 * dependent care credit's inputs with this person earning `pay` (federal careInputsWith, the child care account's one
 * rule): its cap and the account's exclusion are the lower earner's pay on a joint return, so a job for a spouse with none
 * can unlock both; the wages move by the account's own change (`wagesChange`), so the account is never taxed as pay twice.
 * The person's own child care account (`personId`'s election in it, up to a plan's limit) leaves the job's pay before Social
 * Security and Medicare, all of it (IRC 3121(a)(18)), and before the state's tax the part that stays out of income (what
 * the account keeps out of wages: excluded and lost) (care fourth pass: the job now kept 54,160 with Jo's 5,000 account,
 * not 54,680, the 382.50 of payroll tax and 137.50 of Ohio tax the account saves left out).
 */
export function taxYear(pay, { inputs, params, otherWages, otherMedicare = otherWages, wageBase, stateRate, careAt = null, personId = null, account = null }) {
  const wages = Math.max(0, pay);
  const care = inputs.care && typeof careAt === "function" ? careAt(wages) : inputs.care;
  const f = federalTax({ ...inputs, wages: Math.max(0, otherWages + wages + (Number(care?.wagesChange) || 0)), ...(care ? { care } : {}) }, params);
  // the account as the one rule has it at this pay (`care.account`), else the plan's (`account`: no care to count, so all of
  // it would be lost, which leaves the pay all the same)
  const own = personId !== null ? (care?.account ?? account)?.people?.find((x) => x.id === personId) ?? null : null;
  const payrollWages = Math.max(0, wages - Math.min(wages, own?.elected ?? 0));
  const stateWages = Math.max(0, wages - Math.min(wages, own?.off ?? 0));
  const th = params.additionalMedicareThreshold?.[inputs.filingStatus] ?? 200000;
  const extraMedicare = PAYROLL.extraMedicare * Math.max(0, otherMedicare + payrollWages - th);
  const payroll = Math.min(payrollWages, wageBase) * PAYROLL.ss + payrollWages * PAYROLL.medicare + extraMedicare;
  const state = stateWages * (stateRate || 0);
  // the account's money beyond the care it pays back (forfeited, Form 2441 line 14) leaves the pay and never comes back: not
  // a tax, but not kept either (Review 2026-11-06: the job kept 54,684 with Jo's 5,000 and no care; she keeps 49,684)
  const lost = Math.min(wages, Math.max(0, Number(own?.forfeited) || 0));
  return { federal: f.totalTax - f.additionalMedicare, payroll, extraMedicare, state, lost };
}

/**
 * compute(plan, { today }) -> {
 *   ready, person: { id, name }, years, hasJob, options: [job now, ...offers], each:
 *   { id, name, current, inputs, yearly: { salary, bonus, stock, match, hsa, other, premium, total }, signOn, moving,
 *     tax: { federal, payroll, state, total } (year one, with the sign-on), afterTax (year one, before the commute),
 *     steadyAfterTax (a year without the one-offs), time, perHour, overYears: { gross, afterTax, commute, net },
 *     stockYears, stockShare, ifStockHalves (net over the years with the share price halved), rows, rank, vsCurrent,
 *     perYear (net / years), vsCurrentYear (vsCurrent / years), ifStockHalvesYear, leftOut (LEFT_OUT keys an offer's blanks leave at nothing) },
 *   best (id), runnerUp (id), verdict: null (no offer) | { kind: "offer" | "now" | "same" | "noJob", best (the best offer's
 *   id), other ("current", the next offer's id, or null), byYear (best against other, a year; null with one offer and no job) },
 *   forfeit (unvested stock at the current employer, today's price), stateNow, notes
 * }
 */
export function compute(plan, params = {}) {
  const today = params.today ?? `${new Date().getFullYear()}-01-01`;
  const year = Number(today.slice(0, 4));
  const s = plan.whatIfs?.offers ?? {};
  const people = plan.household?.people ?? [];
  const adults = people.filter((p) => p.role !== "dependent");
  const inc = computeIncome(plan, { today });
  const jobOf = (id) => inc.active.filter((x) => x.personId === id && x.period !== "once");
  const withPay = adults.filter((p) => jobOf(p.id).some((x) => x.type === "salary"));
  const person = adults.find((p) => p.id === s.personId) ?? withPay.find((p) => p.role === "self") ?? withPay[0] ?? adults[0] ?? null;
  const pid = person?.id ?? "";
  const mine = person ? jobOf(pid) : inc.active.filter((x) => !x.personId);
  const planSalary = mine.filter((x) => x.type === "salary").reduce((t, x) => t + x.yearly, 0);
  const planBonus = mine.filter((x) => x.type === "bonus").reduce((t, x) => t + x.yearly, 0);
  const growth = mine.find((x) => x.type === "salary" && Number(x.growth) > 0)?.growth ?? num(plan.assumptions?.salaryGrowth) ?? 0.03;
  const years = Math.max(1, Math.min(10, Math.round(num(s.years) ?? DEFAULTS.years)));
  const inflation = num(plan.assumptions?.inflation) ?? 0.03;
  const notes = [];
  const cur = s.current ?? {};
  const hasJob = planSalary > 0 || pos(cur.salary) > 0;

  // the current employer's stock: what each grant vests in each 12-month stretch ahead at a price, and all still to vest
  const eq = plan.equity?.grants?.length && (!plan.equity.personId || plan.equity.personId === pid) ? computeEquity(plan, { today }) : null;
  const stockByYear = (factor) => {
    const out = Array.from({ length: years }, () => 0);
    if (!eq?.ready) return out;
    const price = eq.price * factor;
    for (const g of eq.grants) {
      const each = g.kind === "option" ? Math.max(0, price - (g.strike ?? 0)) : price;
      for (const e of g.schedule) for (let t = 0; t < years; t++) if (e.date > addMonths(today, 12 * t) && e.date <= addMonths(today, 12 * (t + 1))) out[t] += e.shares * each;
    }
    return out;
  };
  const forfeit = eq?.ready ? eq.grants.reduce((t, g) => t + g.unvested * (g.kind === "option" ? Math.max(0, eq.price - (g.strike ?? 0)) : eq.price), 0) : 0;
  const hasOptions = !!eq?.ready && eq.grants.some((g) => g.kind === "option");

  // the job now, from the plan where the plan knows it; without a job, nothing but what is typed
  const matchNow = (plan.retirement?.contributions ?? []).filter((c) => c.personId === pid).reduce((t, c) => t + (Number(c.employerMatch) || 0), 0);
  const hsaIsTheirs = person && (person.role === "self" || withPay.length <= 1);   // the plan's employer HSA money is one household figure
  const currentIn = {
    name: cur.name || (hasJob ? "Your job now" : "No job now"), salary: num(cur.salary) ?? planSalary, bonus: num(cur.bonus) ?? planBonus, signOn: 0,
    stockYearly: num(cur.stockYearly), matchRate: num(cur.matchRate), matchUpTo: num(cur.matchUpTo),
    matchYearly: num(cur.matchYearly) ?? (num(cur.matchRate) !== null ? null : hasJob ? matchNow : 0),
    hsaEmployer: num(cur.hsaEmployer) ?? (hasJob && hsaIsTheirs ? pos(plan.taxes?.hsa?.employer) : 0), premium: pos(cur.premium), otherYearly: pos(cur.otherYearly),
    ptoDays: num(cur.ptoDays) ?? DEFAULTS.ptoDays, hoursWeek: num(cur.hoursWeek) ?? (hasJob ? DEFAULTS.hoursWeek : 0),
    commuteMinutes: pos(cur.commuteMinutes), commuteCost: pos(cur.commuteCost), officeDays: num(cur.officeDays) ?? (hasJob ? DEFAULTS.officeDays : 0),
    raise: num(cur.raise) ?? growth, stateRate: num(cur.stateRate), movingCost: 0,
  };
  // an offer's blank days off, hours and raise are the job now's (or the examples, with no job now)
  const offersIn = (s.offers ?? []).slice(0, MAX_OFFERS).map((o, i) => ({
    id: o.id ?? `offer-${i}`, name: o.name || `Offer ${i + 1}`, salary: pos(o.salary), bonus: pos(o.bonus), signOn: pos(o.signOn),
    stockYearly: pos(o.stockYearly), matchRate: pos(o.matchRate), matchUpTo: pos(o.matchUpTo), matchYearly: num(o.matchYearly),
    hsaEmployer: pos(o.hsaEmployer), premium: pos(o.premium), otherYearly: pos(o.otherYearly),
    ptoDays: num(o.ptoDays) ?? currentIn.ptoDays, hoursWeek: num(o.hoursWeek) ?? (hasJob ? currentIn.hoursWeek : DEFAULTS.hoursWeek),
    commuteMinutes: pos(o.commuteMinutes), commuteCost: pos(o.commuteCost), officeDays: num(o.officeDays) ?? DEFAULTS.officeDays,
    raise: num(o.raise) ?? currentIn.raise, stateRate: num(o.stateRate), movingCost: pos(o.movingCost),
  }));
  if (!hasJob && !offersIn.length) return { ready: false, person: person ? { id: pid, name: person.name } : null, years, hasJob, options: [], notes };

  const tiPlan = taxView(plan, { today }, eq ? { without: "stock" } : {});   // the job's own stock pay is added below from the grants (stockAt), so it is not in the other income; the other adult's units stay in it (Review 2026-11-06)
  // the household's other income as the Federal estimate has it (taxView: known()): a business at its profit on its owner's
  // return, half its self-employment tax and its 20% deduction off (Review 2026-11-06: counted in full as ordinary income,
  // Bo's job now was 5,722 of federal tax, 5,500.37 on his own return), this year's withdrawals, rentals after costs (not the stock pay of the job being compared: that is the job's, from its grants)
  const ti0 = tiPlan;
  // filing separately, the job's pay is on this person's own return (IRS Pub. 501): the engine puts a change to the household's
  // wages on the return `separateTo` names (care fourth pass: Bo's job now was worked on Ana's return, 9,109.87, not 5,722)
  const own = ti0.inputs.separate?.find((x) => x.personId === pid) ?? null;
  const ti = own ? { ...ti0, inputs: { ...ti0.inputs, separateTo: pid } } : ti0;
  const st = computeState(plan, { today });
  const stateNow = st.rate ?? 0;
  if (st.rate === null) notes.push("Your state's income tax is not counted: set its rate on the State tax page, or type each job's state rate.");
  // the rest of the household's wages: the plan's wages (after everyone's pre-tax 401(k) saving, which stays as it is)
  // less this person's pay; and their Medicare wages (pay before 401(k) saving), for the 0.9% extra Medicare tax: the
  // other adults' child care accounts are out of them (3121(a)(18)); filing separately, this person's own other pay only,
  // against the separate return's own threshold (Form 8959)
  const otherWages = (Number(ti.inputs.wages) || 0) - planSalary - planBonus;
  const careEp = ti.care?.earnedPeople?.find((x) => x.id === pid) ?? null;
  const othersElected = (ti.care?.account?.people ?? []).filter((x) => x.id !== pid).reduce((t, x) => t + x.elected, 0);
  const otherMedicare = own ? 0 : inc.active.filter((x) => ["salary", "bonus"].includes(x.type) && x.taxable !== false && x.period !== "once").reduce((t, x) => t + x.yearly, 0) - planSalary - planBonus - othersElected + (eq ? 0 : Number(ti.known?.stock?.value) || 0);
  // each year compared uses its own tax tables (indexed past the last published year) and wage base
  const yearTax = Array.from({ length: years }, (_, t) => {
    const P = t === 0 ? ti.params : paramsFor(FEDERAL, year + t, { inflation });
    // the child care credit's earned-income cap with this person on each job's pay, not the plan's (careInputsWith)
    // the person's pay as the return has it before the child care account (the plan's, after pre-tax saving), moved by the
    // job's pay against the plan's
    const T = { inputs: ti.inputs, params: P, otherWages, otherMedicare, wageBase: maximumEarnings(year + t), personId: pid, account: ti.care?.account ?? null, careAt: (w) => careInputsWith(ti, { [pid]: { pay: Math.max(0, (careEp?.pay ?? 0) + w - planSalary - planBonus) } }) };
    const base = taxYear(0, { ...T, stateRate: 0 });
    return { T, base, baseTotal: base.federal + base.extraMedicare };
  });
  const lim = limitsFor(year).kinds["401k"].limit;
  const caps = { compLimit: benefitsFor(year).compLimit, deferralLimit: lim };

  const build = (o, current, factor = 1) => {
    const stateRate = o.stateRate ?? stateNow;
    const fromGrants = current && o.stockYearly === null;
    const grantYears = fromGrants ? stockByYear(factor) : null;
    const stockAt = (t) => (fromGrants ? grantYears[t] ?? 0 : factor * pos(o.stockYearly));
    const match = matchFor(o, caps);
    const yearly = { salary: o.salary, bonus: o.bonus, stock: stockAt(0), match, hsa: o.hsaEmployer, other: o.otherYearly, premium: o.premium };
    yearly.total = yearly.salary + yearly.bonus + yearly.stock + yearly.match + yearly.hsa + yearly.other - yearly.premium;
    const time = timeFor(o);
    // a year t (0 = the first): salary, bonus and match grow with the raise; the sign-on and the move land in year one
    const yearAt = (t, oneOffs = true) => {
      const g = Math.pow(1 + o.raise, t);
      const cash = (o.salary + o.bonus) * g, stock = stockAt(t), m = match * g;
      const signOn = oneOffs && t === 0 ? o.signOn : 0, moving = oneOffs && t === 0 ? o.movingCost : 0;
      const Y = yearTax[t];
      const tx = taxYear(cash + stock + signOn - o.premium, { ...Y.T, stateRate });
      const tax = tx.federal + tx.payroll + tx.state - Y.baseTotal;
      const gross = cash + stock + m + o.hsaEmployer + o.otherYearly - o.premium + signOn;
      return { gross, tax, tx, lost: tx.lost, afterTax: gross - tax - tx.lost - moving };
    };
    const rows = Array.from({ length: years }, (_, t) => yearAt(t));
    const y1 = rows[0], steady = yearAt(0, false);
    const hours = time.work + time.commuteHours;
    const overYears = { gross: rows.reduce((t, r) => t + r.gross, 0), afterTax: rows.reduce((t, r) => t + r.afterTax, 0), commute: time.commuteCost * years };
    overYears.net = overYears.afterTax - overYears.commute;
    const stockYears = Array.from({ length: years }, (_, t) => stockAt(t)).reduce((a, b) => a + b, 0);
    const b0 = yearTax[0].base;
    return {
      id: current ? "current" : o.id, name: o.name, current, inputs: { ...o, stateRate }, yearly, signOn: o.signOn, moving: o.movingCost,
      tax: { federal: y1.tx.federal - b0.federal, payroll: y1.tx.payroll - b0.extraMedicare, state: y1.tx.state, total: y1.tax }, lost: y1.lost, afterTax: y1.afterTax,
      steadyAfterTax: steady.afterTax, time, perHour: time.work > 0 ? (steady.afterTax - time.commuteCost) / hours : null,
      overYears, stockYears, stockShare: overYears.gross > 0 ? stockYears / overYears.gross : 0, rows,
    };
  };
  const options = [build(currentIn, true), ...offersIn.map((o) => build(o, false))];
  // if the stock halved: the same years at half the share price (options lose more than half: only the spread over the strike counts)
  options.forEach((o, i) => { o.ifStockHalves = build(i === 0 ? currentIn : offersIn[i - 1], i === 0, 0.5).overYears.net; });
  const ranked = [...options].sort((a, b) => b.overYears.net - a.overYears.net);
  ranked.forEach((o, i) => { o.rank = i + 1; o.vsCurrent = o.overYears.net - options[0].overYears.net; });
  // a year: the net over the years spread evenly over them, and each against the job now
  for (const o of options) { o.perYear = o.overYears.net / years; o.vsCurrentYear = o.vsCurrent / years; o.ifStockHalvesYear = o.ifStockHalves / years; o.leftOut = []; }
  const now = options[0];
  offersIn.forEach((o, i) => {
    const x = options[i + 1], blank = (k) => num((s.offers ?? [])[i]?.[k]) === null;
    const typedMatch = !blank("matchYearly") || !blank("matchRate") || !blank("matchUpTo");
    if (!typedMatch && now.yearly.match > 0.5) x.leftOut.push("match");
    if (blank("stockYearly") && now.stockYears > 0.5) x.leftOut.push("stock");
    if (blank("hsaEmployer") && now.yearly.hsa > 0.5) x.leftOut.push("hsa");
    if (blank("otherYearly") && now.yearly.other > 0.5) x.leftOut.push("other");
  });
  // the verdict: the best against the job now (or, with no job, against the next offer), "same" within SAME_WITHIN a year
  const top = ranked[0], next = ranked[1] ?? null;
  const [o1, o2 = null] = ranked.filter((o) => !o.current);
  const verdict = !offersIn.length ? null
    : !hasJob ? { kind: "noJob", best: o1.id, other: o2?.id ?? null, byYear: o2 ? (o1.overYears.net - o2.overYears.net) / years : null }
    : top.current ? { kind: (top.overYears.net - next.overYears.net) / years < SAME_WITHIN ? "same" : "now", best: next.id, other: "current", byYear: (top.overYears.net - next.overYears.net) / years }
    : { kind: top.vsCurrentYear < SAME_WITHIN ? "same" : "offer", best: top.id, other: "current", byYear: top.vsCurrentYear };
  if (hasOptions) notes.push("Stock options at your employer are counted at their value over the strike price as they vest, as if bought and taxed as wages then; incentive options are taxed differently (Equity compensation).");
  return { ready: true, person: person ? { id: pid, name: person.name } : null, years, hasJob, options, best: ranked[0].id, runnerUp: ranked[1]?.id ?? null, verdict, forfeit: offersIn.length ? forfeit : 0, stateNow, notes };
}
