import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, lastMonths, monthStats, RELIABLE, MIN_MONTHS, saveMonths } from "./compute.js";
import { rulesFor, mileageOn, THRESHOLDS } from "./data/rules.js";
import { compute as computeSelfEmployment } from "../../taxes/self-employment/compute.js";
import { compute as computeEstimated } from "../../taxes/estimated/compute.js";
import { familyPlan } from "../../../qa/fixtures/family-plan.mjs";
import { emptyPlan, migrate } from "../../../core/schema/migrate.js";

const TODAY = "2026-10-30";
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const VALS = [450, 900, 0, 600, 1200, 300, 700, 650, 0, 800, 1500, 500];
const withMonths = (vals, fn) => { const p = familyPlan(TODAY); const ms = lastMonths(TODAY); p.whatIfs = { sideIncome: { "i-side": { months: Object.fromEntries(ms.map((k, i) => [k, vals[i]])) } } }; if (fn) fn(p); return p; };

test("the last twelve whole months, oldest first, across a year end", () => {
  assert.deepEqual(lastMonths(TODAY), ["2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09"]);
  assert.deepEqual(lastMonths("2026-01-05", 3), ["2025-10", "2025-11", "2025-12"]);
});

test("the figures from the months: average, median, the amount reached in three months out of four, the spread", () => {
  const s = monthStats(VALS);
  assert.equal(s.n, 12); near(s.average, 7600 / 12); near(s.median, (600 + 650) / 2);
  assert.equal(s.low, 0); assert.equal(s.high, 1500); assert.equal(s.zeros, 2);
  assert.equal(s.reliable, 450); assert.equal(s.reached, 9, "at least 75% of the months reached it");
  assert.ok(VALS.filter((v) => v >= 500).length < RELIABLE * 12, "the next figure up is reached in fewer");
  const sd = Math.sqrt(VALS.reduce((t, x) => t + (x - 7600 / 12) ** 2, 0) / 12);
  near(s.spread, sd / (7600 / 12));
  // blanks are left out; few months still give the rule
  const few = monthStats([null, 100, "", 300, 200]);
  assert.equal(few.n, 3); assert.equal(few.reliable, 100, "with three months, the lowest");
  assert.equal(monthStats([]).n, 0); assert.equal(monthStats([0, 0, 0]).spread, null);
});

test("the cushion: the deepest the running shortfall went when paying yourself the average", () => {
  const s = monthStats(VALS, lastMonths(TODAY));
  // average 633.33: Oct +183, Nov -83 (100), Dec 733 (550)... deepest in June 2026 at 900
  near(s.cushion, 900, 1e-9); assert.equal(s.deepest, "2026-06");
  assert.equal(monthStats([500, 500, 500]).cushion, 0, "even months need no cushion");
  near(monthStats([0, 1000]).cushion, 500); assert.equal(monthStats([1000, 0], ["a", "b"]).deepest, null);
});

test("the family's photography: the reliable month against the Income page's figure", () => {
  const d = compute(withMonths(VALS), { today: TODAY });
  assert.equal(d.ready, true); assert.equal(d.items.length, 1);
  const it = d.items[0];
  assert.equal(it.id, "i-side"); assert.equal(it.monthly, 600); assert.equal(it.enough, true);
  assert.equal(it.countOn, 450); near(it.gap, 150);
  assert.equal(it.typedMonths.length, 12);
});

test("the share to set aside: the tax this income adds over what comes in, worked on the months' average", () => {
  const p = withMonths(VALS);
  const d = compute(p, { today: TODAY });
  // the tax is worked with the side income at its average ($633.33 a month), not the Income page's $600
  const avgPlan = withMonths(VALS, (q) => { Object.assign(q.income.find((x) => x.id === "i-side"), { amount: 7600 / 12, period: "monthly" }); });
  const se = computeSelfEmployment(avgPlan, { today: TODAY });
  assert.equal(d.setAside.onAverage, true);
  near(d.setAside.yearly, se.businessTax); near(d.setAside.rate, se.businessTax / 7600); near(d.setAside.quarter, se.businessTax / 4);
  assert.ok(d.setAside.rate > 0.25 && d.setAside.rate < 0.35, "22% income tax and 14.1% self-employment tax, less the deductions they bring");
  const st = compute(withMonths(VALS, (q) => { q.taxes.state = { rate: 0.05 }; }), { today: TODAY });
  // the state's rate on the profit less half the self-employment tax, as Small business works it (uy-y4, 2026-12-07; it was 0.05 x the whole profit)
  near(st.setAside.stateBase, se.net - se.half, 1e-6); near(st.setAside.state, 0.05 * (se.net - se.half), 1e-6);
  near(st.setAside.yearly, st.setAside.federal + 0.05 * (se.net - se.half), 1e-6); near(st.setAside.rate, st.setAside.yearly / 7600);
  // expenses on the Self-employment page lower the share of each payment
  const ex = compute(withMonths(VALS, (q) => { q.whatIfs.selfEmployment = { expenses: 3800 }; }), { today: TODAY });
  assert.ok(ex.setAside.rate < d.setAside.rate * 0.6);
  // pressing "Count on" does not lower the tax: it is still worked on the average
  const counted = withMonths(VALS, (q) => { q.income.find((x) => x.id === "i-side").amount = 450; });
  near(compute(counted, { today: TODAY }).setAside.yearly, d.setAside.yearly);
  // the whole return's quarterly payments come from the Estimated payments page, on the plan as it is (round 8, freelancer-2:
  // they used to be worked on the months' average, so the two pages gave different payments)
  const est = computeEstimated(p, { today: TODAY });
  assert.equal(d.estimates.needed, !!est.needsEstimates); assert.deepEqual(d.estimates.nextDue, est.nextDue ?? null);
});

test("near the $400 line the share does not jump: it is the year's tax over what came in", () => {
  const p = familyPlan(TODAY); p.income.find((x) => x.id === "i-side").amount = 35;   // $420 a year: 92.35% of it is under $400
  const d = compute(p, { today: TODAY });
  assert.ok(d.setAside.rate < 0.3, `rate ${d.setAside.rate}`);
});

test("a state with no rate is noted; last year's average rate is noted; nothing to set aside without a taxable business", () => {
  const p = withMonths(VALS, (q) => { q.household.state = "CA"; q.taxes.state = {}; });
  const d = compute(p, { today: TODAY });
  assert.equal(d.setAside.stateKnown, false); assert.ok(d.notes.some((n) => /State tax page/.test(n)));
  const prior = compute(withMonths(VALS, (q) => { q.household.state = "CA"; q.taxes.state = { priorTax: 5000, priorAgi: 160000 }; }), { today: TODAY });
  assert.equal(prior.setAside.stateAverage, true); assert.ok(prior.notes.some((n) => /average state rate/.test(n)));
  const untaxed = compute(withMonths(VALS, (q) => { q.income.find((x) => x.id === "i-side").taxable = false; }), { today: TODAY });
  assert.equal(untaxed.setAside, null);
});

test("fewer than three typed months: no figures from them", () => {
  const d = compute(withMonths([null, null, null, null, null, null, null, null, null, 300, 500, null]), { today: TODAY });
  assert.equal(d.items[0].stats.n, 2); assert.equal(d.items[0].enough, false); assert.equal(d.items[0].countOn, null);
  assert.equal(MIN_MONTHS, 3);
});

test("the year's rules: 1099-NEC from $2,000, 1099-K over $20,000 and 200 payments for apps, any amount for cards, 72.5 then 76 cents a mile", () => {
  const d = compute(withMonths(VALS), { today: TODAY });
  assert.equal(d.rules.form1099NEC, 2000); assert.deepEqual(d.rules.form1099K, { apps: { amount: 20000, payments: 200 }, cards: 0 }); assert.equal(d.rules.mileage, 0.76);
  assert.equal(d.rules.year, 2026); assert.equal(d.rules.stale, false);
  const next = compute(withMonths(VALS), { today: "2027-03-01" }).rules;
  assert.equal(next.year, 2026); assert.equal(next.stale, true, "2027's rules are not in the table yet");
  near(THRESHOLDS.seTax / THRESHOLDS.seBase, 433.13, 0.01);
  assert.equal(mileageOn("2026-03-01"), 0.725); assert.equal(mileageOn("2026-07-01"), 0.76); assert.equal(mileageOn("2025-08-01"), 0.7);
  assert.equal(rulesFor(2025).form1099NEC, 600); assert.equal(rulesFor(2030).form1099NEC, 2000);
});

test("not ready without a side income; one-off business income is left out", () => {
  assert.equal(compute(emptyPlan(), { today: TODAY }).ready, false);
  const p = familyPlan(TODAY); p.income = p.income.filter((x) => x.type !== "business");
  assert.equal(compute(p, { today: TODAY }).ready, false);
  p.income.push({ id: "x", name: "One sale", type: "business", personId: "p-bo", amount: 900, period: "once" });
  assert.equal(compute(p, { today: TODAY }).ready, false);
});

test("'count on' is kept apart: the month plans with it, every tax figure stays on the Income amount (round 4)", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { compute: income } = await import("../../cashflow/income/compute.js");
  const { compute: next } = await import("../../overview/next-best-action/compute.js");
  const { taxAnswer } = await import("../../taxes/withholding/compute.js");
  const { compute: estimated } = await import("../../taxes/estimated/compute.js");
  const { compute: statements } = await import("../../reports/statements/compute.js");
  const { compute: cashStatement } = await import("../../cashflow/statement/compute.js");
  const T = "2026-11-02";
  const before = familyPlan(T), after = familyPlan(T);
  const side = after.income.find((x) => x.id === "i-side");
  side.countOn = 300;   // $600 a month on average; plan the month with $300
  // the amount is untouched; the income compute says what is held back
  assert.equal(after.income.find((x) => x.id === "i-side").amount, before.income.find((x) => x.id === "i-side").amount);
  const ia = income(after, { today: T });
  assert.equal(ia.heldMonthly, side.amount - 300); assert.equal(ia.monthly, income(before, { today: T }).monthly);
  // the month is the careful one: the same as typing $300 as the income (less income, less tax set aside from it)...
  const nb = next(before, { today: T }).spare, na = next(after, { today: T }).spare;
  const typed300 = familyPlan(T); typed300.income.find((x) => x.id === "i-side").amount = 300;
  assert.ok(Math.abs(na.monthly - next(typed300, { today: T }).spare.monthly) < 0.01, `${na.monthly} vs ${next(typed300, { today: T }).spare.monthly}`);
  assert.equal(na.heldGross, side.amount - 300); assert.ok(na.held > 0 && na.held < na.heldGross, "held back after the tax on it");
  // ...while the tax lines stay the whole year's, as on every tax page
  assert.equal(na.federalTax, nb.federalTax); assert.equal(na.payrollTax, nb.payrollTax);
  assert.equal(taxAnswer(after, { today: T })?.totalTax, taxAnswer(before, { today: T })?.totalTax);
  assert.equal(estimated(after, { today: T }).nextDue?.amount, estimated(before, { today: T }).nextDue?.amount);
  // Side income knows what is on file
  assert.equal(compute(after, { today: T }).items.find((x) => x.id === "i-side").counted, 300);
  // the printable statements add up to the same month, and the cash-flow statement names the line
  const c = statements(after, { today: T }).cashflow;
  assert.ok(Math.abs(c.fromLiving - c.retirement - c.goals - c.debtExtra - c.net) < 0.01, "Left in cash follows from the lines");
  assert.ok(Math.abs(c.net - na.monthly * 12) < 0.01);
  const cs = cashStatement(after, { today: T });
  assert.ok(JSON.stringify(cs).includes("Uneven pay not counted on, after its tax (Side income)"));
});

test("count on: one rule everywhere; only repeating business pay, only below its amount (review 2026-11-02)", async () => {
  const { countedOn, compute: income, changeFrom } = await import("../../cashflow/income/compute.js");
  const { compute: next } = await import("../../overview/next-best-action/compute.js");
  const { compute: forecast } = await import("../../cashflow/forecast/compute.js");
  const { compute: health } = await import("../../overview/health-score/compute.js");
  const T = "2026-11-02";
  const line = { type: "business", amount: 600, period: "monthly", countOn: 300 };
  assert.equal(countedOn(line), 300);
  assert.equal(countedOn({ ...line, countOn: 700 }), null, "above the amount: the amount counts");
  assert.equal(countedOn({ ...line, countOn: 600 }), null, "at the amount: nothing held back");
  assert.equal(countedOn({ ...line, type: "salary" }), null, "a line changed to another kind drops it");
  assert.equal(countedOn({ ...line, period: "once" }), null);
  assert.equal(countedOn({ ...line, countOn: "" }), null); assert.equal(countedOn({ ...line, countOn: 0 }), 0, "nothing to count on is a figure");
  assert.equal(countedOn({ ...line, amount: 7200, period: "annual" }), 300, "a yearly figure is compared a month");
  // a figure above the amount moves nothing: Income, Next best action and the Forecast all stay on the $600
  const base = familyPlan(T), high = familyPlan(T);
  high.income.find((x) => x.id === "i-side").countOn = 700;
  assert.equal(income(high, { today: T }).heldMonthly, 0);
  assert.ok(Math.abs(next(high, { today: T }).spare.monthly - next(base, { today: T }).spare.monthly) < 0.01);
  const fh = forecast(high, { today: T }), fb = forecast(base, { today: T });
  assert.ok(Math.abs(fh.income - fb.income) < 0.01 && Math.abs(fh.end - fb.end) < 0.01, "the forecast never lands more than the Income amount");
  const low = familyPlan(T); low.income.find((x) => x.id === "i-side").countOn = 300;
  assert.ok(forecast(low, { today: T }).income < fb.income - 100, "a figure below it does land less");
  assert.equal(compute(high, { today: T }).items.find((x) => x.id === "i-side").counted, null);
  // a raise from a later date (review 2026-11-02, round 5): the pay that ends keeps the line's id, the new pay continues it
  // and carries the careful figure; the split itself is tested on Income (cashflow/income module.test.mjs)
  const ch = changeFrom({ id: "i-side", name: "Weekend photography", type: "business", amount: 600, period: "monthly", countOn: 300 }, { amount: 900, period: "monthly", startDate: "2027-01-01" }, T);
  assert.equal(ch.split, true); assert.equal(ch.old.id, "i-side"); assert.equal(ch.old.countOn, 300);
  assert.equal(ch.next.continues, "i-side"); assert.equal(ch.next.countOn, 300); assert.equal(countedOn(ch.next), 300, "still below the new $900");
  // on the start date Side income still has the months typed and the careful figure (the split as the Income page saves it)
  const split = familyPlan(T);
  const months = compute(split, { today: T }).months;
  split.whatIfs = { ...(split.whatIfs ?? {}), sideIncome: { "i-side": { months: Object.fromEntries(months.map((m) => [m, 500])) } } };
  const was = { ...split.income.find((x) => x.id === "i-side"), countOn: 300 };
  const s2 = changeFrom(was, { ...was, amount: 900, startDate: "2027-01-01" }, T);
  const i = split.income.findIndex((x) => x.id === "i-side");
  split.income[i] = s2.old; split.income.splice(i + 1, 0, { id: "new-pay", ...s2.next });
  for (const [day, id, monthly] of [[T, "i-side", 600], ["2027-01-15", "new-pay", 900]]) {
    const it = compute(split, { today: day }).items;
    assert.equal(it.length, 1); assert.equal(it[0].id, id); assert.equal(it[0].key, "i-side"); assert.equal(it[0].monthly, monthly);
    assert.equal(it[0].counted, 300); assert.ok(it[0].enough, `${day}: the typed months are there`);
    assert.ok(next(split, { today: day }).spare.held > 0, `${day}: the careful month goes on`);
  }
  assert.deepEqual(Object.keys(split.whatIfs.sideIncome), ["i-side"], "one record for both halves: nothing copied");
  // the saving share is on the careful month on both sides: counting on less never marks a saver down
  const careful = familyPlan(T); careful.income.find((x) => x.id === "i-side").countOn = 300;
  const nbC = next(careful, { today: T }).spare;
  const part = health(careful, { today: T }).parts.find((x) => x.id === "saving");
  const afterTax = nbC.gross - (nbC.businessCosts ?? 0) - nbC.federalTax - nbC.payrollTax - (nbC.stateTax ?? 0) - nbC.held;
  const saved = nbC.retirementSaving + nbC.goalSaving + (nbC.debtExtra ?? 0) + nbC.monthly;
  assert.match(part.detail, new RegExp(`About ${Math.round((saved / afterTax) * 100)}% of income after tax`));
  // Next best action's lines add up to the spare (the part held back is a line of its own)
  const sum = nbC.businessCosts + nbC.federalTax + nbC.payrollTax + nbC.stateTax + nbC.spending + nbC.retirementSaving + nbC.goalSaving + nbC.debtExtra + nbC.held + nbC.monthly;
  assert.ok(Math.abs(sum - nbC.gross) < 0.01);
});

test("a raise from a later date: count on and the months are one record for both halves (review 2026-11-02, round 5)", async () => {
  const { setCountOn, saveMonths } = await import("./compute.js");
  const { changeFrom } = await import("../../cashflow/income/compute.js");
  const { compute: next } = await import("../../overview/next-best-action/compute.js");
  const T = "2026-11-02";
  // the family's photography with twelve months typed, "Count on $X" tapped, then a raise to $900 from April saved on Income
  const p = familyPlan(T);
  const ms = compute(p, { today: T }).months;
  p.whatIfs = { ...(p.whatIfs ?? {}), sideIncome: { "i-side": { months: Object.fromEntries(ms.map((m) => [m, 500])) } } };
  setCountOn(p, compute(p, { today: T }).items[0], 400);
  const was = p.income.find((x) => x.id === "i-side");
  const ch = changeFrom(was, { ...was, amount: 900, startDate: "2027-04-01" }, T);
  const i = p.income.findIndex((x) => x.id === "i-side");
  p.income[i] = ch.old; p.income.splice(i + 1, 0, { id: "new-pay", ...ch.next });
  const lines = () => p.income.filter((x) => x.id === "i-side" || x.continues === "i-side");
  assert.deepEqual(lines().map((x) => x.countOn), [400, 400]);
  // months typed as they come, before the start date, under the line on screen: still there after it
  for (const [day, m] of [["2026-12-02", "2026-11"], ["2027-01-02", "2026-12"], ["2027-02-02", "2027-01"], ["2027-03-02", "2027-02"], ["2027-03-31", "2027-03"]]) {
    const it = compute(p, { today: day }).items;
    assert.equal(it.length, 1); assert.equal(it[0].id, "i-side");
    saveMonths(p, it[0], { [m]: 700 });
  }
  const after = compute(p, { today: "2027-04-15" }).items[0];
  assert.equal(after.id, "new-pay");
  assert.deepEqual(after.typedMonths, [500, 500, 500, 500, 500, 500, 500, 700, 700, 700, 700, 700], "the months typed before the start date stay");
  // "Count the full $600 again" before the start date: off on both halves, so it does not come back on the start date
  setCountOn(p, compute(p, { today: T }).items[0], null);
  assert.deepEqual(lines().map((x) => "countOn" in x), [false, false]);
  assert.equal(compute(p, { today: "2027-04-15" }).items[0].counted, null);
  assert.ok(next(p, { today: "2027-04-15" }).spare.held < 0.005, "the leftover figure counts the full amount after the start date too");
  // "Count on $300 instead": both halves; after the start date the new pay says it too
  setCountOn(p, compute(p, { today: T }).items[0], 300);
  assert.deepEqual(lines().map((x) => x.countOn), [300, 300]);
  assert.equal(compute(p, { today: "2027-04-15" }).items[0].counted, 300);
  // changed after the start date, on the new pay: the same record
  setCountOn(p, compute(p, { today: "2027-04-15" }).items[0], 350);
  assert.deepEqual(lines().map((x) => x.countOn), [350, 350]);
  // a line of the chain that is not repeating business pay keeps none; another income is never touched
  p.income.find((x) => x.id === "new-pay").type = "other";
  p.income.push({ id: "i-other", name: "Tutoring", type: "business", amount: 400, period: "monthly", countOn: 100 });
  setCountOn(p, { key: "i-side" }, 250);
  assert.equal("countOn" in p.income.find((x) => x.id === "new-pay"), false);
  assert.equal(p.income.find((x) => x.id === "i-side").countOn, 250);
  assert.equal(p.income.find((x) => x.id === "i-other").countOn, 100);
  // saveMonths keeps what was there and adds what is typed
  saveMonths(p, { key: "i-side" }, { "2027-04": 800 });
  assert.equal(p.whatIfs.sideIncome["i-side"].months["2027-04"], 800); assert.equal(p.whatIfs.sideIncome["i-side"].months["2026-11"], 700);
});

// ---- round 8, Batch 1 (freelancer-2): what to pay the IRS and by when comes from Estimated payments on the plan as it is
test("round 8 item 11: Side income and Estimated payments say the same 6,731 behind and 3,577 by January 15, typed months or not", async () => {
  const { freelancerPlan } = await import("../../../qa/fixtures/round8-households.mjs");
  const T8 = { today: "2026-11-06" };
  const p = freelancerPlan();
  const months = { "2025-11": 5200, "2025-12": 3800, "2026-01": 2000, "2026-02": 4500, "2026-03": 9800, "2026-04": 6200, "2026-05": 2400, "2026-06": 11000, "2026-07": 7300, "2026-08": 3100, "2026-09": 8600, "2026-10": 6100 };
  const typed = freelancerPlan(); typed.whatIfs = { sideIncome: { biz: { months } } };
  const e = computeEstimated(p, T8);
  for (const q of [p, typed]) {
    const d = compute(q, T8);
    assert.ok(Math.abs(d.estimates.overdue.amount - e.behind) < 0.01 && Math.abs(e.behind - 6731.45) < 0.01, `${d.estimates.overdue.amount}`);
    assert.equal(d.estimates.nextDue.due, "2027-01-15"); assert.ok(Math.abs(d.estimates.nextDue.amount - 3577.15) < 0.01);
    assert.equal(d.estimates.harbour, "90% of this year's");
  }
  // the months typed (70,000 a year on average) still shape the share to set aside
  assert.ok(compute(typed, T8).setAside.yearly < compute(p, T8).setAside.yearly);
});

// ---------------------------------------------------------------- the usability review of 2026-11-26 (track a2, item 8)
async function livePage(plan0, today = TODAY) {
  const { FakeElement, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const ui = await import("../../../core/ui/dom.js");
  const fmt = await import("../../../core/format.js");
  const { migrate } = await import("../../../core/schema/migrate.js");
  const view = await import("./view.js");
  view._reset();
  let cur = migrate(structuredClone(plan0));
  const page = { saves: 0, root: null };
  const store = { get: () => cur, update: (fn) => { const d = structuredClone(cur); fn(d); cur = d; page.saves++; } };
  page.draw = () => { page.root = new FakeElement("main"); view.render(page.root, { ui, fmt: { ...fmt, today: () => today }, plan: cur, route: { group: "career", id: "side-income", rest: [], query: {} }, module: { group: "career", id: "side-income" }, store }); return page; };
  page.plan = () => cur;
  page.part = (id) => page.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === id);
  page.text = (el = page.root) => textOf(el).replace(/\s+/g, " ").trim();
  page.open = () => Object.fromEntries(page.root.all().filter((e) => e.tagName === "DETAILS" && !e.closest(".form")).map((e) => [e.dataset.part ?? "by hand", e.hasAttribute("open")]));
  page.type = (vals) => { const ms = lastMonths(today); ms.forEach((m, i) => { const b = page.root.querySelector(`[name="${m}"]`); b.value = vals[i] === null ? "" : String(vals[i]); b.dispatch("input"); b.dispatch("change"); }); page.root.querySelector(`[name="${ms[0]}"]`).closest("form").dispatch("submit"); };
  return page.draw();
}

test("S11: with no month typed the twelve boxes are one shut row; a Save keeps it open; once there is an answer it is shut; what is saved is as before", async () => {
  const fmt = await import("../../../core/format.js");
  const page = await livePage(familyPlan(TODAY));
  assert.deepEqual(page.open(), { "months-i-side": false, forms: false }, "nothing typed: the twelve boxes wait one tap away");
  assert.equal(page.text(page.part("months-i-side").querySelector("summary")), "The last 12 months none typed ›");
  assert.equal(page.part("months-i-side").dataset.kind, "own");
  // (p5-side-income-open-12: the card asks how it comes in; the quick way's Save is the one filled button, "Up and down" shows
  // "Type each month", which opens the row; it replaced "Type the last 12 months")
  assert.ok(page.text().includes(`The Income page counts ${fmt.money(600, "USD")} a month. How does it come in?`));
  assert.equal(page.root.all().filter((e) => e.tagName === "BUTTON" && !(e.className ?? "").split(" ").some((c) => ["secondary", "chip", "link"].includes(c)) && !page.part("months-i-side").all().includes(e)).length, 1, "the quick way's Save; the row's own Save waits in the shut row");
  assert.ok(!page.text(page.root.all().find((e) => (e.className ?? "").includes("hero"))).includes("type the last 12"), "the hero says it no more");
  page.root.all().find((e) => e.tagName === "BUTTON" && e.dataset?.shape === "varies").dispatch("click");
  const ask = page.root.all().find((e) => e.tagName === "BUTTON" && page.text(e) === "Type each month");
  ask.click?.() ?? ask.dispatch?.("click");
  assert.equal(page.part("months-i-side").open, true, "the button opens the row");
  page.draw();
  // the tile is one: the share; the year's tax is one plain sentence under it
  const d = compute(page.plan(), { today: TODAY });
  const tax = page.root.all().find((e) => e.tagName === "SECTION" && page.text(e).startsWith("Tax to set aside"));
  assert.equal(tax.all().filter((e) => (e.className ?? "").split(" ").includes("stat")).length, 1);
  assert.ok(page.text(tax).includes(`${Math.round(d.setAside.rate * 100)}% Set aside from every payment self-employment and federal income tax, on what comes in before expenses`));
  // the year's tax moved to the hero while nothing is typed (p5-side-income-first-view): its figures are found there
  const hero = page.root.all().find((e) => (e.className ?? "").includes("hero"));
  assert.ok(page.text(hero).includes(`Set aside about ${fmt.money(Math.round(d.setAside.yearly / 12), "USD")} a month for tax from your ${fmt.money(600, "USD")}`));
  assert.ok(page.text(hero).includes(`That is about ${Math.round(d.setAside.rate * 100)}% of each payment, ${fmt.money(Math.round(d.setAside.yearly), "USD")} a year.`));
  assert.ok(!page.text(tax).includes("This income adds about"), "said once, in the hero");
  assert.ok(!page.text(tax).includes("This income adds $"), "the old tile's three pieces are gone");
  assert.equal(page.text(page.part("forms").querySelector("summary")), `Forms and records ${d.rules.year} rules ›`);
  // two months typed: saved by one update, exactly what saveMonths writes; the row stays open (its Save, then the wait)
  const two = [null, null, null, null, null, null, null, null, null, null, 400, 800];
  page.type(two); assert.equal(page.saves, 1);
  const want = migrate(familyPlan(TODAY)); saveMonths(want, d.items[0], Object.fromEntries(lastMonths(TODAY).map((m, i) => [m, two[i]])));
  assert.deepEqual(page.plan().whatIfs.sideIncome, want.whatIfs.sideIncome, "what is saved is unchanged");
  page.draw();
  assert.equal(page.open()["months-i-side"], true);
  assert.ok(page.text().includes("Months saved."));
  // a later visit with two months on file: open, the answer waits on these boxes
  const again = await livePage(page.plan());
  assert.equal(again.open()["months-i-side"], true);
  assert.equal(again.text(again.part("months-i-side").querySelector("summary")), "The last 12 months 2 months typed ›");   // p5-side-income-open-12: "N months typed"
  // twelve months on file: there is an answer, the row is shut, the forms row did not move
  const full = await livePage(withMonths(VALS));
  assert.deepEqual(full.open(), { "months-i-side": false, forms: false });
  assert.ok(full.text().includes("Count on"));
});
