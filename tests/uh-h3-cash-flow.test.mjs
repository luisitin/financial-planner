// tests/uh-h3-cash-flow.test.mjs -- usability review 2026-11-26, p7-cashflow-wall (track uh/h3): Year by year opens with its
// answer in a sentence, its two choices behind "Change the view", and on a phone the first five years as short records, the rest
// one tap away. Figures do not move (modules/retirement/cash-flow/module.test.mjs y2 invariance, tests/year-change-invariance).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";
import { render, headWords, whenWords, yearLine, yearDetail, viewStatus, VIEW_TITLE, FIRST_YEARS } from "../modules/retirement/cash-flow/view.js";
import { compute } from "../modules/retirement/cash-flow/compute.js";
import * as personas from "../qa/fixtures/setup-personas.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";

const T = "2026-11-16";
const money = (n) => fmt.money(n, "USD");
const patLee = () => personas.finishSetup("patLee", personas.patLee(T), T);
let visit = 0;
/** The page with a store that keeps what it saves, drawn again after each save as the shell does. A new route each time. */
function page(plan) {
  const s = { now: migrate(structuredClone(plan)), saves: 0, route: { rest: [], query: {}, name: `h3-${++visit}` } };
  s.store = { get: () => s.now, update: (fn) => { const d = structuredClone(s.now); fn(d); s.now = d; s.saves++; } };
  s.draw = () => { s.root = new FakeElement("main"); render(s.root, { ui, fmt: { ...fmt, today: () => T }, plan: s.now, route: s.route, store: s.store }); return s; };
  s.part = (id) => s.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === id) ?? null;
  s.narrow = () => s.root.all().find((e) => /\bcf-narrow\b/.test(e.className));
  s.firstList = () => s.narrow().children[0];
  s.row = (y) => s.root.all().find((e) => e.tagName === "LI" && e.dataset?.key === `y${y}`) ?? null;
  s.lede = () => textOf(s.root.querySelector(".hero").querySelector(".lede"));
  return s.draw();
}
const open = (el) => !!el && (el.open === true || el.hasAttribute?.("open"));

test("headline: the money lasts, to what year and age, and what comes out of savings in all", () => {
  const s = page(patLee());
  assert.equal(s.lede(), "The money lasts to 2062, when Pat is 97 and Lee is 95. You take $761,923 from savings in all.");
  assert.doesNotMatch(s.lede(), /years, from/, "no count of years that the list below does not show");
  const ruth = page(personas.finishSetup("ruth", personas.ruth(T), T));
  assert.match(ruth.lede(), /^The money lasts to 2049, when you are 95\. You take \$[\d,]+ from savings in all\.$/);
});

test("headline: the money runs out, when and at what age; not known yet; nothing taken", () => {
  const one = renterDebtPlan(); one.accounts.find((a) => a.type === "401k").balance = 1;
  assert.match(page(one).lede(), /^The money runs out in 2067, when you are 65\. You take \$[\d,]+ from savings in all\.$/);
  assert.equal(page(renterDebtPlan()).lede(), "Nothing is saved for retirement, so we can't say whether the money lasts yet. Once you start saving, add it and we can answer.");
  const d = { verdict: "on track", rows: [{ year: 2050, ages: [90] }], people: [{ name: "Ruth" }], totals: { withdrawn: 0 } };
  assert.equal(headWords(d, money), "The money lasts to 2050, when you are 90. Nothing is taken from savings.");
});

test("whenWords: one person, two named, a first person with no name, no age", () => {
  assert.equal(whenWords({ ages: [80] }, [{ name: "Ruth" }]), "when you are 80");
  assert.equal(whenWords({ ages: [70, 68] }, [{ name: "Ana" }, { name: "Bo" }]), "when Ana is 70 and Bo is 68");
  assert.equal(whenWords({ ages: [70, 68] }, [{ name: "Me" }, { name: "Bo" }]), "at age 70");
  assert.equal(whenWords({ ages: [] }, []), "");
});

test("a year's short line leaves out the $0 pieces; the rest is said first when the year is tapped", () => {
  const r = { retired: true, in: { income: 40000, contributions: 0, lines: [{ name: "Lee's pay" }] }, out: { spending: 34729, health: 5231, taxes: 0 }, from: { cash: 0, taxable: 0, deferred: 0, free: 0 }, rmd: 0 };
  assert.equal(yearLine(r, money), "Spending $34,729 · Income $40,000");
  assert.equal(yearDetail(r, money), "Spending includes $5,231 of health insurance. Income: Lee's pay.");
  const r2 = { ...r, in: { income: 0, contributions: 0, lines: [] }, out: { spending: 50000, health: 0, taxes: 1200 }, from: { cash: 1000, taxable: 0, deferred: 50200, free: 0 }, rmd: 8000 };
  assert.equal(yearLine(r2, money), "Spending $50,000 · From savings $51,200 · Tax $1,200");
  assert.equal(yearDetail(r2, money), "The law requires $8,000 to come out of pre-tax accounts this year.");
  assert.equal(yearLine({ retired: false, in: { contributions: 19500 } }, money), "Added to savings $19,500");
  assert.equal(yearLine({ retired: false, in: { contributions: 0 } }, money), "Savings grow");
  assert.equal(yearDetail({ retired: false, in: { lines: [] }, out: {} }, money), "");
});

test("Change the view: one quiet row, shut, holding both choices; its status says what differs from the usual", () => {
  assert.equal(viewStatus({ real: true, from: "retirement" }), "");
  assert.equal(viewStatus({ real: false, from: "retirement" }), "each year's dollars");
  assert.equal(viewStatus({ real: true, from: "all" }), "every year");
  assert.equal(viewStatus({ real: false, from: "all" }), "2 changed");
  const s = page(patLee());
  const view = s.part("view");
  assert.equal(open(view), false);
  assert.equal(textOf(view.querySelector("summary")), `${VIEW_TITLE} ›`);
  const sels = view.all().filter((e) => e.tagName === "SELECT").map((e) => e.getAttribute("aria-label"));
  assert.deepEqual(sels, ["Dollars", "Years"]);
  assert.equal(s.root.all().filter((e) => e.tagName === "SELECT").length, 2, "no choice outside the row");
  // the hero first, then the row, then the years
  const kids = s.root.querySelector(".cf-root").children.filter((e) => e.tagName !== "STYLE");
  assert.match(kids[0].className, /\bhero\b/); assert.ok(kids[1].dataset?.parts !== undefined);
  // every year: the status says so, and the row is open on that drawing
  const years = view.all().find((e) => e.getAttribute?.("aria-label") === "Years");
  years.value = "all"; years.dispatch("change");
  assert.equal(textOf(s.part("view").querySelector(".fold-status")), "every year");
  assert.equal(open(s.part("view")), true);
  assert.equal(s.saves, 0);
  const back = s.part("view").all().find((e) => e.getAttribute?.("aria-label") === "Years");
  back.value = "retirement"; back.dispatch("change");
});

test("on a phone: the first five years as short records, the others behind one row; the wide table keeps every year", () => {
  const s = page(patLee());
  const d = compute(s.now, { today: T });
  const retired = d.rows.filter((r) => r.retired);
  const first = s.firstList().children;
  assert.equal(first.length, FIRST_YEARS);
  assert.deepEqual(first.map((li) => li.dataset.key), ["y2030", "y2031", "y2032", "y2033", "y2034"]);
  assert.equal(textOf(first[0]), "2030 · ages 65 and 63 $616,372 left Spending $34,729 · Income $40,000");
  const more = s.part("years");
  assert.equal(open(more), false);
  assert.equal(textOf(more.querySelector("summary")), `${retired.length - 5} more years to 2062 ›`);
  assert.equal(more.all().filter((e) => e.tagName === "LI").length, retired.length - 5);
  assert.equal(s.root.querySelector(".only-wide").all().filter((e) => e.tagName === "TR").length - 1, retired.length, "the table: a row for each year");
  assert.match(textOf(s.root.querySelector(".cf-totals")), /^Over the whole plan: \$2,014,080 of guaranteed income, \$761,923 taken from savings, \$113,446 of tax on withdrawals\.$/);
});

test("a year behind the row changes as before: tap, Spend more, Save; it then stays in sight with its mark, its green line and Undo; Remove too", () => {
  const s = page(familyPlan(T));
  assert.ok(!s.firstList().children.some((li) => li.dataset.key === "y2070"), "2070 is behind the row at first");
  s.row(2070).querySelector(".cf-row").click();
  const panel = s.row(2070).querySelector(".cf-panel");
  assert.match(textOf(panel), /Change this year: Spend more Spend less Money coming in once A big cost once Close$/);
  assert.equal(s.saves, 0, "opening writes nothing");
  s.row(2070).all().find((e) => e.tagName === "BUTTON" && e.textContent === "Spend more").click();
  const form = s.row(2070).querySelector("form");
  form.querySelector('[name="amount"]').value = "400"; form.reset = () => {}; form.dispatch("submit");
  assert.deepEqual(s.now.retirement.happenings, [{ id: "h1", kind: "spend", year: 2070, untilYear: 2070, monthly: 400 }]);
  s.draw();
  assert.ok(s.firstList().children.some((li) => li.dataset.key === "y2070"), "the changed year is in sight now, in its place");
  const row = s.row(2070);
  assert.equal(row.querySelector(".pill").textContent, "changed");
  assert.match(textOf(row.querySelector(".notice")), /^Saved\. Your retirement answer: .* Undo$/);
  assert.equal(open(s.part("years")), false, "no part opened by the save");
  row.querySelector(".cf-row").click();
  s.row(2070).all().find((e) => e.tagName === "BUTTON" && e.textContent === "Remove").click();
  assert.equal(s.now.retirement.happenings, undefined, "Remove takes the line out");
  s.draw();
  assert.match(textOf(s.row(2070).querySelector(".notice")), /^Removed: Spending goes up \$400 a month in 2070\./);
});

test("a year the money does not cover stays in sight in red; the run of empty years follows the row", () => {
  const one = renterDebtPlan(); one.accounts.find((a) => a.type === "401k").balance = 1;
  const s = page(one);
  const li = s.row(2067);
  assert.ok(s.firstList().children.includes(li));
  assert.match(textOf(li), /short this year$/);
  const lists = s.narrow().children;
  assert.match(textOf(lists.at(-1)), /^2068 to 2097 \$0 left nothing left; about \$[\d,]+ short every year$/);
});
