// tests/ue-e2-fix-empty.test.mjs -- usability batch ue, track e2, critics' round (e2-P12): Where the money goes and Income
// statement with no bank file answer from the plan ("Your plan says $5,826 a month goes out."), typing is the filled way and
// the bank file the outlined second; a blank plan says what to type first.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { emptyPlan } from "../core/schema/migrate.js";
import { compute as nba } from "../modules/overview/next-best-action/compute.js";

const T = "2026-11-16";
const url = (id) => new URL(`../modules/cashflow/${id}/view.js`, import.meta.url).href;
const heroOf = (root) => root.all().find((e) => e.tagName === "SECTION" && e.className.includes("hero"));
const ways = (root) => root.all().filter((e) => e.tagName === "A" && /\bbtn\b/.test(e.className || "")).map((e) => [textOf(e), /secondary/.test(e.className) ? "outlined" : "filled", e.getAttribute("href")]);

test("Where the money goes (e2-P12): no bank file, Expenses typed: the plan's figure and its biggest line; Expenses filled, bank file outlined", async () => {
  const { planWords } = await import("../modules/cashflow/spending/view.js");
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  assert.deepEqual(planWords({ monthly: 5826, active: [{ name: "Groceries", monthly: 953 }, { name: "Mortgage payment", monthly: 1980 }] }, money),
    { typed: true, head: "Your plan says $5,826 a month goes out.", lede: "The most goes to Mortgage payment, $1,980 a month. Bring in a file from your bank to see where it really went, by kind and by shop." });
  const p = familyPlan(T); p.transactions = [];
  const r = await renderPage(url("spending"), p, T);
  assert.match(textOf(heroOf(r.root)), /^Your plan says \$[\d,]+ a month goes out\. The most goes to Mortgage payment/);
  assert.deepEqual(ways(r.root), [["See it on Expenses", "filled", "#/cashflow/expenses"], ["Import a bank file", "outlined", "#/transactions/import"]]);
  const blank = await renderPage(url("spending"), emptyPlan(), T);
  assert.equal(textOf(heroOf(blank.root).children.find((c) => c.tagName === "H1")), "Add what you spend to see where it goes.");   // ut-t6: what to do first, in one sentence
  assert.deepEqual(ways(blank.root).map((w) => w.slice(0, 2)), [["Type what you spend", "filled"], ["Import a bank file", "outlined"]]);
});

test("Income statement (e2-P12): no bank file: what the plan keeps (the Dashboard's figure) leads; Expenses filled, bank file outlined", async () => {
  const { keepWords } = await import("../modules/cashflow/income-statement/view.js");
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  assert.equal(keepWords(2124, money), "Your plan keeps about $2,124 a month.");
  assert.equal(keepWords(-296, money), "Your plan is about $296 short a month.");
  const p = familyPlan(T); p.transactions = [];
  const r = await renderPage(url("income-statement"), p, T, { computeOf: { "overview/next-best-action": nba } });
  // the lede is one sentence since ut/t5 (p2-income-statement-confident-zero); the split is in "The figures"
  assert.match(textOf(heroOf(r.root)), /^Your plan (keeps about \$[\d,]+ a month|is about \$[\d,]+ short a month)\. That is \$[\d,]+ a month before tax/);
  assert.deepEqual(ways(r.root), [["See it on Expenses", "filled", "#/cashflow/expenses"], ["Import a bank file", "outlined", "#/transactions/import"]]);
  const blank = await renderPage(url("income-statement"), emptyPlan(), T);
  assert.deepEqual(ways(blank.root).map((w) => w.slice(0, 2)), [["Type what comes in", "filled"], ["Import a bank file", "outlined"]]);
  assert.ok(!/transactions/i.test(blank.text()));
});

test("Income statement (e2-P11): 'Not sorted yet', and no 'transactions' on the month rows", async () => {
  const { withBankLines } = await import("../qa/fixtures/bank-lines.mjs");
  const r = await renderPage(url("income-statement"), withBankLines(familyPlan(T), 3), T);
  const t = r.text();
  assert.ok(!t.includes("Uncategorized"));
  assert.ok(t.includes("Not sorted yet"));
  assert.ok(!/\d transactions/.test(t), "payments, not transactions");
});
