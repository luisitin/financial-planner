// tests/ue-e2-month.test.mjs -- usability batch ue, track e2 (2026-11-26): Your month's other pages lead with one sentence
// that answers, then the figures. One block per item; the words each page now says are pinned here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { withBankLines } from "../qa/fixtures/bank-lines.mjs";
import { emptyPlan } from "../core/schema/migrate.js";

const T = "2026-11-16";
const url = (id) => new URL(`../modules/cashflow/${id}/view.js`, import.meta.url).href;
const heroOf = (root) => root.all().find((e) => e.tagName === "SECTION" && e.className.includes("hero"));
const shutParts = (root) => root.all().filter((e) => e.tagName === "DETAILS" && !e.open);

// ---------------------------------------------------------------- 1. Bills: one headline with or without a bank file
test("Bills (1, 9): one headline with or without a bank file: the must-pay bills on Expenses plus the bank's regular charges not on Expenses yet, each once", async () => {
  const { billsOf, compute } = await import("../modules/cashflow/recurring/compute.js");
  const { compute: expenses } = await import("../modules/cashflow/expenses/compute.js");
  const { migrate } = await import("../core/schema/migrate.js");
  const fam = migrate(familyPlan(T)), bank = migrate(withBankLines(familyPlan(T), 3));
  const a = billsOf(compute(fam, { today: T }), expenses(fam, { today: T }));
  const b = billsOf(compute(bank, { today: T }), expenses(bank, { today: T }));
  assert.equal(Math.round(a.total), Math.round(expenses(fam, { today: T }).essentialMonthly), "no bank file: Expenses' own must-pay figure ($4,768)");
  assert.equal(Math.round(a.total), 4768);
  assert.ok(b.total >= a.total, `a bank file never makes the bills smaller: ${a.total} then ${b.total}`);
  for (const x of [a, b]) assert.ok(Math.abs(x.rows.reduce((s, r) => s + r.monthly, 0) - x.total) < 0.01, "the list adds up to the headline");
  const before = await renderPage(url("recurring"), familyPlan(T), T);
  const after = await renderPage(url("recurring"), withBankLines(familyPlan(T), 3), T);
  const h1 = (r) => textOf(heroOf(r.root).children.find((c) => c.tagName === "H1"));
  assert.equal(h1(before), "$4,768 a month in regular bills");
  assert.ok(/^\$4,[78]\d\d a month in regular bills$/.test(h1(after)), h1(after));
  assert.ok(textOf(heroOf(before.root)).includes("The bills you must pay, from your Expenses page."), textOf(heroOf(before.root)));
  // what is left out is said under the list, beside its total (e2-P10)
  assert.ok(before.text().includes("Not counted: \"Eating out\" and 3 more lines on Expenses, spending you can change."), before.text());
  assert.ok(before.text().includes("Mortgage payment"), "the mortgage is in the list");
  assert.ok(after.text().includes("Mortgage payment"), "and still with a bank file");
  const empty = await renderPage(url("recurring"), emptyPlan(), T);
  const btns = empty.root.all().filter((e) => e.tagName === "A" && /\bbtn\b/.test(e.className));
  assert.deepEqual(btns.map((e) => [textOf(e), /secondary/.test(e.className)]), [["Type your bills", false], ["Import a bank file", true]], "typing first, the bank file the outlined second way (item 10)");
});

// ---------------------------------------------------------------- 2. Budget: one tap takes every suggestion, with Undo
test("Budget (2): \"Use all N as my budget\" adds every suggestion in one change, says what it holds, and carries an Undo; each Use it takes every quick tap", async () => {
  const { compute } = await import("../modules/cashflow/budget/compute.js");
  const { migrate } = await import("../core/schema/migrate.js");
  const plan = withBankLines(familyPlan(T), 3);
  const d = compute(migrate(structuredClone(plan)), { today: T });
  assert.ok(d.suggestions.length > 1, "the bank file gives suggestions");
  const r = await renderPage(url("budget"), plan, T);
  const all = r.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === `Use all ${d.suggestions.length} as my budget`);
  assert.ok(all, "the button is there");
  assert.ok(!/secondary/.test(all.className), "it is the page's one filled button");
  const filled = r.root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && !/secondary|chip|link|ghost|danger/.test(e.className) && e.getAttribute("type") !== "submit");
  assert.equal(filled.length, 1, filled.map(textOf).join(" | "));
  all.click();
  assert.equal(r.saved.length, 1, "one change");
  const added = r.saved[0].budgets ?? [];
  assert.deepEqual(added.map((b) => [b.category, b.amount]).sort(), d.suggestions.map((s) => [s.category, s.average]).sort(), "every suggestion at its average");
  const total = d.suggestions.reduce((t, x) => t + x.average, 0);
  const { useWords } = await import("../modules/cashflow/budget/view.js");
  const fmt = await import("../core/format.js");
  assert.equal(useWords(d.suggestions, (n) => fmt.money(n)), `${d.suggestions.length} envelopes added, ${fmt.money(total)} a month in all. Tap one to change it.`);
  assert.equal(useWords([{ label: "Utilities", average: 138 }], (n) => fmt.money(n)), "Envelope added for Utilities: $138 a month.");
  const uses = r.root.all().filter((e) => e.tagName === "BUTTON" && textOf(e) === "Use it");
  assert.ok(uses.length > 0 && uses.every((b) => b.dataset?.taps === "repeat"), "every Use it takes a quick second tap");
});
