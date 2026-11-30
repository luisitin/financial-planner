// tests/ue-e2-fix-sinking.test.mjs -- usability batch ue, track e2, critics' round: Irregular expenses' own add form.
// e2-P2: the "How often" chips are not inside a <label> (a tap beside them pressed the first chip, "Once a year", unsaid).
// e2-G1: a yearly or quarterly cost's due date is its next due date (nextDue), never a start: Expenses counts it from today.
// e2-P11: the card says what it adds; the chosen chip is the light tint of Expenses' form.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { emptyPlan } from "../core/schema/migrate.js";

const T = "2026-11-16";
const url = new URL("../modules/cashflow/sinking-funds/view.js", import.meta.url).href;

test("Irregular expenses (e2-P2): no chip sits inside a label; the group is named How often", async () => {
  const r = await renderPage(url, emptyPlan(), T);
  const chips = r.root.all().filter((e) => e.tagName === "BUTTON" && /\bchip\b/.test(e.className || ""));
  assert.equal(chips.length, 3);
  const inLabel = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p.tagName === "LABEL") return true; return false; };
  assert.ok(chips.every((c) => !inLabel(c)), "a tap beside a chip presses nothing");
  const group = chips[0].parentNode;
  assert.equal(group.getAttribute("aria-label"), "How often");
  assert.ok(/\bfield\b/.test(group.parentNode.className) && group.parentNode.tagName === "DIV");
  assert.ok(textOf(group.parentNode).startsWith("How often"), "the words over the chips stay");
  assert.ok(r.text().includes("Add an irregular cost"));
  assert.ok(!r.root.all().some((e) => e.tagName === "H2" && textOf(e) === "Add one"));
  assert.ok(r.root.all().some((e) => e.tagName === "STYLE" && textOf(e).includes(".sf-root .chips .chip.on { background: var(--accent-soft)")));
});

test("Irregular expenses (e2-G1): a yearly cost with a due date counts on Expenses from today; a one-time one keeps its day", async () => {
  const { costFrom } = await import("../modules/cashflow/sinking-funds/view.js");
  const { compute: expenses } = await import("../modules/cashflow/expenses/compute.js");
  const { compute: funds } = await import("../modules/cashflow/sinking-funds/compute.js");
  const yearly = costFrom({ name: "Car insurance", amount: "1200", period: "annual", startDate: "2027-03-10" }, "c1");
  assert.equal(yearly.nextDue, "2027-03-10");
  assert.equal(yearly.startDate, undefined);
  const p = emptyPlan(); p.expenses = [yearly];
  const ex = expenses(p, { today: T });
  assert.equal(Math.round(ex.monthly), 100, "counted now: $100 a month");
  assert.equal(ex.active.length, 1);
  const f = funds(p, { today: T }).funds.find((x) => x.expenseId === "c1");
  assert.equal(Math.round(f.monthly), 100);
  assert.equal(f.next, "2027-03-10", "still due on the day typed");
  const once = costFrom({ name: "Roof", amount: "8000", period: "once", startDate: "2027-01-15" }, "c2");
  assert.deepEqual([once.startDate, once.nextDue], ["2027-01-15", undefined]);
  assert.equal(costFrom({ name: "Gifts", amount: "300", period: "annual" }, "c3").nextDue, undefined);
});
