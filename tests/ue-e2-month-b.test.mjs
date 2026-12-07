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
  // (usability batch uy, track y3: How starts with what was typed, on purpose)
  assert.match(howWords({ sources: { found: 4, planned: 12, fromDebts: 1 }, takeHome: true }), /^Built from 12 bills and pay items you typed and 1 debt payment and 4 regular payments found in your bank files\. Pay counts as take-home/);
  const r = await renderPage(url("forecast"), withBankLines(familyPlan(T), 3), T);
  const text = r.text();
  // (usability batch uy, track y3: the lowest day here, $15,480 six days out, barely dips, so the biggest day out is said, on purpose)
  assert.match(text, /^No shortfall in the next 90 days\. Your cash barely dips\. The biggest day out is \w+day, \w+ \d+, \d{4}: \$[\d,]+ goes out\./);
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

// ---------------------------------------------------------------- 7. Income statement: one sentence, signs that mean one thing
test("Income statement (7): the typical month is the headline in one sentence; plan versus real in words, no signs; bars accent and grey", async () => {
  const { statementWords, gapWords } = await import("../modules/cashflow/income-statement/view.js");
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  assert.deepEqual(statementWords({ average: { net: 2125, in: 4571, out: 2446, months: 6 } }, money),
    { head: "In a typical month you keep $2,125.", lede: "$4,571 comes in and $2,446 goes out, from your last 6 full months of bank files." });
  assert.equal(statementWords({ average: { net: -300, in: 2000, out: 2300, months: 1 } }, money).head, "In a typical month you spend $300 more than comes in.");
  assert.equal(statementWords({ average: { net: -300, in: 2000, out: 2300, months: 1 } }, money).lede, "$2,000 comes in and $2,300 goes out, from your last full month of bank files.");
  assert.deepEqual(statementWords({ average: null, totals: { net: 900, in: 3000, out: 2100 }, rows: [{}] }, money),
    { head: "So far you have kept $900.", lede: "$3,000 came in and $2,100 went out over 1 month of bank files, not counting moves between your own accounts." });
  assert.equal(gapWords("in", -6827, money), "Your bank shows $6,827 a month less coming in than your plan says.");
  assert.equal(gapWords("out", -3381, money), "You spend $3,381 a month less than your plan says.");
  assert.equal(gapWords("out", 120, money), "You spend $120 a month more than your plan says.");
  assert.equal(gapWords("in", 0.4, money), "What comes in matches your plan.");
  const r = await renderPage(url("income-statement"), withBankLines(familyPlan(T), 3), T);
  const h1 = heroOf(r.root)?.children.find((c) => c.tagName === "H1");
  assert.match(textOf(h1), /^In a typical month you (keep|spend) \$[\d,]+/);
  const text = r.text();
  assert.doesNotMatch(text, /[+-]\$[\d,]+/, "no signed money on the page: kept and short say it");
  assert.doesNotMatch(text, /unfiled|Green bar|Red bar/);
  const fig = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "figures");
  assert.ok(fig && !fig.open, "the totals over every month are one tap away");
  const coloured = r.root.all().filter((e) => e.tagName === "SPAN" && /var\(--(ok|bad)\)/.test(e.getAttribute?.("style") ?? ""));
  assert.equal(coloured.length, 0, "no green or red bar for ordinary months");
});

// ---------------------------------------------------------------- 8. Budget: the start from Expenses leads; "$55 over"
test("Budget (8): no envelope and no bank file: one sentence, one filled button, the bank file the outlined second way, the rows under it", async () => {
  const { EXP_HEAD, expLede, EXP_ENVELOPE } = await import("../modules/cashflow/budget/view.js");
  assert.equal(EXP_HEAD, "Give each kind of spending a limit.");
  assert.equal(expLede(12, "$5,826"), "Your Expenses page has 12 kinds of spending, $5,826 a month. Start from those and change any.");
  const p = familyPlan(T); p.budgets = []; p.transactions = [];
  const r = await renderPage(url("budget"), p, T);
  const hero = heroOf(r.root);
  assert.equal(textOf(hero.children.find((c) => c.tagName === "H1")), EXP_HEAD);
  const words = textOf(hero);
  assert.ok(words.includes(EXP_ENVELOPE) && !words.includes("null"), words);
  const btns = hero.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))));
  assert.deepEqual(btns.map((e) => [textOf(e), /secondary/.test(e.className)]), [["Use these as my budget", false], ["Import a bank file instead", true]]);
  const filled = r.root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && !/secondary|chip|fold|link/.test(e.className ?? ""));
  assert.equal(filled.length, 1, "one filled button on the page");
  assert.ok(!r.text().includes("Start from your expenses"), "said once, in the hero");
  assert.ok(r.text().includes("What becomes your budget"));
});

test("Budget (8): an envelope that is over says \"$55 over\", no minus and no second pill; unsorted spending says Not sorted yet with Sort it; the fast note only when a row is fast", async () => {
  const { leftWords } = await import("../modules/cashflow/budget/view.js");
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  assert.equal(leftWords(-55, money), "$55 over");
  assert.equal(leftWords(40, money), "$40 left");
  assert.equal(leftWords(-0.001, money), "$0 left");
  const p = withBankLines(familyPlan(T), 3);
  p.budgets = [{ id: "b1", category: "transport", amount: 100, period: "monthly", rollover: false }, { id: "b2", category: "groceries", amount: 5000, period: "monthly", rollover: false }];
  const r = await renderPage(url("budget"), p, T, { route: { rest: [], query: { month: "2026-10" } } });   // a whole month of bank lines
  const text = r.text();
  assert.doesNotMatch(text, /-\$[\d,]+ left/);
  assert.match(text, /\$[\d,]+ over/);
  assert.ok(!r.root.all().some((e) => e.tagName === "SPAN" && /\bpill\b/.test(e.className) && textOf(e) === "over"), "no pill \"over\" beside the red figure");
  if (text.includes("Uncategorized") || text.includes("Not sorted yet")) {
    assert.ok(!text.includes("Uncategorized"));
    // the whole row is the way to sort it (e2-P9: the link alone was 52 by 19)
    const row = r.root.all().find((e) => e.tagName === "LI" && e.getAttribute("role") === "link" && textOf(e).includes("Not sorted yet"));
    assert.ok(row && textOf(row).includes("Sort it"), "the Not sorted yet row is one tap target");
    assert.ok(!r.root.all().some((e) => e.tagName === "A" && textOf(e).startsWith("Sort it")), "no small link inside it");
  }
  const fast = r.root.all().some((e) => /\bpill\b/.test(e.className ?? "") && textOf(e) === "spending fast");
  assert.equal(text.includes("\"Spending fast\" means"), fast, "the note only beside a row that carries it");
});
