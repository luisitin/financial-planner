// tests/ue-e2-fix-paycheck.test.mjs -- usability batch ue, track e2, critics' round: Paycheck.
// e2-P6: the words name the fold that is on the page ("Set my own numbers"), never "Make it match my pay stub" or
// "Riley: W-4 and deductions". e2-P9 / e2-G3: the two-jobs line's way on is the notice's own 44 px button, not a small link.
// e2-P14: "Set my own numbers" shows how often you are paid and the two taxes on the stub; the W-4 and the deductions wait
// under the form's own "More options". e2-G4 / e2-P11: the two-earner headline adds the rounded lines and says "account".
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";

const T = "2026-11-16";
const url = new URL("../modules/cashflow/paycheck/view.js", import.meta.url).href;

test("Paycheck (e2-P6): every fold the words name is on the page", async () => {
  for (const plan of [renterDebtPlan(T), familyPlan(T), (() => { const p = renterDebtPlan(T); for (const i of p.income) if (i.type === "salary") { i.period = "annual"; i.amount = 48000; } return p; })()]) {
    const r = await renderPage(url, plan, T);
    const t = r.text();
    assert.ok(!t.includes("Make it match my pay stub"), "no such fold");
    assert.ok(!/W-4 and deductions"/.test(t), "no such fold");
    const titles = new Set(r.root.all().filter((e) => e.tagName === "SUMMARY").map((e) => textOf(e)));
    for (const m of t.matchAll(/under "([^"]+)"/g)) assert.ok([...titles].some((x) => x.startsWith(m[1])), `"${m[1]}" is a fold on the page: ${[...titles].join(" | ")}`);
  }
});

test("Paycheck (e2-P9, e2-P14, e2-G4): a button for the two-jobs line; three boxes first, the W-4 under More options", async () => {
  const { headWords } = await import("../modules/cashflow/paycheck/view.js");
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  assert.equal(headWords({ people: [{ monthly: 6257.4 }, { monthly: 4541.4 }] }, money), "About $10,798 lands in your account each month.", "6,257 + 4,541, as the lines say them");
  const r = await renderPage(url, familyPlan(T), T);
  const warn = r.root.all().find((e) => /\bnotice warn\b/.test(e.className || ""));
  assert.ok(warn, "the family's two-jobs line");
  assert.ok(!warn.all().some((e) => e.tagName === "A"), "no small link in the sentence");
  // (uw-w5: the line's way on is the page's one filled button right under it, no longer an outlined button of its own)
  assert.ok(!warn.all().some((e) => e.tagName === "BUTTON"), "no button of its own");
  const kids = warn.parentNode.children, b = kids[kids.indexOf(warn) + 1].all().find((e) => e.tagName === "A");
  assert.equal(textOf(b), "Check the tax from my pay \u203a");
  assert.match(b.className, /\bbtn\b/);
  const form = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "w4-p-ana").all().find((e) => e.tagName === "FORM");
  const more = form.all().find((e) => e.tagName === "DETAILS" && /\bform-more\b/.test(e.className || ""));
  assert.ok(more && !more.open, "More options, shut");
  assert.ok(textOf(more).startsWith("More options: the W-4 and deductions"));
  const named = (e) => e.getAttribute?.("name");
  const outside = form.all().filter((e) => ["INPUT", "SELECT"].includes(e.tagName) && named(e) && !more.all().includes(e)).map(named);
  assert.deepEqual(outside, ["paychecks", "federal", "state"]);
  assert.ok(more.all().some((e) => named(e) === "deductions") && more.all().some((e) => named(e) === "w4Status"));
});
