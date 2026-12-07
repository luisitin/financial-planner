// modules/career/human-capital/compute.js -- PURE. What all the pay you are still going to earn is worth today
// (your "human capital"): each earner's pay to retirement, growing with raises, discounted at a rate that fits how
// steady the job is, before and after tax. Set against what you have saved, year by year until retirement (the
// savings rise as the future pay is used up, and cross over), and against the life insurance on each earner.
import { compute as computeIncome } from "../../cashflow/income/compute.js";
import { compute as computeRetirement } from "../../retirement/projection/compute.js";
import { compute as computeNext } from "../../overview/next-best-action/compute.js";
import { compute as computeNetWorth } from "../../balance/net-worth/compute.js";
import { isYou, nameIn, NameIn } from "../../../core/words.js";

/** How steady the pay is sets the discount: a steady job like a bond (the plan's bond return), an average one two points more, an
 * uneven one (stored "volatile": commission, a start-up) like stocks. Each choice's label starts with the word the status line
 * and the page's sentences use for it (hb1 fix F3: the choice read "Volatile" and the status "uneven"). */
export const RISK = {
  steady: { label: "Steady (government, tenured, long-standing employer)", add: 0 },
  average: { label: "Average", add: 0.02 },
  volatile: { label: "Uneven (commission, a start-up, your own business)", add: null },
};
const PAY_TYPES = ["salary", "bonus", "business"];
/** How steady each earner's pay is, in the plain words the "How steady is each job?" fold's status line uses. */
export const STEADY_WORDS = { steady: "steady", average: "average", volatile: "uneven" };
/**
 * steadinessWords(people) -> the fold's one-line status (hb1 smoke fix: it read "average, average", the stored keys joined):
 * one earner "average"; everyone the same "both average" (two) or "all average" (three or more); else each by name, "Ana: steady,
 * Bo: average". A typed name is said as it was typed ("ana" stays "ana", as the list above the fold and the pick inside it say
 * it; it read "Ana" here alone until 2026-11-26); only a word for a partner is said as a sentence says it ("My spouse" is
 * "Your spouse", core/words.js); the first
 * one left unnamed ("Me", or no name) is "You", and any later unnamed one "Person 2", "Person 3" by its place in the list, so two
 * people never both read "You" (hb1 fix M1). "uneven" is the volatile choice (pay that swings a lot: commission, a start-up,
 * your own business). Nothing worked out here: `people` is compute()'s list.
 */
export function steadinessWords(people = []) {
  const words = people.map((p) => STEADY_WORDS[p.risk] ?? STEADY_WORDS.average);
  if (!words.length) return "";
  if (words.every((w) => w === words[0])) return words.length === 1 ? words[0] : `${words.length === 2 ? "both" : "all"} ${words[0]}`;
  const names = earnerNames(people);
  return people.map((p, i) => `${names[i]}: ${words[i]}`).join(", ");
}

/**
 * earnerNames(people) -> what each earner is called on the page: a typed name as typed, a word for a partner as a sentence says
 * it ("Your spouse"), the first one left unnamed "You" and any later unnamed one "Person 2", "Person 3" by its place. The
 * first one called "Me" or left unnamed in the first place is "You"; a name left empty after the first adult is "Person 2". The
 * steadiness status and the label over each earner's pick use it, so an unnamed second adult's pick is not a bare list with
 * no name (a2-P9). Pure.
 */
export function earnerNames(people = []) {
  let you = false;
  return people.map((p, i) => {
    if (!isYou(p.name)) { const typed = String(p.name).trim(); return nameIn(typed) === typed ? typed : NameIn(typed); }
    // a name left empty after the first adult is not "you": the person using the app is the first one (a2-P9)
    if (!you && (i === 0 || String(p.name ?? "").trim())) { you = true; return "You"; }
    return `Person ${i + 1}`;
  });
}

/**
 * steadinessStatus(people, most = 20) -> the line beside the shut "How steady is each job?" row: at most 20 characters, so the
 * title and the line share one row of a 320 px phone and nothing is cut (docs/OPTIONAL.md R25). steadinessWords when it fits
 * ("average", "both average", "all steady"); when the jobs differ, the ones that are not average by name ("Bo: uneven"; the
 * rest are average); when that is too long too, how many of each in the order of the choices ("1 steady, 1 uneven": "Ana:
 * steady, Bo: uneven" is 23 characters); "they differ" when even that is too long. Who is which is one tap
 * away, a pick under each name. Nothing worked out here.
 */
export function steadinessStatus(people = [], most = 20) {
  const full = steadinessWords(people);
  if (full.length <= most) return full;
  const words = people.map((p) => STEADY_WORDS[p.risk] ?? STEADY_WORDS.average);
  // the jobs that are not "average" (the usual pick), by name: "Bo: uneven" says whose job is which (a2-P9: "1 average,
  // 1 uneven" did not); the rest are average
  const names = earnerNames(people);
  const odd = people.map((p, i) => (words[i] !== STEADY_WORDS.average ? `${names[i]}: ${words[i]}` : null)).filter(Boolean).join(", ");
  if (odd && odd.length <= most) return odd;
  const counts = Object.values(STEADY_WORDS).map((w) => [words.filter((x) => x === w).length, w]).filter(([n]) => n).map(([n, w]) => `${n} ${w}`).join(", ");
  return counts.length <= most ? counts : "they differ";
}

/** Present value of pay `pay0` a year for `years` years, growing `g` a year, discounted at `r` (all real), paid at each year's end. */
export function presentValue(pay0, years, g, r) {
  let pv = 0;
  for (let k = 0; k < years; k++) pv += pay0 * Math.pow(1 + g, k + 1) / Math.pow(1 + r, k + 1);
  return pv;
}

/**
 * compute(plan, { today }) -> {
 *   ready, people: [{ id, name, age, retireAge, years, pay, risk, rate (nominal discount), value (gross), afterTax, cover (life insurance), coverShare }],
 *   total, totalAfterTax, financial (investable now), share (human capital of total wealth), takeHome,
 *   path: [{ year, human, financial }] in today's money to the last retirement, crossYear, real: { growth, inflation },
 *   raiseGain (the extra pay from raises one point bigger every year, in today's money)
 * }
 */
export function compute(plan, params = {}) {
  const today = params.today ?? null;
  const year = today ? Number(String(today).slice(0, 4)) : 2026;
  const a = plan.assumptions ?? {};
  const inflation = Number(a.inflation ?? 0.03), growth = Number(a.salaryGrowth ?? 0.03), bonds = Number(a.returnBonds ?? 0.04), stocks = Number(a.returnStocks ?? 0.07);
  const inc = (plan.income ?? []).length ? computeIncome(plan, { today }) : null;
  const s = plan.whatIfs?.humanCapital ?? {};
  const realOf = (x) => (1 + x) / (1 + inflation) - 1;
  const people = (plan.household?.people ?? []).filter((p) => p.role !== "dependent" && p.birthDate).map((p) => {
    const pay = inc ? inc.active.filter((x) => PAY_TYPES.includes(x.type) && x.personId === p.id).reduce((t, x) => t + x.yearly, 0) : 0;
    const age = year - Number(p.birthDate.slice(0, 4));
    const retireAge = Number(p.retirementAge ?? a.retirementAge ?? 65);
    const years = Math.max(0, retireAge - age);
    const risk = RISK[s[p.id]] ? s[p.id] : "average";
    const rate = RISK[risk].add === null ? stocks : bonds + RISK[risk].add;
    return { id: p.id, name: p.name, age, retireAge, years, pay, risk, rate, realRate: realOf(rate), value: presentValue(pay, years, realOf(growth), realOf(rate)) };
  }).filter((p) => p.pay > 0);
  if (!people.length) return { ready: false, people: [] };

  // after tax: the household's federal, payroll and state income tax as a share of its pay (Next best action's month)
  const nb = computeNext(plan, { today });
  const gross = nb.ready ? nb.spare.gross : 0;
  const takeHome = gross > 0 ? Math.max(0, 1 - (nb.spare.federalTax + nb.spare.payrollTax + (nb.spare.stateTax ?? 0)) / gross) : 0.75;
  // the life cover on each earner (term and permanent policies naming them)
  const policies = (plan.insurance?.policies ?? []).filter((x) => ["term", "whole", "universal", "life"].includes(x.kind));
  for (const p of people) {
    p.afterTax = p.value * takeHome;
    p.cover = policies.filter((x) => x.personId === p.id).reduce((t, x) => t + (Number(x.benefit) || 0), 0);
    p.coverShare = p.afterTax > 0 ? p.cover / p.afterTax : null;
  }
  const total = people.reduce((t, p) => t + p.value, 0), totalAfterTax = total * takeHome;
  const nw = computeNetWorth(plan, { today });
  const financial = nw.investable;

  // year by year to the last retirement: the pay still to come against the savings (both in today's money)
  const ret = computeRetirement(plan, { today });
  const horizon = Math.max(...people.map((p) => p.years));
  const path = [];
  for (let t = 0; t <= horizon; t++) {
    const human = people.reduce((sum, p) => sum + (t < p.years ? presentValue(p.pay * Math.pow(1 + realOf(growth), t), p.years - t, realOf(growth), p.realRate) : 0), 0);
    const row = ret.ready ? ret.rows.find((r) => r.year === year + t - 1) : null;
    path.push({ year: year + t, human, financial: t === 0 ? financial : row ? row.totalReal : null });
  }
  const cross = path.find((x) => x.financial !== null && x.financial >= x.human);
  // a raise of one point more a year, every year to retirement: the extra pay in today's money (not discounted)
  const raiseGain = people.reduce((sum, p) => { let t = 0; for (let k = 1; k <= p.years; k++) t += p.pay * (Math.pow(1 + realOf(growth) + 0.01, k) - Math.pow(1 + realOf(growth), k)); return sum + t; }, 0);
  return {
    ready: true, people, total, totalAfterTax, takeHome, financial, share: total + financial > 0 ? total / (total + financial) : null,
    path, crossYear: cross ? cross.year : null, real: { growth: realOf(growth), inflation }, raiseGain,
  };
}

// ---------------------------------------------------------------- the page's first sentence (usability batch un, n5)
// Words only: compute() calls none of these, so its output (held by tests/ua-a2-invariance.test.mjs) is unchanged.

/** Income kinds that say a household lives on retirement income (cashflow/income types). */
const RETIRED_TYPES = ["social", "pension"];

/**
 * whyNotReady(plan, { today }) -> what the page waits for when compute() is not ready: "retired" (no pay from work now, and
 * Social Security or a pension coming in, or every adult with a birth date at or past their retirement age), "pay" (no pay
 * from work, birth dates on file), "birth" (pay, but no birth date on the earner who has it), "both" (neither); null when an
 * earner has both, so compute() is ready. Pure.
 */
export function whyNotReady(plan, params = {}) {
  const today = params.today ?? null;
  const year = today ? Number(String(today).slice(0, 4)) : 2026;
  const a = plan.assumptions ?? {};
  const active = (plan.income ?? []).length ? computeIncome(plan, { today }).active : [];
  const pay = active.filter((x) => PAY_TYPES.includes(x.type) && x.yearly > 0);
  const adults = (plan.household?.people ?? []).filter((p) => p.role !== "dependent");
  const dated = adults.filter((p) => p.birthDate);
  if (dated.some((p) => pay.some((x) => x.personId === p.id))) return null;
  if (!pay.length) {
    const past = dated.length > 0 && dated.length === adults.length && dated.every((p) => year - Number(String(p.birthDate).slice(0, 4)) >= Number(p.retirementAge ?? a.retirementAge ?? 65));
    if (past || active.some((x) => RETIRED_TYPES.includes(x.type) && x.yearly > 0)) return "retired";
    return dated.length ? "pay" : "both";
  }
  return "birth";
}

/**
 * headline(d, { money }) -> { case, title, line } for a ready compute() result: the one sentence a person can repeat, what the
 * pay still to come is worth today and its share of everything they have. case "one" (one earner), "two" (two), "many" (three
 * or more), "near" (retirement three years away or less) or "retired" (every earner at or past retirement age: no pay is
 * left to value, and no zero is shown). `money` formats a figure (the view's). line is null when nothing needs adding. Pure.
 */
export function headline(d, { money = (n) => String(Math.round(n)) } = {}) {
  if (!d?.ready) return null;
  if (!(d.total > 0)) return { case: "retired", title: "No pay from work is left to value", line: "Every earner has reached the retirement age on People, so no pay is still to come." };
  const n = d.people.filter((p) => p.years > 0).length;
  const who = n >= 3 ? "The pay you all have yet to earn" : n === 2 ? "The pay you both have yet to earn" : "The pay you have yet to earn";
  const s = d.share;
  const share = s === null || !(d.financial > 0) ? "" : s >= 0.9995 ? ", all of what you have" : s >= 0.995 ? ", nearly all of what you have" : `, ${Math.round(s * 100)}% of everything you have`;
  const near = Math.max(...d.people.map((p) => p.years)) <= 3;
  const line = near ? "Retirement is close, so little pay is left to earn; from here your savings carry more of the plan."
    : !(d.financial > 0) ? "Nothing is saved yet, so for now this pay is everything you have." : null;
  return { case: near ? "near" : n >= 3 ? "many" : n === 2 ? "two" : "one", title: `${who} is worth ${money(d.total)} today${share}`, line };
}

/**
 * headlineShort(d, { money }) -> { case, title, line } for a ready compute() result: the page's first card in two short
 * sentences (usability batch uy, y6). title "Your future pay is worth $X today" (the exact figure, owner 2026-11-26); line
 * its share of everything the household has ("you have" / "you both have" / "you all have"), then what life insurance does
 * about it: ", and no life insurance covers it yet." when every earner with years left has no cover, ", and life insurance
 * covers less than half of it." when any earner's cover is under half their after-tax value, else ".". Nothing saved yet:
 * "Nothing is saved yet, so for now this pay is everything you have" with the same ending. The near-retirement case keeps
 * headline()'s line; the retired case is headline()'s. Reads each earner's cover as compute() gives it, no new sum. Pure.
 */
export function headlineShort(d, { money = (n) => String(Math.round(n)) } = {}) {
  const long = headline(d, { money });
  if (!long || long.case === "retired") return long;
  const title = `Your future pay is worth ${money(d.total)} today`;
  if (long.case === "near") return { case: "near", title, line: long.line };
  const earners = d.people.filter((p) => p.years > 0);
  const who = long.case === "one" ? "you have" : long.case === "two" ? "you both have" : "you all have";
  const end = earners.every((p) => !(p.cover > 0)) ? ", and no life insurance covers it yet."
    : earners.some((p) => p.coverShare !== null && p.coverShare < 0.5) ? ", and life insurance covers less than half of it." : ".";
  const first = !(d.financial > 0) || d.share === null ? `Nothing is saved yet, so for now this pay is everything ${who}` : `That is ${Math.round(d.share * 100)}% of everything ${who}`;
  return { case: long.case, title, line: first + end };
}

/** The words for how each kind of job's pay is counted down (the "How this is worked out" part). */
export const RATE_WORDS = { steady: "the plan's bond return", average: "the plan's bond return plus 2 percentage points", volatile: "the plan's stock return" };
