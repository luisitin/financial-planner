// tests/ue-e2-fix-subscriptions.test.mjs -- usability batch ue, track e2, critics' round (e2-P4): Subscriptions' two hand-offs.
// "Type a subscription" is a form here (it landed on Expenses' summary with no box to type in), with an Undo; "Change
// Streaming on Expenses" opens that line's own form on Expenses with a way back (it opened the top of Expenses).
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf, FakeElement } from "../qa/fixtures/fake-dom.mjs";
import { emptyPlan } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";

const T = "2026-11-16";
const url = new URL("../modules/cashflow/subscriptions/view.js", import.meta.url).href;

test("Subscriptions (e2-P4): typing one here writes a line under Subscriptions, said with an Undo; the chips are in no label", async () => {
  const { subFrom, subAddedWords } = await import("../modules/cashflow/subscriptions/view.js");
  assert.deepEqual(subFrom({ name: " Streaming ", amount: "15.99", period: "monthly" }, "s1"), { id: "s1", name: "Streaming", category: "subscriptions", amount: 15.99, period: "monthly", inflates: true, essential: false });
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  assert.equal(subAddedWords({ name: "Streaming", amount: 15.99, period: "monthly" }, money, (n) => `$${n}`), "Added Streaming: $15.99 every month, $192 a year.");
  const r = await renderPage(url, emptyPlan(), T);
  const form = r.root.all().find((e) => e.tagName === "FORM");
  assert.ok(form, "the form is on the page, not on Expenses");
  const chips = form.all().filter((e) => e.tagName === "BUTTON" && /\bchip\b/.test(e.className || ""));
  assert.deepEqual(chips.map(textOf), ["Every month", "Once a year"]);
  const inLabel = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p.tagName === "LABEL") return true; return false; };
  assert.ok(chips.every((c) => !inLabel(c)));
  const box = (n) => form.all().find((e) => (e.tagName === "INPUT" || e.tagName === "SELECT") && e.getAttribute("name") === n);
  box("name").value = "Streaming"; box("amount").value = "15.99"; box("period").value = "monthly";
  form.dispatch("submit");
  assert.equal(r.saved.length, 1, "one change");
  const e = r.saved[0].expenses.at(-1);
  assert.deepEqual([e.name, e.category, e.amount, e.period], ["Streaming", "subscriptions", 15.99, "monthly"]);
  const next = await renderPage(url, r.saved[0], T);
  assert.match(next.text(), /Your subscriptions cost \$192 a year\./);
  assert.ok(next.text().includes("Added Streaming: $15.99 every month, $192 a year. Undo"));
  assert.ok(next.text().includes("+ Add another subscription"), "with something on the list the form folds behind an outlined button");
});

test("Subscriptions (e2-P4): the one typed line's button opens its own form on Expenses with a way back", async () => {
  const p = familyPlan(T);
  const typed = (p.expenses ?? []).filter((x) => x.category === "subscriptions" && x.period !== "once");
  assert.equal(typed.length, 1, "the family types one subscription");
  const r = await renderPage(url, p, T);
  const b = r.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === `Change ${typed[0].name} on Expenses`);
  assert.ok(b, "a button, not a link to Expenses' top");
  assert.ok(!r.root.all().some((e) => e.tagName === "A" && e.getAttribute("href") === "#/cashflow/expenses" && /Change/.test(textOf(e))));
  // the button runs ctx.go("cashflow", "expenses", [], { edit, back }), as the rows do; the fake page has no ctx.go, so the tap
  // is seen as that call
  const ctxGo = []; const { render } = await import("../modules/cashflow/subscriptions/view.js");
  {
    const ui = await import("../core/ui/dom.js"), fmt = await import("../core/format.js"), { migrate } = await import("../core/schema/migrate.js");
    const root = new FakeElement("main"), plan = migrate(structuredClone(p));
    render(root, { ui, fmt: { ...fmt, today: () => T }, plan, route: { rest: [] }, store: { get: () => plan, update: () => {} }, go: (...a) => ctxGo.push(a), computeOf: () => null });
    root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === `Change ${typed[0].name} on Expenses`).click();
    assert.deepEqual(ctxGo, [["cashflow", "expenses", [], { edit: typed[0].id, back: "cashflow/subscriptions" }]]);
  }
});
