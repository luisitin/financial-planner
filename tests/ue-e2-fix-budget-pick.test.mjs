// tests/ue-e2-fix-budget-pick.test.mjs -- usability batch ue, track e2, critics' round (e2-P1): taking the bank's suggestions
// one at a time keeps the list under the thumb. The green line of one "Use it" goes at the foot of the suggestions, never at
// the top of the page (where it pulled the page up and the next "Use it" was a screen and a half away), and "Use all" sits
// under the list, so nothing above the rows grows after the first tap.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { withBankLines } from "../qa/fixtures/bank-lines.mjs";

const T = "2026-11-16";
const url = new URL("../modules/cashflow/budget/view.js", import.meta.url).href;
const okLines = (root) => root.all().filter((e) => /\bnotice\b/.test(e.className || "") && /\bok\b/.test(e.className || ""));

test("Budget (e2-P1): one Use it says its line at the foot of the suggestions, with Undo; nothing new above the rows", async () => {
  const r = await renderPage(url, withBankLines(familyPlan(T), 3), T);
  r.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Use it").click();
  assert.equal(r.saved.length, 1);
  const next = await renderPage(url, r.saved[0], T);
  const card = next.root.all().find((e) => e.tagName === "SECTION" && textOf(e).startsWith("Suggested from your last months"));
  assert.ok(card, "the suggestions are still there");
  const line = okLines(next.root)[0];
  assert.ok(line, "a green line");
  assert.match(textOf(line), /^Envelope added for .+: \$[\d,]+ a month\. Undo$/);
  assert.ok(!next.root.children.includes(line), "not at the top of the page");
  assert.ok(card.all().includes(line), "in the suggestions card");
  const kids = card.children;
  const list = kids.findIndex((e) => e.tagName === "UL");
  const all = kids.findIndex((e) => e.all().some((b) => b.tagName === "BUTTON" && /^Use all \d+ as my budget$/.test(textOf(b))));
  assert.ok(list >= 0 && all > list, "Use all comes after the rows, so the rows do not move down after the first tap");
});
