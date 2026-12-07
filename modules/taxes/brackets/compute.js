// modules/taxes/brackets/compute.js -- PURE. Where this year's taxable income sits in the
// federal brackets, how much room is left before the next rate, what more income would cost
// (the true marginal rate, which can exceed the bracket when benefits or gains get pulled
// along), and the ladder above you.
import { taxInputs, nextDollarOf, careMovesNextDollar } from "../federal/compute.js";
import { federalTax, bracketsFor, marginalRate, careStep } from "../../../core/math/tax.js";
import { known } from "../federal/known.js";

/**
 * compute(plan, { today, extra }) -> {
 *   year, filingStatus, taxableIncome, ordinaryTaxable, bracketRate, roomInBracket, nextRate, marginal (the next dollar), careMoves (the child care credit moves it),
 *   careCoversTax (it moves it and alone covers all the income tax),
 *   ladder: [{ rate, from, to, width, filled (your ordinary taxable in it), tax, current }],
 *   above: [{ rate, amount, tax }] the next slices of income and what each costs,
 *   extra: { amount, tax, rate, bracketRate, taxableIncome } for `extra` more ordinary income,
 *   qualifiedTaxable, qualifiedNote, deduction, hasIncome, income, totalTax, effectiveRate (the household's),
 *   separate: [{ personId, name, taxableIncome, bracketRate, roomInBracket, totalTax, shown }] | null (filing separately: the
 *   ladder and the room are the return of the adult marked "Me", `whose`; this lists both)
 * }
 */
export function compute(plan, params = {}) {
  const b0 = taxInputs(plan, params);
  // the return the Federal estimate shows (known.js: what the plan knows put in, a business at its profit, this year's
  // withdrawals, stock pay, rentals after costs), so the ladder, the bracket and the room are that return's (round 8 review:
  // the freelancer read "the 22% bracket" here while the Federal estimate said 12%). Its total and rate are the Federal
  // estimate's too (self-employment tax and the extra 10% on an early withdrawal in them).
  let k = null;
  try { k = known(plan, params); } catch { k = null; }
  const b = k ? { ...b0, inputs: k.inputs } : b0;
  const all = k ? k.result : federalTax(b.inputs, b.params);
  // filing separately: the ladder is one return's, so it shows the return that more income would land on (the adult
  // marked "Me"), and `separate` lists both
  const r = all.separate ? all.separate.find((x) => x.personId === all.separateTo) ?? all.separate[0] : all;
  const rows = bracketsFor(b.filingStatus, b.params);
  const ladder = rows.map((x) => {
    const width = Number.isFinite(x.to) ? x.to - x.from : null;
    const filled = Math.max(0, Math.min(r.ordinaryTaxable, Number.isFinite(x.to) ? x.to : Infinity) - x.from);
    return { rate: x.rate, from: x.from, to: x.to, width, filled, tax: filled * x.rate, current: x.rate === r.bracketRate && r.ordinaryTaxable >= x.from && (r.ordinaryTaxable < x.to || !Number.isFinite(x.to)) };
  });
  const above = [];
  let at = r.ordinaryTaxable;
  for (const x of rows) {
    if (!Number.isFinite(x.to) || x.to <= at) { if (!Number.isFinite(x.to) && x.from <= at) above.push({ rate: x.rate, amount: Infinity, tax: Infinity }); continue; }
    const amount = x.to - Math.max(at, x.from);
    above.push({ rate: x.rate, amount, tax: amount * x.rate });
    at = x.to;
  }
  const extraAmount = Math.max(0, Number(params.extra) || 0);
  let extra = null;
  if (extraAmount > 0) {
    const r2 = federalTax({ ...b.inputs, otherOrdinary: (b.inputs.otherOrdinary || 0) + extraAmount }, b.params);
    const own2 = r2.separate ? r2.separate.find((x) => x.personId === r2.separateTo) ?? r2.separate[0] : r2;
    extra = { amount: extraAmount, tax: r2.totalTax - all.totalTax, rate: (r2.totalTax - all.totalTax) / extraAmount, bracketRate: own2.bracketRate, taxableIncome: own2.taxableIncome, keep: extraAmount - (r2.totalTax - all.totalTax) };
  }
  // the next dollar: the Federal estimate's one figure (nextDollarOf: over whole steps of the child care credit when it is in
  // play), so this page and the Federal estimate say the same cents (care fourth pass)
  const marginal = nextDollarOf(b.inputs, b.params);
  // whether the child care credit moves it (it shrinks as income rises, or covers the tax on more pay), so the page says so
  // by the Federal estimate's own rule (careMovesNextDollar, against the 1,000 probe without the credit), so the two pages
  // always agree on whether the credit is the reason (Review 2026-11-06: 0.0005 here, 0.005 there)
  const careMoves = !!b.inputs.care && careStep(b.filingStatus, b.params) > 0 && careMovesNextDollar(marginal, marginalRate({ ...b.inputs, care: undefined }, b.params));
  // the care credit alone covers all the income tax (it is held to the tax), as the Federal estimate words it: at a 0% next
  // dollar the page names it only then, else "the credits" (Review 2026-11-06: "covers part of the tax" was said at 0%)
  const careCoversTax = careMoves && (Number(r.credits?.careCredit) || 0) >= (Number(r.incomeTax) || 0) - 0.5;
  const qualifiedNote = r.qualifiedTaxable > 0 ? `$${Math.round(r.qualifiedTaxable).toLocaleString("en-US")} of dividends and long-term gains sit on top at the gains rates, not in these brackets.` : null;
  // each return's tax as the Federal estimate's two returns have it (a business's self-employment tax on its owner's), so the
  // two add up to the household's total
  const own = (x) => k?.returns?.find((y) => y.personId === x.personId) ?? null;
  const separate = all.separate ? all.separate.map((x) => ({ personId: x.personId, name: x.name, taxableIncome: x.taxableIncome, bracketRate: x.bracketRate, roomInBracket: x.roomInBracket, totalTax: own(x)?.total ?? x.totalTax, shown: x === r })) : null;
  return { separate, whose: all.separate ? r.name : null, ...(all.partners ? { partners: true } : {}), year: b.year, filingStatus: b.filingStatus, taxableIncome: r.taxableIncome, ordinaryTaxable: r.ordinaryTaxable, qualifiedTaxable: r.qualifiedTaxable, qualifiedNote, bracketRate: r.bracketRate, roomInBracket: r.roomInBracket, nextRate: r.nextRate, marginal, careMoves, careCoversTax, ladder, above: above.slice(0, 4), extra, deduction: r.deduction.amount, businessDeduction: Number(r.deduction.qbi) || 0, hasIncome: all.income.gross > 0, income: all.income.gross, totalTax: k ? k.total : all.totalTax, effectiveRate: k ? k.rate : all.effectiveRate, isIndexed: !!b.params.indexed };
}

/**
 * The hero's one sentence on a page with income (usability review p9-brackets-length, 2026-11-26): the taxable income, what the
 * next dollar costs in cents (the true next dollar, `marginal`, so a credit or a benefit pulled along is in it), and how far up
 * the next rate starts. `money` formats. About 25 words. Pure; null without income.
 *   "$100,800 of taxable income in 2026. The next dollar costs about 22 cents in federal tax; the 24% rate starts $86,667 further up."
 */
export function nextLine(d, money, { why = false } = {}) {
  if (!d?.hasIncome) return null;
  const c = Math.round((Number(d.marginal) || 0) * 100);
  const cost = (c <= 0 ? "costs no federal tax" : `costs about ${c} cent${c === 1 ? "" : "s"} in federal tax`) + (why ? whyWords(d) : "");
  const whose = d.whose ? `On ${d.whose}'s return, ` : "";
  const income = `${whose}${money(d.ordinaryTaxable)} of taxable income in ${d.year}.`;
  return Number.isFinite(d.roomInBracket)
    ? `${income} The next dollar ${cost}; the ${Math.round(d.nextRate * 100)}% rate starts ${money(d.roomInBracket)} further up.`
    : `${income} You are in the top bracket: the next dollar ${cost}.`;
}

/**
 * Why the next dollar is not the bracket rate (usability review p9-bracket-23, 2026-11-26), in the cases the "3 more numbers"
 * tile names: "" when the cents and the bracket round to the same whole percent, or no case says why. Pure. nextLine puts it
 * right after "in federal tax" when asked ({ why: true }).
 *   more, the child care credit moves it:  " (22% plus a smaller child care credit)"
 *   more, otherwise:                      " (12% plus the Social Security or gains it pulls into tax)"
 *   less, the child care credit moves it: " (less than 22%: the child care credit covers part)"
 *   none, the child care credit moves it: " (the child care credit covers it)" or, with other credits, " (the credits cover it)"
 *   less, a business deduction:           " (less than 12%: the business deduction grows too)"
 */
export function whyWords(d) {
  const m = Math.round((Number(d?.marginal) || 0) * 100), b = Math.round((Number(d?.bracketRate) || 0) * 100);
  if (m === b) return "";
  if (m > b) return d.careMoves ? ` (${b}% plus a smaller child care credit)` : ` (${b}% plus the Social Security or gains it pulls into tax)`;
  // at no cents the tile's own case: the credit covers the tax on more pay, all of it (careCoversTax) or with the others
  if (d.careMoves && m <= 0) return d.careCoversTax ? " (the child care credit covers it)" : " (the credits cover it)";
  if (d.careMoves) return ` (less than ${b}%: the child care credit covers part)`;
  if ((Number(d.businessDeduction) || 0) > 0.5) return ` (less than ${b}%: the business deduction grows too)`;
  return "";
}
