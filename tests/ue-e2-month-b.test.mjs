// tests/ue-e2-month-b.test.mjs -- usability review 2026-11-26, batch ue track e2 (second run): Forecast, Income statement and
// Budget lead with one sentence that answers, then the figures. One block per item, each pinning the words it puts on screen;
// no figure moves (tests/ue-e2-invariance.test.mjs compares every compute of these pages with the base).
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { withBankLines } from "../qa/fixtures/bank-lines.mjs";

const T = "2026-11-16";
const url = (id) => new URL(`../modules/cashflow/${id}/view.js`, import.meta.url).href;
const heroOf = (root) => root.all().find((e) => e.tagName === "SECTION" && e.className.includes("hero"));

// ---------------------------------------------------------------- 6. Forecast: the verdict first, one payday said once, labels
test("Forecast (6): the verdict is the headline, the lowest day in words; the choices are chips under the chart; the footnote one tap away", async () => {
  const { forecastWords, dayWords, howWords } = await import("../modules/cashflow/forecast/view.js");
  const money = (n) => `${n < 0 ? "-" : ""}$${Math.round(Math.abs(n)).toLocaleString("en-US")}`;
  assert.deepEqual(forecastWords({ lowest: { date: "2026-12-12", balance: 11242 }, start: 15700, end: 32458 }, { days: 90, today: T, money }),
    { head: "No shortfall in the next 90 days.", lede: "Your lowest day is Saturday, December 12, with $11,242." });
  assert.equal(forecastWords({ lowest: { date: "2026-12-12", balance: 900 }, start: 2000, end: 1000 }, { days: 90, drifts: true, today: T, money }).lede,
    "Your lowest day is Saturday, December 12, with $900. They end $1,000 lower than today.");
  assert.deepEqual(forecastWords({ shortfallDate: "2027-01-15", lowest: { date: "2027-01-15", balance: -6809 } }, { days: 90, today: T, money }),
    { head: "You run short on Friday, January 15, 2027.", lede: "At this pace your everyday accounts go below zero that day. Move money in before then, or push back a bill." });
  assert.equal(dayWords("2026-12-06", T, "short"), "Sun, Dec 6");
  assert.match(howWords({ sources: { found: 4, planned: 12, fromDebts: 1 }, takeHome: true }), /^4 regular payments found in your bank files, 12 from the Expenses and Income pages, 1 from the Debts page\. Pay counts as take-home/);
  const r = await renderPage(url("forecast"), withBankLines(familyPlan(T), 3), T);
  const text = r.text();
  assert.match(text, /^No shortfall in the next 90 days\. Your lowest day is \w+day, \w+ \d+, with \$[\d,]+\./);
  assert.ok(!r.root.all().some((e) => e.tagName === "SELECT"), "no select boxes between the answer and its figures");
  const chips = r.root.all().filter((e) => e.tagName === "BUTTON" && /\bchip\b/.test(e.className)).map((e) => textOf(e));
  assert.deepEqual(chips.slice(0, 3), ["30 days", "60 days", "90 days"]);
  assert.ok(chips.includes("All"), "accounts as chips when there is more than one");
  assert.ok(!text.includes("Right column"));
  const how = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how");
  assert.ok(how && !how.open && textOf(how).startsWith("How this is worked out"), "the footnote is in How this is worked out, shut");
  assert.ok(!text.includes("regular payments found"), "not on the first view");
});

test("Forecast (6): a payday found in the bank and pay typed on Income on the same rhythm is said once, as an amber line; figures as compute gives them", async () => {
  const { payTwice, twiceWords } = await import("../modules/cashflow/forecast/view.js");
  const ev = (name, amount, source, extra = {}) => ({ events: [{ name, amount, source, ...extra }] });
  const days = [ev("Payroll Deposit", 2322, "found"), ev("Ana's salary", 2888, "planned", { beforeTax: 3900 }), ev("Payroll Deposit", 2322, "found"), ev("Ana's salary", 2888, "planned", { beforeTax: 3900 })];
  assert.deepEqual(payTwice({ hasData: true, days }), { bank: ["Payroll Deposit"], typed: ["Ana's salary"] });
  assert.equal(payTwice({ hasData: true, days: days.filter((x) => x.events[0].source === "planned") }), null, "typed pay alone: nothing to say");
  assert.equal(payTwice({ hasData: true, days: [ev("Payroll Deposit", 2322, "found"), ev("Ana's salary", 2888, "planned", { beforeTax: 3900 })] }), null, "one of each is no rhythm");
  assert.equal(payTwice({ hasData: false }), null);
  assert.equal(twiceWords({ bank: ["Payroll Deposit"], typed: ["Ana's salary"] }), "One paycheck may be counted twice: your bank shows \"Payroll Deposit\" and Income has Ana's salary on the same rhythm. The figures below count both until you say.");
  // the family's one deposit stands for Bo's salary (compute paired them): no second count, and its rows say which (e2-P3)
  const r = await renderPage(url("forecast"), withBankLines(familyPlan(T), 3), T);
  assert.ok(!r.root.all().some((e) => /\bnotice warn\b/.test(e.className ?? "")), "no false alarm");
  assert.ok(r.text().includes("from your bank, counted as Bo's salary"));
  const fam = await renderPage(url("forecast"), familyPlan(T), T);
  assert.ok(!fam.root.all().some((e) => /\bnotice warn\b/.test(e.className ?? "")), "no bank file: no such line");
});

test("Forecast (6): chart labels: the lowest label stays inside the chart wherever the low day is", async () => {
  const { lowLabel } = await import("../modules/cashflow/forecast/view.js");
  const words = "lowest -$6,809, Jan 15";
  for (const px of [8, 100, 200, 300, 352]) {
    const at = lowLabel(px, words.length);
    const w = words.length * 6.3;
    const left = at.anchor === "start" ? at.x : at.x - w, right = at.anchor === "start" ? at.x + w : at.x;
    assert.ok(left >= 8 - 0.01 && right <= 352 + 0.01, `${px}: ${left}..${right}`);
  }
});
