import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, yearTaxes, stateByBrackets, targetsFor, RULE, PRESETS, FICA, SLACK } from "./compute.js";
import { compute as computeExpenses } from "../expenses/compute.js";
import { compute as computeContributions } from "../../retirement/contributions/compute.js";
import { compute as computeSE, seTax } from "../../taxes/self-employment/compute.js";
import { compute as computePaycheck } from "../paycheck/compute.js";
import { compute as computeFederal } from "../../taxes/federal/compute.js";
import { compute as computeNext } from "../../overview/next-best-action/compute.js";
import { familyPlan } from "../../../qa/fixtures/family-plan.mjs";
import { emptyPlan } from "../../../core/schema/migrate.js";
import { stateIncomeTax, STATES } from "../../../core/math/state-tax.js";

const TODAY = "2026-10-30";
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const fam = (fn) => { const p = familyPlan(TODAY); if (fn) fn(p); return p; };
const by = (d) => Object.fromEntries(d.buckets.map((b) => [b.key, b]));

test("the rule and the presets add up to 100%; own shares are scaled to 100%", () => {
  assert.deepEqual(RULE, { needs: 0.5, wants: 0.3, savings: 0.2 });
  for (const p of Object.values(PRESETS)) near(p.needs + p.wants + p.savings, 1);
  assert.equal(targetsFor({}).from, "50-30-20");
  assert.equal(targetsFor({ preset: "60-20-20" }).needs, 0.6);
  const own = targetsFor({ preset: "own", needs: 0.55, wants: 0.25, savings: 0.3 });
  near(own.needs, 0.55 / 1.1); near(own.savings, 0.3 / 1.1); assert.equal(own.scaled, true);
  assert.equal(targetsFor({ preset: "own" }).from, "50-30-20", "own with nothing typed: the rule");
  assert.equal(targetsFor({ preset: "own", needs: 0.6 }).from, "50-30-20", "own with one share typed: the rule until all three are");
  // the plan's choice feeds the page: 70/20/10 aims for 10% saved
  const d = compute(fam((q) => { q.whatIfs = { ...(q.whatIfs ?? {}), budgetPercent: { preset: "70-20-10" } }; }), { today: TODAY });
  const s = by(d).savings; near(s.target, 0.1); near(s.targetMonthly, 0.1 * d.month.afterTax);
});

test("income after tax by hand: federal income tax, each person's Social Security and Medicare, self-employment tax, the state", () => {
  const p = fam();
  const d = compute(p, { today: TODAY });
  // Ana 101,400 and Bo 62,400 of pay; Bo's 7,200 of photography pays self-employment tax after his wages
  const se = seTax(7200, { wages: 62400, wageBase: 184500 }).total;
  const payroll = FICA.ss * 101400 + FICA.medicare * 101400 + FICA.ss * 62400 + FICA.medicare * 62400 + se;
  near(d.month.gross, 171000 / 12); near(d.month.payroll, payroll / 12);
  // the federal tax with half the self-employment tax off and the 20% deduction, by hand in the 1040's order:
  // self-employment tax 7,200 x 92.35% x 15.3% = 1,017.33, half 508.66; AGI 158,780 - 508.66 = 158,271.34; the 20% deduction
  // after AGI (line 13): 20% x (7,200 - 508.66) = 1,338.27; taxable 158,271.34 - 32,200 - 1,338.27 = 124,733.07; tax
  // 11,600 + 22% x 23,933.07 = 16,865.27; less the child care credit on Cy's care (35% less a point per 4,000 of joint AGI
  // over 150,000, or part: 32% of 3,000 = 960) and the child tax credit 2,200: 13,705.27; with the self-employment tax 14,722.60.
  // (The Self-employment page takes the 20% deduction off AGI instead, which puts its AGI at 156,933 and its credit at 33%:
  // its total is 30 lower. That is taxes/self-employment's lane; this page follows the 1040.)
  const half = seTax(7200, { wages: 62400, wageBase: 184500 }).half;
  near(half, 0.5 * 7200 * 0.9235 * 0.153, 1e-9);
  near(d.month.federal * 12, 13705.27, 0.02); near(d.month.federal * 12 + se, 14722.60, 0.02);
  assert.equal(d.month.state, 0, "Texas"); near(d.month.afterTax, (171000 - d.month.federal * 12 - payroll) / 12);
});

test("Social Security stops at the wage base; pay linked to no one is its own earner; the Paycheck page's pre-tax benefits come off", () => {
  const big = yearTaxes(fam((q) => { q.income.find((x) => x.id === "i-ana").amount = 10000; }), { today: TODAY });   // 260,000 a year
  near(big.ss, FICA.ss * 184500 + FICA.ss * 62400); near(big.medicare, FICA.medicare * (260000 + 62400));
  near(big.extraMedicare, 0.009 * (260000 + 62400 + 7200 * 0.9235 - 250000), 1e-6);
  const two = yearTaxes(fam((q) => { q.income = [{ id: "j1", name: "Job one", type: "salary", personId: "", amount: 150000, period: "annual" }, { id: "j2", name: "Job two", type: "salary", personId: "", amount: 150000, period: "annual" }]; }), { today: TODAY });
  near(two.ss, 2 * FICA.ss * 150000);
  const hsa = fam((q) => { q.taxes.hsa = { contribution: 8000 }; });
  const pc = computePaycheck(hsa, { today: TODAY }).people;
  near(yearTaxes(hsa, { today: TODAY }).ss + yearTaxes(hsa, { today: TODAY }).medicare, pc.reduce((t, x) => t + x.yearly.ss + x.yearly.medicare, 0), 0.05);
});

test("business income after the Self-employment page's expenses; the 0.9% on self-employment earnings; a refund of the child tax credit", () => {
  const p = fam((q) => { q.whatIfs = { ...(q.whatIfs ?? {}), selfEmployment: { expenses: 5000 } }; });
  const T = yearTaxes(p, { today: TODAY });
  near(T.business.profit, 2200); near(T.gross, 171000 - 5000); near(T.se, seTax(2200, { wages: 62400, wageBase: 184500 }).total);
  near(T.federal + T.se, computeSE(p, { today: TODAY }).taxWith, 0.01);
  near(compute(p, { today: TODAY }).month.bizExpenses, 5000 / 12);
  // single, 190,000 of pay and 100,000 of business: 0.9% on 190,000 + 92,350 above 200,000
  const hi = yearTaxes(fam((q) => { q.household.filingStatus = "single"; q.household.people = q.household.people.filter((x) => x.id === "p-ana"); q.income = [{ id: "w", name: "Pay", type: "salary", personId: "p-ana", amount: 190000, period: "annual" }, { id: "b", name: "Shop", type: "business", personId: "p-ana", amount: 100000, period: "annual" }]; q.retirement.contributions = []; }), { today: TODAY });
  near(hi.extraMedicare, 0.009 * (190000 + 92350 - 200000), 1e-6);
  // head of household with two children and 25,000 of pay: the refundable credit is more than the tax
  const low = yearTaxes(fam((q) => { q.household.filingStatus = "head_of_household"; q.household.people = q.household.people.filter((x) => x.id !== "p-bo").concat({ id: "p-dee", name: "Dee", role: "dependent", birthDate: "2018-01-01" }); q.income = [{ id: "w", name: "Pay", type: "salary", personId: "p-ana", amount: 25000, period: "annual" }]; q.retirement.contributions = []; }), { today: TODAY });
  assert.ok(low.federal < 0, "a credit, not zero"); near(low.afterTax, 25000 - low.federal - low.payroll);
});

test("one-off income on the Federal tax page (a sale, typed amounts) is left out, with a note", () => {
  const base = compute(fam(), { today: TODAY });
  const sold = compute(fam((q) => { q.taxes.gains = [{ proceeds: 80000, basis: 30000, held: "long" }]; q.taxes.thisYear = { ...(q.taxes.thisYear ?? {}), otherOrdinary: 60000 }; }), { today: TODAY });
  near(sold.month.afterTax, base.month.afterTax); assert.ok(sold.notes.some((n) => /not on the Income page/.test(n)));
  assert.ok(!base.notes.some((n) => /not on the Income page/.test(n)));
});

test("needs are the bills marked \"I must pay this\", wants the rest, savings retirement + goals + what is left", () => {
  const p = fam();
  const d = compute(p, { today: TODAY }), b = by(d);
  const exp = computeExpenses(p, { today: TODAY });
  // the Visa's extra on Debts ($210 on top of its required $190) is saving, not a want (2026-11-02)
  near(d.saving.debts, 210); near(b.needs.monthly, exp.essentialMonthly); near(b.wants.monthly, exp.monthly - exp.essentialMonthly - d.saving.debts);
  assert.ok(d.needs.some((x) => x.name === "Visa card payment (from Debts)" && Math.abs(x.monthly - 190) < 0.01));
  const retirement = computeContributions(p, { today: TODAY }).yearly / 12;
  near(d.saving.retirement, retirement);
  near(b.savings.monthly, d.month.afterTax - b.needs.monthly - b.wants.monthly);
  near(b.needs.share, b.needs.monthly / d.month.afterTax); near(b.needs.targetMonthly, 0.5 * d.month.afterTax); near(b.needs.gap, b.needs.monthly - 0.5 * d.month.afterTax);
  assert.ok(d.needs[0].monthly >= d.needs[1].monthly, "largest first");
  assert.equal(d.saving.unlisted, true, "the family's expenses leave over 10% of income unlisted");
  // a goal already reached is not saving any more
  const done = compute(fam((q) => { q.goals.find((g) => g.id === "g-car").saved = 30000; }), { today: TODAY });
  near(done.saving.goals, d.saving.goals - 300);
});

test("the notice while income tax is filed on Expenses (gy1; gy1 fix P4, F4: the line's own name, and the part above this page's tax)", async () => {
  const { taxesListedWords } = await import("./compute.js");
  const dollars = (n) => "$" + Math.round(n).toLocaleString("en-US");
  assert.equal(taxesListedWords({ taxesListed: 1400, taxesNames: ["Estimated tax"] }, dollars), 'The $1,400 a month of "Estimated tax" on Expenses is left out here: this page already takes that tax off income.');
  assert.equal(taxesListedWords({ taxesListed: 1137.76, taxesTyped: 1400, taxesNames: ["Quarterly estimated taxes"] }, dollars),
    '$1,138 of the $1,400 a month of "Quarterly estimated taxes" on Expenses is left out here: this page takes that much tax off income already. The other $262 stays in your spending.');
  assert.equal(taxesListedWords({ taxesListed: 500, taxesNames: ["Federal estimated tax", "State estimated tax"] }, dollars), 'The $500 a month of "Federal estimated tax" and "State estimated tax" on Expenses is left out here: this page already takes that tax off income.');
});

test("gy1 fix: a tax filed on Expenses is left out only as far as this page's tax holds it, a state's only against the state's tax, and a line below zero counts, as on Next best action", async () => {
  const { compute: next } = await import("../../overview/next-best-action/compute.js");
  const one = (p) => { const b = compute(p, { today: TODAY }), n = next(p, { today: TODAY }).spare; near(b.saving.leftover - b.saving.short, n.monthly); return { b, n }; };
  const base = one(fam()), tax = base.b.month.federal + base.b.month.payroll + base.b.month.state;
  // estimated tax above the month's whole tax: that much is left out, the rest is a bill in its group (F4)
  const big = Math.ceil(tax + 300);
  const { b, n } = one(fam((q) => { q.expenses.push({ id: "x-big", name: "Estimated tax", category: "taxes", amount: big, period: "monthly", essential: true }); }));
  near(b.taxesListed, tax); near(b.taxesTyped, big); assert.deepEqual(b.taxesNames, ["Estimated tax"]);
  near(b.needs.find((x) => x.id === "x-big").monthly, big - tax);
  near((b.saving.leftover - b.saving.short) - (base.b.saving.leftover - base.b.saving.short), -(big - tax));
  near(n.taxesListed, tax); near(n.taxesTyped, big);
  // a state's income tax where the state counts none: a bill like any other on both (F3)
  const wa = one(fam((q) => { q.household.state = "WA"; q.expenses.push({ id: "x-st", name: "State income tax", category: "taxes", amount: 300, period: "monthly", essential: true }); }));
  const wa0 = one(fam((q) => { q.household.state = "WA"; }));
  assert.equal(wa.b.month.state, 0); assert.equal(wa.b.taxesListed, 0); assert.equal(wa.b.taxesNames, undefined);
  near(wa.b.needs.find((x) => x.id === "x-st").monthly, 300);
  near((wa.b.saving.leftover - wa.b.saving.short) - (wa0.b.saving.leftover - wa0.b.saving.short), -300);
  // a refund typed below zero lowers the month's spending here as on Next best action and Expenses (F5)
  const ref = one(fam((q) => { q.expenses.push({ id: "x-ref", name: "Health plan refund", category: "other", amount: -500, period: "monthly", essential: false }); }));
  near((ref.b.saving.leftover - ref.b.saving.short) - (base.b.saving.leftover - base.b.saving.short), 500);
  near(ref.b.wants.find((x) => x.id === "x-ref").monthly, -500);
});

test("income tax listed on Expenses is left out (it comes off income already); the Debts page's payments are needs when Expenses lists none", () => {
  const base = compute(fam(), { today: TODAY });
  const t = compute(fam((q) => { q.expenses.push({ id: "x-tax", name: "Estimated tax", category: "taxes", amount: 900, period: "quarterly", essential: true }); }), { today: TODAY });
  near(by(t).needs.monthly, by(base).needs.monthly); near(t.taxesListed, 300);
  const p = fam((q) => { q.expenses = q.expenses.filter((x) => x.category !== "debt"); });
  const exp = computeExpenses(p, { today: TODAY }), d = compute(p, { today: TODAY });
  assert.ok(exp.debtFromDebts > 0);
  near(by(d).needs.monthly, exp.essentialMonthly);
  near(d.needs.filter((x) => x.id === null).reduce((t, x) => t + x.monthly, 0), exp.debtRequired);
  near(exp.debtFromDebts - exp.debtRequired, d.saving.debts);
});

test("over and under: needs and wants above their share by more than the slack, savings below theirs", () => {
  const p = fam((q) => { q.expenses.push({ id: "x-rent", name: "Second home", category: "housing", amount: 6000, period: "monthly", essential: true }, { id: "x-fun", name: "Boat", category: "fun", amount: 3000, period: "monthly", essential: false }); });
  const b = by(compute(p, { today: TODAY }));
  assert.equal(b.needs.status, "over"); assert.equal(b.wants.status, "over");
  // no retirement saving, no goals, and spending that leaves 5% over: savings under 20% - the slack
  const q = fam((x) => { x.retirement.contributions = []; x.goals = []; });
  const A = compute(q, { today: TODAY }).month.afterTax;
  const spend = fam((x) => { x.retirement.contributions = []; x.goals = []; x.expenses.push({ id: "x-fill", name: "Everything else", category: "fun", amount: A * 0.95 - computeExpenses(x, { today: TODAY }).monthly, period: "monthly", essential: false }); });
  const s = by(compute(spend, { today: TODAY }));
  // the Visa's $210 extra on Debts is saving too (0.05 of spending left plus it)
  const extra = compute(spend, { today: TODAY }).saving.debts, sh = 0.05 + extra / A;
  near(s.savings.share, sh, 1e-6); assert.equal(s.savings.status, "under"); near(s.savings.gap, (sh - 0.2) * A, 1e-6);
  // within the slack counts as on target: needs at 51% are on, at 53% over
  const at = (share) => by(compute(fam((x) => { const A0 = compute(x, { today: TODAY }).month.afterTax; x.expenses.push({ id: "x-need", name: "Rent", category: "housing", amount: share * A0 - computeExpenses(x, { today: TODAY }).essentialMonthly, period: "monthly", essential: true }); }), { today: TODAY })).needs;
  assert.equal(SLACK, 0.02); near(at(0.51).share, 0.51, 1e-9); assert.equal(at(0.51).status, "on"); assert.equal(at(0.53).status, "over");
});

test("the careful month (review 2026-11-02): side income above what you count on, after its tax, is off the month, as on Next best action", async () => {
  const { compute: next } = await import("../../overview/next-best-action/compute.js");
  const { compute: income } = await import("../income/compute.js");
  const { heldAfterTax } = await import("./compute.js");
  const plain = compute(fam(), { today: TODAY });
  assert.equal(plain.month.held, 0); assert.equal(plain.month.heldGross, 0);
  for (const countOn of [300, 0]) {
    const p = fam((q) => { q.income.find((x) => x.id === "i-side").countOn = countOn; });
    const d = compute(p, { today: TODAY }), T = yearTaxes(p, { today: TODAY });
    // by hand: the year's taxes less the same taxes with $countOn a month typed as the side income, over 12
    const typed = fam((q) => { q.income.find((x) => x.id === "i-side").amount = countOn; });
    const TC = yearTaxes(typed, { today: TODAY });
    const tax = ((T.federal + T.payroll + T.state) - (TC.federal + TC.payroll + TC.state)) / 12;
    assert.ok(tax > 0, "the part held back carries tax");
    near(d.month.heldGross, 600 - countOn); near(d.month.held, 600 - countOn - tax, 1e-6);
    near(heldAfterTax(p, { today: TODAY, inc: income(p, { today: TODAY }), T }).held, d.month.held, 1e-9);
    // the taxes stay the whole year's; the month after tax is the careful one
    near(d.month.federal, T.federal / 12); near(d.month.afterTax, T.afterTax / 12 - d.month.held, 1e-6);
    near(d.month.afterTax, plain.month.afterTax - d.month.held, 1e-6);
    // the same money left over as the app's left-over figure (Next best action), and the shares on the careful month
    const nb = next(p, { today: TODAY }).spare;
    near(nb.held, d.month.held, 1e-6);
    near(d.saving.leftover - d.saving.short, nb.monthly, 0.01);
    near(by(d).needs.share, by(d).needs.monthly / d.month.afterTax, 1e-9);
  }
  // no year's taxes to work it again from: the whole part held back comes off (Next best action's fallback)
  const p = fam((q) => { q.income.find((x) => x.id === "i-side").countOn = 300; });
  assert.deepEqual(heldAfterTax(p, { today: TODAY, inc: income(p, { today: TODAY }), T: null }), { gross: 300, tax: 0, held: 300 });
});

test("spending above income after tax: nothing left over, the shortfall, a note", () => {
  const p = fam((q) => { q.expenses.push({ id: "x-big", name: "Too much", category: "fun", amount: 20000, period: "monthly", essential: false }); });
  const d = compute(p, { today: TODAY });
  assert.equal(d.saving.leftover, 0); assert.ok(d.saving.short > 0);
  near(d.saving.short, by(d).needs.monthly + by(d).wants.monthly + d.saving.retirement + d.saving.goals + d.saving.debts - d.month.afterTax);
  assert.ok(d.saving.short > 0.5, "the view says the shortfall");
});

test("a state with an income tax comes off; with no expense marked as a must-pay, a note", () => {
  const pa = compute(fam((q) => { q.household.state = "PA"; }), { today: TODAY });
  assert.ok(pa.month.state > 0); near(pa.month.afterTax, pa.month.gross - pa.month.federal - pa.month.payroll - pa.month.state);
  const none = compute(fam((q) => { q.expenses.forEach((e) => { e.essential = false; }); }), { today: TODAY });
  // only the required payment of a debt kept on Debts alone is still a need
  assert.ok(none.needs.every((x) => x.id === null)); assert.ok(none.notes.some((n) => /No expense is marked/.test(n)));
});

test("a state whose tax cannot be worked out: not counted, with a note", () => {
  const d = compute(fam((q) => { q.household.state = ""; }), { today: TODAY });   // no state chosen
  assert.equal(d.month.stateKnown, false); assert.equal(d.month.state, 0); assert.ok(d.notes.some((n) => /state's income tax is not taken off/.test(n)));
});

test("not ready without income or regular spending (one-offs and taxes do not count)", () => {
  assert.deepEqual(compute(emptyPlan(), { today: TODAY }).missing, ["income", "expenses"]);
  const p = fam((q) => { q.expenses = []; q.debts = []; });
  assert.deepEqual(compute(p, { today: TODAY }).missing, ["expenses"]);
  const once = fam((q) => { q.expenses = [{ id: "x1", name: "New tyres", category: "transport", amount: 900, period: "once" }]; q.debts = []; });
  assert.deepEqual(compute(once, { today: TODAY }).missing, ["expenses"]);
});

test("the full month, and this page's left over is the app's left-over figure (review 2026-11-02, round 5; gy1, 2026-11-16)", async () => {
  const { compute: next } = await import("../../overview/next-best-action/compute.js");
  const { aboutTen } = await import("./compute.js");
  // what a month that brings the Income page's amount leaves: left over (or short) plus the part held back; said to $10
  const p = fam((q) => { q.income.find((x) => x.id === "i-side").countOn = 0; });
  const d = compute(p, { today: TODAY }), nb = next(p, { today: TODAY }).spare;
  near(d.saving.full, d.saving.leftover - d.saving.short + d.month.held, 1e-9);
  assert.equal(d.saving.fullAbout, aboutTen(d.saving.full));
  near(d.saving.full, nb.full, 0.01); assert.equal(d.saving.fullAbout, nb.fullAbout);
  // a property tax filed under "Taxes not withheld" is a bill like any other: a need here and spending on Next best action, so
  // the two say one figure (gy1: before, it was left out here and the left over read $400 more than everywhere else)
  const d0 = compute(fam(), { today: TODAY }), left0 = d0.saving.leftover - d0.saving.short;
  const taxed = fam((q) => { q.expenses.push({ id: "x-ptax", name: "Property tax", category: "taxes", amount: 4800, period: "annual", essential: true }); });
  const dt = compute(taxed, { today: TODAY }), nt = next(taxed, { today: TODAY }).spare;
  assert.equal(dt.taxesListed, 0);
  assert.ok(dt.needs.some((x) => x.name === "Property tax" && Math.abs(x.monthly - 400) < 1e-9), "a need");
  near((dt.saving.leftover - dt.saving.short) - left0, -400, 1e-9);
  near((dt.saving.leftover - dt.saving.short) - nt.monthly, 0, 0.01);
  // quarterly estimated tax filed there pays the tax this page takes off already: left out on both (by forecast's inMonthsTax)
  const est = fam((q) => { q.expenses.push({ id: "x-est", name: "Quarterly estimated taxes", category: "taxes", amount: 900, period: "quarterly", essential: true }); });
  const de0 = compute(est, { today: TODAY }), ne0 = next(est, { today: TODAY }).spare;
  near(de0.taxesListed, 300, 1e-9);
  near((de0.saving.leftover - de0.saving.short) - left0, 0, 1e-9);
  near((de0.saving.leftover - de0.saving.short) - ne0.monthly, 0, 0.01);
  near(ne0.taxesListed, 300, 1e-9);
  // the saved debt plan's extra (Pay off debts) is spoken for on both, read by the one helper (savedPlan): saving here,
  // under "extra on debts", and the left over is the app's figure again (round 5; it used to be $150 more here)
  const extra = fam((q) => { q.debtPlan = { ...(q.debtPlan ?? {}), extra: 150, order: "avalanche" }; });
  const de = compute(extra, { today: TODAY }), ne = next(extra, { today: TODAY });
  assert.equal(ne.spare.debtExtra, 150);
  assert.equal(de.saving.debtPlan, 150);
  near(de.saving.debts - d0.saving.debts, 150, 1e-9);
  near((de.saving.leftover - de.saving.short) - ne.spare.monthly, 0, 0.01);
  near((de.saving.leftover - de.saving.short) - (d0.saving.leftover - d0.saving.short), -150, 1e-9);
  near(de.buckets.find((b) => b.key === "savings").monthly, d0.buckets.find((b) => b.key === "savings").monthly, 1e-9, "moved from left over to extra on debts");
});

// A freelancer of one, invented: design work and weekend workshops, both counted at what can be counted on (Side
// income's "count on"), a card with a saved debt plan extra (review 2026-11-02, round 5)
function freelancer(extra = 150) {
  const p = emptyPlan();
  const D = "2026-11-02";
  p.household = { people: [{ id: "p-rae", name: "Rae", role: "self", birthDate: "1986-06-15", retirementAge: 65 }], filingStatus: "single", state: "CO" };
  p.accounts = [
    { id: "a-chk", name: "Checking", type: "checking", balance: 7400, asOf: D, ownerId: "p-rae", history: [] },
    { id: "a-sav", name: "Savings", type: "savings", balance: 9500, asOf: D, ownerId: "p-rae", history: [] },
    { id: "a-card", name: "Credit card", type: "credit", balance: 1800, asOf: D, ownerId: "p-rae", history: [] },
  ];
  p.income = [
    { id: "i-free", name: "Freelance design", type: "business", personId: "p-rae", amount: 6500, period: "monthly", growth: 0.02, taxable: true, countOn: 4100 },
    { id: "i-wk", name: "Weekend workshops", type: "business", personId: "p-rae", amount: 600, period: "monthly", growth: 0, taxable: true, countOn: 300 },
  ];
  const e = (id, name, category, amount, essential, period = "monthly") => ({ id, name, category, amount, period, essential, inflates: true });
  p.expenses = [e("e-rent", "Rent", "housing", 1850, true), e("e-util", "Utilities", "utilities", 170, true), e("e-groc", "Groceries", "groceries", 480, true),
    e("e-health", "Health insurance", "health", 540, true), e("e-car", "Car", "transport", 260, true), e("e-phone", "Phone", "phone", 120, true),
    e("e-eat", "Eating out", "dining", 300, false), e("e-fun", "Fun", "fun", 200, false), e("e-trip", "Trip", "travel", 2400, false, "annual")];
  p.debts = [{ id: "d-card", accountId: "a-card", rate: 0.229, minPayment: 60, extra: 0 }];
  p.goals = [];
  if (extra) p.debtPlan = { extra, order: "avalanche" };
  return p;
}

test("the freelancer with a $150 saved debt plan extra: Budget (50/30/20) and every page say the same full month and gap (round 5)", async () => {
  const D = "2026-11-02";
  const { compute: next } = await import("../../overview/next-best-action/compute.js");
  const { compute: alerts } = await import("../../overview/alerts/compute.js");
  const { compute: health } = await import("../../overview/health-score/compute.js");
  const { standing } = await import("../../overview/setup/compute.js");
  const { savedPlan } = await import("../../debt/payoff/compute.js");
  const { money } = await import("../../../core/format.js");
  const p = freelancer(150);
  const n = next(p, { today: D }), d = compute(p, { today: D });
  assert.equal(savedPlan(p, { today: D }).extra, 150);
  assert.equal(n.spare.debtExtra, 150); assert.equal(d.saving.debtPlan, 150);
  // short in a lean month, a full month leaves money: the case every page words
  assert.ok(n.spare.monthly < 0 && n.spare.held > 0.5 && n.spare.full > 5);
  // Budget's left over and full month are the app's: the same gap, the same "about $X"
  near(d.saving.leftover - d.saving.short, n.spare.monthly, 0.01);
  near(d.saving.full, n.spare.full, 0.01);
  assert.equal(d.saving.fullAbout, n.spare.fullAbout);
  assert.equal(d.saving.fullKind, "ahead");
  // without the extra the full month is $150 more on both
  const p0 = freelancer(0), n0 = next(p0, { today: D }), d0 = compute(p0, { today: D });
  near(d0.saving.full - d.saving.full, 150, 0.01); near(n0.spare.full - n.spare.full, 150, 0.01);
  // every page says it: Next best action, the done screen and Dashboard (standing), Needs attention, Health score
  const about = money(n.spare.fullAbout, "USD");
  assert.ok(n.steps.find((s) => s.id === "bills").detail.includes(`leaves about ${about}`));
  assert.equal(standing(p, { today: D }).lean.about, n.spare.fullAbout);
  assert.ok(alerts(p, { today: D }).alerts.find((a) => a.id === "overspend").detail.includes(`leaves about ${about}`));
  assert.ok(health(p, { today: D }).parts.find((x) => x.id === "saving").detail.includes(`leaves about ${about}`));
  // and Budget (50/30/20)'s own notice, drawn with a stand-in for the UI kit
  const { render } = await import("./view.js");
  const fmt = await import("../../../core/format.js");
  const node = (tag, kids = []) => { const x = { tag, kids: [], style: {}, append(...k) { for (const c of k.flat(Infinity)) if (c !== null && c !== undefined && c !== false) x.kids.push(c); }, prepend(...k) { x.append(...k); }, remove() {}, querySelector() { return null; }, scrollIntoView() {}, get textContent() { return x.kids.map((c) => (typeof c === "object" ? c.textContent : String(c))).join(" "); } }; x.append(...kids); return x; };
  const isAttrs = (a) => a && typeof a === "object" && !Array.isArray(a) && !("kids" in a);
  const ui = { h: (tag, a, ...k) => node(tag, isAttrs(a) ? k : [a, ...k]), card: (t, ...k) => node("card", [t, ...k]), button: (l) => node("button", [l]), notice: (lv, t) => node("notice", [t]), row: (...k) => node("row", k), stat: (l, v, s) => node("stat", [l, v, s]), form: () => node("form") };
  const root = node("root");
  render(root, { ui, fmt: { ...fmt, today: () => D }, plan: p, store: { update() {} } });
  const text = root.textContent.replace(/\s+/g, " ");
  assert.ok(text.includes(`Counting uneven pay at what you can count on, ${money(Math.round(-n.spare.monthly), "USD")} a month more goes out than comes in after tax. A month that brings the Income page's amount leaves about ${about}`), text.slice(0, 400));
  assert.ok(text.includes(`extra on debts ${money(150, "USD")}`));
});

test("fullKind: a full month within $5 of $0 just about breaks even (no 'about $0'), counted with short (round 5)", async () => {
  const { fullKind, EVEN_WITHIN } = await import("./compute.js");
  assert.equal(EVEN_WITHIN, 5);
  assert.deepEqual([4.99, 0, -4.99, 5, 1200, -5, -770].map(fullKind), ["even", "even", "even", "ahead", "ahead", "short", "short"]);
  assert.equal(fullKind(null), "even");
});

/** Jo, the single parent (the reviewer's plan): head of household in Ohio, 62,000 of pay, a child born 2022-07-15, 900 a
 * month of daycare; `acct` a child care account for 2026 on Benefits elections. */
function jo({ pay = 62000, acct = 0, care = 900, kids = 1 } = {}) {
  const p = emptyPlan();
  p.household.filingStatus = "head_of_household"; p.household.state = "OH";
  p.household.people = [{ id: "jo", name: "Jo", role: "self", birthDate: "1993-03-15" }, { id: "kid", name: "Kit", role: "dependent", birthDate: "2022-07-15" }];
  if (kids > 1) p.household.people.push({ id: "kid2", name: "Lou", role: "dependent", birthDate: "2019-09-01" });
  p.income = [{ id: "pay", name: "Jo's pay", type: "salary", personId: "jo", amount: pay, period: "annual", growth: 0, taxable: true }];
  p.expenses = [{ id: "rent", name: "Rent", category: "housing", amount: 1300, period: "monthly", essential: true }];
  if (care) p.expenses.push({ id: "care", name: "Childcare and school", category: "childcare", amount: care, period: "monthly", essential: true });
  if (acct) p.whatIfs = { benefits: { jo: { dcfsaElect: acct, planYear: 2026 } } };
  return p;
}

test("yearTaxes: the child care account is the Federal estimate's (its own wages), not taxed as pay or the credit lost twice", () => {
  const NOV = "2026-11-02";
  // Jo with a 5,000 account for 2026: wages 57,000, no credit, 3,588 - 2,200 = 1,388 (the reviewer: Budget said 166 a month,
  // 1,988 a year, the account back in wages and the credit gone); the state on 57,000 of income
  for (const [plan, fed] of [[jo({ acct: 5000 }), 1388], [jo({ acct: 2000 }), 1398], [jo({ pay: 88000, acct: 5000 }), 4508], [jo({ acct: 5000, kids: 2 }), -1162], [jo(), 938]]) {
    const T = yearTaxes(plan, { today: NOV });
    const f = computeFederal(plan, { today: NOV }).result;
    near(T.federal, fed, 1e-6); near(T.federal, f.totalTax - f.additionalMedicare, 1e-6); near(T.agi, f.agi, 1e-6);
  }
  near(yearTaxes(jo({ acct: 5000 }), { today: NOV }).agi, 57000);
  // a health FSA comes off the wages too, as the Federal estimate has it
  const h = jo(); h.taxes.hsa = { fsa: 2000 };
  near(yearTaxes(h, { today: NOV }).federal, computeFederal(h, { today: NOV }).result.totalTax, 1e-6);
});

test("Next best action's month takes the same federal tax with a child care account (1,388 a year for Jo, not 2,040)", () => {
  const NOV = "2026-11-02";
  for (const [plan, fed] of [[jo({ acct: 5000 }), 1388], [jo({ pay: 30000 }), -1700], [jo(), 938]]) {
    const d = computeNext(plan, { today: NOV });
    near(d.spare.federalTax * 12, fed, 1e-6);
    near(d.spare.federalTax * 12, computeFederal(plan, { today: NOV }).result.totalTax, 1e-6);
  }
});

test("the child care account's money it would lose comes off the month after tax, as Next best action takes it (care fourth pass)", async () => {
  const NOV = "2026-11-02";
  // Jo with a 5,000 account for 2026 and no care on Expenses: all 5,000 is lost (Form 2441 line 14: "You forfeited an amount
  // if you didn't receive it because you didn't incur the expense"); the tax falls 1,120 (600 federal, 382.50 Social Security
  // and Medicare, 137.50 Ohio), so the month has 3,880 / 12 = 323.33 LESS after tax (it showed 6 more)
  const none = compute(jo({ care: 0 }), { today: NOV }), acct = compute(jo({ care: 0, acct: 5000 }), { today: NOV });
  near(acct.month.careLost, 5000 / 12, 1e-9); assert.equal(none.month.careLost, 0);
  near(acct.month.afterTax - none.month.afterTax, -3880 / 12, 0.005);
  near(yearTaxes(jo({ care: 0, acct: 5000 }), { today: NOV }).careLost, 5000, 1e-9);
  // Next best action leaves the same money: the same 323.33 less
  const n0 = computeNext(jo({ care: 0 }), { today: NOV }).spare, n1 = computeNext(jo({ care: 0, acct: 5000 }), { today: NOV }).spare;
  near(n1.monthly - n0.monthly, acct.month.afterTax - none.month.afterTax, 0.005);
  // 1,800 of care (150 a month): 3,200 of the 5,000 is lost
  near(compute(jo({ care: 150, acct: 5000 }), { today: NOV }).month.careLost, 3200 / 12, 1e-9);
  // and the page says so, under the month's taxes
  const { render } = await import("./view.js");
  const fmt = await import("../../../core/format.js");
  const node = (tag, kids = []) => { const x = { tag, kids: [], style: {}, append(...k) { for (const c of k.flat(Infinity)) if (c !== null && c !== undefined && c !== false) x.kids.push(c); }, prepend(...k) { x.append(...k); }, remove() {}, querySelector() { return null; }, scrollIntoView() {}, get textContent() { return x.kids.map((c) => (typeof c === "object" ? c.textContent : String(c))).join(" "); } }; x.append(...kids); return x; };
  const isAttrs = (a) => a && typeof a === "object" && !Array.isArray(a) && !("kids" in a);
  const ui = { h: (tag, a, ...k) => node(tag, isAttrs(a) ? k : [a, ...k]), card: (t, ...k) => node("card", [t, ...k]), button: (l) => node("button", [l]), notice: (lv, t) => node("notice", [t]), row: (...k) => node("row", k), stat: (l, v, s) => node("stat", [l, v, s]), form: () => node("form") };
  const root = node("root");
  render(root, { ui, fmt: { ...fmt, today: () => NOV }, plan: jo({ care: 0, acct: 5000 }), store: { update() {} } });
  assert.ok(root.textContent.replace(/\s+/g, " ").includes("The child care account would lose $417 a month"));
});

test("filing separately: each return's own business, half its self-employment tax, its 20% deduction and its 0.9% (care fourth pass)", () => {
  const NOV = "2026-11-02";
  // the family filing separately with a 3,750 child care account each: the law's figure (scratchpad mfs-law oracle) is Ana's
  // return 7,764.60 + Bo's 5,500.37 (his photography with half its self-employment tax off his own income and its 20%
  // deduction on his own return) + 1,017.33 of self-employment tax = 14,282.30, with no 0.9% (each return's own Medicare wages
  // are under 125,000). The page said 14,439.15: Bo's deductions on Ana's 22% return and 341.54 of 0.9% on the household's pay
  const p = familyPlan(NOV); p.household.filingStatus = "married_separate";
  p.whatIfs = { benefits: { "p-ana": { dcfsaElect: 3750, planYear: 2026 }, "p-bo": { dcfsaElect: 3750, planYear: 2026 } } };
  const T = yearTaxes(p, { today: NOV });
  near(T.extraMedicare, 0, 1e-9); near(T.se, 1017.33, 0.01);
  near(T.federal, 7764.60 + 5500.37, 0.02); near(T.federal + T.se + T.extraMedicare, 14282.30, 0.02);
  // the same figure as the Withholding check's year (separateBusiness) and Next best action's month
  near(computeNext(p, { today: NOV }).spare.federalTax * 12, T.federal, 1e-6);
  // no accounts: 8,589.60 + 6,075.68 + 1,017.33 = 15,682.61, still no 0.9%
  const q = familyPlan(NOV); q.household.filingStatus = "married_separate";
  const U = yearTaxes(q, { today: NOV });
  near(U.extraMedicare, 0, 1e-9); near(U.federal + U.se, 15682.61, 0.02);
  // filing jointly nothing moves: 14,722.60 as before
  near(yearTaxes(familyPlan(NOV), { today: NOV }).federal + yearTaxes(familyPlan(NOV), { today: NOV }).se, 14722.60, 0.02);
});

test("round 8 review UX 5: the month's federal tax is the Federal estimate's on the same money (rentals after costs, student loan interest)", async () => {
  const { landlordPlan, studentLoanPlan, widowPlan } = await import("../../../qa/fixtures/round8-households.mjs");
  const T = "2026-11-06";
  // the landlord: the condo's rent after its costs, so 14,108 a year (1,176 a month), not 19,652 on the gross rent
  assert.ok(Math.abs(yearTaxes(landlordPlan(), { today: T }).federal - 14108) < 0.01);
  // the couple paying student loans: 9,980 with the 2,500 deduction, not 10,280
  assert.ok(Math.abs(yearTaxes(studentLoanPlan(), { today: T }).federal - 9980) < 0.01);
  // the widow's required withdrawal is not in the month's money (its tax is held back from it): her month's tax stays on the
  // pension and Social Security
  assert.ok(Math.abs(yearTaxes(widowPlan(), { today: T }).federal - computeFederal(widowPlan(), { today: T }).result.totalTax) < 0.01);
});

test("S11: after a save only the saved part changes: Count as a want opens that group's part, the split's Save opens The split to aim for, no other part moves", async () => {
  const { renderPage, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const VIEW = new URL("./view.js", import.meta.url).href;
  const states = (root) => Object.fromEntries(root.all().filter((e) => e.tagName === "DETAILS").map((e) => [e.dataset?.part ?? "by hand", e.hasAttribute("open")]));
  const partOf = (root, id) => root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === id);
  const a = await renderPage(VIEW, fam(), TODAY);
  const before = states(a.root);
  assert.deepEqual(before, { needs: false, wants: false, month: false, split: false, how: false }, "every fold is a part (core/ui/more.js), all shut on the first view");   // (ue-e2: the month after tax is a part)
  assert.ok(!/Needs are the bills you marked/.test(textOf(a.root).replace(textOf(partOf(a.root, "how")), "")), "what needs, wants and savings are: in How this is worked out");
  // a save inside Needs: "Count as a want" on its first bill; that part opens on the redraw with nothing else
  const bill = partOf(a.root, "needs").all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Count as a want");   // (e2-P7: a verb on the button; the green line says what it changes)
  bill.click();
  assert.equal(a.saved.length, 1);
  const b = await renderPage(VIEW, a.saved[0], TODAY);
  assert.deepEqual(states(b.root), { ...before, needs: true }, "only the part saved in is open");
  assert.match(textOf(b.root), /no longer counts as a must-pay bill, here and on Expenses \(your emergency fund target leaves it out\)\. Undo/, "the green line, with what it changes and an Undo (ue-e2)");
  // a save inside The split to aim for: it opens; Needs stays open as it was, the others as they were
  const form = partOf(b.root, "split").all().find((e) => e.tagName === "FORM");
  form.all().find((e) => e.tagName === "SELECT").value = "60-20-20";
  form.dispatch("submit");
  assert.equal(b.saved.at(-1).whatIfs.budgetPercent.preset, "60-20-20");
  const c = await renderPage(VIEW, b.saved.at(-1), TODAY);
  assert.deepEqual(states(c.root), { ...states(b.root), split: true }, "only the part saved in changed");
});

// --- gap design #40: a state with brackets in core/math/state-tax.js, where the State page's figure is the app's own ----------

test("gap #40: California with no figure typed is worked out from its own 2026 brackets on this income, by hand", () => {
  const p = fam((q) => { q.household.state = "CA"; });
  const T = yearTaxes(p, { today: TODAY });
  // the couple's federal AGI less California's $11,412 standard deduction, Schedule Y, less two personal credits ($153) and
  // Cy's dependent credit ($475): Ana is 36 and Bo 38 at the end of 2026
  const taxable = T.agi - 11412;
  const row = [...STATES.CA.schedules.joint].reverse().find((r) => taxable > r[0]);
  near(T.state, row[2] + row[1] * (taxable - row[0]) - 2 * 153 - 475, 1e-6);
  near(T.state, stateIncomeTax("CA", { year: 2026, status: "married_joint", agi: T.agi, ages: [36, 38], dependents: 1 }).tax, 1e-9);
  assert.equal(T.stateKnown, true);
  // before gap #40 a graduated state with nothing typed was left out, with a note; now neither
  const old = yearTaxes(p, { today: TODAY, brackets: false });
  assert.equal(old.state, 0); assert.equal(old.stateKnown, false);
  const d = compute(p, { today: TODAY });
  assert.equal(d.month.stateKnown, true); near(d.month.state, T.state / 12); assert.ok(!d.notes.some((n) => /state's income tax is not taken off/.test(n)));
  near(d.month.afterTax, (T.afterTax - (T.rentCosts ?? 0) - (T.rentLoan ?? 0)) / 12 - d.month.held, 1e-6);
});

test("gap #40: a rate typed, last year's return or a deduction typed on the State page wins as before", () => {
  for (const [code, s] of [["CA", { rate: 0.05 }], ["CA", { priorTax: 4000, priorAgi: 150000 }], ["NY", { rate: 0.06 }], ["IL", { deduction: 9000 }], ["CA", { deduction: 9000 }]]) {
    const p = fam((q) => { q.household.state = code; q.taxes = { ...(q.taxes ?? {}), state: s }; });
    assert.equal(JSON.stringify(yearTaxes(p, { today: TODAY })), JSON.stringify(yearTaxes(p, { today: TODAY, brackets: false })), `${code} ${JSON.stringify(s)}`);
  }
  // the typed rate on this income: 5% of AGI, as before
  const p = fam((q) => { q.household.state = "CA"; q.taxes = { ...(q.taxes ?? {}), state: { rate: 0.05 } }; });
  const T = yearTaxes(p, { today: TODAY }); near(T.state, 0.05 * T.agi, 1e-6);
});

test("gap #40: a state the app has no brackets for gives exactly today's answer; the states with no income tax give $0", () => {
  for (const code of ["PA", "OH", "OR", "AZ", "MI", "", "TX", "FL", "WA"]) {
    const p = fam((q) => { q.household.state = code; });
    const a = yearTaxes(p, { today: TODAY }), b = yearTaxes(p, { today: TODAY, brackets: false });
    assert.equal(JSON.stringify(a), JSON.stringify(b), code || "no state");
    if (["TX", "FL", "WA"].includes(code)) { assert.equal(a.state, 0); assert.equal(a.stateKnown, true); }
  }
});

test("gap #40 stage 2: Georgia, North Carolina, New Jersey and Virginia from their own 2026 figures on this income, by hand", () => {
  const at = (code) => yearTaxes(fam((q) => { q.household.state = code; }), { today: TODAY });
  // Ana 36, Bo 38 and Cy 6 at the end of 2026, filing jointly; no one is 62, so no retirement exclusion
  const ga = at("GA"); near(ga.state, 0.0499 * (ga.agi - 30000 - 5000), 1e-6); assert.equal(ga.stateKnown, true);
  // North Carolina: $25,500 and the child deduction for Cy, $0 at this income (over $140,000 of federal AGI)
  const nc = at("NC"); assert.ok(nc.agi > 140000); near(nc.state, 0.0399 * (nc.agi - 25500), 1e-6);
  // New Jersey: $1,000 each and $1,500 for Cy, Table B (over $150,000: 6.37% less $4,042.50)
  const nj = at("NJ"); const njTaxable = nj.agi - 2000 - 1500; assert.ok(njTaxable > 150000 && njTaxable < 500000);
  near(nj.state, njTaxable * 0.0637 - 4042.5, 1e-6);
  // Virginia: $17,500 and $930 for each of the three, then $720 + 5.75% over $17,000
  const va = at("VA"); near(va.state, 720 + 0.0575 * (va.agi - 17500 - 3 * 930 - 17000), 1e-6);
  // before stage 2 these four took the State page's own answer (North Carolina's flat rule; nothing for the other three)
  for (const code of ["GA", "NJ", "VA"]) assert.equal(yearTaxes(fam((q) => { q.household.state = code; }), { today: TODAY, brackets: false }).stateKnown, false, code);
});

test("gap #40 stage 2: North Carolina's child deduction counts only the children under 17, at the household's income", () => {
  const p = fam((q) => { q.household.state = "NC"; q.income = [{ id: "i-w", name: "Pay", type: "salary", personId: "p-ana", amount: 4000, period: "monthly", taxable: true }]; });
  const T = yearTaxes(p, { today: TODAY });
  assert.ok(T.agi > 20000 && T.agi <= 40000, `AGI ${T.agi}`);
  near(T.state, 0.0399 * (T.agi - 25500 - 3000), 1e-6);   // Cy: $3,000 (up to $40,000 of federal AGI, joint)
  // a dependent of 18 is not a qualifying child: no child deduction
  const q = fam((x) => { x.household.state = "NC"; x.income = p.income; x.household.people.find((y) => y.id === "p-cy").birthDate = "2008-01-01"; });
  const U = yearTaxes(q, { today: TODAY });
  near(U.state, 0.0399 * (U.agi - 25500), 1e-6);
});

test("gap #40 stage 2: Georgia leaves out a retired couple's pension and interest; New Jersey their pension, from 62", () => {
  const p = (code) => fam((q) => {
    q.household.state = code;
    q.household.people.find((x) => x.id === "p-ana").birthDate = "1958-05-20";
    q.household.people.find((x) => x.id === "p-bo").birthDate = "1962-11-02";
    q.income = [
      { id: "i-pen", name: "Ana's pension", type: "pension", personId: "p-ana", amount: 4000, period: "monthly", taxable: true },
      { id: "i-int", name: "Interest", type: "investment", amount: 500, period: "monthly", taxable: true },
      { id: "i-w", name: "Bo's pay", type: "salary", personId: "p-bo", amount: 1000, period: "monthly", taxable: true },
    ];
  });
  // Ana is 68 ($65,000), Bo 64 ($35,000): the pension (48,000), the interest (6,000) and $5,000 of each one's pay (Bo's 12,000) come off
  const ga = yearTaxes(p("GA"), { today: TODAY });
  const counted = 48000 + 6000 + Math.min(12000, 10000);
  near(ga.state, 0.0499 * Math.max(0, ga.agi - Math.min(counted, 100000) - 30000 - 5000), 1e-6);
  // New Jersey: income under $100,000, so all of the pension; Bo's pay is over $3,000, so not the interest
  const nj = yearTaxes(p("NJ"), { today: TODAY });
  const gross = nj.agi - 48000, taxable = gross - 2000 - 1000 - 1500;
  near(nj.state, gross <= 20000 ? 0 : Math.max(0, taxable * (taxable > 20000 ? 0.0175 : 0.014) - (taxable > 20000 ? 70 : 0)), 1e-6);
});

test("gap #40 fix: Georgia's retirement exclusion counts rent, as typed or after a place's costs on Rental analysis", () => {
  const p = fam((q) => {
    q.household.state = "GA";
    q.household.people.find((x) => x.id === "p-ana").birthDate = "1958-05-20";
    q.household.people.find((x) => x.id === "p-bo").birthDate = "1959-11-02";
    q.income = [
      { id: "i-pen", name: "Ana's pension", type: "pension", personId: "p-ana", amount: 2000, period: "monthly", taxable: true },
      { id: "i-rent", name: "Duplex rent", type: "rental", personId: "p-bo", amount: 4000, period: "monthly", taxable: true },
    ];
  });
  // both 65 or older ($65,000 each): the pension (24,000) and the rent (48,000) are all left out, so nothing is taxed
  const T = yearTaxes(p, { today: TODAY });
  near(T.agi, 72000, 1);
  assert.equal(T.state, 0);
  // with the rent left out of what is counted (as before this fix) $13,000 was taxed: 72,000 − 24,000 − 30,000 − 5,000 (Cy)
  near(stateIncomeTax("GA", { year: 2026, status: "married_joint", agi: T.agi, pensions: 24000, ages: [68, 67], dependents: 1 }).tax, 0.0499 * (T.agi - 24000 - 30000 - 5000), 1e-6);
  assert.ok(0.0499 * (T.agi - 24000 - 30000 - 5000) > 600);
  // with a place on Rental analysis the rent is its result after costs, interest and depreciation, as the federal AGI has it:
  // the rent it did not match, plus that result on the return it is on
  const r = { agi: 40000, income: { taxableSocialSecurity: 0 } };
  const inc = { active: [{ type: "pension", personId: "p-ana", yearly: 24000, taxable: true }, { type: "rental", personId: "p-bo", yearly: 30000, taxable: true }] };
  const at = (rent) => stateByBrackets(p, { code: "GA", year: 2026, status: "married_joint", r, inc, rent });
  near(at({ left: 0, all: 30000, net: 16000, onId: null }), stateIncomeTax("GA", { year: 2026, status: "married_joint", agi: 40000, pensions: 24000, rental: 16000, ages: [68, 67], dependents: 1 }).tax, 1e-9);
  near(at(null), stateIncomeTax("GA", { year: 2026, status: "married_joint", agi: 40000, pensions: 24000, rental: 30000, ages: [68, 67], dependents: 1 }).tax, 1e-9);
  // the places' loss lowers what is counted (line 14 never below 0)
  near(at({ left: 0, all: 30000, net: -4000, onId: null }), stateIncomeTax("GA", { year: 2026, status: "married_joint", agi: 40000, pensions: 24000, rental: -4000, ages: [68, 67], dependents: 1 }).tax, 1e-9);
});

test("gap #40: Illinois leaves out a pension and Social Security on the Income page; the flat rule taxed them", () => {
  const p = fam((q) => {
    q.household.state = "IL";
    q.household.people.find((x) => x.id === "p-ana").birthDate = "1958-05-20";
    q.household.people.find((x) => x.id === "p-bo").birthDate = "1959-11-02";
    q.income = [
      { id: "i-pen", name: "Ana's pension", type: "pension", personId: "p-ana", amount: 2500, period: "monthly", taxable: true },
      { id: "i-ss", name: "Bo's Social Security", type: "social", personId: "p-bo", amount: 2600, period: "monthly", taxable: true },
      { id: "i-int", name: "Interest", type: "investment", amount: 400, period: "monthly", taxable: true },
    ];
  });
  const T = yearTaxes(p, { today: TODAY }), old = yearTaxes(p, { today: TODAY, brackets: false });
  // only the interest is Illinois income: 4,800 less three exemptions (Ana, Bo, Cy) and $1,000 each for the two 65 or older
  near(T.state, 0.0495 * Math.max(0, 4800 - 3 * 2925 - 2 * 1000), 1e-9);
  assert.equal(T.state, 0);
  assert.ok(old.state > 1000, `the flat rule on the whole AGI: ${old.state}`);
});

test("gap #40: filing separately, each return is worked on its own and the two are added up", () => {
  const NOV = "2026-11-02";
  const p = fam((q) => { q.household.state = "NY"; q.household.filingStatus = "married_separate"; });
  const T = yearTaxes(p, { today: NOV });
  assert.equal(T.stateKnown, true);
  // one return on the whole household's AGI would be more (New York's brackets are graduated)
  assert.ok(T.state > 0 && stateIncomeTax("NY", { year: 2026, status: "married_separate", agi: T.agi, ages: [36], dependents: 1 }).tax > T.state);
  // by hand: each return its own AGI and Social Security, its owner's pension, the $1,000 for Cy on Ana's (the adult marked
  // "Me"), on New York's single and separate table
  const r = { separateTo: "p-ana", separate: [{ personId: "p-ana", agi: 90000, income: { taxableSocialSecurity: 0 } }, { personId: "p-bo", agi: 70000, income: { taxableSocialSecurity: 0 } }] };
  const inc = { active: [{ type: "pension", personId: "p-bo", yearly: 6000, taxable: true }, { type: "salary", personId: "p-ana", yearly: 90000, taxable: true }] };
  const want = stateIncomeTax("NY", { year: 2026, status: "married_separate", agi: 90000, ages: [36], dependents: 1 }).tax
    + stateIncomeTax("NY", { year: 2026, status: "married_separate", agi: 70000, pensions: 6000, ages: [38], dependents: 0 }).tax;
  near(stateByBrackets(p, { code: "NY", year: 2026, status: "married_separate", r, inc }), want, 1e-9);
  // Ana's: (90,000 − 8,000 − 1,000) on the table: 4,191 + 5.9% × (81,000 − 80,650); Bo's: (70,000 − 8,000): 586 + 5.4% × 48,100
  near(want, 4191 + 0.059 * 350 + 586 + 0.054 * 48100, 1e-6);
  // a state the app has no brackets for: null, the caller keeps its answer
  assert.equal(stateByBrackets(p, { code: "OH", year: 2026, status: "married_separate", r, inc }), null);
});

test("gap #40: where the state's own rules give another figure than the State page's one rate, How this is worked out says so (R5)", async () => {
  const { renderPage, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const { stateWhy } = await import("./view.js");
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  const retired = (code) => fam((q) => {
    q.household.state = code;
    q.household.people.find((x) => x.id === "p-ana").birthDate = "1958-05-20";
    q.household.people.find((x) => x.id === "p-bo").birthDate = "1959-11-02";
    q.income = [
      { id: "i-pen", name: "Ana's pension", type: "pension", personId: "p-ana", amount: 2500, period: "monthly", taxable: true },
      { id: "i-ss", name: "Bo's Social Security", type: "social", personId: "p-bo", amount: 2600, period: "monthly", taxable: true },
      { id: "i-int", name: "Interest", type: "investment", amount: 400, period: "monthly", taxable: true },
    ];
  });
  // Illinois leaves the pension and Social Security out (state $0); the State page's flat rule taxes all of the AGI
  const p = retired("IL");
  const T = yearTaxes(p, { today: TODAY }), old = yearTaxes(p, { today: TODAY, brackets: false });
  assert.equal(T.state, 0); near(T.statePage, old.state, 1e-9); assert.equal(T.stateName, "Illinois");
  const d = compute(p, { today: TODAY });
  near(d.month.statePage, old.state / 12, 1e-9);
  const words = stateWhy(d.month, money);
  assert.equal(words, `Illinois income tax here, $0 a month, follows the state's own rules, such as the income it does not tax; the State tax page still uses one rate on all your income, which would come to ${money(old.state / 12)} a month.`);
  const page = await renderPage(new URL("./view.js", import.meta.url).href, p, TODAY);
  const how = page.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "how");
  assert.ok(textOf(how).includes(words), "in How this is worked out");
  assert.ok(!textOf(page.root).replace(textOf(how), "").includes("still uses one rate"), "not on the first view");
  // no sentence (and no new key): the family in Illinois (the two differ by about $1 a month), California (the State page has no
  // figure), a rate typed, and a state outside the table
  for (const plan of [fam((q) => { q.household.state = "IL"; }), fam((q) => { q.household.state = "CA"; }),
    fam((q) => { q.household.state = "IL"; q.taxes = { ...(q.taxes ?? {}), state: { rate: 0.05 } }; }), retired("AZ")]) {
    const Y = yearTaxes(plan, { today: TODAY });
    assert.ok(!("statePage" in Y) && !("stateName" in Y), plan.household.state);
    assert.ok(!("statePage" in compute(plan, { today: TODAY }).month), plan.household.state);
  }
});
