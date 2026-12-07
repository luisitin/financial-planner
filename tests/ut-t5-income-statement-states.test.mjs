// tests/ut-t5-income-statement-states.test.mjs -- usability batch ut, track t5 (p2-income-statement-confident-zero): with no
// bank file, Income statement never states a planned figure for a side with nothing typed ("$0 goes out"), asks for that side
// with one filled button, and with both sides typed says the Dashboard's month in one sentence, the split in "The figures".
// The headline, Next best action's spare.monthly and Budget's "about $X is left each month" are pinned together.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { freelancerPlan } from "../qa/fixtures/round8-households.mjs";
import { emptyPlan } from "../core/schema/migrate.js";
import { compute as nba } from "../modules/overview/next-best-action/compute.js";
import { firstCard } from "../qa/first-view-lib.mjs";

const T = "2026-11-16";
const url = (g, id) => new URL(`../modules/${g}/${id}/view.js`, import.meta.url).href;
const IS = url("cashflow", "income-statement");
const heroOf = (root) => root.all().find((e) => e.tagName === "SECTION" && e.className.includes("hero"));
const h1Of = (root) => textOf(heroOf(root).children.find((c) => c.tagName === "H1"));
const ways = (root) => root.all().filter((e) => e.tagName === "A" && /\bbtn\b/.test(e.className || "")).map((e) => [textOf(e), /secondary/.test(e.className) ? "outlined" : "filled", e.getAttribute("href")]);
const num = (s) => Number(String(s).replace(/[^\d.]/g, ""));
const draw = (p, computeOf = { "overview/next-best-action": nba }) => { p.transactions = []; return renderPage(IS, p, T, { computeOf }); };
/** The figures part's rows: [label, value]. */
const rowsOf = (root) => {
  const det = root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "figures");
  assert.ok(det, "a 'The figures' part");
  return det.all().filter((e) => e.tagName === "LI").map((li) => [textOf(li.all().find((e) => e.className === "body")), num(textOf(li.all().find((e) => e.className === "st")))]);
};
/** Comes in, less every row before the last, is the last row within $3 (each row is rounded). */
const addsUp = (rows) => {
  const [[inLabel, gross], ...rest] = rows, [lastLabel, last] = rest.pop();
  assert.equal(inLabel, "Comes in before tax");
  assert.match(lastLabel, /^(Left over|Short)$/);
  const left = gross - rest.reduce((a, [, v]) => a + v, 0);
  assert.ok(Math.abs((lastLabel === "Short" ? -last : last) - left) <= 3, `${JSON.stringify(rows)} adds to ${left}`);
};

test("(a) income typed, nothing on Expenses (freelancer): no $0, asks for spending, 'Type what you spend' filled", async () => {
  const r = await draw(freelancerPlan());
  const hero = textOf(heroOf(r.root));
  assert.ok(!/\$0\b/.test(hero), hero);
  assert.equal(h1Of(r.root), "Add what you spend to see what you keep.");
  assert.match(hero, /^Add what you spend to see what you keep\. \$[\d,]+ a month comes in before tax, from your Income page; nothing is on your Expenses page yet\./);
  assert.deepEqual(ways(r.root), [["Type what you spend", "filled", "#/cashflow/expenses"], ["Import a bank file", "outlined", "#/transactions/import"]]);
  assert.ok(!r.root.all().some((e) => e.tagName === "DETAILS"), "no part");
});

test("(b) spending typed, no income: no $0, asks for income", async () => {
  const p = familyPlan(T); p.income = [];
  const r = await draw(p);
  const hero = textOf(heroOf(r.root));
  assert.ok(!/\$0\b/.test(hero), hero);
  assert.equal(h1Of(r.root), "Add what comes in to see what you keep.");
  assert.match(hero, /\$[\d,]+ a month goes out, from your Expenses page; nothing is on your Income page yet\./);
  assert.deepEqual(ways(r.root), [["Type what comes in", "filled", "#/cashflow/income"], ["Import a bank file", "outlined", "#/transactions/import"]]);
});

test("(c) the empty plan: what to add first, 'Type what comes in' filled", async () => {
  const r = await draw(emptyPlan());
  assert.equal(h1Of(r.root), "Add what comes in and what you spend to see what you keep.");
  assert.ok(!/\$/.test(textOf(heroOf(r.root))));
  assert.deepEqual(ways(r.root).map((w) => w.slice(0, 2)), [["Type what comes in", "filled"], ["Import a bank file", "outlined"]]);
});

test("(d') both typed, Next best action not there: both typed figures, the page's name, no part", async () => {
  const r = await draw(familyPlan(T), {});
  assert.equal(h1Of(r.root), "Income statement");
  assert.match(textOf(heroOf(r.root)), /From the Income and Expenses pages: \$[\d,]+ a month comes in before tax and \$[\d,]+ goes out\./);
  assert.ok(!/\$0\b/.test(textOf(heroOf(r.root))));
  assert.ok(!r.root.all().some((e) => e.tagName === "DETAILS"));
});

for (const [name, make] of [["family", () => familyPlan(T)], ["renterDebt", renterDebtPlan], ["retiredCouple", retiredCouplePlan]]) {
  test(`(d, f) ${name}: headline = Next best action's month = Budget's 'left each month'; the rows add up; first card at most 40 words, one filled`, async () => {
    const p = make(); p.transactions = [];
    const spare = nba(structuredClone(p), { today: T }).spare;
    const r = await draw(structuredClone(p));
    const m = h1Of(r.root).match(/^Your plan keeps about \$([\d,]+) a month\.$/);
    assert.ok(m, h1Of(r.root));
    assert.equal(num(m[1]), Math.round(spare.monthly));
    const b = await renderPage(url("cashflow", "budget"), structuredClone(p), T, { computeOf: { "overview/next-best-action": nba } });
    const bm = b.text().match(/about \$([\d,]+) is left each month/);
    assert.ok(bm, "Budget's start from Expenses says the month");
    assert.equal(num(bm[1]), num(m[1]));
    assert.match(textOf(heroOf(r.root)), /\. That is \$[\d,]+ a month before tax, less [a-z ,]+, from the Income and Expenses pages\./);
    const rows = rowsOf(r.root);
    addsUp(rows);
    assert.equal(rows[rows.length - 1][1], Math.round(spare.monthly));
    const fc = firstCard(r.root);
    assert.ok(fc.words <= 40, `${fc.words} words`);
    assert.equal(ways(r.root).filter((w) => w[1] === "filled").length, 1);
    assert.deepEqual(ways(r.root), [["See it on Expenses", "filled", "#/cashflow/expenses"], ["Import a bank file", "outlined", "#/transactions/import"]]);
  });
}

test("(e) other costs Next best action takes off (rentCosts) get a row, and the rows still add up", async () => {
  const s = { gross: 5000, federalTax: 400, payrollTax: 380, stateTax: 120, spending: 2500, retirementSaving: 300, goalSaving: 100, rentCosts: 300, careLost: 0 };
  s.monthly = s.gross - 900 - 2500 - 400 - 300;
  const r = await draw(familyPlan(T), { "overview/next-best-action": () => ({ ready: true, spare: s }) });
  const rows = rowsOf(r.root);
  assert.deepEqual(rows.find(([t]) => t === "Other costs"), ["Other costs", 300]);
  addsUp(rows);
  assert.match(textOf(heroOf(r.root)), /less tax, spending, saving and more, from/);
  assert.ok(firstCard(r.root).words <= 40);
});

test("a short month: 'Short' row and the part says '$X short'", async () => {
  const s = { gross: 3000, federalTax: 200, payrollTax: 230, spending: 2800, retirementSaving: 0, goalSaving: 66, monthly: -296 };
  const r = await draw(familyPlan(T), { "overview/next-best-action": () => ({ ready: true, spare: s }) });
  assert.equal(h1Of(r.root), "Your plan is about $296 short a month.");
  const rows = rowsOf(r.root);
  assert.deepEqual(rows[rows.length - 1], ["Short", 296]);
  addsUp(rows);
  assert.ok(r.text().includes("$296 short"));
});
