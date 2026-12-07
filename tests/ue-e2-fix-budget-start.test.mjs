// tests/ue-e2-fix-budget-start.test.mjs -- usability batch ue, track e2, critics' round: Budget with no bank file.
// e2-P8: "Use these as my budget" carries an Undo, as its twin "Use all" does, and its green line says only what is new.
// e2-P11: the blank plan's line beside the outlined bank-file button reads as the second way.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { emptyPlan } from "../core/schema/migrate.js";

const T = "2026-11-16";
const url = new URL("../modules/cashflow/budget/view.js", import.meta.url).href;
const okLines = (root) => root.all().filter((e) => /\bnotice\b/.test(e.className || "") && /\bok\b/.test(e.className || ""));

test("Budget (e2-P8): Use these as my budget has an Undo and names only the new envelopes", async () => {
  const { fromExpensesWords } = await import("../modules/cashflow/budget/view.js");
  assert.equal(fromExpensesWords(12, "$5,826"), "12 envelopes made from your Expenses page, $5,826 a month. Tap one to change it.");
  assert.equal(fromExpensesWords(1, "$90"), "1 envelope made from your Expenses page, $90 a month. Tap one to change it.");
  const p = familyPlan(T); p.budgets = []; p.transactions = [];
  const r = await renderPage(url, p, T);
  r.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Use these as my budget").click();
  assert.equal(r.saved.length, 1);
  const n = r.saved[0].budgets.length;
  assert.ok(n > 1);
  const next = await renderPage(url, r.saved[0], T);
  const line = okLines(next.root)[0];
  assert.ok(line);
  assert.match(textOf(line), new RegExp(`^${n} envelopes made from your Expenses page, \\$[\\d,]+ a month\\. Tap one to change it\\. Undo$`));
  assert.ok(!textOf(line).includes("Spending against them"), "the hero says that already");
});

test("Budget (e2-P11): a blank plan says the bank file as the second way", async () => {
  const t = (await renderPage(url, emptyPlan(), T)).text();
  // (uu-u3: the sentence became two outlined links, the two ways in; changed on purpose)
  assert.ok(t.includes("Type what you spend Import a bank file"), t);
  assert.ok(!t.includes("Import a bank file first"));
});
