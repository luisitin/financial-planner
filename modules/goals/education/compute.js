// modules/goals/education/compute.js -- PURE. College for each child: the kind of college, what four
// years would cost when they get there (prices rising faster than inflation), what is already set aside
// (the child's college goal, or 529 accounts), the monthly saving that covers the share you choose by the
// first bill, and how much today's saving would cover.
import { pmtToReach, fv, pmt } from "../../../core/math/finance.js";
import { compute as computeGoals } from "../goals/compute.js";
import { countedBalance } from "../../balance/net-worth/compute.js";
import { planReturn } from "../../insurance/term-vs-permanent/compute.js";
import { monthsBetween } from "../../../core/math/dates.js";
import { taxView } from "../../taxes/federal/known.js";
import { estimate } from "../../../core/estimate/engine.js";
import { compute as stateTaxOf } from "../../taxes/state/compute.js";

/** A year of college in 2025-26, published prices: tuition and fees plus room and board (College Board, Trends in College Pricing and Student Aid 2025). */
export const COSTS = {
  public: { label: "Public, in-state", yearly: 11950 + 13900 },
  private: { label: "Private nonprofit", yearly: 45000 + 15920 },
  custom: { label: "A cost I enter", yearly: null },
};
export const COST_YEAR = 2025;
/** Published prices have risen faster than prices in general: about 4% a year is a common planning figure. */
export const DEFAULT_GROWTH = 0.04;
export const DEFAULTS = { type: "public", share: 1, years: 4, startAge: 18 };
/** An education goal's name: college, university, school, tuition, education or 529 (Life insurance needs reads the same one). */
export const EDUCATION_GOAL = /college|university|school|tuition|education|529/i;
/** A text as whole words: lower case, anything but letters and digits a space, one space at each end. */
const wordsOf = (t) => ` ${String(t ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
/**
 * Whether a text names a person: their name as a whole word (or words), case-insensitive. "Ed's college" and "COLLEGE FOR
 * ED" name Ed; "Education fund" does not ("ed" inside "education"), nor does "University fund" name Ty.
 */
export const namesPerson = (text, name) => { const n = wordsOf(name).trim(); return n !== "" && wordsOf(text).includes(` ${n} `); };
/** A school year runs from its fall bill (August 15 of its first year) to its spring bill (January 15 of the next). */
export const BILLS = { fall: "08-15", spring: "01-15" };
/**
 * The American Opportunity tax credit (IRC 25A(b), (d), (i); IRS Publication 970, 2025, chapter 2, read 2026-11-06): up to
 * $2,500 a year for each student in the first four years of college, shrinking from $80,000 to $90,000 of modified AGI
 * ($160,000 to $180,000 on a joint return; the law's own figures, not indexed), none on a separate return.
 */
export const AOTC = { perStudent: 2500, years: 4, single: [80000, 90000], joint: [160000, 180000] };
/** The FAFSA for a school year must open by October 1 of the year before it (20 U.S.C. 1090(d)(4)(A), read 2026-11-06). */
export const FAFSA_OPENS = "10-01";
const label = (y) => `${y}-${String(y + 1).slice(2)}`;

/** A figure as this page shows it, to the $10: other pages quote it through this. */
export const shownAmount = (n) => Math.round(n / 10) * 10;

/**
 * compute(plan, { today }) -> {
 *   growth, returnRate, children: [{ id, name, age, startYear, type, typeLabel, yearlyNow, years, share, costs: [{ year, cost }], total (in the dollars of those years),
 *     totalToday (in today's money), atStart (what the four years cost, discounted to the first bill), goal, saved, monthly, monthsLeft,
 *     neededMonthly (to cover the share by the first bill), coveredShare (what today's saving covers),
 *     and once college has begun (round 8 item 18): left [{ year, label: "2026-27", cost }] (the school years still to pay: a
 *     year whose fall bill has come due has its spring half left, cost = half the year's and part: "spring", review D7;
 *     before, a year that had begun counted in full until its spring bill), stillToPay (their cost x share), nextBill
 *     ("YYYY-MM-DD": the spring bill of a year under way, else the next fall bill; null when none is left), nextYearCost
 *     (what is left of the first year x share: the next bill's amount), finished (no year left);
 *     fafsa? { year, label, opens, open } (the next school year still to begin, when its form opens within a year or is open) }],
 *   aotc? { status: "full"|"partial", students, perStudent, magi, range } (a child in the first four years of college this
 *     year or the next, and the household's income under the credit's limit; never on a separate return),
 *   generic? { id, name } (an education goal naming nobody in the household and no child's own, not reached: the page offers
 *     to make it a child's goal instead of adding a second one);
 *   each child also has previewed: true when its "A cost I enter" box is empty and our gray figure counts (absent with
 *   params.previews: null)
 * }
 * params.previews: left out, our own guess for an empty "A cost I enter" box (previewsOf: the figure the page shows in gray), so
 *   Your plan, Next best action and Life insurance needs count what this page shows (critic e9 F2: they counted $0 against the
 *   page's $175,747); null, none ($0, as before C9); { yearly? } a number (today's dollars), used as given
 */
export function compute(plan, params = {}) {
  const today = params.today ?? null;
  const year = today ? Number(String(today).slice(0, 4)) : COST_YEAR + 1;
  const s = plan.whatIfs?.college ?? {};
  const pv = params.previews === undefined ? { yearly: previewsOf(plan, { today }).yearly?.value ?? null } : params.previews && typeof params.previews === "object" ? params.previews : null;
  const growth = Number.isFinite(Number(s.growth)) && s.growth !== null && s.growth !== "" && s.growth !== undefined ? Number(s.growth) : DEFAULT_GROWTH;
  const inflation = Number(plan.assumptions?.inflation ?? 0.03);
  const returnRate = planReturn(plan);
  const kids = (plan.household?.people ?? []).filter((p) => p.role === "dependent" && p.birthDate);
  // everyone else in the household with a name, adults and dependents alike (with or without a birth date)
  const others = (plan.household?.people ?? []).filter((p) => p.name);
  const goals = computeGoals(plan, { today }).goals;
  const accounts529 = (plan.accounts ?? []).filter((a) => a.type === "529");
  const children = kids.map((k) => {
    const c = { ...DEFAULTS, ...(s[k.id] ?? {}) };
    const type = COSTS[c.type] ? c.type : "public";
    // "A cost I enter" with the box left empty: the page's gray figure (our guess, a public in-state year; previewsOf), counted by
    // every caller; with params.previews: null, 0, as before C9
    const typedYearly = c.yearly !== null && c.yearly !== undefined && c.yearly !== "" && Number.isFinite(Number(c.yearly));
    const previewed = type === "custom" && !typedYearly && typeof pv?.yearly === "number" && Number.isFinite(pv.yearly) && pv.yearly > 0;
    const yearlyNow = type === "custom" ? (previewed ? pv.yearly : Math.max(0, Number(c.yearly) || 0)) : COSTS[type].yearly * Math.pow(1 + growth, Math.max(0, year - COST_YEAR - 1));
    const birthYear = Number(k.birthDate.slice(0, 4));
    const startYear = birthYear + (Number(c.startAge) || 18);
    const years = Math.max(1, Math.round(Number(c.years) || 4));
    const share = Math.min(1, Math.max(0, Number(c.share ?? 1)));
    const costs = Array.from({ length: years }, (_, i) => ({ year: startYear + i, cost: yearlyNow * Math.pow(1 + growth, Math.max(0, startYear + i - year)) }));
    const total = costs.reduce((t, x) => t + x.cost, 0);
    const totalToday = costs.reduce((t, x) => t + x.cost / Math.pow(1 + inflation, Math.max(0, x.year - year)), 0);
    // what the bills are worth at the first one: later years discounted at the plan's return (money keeps growing meanwhile)
    const atStart = costs.reduce((t, x, i) => t + x.cost / Math.pow(1 + returnRate, i), 0);
    // set aside: the child's college goal, else the 529 accounts named for the child, else an equal share of them all
    // the child's name as a whole word ("Ed's college", never "Education fund" for Ed); with one child, the first education
    // goal that names nobody else in the household (an adult's "Jo's night school", or "Mia college" for a dependent with or
    // without a birth date, is never the child's)
    const namesOther = (g) => others.some((o) => o.id !== k.id && namesPerson(g.name, o.name));
    const goal = goals.find((g) => EDUCATION_GOAL.test(g.name ?? "") && namesPerson(g.name, k.name)) ?? (kids.length === 1 ? goals.find((g) => EDUCATION_GOAL.test(g.name ?? "") && !namesOther(g)) : null) ?? null;
    const named = accounts529.filter((a) => namesPerson(a.name, k.name));
    const saved = goal ? goal.funded : (named.length ? named : accounts529).reduce((t, a) => t + countedBalance(a), 0) / (named.length ? 1 : Math.max(1, kids.length));
    const monthly = goal ? Number(goal.monthly) || 0 : 0;
    const monthsLeft = today ? Math.max(0, monthsBetween(today, `${startYear}-08-15`)) : (startYear - year) * 12;
    const target = atStart * share;
    const r = returnRate / 12;
    const neededMonthly = monthsLeft > 0 ? Math.max(0, pmtToReach(r, monthsLeft, target, saved)) : null;
    const reach = fv(r, monthsLeft, monthly, saved);
    const started = monthsLeft <= 0;
    // once college has begun, what is left of it (round 8 item 18: the page said "0% covered" for children already in
    // college and its goal button wrote the first bill's date, 2023)
    const inCollege = {};
    if (started && today) {
      // a school year whose fall bill has come due has its spring half left (the two-bill model above: half of the year on each
      // bill; review D7, 2026-11-06: it counted in full, so the goal for the January bill asked for the whole year)
      // each school year at its own price (round 8 verify, 2026-11-06): `costs` prices a year already begun at this calendar
      // year's price, so on January 1 the spring half of a year under way rose by the growth rate ($12,925 in December, $13,442
      // on January 14 for the same January 15 bill); a published price grows by school year, so the year is priced as its own
      // (a typed price is the one typed, as before)
      const own = (x) => (type === "custom" ? x.cost : COSTS[type].yearly * Math.pow(1 + growth, Math.max(0, x.year - COST_YEAR - 1)));
      const left = costs.filter((x) => today < `${x.year + 1}-${BILLS.spring}`).map((x) => (today >= `${x.year}-${BILLS.fall}` ? { year: x.year, label: label(x.year), cost: own(x) / 2, part: "spring" } : { year: x.year, label: label(x.year), cost: own(x) }));
      const first = left[0] ?? null;
      Object.assign(inCollege, { left, stillToPay: left.reduce((t, x) => t + x.cost, 0) * share, nextYearCost: first ? first.cost * share : 0, finished: !left.length,
        nextBill: !first ? null : today >= `${first.year}-${BILLS.fall}` ? `${first.year + 1}-${BILLS.spring}` : `${first.year}-${BILLS.fall}` });
    }
    // the FAFSA for the next school year still to begin: said once its form is open, or opens within a year
    const nextStart = costs.find((x) => !today || `${x.year}-${BILLS.fall}` > today);
    let fafsa = null;
    if (today && nextStart) {
      const opens = `${nextStart.year - 1}-${FAFSA_OPENS}`;
      if (monthsBetween(today, opens) <= 12) fafsa = { year: nextStart.year, label: label(nextStart.year), opens, open: today >= opens };
    }
    return { id: k.id, name: k.name, age: year - birthYear, startYear, type, typeLabel: COSTS[type].label, yearlyNow, years, share, costs, total, totalToday, atStart, goal: goal ? { id: goal.id, name: goal.name } : null, saved, monthly, monthsLeft, neededMonthly, coveredShare: atStart > 0 ? Math.min(1, reach / atStart) : 1, started,
      ...inCollege, ...(fafsa ? { fafsa } : {}), ...(pv ? { previewed } : {}) };
  });
  // the American Opportunity credit: students in their first four years of college this school year or the next, and the
  // household's income (AGI, the Federal estimate's) under the limit; worked only then (the Federal estimate is not cheap)
  let aotc = null;
  const students = today ? children.filter((c) => [year - 1, year].some((y) => y >= c.startYear && y < c.startYear + Math.min(c.years, AOTC.years) && `${y + 1}-${BILLS.spring}` > today)).length : 0;
  const status = plan.household?.filingStatus ?? "single";
  if (students && status !== "married_separate") {
    let magi = null;
    try { magi = taxView(plan, { today }).result.agi; } catch { magi = null; }
    const range = status === "married_joint" ? AOTC.joint : AOTC.single;
    if (magi !== null && magi < range[1]) aotc = { status: magi <= range[0] ? "full" : "partial", students, perStudent: AOTC.perStudent, magi, range };
  }
  // an education goal that names nobody in the household and is no child's own ("Education", from Get started): with several
  // children it is none of theirs, so a per-child goal beside it would count college twice; the page offers to turn it into a
  // child's goal (review UX 1, 2026-11-06)
  // Only while every child has begun college (round 8 verify, 2026-11-06): with a child still to start, a goal naming nobody
  // may well be that child's ("College fund", $150,000 by 2036 for a 8-year-old), and the filled button turned it into the
  // older child's spring bill, $12,930 by January, with its saving
  const claimed = new Set(children.map((c) => c.goal?.id).filter(Boolean));
  const g0 = children.every((c) => c.started) ? goals.find((g) => EDUCATION_GOAL.test(g.name ?? "") && !claimed.has(g.id) && !others.some((o) => namesPerson(g.name, o.name)) && g.status !== "done") : null;
  return { growth, returnRate, inflation, children, costYear: COST_YEAR, ...(aotc ? { aotc } : {}), ...(kids.length && g0 ? { generic: { id: g0.id, name: g0.name } } : {}) };
}

/**
 * The Education page's own figure as a goal amount (Get started's question 7b leaves the Education goal's "How much" blank:
 * smart guesses C5, spec 7.F `goals/education:target`): for each child with a birth year whose college has not begun, what
 * "Make it a goal" on this page writes for them, four years at the kind, share and start age set here (public in-state by
 * default) in today's money, to the $1,000 (`round(totalToday x share / 1000) x 1000`); and their sum. compute() is unchanged.
 * -> { total, children: [{ id, name, value, startYear, typeLabel }] } | null (no child with a birth year still to start)
 */
export function educationTarget(plan, { today = null } = {}) {
  const kids = compute(plan, { today }).children.filter((c) => !c.started);
  if (!kids.length) return null;
  const children = kids.map((c) => ({ id: c.id, name: c.name, value: Math.round((c.totalToday * c.share) / 1000) * 1000, startYear: c.startYear, type: c.type, typeLabel: c.typeLabel }));
  return { total: children.reduce((t, c) => t + c.value, 0), children };
}

// ---------------------------------------------------------------- our guess for an empty "A cost I enter" box (smart guesses C9, K3)
/** When COSTS were read (College Board 2025-26 published prices, from reports citing them; README "Prices"). */
export const COSTS_READ = "2026-10-30";
/** A public in-state year today (2025-26 published price grown at the plan's college growth to this year), as the page counts "public". */
export function publicYearNow(plan, today) {
  const s = plan?.whatIfs?.college ?? {};
  const growth = Number.isFinite(Number(s.growth)) && s.growth !== null && s.growth !== "" && s.growth !== undefined ? Number(s.growth) : DEFAULT_GROWTH;
  const year = today ? Number(String(today).slice(0, 4)) : COST_YEAR + 1;
  return COSTS.public.yearly * Math.pow(1 + growth, Math.max(0, year - COST_YEAR - 1));
}
/**
 * Our guess for an empty "A cost I enter" box, worked out exactly as the shell's ctx.guess works it (core/estimate's estimate():
 * U.S. figures only, the same rounding to $50). PURE. -> { yearly?: Estimate }
 */
export function previewsOf(plan, { today = null } = {}) {
  try { const e = estimate(plan, "goals/education:yearly", { estimators, tables: {}, today }); return e && typeof e.value === "number" && Number.isFinite(e.value) ? { yearly: e } : {}; } catch { return {}; }
}
export const estimators = {
  "goals/education:yearly": {
    // the page's own published price (basis "yours": no population table; the same figure the page counts for "Public, in-state")
    tier: 4, order: 9, label: "A year of college, for a cost you enter", unit: "year", weight: "big", basis: "yours", reads: [],
    page: () => "#/goals/education",
    fn(plan, { today }) {
      const v = publicYearNow(plan, today);
      return v > 0 ? { value: v, sigma: null, measured: false, why: "a year at a public in-state college, at published prices", uses: {}, sharperWith: [], tables: [], dataAsOf: COSTS_READ } : null;
    },
  },
};

// ---------------------------------------------------------------- what-ifs one tap away (gap list, next 60, items 3 and 4)
// New functions only: compute() above is not changed by them, and the fields they read (whatIfs.college.stateDeduction,
// stateRate, loanRate, schoolYearly) are read nowhere else, so with nothing typed every page reads what it read before.
/** A figure the person typed, or null (empty, missing, not a number, or not a number or a string at all: a true, an array
 * or an object in hand-edited data is not a figure, though Number(true) is 1 and Number([5000]) is 5000). */
const typedOf = (v) => ((typeof v !== "number" && typeof v !== "string") || String(v).trim() === "" || !Number.isFinite(Number(v)) ? null : Number(v));
/** The children still to start college, with months of saving left (a child already in college has no saving years). */
const toStart = (d) => d.children.filter((c) => !c.started && c.monthsLeft > 0);
/** The example the state box's help line gives ("for example $5,000"): said in words only, never counted, never gray. */
export const STATE_EXAMPLE = 5000;

/**
 * Your state's tax break on 529 money put in (map U4). The person types how much a year their state lets them take off
 * their income for it (no state's own figure is claimed: README "Your state's tax break"); the rate is the one typed here,
 * else the State tax page's (`modules/taxes/state` compute, read only: a rate typed there, last year's share, the flat
 * rate, or 0 in a state with no income tax on pay), else asked for.
 * Each calendar year y from this one to the year before the last child still to start begins college (at least this one):
 *   put_y = 12 x the monthly going in for each child who has not started by y (their goal's monthly)
 *   counted_y = min(deduction, put_y); when nothing goes in now at all, the deduction itself ("assumed": if you put it in)
 *   yearly = counted_this year x rate; total = sum of counted_y x rate
 * -> null (no child still to start) | { case: "none" | "ask" | "rate" | "zero" | "full" | "capped" | "assumed", name, code,
 *   rate, rateFrom ("yours" | "typed" | "prior" | "flat" | "none" | null), page: { rate, method } (the State tax page's),
 *   deduction, put (this year's), counted, yearly, total, years, last: { name, startYear } }
 * params.d: this page's compute() (worked out again when absent); params.stateTax: the State tax page's answer (tests).
 */
export function stateBreak(plan, { today = null, d = null, stateTax } = {}) {
  const dd = d ?? compute(plan, { today });
  const kids = toStart(dd);
  if (!kids.length) return null;
  const s = plan.whatIfs?.college ?? {};
  let st = stateTax;
  if (st === undefined) { try { st = stateTaxOf(plan, { today }); } catch { st = null; } }
  const page = { rate: Number.isFinite(st?.rate) ? st.rate : null, method: st?.method ?? "unknown" };
  const year = today ? Number(String(today).slice(0, 4)) : COST_YEAR + 1;
  const deduction = typedOf(s.stateDeduction) === null ? null : Math.max(0, typedOf(s.stateDeduction));
  const mine = typedOf(s.stateRate);
  const rate = mine !== null ? Math.max(0, mine) : page.rate;
  const rateFrom = mine !== null ? "yours" : page.rate !== null ? page.method : null;
  const last = kids.reduce((a, c) => (c.startYear > a.startYear ? c : a));
  const years = Math.max(1, last.startYear - year);
  const putIn = (y) => kids.filter((c) => y === year || y < c.startYear).reduce((t, c) => t + 12 * (Number(c.monthly) || 0), 0);
  const put = putIn(year);
  const base = { name: st?.name ?? "", code: st?.code ?? "", rate, rateFrom, page, deduction, put, years, last: { name: last.name, startYear: last.startYear } };
  const kase = rateFrom === "none" && rate === 0 ? "none" : deduction === null ? "ask" : rate === null ? "rate" : deduction === 0 || rate === 0 ? "zero" : put <= 0 ? "assumed" : put < deduction ? "capped" : "full";
  if (["none", "ask", "rate", "zero"].includes(kase)) return { case: kase, ...base, counted: null, yearly: null, total: null };
  const countedIn = (y) => (put <= 0 ? deduction : Math.min(deduction, putIn(y)));
  let total = 0;
  for (let y = year; y < year + years; y++) total += countedIn(y) * rate;
  return { case: kase, ...base, counted: countedIn(year), yearly: countedIn(year) * rate, total };
}

/** Save or borrow: the loan rate counted when the box is empty, an example only (no rate is quoted: README "Save or borrow"). */
export const LOAN = { example: 0.06, years: 10 };
/** What 1 a month for n months, paid at each month's end, is worth a month before the first (n when the rate is 0). */
const annuity = (r, n) => (n <= 0 ? 0 : r === 0 ? n : (1 - Math.pow(1 + r, -n)) / r);

/**
 * Save or borrow (map U5): for each child still to start college, the page's college cost (each school year's bill x the
 * share), paid two ways. Information to compare, not advice.
 *   Save: the monthly that covers it by the first bill (the page's own neededMonthly), from now: saveTotal = it x months left.
 *   Borrow: what goes in now keeps going in (the goal's monthly), and what the 529 cannot pay at each fall bill is borrowed:
 *     pot_0 = fv(R / 12, months left, monthly, set aside); pot_i = (pot_(i-1) - paid_(i-1)) x (1 + R) for each later school
 *     year (as atStart discounts it); paid_i = min(pot_i, bill_i); borrowed_i = bill_i - paid_i
 *     owed = sum of borrowed_i x (1 + L / 12)^(12 x (years - i)) (interest from each fall bill to the August after the last
 *     school year, when payments start); payment = pmt(L / 12, 120, owed)
 *     borrowTotal = monthly x months left + payment x 120
 *   diff = borrowTotal - saveTotal; case "covered" (nothing to borrow), "same" (within 1% of the larger), "more" or "less".
 *   Those totals add dollars as they are paid, and borrowing pays later (critic q4 M1: at a loan rate equal to the plan's
 *   return, borrowing always "costs more" in all, though both ways are worth the same). So each is also valued today,
 *   every payment discounted at the plan's return, month by month (r = R / 12), to now:
 *     pvSave = saveMonthly x a(r, months left)
 *     pvBorrow = putMonthly x a(r, months left) + payment x a(r, 120) / (1 + r)^(months left + 12 x years)
 *     where a(r, n) = (1 - (1 + r)^-n) / r (n when r = 0): payments at the end of each month, the loan's first a month
 *     after the August after the last school year; pvDiff = pvBorrow - pvSave
 *   valued: null when covered or when R <= 0 (nothing earned meanwhile: the totals already say it), else "same" (within 1%
 *   of the larger), "more" or "less".
 * R = the plan's return (the page's returnRate); L = the loan rate typed (`whatIfs.college.loanRate`), else LOAN.example.
 * -> null (no child still to start) | { loanRate, example, termYears, returnRate, children: [{ id, name, startYear, years,
 *   monthsLeft, saved, saveMonthly, saveTotal, putMonthly, putTotal, borrowed, owed, payment, borrowTotal, diff, case,
 *   pvSave, pvBorrow, pvDiff, valued }] }
 */
export function saveOrBorrow(plan, { today = null, d = null, loanRate } = {}) {
  const dd = d ?? compute(plan, { today });
  const kids = toStart(dd);
  if (!kids.length) return null;
  const t = typedOf(loanRate !== undefined ? loanRate : plan.whatIfs?.college?.loanRate);
  const L = t === null ? LOAN.example : Math.max(0, t);
  const R = dd.returnRate, r = R / 12, l = L / 12, n = LOAN.years * 12;
  const children = kids.map((c) => {
    const saveMonthly = Math.max(0, c.neededMonthly ?? 0);
    const saveTotal = saveMonthly * c.monthsLeft;
    const putMonthly = Math.max(0, Number(c.monthly) || 0);
    let pot = fv(r, c.monthsLeft, putMonthly, c.saved), borrowed = 0, owed = 0;
    c.costs.forEach((x, i) => {
      if (i) pot *= 1 + R;
      const bill = x.cost * c.share, paid = Math.max(0, Math.min(pot, bill));
      pot -= paid; borrowed += bill - paid; owed += (bill - paid) * Math.pow(1 + l, 12 * (c.years - i));
    });
    const payment = owed > 0.005 ? pmt(l, n, owed) : 0;
    const putTotal = putMonthly * c.monthsLeft, borrowTotal = putTotal + payment * n, diff = borrowTotal - saveTotal;
    const kase = borrowed < 0.5 ? "covered" : Math.abs(diff) < 0.01 * Math.max(saveTotal, borrowTotal) ? "same" : diff > 0 ? "more" : "less";
    // valued today, at the plan's own return (what money set aside would earn meanwhile)
    const pvSave = annuity(r, c.monthsLeft) * saveMonthly;
    const pvBorrow = annuity(r, c.monthsLeft) * putMonthly + annuity(r, n) * payment * Math.pow(1 + r, -(c.monthsLeft + 12 * c.years));
    const pvDiff = pvBorrow - pvSave;
    const valued = kase === "covered" || !(R > 0) ? null : Math.abs(pvDiff) < 0.01 * Math.max(pvSave, pvBorrow) ? "same" : pvDiff > 0 ? "more" : "less";
    return { id: c.id, name: c.name, startYear: c.startYear, years: c.years, monthsLeft: c.monthsLeft, saved: c.saved, saveMonthly, saveTotal, putMonthly, putTotal, borrowed, owed, payment, borrowTotal, diff, case: kase, pvSave, pvBorrow, pvDiff, valued };
  });
  return { loanRate: L, example: t === null, termYears: LOAN.years, returnRate: R, children };
}

/**
 * 529 money for school before college (map U6): up to $20,000 a year for each child from 2026, $10,000 before; tuition,
 * curriculum, books, tutoring and more, kindergarten to grade 12, at a public, private or religious school. IRS Topic no.
 * 313, Qualified tuition programs (QTPs), https://www.irs.gov/taxtopics/tc313 (page updated 2026-11-09, read 2026-11-15):
 * "limited up to a total amount of $20,000 per year ($10,000 limit before Dec. 31, 2025) from all of the designated
 * beneficiary's QTPs". Kindergarten to grade 12 is 13 school years (`grades`).
 */
export const SCHOOL = { limit: 20000, before: 10000, from: 2026, grades: 13, read: "2026-11-15", source: "https://www.irs.gov/taxtopics/tc313" };

/**
 * School before college: what paying A a year of a child's school from the 529 leaves for college (map U6).
 *   the school years: y from max(first, startYear - 13) to startYear - 1, where first is this year's school year while its
 *     fall bill (August 15) is still ahead, else next year's
 *   A = min(the amount picked, SCHOOL.limit) (`yearly`); each school year y pays A_y = min(the amount picked, the limit of
 *     its tax year y: SCHOOL.limit from SCHOOL.from, SCHOOL.before earlier; critic q4 M4, reached only with a date before
 *     2026); lost = sum over those years of A_y x (1 + R / 12)^(12 x (startYear - y)) (each payment, August 15 of its year,
 *     and what it would have grown to by the first college bill, at the plan's return R)
 *   newMonthly = pmtToReach(R / 12, months left, atStart x share + lost, set aside): the monthly that still covers college
 *   empty: nothing set aside for the child and nothing going in (the 529 holds nothing to pay school from yet: the row
 *     says how much to put in for both, not how much less college gets; critic q4 P6)
 * The amount is `whatIfs.college.schoolYearly` (null: not picked; 0: "None"), for each child.
 * -> null (no child still to start with a school year before college) | { limit, before, from, yearly, picked, capped,
 *   returnRate, case: "ask" | "none" | "one" | "several", children: [{ id, name, startYear, first, last, firstLabel,
 *   lastLabel, years, lost, neededMonthly, newMonthly, saved, putMonthly, empty }] }
 */
export function schoolFirst(plan, { today = null, d = null, yearly } = {}) {
  const dd = d ?? compute(plan, { today });
  const year = today ? Number(String(today).slice(0, 4)) : COST_YEAR + 1;
  const first = today && String(today).slice(5, 10) >= BILLS.fall ? year + 1 : year;
  const kids = toStart(dd).map((c) => ({ c, from: Math.max(first, c.startYear - SCHOOL.grades) })).filter((k) => k.c.startYear > k.from);
  if (!kids.length) return null;
  const picked = typedOf(yearly !== undefined ? yearly : plan.whatIfs?.college?.schoolYearly);
  const A = picked === null ? null : Math.min(SCHOOL.limit, Math.max(0, picked));
  const R = dd.returnRate, r = R / 12;
  const children = kids.map(({ c, from }) => {
    const years = c.startYear - from;
    let lost = 0;
    if (A) for (let y = from; y < c.startYear; y++) lost += Math.min(A, y >= SCHOOL.from ? SCHOOL.limit : SCHOOL.before) * Math.pow(1 + r, 12 * (c.startYear - y));
    const neededMonthly = Math.max(0, c.neededMonthly ?? 0);
    const putMonthly = Math.max(0, Number(c.monthly) || 0), saved = Math.max(0, Number(c.saved) || 0);
    return { id: c.id, name: c.name, startYear: c.startYear, first: from, last: c.startYear - 1, firstLabel: label(from), lastLabel: label(c.startYear - 1), years, lost, neededMonthly,
      newMonthly: A ? Math.max(0, pmtToReach(r, c.monthsLeft, c.atStart * c.share + lost, c.saved)) : neededMonthly, saved, putMonthly, empty: saved < 0.5 && putMonthly < 0.005 };
  });
  return { limit: SCHOOL.limit, before: SCHOOL.before, from: SCHOOL.from, yearly: A, picked, capped: picked !== null && picked > SCHOOL.limit, returnRate: R,
    case: A === null ? "ask" : A === 0 ? "none" : children.length === 1 ? "one" : "several", children };
}

// ---------------------------------------------------------------- the first card's answer (uy-y2, p5-education-first-view)
/**
 * coverAnswer(d) -> what the first card says, from compute()'s own children (nothing new is worked out; compute() is unchanged):
 *   { case, names, monthly, putIn, covered, share, total, years, child }
 *   case  "none" (no child), "one" / "several" (children still to start, not yet covered), "covered" (what goes in each month
 *         already covers them: putIn >= monthly - 0.5), "college" (only children in college: the first one's next bill),
 *         "done" (every child's college is behind them)
 *   monthly  sum of neededMonthly over the children still to start (neededMonthly not null); putIn  sum of their monthly;
 *   covered  that one child's coveredShare (null for several); share  that one child's share (null for several);
 *   total  sum of their total (four years, in the dollars of those years); child  the child the "college" case is about.
 */
export function coverAnswer(d) {
  const kids = d?.children ?? [];
  if (!kids.length) return { case: "none", names: [], monthly: 0, putIn: 0, covered: null, share: null, total: 0, years: null, child: null };
  const toStart = kids.filter((c) => !c.started && c.neededMonthly !== null && c.neededMonthly !== undefined);
  if (toStart.length) {
    const one = toStart.length === 1 ? toStart[0] : null;
    const monthly = toStart.reduce((t, c) => t + c.neededMonthly, 0);
    const putIn = toStart.reduce((t, c) => t + (Number(c.monthly) || 0), 0);
    return { case: putIn >= monthly - 0.5 ? "covered" : one ? "one" : "several", names: toStart.map((c) => c.name), monthly, putIn,
      covered: one ? one.coveredShare : null, share: one ? one.share : null, total: toStart.reduce((t, c) => t + (Number(c.total) || 0), 0), years: one ? one.years : null, child: null };
  }
  const inCollege = kids.find((c) => c.started && c.left && !c.finished);
  if (inCollege) return { case: "college", names: [inCollege.name], monthly: 0, putIn: 0, covered: null, share: null, total: 0, years: null, child: inCollege };
  return { case: "done", names: kids.map((c) => c.name), monthly: 0, putIn: 0, covered: null, share: null, total: 0, years: null, child: null };
}

const YEAR_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
const monthYearOf = (iso) => { const m = /^(\d{4})-(\d{2})/.exec(String(iso ?? "")); return m ? `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][Number(m[2]) - 1]} ${m[1]}` : String(iso ?? ""); };

/**
 * coverWords(a, money, pct, monthYear?) -> { title, lede } for the first card, one written out for each coverAnswer case.
 * A lede never says "$0": with nothing going in it says so in words. Pure (money and pct are the page's formatters).
 */
export function coverWords(a, money, pct, monthYear = monthYearOf) {
  const name = a.names[0];
  const years = a.years ? `${YEAR_WORDS[a.years] ?? a.years} year${a.years === 1 ? "" : "s"}` : "four years";
  const nothing = a.putIn < 0.5;
  switch (a.case) {
    case "one": {
      const part = a.share !== null && a.share < 1 ? pct(a.share) : "all";
      const lede = nothing
        ? `Nothing goes in each month yet.${a.covered >= 0.01 ? ` What is set aside covers about ${pct(a.covered)} of the ${money(a.total)} ${years} would cost.` : ""}`
        : `Today ${money(a.putIn)} a month goes in: with what is set aside, that covers about ${pct(a.covered)} of the ${money(a.total)} ${years} would cost.`;
      return { title: `To pay for ${part} of ${name}'s college, put in about ${money(a.monthly)} a month`, lede };
    }
    case "several":
      return { title: `To pay for your children's college, put in about ${money(a.monthly)} a month in all`, lede: nothing ? "Nothing goes in each month yet." : `Today ${money(a.putIn)} a month goes in.` };
    case "covered": {
      const who = a.names.length === 1 ? `${name}'s college is` : "Your children's college is";
      const of = a.share !== null && a.share < 1 ? `${pct(a.share)} of the ${money(a.total)}` : `the ${money(a.total)}`;
      return { title: `${who} on track`, lede: nothing ? `What is set aside already covers ${of} it would cost.` : `${money(a.putIn)} a month covers ${of} it would cost.` };
    }
    case "college": {
      const c = a.child;
      return { title: `${c.name}: about ${money(c.stillToPay)} still to pay`, lede: `The next bill, about ${money(c.nextYearCost)}, is due by ${monthYear(c.nextBill)}.` };
    }
    case "done": return { title: "College is paid for", lede: "" };
    default: return { title: "Saving for college", lede: "" };
  }
}
