import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { buildInputs, compute, BUCKET_OF } from "./compute.js";
import { project } from "../../../core/math/retirement.js";
import { federalTax } from "../../../core/math/tax.js";
import { retirementPlan } from "../../../qa/fixtures/retirement-plan.mjs";
import { emptyPlan } from "../../../core/schema/migrate.js";

const TODAY = "2026-09-16";
const near = (a, b, tol = 1) => assert.ok(Math.abs(a - b) < tol, `${a} != ${b}`);

test("an empty plan says what is missing", () => {
  const d = compute(emptyPlan(), { today: TODAY });
  assert.equal(d.ready, false); assert.ok(d.missing.length >= 2);
});
test("buildInputs: people, buckets, contributions, incomes, years", () => {
  const b = buildInputs(retirementPlan(), { today: TODAY });
  assert.equal(b.inputs.startYear, 2026); assert.equal(b.inputs.retireYear, 2033, "Sam 65 in 2033"); assert.equal(b.inputs.endYear, 2065, "Lee reaches 95 in 2065");
  assert.deepEqual(b.inputs.people.map((p) => p.name), ["Sam", "Lee"]);
  near(b.inputs.balances.cash, 52000); near(b.inputs.balances.taxable, 150000); near(b.inputs.balances.deferred, 730000); near(b.inputs.balances.free, 90000);
  assert.equal(BUCKET_OF.property, undefined, "the house is not retirement money");
  const c = b.inputs.contributions;
  near(c.find((x) => x.name === "Sam's 401(k)").yearly, 18000 + 6000); assert.equal(c.find((x) => x.name === "Sam's 401(k)").bucket, "deferred");
  near(c.find((x) => x.name === "Lee's IRA").yearly, 7000); assert.equal(c.find((x) => x.name === "Lee's IRA").personIndex, 1);
  const names = b.inputs.incomes.map((i) => i.name);
  assert.ok(names.includes("Sam's Social Security") && names.includes("Lee's Social Security") && names.includes("Lee's state pension") && names.includes("Lee's pay"));
  const leePay = b.inputs.incomes.find((i) => i.name === "Lee's pay");
  assert.equal(leePay.startAge, 56); assert.equal(leePay.endAge, 66); near(leePay.yearly, 66000);
  near(b.inputs.spending.yearly, 78000); assert.equal(b.spendingSource, "typed");
  assert.equal(b.inputs.rmd.birthYear, 1968); assert.equal(b.inputs.rmd.startAge, 75);
  assert.deepEqual(b.inputs.rmd.owners.map((o) => [o.personIndex, Math.round(o.share * 730), o.startAge]), [[0, 730, 75], [1, 0, 75]], "accounts with no owner belong to the first person");
});
test("the projection runs, retires in 2033, and gives an affordable figure and a verdict", () => {
  const d = compute(retirementPlan(), { today: TODAY });
  assert.equal(d.ready, true);
  assert.equal(d.rows.length, 40); assert.equal(d.atRetirement.year, 2033); assert.equal(d.atRetirement.age, 65);
  assert.ok(d.atRetirement.totalReal > 1000000, "1.02m plus 7 years of growth and contributions");
  assert.equal(d.atEnd.year, 2065);
  assert.ok(["on track", "tight", "short"].includes(d.verdict));
  assert.ok(d.affordable > 0);
  const r2033 = d.rows.find((r) => r.year === 2033);
  assert.ok(r2033.income > 0, "Lee's pay in 2033 (she works to 67)");
  const r2037 = d.rows.find((r) => r.year === 2037);
  assert.ok(r2037.incomeLines.some((l) => l.name === "Lee's state pension"), "pension from 67");
  const r2043 = d.rows.find((r) => r.year === 2043);
  assert.ok(r2043.rmd > 0, "Sam is 75 in 2043: RMDs start");
  assert.ok(d.coverage > 0 && d.coverage < 1);
});
test("spending falls back to today's expenses when nothing is typed", () => {
  const p = retirementPlan(); p.retirement.spendingMonthly = null;
  const b = buildInputs(p, { today: TODAY });
  assert.equal(b.spendingSource, "expenses"); near(b.inputs.spending.yearly, 84000);
});
test("a pension typed on the Income page counts in retirement (F-028)", () => {
  const p = retirementPlan(); p.retirement.pensions = []; p.retirement.socialSecurity = {};
  p.income.push({ id: "i3", name: "Teachers' pension", type: "pension", personId: "sam", amount: 2000, period: "monthly", growth: 0.02, startDate: "2033-05-01", taxable: true });
  const b = buildInputs(p, { today: TODAY });
  const pn = b.inputs.incomes.find((i) => i.name === "Teachers' pension");
  assert.ok(pn, "the Income page's pension reaches the engine");
  near(pn.yearly, 24000); assert.equal(pn.personIndex, 0); assert.equal(pn.startAge, 2033 - 1968); assert.equal(pn.cola, true); assert.equal(pn.endAge, undefined);
  const d = compute(p, { today: TODAY });
  assert.ok(d.rows.find((r) => r.year === 2034).incomeLines.some((l) => l.name === "Teachers' pension"), "paid in retirement");
  const without = compute((() => { const q = retirementPlan(); q.retirement.pensions = []; q.retirement.socialSecurity = {}; return q; })(), { today: TODAY });
  assert.ok(d.affordable > without.affordable + 15000, "the pension raises what the plan can spend");
});
test("Income-page pensions: already paid, ended, one-off, fixed and duplicates", () => {
  const p = retirementPlan();
  p.income.push(
    { id: "a", name: "Army pension", type: "pension", personId: "lee", amount: 600, period: "monthly", growth: 0 },
    { id: "b", name: "Old pension", type: "pension", personId: "lee", amount: 300, period: "monthly", endDate: "2025-12-31" },
    { id: "c", name: "Lump sum", type: "pension", personId: "sam", amount: 50000, period: "once" },
    { id: "d", name: "Lee's state pension", type: "pension", personId: "lee", amount: 900, period: "monthly", growth: 0.02, startDate: "2037-09-01" },
    { id: "e", name: "Union pension", type: "pension", personId: "sam", amount: 12000, period: "annual", growth: 0.01, startDate: "2030-01-01", endDate: "2050-06-30", taxable: false },
  );
  const got = buildInputs(p, { today: TODAY }).inputs.incomes.filter((i) => i.source === "income");
  assert.deepEqual(got.map((i) => i.name).sort(), ["Army pension", "Union pension"], "ended, one-off and the duplicate of the Pensions entry are left out");
  const army = got.find((i) => i.name === "Army pension");
  assert.equal(army.startAge, 2026 - 1970, "already paid: counts from now"); assert.equal(army.personIndex, 1); assert.equal(army.cola, false, "no rise typed: a fixed amount");
  const union = got.find((i) => i.name === "Union pension");
  assert.equal(union.startAge, 62); assert.equal(union.endAge, 82); assert.equal(union.taxable, false); near(union.yearly, 12000);
});
test("required withdrawals are worked per owner, at each owner's age; cash value has none", () => {
  const p = retirementPlan();
  p.household.people[1].birthDate = "1958-08-22";   // Lee starts at 73 in 2031, before Sam (75 in 2043)
  for (const a of p.accounts) if (a.id === "k401") a.ownerId = "sam"; else if (a.id === "ira") a.ownerId = "lee";
  p.accounts.push({ id: "cv", name: "Whole life", type: "cash_value_life", balance: 40000 });
  const b = buildInputs(p, { today: TODAY });
  near(b.inputs.balances.deferred, 770000);
  const d = compute(p, { today: TODAY });
  const r2031 = d.rows.find((r) => r.year === 2031);
  assert.ok(r2031.rmdBy[1] > 0 && r2031.rmdBy[0] === 0, "only Lee's IRA has a required withdrawal in 2031");
  const lee2031 = r2031.rmdBy[1];
  const r2043 = d.rows.find((r) => r.year === 2043);
  assert.ok(r2043.rmdBy[0] > 0, "Sam's starts at 75");
  near(r2043.rmd, r2043.rmdBy[0] + r2043.rmdBy[1], 0.01);
  assert.ok(lee2031 < r2031.balances.deferred / 26.5, "Lee's is worked on her own IRA, not the whole pre-tax bucket");
});

// a retired couple: pay stopped, a pension, Social Security on the Social Security page, spending above what comes in
const retired = () => {
  const p = retirementPlan();
  for (const x of p.household.people) x.retirementAge = 55;
  p.income = p.income.filter((x) => !["salary", "bonus", "business"].includes(x.type));
  p.income.push({ id: "pen", name: "Sam's pension", type: "pension", personId: "sam", amount: 3000, period: "monthly" });
  p.retirement.contributions = [];
  return p;
};

test("round 4: Social Security already paid and typed on the Income page counts, once", async () => {
  const { incomeSocial, retirementKnown, ssOnIncome } = await import("./compute.js");
  const T = "2026-11-02";
  const p = retired(); p.retirement.socialSecurity = {};
  assert.equal(retirementKnown(p, T), false);
  p.income.push({ id: "ss1", name: "Sam's Social Security", type: "social", personId: "sam", amount: 2600, period: "monthly" }, { id: "ss2", name: "Lee's Social Security", type: "social", personId: "lee", amount: 1900, period: "monthly" });
  assert.equal(ssOnIncome(p, "sam", T), true); assert.equal(retirementKnown(p, T), true);
  const b = buildInputs(p, { today: T });
  const soc = b.inputs.incomes.filter((x) => x.kind === "social");
  assert.deepEqual(soc.map((x) => [x.name, x.yearly, x.startAge]), [["Sam's Social Security", 31200, 58], ["Lee's Social Security", 22800, 56]]);
  // a figure on the Social Security page wins: nothing counts twice
  p.retirement.socialSecurity = { sam: { claimAge: 67, monthlyAtFRA: 2800 } };
  const again = buildInputs(p, { today: T }).inputs.incomes.filter((x) => x.kind === "social");
  assert.equal(again.filter((x) => x.name.startsWith("Sam")).length, 1);
  assert.equal(incomeSocial(p, b.people, [{ id: "sam", yearly: 33600 }], T).map((x) => x.personId).join(), "lee");
});

test("round 4: a retired household drawing from savings as the plan intends is told so, not to cut", async () => {
  const { householdRetired, drawingAsPlanned } = await import("./compute.js");
  const { compute: next } = await import("../../overview/next-best-action/compute.js");
  const { compute: alerts } = await import("../../overview/alerts/compute.js");
  const { compute: health } = await import("../../overview/health-score/compute.js");
  const T = { today: "2026-11-02" };
  const p = retired();
  assert.equal(householdRetired(p, T), true);
  const dr = drawingAsPlanned(p, T);
  assert.ok(dr && dr.affordableMonthly > dr.spendingMonthly, JSON.stringify(dr));
  const n = next(p, T);
  assert.ok(n.spare.monthly < 0); assert.ok(n.drawing);
  const bills = n.steps.find((s) => s.id === "bills");
  assert.equal(bills.status, "done"); assert.equal(bills.title, "Spend within what the plan can pay for");
  assert.ok(!n.steps.some((s) => s.id === "max-401k"), "nobody has pay to put in a 401(k)");
  assert.ok(!alerts(p, T).alerts.some((a) => a.id === "overspend"));
  const sv = health(p, T).parts.find((x) => x.id === "saving");
  assert.equal(sv.points, sv.max);
  // still working: the usual rule
  const w = retirementPlan(); w.expenses.push({ id: "boat", name: "Boat", category: "fun", amount: 9000, period: "monthly", essential: false });
  assert.equal(householdRetired(w, T), false); assert.equal(next(w, T).drawing, null);
  assert.ok(alerts(w, T).alerts.some((a) => a.id === "overspend"));
});

test("review 2026-11-02: a retired household with the retirement age left blank is retired (the plan's own age); a benefit started early counts from now", async () => {
  const { householdRetired, compute } = await import("./compute.js");
  const { emptyPlan } = await import("../../../core/schema/migrate.js");
  const T = "2026-11-02";
  const p = emptyPlan();
  p.household.people = [{ id: "r", name: "Ruth", role: "self", birthDate: "1950-03-10" }, { id: "s", name: "Sam", role: "partner", birthDate: "1957-06-20" }];
  p.income = [{ id: "pen", name: "Sam's pension", type: "pension", personId: "s", amount: 1500, period: "monthly" }];
  assert.equal(householdRetired(p, { today: T }), true);
  p.income.push({ id: "pay", name: "Sam's pay", type: "salary", personId: "s", amount: 2000, period: "monthly" });
  assert.equal(householdRetired(p, { today: T }), false, "pay still coming in");
  // 50, getting it now: the projection's income starts this year, not at 62
  const q = emptyPlan();
  q.household.people = [{ id: "pat", name: "Pat", role: "self", birthDate: "1976-04-10", retirementAge: 67 }];
  q.accounts = [{ id: "a", name: "Savings", type: "savings", balance: 20000 }];
  q.retirement.spendingMonthly = 2000;
  q.guide = { setup: { ss: { pat: "getting" } } }; q.retirement.socialSecurity = { pat: { claimAge: 62, monthlyAtFRA: 2142.9 } };
  const d = compute(q, { today: T });
  const first = d.rows[0];
  assert.ok(first.incomeLines.some((x) => /Social Security/.test(x.name) && x.amount > 0), "paid from this year");
});

test("recheck 2026-11-05: a spouse's top-up counts from when both have claimed, as the Social Security page says it", async () => {
  const { compute: ss } = await import("../social-security/compute.js");
  const T = "2026-11-02";
  // Ruth (born August 1960) $2,100 at full age; Sam (born June 1966) $900 of his own, so $150 a month more on Ruth's record
  const plan = (rClaim, sClaim) => {
    const p = emptyPlan();
    p.household.people = [{ id: "r", name: "Ruth", role: "self", birthDate: "1960-08-15", retirementAge: 66 }, { id: "s", name: "Sam", role: "partner", birthDate: "1966-06-15", retirementAge: 62 }];
    p.accounts = [{ id: "a", name: "Savings", type: "savings", balance: 300000, history: [] }]; p.retirement.spendingMonthly = 4000;
    p.retirement.socialSecurity = { r: { claimAge: rClaim, monthlyAtFRA: 2100 }, s: { claimAge: sClaim, monthlyAtFRA: 900 } };
    return p;
  };
  for (const [rClaim, sClaim, fromAge] of [[67, 67, 67], [67, 62, 62], [70, 62, 64]]) {
    const p = plan(rClaim, sClaim), d = ss(p, { today: T });
    const b = buildInputs(p, { today: T });
    const social = b.inputs.incomes.filter((x) => x.kind === "social");
    const top = social.filter((x) => x.personIndex === 1 && /spouse's benefit/.test(x.name));
    assert.equal(top.length, 1, `${rClaim}/${sClaim}`);
    assert.equal(top[0].yearly, d.couple.spousalCounted.s * 12); assert.equal(top[0].startAge, fromAge, `${rClaim}/${sClaim}: never before Ruth's own starts (${1960 + rClaim})`);
    assert.ok(1966 + top[0].startAge >= 1960 + rClaim, "not before the worker has claimed");
    // the projection's Social Security a year is the page's
    assert.ok(Math.abs(social.reduce((s, x) => s + x.yearly, 0) - d.householdYearly) < 1e-6); assert.equal(b.ssYearly, d.householdYearly);
    // each person's own benefit comes first (the stress tests replace a person's first Social Security line)
    assert.ok(social.findIndex((x) => x.personIndex === 1) < social.indexOf(top[0]));
  }
  // no figure of Sam's own: nothing counted for him
  const none = plan(67, 67); delete none.retirement.socialSecurity.s;
  assert.equal(buildInputs(none, { today: T }).inputs.incomes.filter((x) => x.kind === "social" && x.personIndex === 1).length, 0);
});

// recheck 2026-11-05: income on the Income page that is not pay, a pension or Social Security, after work stops. Rent goes on;
// support and other count after work only up to an end date they carry, else stop when their owner stops work; child support
// with no end date ends in the year the youngest dependent (or the child it names) turns 18; dividends and interest never.
const T5 = "2026-11-02";
const household = async (file) => { const fs = await import("node:fs"); return JSON.parse(fs.readFileSync(new URL(`../../../qa/households/${file}`, import.meta.url), "utf8").match(/## Plan JSON\s*```json\s*([\s\S]*?)```/)[1]); };
const figures = (p) => { const d = compute(p, { today: T5 }); return { success: d.result.success, end: Math.round(d.atEnd.totalReal), carries: Math.round(d.affordable), verdict: d.verdict, shortYear: d.shortYear ?? null }; };
const without = (p, name) => ({ ...p, income: p.income.filter((x) => x.name !== name) });
const yearsOf = (I, name) => project(I).rows.filter((r) => r.incomeLines.some((l) => l.name === name)).map((r) => r.year);

test("recheck 2026-11-05: help from parents with no end date does not change H-0826; with an end date it counts to it", async () => {
  const p = await household("09-near-retirement/income/H-0826-untaxed-support.md");
  assert.deepEqual(figures(p), figures(without(p, "Monthly help from parents")), "help from parents for life flipped short to tight");
  // with health cover in the spending figure (the box ticked) the recheck's figures; with the health line its $640 a month of
  // "Health premiums" gives way to Medicare for both from 2030 ($5,805 a year), so the plan carries more (review 2026-11-06)
  const inc = JSON.parse(JSON.stringify(p)); inc.retirement = { ...(inc.retirement ?? {}), healthIncluded: true };
  // loans lane 1 (2026-11-07): today's bills hold the "Mortgage (almost done)" $1,100 a month, which Debts pays off in July 2030,
  // and a $150 HELOC paid off in October 2036; they were spent for life, rising with prices. Now each ends at its payoff, as a
  // fixed amount, so the plan is on track and carries $73,878 (was short in 2059, $59,612)
  // fix round 1 (2026-11-11, money review D8): the $1,100 is typed with its balance and the escrow question was never answered, and
  // Expenses holds no property tax or home insurance bill, so the usual tax and insurance for the $610,000 home (at most half the
  // payment: $550 a month) stay in the spending after the payoff instead of leaving with the loan: tight, carries $67,433
  // (the lane's build: on track, $73,878, with no property tax anywhere after July 2030)
  // fix round 2 (2026-11-11, final check F-6): Expenses holds a bill named just "Insurance" ($1,400 a quarter), which may already
  // hold the home insurance, so only the usual property tax stays after the payoff (the page says the insurance was left to that
  // bill): carries $70,095 (was $67,433 with tax and insurance kept)
  assert.equal(figures(inc).verdict, "tight"); assert.equal(figures(inc).shortYear, null); assert.equal(figures(inc).carries, 70095);
  // seventh pass (2026-11-06): Medicare now holds a supplement (the national Medigap Plan G average, $194 a month each, $4,656 a year for the two) and Frank's
  // 2029 Medicare, with Gloria still at work, is counted (a job's plan is no longer taken to cover him): short in 2057,
  // carries $49,149; with the supplement set to $0 it is tight, $53,806
  // (with the loans ending at their payoff, loans lane 1: on track, $63,416; it was short in 2057 at $49,149)
  // (fix round 1, 2026-11-11, D8: tight, $56,970, with the usual tax and insurance kept after the payoff; the lane's build: on track, $63,416)
  // (fix round 2, 2026-11-11, F-6: only the property tax stays, the "Insurance" bill may hold the home's: tight, $59,633)
  assert.deepEqual([figures(p).verdict, figures(p).carries, figures(p).shortYear], ["tight", 59633, null], "was short in 2057 at $49,149 before the loans ended at their payoff");
  const b = buildInputs(p, { today: T5 });
  assert.equal(b.inputs.incomes.some((x) => x.name === "Monthly help from parents"), false);
  assert.deepEqual(b.otherLeft.map((x) => [x.name, x.yearly, x.why]), [["Monthly help from parents", 4800, "work"]]);
  // with an end date it counts after work (Gloria stops in 2030), to that year
  const q = JSON.parse(JSON.stringify(p)); q.income.find((x) => x.name === "Monthly help from parents").endDate = "2040-12-31";
  const J = buildInputs(q, { today: T5 });
  assert.deepEqual(yearsOf(J.inputs, "Monthly help from parents"), [2030, 2031, 2032, 2033, 2034, 2035, 2036, 2037, 2038, 2039, 2040]);
  assert.deepEqual(J.otherLeft, []);
  assert.ok(compute(q, { today: T5 }).affordable > compute(p, { today: T5 }).affordable);
});

test("recheck 2026-11-05: 'IRA withdrawals' typed as other income adds nothing after work stops (H-0796): the IRA is already in the plan", async () => {
  const p = await household("08-retired/special/H-0796-draws-from-ira.md");
  assert.deepEqual(figures(p), figures(without(p, "IRA withdrawals")));
  assert.ok(buildInputs(p, { today: T5 }).otherLeft.some((x) => x.name === "IRA withdrawals" && x.yearly === 30000 && x.why === "accounts"));
});

test("recheck 2026-11-05: child support with no end date ends in the year the youngest dependent turns 18", async () => {
  // H-0201: Dana retires in 2050; Leo (2014) and Nia (2018) are grown by then: nothing after work stops
  const p = await household("03-single-parent/base/H-0201-base.md");
  assert.deepEqual(figures(p), figures(without(p, "Child support received")));
  assert.equal(buildInputs(p, { today: T5 }).inputs.incomes.some((x) => x.name === "Child support received"), false);
  // retiring in 2030 instead: it counts from 2030 to 2036, the year Nia (born 2018) turns 18, and not after
  const q = JSON.parse(JSON.stringify(p)); q.household.people[0].retirementAge = 45;
  const I = buildInputs(q, { today: T5 }).inputs;
  assert.deepEqual(yearsOf(I, "Child support received"), [2030, 2031, 2032, 2033, 2034, 2035, 2036]);
  assert.equal(I.incomes.find((x) => x.name === "Child support received").endAge, 2036 - 1985);
  // "Child support for Zoe" ends when Zoe (not the youngest) turns 18; a dependent born later does not stretch it
  const b = await household("06-blended-family/base/H-0501-base.md");
  b.household.people.find((x) => x.role === "self").retirementAge = 45;   // Rob stops in 2027
  const K = buildInputs(b, { today: T5 }).inputs;
  assert.equal(Math.max(...yearsOf(K, "Child support for Zoe")), 2017 + 18);
  // no dependent with a birth date: it is like any other support (stops when its owner stops work)
  const r = JSON.parse(JSON.stringify(q)); r.household.people = r.household.people.filter((x) => x.role !== "dependent");
  assert.deepEqual(yearsOf(buildInputs(r, { today: T5 }).inputs, "Child support received"), []);
});

test("recheck 2026-11-05: dividends and interest are not added (the accounts' growth holds them); rent still counts, for life", async () => {
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  const p = retiredCouplePlan();
  assert.deepEqual(figures(p), figures(without(p, "Dividends")), "dividends counted on top of the brokerage's growth");
  const b = buildInputs(p, { today: T5 });
  assert.equal(b.inputs.incomes.some((x) => x.name === "Dividends"), false);
  assert.deepEqual(b.otherLeft.map((x) => [x.name, x.yearly, x.why]), [["Dividends", 4800, "growth"]]);
  // rent: from the household's first retirement year (this year: Ruth stopped at 62) for life, rising with its 2% raise
  const rent = b.inputs.incomes.find((x) => x.name === "Rental duplex");
  assert.deepEqual([rent.yearly, rent.startAge, rent.endAge, rent.cola, rent.type], [24000, 2026 - 1957, undefined, true, "rental"]);
  assert.ok([2026, 2040, 2054].every((y) => yearsOf(b.inputs, "Rental duplex").includes(y)));
  assert.ok(figures(p).carries > figures(without(p, "Rental duplex")).carries, "rent counts");
  // with an end date, to it
  const q = retiredCouplePlan(); q.income.find((x) => x.name === "Rental duplex").endDate = "2035-06-30";
  assert.equal(Math.max(...yearsOf(buildInputs(q, { today: T5 }).inputs, "Rental duplex")), 2035);
  // the first retirement year's income, by what it is: the stat's words
  const d = compute(p, { today: T5 });
  assert.deepEqual(d.coverageFrom, ["Social Security", "pensions", "rent"]);
  assert.ok(Math.abs(d.coverage - d.rows[0].income / d.rows[0].spending) < 1e-12);
});

test("recheck 2026-11-05: a partner's support with no end date counts until they stop work, as their pay did, and not after", () => {
  const p = retirementPlan();   // Sam (self) stops in 2033, Lee (partner) in 2037
  p.income.push({ id: "h", name: "Help from Lee's parents", type: "support", personId: "lee", amount: 500, period: "monthly", growth: 0, taxable: false });
  const b = buildInputs(p, { today: T5 });
  assert.deepEqual(yearsOf(b.inputs, "Help from Lee's parents"), [2033, 2034, 2035, 2036]);
  assert.equal(b.inputs.incomes.find((x) => x.name === "Lee's pay").yearly, 66000, "pay is pay only");
  assert.deepEqual(b.otherLeft.map((x) => [x.name, x.why]), [["Help from Lee's parents", "work"]]);
});

// recheck 2026-11-05, second pass (verify of the first pass)
test("recheck 2026-11-05: withdrawals from the plan's own accounts typed as income are never added, even with an end date (H-0796)", async () => {
  const { ownAccountMoney } = await import("./compute.js");
  const p = await household("08-retired/special/H-0796-draws-from-ira.md");
  // following the old advice ("give it an end date if it carries on") counted the IRA twice again: $85,416 became $106,606
  const q = JSON.parse(JSON.stringify(p)); q.income.find((x) => x.name === "IRA withdrawals").endDate = "2055-12-31";
  assert.deepEqual(figures(q), figures(without(p, "IRA withdrawals")));
  assert.equal(buildInputs(q, { today: T5 }).inputs.incomes.some((x) => x.name === "IRA withdrawals"), false);
  assert.ok(buildInputs(q, { today: T5 }).otherLeft.some((x) => x.name === "IRA withdrawals" && x.yearly === 30000 && x.why === "accounts"));
  // by its name: retirement accounts and savings drawn on; a person called Ira, a trust's payout or an annuity are not
  for (const n of ["IRA withdrawals", "401(k) distribution", "401k draw", "RMD", "Required minimum distribution", "Roth withdrawals", "403b payout", "Withdrawals from savings", "Brokerage draws", "TSP payments", "457 plan"]) assert.equal(ownAccountMoney(n), true, n);
  for (const n of ["Help from Ira", "Family trust distribution", "Monthly help from parents", "Annuity", "Withdrawals from the family trust", "Child support received"]) assert.equal(ownAccountMoney(n), false, n);
});

test("recheck 2026-11-05: only child support is child support ('Children's book royalties' is other income)", async () => {
  const p = await household("03-single-parent/base/H-0201-base.md");
  p.household.people.find((x) => x.role === "self").retirementAge = 45;   // Dana stops in 2030; Nia (the youngest, born 2018) turns 18 in 2036
  const self = p.household.people.find((x) => x.role === "self").id;
  p.income.push({ id: "roy", name: "Children's book royalties", type: "other", personId: self, amount: 800, period: "monthly", growth: 0, taxable: true });
  p.income.push({ id: "sn", name: "Support for Leo", type: "support", personId: self, amount: 300, period: "monthly", growth: 0, taxable: false });
  const b = buildInputs(p, { today: T5 });
  // royalties with no end date stop with work (listed as not counted), never counted to a child's 18th
  assert.deepEqual(yearsOf(b.inputs, "Children's book royalties"), []);
  assert.ok(b.otherLeft.some((x) => x.name === "Children's book royalties" && x.why === "work"));
  // support that names a dependent is child support, to that child's 18th (Leo, born 2014: 2032); "Child support received"
  // still runs to the youngest's (Nia: 2036)
  assert.deepEqual(yearsOf(b.inputs, "Support for Leo"), [2030, 2031, 2032]);
  assert.deepEqual(yearsOf(b.inputs, "Child support received"), [2030, 2031, 2032, 2033, 2034, 2035, 2036]);
});

test("recheck 2026-11-05: what is not counted is said with what to do: own-account withdrawals, and dividends from outside the accounts", async () => {
  const { leftWords } = await import("../careful.js");
  const ui = { h: (tag, attrs, ...kids) => kids.join("") };
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  const say = (left) => leftWords(ui, money, left).join("");
  const own = say([{ name: "IRA withdrawals", yearly: 30000, why: "accounts" }]);
  assert.match(own, /IRA withdrawals, \$30,000 a year, is not added: it comes out of your own accounts, which the plan already draws on\./);
  assert.doesNotMatch(own, /end date/, "an end date would count the IRA twice");
  assert.match(say([{ name: "IRA withdrawals", yearly: 30000, why: "accounts" }, { name: "RMD", yearly: 5000, why: "accounts" }]), /IRA withdrawals and RMD, \$35,000 a year, are not added: they come out of your own accounts/);
  const growth = say([{ name: "Dividends", yearly: 4800, why: "growth" }]);
  assert.match(growth, /already includes them\. If some of it comes from outside your accounts \(a loan you made, a trust\), type that part as other income with an end date on the Income page\./);
  assert.match(say([{ name: "Help from parents", yearly: 4800, why: "work" }]), /Give it an end date on the Income page if it carries on\./);
  // the "Not counted" row of What goes into this says why, by kind (it said "no end date, so it stops when work does" for H-0796's IRA)
  const { leftWhy } = await import("../careful.js");
  assert.deepEqual(["work", "growth", "accounts"].map((why) => leftWhy({ why })), ["no end date, so it stops when work does", "already in your accounts' growth", "taken from your own accounts, which the plan already draws on"]);
});

// review 2026-11-06 (verify of the second pass)
test("review 2026-11-06: rent named by its address or unit ('457 Elm St duplex', 'Rent from condo 401B') is rent, and a person called Roth is not a Roth account", async () => {
  const { ownAccountMoney } = await import("./compute.js");
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  // the retired couple's rent counts for life whatever it is called: the name check for money out of the plan's own accounts
  // dropped it ($85,416 a year carried became $61,416, "Paid by income" 201% became 129%) and said "it comes out of your own
  // accounts, which the plan already draws on"
  const named = (name) => { const p = retiredCouplePlan(); p.income.find((x) => x.type === "rental").name = name; return p; };
  for (const name of ["457 Elm St duplex", "Rent from condo 401B", "Unit 403 B rent", "Rent from the Roth house"]) {
    const p = named(name);
    assert.deepEqual(figures(p), figures(retiredCouplePlan()), name);
    const b = buildInputs(p, { today: T5 });
    assert.ok(b.inputs.incomes.some((x) => x.name === name && x.yearly === 24000), name);
    assert.equal(b.otherLeft.some((x) => x.why === "accounts"), false, name);
  }
  // help from a grandmother whose surname is Roth, to its end date, counts to that date like any other support
  const p = retiredCouplePlan();
  p.income.push({ id: "gr", name: "Help from Grandma Roth", type: "support", personId: "p-ruth", amount: 300, period: "monthly", growth: 0, taxable: false, endDate: "2030-12-31" });
  assert.deepEqual(yearsOf(buildInputs(p, { today: T5 }).inputs, "Help from Grandma Roth"), [2026, 2027, 2028, 2029, 2030]);
  for (const n of ["Support from Grandma Roth", "Rothman consulting", "Roth", "457 Elm St", "Unit 401B"]) assert.equal(ownAccountMoney(n), false, n);
  for (const n of ["Roth IRA withdrawals", "Roth distributions", "Roth conversion", "457(b) payout", "457 b withdrawals", "457 plan", "Draws from my Roth account"]) assert.equal(ownAccountMoney(n), true, n);
});

test("review 2026-11-06: a draw from a business or against pay is not money out of the household's own accounts", async () => {
  const { ownAccountMoney } = await import("./compute.js");
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  // "Owner's draw from business account" read as a withdrawal from the household's accounts: never counted, and the page
  // said it came out of the household's own accounts
  for (const n of ["Owner's draw from business account", "Owner’s draw from business account", "Account manager bonus draws", "Draws against commissions account", "Partnership draws from capital account"]) assert.equal(ownAccountMoney(n), false, n);
  // the accounts themselves still are, a business owner's own 401(k) included
  for (const n of ["Withdrawals from savings", "Brokerage account draws", "IRA withdrawals", "Business owner's 401(k) withdrawals", "Roth IRA withdrawals"]) assert.equal(ownAccountMoney(n), true, n);
  const p = retiredCouplePlan();
  p.income.push({ id: "od", name: "Owner's draw from business account", type: "other", personId: "p-sam", amount: 1000, period: "monthly", growth: 0, taxable: true, endDate: "2029-12-31" });
  const b = buildInputs(p, { today: T5 });
  assert.deepEqual(yearsOf(b.inputs, "Owner's draw from business account"), [2026, 2027, 2028, 2029]);
  assert.equal(b.otherLeft.some((x) => x.why === "accounts"), false);
});

// ---- the health line (2026-11-02): marketplace cover from retirement to 65 after the credit, then Medicare, on top of spending
const H = "2026-11-02";
// the family couple both stopping at 62: Bo (1988) stops in 2050 while Ana works, Ana (1990) in 2052, the household's retirement year
const at62 = async () => { const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs"); const p = familyPlan(H); for (const q of p.household.people) if (q.role !== "dependent") q.retirementAge = 62; return p; };
const healthOf = (I) => (I.events ?? []).filter((e) => e.kind === "health");

test("health line: marketplace years 2052-2054 from Healthcare before 65, Medicare from 65 from Medicare, one event a year", async () => {
  const { compute: healthcare } = await import("../healthcare/compute.js");
  const { compute: medicare } = await import("../medicare/compute.js");
  const p = await at62();
  const b = buildInputs(p, { today: H });
  assert.equal(b.inputs.retireYear, 2052);
  const hc = healthcare(p, { today: H }), md = medicare(p, { today: H });
  const ev = healthOf(b.inputs);
  assert.ok(ev.every((e) => e.label === "Health insurance" && e.spending === true), "marked as spending: guaranteed income pays it first");
  assert.equal(ev[0].year, 2052, "nothing while Ana still works: Bo joins her plan at work in 2050 and 2051");
  assert.deepEqual(hc.onWorkPlan.map((y) => y.year), [2050, 2051]);
  const cost = (y) => hc.years.find((x) => x.year === y)?.cost ?? 0, med = (y) => md.years.find((x) => x.year === y)?.totalYearly ?? 0;
  // 2052: both on the marketplace (Ana 62, Bo 64); 2053-2054: Ana on it, Bo on Medicare at 65; 2055 on: both on Medicare
  near(ev.find((e) => e.year === 2052).amount, cost(2052), 0.01); assert.equal(med(2052), 0);
  near(ev.find((e) => e.year === 2053).amount, cost(2053) + med(2053), 0.01);
  near(ev.find((e) => e.year === 2054).amount, cost(2054) + med(2054), 0.01);
  near(ev.find((e) => e.year === 2055).amount, med(2055), 0.01); assert.equal(cost(2055), 0);
  assert.equal(ev.length, b.inputs.endYear - 2052 + 1, "one event a year from 2052 to the end");
  near(med(2053), 12 * (202.9 + md.partD + md.supplement), 0.01);   // Bo alone, standard Part B, the base drug plan and a supplement, no surcharge
  assert.equal(md.supplement, 194, "no supplement entered: the national Medigap Plan G average (seventh pass; it was $0)");
  near(med(2055), 2 * med(2053), 0.01);
  const h = b.health;
  assert.equal(h.included, false);
  assert.deepEqual([h.bridge.fromYear, h.bridge.untilYear, h.bridge.years], [2052, 2054, 3]);
  near(h.bridge.total, hc.total, 0.01); near(h.bridge.monthlyFirst, cost(2052) / 12, 0.01);
  assert.equal(h.medicare.fromYear, 2053); near(h.medicare.monthlyAll, med(2055) / 12, 0.01); assert.equal(h.medicare.enrolled, 2);
  near(h.medicare.total, md.lifetime, 0.01, "every Medicare year is in retirement");
  near(h.total, ev.reduce((t, e) => t + e.amount, 0), 0.01);
  // the cliff: 2053 and 2054 are over it, the first year's lost credit is healthcare's own figure
  const over = hc.years.filter((y) => y.overCliff > 0);
  assert.equal(h.bridge.cliff.year, over[0].year); near(h.bridge.cliff.lost, over[0].lostCredit, 0.01); near(h.bridge.cliff.income, hc.cliffIncome, 0.01);
  // the projection exposes it, and the engine's rows carry it as spending
  const d = compute(p, { today: H });
  assert.deepEqual(d.health, b.health);
  near(d.rows.find((r) => r.year === 2055).eventSpending, med(2055) * d.rows.find((r) => r.year === 2055).priceLevel, 0.01);
});

// review 2026-11-02: one rule per person and year, whoever is listed first: while anyone still works, a plan through that
// job covers the household (Healthcare before 65's own rule), so neither marketplace nor Medicare is added that year
test("health line: Medicare years while someone still works are left to the job's plan, whoever is listed first (the family: Bo is 65 in 2053, Ana works to 2055)", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { compute: medicare } = await import("../medicare/compute.js");
  const b = buildInputs(familyPlan(H), { today: H });
  assert.equal(b.health.bridge, null, "Ana retires at 65: no marketplace years");
  // seventh pass (2026-11-06): Bo, 65 in 2053, has stopped while Ana works: his Medicare is counted unless the plan says her
  // job's plan covers him (retirement.medicare.jobCoversSpouse); it was taken for granted
  const md = medicare(familyPlan(H), { today: H });
  assert.equal(b.health.medicare.fromYear, 2053); assert.equal(healthOf(b.inputs)[0].year, 2053); assert.equal(b.health.onJob, null);
  assert.deepEqual([b.health.spouseOnJob.fromYear, b.health.spouseOnJob.untilYear, b.health.spouseOnJob.names, b.health.spouseOnJob.parts[0].worker], [2053, 2054, ["Bo"], "Ana"]);
  near(b.health.medicare.total, md.lifetime, 0.01, "every year the Medicare page counts");
  // with the tick, as before: the two years are left to Ana's plan, named with who works and the amount the Medicare page counts
  const t = familyPlan(H); t.retirement.medicare = { jobCoversSpouse: true };
  const bt = buildInputs(t, { today: H });
  assert.equal(bt.health.medicare.fromYear, 2055); assert.equal(healthOf(bt.inputs)[0].year, 2055); assert.equal(bt.health.spouseOnJob, null);
  assert.deepEqual([bt.health.onJob.fromYear, bt.health.onJob.untilYear, bt.health.onJob.names, bt.health.onJob.worker], [2053, 2054, ["Bo"], "Ana"]);
  near(bt.health.medicare.total + bt.health.onJob.total, md.lifetime, 0.01, "the Medicare page's lifetime is the added years plus the job's years");
  // Bo listed first: the same rule gives the same Medicare (it was 179,970 against 174,161 before the review)
  const sw = familyPlan(H); sw.household.people.find((x) => x.id === "p-bo").role = "self"; sw.household.people.find((x) => x.id === "p-ana").role = "partner";
  const bs = buildInputs(sw, { today: H });
  assert.equal(bs.inputs.people[0].name, "Bo");
  near(bs.health.medicare.total, b.health.medicare.total, 0.01); assert.equal(bs.health.bridge, null, "Bo's 2050-2052 are on Ana's plan at work");
  // roles the other way (Ana stops at 60, Bo works to 67): Bo's own 2053-2054 are not added while he works, Medicare from 2055
  const rv = familyPlan(H); rv.household.people.find((x) => x.id === "p-ana").retirementAge = 60; rv.household.people.find((x) => x.id === "p-bo").retirementAge = 67;
  const br = buildInputs(rv, { today: H });
  assert.equal(br.health.medicare.fromYear, 2055); assert.deepEqual([br.health.onJob.fromYear, br.health.onJob.names, br.health.onJob.worker], [2053, ["Bo"], "Bo"]);
});

test("health line: a premium taken out of today's expenses goes back in while a partner still works (Ana stops at 60 in 2050, Bo works to 67)", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const p = familyPlan(H); p.retirement.spendingMonthly = null;
  p.household.people.find((x) => x.id === "p-ana").retirementAge = 60; p.household.people.find((x) => x.id === "p-bo").retirementAge = 67;
  p.expenses.push({ id: "hi", name: "Health insurance", category: "health", amount: 600, period: "monthly", essential: true, inflates: true });
  const b = buildInputs(p, { today: H });
  assert.equal(b.inputs.retireYear, 2050); near(b.health.removedMonthly, 600, 0.01);
  const ev = (y) => healthOf(b.inputs).find((e) => e.year === y)?.amount ?? 0;
  // 2050-2054: Ana on Bo's plan at work, so its $600 a month goes on (and Bo's own Medicare in 2053-2054 is not added); 2055 on: Medicare for both
  for (const y of [2050, 2051, 2052, 2053, 2054]) near(ev(y), 7200, 0.01);
  near(ev(2055), 2 * 12 * (202.9 + 38.99 + 194), 0.01);   // with the Medigap Plan G default (seventh pass)
  assert.deepEqual([b.health.jobPlan.fromYear, b.health.jobPlan.untilYear, b.health.jobPlan.worker], [2050, 2054, "Bo"]);
  // so the years someone still works carry today's whole spending, premium included: 69,916 + 7,200 = 77,116, less (loans lane 1,
  // 2026-11-07) the debt payments in today's bills that Debts pays off before then: the mortgage (January 2046, $23,760 a
  // year), the Visa card (2028, $4,800) and the car loan (2030, $4,920): 77,116 - 33,480 = 43,636
  const d = compute(p, { today: H });
  const row = d.rows.find((r) => r.year === 2051);
  const paidOff = (b.inputs.loans ?? []).filter((l) => l.untilYear < 2051).reduce((t, l) => t + l.inBase, 0);
  near(paidOff, 33480, 1);
  near((row.spending + row.eventSpending) / row.priceLevel, (b.spendingYearly - paidOff + 7200), 0.01);
  near(b.spendingYearly + 7200, 77116, 1);
});

test("health line: 'my spending figure already includes health insurance' adds nothing, and the verdict moves the right way", async () => {
  const p = await at62();
  const withH = compute(p, { today: H });
  p.retirement.healthIncluded = true;
  const b = buildInputs(p, { today: H });
  assert.equal(healthOf(b.inputs).length, 0); assert.equal(b.health.included, true); assert.equal(b.health.total, 0);
  const without = compute(p, { today: H });
  near(without.spendingYearly, withH.spendingYearly, 0.01, "the typed figure is the same either way");
  assert.ok(withH.affordable < without.affordable - 2000, `health on top leaves less to spend: ${withH.affordable} vs ${without.affordable}`);
  const rank = { "on track": 0, tight: 1, short: 2 };
  assert.ok(rank[withH.verdict] >= rank[without.verdict], "never a better verdict with the cost added");
  assert.ok(withH.atEnd.totalReal < without.atEnd.totalReal);
  // guaranteed income covers a smaller share once health cover counts as spending (Lee stops with Sam in 2033, so nobody's
  // job covers them: Sam, 65, is on Medicare at once and Lee on the marketplace; with Lee working to 67, 2033 is a job year)
  const r = retirementPlan(); r.household.people.find((x) => x.id === "lee").retirementAge = 63; r.retirement.socialSecurity.sam.claimAge = 65;
  const rWith = compute(r, { today: H });
  r.retirement.healthIncluded = true;
  const rWithout = compute(r, { today: H });
  assert.ok(rWith.coverage > 0 && rWith.coverage < rWithout.coverage, `${rWith.coverage} vs ${rWithout.coverage}`);
});

test("health line: spending from Expenses keeps a Medicare line and drops a work premium; a line for someone else leaves the household's Medicare in", async () => {
  const { compute: medicare } = await import("../medicare/compute.js");
  const p = await at62();
  p.retirement.spendingMonthly = null;
  const plain = buildInputs(p, { today: H });
  assert.equal(plain.spendingSource, "expenses"); assert.ok(plain.health.medicare, "no Medicare line: Medicare is added");
  p.expenses.push({ id: "mc", name: "Medicare Part B for Bo's mother", category: "health", amount: 203, period: "monthly", essential: true, inflates: true },
    { id: "hi", name: "Health insurance premium", category: "health", amount: 640, period: "monthly", essential: true, inflates: true },
    { id: "dn", name: "Dental insurance", category: "insurance", amount: 40, period: "monthly", essential: true, inflates: true },
    { id: "rx", name: "Prescriptions", category: "health", amount: 60, period: "monthly", essential: true, inflates: true });
  const b = buildInputs(p, { today: H });
  // review 2026-11-02 (was: the mother's line dropped all of Ana's and Bo's Medicare, $179,966, and the plan looked better
  // for an added expense): nobody here is 65 yet, so the line is someone else's and stays as it is; their own Medicare is added
  assert.equal(b.health.medicareLine, null); assert.equal(b.health.paidBy, null); assert.equal(b.health.otherLine, "Medicare Part B for Bo's mother");
  near(b.health.medicare.total, medicare(p, { today: H }).lifetime, 0.01, "all of Ana's and Bo's Medicare");
  assert.ok(b.health.bridge, "the marketplace years are still added");
  assert.deepEqual(b.health.coverLines.map((x) => x.name), ["Health insurance premium"]);
  // the Medicare, dental and prescription lines stay in the carried figure; the work premium gives way to the health line
  near(b.spendingYearly, plain.spendingYearly + (203 + 40 + 60) * 12, 0.01);
  // an added expense never makes the plan carry more: the mother's $203 alone
  const q = await at62(); q.retirement.spendingMonthly = null;
  const before = compute(q, { today: H });
  q.expenses.push({ ...p.expenses.find((x) => x.id === "mc") });
  const after = compute(q, { today: H });
  assert.ok(after.affordable <= before.affordable + 1, `${after.affordable} vs ${before.affordable}`);
  // a typed figure is taken as it is: Medicare goes on top unless the box is ticked
  p.retirement.spendingMonthly = 7000;
  const typed = buildInputs(p, { today: H });
  assert.ok(typed.health.medicare); assert.equal(typed.health.medicareLine, null); near(typed.spendingYearly, 84000, 0.01);
});

test("health line: a Medicare line pays the Medicare of those 65 or over now, not of a younger spouse", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { compute: medicare } = await import("../medicare/compute.js");
  // a retired couple, 68 and 63, living on savings; Medicare Part B on Expenses is the older one's
  const p = familyPlan(H); p.household.people = p.household.people.filter((x) => x.role !== "dependent");
  p.household.people[0].birthDate = "1958-03-01"; p.household.people[1].birthDate = "1963-06-01";
  for (const q of p.household.people) q.retirementAge = 60;
  p.income = []; p.retirement.contributions = []; p.retirement.spendingMonthly = null;
  p.expenses.push({ id: "mc", name: "Medicare Part B", category: "health", amount: 203, period: "monthly", essential: true, inflates: true });
  const b = buildInputs(p, { today: H });
  assert.deepEqual(b.health.paidBy.names, ["Ana"]); assert.equal(b.health.medicareLine, "Medicare Part B");
  const md = medicare(p, { today: H });
  // 2026-2027: Ana's Medicare is the line's, Bo (63, 64) is on the marketplace; from 2028 (Bo 65) Bo's share of each year
  assert.deepEqual([b.health.bridge.fromYear, b.health.bridge.untilYear], [2026, 2027]);
  assert.equal(b.health.medicare.fromYear, 2028); assert.deepEqual(b.health.medicare.joins, [{ name: "Bo", year: 2028 }]);
  const y = md.years.find((x) => x.year === 2030);
  assert.equal(y.enrolled, 2); near(healthOf(b.inputs).find((e) => e.year === 2030).amount, y.totalYearly / 2, 0.01, "Bo's half: the same premium for each");
  const bo = md.years.filter((x) => x.year >= 2028 && x.year <= 1963 + 95).reduce((t, x) => t + x.totalYearly * ((x.year - 1963 >= 65 ? 1 : 0) / x.enrolled), 0);
  near(b.health.medicare.total, bo, 0.01);
});

test("health line: Get started's Insurance and health row is not health insurance; for a retired couple over 65 it pays their Medicare", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const rows = [["housing", "Rent", 900], ["groceries", "Groceries", 800], ["insurance", "Insurance and health", 700], ["dining", "Eating out and fun", 400]];
  const setupRows = () => rows.map(([k, n, a]) => ({ id: `setup-x-${k}`, name: n, category: k, amount: a, period: "monthly", essential: true, inflates: true }));
  const p = familyPlan(H); p.household.people = p.household.people.filter((x) => x.role !== "dependent");
  p.household.people[0].birthDate = "1958-03-01"; p.household.people[1].birthDate = "1959-06-01";
  for (const q of p.household.people) q.retirementAge = 60;
  p.income = []; p.retirement.contributions = []; p.retirement.spendingMonthly = null; p.expenses = setupRows();
  const b = buildInputs(p, { today: H });
  // review 2026-11-02 (was: all $700 came out as health cover and only $484 of Medicare came back)
  assert.deepEqual(b.health.coverLines, [], "the row is kept whole"); near(b.health.removedMonthly, 0, 0.01);
  assert.deepEqual(b.health.paidBy.names, ["Ana", "Bo"]); assert.equal(b.health.medicare, null, "their Medicare is in the row");
  assert.equal(healthOf(b.inputs).length, 0);
  // a working couple under 65 with the same row: it stays whole and the health line is added on top
  const w = await at62(); w.retirement.spendingMonthly = null; w.expenses.push(...setupRows().filter((x) => x.id === "setup-x-insurance"));
  const bw = buildInputs(w, { today: H });
  assert.deepEqual(bw.health.coverLines, []); assert.equal(bw.health.paidBy, null); assert.ok(bw.health.medicare && bw.health.bridge);
});

test("health line: Get started's own spending figure carries today's bills, so a premium in them comes out too", async () => {
  const p = await at62();
  p.expenses.push({ id: "hi", name: "Health insurance", category: "health", amount: 600, period: "monthly", essential: true, inflates: true });
  p.retirement.spendingMonthly = 5170;
  const typed = buildInputs(p, { today: H });
  assert.equal(typed.health.removedMonthly, 0, "a figure typed on this page is taken as it is"); near(typed.spendingYearly, 5170 * 12, 0.01);
  p.guide = { ...(p.guide ?? {}), setup: { ...(p.guide?.setup ?? {}), retireAuto: true } };
  const auto = buildInputs(p, { today: H });
  // review 2026-11-02 (was: the $600 stayed in the figure and the health line went on top: $7,200 a year twice)
  assert.equal(auto.spendingSource, "typed"); assert.equal(auto.health.fromSetup, true);
  near(auto.health.removedMonthly, 600, 0.01); near(auto.spendingYearly, (5170 - 600) * 12, 0.01);
  // ticked: nothing is taken out and nothing added
  p.retirement.healthIncluded = true;
  const inc = buildInputs(p, { today: H });
  near(inc.spendingYearly, 5170 * 12, 0.01); assert.equal(healthOf(inc.inputs).length, 0);
});

test("health line: with the box ticked the page can still say what cover would cost (showHealth), the engine never sees it", async () => {
  const p = await at62();
  const on = compute(p, { today: H });
  p.retirement.healthIncluded = true;
  const plain = compute(p, { today: H }), shown = compute(p, { today: H, showHealth: true });
  assert.equal(plain.health.shown, undefined);
  near(shown.health.shown.total, on.health.total, 0.01); near(shown.health.shown.bridge.monthlyLow, on.health.bridge.monthlyLow, 0.01);
  near(shown.affordable, plain.affordable, 0.01, "the figures are the box's");
});

test("health line: which Expenses lines are health insurance", async () => {
  const { healthLine } = await import("./compute.js");
  const k = (name, category = "health", id = "x") => healthLine({ id, name, category });
  assert.equal(k("Medicare premiums"), "medicare"); assert.equal(k("Medigap plan G", "insurance"), "medicare"); assert.equal(k("Part D drug plan"), "medicare");
  assert.equal(k("Health insurance", "insurance"), "cover"); assert.equal(k("Marketplace plan", "other"), "cover"); assert.equal(k("COBRA"), "cover"); assert.equal(k("Insurance premium"), "cover");
  assert.equal(k("Car and home insurance", "insurance"), null); assert.equal(k("Dental insurance"), null); assert.equal(k("Life insurance premium"), null);
  assert.equal(k("Doctor visits"), null); assert.equal(k("Prescriptions"), null); assert.equal(k("Insurance premium", "insurance"), null, "an insurance line has to say health");
  // review 2026-11-02: cover held with other things is "mixed", never taken out whole
  assert.equal(k("Insurance and health", "insurance", "setup-x-insurance"), "mixed", "Get started's row: premiums you pay yourself, medicine");
  assert.equal(k("Insurance and health", "insurance"), "mixed"); assert.equal(k("Health insurance & prescriptions"), "mixed"); assert.equal(k("Health insurance, gym"), "mixed");
});

test("health line: no recursion, and either page can load first", async () => {
  const { planIncome } = await import("../medicare/compute.js");
  const p = await at62();
  assert.equal(healthOf(buildInputs(p, { today: H, health: false }).inputs).length, 0, "the run the premiums are priced on has no health line");
  assert.equal(buildInputs(p, { today: H, health: false }).health, null);
  assert.equal(healthOf(planIncome(p, { today: H }).inputs).length, 0);
  const { spawnSync } = await import("node:child_process");
  for (const first of ["../medicare/compute.js", "../healthcare/compute.js", "./compute.js"]) {
    const url = new URL(first, import.meta.url).href, fx = new URL("../../../qa/fixtures/family-plan.mjs", import.meta.url).href;
    const code = `const m = await import(${JSON.stringify(url)}); const { familyPlan } = await import(${JSON.stringify(fx)}); const r = m.compute(familyPlan("${H}"), { today: "${H}" }); if (!r.ready) process.exit(2);`;
    const run = spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8" });
    assert.equal(run.status, 0, `${first} first: ${run.stderr}`);
  }
  // Get started's compute first (this page reads its retireDefault, and it reads this page's compute)
  const su = new URL("../../overview/setup/compute.js", import.meta.url).href, pr = new URL("./compute.js", import.meta.url).href, fx = new URL("../../../qa/fixtures/family-plan.mjs", import.meta.url).href;
  const code = `await import(${JSON.stringify(su)}); const m = await import(${JSON.stringify(pr)}); const { familyPlan } = await import(${JSON.stringify(fx)}); if (!m.compute(familyPlan("${H}"), { today: "${H}" }).ready) process.exit(2);`;
  const run = spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8" });
  assert.equal(run.status, 0, `setup first: ${run.stderr}`);
});

// ---- review 2026-11-02 (third pass): who works, Get started's live figure, cover alongside Medicare, one reason a year
const noJobLee = (born) => {
  const p = retirementPlan();
  p.income = p.income.filter((i) => i.personId !== "lee");
  p.retirement.contributions = p.retirement.contributions.filter((c) => c.personId !== "lee");
  const lee = p.household.people.find((x) => x.id === "lee"); lee.birthDate = born; delete lee.retirementAge;   // the plan's 65
  p.guide = { setup: { status: { sam: "work", lee: "none" } } };
  return p;
};

test("health line: a partner with no pay does not work, so the retired one's Medicare is added and the partner's own cover priced", async () => {
  const { compute: healthcare } = await import("../healthcare/compute.js");
  const { compute: medicare } = await import("../medicare/compute.js");
  const { workRule } = await import("./compute.js");
  const p = noJobLee("1975-08-22");
  const b = buildInputs(p, { today: H });
  const works = workRule(p, b.inputs.people, { today: H, incomes: b.inputs.incomes });
  const [sam, lee] = b.inputs.people;
  assert.equal(works(sam, 2030), true, "Sam has a salary and is under 65"); assert.equal(works(sam, 2033), false, "65: retired");
  assert.equal(works(lee, 2030), false, "no pay, and Get started says not working now");
  // was: 2033-2039 left to "Lee's job" (no Medicare for Sam, $199,841 against the Medicare page's $220,160), Lee's cover never priced
  const md = medicare(p, { today: H }), hc = healthcare(p, { today: H });
  assert.equal(b.health.onJob, null);
  // (220,160.16 before the seventh pass's supplement: + $2,328 a person-year over 62 person-years)
  near(b.health.medicare.total, md.lifetime, 0.01, "every Medicare year of the Medicare page"); near(b.health.medicare.total, 220160.16 + 2328 * 62, 0.05);
  assert.equal(b.health.medicare.fromYear, 2033);
  // Lee on the marketplace from Sam's retirement to 65 (2033-2039), Lee covered through Sam's job before that
  assert.deepEqual(hc.years.map((y) => y.year), [2033, 2034, 2035, 2036, 2037, 2038, 2039]); assert.deepEqual(hc.years[0].covered, ["Lee"]);
  assert.deepEqual(hc.onWorkPlan.map((y) => y.year), [2026, 2027, 2028, 2029, 2030, 2031, 2032]); assert.equal(hc.onWorkPlan[0].worker, "Sam");
  near(b.health.bridge.total, hc.total, 0.01);
  const ev = (y) => (b.inputs.events ?? []).find((e) => e.kind === "health" && e.year === y)?.amount ?? 0;
  near(ev(2033), hc.years[0].cost + md.years.find((y) => y.year === 2033).totalYearly, 0.01);
  // "retired" in Get started ends work too, even with pay on Income; with pay and no status the age decides
  const q = retirementPlan(); q.guide = { setup: { status: { lee: "retired" } } };
  const bq = buildInputs(q, { today: H });
  assert.equal(workRule(q, bq.inputs.people, { today: H, incomes: bq.inputs.incomes })(bq.inputs.people[1], 2034), false);
  const r = buildInputs(retirementPlan(), { today: H });
  assert.equal(workRule(retirementPlan(), r.inputs.people, { today: H, incomes: r.inputs.incomes })(r.inputs.people[1], 2034), true, "Lee's salary, under 67");
  // the fixture: Sam's 2033-2036, while Lee works, were on Lee's job; since the seventh pass they are counted (no tick), and only
  // Lee's own 2035-2036, while she works, are left to her job
  assert.deepEqual(r.health.spouseOnJob.parts.map((x) => [x.fromYear, x.untilYear, x.worker, x.names.join("+")]), [[2033, 2036, "Lee", "Sam"]]);
  assert.deepEqual(r.health.onJob.parts.map((x) => [x.fromYear, x.untilYear, x.worker, x.names.join("+")]), [[2035, 2036, "Lee", "Lee"]]);
});

test("health line: Get started's own figure is worked out from today's bills, so a premium added or changed later comes out only once", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { retireDefault } = await import("../../overview/setup/compute.js");
  const p = familyPlan(H);
  p.retirement.spendingMonthly = retireDefault(p, H); p.guide = { setup: { retireAuto: true } };
  assert.equal(p.retirement.spendingMonthly, 4570);
  near(buildInputs(p, { today: H }).spendingYearly, 4570 * 12, 0.01);
  // a $600 premium added on Expenses afterwards: was $3,970 a month (600 taken out of a figure that never had it)
  p.expenses.push({ id: "hi", name: "Health insurance", category: "health", amount: 600, period: "monthly", essential: true, inflates: true });
  const b = buildInputs(p, { today: H });
  assert.equal(b.setupMonthly, 5170, "Get started's figure from today's bills"); near(b.health.removedMonthly, 600, 0.01);
  near(b.spendingYearly, 4570 * 12, 0.01);
  assert.equal(compute(p, { today: H }).setupMonthly, 5170, "the page shows it in Retirement settings");
  // changed to $800: still $4,570 a month before health cover
  p.expenses.find((x) => x.id === "hi").amount = 800;
  near(buildInputs(p, { today: H }).spendingYearly, 4570 * 12, 0.01);
  // a typed figure is taken as it is (retireAuto off): the saved figure, premium or not
  p.guide.setup.retireAuto = false;
  const t = buildInputs(p, { today: H });
  assert.equal(t.setupMonthly, null); near(t.spendingYearly, 4570 * 12, 0.01); near(t.health.removedMonthly, 0, 0.01);
});

test("setupFigure is Get started's retireDefault, worked out without loading Get started (plans with setup rows, loans, childcare, a retired adult)", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { retireDefault } = await import("../../overview/setup/compute.js");
  const { setupFigure } = await import("./compute.js");
  const plans = [familyPlan(H), retirementPlan(), emptyPlan()];
  const rows = familyPlan(H); rows.expenses.push(
    { id: "setup-x-housing", name: "Home costs", category: "housing", amount: 900, period: "monthly" }, { id: "setup-x-childcare", name: "Childcare", category: "childcare", amount: 1200, period: "monthly" },
    { id: "setup-x-insurance", name: "Insurance and health", category: "insurance", amount: 5400, period: "annual" }, { id: "kids", name: "Daycare", category: "childcare", amount: 800, period: "monthly" },
    { id: "old", name: "Old gym", category: "fun", amount: 40, period: "monthly", endDate: "2025-01-31" });
  plans.push(rows);
  const total = familyPlan(H); total.expenses = [{ id: "setup-x-total", name: "Monthly spending (rough)", category: "other", amount: 3500, period: "monthly" }]; plans.push(total);
  const loanBill = familyPlan(H); loanBill.expenses.push({ id: "car", name: "Car payment", category: "debt", amount: 410, period: "monthly" }); plans.push(loanBill);
  const retired = familyPlan(H); retired.guide = { setup: { status: { "p-ana": "retired" } } }; retired.household.people[1].retirementAge = 75; plans.push(retired);
  for (const [i, p] of plans.entries()) {
    for (const today of [H, null, "2040-06-30"]) assert.equal(setupFigure(p, today), retireDefault(p, today), `plan ${i} on ${today}`);
  }
});

test("health line: with everyone 65 or over and retired, a health insurance line is cover alongside Medicare: it stays and pays their Medicare", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const couple = (lines) => {
    const p = familyPlan(H); p.household.people = p.household.people.filter((x) => x.role !== "dependent");
    p.household.people[0].birthDate = "1958-03-01"; p.household.people[1].birthDate = "1959-06-01";
    for (const q of p.household.people) q.retirementAge = 60;
    p.income = []; p.retirement.contributions = []; p.retirement.spendingMonthly = null; p.debts = [];
    p.expenses = [{ id: "r", name: "Rent", category: "housing", amount: 2586, period: "monthly", essential: true, inflates: true }, ...lines.map((x) => ({ period: "monthly", essential: true, inflates: true, ...x }))];
    return p;
  };
  // a supplement and a Medicare line: was the supplement's $300 taken out and nothing put back
  const a = buildInputs(couple([{ id: "s", name: "Supplemental insurance", category: "health", amount: 300 }, { id: "m", name: "Medicare premiums", category: "health", amount: 490 }]), { today: H });
  assert.deepEqual(a.health.coverLines, []); near(a.spendingYearly, (2586 + 300 + 490) * 12, 0.01);
  assert.deepEqual(a.health.paidBy.names, ["Ana", "Bo"]); assert.equal(a.health.paidBy.era, false); assert.equal(healthOf(a.inputs).length, 0);
  // one "Health insurance" line: was $900 taken out and $483.78 of Medicare added ($416 a month less)
  const b = buildInputs(couple([{ id: "h", name: "Health insurance", category: "health", amount: 900 }]), { today: H });
  assert.deepEqual(b.health.coverLines, []); near(b.spendingYearly, (2586 + 900) * 12, 0.01);
  assert.deepEqual(b.health.paidBy, { line: "Health insurance", ids: ["p-ana", "p-bo"], names: ["Ana", "Bo"], era: true });
  assert.equal(b.health.medicare, null); assert.equal(healthOf(b.inputs).length, 0);
  // one of them under 65 (Bo 63): the line is cover before Medicare again, and comes out
  const c = couple([{ id: "h", name: "Health insurance", category: "health", amount: 900 }]); c.household.people[1].birthDate = "1963-06-01";
  near(buildInputs(c, { today: H }).health.removedMonthly, 900, 0.01);
});

test("health line: one reason a year: Medicare a line on Expenses pays is never also left to a job's plan", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { compute: medicare } = await import("../medicare/compute.js");
  // Ruth 72, retired; Sam 69, still paid until 70 (the projection's "Sam's pay"); Medicare premiums on Expenses
  const p = familyPlan(H); p.household.people = p.household.people.filter((x) => x.role !== "dependent");
  Object.assign(p.household.people[0], { name: "Ruth", birthDate: "1954-03-10", retirementAge: 62, lifeExpectancy: 100 });
  Object.assign(p.household.people[1], { name: "Sam", birthDate: "1957-06-20", retirementAge: 70, lifeExpectancy: 90 });
  p.income = [{ id: "pay", name: "Sam's consulting", type: "business", personId: "p-bo", amount: 2000, period: "monthly", growth: 0, taxable: true }];
  p.retirement.contributions = []; p.retirement.spendingMonthly = null;
  p.expenses.push({ id: "mc", name: "Medicare premiums", category: "health", amount: 370, period: "monthly", essential: true, inflates: true });
  const b = buildInputs(p, { today: H });
  assert.deepEqual(b.health.paidBy.names, ["Ruth", "Sam"]);
  assert.equal(b.health.onJob, null, "was: 2026 'Ruth is 65 or over while Sam still works' next to 'Medicare for Ruth and Sam is already in your spending'");
  // Get started's mixed row pays Ruth's only (Sam still works in 2026): 2026 is Sam's job year, for Sam alone, at his share
  p.expenses = p.expenses.filter((x) => x.id !== "mc").concat({ id: "setup-x-insurance", name: "Insurance and health", category: "insurance", amount: 700, period: "monthly", essential: true, inflates: true });
  const m = buildInputs(p, { today: H });
  assert.deepEqual(m.health.paidBy.names, ["Ruth"]);
  assert.deepEqual([m.health.onJob.fromYear, m.health.onJob.untilYear, m.health.onJob.names, m.health.onJob.worker], [2026, 2026, ["Sam"], "Sam"]);
  near(m.health.onJob.total, medicare(p, { today: H }).years.find((x) => x.year === 2026).totalYearly / 2, 0.01);
});

test("health line: the words' data: the work premium kept apart from the total, and whether the marketplace years have a credit", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const p = familyPlan(H); p.retirement.spendingMonthly = null;
  p.household.people.find((x) => x.id === "p-ana").retirementAge = 60; p.household.people.find((x) => x.id === "p-bo").retirementAge = 67;
  p.expenses.push({ id: "hi", name: "Health insurance", category: "health", amount: 600, period: "monthly", essential: true, inflates: true });
  const b = buildInputs(p, { today: H });
  near(b.health.jobPlan.total, 600 * 12 * 5, 0.01);
  near(b.health.total - b.health.jobPlan.total, b.health.medicare.total, 0.01, "'in all' without the premium: Medicare only");
  near(b.health.medicare.total, 174160.8 + 2328 * 60, 0.05);   // + the supplement over 60 person-years (seventh pass)
  // the couple at 62: credits in the marketplace years, none under the poverty line
  const c = buildInputs(await at62(), { today: H });
  assert.ok(c.health.bridge.credit > 0); assert.deepEqual(c.health.bridge.underLine, []);
  // the retired 68/63 couple of an earlier test (Part B on Expenses): 2026's income was under the poverty line until the
  // marketplace counted Ana's untaxed Social Security (fifth pass); Lee with no job (2033, before any Social Security) still is
  const o = familyPlan(H); o.household.people = o.household.people.filter((x) => x.role !== "dependent");
  o.household.people[0].birthDate = "1958-03-01"; o.household.people[1].birthDate = "1963-06-01";
  for (const q of o.household.people) q.retirementAge = 60;
  o.income = []; o.retirement.contributions = []; o.retirement.spendingMonthly = null;
  o.expenses.push({ id: "mc", name: "Medicare Part B", category: "health", amount: 203, period: "monthly", essential: true, inflates: true });
  assert.deepEqual(buildInputs(o, { today: H }).health.bridge.underLine, [], "was: [2026]");
  const l = retirementPlan(); l.income = l.income.filter((x) => x.personId !== "lee"); l.retirement.contributions = l.retirement.contributions.filter((x) => x.personId !== "lee");
  assert.deepEqual(buildInputs(l, { today: H }).health.bridge.underLine, [2033]);
});

// ---- review 2026-11-02 (fourth pass): pay is a job or a business, a "work" answer counts, both pages price the same years,
// the spending box shows the figure the plan counts, and "after the credit" only over years that all have one
const rentLee = (line) => {
  // the retirement fixture with Lee's salary swapped for other income she owns (her IRA saving kept); nothing said in Get started
  const p = retirementPlan();
  p.income = p.income.filter((x) => x.personId !== "lee").concat({ personId: "lee", growth: 0, taxable: true, period: "monthly", ...line });
  return p;
};

test("fourth pass: rent, dividends, pensions and other income never make anyone work: Lee's rent leaves Sam's Medicare and Lee's own cover in", async () => {
  const { compute: healthcare } = await import("../healthcare/compute.js");
  const { compute: medicare } = await import("../medicare/compute.js");
  const { workRule } = await import("./compute.js");
  const p = rentLee({ id: "rent", name: "Rental condo", type: "rental", amount: 1500, growth: 0.02 });
  const b = buildInputs(p, { today: H });
  const [sam, lee] = b.inputs.people;
  // the engine still brings her rent in as income, under its own name (the FIRE answer's incomeOther), never as "Lee's pay"
  assert.ok(b.inputs.incomes.some((x) => x.name === "Rental condo"), "the engine still brings her rent in as income");
  assert.ok(!b.inputs.incomes.some((x) => x.name === "Lee's pay"), "rent is not pay");
  assert.equal(workRule(p, b.inputs.people, { today: H })(lee, 2034), false, "was: true (\"Lee's pay\" counted as a job)");
  assert.equal(workRule(p, b.inputs.people, { today: H })(sam, 2030), true);
  // was: $246,687, Medicare only from 2037, 2033-2036 "a plan through Lee's job"; now Medicare from 2033 and Lee's marketplace 2033-2034
  assert.equal(b.health.onJob, null);
  const md = medicare(p, { today: H }), hc = healthcare(p, { today: H });
  // merged with the FIRE answer (round 5): the rent is its own line from 2033 for life (it stopped at Lee's 66 inside "Lee's
  // pay"), so the plan's income is $18,000 higher every year and Medicare's income surcharge applies in 21 years (2045-2065):
  // Medicare $264,103 -> $295,353, the marketplace 2033 $602 -> $588 and 2034 $4,220 -> $4,227, the line $268,924 -> $300,168
  // (seventh pass: + the Medigap Plan G default, $2,328 a person-year over 62 person-years: 295,353 -> 439,689; the line 300,168 -> 444,504)
  assert.equal(b.health.medicare.fromYear, 2033); near(b.health.medicare.total, md.lifetime, 0.01); near(b.health.medicare.total, 295353 + 2328 * 62, 1);
  assert.equal(b.health.medicare.surchargeYears, 21);
  assert.deepEqual(hc.years.map((y) => y.year), [2033, 2034]); near(hc.years[0].cost, 588, 1); near(hc.years[1].cost, 4227, 1);
  near(b.health.bridge.total, hc.total, 0.01); near(b.health.total, 300168 + 2328 * 62, 1);
  assert.equal(hc.noBridge, false, "was: \"no one needs marketplace cover: everyone works until 65\"");
  // $400 a month of dividends, other income and a pension owned by Lee: the same
  for (const line of [{ id: "div", name: "Dividends", type: "investment", amount: 400 }, { id: "oth", name: "Royalties", type: "other", amount: 400 }, { id: "pen", name: "Lee's small pension", type: "pension", amount: 400 }]) {
    const q = rentLee(line), bq = buildInputs(q, { today: H });
    assert.equal(workRule(q, bq.inputs.people, { today: H })(bq.inputs.people[1], 2034), false, line.type);
    assert.equal(bq.health.onJob, null, line.type); assert.equal(bq.health.medicare.fromYear, 2033, line.type);
  }
  // Lee's salary back: she works to 67; Sam's 2033-2036 were on her job's plan, and are counted since the seventh pass (no tick)
  const r = buildInputs(retirementPlan(), { today: H });
  assert.deepEqual([r.health.spouseOnJob.fromYear, r.health.spouseOnJob.untilYear], [2033, 2036]);
  const rt = retirementPlan(); rt.retirement.medicare = { jobCoversSpouse: true };
  assert.deepEqual([buildInputs(rt, { today: H }).health.onJob.fromYear, buildInputs(rt, { today: H }).health.onJob.untilYear], [2033, 2036], "with the tick, as before");
});

test("fourth pass: a retired couple's rental is not a job: Medicare from this year for both, no 'still works' year", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { compute: medicare } = await import("../medicare/compute.js");
  // the retired couple seed's shape: Ruth 72, Sam 69 (retirement age 70); Sam's salary ended last year, a rental duplex is his
  const p = familyPlan(H); p.household.people = p.household.people.filter((x) => x.role !== "dependent");
  Object.assign(p.household.people[0], { name: "Ruth", birthDate: "1954-03-10", retirementAge: 62, lifeExpectancy: 100 });
  Object.assign(p.household.people[1], { name: "Sam", birthDate: "1957-06-20", retirementAge: 70, lifeExpectancy: 90 });
  p.income = [
    { id: "rent", name: "Rental duplex", type: "rental", personId: "p-bo", amount: 2000, period: "monthly", growth: 0.02, taxable: true },
    { id: "old", name: "Sam's old salary", type: "salary", personId: "p-bo", amount: 6000, period: "monthly", growth: 0, taxable: true, endDate: "2025-12-31" },
  ];
  p.retirement.contributions = []; p.retirement.spendingMonthly = null; p.debts = [];
  const b = buildInputs(p, { today: H });
  // was: "In 2026 Ruth is 65 or over while Sam still works", and 2026's Medicare for both ($5,805) left out
  assert.equal(b.health.onJob, null);
  assert.equal(b.health.medicare.fromYear, 2026); near(b.health.medicare.total, medicare(p, { today: H }).lifetime, 0.01);
});

test("fourth pass: pay owned by a child never makes an adult work; pay with no owner is the first adult's", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { workRule } = await import("./compute.js");
  const p = familyPlan(H);
  p.income = p.income.filter((x) => x.personId !== "p-ana").concat({ id: "cy-job", name: "Cy's summer job", type: "salary", personId: "p-cy", amount: 800, period: "monthly", growth: 0, taxable: true });
  const people = buildInputs(p, { today: H }).inputs.people;
  assert.equal(people[0].name, "Ana");
  // review 2026-11-06: her 401(k) saving with a match is work (the one work rule, Financial independence's since 2026-11-05)
  assert.equal(workRule(p, people, { today: H })(people[0], 2030), true, "her 401(k) saving at work");
  p.retirement.contributions = p.retirement.contributions.filter((c) => c.personId !== "p-ana");
  assert.equal(workRule(p, people, { today: H })(people[0], 2030), false, "was: true (Cy's pay counted as Ana's)");
  p.income.find((x) => x.id === "cy-job").personId = "";
  assert.equal(workRule(p, people, { today: H })(people[0], 2030), true, "no owner: the first adult's");
});

test("fourth pass: a Get started answer of work counts with no Income line: no marketplace years before the household retires", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { compute: healthcare } = await import("../healthcare/compute.js");
  const { workRule } = await import("./compute.js");
  const p = familyPlan(H); p.income = []; p.guide = { setup: { status: { "p-ana": "work", "p-bo": "work" } } };
  const b = buildInputs(p, { today: H });
  const [ana, bo] = b.inputs.people;
  const works = workRule(p, b.inputs.people, { today: H });
  assert.equal(works(ana, 2054), true); assert.equal(works(ana, 2055), false, "65: retired"); assert.equal(works(bo, 2049), true); assert.equal(works(bo, 2050), false);
  // was: 29 marketplace years 2026-2054 for Ana, Bo and Cy at income $0 ($741,455), none of them in the projection
  const hc = healthcare(p, { today: H });
  assert.equal(hc.noBridge, true); assert.equal(hc.total, 0);
  assert.deepEqual(hc.onWorkPlan.map((y) => y.year), [2050, 2051, 2052], "Bo on Ana's plan, as with their salaries");
  assert.equal(b.inputs.retireYear, 2055);
  near(b.health.total, buildInputs(familyPlan(H), { today: H }).health.total, 0.01, "the same health line as with their pay on Income");
  // "none" means not working, even with a salary on Income
  const q = familyPlan(H); q.guide = { setup: { status: { "p-bo": "none" } } };
  const qp = buildInputs(q, { today: H }).inputs.people;
  assert.equal(workRule(q, qp, { today: H })(qp[1], 2030), false);
});

test("fourth pass: the Healthcare page and the health line price the same years (fifth pass: Ana not working no longer holds the household at work)", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { compute: healthcare } = await import("../healthcare/compute.js");
  const { compute: medicare } = await import("../medicare/compute.js");
  // Ana (the household's retirement year: 65 in 2055) is not working now and has no pay; Bo works to 62 (2050)
  const p = familyPlan(H);
  p.income = p.income.filter((x) => x.personId !== "p-ana"); p.retirement.contributions = p.retirement.contributions.filter((c) => c.personId !== "p-ana");
  p.guide = { setup: { status: { "p-ana": "none" } } };
  const b = buildInputs(p, { today: H }), hc = healthcare(p, { today: H }), md = medicare(p, { today: H });
  // fifth pass: the household retires when Bo, the one who works, stops (was 2055, Ana's 65th, with 2050-2054 at income $0);
  // (the seventh pass made it this year; its verify: Ana is 36, a parent at home under 55, so Bo's work holds the household at
  // work until he stops, as the fifth pass had it)
  assert.equal(b.inputs.retireYear, 2050);
  assert.deepEqual([hc.onWorkPlan[0].year, hc.onWorkPlan.at(-1).year, hc.onWorkPlan[0].worker], [2026, 2049, "Bo"], "Ana on Bo's plan while he works");
  // 2050 on: nobody works, so the marketplace (Ana to 2054, Bo to 2052) and Bo's Medicare from 2053
  assert.equal(hc.years[0].year, 2050); assert.deepEqual(hc.years[0].covered, ["Ana", "Bo"]);
  // was: the health line began in 2055, leaving out the page's 2050-2054 and Bo's Medicare 2053-2054
  assert.equal(b.health.bridge.fromYear, 2050); assert.equal(b.health.bridge.years, hc.years.length); near(b.health.bridge.total, hc.total, 0.01);
  assert.equal(b.health.medicare.fromYear, 2053); near(b.health.medicare.total, md.lifetime, 0.01);
  const ev = (y) => (b.inputs.events ?? []).find((e) => e.kind === "health" && e.year === y)?.amount ?? 0;
  near(ev(2050), hc.years[0].cost, 0.01); near(ev(2053), hc.years.find((y) => y.year === 2053).cost + md.years.find((y) => y.year === 2053).totalYearly, 0.01);
  assert.equal(ev(2049), 0, "Bo still works in 2049");
});

test("fourth pass: Retirement settings' box shows the figure the plan counts before health insurance, and a lower figure typed lowers spending", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { retireDefault } = await import("../../overview/setup/compute.js");
  const { saveSpendingFigure } = await import("./compute.js");
  // Get started's figure (4,570), then a $600 premium added on Expenses: the plan counts 4,570 before health cover
  const p = familyPlan(H);
  p.retirement.spendingMonthly = retireDefault(p, H); p.guide = { setup: { retireAuto: true } };
  p.expenses.push({ id: "hi", name: "Health insurance", category: "health", amount: 600, period: "monthly", essential: true, inflates: true });
  const d = compute(p, { today: H });
  assert.equal(d.setupMonthly, 5170); near(d.spendingYearly / 12, 4570, 0.01);
  assert.equal(d.figureMonthly, 4570, "the box (and its fold status) show what the plan counts, not 5,170 with the premium in it");
  const saved = (typed) => { const q = structuredClone(p); saveSpendingFigure(q, typed, d.figureMonthly); return q; };
  // was: typing 5,000 under a box showing 5,170 raised spending from 4,570 to 5,000; now 5,000 is above the 4,570 shown
  const five = saved(5000); assert.equal(five.guide.setup.retireAuto, false); near(buildInputs(five, { today: H }).spendingYearly / 12, 5000, 0.01);
  const four = saved(4000); near(buildInputs(four, { today: H }).spendingYearly / 12, 4000, 0.01, "lower than shown: lower spending");
  // the figure shown, saved again: still Get started's, still 4,570, the saved figure untouched
  const same = saved(4570); assert.equal(same.guide.setup.retireAuto, true); assert.equal(same.retirement.spendingMonthly, 4570);
  near(buildInputs(same, { today: H }).spendingYearly / 12, 4570, 0.01);
  // a typed figure (not Get started's) is shown as typed; no figure: nothing shown (today's expenses)
  const t = retirementPlan(); assert.equal(compute(t, { today: H }).figureMonthly, 6500);
  t.retirement.spendingMonthly = null; assert.equal(compute(t, { today: H }).figureMonthly, null);
});

test("fourth pass: 'after the credit' only when every marketplace year has one (the 68/63 couple, Lee with no job, the couple at 62)", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { creditWords } = await import("./compute.js");
  const MIXED = "marketplace; with the credit in the years it applies";
  // the retired 68/63 couple: fifth pass, both years with a credit (2026 read as under the poverty line before the marketplace
  // counted Ana's untaxed Social Security); Lee with no job below is the mixed case now
  const o = familyPlan(H); o.household.people = o.household.people.filter((x) => x.role !== "dependent");
  o.household.people[0].birthDate = "1958-03-01"; o.household.people[1].birthDate = "1963-06-01";
  for (const q of o.household.people) q.retirementAge = 60;
  o.income = []; o.retirement.contributions = []; o.retirement.spendingMonthly = null;
  o.expenses.push({ id: "mc", name: "Medicare Part B", category: "health", amount: 203, period: "monthly", essential: true, inflates: true });
  const c = buildInputs(o, { today: H }).health.bridge;
  assert.deepEqual([c.years, c.creditYears, c.underLine], [2, 2, []], "was: [2, 1, [2026]]"); assert.equal(creditWords(c), "marketplace, after the credit");
  // Lee with no job (and nothing in Get started): 2033 under the poverty line, 2034 with a credit
  const l = retirementPlan(); l.income = l.income.filter((x) => x.personId !== "lee"); l.retirement.contributions = l.retirement.contributions.filter((x) => x.personId !== "lee");
  const lb = buildInputs(l, { today: H }).health.bridge;
  assert.deepEqual([lb.fromYear, lb.years, lb.creditYears, lb.underLine], [2033, 2, 1, [2033]]); assert.equal(creditWords(lb), MIXED);
  // the couple at 62: 2052 with a credit, 2053 and 2054 over the cliff (no credit)
  const g = buildInputs(await at62(), { today: H }).health.bridge;
  assert.deepEqual([g.years, g.creditYears, g.cliff.yearsList], [3, 1, [2053, 2054]]); assert.equal(creditWords(g), MIXED);
  // every year with a credit, and none
  const r = buildInputs(rentLee({ id: "rent", name: "Rental condo", type: "rental", amount: 1500, growth: 0.02 }), { today: H }).health.bridge;
  assert.deepEqual([r.years, r.creditYears], [2, 2]); assert.equal(creditWords(r), "marketplace, after the credit");
  assert.equal(creditWords({ years: 2, creditYears: 0 }), "marketplace, no credit");
});

// ---- review 2026-11-02 (fifth pass): who is covered by whose plan, the household's retirement year, rent by its own name,
// the marketplace's own income, and the words naming each person's years
const fifth = {
  // the family with Ana's salary taken out and a summer job of Cy's (a child): Ana has no pay and said nothing in Get started
  // (review 2026-11-06: and her 401(k) saving, which is work by the one work rule)
  childJob: async () => { const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs"); const p = familyPlan(H); p.income = p.income.filter((x) => x.personId !== "p-ana").concat({ id: "cy-job", name: "Cy's summer job", type: "salary", personId: "p-cy", amount: 800, period: "monthly", growth: 0, taxable: true }); p.retirement.contributions = p.retirement.contributions.filter((c) => c.personId !== "p-ana"); return p; },
  // Ana "not working now" with no pay, Bo works to 62 (2050)
  anaNone: async () => { const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs"); const p = familyPlan(H); p.income = p.income.filter((x) => x.personId !== "p-ana"); p.retirement.contributions = p.retirement.contributions.filter((c) => c.personId !== "p-ana"); p.guide = { setup: { status: { "p-ana": "none" } } }; return p; },
  // the retired 68/63 couple (Part B on Expenses): Ana gets Social Security, Bo is on the marketplace 2026-2027
  c6863: async () => { const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs"); const o = familyPlan(H); o.household.people = o.household.people.filter((x) => x.role !== "dependent"); o.household.people[0].birthDate = "1958-03-01"; o.household.people[1].birthDate = "1963-06-01"; for (const q of o.household.people) q.retirementAge = 60; o.income = []; o.retirement.contributions = []; o.retirement.spendingMonthly = null; o.expenses.push({ id: "mc", name: "Medicare Part B", category: "health", amount: 203, period: "monthly", essential: true, inflates: true }); return o; },
};

test("fifth pass: a first adult with no pay and no Get started answer is presumed at work until the household retires: Bo on Ana's plan, the family's health line", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { compute: healthcare } = await import("../healthcare/compute.js");
  const { workRule } = await import("./compute.js");
  const family = buildInputs(familyPlan(H), { today: H }).health;
  // seventh pass: 174,161 + the Medigap Plan G default (+139,680) + Bo's 2053-2054 Medicare while Ana works (+10,461.36)
  near(family.total, 324302, 1); assert.equal(family.spouseOnJob.parts[0].presumedUntil, null, "Ana's salary: nothing presumed");
  const noIncome = familyPlan(H); noIncome.income = []; noIncome.retirement.contributions = [];
  // with their saving kept, Ana's 401(k) at work and Bo's Roth (nobody has pay) are work: the same health line, nothing presumed
  const saving = familyPlan(H); saving.income = [];
  const bs = buildInputs(saving, { today: H }).health;
  near(bs.total, family.total, 0.01); assert.equal(bs.spouseOnJob.parts[0].presumedUntil, null);
  for (const p of [await fifth.childJob(), noIncome]) {
    const b = buildInputs(p, { today: H }), hc = healthcare(p, { today: H });
    // was: $231,756, Bo's marketplace 2050-2052 at an income of $0 ("under the poverty line") and nothing for Ana, who has no job either
    near(b.health.total, family.total, 0.01); assert.equal(b.health.bridge, null);
    // (seventh pass: Bo's 2053-2054 counted while Ana works, as with her salary; it was left to her plan)
    assert.deepEqual([b.health.spouseOnJob.fromYear, b.health.spouseOnJob.untilYear, b.health.spouseOnJob.parts[0].worker], [2053, 2054, "Ana"], "Bo's Medicare counted while Ana works, as with her salary");
    assert.equal(b.health.spouseOnJob.parts[0].presumedUntil, 2055, "the page says the plan takes Ana as working until 2055");
    assert.equal(hc.noBridge, true); assert.deepEqual([hc.onWorkPlan[0].year, hc.onWorkPlan.at(-1).year, hc.onWorkPlan[0].worker], [2050, 2052, "Ana"]);
    assert.deepEqual(hc.presumed, [{ name: "Ana", untilYear: 2055 }], "the page says the plan takes Ana as working until 2055");
    const [ana, bo] = b.inputs.people, w = workRule(p, b.inputs.people, { today: H, retireYear: b.inputs.retireYear });
    assert.equal(w(ana, 2054), true); assert.equal(w(ana, 2055), false); assert.equal(w.presumed(ana, 2054), true);
    // a partner with no pay and no answer is not presumed: covered by the first adult's plan, not working
    assert.equal(w.presumed(bo, 2030), false);
  }
  // without the household's year nobody is presumed (that is how the year itself is worked out)
  const p = await fifth.childJob(), people = buildInputs(p, { today: H }).inputs.people;
  assert.equal(workRule(p, people, { today: H })(people[0], 2030), false);
});

test("fifth pass: no cover after the end of someone's plan (Lee with a plan to 60 was priced cover at 63 and 64)", async () => {
  const { compute: healthcare } = await import("../healthcare/compute.js");
  const { compute: medicare } = await import("../medicare/compute.js");
  const { coverRule } = await import("./compute.js");
  const p = retirementPlan();
  p.income = p.income.filter((x) => x.personId !== "lee"); p.retirement.contributions = p.retirement.contributions.filter((c) => c.personId !== "lee");
  p.household.people.find((q) => q.id === "lee").lifeExpectancy = 60;   // her plan ends in 2030
  const b = buildInputs(p, { today: H }), hc = healthcare(p, { today: H });
  const lee = b.inputs.people[1];
  assert.equal(coverRule(p, b.inputs.people, { today: H, retireYear: b.inputs.retireYear })(lee, 2033), false, "was: true");
  assert.deepEqual(hc.years, [], "was: 2033 Lee $394, 2034 Lee $3,828"); assert.equal(b.health.bridge, null);
  // (115,275 before the seventh pass's Medigap Plan G default: + $2,328 a year over Sam's 31 Medicare years, 2033-2063)
  near(b.health.total, medicare(p, { today: H }).lifetime, 0.01); near(b.health.total, 115275 + 2328 * 31, 1);
});

test("fifth pass: someone not working does not hold the household at work: retirement starts when the last working adult stops, or now", async () => {
  const { compute: healthcare } = await import("../healthcare/compute.js");
  const { householdRetireYear, workRule } = await import("./compute.js");
  const p = await fifth.anaNone();
  const d = compute(p, { today: H }), hc = healthcare(p, { today: H });
  // was 2055 (Ana's 65th): 2050-2054 had no spending and no withdrawals, the marketplace priced on an income of $0; the fifth
  // pass made it 2050 (Bo's stop: nothing drawn before, his pay taken to cover all $84,000 a year). Seventh pass (2026-11-06):
  // this year, Bo's pay as income. Its verify (2026-11-06): Ana is 36, a parent at home under 55 (STOP_NOW_FROM_AGE), so Bo's
  // work holds the household at work until he stops, as the fifth pass had it; starting now put the savings in the retired mix
  // for 28 years and drew the tax on his pay from savings (short in 2045 instead of 2054)
  assert.equal(d.inputs.retireYear, 2050);
  assert.deepEqual(d.retireBy, { id: "p-bo", name: "Bo", age: 62, first: false });
  const r26 = d.rows.find((r) => r.year === 2026);
  assert.ok(!r26.retired && r26.spending === 0, "a working year: Bo's pay carries it, nothing drawn");
  for (const y of hc.years) assert.ok(d.rows.find((r) => r.year === y.year).spending > 0, `${y.year}: priced in a year with living costs`);
  assert.equal(d.verdict, "short"); assert.equal(d.shortYear, 2054);
  assert.deepEqual(d.health.bridge.underLine, [2054]);
  // Bo working by a Get started answer alone (no pay on Income) still holds the household at work until he stops, as before
  const ans = await fifth.anaNone(); ans.income = ans.income.filter((x) => x.personId !== "p-bo"); ans.guide.setup.status["p-bo"] = "work";
  assert.equal(buildInputs(ans, { today: H }).inputs.retireYear, 2050);
  // nobody works: retirement is now
  const q = await fifth.anaNone(); q.guide.setup.status["p-bo"] = "retired";
  const bq = buildInputs(q, { today: H });
  assert.equal(bq.inputs.retireYear, 2026); assert.equal(bq.retireBy.nobody, true);
  // the first adult working, or saying nothing: their own retirement year, as before (the frozen keys have no Get started answers)
  const people = buildInputs(retirementPlan(), { today: H }).inputs.people;
  assert.equal(householdRetireYear(retirementPlan(), people, 2026, workRule(retirementPlan(), people, { today: H })), 2033);
  const empty = retirementPlan(); empty.income = [];
  assert.equal(householdRetireYear(empty, people, 2026, workRule(empty, people, { today: H })), 2033);
  // a partner Get started says is retired brings no pay in, whatever Income still holds (was "Lee's pay" to 66)
  const r = retirementPlan(); r.guide = { setup: { status: { lee: "retired" } } };
  // (type "pay": the base's name for it, recheck 2026-11-05; the fifth pass called it kind "pay")
  assert.equal(buildInputs(r, { today: H }).inputs.incomes.some((x) => x.type === "pay"), false);
  assert.equal(buildInputs(retirementPlan(), { today: H }).inputs.incomes.find((x) => x.name === "Lee's pay").type, "pay");
});

test("fifth pass: rent and dividends are named by their own name, never as someone's pay, and never make anyone work", async () => {
  const { incomeWords, workRule } = await import("./compute.js");
  const p = rentLee({ id: "rent", name: "Rental condo", type: "rental", amount: 1500, growth: 0.02 });
  const I = buildInputs(p, { today: H }).inputs;
  const words = incomeWords(I, (n) => `$${Math.round(n).toLocaleString("en-US")}`);
  // one unit (round 8 batch 6 review, UX 7): the year, with whose age it is
  assert.ok(words.includes("Rental condo (before its costs): $18,000 a year from 2033 (Lee is 63)"), words.join("; "));
  assert.ok(!words.some((w) => /Lee's pay/.test(w)), "was: Lee's pay: $18,000 a year from 56");
  assert.ok(words.includes("Lee's Social Security: $25,200 a year from 2037 (age 67)"), words.join("; "));
  // the stat says what comes in in the first retirement year, by type (was incomeKinds, every kind the plan holds; review
  // 2026-11-06: the base's coverageFrom, which matches the share it shows): in 2033 only the rent
  assert.deepEqual(compute(p, { today: H }).coverageFrom, ["rent"]);
  assert.equal(workRule(p, I.people, { today: H })(I.people[1], 2030), false);
  // an Income line named like pay is still what its type says: a rental called "Lee's pay" is rent, never pay
  const q = rentLee({ id: "rent", name: "Lee's pay", type: "rental", amount: 1500 });
  const Iq = buildInputs(q, { today: H }).inputs;
  assert.equal(Iq.incomes.find((x) => x.name === "Lee's pay").type, "rental");
  assert.equal(workRule(q, Iq.people, { today: H })(Iq.people[1], 2030), false);
});

test("fifth pass: the health words name the person and the years for each part, with no 'then' between parts that overlap", async () => {
  const { healthSummary } = await import("./compute.js");
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  const say = async (p) => { const h = buildInputs(await p, { today: H }).health; return healthSummary(h.bridge, h.medicare, { money }); };
  // was: "About $210 to $1,440 a month from 2026 until 65 (marketplace; ...), then Medicare about $240 a month for Ana from 2026"
  // (seventh pass: Medicare with the Medigap Plan G default, $194 a month each: about $440 a month each, $870 for two; it read $240 and $480)
  // ($620, was $630 before loans lane 1, 2026-11-07: the paid-off loans leave the spending, so less is drawn and the credit is larger)
  assert.equal(await say(fifth.c6863()), "Bo: about $300 to $620 a month, 2026 and 2027 (marketplace, after the credit). Bo: Medicare, about $440 a month from 2028.");
  assert.equal(await say(at62()), "Ana and Bo: about $400 a month, 2052 (marketplace, after the credit). Ana: about $1,440 a month, 2053 and 2054 (marketplace, no credit). Bo: Medicare, about $440 a month from 2053. Ana: Medicare from 2055 (about $870 a month for the two of you).");
  const lee = await say(rentLee({ id: "rent", name: "Rental condo", type: "rental", amount: 1500, growth: 0.02 }));
  assert.ok(lee.startsWith("Lee: about $50 to $350 a month, 2033 and 2034 (marketplace, after the credit). Sam: Medicare, about $440 a month from 2033. Lee: Medicare from 2035"), lee);
  assert.ok(lee.endsWith("including an income surcharge in 21 of those years (Medicare page)."), lee);
  for (const s of [await say(fifth.c6863()), await say(at62()), lee, await say(fifth.anaNone())]) assert.ok(!/\bthen\b/.test(s), s);
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  // (seventh pass: Bo's Medicare from 2053, while Ana still works, is counted: no tick says her job's plan covers him)
  assert.equal(await say(familyPlan(H)), "Bo: Medicare, about $440 a month from 2053. Ana: Medicare from 2055 (about $870 a month for the two of you).");
  assert.equal(healthSummary(null, null), "");
});

// ---- review 2026-11-06 (sixth pass): the fifth pass's verify (defects 1 and 2) and one work rule with Financial independence
const sixth = {
  // the 68/63 couple (Ana 68, past her 60; Bo 63) with Bo working to 66 for $1,500 a month; `said`: Get started has Ana "retired"
  partTime: async (said) => { const p = await fifth.c6863(); p.household.people[1].retirementAge = 66; p.income = [{ id: "bo", name: "Bo's job", type: "salary", personId: "p-bo", amount: 1500, period: "monthly", growth: 0, taxable: true }]; if (said) p.guide = { setup: { status: { "p-ana": "retired" } } }; return p; },
  // the same couple, Bo's retirement age 66 and no pay at all
  noPay: async (said) => { const p = await fifth.c6863(); p.household.people[1].retirementAge = 66; if (said) p.guide = { setup: { status: { "p-ana": "retired" } } }; return p; },
};

test("review 2026-11-06 (defect 1): a 'retired' answer never lets a part-time partner's job hold the household at work past the first adult's own year", async () => {
  const { compute: fire } = await import("../fire/compute.js");
  const { compute: goalSeek } = await import("../../scenarios/goal-seek/compute.js");
  const said = await sixth.partTime(true), none = await sixth.partTime(false);
  const a = compute(said, { today: H }), b = compute(none, { today: H });
  // was 2029 ("when Bo stops work at 66"): 2026-2028 had no spending, nothing drawn and Ana's Social Security dropped
  assert.equal(a.inputs.retireYear, 2026, "was 2029"); assert.equal(b.inputs.retireYear, 2026);
  // the year is her own (this year), so she is named; seventh pass: as having stopped, with Bo's pay coming in until 2028
  assert.deepEqual(a.retireBy, { id: "p-ana", name: "Ana", age: 68, first: true, stopped: true, notWorking: false, working: [{ id: "p-bo", name: "Bo", stopAge: 66, untilYear: 2028 }] });
  assert.deepEqual(b.retireBy, { id: "p-ana", name: "Ana", age: 68, first: true });
  // the two plans give one answer: "Runs out in 2041 (age 83)", carries $68,896 (was "Runs out in 2054", $71,564 with the answer);
  // seventh pass: "Runs out in 2038 (age 80)", carries $66,863, Medicare holding the Medigap Plan G default ($87,080 -> $156,920)
  const fig = (d) => [d.verdict, d.shortYear, d.shortAge, Math.round(d.affordable), Math.round(d.health.total)];
  // loans lane 1 (2026-11-07): today's bills hold the family's mortgage, Visa card and car loan payments ($2,790 a month), which
  // were spent for life, rising with prices; each now ends at Debts' payoff (2046, 2028, 2030): tight, carries $81,810
  assert.deepEqual(fig(a), fig(b)); assert.deepEqual(fig(a), ["tight", null, null, 81810, 156920]);
  // 2026 is a year of retirement: spending, Ana's Social Security and Bo's pay ($18,000) all in it
  const row = a.rows.find((r) => r.year === 2026);
  assert.ok(row.retired && row.spending > 0);
  assert.ok(row.incomeLines.some((l) => l.name === "Bo's pay" && Math.abs(l.amount - 18000) < 1), "Bo's pay comes in as income");
  assert.ok(row.incomeLines.some((l) => l.name === "Ana's Social Security" && l.amount > 30000));
  // Financial independence and Goal seek: one answer for both plans, about Bo (was "Bo would need to work until 74 ... 67 would
  // do" and Goal seek "at 67" with the answer, and no Goal seek lever without it)
  const fa = fire(said, { today: H }).withIncome, fb = fire(none, { today: H }).withIncome;
  // (loans lane 1, 2026-11-07: with the paid-off loans out of the spending the plan holds now, so Bo's earliest age is his own,
  // 63; it was none)
  assert.deepEqual([fa.name, fa.earliestAge, fa.retired], ["Bo", 63, false]); assert.deepEqual([fb.name, fb.earliestAge], [fa.name, fa.earliestAge]);
  const lever = (p) => goalSeek(p, { today: H }).levers.find((l) => l.id === "retire");
  assert.equal(lever(said).title, "When Bo can retire"); assert.equal(lever(none).title, "When Bo can retire");
  assert.equal(lever(said).value, 63); assert.equal(lever(none).value, 63);   // (63, now: loans lane 1; it was none)
  // the fifth pass's own cases: Ana "not working now" at 36 kept Bo's 2050 (her own year is 2055); seventh pass: now, Bo's pay
  // as income (the "someone not working" test); nobody working is now
  assert.equal(buildInputs(await fifth.anaNone(), { today: H }).inputs.retireYear, 2050, "a parent at home at 36: Bo's stop (verify of the seventh pass)");
  assert.equal(buildInputs(await sixth.noPay(true), { today: H }).inputs.retireYear, 2026);
});

test("review 2026-11-06: householdRetireYear is capped at the first adult's own year, and retireStarter names who starts it", async () => {
  const { householdRetireYear, workRule, retireStarter } = await import("./compute.js");
  const people = [{ id: "a", name: "Ana", birthYear: 1971, retireAge: 65, endAge: 95 }, { id: "b", name: "Bo", birthYear: 1968, retireAge: 70, endAge: 95 }];
  const plan = { household: { people: [{ id: "a", role: "self" }, { id: "b", role: "partner" }] }, income: [{ id: "j", type: "salary", personId: "b", amount: 5000, period: "monthly" }], guide: { setup: { status: { a: "retired" } } } };
  const w = workRule(plan, people, { today: "2026-11-06" });
  // Ana (55) said "retired" with 65 on file (2036); Bo works to 70 (2038) with pay on Income: seventh pass (2026-11-06), this
  // year, his pay coming in as income until 2037 (it was Ana's own 2036, nothing drawn before)
  assert.equal(householdRetireYear(plan, people, 2026, w), 2026);
  assert.deepEqual(retireStarter(people, 2026, 2026, w), { id: "a", name: "Ana", age: 55, first: true, stopped: true, notWorking: false, working: [{ id: "b", name: "Bo", stopAge: 70, untilYear: 2037 }] });
  // Bo working by a Get started answer alone (no pay the plan can count): he holds the household at work until he stops, never
  // later than Ana's own 2036, as before
  const said = { ...plan, income: [], guide: { setup: { status: { a: "retired", b: "work" } } } };
  assert.equal(householdRetireYear(said, people, 2026, workRule(said, people, { today: "2026-11-06" })), 2036);
  assert.deepEqual(retireStarter(people, 2026, 2036, workRule(said, people, { today: "2026-11-06" })), { id: "a", name: "Ana", age: 65, first: true });
  // Bo stopping at 62 (2030), before Ana's own year: his stop starts it
  const early = people.map((p) => (p.id === "b" ? { ...p, retireAge: 62 } : p));
  assert.equal(householdRetireYear(said, early, 2026, workRule(said, early, { today: "2026-11-06" })), 2030);
  assert.deepEqual(retireStarter(early, 2026, 2030, workRule(said, early, { today: "2026-11-06" })), { id: "b", name: "Bo", age: 62, first: false });
  // Ana's own year already past (born 1958, 60 on file): this year, and it is hers
  const past = [{ ...people[0], birthYear: 1958, retireAge: 60 }, people[1]];
  assert.equal(householdRetireYear(plan, past, 2026, workRule(plan, past, { today: "2026-11-06" })), 2026);
  assert.equal(retireStarter(past, 2026, 2026, workRule(plan, past, { today: "2026-11-06" })).first, true);
});

test("review 2026-11-06: one work rule: a contribution at work is work; any other only when nobody else has pay (a spousal IRA)", async () => {
  const { workRule } = await import("./compute.js");
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  // Lee with her salary taken out and her IRA saving kept, Sam working: Sam's pay can fund it, so Lee does not work
  const lee = rentLee({ id: "rent", name: "Rental condo", type: "rental", amount: 1500 });
  const I = buildInputs(lee, { today: H }).inputs, w = workRule(lee, I.people, { today: H });
  assert.equal(w.status(I.people[1]), "unknown"); assert.equal(w(I.people[1], 2030), false);
  // the same saving into a 401(k) (a plan at work), or with an employer match, is work
  const k = rentLee({ id: "rent", name: "Rental condo", type: "rental", amount: 1500 }); k.accounts.find((a) => a.id === "ira").type = "401k";
  assert.equal(workRule(k, I.people, { today: H })(I.people[1], 2030), true);
  const m = rentLee({ id: "rent", name: "Rental condo", type: "rental", amount: 1500 }); m.retirement.contributions.find((c) => c.personId === "lee").employerMatch = 1000;
  assert.equal(workRule(m, I.people, { today: H })(I.people[1], 2030), true);
  // the retired couple's Sam (69, 70 on file) with a Roth contribution and nobody's pay: his saving is work (Financial
  // independence's rule since 2026-11-05); a "retired" answer wins over it
  const s = retiredCouplePlan(); s.retirement.contributions.push({ id: "c", accountId: "a-roth", personId: "p-sam", amount: 500, period: "monthly", employerMatch: 0 });
  const Is = buildInputs(s, { today: H }).inputs, sam = Is.people.find((q) => q.id === "p-sam");
  assert.equal(workRule(s, Is.people, { today: H })(sam, 2026), true);
  s.guide = { ...(s.guide ?? {}), setup: { ...(s.guide?.setup ?? {}), status: { "p-sam": "retired" } } };
  assert.equal(workRule(s, Is.people, { today: H })(sam, 2026), false);
  // a "retired" answer wins over pay too, and that partner brings no "<name>'s pay" in (fifth pass)
  const r = retirementPlan(); r.guide = { setup: { status: { lee: "retired" } } };
  const Ir = buildInputs(r, { today: H }).inputs;
  assert.equal(workRule(r, Ir.people, { today: H })(Ir.people[1], 2030), false);
});

test("review 2026-11-06: support with no end date of someone who has stopped, or of the first adult, never counts from the household's retirement", async () => {
  // Ana "not working now" (the household retired in 2050, when Bo stopped; this year since the seventh pass, Bo's pay as income):
  // her help from parents with no end date stops with her work, which has stopped, so no year from the household's retirement
  // (before her own 65) is counted; it is named as not counted (why "work")
  const p = await fifth.anaNone(); p.income.push({ id: "h", name: "Help from parents", type: "support", personId: "p-ana", amount: 400, period: "monthly" });
  const b = buildInputs(p, { today: H });
  assert.equal(b.inputs.retireYear, 2050, "Ana at home at 36: Bo's stop (verify of the seventh pass)");
  assert.deepEqual(yearsOf(b.inputs, "Help from parents"), [], "was counted 2050-2054");
  assert.deepEqual(b.otherLeft.map((x) => [x.name, x.why]), [["Help from parents", "work"]]);
  // Bo's, who works to 62: his until he stops, as before (none after the household's 2050 either, his stop)
  const q = await fifth.anaNone(); q.income.push({ id: "h", name: "Help from parents", type: "support", personId: "p-bo", amount: 400, period: "monthly" });
  assert.deepEqual(buildInputs(q, { today: H }).otherLeft.map((x) => [x.name, x.why]), [["Help from parents", "work"]]);
});

test("review 2026-11-06: Medicare and the marketplace count the pay of whoever works that year by the one work rule", async () => {
  const { planIncome } = await import("../medicare/compute.js");
  // Lee said "retired" with her salary still on Income: before the household retires her pay is not in its income any more
  const r = retirementPlan(); r.guide = { setup: { status: { lee: "retired" } } };
  const pi = planIncome(r, { today: H }), pi0 = planIncome(retirementPlan(), { today: H });
  const at = (x, y) => x.partsOf(x.run.rows.find((row) => row.year === y)).agi;
  // her $66,000 less her $7,000 IRA saving (it went by age: under her 67, her pay was counted whatever she said)
  near(at(pi0, 2030) - at(pi, 2030), 66000 - 7000, 1);
});

// Review 2026-11-06 (sixth pass verify): the Medicare years left to a job's plan are said a run of years per worker, so the
// words never name a worker for a year they have stopped. Ana (1966, stops at 65 in 2031) and Bo (1963, works to 70 in 2033):
// Bo is 65 in 2028; 2028-2030 on Ana's job (both work; Ana is listed first), 2031-2032 on Bo's own job, Ana 65 too. The page
// read "In 2028 to 2032 Bo is 65 or over while Ana still works", Ana named for 2031 and 2032 after she stopped.
test("verify 2026-11-06: the Medicare years left to a job are worded per worker (onJobWords)", async () => {
  const { onJobWords } = await import("./compute.js");
  const p = emptyPlan();
  p.household.filingStatus = "married_joint";
  p.household.people.push({ id: "a", name: "Ana", role: "self", birthDate: "1966-02-10", retirementAge: 65 }, { id: "b", name: "Bo", role: "partner", birthDate: "1963-05-10", retirementAge: 70 });
  p.accounts.push({ id: "k", name: "401k", type: "401k", balance: 900000, ownerId: "a" }, { id: "s", name: "Savings", type: "savings", balance: 50000 });
  p.income.push({ id: "pa", name: "Ana's salary", type: "salary", personId: "a", amount: 80000, period: "annual", growth: 0.02 }, { id: "pb", name: "Bo's salary", type: "salary", personId: "b", amount: 60000, period: "annual", growth: 0.02 });
  p.expenses.push({ id: "e", name: "Everything", category: "other", amount: 6000, period: "monthly", essential: true, inflates: true });
  p.retirement.socialSecurity = { a: { claimAge: 67, monthlyAtFRA: 2400 }, b: { claimAge: 70, monthlyAtFRA: 2600 } };
  const d = compute(p, { today: "2026-11-06" });
  assert.equal(d.inputs.retireYear, 2031);
  // seventh pass (2026-11-06): Bo, who works himself in 2028-2032, is on his own job's plan (it named Ana's, listed first), and
  // Ana, 65 in 2031 after she stops, has her Medicare counted while Bo works (no tick on the Medicare page)
  const { spouseWords } = await import("./compute.js");
  const j = d.health.onJob;
  assert.deepEqual([j.fromYear, j.untilYear, j.years], [2028, 2032, 5], "the whole span, as before");
  assert.deepEqual(j.parts.map((x) => [x.fromYear, x.untilYear, x.worker, x.names.join("+")]), [[2028, 2032, "Bo", "Bo"]]);
  assert.deepEqual(onJobWords(j), ["In 2028 to 2032 Bo is 65 or over but still works: health insurance comes through the job, so Medicare those years is not added (the Medicare page counts them)."]);
  assert.deepEqual(spouseWords(d.health.spouseOnJob), ["In 2031 and 2032 Ana is 65 or over while Bo still works: Ana's Medicare is counted. If a plan through Bo's job covers Ana, check the box on the Medicare page."]);
  assert.ok(!onJobWords(j).join(" ").includes("while Ana"), "was: Ana's job named for Bo's own years");
  // the money: Bo's own Medicare is left to his job while he works; Ana's from 2031; both from 2033
  assert.deepEqual(d.inputs.events.filter((e) => e.label === "Health insurance").map((e) => e.year).slice(0, 2), [2031, 2032]);
  near(j.total, 5 * 12 * (202.9 + 38.99 + 194), 0.01); near(d.health.spouseOnJob.total, 2 * 12 * (202.9 + 38.99 + 194), 0.01);
  // with the tick, Ana's 2031-2032 are on Bo's job too, a sentence for each run of the same people
  const t = JSON.parse(JSON.stringify(p)); t.retirement.medicare = { jobCoversSpouse: true };
  const dt = compute(t, { today: "2026-11-06" });
  assert.deepEqual(dt.health.onJob.parts.map((x) => [x.fromYear, x.untilYear, x.worker, x.names.join("+")]), [[2028, 2030, "Bo", "Bo"], [2031, 2032, "Bo", "Bo+Ana"]]);
  assert.equal(onJobWords(dt.health.onJob)[1], "In 2031 and 2032 Ana is 65 or over while Bo still works: you said a plan through Bo's job covers Ana (Medicare page), so Medicare those years is not added (the Medicare page counts them).");
  assert.deepEqual(dt.inputs.events.filter((e) => e.label === "Health insurance").map((e) => e.year).slice(0, 2), [2033, 2034]);
  // one worker throughout keeps one sentence (the family: Bo's 2053-2054, counted, or with the tick on Ana's job)
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const fam = compute(familyPlan("2026-11-06"), { today: "2026-11-06" });
  assert.equal(fam.health.onJob, null);
  assert.deepEqual(spouseWords(fam.health.spouseOnJob), ["In 2053 and 2054 Bo is 65 or over while Ana still works: Bo's Medicare is counted. If a plan through Ana's job covers Bo, check the box on the Medicare page."]);
  const ft = familyPlan("2026-11-06"); ft.retirement.medicare = { jobCoversSpouse: true };
  assert.deepEqual(onJobWords(compute(ft, { today: "2026-11-06" }).health.onJob), ["In 2053 and 2054 Bo is 65 or over while Ana still works: you said a plan through Ana's job covers Bo (Medicare page), so Medicare those years is not added (the Medicare page counts them)."]);
});

// ---- review 2026-11-06, seventh pass (health-ver6 follow-ups 1-6, fire-ver8b): the years a pay line is paid, a husband's or
// wife's Medicare while the other works, retirement starting now when the first adult has stopped, and the words
const seventh = {
  T: "2026-11-06",
  // Rae (62, "not working now", 67 on file) and Jo (62, part-time $2,200 a month to 66), the health-ver6 example
  rae: () => {
    const p = emptyPlan();
    p.household.people.push({ id: "rae", name: "Rae", role: "self", birthDate: "1964-01-15", retirementAge: 67 }, { id: "jo", name: "Jo", role: "partner", birthDate: "1964-10-01", retirementAge: 66 });
    p.household.filingStatus = "married_joint"; p.guide = { setup: { status: { rae: "none", jo: "work" } } };
    p.accounts.push({ id: "ira", name: "Rae's IRA", type: "ira", balance: 380000, ownerId: "rae" }, { id: "brk", name: "Brokerage", type: "brokerage", balance: 70000 }, { id: "sav", name: "Savings", type: "savings", balance: 30000 });
    p.income.push({ id: "jo", name: "Jo's part-time job", type: "salary", personId: "jo", amount: 2200, period: "monthly", growth: 0.02, taxable: true });
    p.retirement.socialSecurity = { rae: { claimAge: 67, monthlyAtFRA: 2100 }, jo: { claimAge: 67, monthlyAtFRA: 1600 } };
    p.expenses.push({ id: "h", name: "Home costs", category: "housing", amount: 1700, period: "monthly", essential: true, inflates: true }, { id: "f", name: "Food", category: "groceries", amount: 800, period: "monthly", essential: true, inflates: true }, { id: "c", name: "Car and gas", category: "transport", amount: 450, period: "monthly", essential: true, inflates: true }, { id: "o", name: "Everything else", category: "other", amount: 1400, period: "monthly", essential: false, inflates: true });
    return p;
  },
  // Rae 66 retired on Social Security ($2,400 a month), Jo part-time to 66: Rae on Medicare while Jo works (health-ver6 follow-up 2)
  partTime: () => {
    const p = seventh.rae();
    p.household.people[0].birthDate = "1960-01-15"; p.household.people[0].retirementAge = 63; p.guide.setup.status.rae = "retired";
    p.income.push({ id: "ss", name: "Rae's Social Security", type: "social", personId: "rae", amount: 2400, period: "monthly", growth: 0.025, taxable: true });
    p.retirement.socialSecurity = { jo: { claimAge: 67, monthlyAtFRA: 1600 } };
    return p;
  },
};

test("seventh pass: payYears counts a pay line in the years it is paid for more than half of, this year when paid today", async () => {
  const { payYears } = await import("./compute.js");
  const T = seventh.T, line = (x) => ({ amount: 1000, period: "monthly", ...x });
  assert.deepEqual(payYears(line({}), T), { from: 2026, until: Infinity });
  // a job ending 2027-06-30 (181 of 365 days) counts to 2026; one ending 2027-07-03 (184 days) counts 2027 too
  assert.deepEqual(payYears(line({ endDate: "2027-06-30" }), T), { from: 2026, until: 2026 });
  assert.deepEqual(payYears(line({ endDate: "2027-07-03" }), T), { from: 2026, until: 2027 });
  // ending later this year while paid today: this year counts
  assert.deepEqual(payYears(line({ endDate: "2026-11-30" }), T), { from: 2026, until: 2026 });
  // a job starting 2027-01-01 counts from 2027; one starting 2027-09-01 from 2028; one starting next month, from 2027
  assert.deepEqual(payYears(line({ startDate: "2027-01-01" }), T), { from: 2027, until: Infinity });
  assert.deepEqual(payYears(line({ startDate: "2027-09-01" }), T), { from: 2028, until: Infinity });
  assert.deepEqual(payYears(line({ startDate: "2026-12-01" }), T), { from: 2027, until: Infinity });
  // ended, a one-off, no amount, or a stint shorter than half of any year: none
  assert.equal(payYears(line({ endDate: "2026-06-30" }), T), null); assert.equal(payYears(line({ period: "once" }), T), null);
  assert.equal(payYears(line({ amount: 0 }), T), null); assert.equal(payYears(line({ startDate: "2027-03-01", endDate: "2027-05-31" }), T), null);
  // a raise from a later date splits a line in two (cashflow/income splitRaise): the boundary year counts once
  const old = payYears(line({ endDate: "2027-02-28" }), T), next = payYears(line({ startDate: "2027-03-01", amount: 1100 }), T);
  assert.deepEqual([old, next], [{ from: 2026, until: 2026 }, { from: 2027, until: Infinity }]);
  // with no date given, every line is taken as paid now
  assert.deepEqual(payYears(line({}), null), { from: -Infinity, until: Infinity });
});

test("seventh pass: the work rule and a partner's pay use the pay line's dates (a job ending 2027-06-30 counted to 66; one starting 2027 as no work)", async () => {
  const { workRule } = await import("./compute.js");
  const T = seventh.T;
  const yrs = (p) => { const d = compute(p, { today: T }), W = workRule(p, d.inputs.people, { today: T, retireYear: d.inputs.retireYear }), jo = d.inputs.people[1]; return { d, works: [2026, 2027, 2028, 2029, 2030].filter((y) => W(jo, y)), pay: d.inputs.incomes.filter((x) => x.type === "pay").map((x) => [x.yearly, 1964 + x.startAge, 1964 + x.endAge]) }; };
  const all = yrs(seventh.rae());
  assert.deepEqual(all.works, [2026, 2027, 2028, 2029]); assert.deepEqual(all.pay, [[26400, 2026, 2029]]);
  // ending 2027-06-30: Jo works and is paid in 2026 only (was: to 2029, and Rae's 2029 Medicare left to the job)
  const ends = seventh.rae(); ends.income[0].endDate = "2027-06-30";
  const e = yrs(ends);
  assert.deepEqual(e.works, [2026]); assert.deepEqual(e.pay, [[26400, 2026, 2026]]);
  assert.equal(e.d.health.onJob, null); assert.equal(e.d.health.spouseOnJob, null);
  assert.deepEqual(e.d.health.bridge.parts.map((x) => [x.fromYear, x.untilYear, x.names.join("+")]), [[2027, 2028, "Rae+Jo"]], "both on the marketplace once the job ends (Jo, born 1964-10-01, is on Medicare from 2029)");
  // starting 2027-01-01: Jo works and is paid 2027-2029 (was: no work and no pay at all); 2026 on the marketplace
  const starts = seventh.rae(); starts.income[0].startDate = "2027-01-01";
  const s = yrs(starts);
  assert.deepEqual(s.works, [2027, 2028, 2029]); assert.deepEqual(s.pay, [[26400, 2027, 2029]]);
  assert.deepEqual(s.d.health.bridge.parts.map((x) => [x.fromYear, x.untilYear, x.names.join("+")]), [[2026, 2026, "Rae+Jo"]]);
  // Financial independence keeps the job that starts next year in its "you have stopped" answer: the projection's year
  const { incomeAnswer } = await import("../fire/compute.js");
  const w = incomeAnswer(starts, T);
  assert.equal(w.retired, true); assert.equal(w.failYear, s.d.shortYear);
  // Medicare's working-year income counts the pay of that year only: Jo alone, at work to 66, a raise from 2027-03-01 (a line
  // ending 2027-02-28 at $2,200 a month and one from 2027-03-01 at $2,500, as cashflow/income splitRaise writes it) is $26,400
  // in 2026 and $30,000 from 2027 (was $26,400 every year, the raise left out)
  const { planIncome } = await import("../medicare/compute.js");
  const one = seventh.rae(); one.household.people = [one.household.people[1]]; one.household.filingStatus = "single";
  one.guide = { setup: { status: { jo: "work" } } }; one.retirement.socialSecurity = { jo: one.retirement.socialSecurity.jo };
  one.income = [{ ...one.income[0], endDate: "2027-02-28" }, { ...one.income[0], id: "jo2", amount: 2500, startDate: "2027-03-01" }];
  const pi = planIncome(one, { today: T }), agi = (y) => Math.round(pi.partsOf(pi.run.rows.find((r) => r.year === y)).agi);
  assert.equal(pi.inputs.retireYear, 2030); assert.deepEqual([2026, 2027, 2028, 2029].map(agi), [26400, 30000, 30000, 30000]);
});

test("seventh pass: a first adult who has stopped with a partner on pay starts retirement now, the partner's pay as income (Rae: as with her age set to 62)", async () => {
  const T = seventh.T;
  const p = seventh.rae(), at62 = seventh.rae(); at62.household.people[0].retirementAge = 62;
  const d = compute(p, { today: T }), d62 = compute(at62, { today: T });
  // was: 2030 (min of Rae's own 2031 and Jo's stop), nothing drawn 2026-2029 and Jo's $26,400 taken to cover all $55,200 ("on
  // track"); with Rae's age set to 62 it started in 2026 ("tight"). Now both start in 2026, with the same figures
  assert.equal(d.inputs.retireYear, 2026); assert.equal(d62.inputs.retireYear, 2026);
  const fig = (x) => [x.verdict, x.shortYear ?? null, Math.round(x.affordable), Math.round(x.atEnd.totalReal), Math.round(x.health.total)];
  assert.deepEqual(fig(d), fig(d62));
  const r26 = d.rows.find((r) => r.year === 2026);
  assert.ok(r26.retired && r26.spending > 0 && r26.incomeLines.some((l) => l.name === "Jo's pay" && Math.abs(l.amount - 26400) < 1));
  // who starts it: Rae, not working, with Jo's pay coming in until 2029
  assert.deepEqual(d.retireBy, { id: "rae", name: "Rae", age: 62, first: true, stopped: true, notWorking: true, working: [{ id: "jo", name: "Jo", stopAge: 66, untilYear: 2029 }] });
  // Financial independence has nothing left to explain (it read "Your plan still has Rae working until 67 ... only in 2030")
  const { incomeAnswer } = await import("../fire/compute.js");
  assert.equal(incomeAnswer(p, T).plannedStop, null);
});

test("seventh pass: a spouse 65 or over is not taken as covered by the other's job: Medicare counted unless the Medicare page's tick says so", async () => {
  const { spouseWords, onJobWords } = await import("./compute.js");
  const { compute: medicare } = await import("../medicare/compute.js");
  const T = seventh.T, p = seventh.partTime();
  const d = compute(p, { today: T }), md = medicare(p, { today: T });
  // Rae (66) on Social Security, Jo part-time to 66 (2029): Rae's Medicare 2026-2029 was left to "Jo's job" ($11,612 before the
  // supplement); now counted, Jo's own 2029 still on his job
  assert.deepEqual(d.health.spouseOnJob.parts.map((x) => [x.fromYear, x.untilYear, x.worker, x.names.join("+")]), [[2026, 2029, "Jo", "Rae"]]);
  near(d.health.spouseOnJob.total, 4 * 12 * (202.9 + 38.99 + 194), 0.01);
  assert.deepEqual(d.health.onJob.parts.map((x) => [x.fromYear, x.untilYear, x.worker, x.names.join("+")]), [[2029, 2029, "Jo", "Jo"]]);
  assert.equal(d.health.medicare.fromYear, 2026);
  assert.deepEqual(spouseWords(d.health.spouseOnJob), ["In 2026 to 2029 Rae is 65 or over while Jo still works: Rae's Medicare is counted. If a plan through Jo's job covers Rae, check the box on the Medicare page."]);
  assert.deepEqual(md.spouseYears.map((y) => y.year), [2026, 2027, 2028, 2029]);
  // with the tick (retirement.medicare.jobCoversSpouse) her 2026-2029 are left to Jo's job, as before, and said so
  const t = seventh.partTime(); t.retirement.medicare = { jobCoversSpouse: true };
  const dt = compute(t, { today: T });
  assert.equal(dt.health.spouseOnJob, null); assert.equal(dt.health.medicare.fromYear, 2030);
  near(d.health.total - dt.health.total, d.health.spouseOnJob.total, 0.01);
  assert.match(onJobWords(dt.health.onJob)[0], /^In 2026 to 2028 Rae is 65 or over while Jo still works: you said a plan through Jo's job covers Rae \(Medicare page\)/);
  // a presumed worker (no pay, no answer) is said with the spouse's years, as onJobWords says it
  assert.deepEqual(spouseWords({ parts: [{ fromYear: 2053, untilYear: 2054, years: 2, names: ["Bo"], worker: "Ana", presumedUntil: 2055 }] }).slice(1), ["No pay is listed for Ana and Get started does not say Ana has stopped work, so the plan takes Ana as working until 2055."]);
});

test("seventh pass: Medicare in the health line holds the national Medigap Plan G average when no supplement is entered, and the words say what it leaves out", async () => {
  const { healthSummary } = await import("./compute.js");
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  const p = retiredCouplePlan(); p.expenses = p.expenses.filter((x) => x.id !== "e-med");
  const h = buildInputs(p, { today: seventh.T }).health;
  assert.equal(h.medicare.supplementMonthly, 194); assert.equal(h.medicare.supplementDefault, true);
  near(h.medicare.monthlyAll, 2 * (202.9 + 38.99 + 194), 0.01);
  const own = retiredCouplePlan(); own.expenses = own.expenses.filter((x) => x.id !== "e-med"); own.retirement.medicare = { supplementPremium: 0 };
  const h0 = buildInputs(own, { today: seventh.T }).health;
  assert.equal(h0.medicare.supplementMonthly, 0); assert.equal(h0.medicare.supplementDefault, false);
  // $2,328 a person-year over 51 person-years (Ruth 2026-2049, Sam 2026-2052, to the plan's end age)
  near(h.total - h0.total, 2328 * 51, 1);
  assert.equal(healthSummary(null, h.medicare), "Ruth and Sam: Medicare, about $870 a month for the two of you from 2026.");
  // married filing separately: the marketplace years say why there is no credit
  assert.equal(healthSummary({ parts: [{ names: ["Lou"], fromYear: 2026, untilYear: 2027, years: 2, monthlyLow: 1400, monthlyHigh: 1800, creditYears: 0, separate: true }] }, null), "Lou: about $1,400 to $1,800 a month, 2026 and 2027 (marketplace, no credit on separate returns).");
});

test("seventh pass (fire-ver8b): a business word leaves a name out of the household's own accounts only when the business is the source", async () => {
  const { ownAccountMoney } = await import("./compute.js");
  // the household's own accounts, which the plan already draws on (were counted on top of them)
  for (const n of ["Withdrawals from my brokerage firm account", "Draws from company stock account", "Savings account draws for the business", "Withdrawals from the investment firm"]) assert.equal(ownAccountMoney(n), true, n);
  // money from a business or against pay, as before
  for (const n of ["Owner's draw from business account", "Account manager bonus draws", "Draws against commissions account", "Partnership draws from capital account", "Draws from the firm", "Company account draws", "LLC distributions"]) assert.equal(ownAccountMoney(n), false, n);
  for (const n of ["Withdrawals from savings", "Brokerage account draws", "IRA withdrawals", "Business owner's 401(k) withdrawals", "Roth IRA withdrawals"]) assert.equal(ownAccountMoney(n), true, n);
});

// ---- verify 2026-11-06 (seventh pass): a job's 401(k) saving stops with the job, as its pay does
test("verify 2026-11-06: a contribution to a plan at work stops with its owner's last pay line when every one has an end date", () => {
  // Dee (60) said "retired", 66 on file; Sam (58) on salary to 2028-03-31 (65 on file, 2033), saving $400 a month in his 401(k)
  // with a $1,800 match. The patch stopped his pay at the end date (2027: more than half of 2028 unpaid) but the saving and the
  // match went on to 2032: $6,600 a year from a job that has ended, short in 2049 instead of 2046
  const p = emptyPlan();
  p.household.people.push({ id: "dee", name: "Dee", role: "self", birthDate: "1966-02-14", retirementAge: 66 }, { id: "sam", name: "Sam", role: "partner", birthDate: "1968-05-01", retirementAge: 65 });
  p.household.filingStatus = "married_joint"; p.guide = { setup: { status: { dee: "retired", sam: "work" } } };
  p.accounts.push({ id: "dira", name: "Dee's IRA", type: "ira", balance: 300000, ownerId: "dee" }, { id: "s401", name: "Sam's 401(k)", type: "401k", balance: 180000, ownerId: "sam" }, { id: "sav", name: "Savings", type: "savings", balance: 25000 });
  p.income.push({ id: "sj", name: "Sam's job", type: "salary", personId: "sam", amount: 5000, period: "monthly", growth: 0.02, taxable: true, endDate: "2028-03-31" });
  p.retirement.contributions.push({ id: "c1", accountId: "s401", personId: "sam", amount: 400, period: "monthly", employerMatch: 1800 });
  p.retirement.socialSecurity = { dee: { claimAge: 67, monthlyAtFRA: 1800 }, sam: { claimAge: 67, monthlyAtFRA: 2200 } };
  p.expenses.push({ id: "h", name: "Rent", category: "housing", amount: 4300, period: "monthly", essential: true, inflates: true });
  const T = "2026-11-06";
  const I = buildInputs(p, { today: T }).inputs;
  assert.deepEqual(I.contributions.map((c) => [c.name, c.yearly, c.untilYear]), [["Sam's 401(k)", 6600, 2027]]);
  const rows = project(I).rows, put = (y) => Math.round(rows.find((r) => r.year === y).contributions);
  assert.ok(put(2027) > 0); assert.equal(put(2028), 0);
  // with no end date it goes on to his retirement age, as before; an IRA saving (not a plan at work) is not cut either
  delete p.income[0].endDate;
  assert.equal(buildInputs(p, { today: T }).inputs.contributions[0].untilYear, undefined);
  p.income[0].endDate = "2028-03-31"; p.retirement.contributions = [{ id: "c2", accountId: "dira", personId: "sam", amount: 300, period: "monthly" }];
  assert.equal(buildInputs(p, { today: T }).inputs.contributions[0].untilYear, undefined);
});

test("verify of the seventh pass: a parent at home under 55 is a one-earner family, not retired: the partner's work holds the household at work", () => {
  const T = seventh.T;
  // Elena (35, "not working now", 65 on file) at home, Marcus (37) earning $90,000 to 62
  const p = emptyPlan();
  p.household.people.push({ id: "elena", name: "Elena", role: "self", birthDate: "1991-03-01", retirementAge: 65 }, { id: "marcus", name: "Marcus", role: "partner", birthDate: "1989-05-01", retirementAge: 62 });
  p.household.filingStatus = "married_joint"; p.guide = { setup: { status: { elena: "none", marcus: "work" } } };
  p.accounts.push({ id: "k", name: "Marcus's 401(k)", type: "401k", balance: 120000, ownerId: "marcus" }, { id: "sav", name: "Savings", type: "savings", balance: 20000 });
  p.income.push({ id: "m", name: "Marcus's pay", type: "salary", personId: "marcus", amount: 90000, period: "annual", growth: 0.02, taxable: true });
  p.expenses.push({ id: "h", name: "Home costs", category: "housing", amount: 2400, period: "monthly", essential: true, inflates: true }, { id: "o", name: "Everything else", category: "other", amount: 2200, period: "monthly", essential: false, inflates: true });
  const d = compute(p, { today: T });
  // was (seventh pass): 2026, the savings in the retired mix from 35 and the tax on Marcus's pay drawn from savings
  assert.equal(d.inputs.retireYear, 2051, "the earlier of Elena's own 2056 and Marcus stopping at 62 (2051)");
  assert.equal(d.retireBy.stopped, undefined);
  // 55 or over keeps the seventh pass: Rae (62) starts now
  assert.equal(compute(seventh.rae(), { today: T }).inputs.retireYear, 2026);
  // "retired" at any age is retired: Elena saying so starts retirement now, Marcus's pay as income
  const r = structuredClone(p); r.guide.setup.status.elena = "retired";
  assert.equal(compute(r, { today: T }).inputs.retireYear, 2026);
});

test("round 7 (2026-11-06): everyone past the plan's end age (a birth year typo) waits and says why; no page that runs the plan fails", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  // Ana alone, born 1900 (1926 typed for 1962 does the same): the run had no rows, and fourteen pages read its last row and
  // showed "This page failed to render" (this one, the Timeline, the reports, Chance the money lasts, ...)
  const old = familyPlan("2026-11-06"); old.household.people = old.household.people.filter((y) => y.id !== "p-bo"); old.household.people.find((y) => y.id === "p-ana").birthDate = "1900-01-01";
  const d = compute(old, { today: "2026-11-06" });
  assert.equal(d.ready, false);
  assert.deepEqual(d.noYears, { why: "Ana is 126, past the age the plan runs to (95)", check: "the birth date" });
  assert.ok(d.missing.includes("Ana is 126, past the age the plan runs to (95): check the birth date on the People page"), d.missing.join(" | "));
  for (const id of ["retirement/monte-carlo", "retirement/historical", "retirement/fire", "retirement/rmd", "retirement/buckets", "retirement/cash-flow", "scenarios/goal-seek", "overview/timeline", "overview/health-score", "overview/next-best-action", "career/human-capital", "reports/plan-summary", "reports/retirement", "reports/annual-review", "reports/export", "reports/tax", "taxes/projection"]) {
    const m = await import(`../../${id}/compute.js`);
    try { await m.compute(structuredClone(old), { today: "2026-11-06", paths: 100, quick: true }); } catch (e) { assert.fail(`${id}: ${e.message}`); }
  }
  // one of a couple past the end age: the other's years still run
  const one = familyPlan("2026-11-06"); one.household.people.find((y) => y.id === "p-bo").birthDate = "1900-01-01";
  assert.equal(compute(one, { today: "2026-11-06" }).ready, true);
  assert.equal(compute(familyPlan("2026-11-06"), { today: "2026-11-06" }).noYears ?? null, null);
});

// ---- review 2026-11-06, round 7: Get started names the first adult "Me" when no name is typed, and the partner "My spouse";
// the words say "you", "your" and "your spouse" with the verb to match, never "Me's Social Security" or "while Me still works"
test("Review 2026-11-06 (round 7): the unnamed first adult reads 'you' and 'your' in the income names and the health words", async () => {
  const { incomeWords, healthSummary, onJobWords, spouseWords, noYearsWhy, spousalName } = await import("./compute.js");
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const T = "2026-11-06";
  const named = (partner, tick = false) => { const p = familyPlan(T); p.household.people[0].name = "Me"; p.household.people[1].name = partner; if (tick) p.retirement.medicare = { jobCoversSpouse: true }; return p; };
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  for (const [partner, them, theirs] of [["My spouse", "your spouse", "your spouse's"], ["Bo", "Bo", "Bo's"]]) {
    const d = compute(named(partner), { today: T });
    const ss = d.inputs.incomes.filter((x) => x.kind === "social").map((x) => x.name);
    assert.deepEqual(ss, ["your Social Security", `${theirs} Social Security`], "was: Me's Social Security, My spouse's Social Security");
    const words = incomeWords(d.inputs, money);
    assert.match(words[0], /^your Social Security: \$[\d,]+ a year from \d{4} \(age 67\)$/, "a line named for you still says your ages");
    assert.match(words[1], new RegExp(`^${theirs} Social Security: \\$[\\d,]+ a year from \\d{4} \\(age 67\\)$`));
    assert.deepEqual(spouseWords(d.health.spouseOnJob), [`In 2053 and 2054 ${them} is 65 or over while you still work: ${theirs} Medicare is counted. If a plan through your job covers ${them}, check the box on the Medicare page.`]);
    const label = partner === "Bo" ? "Bo" : "Your spouse";
    assert.match(healthSummary(d.health.bridge, d.health.medicare, { money }), new RegExp(`^${label}: Medicare, about \\$[\\d,]+ a month from 2053\\. You: Medicare from 2055 \\(about \\$[\\d,]+ a month for the two of you\\)`));
    assert.deepEqual(onJobWords(compute(named(partner, true), { today: T }).health.onJob), [`In 2053 and 2054 ${them} is 65 or over while you still work: you said a plan through your job covers ${them} (Medicare page), so Medicare those years is not added (the Medicare page counts them).`]);
    assert.ok(!JSON.stringify([words, d.health]).includes("Me's"), "no Me's anywhere in the words or the health line");
  }
  // you as the one 65 or over, or the one presumed at work: "you are", "you have"
  assert.deepEqual(spouseWords({ parts: [{ fromYear: 2053, untilYear: 2054, years: 2, names: ["Me"], worker: "My spouse", presumedUntil: 2055 }] }), ["In 2053 and 2054 you are 65 or over while your spouse still works: your Medicare is counted. If a plan through your spouse's job covers you, check the box on the Medicare page.", "No pay is listed for your spouse and Get started does not say your spouse has stopped work, so the plan takes your spouse as working until 2055."]);
  assert.deepEqual(onJobWords({ parts: [{ fromYear: 2053, untilYear: 2053, years: 1, names: ["Me"], worker: "Me", presumedUntil: 2054 }] }), ["In 2053 you are 65 or over but still work: health insurance comes through the job, so Medicare that year is not added (the Medicare page counts it).", "No pay is listed for you and Get started does not say you have stopped work, so the plan takes you as working until 2054."]);
  // why a plan has no years: "you are 126", "you retire at 70", "you and your spouse are both past"
  const ages = 'the retirement age and "Plan to age"';
  assert.deepEqual(noYearsWhy([{ name: "Me", birthYear: 1900, retireAge: 65, endAge: 95 }], 2026), { why: "you are 126, past the age the plan runs to (95)", check: "the birth date" });
  assert.deepEqual(noYearsWhy([{ name: "Me", birthYear: 1997, retireAge: 70, endAge: 60 }], 2026), { why: "the plan runs to 60, and you retire at 70", check: ages });
  assert.deepEqual(noYearsWhy([{ name: "Me", birthYear: 1900, retireAge: 65, endAge: 95 }, { name: "My spouse", birthYear: 1901, retireAge: 65, endAge: 95 }], 2026), { why: "you and your spouse are both past the age the plan runs to", check: "the birth dates" });
  // a spouse's top-up and a partner's pay, built at compute time
  assert.deepEqual(["Me", "My spouse", "Ana"].map(spousalName), ["your benefit as a spouse", "your spouse's benefit as a spouse", "Ana's spouse's benefit"]);
  const pt = await sixth.partTime(true); pt.household.people[0].name = "Me"; pt.household.people[1].name = "My spouse";
  const row = compute(pt, { today: H }).rows.find((r) => r.year === 2026);
  assert.ok(row.incomeLines.some((l) => l.name === "your spouse's pay" && Math.abs(l.amount - 18000) < 1), "was: My spouse's pay");
  assert.ok(row.incomeLines.some((l) => l.name === "your Social Security" && l.amount > 30000), "was: Me's Social Security");
});

// C3 (spec 7.F): Get started's retirement figure kept by our guesses' ledger (overview/setup:retireSpend, which settle works
// out again whenever what it reads changes) is used as saved; from 50 it is not today's bills, so it is not worked out again here
test("C3 a retirement figure in the guesses' ledger is used as saved; the same figure without a ledger entry follows today's bills as before", async () => {
  const { markGuess } = await import("../../../core/estimate/index.js");
  const p = await at62();
  p.guide = { ...(p.guide ?? {}), setup: { ...(p.guide?.setup ?? {}), retireAuto: true } };
  p.retirement.spendingMonthly = 4100;
  const live = buildInputs(p, { today: H });
  assert.notEqual(live.setupMonthly, 4100, "worked out from today's bills (setupFigure)");
  markGuess(p, "retirement.spendingMonthly", { key: "overview/setup:retireSpend", value: 4100, unit: "month", sigma: null, dataAsOf: "2026-11-02" }, H);
  const kept = buildInputs(p, { today: H });
  assert.equal(kept.setupMonthly, 4100); assert.equal(kept.health.fromSetup, live.health.fromSetup);
});

// path part 3: the first screen says things in plain words (the path walk's banned-word check, qa/flows/path-walk.js, runs it in the browser)
test("part 3: plain words on the first screen: no hard word in this page's view or compute strings", () => {
  const strip = (t) => t.replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[^]*?\*\//g, "");
  const view = strip(fs.readFileSync(fileURLToPath(new URL("./view.js", import.meta.url)), "utf8"));
  for (const w of ['Even in a bad run of years', "in today's dollars", 'What you save for retirement', 'pj-link']) assert.ok(view.includes(w), w);
  for (const w of ['9 of 10 markets', 'Contributions page', 'Assumptions page']) assert.ok(!view.includes(w), w);
});

// review fix (UX 3): no retirement savings on file is "not known yet", never "runs out"
test("part 3 review: savingsUnknown is true only with no investments, nothing added, retirement ahead and an income that does not carry the spending", async () => {
  const { savingsUnknown } = await import("./compute.js");
  const mk = (verdict, balances, contributions = [], atYear = 2060) => ({ ready: true, verdict, atRetirement: { year: atYear }, inputs: { startYear: 2026, balances: { cash: 9000, taxable: 0, deferred: 0, free: 0, ...balances }, contributions } });
  assert.equal(savingsUnknown(null), false);
  assert.equal(savingsUnknown({ ready: false }), false);
  assert.equal(savingsUnknown(mk("short", {})), true, "only cash: not retirement savings");
  assert.equal(savingsUnknown(mk("short", { deferred: 5000 })), false, "a retirement account on file");
  assert.equal(savingsUnknown(mk("short", {}, [{ yearly: 1 }])), false, "something is being added");
  assert.equal(savingsUnknown(mk("on track", {})), false, "income carries it: a real answer");
  assert.equal(savingsUnknown(mk("short", {}, [], 2026)), false, "already retired: runs out is the answer");
  const view = fs.readFileSync(fileURLToPath(new URL("./view.js", import.meta.url)), "utf8");
  assert.ok(view.includes("We don't know yet") && view.includes("savingsUnknown(d)"));
});

// ---- round 8 batch 6: the condo's rent after its running costs, its loan counted once (landlord-5) ------------------------
const rentalOf = (b) => b.inputs.incomes.filter((x) => x.source === "rental").map((x) => [x.part, Math.round(x.yearly), x.cola, x.taxable, x.fromYear ?? null, x.untilYear ?? null]);
test("batch 6: the condo counts after its running costs from retirement (11,240 a year, rising with inflation), not 25,200 of gross rent", async () => {
  const { condoOnNetWorthPlan } = await import("../../../qa/fixtures/round8-rental.mjs");
  const T = "2026-11-06";
  const p = condoOnNetWorthPlan(), b = buildInputs(p, { today: T });
  const rent = b.inputs.incomes.filter((x) => x.type === "rental");
  // no gross rent line any more: the Income page's 2,100 a month is the condo's rent
  assert.ok(!rent.some((x) => x.name === "Rent coming in"), rent.map((x) => x.name).join("; "));
  const run = rent.find((x) => x.part === "rent");
  assert.deepEqual([run.name, run.yearly, run.cola, run.startAge], ["Condo's rent after its running costs", 11240, true, 2045 - 1980]);
  // Get started's spending figure carries the condo's 851 (it is still being paid when work stops: 4,350 + 851 = 5,200), so the
  // payment comes back once the loan is paid off: 150,000 at 4.5% and 851 a month, 289 months from November 2026
  // fix round 1 (2026-11-11): the figure is 5,980 (was 5,200): the home's own mortgage ($2,350 typed with its balance, the escrow
  // question never answered, no tax or insurance bill on Expenses) is paid off in 2037, and the usual tax and insurance for the home
  // ($777 a month) go on after it (money review D8). And the condo's 851 is no longer given back as an income that rises with prices
  // from 2051 ("loan back"): it is a loan the spending holds as a fixed amount until December 2050 (money review D4)
  assert.equal(b.setupMonthly, 5980);
  assert.equal(rent.some((x) => x.part === "loan back"), false);
  const held = b.inputs.loans.find((l) => l.rental === "Condo");
  assert.deepEqual([held.name, held.yearly, held.inBase, held.untilYear, held.lastMonths, held.ends], ["Condo mortgage", 851 * 12, 851 * 12, 2050, 12, "2050-12"]);
  // the first retirement year: Alex's pay and the condo after its costs against the spending and health line
  const d = compute(p, { today: T });
  const row = d.rows.find((r) => r.year === 2045);
  near(row.income, 72000 * 1.03 ** 19 + 11240 * row.priceLevel, 1);
  // (fix round 1, 2026-11-11: 115%, was 123%: the spending now holds the home's tax and insurance, D8)
  assert.equal(Math.round(d.coverage * 100), 115, String(d.coverage));
  assert.ok(d.coverage < 1.27, "it was 128% with the gross rent");
  // the tile says the rent is after its costs (UX 7); a loan payment given back is not income of any kind
  assert.deepEqual(d.coverageFrom, ["a partner's pay", "rent after its running costs"]);
  // in words: one unit, the year with whose age it is (UX 7)
  const { incomeWords } = await import("./compute.js");
  const words = incomeWords(b.inputs);
  assert.ok(words.includes("Condo's rent after its running costs: $11,240 a year from 2045 (Sam is 65)"), words.join("; "));
  assert.ok(words.includes("Condo's loan ends in December 2050: the $851 a month for it in your spending is free again from 2051 ($10,212 a year)"), words.join("; "));
});

test("batch 6 review (money 4): a loan the spending does not hold comes off at its fixed payment until it is paid off, while the rent after costs rises with inflation", async () => {
  const { condoOnlyRentalPlan } = await import("../../../qa/fixtures/round8-rental.mjs");
  const T = "2026-11-06";
  const p = condoOnlyRentalPlan(), b = buildInputs(p, { today: T });
  // two lines: the rent after costs (rising), and the loan's 851 x 12 = 10,212 a year coming off (fixed, untaxed) to 2050. It
  // was one fixed line, 11,240 - 10,212 = 1,028, which did not rise with the rent
  assert.deepEqual(rentalOf(b), [["rent", 11240, true, true, null, null], ["loan", -10212, false, false, null, 2050]]);
  // the engine: 2045's condo lines are 11,240 x 1.03^19 - 10,212 = 19,709 - 10,212 = 9,497 (was 1,028); 2050's 22,849 - 10,212
  const d = compute(p, { today: T });
  const condo = (y) => d.rows.find((r) => r.year === y).incomeLines.filter((l) => /^Condo/.test(l.name)).reduce((t, l) => t + l.amount, 0);
  near(condo(2045), 11240 * 1.03 ** 19 - 10212, 1);
  near(condo(2050), 11240 * 1.03 ** 24 - 10212, 1);
  near(condo(2051), 11240 * 1.03 ** 25, 1);
  // first-year coverage 135% (was 126%)
  // (fix round 1, 2026-11-11, money review D8: 116%, was 135%, and the figure 5,130, was 4,350: the usual tax and insurance for the
  // home, $777 a month, go on after its typed mortgage is paid off in 2037; the condo's lines are as they were)
  assert.equal(Math.round(d.coverage * 100), 116, String(d.coverage));
  const { incomeWords } = await import("./compute.js");
  assert.ok(incomeWords(b.inputs).includes("Condo's loan payments, $851 a month, come off from 2045 (Sam is 65) until the loan ends in December 2050"), incomeWords(b.inputs).join("; "));
  assert.equal(b.setupMonthly, 5130, "the loan is not among the bills");
});

test("batch 6 review (money 1): spending from Expenses holds the condo's loan only when a bill or Debts row in it does; a mortgage bill for the home alone does not", async () => {
  const { condoOnNetWorthPlan } = await import("../../../qa/fixtures/round8-rental.mjs");
  const T = "2026-11-06";
  // the review's repro: no figure typed, so the spending is today's Expenses, and the home's mortgage is filed under housing
  // as "Mortgage payment" ($2,350): Expenses then drops both mortgages from Debts, so the condo's 851 is in no bill
  const p = condoOnNetWorthPlan();
  p.retirement.spendingMonthly = 0; p.guide.retireAuto = false;
  p.expenses.push({ id: "x-mort", name: "Mortgage payment", category: "housing", essential: true, period: "monthly", inflates: false, startDate: "", endDate: "", amount: 2350 });
  const b = buildInputs(p, { today: T });
  assert.equal(b.spendingSource, "expenses");
  // no "back once paid off" (it gave 21,382 in 2051, rising for life): the loan comes off until December 2050
  assert.deepEqual(rentalOf(b), [["rent", 11240, true, true, null, null], ["loan", -10212, false, false, null, 2050]]);
  // the same plan with no housing bill: Expenses counts the condo's 851 from Debts, so it comes back after the payoff
  const q = condoOnNetWorthPlan();
  q.retirement.spendingMonthly = 0; q.guide.retireAuto = false;
  // (fix round 1, 2026-11-11, money review D4: as a loan the spending holds until December 2050, a fixed amount; it was a "loan
  // back" income of 10,212 a year from 2051 that rose with prices, while the payment itself rose with prices until then)
  const bq = buildInputs(q, { today: T });
  assert.deepEqual(rentalOf(bq), [["rent", 11240, true, true, null, null]]);
  assert.deepEqual(bq.inputs.loans.filter((l) => l.rental).map((l) => [l.rental, l.yearly, l.untilYear, l.ends]), [["Condo", 10212, 2050, "2050-12"]]);
  // a typed figure holds no loan: it comes off
  const t = condoOnNetWorthPlan(); t.guide.setup.retireAuto = false;
  assert.deepEqual(rentalOf(buildInputs(t, { today: T })).map((x) => x[0]), ["rent", "loan"]);
});

test("batch 6 review (money 2 and 3): the payment that comes back is what the spending holds (the minimum, not the extra), and it is not taxed", async () => {
  const { condoOnNetWorthPlan } = await import("../../../qa/fixtures/round8-rental.mjs");
  const T = "2026-11-06";
  const p = condoOnNetWorthPlan();
  p.debts.find((d) => d.accountId === "condo-loan").extra = 300;
  const b = buildInputs(p, { today: T });
  // at 1,151 a month (the minimum 851 and the extra 300, as Debts pays it) the loan is paid off in 2041, before retirement.
  // Loans lane 1 (2026-11-07): Get started's figure no longer holds a loan Debts pays off before work stops (it held the 851,
  // 5,200, and the rental gave it back from 2045 as a fixed 10,212 a year, "loan back"), so the figure is 4,350 and there is
  // nothing to give back: one figure, the same month in today's dollars, not a rising one less a fixed one
  // (fix round 1, 2026-11-11, money review D8: 5,130 and 125%, were 4,350 and 145%: the usual tax and insurance for the home go on
  // after its typed mortgage is paid off)
  assert.equal(b.setupMonthly, 5130);
  assert.deepEqual(rentalOf(b), [["rent", 11240, true, true, null, null]]);
  const d = compute(p, { today: T });
  assert.equal(Math.round(d.coverage * 100), 125, String(d.coverage));
  assert.deepEqual(d.coverageFrom, ["a partner's pay", "rent after its running costs"], "the loan given back in 2045 is not named as income");
  // on the brackets, the 2051 tax is the run's with that line out of the taxed income (it was taxed as income: 5,097 against 243)
  const q = condoOnNetWorthPlan(); q.retirement.taxMode = "brackets";
  const r = compute(q, { today: T }), I = r.inputs;
  // fix round 1 (2026-11-11, money review D4): there is no line to tax any more: the 851 a month simply leaves the spending after
  // December 2050 (it was an income line of 21,382 in 2051, "back once the loan is paid off", untaxed). The 2051 tax is the same $243
  const row = r.rows.find((x) => x.year === 2051);
  assert.equal(row.incomeLines.some((l) => /back once/.test(l.name)), false);
  assert.equal(I.incomes.some((x) => x.part === "loan back"), false);
  near(row.spending, (r.spendingYearly - 10212) * row.priceLevel, 1, "2051: the figure less the condo's payment, at the year's prices");
  near(row.taxes, 243, 1);
  // rentalLines alone (no engine loans to hold it) still gives the payment back, untaxed, as before
  const alone = (await import("./compute.js")).rentalLines(q, I.people, I.retireYear, T, { inSpending: () => 851 }).find((x) => x.part === "loan back");
  assert.deepEqual([alone.yearly, alone.taxable, alone.fromYear], [10212, false, 2051]);
});

test("batch 6 review (money 5): a rental whose running costs are more than its rent still gives its loan back, and its shortfall is paid", async () => {
  const { condoOnNetWorthPlan } = await import("../../../qa/fixtures/round8-rental.mjs");
  const T = "2026-11-06";
  const p = condoOnNetWorthPlan();
  // rent 1,100: 13,200 less 5% empty months (660) less 12,700 of costs = -160 a year
  p.property[0].rentMonthly = 1100; p.income.find((x) => x.type === "rental").amount = 1100;
  const b = buildInputs(p, { today: T });
  // (fix round 1, 2026-11-11, D4: the loan is one the spending holds until December 2050, not a "loan back" income from 2051)
  assert.deepEqual(rentalOf(b), [["short", -160, true, false, null, null]]);
  assert.deepEqual(b.inputs.loans.filter((l) => l.rental).map((l) => [l.yearly, l.untilYear]), [[10212, 2050]]);
  const { incomeWords: words } = await import("./compute.js");
  assert.ok(words(b.inputs).includes("Condo's loan ends in December 2050: the $851 a month for it in your spending is free again from 2051 ($10,212 a year)"), words(b.inputs).join("; "));
  const { incomeWords } = await import("./compute.js");
  assert.ok(incomeWords(b.inputs).includes("Condo costs $160 a year more to run than its rent brings in, paid from savings from 2045 (Sam is 65)"), incomeWords(b.inputs).join("; "));
});

test("batch 6 review: a rental sold before its loan is paid off ends the loan with the sale; a loan paid off before retirement is not taken off", async () => {
  const { condoOnNetWorthPlan, condoOnlyRentalPlan } = await import("../../../qa/fixtures/round8-rental.mjs");
  const T = "2026-11-06";
  // the rent line ends in June 2047 (sold): the rent counts to 2047, and the spending's 851 is free again from 2048
  const p = condoOnNetWorthPlan(); p.income.find((x) => x.type === "rental").endDate = "2047-06-30";
  // (fix round 1, 2026-11-11, D4: held in the spending as a fixed amount to 2047, the year of the sale; it was a "loan back" income from 2048)
  const bp = buildInputs(p, { today: T });
  assert.deepEqual(rentalOf(bp), [["rent", 11240, true, true, null, 2047]]);
  assert.deepEqual(bp.inputs.loans.filter((l) => l.rental).map((l) => [l.yearly, l.untilYear, l.lastMonths, l.sold]), [[10212, 2047, 12, 2047]]);
  const { incomeWords: say } = await import("./compute.js");
  assert.ok(say(bp.inputs).includes("Condo is sold in 2047: the $851 a month for it in your spending is free again from 2048 ($10,212 a year)"), say(bp.inputs).join("; "));
  // not held in the spending: the payments come off only to the sale
  const q = condoOnlyRentalPlan(); q.income.find((x) => x.type === "rental").endDate = "2047-06-30";
  const bq = buildInputs(q, { today: T });
  assert.deepEqual(rentalOf(bq), [["rent", 11240, true, true, null, 2047], ["loan", -10212, false, false, null, 2047]]);
  const { incomeWords } = await import("./compute.js");
  assert.ok(incomeWords(bq.inputs).includes("Condo's loan payments, $851 a month, come off from 2045 (Sam is 65) until it is sold in 2047"), incomeWords(bq.inputs).join("; "));
  // a loan of 20,000 paid off in about two years: nothing comes off in retirement
  const r = condoOnlyRentalPlan(); r.property[0].loanBalance = 20000;
  assert.deepEqual(rentalOf(buildInputs(r, { today: T })), [["rent", 11240, true, true, null, null]]);
});

test("batch 6: rent for a place not on Rental analysis is counted as before, at its gross, 'before its costs'", () => {
  const p = rentLee({ id: "rent", name: "Rental condo", type: "rental", amount: 1500, growth: 0.02 });
  const I = buildInputs(p, { today: H }).inputs;
  const r = I.incomes.find((x) => x.name === "Rental condo");
  assert.equal(r.yearly, 18000); assert.equal(r.cola, true); assert.equal(r.afterCosts, undefined);
});

// stress test 2026-11-11 (HC-2): a careful answer worked out once for a plan is remembered, so the next visit shows the verdict
// at once instead of the waiting words and a verdict that changes
test("careful answers are remembered by what they were worked out from", async () => {
  const { whenWorked, keyOf, knownAnswer } = await import("../careful.js");
  assert.equal(keyOf({ a: 1, b: [2, 3] }), keyOf({ a: 1, b: [2, 3] }));
  assert.notEqual(keyOf({ a: 1 }), keyOf({ a: 2 }));
  const ctx = { store: { backend: () => "local", get: () => ({}) } };
  const el = { isConnected: true };
  let runs = 0;
  const steps = () => (function* () { runs++; yield 1; return { yearly: 42000 }; })();
  const key = keyOf(["test", Math.random()]);
  assert.equal(knownAnswer(key), undefined);
  const first = await new Promise((resolve) => whenWorked(ctx, el, { key, steps }, resolve));
  assert.deepEqual(first, { yearly: 42000 });
  assert.equal(runs, 1);
  assert.deepEqual(knownAnswer(key), { yearly: 42000 });
  const second = await new Promise((resolve) => whenWorked(ctx, el, { key, steps }, resolve));
  assert.deepEqual(second, { yearly: 42000 });
  assert.equal(runs, 1, "the second call is answered from memory, without working it out again");
  // no key: worked out every time, as before
  await new Promise((resolve) => whenWorked(ctx, el, { steps }, resolve));
  assert.equal(runs, 2);
});

// stress test 2026-11-11: R-A10 (a slip of extra digits refused at the spending box) and RB2 (another page's "Type what you'll
// spend ›" opens the settings here at the box, once per visit)
test("stress test: the spending box refuses $99,999,999,999 a month, and ?type=spending opens the settings at it", async () => {
  const { renderPage } = await import("../../../qa/fixtures/fake-dom.mjs");
  const { emptyPlan: blank } = await import("../../../core/schema/migrate.js");
  const url = new URL("./view.js", import.meta.url).href;
  const route = { rest: [], query: { type: "spending" } };
  const r = await renderPage(url, blank(), "2026-11-11", { route });
  await new Promise((res) => setTimeout(res, 5));
  const fold = r.root.querySelectorAll("details").find((x) => /Retirement settings/.test(x.textContent));
  assert.equal(fold.open, true, "opened at the box");
  const box = fold.querySelector('[name="spendingMonthly"]');
  box.value = "99999999999"; box.dispatch("input");
  assert.ok(/or less/.test(box.validity), box.validity);
  box.value = "6000"; box.dispatch("input");
  assert.equal(box.validity, "");
  // the same visit redrawn (after a save elsewhere on the page): not opened again
  const again = await renderPage(url, blank(), "2026-11-11", { route });
  await new Promise((res) => setTimeout(res, 5));
  assert.notEqual(again.root.querySelectorAll("details").find((x) => /Retirement settings/.test(x.textContent)).open, true);
});

test("review round 1 N3: the chance line keeps room for the amber pill and holds its exact height when filled", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("./view.js", import.meta.url), "utf8");
  // (round 2 of uc/c1, N1: the room is held by an invisible copy of the filled line, pill words included, not a hidden pill
  // after a grey bar)
  assert.match(src, /const careLine2 = [^\n]*heldWords\(ui, [^\n]*short in a bad run/);
  assert.match(src, /careLine2\.style\.minHeight = `\$\{heightOf\(careLine2\)\}px`/);
  assert.match(src, /careLine\.style\.minHeight = `\$\{heightOf\(careLine\)\}px`/);
  assert.match(src, /const heightOf = \(el\) => el\.getBoundingClientRect\?\.\(\)\.height \?\? 0;/);
  assert.match(src, /headline\.style\.minHeight = `\$\{heightOf\(headline\)\}px`/);
  assert.doesNotMatch(src, /careLine\.remove\(\)/, "the lines stay in words when no bad-run figure comes back (breaker: 174 px)");
  assert.doesNotMatch(src, /\.offsetHeight/, "offsetHeight rounds and moved the page 1 px");
});

// ---- simple first (owner, 2026-11-12 and 2026-11-13; docs/OPTIONAL.md): the first view is the answer, the one line of what it
// rests on, the most it can pay a month and one filled button; the rest is one quiet tap away in parts (core/ui/more.js) ----
const SF = "2026-11-13";
const sleepSF = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function sfDraw(plan, { route = { rest: [], query: {} } } = {}) {
  const { renderPage } = await import("../../../qa/fixtures/fake-dom.mjs");
  const { compute: nba } = await import("../../overview/next-best-action/compute.js");
  const r = await renderPage(new URL("./view.js", import.meta.url).href, plan, SF, { route, computeOf: { "overview/next-best-action": nba } });
  // the headline, the bad-run line and (under a short answer) the card's rows are worked out after the first paint
  for (let i = 0; i < 200; i++) {
    const h1 = r.root.all().find((e) => e.tagName === "H1")?.textContent ?? "";
    // (the waiting words name the question since ut/t3, j3-03: "Checking whether the money lasts ...")
    if (!/^Checking/.test(h1) && !r.root.all().some((e) => e.getAttribute("aria-busy") === "true" && e.closest(".hero"))) break;
    await sleepSF(50);
  }
  return r;
}
/** The words outside every shut <details> (a summary is seen), as a person meets the page before any tap. */
async function firstViewOf(root) {
  const { FakeElement } = await import("../../../qa/fixtures/fake-dom.mjs");
  const out = [];
  const go = (n, shut) => {
    if (!(n instanceof FakeElement)) { if (!shut) out.push(n.data ?? ""); return; }
    if (n.tagName === "STYLE" || n.getAttribute("aria-hidden") === "true") return;
    if (n.tagName === "DETAILS") { const open = n.hasAttribute("open"); for (const k of n.childNodes) go(k, shut || (!open && k.tagName !== "SUMMARY")); return; }
    for (const k of n.childNodes) go(k, shut);
  };
  for (const k of root.childNodes) go(k, false);
  return out.join(" ").replace(/\s+/g, " ").trim();
}
const partOf = (root, id) => root.querySelectorAll("details").find((d) => d.dataset?.part === id) ?? null;
const inOrder = (text, words) => { let at = -1; for (const w of words) { const i = text.indexOf(w, at + 1); assert.ok(i > at, `"${w}" after the words before it in: ${text.slice(0, 600)}`); at = i; } };
const filledIn = (root, first) => root.all().filter((e) => (e.tagName === "BUTTON" || /\bbtn\b/.test(e.className)) && !/\bsecondary\b/.test(e.className) && e.getAttribute("type") !== "submit" && !/\bchip\b/.test(e.className))
  .filter((e) => first.includes(e.textContent)).map((e) => e.textContent);

test("simple first (usability review 2026-11-26): the retired couple's first view is the answer with its age, one sentence in months, the picture, the Social Security row, the chips and one filled button", async () => {
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  const r = await sfDraw(retiredCouplePlan());
  const first = await firstViewOf(r.root);
  // (round 2 of uc/c1, P4: the chips, then the filled button, then the picture and how long the plan runs)
  inOrder(first, ["The money lasts if Sam stops at 70", "You plan to spend about $2,780 a month, what you spend today.", "Even in a bad run of years your money could pay about", "$6,500", "a month.",
    "Sam's Social Security is not counted yet.", "Add it ›", "Sam won't get it", "Stop work at", "Also try:", "Spending",
    "Check the numbers behind this ↓", "We plan until Ruth is 100, Sam 97 (2054).", "Plan to a different age ›",
    "What this answer rests on", "4 more numbers", "Things that will happen", "none yet", "How this is worked out", "Retirement settings", "More on this", "Could you stop sooner?"]);
  // five rows that open, the kind's budget (docs/OPTIONAL.md R1); "More on this" is a card of links off the path, never a fold
  assert.deepEqual(r.root.querySelectorAll("details").filter((x) => !/form-more|pj-more/.test(x.className) && !x.parentNode?.closest?.("details")).map((x) => x.querySelector(".fold-title")?.textContent ?? x.querySelector("summary").textContent).length, 5);
  // the Social Security row under the answer has no filled button of its own (p8): the hero's check is the one
  assert.deepEqual(filledIn(r.root, first), ["Check the numbers behind this ↓"]);
  assert.ok(!first.includes("Add Social Security"));
  // the words that left the first view are one tap away, nothing removed
  for (const w of ["If markets do as well as average", "on top of health insurance", "(our estimate)", "This answer rests on", "At the $2,780 a month you plan", "At retirement", "Paid by income", "Left in 2054",
    "Social Security you already get (from the Income page)", "$53,000 in cash, $120,000 in regular savings", "Income counted", "Retirement starts in", "the plan runs to"]) assert.ok(!first.includes(w), `${w} is not on the first view`);
  inOrder(partOf(r.root, "numbers").textContent, ["If markets do as well as average, it could pay about $7,100 a month ($85,400 a year).", "At the $2,780 a month you plan, it lasts", "At retirement", "Paid by income", "Left in 2054"]);
  inOrder(partOf(r.root, "how").textContent, ["Social Security you already get (from the Income page): Ruth's Social Security $25,200 a year.", "Dividends and interest, $4,800 a year, are not added",
    "Retirement money today", "$543,000: $53,000 in cash, $120,000 in regular savings, $310,000 in retirement accounts you pay tax on later, $60,000 you already paid tax on", "Health insurance", "Taxes"]);
  assert.equal(partOf(r.root, "links"), null, "off the path the deeper pages are a card, not a fold");
  const links = r.root.all().find((e) => e.dataset?.links !== undefined);
  // (ut/t4, j75: "How do two plans compare?" is "Compare two plans?")
  assert.deepEqual(links.querySelectorAll("a").map((a) => [a.getAttribute("href"), a.querySelector(".t").textContent]), [["#/scenarios/goal-seek", "Could you stop sooner?"], ["#/retirement/monte-carlo", "How likely is it to last?"],
    ["#/scenarios/sensitivity", "What matters most?"], ["#/scenarios/compare", "Compare two plans?"], ["#/retirement/historical", "What if history repeated?"]]);
  const card = r.root.all().find((e) => e.dataset?.parts !== undefined);
  assert.deepEqual(card.querySelectorAll("details").map((d) => d.dataset.part), ["numbers", "happenings", "how"]);
  const settings = r.root.querySelectorAll("details").find((x) => /pj-settings/.test(x.className));
  assert.equal(settings.dataset.part, "settings");
  const kids = r.root.children.filter((k) => k.tagName !== "STYLE");
  assert.deepEqual([kids.at(-2), kids.at(-1)], [settings, links], "Retirement settings at the foot, then More on this");
  assert.equal(settings.querySelector(".fold-status").textContent, "as you spend today");
  for (const d of r.root.querySelectorAll("details")) assert.equal(d.hasAttribute("open"), false, `${d.querySelector(".fold-title")?.textContent} opens with a tap`);
});

test("simple first (usability review 2026-11-26): the family's line of what it rests on is the card's own line, and the filled button opens the card", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const r = await sfDraw(familyPlan(SF));
  const first = await firstViewOf(r.root);
  // (ut/t4, j3-28: the health line says "comes on top")
  inOrder(first, ["It lasts in most cases, not all, if Ana stops at 65 and Bo at 62", "You plan to spend about $7,000 a month.",
    "Check the numbers behind this ↓", "Health insurance comes on top: Medicare, about $870 a month from 65.", "What this answer rests on", "1 not counted"]);
  assert.ok(!first.includes("This answer rests on"), "the hero's line went into the card's status");
  assert.deepEqual(filledIn(r.root, first), ["Check the numbers behind this ↓"]);
  // the card the filled button opens: a fold that says what it holds not counted yet; on track, worked out when first opened
  const card = r.root.querySelector(".lv");
  assert.equal(card.tagName, "DETAILS"); assert.equal(card.open, false);
  assert.equal(card.querySelector("summary").textContent, "What this answer rests on 1 not counted›");
  assert.equal(card.querySelector(".lv-rows").getAttribute("aria-busy"), "true", "not worked out before it is opened");
  r.root.all().find((e) => e.tagName === "BUTTON" && e.textContent === "Check the numbers behind this ↓").click();
  assert.equal(card.open, true, "the filled button opens it");
  assert.equal(r.saved.length, 0, "opening changes nothing in the plan");
  assert.equal(partOf(r.root, "settings").querySelector(".fold-status").textContent, "$7,000 a month");
});

test("simple first (usability review 2026-11-26, j1): with nothing saved on file the first view says so, with what starting would do; no deeper pages", async () => {
  const { renterDebtPlan } = await import("../../../qa/fixtures/renter-debt-plan.mjs");
  const r = await sfDraw(renterDebtPlan());
  const first = await firstViewOf(r.root);
  inOrder(first, ["Nothing saved for retirement yet", "$100 a month from now would be about", "at 65 in today's dollars.", "$50 a month", "$100 a month", "$200 a month", "If you have some saved: Add what you own ›", "Start saving ›",
    "What this answer rests on", "1 not counted", "How this is worked out", "Retirement settings"]);
  assert.doesNotMatch(first, /We don't know yet|You haven't told us|can't say/);
  assert.deepEqual(filledIn(r.root, first), ["Start saving ›"]);
  assert.equal(r.root.all().find((e) => e.tagName === "A" && e.textContent === "Start saving ›").getAttribute("href"), "#/retirement/contributions");
  assert.equal(partOf(r.root, "numbers"), null); assert.equal(partOf(r.root, "links"), null);
  assert.doesNotMatch(r.text(), /Go deeper|More on this/);
  assert.match(partOf(r.root, "how").textContent, /^How this is worked out›You have not entered any retirement saving/);
  // on the path the shell's Next is the one filled button: the page draws none
  const g = await sfDraw(renterDebtPlan(), { route: { rest: [], query: { guide: "plan" } } });
  assert.deepEqual(filledIn(g.root, await firstViewOf(g.root)), []);
});

test("simple first: the card that lists the numbers is a fold under a short answer too, its rows ready when it opens", async () => {
  const { jamie } = await import("../../../qa/fixtures/phone-households.mjs");
  const r = await sfDraw(jamie());
  for (let i = 0; i < 200 && r.root.querySelector(".lv-rows").getAttribute("aria-busy"); i++) await sleepSF(50);
  const card = r.root.querySelector(".lv");
  assert.equal(card.tagName, "DETAILS"); assert.equal(card.open, false);
  assert.ok(card.querySelectorAll("li").some((li) => li.getAttribute("data-lever")), "worked out at once under a short answer");
  const first = await firstViewOf(r.root);
  // (usability review 2026-11-26: the run-out year said as an age with the age work stops, then the sentence in months)
  assert.match(first, /^Runs out at \d+ if you stop at \d+ \(our guess\) You plan to spend about \$[\d,]+ a month, what you spend today\. If markets do as well as average, the money runs out in \d{4}/);
  assert.doesNotMatch(first, /The numbers this answer uses/);
});

test("S11: after Save settings, Retirement settings stays open with its green line, and no other part opens or shuts", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const route = { rest: [], query: {} };
  const r = await sfDraw(familyPlan(SF), { route });
  const settings = partOf(r.root, "settings");
  const form = settings.querySelector("form");
  form.querySelector('[name="spendingMonthly"]').value = "6500";
  form.reset = () => {};
  form.dispatch("submit");
  assert.equal(r.saved.length, 1);
  assert.equal(r.saved[0].retirement.spendingMonthly, 6500);
  const after = await sfDraw(r.saved[0], { route });
  const s2 = partOf(after.root, "settings");
  assert.equal(s2.open, true, "the part just saved stays open");
  assert.match(s2.querySelector(".notice").textContent, /^Retirement settings saved\. Your retirement answer: /);
  for (const id of ["numbers", "how"]) assert.equal(partOf(after.root, id).open, false, `${id} stays shut`);
  assert.equal(after.root.querySelector(".lv").open, false, "the card stays shut");
  assert.equal(s2.querySelector(".fold-status").textContent, "$6,500 a month");
  // the card the hero's filled button opened stays open through the save's redraw (the shell's place memory sees only a tap on a
  // row); a new arrival draws it shut again
  const r3 = await sfDraw(r.saved[0], { route });
  r3.root.all().find((e) => e.tagName === "BUTTON" && e.textContent === "Check the numbers behind this ↓").click();
  r3.root.querySelector(".lv").dispatch("toggle");   // (a browser fires it when the section opens)
  const f3 = partOf(r3.root, "settings").querySelector("form");
  f3.querySelector('[name="spendingMonthly"]').value = "6400";
  f3.reset = () => {};
  f3.dispatch("submit");
  const after3 = await sfDraw(r3.saved[0], { route });
  assert.equal(after3.root.querySelector(".lv").open, true, "still open after the save");
  assert.equal(partOf(after3.root, "settings").open, true);
  for (const id of ["numbers", "how"]) assert.equal(partOf(after3.root, id).open, false, `${id} stays shut`);
  assert.equal((await sfDraw(r3.saved[0], { route: { rest: [], query: {} } })).root.querySelector(".lv").open, false, "a new arrival: shut");
});

test("simple first: 'My spending figure already includes health insurance' is a box under the spending box, saved with it and named", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const route = { rest: [], query: {} };
  const r = await sfDraw(familyPlan(SF), { route });
  // the list of what goes in says it and has no box of its own (a box belongs in a form: docs/OPTIONAL.md S15)
  assert.equal(partOf(r.root, "how").querySelectorAll("input").length, 0);
  assert.match(partOf(r.root, "how").textContent, /Health insurance/);
  const form = partOf(r.root, "settings").querySelector("form");
  const box = form.querySelector('[name="healthIncluded"]');
  assert.equal(box.getAttribute("type"), "checkbox");
  const names = form.all().filter((e) => e.getAttribute("name")).map((e) => e.getAttribute("name"));
  assert.deepEqual(names.slice(0, 2), ["spendingMonthly", "healthIncluded"], "right under the spending box");
  assert.ok(!box.closest("details.pj-more"), "not under More settings");
  box.checked = true;
  form.reset = () => {};
  form.dispatch("submit");
  assert.equal(r.saved[0].retirement.healthIncluded, true);
  const after = await sfDraw(r.saved[0], { route });
  assert.match(partOf(after.root, "settings").querySelector(".notice").textContent, /^Retirement settings saved: health insurance is in your spending figure, so none is added\./);
  assert.match(partOf(after.root, "how").textContent, /Not added: you said your spending figure already includes it \(Retirement settings, below\)\./);
  // and back: unticked, the key goes
  const f2 = partOf(after.root, "settings").querySelector("form");
  f2.querySelector('[name="healthIncluded"]').checked = false;
  f2.reset = () => {};
  f2.dispatch("submit");
  assert.equal("healthIncluded" in after.saved[0].retirement, false);
});

test("simple first: another household drawn on the same visit is never 'Before your change'; the same household's change still is", async () => {
  const { renterDebtPlan } = await import("../../../qa/fixtures/renter-debt-plan.mjs");
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  await sfDraw(renterDebtPlan());
  const r = await sfDraw(retiredCouplePlan());
  assert.equal(r.root.querySelector(".lv-before"), null);
  assert.doesNotMatch(r.text(), /Before your change/);
  const p = retiredCouplePlan(); p.expenses.push({ id: "x-trip", name: "Travel", amount: 2500, period: "monthly", category: "fun" });
  const r2 = await sfDraw(p);
  assert.match(r2.root.querySelector(".lv-before").textContent, /before your change/i);
  // on track, the card stays one tap away: the hero's own line says the change (no notice opens it)
  if (r2.root.querySelector(".lv")) assert.equal(r2.root.querySelector(".lv").open, false);
});

// ---- the critic's findings on simple first (2026-11-13): when retirement starts and how long the plan runs, and what the answer
// guesses or does not count yet, stay in sight; the health line points to its box under Retirement settings ----
/** The shut <details> around el (a summary is seen), or null: what a person meets before any tap. */
const shutAround = (el) => { for (let p = el.parentNode; p; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open") && !(el.closest("summary") && el.closest("summary").parentNode === p)) return p; return null; };

test("critic 2 (usability review 2026-11-26): the age work stops is in the headline, how long the plan runs in ages under the picture, with the way to change each", async () => {
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { renterDebtPlan } = await import("../../../qa/fixtures/renter-debt-plan.mjs");
  const rc = await sfDraw(retiredCouplePlan());
  inOrder(await firstViewOf(rc.root), ["The money lasts if Sam stops at 70", "a month", "Stop work at", "Check the numbers behind this ↓", "We plan until Ruth is 100, Sam 97 (2054).", "Plan to a different age ›", "What this answer rests on"]);
  const fam = await sfDraw(familyPlan(SF));
  inOrder(await firstViewOf(fam.root), ["if Ana stops at 65 and Bo at 62", "a month", "Ana stops work at", "Check the numbers behind this ↓", "We plan until Ana is 95, Bo 97 (2085).", "Plan to a different age ›", "What this answer rests on"]);
  const age = fam.root.all().find((e) => e.tagName === "A" && e.textContent === "Plan to a different age ›");
  assert.equal(age.getAttribute("href"), "#/retirement/longevity");
  assert.equal(shutAround(age), null, "the way to the age is not under a title that does not say so");
  assert.doesNotMatch(fam.text(), /Retirement starts in|the plan runs to|Change the age/);
  const rd = await sfDraw(renterDebtPlan());
  assert.match(await firstViewOf(rd.root), /^Nothing saved for retirement yet/);
});

test("critic 3: a line naming our guess or something not counted yet stays in sight and is marked for the check; what the sum leaves out by design is in How this is worked out", async () => {
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { renterDebtPlan } = await import("../../../qa/fixtures/renter-debt-plan.mjs");
  // every notice, guess mark and line worth money is outside every shut section (docs/OPTIONAL.md R9 items 5 and 6, check S5)
  const marked = (root) => root.all().filter((e) => e.classList?.contains("notice") || e.dataset?.guess !== undefined || e.dataset?.worth !== undefined);
  const noneShut = (root, who) => { for (const e of marked(root)) assert.equal(shutAround(e), null, `${who}: "${e.textContent.slice(0, 60)}" is folded`); };
  // the retired couple: spending in retirement taken as today's spending is the plan's guess for them
  const rc = await sfDraw(retiredCouplePlan());
  const f1 = await firstViewOf(rc.root);
  // (usability review 2026-11-26, j4-02: the answer's own sentence says it, "what you spend today", and carries the mark)
  assert.ok(f1.includes("You plan to spend about $2,780 a month, what you spend today."), f1);
  assert.ok(!f1.includes("Retirement spending is set to what you spend today"), "said once");
  const guess = marked(rc.root).filter((e) => e.dataset.guess !== undefined);
  assert.equal(guess.length, 1);
  assert.match(guess[0].textContent, /^You plan to spend about \$2,780 a month, what you spend today\./);
  noneShut(rc.root, "retired couple");
  // counted another way, or only said: one tap away, in How this is worked out
  for (const w of ["Social Security you already get (from the Income page): Ruth's Social Security $25,200 a year.", "Dividends and interest, $4,800 a year, are not added: your accounts' growth already includes them."]) {
    assert.ok(!f1.includes(w), `${w} is folded`);
    assert.ok(partOf(rc.root, "how").textContent.includes(w), `${w} is in How this is worked out`);
  }
  // income with no end date stops when work does: not counted after that, with the way to keep it, a hint worth money
  const p = familyPlan(SF);
  p.income.push({ id: "i-help", name: "Help from parents", type: "support", personId: "p-ana", amount: 400, period: "monthly", growth: 0, taxable: false });
  const fam = await sfDraw(p);
  const f2 = await firstViewOf(fam.root);
  assert.ok(f2.includes("$4,800 a year of other income is not counted after work stops: Help from parents. Give it an end date on the Income page if it carries on."), f2);
  const worth = marked(fam.root).filter((e) => e.dataset.worth !== undefined && /not counted after work stops/.test(e.textContent));
  assert.equal(worth.length, 1);
  noneShut(fam.root, "family");
  // with nothing saved yet, the line of what the answer rests on names it ("not counted yet: retirement saving"): said once in
  // sight, the projection's own sentence one tap away
  const rd = await sfDraw(renterDebtPlan());
  const f3 = await firstViewOf(rd.root);
  // (usability review 2026-11-26: the line moved into the card's own status, "1 not counted")
  assert.ok(f3.includes("What this answer rests on 1 not counted"), f3);
  assert.ok(!f3.includes("You have not entered any retirement saving"), f3);
  assert.match(partOf(rd.root, "how").textContent, /You have not entered any retirement saving/);
  noneShut(rd.root, "renter with debt");
});

test("critic 4: health insurance added on top says where to tell the plan that the spending figure already includes it", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const route = { rest: [], query: {} };
  const r = await sfDraw(familyPlan(SF), { route });
  const health = partOf(r.root, "how").querySelectorAll("li").find((li) => /^Health insurance/.test(li.textContent));
  assert.match(health.textContent, /If your spending figure already includes health insurance, check the box for it under Retirement settings, below\./);
  // once checked and saved, the line says it is not added, and does not ask again
  const form = partOf(r.root, "settings").querySelector("form");
  form.querySelector('[name="healthIncluded"]').checked = true;
  form.reset = () => {};
  form.dispatch("submit");
  const after = await sfDraw(r.saved[0], { route });
  const h2 = partOf(after.root, "how").querySelectorAll("li").find((li) => /^Health insurance/.test(li.textContent));
  assert.match(h2.textContent, /Not added: you said your spending figure already includes it \(Retirement settings, below\)\./);
  assert.doesNotMatch(h2.textContent, /check the box for it/);
});

// ---- things that will happen (gap design #1, 2026-11-13; modules/retirement/happenings.js) ---------------------------------
// retirementPlan: Sam (1968, stops at 65 in 2033) and Lee (1970, stops at 67 in 2037); the plan runs 2026 to 2065; $78,000 a year
const HP = await import("../happenings.js");
const hapPlan = (list, extra = {}) => { const p = retirementPlan(); p.retirement.happenings = list; Object.assign(p.retirement, extra); return p; };
const baseInputs = () => buildInputs(retirementPlan(), { today: TODAY }).inputs;
const hapBuild = (p, params) => buildInputs(p, { today: TODAY, ...params }).inputs ?? null;
const HAP_ENV = { nowYear: 2026, endYear: 2065, people: baseInputs().people, hasHome: true };

describe("happenings", () => {
  test("1. invariance: with nothing set, the inputs are the very same object and every answer is the same", async () => {
    const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
    const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
    for (const [name, mk] of [["sample couple", retirementPlan], ["family", () => familyPlan(TODAY)], ["retired couple", () => retiredCouplePlan(TODAY)]]) {
      const plan = mk();
      const without = buildInputs(plan, { today: TODAY, happenings: false }), plain = buildInputs(plan, { today: TODAY });
      assert.equal(JSON.stringify(plain), JSON.stringify(without), `${name}: buildInputs`);
      assert.equal(plain.happenings, undefined, `${name}: nothing new is returned`);
      const r = HP.apply(plan, without.inputs, { nowYear: 2026, today: TODAY });
      assert.equal(r.inputs, without.inputs, `${name}: the same object`); assert.equal(r.changed, false);
      // an empty list and a "no" for the goals are nothing set, too
      const empty = structuredClone(plan); empty.retirement = { ...(empty.retirement ?? {}), happenings: [], countGoals: false };
      const dropSize = (d) => JSON.stringify(d);
      assert.equal(dropSize(compute(empty, { today: TODAY })), dropSize(compute(plan, { today: TODAY })), `${name}: compute`);
    }
  });

  test("2. money coming in once: $100,000 in 2035 is the event { year: 2035, amount: -100000 }, and more is left at the end", () => {
    const plan = hapPlan([{ id: "h1", kind: "in", name: "An inheritance", year: 2035, amount: 100000 }]);
    const I = buildInputs(plan, { today: TODAY }).inputs, B = baseInputs();
    const e = I.events.filter((x) => x.happening === "h1");
    assert.deepEqual(e.map((x) => [x.year, x.amount]), [[2035, -100000]]);
    assert.equal(I.events.length, (B.events ?? []).length + 1, "the health line's events stay");
    assert.ok(project(I).endBalance > project(B).endBalance);
    // the row of 2035: the money is in regular savings at the start of that year, at that year's prices
    const r1 = project(I).rows.find((r) => r.year === 2035), r0 = project(B).rows.find((r) => r.year === 2035);
    assert.ok(r1.balances.taxable - r0.balances.taxable > 100000 * Math.pow(1.03, 9), "100,000 of today's dollars, grown with prices for 9 years, then with the year's return");
  });

  test("3. a big cost once: $100,000 in 2035 is the event { year: 2035, amount: 100000 }, and less is left at the end", () => {
    const I = buildInputs(hapPlan([{ id: "h1", kind: "out", name: "A new roof", year: 2035, amount: 100000 }]), { today: TODAY }).inputs;
    assert.deepEqual(I.events.filter((x) => x.happening === "h1").map((x) => [x.year, x.amount]), [[2035, 100000]]);
    assert.ok(project(I).endBalance < project(baseInputs()).endBalance);
    near(project(I).rows.find((r) => r.year === 2035).eventOut - project(baseInputs()).rows.find((r) => r.year === 2035).eventOut, 100000 * Math.pow(1.03, 9));
  });

  test("4. a home sold: the net to the dollar, the mortgage's payments end the year before, the running costs move", () => {
    // worth $400,000 today, growing 3.5% a year with prices rising 2.5%, sold in 10 years at a 6% cost; a mortgage of $200,000 at
    // 6% paying $1,500 a month; bought for $150,000 with $20,000 of improvements; the tax-free gain $250,000
    const facts = { accountId: "home", name: "House", value: 400000, growth: 0.035, sellCosts: 0.06, basis: 170000, cap: 250000, runningYearly: 9000, mortgage: { id: "mort", name: "Mortgage", balance: 200000, rate: 0.06, payment: 1500 } };
    const h = { id: "h1", kind: "home", year: 2036, buyFor: 250000 };
    const s = HP.homeSale(facts, h, { nowYear: 2026, inflation: 0.025 });
    const defl = Math.pow(1.025, 10), nominal = 400000 * Math.pow(1.035, 10);
    near(s.value, 400000 * Math.pow(1.035 / 1.025, 10), 0.01); near(s.value, 440783.0, 1);
    near(s.costs, s.value * 0.06, 0.01);
    // the balance after 120 payments, by the closed form: B(1+r)^k - P((1+r)^k - 1)/r
    const k = Math.pow(1.005, 120), owedThen = 200000 * k - 1500 * (k - 1) / 0.005;
    near(owedThen, 118060.3, 1); near(HP.balanceAfter(facts.mortgage, 120), owedThen, 1); near(s.owed, owedThen / defl, 1);
    // gain over the tax-free amount, at that year's prices: 564,239.5 x 0.94 - 170,000 - 250,000 = 110,385.1; 15% of it, in today's dollars
    near(nominal * 0.94 - 170000 - 250000, 110385.1, 1); near(s.taxedGain, 110385.1 / defl, 1); near(s.tax, 0.15 * 110385.1 / defl, 1);
    const net = 400000 * Math.pow(1.035 / 1.025, 10) * 0.94 - owedThen / defl - 0.15 * (nominal * 0.94 - 420000) / defl - 250000;
    near(s.net, net, 0.01); near(s.net, 59172.6, 1);
    near(s.oldCosts, 9000); near(s.newCosts, 9000 * 250000 / s.value, 0.01);
    // into the engine: money in at the start of 2036, the mortgage held in the spending stops after 2035, spending down by the costs saved
    const B = { ...baseInputs(), rates: { ...baseInputs().rates, inflation: 0.025 }, loans: [{ accountId: "mort", name: "Mortgage", monthly: 1500, inBase: 18000, yearly: 18000, untilYear: 2048, lastMonths: 4, ends: "2048-04", escrow: 0 }, { accountId: "car", name: "Car", monthly: 300, inBase: 3600, yearly: 3600, untilYear: 2040 }] };
    const r = HP.apply(hapPlan([h]), B, { nowYear: 2026, today: TODAY, facts });
    near(r.inputs.events.find((x) => x.happening === "h1").amount, -net, 0.01); assert.equal(r.inputs.events.find((x) => x.happening === "h1").year, 2036);
    const m = r.inputs.loans.find((l) => l.accountId === "mort");
    assert.equal(m.untilYear, 2035); assert.equal(m.lastMonths, undefined); assert.equal(m.soldHome, 2036);
    assert.equal(r.inputs.loans.find((l) => l.accountId === "car").untilYear, 2040, "another loan is left alone");
    assert.equal(B.loans[0].untilYear, 2048, "the inputs handed in are not changed");
    // the spending the engine raises with prices is 78,000 less the 21,600 of loan payments; the costs go from 9,000 to 9,000 x 250,000 / V
    const S = 78000 - 21600, delta = s.newCosts - 9000;
    assert.deepEqual(r.inputs.spendingChanges.map((x) => x.fromYear), [2036]); near(r.inputs.spendingChanges[0].factor, (S + delta) / S, 1e-9);
    // property tax and insurance the projection keeps in spending on our guess (the loan's `assumed` escrow) go with the home:
    // what the home's own lines do not already hold is part of the old costs, so the sale takes it out of spending too
    const guessed = HP.homeSale({ ...facts, taxInsYearly: 0 }, h, { nowYear: 2026, inflation: 0.025, escrowYearly: 3400 });
    near(guessed.oldCosts, 12400); near(guessed.newCosts, 12400 * 250000 / s.value, 0.01);
    near(HP.homeSale({ ...facts, taxInsYearly: 3000 }, h, { nowYear: 2026, inflation: 0.025, escrowYearly: 3400 }).oldCosts, 9400, 1e-9, "never twice: tax typed on Your home is in its lines already");
    near(HP.homeSale({ ...facts, taxInsYearly: 5000 }, h, { nowYear: 2026, inflation: 0.025, escrowYearly: 3400 }).oldCosts, 9000);
    const BA = { ...B, loans: [{ ...B.loans[0], escrow: 300, assumed: true }, B.loans[1]] };
    const ra = HP.apply(hapPlan([h]), BA, { nowYear: 2026, today: TODAY, facts: { ...facts, taxInsYearly: 0 } });
    near(ra.used[0].sale.oldCosts, 9000 + 3600); near(ra.inputs.spendingChanges[0].factor, (S + ra.used[0].sale.newCosts - 12600) / S, 1e-9);
    near(HP.apply(hapPlan([h]), { ...B, loans: [{ ...B.loans[0], escrow: 300 }, B.loans[1]] }, { nowYear: 2026, today: TODAY, facts: { ...facts, taxInsYearly: 0 } }).used[0].sale.oldCosts, 9000, 1e-9, "an escrow that was typed is in the home's own lines");
    assert.equal(s.noCost, false); assert.equal(HP.homeSale(facts, { id: "h3", kind: "home", year: 2036, buyFor: 0, rentMonthly: 0 }, { nowYear: 2026, inflation: 0.025 }).newCosts, 0);
    // renting instead: nothing is bought, the rent is the new cost; no purchase price on file means no tax is counted, and says so
    const rent = HP.homeSale({ ...facts, basis: null, mortgage: null }, { id: "h2", kind: "home", year: 2036, buyFor: 0, rentMonthly: 1800 }, { nowYear: 2026, inflation: 0.025 });
    near(rent.net, rent.value * 0.94, 0.01); assert.equal(rent.tax, 0); assert.equal(rent.noBasis, true); near(rent.newCosts, 21600); assert.equal(rent.hadMortgage, false);
    // a mortgage paid off before the sale leaves nothing owed; a sale this year takes today's balance
    assert.equal(HP.balanceAfter(facts.mortgage, 12 * 30), 0); assert.equal(HP.balanceAfter(facts.mortgage, 0), 200000); assert.equal(HP.balanceAfter(null, 12), 0);
    // a second home line is not counted, in words
    const two = HP.apply(hapPlan([h, { id: "h9", kind: "home", year: 2040, buyFor: 100000 }]), B, { nowYear: 2026, today: TODAY, facts });
    assert.match(two.skipped.find((x) => x.id === "h9").words, /^The home is already sold by another line here\./);
  });

  test("4b. the home's facts come from Your home's own lines and the mortgage page (the family: $380,000, a $265,000 mortgage at 6.25%)", async () => {
    const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
    const { compute: home } = await import("../../property/home/compute.js");
    const plan = familyPlan(TODAY), f = HP.homeFacts(plan, { today: TODAY }), page = home(plan, { today: TODAY });
    assert.equal(f.accountId, page.accountId); near(f.value, page.value); near(f.growth, page.appreciation, 1e-9);
    near(f.runningYearly, page.costs.lines.filter((l) => l.key !== "interest").reduce((t, l) => t + l.amount, 0), 0.01);
    near(f.mortgage.balance, page.owed); assert.equal(f.cap, 500000, "a joint return: $500,000 of gain is tax-free (IRC 121(b)(2))");
    assert.equal(HP.homeFacts(emptyPlan(), { today: TODAY }), null, "no home in the plan");
    // with a home line set, Your home's own page still works (its tax estimate reads this projection: no loop)
    plan.retirement.happenings = [{ id: "h1", kind: "home", year: 2045, buyFor: 250000 }];
    const t0 = Date.now(); assert.equal(home(plan, { today: TODAY }).ready, true); assert.ok(Date.now() - t0 < 2000, "no loop through the tax estimate");
    assert.equal(buildInputs(plan, { today: TODAY }).happenings.used, 1);
  });

  test("5. working half-time 2030 to 2032: that person's saving is halved in those years only", () => {
    const h = { id: "h1", kind: "less", personId: "sam", year: 2030, untilYear: 2032, share: 0.5 };
    const I = buildInputs(hapPlan([h]), { today: TODAY }).inputs, B = baseInputs();
    const sams = I.contributions.filter((c) => c.personIndex === 0);
    assert.equal(sams.length, 4, "Sam's two rows, and each again at half for those years");
    const all = []; for (let y = 2026; y <= 2065; y++) all.push(y);
    for (const name of ["Sam's 401(k)", "Sam's Roth"]) {
      const [full, half] = sams.filter((c) => c.name === name);
      assert.deepEqual(full.skipYears, [2030, 2031, 2032]); near(half.yearly, full.yearly * 0.5, 1e-9);
      assert.deepEqual(half.skipYears, all.filter((y) => y < 2030 || y > 2032));
    }
    assert.equal(I.contributions.find((c) => c.name === "Lee's IRA").skipYears, undefined, "Lee's saving is not touched");
    const w = project(I).rows, o = project(B).rows;
    for (const y of [2026, 2029, 2033]) near(w.find((r) => r.year === y).contributions, o.find((r) => r.year === y).contributions, 0.01);
    // Sam saves 24,000 + 7,000 a year, rising 3% with pay: half of it is missing in each of the three years
    for (const y of [2030, 2031, 2032]) near(o.find((r) => r.year === y).contributions - w.find((r) => r.year === y).contributions, 0.5 * 31000 * Math.pow(1.03, y - 2026), 0.01);
    assert.equal(B.contributions[0].skipYears, undefined, "the inputs without it are untouched");
  });

  test("6. a break (no pay): skipYears only, no second row; money taken from savings is an event in each year", () => {
    const I = buildInputs(hapPlan([{ id: "h1", kind: "less", personId: "sam", year: 2030, untilYear: 2031, share: 0, fromSavings: 12000 }]), { today: TODAY }).inputs;
    assert.equal(I.contributions.length, 3);
    assert.deepEqual(I.contributions.filter((c) => c.personIndex === 0).map((c) => c.skipYears), [[2030, 2031], [2030, 2031]]);
    assert.deepEqual(I.events.filter((x) => x.happening === "h1").map((x) => [x.year, x.amount]), [[2030, 12000], [2031, 12000]]);
    near(project(I).rows.find((r) => r.year === 2030).contributions, 7000 * Math.pow(1.03, 4), 0.01);
  });

  test("6b. working less cuts a pay line the plan counts into before, during and after", () => {
    // Lee's pay ($66,000 a year, 2026 to 2036) while Lee works for 60% of it in 2034 and 2035
    const I = buildInputs(hapPlan([{ id: "h1", kind: "less", personId: "lee", year: 2034, untilYear: 2035, share: 0.6 }]), { today: TODAY }).inputs;
    const pay = I.incomes.filter((x) => x.name === "Lee's pay");
    assert.deepEqual(pay.map((x) => [x.fromYear ?? null, x.untilYear ?? null, Math.round(x.yearly)]), [[null, 2033, 66000], [2034, 2035, 39600], [2036, null, 66000]]);
    const w = project(I).rows, o = project(baseInputs()).rows;
    const lee = (rows, y) => rows.find((r) => r.year === y).incomeLines.filter((l) => l.name === "Lee's pay").reduce((t, l) => t + l.amount, 0);
    near(lee(w, 2034), 0.6 * lee(o, 2034), 0.01); near(lee(w, 2033), lee(o, 2033), 0.01); near(lee(w, 2036), lee(o, 2036), 0.01);
    // a break: the pay line has no piece for those years
    const br = buildInputs(hapPlan([{ id: "h1", kind: "less", personId: "lee", year: 2034, untilYear: 2036, share: 0 }]), { today: TODAY }).inputs;
    assert.deepEqual(br.incomes.filter((x) => x.name === "Lee's pay").map((x) => [x.fromYear ?? null, x.untilYear ?? null]), [[null, 2033]]);
  });

  test("7. work after retiring is an income with its years, rising with prices and taxable", () => {
    const I = buildInputs(hapPlan([{ id: "h1", kind: "after", personId: "sam", year: 2033, untilYear: 2036, monthly: 1500 }]), { today: TODAY }).inputs;
    const x = I.incomes.find((i) => i.happening === "h1");
    assert.deepEqual({ ...x }, { name: "Sam's work after retiring", yearly: 18000, personIndex: 0, startAge: 0, fromYear: 2033, untilYear: 2036, cola: true, taxable: true, type: "other", happening: "h1" });
    const rows = project(I).rows, line = (y) => rows.find((r) => r.year === y).incomeLines.find((l) => l.name === x.name);
    near(line(2034).amount, 18000 * Math.pow(1.03, 8), 0.01); assert.equal(line(2032), undefined); assert.equal(line(2037), undefined);
    assert.ok(project(I).endBalance > project(baseInputs()).endBalance);
  });

  test("8. spending that changes for some years: the two factors multiply to 1; for good: one factor", () => {
    const I = buildInputs(hapPlan([{ id: "h1", kind: "spend", year: 2040, untilYear: 2049, monthly: -500 }]), { today: TODAY }).inputs;
    assert.deepEqual(I.spendingChanges.map((x) => x.fromYear), [2040, 2050]);
    near(I.spendingChanges[0].factor, (78000 - 6000) / 78000, 1e-12); near(I.spendingChanges[1].factor, 78000 / (78000 - 6000), 1e-12);
    near(I.spendingChanges[0].factor * I.spendingChanges[1].factor, 1, 1e-12);
    const w = project(I).rows, o = project(baseInputs()).rows, real = (rows, y) => rows.find((r) => r.year === y).spendingReal;
    near(real(w, 2039), real(o, 2039), 0.01); near(real(o, 2045) - real(w, 2045), 6000, 0.01); near(real(w, 2050), real(o, 2050), 0.01);
    const good = buildInputs(hapPlan([{ id: "h1", kind: "spend", year: 2040, monthly: 250 }]), { today: TODAY }).inputs;
    assert.deepEqual(good.spendingChanges.map((x) => [x.fromYear, Number(x.factor.toFixed(9))]), [[2040, Number((81000 / 78000).toFixed(9))]]);
    // two that overlap: the level in force is the base with both changes, year by year (+$3,000 from 2040, -$6,000 in 2042 to 2043)
    const f = HP.spendingFactors(60000, [{ from: 2040, until: null, delta: 3000 }, { from: 2042, until: 2043, delta: -6000 }]).factors;
    assert.deepEqual(f.map((x) => x.fromYear), [2040, 2042, 2044]);
    near(f[0].factor, 63000 / 60000, 1e-12); near(f[1].factor, 57000 / 63000, 1e-12); near(f[2].factor, 63000 / 57000, 1e-12);
    // a cut larger than the spending takes it to the floor, says so, and comes back whole
    const cut = HP.spendingFactors(12000, [{ from: 2040, until: 2041, delta: -20000 }]);
    assert.equal(cut.floored, true); near(cut.factors[0].factor * cut.factors[1].factor, 1, 1e-12); near(cut.factors[0].factor * 12000, HP.SPEND_FLOOR, 1e-9);
    assert.deepEqual(HP.spendingFactors(0, [{ from: 2040, until: null, delta: 100 }]), { factors: [], floored: false }, "no spending to change");
  });

  test("9. goals with a date: left out unless asked; then one event for each goal that still needs money", () => {
    const goals = [
      { id: "g1", name: "A car", target: 30000, targetDate: "2029-09-16", saved: 5000, monthly: 100, inflates: true },        // 30,000 - 5,000 - 36 x 100
      { id: "g2", name: "A wedding", target: 20000, targetDate: "2031-06-01", saved: 0, monthly: 0, inflates: false },      // the dollars of 2031
      { id: "g3", name: "Emergency fund", target: 15000, targetDate: "2028-01-01", saved: 0, monthly: 0, inflates: true },  // kept, not spent
      { id: "g4", name: "A boat", target: 9000, targetDate: "2027-09-16", saved: 9000, monthly: 0, inflates: true },         // already covered
      { id: "g5", name: "Someday", target: 9000, targetDate: "", saved: 0, monthly: 0, inflates: true },                    // no date
      { id: "g6", name: "Far away", target: 9000, targetDate: "2090-01-01", saved: 0, monthly: 0, inflates: true },         // after the plan ends
      { id: "g7", name: "The cushion", target: 9000, targetDate: "2030-01-01", saved: 0, monthly: 0, inflates: true, isEmergencyFund: true },
    ];
    const off = retirementPlan(); off.goals = goals;
    assert.equal(JSON.stringify(buildInputs(off, { today: TODAY }).inputs), JSON.stringify(baseInputs()), "off: no events");
    const on = retirementPlan(); on.goals = goals; on.retirement.countGoals = true;
    const e = buildInputs(on, { today: TODAY }).inputs.events.filter((x) => x.goal);
    assert.deepEqual(e.map((x) => [x.goal, x.year]), [["g1", 2029], ["g2", 2031]]);
    near(e[0].amount, 30000 - 5000 - 36 * 100, 0.01); near(e[1].amount, 20000 / Math.pow(1.03, 5), 0.01);
    assert.equal(HP.datedGoals(on, { nowYear: 2026, endYear: 2065 }), 3, "a car, a wedding and a boat have a date inside the plan");
    // a goal with no mark grows with prices, as the Goals page reads it (`inflates !== false`): only `false` is the dollars of its date
    const ev = (inflates) => HP.goalEvents({ goals: [{ id: "g", name: "A deck", target: 50000, targetDate: "2031-06-01", saved: 0, monthly: 0, ...(inflates === undefined ? {} : { inflates }) }] }, { nowYear: 2026, endYear: 2065, today: TODAY, inflation: 0.03 })[0].amount;
    near(ev(undefined), 50000, 0.01); near(ev(true), 50000, 0.01); near(ev(false), 50000 / Math.pow(1.03, 5), 0.01);
    assert.ok(project(buildInputs(on, { today: TODAY }).inputs).endBalance < project(baseInputs()).endBalance);
  });

  test("10. removing the only one gives the base answer back, and the field goes", () => {
    const plan = retirementPlan(), was = JSON.stringify(plan), answer = JSON.stringify(compute(plan, { today: TODAY }));
    const rec = HP.saveHappening(plan, { id: HP.nextId(plan), kind: "out", name: " A new roof ", year: 2035, amount: 40000, share: 0.3, monthly: 9 });
    assert.deepEqual(rec, { id: "h1", kind: "out", year: 2035, name: "A new roof", amount: 40000 }, "only the fields its kind uses");
    assert.notEqual(JSON.stringify(compute(plan, { today: TODAY })), answer);
    assert.equal(HP.nextId(plan), "h2");
    HP.saveHappening(plan, { ...rec, amount: 50000 });
    assert.deepEqual(plan.retirement.happenings.map((x) => [x.id, x.amount]), [["h1", 50000]], "saved again by its id: replaced");
    HP.removeHappening(plan, "h1");
    assert.equal(JSON.stringify(plan), was); assert.equal(JSON.stringify(compute(plan, { today: TODAY })), answer);
  });

  test("11. what cannot be counted is refused in words, and a line already saved that cannot be counted is left out and said", () => {
    const no = (h) => HP.check(h, HAP_ENV);
    assert.deepEqual(no({ kind: "out", year: 2066, amount: 100 }), { field: "year", words: "The plan ends in 2065. Pick a year from 2026 to 2065, when the plan ends." });
    assert.deepEqual(no({ kind: "out", year: 2025, amount: 100 }), { field: "year", words: "2025 has passed. Pick a year from 2026 to 2065, when the plan ends." });
    assert.deepEqual(no({ kind: "out", year: null, amount: 100 }), { field: "year", words: "Type a year from 2026 to 2065, when the plan ends." });
    assert.deepEqual(no({ kind: "out", year: 2030, amount: -5 }), { field: "amount", words: "Type how much, more than $0." });
    assert.deepEqual(no({ kind: "in", year: 2030, amount: 2e9 }), { field: "amount", words: "That is more than this plan can hold: check for an extra digit." });
    assert.deepEqual(no({ kind: "spend", year: 2040, untilYear: 2039, monthly: 100 }), { field: "untilYear", words: "The last year cannot be before the first (2040)." });
    assert.deepEqual(no({ kind: "spend", year: 2040, untilYear: 2070, monthly: 100 }), { field: "untilYear", words: "The plan ends in 2065. Pick a last year up to then." });
    assert.deepEqual(no({ kind: "spend", year: 2040, monthly: 0 }), { field: "monthly", words: "Type how much a month, more than $0." });
    assert.deepEqual(no({ kind: "less", personId: "sam", year: 2030, untilYear: 2031, share: 1.2 }), { field: "share", words: "Use a number from 0% to 100%." });
    assert.deepEqual(no({ kind: "less", personId: "sam", year: 2030, untilYear: 2033, share: 0 }), { field: "untilYear", words: "Sam stops work in 2033 in this plan. Pick years before that, or change the age on the People page." });
    assert.deepEqual(no({ kind: "less", personId: "nobody", year: 2030, untilYear: 2031, share: 0 }), { field: "personId", words: "Pick who this is about." });
    assert.deepEqual(no({ kind: "after", personId: "lee", year: 2035, untilYear: 2040, monthly: 1000 }), { field: "year", words: "Lee is still at work until 2037 in this plan. Pick a year from 2037 on, or change the age on the People page." });
    assert.deepEqual(no({ kind: "after", personId: "sam", year: 2035, monthly: 1000 }), { field: "untilYear", words: "Type the last year." });
    assert.deepEqual(no({ kind: "after", personId: "sam", year: 2035, untilYear: 2036, monthly: 0 }), { field: "monthly", words: "Type the pay a month, more than $0." });
    assert.deepEqual(no({ kind: "home", year: 2035 }), { field: "rentMonthly", words: "Say what the next place costs: a price to buy above, or a rent a month here (0 if none)." });
    assert.equal(no({ kind: "home", year: 2035, buyFor: 0, rentMonthly: 0 }), null, "a rent of $0 typed is an answer: no housing cost after the sale");
    assert.deepEqual(HP.clean({ id: "h1", kind: "home", year: 2035, buyFor: null, rentMonthly: 0 }), { id: "h1", kind: "home", year: 2035, buyFor: 0, rentMonthly: 0 }, "the $0 is kept, so the line can be counted");
    assert.deepEqual(HP.clean({ id: "h1", kind: "home", year: 2035, buyFor: 250000, rentMonthly: 0 }), { id: "h1", kind: "home", year: 2035, buyFor: 250000 });
    assert.deepEqual(no({ kind: "home", year: 2035, buyFor: 1, sellCosts: 0.9 }), { field: "sellCosts", words: "Use a number from 0% to 50%." });
    assert.deepEqual(HP.check({ kind: "home", year: 2035, buyFor: 1 }, { ...HAP_ENV, hasHome: false }), { field: "year", words: "The plan has no home to sell. Add it under What you own first." });
    for (const ok of [{ kind: "out", year: 2026, amount: 1 }, { kind: "in", year: 2065, amount: 1 }, { kind: "spend", year: 2040, monthly: -100 }, { kind: "less", personId: "sam", year: 2030, untilYear: 2032, share: 0.5 }, { kind: "after", personId: "sam", year: 2033, untilYear: 2033, monthly: 1 }, { kind: "home", year: 2030, rentMonthly: 900 }]) assert.equal(no(ok), null, JSON.stringify(ok));
    // saved, then the plan moved under it (a year that has passed): left out of the sum, and the page is told why
    const plan = hapPlan([{ id: "h1", kind: "out", year: 2020, amount: 5000 }, { id: "h2", kind: "nonsense", year: 2030 }, null, "x"]);
    const b = buildInputs(plan, { today: TODAY });
    assert.equal(JSON.stringify(b.inputs), JSON.stringify(baseInputs()), "nothing of it is counted");
    assert.deepEqual(b.happenings, { used: 0, skipped: 1, goals: 0 });
    const fx = HP.effects(plan, hapBuild, { today: TODAY });
    assert.deepEqual(fx.items.map((x) => x.skipped?.words), ["2020 has passed. Pick a year from 2026 to 2065, when the plan ends."]);
  });

  test("12. the chance the money lasts moves with a $500,000 cost (Monte Carlo starts from buildInputs)", async () => {
    const { compute: mc } = await import("../monte-carlo/compute.js");
    const before = mc(retirementPlan(), { today: TODAY, paths: 300 }), after = mc(hapPlan([{ id: "h1", kind: "out", year: 2034, amount: 500000 }]), { today: TODAY, paths: 300 });
    assert.equal(before.ready, true); assert.ok(after.successRate < before.successRate, `${after.successRate} < ${before.successRate}`);
  });

  test("each line's own effect: all of them against all but that one, in the answer's own words", () => {
    const plan = hapPlan([{ id: "h1", kind: "in", name: "An inheritance", year: 2035, amount: 100000 }, { id: "h2", kind: "out", name: "A new roof", year: 2038, amount: 40000 }], {});
    const fx = HP.effects(plan, hapBuild, { today: TODAY });
    const all = HP.outcome(buildInputs(plan, { today: TODAY }).inputs);
    assert.deepEqual(fx.answer, all); assert.deepEqual(fx.without, HP.outcome(baseInputs()), "with none of them: the plan's answer before any was set");
    const only = (list) => HP.outcome(buildInputs(hapPlan(list), { today: TODAY }).inputs);
    assert.deepEqual(fx.items[0].without, only([plan.retirement.happenings[1]]), "the inheritance's effect is measured with the roof still in");
    assert.deepEqual(fx.items[1].without, only([plan.retirement.happenings[0]]));
    assert.ok(fx.items[0].with.endReal > fx.items[0].without.endReal); assert.ok(fx.items[1].with.endReal < fx.items[1].without.endReal);
    // two lines sharing an id (a hand-edited file): each line's "without" takes out that line only
    const twin = hapPlan([{ id: "a", kind: "in", year: 2035, amount: 100000 }, { id: "a", kind: "out", year: 2038, amount: 40000 }], {});
    const tw = HP.effects(twin, hapBuild, { today: TODAY });
    assert.deepEqual(tw.items[0].without, only([twin.retirement.happenings[1]])); assert.deepEqual(tw.items[1].without, only([twin.retirement.happenings[0]]));
    // the words, one for each case
    const o = (lasts, x) => (lasts ? { lasts: true, age: null, endAge: 95, endReal: x } : { lasts: false, age: x, endAge: 95, endReal: 0 });
    assert.equal(HP.effectSay(o(false, 93), o(false, 88)), "runs out at 93 (at 88 without it)");
    assert.equal(HP.effectSay(o(false, 88), o(false, 88)), "runs out at 88 either way");
    assert.equal(HP.effectSay(o(true, 5000), o(false, 88)), "lasts to the end (runs out at 88 without it)");
    assert.equal(HP.effectSay(o(false, 86), o(true, 5000)), "runs out at 86 (lasts to the end without it)");
    assert.equal(HP.effectSay(o(true, 140400), o(true, 100000)), "about $40,000 more left at 95");
    assert.equal(HP.effectSay(o(true, 100000), o(true, 103200)), "about $3,200 less left at 95");
    assert.equal(HP.effectSay(o(true, 100000), o(true, 100040)), "about the same left at 95");
    assert.equal(HP.effectSay(null, o(true, 1)), "");
  });

  test("the line for each kind, written out", () => {
    const people = [{ id: "a", name: "Me", birthYear: 1980, retireAge: 65 }, { id: "b", name: "Bo", birthYear: 1982, retireAge: 65 }];
    const say = (h, sale = null) => HP.lineWords(h, { people, sale });
    const sale = (net, hadMortgage = true) => ({ net, hadMortgage });
    assert.equal(say({ kind: "home", year: 2041, buyFor: 250000 }, sale(212300)), "Sell the home in 2041 and buy one for $250,000: about $212,000 into savings after the mortgage and costs");
    assert.equal(say({ kind: "home", year: 2041, buyFor: 0, rentMonthly: 1800 }, sale(412000, false)), "Sell the home in 2041 and rent for $1,800 a month: about $412,000 into savings after selling costs");
    assert.equal(say({ kind: "home", year: 2041, buyFor: 900000 }, sale(-88400)), "Sell the home in 2041 and buy one for $900,000: about $88,000 out of savings on top of what the sale brings");
    assert.equal(say({ kind: "home", year: 2041, buyFor: 250000 }), "Sell the home in 2041 and buy one for $250,000", "before the sum is worked out");
    assert.equal(say({ kind: "home", year: 2041, buyFor: 0, rentMonthly: 0 }, sale(412000, false)), "Sell the home in 2041 with no housing cost after: about $412,000 into savings after selling costs");
    assert.equal(say({ kind: "less", personId: "b", year: 2030, untilYear: 2034, share: 0.5 }), "Bo works half-time 2030 to 2034");
    assert.equal(say({ kind: "less", personId: "b", year: 2030, untilYear: 2034, share: 0 }), "Bo takes a break from work 2030 to 2034");
    assert.equal(say({ kind: "less", personId: "a", year: 2030, untilYear: 2030, share: 0, fromSavings: 12000 }), "You take a break from work in 2030, with $12,000 a year taken from savings");
    assert.equal(say({ kind: "less", personId: "b", year: 2030, untilYear: 2030, share: 0.6 }), "Bo works for 60% of the usual pay in 2030");
    assert.equal(say({ kind: "less", personId: "a", year: 2030, untilYear: 2031, share: 0.5 }), "You work half-time 2030 to 2031");
    assert.equal(say({ kind: "after", personId: "b", year: 2047, untilYear: 2050, monthly: 1500 }), "Bo works after retiring 2047 to 2050: $1,500 a month");
    assert.equal(say({ kind: "after", personId: "a", year: 2045, untilYear: 2045, monthly: 800 }), "You work after retiring in 2045: $800 a month");
    assert.equal(say({ kind: "in", name: "An inheritance", year: 2035, amount: 100000 }), "An inheritance in 2035: $100,000 into savings");
    assert.equal(say({ kind: "in", year: 2035, amount: 100000 }), "Money coming in in 2035: $100,000 into savings");
    assert.equal(say({ kind: "out", name: "A new roof", year: 2035, amount: 40000 }), "A new roof in 2035: $40,000 out of savings");
    assert.equal(say({ kind: "out", year: 2035, amount: 40000 }), "A big cost in 2035: $40,000 out of savings");
    assert.equal(say({ kind: "spend", year: 2040, monthly: 500 }), "Spending goes up $500 a month from 2040 on");
    assert.equal(say({ kind: "spend", year: 2040, untilYear: 2049, monthly: -300 }), "Spending goes down $300 a month 2040 to 2049");
    assert.equal(say({ kind: "spend", year: 2040, untilYear: 2040, monthly: -300 }), "Spending goes down $300 a month in 2040");
  });

  test("the notes under a line and the row of How this is worked out, written out", () => {
    const people = [{ id: "a", name: "Me", birthYear: 1980, retireAge: 65 }, { id: "b", name: "Bo", birthYear: 1982, retireAge: 65 }];
    const notes = (item, strategy = "fixed-real") => HP.noteWords(item, { strategy, people });
    assert.deepEqual(notes({ h: { kind: "spend", year: 2040, monthly: 100 } }), []);
    assert.deepEqual(notes({ h: { kind: "spend", year: 2040, monthly: 100 } }, "percent"), ["This is not used with your way of taking money out (How much to take out)."]);
    assert.deepEqual(notes({ h: { kind: "spend", year: 2040, monthly: 100 } }, "vpw"), ["This is not used with your way of taking money out (How much to take out)."]);
    assert.deepEqual(notes({ h: { kind: "spend", year: 2040, monthly: 100 } }, "guardrails"), []);
    const sale = { tax: 11934.6, noBasis: false, oldCosts: 9000, newCosts: 5103, buyFor: 250000 };
    assert.deepEqual(notes({ h: { kind: "home" }, sale }), ["Your gain is over the tax-free amount; a tax preparer can say exactly. About $12,000 of tax is taken off here.", "Running a home: about $9,000 a year now, about $5,100 a year after."]);
    assert.deepEqual(notes({ h: { kind: "home" }, sale: { tax: 0, noBasis: true, oldCosts: 9000, newCosts: 21600, buyFor: 0, rentMonthly: 1800 } }), ["What you paid for the home is not on file, so no tax on the gain is counted (Your home).", "Running a home: about $9,000 a year now, $22,000 of rent a year after."]);
    assert.deepEqual(notes({ h: { kind: "home" }, sale: { tax: 0, noBasis: false, oldCosts: 9000, newCosts: 5103, buyFor: 250000 } }, "percent"), ["Running a home: about $9,000 a year now, about $5,100 a year after; that change is not used with your way of taking money out (How much to take out)."]);
    assert.deepEqual(notes({ h: { kind: "home" }, sale: { tax: 0, noBasis: false, oldCosts: 9000, newCosts: 0, buyFor: 0, rentMonthly: 0 } }), ["Running a home: about $9,000 a year now, nothing after."]);
    // a big cost in a working year: the plan holds no pay there, so it is said; and said plainly when that alone empties the savings
    const o = (lasts, x) => (lasts ? { lasts: true, age: null, endAge: 95, endReal: x } : { lasts: false, age: x, endAge: 95, endReal: 0 });
    const cost = (year, w, wo) => HP.noteWords({ h: { kind: "out", year, amount: 5000 }, with: w, without: wo }, { people, retireYear: 2045 });
    assert.deepEqual(cost(2030, o(true, 90000), o(true, 99000)), ["This is before retirement, where the plan counts your savings and not your pay: all of it comes out of savings here. If pay will cover part of it, type only the part that comes out of savings."]);
    assert.deepEqual(cost(2030, o(false, 50), o(false, 88)), ["The plan counts your savings in 2030, not your pay, and the savings alone do not cover this: that is why it says the money runs out then. If pay will cover part of it, type only the part that comes out of savings."]);
    assert.deepEqual(cost(2030, o(false, 50), o(true, 1000)).length, 1); assert.match(cost(2030, o(false, 50), o(true, 1000))[0], /^The plan counts your savings in 2030, not your pay/);
    assert.match(cost(2030, o(false, 88), o(false, 90))[0], /^This is before retirement/, "it runs out, but in retirement: the plain note");
    assert.deepEqual(cost(2045, o(true, 1), o(true, 2)), [], "from the year retirement starts the plan counts what comes in");
    assert.deepEqual(notes({ h: { kind: "out", year: 2030, amount: 5000 } }), [], "no retirement year handed in: nothing claimed");
    assert.deepEqual(HP.noteWords({ h: { kind: "in", year: 2030, amount: 5000 } }, { people, retireYear: 2045 }), []);
    assert.deepEqual(notes({ h: { kind: "less", personId: "b", year: 2030, untilYear: 2031, share: 0 }, moved: 0 }), ["The plan holds no saving of Bo's for those years, so this changes nothing yet (What you save for retirement)."]);
    assert.deepEqual(notes({ h: { kind: "less", personId: "a", year: 2030, untilYear: 2031, share: 0, fromSavings: 5000 }, moved: 0 }), ["The plan holds no saving of yours for those years, so only the money taken from savings counts."]);
    assert.deepEqual(notes({ h: { kind: "less", personId: "b", year: 2030, untilYear: 2031, share: 0 }, moved: 2 }), []);
    // how: only what applies to what is set
    assert.deepEqual(HP.howWords({ items: [] }), []);
    const how = HP.howWords({ items: [{ h: { kind: "less" } }, { h: { kind: "out" } }, { h: { kind: "home" }, skipped: { words: "x" } }], goals: { list: [{ name: "A car", amount: 21400, year: 2029 }] }, floored: true });
    assert.equal(how.length, 4);
    assert.match(how[0], /^Working less: the plan counts what you save in working years, not your pay or your bills/);
    assert.match(how[1], /^Money in or out once is in today's dollars and rises with prices until its year\./);
    assert.match(how[1], /Before retirement the plan counts what you save, not your pay or your bills, so a cost in a working year comes out of savings in full, as if no pay helped with it\.$/);
    assert.equal(how[2], "Goals with a date: A car, $21,000 in 2029. Each is what the goal costs less what you set aside for it outside your accounts and what its own monthly saving adds by then; that monthly saving is taken as money that is not also in your retirement saving. A goal due while you still work comes out of savings in full: the plan does not count pay.");
    assert.equal(how[3], "A cut here is larger than the spending it comes off, so spending is taken to $0 in those years.");
    assert.match(HP.howWords({ items: [{ h: { kind: "home" } }] })[0], /taxed at 15% \(a simplification\)/);
    assert.match(HP.howWords({ items: [{ h: { kind: "after" } }] })[0], /^Work after retiring is counted as taxable income in those years/);
    assert.match(HP.howWords({ items: [{ h: { kind: "spend" } }] })[0], /^A change in spending counts from the year retirement starts/);
  });

  test("a mortgage ended by the sale is said so under Spending in retirement", async () => {
    const { spendingLoanWords } = await import("./compute.js");
    const I = { retireYear: 2033, loans: [{ accountId: "m", name: "Mortgage", monthly: 1500, escrow: 0, inBase: 18000, yearly: 18000, untilYear: 2040, soldHome: 2041 }] };
    assert.deepEqual(spendingLoanWords(I), ["It includes Mortgage's $1,500 a month, which stops when the home is sold in 2041 (it does not rise with prices)."]);
  });
});

// ---- the page: one quiet row, the forms behind its chips, the green line that names the new answer --------------------------
const hapAdd = (root, label) => partOf(root, "happenings").all().find((e) => e.tagName === "BUTTON" && e.textContent === label);
const hapSubmit = (root, values) => {
  const form = partOf(root, "happenings").querySelector("form");
  for (const [k, v] of Object.entries(values)) form.querySelector(`[name="${k}"]`).value = String(v);
  form.reset = () => {};
  form.dispatch("submit");
};
test("things that will happen: one row on the first view, nothing else new; the part holds the words, six ways to add, and the goals choice", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const r = await sfDraw(familyPlan(SF));
  const part = partOf(r.root, "happenings");
  assert.equal(part.open, false); assert.equal(part.dataset.kind, "own");
  assert.equal(part.querySelector(".fold-title").textContent, "Things that will happen"); assert.equal(part.querySelector(".fold-status").textContent, "none yet");
  const first = await firstViewOf(r.root);
  for (const w of ["Add one:", "Sell or move to a smaller home", "Goals with a date", "Leave them out"]) assert.ok(!first.includes(w), `${w} waits for a tap`);
  inOrder(part.textContent, ["A home you will sell, some years of working less, money you expect once: add it here and the answer above counts it. Everything is in today's dollars.",
    "Add one:", "Sell or move to a smaller home", "Work less or take a break", "Work after you retire", "Money coming in once", "A big cost once", "Spending changes for some years",
    "Goals with a date", "Leave them out", "Take them from savings when due · 3 goals"]);
  assert.equal(part.querySelectorAll("form").length, 0, "no form until a chip is tapped");
  assert.equal(part.querySelectorAll("details").length, 0, "no part inside the part");
  // each chip opens its form, at most five boxes before More details (optional); a second tap shuts it
  const shown = (form) => form.all().filter((e) => ["INPUT", "SELECT"].includes(e.tagName) && !e.closest(".form-more")).length;
  for (const [label, n] of [["Sell or move to a smaller home", 3], ["Work less or take a break", 3], ["Work after you retire", 4], ["Money coming in once", 3], ["A big cost once", 3], ["Spending changes for some years", 4]]) {
    hapAdd(r.root, label).click();
    const form = part.querySelector("form");
    assert.ok(form, label); assert.equal(shown(form), n, `${label}: boxes shown`); assert.ok(n <= 5);
    assert.equal(part.querySelectorAll("form").length, 1, "one form at a time");
    hapAdd(r.root, label).click();
    assert.equal(part.querySelectorAll("form").length, 0, `${label}: shut again`);
  }
  hapAdd(r.root, "Work less or take a break").click();
  inOrder(part.textContent, ["Who", "From year", "Until year", "Pay you keep while you do", "None (a break)", "Half", "Type my own", "More details (optional)", "Taken from savings each year of a break"]);
  assert.equal(r.saved.length, 0, "opening and shutting saves nothing");
});

test("things that will happen: adding one saves it, the green line names the new answer, the part stays open and says '1 set by you'", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const route = { rest: [], query: {} };
  const r = await sfDraw(familyPlan(SF), { route });
  hapAdd(r.root, "Money coming in once").click();
  hapSubmit(r.root, { name: "An inheritance", year: 2035, amount: 100000 });
  assert.equal(r.saved.length, 1);
  assert.deepEqual(r.saved[0].retirement.happenings, [{ id: "h1", kind: "in", year: 2035, name: "An inheritance", amount: 100000 }]);
  const after = await sfDraw(r.saved[0], { route });
  const part = partOf(after.root, "happenings");
  assert.equal(part.open, true, "the part just saved stays open"); assert.equal(part.querySelector(".fold-status").textContent, "1 set by you");
  assert.match(part.querySelector(".notice").textContent, /^Added: An inheritance in 2035: \$100,000 into savings\. Your retirement answer: lasts to the end, with about \$[\d,]+ more left at 95 \(today's dollars\)\.Undo$/, "an add carries the kit's Undo (j3-10)");
  for (const id of ["numbers", "how", "settings"]) assert.equal(partOf(after.root, id).open, false, `${id} stays shut`);
  inOrder(part.textContent, ["The answer above counts these. Each line says what it alone does, in today's dollars.", "An inheritance in 2035: $100,000 into savings", "more left at 95.", "Edit", "Remove", "Add one:"]);
  assert.match(partOf(after.root, "how").textContent, /Things that will happenAn inheritance in 2035: \$100,000 into savings\. Money in or out once is in today's dollars/);
  // a later arrival: shut again, the row says what is set
  const later = await sfDraw(r.saved[0], { route: { rest: [], query: {} } });
  assert.equal(partOf(later.root, "happenings").open, false); assert.equal(partOf(later.root, "happenings").querySelector(".fold-status").textContent, "1 set by you");
  // Edit opens the same form with what was saved; Save replaces the line
  const edit = partOf(later.root, "happenings").all().find((e) => e.tagName === "BUTTON" && e.textContent === "Edit"); edit.click();
  const form = partOf(later.root, "happenings").querySelector("form");
  assert.equal(form.querySelector('[name="name"]').value, "An inheritance"); assert.equal(String(form.querySelector('[name="year"]').value), "2035");
  hapSubmit(later.root, { amount: 150000 });
  assert.deepEqual(later.saved[0].retirement.happenings, [{ id: "h1", kind: "in", year: 2035, name: "An inheritance", amount: 150000 }]);
  assert.match(partOf((await sfDraw(later.saved[0], { route })).root, "happenings").querySelector(".notice").textContent, /^Saved: An inheritance in 2035: \$150,000 into savings\. Your retirement answer: /);
  // Remove takes it out, says so with the answer, and the field goes
  const r2 = await sfDraw(r.saved[0], { route });
  partOf(r2.root, "happenings").all().find((e) => e.tagName === "BUTTON" && e.textContent === "Remove").click();
  assert.equal(r2.saved[0].retirement.happenings, undefined);
  const gone = partOf((await sfDraw(r2.saved[0], { route })).root, "happenings");
  assert.match(gone.querySelector(".notice").textContent, /^Removed: An inheritance in 2035: \$100,000 into savings\. Your retirement answer: lasts to the end, with about \$[\d,]+ less left at 95 \(today's dollars\)\.Undo$/);
  assert.equal(gone.open, true); assert.equal(gone.querySelector(".fold-status").textContent, "none yet");
  // a slip can be taken back: the green line holds Undo (outlined), which puts the very same line back and says so
  const undo = gone.querySelector(".notice").all().find((e) => e.tagName === "BUTTON" && e.textContent === "Undo");
  assert.ok(undo, "Undo in the green line"); assert.match(undo.className, /secondary/, "outlined");
});

test("things that will happen: Undo after Remove puts the same line back in its place; the hero keeps its shape after a save here", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const route = { rest: [], query: {} };
  const plan = familyPlan(SF);
  plan.retirement.happenings = [{ id: "h1", kind: "in", year: 2035, name: "An inheritance", amount: 100000 }, { id: "h2", kind: "out", year: 2050, name: "A new roof", amount: 40000 }];
  // the store of this walk keeps the plan it holds, as the app's does (the kit's Undo reads what is there now)
  const { FakeElement } = await import("../../../qa/fixtures/fake-dom.mjs");
  const ui = await import("../../../core/ui/dom.js"), fmt = await import("../../../core/format.js");
  const { migrate } = await import("../../../core/schema/migrate.js");
  const { compute: nba } = await import("../../overview/next-best-action/compute.js");
  const { render } = await import("./view.js");
  let now = migrate(structuredClone(plan));
  const first = structuredClone(now.retirement.happenings);
  const store = { get: () => now, update: (fn) => { const d = structuredClone(now); fn(d); now = d; } };
  const draw = async () => {
    const root = new FakeElement("main"), p = now;
    render(root, { ui, fmt: { ...fmt, today: () => SF }, plan: p, route, store, computeOf: (key, params = {}) => (key === "overview/next-best-action" ? nba(p, { today: SF, ...params }) : null), computeRemote: async () => null });
    for (let i = 0; i < 200; i++) { if (!root.all().some((e) => e.getAttribute("aria-busy") === "true" && e.closest(".hero"))) break; await sleepSF(50); }
    return { root };
  };
  const r = await draw();
  partOf(r.root, "happenings").all().filter((e) => e.tagName === "BUTTON" && e.textContent === "Remove")[0].click();
  assert.deepEqual(now.retirement.happenings.map((x) => x.id), ["h2"]);
  const gone = await draw();
  // (F4) the answer moved, and the green line in the part says so: the hero grows no "before your change" paragraph over the answer
  assert.equal(gone.root.querySelector(".lv-before"), null); assert.doesNotMatch(gone.root.querySelector(".hero").textContent, /[Bb]efore your change/);
  assert.match(partOf(gone.root, "happenings").querySelector(".notice").textContent, /^Removed: An inheritance in 2035: \$100,000 into savings\. Your retirement answer: /);
  partOf(gone.root, "happenings").querySelector(".notice").all().find((e) => e.tagName === "BUTTON" && e.textContent === "Undo").click();
  assert.deepEqual(now.retirement.happenings, first, "the same record, first again");
  const back = await draw();
  const part = partOf(back.root, "happenings");
  assert.equal(part.open, true);
  assert.match(part.querySelector(".notice").textContent, /^Put back: An inheritance in 2035: \$100,000 into savings\. Your retirement answer: lasts to the end, with about \$[\d,]+ more left at 95 \(today's dollars\)\.$/);
  assert.equal(part.querySelector(".notice").all().some((e) => e.tagName === "BUTTON"), false, "an Undo works once");
  assert.equal(back.root.querySelector(".lv-before"), null);
  // (F7) the green line of the last save goes when the person opens another form, and when a save is refused
  hapAdd(back.root, "Spending changes for some years").click();
  assert.equal(part.querySelector(".notice.ok") ?? null, null, "no old success above a new form");
});

test("things that will happen: a year after the plan ends is refused and nothing is saved; working half-time saves the share picked on the chips", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const r = await sfDraw(familyPlan(SF));
  hapAdd(r.root, "A big cost once").click();
  hapSubmit(r.root, { name: "A new roof", year: 2099, amount: 40000 });
  assert.equal(r.saved.length, 0, "2099 is after the plan ends");
  hapAdd(r.root, "A big cost once").click(); hapAdd(r.root, "Work less or take a break").click();
  partOf(r.root, "happenings").all().find((e) => e.tagName === "BUTTON" && e.textContent === "Half").click();
  assert.equal(partOf(r.root, "happenings").all().find((e) => e.tagName === "BUTTON" && e.textContent === "Half").getAttribute("aria-pressed"), "true");
  assert.equal(r.saved.length, 0, "a chip inside the form saves nothing by itself");
  hapSubmit(r.root, { personId: "p-bo", year: 2030, untilYear: 2032 });
  assert.deepEqual(r.saved[0].retirement.happenings, [{ id: "h1", kind: "less", year: 2030, personId: "p-bo", untilYear: 2032, share: 0.5 }]);
  const after = partOf((await sfDraw(r.saved[0])).root, "happenings");
  inOrder(after.textContent, ["Added: Bo works half-time 2030 to 2032.", "Bo works half-time 2030 to 2032", "less left at 95."]);
  // spending that goes down is saved as a minus; the home's form asks for a price or a rent
  const s = await sfDraw(familyPlan(SF));
  hapAdd(s.root, "Spending changes for some years").click();
  hapSubmit(s.root, { year: 2060, untilYear: 2064, direction: "down", amount: 400 });
  assert.deepEqual(s.saved[0].retirement.happenings, [{ id: "h1", kind: "spend", year: 2060, untilYear: 2064, monthly: -400 }]);
  const hm = await sfDraw(familyPlan(SF));
  hapAdd(hm.root, "Sell or move to a smaller home").click();
  hapSubmit(hm.root, { year: 2045 });
  assert.equal(hm.saved.length, 0, "neither a price nor a rent");
  // the help says what to do with a blank price, and a rent of 0 is taken (moving in with family: no housing cost after)
  inOrder(partOf(hm.root, "happenings").querySelector("form").textContent, ["Buy the next home for", "Leave blank if you will rent, then fill in the rent below", "Or rent, a month", "0 if the next place will cost you nothing"]);
  const free = await sfDraw(familyPlan(SF));
  hapAdd(free.root, "Sell or move to a smaller home").click();
  hapSubmit(free.root, { year: 2045, rentMonthly: 0 });
  assert.deepEqual(free.saved[0].retirement.happenings, [{ id: "h1", kind: "home", year: 2045, buyFor: 0, rentMonthly: 0 }]);
  inOrder(partOf((await sfDraw(free.saved[0])).root, "happenings").textContent, ["Sell the home in 2045 with no housing cost after: about $", "into savings after the mortgage and costs", "Running a home: about $", "a year now, nothing after."]);
  hapSubmit(hm.root, { year: 2045, buyFor: 250000 });
  assert.deepEqual(hm.saved[0].retirement.happenings, [{ id: "h1", kind: "home", year: 2045, buyFor: 250000 }]);
  const sold = partOf((await sfDraw(hm.saved[0])).root, "happenings");
  inOrder(sold.textContent, ["Sell the home in 2045 and buy one for $250,000: about $", "into savings after the mortgage and costs", "more left at 95.", "What you paid for the home is not on file, so no tax on the gain is counted (Your home).", "Running a home: about $"]);
  assert.ok(!sold.all().some((e) => e.tagName === "BUTTON" && e.textContent === "Sell or move to a smaller home"), "one home to sell: the chip goes once it is set");
});

test("things that will happen: goals with a date are left out until asked; the choice saves on a tap and says the answer; a line that cannot be counted opens the part", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const route = { rest: [], query: {} };
  const r = await sfDraw(familyPlan(SF), { route });
  const chip = (root, text) => partOf(root, "happenings").all().find((e) => e.tagName === "BUTTON" && e.textContent.startsWith(text));
  assert.equal(chip(r.root, "Leave them out").getAttribute("aria-pressed"), "true");
  chip(r.root, "Take them from savings when due").click();
  assert.equal(r.saved[0].retirement.countGoals, true);
  const on = await sfDraw(r.saved[0], { route });
  const part = partOf(on.root, "happenings");
  assert.equal(part.open, true); assert.equal(part.querySelector(".fold-status").textContent, "goals counted");
  assert.match(part.querySelector(".notice").textContent, /^Saved\. Goals with a date now come out of savings when due\. Your retirement answer: lasts to the end, with about \$[\d,]+ less left at 95 \(today's dollars\)\.Undo$/);
  inOrder(part.textContent, ["Counted: Replace Bo's car, $", "Cy's college, $", "Japan trip, $", "less left at 95."]);
  assert.ok(!/Emergency fund/.test(part.textContent), "the emergency fund is kept, not spent");
  chip(on.root, "Leave them out").click();
  assert.equal(on.saved[0].retirement.countGoals, undefined, "off is the field gone");
  // a line whose year has passed: not counted, said in the row, and the part opens to show it ("1 to fix")
  const stale = familyPlan(SF); stale.retirement.happenings = [{ id: "h1", kind: "out", name: "A new roof", year: 2024, amount: 40000 }];
  const st = partOf((await sfDraw(stale)).root, "happenings");
  assert.equal(st.open, true); assert.equal(st.querySelector(".fold-status").textContent, "1 to fix");
  inOrder(st.textContent, ["A new roof in 2024: $40,000 out of savings", "not counted", "2024 has passed. Pick a year from 2026 to 2085, when the plan ends."]);
  // with nothing saved for retirement on file the row waits until there is an answer to change
  const { emptyPlan: blank } = await import("../../../core/schema/migrate.js");
  const { sam } = await import("../../../qa/fixtures/setup-personas.mjs");
  const young = sam(SF);
  const y = await sfDraw(young);
  if (/We don't know yet/.test(y.root.textContent)) assert.equal(y.root.all().find((e) => e.dataset?.part === "happenings"), undefined);
  assert.ok(blank);
});

// ---- five rows that open, also after a change (2026-11-13): "What changed" was a sixth row in the hero ----------------------
/** The rows a person could tap open before any tap: every <details> outside a shut one (a form's own "More details" apart). */
const inShut = (x) => { for (let p = x.parentNode; p; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open")) return true; return false; };
const rowsThatOpen = (root) => root.querySelectorAll("details").filter((x) => !/form-more/.test(x.className) && !inShut(x))
  .map((x) => x.querySelector(".fold-title")?.textContent ?? x.querySelector("summary").textContent);

test("first view: at most five rows that open for every invented household, also on coming back after a change (docs/OPTIONAL.md R1)", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  const { renterDebtPlan } = await import("../../../qa/fixtures/renter-debt-plan.mjs");
  for (const [who, plan] of [["family", familyPlan(SF)], ["retired couple", retiredCouplePlan()], ["renter", renterDebtPlan()]]) {
    const r = await sfDraw(plan);
    assert.ok(rowsThatOpen(r.root).length <= 5, `${who}: ${rowsThatOpen(r.root).join(" | ")}`);
    // a change made on another page, then back: the hero says the answer before and now and what was changed, as plain lines
    const p = structuredClone(plan);
    p.assumptions = { ...(p.assumptions ?? {}), inflation: 0.035 };
    if (p.retirement?.contributions?.[0]) p.retirement.contributions[0].amount = (Number(p.retirement.contributions[0].amount) || 0) + 300;
    const back = await sfDraw(p);
    const rows = rowsThatOpen(back.root);
    assert.ok(rows.length <= 5, `${who}, after a change: ${rows.join(" | ")}`);
    assert.ok(!rows.includes("What changed"), "no row of its own for what changed");
    assert.equal(back.root.querySelector(".hero").querySelectorAll("details").length, 0, "the answer's card holds no row that opens");
    if (who === "family") {
      assert.match(back.root.querySelector(".lv-before").textContent, /^If markets do as well as average, before your change: .+\. Now: .+\.$/);
      assert.match(back.root.querySelector(".hero").querySelector(".lv-what").textContent, /^You changed .+\.$/);
      assert.deepEqual(rows, ["What this answer rests on", "4 more numbers", "Things that will happen", "How this is worked out", "Retirement settings"]);
    }
  }
});

// ---- Spending as you age (gap design #4, 2026-11-13; the sums: tests/retirement-spending.test.mjs) ---------------------------
const chipIn = (el, text) => el.all().find((e) => e.tagName === "BUTTON" && /\bchip\b/.test(e.className) && e.textContent === text);
const easeRowOf = (root) => partOf(root, "settings").all().find((e) => e.dataset?.ease !== undefined) ?? null;

test("spending as you age: one sentence per case (easeWords, easeSaveWords)", async () => {
  const { easeWords, easeSaveWords } = await import("./compute.js");
  assert.equal(easeWords(null, { endYear: 2085, nowYear: 2026 }), "");
  assert.equal(easeWords({ rate: 0.01, fromYear: 2055, fromAge: 65 }, { endYear: 2085, nowYear: 2026 }), "Your spending eases 1% a year after 2055 (age 65), in today's dollars: about 26% lower by 2085. The yearly figures here are where it starts.");
  assert.equal(easeWords({ rate: 0.02, fromYear: 2026, fromAge: 72 }, { endYear: 2054, nowYear: 2026 }), "Your spending eases 2% a year from next year, in today's dollars: about 43% lower by 2054. The yearly figures here are where it starts.");
  assert.equal(easeWords({ rate: 0.015, fromYear: 2055, fromAge: 65 }, { endYear: 2085, nowYear: 2026, short: true }), "It eases 1.5% a year after 2055, in today's dollars (Retirement settings).");
  assert.equal(easeWords({ rate: 0.01, fromYear: 2026, fromAge: 72 }, { endYear: 2054, nowYear: 2026, short: true }), "It eases 1% a year from next year, in today's dollars (Retirement settings).");
  assert.equal(easeSaveWords({ rate: 0, age: null }, { rate: 0, age: null }), "");
  assert.equal(easeSaveWords({ rate: 0, age: null }, { rate: 0.01, age: null }), "spending eases 1% a year as you age");
  assert.equal(easeSaveWords({ rate: 0.01, age: null }, { rate: 0.02, age: 75 }), "spending eases 2% a year as you age, starting at age 75");
  assert.equal(easeSaveWords({ rate: 0.01, age: 75 }, { rate: 0, age: null }), "spending stays the same as you age");
  assert.equal(easeSaveWords({ rate: 0.01, age: null }, { rate: 0.01, age: 75 }), "spending eases from age 75");
  assert.equal(easeSaveWords({ rate: 0.01, age: 75 }, { rate: 0.01, age: null }), "spending eases from the start of retirement");
  assert.equal(easeSaveWords({ rate: 0.01, age: 75 }, { rate: 0.01, age: 75 }), "");
});

test("spending as you age: 'Stays the same' by default; a chip changes nothing until Save; the save names the new answer and the part stays open", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const route = { rest: [], query: {} };
  const r = await sfDraw(familyPlan(SF), { route });
  // by default: nothing new on the first view, and inside Retirement settings one row of chips with "Stays the same" on
  assert.ok(!(await firstViewOf(r.root)).includes("eases"));
  assert.equal(r.root.querySelector(".hero").all().some((e) => e.dataset?.ease !== undefined), false);
  const row = easeRowOf(r.root);
  assert.equal(row.hidden, false);
  assert.deepEqual(row.all().filter((e) => /\bchip\b/.test(e.className)).map((e) => [e.textContent, e.getAttribute("aria-pressed")]), [["Stays the same", "true"], ["1% less each year", "false"], ["2% less each year", "false"], ["Type my own", "false"]]);
  const form = partOf(r.root, "settings").querySelector("form");
  assert.equal(form.querySelector('[name="easeFromAge"]'), null, "the age is asked only once easing is chosen");
  const names = form.all().filter((e) => e.getAttribute("name")).map((e) => e.getAttribute("name"));
  assert.deepEqual(names.slice(0, 2), ["spendingMonthly", "healthIncluded"]);
  assert.ok(!row.closest("details.pj-more"), "under the spending box, not under More settings");
  // a tap: the chips change, the age box shows, the plan does not
  chipIn(row, "1% less each year").click();
  assert.equal(r.saved.length, 0, "nothing is saved by a tap");
  assert.equal(chipIn(easeRowOf(r.root), "1% less each year").getAttribute("aria-pressed"), "true");
  const age = form.querySelector('[name="easeFromAge"]');
  assert.ok(age, "one box more");
  assert.match(easeRowOf(r.root).textContent, /Start easing when Ana is.*leave blank to start when retirement starts \(age 65\)/);
  // an age outside the plan is refused at the box
  age.value = "120"; form.reset = () => {}; form.dispatch("submit");
  assert.equal(r.saved.length, 0);
  // nor one before retirement starts: easing cannot start then, so it is not saved and said as if it did (critic, P2)
  age.value = "50"; form.dispatch("submit");
  assert.equal(r.saved.length, 0, "an age before retirement is refused");
  age.value = ""; form.dispatch("submit");
  assert.equal(r.saved.length, 1);
  assert.equal(r.saved[0].retirement.spendingEase, 0.01);
  assert.equal("easeFromAge" in r.saved[0].retirement, false);
  const after = await sfDraw(r.saved[0], { route });
  const s2 = partOf(after.root, "settings");
  assert.equal(s2.open, true, "the part just saved stays open");
  assert.match(s2.querySelector(".notice").textContent, /^Retirement settings saved: spending eases 1% a year as you age\. Your retirement answer: lasts to the end, with about \$[\d,]+ more left at 95 \(today's dollars\)\.Undo$/);
  for (const id of ["numbers", "how", "happenings"]) assert.equal(partOf(after.root, id).open, false, `${id} stays shut`);
  // the answer says where spending starts and how far it eases; the list of what goes in says it too
  const first = await firstViewOf(after.root);
  inOrder(first, ["Your spending eases 1% a year after 2055 (age 65), in today's dollars: about 26% lower by 2085. The yearly figures here are where it starts.", "We plan until Ana is 95, Bo 97 (2085).", "What this answer rests on"]);
  assert.match(partOf(after.root, "how").textContent, /It eases 1% a year after 2055, in today's dollars \(Retirement settings\)\./);
  // on a new arrival: the same five rows that open, no more
  assert.deepEqual(rowsThatOpen((await sfDraw(r.saved[0])).root), ["What this answer rests on", "4 more numbers", "Things that will happen", "How this is worked out", "Retirement settings"]);
  assert.equal(chipIn(easeRowOf(after.root), "1% less each year").getAttribute("aria-pressed"), "true");
  // the age, then back to "Stays the same": both keys go
  const f2 = s2.querySelector("form");
  f2.querySelector('[name="easeFromAge"]').value = "75"; f2.reset = () => {}; f2.dispatch("submit");
  assert.equal(after.saved[0].retirement.easeFromAge, 75);
  const a3 = await sfDraw(after.saved[0], { route });
  assert.match(partOf(a3.root, "settings").querySelector(".notice").textContent, /^Retirement settings saved: spending eases from age 75\. Your retirement answer: /);
  assert.match(await firstViewOf(a3.root), /Your spending eases 1% a year after 2065 \(age 75\), in today's dollars: about 18% lower by 2085\./);
  chipIn(easeRowOf(a3.root), "Stays the same").click();
  const f3 = partOf(a3.root, "settings").querySelector("form");
  assert.equal(f3.querySelector('[name="easeFromAge"]'), null);
  f3.reset = () => {}; f3.dispatch("submit");
  assert.equal("spendingEase" in a3.saved[0].retirement, false);
  assert.equal("easeFromAge" in a3.saved[0].retirement, false);
  const a4 = await sfDraw(a3.saved[0], { route });
  assert.match(partOf(a4.root, "settings").querySelector(".notice").textContent, /^Retirement settings saved: spending stays the same as you age\. Your retirement answer: /);
  assert.ok(!(await firstViewOf(a4.root)).includes("eases"));
});

test("spending as you age: not offered while the plan takes a share of savings each year (the share sets the spending), and a saved figure is left alone", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  for (const strategy of ["percent", "vpw"]) {
    const p = familyPlan(SF); p.retirement = { ...p.retirement, strategy, spendingEase: 0.02 };
    const r = await sfDraw(p);
    const row = easeRowOf(r.root);
    assert.equal(row.hidden, true, strategy);
    assert.equal(row.style.display, "none");
    assert.ok(!(await firstViewOf(r.root)).includes("eases"), "the answer does not ease");
    const form = partOf(r.root, "settings").querySelector("form");
    form.reset = () => {}; form.dispatch("submit");
    assert.equal(r.saved[0].retirement.spendingEase, 0.02, "kept for the day the way changes back");
    // picking a way that spends the plan's figure shows the row at once
    form.querySelector('[name="strategy"]').value = "fixed-real"; form.dispatch("change");
    assert.equal(row.hidden, false);
  }
  const g = familyPlan(SF); g.retirement = { ...g.retirement, strategy: "guardrails" };
  assert.equal(easeRowOf((await sfDraw(g)).root).hidden, false, "trim after bad years spends the plan's figure: offered");
});

test("spending as you age: an age before retirement starts is refused with the age that is used; a stored one shows as that age (easeAgeCheck)", async () => {
  const { easeAgeCheck, easeOf } = await import("./compute.js");
  const at = { startAge: 65, maxAge: 94 };
  assert.equal(easeAgeCheck(65, at), null);
  assert.equal(easeAgeCheck(94, at), null);
  assert.equal(easeAgeCheck(50, at), "Easing starts when retirement does (age 65). Type 65 or later, or leave it blank.");
  assert.equal(easeAgeCheck(64, at), "Easing starts when retirement does (age 65). Type 65 or later, or leave it blank.");
  assert.equal(easeAgeCheck(95, at), "Type an age from 65 to 94, or leave it blank.");
  assert.equal(easeAgeCheck(70.5, at), "Type an age from 65 to 94, or leave it blank.");
  assert.equal(easeAgeCheck(null, at), "Type an age from 65 to 94, or leave it blank.");
  // a household already retired: the first age is their age now, and nothing is said of retirement starting
  assert.equal(easeAgeCheck(60, { startAge: 68, maxAge: 94, retires: false }), "Type an age from 68 to 94, or leave it blank.");
  // every age the check lets through is the age the sums use (the green line names the age typed)
  const who = { people: [{ birthYear: 1990 }], retireYear: 2055, nowYear: 2026, endYear: 2085 };
  for (let a = 65; a <= 94; a++) assert.equal(easeOf({ spendingEase: 0.01, easeFromAge: a }, who).fromAge, a);
  // an age stored before retirement (a plan edited by hand): the box shows the age that is used, and a save keeps that
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const p = familyPlan(SF); p.retirement = { ...p.retirement, spendingEase: 0.01, easeFromAge: 50 };
  const route = { rest: [], query: {} };
  const r = await sfDraw(p, { route });
  const form = partOf(r.root, "settings").querySelector("form");
  assert.equal(form.querySelector('[name="easeFromAge"]').value, "65");
  form.reset = () => {}; form.dispatch("submit");
  assert.equal(r.saved[0].retirement.easeFromAge, 65);
  const after = await sfDraw(r.saved[0], { route });
  assert.ok(!/starting at age|eases from age/.test(partOf(after.root, "settings").querySelector(".notice").textContent), "nothing the person changed");
});

// ---- health costs that rise faster than prices (gap design #10, 2026-11-13; Assumptions' "Health costs rise") ------------------
test("#10 the health line: with prices nothing changes; faster, each year's event is the two pages' grown years, and the money left at the end falls as the rate rises", async () => {
  const { bridgeCouple, earlyRetiree } = await import("../../../qa/fixtures/retiree-cases.mjs");
  const { migrate } = await import("../../../core/schema/migrate.js");
  const { compute: healthcare } = await import("../healthcare/compute.js");
  const { compute: medicare } = await import("../medicare/compute.js");
  const T = "2026-11-13";
  for (const make of [bridgeCouple, earlyRetiree]) {
    const flat = migrate(make());
    const b0 = buildInputs(flat, { today: T });
    // 1. h = 0 (absent, zero, blank): the inputs and the answer are identical, byte for byte
    for (const v of [0, null, ""]) { const p = structuredClone(flat); p.assumptions.healthGrowth = v; assert.equal(JSON.stringify(buildInputs(p, { today: T })), JSON.stringify(b0), String(v)); assert.equal(JSON.stringify(compute(p, { today: T })), JSON.stringify(compute(flat, { today: T }))); }
    assert.equal("growth" in b0.health.medicare, false); assert.equal("growth" in (b0.health.bridge ?? {}), false);
    // the events are the two pages' own years (the marketplace after the credit + Medicare), grown by those pages
    const fast = structuredClone(flat); fast.assumptions.healthGrowth = 0.01;
    const b1 = buildInputs(fast, { today: T });
    const hc = healthcare(fast, { today: T }), md = medicare(fast, { today: T });
    const ev = b1.inputs.events.filter((e) => e.kind === "health");
    assert.ok(ev.length > 20);
    for (const e of ev) near(e.amount, (hc.years.find((y) => y.year === e.year)?.cost ?? 0) + (md.years.find((y) => y.year === e.year)?.totalYearly ?? 0), 0.01);
    // a Medicare year t costs the flat year x 1.01^(t - 2026)
    const f0 = b0.inputs.events.filter((e) => e.kind === "health");
    const last = ev.at(-1), lastFlat = f0.at(-1);
    near(last.amount, lastFlat.amount * Math.pow(1.01, last.year - 2026), 0.01);
    assert.equal(b1.health.medicare.growth, 0.01);
    assert.ok(b1.health.total > b0.health.total);
    // 5. the money left at the end falls as the rate rises, and never rises
    const ends = [0, 0.005, 0.01, 0.015, 0.02, 0.03].map((h) => { const p = structuredClone(flat); if (h) p.assumptions.healthGrowth = h; return compute(p, { today: T }).result.endBalanceReal; });
    for (let i = 1; i < ends.length; i++) assert.ok(ends[i] <= ends[i - 1] && (ends[i] < ends[i - 1] || ends[i - 1] === 0), `${ends.join(" > ")}`);
    assert.ok(ends[1] < ends[0] && ends[2] < ends[1], "strictly, while money is left");
  }
});

test("#10 the health line: a premium at work put back while someone still works grows too; its total is the grown years", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const make = (h) => { const p = familyPlan(H); p.retirement.spendingMonthly = null;
    p.household.people.find((x) => x.id === "p-ana").retirementAge = 60; p.household.people.find((x) => x.id === "p-bo").retirementAge = 67;
    p.expenses.push({ id: "hi", name: "Health insurance", category: "health", amount: 600, period: "monthly", essential: true, inflates: true });
    if (h) p.assumptions.healthGrowth = h; return p; };
  const b0 = buildInputs(make(0), { today: H }), b2 = buildInputs(make(0.02), { today: H });
  near(b0.health.jobPlan.total, 600 * 12 * 5, 0.01);
  const j = b2.health.jobPlan;
  assert.equal(j.monthly, 600, "the month said is today's"); assert.deepEqual([j.fromYear, j.untilYear, j.years], [b0.health.jobPlan.fromYear, b0.health.jobPlan.untilYear, 5]);
  let sum = 0; for (let y = j.fromYear; y <= j.untilYear; y++) sum += 600 * 12 * Math.pow(1.02, y - 2026);
  near(j.total, sum, 0.01);
  const at = (b, y) => b.inputs.events.find((e) => e.kind === "health" && e.year === y).amount;
  near(at(b2, j.fromYear) / at(b0, j.fromYear), Math.pow(1.02, j.fromYear - 2026), 1e-9);
});

test("#10 the words: the health line says the choice after its parts, and nothing with prices", async () => {
  const { healthSummary } = await import("./compute.js");
  const m = { people: 2, allNames: ["Ruth", "Sam"], monthlyLow: 870, monthlyHigh: 870, allFromYear: 2026, surchargeYears: 0, early: null };
  assert.equal(healthSummary(null, m), "Ruth and Sam: Medicare, about $870 a month for the two of you from 2026.");
  assert.equal(healthSummary(null, { ...m, monthlyHigh: 1200, growth: 0.01 }), "Ruth and Sam: Medicare, about $870 to $1,200 a month for the two of you from 2026. Health costs are set to rise 1 point a year faster than prices (your choice on Assumptions), so later years cost more in today's dollars.");
  const b = { parts: [{ names: ["Lou"], fromYear: 2026, untilYear: 2027, years: 2, monthlyLow: 1400, monthlyHigh: 1800, creditYears: 0, separate: true }], growth: 0.02 };
  assert.equal(healthSummary(b, null), "Lou: about $1,400 to $1,800 a month, 2026 and 2027 (marketplace, no credit on separate returns). Health costs are set to rise 2 points a year faster than prices (your choice on Assumptions), so later years cost more in today's dollars.");
  assert.equal(healthSummary(null, null), "");
});

// ---- Move money between accounts (gap list, next 60, item 26, 2026-11-15; happenings.js kind "move", the engine's `moves`) ----
describe("move money between accounts", async () => {
  const { copyInputs } = await import("../../../core/math/retirement.js");
  const { taxSettings } = await import("./compute.js");
  // a small run of the engine's own: one adult born 1970, working to 2035, $50,000 in the bank, $100,000 invested, $200,000 pre-tax
  const mini = (extra = {}) => ({ startYear: 2026, endYear: 2040, retireYear: 2035, people: [{ name: "Ana", birthYear: 1970, retireAge: 65, endAge: 95 }],
    balances: { cash: 50000, taxable: 100000, deferred: 200000, free: 0 }, contributions: [], incomes: [], spending: { yearly: 40000 },
    rates: { inflation: 0.03, cash: 0.02, salaryGrowth: 0, taxRate: 0.15, stocksNow: 0.6, stocksRetired: 0.5 }, returns: { stocks: 0.06, bonds: 0.03 }, rmd: null, ...extra });
  const rowOf = (r, y) => r.rows.find((x) => x.year === y);
  const noMoves = (r) => JSON.stringify({ ...r, rows: r.rows.map(({ moves, ...x }) => x) });
  const brackets = () => taxSettings(retirementPlan(), { mode: "brackets" });
  const p30 = Math.pow(1.03, 4);   // the price level in 2030

  test("engine: two accounts of the same kind (two investment accounts): nothing moves for the plan and no tax", () => {
    for (const tax of [undefined, brackets()]) {
      const I = mini(tax ? { tax } : {}), base = project(I), r = project({ ...I, moves: [{ year: 2030, from: "taxable", to: "taxable", amount: 20000, share: 0.5, label: "x" }] });
      assert.equal(noMoves(r), noMoves(base), "every figure as without it");
      const m = rowOf(r, 2030).moves[0];
      near(m.amount, 20000 * p30, 1e-6); assert.equal(m.tax, 0); assert.equal(m.capped, false);
      assert.equal(rowOf(r, 2031).moves, undefined, "a year without a move has no key");
    }
  });

  test("engine: bank money into an investment account moves untaxed, after the year's required withdrawal and before spending", () => {
    const I = mini(), base = project(I), r = project({ ...I, moves: [{ year: 2030, from: "cash", to: "taxable", amount: 20000 }] });
    const a = rowOf(r, 2030), b = rowOf(base, 2030), m = 20000 * p30;
    near(a.moves[0].amount, m, 1e-6); assert.equal(a.moves[0].tax, 0); assert.equal(a.taxes, b.taxes);
    // cash earns the cash rate and the investments the year's return: each end-of-year balance is the base one, moved
    near(a.balances.cash, b.balances.cash - m * 1.02, 1e-6); near(a.balances.taxable, b.balances.taxable + m * (1 + a.portfolioReturn), 1e-6);
  });

  test("engine: pre-tax money into an investment account is taxed as a withdrawal (flat: the rate; brackets: ordinary income)", () => {
    const I = mini(), base = project(I), mv = { year: 2030, from: "deferred", to: "taxable", amount: 20000 };
    const r = project({ ...I, moves: [mv] }), a = rowOf(r, 2030), b = rowOf(base, 2030), m = 20000 * p30;
    near(a.taxes - b.taxes, 0.15 * m, 1e-6); near(a.moves[0].tax, 0.15 * m, 1e-6); assert.equal(a.moves[0].early, 0);
    near(a.withdrawn.cash - b.withdrawn.cash, 0.15 * m, 1e-6, "the tax comes out of savings in the usual order: the bank first");
    assert.deepEqual(a.withdrawn.deferred, b.withdrawn.deferred, "a move is not a withdrawal for spending");
    const Ib = mini({ tax: brackets() }), rb = project({ ...Ib, moves: [mv] }), ab = rowOf(rb, 2030), bb = rowOf(project(Ib), 2030);
    near(ab.taxInfo.ordinary - bb.taxInfo.ordinary, m, 1e-6, "the whole move is ordinary income that year");
    // with no other income that year it is taxed from the first bracket, over the standard deduction
    near(ab.moves[0].tax, ab.taxes - bb.taxes, 1e-6); near(ab.moves[0].tax, 0.1 * (m - ab.taxInfo.deduction), 0.01, "the tax tables round to the cent"); assert.equal(ab.taxInfo.bracketRate, 0.1);
    // out of an investment account, brackets: its gain share is the year's gains (as the engine taxes a sale)
    const rs = project({ ...Ib, moves: [{ year: 2030, from: "taxable", to: "cash", amount: 20000 }] });
    near(rowOf(rs, 2030).taxInfo.qualified - bb.taxInfo.qualified, 0.5 * m, 1e-6);
    assert.equal(rowOf(project({ ...I, moves: [{ year: 2030, from: "taxable", to: "cash", amount: 20000 }] }), 2030).moves[0].tax, 0, "flat: no tax on a sale");
  });

  test("engine: before 59½ the owner's move out of pre-tax money owes 10% more; the age-55 rule and an owner past 59½ do not", () => {
    const early = { owners: [{ personIndex: 0, halfYear: 2029, halfShare: 0.5, leftYear: null, at55Part: 0, share: 1 }] };
    const I = mini({ early }), base = project(I), p27 = 1.03;
    const r = project({ ...I, moves: [{ year: 2027, from: "deferred", to: "cash", amount: 20000, personIndex: 0 }] });
    const a = rowOf(r, 2027), b = rowOf(base, 2027), m = 20000 * p27;
    near(a.earlyTax - (b.earlyTax ?? 0), 0.1 * m, 1e-6); near(a.moves[0].early, 0.1 * m, 1e-6); near(a.moves[0].tax, 0.25 * m, 1e-6, "15% + 10%");
    near(r.totalEarlyTax - (base.totalEarlyTax ?? 0), 0.1 * m, 1e-6);
    // the year 59½ comes, half the year: half of it
    near(rowOf(project({ ...I, moves: [{ year: 2029, from: "deferred", to: "cash", amount: 20000, personIndex: 0 }] }), 2029).moves[0].early, 0.1 * 0.5 * 20000 * Math.pow(1.03, 3), 1e-6);
    // left the job at 55 or later, money in that 401(k): none
    const at55 = mini({ early: { owners: [{ ...early.owners[0], leftYear: 2026, at55Part: 1 }] } });
    assert.equal(rowOf(project({ ...at55, moves: [{ year: 2027, from: "deferred", to: "cash", amount: 20000, personIndex: 0 }] }), 2027).moves[0].early, 0);
    // an owner the 10% does not apply to (personIndex 1, no entry): none
    assert.equal(rowOf(project({ ...I, moves: [{ year: 2027, from: "deferred", to: "cash", amount: 20000, personIndex: 1 }] }), 2027).moves[0].early, 0);
  });

  test("engine (critic of item 26, M1): the 10% follows the account moved, not the owner's blend: an IRA owes it all, a 401(k) of a job left at 55 none", () => {
    // left work at 55 in 2026, half of the pre-tax money in that 401(k) and half in an IRA: the blend spared half of any move
    const early = { owners: [{ personIndex: 0, halfYear: 2029, halfShare: 0.5, leftYear: 2026, at55Part: 0.5, share: 1 }] };
    const I = mini({ early }), m = 20000 * 1.03;
    const ear = (mv) => rowOf(project({ ...I, moves: [{ year: 2027, from: "deferred", to: "cash", amount: 20000, personIndex: 0, ...mv }] }), 2027).moves[0].early;
    near(ear({}), 0.1 * m * 0.5, 1e-6, "no account facts: the owner's blend, as before");
    near(ear({ in401: false }), 0.1 * m, 1e-6, "out of the IRA: all of it owes the 10% (the age-55 rule is for a 401(k) only)");
    assert.equal(ear({ in401: true }), 0, "out of the 401(k) of a job left at 55 or later: none");
    assert.equal(ear({ in401: false, freed: true }), 0, "money from someone who died: none");
    // before the year work stopped the age-55 rule spares nothing, even from the 401(k)
    const later = mini({ early: { owners: [{ ...early.owners[0], leftYear: 2028 }] } });
    near(rowOf(project({ ...later, moves: [{ year: 2027, from: "deferred", to: "cash", amount: 20000, personIndex: 0, in401: true }] }), 2027).moves[0].early, 0.1 * m, 1e-6);
  });

  test("engine (critic of item 26, M4): a move's own tax is worked out on top of the year's Roth conversion as it ends", () => {
    const tax = brackets();
    const I = mini({ tax, retireYear: 2026, people: [{ name: "Ana", birthYear: 1963, retireAge: 63, endAge: 95 }], rothConversion: { fillRate: 0.12, untilAge: 75 } });
    const base = rowOf(project(I), 2027), r = project({ ...I, moves: [{ year: 2027, from: "deferred", to: "cash", amount: 20000 }] }), a = rowOf(r, 2027), m = 20000 * 1.03;
    assert.ok(base.conversion > m, `${base.conversion}`);
    near(base.conversion - a.conversion, m, 0.01, "the move takes the room under the bracket's top the conversion had");
    near(a.taxInfo.ordinaryTaxable, base.taxInfo.ordinaryTaxable, 0.01, "the year still ends at the top");
    // its own tax: the year's tax with it against the same year without it, the conversion held as it ended (12% on all of it
    // here, plus what it pushes of the year's gains out of the 0% rate)
    const params = tax.paramsFor(2027);
    const noMove = (x) => federalTax({ filingStatus: tax.filingStatus, otherOrdinary: x.conversion + x.withdrawn.deferred, qualifiedIncome: x.taxInfo.qualified, socialSecurity: 0, itemized: 0, ages65plus: 0 }, params).totalTax;
    near(a.moves[0].tax, a.taxes - noMove(a), 0.01);
    assert.ok(a.moves[0].tax >= 0.12 * m - 0.01, `${a.moves[0].tax}`);
  });

  test("engine: a move larger than the account is capped at what it holds then; 'all of it' is the account's share of its kind", () => {
    const I = mini(), r = project({ ...I, moves: [{ year: 2030, from: "cash", to: "taxable", amount: 1e7, share: 1 }] });
    const a = rowOf(r, 2030), b = rowOf(project(I), 2027 + 3);
    const held = rowOf(project(I), 2029).balances.cash;   // the bank at the end of 2029, before 2030's moves (no contribution, no withdrawal yet)
    near(a.moves[0].amount, held, 1e-6); assert.equal(a.moves[0].capped, true); near(a.balances.cash, 0, 1e-9, "emptied"); assert.ok(b);
    const all = rowOf(project({ ...I, moves: [{ year: 2030, from: "cash", to: "taxable", amount: null, share: 0.4 }] }), 2030).moves[0];
    near(all.amount, 0.4 * held, 1e-6); assert.equal(all.asked, null); assert.equal(all.capped, false);
    // two moves from the same account in one year share what it holds: the second gets what is left of its part
    const two = rowOf(project({ ...I, moves: [{ year: 2030, from: "cash", to: "taxable", amount: 10000, share: 0.4, account: "sav" }, { year: 2030, from: "cash", to: "taxable", amount: null, share: 0.4, account: "sav" }] }), 2030).moves;
    near(two[0].amount, 10000 * p30, 1e-6); near(two[1].amount, 0.4 * held - 10000 * p30, 1e-6);
  });

  test("engine: a move in a year after the money ran out moves nothing, and every other figure is as without it", () => {
    const I = mini({ spending: { yearly: 200000 }, retireYear: 2027 }), base = project(I);
    assert.equal(base.success, false); assert.ok(base.failYear < 2034, `${base.failYear}`);
    const r = project({ ...I, moves: [{ year: 2036, from: "deferred", to: "cash", amount: 20000 }] });
    assert.equal(rowOf(r, 2036).moves[0].amount, 0); assert.equal(rowOf(r, 2036).moves[0].tax, 0); assert.equal(rowOf(r, 2036).moves[0].capped, true);
    assert.equal(noMoves(r), noMoves(base));
  });

  test("engine: a pre-tax move takes its owner's slice for required withdrawals first; into a retirement account is ignored; copyInputs copies moves", () => {
    const rmd = { birthYear: 1950, startAge: 73, owners: [{ personIndex: 0, share: 0.5, startAge: 73 }, { personIndex: 1, share: 0.5, startAge: 73 }] };
    const I = mini({ people: [{ name: "Ana", birthYear: 1950, retireAge: 65, endAge: 95 }, { name: "Bo", birthYear: 1950, retireAge: 65, endAge: 95 }], retireYear: 2026, rmd });
    const r = project({ ...I, moves: [{ year: 2027, from: "deferred", to: "taxable", amount: 50000, personIndex: 0 }] }), base = project(I);
    const a = rowOf(r, 2028), b = rowOf(base, 2028);
    assert.ok(a.rmdBy[0] < b.rmdBy[0] - 1000, "Ana's own required withdrawal is smaller the next year");
    near(a.rmdBy[1], b.rmdBy[1], 1e-6, "Bo's is as before");
    assert.equal(noMoves(project({ ...mini(), moves: [{ year: 2030, from: "cash", to: "deferred", amount: 5000 }, { year: 2030, from: "cash", to: "free", amount: 5000 }] })), noMoves(project(mini())));
    const mv = [{ year: 2030, from: "cash", to: "taxable", amount: 1 }], c = copyInputs({ ...mini(), moves: mv });
    assert.deepEqual(c.moves, mv); assert.notEqual(c.moves, mv); assert.notEqual(c.moves[0], mv[0]);
    assert.equal("moves" in copyInputs(mini()), false, "none added");
  });

  // ---- the plan's side: kept, checked, into the engine, the words ----
  const movePlan = (list, edit = null) => { const p = retirementPlan(); p.retirement.happenings = list; edit?.(p); return p; };
  const fxOf = (p) => HP.effects(p, hapBuild, { today: TODAY });
  const say = (p, it) => HP.lineWords(it.h, { accounts: p.accounts, move: it.move });
  const notes = (p, it, taxMode = "flat") => HP.noteWords(it, { accounts: p.accounts, taxMode });
  const MV = (extra = {}) => ({ id: "h1", kind: "move", fromId: "sav", toId: "brk", year: 2030, amount: 20000, ...extra });

  test("the kinds of money agree with the projection's, and money moves only out of and into the accounts offered", () => {
    assert.deepEqual({ ...HP.MOVE_BUCKET }, Object.fromEntries(Object.keys(HP.MOVE_BUCKET).map((k) => [k, BUCKET_OF[k]])));
    assert.deepEqual(Object.keys(HP.MOVE_BUCKET).sort(), Object.keys(BUCKET_OF).sort());
    assert.deepEqual([...HP.MOVE_FROM], ["checking", "savings", "cash", "brokerage", "crypto", "401k", "ira"]);
    assert.deepEqual([...HP.MOVE_INTO], ["checking", "savings", "cash", "brokerage", "crypto"]);
    assert.equal(HP.KINDS.at(-1), "move");
  });

  test("clean keeps the two accounts and the amount; a blank amount is all of it", () => {
    assert.deepEqual(HP.clean({ id: "h1", kind: "move", fromId: "sav", toId: "brk", year: "2030", amount: "20000", name: "x", personId: "p" }), { id: "h1", kind: "move", year: 2030, fromId: "sav", toId: "brk", amount: 20000 });
    assert.deepEqual(HP.clean({ id: "h1", kind: "move", fromId: "sav", toId: "brk", year: 2030, amount: "" }), { id: "h1", kind: "move", year: 2030, fromId: "sav", toId: "brk" });
  });

  test("check: each refusal in words", () => {
    const accounts = retirementPlan().accounts;
    const env = { ...HAP_ENV, accounts };
    const w = (h) => HP.check({ kind: "move", year: 2030, ...h }, env);
    assert.equal(w({ fromId: "sav", toId: "brk", amount: 20000 }), null);
    assert.equal(w({ fromId: "sav", toId: "brk" }), null, "blank: all of it");
    assert.deepEqual(w({ toId: "brk" }), { field: "fromId", words: "Pick the account the money comes out of." });
    assert.deepEqual(w({ fromId: "gone", toId: "brk" }), { field: "fromId", words: "That account is no longer in the plan. Pick another, or remove this line." });
    assert.deepEqual(w({ fromId: "sav" }), { field: "toId", words: "Pick the account the money goes into." });
    assert.deepEqual(w({ fromId: "sav", toId: "gone" }), { field: "toId", words: "That account is no longer in the plan. Pick another, or remove this line." });
    assert.deepEqual(w({ fromId: "sav", toId: "sav" }), { field: "toId", words: "Pick two different accounts." });
    assert.deepEqual(w({ fromId: "roth", toId: "sav" }), { field: "fromId", words: "Moving money out of a Roth or health savings account is not offered: the tax on it depends on your age and what the money is for." });
    assert.deepEqual(w({ fromId: "home", toId: "sav" }), { field: "fromId", words: "Pick a bank, investment, 401(k) or IRA account to take the money from." });
    assert.deepEqual(w({ fromId: "sav", toId: "ira" }), { field: "toId", words: "Money goes into a 401(k), IRA, Roth or health savings account only as yearly saving: set that under What you save for retirement." });
    assert.deepEqual(w({ fromId: "sav", toId: "home" }), { field: "toId", words: "Pick a bank or investment account to put the money in." });
    assert.deepEqual(w({ fromId: "sav", toId: "brk", amount: 0 }), { field: "amount", words: "Type how much, more than $0, or choose All of it." });
    // (critic of item 26, M3) an amount that is there but is not a number is refused, never read as all of it
    for (const amount of ["abc", "12,000", Infinity, NaN, {}, true]) assert.deepEqual(w({ fromId: "sav", toId: "brk", amount }), { field: "amount", words: "Type how much as a number, or choose All of it." }, String(amount));
    assert.equal(w({ fromId: "sav", toId: "brk", amount: "20000" }), null, "a number kept as text is a number");
    assert.equal(w({ fromId: "sav", toId: "brk", amount: null }), null, "none: all of it");
    const bad = fxOf(movePlan([MV({ fromId: "k401", toId: "sav", amount: "abc" })])).items[0];
    assert.deepEqual(bad.skipped, { field: "amount", words: "Type how much as a number, or choose All of it." }, "not counted: the 401(k) is not emptied");
    assert.equal("moves" in buildInputs(movePlan([MV({ amount: "abc" })]), { today: TODAY }).inputs, false);
    assert.deepEqual(w({ fromId: "sav", toId: "brk", amount: 2e8 }), { field: "amount", words: "That is more than this plan can hold: check for an extra digit." });
    assert.equal(w({ fromId: "sav", toId: "brk", year: 2020 }).field, "year", "the years as every kind");
    assert.deepEqual(HP.check({ kind: "move", year: 2030, fromId: "sav", toId: "brk" }, HAP_ENV), { field: "fromId", words: "That account is no longer in the plan. Pick another, or remove this line." }, "no accounts handed in: none in the plan");
  });

  test("into the engine: one `moves` entry with the account's share of its kind and its owner; no key without a move", () => {
    const p = movePlan([MV(), MV({ id: "h2", fromId: "ira", toId: "chk", amount: null })], (q) => { q.accounts.find((a) => a.id === "ira").ownerId = "lee"; });
    const B = baseInputs(), r = HP.apply(p, B, { nowYear: 2026, today: TODAY });
    assert.deepEqual(r.inputs.moves.map(({ share, ...x }) => x), [
      { year: 2030, from: "cash", to: "taxable", amount: 20000, personIndex: 0, account: "sav", in401: false, freed: false, fromName: "Savings", toName: "Brokerage", label: "Money moved", happening: "h1" },
      { year: 2030, from: "deferred", to: "cash", amount: null, personIndex: 1, account: "ira", in401: false, freed: false, fromName: "Lee's IRA", toName: "Checking", label: "Money moved", happening: "h2" }]);
    near(r.inputs.moves[0].share, 40000 / 52000, 1e-12); near(r.inputs.moves[1].share, 210000 / 730000, 1e-12);
    assert.equal(B.moves, undefined, "the inputs handed in are not changed");
    assert.equal("moves" in HP.apply(hapPlan([{ id: "h1", kind: "out", year: 2035, amount: 1000 }]), B, { nowYear: 2026, today: TODAY }).inputs, false, "another kind adds no key");
    assert.deepEqual(buildInputs(p, { today: TODAY }).inputs.moves.map((m) => m.happening), ["h1", "h2"], "buildInputs carries them, so every page that starts there counts them");
    // a kind holding $0 today is shared equally among its accounts
    const z = HP.moveFacts([{ id: "a", type: "savings", balance: 0 }, { id: "b", type: "checking", balance: 0 }, { id: "c", type: "brokerage", balance: 5 }], { fromId: "a", toId: "c" }, []);
    assert.equal(z.share, 0.5); assert.equal(z.fromName, "an account");
    // the 10% follows the account (M1): a 401(k) or not, and money of someone a what-if says has died or can never work again
    const accts = retirementPlan().accounts, ppl = [{ id: "sam" }, { id: "lee" }];
    const k = accts.find((a) => a.type === "401k"); k.ownerId = "lee";
    assert.equal(HP.moveFacts(accts, { fromId: k.id, toId: "sav" }, ppl).in401, true);
    assert.equal(HP.moveFacts(accts, { fromId: "ira", toId: "sav" }, ppl).in401, false);
    assert.equal(HP.moveFacts(accts, { fromId: k.id, toId: "sav" }, ppl).freed, false);
    assert.equal(HP.moveFacts(accts, { fromId: k.id, toId: "sav" }, ppl, { free: { owners: [k.ownerId] } }).freed, true, "the one who died owned it");
    assert.equal(HP.moveFacts(accts, { fromId: k.id, toId: "sav" }, ppl, { free: { owners: ["someone else"] } }).freed, false);
    assert.equal(HP.moveFacts(accts, { fromId: k.id, toId: "sav" }, ppl, { free: { people: ["lee"] } }).freed, true, "its owner can never work again");
    assert.equal(HP.moveFacts(accts, { fromId: "ira", toId: "sav" }, ppl, { free: { people: ["lee"] } }).freed, false, "an account with no owner is the first adult's, who can work");
    assert.equal(HP.moveFacts(accts, { fromId: "ira", toId: "sav" }, ppl, { free: { owners: [undefined] } }).freed, false, "no owner is never the one who died");
    const sv = movePlan([MV({ fromId: k.id, toId: "sav" })], (q) => { q.accounts.find((a) => a.id === k.id).ownerId = "lee"; q.retirement.early = { free: { owners: ["lee"] } }; });
    assert.equal(HP.apply(sv, B, { nowYear: 2026, today: TODAY }).inputs.moves[0].freed, true, "apply reads the plan's what-if");
  });

  test("a move between two investment accounts: no tax, and the answer is as without it", () => {
    const p = movePlan([MV({ fromId: "brk", toId: "coin" })], (q) => q.accounts.push({ id: "coin", type: "crypto", name: "Coins", balance: 10000 }));
    const it = fxOf(p).items[0];
    assert.equal(it.move.sameKind, true); near(it.move.moved, 20000, 0.01); assert.equal(it.move.tax, 0);
    assert.equal(say(p, it), "Move $20,000 from Brokerage to Coins in 2030: no tax");
    assert.deepEqual(notes(p, it), ["To the plan both are the same kind of money, so this changes nothing in the answer."]);
    assert.deepEqual(it.with, it.without); assert.equal(HP.effectSay(it.with, it.without), `about the same left at ${it.with.endAge}`);
  });

  test("from pre-tax to an investment account: taxed as a withdrawal, said with its tax; before 59½ with the extra 10%", () => {
    const p = movePlan([MV({ fromId: "k401", year: 2030 })]), it = fxOf(p).items[0];
    near(it.move.tax, 0.15 * 20000, 0.01); assert.equal(it.move.early, 0);
    assert.equal(say(p, it), "Move $20,000 from Sam's 401(k) to Brokerage in 2030: about $3,000 of tax");
    // (critic of item 26, M2 and P1) with the one simple tax rate the effect itself says it may look better than it is, and the
    // page offers the way to the brackets; no separate note
    assert.deepEqual(notes(p, it), []);
    assert.equal(HP.moveTail(it, { taxMode: "flat" }), "but with one simple tax rate the plan counts no tax on what investments earn, so this may look better than it is");
    assert.equal(HP.wantsBrackets(it, { taxMode: "flat" }), true);
    assert.equal(HP.moveTail(it, { taxMode: "brackets" }), ""); assert.equal(HP.wantsBrackets(it, { taxMode: "brackets" }), false);
    const intoBank = fxOf(movePlan([MV({ fromId: "k401", toId: "sav", year: 2030 })])).items[0];
    assert.equal(HP.moveTail(intoBank, { taxMode: "flat" }), "", "into the bank it reads less, which is so"); assert.equal(HP.wantsBrackets(intoBank, { taxMode: "flat" }), false);
    assert.notDeepEqual(it.with, it.without, "the answer counts it");
    // Sam is 59½ in October 2027: 77% of that year is before it (the projection's own early.owners)
    const q = movePlan([MV({ fromId: "k401", toId: "sav", year: 2027 })]), e = fxOf(q).items[0];
    const half = buildInputs(q, { today: TODAY }).inputs.early.owners[0].halfShare;
    near(e.move.early, 0.1 * 20000 * half, 0.01); near(e.move.tax, 0.15 * 20000 + 0.1 * 20000 * half, 0.01);
    assert.equal(say(q, e), "Move $20,000 from Sam's 401(k) to Savings in 2027: about $4,500 of tax, $1,500 of it the extra 10% before 59½");
  });

  test("a move larger than the account: capped at what it holds then, and said", () => {
    const p = movePlan([MV({ amount: 900000 })]), it = fxOf(p).items[0];
    assert.equal(it.move.capped, true); assert.ok(it.move.moved > 30000 && it.move.moved < 45000, `${it.move.moved}`);
    const held = HP.roundMoney(it.move.moved);
    assert.equal(say(p, it), `Move $900,000 from Savings to Brokerage in 2030: about $${held.toLocaleString("en-US")} by then (today's dollars), no tax`);
    assert.deepEqual(notes(p, it), [`Savings holds only about $${held.toLocaleString("en-US")} by 2030 in this plan, so that is what moves.`]);
    // all of it: the same amount, said the same way, with no note
    const a = fxOf(movePlan([MV({ amount: null })])).items[0];
    near(a.move.moved, it.move.moved, 0.01); assert.equal(a.move.capped, false);
    assert.equal(say(p, a), `Move all of Savings to Brokerage in 2030: about $${held.toLocaleString("en-US")} by then (today's dollars), no tax`);
    assert.deepEqual(notes(p, a), []);
  });

  test("a move in a year after the money ran out: nothing moves, and the line says why", () => {
    const edit = (q) => { q.retirement.spendingMonthly = 40000; };
    const p = movePlan([MV({ fromId: "k401", year: 2050 })], edit), it = fxOf(p).items[0];
    assert.equal(it.with.lasts, false); assert.ok(it.move.failYear < 2050, `${it.move.failYear}`);
    assert.equal(it.move.moved, 0); assert.equal(it.move.tax, 0);
    assert.equal(say(p, it), "Move $20,000 from Sam's 401(k) to Brokerage in 2050: nothing moves");
    assert.deepEqual(notes(p, it), [`The money runs out in ${it.move.failYear} in this plan, so there is nothing to move in 2050.`]);
    assert.deepEqual(it.with, it.without, "the answer is as without it");
  });

  test("the words: every line and note, written out", () => {
    const accounts = retirementPlan().accounts;
    const L = (h, move) => HP.lineWords({ kind: "move", year: 2030, fromId: "sav", toId: "brk", ...h }, { accounts, move });
    const m = (x) => ({ moved: 20000, tax: 0, early: 0, capped: false, from: "cash", to: "taxable", sameKind: false, failYear: null, ...x });
    assert.equal(L({ amount: 20000 }), "Move $20,000 from Savings to Brokerage in 2030");
    assert.equal(L({}), "Move all of Savings to Brokerage in 2030");
    assert.equal(L({ amount: 20000 }, m()), "Move $20,000 from Savings to Brokerage in 2030: no tax");
    assert.equal(L({ fromId: "k401", amount: 20000 }, m({ from: "deferred", tax: 4410 })), "Move $20,000 from Sam's 401(k) to Brokerage in 2030: about $4,400 of tax");
    assert.equal(L({ fromId: "k401", amount: 20000 }, m({ from: "deferred", tax: 6390, early: 2000 })), "Move $20,000 from Sam's 401(k) to Brokerage in 2030: about $6,400 of tax, $2,000 of it the extra 10% before 59½");
    assert.equal(L({ fromId: "brk", toId: "sav", amount: 20000 }, m({ from: "taxable", to: "cash", tax: 1520 })), "Move $20,000 from Brokerage to Savings in 2030: about $1,500 of tax on the gain");
    assert.equal(L({ fromId: "brk", toId: "sav", amount: 20000 }, m({ from: "taxable", to: "cash", tax: 30 })), "Move $20,000 from Brokerage to Savings in 2030: under $100 of tax");
    // (critic of item 26, P5) what moves when it is not the amount typed is what the account holds by then, in today's dollars
    assert.equal(L({}, m({ moved: 41234 })), "Move all of Savings to Brokerage in 2030: about $41,000 by then (today's dollars), no tax");
    assert.equal(L({ fromId: "k401" }, m({ from: "deferred", moved: 612000, tax: 188700 })), "Move all of Sam's 401(k) to Brokerage in 2030: about $612,000 by then (today's dollars), with about $189,000 of tax");
    assert.equal(L({ amount: 50000 }, m({ moved: 41234, capped: true })), "Move $50,000 from Savings to Brokerage in 2030: about $41,000 by then (today's dollars), no tax");
    assert.equal(L({ amount: 50000 }, m({ moved: 0, capped: true })), "Move $50,000 from Savings to Brokerage in 2030: nothing moves");
    assert.equal(HP.lineWords({ kind: "move", year: 2030, fromId: "x", toId: "y", amount: 5 }, {}), "Move $5 from an account to an account in 2030", "no accounts: still a sentence");
    const N = (x, taxMode = "flat", h = {}) => HP.noteWords({ h: { kind: "move", year: 2030, fromId: "sav", toId: "brk", amount: 20000, ...h }, move: m(x) }, { accounts, taxMode });
    assert.deepEqual(N({}), []);
    assert.deepEqual(N({ moved: 41234, capped: true }), ["Savings holds only about $41,000 by 2030 in this plan, so that is what moves."]);
    assert.deepEqual(N({ moved: 0, capped: true, failYear: 2028 }), ["The money runs out in 2028 in this plan, so there is nothing to move in 2030."]);
    assert.deepEqual(N({ moved: 0, capped: true, failYear: 2044 }), ["Nothing is left in Savings by 2030 in this plan, so nothing moves."]);
    assert.deepEqual(N({ moved: 0, capped: true }), ["Nothing is left in Savings by 2030 in this plan, so nothing moves."]);
    assert.deepEqual(N({ sameKind: true, to: "cash" }, "flat", { toId: "chk" }), ["To the plan both are the same kind of money, so this changes nothing in the answer."]);
    // (critic of item 26, P2) plain words; the page adds "Choose tax brackets in Retirement settings ↓" (wantsBrackets)
    assert.deepEqual(N({ from: "taxable", to: "cash" }, "flat", { fromId: "brk", toId: "sav" }), ["This plan uses one simple tax rate and counts no tax when you sell investments."]);
    assert.deepEqual(N({ from: "taxable", to: "cash", tax: 1500 }, "brackets", { fromId: "brk", toId: "sav" }), []);
    assert.deepEqual(N({ from: "deferred", to: "taxable", tax: 3000 }, "flat", { fromId: "k401" }), [], "said on the effect itself (moveTail)");
    // (M4) a move that takes room a Roth conversion had: how much less goes into the Roth that year
    assert.deepEqual(N({ from: "deferred", to: "cash", tax: 2400, conversionLess: 20600 }, "brackets", { fromId: "k401", toId: "sav" }), ["This move uses room in the tax bracket that your Roth conversion fills, so about $21,000 less goes into your Roth that year."]);
    assert.deepEqual(N({ from: "deferred", to: "cash", tax: 2400, conversionLess: 40 }, "brackets", { fromId: "k401", toId: "sav" }), [], "under $100: nothing to say");
    // the effect's tail (M2, P6): only where the figure alone would mislead
    const T = (x, w, wo, taxMode = "flat") => HP.moveTail({ h: { kind: "move" }, move: m(x), with: w, without: wo }, { taxMode });
    const lasts = (endReal) => ({ lasts: true, age: null, endAge: 95, endReal }), fails = (age) => ({ lasts: false, age, endAge: 95, endReal: 0 });
    assert.equal(T({}, lasts(128000), lasts(100000)), "because investments are assumed to grow more than savings");
    assert.equal(T({}, lasts(128000), lasts(100000), "brackets"), "because investments are assumed to grow more than savings");
    assert.equal(T({}, lasts(100040), lasts(100000)), "", "about the same: no reason to give");
    assert.equal(T({}, lasts(100000), fails(88)), "because investments are assumed to grow more than savings", "lasts where it did not");
    assert.equal(T({}, fails(90), fails(88)), "because investments are assumed to grow more than savings");
    assert.equal(T({}, fails(86), fails(88)), "");
    assert.equal(T({ from: "taxable", to: "cash" }, lasts(90000), lasts(100000)), "");
    assert.equal(T({ from: "deferred", to: "taxable" }, lasts(90000), lasts(100000)), "but with one simple tax rate the plan counts no tax on what investments earn, so this may look better than it is", "said either way with that rate");
    assert.equal(T({ sameKind: true, to: "cash" }, lasts(128000), lasts(100000)), ""); assert.equal(T({ moved: 0 }, lasts(128000), lasts(100000)), "");
    assert.equal(HP.moveTail({ h: { kind: "out" } }), "", "another kind: none");
    assert.deepEqual(N({ from: "deferred", to: "cash", tax: 3000 }, "flat", { fromId: "k401", toId: "sav" }), [], "into the bank: no such note");
    const NR = (x, h = {}) => HP.noteWords({ h: { kind: "move", year: 2030, fromId: "k401", toId: "brk", amount: 20000, ...h }, move: m({ from: "deferred", tax: 2000, ...x }) }, { accounts, taxMode: "brackets", retireYear: 2033 });
    assert.deepEqual(NR({}), ["The plan does not count your pay before retirement, so this tax is worked out as if the move were your only income in 2030: on top of your pay it would be more."]);
    assert.deepEqual(NR({ from: "taxable" }, { fromId: "brk", toId: "sav" }), ["The plan does not count your pay before retirement, so this tax is worked out as if the move were your only income in 2030: on top of your pay it would be more."]);
    assert.deepEqual(NR({}, { year: 2034 }), [], "in retirement the year's income is all counted");
    assert.deepEqual(NR({ from: "cash" }, { fromId: "sav" }), [], "bank money is not taxed");
    assert.deepEqual(N({ from: "taxable", to: "cash", moved: 0, capped: true }, "flat", { fromId: "brk", toId: "sav" }), ["Nothing is left in Brokerage by 2030 in this plan, so nothing moves."], "nothing moved: no word on its tax");
    // How this is worked out: one row for the kind, in the plan's own tax setting
    const fx = { items: [{ h: { kind: "move" } }] };
    assert.deepEqual(HP.howWords(fx), ["Moving money: money moved out of a 401(k) or IRA is taxed as income that year, with 10% more on money of someone under 59½ (not from the 401(k) of a job left at 55 or later); with one simple tax rate the plan counts no tax on money moved out of an investment account, nor on what investments earn; money moved out of a bank account is not taxed. The tax comes out of savings in the usual order. All of an account is its part of that kind of savings today, taken from what that kind holds that year."]);
    assert.deepEqual(HP.howWords(fx, { taxMode: "brackets" }), ["Moving money: money moved out of a 401(k) or IRA is taxed as income that year, with 10% more on money of someone under 59½ (not from the 401(k) of a job left at 55 or later); money moved out of an investment account is taxed on its gain, as the plan taxes a sale; money moved out of a bank account is not taxed. The tax comes out of savings in the usual order. All of an account is its part of that kind of savings today, taken from what that kind holds that year."]);
  });

  test("effects (M4): a move's line knows how much less the year's Roth conversion is with it, from the run without it", () => {
    const p = movePlan([MV({ fromId: "k401", toId: "sav", year: 2034 })], (q) => { q.retirement.taxMode = "brackets"; q.retirement.rothConversion = { on: true, fillRate: 0.22, untilAge: 75 }; });
    const it = fxOf(p).items[0];
    const q = structuredClone(p); q.retirement.happenings = [];
    const row = (x) => project(buildInputs(x, { today: TODAY }).inputs).rows.find((r) => r.year === 2034);
    const a = row(p), b = row(q);
    assert.ok(b.conversion > 0, "the year converts without the move");
    near(it.move.conversionLess, (b.conversion - a.conversion) / a.priceLevel, 0.01);
    assert.ok(it.move.conversionLess > 19000, `${it.move.conversionLess}`);
    assert.match(notes(p, it, "brackets").join(" "), /^This move uses room in the tax bracket that your Roth conversion fills, so about \$[\d,]+ less goes into your Roth that year\.$/);
    assert.equal(fxOf(movePlan([MV()])).items[0].move.conversionLess, 0, "no conversion: 0");
  });

  test("moveOutcome reads the run's row of that year in today's dollars; a line that is not counted has none", () => {
    const run = { success: false, failYear: 2044, rows: [{ year: 2030, priceLevel: 2, moves: [{ happening: "h1", from: "deferred", to: "cash", asked: 40000, amount: 30000, tax: 9000, early: 2000, capped: true }] }] };
    assert.deepEqual(HP.moveOutcome(run, { id: "h1", year: 2030 }), { year: 2030, asked: 20000, moved: 15000, tax: 4500, early: 1000, capped: true, sameKind: false, from: "deferred", to: "cash", failYear: 2044 });
    assert.equal(HP.moveOutcome(run, { id: "h2", year: 2030 }), null); assert.equal(HP.moveOutcome(run, { id: "h1", year: 2031 }), null);
    const it = fxOf(movePlan([MV({ year: 2020 })])).items[0];
    assert.equal(it.skipped.field, "year"); assert.equal(it.move, undefined);
  });

  test("Year by year says the move in its year, in the dollars chosen, and nothing in other years", async () => {
    const { compute: cashFlow } = await import("../cash-flow/compute.js");
    const p = movePlan([MV({ fromId: "k401" })]);
    const real = cashFlow(p, { today: TODAY }), nominal = cashFlow(p, { today: TODAY, real: false });
    const r = real.rows.find((x) => x.year === 2030), n = nominal.rows.find((x) => x.year === 2030);
    assert.deepEqual(r.moves.map((m) => [m.fromName, m.toName]), [["Sam's 401(k)", "Brokerage"]]);
    near(r.moves[0].amount, 20000, 0.01); near(r.moves[0].tax, 3000, 0.01); near(n.moves[0].amount, 20000 * p30, 0.01);
    assert.equal(real.rows.filter((x) => x.moves).length, 1);
    assert.equal(cashFlow(retirementPlan(), { today: TODAY }).rows.some((x) => "moves" in x), false);
  });
});

// ---- Move money between accounts, on the page (the part "Things that will happen") ---------------------------------------
const hapChips = (root, id) => partOf(root, "happenings").all().find((e) => e.dataset?.choice === id)?.all().filter((e) => e.tagName === "BUTTON") ?? [];
const hapChip = (root, id, re) => hapChips(root, id).find((b) => re.test(b.textContent));
test("move money between accounts: a seventh chip, From and Into, the year and how much as chips; never on the first view; Roth and retirement accounts are not offered as they cannot be", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { movePair, moveYears } = await import("./view.js");
  // a browser writes a null handed to replaceChildren as the word "null" (the fake DOM drops it): count any
  const { FakeElement } = await import("../../../qa/fixtures/fake-dom.mjs");
  const was = FakeElement.prototype.replaceChildren, nulls = [];
  FakeElement.prototype.replaceChildren = function (...ns) { if (ns.some((n) => n === null || n === undefined)) nulls.push(this.className); return was.apply(this, ns); };
  try {
  const plan = familyPlan(SF);
  const r = await sfDraw(plan);
  const first = await firstViewOf(r.root);
  assert.ok(!first.includes("Move money between accounts"), "waits for a tap");
  const part = partOf(r.root, "happenings");
  inOrder(part.textContent, ["Add one:", "Spending changes for some years", "Move money between accounts", "Goals with a date"]);
  hapAdd(r.root, "Move money between accounts").click();
  const form = part.querySelector("form");
  const boxes = form.all().filter((e) => ["INPUT", "SELECT"].includes(e.tagName) && !e.closest(".form-more"));
  assert.deepEqual(boxes.map((e) => e.getAttribute("name")), ["fromId", "toId", "amount"], "three boxes, no More details; the year is chips");
  const opts = (n) => form.querySelector(`[name="${n}"]`).all().filter((e) => e.tagName === "OPTION").map((e) => e.getAttribute("value"));
  assert.deepEqual(opts("fromId"), ["a-chk", "a-sav", "a-401", "a-bk401", "a-brk"], "bank, 401(k)s and the brokerage: not Bo's Roth IRA, the home or a loan");
  assert.deepEqual(opts("toId"), ["a-chk", "a-sav", "a-brk"], "bank and investment accounts only");
  assert.equal(form.querySelector('[name="fromId"]').value, "a-sav", "starts on the savings"); assert.equal(form.querySelector('[name="toId"]').value, "a-brk", "into the brokerage");
  // (critic of item 26, P3) one short line under each select; P4: the year as chips, nothing on until tapped; P5: how much
  // is an amount or All of it, the amount first
  inOrder(form.textContent, ["From", "Not Roth or health savings accounts.", "Into", "Bank or investment accounts. Money into a 401(k) or IRA is set under What you save for retirement.",
    "The year", "Next year, 2027", "In 5 years, 2031", "When you retire, 20", "Type my own", "How much", "An amount", "All of it", "The amount", "in today's dollars", "Add it"]);
  assert.deepEqual(hapChips(r.root, "moveYear").map((b) => b.getAttribute("aria-pressed")), ["false", "false", "false", "false"]);
  assert.deepEqual(hapChips(r.root, "moveAll").map((b) => [b.textContent, b.getAttribute("aria-pressed")]), [["An amount", "true"], ["All of it", "false"]]);
  assert.ok(!/leave (it )?blank/.test(form.textContent), "a blank box no longer means all of it");
  // All of it: the box goes, and what that account holds today is said; it follows the From box
  hapChip(r.root, "moveAll", /^All of it$/).click();
  assert.equal(form.querySelector('[name="amount"]').closest(".field").hidden, true);
  assert.equal(form.querySelector('[name="amount"]').closest(".field").style.display, "none", "gone in a browser too (.field's own display beats hidden)");
  assert.match(form.textContent, /Ally savings holds \$11,500 today; all it holds in that year moves\./);
  const from = form.querySelector('[name="fromId"]'); from.value = "a-bk401"; from.dispatch("change");
  assert.match(form.textContent, /Bo's old 401\(k\) holds \$42,000 today; all it holds in that year moves\./);
  hapChip(r.root, "moveAll", /^An amount$/).click();
  assert.equal(form.querySelector('[name="amount"]').closest(".field").hidden, false); assert.equal(form.querySelector('[name="amount"]').closest(".field").style.display, ""); assert.ok(!/holds \$/.test(form.textContent));
  assert.equal(r.saved.length, 0, "opening and tapping chips save nothing");
  assert.deepEqual(nulls, [], "no null drawn as the word null under How much (seen at 390 px)");
  } finally { FakeElement.prototype.replaceChildren = was; }
  // the year chips: low to high, inside the plan, retirement only when still ahead and not one of the others
  assert.deepEqual(moveYears(2026, 2080, 2040).map((c) => [c.value, c.label]), [[2027, "Next year, 2027"], [2031, "In 5 years, 2031"], [2040, "When you retire, 2040"]]);
  assert.deepEqual(moveYears(2026, 2080, 2029).map((c) => c.value), [2027, 2029, 2031]);
  assert.deepEqual(moveYears(2026, 2080, 2031).map((c) => c.value), [2027, 2031]);
  assert.deepEqual(moveYears(2026, 2080, 2020).map((c) => c.value), [2027, 2031], "already retired");
  assert.deepEqual(moveYears(2026, 2029, null).map((c) => c.value), [2027], "the plan ends before 2031");
  // no help where the plan has no such account
  const plain = familyPlan(SF); plain.accounts = plain.accounts.filter((a) => !["a-roth", "a-401", "a-bk401"].includes(a.id));
  const rp = await sfDraw(plain);
  hapAdd(rp.root, "Move money between accounts").click();
  const fp = partOf(rp.root, "happenings").querySelector("form");
  assert.ok(!/Not Roth|What you save for retirement/.test(fp.textContent), fp.textContent);
  // no pair to move between: no chip (a plan with a 401(k) and a Roth only)
  assert.equal(movePair([{ id: "k", type: "401k" }, { id: "r", type: "roth" }]).fromId, null);
  assert.deepEqual(movePair([{ id: "c", type: "checking" }, { id: "k", type: "401k" }]), { from: [{ id: "c", type: "checking" }, { id: "k", type: "401k" }], into: [{ id: "c", type: "checking" }], fromId: "k", toId: "c" }, "a 401(k) into the bank");
  const lone = familyPlan(SF); lone.accounts = lone.accounts.filter((a) => !["a-chk", "a-sav", "a-brk"].includes(a.id));
  assert.equal(hapAdd((await sfDraw(lone)).root, "Move money between accounts"), undefined);
});

test("move money between accounts: adding one saves it, the green line names the new answer, the line says what moves, its tax and why; Remove has Undo", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  (await import("../../../qa/fixtures/fake-dom.mjs")).fullSelectors();   // "details.pj-settings", as a browser reads it
  const route = { rest: [], query: {} };
  const plan = familyPlan(SF), sav = plan.accounts.find((a) => a.id === "a-sav").name;
  const r = await sfDraw(plan, { route });
  hapAdd(r.root, "Move money between accounts").click();
  hapChip(r.root, "moveYear", /^In 5 years, 2031$/).click();
  assert.equal(hapChip(r.root, "moveYear", /^In 5 years, 2031$/).getAttribute("aria-pressed"), "true");
  hapSubmit(r.root, { amount: 8000 });
  assert.equal(r.saved.length, 1);
  assert.deepEqual(r.saved[0].retirement.happenings, [{ id: "h1", kind: "move", year: 2031, fromId: "a-sav", toId: "a-brk", amount: 8000 }]);
  const after = await sfDraw(r.saved[0], { route });
  const part = partOf(after.root, "happenings");
  assert.equal(part.open, true); assert.equal(part.querySelector(".fold-status").textContent, "1 set by you");
  assert.match(part.querySelector(".notice").textContent, new RegExp(`^Added: Move \\$8,000 from ${sav} to Brokerage in 2031\\. Your retirement answer: lasts to the end, with about \\$[\\d,]+ more left at 95 \\(today's dollars\\)\\.Undo$`));
  // (P6) the gain says where it comes from
  inOrder(part.textContent, [`Move $8,000 from ${sav} to Brokerage in 2031: no tax`, "more left at 95, because investments are assumed to grow more than savings.", "Edit", "Remove"]);
  assert.equal(part.all().some((e) => e.tagName === "BUTTON" && /Choose tax brackets/.test(e.textContent)), false, "bank money: no tax left out");
  assert.match(partOf(after.root, "how").textContent, /Moving money: money moved out of a 401\(k\) or IRA is taxed as income that year/);
  // Edit opens on the saved year (its chip on) and the amount
  part.all().find((e) => e.tagName === "BUTTON" && e.textContent === "Edit").click();
  assert.equal(hapChip(after.root, "moveYear", /^In 5 years, 2031$/).getAttribute("aria-pressed"), "true");
  // all of a 401(k) before 59½, a year typed: the tax and its extra 10% on the line; with the one simple tax rate the effect says
  // it may look better than it is, and one tap opens Retirement settings at How tax is worked out (M2, P1)
  const r2 = await sfDraw(familyPlan(SF), { route });
  hapAdd(r2.root, "Move money between accounts").click();
  hapChip(r2.root, "moveAll", /^All of it$/).click();
  hapChip(r2.root, "moveYear", /^Type my own$/).click();
  const own = partOf(r2.root, "happenings").all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "year");
  own.value = "2030"; own.dispatch("change");
  hapSubmit(r2.root, { fromId: "a-bk401", toId: "a-brk" });
  assert.deepEqual(r2.saved[0].retirement.happenings, [{ id: "h1", kind: "move", year: 2030, fromId: "a-bk401", toId: "a-brk" }], "All of it: no amount");
  const d2 = await sfDraw(r2.saved[0], { route }), p2 = partOf(d2.root, "happenings");
  assert.match(p2.textContent, /Move all of Bo's old 401\(k\) to Brokerage in 2030: about \$[\d,]+ by then \(today's dollars\), with about \$[\d,]+ of tax, \$[\d,]+ of it the extra 10% before 59½/);
  assert.match(p2.textContent, /left at 95, but with one simple tax rate the plan counts no tax on what investments earn, so this may look better than it is\./);
  assert.ok(!/flat rate|pre-tax withdrawals/.test(p2.textContent), "no tax words a layperson does not use");
  const go = p2.all().find((e) => e.tagName === "BUTTON" && e.textContent === "Choose tax brackets in Retirement settings ↓");
  assert.ok(go); assert.match(go.className, /secondary/);
  const settings = partOf(d2.root, "settings");
  assert.equal(settings.open, false);
  go.click();
  assert.equal(settings.open, true); assert.equal(settings.querySelector("details.pj-more").open, true, "More settings opened, where the box is");
  assert.equal(d2.saved.length, 0, "the tap changes nothing in the plan");
  // Remove, then Undo in the green line
  const r3 = await sfDraw(r.saved[0], { route });
  partOf(r3.root, "happenings").all().find((e) => e.tagName === "BUTTON" && e.textContent === "Remove").click();
  assert.equal(r3.saved[0].retirement.happenings, undefined);
  const gone = partOf((await sfDraw(r3.saved[0], { route })).root, "happenings");
  assert.match(gone.querySelector(".notice").textContent, new RegExp(`^Removed: Move \\$8,000 from ${sav} to Brokerage in 2031: no tax\\. Your retirement answer: .*Undo$`));
});

// (the words at the box are the kit's fieldError, drawn in a browser only: check()'s test above reads each sentence, the
// browser walk sees it at the box)
test("move money between accounts: no year, no amount (and not All of it), the same account twice, or $0, is refused and nothing is saved", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const r = await sfDraw(familyPlan(SF));
  hapAdd(r.root, "Move money between accounts").click();
  hapSubmit(r.root, { amount: 8000 });
  assert.equal(r.saved.length, 0, "no year picked");
  assert.match(partOf(r.root, "happenings").querySelector("form").textContent, /Pick the year the money moves\./);
  hapChip(r.root, "moveYear", /^Next year, 2027$/).click();
  hapSubmit(r.root, { amount: "" });
  assert.equal(r.saved.length, 0, "a blank amount is no longer all of it (M5)");
  hapSubmit(r.root, { fromId: "a-sav", toId: "a-sav", amount: 8000 });
  assert.equal(r.saved.length, 0, "the same account twice");
  hapSubmit(r.root, { fromId: "a-sav", toId: "a-brk", amount: 0 });
  assert.equal(r.saved.length, 0, "$0");
  hapSubmit(r.root, { fromId: "a-sav", toId: "a-brk", amount: 8000 });
  assert.equal(r.saved.length, 1, "then a good one saves");
  assert.equal(r.saved[0].retirement.happenings[0].year, 2027);
});

test("gy1 fix P3: once the person says their Expenses list is everything, the planned spending is theirs, not our estimate", async () => {
  const { spendingMark } = await import("./view.js");
  const est = { estimates: [{ key: "spending" }] };
  assert.equal(spendingMark(est, {}), " (our estimate)");
  assert.equal(spendingMark(est, { guide: { spendComplete: "2026-11-16" } }), " (from your Expenses list)");
  assert.equal(spendingMark({ estimates: [] }, { guide: { spendComplete: "2026-11-16" } }), "", "a figure set for retirement: no mark");
  assert.equal(spendingMark(null, null), "");
  // Ruth and Sam, after "That's everything" on the Dashboard
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  const p = retiredCouplePlan(); p.guide = { ...(p.guide ?? {}), spendComplete: "2026-11-16" };
  const first = await firstViewOf((await sfDraw(p)).root);
  assert.ok(first.includes("You plan to spend about $2,780 a month, from your Expenses list."), first.slice(0, 600));
  assert.ok(!first.includes("(our estimate)"));
});

// ---- z1 fix round, critic P3: the Social Security notice above an answer that stands without the figure
test("z1 fix P3, p8 (usability review 2026-11-26): the Social Security not counted yet is one row under the answer; calm while the money lasts without it, amber when it would change", async () => {
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  const { textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const r = await sfDraw(retiredCouplePlan());
  const row = r.root.all().find((e) => e.dataset?.ss !== undefined);
  assert.equal(row.tagName, "DIV", "a plain row, not a notice: the money lasts even without it");
  assert.doesNotMatch(row.className, /notice/);
  assert.equal(textOf(row), "Sam's Social Security is not counted yet. Add it › Sam won't get it");
  const text = textOf(r.root);
  assert.ok(text.indexOf("The money lasts") < text.indexOf("Sam's Social Security is not counted yet"), "the answer first, the row under it");
  assert.ok(row.querySelectorAll("a").some((a) => a.getAttribute("href") === "#/retirement/social-security" && textOf(a) === "Add it ›"));
  assert.ok(!r.root.all().some((e) => /\bbtn\b/.test(e.className ?? "") && /Social Security/.test(textOf(e))), "no button of its own");
  // short without it (spending three times as high): amber, the same words
  const high = retiredCouplePlan(); for (const x of high.expenses) x.amount *= 3;
  const h = (await sfDraw(high)).root.querySelectorAll("div").find((e) => /^notice /.test(e.className ?? "") && /Social Security is not counted yet/.test(textOf(e)));
  assert.match(h.className, /^notice warn/);
  assert.match(textOf(h), /^Sam's Social Security is not counted yet\. Add it › Sam won't get it$/);
  // "Sam won't get it" saves Get started's own "none", with the kit's Undo on the next drawing
  const route = { rest: [], query: {} };
  const r2 = await sfDraw(retiredCouplePlan(), { route });
  r2.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Sam won't get it").click();
  assert.equal(r2.saved.length, 1);
  const sam = (r2.saved[0].household.people ?? []).find((p) => p.name === "Sam");
  assert.equal(r2.saved[0].guide.setup.ss[sam.id], "none");
  const after = await sfDraw(r2.saved[0], { route });
  const n = after.root.querySelectorAll("div").find((e) => /^notice ok/.test(e.className ?? "") && /no Social Security for Sam/.test(textOf(e)));
  assert.ok(n, "the green line"); assert.match(textOf(n), /Undo$/);
  // the other retirement pages keep ss-notice.js as it is (not this track's file)
  const ui = await import("../../../core/ui/dom.js"), fmt = await import("../../../core/format.js");
  const { ssNotice } = await import("../ss-notice.js");
  const card = ssNotice({ ui, fmt: { ...fmt, today: () => SF }, plan: retiredCouplePlan(), store: { update() {} } });
  assert.match(textOf(card), /so this page looks worse than it is/);
});

test("More on this names where each row leads (ut/t4, j75, S17): a question, with its page's menu title under it or as the question", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  for (const [who, plan] of [["family", familyPlan(SF)], ["retired couple", retiredCouplePlan()]]) {
    const r = await sfDraw(plan);
    const more = r.root.all().find((e) => e.dataset?.links !== undefined);
    assert.ok(more, `${who}: More on this`);
    for (const a of more.querySelectorAll("a")) {
      const t = a.querySelector(".t").textContent, d = a.querySelector(".d")?.textContent ?? null;
      const [g, id] = a.getAttribute("href").replace(/^#\//, "").split("/");
      const { default: m } = await import(`../../${g}/${id}/module.js`);
      assert.ok(t.endsWith("?"), `${who}: "${t}" is a question`);
      // (the one row without its name yet: "If history repeated" under it took the family's first view over 160 words)
      if (id === "historical") { assert.equal(t, "What if history repeated?"); assert.equal(d, null); continue; }
      assert.ok(d === m.title || t === `${m.title}?`, `${who}: "${t}" names ${m.title} (under it: ${d})`);
    }
  }
});
