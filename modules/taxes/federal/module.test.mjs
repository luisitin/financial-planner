// The full checks for this page are in tests/tax-pages.test.mjs (fixture qa/fixtures/tax-plan.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, careExpenses, paidInYear, isCare, careInputsWith, taxInputs, ENROLL_FROM_MONTH, careAccountRule, careAccount, ratePct } from "./compute.js";
import { taxPlan } from "../../../qa/fixtures/tax-plan.mjs";
import { emptyPlan } from "../../../core/schema/migrate.js";
import { federalTax } from "../../../core/math/tax.js";

test("federal: runs on the tax fixture and on an empty plan", () => {
  const d = compute(taxPlan(), { today: "2026-09-16" });
  assert.ok(d && typeof d === "object");
  assert.ok(compute(emptyPlan(), { today: "2026-09-16" }));
});

test("federal: the 0.9% additional Medicare tax is worked on pay before pre-tax 401(k) saving", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const p = familyPlan("2026-10-30");
  p.income.find((x) => x.id === "i-ana").amount = 7600;   // 197,600 + Bo's 62,400 = 260,000 of pay; 12,220 to Ana's 401(k)
  const d = compute(p, { today: "2026-10-30" });
  assert.equal(d.inputs.medicareWages, 260000);
  assert.equal(d.inputs.wages, 260000 - 12220);
  assert.ok(Math.abs(d.result.additionalMedicare - 0.009 * 10000) < 0.01);
  const typed = familyPlan("2026-10-30"); typed.taxes.thisYear.wages = 255000;
  assert.equal(compute(typed, { today: "2026-10-30" }).inputs.medicareWages, 255000, "typed wages are taken as they are");
});

test("federal: filing separately, Social Security is taxed from the first dollar unless the spouses lived apart all year (IRC 86(c))", () => {
  const p = emptyPlan();
  p.household.filingStatus = "married_separate";
  p.taxes.thisYear.socialSecurity = 30000; p.taxes.thisYear.otherOrdinary = 5000;
  const together = compute(p, { today: "2026-10-30" });
  assert.equal(together.result.income.taxableSocialSecurity, 0.85 * (5000 + 15000));   // 17,000
  assert.ok(together.notes.some((n) => /lived apart all year/.test(n)));
  p.taxes.livedApart = true;
  const apart = compute(p, { today: "2026-10-30" });
  assert.equal(apart.livedApart, true);
  assert.equal(apart.result.income.taxableSocialSecurity, 0);   // provisional 20,000 under the single base of 25,000
  p.household.filingStatus = "married_joint";
  assert.equal(compute(p, { today: "2026-10-30" }).livedApart, false);   // the tick counts only on a separate return
});

test("federal: a year past the tables takes SSA's published wage base (2027: $192,300), later years inflate", () => {
  const p = emptyPlan();
  p.taxes.year = 2027;
  assert.equal(compute(p, { today: "2026-10-30" }).params.ssWageBase, 192300);
  p.taxes.year = 2026;
  assert.equal(compute(p, { today: "2026-10-30" }).params.ssWageBase, 184500);
  p.taxes.year = 2029;
  assert.ok(compute(p, { today: "2026-10-30" }).params.ssWageBase > 184500);
});

// --- wages, Medicare wages and the adjustments against the year's limits (README "Pay and contributions") ----------
const person = (id, role, birthDate) => ({ id, name: id === "r" ? "Rosa" : id === "k" ? "Kai" : id === "a" ? "Ana" : "Ben", role, birthDate });
function earner({ people, pay, rows = [], hsa = {}, status = "single" }) {
  const p = emptyPlan();
  p.household.filingStatus = status;
  p.household.people = people;
  p.income = Object.entries(pay).map(([id, amount]) => ({ id: `pay-${id}`, name: "Pay", type: "salary", personId: id, amount, period: "annual", growth: 0 }));
  p.accounts = rows.map(([id, type, name, owner]) => ({ id, type, name, balance: 0, ownerId: owner }));
  p.retirement.contributions = rows.map(([id, , , owner, amount, match = 0]) => ({ id: `c-${id}`, accountId: id, personId: owner, amount, period: "annual", employerMatch: match }));
  p.taxes.hsa = { ...p.taxes.hsa, ...hsa };
  return p;
}

test("federal: the health FSA comes off wages and Medicare wages, up to the year's limit (IRC 125(i), 3121(a)(5)(G); key RULES.md 10.6)", () => {
  const jo = (fsa) => compute(earner({ people: [person("k", "self", "1981-02-02")], pay: { k: 80000 }, hsa: { fsa } }), { today: "2026-10-30" });
  const d = jo(3600);   // Jo elects 3,600: 3,400 is the 2026 limit, the 200 over stays in pay
  assert.equal(d.inputs.wages, 80000 - 3400); assert.equal(d.inputs.medicareWages, 80000 - 3400);
  assert.deepEqual([d.fsa.excluded, d.fsa.over, d.fsa.limit, d.fsa.offWages], [3400, 200, 3400, 3400]);
  assert.ok(d.notes.some((n) => /FSA election is over this year's limit of \$3,400/.test(n)));
  assert.equal(jo(2000).inputs.wages, 78000);
  assert.equal(compute(earner({ people: [person("k", "self", "1981-02-02")], pay: { k: 80000 }, hsa: { fsa: 3600 } }), { today: "2025-10-30" }).fsa.excluded, 3300, "2025: Rev. Proc. 2024-40's 3,300");
});

test("federal: pre-tax 401(k) money comes off wages only up to the limit plus catch-up, Roth money first in the excess (IRC 402(g)(1)(A); RULES.md 10.1)", () => {
  // Rosa, 61 in 2026: limit 24,500 + 11,250; pre-tax 26,000 + Roth 10,000 = 36,000, 250 over, all of it Roth: nothing in pay
  const rosa = (pretax, roth) => compute(earner({ people: [person("r", "self", "1965-03-14")], pay: { r: 150000 }, rows: [["k", "401k", "401(k)", "r", pretax, 6000], ["rk", "roth", "Roth 401(k)", "r", roth]] }), { today: "2026-10-30" });
  const d = rosa(26000, 10000);
  assert.equal(d.k401.people[0].catchUp, 11250); assert.equal(d.k401.people[0].inIncome, 0); assert.equal(d.inputs.wages, 150000 - 26000);
  assert.equal(d.inputs.medicareWages, 150000, "401(k) money stays in Medicare wages (3121(v)(1)(A))");
  // all 36,000 pre-tax: the 250 over the 35,750 is pay this year
  const e = rosa(36000, 0);
  assert.equal(e.k401.people[0].inIncome, 250); assert.equal(e.inputs.wages, 150000 - 35750); assert.equal(e.pretax401k, 35750);
  assert.ok(e.notes.some((n) => /250 of pre-tax 401\(k\) money is over this year's limit/.test(n)));
  // at 45 there is no catch-up: 30,000 pre-tax leaves 5,500 in pay
  const young = compute(earner({ people: [person("k", "self", "1981-02-02")], pay: { k: 150000 }, rows: [["k1", "401k", "401(k)", "k", 30000]] }), { today: "2026-10-30" });
  assert.equal(young.inputs.wages, 150000 - 24500); assert.equal(young.k401.inIncome, 5500);
});

test("federal: the 401(k) catch-up is at most the pay left after the other deferrals (IRC 414(v)(2)(A)(ii))", () => {
  // Rosa paid 30,000 puts 30,000 pre-tax: the catch-up is 30,000 - 24,500 = 5,500, not 11,250, so all of it stays out of pay
  const p = earner({ people: [person("r", "self", "1965-03-14")], pay: { r: 30000 }, rows: [["k", "401k", "401(k)", "r", 30000]] });
  const d = compute(p, { today: "2026-10-30" });
  assert.equal(d.k401.people[0].catchUp, 5500); assert.equal(d.k401.people[0].excluded, 30000); assert.equal(d.inputs.wages, 0);
  // no pay at all: no catch-up, and the 401(k) money over the base limit is income
  p.income = [];
  const n = compute(p, { today: "2026-10-30" });
  assert.equal(n.k401.people[0].catchUp, 0); assert.equal(n.k401.people[0].inIncome, 30000 - 24500);
  // self-employed, a solo 401(k): compensation is the earned income (415(c)(3)(B), 401(c)(2)), so the business keeps
  // Rosa's whole 11,250 catch-up and nothing is taxed as an excess deferral
  p.income = [{ id: "biz", name: "Consulting", type: "business", personId: "r", amount: 90000, period: "annual", growth: 0 }];
  p.retirement.contributions[0].amount = 35750;
  const s = compute(p, { today: "2026-10-30" });
  assert.equal(s.k401.people[0].compensation, 90000); assert.equal(s.k401.people[0].pay, 0);
  assert.equal(s.k401.people[0].catchUp, 11250); assert.equal(s.k401.people[0].inIncome, 0);
  assert.ok(!s.notes.some((x) => /401\(k\) money is over/.test(x)));
  // a business that earns less than the deferrals caps it: 30,000 - 24,500 = 5,500
  p.income[0].amount = 30000;
  assert.equal(compute(p, { today: "2026-10-30" }).k401.people[0].catchUp, 5500);
});

test("federal: HSA money through pay is kept out of income and Medicare wages only up to the household's limit (IRC 106(d)(1), 223(b), 3121(a)(5)(G))", () => {
  // Kai (RULES.md 10.5): 210,000 of pay, 24,500 pre-tax 401(k), 4,400 of HSA through pay, self-only cover
  const kai = (hsa) => compute(earner({ people: [person("k", "self", "1981-02-02")], pay: { k: 210000 }, rows: [["k1", "401k", "401(k)", "k", 24500], ["h", "hsa", "HSA", "k", hsa]], hsa: { coverage: "self", contribution: hsa } }), { today: "2026-10-30" });
  const d = kai(4400);
  assert.equal(d.inputs.wages, 210000 - 24500); assert.equal(d.inputs.adjustments, 4400); assert.equal(d.result.agi, 181100);
  assert.equal(d.inputs.medicareWages, 205600); assert.ok(Math.abs(d.result.additionalMedicare - 0.009 * 5600) < 1e-9, "0.9% on 5,600 over 200,000");
  // 5,000 in: the 600 over the 4,400 limit is pay
  const o = kai(5000);
  assert.equal(o.inputs.adjustments, 4400); assert.equal(o.inputs.medicareWages, 210000 - 4400); assert.equal(o.hsa.excess, 600);
  assert.ok(o.sources.some((s) => s.key === "hsa" && s.amount === -4400 && /600 over the limit/.test(s.detail)));
  assert.ok(o.notes.some((n) => /600 of HSA money is over the limit/.test(n)));
});

test("federal: without high-deductible cover HSA money is pay, the employer's too; a spouse outside self-only cover the same (IRC 223(c)(1), Pub. 969)", () => {
  const couple = (coverage) => earner({ status: "married_joint", people: [person("a", "self", "1970-05-01"), person("b", "partner", "1974-05-01")], pay: { a: 100000, b: 60000 },
    rows: [["ha", "hsa", "HSA", "a", 3000, 1000], ["hb", "hsa", "HSA", "b", 2000, 500]], hsa: { coverage, contribution: 5000, employer: 1500 } });
  const fam = compute(couple("family"), { today: "2026-10-30" });
  assert.equal(fam.inputs.adjustments, 5000); assert.equal(fam.inputs.wages, 160000); assert.equal(fam.inputs.medicareWages, 155000);
  const none = compute(couple("none"), { today: "2026-10-30" });
  assert.equal(none.inputs.adjustments, 0); assert.equal(none.inputs.wages, 160000 + 1500, "the employer's 1,500 is pay too"); assert.equal(none.inputs.medicareWages, 161500);
  assert.equal(none.hsa.employerTaxed, 1500); assert.ok(none.notes.some((n) => /no high-deductible health plan/.test(n)));
  // self-only cover is Ana's (56: 4,400 + 1,000): Ben's 2,500 is over, of which 2,000 his pay and 500 his employer's
  const self = compute(couple("self"), { today: "2026-10-30" });
  assert.equal(self.hsa.excess, 2500); assert.equal(self.inputs.adjustments, 5000 - 2500); assert.equal(self.inputs.wages, 160000);
  assert.equal(self.result.agi, 160000 - 3000 + 500, "pay less Ana's 3,000; Ben's 2,000 is not deducted and his employer's 500 is pay");
});

test("federal: the traditional IRA deduction stops at each person's IRA limit plus catch-up (IRC 219(b)(1), (b)(5))", () => {
  const p = earner({ status: "married_joint", people: [person("a", "self", "1970-05-01"), person("b", "partner", "1984-05-01")], pay: { a: 90000, b: 40000 },
    rows: [["ia", "ira", "IRA", "a", 9000], ["ib", "ira", "IRA", "b", 7000]] });
  const d = compute(p, { today: "2026-10-30" });
  // Ana, 56: 7,500 + 1,100 = 8,600 of her 9,000; Ben, 42: all 7,000
  assert.deepEqual(d.ira.people.map((x) => x.deductible), [8600, 7000]); assert.equal(d.inputs.adjustments, 15600); assert.equal(d.ira.over, 400);
  assert.ok(d.sources.some((s) => s.key === "ira" && s.amount === -15600 && /400 over the IRA limit/.test(s.detail)));
});

test("federal: typed wages are the person's own W-2 box 1: nothing comes off them", () => {
  const p = earner({ people: [person("k", "self", "1981-02-02")], pay: { k: 80000 }, rows: [["k1", "401k", "401(k)", "k", 30000]], hsa: { fsa: 3000 } });
  p.taxes.thisYear.wages = 50000;
  const d = compute(p, { today: "2026-10-30" });
  assert.equal(d.inputs.wages, 50000); assert.equal(d.inputs.medicareWages, 50000); assert.equal(d.fsa.offWages, 0);
  assert.ok(!d.notes.some((n) => /401\(k\) money is over|FSA election is over/.test(n)));
});

test("federal: filing separately, each spouse's return holds their own pay and business; the child goes on the higher earner's (Pub. 501)", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const p = familyPlan("2026-10-30");
  p.household.filingStatus = "married_separate";
  const d = compute(p, { today: "2026-10-30" });
  const [ana, bo] = d.separate;
  assert.equal(ana.personId, "p-ana"); assert.equal(bo.personId, "p-bo");
  assert.equal(bo.selfEmployment, 7200); assert.equal(ana.selfEmployment, 0);   // the photography is Bo's
  assert.equal(ana.dependentsUnder17, 1); assert.equal(bo.dependentsUnder17, 0);   // Ana's 101,400 of pay is the larger
  assert.ok(Math.abs(ana.wages + bo.wages - d.inputs.wages) < 0.01);
  assert.ok(Math.abs(d.result.separate[0].totalTax + d.result.separate[1].totalTax - d.result.totalTax) < 0.011);
  assert.equal(d.standard, 2 * 16100);
  assert.ok(d.notes.some((n) => /two returns: Ana's and Bo's/.test(n)));
  p.household.filingStatus = "married_joint";
  assert.equal(compute(p, { today: "2026-10-30" }).separate, null);
});

test("federal: filing separately, a sale in one spouse's name is all on that spouse's return; one in neither name is split (Pub. 501; IRC 1211(b))", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { lossCarryover } = await import("./compute.js");
  const { federalTax } = await import("../../../core/math/tax.js");
  const p = familyPlan("2026-10-30");
  p.household.filingStatus = "married_separate";
  p.taxes.gains = [{ id: "g1", name: "Bo's shares", proceeds: 0, basis: 5000, held: "short", personId: "p-bo" }];
  let d = compute(p, { today: "2026-10-30" });
  const [ana, bo] = d.separate;
  assert.equal(ana.capitalLoss, 0); assert.equal(bo.capitalLoss, -1500);   // Bo's 5,000 loss: 1,500 off Bo's income
  assert.deepEqual(bo.gainTotals, { short: -5000, long: 0 });
  assert.equal(lossCarryover(d, federalTax(d.inputs, d.params)).total, 3500);
  delete p.taxes.gains[0].personId;
  d = compute(p, { today: "2026-10-30" });
  assert.deepEqual(d.separate.map((x) => x.capitalLoss), [-1500, -1500]);   // 2,500 on each return, 1,500 off each
  assert.equal(lossCarryover(d, federalTax(d.inputs, d.params)).total, 2000);
  assert.equal(d.gains.carryover.total, 2000);
});

// --- the child and dependent care credit from the plan (README "Child and dependent care credit") ------------------
const TODAY = "2026-11-02";
/** A single parent: Jo, head of household, 62,000 of pay, a child born 2022-07-15 (4 at the end of 2026), 900 a month of daycare. */
function singleParent(fn) {
  const p = emptyPlan();
  p.household.filingStatus = "head_of_household"; p.household.state = "OH";
  p.household.people = [{ id: "jo", name: "Jo", role: "self", birthDate: "1993-03-15" }, { id: "kid", name: "Kit", role: "dependent", birthDate: "2022-07-15" }];
  p.income = [{ id: "pay", name: "Jo's pay", type: "salary", personId: "jo", amount: 62000, period: "annual", growth: 0, taxable: true }];
  p.expenses = [{ id: "rent", name: "Rent", category: "housing", amount: 1300, period: "monthly" }, { id: "care", name: "Daycare", category: "childcare", amount: 900, period: "monthly" }];
  if (fn) fn(p);
  return p;
}
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("care credit: the single parent's 10,800 of daycare gives 35% of 3,000 = 1,050, its row after the child tax credit, and the walk adds up", () => {
  const d = compute(singleParent(), { today: TODAY });
  assert.deepEqual(d.inputs.care, { expenses: 10800, persons: 1, benefits: 0, earnedLow: 62000 });
  near(d.result.credits.careCredit, 1050); near(d.result.totalTax, 4188 - 2200 - 1050);
  const labels = d.steps.map((s) => s.label);
  const at = labels.indexOf("Child and dependent care credit");
  assert.equal(labels[at - 1], "Child tax credit"); assert.equal(labels[at + 1], "Federal tax");
  near(d.steps[at].amount, -1050);
  assert.equal(d.steps[at].sub, "$3,000 of your $10,800 of child care counts (the most for one child), at 35% for your income");
  // income tax, less the two credits, is the federal tax
  const step = (l) => d.steps.find((s) => s.label === l).amount;
  near(step("Income tax") + step("Child tax credit") + step("Child and dependent care credit"), step("Federal tax"));
  assert.ok(d.sources.some((s) => s.key === "care" && s.amount === 10800 && /Daycare \$10,800/.test(s.detail)));
  assert.equal(d.care.persons, 1); assert.deepEqual(d.care.kids, ["Kit"]);
  // on 26,000 of pay: 44% (50 less ceil(11,000 / 2,000) = 6 points) of 3,000 = 1,320, but the tax is 185 (1,850 taxable at
  // 10%): 185 of credit, the child credit all refundable (min(2,200, 1,700, 15% of 23,500)), the walk says why
  const low = compute(singleParent((p) => { p.income[0].amount = 26000; }), { today: TODAY });
  near(low.result.incomeTax, 185); near(low.result.credits.careCredit, 185); near(low.result.credits.refundable, 1700); near(low.result.totalTax, -1700);
  assert.equal(low.steps.find((s) => s.label === "Child and dependent care credit").sub, "$3,000 of your $10,800 of child care counts (the most for one child), at 44% for your income; only $185 fits under the tax, and none of it comes back as a refund");
});

test("care credit: the family's care is what falls in the year, the lower earner's pay caps it, and the rate is the joint one", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const d = compute(familyPlan(TODAY), { today: TODAY });
  // Daycare 1,150 a month to August 31 (8 months) and after-school care 450 a month from September 1 (4 months)
  assert.equal(d.inputs.care.expenses, 8 * 1150 + 4 * 450);
  // Bo: 62,400 of pay and 7,200 of photography less half its self-employment tax (15.3% of 92.35%, halved)
  near(d.inputs.care.earnedLow, 62400 + 7200 - 0.5 * 0.153 * 0.9235 * 7200);
  assert.equal(d.care.joint, true);
  // AGI 158,780: 35% less one point per 4,000 (or part) over 150,000 = 3 points: 32% of 3,000
  near(d.result.agi, 158780); near(d.result.credits.careCredit, 960);
  assert.ok(d.steps.some((s) => s.label === "Child and dependent care credit" && Math.abs(s.amount + 960) < 0.01));
});

test("care credit: which Expenses lines are care, and the part paid in the tax year", () => {
  const lines = [
    { id: "a", name: "Childcare and school", category: "childcare", amount: 100, period: "monthly" },   // Set up my plan's row
    { id: "b", name: "Private school", category: "childcare", amount: 1000, period: "monthly" },         // schooling: not care
    { id: "c", name: "Kids' tutoring", category: "childcare", amount: 50, period: "monthly" },
    { id: "d", name: "Nanny", category: "personal", amount: 200, period: "monthly" },                   // care by its name, any category
    { id: "e", name: "After-school care", category: "childcare", amount: 300, period: "monthly", startDate: "2026-09-01" },
    { id: "f", name: "Summer day camp", category: "fun", amount: 900, period: "once", startDate: "2026-07-01" },
    { id: "g", name: "Overnight camp", category: "childcare", amount: 2000, period: "once", startDate: "2026-07-15" },
    { id: "h", name: "Daycare", category: "childcare", amount: 500, period: "monthly", endDate: "2025-12-31" },   // ended before the year
    { id: "i", name: "Preschool", category: "other", amount: 400, period: "monthly", startDate: "2027-01-01" },  // starts after it
    { id: "j", name: "Groceries", category: "groceries", amount: 800, period: "monthly" },
    { id: "k", name: "Doggy daycare", category: "pets", amount: 150, period: "monthly" },
  ];
  const c = careExpenses({ expenses: lines }, 2026);
  assert.deepEqual(c.lines.map((x) => x.id), ["a", "d", "e", "f"]);
  assert.equal(c.total, 1200 + 2400 + 4 * 300 + 900);
  assert.equal(paidInYear({ amount: 100, period: "weekly", startDate: "2026-12-15" }, 2026), 5200 / 12);   // one month of 52 weeks
  assert.equal(paidInYear({ amount: 900, period: "once", startDate: "2025-07-01" }, 2026), 0);
});

test("care credit: who counts (under 13 for some of the year, a birth date needed), a separate return, and the hint", () => {
  // a child who turns 13 during the year counts for the part of the year before the birthday (Form 2441 instructions): born
  // 2013-06-01, so the care paid January to May counts (5 x 900 = 4,500); the 3,000 limit is not prorated: 35% x 3,000
  const teen = compute(singleParent((p) => { p.household.people[1].birthDate = "2013-06-01"; }), { today: TODAY });
  assert.equal(teen.care.persons, 1); assert.equal(teen.care.expenses, 4500); assert.equal(teen.care.expensesAll, 10800);
  near(teen.result.credits.careCredit, 1050);
  assert.ok(teen.notes.some((n) => /Kit turns 13 in 2026, so only the care paid before the birthday counts for the child care credit: \$4,500 of the \$10,800/.test(n)));
  // born 2013-05-10: January to April and 9 of May's 31 days, 4 x 900 + 900 x 9 / 31
  near(compute(singleParent((p) => { p.household.people[1].birthDate = "2013-05-10"; }), { today: TODAY }).care.expenses, 3600 + 900 * 9 / 31, 1e-9);
  // 13 on January 1, or 13 all year: no qualifying child, no credit, and a note says why
  for (const born of ["2013-01-01", "2012-07-15"]) {
    const old = compute(singleParent((p) => { p.household.people[1].birthDate = born; }), { today: TODAY });
    assert.equal(old.inputs.care, undefined); assert.equal(old.result.credits.careCredit, 0); assert.equal(old.care.persons, 0);
    assert.ok(old.notes.some((n) => /no child on the People page is under 13 in 2026, so it does not count for the child care credit/.test(n)), born);
  }
  // no child on People at all: a note asks for one
  const nobody = compute(singleParent((p) => { p.household.people = p.household.people.filter((x) => x.role !== "dependent"); }), { today: TODAY });
  assert.equal(nobody.result.credits.careCredit, 0); assert.ok(nobody.notes.some((n) => /no child is on the People page, so the child care credit is not counted/.test(n)));
  // no birth date: not counted, and a note asks for it
  const undated = compute(singleParent((p) => { delete p.household.people[1].birthDate; }), { today: TODAY });
  assert.equal(undated.result.credits.careCredit, 0); assert.ok(undated.notes.some((n) => /Kit has no birth date on the People page/.test(n)));
  // married filing separately: none (IRC 21(e)(2)), and the page says why and what to look at instead
  const sep = compute(singleParent((p) => { p.household.filingStatus = "married_separate"; }), { today: TODAY });
  assert.equal(sep.result.credits.careCredit, 0); assert.ok(sep.notes.some((n) => /Filing separately, the child care credit is not allowed.*head of household/.test(n)));
  assert.ok(!sep.steps.some((s) => s.label === "Child and dependent care credit"));
  // filing jointly with only one adult on People: the spouse's earned income is not known (21(d)(1)(B)), so no credit, a note
  const joint1 = compute(singleParent((p) => { p.household.filingStatus = "married_joint"; }), { today: TODAY });
  assert.equal(joint1.care.spouseUnknown, true); assert.equal(joint1.inputs.care.earnedLow, 0); assert.equal(joint1.result.credits.careCredit, 0);
  assert.ok(joint1.notes.some((n) => /lists only one adult, so the credit is not counted. Add your spouse there/.test(n)));
  // a child under 13 and no care on Expenses: no credit, and what the page's hint keys on
  const none = compute(singleParent((p) => { p.expenses = p.expenses.filter((x) => x.id !== "care"); }), { today: TODAY });
  assert.equal(none.care.persons, 1); assert.equal(none.care.expenses, 0); assert.equal(none.care.expensesAll, 0); assert.equal(none.inputs.care, undefined);
  assert.ok(!none.steps.some((s) => s.label === "Child and dependent care credit"));
});

test("care credit: a child care account comes off the 3,000 and off wages (Form 2441 lines 25, 26 and 29; example B)", async () => {
  const fsa = (b, today = TODAY) => compute(singleParent((p) => { p.whatIfs = { benefits: { jo: b } }; }), { today });
  // 2,000 for 2026: wages 62,000 - 2,000 = 60,000, taxable 35,850, tax 1,770 + 12% x 18,150 = 3,948; the credit
  // (3,000 - 2,000) x 35% = 350; the child credit 2,200: 1,398
  const two = fsa({ dcfsaElect: 2000, planYear: 2026 });
  assert.equal(two.inputs.care.benefits, 2000); near(two.result.credits.careCredit, 350);
  assert.equal(two.inputs.wages, 60000); assert.equal(two.inputs.medicareWages, 60000); near(two.result.totalTax, 3948 - 350 - 2200);
  assert.match(two.steps.find((s) => s.label === "Child and dependent care credit").sub, /\$3,000 for one child, less the \$2,000 your child care account pays\), at 35%/);
  assert.ok(two.sources.some((x) => x.key === "wages" && /less the \$2,000 child care account/.test(x.detail)));
  // 5,000 for 2026 (the research spec's example B): AGI 57,000, no credit (3,000 - 5,000 < 0), tax 3,588 - 2,200 = 1,388
  const five = fsa({ dcfsaElect: 5000, planYear: 2026 });
  near(five.result.agi, 57000); assert.equal(five.result.credits.careCredit, 0); near(five.result.totalTax, 1388);
  assert.deepEqual(["elected", "forfeited", "excluded", "taxedAsPay"].map((k) => five.care.account[k]), [5000, 0, 5000, 0]);
  // the walk says why there is no credit, at 0, and still adds up
  const row = five.steps.find((s) => s.label === "Child and dependent care credit");
  assert.equal(row.amount, 0); assert.equal(row.sub, "none: the $5,000 your child care account pays is more than the $3,000 limit for one child, and that money already skips tax");
  // a plan takes at most 7,500 (129(a)(2)(A)): 20,000 typed is 7,500 in the account, all of it out of income (10,800 of
  // care), wages 54,500, and a note says only 7,500 is counted
  const big = fsa({ dcfsaElect: 20000, planYear: 2026 });
  assert.equal(big.inputs.care.benefits, 7500); assert.equal(big.inputs.wages, 62000 - 7500); assert.equal(big.care.account.taxedAsPay, 0);
  assert.ok(big.notes.some((n) => /set to \$20,000 on Benefits elections; a plan takes at most \$7,500 a year/.test(n)));
  // no plan year typed: Benefits elections' own (next year's from October), as the Paycheck page counts it. On 2026-11-02
  // the account is 2027's: the 2026 tax keeps its 1,050 credit and 62,000 of wages, and a note says why
  const later = fsa({ dcfsaElect: 5000 });
  assert.equal(later.inputs.care.benefits, 0); assert.equal(later.inputs.wages, 62000); near(later.result.credits.careCredit, 1050); near(later.result.totalTax, 938);
  assert.ok(later.notes.some((n) => /The child care account on Benefits elections is chosen for 2027, so it is not counted in 2026's tax/.test(n)));
  near(fsa({ dcfsaElect: 2000, planYear: 2027 }).result.credits.careCredit, 1050);
  // in April the page chooses for this year: counted
  assert.equal(fsa({ dcfsaElect: 2000 }, "2026-04-15").inputs.care.benefits, 2000);
  // typed wages are W-2 box 1, which already leaves the account out: nothing more comes off
  const typedW = compute(singleParent((p) => { p.taxes.thisYear = { wages: 57000 }; p.whatIfs = { benefits: { jo: { dcfsaElect: 5000, planYear: 2026 } } }; }), { today: TODAY });
  assert.equal(typedW.inputs.wages, 57000); assert.equal(typedW.inputs.care.benefits, 5000); assert.equal(typedW.result.credits.careCredit, 0);
  // the Benefits page's own rule for the plan year matches this one
  const { DEFAULTS } = await import("../../career/benefits/compute.js");
  assert.equal(ENROLL_FROM_MONTH, DEFAULTS.enrollFromMonth);
});

test("child care account: elected beyond the care is lost, not taxed (Form 2441 line 14); Jo with 1,800 of care and 5,000", () => {
  // 150 a month of care is 1,800: line 12 = 5,000, line 14 (forfeited) = 3,200, line 15 = 1,800, line 25 (excluded) = 1,800,
  // line 26 = 0. Wages 62,000 - 1,800 - 3,200 = 57,000 (the 3,200 is never paid), taxable 32,850, tax 1,770 + 12% x 15,150 =
  // 3,588. The credit: 3,000 - 1,800 = 1,200 of limit, but the care left after the account is 0: none. Less the 2,200 child
  // credit: 1,388 (the reviewer's figure; the app said 1,772, the 3,200 taxed as pay)
  const d = compute(singleParent((p) => { p.expenses[1].amount = 150; p.whatIfs = { benefits: { jo: { dcfsaElect: 5000, planYear: 2026 } } }; }), { today: TODAY });
  const A = d.care.account;
  assert.deepEqual([A.elected, A.forfeited, A.received, A.excluded, A.taxedAsPay], [5000, 3200, 1800, 1800, 0]);
  assert.equal(d.inputs.wages, 57000); assert.equal(d.inputs.medicareWages, 57000);
  near(d.result.incomeTax, 3588); assert.equal(d.result.credits.careCredit, 0); near(d.result.totalTax, 1388);
  assert.ok(d.notes.some((n) => n.startsWith("You would lose $3,200 of the $5,000 in the child care account: only $1,800 of care for a child is on the Expenses page")));
  assert.ok(!d.notes.some((n) => /taxed as wages/.test(n)), "nothing is taxed as wages");
  // the walk has the credit's row at 0 and says the account pays all the care (the reviewer's money #7)
  assert.equal(d.steps.find((s) => s.label === "Child and dependent care credit").sub, "none: your child care account pays all $1,800 of the care, and that money already skips tax; care the account pays cannot count again");
  assert.ok(d.sources.some((x) => x.key === "wages" && /less the \$1,800 child care account, less \$3,200 of it that would be lost/.test(x.detail)));
  // no care on Expenses at all: all 5,000 is lost, wages 57,000, the same 1,388, and the note asks for the care
  const none = compute(singleParent((p) => { p.expenses = p.expenses.filter((x) => x.id !== "care"); p.whatIfs = { benefits: { jo: { dcfsaElect: 5000, planYear: 2026 } } }; }), { today: TODAY });
  assert.equal(none.care.account.forfeited, 5000); assert.equal(none.inputs.wages, 57000); near(none.result.totalTax, 1388);
  assert.ok(none.notes.some((n) => /no care for a child is on the Expenses page. The account only pays back care, so you would lose the \$5,000/.test(n)));
});

test("child care account: the reviewer's case #1 (2025, head of household, 120,000 of pay, 3,000 account, 300 of care)", () => {
  // Form 2441 lines 12 / 14 / 15 / 25 = 3,000 / 2,700 / 300 / 300: wages 117,000; 2025 head of household: standard deduction
  // 23,625, taxable 93,375, tax 1,700 + 12% x 47,850 + 22% x 28,525 = 13,717.50; no care credit (the account pays the 300);
  // less the 2,200 child credit: 11,517.50 (the app said 12,111.50)
  const d = compute(singleParent((p) => {
    p.taxes.year = 2025; p.income[0].amount = 120000; p.expenses[1].amount = 25;
    p.whatIfs = { benefits: { jo: { dcfsaElect: 3000, planYear: 2025 } } };
  }), { today: TODAY });
  const A = d.care.account;
  assert.deepEqual([A.elected, A.forfeited, A.received, A.excluded, A.taxedAsPay, A.limit], [3000, 2700, 300, 300, 0, 5000]);
  assert.equal(d.inputs.wages, 117000); near(d.result.incomeTax, 13717.5); assert.equal(d.result.credits.careCredit, 0); near(d.result.totalTax, 11517.5);
});

test("child care account: separate returns share the care (case #76) and each return has its own 3,750", async () => {
  // case #76: 40,000 with a 2,000 account and 25,000 with a 5,000 account, filing separately; preschool 150 a month May to
  // December = 1,200 of care. The care is shared by the elections (2/7 and 5/7): 342.86 and 857.14; each return keeps that
  // out of income (both under 3,750 and the lower earner's 20,000), 1,200 in all (the app kept 2,400); the rest is lost
  const p = emptyPlan();
  p.household.filingStatus = "married_separate";
  p.household.people = [{ id: "a", name: "Al", role: "self", birthDate: "1990-01-01" }, { id: "b", name: "Bea", role: "partner", birthDate: "1991-01-01" }, { id: "k", name: "Kit", role: "dependent", birthDate: "2022-07-15" }];
  p.income = [{ id: "pa", name: "Al's pay", type: "salary", personId: "a", amount: 40000, period: "annual", taxable: true }, { id: "pb", name: "Bea's pay", type: "salary", personId: "b", amount: 25000, period: "annual", taxable: true }];
  p.expenses = [{ id: "pre", name: "Preschool", category: "childcare", amount: 150, period: "monthly", startDate: "2026-05-01" }];
  p.whatIfs = { benefits: { a: { dcfsaElect: 2000, planYear: 2026 }, b: { dcfsaElect: 5000, planYear: 2026 } } };
  const d = compute(p, { today: TODAY });
  const A = d.care.account, al = A.people.find((x) => x.id === "a"), bea = A.people.find((x) => x.id === "b");
  near(A.care, 1200); near(A.excluded, 1200); near(A.forfeited, 5800); assert.equal(A.taxedAsPay, 0);
  near(al.excluded, 1200 * 2 / 7); near(bea.excluded, 1200 * 5 / 7);
  const ret = (id) => d.inputs.separate.find((x) => x.personId === id);
  near(ret("a").wages, 38000); near(ret("b").wages, 20000);   // pay less the account's money (kept out, or lost)
  assert.ok(!d.notes.some((n) => /over|taxed as wages/.test(n)));
  // the family filing separately, 3,750 each: with 11,000 of care each return keeps all 3,750 out and nothing is taxed (no
  // "over the limit" note: the 3,750 is each return's); with only 1,800 of care, 900 each stays out and 2,850 each is lost
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const fam = (fn) => { const q = familyPlan(TODAY); q.household.filingStatus = "married_separate"; q.whatIfs = { benefits: { "p-ana": { dcfsaElect: 3750, planYear: 2026 }, "p-bo": { dcfsaElect: 3750, planYear: 2026 } } }; if (fn) fn(q); return compute(q, { today: TODAY }); };
  const full = fam();
  assert.deepEqual(full.care.account.people.map((x) => [x.excluded, x.taxedAsPay, x.forfeited]), [[3750, 0, 0], [3750, 0, 0]]);
  assert.ok(!full.notes.some((n) => /over this year's limit|over the 3,750|taxed as wages/.test(n)), "no false over-the-limit note");
  const small = fam((q) => { q.expenses = q.expenses.filter((x) => !/care/i.test(x.name)).concat([{ id: "c", name: "Daycare", category: "childcare", amount: 150, period: "monthly" }]); });
  assert.deepEqual(small.care.account.people.map((x) => [x.excluded, x.forfeited]), [[900, 2850], [900, 2850]]);
  assert.ok(small.sources.some((x) => x.key === "wages" && /less the \$1,800 child care account, less \$5,700 of it that would be lost/.test(x.detail)));
  // Ana at 5,000 on a separate return: 3,750 stays out, 1,250 is taxed as pay on her return, and the note says so
  const over = fam((q) => { q.whatIfs.benefits["p-ana"].dcfsaElect = 5000; q.whatIfs.benefits["p-bo"].dcfsaElect = 0; });
  assert.deepEqual(over.care.account.people.map((x) => [x.excluded, x.taxedAsPay]), [[3750, 1250], [0, 0]]);
  assert.ok(over.notes.some((n) => n === "Ana's child care account pays $5,000 of care, over the $3,750 a separate return can keep out of income: $1,250 of it is taxed as wages on Ana's return."));
});

test("child care account: the rule by hand (careAccountRule): shared care, the household limit, the lower earner", () => {
  // joint, Ana 5,000 and Bo 5,000, 11,000 of care: 10,000 received, the household limit 7,500 shared 3,750 each, 2,500 taxed
  const j = careAccountRule({ people: [{ id: "a", typed: 5000, earned: 90000, filer: true }, { id: "b", typed: 5000, earned: 60000 }], care: 11000, joint: true, limit: 7500, planMax: 7500 });
  assert.deepEqual([j.received, j.excluded, j.taxedAsPay, j.forfeited, j.overLimit], [10000, 7500, 2500, 0, true]);
  assert.deepEqual(j.people.map((x) => x.excluded), [3750, 3750]);
  // joint with a spouse who earns nothing: none of it stays out (129(b)(1)(B)); it is all taxed as pay
  const z = careAccountRule({ people: [{ id: "a", typed: 5000, earned: 90000, filer: true }, { id: "b", typed: 0, earned: 0 }], care: 11000, joint: true, limit: 7500 });
  assert.deepEqual([z.excluded, z.taxedAsPay, z.earnedCapped], [0, 5000, true]);
  // a single filer: her own earned income (line 18 leaves the account's money out: 6,000 - 2,000 = 4,000 caps it)
  const s1 = careAccountRule({ people: [{ id: "a", typed: 5000, earned: 9000, filer: true }], care: 11000, limit: 7500 });
  assert.deepEqual([s1.excluded, s1.taxedAsPay], [4000, 1000]);
  // separate: each return its own 3,750; the care shared by the elections, never counted twice
  const m = careAccountRule({ people: [{ id: "a", typed: 3750, earned: 90000 }, { id: "b", typed: 3750, earned: 60000 }], care: 1800, separate: true, limit: 3750 });
  assert.deepEqual(m.people.map((x) => [x.care, x.excluded, x.forfeited]), [[900, 900, 2850], [900, 900, 2850]]);
  assert.equal(m.overLimit, false);
});

test("child care account: careAccount reads the same rule for a year; the walk's and the hero's rate share one rounding", () => {
  const p = singleParent((q) => { q.whatIfs = { benefits: { jo: { dcfsaElect: 5000, planYear: 2027 } } }; });
  assert.equal(careAccount(p, { today: TODAY }).excluded, 0, "2026: the account is 2027's");
  const a27 = careAccount(p, { year: 2027, today: TODAY });
  assert.deepEqual([a27.year, a27.elected, a27.excluded, a27.limit], [2027, 5000, 5000, 7500]);
  // 4,268 of 88,000 is exactly 4.85%: "4.9%" in the walk and on the page (the reviewer's page #10: the walk said 4.9%, the
  // hero 4.8%)
  assert.equal(ratePct(4268 / 88000), "4.9%"); assert.equal(ratePct(0.0485), "4.9%"); assert.equal(ratePct(0.05749), "5.7%");
  const high = compute(singleParent((q) => { q.income[0].amount = 88000; }), { today: TODAY });
  near(high.result.totalTax, 4268); assert.match(high.steps.find((s) => s.label === "Federal tax").sub, /^4\.9% of income/);
});

test("care credit: the next dollar's reason is the care credit when it sets the cost (the reviewer's page #5)", () => {
  // 30,000: income tax 585 (5,850 taxable at 10%), a care credit of 44% x 3,000 capped at the 585: more pay, more tax, more
  // credit: the next dollar costs 0, and the credit is the reason (careSets "covers"), not the 10% bracket
  const low = compute(singleParent((p) => { p.income[0].amount = 30000; }), { today: TODAY });
  near(low.result.incomeTax, 585); near(low.result.credits.careCredit, 585); assert.equal(low.nextDollar, 0); assert.equal(low.careSets, "covers");
  near(low.nextDollarNoCare, 0.1, 1e-9);
  // 88,000: the credit getting smaller sets it (13.5 cents over the 12% bracket)
  assert.equal(compute(singleParent((p) => { p.income[0].amount = 88000; }), { today: TODAY }).careSets, "falls");
  // 62,000: the credit does not move it (35% flat to 75,000): the bracket is the reason
  assert.equal(compute(singleParent(), { today: TODAY }).careSets, null);
  // the walk ends below zero when refundable credits are more than the tax, and says so
  assert.equal(low.steps.find((s) => s.label === "Federal tax").sub, "the credits are more than the tax: $1,700 comes back as a refund; the next dollar costs 0¢");
});

test("care credit: a 14-year-old's care is not said to be for the credit (the reviewer's page #8)", () => {
  const teen = compute(singleParent((p) => { p.household.people[1].birthDate = "2012-05-01"; }), { today: TODAY });
  const src = teen.sources.find((x) => x.key === "care");
  assert.ok(!/for the child care credit/.test(src.detail), src.detail);
  assert.equal(src.detail, "Expenses page (Daycare $10,800); it does not count here: the note above says why");
});

test("care credit: a separate return takes each spouse's own child care account off their own wages, up to 3,750", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const p = familyPlan(TODAY); p.household.filingStatus = "married_separate";
  p.whatIfs = { benefits: { "p-ana": { dcfsaElect: 5000, planYear: 2026 }, "p-bo": { dcfsaElect: 1000, planYear: 2026 } } };
  const d = compute(p, { today: TODAY });
  const ana = d.inputs.separate.find((x) => x.personId === "p-ana"), bo = d.inputs.separate.find((x) => x.personId === "p-bo");
  const q = familyPlan(TODAY); q.household.filingStatus = "married_separate";
  const d0 = compute(q, { today: TODAY });
  const ana0 = d0.inputs.separate.find((x) => x.personId === "p-ana"), bo0 = d0.inputs.separate.find((x) => x.personId === "p-bo");
  near(ana0.wages - ana.wages, 3750); near(bo0.wages - bo.wages, 1000);
  // Medicare wages (box 5): the whole 5,000 election is out of them, not only the 3,750 kept out of income (IRC 3121(a)(18);
  // care fourth pass: the part over the limit is taxed as pay for income tax only, Form 2441 line 26)
  near(ana0.medicareWages - ana.medicareWages, 5000);
  assert.equal(d.result.credits.careCredit, 0, "no credit on a separate return");
  near(d.inputs.wages, ana.wages + bo.wages);
});

test("care credit: names that are care and names that are not (Pub. 503)", () => {
  const is = (name, category = "childcare") => isCare({ name, category });
  for (const n of ["After school care", "After school program", "Before school care", "Pre school", "Kids club after school", "Afterschool", "After-school care", "Preschool tuition", "Nursery school", "Day care", "Daycare", "Childcare and school", "Nanny", "Babysitter", "Au pair", "Summer day camp", "Summer camp", "Care for Kit", "Sitter"]) assert.equal(is(n), true, n);
  for (const n of ["Child support", "Diapers and formula", "Soccer and activities", "Private school", "School tuition", "Kids' tutoring", "Piano lessons", "Summer school", "Overnight camp", "Kindergarten"]) assert.equal(is(n), false, n);
  assert.equal(is("Doggy daycare", "other"), false); assert.equal(is("Dog day care", "pets"), false); assert.equal(is("Adult day care for Mom", "other"), false);
  assert.equal(is("Elder care", "other"), false); assert.equal(is("Garden nursery", "home"), false); assert.equal(is("Nanny", "personal"), true);
  // the reviewer's lines on the single parent's plan, each 0 of credit
  for (const [name, category, amount] of [["Child support", "childcare", 400], ["Diapers and formula", "childcare", 120], ["Soccer and activities", "childcare", 120], ["Doggy daycare", "other", 300], ["Adult day care for Mom", "other", 600]]) {
    const d = compute(singleParent((p) => { p.expenses = [{ id: "x", name, category, amount, period: "monthly" }]; }), { today: TODAY });
    assert.equal(d.result.credits.careCredit, 0, name);
  }
  for (const name of ["After school care", "After school program", "Before school care", "Pre school", "Kids club after school"]) {
    near(compute(singleParent((p) => { p.expenses[1].name = name; }), { today: TODAY }).result.credits.careCredit, 1050);
  }
});

test("care credit: the next dollar's cost does not jump with the credit's steps (over whole steps of 2,000 or 4,000)", async () => {
  // head of household with daycare at 86,500 to 89,500 of pay: in the 2026 phase-down (a point per 2,000 over 75,000) the
  // 1,000 probe lands on a step every other 1,000 (12 or 15 cents); over 2,000 it is 12% + 30 / 2,000 = 13.5 cents each time
  const at = (pay) => compute(singleParent((p) => { p.income[0].amount = pay; }), { today: TODAY });
  for (const pay of [86500, 87500, 88500, 89500]) { const d = at(pay); near(d.nextDollar, 0.12 + 30 / 2000, 1e-9); assert.equal(d.careFalls, true); }
  assert.ok(Math.abs(at(86500).marginal - at(87500).marginal) > 0.02, "the 1,000 probe (marginal, read by other pages) still differs");
  // joint: over 4,000 (one step of 30 on one child's 3,000); `marginal` stays the 1,000 probe's 22%
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const d = compute(familyPlan(TODAY), { today: TODAY });
  near(d.nextDollar, 0.22 + 30 / 4000, 1e-9); near(d.marginal, 0.22, 1e-9);
  // no care: the same figure as before
  const none = compute(singleParent((p) => { p.expenses = []; }), { today: TODAY });
  assert.equal(none.nextDollar, none.marginal); assert.equal(none.careFalls, false);
});

test("care credit: careInputsWith works the account's rule and the lower earner again for a what-if", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const ti = taxInputs(familyPlan(TODAY), { today: TODAY });
  const bo = ti.care.earnedPeople.find((x) => x.id === "p-bo");
  const same = careInputsWith(ti);
  assert.deepEqual({ expenses: same.expenses, persons: same.persons, benefits: same.benefits, earnedLow: same.earnedLow }, ti.inputs.care); assert.equal(same.wagesChange, 0);
  assert.equal(careInputsWith(ti, { "p-bo": { pay: 0, business: 0 } }).earnedLow, 0);
  near(careInputsWith(ti, { "p-bo": { pay: 1000 } }).earnedLow, 1000 + bo.business, 1e-9);
  // Ana's 5,000 account: with Bo at no pay none of it stays out (wages up 5,000 against the plan where it does)
  const p = familyPlan(TODAY); p.whatIfs = { benefits: { "p-ana": { dcfsaElect: 5000, planYear: 2026 } } };
  const t5 = taxInputs(p, { today: TODAY });
  assert.equal(t5.care.account.excluded, 5000);
  const zero = careInputsWith(t5, { "p-bo": { pay: 0, business: 0 } });
  // the plan has 5,000 off wages; with Bo at 0 none of it stays out: taxed as pay, so the wages go back up by 5,000
  assert.deepEqual([zero.benefits, zero.wagesChange, zero.account.taxedAsPay, zero.account.off], [0, 5000, 5000, 0]);
  // elections in place of the plan's: none
  const none = careInputsWith(t5, {}, {});
  assert.deepEqual([none.benefits, none.wagesChange], [0, 5000]);
  assert.equal(careInputsWith({ inputs: {} }), null);
});

// --- care fourth pass (2026-11-02) ------------------------------------------------------------------------------------------
/** A stand-in for the UI kit: text only, enough to read what a view says. */
function stubUi() {
  const node = (tag, kids = []) => { const x = { tag, kids: [], style: {}, append(...k) { for (const c of k.flat(Infinity)) if (c !== null && c !== undefined && c !== false) x.kids.push(c); }, prepend(...k) { x.append(...k); }, remove() {}, querySelector() { return null; }, scrollIntoView() {}, get textContent() { return x.kids.map((c) => (typeof c === "object" ? c.textContent : String(c))).join(" "); } }; x.append(...kids); return x; };
  const isAttrs = (a) => a && typeof a === "object" && !Array.isArray(a) && !("kids" in a);
  return { node, ui: { h: (tag, a, ...k) => node(tag, isAttrs(a) ? k : [a, ...k]), card: (t, ...k) => node("card", [t, ...k]), button: (l) => node("button", [l]), notice: (lv, t) => node("notice", [t]), row: (...k) => node("row", k), stat: (l, v, s) => node("stat", [l, v, s]), form: () => node("form"), field: (l, c, help) => node("field", [l, c, help]), moneyBox: () => ({ box: node("money"), input: node("input") }), moneyValue: () => null } };
}
async function pageText(plan, today = TODAY) {
  const { render } = await import("./view.js");
  const fmt = await import("../../../core/format.js");
  const { node, ui } = stubUi();
  const root = node("root");
  render(root, { ui, fmt: { ...fmt, today: () => today }, plan, store: { update() {} } });
  return root.textContent.replace(/\s+/g, " ");
}

test("care fourth pass: the whole election is out of Medicare wages; only income tax adds back the part over the household's limit (oracle #243)", () => {
  // 2026 joint: 260,000 of pay with 9,000 typed (a plan takes 7,500) and 80,000 with 7,500; 20,400 of care for one child.
  // W-2 box 5 leaves out each plan's 7,500 (IRC 3121(a)(18); box 10 instructions): Medicare wages 340,000 - 15,000 = 325,000,
  // and the 0.9% is 0.9% x 75,000 = 675.00 (the page said 742.50, worked on 332,500). For income tax only 7,500 stays out
  // (Form 2441 line 26): wages 332,500
  const p = emptyPlan();
  p.household.filingStatus = "married_joint";
  p.household.people = [{ id: "pa", name: "Pat", role: "self", birthDate: "1988-06-15" }, { id: "pb", name: "Sam", role: "partner", birthDate: "1989-06-15" }, { id: "k0", name: "Kid", role: "dependent", birthDate: "2023-10-27" }];
  p.income = [{ id: "pay-pa", name: "Pay", personId: "pa", type: "salary", amount: 260000, period: "annual", growth: 0, taxable: true }, { id: "pay-pb", name: "Pay", personId: "pb", type: "salary", amount: 80000, period: "annual", growth: 0, taxable: true }];
  p.expenses = [{ id: "x0", name: "Nanny", category: "childcare", period: "monthly", amount: 1400, startDate: "", endDate: "" }, { id: "x1", name: "Preschool", category: "childcare", period: "monthly", amount: 400, startDate: "2026-04-01", endDate: "" }];
  p.whatIfs = { benefits: { pa: { dcfsaElect: 9000, planYear: 2026 }, pb: { dcfsaElect: 7500, planYear: 2026 } } };
  p.taxes = { ...(p.taxes ?? {}), year: 2026 };
  const d = compute(p, { today: "2026-02-02" });
  assert.equal(d.inputs.medicareWages, 325000); assert.equal(d.inputs.wages, 332500);
  near(d.result.additionalMedicare, 675, 1e-9);
  // on a separate return each spouse's own whole election (Ana's 5,000, not the 3,750 kept out of income): the separate-return test above
});

test("care fourth pass: the household's excess over the limit is split by the elections, and the note says the split", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const p = familyPlan(TODAY); p.whatIfs = { benefits: { "p-ana": { dcfsaElect: 5000, planYear: 2026 }, "p-bo": { dcfsaElect: 3000, planYear: 2026 } } };
  const d = compute(p, { today: TODAY });
  const A = d.care.account;
  near(A.taxedAsPay, 500, 1e-9);
  near(A.people.find((x) => x.id === "p-ana").taxedAsPay, 312.5, 1e-9); near(A.people.find((x) => x.id === "p-bo").taxedAsPay, 187.5, 1e-9);
  assert.ok(d.notes.some((n) => n.includes("$500 of it is taxed as wages (Ana $313, Bo $188, by what each put in)")), d.notes.join(" | "));
  // the walk names both accounts and what they pay (it said "the 7,500 your child care account pays")
  const row = d.steps.find((s) => s.label === "Child and dependent care credit");
  assert.equal(row.amount, 0);
  assert.equal(row.sub, "none: Ana's and Bo's child care accounts pay $8,000 of the care ($7,500 of it free of tax), more than the $3,000 limit for one child");
  // one account keeps its words
  const one = familyPlan(TODAY); one.whatIfs = { benefits: { "p-ana": { dcfsaElect: 5000, planYear: 2026 } } };
  assert.match(compute(one, { today: TODAY }).steps.find((s) => s.label === "Child and dependent care credit").sub, /^none: the \$5,000 your child care account pays is more than the \$3,000 limit for one child/);
});

test("care fourth pass: a separate return has no 'for the child care credit' labels; an account with no care says its money would be lost", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const mfs = familyPlan(TODAY); mfs.household.filingStatus = "married_separate";
  const d = compute(mfs, { today: TODAY });
  const care = d.sources.find((s) => s.key === "care");
  assert.ok(!/for the child care credit/.test(care.detail), care.detail);
  assert.match(care.detail, /a separate return gets no child care credit for it/);
  const text = await pageText(mfs);
  assert.ok(!text.includes("for the child care credit"), text.match(/.{80}for the child care credit.{40}/)?.[0]);
  assert.ok(text.includes("1 under 13 at the end of the year. Filing married filing separately"));
  // the joint return keeps them
  assert.ok((await pageText(familyPlan(TODAY))).includes("1 under 13 at the end of the year, for the child care credit"));
  // Jo with a 5,000 account and no care on Expenses: no promise of a credit (with the account it stays 0); the account's money
  // would be lost (the page said "Add it on Expenses and the child care credit comes off your tax")
  const noCare = singleParent((p) => { p.expenses = p.expenses.filter((x) => x.id !== "care"); p.whatIfs = { benefits: { jo: { dcfsaElect: 5000, planYear: 2026 } } }; });
  const t = await pageText(noCare);
  assert.ok(t.includes("Paying for child care so you can work? Add it on Expenses: the child care account pays it back. With no care to pay, the $5,000 in the account would be lost."), t.match(/Paying for child care.{200}/)?.[0]);
  assert.ok(!t.includes("the child care credit comes off your tax"));
  assert.ok(!t.includes("Care the account does not pay can still count"), "5,000 uses up the 3,000 limit for one child");
  // a smaller account leaves room under the 3,000: care it does not pay can still count
  const small = singleParent((p) => { p.expenses = p.expenses.filter((x) => x.id !== "care"); p.whatIfs = { benefits: { jo: { dcfsaElect: 1000, planYear: 2026 } } }; });
  assert.ok((await pageText(small)).includes("Care the account does not pay can still count for the child care credit."));
  // no account: the credit hint as before
  const plain = singleParent((p) => { p.expenses = p.expenses.filter((x) => x.id !== "care"); });
  assert.ok((await pageText(plain)).includes("Add it on Expenses and the child care credit comes off your tax."));
});

test("care fourth pass: the Federal estimate's two returns add up to the tax above, the business's tax on its owner's return", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const p = familyPlan(TODAY); p.household.filingStatus = "married_separate";
  p.whatIfs = { benefits: { "p-ana": { dcfsaElect: 3750, planYear: 2026 }, "p-bo": { dcfsaElect: 3750, planYear: 2026 } } };
  const text = await pageText(p);
  // the hero says 14,282 (the law), and the returns 7,765 + 6,518 (Bo's 5,500 of income tax and 1,017 of self-employment tax)
  assert.ok(text.includes("About $14,282 of federal tax for 2026"), text.slice(0, 300));
  assert.ok(text.includes("Ana's return $7,765"), text.match(/Two returns.{300}/)?.[0]);
  assert.ok(text.includes("Bo's return $6,518"));
  assert.ok(text.includes("with the business on this return: $5,500 of income tax and $1,017 of self-employment tax"));
});

test("care fourth pass: one next-dollar figure (nextDollarOf) for the Federal estimate, Brackets and the Tax report", async () => {
  const { nextDollarOf } = await import("./compute.js");
  const { compute: brackets } = await import("../brackets/compute.js");
  const { compute: report } = await import("../../reports/tax/compute.js");
  // Jo at 88,000: the 12% bracket and 30 of credit lost for each 2,000 over 75,000 (IRC 21(a)(2)): 13.5 cents, "14%"; the
  // 1,000 probe (`marginal`) says 12%
  const p = singleParent((q) => { q.income[0].amount = 88000; });
  const d = compute(p, { today: TODAY });
  near(d.nextDollar, 0.135, 1e-9); near(d.marginal, 0.12, 1e-9);
  near(nextDollarOf(d.inputs, d.params), d.nextDollar, 1e-12);
  near(brackets(p, { today: TODAY }).marginal, d.nextDollar, 1e-12);
  // Brackets says why the next dollar is above the bracket: the child care credit getting smaller, as the Federal estimate
  // says (it said "benefits or gains get pulled along"); without the care the same income's next dollar is the bracket's
  assert.equal(brackets(p, { today: TODAY }).careMoves, true);
  const { render: bracketsView } = await import("../brackets/view.js");
  const fmt = await import("../../../core/format.js");
  const { node, ui } = stubUi();
  const anyUi = new Proxy(ui, { get: (t, k) => t[k] ?? ((...a) => node(String(k), a.filter((x) => typeof x !== "object" || (x && "kids" in x)))) });
  const root = node("root");
  bracketsView(root, { ui: anyUi, fmt: { ...fmt, today: () => TODAY }, plan: p, store: { update() {} } });
  const text = root.textContent.replace(/\s+/g, " ");
  assert.ok(text.includes("14% more than the bracket rate, because the child care credit also shrinks"), text.slice(0, 600));
  const noCare = singleParent((q) => { q.income[0].amount = 88000; q.expenses = (q.expenses ?? []).filter((x) => x.category !== "childcare"); });
  assert.equal(brackets(noCare, { today: TODAY }).careMoves, false);
  const r = report(p, { today: TODAY });
  near(r.thisYear.nextDollar, d.nextDollar, 1e-12); near(r.thisYear.marginal, d.nextDollar, 1e-12);
  assert.equal(ratePct(r.thisYear.effectiveRate), "4.9%");
});

test("Review 2026-11-06: the Two returns card says the business owner's own taxable income and bracket (Bo: 48,653, the 12% bracket)", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  // the family filing separately, Ana 5,000 + Bo 3,000 in child care accounts. Bo's return with his photography at its
  // profit, half its self-employment tax and its 20% deduction off taxes 48,653, in the 12% bracket; the card said
  // "$50,500 taxed ... the 22% bracket" (the business counted in full as ordinary income)
  const p = familyPlan(TODAY); p.household.filingStatus = "married_separate";
  p.whatIfs = { benefits: { "p-ana": { dcfsaElect: 5000, planYear: 2026 }, "p-bo": { dcfsaElect: 3000, planYear: 2026 } } };
  const text = await pageText(p);
  const bo = text.match(/Bo's return .{0,320}/)?.[0] ?? "";
  assert.ok(bo.includes("$48,653 taxed"), bo); assert.ok(bo.includes("the 12% bracket"), bo); assert.ok(!bo.includes("$50,500 taxed"), bo);
  // 3,750 each: 47,903
  p.whatIfs.benefits = { "p-ana": { dcfsaElect: 3750, planYear: 2026 }, "p-bo": { dcfsaElect: 3750, planYear: 2026 } };
  assert.ok((await pageText(p)).match(/Bo's return .{0,320}/)?.[0].includes("$47,903 taxed"));
});

test("Review 2026-11-06: filing separately, the Federal estimate says each return's own refund or bill (not \"you would get about $540 back\")", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  // the family filing separately, 3,750 each, withholding estimated from pay: Ana's own return gets 2,200 back, Bo's owes
  // 1,659.70 (withholding byReturn); the household's two added up is the 540.30 refund the page said
  const p = familyPlan(TODAY); p.household.filingStatus = "married_separate";
  p.whatIfs = { benefits: { "p-ana": { dcfsaElect: 3750, planYear: 2026 }, "p-bo": { dcfsaElect: 3750, planYear: 2026 } } };
  const text = await pageText(p);
  // simple first (opt C3): each return's own refund or bill is the headline, and the sentence under it says why
  assert.ok(text.startsWith("Ana would get about $2,200 back, and Bo would owe about $1,660 About $14,282 of federal tax for 2026, the two returns added up."), text.slice(0, 900));
  assert.ok(text.includes("Filing separately, each return settles on its own: one return's refund cannot pay the other's bill."), text.slice(0, 900));
  assert.ok(!text.includes("you would get about $540 back"));
  assert.ok(text.includes("Fix it in your paychecks"), "Bo's bill makes the paycheck fix the main button");
});

// --- Review 2026-11-06 (verifier) ------------------------------------------------------------------------------------------
test("Review 2026-11-06 (verifier): the 0-cent next dollar names the child care credit as more than the tax only when it is", async () => {
  // Lee: head of household, 45,000, two children under 13, 10,800 of care. Income tax 2,148; the care credit 35% x 6,000 =
  // 2,100, less than the tax; the child tax credit takes the 48 left and 3,400 comes back. More pay costs 0 (the refundable part
  // stays at its most, 2 x 1,700) only because the care credit leaves so little tax: careSets "covers". The page said "the child
  // care credit is more than the tax", which is false (2,100 < 2,148): the credits together are
  const lee = singleParent((p) => {
    p.income[0].amount = 45000;
    p.household.people.push({ id: "kid2", name: "Ned", role: "dependent", birthDate: "2018-06-01" });
    p.expenses.find((x) => x.id === "care").amount = 600;
    p.expenses.push({ id: "as", name: "After-school care", category: "childcare", amount: 300, period: "monthly" });
  });
  const d = compute(lee, { today: TODAY });
  near(d.result.incomeTax, 2148); near(d.result.credits.careCredit, 2100); near(d.result.totalTax, -3400);
  assert.equal(d.nextDollar, 0); assert.equal(d.careSets, "covers");
  const t = await pageText(lee);
  assert.ok(!t.includes("the child care credit is more than the tax"), t.slice(0, 700));
  assert.ok(t.includes("costs 0 cents (with the child care credit, your credits are more than the tax, so they cover the tax on more pay too)"), t.slice(0, 700));
  assert.ok(t.includes("the credits cover it") && !t.includes("the child care credit covers it"));
  // Jo at 30,000: the care credit (44% of 3,000, held to the 585 of tax) is the whole tax: the original words are true
  const t30 = await pageText(singleParent((p) => { p.income[0].amount = 30000; }));
  assert.ok(t30.includes("(the child care credit is more than the tax, so it covers the tax on more pay too)"), t30.slice(0, 700));
  assert.ok(t30.includes("the child care credit covers it"));
});

test("Review 2026-11-06 (verifier): filing separately with no paychecks, the hero says what each return owes, not 'about right'", async () => {
  // Gus 90,000 and Hal 30,000 of business profit, filing separately, nothing withheld, 3,000 paid in the 1st quarter. The
  // returns' verdicts are "unknown" (no paycheck figure), but with no pay nothing is withheld, so each balance is known: Gus
  // owes about 14,813 and Hal 4,484 (Estimated payments says the same). The hero said "Gus's is about right, and Hal's is
  // about right"
  const p = emptyPlan();
  p.household.filingStatus = "married_separate"; p.household.state = "TX";
  p.household.people = [{ id: "g", name: "Gus", role: "self", birthDate: "1984-04-04" }, { id: "h", name: "Hal", role: "partner", birthDate: "1986-06-06" }, { id: "k", name: "Bea", role: "dependent", birthDate: "2025-03-03" }];
  p.income = [{ id: "b1", name: "Gus's design work", type: "business", personId: "g", amount: 90000, period: "annual", growth: 0, taxable: true }, { id: "b2", name: "Hal's tutoring", type: "business", personId: "h", amount: 30000, period: "annual", growth: 0, taxable: true }];
  p.taxes = { ...(p.taxes ?? {}), year: 2026, estimated: { paid: [3000, 0, 0, 0], typedAt: "2026-04-10" } };
  const { taxAnswer } = await import("../withholding/compute.js");
  const a = taxAnswer(p, { today: TODAY });
  assert.equal(a.from, "none"); assert.equal(a.returns.length, 2);
  const t = await pageText(p);
  assert.ok(!/is about right/.test(t), t.slice(0, 900));
  for (const x of a.returns) assert.ok(x.balance > 1000 && t.includes(`${x.name} would owe about $${Math.round(x.balance).toLocaleString("en-US")}`), t.slice(0, 900));
});

test("Review 2026-11-06: no child care credit because a spouse (or the filer) has no earned income says why (IRC 21(d))", async () => {
  // Kim & Lou file jointly: Kim earns 70,000, Lou has no pay; 10,800 of daycare for Kit. The care counts only up to the lower
  // earned income (21(d)(1)(B)), 0, so the credit is 0, and the page gave no reason (verifier follow-up)
  const kl = emptyPlan(); kl.household.filingStatus = "married_joint"; kl.household.state = "OH";
  kl.household.people = [{ id: "kim", name: "Kim", role: "self", birthDate: "1990-01-01" }, { id: "lou", name: "Lou", role: "partner", birthDate: "1991-01-01" }, { id: "kid", name: "Kit", role: "dependent", birthDate: "2022-07-15" }];
  kl.income = [{ id: "pay", name: "Kim's pay", type: "salary", personId: "kim", amount: 70000, period: "annual", growth: 0, taxable: true }];
  kl.expenses = [{ id: "care", name: "Daycare", category: "childcare", amount: 900, period: "monthly" }];
  const d = compute(kl, { today: TODAY });
  assert.equal(d.result.credits.careCredit, 0); assert.equal(d.care.earnedLow, 0);
  const note = d.notes.find((n) => /no child care credit/.test(n));
  assert.ok(note && note.includes("Lou has no pay or business income on the Income page") && note.includes("$250 a month for one child"), d.notes.join(" | "));
  assert.ok((await pageText(kl)).includes("Lou has no pay or business income"));
  // with a 5,000 child care account on Kim's pay, none of it stays out of income (129(b): the lower earned income, 0): "None
  // of", where the note read "Only 0 of the 5,000 child care account stays out of income"
  const acct = structuredClone(kl); acct.whatIfs = { benefits: { kim: { dcfsaElect: 5000, planYear: 2026 } } };
  const da = compute(acct, { today: TODAY });
  assert.ok(da.notes.some((n) => n.startsWith("None of the $5,000 child care account stays out of income: no more than the lower earner's earned income (Lou has none).")) && !da.notes.some((n) => n.startsWith("Only 0 ")), da.notes.join(" | "));
  // the same household with Lou earning 20,000: the credit is there, no such note
  const both = structuredClone(kl); both.income.push({ id: "p2", name: "Lou's pay", type: "salary", personId: "lou", amount: 20000, period: "annual", growth: 0, taxable: true });
  const d2 = compute(both, { today: TODAY });
  assert.ok(d2.result.credits.careCredit > 0 && !d2.notes.some((n) => /no child care credit/.test(n)));
  // a single parent with a pension only: no earned income of their own
  const pen = singleParent((p) => { p.income = [{ id: "pen", name: "Jo's pension", type: "pension", personId: "jo", amount: 40000, period: "annual", growth: 0, taxable: true }]; });
  const d3 = compute(pen, { today: TODAY });
  assert.equal(d3.result.credits.careCredit, 0);
  assert.ok(d3.notes.some((n) => n.includes("only up to your earned income") && n.includes("no child care credit")), d3.notes.join(" | "));
});

test("Review 2026-11-06 (verifier): a bracket's edge inside the care credit's step is not averaged into the next dollar", async () => {
  // Pat 91,000 + Sam 40,000 filing jointly, Ivy (2) in daycare at 1,400 a month. Taxable 98,800: 2,000 of room left in the
  // 12% bracket (22% from 100,800). The care credit is 35% x 3,000 = 1,050 and stays there to 150,000 of AGI (the 35% floor,
  // IRC 21(a)(2) as the 2025 law has it), so it does not move the next dollar: the next 2,000 cost 12 cents each, then 22.
  // Worked over the whole 4,000 step the page read "17 cents", with "benefits or gains get pulled along" (Federal) and "the
  // child care credit gets smaller" (Brackets), and the Tax report "pays 17%; $2,000 more ... fits in the 12% bracket".
  // The fix: the 1,000 probe without the credit, plus the credit's own effect over its whole steps (nextDollarOf)
  const { nextDollarOf } = await import("./compute.js");
  const { compute: brackets } = await import("../brackets/compute.js");
  const { compute: report } = await import("../../reports/tax/compute.js");
  const p = emptyPlan(); p.household.filingStatus = "married_joint"; p.household.state = "TX";
  p.household.people = [{ id: "pat", name: "Pat", role: "self", birthDate: "1988-01-01" }, { id: "sam", name: "Sam", role: "partner", birthDate: "1989-03-03" }, { id: "ivy", name: "Ivy", role: "dependent", birthDate: "2024-02-01" }];
  p.income = [{ id: "p1", name: "Pat's pay", type: "salary", personId: "pat", amount: 91000, period: "annual", growth: 0, taxable: true }, { id: "p2", name: "Sam's pay", type: "salary", personId: "sam", amount: 40000, period: "annual", growth: 0, taxable: true }];
  p.expenses = [{ id: "care", name: "Daycare", category: "childcare", amount: 1400, period: "monthly" }];
  const d = compute(p, { today: TODAY });
  near(d.result.taxableIncome, 98800); near(d.result.credits.careCredit, 1050);
  near(d.nextDollar, 0.12, 1e-9); assert.equal(d.careSets, null); near(d.nextDollarNoCare, 0.12, 1e-9);
  near(nextDollarOf(d.inputs, d.params), 0.12, 1e-9);
  const b = brackets(p, { today: TODAY });
  near(b.marginal, 0.12, 1e-9); assert.equal(b.careMoves, false);
  near(report(p, { today: TODAY }).thisYear.nextDollar, 0.12, 1e-9);
  const t = await pageText(p);
  assert.ok(t.includes("the next dollar you earn costs 12 cents (the 12% rate, $2,000 of room left before it goes up)"), t.slice(0, 600));
  assert.ok(!t.includes("benefits or gains get pulled along"), t.slice(0, 900));
  // the care credit's own steps still count where it moves: Jo at 88,000 is 13.5 cents, Jo at 30,000 0, the family 22.75
  near(compute(singleParent((q) => { q.income[0].amount = 88000; }), { today: TODAY }).nextDollar, 0.135, 1e-9);
  assert.equal(compute(singleParent((q) => { q.income[0].amount = 30000; }), { today: TODAY }).nextDollar, 0);
  // a joint return where the credit is 0 (no earned income on the lower side) and the refundable child tax credit's limit sits
  // inside the step: the credit moves nothing, so Brackets does not name it (it read "the child care credit covers part of the
  // tax on more pay" at 9 cents; the 1,000 probe, 6 cents, is the figure without care too)
  const zero = structuredClone(p); zero.income = [{ ...p.income[1], amount: 46800 }];
  zero.household.people.push({ id: "k2", name: "Sol", role: "dependent", birthDate: "2016-04-01" }, { id: "k3", name: "Mia", role: "dependent", birthDate: "2019-12-24" });
  const dz = compute(zero, { today: TODAY });
  assert.equal(dz.result.credits.careCredit, 0); assert.equal(dz.careSets, null); near(dz.nextDollar, dz.nextDollarNoCare, 1e-9);
  assert.equal(brackets(zero, { today: TODAY }).careMoves, false);
});

// --- Review 2026-11-06 (fix round 6) --------------------------------------------------------------------------------------
test("Review 2026-11-06: pay that ended this year or is one-time is 'not counted for 2026', not 'none is on the Income page' (IRC 21(d))", async () => {
  const { uncountedEarned, uncountedWords } = await import("./compute.js");
  const today = "2026-09-15";
  // H-0221: Dana, head of household, two children, 650 a month of after-school care; her pay (3,300 every two weeks) ended
  // August 15. The engine counts a year of what is coming in today, so none of her pay is counted: the note said "none is
  // on the Income page", which is false
  const dana = emptyPlan(); dana.household.filingStatus = "head_of_household"; dana.household.state = "GA";
  dana.household.people = [{ id: "d", name: "Dana", role: "self", birthDate: "1985-08-30" }, { id: "l", name: "Leo", role: "dependent", birthDate: "2014-03-12" }, { id: "n", name: "Nia", role: "dependent", birthDate: "2018-11-02" }];
  dana.income = [{ id: "pay", name: "Dana's pay", type: "salary", personId: "d", amount: 3300, period: "biweekly", growth: 0.03, taxable: true, endDate: "2026-08-15" }];
  dana.expenses = [{ id: "care", name: "After-school care", category: "childcare", amount: 650, period: "monthly" }];
  const d = compute(dana, { today });
  assert.equal(d.result.income.wages, 0, "the engine counts no ended pay (unchanged)"); assert.equal(d.result.credits.careCredit, 0);
  const care = d.notes.find((n) => /no child care credit/.test(n));
  assert.equal(care, "Child care counts for the child care credit only up to your earned income (pay or business profit), and none is counted for 2026, so this estimate has no child care credit. To count what was paid this year, type it as Wages this year below.");
  assert.ok(d.notes.includes("Nothing on the Income page is counted for 2026. Dana's pay ended on August 15, 2026; this estimate counts only pay coming in today. The estimate is built from what you type below."), d.notes.join(" | "));
  assert.ok(!d.notes.some((n) => /none is on the Income page|Nothing on the Income page yet/.test(n)), d.notes.join(" | "));
  assert.deepEqual(uncountedEarned({ items: [{ type: "salary", personId: "d", amount: 3300, period: "biweekly", active: false, ended: true, endDate: "2026-08-15" }] }, dana.household.people, 2026),
    [{ personId: "d", name: "Dana", what: "pay", why: "ended", date: "2026-08-15", amount: 3300, inYear: true }]);
  // pay that ended in an earlier year (H-0368: Jen's ended 2020-01-01) is still "not counted for 2026", but is not named as
  // the reason, and no hint to type this year's wages is given for it
  const gone = structuredClone(dana); gone.income[0].endDate = "2020-01-01";
  const dg = compute(gone, { today });
  assert.ok(dg.notes.includes("Child care counts for the child care credit only up to your earned income (pay or business profit), and none is counted for 2026, so this estimate has no child care credit."), dg.notes.join(" | "));
  assert.ok(dg.notes.includes("Nothing on the Income page is counted for 2026. The estimate is built from what you type below."), dg.notes.join(" | "));
  // typed wages count for the year: the credit is worked on them and both notes go
  const typed = structuredClone(dana); typed.taxes.thisYear.wages = 52800;
  const dt = compute(typed, { today });
  assert.ok(dt.result.credits.careCredit > 0 && !dt.notes.some((n) => /counted for 2026/.test(n)), dt.notes.join(" | "));
  // H-0319: Carlos's 119,600 is "once" (no yearly amount); Jen earns 3,900 a month; Ana is 3, 1,300 a month of daycare
  const cj = emptyPlan(); cj.household.filingStatus = "married_joint"; cj.household.state = "TX";
  cj.household.people = [{ id: "c", name: "Carlos", role: "self", birthDate: "1987-01-20" }, { id: "j", name: "Jen", role: "partner", birthDate: "1988-07-07" }, { id: "a", name: "Ana", role: "dependent", birthDate: "2023-05-05" }];
  cj.income = [{ id: "c1", name: "Carlos's pay", type: "salary", personId: "c", amount: 119600, period: "once", taxable: true }, { id: "j1", name: "Jen's pay", type: "salary", personId: "j", amount: 3900, period: "monthly", growth: 0, taxable: true }];
  cj.expenses = [{ id: "dc", name: "Daycare (Ana)", category: "childcare", amount: 1300, period: "monthly" }];
  const c = compute(cj, { today });
  const cn = c.notes.find((n) => /no child care credit/.test(n));
  assert.ok(cn.startsWith("Filing jointly, child care counts for the child care credit only up to the lower of your two earned incomes, and Carlos has no pay or business income counted for 2026, so this estimate has no child care credit. Carlos's $119,600 of pay is one-time; this estimate counts no one-time pay. (A spouse"), cn);
  assert.ok(!/Income page/.test(cn) && !/Wages this year/.test(cn), "on a joint return typed wages are shared by pay, so no such hint");
  // with a 5,000 child care account on Jen's pay: "(Carlos has none counted for 2026)", not "(Carlos has none)"
  const acct = structuredClone(cj); acct.whatIfs = { benefits: { j: { dcfsaElect: 5000, planYear: 2026 } } };
  assert.ok(compute(acct, { today }).notes.some((n) => n.startsWith("None of the $5,000 child care account stays out of income: no more than the lower earner's earned income (Carlos has none counted for 2026).")));
  // pay that starts later, and the words for several lines
  assert.equal(uncountedWords([{ name: "Sam", what: "pay", why: "starts", date: "2027-01-04" }]), "Sam's pay starts on January 4, 2027; this estimate counts only pay coming in today.");
  assert.equal(uncountedWords([{ name: "Sam", what: "pay", why: "ended", date: "2026-03-31" }, { name: "Sam", what: "bonus", why: "once", amount: 5000 }]), "Sam's pay ended on March 31, 2026 and Sam's $5,000 of bonus is one-time; this estimate counts only pay coming in today, and no one-time pay.");
  assert.equal(uncountedWords([]), "");
  // a single person whose only pay is one-time (H-0019): not "Nothing on the Income page yet"
  const once = emptyPlan(); once.household.people = [{ id: "m", name: "Maya", role: "self", birthDate: "1997-05-04" }];
  once.income = [{ id: "m1", name: "Maya's pay", type: "salary", personId: "m", amount: 63700, period: "once", taxable: true }];
  assert.ok(compute(once, { today }).notes.includes("Nothing on the Income page is counted for 2026. Maya's $63,700 of pay is one-time; this estimate counts no one-time pay. The estimate is built from what you type below."));
  // truly nothing on the Income page keeps its words (Kim & Lou's "on the Income page" is covered above)
  assert.ok(compute(emptyPlan(), { today }).notes.includes("Nothing on the Income page yet: the estimate is built from what you type below."));
});

// --- Review 2026-11-06 (round 7): "you" for the first adult Get started left unnamed ("Me") ---------------------------------
test("Review 2026-11-06 (round 7): the notes and the page say you/your for the unnamed first adult; typed names as before", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { uncountedWords } = await import("./compute.js");
  const unnamed = (fn) => { const q = familyPlan(TODAY); q.household.people.find((x) => x.id === "p-ana").name = "Me"; q.household.people.find((x) => x.id === "p-bo").name = "My spouse"; if (fn) fn(q); return q; };
  // filing separately: "two returns: yours and your spouse's", the child "on your return" or "on your spouse's return"
  const mfs = unnamed((q) => { q.household.filingStatus = "married_separate"; });
  const d = compute(mfs, { today: TODAY });
  assert.ok(d.notes.some((n) => /^Filing separately is two returns: (yours and your spouse's|your spouse's and yours), each with their own pay/.test(n) && /on (your|your spouse's) return\.$/.test(n)), d.notes.join(" | "));
  const named = familyPlan(TODAY); named.household.filingStatus = "married_separate";
  assert.ok(compute(named, { today: TODAY }).notes.some((n) => /^Filing separately is two returns: Ana's and Bo's, each with their own pay/.test(n)));
  const text = await pageText(mfs);
  assert.ok(text.includes("Your spouse's return") && text.includes("Your return"), text.slice(0, 900));
  assert.ok(!/\bMe's\b|\bMe (would|earns)\b|My spouse/.test(text), text.match(/.{60}(Me's|Me would|Me earns|My spouse).{60}/)?.[0]);
  // a separate return's child care account over the 3,750: "Your child care account ... on your return"
  const over = compute(unnamed((q) => { q.household.filingStatus = "married_separate"; q.whatIfs = { benefits: { "p-ana": { dcfsaElect: 5000, planYear: 2026 }, "p-bo": { dcfsaElect: 0, planYear: 2026 } } }; }), { today: TODAY });
  assert.ok(over.notes.some((n) => n === "Your child care account pays $5,000 of care, over the $3,750 a separate return can keep out of income: $1,250 of it is taxed as wages on your return."), over.notes.join(" | "));
  // pay not counted this year
  assert.equal(uncountedWords([{ name: "Me", what: "pay", why: "ended", date: "2026-03-31" }]), "Your pay ended on March 31, 2026; this estimate counts only pay coming in today.");
  assert.equal(uncountedWords([{ name: "My spouse", what: "bonus", why: "once", amount: 5000 }]), "Your spouse's $5,000 of bonus is one-time; this estimate counts no one-time pay.");
  // a spouse with no earned income on a joint return: "you have no pay", not "Me has no pay"
  const kl = emptyPlan(); kl.household.filingStatus = "married_joint"; kl.household.state = "OH";
  kl.household.people = [{ id: "kim", name: "My spouse", role: "partner", birthDate: "1990-01-01" }, { id: "lou", name: "Me", role: "self", birthDate: "1991-01-01" }, { id: "kid", name: "Kit", role: "dependent", birthDate: "2022-07-15" }];
  kl.income = [{ id: "pay", name: "My spouse's pay", type: "salary", personId: "kim", amount: 70000, period: "annual", growth: 0, taxable: true }];
  kl.expenses = [{ id: "care", name: "Daycare", category: "childcare", amount: 900, period: "monthly" }];
  assert.ok(compute(kl, { today: TODAY }).notes.some((n) => n.includes("and you have no pay or business income on the Income page")));
  const acct = structuredClone(kl); acct.whatIfs = { benefits: { kim: { dcfsaElect: 5000, planYear: 2026 } } };
  assert.ok(compute(acct, { today: TODAY }).notes.some((n) => n.startsWith("None of the $5,000 child care account stays out of income: no more than the lower earner's earned income (you have none).")));
});

// ---- round 8, Batch 1: the page's figures count what the plan already knows (known.js). compute().result and steps stay as
// the answer keys check them; the page, Withholding check and Estimated payments read known(). The households are in
// qa/fixtures/round8-households.mjs, their figures worked by hand in the README ("What the plan already knows (round 8)").
const R8 = "2026-11-06";
const H8 = () => import("../../../qa/fixtures/round8-households.mjs");
const K8 = () => import("./known.js");
const near8 = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("round 8 item 20 (freelancer-4): the business at its profit: AGI 69,489, taxable 42,711, income tax 4,877, the 12% bracket, 15,898 in all", async () => {
  const { freelancerPlan } = await H8(), { known } = await K8();
  const p = freelancerPlan(), d = compute(p, { today: R8 }), k = known(p, { today: R8 });
  // the keys' return keeps the business at its gross: AGI 78,000 less the 3,000 IRA
  assert.equal(d.result.agi, 75000); assert.equal(d.result.bracketRate, 0.22);
  // 78,000 less half the self-employment tax (15.3% x 92.35% x 78,000 / 2 = 5,510.52) less the IRA 3,000
  near8(k.result.agi, 78000 - 5510.5245 - 3000);
  // less the 16,100 standard deduction and the 20% business deduction: 20% of (78,000 - 5,510.52) = 14,497.90, capped at
  // 20% of 53,389.48 = 10,677.90
  near8(k.result.deduction.qbi, 0.2 * (69489.4755 - 16100)); near8(k.result.taxableIncome, 42711.58);
  near8(k.result.incomeTax, 1240 + 0.12 * (42711.58 - 12400)); assert.equal(k.result.bracketRate, 0.12);
  near8(k.seTax, 0.153 * 0.9235 * 78000); near8(k.total, 4877.39 + 11021.05);
  const labels = k.steps.map((s) => s.label);
  assert.ok(labels.includes("Business deduction (20%)") && labels.includes("Self-employment tax"));
  assert.ok(!labels.includes("Tax saved by business deductions"), "the patch line is gone");
  assert.match(k.steps.find((s) => s.label === "Adjustments").sub, /half the self-employment tax \$5,511, IRA \$3,000/);
  // the income is named by where it comes from, not "other ordinary" (the keys' walk keeps its own words)
  assert.equal(k.steps.find((s) => s.label === "Income").sub, "business profit $78,000");
  near8(k.steps.at(-2).amount, k.total); assert.equal(k.steps.at(-2).label, "Federal tax");
  // the walk adds up: income less adjustments is AGI; AGI less the deductions is taxable income
  const v = (l) => k.steps.find((s) => s.label === l).amount;
  near8(v("Income") + v("Adjustments"), v("Adjusted gross income")); near8(v("Adjusted gross income") + v("Standard deduction") + v("Business deduction (20%)"), v("Taxable income"));
  assert.deepEqual(d.steps, compute(freelancerPlan(), { today: R8 }).steps, "compute()'s own walk is untouched");
});

test("round 8 item 5 (landlord-1): a rental on Rental analysis counts after its costs, in place of the Income page's gross rent", async () => {
  const { landlordPlan } = await H8(), { known, rentalStep } = await K8();
  const p = landlordPlan(), d = compute(p, { today: R8 }), k = known(p, { today: R8 });
  assert.equal(d.result.agi, 179600, "the keys' return still has the gross 25,200 of rent");
  // wages 167,000 less 12,600 to the 401(k)s: AGI 154,400; the condo loses 1,547 (23,940 of rent after 5% empty months,
  // less 12,700 of costs, about 6,678 of interest and 6,109 of depreciation), all of it suspended: the allowance is
  // 25,000 - (154,400 - 100,000) / 2 < 0
  assert.equal(k.result.agi, 154400); assert.equal(k.result.taxableIncome, 122200);
  // 2,480 + 12% of 76,000 + 22% of 21,400 = 16,308, less the 2,200 child tax credit
  near8(k.total, 14108);
  near8(k.rental.magi, 154400); assert.equal(k.rental.allowance, 0); near8(k.rental.passive.suspended, 1546.79); assert.equal(k.rental.net, 0);
  assert.ok(k.sources.some((s) => s.key === "rental" && /in place of the \$25,200 of rent on the Income page/.test(s.detail)));
  // a profitable rental adds its net: rent 3,000 a month brings the condo to 36,000 x 0.95 - 13,060 - interest - depreciation
  const q = landlordPlan(); q.property[0].rentMonthly = 3000; q.income.find((x) => x.id === "rent").amount = 3000;
  const kq = known(q, { today: R8 }), r = kq.rental.rentals[0];
  near8(kq.rental.net, r.taxable); assert.ok(r.taxable > 0); near8(kq.result.agi, 154400 + r.taxable);
  // without the property on Rental analysis the Income page's rent stays at its gross, said "before any cost"
  const g = landlordPlan(); g.property = [];
  const kg = known(g, { today: R8 });
  assert.equal(kg.result.agi, 179600); assert.ok(kg.sources.some((s) => s.key === "rental" && /before any cost/.test(s.detail)));
  assert.equal(rentalStep({ plan: g, fed: compute(g, { today: R8 }), inputs: compute(g, { today: R8 }).inputs, params: { today: R8 } }).line, null);
});

test("round 8 item 6 (widow-2): this year's required withdrawal is income: AGI 59,254, 20,376 of Social Security taxed, 3,965 of tax", async () => {
  const { widowPlan } = await H8(), { known, withdrawalStep } = await K8();
  const p = widowPlan(), d = compute(p, { today: R8 }), k = known(p, { today: R8 });
  near8(d.result.totalTax, 536, 1);
  // 410,000 / 25.5 (the Uniform Lifetime factor at 74) = 16,078; provisional income 22,800 + 16,078 + 13,800 = 52,678:
  // 0.85 x (52,678 - 34,000) + 4,500 = 20,376 of Social Security taxed
  near8(k.withdrawal.required, 16078, 0); near8(k.result.income.taxableSocialSecurity, 20376.3, 0.05);
  near8(k.result.agi, 22800 + 16078 + 20376.3, 0.05);
  // less 16,100 + 2,050 (65 or over) and the 6,000 senior deduction: 35,104 taxable; 1,240 + 12% of 22,704 = 3,964.5
  near8(k.result.taxableIncome, 35104.3, 0.05); near8(k.total, 3964.5, 1);
  assert.equal(k.steps.find((s) => s.label === "Income").sub, "IRA and 401(k) withdrawals $16,078, pension $22,800, Social Security $27,600");
  assert.equal(k.lines[0].label, "Required withdrawal"); assert.match(k.lines[0].detail, /required withdrawal \$16,078/);
  // marked taken it is still this year's income
  const t = widowPlan(); t.retirement.rmdTaken = { 2026: { me: "2026-10-01" } };
  near8(known(t, { today: R8 }).total, k.total);
  // a typed figure replaces the plan's
  const y = widowPlan(); y.taxes.thisYear.iraWithdrawals = 20000;
  const ky = known(y, { today: R8 });
  assert.equal(ky.lines[0].from, "typed"); assert.equal(ky.withdrawal.total, 20000);
  // Other ordinary income typed: it replaces the plan's withdrawal (round 8 review: the form used to say to type IRA
  // withdrawals there), with a note saying where the withdrawals go if it does not hold them
  const o = widowPlan(); o.taxes.thisYear.otherOrdinary = 500;
  const ko = known(o, { today: R8 });
  assert.ok(ko.notes.some((n) => /does not add this year's required withdrawal of \$16,078/.test(n))); assert.equal(ko.withdrawal.inOther, true);
  assert.equal(ko.lines.some((l) => l.key === "withdrawals"), false); near8(ko.total, compute(o, { today: R8 }).result.totalTax);
  // spending past what the pension, Social Security and the required withdrawal bring in: the retirement projection's first
  // year takes more from the IRA, and that is income too; the same plan changed in place is worked again (the projection's
  // first year is kept by the plan's content, not by the object)
  const sp = widowPlan(); sp.retirement.spendingMonthly = 7000;
  const ks = known(sp, { today: R8 });
  assert.ok(ks.withdrawal.spending > 10000, `draw ${ks.withdrawal.spending}`); near8(ks.withdrawal.total, 16078 + ks.withdrawal.spending);
  assert.equal(ks.lines[0].label, "Withdrawals from pre-tax retirement accounts");
  sp.retirement.spendingMonthly = 3000;
  assert.equal(known(sp, { today: R8 }).withdrawal.spending, 0);
  // another tax year than today's: no plan line (the withdrawal is worked for today's year)
  const z = widowPlan(); z.taxes.year = 2025;
  const fz = compute(z, { today: R8 });
  assert.equal(withdrawalStep({ plan: z, fed: fz, inputs: fz.inputs, params: { today: R8 } }).line, null);
});

test("round 8 item 12 (equity-2): stock vesting this year is pay: 105,000 more wages, 53,643 of tax, the 24% bracket", async () => {
  const { equityPlan } = await H8(), { known, stockStep } = await K8();
  const p = equityPlan(), k = known(p, { today: R8 });
  // 300 units at the March 2026 cliff, then 75 in June, September and December: 525 x 200 = 105,000
  near8(k.stock.value, 105000); assert.equal(k.stock.shares, 525); assert.equal(k.stock.personId, "mo");
  near8(k.result.agi, 213000 + 105000); near8(k.result.taxableIncome, 285800); assert.equal(k.result.bracketRate, 0.24);
  // 2,480 + 9,120 + 22% of 110,600 + 24% of 74,400 = 53,788; less 1,000 for two older dependents; plus 0.9% of 345,000 - 250,000
  near8(k.total, 53788 - 1000 + 855);
  // held back: 22% of 105,000 and 0.9% of Mo's pay past 200,000 that the vests add (315,000 - 200,000 less 210,000 - 200,000)
  near8(k.stock.withheld, 23100 + 945); near8(k.stock.withheldAfter, 0.22 * 15000 + 0.009 * 15000);
  // wages typed: not added, and a note says so
  const w = equityPlan(); w.taxes.thisYear.wages = 300000;
  const fw = compute(w, { today: R8 });
  const sw = stockStep({ plan: w, fed: fw, inputs: fw.inputs, params: { today: R8 } });
  assert.equal(sw.line, null); assert.match(sw.note, /Wages this year is typed/);
  // a pay line that is the stock pay already: not added twice
  const i = equityPlan(); i.income.push({ id: "rsu", name: "RSU vesting", personId: "mo", type: "bonus", amount: 105000, period: "annual", growth: 0, startDate: "", endDate: "", taxable: true });
  const fi = compute(i, { today: R8 });
  const si = stockStep({ plan: i, fed: fi, inputs: fi.inputs, params: { today: R8 } });
  assert.equal(si.line, null); assert.match(si.note, /"RSU vesting" on the Income page counts it/);
});

test("round 8 item 23 (couple-home-6): student loan interest comes off: taxable 87,300, tax 9,980; none on separate returns", async () => {
  const { studentLoanPlan } = await H8(), { known, loanStep } = await K8();
  const p = studentLoanPlan(), k = known(p, { today: R8 });
  // twelve 730 payments on 64,000 at 6.5%: about 4,020 of interest, of which 2,500 counts; MAGI 122,000 is under 175,000
  assert.ok(k.loan.interest > 3900 && k.loan.interest < 4200); assert.equal(k.loan.deduction, 2500);
  assert.equal(k.result.taxableIncome, 87300); near8(k.total, 9980);
  // in the phase-out: MAGI 190,000 on a joint return keeps (205,000 - 190,000) / 30,000 of it
  const hi = studentLoanPlan(); hi.income[0].amount = 126000;
  near8(known(hi, { today: R8 }).loan.deduction, 2500 * 15000 / 30000);
  // a separate return gets none, with a note
  const s = studentLoanPlan(); s.household.filingStatus = "married_separate";
  const fs2 = compute(s, { today: R8 }), ls = loanStep({ plan: s, fed: fs2, inputs: fs2.inputs, params: { today: R8 } });
  assert.equal(ls.line, null); assert.match(ls.note, /separate return cannot deduct it/);
  near8(known(s, { today: R8 }).total, fs2.result.totalTax);
  // Other adjustments typed replaces it
  const a = studentLoanPlan(); a.taxes.thisYear.adjustments = 1000;
  assert.equal(known(a, { today: R8 }).loan, null);
});

test("round 8 item 9 (equity-3, landlord-3): the IRA deduction is cut for someone with a plan at work by the income limits (IRC 219(g))", async () => {
  const { equityPlan, landlordPlan, freelancerPlan } = await H8(), { known } = await K8();
  // Mo, with a 401(k), puts 7,500 in a traditional IRA: at 318,000 (with the stock pay) none of it comes off
  const p = equityPlan(); p.accounts.push({ id: "ira-mo", name: "Mo's IRA", type: "ira", balance: 0, ownerId: "mo" });
  p.retirement.contributions.push({ id: "c-ira", accountId: "ira-mo", personId: "mo", period: "annual", amount: 7500, employerMatch: 0 });
  const k = known(p, { today: R8 }), base = known(equityPlan(), { today: R8 });
  assert.equal(compute(p, { today: R8 }).ira.deductible, 7500, "the keys' return still assumes it is deductible");
  assert.equal(k.ira.deductible, 0); assert.equal(k.ira.basis, 7500); near8(k.result.agi, base.result.agi);
  assert.ok(k.sources.some((s) => s.key === "ira" && /none of Mo's \$7,500 comes off/.test(s.detail) && /The \$7,500 put in after tax comes out tax-free later; what it earns is taxed\. Keep a record of it \(Form 8606\)/.test(s.detail)));
  assert.match(k.steps.find((s) => s.label === "Income").sub, /^wages \$318,000 \(\$105,000 of it stock pay\)$/);
  // the landlord's 7,500 for Sam: at 154,400 (over 149,000) none comes off either, so the tax is the same as without it
  const l = landlordPlan(); l.accounts.push({ id: "ira-sam", name: "Sam's IRA", type: "ira", balance: 0, ownerId: "sam" });
  l.retirement.contributions.push({ id: "c-ira", accountId: "ira-sam", personId: "sam", period: "annual", amount: 7500, employerMatch: 0 });
  near8(known(l, { today: R8 }).total, 14108);
  // no plan at work (the freelancer): all of it comes off
  const f = known(freelancerPlan(), { today: R8 });
  assert.equal(f.ira.deductible, 3000); assert.equal(f.ira.people[0].rule, "none");
});

test("round 8: a household without any of it computes exactly as the keys' return", async () => {
  const { known } = await K8();
  for (const p of [taxPlan(), emptyPlan()]) {
    const d = compute(p, { today: "2026-09-16" }), k = known(p, { today: "2026-09-16" }, d);
    assert.equal(k.changed, false); assert.equal(k.result, d.result); assert.equal(k.total, d.result.totalTax);
    // the rate too, to the last digit (it read total / gross, a few billionths off the engine's on some plans)
    assert.equal(k.rate, d.result.effectiveRate);
    assert.deepEqual(k.steps, d.steps); assert.deepEqual(k.lines.filter((l) => l.key !== "ira"), []);
  }
});

// ---- round 8, Batch 1 review (r8/b1/review-money.md, review-ux.md): each fix with the household that showed it ----------
test("round 8 review 1: the rental allowance's modified AGI leaves out the deductible half of self-employment tax (Form 8582 line 6)", async () => {
  const { landlordBusinessPlan } = await H8(), { known } = await K8();
  const p = landlordBusinessPlan(), k = known(p, { today: R8 });
  // profit 140,000; AGI 140,000 - 9,890.68 (half the self-employment tax) - the allowed loss; MAGI adds the half back: 140,000
  near8(k.se.half, 0.5 * 0.153 * 0.9235 * 140000); near8(k.rental.magi, 140000);
  // 25,000 - (140,000 - 100,000) / 2 = 5,000 of the loss counts this year
  near8(k.rental.allowance, 5000); near8(k.rental.net, -5000); near8(k.total, 33679.01);
});

test("round 8 review 2: Other income taxed at regular rates typed as the widow's withdrawal is not counted twice", async () => {
  const { widowPlan } = await H8(), { known } = await K8();
  const p = widowPlan(); p.taxes.thisYear.otherOrdinary = 16078;
  const k = known(p, { today: R8 });
  near8(k.total, 3964.52, 0.01); assert.equal(k.withdrawal.counted, 0);
  assert.ok(k.sources.some((s) => s.key === "otherTyped" && /taken to include this year's IRA and 401\(k\) withdrawals \(the plan's \$16,078 is not added again\)/.test(s.detail)));
  assert.equal(k.sources.filter((s) => /withdrawal/i.test(s.label)).length, 0, "no second line for the same money");
  // with nothing typed, the source line says what the box is for now
  const q = widowPlan(); q.household.people[0].birthDate = "1980-03-15"; q.taxes.thisYear.otherOrdinary = 300;
  assert.ok(known(q, { today: R8 }).sources.some((s) => s.key === "otherTyped" && s.detail === "interest, non-qualified dividends, Roth conversions"));
});

test("round 8 review 4: a draw for spending before 59½ owes the extra 10% (IRC 72(t)), and a household living on it has income", async () => {
  const { earlyRetireePlan } = await H8(), { known, shareBefore59Half, EARLY_RATE } = await K8();
  const p = earlyRetireePlan();
  const d = compute(p, { today: R8 }), k = known(p, { today: R8 }, d);
  assert.equal(d.hasIncome, false, "the Income page is empty"); assert.equal(k.hasIncome, true, "the IRA draw is income");
  assert.ok(k.withdrawal.spending > 60000, `draw ${k.withdrawal.spending}`);
  // 50 all year: all of it owes 10%, counted after the income tax as its own walk row
  near8(k.earlyTax, EARLY_RATE * k.withdrawal.spending); near8(k.total, k.result.totalTax + k.earlyTax);
  // (gap design #38, 2026-11-14: the plan's own run now takes out what pays this 10% too, so the year's draw is $87,308, where it
  // was $71,739 while the run left the 10% out, and the marketplace credit is smaller at that income. The estimate's own sum is
  // unchanged: income tax on the draw, $10,377.82, plus 10% of it, $8,730.83. It read $14,126.52 on the smaller draw)
  near8(k.total, 19108.65, 2);
  const row = k.steps.find((s) => s.label === "Extra 10% on early withdrawals");
  assert.ok(row); near8(row.amount, k.earlyTax); near8(k.steps.find((s) => s.label === "Federal tax").amount, k.total);
  assert.ok(k.notes.some((n) => /before 59½ owes an extra 10% \(Form 5329\)/.test(n) && /not an IRA/.test(n)));
  // the share of the year before the half-birthday: born 1967-01-15 reaches 59½ on 2026-07-15 (195 of 365 days before it)
  near8(shareBefore59Half({ birthDate: "1967-01-15" }, 2026), 195 / 365, 1e-9);
  assert.equal(shareBefore59Half({ birthDate: "1966-01-15" }, 2026), 0); assert.equal(shareBefore59Half({ birthDate: "1980-01-01" }, 2026), 1);
  assert.equal(shareBefore59Half({ birthDate: "" }, 2026), null);
  // a required withdrawal (the widow, 74) owes none
  const { widowPlan } = await H8();
  assert.equal(known(widowPlan(), { today: R8 }).earlyTax, 0);
});

test("gap #38 fix F1: equal yearly payments before 59½ are income here too, and never owe the extra 10%", async () => {
  const { known, shareBefore59Half } = await K8();
  const { compute: projection } = await import("../../retirement/projection/compute.js");
  const { emptyPlan, migrate } = await import("../../../core/schema/migrate.js");
  const T38 = "2026-11-14";
  // an invented early retiree: 50, stopped work, one IRA of $1,000,000, $5,000 a month
  const mk = (sepp) => { const p = migrate(emptyPlan());
    p.household.people = [{ id: "a", name: "Me", role: "self", birthDate: "1976-03-10", retirementAge: 50 }];
    p.accounts = [{ id: "i", name: "IRA", type: "ira", balance: 1000000, ownerId: "a" }];
    p.retirement.spendingMonthly = 5000; if (sepp) p.retirement.early = { sepp }; return p; };
  // without the payments the two pages agree, as before: 10% of the whole draw
  const p0 = mk(null), k0 = known(p0, { today: T38 }, compute(p0, { today: T38 })), r0 = projection(p0, { today: T38 }).rows[0];
  near8(k0.earlyTax, 0.1 * k0.withdrawal.spending); near8(k0.earlyTax, r0.earlyTax); assert.equal("equal" in k0.withdrawal, false);
  // with them, starting this year: the payment is in the year's income, and only the rest of the draw owes the 10%
  const p = mk({ accountId: "i", startYear: 2026, method: "amortization", rate: 0.05 });
  const k = known(p, { today: T38 }, compute(p, { today: T38 })), row = projection(p, { today: T38 }).rows[0];
  assert.ok(row.sepp > 60000 && row.sepp < 61000, `payment ${row.sepp}`);   // 1,000,000 x 0.05 / (1 - 1.05^-36.2) = 60,312
  near8(k.withdrawal.equal, row.sepp); near8(k.withdrawal.spending, row.withdrawn.deferred, 0.01);
  near8(k.earlyTax, 0.1 * (row.withdrawn.deferred - row.sepp)); near8(k.earlyTax, row.earlyTax, 0.01, "the same 10% Will the money last? charges");
  assert.ok(k.earlyTax < 0.04 * k.withdrawal.spending, "it read 10% of the whole draw: about $6,031 too much");
  near8(k.total, k.result.totalTax + k.earlyTax);
  near8(k.withdrawal.earlyPeople.reduce((t, x) => t + x.drawn, 0), row.withdrawn.deferred - row.sepp);
  assert.ok(k.notes.some((n) => /of this year's draw is the equal yearly payments set on Money before 59½: taxed as income, with no extra 10%\./.test(n)));
  assert.match(k.sources.find((s) => s.key === "withdrawals").detail, /of it as equal yearly payments\)/);
  // a draw that is nothing but the payment owes none, and has no walk row for it
  const big = mk({ accountId: "i", startYear: 2026, method: "amortization", rate: 0.05 }); big.retirement.spendingMonthly = 2000;
  const kb = known(big, { today: T38 }, compute(big, { today: T38 })), rb = projection(big, { today: T38 }).rows[0];
  near8(rb.withdrawn.deferred, rb.sepp); assert.equal(kb.earlyTax, 0); assert.equal(kb.steps.some((s) => s.label === "Extra 10% on early withdrawals"), false);
  near8(kb.withdrawal.spending, rb.sepp, 0.01, "still this year's income");
  // fix F4: six months after August 31 is the last day of February, not early March (it rolled over to March 3)
  near8(shareBefore59Half({ birthDate: "1967-08-31" }, 2027), 58 / 365, 1e-12); near8(shareBefore59Half({ birthDate: "1968-08-30" }, 2028), 59 / 366, 1e-12);
  near8(shareBefore59Half({ birthDate: "1967-03-31" }, 2026), 272 / 365, 1e-12);   // September 30
});

test("round 8 review 5: stock pay uses up the wage base, so a business owner's self-employment tax is the 2.9% part only", async () => {
  const { stockAndBusinessPlan } = await H8(), { known } = await K8();
  const p = stockAndBusinessPlan();
  const k = known(p, { today: R8 });
  assert.equal(k.stock.value, 100000);
  // Social Security wages 150,000 + 100,000 = 250,000, past the 184,500 base: 2.9% of 92.35% of 40,000 = 1,071.26
  near8(k.se.total, 0.029 * 0.9235 * 40000);
  // the 0.9% on what passes 200,000 after the Medicare wages (250,000): all 36,940 of earnings = 332.46
  near8(k.se.addl, 0.009 * 0.9235 * 40000);
});

test("round 8 review 6: rent for a place not on Rental analysis stays income (at its gross), only the condo's rent comes out", async () => {
  const { landlordPlan } = await H8(), { known, withoutIncomeRent } = await K8();
  const rent8 = (id, amount, name) => ({ id, name, personId: "", type: "rental", amount, period: "monthly", growth: 0, startDate: "", endDate: "", taxable: true });
  const p = landlordPlan(); p.income.push(rent8("duplex", 1500, "Duplex rent"));
  const k = known(p, { today: R8 });
  near8(k.rental.removed, 25200); near8(k.rental.left, 18000);
  // AGI 154,400 + 18,000; taxable 140,200: 2,480 + 9,120 + 22% of 39,400 = 20,268, less the 2,200 child tax credit
  near8(k.result.agi, 172400); near8(k.total, 18068);
  assert.ok(k.sources.some((s) => s.key === "rental" && s.amount === 18000 && /rent for a place not on Rental analysis/.test(s.detail)));
  // matched by name first: a row named for the condo comes out whole, whatever its amount
  const q = landlordPlan(); q.income.find((x) => x.id === "rent").name = "Condo rent"; q.income.find((x) => x.id === "rent").amount = 2000;
  q.income.push(rent8("duplex", 2100, "Duplex"));
  const f = compute(q, { today: R8 });
  const w = withoutIncomeRent(q, f, { today: R8 });
  assert.deepEqual(w.rows.map((x) => Math.round(x.removed)), [24000, 1200]);
});

test("round 8 review 7: the 20% business deduction shrinks over its income line (IRC 199A(b)(3)), to the 400 minimum past the range", async () => {
  const { highFreelancerPlan } = await H8(), { known, qbiPhase } = await K8();
  const p = highFreelancerPlan();
  const k = known(p, { today: R8 });
  // taxable income before it 367,105, past 201,750 + 75,000: no wages paid, no property, so only the 199A(i) minimum
  assert.equal(k.result.deduction.qbi, 400); near8(k.total, 132231.10, 0.05);
  assert.ok(k.notes.some((n) => /over the \$201,750 where its limits start and past \$276,750/.test(n) && /\$400 minimum for an active business is taken/.test(n)));
  // half way through the range half of it is left; under the line all of it; joint and separate lines and widths
  near8(qbiPhase({ tentative: 10000, taxable: 239250, filingStatus: "single", year: 2026 }).amount, 5000);
  near8(qbiPhase({ tentative: 10000, taxable: 201750, filingStatus: "single", year: 2026 }).amount, 10000);
  near8(qbiPhase({ tentative: 10000, taxable: 478500, filingStatus: "married_joint", year: 2026 }).amount, 5000);
  near8(qbiPhase({ tentative: 10000, taxable: 239275, filingStatus: "married_separate", year: 2026 }).amount, 5000);
  near8(qbiPhase({ tentative: 10000, taxable: 600000, filingStatus: "married_joint", year: 2026 }).amount, 0);
  // the freelancer at 78,000 is far under it: unchanged
  const { freelancerPlan } = await H8();
  near8(known(freelancerPlan(), { today: R8 }).result.deduction.qbi, 0.2 * (69489.4755 - 16100));
});

test("round 8 review 8: student loan interest comes off AGI but not off the income Social Security is tested on (Pub. 915 Worksheet 1)", async () => {
  const { parentLoanPlan } = await H8(), { known } = await K8();
  const p = parentLoanPlan();
  const k = known(p, { today: R8 });
  // provisional income 30,000 + 12,000 = 42,000: 4,500 + 0.85 x 8,000 = 11,300 of the 24,000 taxed, the loan interest left in
  near8(k.result.income.taxableSocialSecurity, 11300); near8(k.result.agi, 30000 + 11300 - 2500); near8(k.total, 1510);
  // the engine: studentLoanInterest is off AGI and in the adjustments, not off provisional income
  const P = compute(p, { today: R8 }).params;
  const a = federalTax({ filingStatus: "single", otherOrdinary: 30000, socialSecurity: 24000, studentLoanInterest: 2500 }, P);
  const b = federalTax({ filingStatus: "single", otherOrdinary: 30000, socialSecurity: 24000, adjustments: 2500 }, P);
  near8(a.income.taxableSocialSecurity, 11300); near8(b.income.taxableSocialSecurity, 9175); near8(a.adjustments, 2500); near8(a.agi, 38800);
});

test("round 8 review 9: the first required withdrawal may wait until April 1 of next year, and the page says so", async () => {
  const { firstRmdPlan } = await H8(), { known } = await K8();
  const p = firstRmdPlan();
  const k = known(p, { today: R8 });
  assert.equal(k.withdrawal.people[0].first, true);
  assert.ok(k.notes.some((n) => /first required withdrawal: it may wait until April 1, 2027, but then it is 2027's income, on top of 2027's own/.test(n)));
  // marked taken: nothing to wait for
  p.retirement.rmdTaken = { 2026: { me: "2026-10-01" } };
  assert.ok(!known(p, { today: R8 }).notes.some((n) => /may wait until April 1/.test(n)));
});

test("round 8 review UX 9-11: the IRA row is $0 not -$0 and says only what was put in comes out tax-free; the walk names rent and pensions", async () => {
  const { landlordPlan, widowPlan } = await H8(), { known } = await K8();
  const l = landlordPlan(); l.accounts.push({ id: "ira-sam", name: "Sam's IRA", type: "ira", balance: 0, ownerId: "sam" });
  l.retirement.contributions.push({ id: "c-ira", accountId: "ira-sam", personId: "sam", period: "annual", amount: 7500, employerMatch: 0 });
  const k = known(l, { today: R8 }), ira = k.sources.find((s) => s.key === "ira");
  assert.equal(Object.is(ira.amount, -0), false); assert.equal(ira.amount, 0);
  assert.match(ira.detail, /at your joint income of about \$154,400 none of Sam's \$7,500 comes off/);
  assert.match(ira.detail, /The \$7,500 put in after tax comes out tax-free later; what it earns is taxed/);
  // the rent is named in the walk's income, at its result after costs, and the loss line says what it means this year
  assert.equal(known(landlordPlan(), { today: R8 }).steps.find((s) => s.label === "Income").sub, "wages $154,400, rentals $0 after costs ($25,200 of rent; see below)");
  assert.ok(k.sources.some((s) => s.key === "rental" && /at your income a rental loss cannot lower this year's tax; the \$1,547 waits for a year with rental profit, or the sale/.test(s.detail)));
  // stock pay is said in shares
  const { equityPlan } = await H8();
  assert.match(known(equityPlan(), { today: R8 }).sources.find((s) => s.key === "stock").detail, /525 shares vesting in 2026 at \$200 each/);
});

// --- round 8, batch 1 verify (2026-11-06) ------------------------------------------------------------------------------
test("round 8 verify: a 401(k) drawn after leaving work at 55 or later owes no extra 10% (IRC 72(t)(2)(A)(v)); an IRA still does", async () => {
  const { known } = await K8();
  // Ty, born 1969-03-03 (57 in 2026), no pay on the Income page, 800,000 in one pre-tax account, 5,000 a month of spending
  const mk = (accounts, retirementAge, birthDate = "1969-03-03") => {
    const p = emptyPlan();
    p.household.people = [{ id: "me", name: "Ty", role: "self", birthDate, retirementAge, lifeExpectancy: null }];
    p.household.filingStatus = "single"; p.household.state = "TX"; p.income = [];
    p.accounts = [{ id: "chk", name: "Checking", type: "checking", balance: 20000, ownerId: "" }, ...accounts.map(([type, balance], i) => ({ id: `a${i}`, name: `Plan ${i}`, type, balance, ownerId: "me" }))];
    p.retirement.spendingMonthly = 5000;
    return p;
  };
  // left work at 56, money in the old job's 401(k): the separation-from-service exception (IRS, "Retirement topics:
  // exceptions to tax on early distributions": qualified plans yes, IRAs no), so no extra 10%, and the page says why
  const k401 = known(mk([["401k", 800000]], 56), { today: R8 });
  assert.ok(k401.withdrawal.spending > 40000, `draw ${k401.withdrawal.spending}`);
  assert.equal(k401.earlyTax, 0);
  assert.equal(k401.steps.some((s) => s.label === "Extra 10% on early withdrawals"), false);
  assert.ok(k401.notes.some((n) => /left work at 56/.test(n) && /not an IRA/.test(n)), k401.notes.join(" | "));
  // the same money in an IRA owes it: 10% of the whole draw
  const kIra = known(mk([["ira", 800000]], 56), { today: R8 });
  near8(kIra.earlyTax, 0.1 * kIra.withdrawal.spending);
  // left work at 52: no exception for the 401(k) either
  const k52 = known(mk([["401k", 800000]], 52, "1972-03-03"), { today: R8 });
  near8(k52.earlyTax, 0.1 * k52.withdrawal.spending);
  // half in each, left at 56: the 10% on the IRA's half of the draw only (the draw shared by balance, as before)
  const kMix = known(mk([["401k", 400000], ["ira", 400000]], 56), { today: R8 });
  near8(kMix.earlyTax, 0.05 * kMix.withdrawal.spending);
});

test("round 8 verify: a retiree whose income is the plan's IRA withdrawals is not told the estimate is built only from what is typed", async () => {
  const { earlyRetireePlan } = await H8();
  const text = await pageText(earlyRetireePlan(), R8);
  assert.ok(!/the estimate is built from what you type below/i.test(text), "the withdrawals are the plan's, not typed");
  assert.match(text, /Nothing on the Income page yet: the estimate is built from this year's IRA and 401\(k\) withdrawals the plan takes \(What the plan already knows\) and what you type below\./);
  // with nothing at all, the page asks for pay first (stress test 2026-11-11, A8): one box and "Show my tax", no $0 tiles
  const empty = await pageText(emptyPlan(), R8);
  assert.match(empty, /Add what you earn first, then this page works out your tax\./);
  assert.match(empty, /Show my tax/);
  assert.doesNotMatch(empty, /From income to tax/);
});

// ---- wording follow-up 2026-11-07 (lane B item 1): money always has its dollar sign in the lines people read
test("wording: the walk and the sources show every amount of money with a dollar sign", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const p = familyPlan("2026-10-30");
  p.income.find((x) => x.id === "i-ana").amount = 7600;   // 12,220 to Ana's 401(k)
  p.taxes = { ...(p.taxes ?? {}), year: 2026, estimated: { paid: [1000, 1000, 1000, 1000], typedAt: "2026-10-01" } };
  const d = compute(p, { today: "2026-10-30" });
  const wages = d.sources.find((x) => x.key === "wages");
  assert.match(wages.detail, /less \$12,220 of pre-tax 401\(k\) contributions/);
  assert.ok(!/(^|[ (])\d{1,3},\d{3}\b/.test(wages.detail.replace(/\$\d{1,3}(,\d{3})*/g, "")), wages.detail);
  const { known } = await K8();
  const k = known(p, { today: "2026-10-30" });
  const income = k.steps.find((s) => s.label === "Income").sub;
  assert.match(income, /^wages \$[\d,]+/);
  const paid = k.steps.find((s) => s.label === "Already paid");
  assert.equal(paid.sub, "$4,000 estimated payments");
  assert.match(k.sources.find((x) => x.key === "care").detail, /Daycare \$9,200, After-school care \$1,800/);
  const widow = (await H8()).widowPlan();
  const kw = known(widow, { today: R8 });
  assert.equal(kw.steps.find((s) => s.label === "Senior deduction").sub, "$6,000 a person 65 or over, tax years 2025 to 2028, less as income rises");
  // every step line in the walk: no bare thousands figure
  for (const plan of [p, widow]) for (const s of known(plan, { today: R8 }).steps) {
    const bare = String(s.sub ?? "").replace(/\$-?\d{1,3}(,\d{3})*/g, "").match(/(^|[^\d.%])\d{1,3},\d{3}\b/);
    assert.equal(bare, null, `${s.label}: ${s.sub}`);
  }
});

// ---- simple first (docs/OPTIONAL.md; opt spec C3, 2026-11-13): the answer, one sentence, one action; the rest in five quiet
// rows ("N more numbers", the three forms, "How this is worked out") and "More on this". Every figure the page showed is
// still on it, one tap away; nothing computed changed (the tests above read the whole page, shut parts included).
const C3 = "2026-11-13";
const { answerFor } = await import("./view.js");
const { renderPage, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
const pageOf = (plan, opts) => renderPage(new URL("./view.js", import.meta.url).href, plan, C3, opts);
const partsOf = (root) => root.querySelectorAll("details").filter((x) => x.dataset?.part !== undefined);
const partOf = (root, id) => partsOf(root).find((x) => x.dataset.part === id);
const states = (root) => Object.fromEntries(partsOf(root).map((x) => [x.dataset.part, x.hasAttribute("open")]));
const boxesIn = (el) => el.all().filter((e) => /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName));
/** What a person meets before any tap: every word outside a shut part (a shut part's row, its title and status, counts). */
const firstView = (root) => {
  const out = [];
  const go = (n, shut) => {
    if (n.data !== undefined) { if (!shut) out.push(n.data); return; }
    if (n.tagName === "DETAILS") { const open = n.hasAttribute("open"); for (const c of n.childNodes) go(c, shut || (!open && c.tagName !== "SUMMARY")); return; }
    for (const c of n.childNodes ?? []) go(c, shut);
  };
  for (const c of root.childNodes) go(c, false);
  return out.join(" ").replace(/​/g, "").replace(/\s+/g, " ").trim();
};
const usd = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
const W = { money: usd, date: (iso) => iso };
const A = (o) => answerFor({ year: 2026, hasIncome: true, total: 14723, owes: 5253, gross: 158780, paidBy: "Your paychecks take out about $9,470 by December (estimated from your pay)", retWords: "", sched: null, holdBack: null, ...o }, W);

test("C3 R5: one written sentence per case: start, owe, back, about right, nothing", () => {
  // uk/k6 (p9-hero-density-everywhere): each answer carries `more`, the rest said in "How this is worked out" (null when none)
  assert.deepEqual(A({ hasIncome: false }), { case: "start", head: "Federal tax for 2026", now: "Federal tax for 2026",
    lede: "Add what you earn first, then this page works out your tax. Type your pay here, or add all your income on the Income page.", more: null });
  assert.deepEqual(A({}), { case: "owe", head: "You would owe about $5,253 in April", now: "You would now owe about $5,253 in April",
    lede: "About $14,723 of federal tax for 2026, and your paychecks take out about $9,470 by December (estimated from your pay).", more: null });
  assert.deepEqual(A({ total: 6000, owes: -3470 }), { case: "back", head: "You would get about $3,470 back in April", now: "You would now get about $3,470 back in April",
    lede: "About $6,000 of federal tax for 2026, and your paychecks take out about $9,470 by December (estimated from your pay).", more: null });
  // credits worth more than the tax: the colon already in the first sentence, so the paychecks are a sentence of their own
  assert.deepEqual(A({ total: -3400, owes: -5548, paidBy: "Your paychecks take out about $2,148 by December (estimated from your pay)" }), { case: "back", head: "You would get about $5,548 back in April", now: "You would now get about $5,548 back in April",
    lede: "No federal tax for 2026: about $3,400 of credits come back. Your paychecks take out about $2,148 by December (estimated from your pay).", more: null });
  // about right: within a few hundred dollars either way, said with what is left in April
  const right = (owes) => A({ total: 2500, owes, paidBy: "Your paychecks take out about $2,500 by December (estimated from your pay)" });
  assert.deepEqual(right(0), { case: "right", head: "Nothing to pay or get back in April", now: "Now nothing to pay or get back in April",
    // uk/k6: the lede is one idea; what "about right" means is in `more`
    lede: "About $2,500 of federal tax for 2026, and your paychecks take out about $2,500 by December (estimated from your pay). That is about right.", more: "About right means within a few hundred dollars of the tax, either way." });
  assert.equal(right(320).head, "You would owe about $320 in April"); assert.equal(right(320).now, "You would now owe about $320 in April");
  assert.equal(right(-499).head, "You would get about $499 back in April"); assert.equal(right(-499).case, "right");
  // a zero is said in words (owner, 2026-09-15): no tax at all, and what was taken out comes back
  assert.deepEqual(A({ total: 0, owes: 0, gross: 45271, paidBy: "You have not entered any tax withheld or any estimated payments yet" }), { case: "nothing", head: "No federal tax to pay for 2026", now: "Now no federal tax to pay for 2026",
    lede: "Your deductions and credits cover the tax on your $45,271 of income.", more: null });
  assert.equal(A({ total: 0, owes: -300, gross: 30000 }).lede, "Your deductions and credits cover the tax on your $30,000 of income, and about $300 comes back in April.");
  assert.equal(A({ total: -200, owes: -200, gross: 20000 }).case, "nothing", "a little of the credits back is still no tax to pay");
});

test("C3 R5: one written sentence per case: overdue now, due next, held back from a withdrawal, not known yet, two returns", () => {
  const none = "You have not entered any tax withheld or any estimated payments yet";
  // the alarm is the headline (F6): what is overdue now, then what is due next. uk/k6 (p9-hero-density-everywhere): the lede is
  // what is left and by when; the year's tax and what is paid toward it are `more` ("How this is worked out")
  assert.deepEqual(A({ total: 1839, owes: 1839, paidBy: none, sched: { behind: 1241, next: { amount: 414, due: "1/15/2027" }, later: false } }), { case: "overdue", head: "$1,241 of tax is overdue now", now: "$1,241 of tax is overdue now",
    lede: "You still owe about $1,839: $1,241 is overdue now, $414 is due by 1/15/2027, and the rest when you file.",
    more: "About $1,839 of federal tax for 2026. You have not entered any tax withheld or any estimated payments yet." });
  assert.equal(A({ total: 9000, owes: 9000, paidBy: none, sched: { behind: 2000, next: { amount: 2250, due: "6/15/2026" }, later: true } }).lede,
    "You still owe about $9,000: $2,000 is overdue now, $2,250 is due by 6/15/2026, and the Estimated payments page has the rest of the year.");
  assert.equal(A({ total: 3000, owes: 3000, paidBy: none, sched: { behind: 3000, next: null, later: false } }).lede,
    "You still owe about $3,000: $3,000 is overdue now, and the rest when you file.");
  assert.deepEqual(A({ total: 8000, owes: 6000, paidBy: "No tax is taken out of your pay. You have paid $2,000 in estimates so far", sched: { behind: 0, next: { amount: 2000, due: "1/15/2027" }, later: false } }), { case: "due", head: "$2,000 of tax is due by 1/15/2027", now: "Now $2,000 of tax is due by 1/15/2027",
    lede: "You still owe about $6,000: $2,000 is due by 1/15/2027, and the rest when you file.",
    more: "About $8,000 of federal tax for 2026. No tax is taken out of your pay. You have paid $2,000 in estimates so far." });
  // a retiree whose tax is on an IRA withdrawal: have it held back before December 31 (round 8, widow-2)
  assert.deepEqual(A({ total: 3965, owes: 3965, paidBy: none, holdBack: { amount: 3600, whole: 4000 } }), { case: "holdback", head: "You still owe about $3,965 of tax for 2026", now: "Now about $3,965 of tax is still to pay for 2026",
    lede: "Ask the IRA firm to hold back about $3,600 of tax from a withdrawal before December 31.",
    more: "About $3,965 of federal tax for 2026, and you have not entered any tax withheld or any estimated payments yet. Tax held back counts as paid through the whole year, so the quarters already past are covered too (that is enough to avoid the penalty; about $4,000 leaves nothing to pay in April)." });
  assert.ok(A({ total: 3965, owes: 3965, paidBy: none, holdBack: { amount: 3960, whole: 3980 } }).more.endsWith("so the quarters already past are covered too."));
  // nothing withheld or paid typed and none seen (uk/k6, p9-overdue-on-nothing): Estimated payments' question, never a bill
  const ask = A({ total: 1839, owes: 1839, paidBy: none, ask: true, sched: { behind: 1241, next: { amount: 414, due: "1/15/2027" }, later: false } });
  assert.deepEqual(ask, { case: "ask", head: "Has any tax been taken out of your income this year?", now: "Has any tax been taken out of your income this year?",
    lede: "A pension, an IRA withdrawal or a paycheck often has some taken out. Until we know, we can't say what is left to pay.",
    more: "About $1,839 of federal tax for 2026. You have not entered any tax withheld or any estimated payments yet." });
  // what the pay takes out is not known (pay typed on this page, no paycheck to work it from)
  assert.deepEqual(A({ total: 5020, owes: null, paidBy: none }), { case: "unknown", head: "Your federal tax for 2026 is about $5,020", now: "Your federal tax for 2026 is now about $5,020",
    lede: "What you would owe or get back in April depends on the tax taken out of your pay: type it under Figures the plan cannot see, below.", more: null });
  assert.deepEqual(A({ total: -1200, owes: null, paidBy: none }), { case: "credits", head: "No federal tax for 2026: about $1,200 of credits come back", now: "Now no federal tax for 2026: about $1,200 of credits come back",
    lede: "What comes back in April depends on the tax taken out of your pay: type it under Figures the plan cannot see, below.", more: null });
  // filing separately: each return's own refund or bill (Review 2026-11-06)
  assert.deepEqual(A({ total: 14282, owes: -540, retWords: "Ana would get about $2,200 back, and Bo would owe about $1,660", paidBy: "Your paychecks take out about $14,823 by December (estimated from your pay)" }), { case: "split",
    head: "Ana would get about $2,200 back, and Bo would owe about $1,660", now: "Now Ana would get about $2,200 back, and Bo would owe about $1,660",
    lede: "About $14,282 of federal tax for 2026, the two returns added up. Your paychecks take out about $14,823 by December (estimated from your pay).",
    more: "Filing separately, each return settles on its own: one return's refund cannot pay the other's bill." });
  assert.equal(A({ total: 9000, owes: 0, retWords: "you would owe about $900, and your spouse would get about $900 back" }).head, "You would owe about $900, and your spouse would get about $900 back");
});

test("C3: the family's first view is the answer, one sentence, one action, five quiet rows and the questions of More on this", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const r = await pageOf(familyPlan(C3));
  assert.equal(firstView(r.root), "You would owe about $5,253 in April About $14,723 of federal tax for 2026, and your paychecks take out about $9,470 by December (estimated from your pay). Fix it in your paychecks An estimate, not tax advice. "
    + "4 more numbers › Figures the plan cannot see none typed › Itemized deductions standard is better › Year and people 2026 › How this is worked out 11 steps › "
    // ut-t8 (S17): each row of More on this names its page
    + "More on this What would more income cost? 23% on the next dollar · Bracket explorer › What is the tax in later years? Tax, year by year › What is the tax on what you sell? Capital gains › What does your state take? State › Can you print all of this on one page? Tax report ›");
  assert.deepEqual(partsOf(r.root).map((x) => [x.dataset.part, x.dataset.kind, x.hasAttribute("open")]),
    [["numbers", "more", false], ["figures", "own", false], ["itemized", "own", false], ["year", "own", false], ["how", "how", false]]);
  assert.ok(partsOf(r.root).every((x) => x.closest(".card") && x.parentNode.parentNode.dataset.parts !== undefined), "five rows of one card");
  // the one filled action, outside every part; the only other filled buttons are the forms' own Saves inside their parts
  const filled = r.root.all().filter((e) => (e.tagName === "A" && e.classList.contains("btn") && !e.classList.contains("secondary")) || (e.tagName === "BUTTON" && !e.classList.contains("secondary")));
  assert.deepEqual(filled.map((b) => [textOf(b), !!b.closest("details")]), [["Fix it in your paychecks", false], ["Save figures", true], ["Save deductions", true], ["Save", true]]);
  // "More on this": each row the question it answers (G8), the deeper page under it
  const card = r.root.querySelectorAll("section").find((x) => x.dataset?.links !== undefined);
  assert.deepEqual(card.querySelectorAll("a").map((a) => a.getAttribute("href")), ["#/taxes/brackets", "#/taxes/projection", "#/taxes/capital-gains", "#/taxes/state", "#/reports/tax"]);
  // on a step of the path, one shut row so Next stays near the top (R6)
  const g = await pageOf(familyPlan(C3), { route: { rest: [], query: { guide: "plan" } } });
  assert.ok(!g.root.querySelectorAll("section").some((x) => x.dataset?.links !== undefined));
  assert.equal(partsOf(g.root).filter((x) => x.dataset.kind === "links" && !x.hasAttribute("open")).length, 1);
});

test("C3: move, never delete: every figure that left the first view is in a named part", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { known } = await import("./known.js");
  const { fullSteps } = await import("../withholding/compute.js");
  const p = familyPlan(C3), r = await pageOf(p);
  const d = compute(p, { today: C3 }), k = known(p, { today: C3 }, d), full = fullSteps(p, d, { today: C3 }, k);
  const numbers = textOf(partOf(r.root, "numbers")), how = textOf(partOf(r.root, "how"));
  // the numbers: the rates, the taxable income, the self-employment tax and the sentence with the next dollar's why
  for (const s of ["9.3% Of your income your overall rate", "23% On the next dollar the 22% rate, and a smaller child care credit", "$124,733 Taxable income after $33,538 of deductions, the business one included", "$1,017 Self-employment tax",
    "Married filing jointly, $158,780 of income. That is 9.3% of it overall; the next dollar you earn costs 23 cents (the 22% rate, and the child care credit getting smaller). It includes $1,017 of self-employment tax on the business."])
    assert.ok(numbers.replace(/​/g, "").includes(s), `${s} | ${numbers}`);
  // the working: every step of the walk, what it leaves out, the sources
  for (const s of full.steps) assert.ok(how.includes(s.label) && how.includes(usd(Math.abs(s.amount))), s.label);
  assert.match(how, /It counts the child tax credit, the alternative minimum tax and the child care credit\. It leaves out the earned income/);
  assert.match(how, /Revenue Procedures 2023-34 for 2024, 2024-40 for 2025 and 2025-32 for 2026/);
  // what the plan already knows sits under the boxes that replace it, after their Save (R15: the working stays under 1,300 px)
  const figs = textOf(partOf(r.root, "figures"));
  for (const s of k.sources) assert.ok(figs.includes(s.label) && figs.includes(usd(Math.abs(s.amount))) && !how.includes(s.detail), s.label);
  assert.ok(figs.includes("What the plan already knows Yearly figures from your Income, Contributions, Expenses, Self-employment and People pages. Leave a box blank to use the plan's figure; anything you type replaces it."), figs);
  assert.ok(figs.includes("2 adults; 1 dependent under 17; 1 under 13 at the end of the year, for the child care credit."));
  assert.ok(figs.indexOf("Save figures") < figs.indexOf("What the plan already knows"), "the box, the line and Save first");
  // the forms in their parts: the box the tax guide asks for first, its Save right under the one optional line (R13, G2)
  const fig = partOf(r.root, "figures");
  assert.deepEqual(boxesIn(fig).map((b) => b.getAttribute("name")), ["withheld", "wages", "iraWithdrawals", "otherOrdinary", "qualifiedIncome", "taxExemptInterest", "socialSecurity", "adjustments", "isoSpread", "paid"]);
  const more = fig.querySelector(".form-more");
  assert.equal(textOf(more.querySelector(".fold-title")), "More details (optional)");
  assert.ok(!more.hasAttribute("open"), "nothing typed in them: the nine others wait under the line");
  assert.deepEqual(boxesIn(more).map((b) => b.getAttribute("name")), ["wages", "iraWithdrawals", "otherOrdinary", "qualifiedIncome", "taxExemptInterest", "socialSecurity", "adjustments", "isoSpread", "paid"]);
  assert.deepEqual(boxesIn(partOf(r.root, "itemized")).map((b) => b.getAttribute("name")), ["mortgageInterest", "propertyTax", "stateTax", "charitable", "medical", "other"]);
  assert.ok(textOf(partOf(r.root, "itemized")).includes("You get the larger of the standard deduction ($32,200 for you) and these added up ($0 now)."));
  assert.deepEqual(boxesIn(partOf(r.root, "year")).map((b) => b.getAttribute("name")), ["year", "dependentsUnder17", "otherDependents", "blind"]);
  // a figure typed under "More details (optional)" opens the line by itself (the kit), and the part says it is the person's
  const typed = familyPlan(C3); typed.taxes.thisYear = { ...(typed.taxes.thisYear ?? {}), qualifiedIncome: 2500 };
  const t = await pageOf(typed);
  assert.ok(partOf(t.root, "figures").querySelector(".form-more").hasAttribute("open"));
  assert.equal(textOf(partOf(t.root, "figures").querySelector(".fold-status")), "1 set by you");
});

test("C3: the other households' answers, and what is never folded", async () => {
  const { renterDebtPlan } = await import("../../../qa/fixtures/renter-debt-plan.mjs");
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  const { guardRetiree } = await import("../../../qa/fixtures/retiree-cases.mjs");
  const head = (r) => textOf(r.root.querySelector("h1"));
  const actions = (r) => r.root.all().filter((e) => e.tagName === "A" && e.classList.contains("btn") && !e.closest("details")).map((a) => [textOf(a), a.classList.contains("secondary")]);
  const rd = await pageOf(renterDebtPlan());
  assert.equal(head(rd), "Nothing to pay or get back in April");
  // ut-t8 (S18): about right, "Check your paychecks" is the one step, so filled
  assert.deepEqual(actions(rd), [["Check your paychecks", false]]);
  // uk/k6 (p9-overdue-on-nothing): nothing withheld or paid typed, so the page asks first; once "No, none" is said, the alarm
  // is the headline, with the deadline beside it, and one filled way to act
  const rc0 = await pageOf(retiredCouplePlan());
  assert.equal(head(rc0), "Has any tax been taken out of your income this year?");
  assert.deepEqual(actions(rc0), []);
  const none0 = retiredCouplePlan(); none0.taxes.thisYear = { ...(none0.taxes.thisYear ?? {}), withheld: 0, withheldTyped: true };
  const rc = await pageOf(none0);
  assert.equal(head(rc), "$1,241 of tax is overdue now");
  assert.ok(firstView(rc.root).includes("You still owe about $1,839: $1,241 is overdue now, $414 is due by 1/15/2027, and the rest when you file."));
  assert.deepEqual(actions(rc), [["Plan the estimated payments", false]]);
  // a retiree with no tax: a zero in words, and no "See the estimated payments" (opt spec 6.1, L1)
  const g = await pageOf(guardRetiree());
  assert.equal(head(g), "No federal tax to pay for 2026");
  assert.deepEqual(actions(g), []);
  // the empty plan: one sentence and one filled way to start; no numbers, no working
  const e = await pageOf(emptyPlan());
  assert.equal(head(e), "Federal tax for 2026");
  // uk/k6 (p9-federal-empty-folds): no rows that hold nothing yet before there is an income
  assert.deepEqual(partsOf(e.root).map((x) => x.dataset.part), ["how"]);
  assert.equal(textOf(partOf(e.root, "how").querySelector(".fold-status")), "sources");
  // a hint worth money stays on the first view (R9 item 6, G3): the single parent with no child care on Expenses
  const jo = await pageOf(singleParent((p) => { p.expenses = p.expenses.filter((x) => x.id !== "care"); }));
  const hint = jo.root.all().find((x) => x.dataset?.worth !== undefined);
  assert.equal(textOf(hint), "Paying for child care so you can work? Add it on Expenses and the child care credit comes off your tax.");
  assert.ok(!hint.closest("details") && firstView(jo.root).includes("Add child care on Expenses ›"));
  // the engine's notes are never folded either
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const mfs = familyPlan(C3); mfs.household.filingStatus = "married_separate";
  const m = await pageOf(mfs);
  assert.ok(m.root.querySelectorAll(".notice").length >= 2 && m.root.querySelectorAll(".notice").every((n) => !n.closest("details")));
  assert.ok(textOf(partOf(m.root, "how")).includes("Two returns Filing separately, each of you files your own return. The tax above is the two added up."));
  // a landing on a box (?show=withheld) opens the part that holds it, once, without remembering it
  const l = await pageOf(familyPlan(C3), { route: { rest: [], query: { show: "withheld" } } });
  assert.deepEqual(states(l.root), { numbers: false, figures: true, itemized: false, year: false, how: false });
  // pay typed on this page while the Income page has pay: said on the first view, with its one tap back (critic: untested)
  const typedPay = familyPlan(C3); typedPay.taxes.thisYear = { ...(typedPay.taxes.thisYear ?? {}), wages: 90000 };
  const tp = await pageOf(typedPay);
  const said = tp.root.querySelectorAll(".notice").find((n) => textOf(n) === "Your pay is the $90,000 typed on this page, not the pay on your Income page.");
  const back = tp.root.all().find((x) => x.tagName === "BUTTON" && textOf(x) === "Use the Income page's pay");
  assert.ok(said && !said.closest("details") && back && !back.closest("details"));
  back.click();
  assert.equal(tp.saved[0].taxes.thisYear.wages, null);
  const tp2 = await pageOf(tp.saved[0]);
  assert.ok(!tp2.root.querySelectorAll(".notice").some((n) => /typed on this page/.test(textOf(n))));
  assert.ok(tp2.root.querySelectorAll(".notice.ok").every((n) => textOf(n).startsWith("Now using the pay on your Income page.") && !n.closest("details")));
  // what the plan's own figures add (known.js notes): the first required withdrawal may wait until April 1
  const { firstRmdPlan } = await import("../../../qa/fixtures/round8-households.mjs");
  const fr = await pageOf(firstRmdPlan());
  const rmd = fr.root.querySelectorAll(".notice").find((n) => /This is New.s first required withdrawal: it may wait until April 1, 2027/.test(textOf(n)));
  assert.ok(rmd && !rmd.closest("details"));
});

test("C3 S11 (R17, R7): after a save only the saved part changes, and its green line names the new answer", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  await pageOf(familyPlan(C3));   // a green line an earlier test's save left (the view keeps it for the next draw) is said here
  const r = await pageOf(familyPlan(C3));
  const before = states(r.root);
  assert.deepEqual(before, { numbers: false, figures: false, itemized: false, year: false, how: false });
  // the guide's box: type the tax withheld so far and save. The part stays open, the others as they were, and the green line
  // under its Save says the new answer (spec L3: "Saved. You would now owe about $1,730 in April.")
  const fig = partOf(r.root, "figures");
  boxesIn(fig)[0].value = "12000";
  fig.querySelector("form").dispatch("submit");
  assert.equal(r.saved[0].taxes.thisYear.withheld, 12000); assert.equal(r.saved[0].taxes.thisYear.withheldTyped, true);
  const r2 = await pageOf(r.saved[0]);
  assert.deepEqual(states(r2.root), { ...before, figures: true });
  assert.equal(textOf(r2.root.querySelector("h1")), "You would owe about $1,730 in April");
  assert.deepEqual(partOf(r2.root, "figures").querySelectorAll(".notice.ok").map((n) => textOf(n)), ["Figures saved. You would now owe about $1,730 in April."]);
  assert.equal(r2.root.querySelectorAll(".notice.ok").length, 1);
  assert.equal(textOf(partOf(r2.root, "figures").querySelector(".fold-status")), "1 set by you");
  // the next try refused (a box held back, "Use $0 or more."): the green line goes at once, never beside the red words (critic)
  partOf(r2.root, "figures").querySelector("form").dispatch("invalid");
  assert.equal(r2.root.querySelectorAll(".notice.ok").length, 0);
  // the next visit: shut again, saying it holds the person's figure (R27)
  const r3 = await pageOf(r.saved[0]);
  assert.deepEqual(states(r3.root), before);
  assert.equal(textOf(partOf(r3.root, "figures").querySelector(".fold-status")), "1 set by you");
  // itemized deductions: only that part opens; the headline changed, so the line names it
  const it = partOf(r3.root, "itemized");
  const ib = boxesIn(it); ib[0].value = "20000"; ib[1].value = "9000"; ib[2].value = "8000"; ib[3].value = "4000";
  it.querySelector("form").dispatch("submit");
  const r4 = await pageOf(r3.saved[0]);
  assert.deepEqual(states(r4.root), { ...before, itemized: true });
  assert.deepEqual(partOf(r4.root, "itemized").querySelectorAll(".notice.ok").map((n) => textOf(n)), ["Deductions saved. You would now get about $31 back in April."]);
  partOf(r4.root, "itemized").querySelector("form").dispatch("invalid");
  assert.equal(r4.root.querySelectorAll(".notice.ok").length, 0);
  assert.equal(textOf(partOf(r4.root, "itemized").querySelector(".fold-status")), "4 set by you");
  // a save that changes nothing says only that it saved
  const r5 = await pageOf(r3.saved[0]);
  const y = partOf(r5.root, "year");
  y.querySelector("form").dispatch("submit");
  const r6 = await pageOf(r5.saved[0]);
  assert.deepEqual(states(r6.root), { ...before, year: true });
  assert.deepEqual(r6.root.querySelectorAll(".notice.ok").map((n) => textOf(n)), ["Saved."]);
  // said once: the next draw is quiet again
  const r7 = await pageOf(r5.saved[0]);
  assert.deepEqual(states(r7.root), before);
  assert.equal(r7.root.querySelectorAll(".notice.ok").length, 0);
  // the pay box on the empty plan saves outside every part: no part opens, and the line names the new answer
  const e = await pageOf(emptyPlan());
  boxesIn(e.root.querySelector("form"))[0].value = "60000";
  e.root.querySelector("form").dispatch("submit");
  const e2 = await pageOf(e.saved[0]);
  assert.ok(partsOf(e2.root).every((x) => !x.hasAttribute("open")));
  assert.deepEqual(e2.root.querySelectorAll(".notice.ok").map((n) => [textOf(n), !!n.closest("details")]), [[`Pay saved. ${textOf(e2.root.querySelector("h1")).replace(/ is about /, " is now about ")}.`, false]]);
  await pageOf(e.saved[0]);
});

// ---- C11 (the smart guesses' last step, 2026-11-15): a blank entry in the sales list is not a sale. Before, a null in
// taxes.gains (a hand-edited or half-imported file) threw in netGains and stopped Federal estimate, Capital gains and Tax lots.
const C11 = "2026-11-15";
const { netGains, isSale, salesOf } = await import("./compute.js");
const { familyPlan: famC11 } = await import("../../../qa/fixtures/family-plan.mjs");
const SALE = { id: "g1", name: "Index fund", proceeds: 5000, basis: 3000, held: "long" };
const LOSS = { id: "g2", name: "A stock", proceeds: 1000, basis: 2500, held: "short" };

test("C11 gains: null, undefined, a word, a number and a list are not sales; netGains counts only the sales, in their order", () => {
  for (const bad of [null, undefined, "x", 5, [], [SALE]]) assert.equal(isSale(bad), false, String(bad));
  assert.equal(isSale(SALE), true);
  const clean = netGains([SALE, LOSS], "single");
  for (const list of [[null, SALE, LOSS], [SALE, undefined, LOSS, "x"], [5, SALE, [], LOSS, null]]) assert.deepEqual(netGains(list, "single"), clean);
  assert.deepEqual(clean.rows.map((r) => r.id), ["g1", "g2"]);
  assert.equal(clean.longTotal, 2000); assert.equal(clean.shortTotal, -1500);
  assert.equal(clean.netLong, 500); assert.equal(clean.netShort, 0);
  // not a list at all: no sales
  for (const odd of [null, undefined, {}, "x", 7]) { assert.deepEqual(salesOf(odd), []); assert.deepEqual(netGains(odd, "single").rows, []); }
});

test("C11 gains: a plan whose sales list holds a blank entry gives the same figures as without it, joint and separate", () => {
  for (const status of ["married_joint", "married_separate"]) {
    const clean = famC11(C11); clean.household.filingStatus = status; clean.taxes.gains = [SALE, LOSS];
    const blank = structuredClone(clean); blank.taxes.gains = [null, SALE, undefined, LOSS, "x"];
    assert.deepEqual(compute(blank, { today: C11 }).gains, compute(clean, { today: C11 }).gains, status);
    assert.deepEqual(compute(blank, { today: C11 }).result, compute(clean, { today: C11 }).result, status);
  }
});

test("C11 gains: Federal estimate, Capital gains and Tax lots each compute and draw with a blank entry in the sales list", async () => {
  const pages = [["taxes/federal", "../../taxes/federal"], ["taxes/capital-gains", "../../taxes/capital-gains"], ["investments/tax-lots", "../../investments/tax-lots"]];
  // a null, an empty object and a name with no figures (r1, P2: {} drew "sold for -, cost -" and a lead of a lone full stop)
  for (const blank of [null, {}, { name: "Old fund" }]) for (const [key, dir] of pages) {
    const { compute: c } = await import(`${dir}/compute.js`);
    const p = famC11(C11); p.taxes.gains = [blank, SALE];
    const clean = famC11(C11); clean.taxes.gains = [SALE];
    assert.doesNotThrow(() => c(p, { today: C11 }), key);
    const drawn = await renderPage(new URL(`${dir}/view.js`, import.meta.url).href, p, C11);
    const words = drawn.text();
    assert.ok(words.length > 100, `${key} draws`);
    // the same page as without the blank entry, Tax lots' count of the year's sales included ("1 in 2026")
    assert.equal(words, (await renderPage(new URL(`${dir}/view.js`, import.meta.url).href, clean, C11)).text(), `${key}: the same page as without ${JSON.stringify(blank)}`);
    assert.doesNotMatch(words, /\bnull\b|\bundefined\b|NaN|\. \./, key);
    // nothing but the blank: the page's own empty state, as with no sales
    const only = famC11(C11); only.taxes.gains = [blank];
    const none = famC11(C11); none.taxes.gains = [];
    assert.equal((await renderPage(new URL(`${dir}/view.js`, import.meta.url).href, only, C11)).text(), (await renderPage(new URL(`${dir}/view.js`, import.meta.url).href, none, C11)).text(), `${key}: only ${JSON.stringify(blank)}`);
  }
});

test("C11 r1 P2: a sale has a figure in what it sold for or what it cost; an entry with neither is not one", () => {
  for (const bad of [{}, { name: "Old fund" }, { proceeds: null, basis: "" }, { proceeds: true }, { proceeds: "abc", held: "long" }, { basis: NaN }]) assert.equal(isSale(bad), false, JSON.stringify(bad));
  for (const good of [SALE, { proceeds: 0, basis: 0 }, { proceeds: 5000 }, { basis: 300 }, { proceeds: "5000", basis: "3000" }]) assert.equal(isSale(good), true, JSON.stringify(good));
  assert.deepEqual(netGains([{}, SALE, { name: "x" }], "single"), netGains([SALE], "single"));
});

test("C11 r1 F2: removing a person, Get started's check of what is in their name, and Capital gains' Edit pass over a blank entry", async () => {
  const { removePerson, tiedTo } = await import("../../household/people/compute.js");
  const { personReferenced } = await import("../../overview/setup/compute.js");
  const owned = { ...SALE, personId: "p-bo" };
  const p = famC11(C11); p.taxes.gains = [null, owned];
  // (Get started's check, on a plan where only the sale names the person)
  const { emptyPlan } = await import("../../../core/schema/migrate.js");
  const lone = emptyPlan(); lone.household.people = [{ id: "p-x", name: "Kai", role: "self" }]; lone.taxes.gains = [null, { ...SALE, personId: "p-x" }, {}];
  assert.equal(personReferenced(lone, "p-x"), "investment sales are in their name");
  lone.taxes.gains = [null, {}];
  assert.equal(personReferenced(lone, "p-x"), null);
  assert.doesNotThrow(() => tiedTo(p, "p-bo"));
  const d = structuredClone(p);
  assert.doesNotThrow(() => removePerson(d, "p-bo", { keep: true }));
  assert.deepEqual(d.taxes.gains, [null, { ...SALE, personId: "" }], "the sale kept as the household's, the blank left as it was");
  // Capital gains: tapping the sale opens its form even with a blank entry before it, and saving it changes that sale only
  const r = await renderPage(new URL("../capital-gains/view.js", import.meta.url).href, (() => { const q = famC11(C11); q.taxes.gains = [null, SALE]; return q; })(), C11);
  const row = r.root.all().find((x) => x.tagName === "LI" && /Index fund/.test(textOf(x)));
  assert.ok(row, "the sale's row");
  assert.doesNotThrow(() => row.dispatch("click"));
  const form = r.root.all().filter((x) => x.tagName === "FORM").at(-1);
  assert.equal(form.querySelector('[name="name"]').value, "Index fund");
  form.querySelector('[name="proceeds"]').value = "6000";
  assert.doesNotThrow(() => form.dispatch("submit"));
  assert.deepEqual(r.saved.at(-1).taxes.gains.map((g) => g?.proceeds ?? null), [null, 6000]);
});

// ---- C11: what an empty box stands for. "Federal tax withheld so far" shows in gray what an empty box already counts (the
// paychecks so far); the itemized boxes name the plan's own figures, never counted; a hint on the first view only when it pays.
const B = await import("./blanks.js");
const { estimators: FED_EST, WITHHELD_WHY } = await import("./compute.js");
const { estimate } = await import("../../../core/estimate/index.js");
const { withholdingEstimate, taxAnswer } = await import("../withholding/compute.js");
const P11 = await import("../../../qa/fixtures/setup-personas.mjs");
const usd11 = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
const ui11 = await import("../../../core/ui/dom.js");
const fmt11 = await import("../../../core/format.js");
const { migrate: migrate11 } = await import("../../../core/schema/migrate.js");
const { FakeElement } = await import("../../../qa/fixtures/fake-dom.mjs");
/** The page drawn as qa/fixtures/fake-dom.mjs renderPage draws it, with the shell's ctx.guess (this module's estimators). */
async function drawC11(plan) {
  const { render } = await import("./view.js");
  const p = migrate11(structuredClone(plan));
  const saved = [];
  const root = new FakeElement("main");
  const ctx = { ui: ui11, fmt: { ...fmt11, today: () => C11 }, plan: p, route: { rest: [], query: {} }, store: { get: () => p, update: (fn) => { const dd = structuredClone(p); fn(dd); saved.push(dd); } },
    computeOf: () => null, computeRemote: async () => null,
    guess: (k, o = {}) => estimate(p, k, { estimators: FED_EST, tables: {}, today: C11, ...o }) };
  render(root, ctx);
  await new Promise((r) => setTimeout(r, 0));
  return { root, saved, text: () => textOf(root) };
}
const jordanSingle = () => {
  const j = P11.finishSetup("jordan", P11.jordan(C11), C11); j.household.filingStatus = "single";
  const m = j.accounts.find((a) => a.type === "mortgage"); m.balance = 420000;
  const dd = j.debts.find((x) => x.accountId === m.id); dd.rate = 0.068; dd.minPayment = 2900;
  j.taxes.state = { ...(j.taxes.state ?? {}), withheld: 6000 };
  return j;
};

test("C11 withheld: the gray figure is what an empty box already counts: typed, the answer stays to the cent", () => {
  const p = migrate11(famC11(C11));
  const w = B.withheldSoFar(p, { today: C11 });
  assert.equal(w.from, "paycheck");
  assert.ok(Math.abs(w.soFar - 8477.21) < 0.01, `${w.soFar}`);
  assert.ok(Math.abs(w.projected - 9469.6) < 0.01);
  const typed = structuredClone(p); typed.taxes.thisYear = { ...typed.taxes.thisYear, withheld: w.soFar, withheldTyped: true };
  assert.ok(Math.abs(withholdingEstimate(typed, { today: C11 }).projected - w.projected) < 1e-6);
  assert.ok(Math.abs(taxAnswer(typed, { today: C11 }).balance - taxAnswer(p, { today: C11 }).balance) < 1e-6);
  // a figure typed is the person's (0 included, with the flag; above 0 in a plan from before it): no gray figure
  for (const ty of [{ withheld: 0, withheldTyped: true }, { withheld: 5000 }]) { const q = structuredClone(p); Object.assign(q.taxes.thisYear, ty); assert.equal(B.withheldSoFar(q, { today: C11 }), null); }
  // nothing withheld from pay (Ruth, retired)
  assert.equal(B.withheldSoFar(migrate11(P11.finishSetup("ruth", P11.ruth(C11), C11)), { today: C11 }), null);
  // a tax year set ahead of today (next year's return): nothing taken out for it yet
  const ahead = structuredClone(p); ahead.taxes.year = 2027;
  assert.equal(B.withheldSoFar(ahead, { today: C11 }), null);
  // a tax per paycheck typed on Withholding check: "typed"; with a spouse's worked out from pay: "mixed"
  const t1 = structuredClone(p); t1.taxes.withholding = { self: { perPaycheck: 300, period: "biweekly" }, partner: { perPaycheck: 120, period: "biweekly" } };
  assert.equal(B.withheldSoFar(t1, { today: C11 }).from, "typed");
  const t2 = structuredClone(p); t2.taxes.withholding = { self: { perPaycheck: 300, period: "biweekly" } };
  assert.equal(B.withheldSoFar(t2, { today: C11 }).from, "mixed");
});

test("C11 withheld: the estimator gives the page's figure the guess's shape, behind the gate; nothing without it", () => {
  const p = migrate11(famC11(C11));
  const k = "taxes/federal:withheld";
  assert.equal(estimate(p, k, { estimators: FED_EST, tables: {}, today: C11 }), null, "no figure from the page: no guess");
  const e = estimate(p, k, { estimators: FED_EST, tables: {}, today: C11, args: { soFar: 8477.21, from: "paycheck" } });
  assert.equal(e.value, 8477.21); assert.equal(e.basis, "yours"); assert.equal(e.dataAsOf, C11); assert.deepEqual(e.tables, []);
  assert.equal(e.why, "what your paychecks took out by today, worked out from your pay");
  assert.equal(estimate(p, k, { estimators: FED_EST, tables: {}, today: C11, args: { soFar: 100, from: "typed" } }).why, "the paychecks so far, at the tax per paycheck you typed");
  assert.equal(estimate(p, k, { estimators: FED_EST, tables: {}, today: C11, args: { soFar: 100, from: "mixed" } }).why, "the paychecks so far, partly worked out from your pay");
  for (const w of Object.values(WITHHELD_WHY)) assert.ok(w.length <= 70, w);
  for (const soFar of [0, 0.4, -5, NaN, "x"]) assert.equal(estimate(p, k, { estimators: FED_EST, tables: {}, today: C11, args: { soFar, from: "paycheck" } }), null, String(soFar));
  const eur = structuredClone(p); eur.meta.currency = "EUR";
  assert.equal(estimate(eur, k, { estimators: FED_EST, tables: {}, today: C11, args: { soFar: 8477, from: "paycheck" } }), null, "outside the U.S. dollar: no guess");
});

test("C11 withheld: the box shows the gray figure and says it is ours; saved empty it stays empty (withheld 0, not typed)", async () => {
  const r = await drawC11(famC11(C11));
  const part = partOf(r.root, "figures");
  assert.equal(part.hasAttribute("open"), false, "the part stays shut");
  assert.equal(textOf(part.querySelector(".fold-status")), "our guess");
  const box = part.querySelector('[name="withheld"]');
  assert.equal(box.getAttribute("placeholder"), "8,477");
  assert.equal(box.value ?? "", "");
  assert.equal(box.dataset?.guess, undefined, "drawn as a preview, not a guess box written on Save (S5)");
  assert.match(textOf(part), /Our guess: what your paychecks took out by today, worked out from your pay\. From pay stubs, and from a pension or IRA \(Form 1099-R box 4\); last year's W-2 as a guide\./);
  part.querySelector("form").dispatch("submit");
  assert.equal(r.saved[0].taxes.thisYear.withheld, 0);
  assert.equal(r.saved[0].taxes.thisYear.withheldTyped, false);
  assert.equal(r.saved[0].guesses, undefined, "nothing is marked: the gray figure is never written");
  // typed: the person's figure, no gray, the part says it was set
  const t = famC11(C11); t.taxes.thisYear.withheld = 7000; t.taxes.thisYear.withheldTyped = true;
  const r2 = await drawC11(t);
  const box2 = partOf(r2.root, "figures").querySelector('[name="withheld"]');
  assert.equal(box2.getAttribute("placeholder") ?? "", "");
  assert.doesNotMatch(textOf(partOf(r2.root, "figures")), /Our guess/);
  // the first view is the same words as before (the gray figure is inside the shut part)
  const before = await pageOf(famC11(C11));
  assert.equal(firstView(r.root).replace("our guess", "none typed"), firstView(before.root));
});

test("C11 itemized: the plan's own figures, one sentence per case, never counted, a typed box never replaced", () => {
  const fam = migrate11(famC11(C11));
  const f = B.fromPlan(fam, { today: C11 });
  assert.deepEqual(f.lines, [{ key: "mortgageInterest", label: "mortgage interest", amount: 16353, from: "the Home page", capped: false }]);
  assert.equal(f.standard, 32200); assert.equal(f.total, 16353); assert.equal(f.saving, 0); assert.equal(f.beats, false);
  assert.equal(B.planSentence(f, usd11), "With your plan's own figures (mortgage interest about $16,350), these would come to about $16,350: still less than the standard deduction, so typing them would not change your tax.");
  assert.equal(B.hintSentence(f, usd11), "");
  assert.equal(B.helpFor(f.lines[0], usd11), "Your plan: about $16,350 (the Home page).");
  // nothing is counted: the federal tax is the same with and without the lines
  assert.deepEqual(compute(fam, { today: C11 }).itemized, { total: 0, lines: [], saltCap: compute(fam, { today: C11 }).itemized.saltCap });
  // property tax typed on the Home page, and a state that taxes pay: three lines, listed in the box order
  const h = structuredClone(fam); h.property = [{ id: "h1", kind: "home", accountId: "a-home", propertyTax: 6200 }]; h.household.state = "OH";
  const f3 = B.fromPlan(h, { today: C11 });
  assert.deepEqual(f3.lines.map((l) => [l.key, l.from]), [["mortgageInterest", "the Home page"], ["propertyTax", "the Home page"], ["stateTax", "the State tax page"]]);
  assert.equal(f3.lines[1].amount, 6200);
  assert.match(B.planSentence(f3, usd11), /^With your plan's own figures \(mortgage interest about \$16,350, property tax about \$6,200 and state income tax about \$[\d,]+\), these would come to about \$[\d,]+: still less than the standard deduction, so typing them would not change your tax\.$/);
  // a typed box is the person's: no plan figure for it
  const typed = structuredClone(h); typed.taxes.itemized.mortgageInterest = 9000;
  assert.deepEqual(B.fromPlan(typed, { today: C11 }).lines.map((l) => l.key), ["propertyTax", "stateTax"]);
  // every box typed: nothing to say
  const all = structuredClone(h); Object.assign(all.taxes.itemized, { mortgageInterest: 9000, propertyTax: 4000, stateTax: 2500 });
  assert.deepEqual(B.fromPlan(all, { today: C11 }), { lines: [], total: null, standard: null, saving: null, beats: false });
  assert.equal(B.planSentence(B.fromPlan(all, { today: C11 }), usd11), "");
  // no mortgage, no home, no state income tax (Sam in Texas): nothing
  assert.deepEqual(B.fromPlan(migrate11(P11.finishSetup("sam", P11.sam(C11), C11)), { today: C11 }).lines, []);
});

test("C11 r1 F4: the Home page's own guess of the property tax paid apart is said as our guess in the box's help", () => {
  const fam = migrate11(famC11(C11));
  fam.debts.find((x) => x.id === "d-mort").escrowSaid = "no";   // "No, I pay them myself", nothing typed on Home: Home guesses them
  const f = B.fromPlan(fam, { today: C11 });
  const tax = f.lines.find((l) => l.key === "propertyTax");
  assert.equal(tax.guessed, true);
  assert.equal(B.helpFor(tax, usd11), "Your plan: about $5,020, our guess (the Home page).");
  assert.equal(B.helpFor(f.lines.find((l) => l.key === "mortgageInterest"), usd11), "Your plan: about $16,350 (the Home page).");
  // typed on Home: the person's own figure, no guess mark
  const typed = structuredClone(fam); typed.property = [{ id: "h1", kind: "home", accountId: "a-home", propertyTax: 6200 }];
  const t = B.fromPlan(typed, { today: C11 }).lines.find((l) => l.key === "propertyTax");
  assert.equal(t.guessed, undefined);
  assert.equal(B.helpFor(t, usd11), "Your plan: about $6,200 (the Home page).");
});

test("C11 itemized: when itemizing pays, the sentence says type them and the hint says how much (IRS Pub. 936 line on the interest)", () => {
  const j = migrate11(jordanSingle());
  const f = B.fromPlan(j, { today: C11 });
  assert.deepEqual(f.lines.map((l) => [l.key, l.amount]), [["mortgageInterest", 28362], ["stateTax", 6000]]);
  assert.equal(f.beats, true); assert.equal(f.standard, 16100); assert.equal(f.total, 34362);
  assert.ok(Math.abs(f.saving - 2191.44) < 0.01, `${f.saving}`);
  assert.equal(B.planSentence(f, usd11), "With your plan's own figures (mortgage interest about $28,360 and state income tax about $6,000), these would come to about $34,360, more than the standard deduction: type the exact figures below (Form 1098, your tax bills and pay stubs have them).");
  assert.equal(B.hintSentence(f, usd11), "Itemizing could save you about $2,190: your plan's mortgage interest and state income tax bring your deductions to about $34,360, more than the $16,100 standard one.");
  // the saving is the tax with them typed, to the cent
  const typed = structuredClone(j); Object.assign(typed.taxes.itemized, { mortgageInterest: 28362, stateTax: 6000 });
  assert.ok(Math.abs(compute(j, { today: C11 }).result.totalTax - compute(typed, { today: C11 }).result.totalTax - f.saving) < 0.01);
  // under HINT_FROM: no hint
  assert.equal(B.hintSentence({ ...f, saving: B.HINT_FROM - 1 }, usd11), "");
  assert.equal(B.HINT_FROM, 100);
  // interest on the first $750,000 owed ($375,000 filing separately): Pub. 936 (2025)
  const big = structuredClone(j); big.accounts.find((a) => a.type === "mortgage").balance = 1000000;
  const fb = B.fromPlan(big, { today: C11 });
  const whole = fb.lines[0].amount / 0.75;
  assert.equal(fb.lines[0].capped, 750000);
  assert.equal(B.helpFor(fb.lines[0], usd11), `Your plan: about ${usd11(Math.round(fb.lines[0].amount / 10) * 10)} (the Home page; the interest on the first $750,000 owed).`);
  big.household.filingStatus = "married_separate";
  const fs2 = B.fromPlan(big, { today: C11 });
  assert.equal(fs2.lines[0].capped, 375000);
  assert.ok(Math.abs(fs2.lines[0].amount - whole * 0.375) < 2, `${fs2.lines[0].amount} vs ${whole * 0.375}`);
  assert.deepEqual(B.MORTGAGE_LIMIT, { usual: 750000, married_separate: 375000 });
});

test("C11 itemized on the page: the boxes' help and the sentence inside the part; the hint on the first view only when it pays", async () => {
  const r = await drawC11(famC11(C11));
  const it = partOf(r.root, "itemized");
  assert.match(textOf(it), /With your plan's own figures \(mortgage interest about \$16,350\), these would come to about \$16,350: still less than the standard deduction, so typing them would not change your tax\./);
  assert.match(textOf(it), /Form 1098 from the lender\. Your plan: about \$16,350 \(the Home page\)\./);
  for (const b of boxesIn(it)) { assert.equal(b.getAttribute("placeholder") ?? "", "", `${b.getAttribute("name")}: never gray`); assert.equal(b.value ?? "", ""); }
  const worthOf = (root) => root.all().filter((x) => x.dataset?.worth !== undefined && /^Itemizing/.test(textOf(x)));
  assert.equal(worthOf(r.root).length, 0, "no hint: itemizing would not pay");
  // a save of the part writes the boxes as before (empty = 0), never the plan's figures
  it.querySelector("form").dispatch("submit");
  assert.deepEqual(r.saved[0].taxes.itemized, { mortgageInterest: 0, propertyTax: 0, stateTax: 0, charitable: 0, medical: 0, other: 0 });
  // Jordan alone with a bigger mortgage: the hint is on the first view, with one tap to the boxes
  const j = await drawC11(jordanSingle());
  const worth = worthOf(j.root);
  assert.equal(worth.length, 1);
  assert.equal(textOf(worth[0]), "Itemizing could save you about $2,190: your plan's mortgage interest and state income tax bring your deductions to about $34,360, more than the $16,100 standard one.");
  assert.ok(!worth[0].closest("details"), "never folded (R9 item 6)");
  const link = worth[0].parentNode.querySelector("a");
  assert.equal(link.getAttribute("href"), "#/taxes/federal?show=mortgageInterest");
  assert.equal(textOf(link), "Type them under Itemized deductions ›");
});

// ---- the alternative minimum tax for everyone (gap list, next 60, item 29; README "The other way the tax is worked out
// (minimum tax)"). Hand calculations on the 2026 tables: Rev. Proc. 2025-32 sections 3.01 and 4.10, the 2026 draft Form 6251.
const MT_DAY = "2026-11-16";
const { paramsFor, minimumTaxOn, minimumTax } = await import("../../../core/math/tax.js");
const { FEDERAL } = await import("./data/federal.js");
const { AMT: AMT_TABLE, amtTableFor } = await import("./data/amt.js");
const MTX = await import("./minimum-tax.js");
const { known: knownOf } = await import("./known.js");
const P26 = paramsFor(FEDERAL, 2026), A26 = amtTableFor(2026);
/** A return worked three ways: the usual tax, the minimum tax's figures on it, and the tax with the minimum tax counted. */
const amtOf = (inputs, opts = {}, P = P26, A = A26) => { const r = federalTax(inputs, P); return { r, m: minimumTaxOn(r, A, opts, P), w: federalTax({ ...inputs, amt: { table: A, ...opts } }, P) }; };
/** A plan for one adult (or two filing jointly) with pay and, optionally, a typed spread, itemized boxes and sales. */
function mtPlan({ status = "single", pay = [150000], spread = null, itemized = null, gains = null, born = "1980-04-01", equity = null } = {}) {
  const p = emptyPlan();
  p.household.filingStatus = status;
  p.household.people = pay.map((_, i) => ({ id: `m${i}`, name: i === 0 ? "Me" : "Bo", role: i === 0 ? "self" : "partner", birthDate: born }));
  p.income = pay.map((amount, i) => ({ id: `pay${i}`, name: "Pay", type: "salary", personId: `m${i}`, amount, period: "annual", growth: 0, taxable: true }));
  if (spread !== null) { p.taxes.thisYear.isoSpread = spread; p.taxes.thisYear.isoSpreadYear = 2026; }   // typed for 2026, the year MT_DAY works out
  if (itemized) p.taxes.itemized = itemized;
  if (gains) p.taxes.gains = gains;
  if (equity) p.equity = equity;
  return p;
}
const mtK = (p) => knownOf(p, { today: MT_DAY });

test("minimum tax: the 2026 figures are Rev. Proc. 2025-32's, 2024's Rev. Proc. 2023-34's; the complete phase-outs they print follow", () => {
  assert.deepEqual(A26.exemption, { single: 90100, head_of_household: 90100, married_joint: 140200, qualifying_surviving: 140200, married_separate: 70100 });
  assert.deepEqual(A26.phaseOutStart, { single: 500000, head_of_household: 500000, married_joint: 1000000, qualifying_surviving: 1000000, married_separate: 500000 });
  assert.deepEqual(A26.rate28From, { all: 244500, married_separate: 122250 });
  assert.equal(A26.phaseOutRate, 0.5, "the 2025 law's 50 cents a dollar (25 before 2026)");
  const gone = (A, s) => A.phaseOutStart[s] + A.exemption[s] / A.phaseOutRate;
  assert.deepEqual([gone(A26, "single"), gone(A26, "married_joint"), gone(A26, "married_separate")], [680200, 1280400, 640200]);
  const A24 = amtTableFor(2024), A25 = amtTableFor(2025);
  assert.deepEqual([A24.exemption.single, A24.exemption.married_joint, A24.exemption.married_separate, A24.rate28From.all, A24.rate28From.married_separate, A24.phaseOutRate], [85700, 133300, 66650, 232600, 116300, 0.25]);
  assert.deepEqual([gone(A24, "single"), gone(A24, "married_joint"), gone(A24, "married_separate")], [952150, 1751900, 875950]);
  assert.deepEqual([gone(A25, "single"), gone(A25, "married_joint"), gone(A25, "married_separate")], [978750, 1800700, 900350]);
  assert.equal(amtTableFor(2027), AMT_TABLE[2026], "a year past the table keeps the last one"); assert.equal(amtTableFor(2023), AMT_TABLE[2024]);
});

test("minimum tax, well under the exemption: single, $60,000 of pay, the standard deduction: no minimum tax, and the page's figures are as before", () => {
  const { r, m, w } = amtOf({ filingStatus: "single", wages: 60000 });
  assert.equal(r.taxableIncome, 43900);                    // 60,000 - 16,100
  assert.equal(m.amti, 60000);                             // 43,900 + the standard deduction added back
  assert.deepEqual([m.exemption, m.excess, m.tentative, m.amt], [90100, 0, 0, 0]);
  assert.equal(w.totalTax, r.totalTax);
  const p = mtPlan({ pay: [60000] }), k = mtK(p), s = MTX.summary(p, k);
  assert.equal(k.inputs.amt, undefined, "nothing put on the return"); assert.equal(k.result.minimumTax, undefined);
  assert.equal(s.case, "under");
  assert.equal(MTX.sentence(s), "It adds nothing for you: this check counts $60,000 of your income, under the $90,100 it leaves untaxed.");
  assert.deepEqual(MTX.rowsOf(s), [], "the sentence says it all");
  assert.equal(MTX.pushSentence(s), ""); assert.equal(MTX.howSays(s), null); assert.equal(MTX.heroLine(s), "", "nothing in the answer");
});

test("minimum tax, a high-income single person: $150,000 of pay and a $1,000,000 long-term gain lose the whole exemption", () => {
  const { r, m, w } = amtOf({ filingStatus: "single", wages: 150000, qualifiedIncome: 1000000, investmentIncome: 1000000 });
  // usual way: 24,734 on the 133,900 of pay (1,240 + 4,560 + 12,166 + 24% of 28,200), the gain at 15% to 545,500 and 20% above
  assert.equal(r.incomeTax, 24734 + 0.15 * (545500 - 133900) + 0.2 * (1133900 - 545500));   // 204,154
  assert.equal(m.amti, 1150000);
  assert.equal(m.exemption, 0, "gone past $680,200");
  // Part III: 26% of the 150,000 that is not the gain, the gain at its own rates (179,420): less than 26%/28% on it all
  assert.equal(m.tentative, 0.26 * 150000 + 61740 + 117680);   // 218,420
  assert.ok(m.tentative < 0.26 * 244500 + 0.28 * (1150000 - 244500));
  assert.equal(Math.round(m.amt), 14266);
  assert.equal(Math.round(w.totalTax - r.totalTax), 14266, "the tax counts it");
  // the same household on the page: the sale typed on Capital gains
  const p = mtPlan({ pay: [150000], gains: [{ id: "g1", name: "Shares", proceeds: 1100000, basis: 100000, held: "long" }] });
  const k = mtK(p), s = MTX.summary(p, k);
  assert.equal(s.case, "applies"); assert.equal(Math.round(s.amt), 14266); assert.equal(s.push, "income");
  assert.equal(Math.round(k.result.minimumTax.amt), 14266);
  assert.equal(MTX.sentence(s), "It adds $14,266 to your tax: worked out this second way, the tax is $218,420, more than the $204,154 worked out the usual way, before credits.");
  assert.equal(MTX.pushSentence(s), "It comes mostly from income over $500,000, which takes away $90,100 of the $90,100 this check leaves untaxed.");
  assert.equal(MTX.howSays(s), "second check $14,266");
  assert.equal(MTX.heroLine(s), "Your tax includes $14,266 from a second tax check (the alternative minimum tax).");
});

test("minimum tax, the exemption shrinks by 50 cents a dollar from 2026 (25 cents before) and a separate return adds back past $640,200", () => {
  const at = (amti, A, status = "single") => minimumTaxOn({ filingStatus: status, agi: amti, deduction: { amount: 0, standard: 0, used: "itemized", itemizedLimit: 0, senior: 0, qbi: 0 }, income: { qualified: 0 }, ordinaryTaxable: amti, incomeTax: 0 }, A, { salt: 0 }, P26);
  assert.equal(at(600000, A26).exemption, 90100 - 0.5 * 100000);          // 40,100
  assert.equal(at(700000, amtTableFor(2025)).exemption, 88100 - 0.25 * 73650);   // 69,687.50
  assert.equal(at(1100000, A26, "married_joint").exemption, 140200 - 0.5 * 100000);
  // filing separately: past 640,200 half the excess is added, at most 70,100 (the 2026 draft Instructions for Form 6251, Line 4)
  assert.equal(at(660200, A26, "married_separate").amti, 670200, "the instructions' own example");
  assert.equal(at(900000, A26, "married_separate").amti, 970100);
  assert.equal(at(660200, A26, "married_separate").exemption, 0);
  // 26% up to 244,500 of the excess, 28% above (122,250 filing separately)
  assert.equal(at(600000, A26).tentative, 0.26 * 244500 + 0.28 * (600000 - 40100 - 244500));
});

test("minimum tax, a couple with large state taxes itemized: $300,000 of pay, $45,000 of state and property tax (capped at $40,400), $40,000 of mortgage interest", () => {
  const p = mtPlan({ status: "married_joint", pay: [150000, 150000], itemized: { propertyTax: 15000, stateTax: 30000, mortgageInterest: 40000 } });
  const k = mtK(p), s = MTX.summary(p, k);
  assert.equal(k.result.deduction.used, "itemized"); assert.equal(k.result.taxableIncome, 300000 - 80400);
  assert.equal(k.result.incomeTax, 2480 + 9120 + 24332 + 0.24 * (219600 - 211400));   // 37,900
  assert.equal(s.addBackKind, "salt"); assert.equal(s.addBack, 40400);
  assert.equal(s.amti, 260000); assert.equal(s.exemption, 140200); assert.equal(s.excess, 119800);
  assert.equal(s.tentative, 0.26 * 119800);                                            // 31,148
  assert.equal(s.case, "below"); assert.equal(k.inputs.amt, undefined, "under the usual tax: nothing put on the return");
  assert.equal(MTX.sentence(s), "It adds nothing for you: worked out this second way, the tax would be $31,148, less than the $37,900 worked out the usual way, before credits.");
  // it adds nothing: the sentence alone, no rows (critic t1 F1); the rows the same figures would show if it added
  assert.deepEqual(MTX.rowsOf(s), []);
  assert.deepEqual(MTX.rowsOf({ ...s, amt: 1 }).map((x) => [x.label, Math.round(x.amount), x.sub]), [
    ["Deductions this check does not allow", 40400, "the state and local taxes you deduct"],
    ["Income this check counts", 260000, "your taxable income, $219,600, with the figure above added"],
    ["Not taxed in this check", -140200, "$140,200 for a married couple filing together"],
    ["Tax worked out this second way", 31148, "26% up to $244,500 of what is left, 28% above"],
    ["Tax worked out the usual way", 37900, "your income tax, before credits"],
    ["Added to your tax", 1, "the first less the second"],
  ]);
});

test("minimum tax, an option exercise: $150,000 of pay and a $100,000 spread typed: $16,840 more, in the year's tax and the walk", () => {
  const { r, m } = amtOf({ filingStatus: "single", wages: 150000 }, { preference: 100000 });
  assert.equal(r.incomeTax, 24734);
  assert.equal(m.amti, 133900 + 16100 + 100000); assert.equal(m.excess, 250000 - 90100);
  assert.equal(m.tentative, 0.26 * 159900); assert.equal(Math.round(m.amt), 16840);
  const p = mtPlan({ pay: [150000], spread: 100000 }), k = mtK(p), s = MTX.summary(p, k);
  assert.deepEqual(k.inputs.amt, { table: A26, salt: 0, preference: 100000 });
  assert.equal(Math.round(k.total), 41574, "24,734 + 16,840");
  const row = k.steps.find((x) => x.label === "Alternative minimum tax");
  assert.equal(Math.round(row.amount), 16840); assert.equal(row.sub, "a second tax check: the tax worked out that way, $41,574, less the $24,734 above");
  assert.ok(k.steps.findIndex((x) => x.label === "Alternative minimum tax") === k.steps.findIndex((x) => x.label === "Income tax") + 1, "right after the income tax (Form 1040 line 17)");
  assert.equal(s.case, "applies"); assert.equal(s.push, "options");
  assert.equal(MTX.pushSentence(s), "It comes mostly from the $100,000 gain on the incentive stock options you exercised, which only this check counts.");
  assert.deepEqual(MTX.rowsOf(s).map((x) => x.label), ["Deductions this check does not allow", "Gain on the options", "Income this check counts", "Not taxed in this check", "Tax worked out this second way", "Tax worked out the usual way", "Added to your tax"]);
  assert.equal(MTX.rowsOf(s)[2].sub, "your taxable income, $133,900, with the figures above added", "the tile's taxable income, in words, not a row again");
  assert.equal(MTX.rowsOf(s).at(-1).sub, "the first less the second");
  // the next dollar costs the minimum tax's 26%, not the 24% bracket
  assert.ok(Math.abs(k.nextDollar - 0.26) < 1e-9, `${k.nextDollar}`);
  // Withholding check, Estimated payments and Quick answers read the same year's tax
  return import("../withholding/compute.js").then(({ yearTax }) => assert.equal(Math.round(yearTax(p, compute(p, { today: MT_DAY }), { today: MT_DAY }).total), 41574));
});

test("minimum tax, credits come off the usual tax and the minimum tax together (Form 1040 line 18): a couple with two children and an exercise", () => {
  const { r, w } = amtOf({ filingStatus: "married_joint", wages: 60000, dependentsUnder17: 2 }, { preference: 150000 });
  // usual way: 2,840 of tax, 2,840 of the 4,400 child tax credit used, 1,560 of it back as a refund: -1,560
  assert.equal(r.incomeTax, 2840); assert.equal(r.totalTax, -1560);
  // the other way: 26% of (210,000 - 140,200) = 18,148, so line 18 is 18,148 and the whole 4,400 comes off it, nothing refunded
  assert.equal(w.minimumTax.tentative, 18148); assert.equal(w.minimumTax.amt, 18148 - 2840);
  assert.equal(w.credits.childTaxCredit, 4400); assert.equal(w.credits.refundable, 0);
  assert.equal(w.totalTax, 18148 - 4400);
});

test("minimum tax: the deduction for people 65 and over is added back (Form 6251 line 1a, 2025 and the 2026 draft)", () => {
  // single, 66, an $80,000 pension, a $60,000 spread: standard 16,100 + 2,050; the senior deduction 6,000 less 6% of 5,000 = 5,700
  const { r, m } = amtOf({ filingStatus: "single", otherOrdinary: 80000, ages65plus: 1 }, { preference: 60000 });
  assert.equal(r.deduction.senior, 5700); assert.equal(r.taxableIncome, 56150); assert.equal(r.incomeTax, 7065);
  assert.equal(m.senior, 5700); assert.equal(m.amti, 56150 + 18150 + 5700 + 60000);
  assert.equal(Math.round(m.amt), 5909);
  assert.deepEqual(MTX.rowsOf({ ...m, case: "applies", push: "options", line1b: 56150, qualified: 0 }).map((x) => x.label).slice(0, 4), ["Deductions this check does not allow", "Deduction for 65 and over", "Gain on the options", "Income this check counts"]);
});

test("minimum tax, filing separately: each return its own exemption; the spread on the return of the adult Equity compensation names", () => {
  const p = mtPlan({ status: "married_separate", pay: [150000, 50000], spread: 100000, equity: { symbol: "", grants: [], personId: "m1" } });
  const k = mtK(p), s = MTX.summary(p, k);
  const bo = s.returns.find((x) => x.personId === "m1"), me = s.returns.find((x) => x.personId === "m0");
  // Bo: 33,900 taxed, 3,820 the usual way; 150,000 counted, 70,100 untaxed: 26% of 79,900 = 20,774
  assert.equal(bo.regular, 3820); assert.equal(bo.amti, 150000); assert.equal(bo.tentative, 0.26 * 79900); assert.equal(Math.round(bo.amt), 16954);
  // Me: 24,734 the usual way, 20,774 the other: none
  assert.equal(me.regular, 24734); assert.equal(me.amt, 0);
  assert.equal(s.case, "separate-one"); assert.equal(Math.round(s.amt), 16954);
  assert.equal(Math.round(k.result.minimumTax.amt), 16954); assert.equal(k.result.minimumTax.separate, true);
  assert.equal(MTX.sentence(s), "It adds $16,954 to your tax: worked out this second way, Bo's return's tax is $20,774, more than the $3,820 worked out the usual way, before credits.");
  assert.equal(MTX.pushSentence(s), "It comes mostly from the $100,000 gain on the incentive stock options you exercised, which only this check counts.");
  assert.deepEqual(MTX.returnRows(s).map((x) => [x.label, Math.round(x.amount), x.sub]), [
    ["Your return", 0, "adds nothing: this check counts $150,000 of its income; worked out this second way $20,774, the usual way $24,734"],
    ["Bo's return", 16954, "added to its tax: this check counts $150,000 of its income; worked out this second way $20,774, the usual way $3,820"]]);
  assert.deepEqual(MTX.returnRows({ ...s, amt: 0 }), [], "adds nothing to either return: the sentence alone (critic t1 F1)");
  assert.equal(k.steps.find((x) => x.label === "Alternative minimum tax").sub, "a second tax check on each return: its tax worked out that way less the income tax above, when it is more");
});

test("minimum tax: a typed spread counts only for the year it was typed for (critic t1 M1, M2)", async () => {
  const p = mtPlan({ pay: [150000], spread: 100000 });
  // the same plan worked out on the last day of 2026 and the second of 2027: the 2026 spread is not 2027's
  const dec = knownOf(p, { today: "2026-12-31" }), jan = knownOf(p, { today: "2027-01-02" });
  assert.equal(Math.round(dec.result.minimumTax.amt), 16840);
  assert.equal(jan.year, 2027); assert.equal(jan.result.minimumTax, undefined, "2027: no spread, no minimum tax");
  assert.equal(jan.inputs.amt, undefined, "nothing put on the 2027 return");
  // finishing the 2026 return in February 2027 (the year set to 2026): it counts again
  const back = structuredClone(p); back.taxes.year = 2026;
  assert.equal(Math.round(knownOf(back, { today: "2027-02-10" }).result.minimumTax.amt), 16840);
  // a figure saved without its year counts for none
  const bare = structuredClone(p); delete bare.taxes.thisYear.isoSpreadYear;
  assert.equal(MTX.isoSpreadOf(bare, 2026), 0); assert.equal(mtK(bare).result.minimumTax, undefined);
  assert.equal(MTX.isoSpreadOf(p, 2026), 100000); assert.equal(MTX.isoSpreadOf(p, 2027), 0);
  // Equity compensation's units vesting next year are worked on next year's return, without this year's spread: the family
  // with one grant of units at $50; a 2026 spread of 300,000 moves 2026's tax on the units (11,910 to 15,060), not 2027's (6,810)
  const eq = await import("../../career/equity/compute.js");
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const DAY = "2026-10-30";
  const RSU = { id: "r", kind: "rsu", name: "New hire units", granted: "2025-01-15", vestStart: "2025-01-15", shares: 2400, vestMonths: 48, cliffMonths: 12, every: 3 };
  const units = (spread) => { const f = familyPlan(DAY); f.equity = { symbol: "A", price: 50, priceAsOf: DAY, personId: "p-ana", grants: [RSU], espp: [] };
    if (spread) { f.taxes.thisYear = { ...(f.taxes.thisYear ?? {}), isoSpread: spread, isoSpreadYear: 2026 }; } return f; };
  const fed = (plan) => eq.compute(plan, { today: DAY }).rsuYears.map((y) => [y.year, Math.round(y.tax.federal)]);
  assert.deepEqual(fed(units(0)), [[2026, 11910], [2027, 6810]]);
  assert.deepEqual(fed(units(300000)), [[2026, 15060], [2027, 6810]]);
});

test("known(): an empty row (null) among Equity compensation's grants is skipped, not a crash (critic t1 M3)", () => {
  const RSU = { id: "r", kind: "rsu", name: "Units", granted: "2025-01-15", vestStart: "2025-01-15", shares: 2400, vestMonths: 48, cliffMonths: 12, every: 3 };
  const withGrants = (grants) => { const p = mtPlan({ pay: [100000] }); p.equity = { symbol: "A", price: 50, priceAsOf: MT_DAY, personId: "m0", grants }; return p; };
  const none = mtK(withGrants([])), one = mtK(withGrants([RSU]));
  assert.equal(mtK(withGrants([null])).total, none.total);
  const k = mtK(withGrants([null, RSU]));
  assert.equal(k.total, one.total); assert.equal(k.stock.value, 52500, "the units vesting in 2026: 1,050 at $50");
  assert.deepEqual(k.notes, one.notes, "no word about a missing share price");
});

test("minimum tax: one written sentence per case, and one per figure that pushes it", () => {
  const b = { amti: 260000, exemption: 140200, exemptionFull: 140200, tentative: 31148, regular: 37900, amt: 0, addBack: 40400, senior: 6000, preference: 100000, phaseOutStart: 500000 };
  assert.equal(MTX.sentence({ ...b, case: "even", tentative: 37900.2 }), "It adds nothing for you: worked out this second way, the tax would be $37,900, the same as the usual way.");
  assert.equal(MTX.sentence({ ...b, case: "separate-none" }), "It adds nothing to either return: worked out this second way, each return's tax is no more than the usual way.");
  assert.equal(MTX.sentence({ ...b, case: "separate-both", amt: 9000 }), "It adds $9,000 to your tax: worked out this second way, each return's tax is more than the usual way.");
  assert.equal(MTX.sentence({ ...b, case: "separate-one", amt: 900, name: "Me" }), "It adds $900 to your tax: worked out this second way, your return's tax is $31,148, more than the $37,900 worked out the usual way, before credits.");
  assert.equal(MTX.sentence(null), "");
  const a = { ...b, amt: 2000, exemption: 15100, exemptionFull: 90100 };
  assert.equal(MTX.pushSentence({ ...a, push: "salt" }), "It comes mostly from the $40,400 of state and local taxes you deduct, which this check does not allow.");
  assert.equal(MTX.pushSentence({ ...a, push: "income" }), "It comes mostly from income over $500,000, which takes away $75,000 of the $90,100 this check leaves untaxed.");
  assert.equal(MTX.pushSentence({ ...a, push: "standard", addBack: 16100 }), "It comes mostly from the $16,100 standard deduction, which this check does not allow.");
  assert.equal(MTX.pushSentence({ ...a, push: "senior" }), "It comes mostly from the $6,000 deduction for people 65 and over, which this check does not allow.");
  assert.equal(MTX.pushSentence({ ...a, push: null }), "", "no one figure makes most of it");
  assert.equal(MTX.pushSentence({ ...a, amt: 0, push: "options" }), "", "nothing to push when it does not apply");
  assert.equal(MTX.howSays({ amt: 61106 }), "second check $61,106"); assert.equal(MTX.howSays({ amt: 123456 }), "second tax check");
  for (const amt of [1, 999, 99999, 999999, 12345678]) assert.ok(MTX.howSays({ amt }).length <= 20, `${amt}`);
  assert.equal(MTX.heroLine({ amt: 61106 }), "Your tax includes $61,106 from a second tax check (the alternative minimum tax).");
  assert.equal(MTX.heroLine({ amt: 0.4 }), ""); assert.equal(MTX.heroLine(null), "");
  assert.equal(MTX.MT_HEADING, "A second tax check (the alternative minimum tax)");
  assert.equal(MTX.MT_LEAD, "The IRS works your tax out a second way that allows fewer deductions, and you pay whichever is more.");
  const iso = mtPlan({ equity: { grants: [{ id: "i", kind: "option", optionType: "iso", shares: 100 }] } });
  assert.equal(MTX.optionsLine(iso, 2026), "Exercised incentive stock options in 2026 and kept the shares? The gain on them counts in this check. Equity compensation shows how much you can exercise before it adds tax.");
  iso.taxes.thisYear.isoSpread = 5000; iso.taxes.thisYear.isoSpreadYear = 2026; assert.equal(MTX.optionsLine(iso, 2026), "", "typed: nothing to say");
  assert.equal(MTX.optionsLine(mtPlan(), 2026), "", "no incentive options: nothing to say");
  iso.taxes.thisYear.isoSpreadYear = 2025; assert.equal(MTX.optionsLine(iso, 2026), "Exercised incentive stock options in 2026 and kept the shares? The gain on them counts in this check. Equity compensation shows how much you can exercise before it adds tax.", "a gain typed for 2025 is not 2026's");
  // a smaller spread stays under the usual tax: no push to name, and nothing is said about one
  const p = mtPlan({ pay: [150000], spread: 20000 }), s = MTX.summary(p, mtK(p));
  assert.equal(s.case, "below"); assert.equal(s.push, null);
});

test("minimum tax: Equity compensation's amt() is the shared arithmetic, and its room counts a spread already typed this year", async () => {
  const eq = await import("../../career/equity/compute.js");
  for (const inputs of [{ filingStatus: "single", wages: 150000 }, { filingStatus: "married_joint", wages: 300000, itemized: 80400 }, { filingStatus: "married_separate", wages: 700000 }])
    for (const preference of [0, 50000, 250000]) assert.deepEqual(eq.amt(inputs, P26, A26, { preference, salt: inputs.itemized ? 40400 : 0 }), minimumTax(inputs, P26, A26, { preference, salt: inputs.itemized ? 40400 : 0 }));
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const ISO = { id: "i", kind: "option", optionType: "iso", name: "Incentive options", granted: "2023-03-01", vestStart: "2023-03-01", shares: 4000, strike: 20, vestMonths: 48, cliffMonths: 12, every: 3 };
  const withIso = () => { const p = familyPlan(MT_DAY); p.equity = { symbol: "ACME", price: 50, priceAsOf: MT_DAY, personId: "p-ana", grants: [ISO], espp: [] }; return p; };
  const before = eq.compute(withIso(), { today: MT_DAY }).isoRoom;
  const typed = withIso(); typed.taxes.thisYear.isoSpread = 30000; typed.taxes.thisYear.isoSpreadYear = 2026;
  const after = eq.compute(typed, { today: MT_DAY }).isoRoom;
  assert.ok(before > 30000, `${before}`);
  assert.ok(Math.abs(after - (before - 30000)) <= 2, `${before} -> ${after}: the 30,000 already used`);
  assert.equal(MTX.optionsLine(withIso(), 2026), "Exercised incentive stock options in 2026 and kept the shares? The gain on them counts in this check. Equity compensation shows how much you can exercise before it adds tax.");
});

test("minimum tax on the page: inside \"N more numbers\", its row's status only when it adds; the walk's row; the box under More details (optional)", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  // the family: far from it. The row says nothing new, nothing in the answer; the section is its lead and one sentence, no
  // rows (critic t1 F1: nine rows of $0 working for everyone), in plain words (F2)
  const f = await pageOf(familyPlan(C3));
  const nums = partOf(f.root, "numbers");
  assert.equal(nums.querySelector(".fold-status"), null, "no status: the first view is as it was");
  const mtLine = (root) => root.all().find((e) => e.dataset?.mt !== undefined) ?? null;
  assert.equal(mtLine(f.root), null, "nothing in the answer");
  const ft = textOf(nums);
  assert.ok(ft.endsWith("A second tax check (the alternative minimum tax) The IRS works your tax out a second way that allows fewer deductions, and you pay whichever is more. It adds nothing for you: worked out this second way, the tax would be $4,351, less than the $16,865 worked out the usual way, before credits."), ft);
  for (const gone of ["Not taxed in this check", "Income this check counts", "Added to your tax", "Left untaxed", "rarer parts", "this tax"]) assert.ok(!ft.includes(gone), gone);
  assert.equal((ft.match(/Taxable income/g) ?? []).length, 1, "the tile only, never a row again");
  const how = textOf(partOf(f.root, "how"));
  assert.ok(!how.includes("Alternative minimum tax"), "no row in the walk when it does not apply");
  // its rarer parts left out and its sources are builder details (README): How keeps its height to the pixel (R15: the
  // family's opens at 1,273 px of 1,300), and its sources line already names the revenue procedures the check's figures are in
  assert.ok(how.includes("Brackets and deductions: the IRS's yearly tables (Revenue Procedures 2023-34 for 2024, 2024-40 for 2025 and 2025-32 for 2026)"), how);
  // the exercise: one line in the answer says where the jump comes from (F3), the row's status names it, the walk shows it
  const p = mtPlan({ pay: [150000], spread: 100000 });
  const r = await pageOf(p);
  assert.equal(textOf(partOf(r.root, "numbers").querySelector(".fold-status")), "second check $16,840");
  assert.ok(textOf(r.root.querySelector(".lede")).startsWith("About $41,574 of federal tax for 2026"), textOf(r.root.querySelector(".lede")));
  const line = mtLine(r.root);
  assert.equal(textOf(line), "Your tax includes $16,840 from a second tax check (the alternative minimum tax).");
  assert.ok(line.closest(".hero"), "in the answer card, the first view");
  const nt = textOf(partOf(r.root, "numbers"));
  assert.ok(nt.includes("A second tax check (the alternative minimum tax) The IRS works your tax out a second way that allows fewer deductions, and you pay whichever is more. It adds $16,840 to your tax: worked out this second way, the tax is $41,574, more than the $24,734 worked out the usual way, before credits. It comes mostly from the $100,000 gain on the incentive stock options you exercised, which only this check counts."), nt);
  assert.ok(nt.includes("Gain on the options $100,000 incentive stock options you exercised and kept: only this check counts it"), nt);
  assert.ok(nt.includes("Income this check counts $250,000 your taxable income, $133,900, with the figures above added"), nt);
  assert.ok(nt.includes("Added to your tax $16,840 the first less the second"), nt);
  // the next dollar: the check's 26%, said as its own reason (not "benefits or gains get pulled along")
  assert.ok(nt.includes("26% On the next dollar the second tax check's rate, not the 24% bracket"), nt);
  assert.ok(nt.includes("the next dollar you earn costs 26 cents (the second tax check's rate, not the 24% bracket)."), nt);
  assert.ok(textOf(partOf(r.root, "how")).includes("Alternative minimum tax $16,840 a second tax check: the tax worked out that way, $41,574, less the $24,734 above"));
  assert.equal(textOf(partOf(r.root, "figures").querySelector(".fold-status")), "1 set by you");
  // the box: under More details (optional), with an example and its year; saved with the year only when more than 0, taken
  // off when blank; the green line names the new tax
  const e = await pageOf(mtPlan({ pay: [150000] }));
  const fig = partOf(e.root, "figures"), box = boxesIn(fig).find((b) => b.getAttribute("name") === "isoSpread");
  assert.ok(box && box.closest(".form-more"), "under More details (optional)");
  assert.ok(textOf(box.closest("label") ?? box.parentNode.parentNode).includes("the gain on them, for shares you still hold at year end: what they were worth the day you bought them less the price you paid (20,000 shares bought at $2 when worth $12: $200,000). Only the second tax check counts it, and only for 2026"), textOf(fig));
  box.value = "100000";
  fig.querySelector("form").dispatch("submit");
  assert.equal(e.saved[0].taxes.thisYear.isoSpread, 100000);
  assert.equal(e.saved[0].taxes.thisYear.isoSpreadYear, 2026, "kept with its year (critic t1 M2)");
  const e2 = await pageOf(e.saved[0]);
  assert.equal(states(e2.root).figures, true, "the part saved in stays open (R17)");
  const green = partOf(e2.root, "figures").querySelectorAll(".notice.ok").map((x) => textOf(x));
  // the paychecks take out the tax worked the usual way, so the minimum tax is what is left in April (R7: the line names it)
  assert.equal(textOf(e2.root.querySelector("h1")), "You would owe about $16,840 in April");
  assert.deepEqual(green, ["Figures saved. You would now owe about $16,840 in April."]);
  const back = boxesIn(partOf(e2.root, "figures")).find((b) => b.getAttribute("name") === "isoSpread");
  assert.equal(back.value.replace(/[^\d]/g, ""), "100000");
  back.value = "";
  partOf(e2.root, "figures").querySelector("form").dispatch("submit");
  assert.equal("isoSpread" in e2.saved[0].taxes.thisYear, false, "blank takes it off: the plan reads as before");
  assert.equal("isoSpreadYear" in e2.saved[0].taxes.thisYear, false);
  // a gain typed for another year: the box is empty for 2026 and counts nothing; a blank Save keeps that year's figure
  const old = mtPlan({ pay: [150000], spread: 100000 }); old.taxes.thisYear.isoSpreadYear = 2025;
  const e3 = await pageOf(old);
  assert.equal(boxesIn(partOf(e3.root, "figures")).find((b) => b.getAttribute("name") === "isoSpread").value, "");
  assert.equal(partOf(e3.root, "numbers").querySelector(".fold-status"), null);
  partOf(e3.root, "figures").querySelector("form").dispatch("submit");
  assert.deepEqual([e3.saved[0].taxes.thisYear.isoSpread, e3.saved[0].taxes.thisYear.isoSpreadYear], [100000, 2025]);
});

test("minimum tax on the page: with incentive options and no gain typed, the line about the box and a button that opens it (critic t1 F4)", async () => {
  const { fullSelectors } = await import("../../../qa/fixtures/fake-dom.mjs");
  fullSelectors();   // the button finds the box as a browser would ('[data-part="figures"] [name="isoSpread"]')
  await pageOf(mtPlan());   // a draw takes the last test's save (the view's module-level pending): this page opens as on arrival
  const p = mtPlan({ pay: [150000], equity: { symbol: "A", grants: [{ id: "i", kind: "option", optionType: "iso", shares: 100 }] } });
  const r = await pageOf(p);
  const nums = partOf(r.root, "numbers"), nt = textOf(nums);
  assert.ok(nt.includes("Exercised incentive stock options in 2026 and kept the shares? The gain on them counts in this check. Equity compensation shows how much you can exercise before it adds tax."), nt);
  assert.ok(!nt.includes("spread"), "the gain, not the spread");
  const btn = nums.querySelector("button[data-iso]");
  assert.equal(textOf(btn), "Type the gain on them");
  assert.equal(btn.getAttribute("class"), "secondary", "outlined: the answer keeps the one filled button");
  assert.ok(nums.querySelector('a[href="#/career/equity"]'), "Equity compensation one tap away");
  const fig = partOf(r.root, "figures"), more = fig.querySelector(".form-more");
  const box = boxesIn(fig).find((b) => b.getAttribute("name") === "isoSpread");
  assert.equal(fig.hasAttribute("open"), false); assert.equal(more.hasAttribute("open"), false);
  let focused = 0;
  box.focus = () => { focused++; };
  btn.click();
  assert.equal(more.open, true, "More details (optional) open");
  assert.equal(fig.open, true, "Figures the plan cannot see open");
  assert.equal(focused, 1, "the cursor in the box");
  assert.equal(r.saved.length, 0, "opening changes nothing in the plan");
  // typed for 2026: no line and no button
  const t = mtPlan({ pay: [150000], spread: 5000, equity: { symbol: "A", grants: [{ id: "i", kind: "option", optionType: "iso", shares: 100 }] } });
  const r2 = await pageOf(t);
  assert.equal(partOf(r2.root, "numbers").querySelector("button[data-iso]"), null);
});
