// tests/ue-e2-fix-budget-percent.test.mjs -- usability batch ue, track e2, critics' round: Budget (50/30/20).
// e2-P7: the move buttons are verbs ("Count as a want"); the headline is not said again in bold under the bars, only what is
// new (the largest bills). e2-P11: money neither spent nor saved in plain words. e2-P13: "what comes in after tax", and the
// fold says why it is more than the Paycheck page's take-home.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";

const T = "2026-11-16";
const url = new URL("../modules/cashflow/budget-percent/view.js", import.meta.url).href;

test("Budget (50/30/20) (e2-P7, e2-P13): the verdict once; under the bars only what is new; verbs on the buttons", async () => {
  const { verdictCase, versusPaycheck, unlistedWords } = await import("../modules/cashflow/budget-percent/view.js");
  assert.equal(unlistedWords("$3,884"), "$3,884 a month is not spent or saved anywhere in your plan: it counts as saved here.");
  assert.match(versusPaycheck, /more than the Paycheck page's take-home/);
  const r = await renderPage(url, renterDebtPlan(T), T);
  const h1 = textOf(r.root.all().find((e) => e.tagName === "H1"));
  assert.match(h1, /of what comes in after tax/);
  assert.ok(!r.text().includes("take-home pay"), "one name for the month after tax");
  const bold = r.root.all().find((e) => e.tagName === "B");
  if (/must-pay bills take \d+%.*over the usual/.test(h1)) {
    assert.ok(bold, "something new under the bars");
    assert.match(textOf(bold), /^Your largest: /, "the largest bills, not the verdict again");
    assert.ok(!/take \d+% of/.test(textOf(bold)));
  }
  const buttons = r.root.all().filter((e) => e.tagName === "BUTTON").map(textOf);
  assert.ok(buttons.includes("Count as a want") && buttons.includes("Count as a need"), buttons.join(" | "));
  assert.ok(!buttons.some((b) => /must-pay bill/.test(b)));
  const month = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "month");
  assert.ok(textOf(month).includes(versusPaycheck), "the fold says why it differs from Paycheck");
  // the family: verdict "within", the card says the split once
  const f = await renderPage(url, familyPlan(T), T);
  assert.equal(verdictCase({ saving: { short: 0 }, month: { afterTax: 1 }, buckets: [{ key: "needs", status: "ok" }, { key: "wants", status: "ok" }, { key: "savings", status: "ok" }] }), "within");
  assert.ok(f.text().includes("Within your split: needs"));
});
