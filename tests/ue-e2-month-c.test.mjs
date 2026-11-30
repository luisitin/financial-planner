// tests/ue-e2-month-c.test.mjs -- usability review 2026-11-26, batch ue track e2 (third run): one meaning of "bills", the small
// ones (Bills' fold, typing first, Subscriptions, Irregular expenses' add, Sharing costs, fold labels) and removals with Undo.
// One block per item, each pinning the words it puts on screen; no figure moves (tests/ue-e2-invariance.test.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { emptyPlan } from "../core/schema/migrate.js";
import { recurringPlan } from "../modules/cashflow/recurring/module.test.mjs";

const url = (id) => new URL(`../modules/cashflow/${id}/view.js`, import.meta.url).href;
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || e.tagName === "A") && /\bbtn\b/.test(e.className || "") && !/secondary|chip/.test(e.className || ""));

// ---------------------------------------------------------------- 10b/10c. Subscriptions: typing first; the answer in words
test("Subscriptions (10b): with nothing yet, typing is the filled way and the bank file the outlined second; no 'transactions' or 'payee'", async () => {
  const r = await renderPage(url("subscriptions"), emptyPlan(), "2026-09-15");
  const t = r.text();
  // typing here, in the page's own form (e2-P4), then the bank file, outlined
  assert.ok(t.endsWith("Add it Or bring in a file from your bank: the page finds them by itself, the same shop and the same amount every month. Import a bank file"), t);
  assert.ok(!/transactions|payee/i.test(t), t);
  assert.deepEqual(filled(r.root).map((e) => textOf(e)), []);
  assert.ok(r.root.all().some((e) => e.tagName === "FORM"), "the form is on the page");
});

test("Subscriptions (10c): the headline is a sentence; no 'typed' pill; found rows say 'from your bank'; whole dollars stay whole; a quiet Not a subscription", async () => {
  const { headWords, detailWords, shortDay } = await import("../modules/cashflow/subscriptions/view.js");
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  const amount = (n) => (Math.round(n * 100) % 100 ? `$${n.toFixed(2)}` : `$${n}`);
  assert.equal(headWords(1236, money), "Your subscriptions cost $1,236 a year.");
  assert.equal(detailWords({ amount: 48, cadenceLabel: "every month", source: "typed", next: null }, { amount, today: "2026-11-11" }), "$48 every month");
  assert.equal(detailWords({ amount: 15.99, cadenceLabel: "every month", source: "found", next: "2026-12-07" }, { amount, today: "2026-11-11" }), "$15.99 every month · next Dec 7 · from your bank");
  assert.equal(detailWords({ amount: 15.49, cadenceLabel: "every month", source: "found", next: "2026-12-07" }, { amount, today: "2026-11-11", rise: 17.99 }), "$15.49 every month · now $17.99 · next Dec 7 · from your bank");
  assert.equal(shortDay("2027-01-07", "2026-11-11"), "Jan 7, 2027");
  const p = recurringPlan();
  p.expenses = [{ id: "e-sp", name: "Spotify", category: "subscriptions", amount: 10.99, period: "monthly", essential: false, inflates: true }];
  const r = await renderPage(url("subscriptions"), p, "2026-09-15");
  const t = r.text();
  assert.match(t, /^Your subscriptions cost \$[\d,]+ a year\./);
  assert.ok(!t.includes("typed"), t);
  assert.ok(t.includes("from your bank"), t);
  const quiet = r.root.all().filter((e) => e.tagName === "BUTTON" && textOf(e) === "Not a subscription");
  assert.ok(quiet.length >= 1 && quiet.every((b) => !/\bbtn\b|secondary/.test(b.className || "")), "a text-weight button, not an outlined one");
  assert.ok(t.includes("Change Spotify on Expenses"), "names the one typed line");
});

// ---------------------------------------------------------------- 11. Removals: at once, a green line naming it, Undo
test("Removals (11): Not a subscription hides at once with no pop-up; the green line names it with an Undo", async () => {
  const { hiddenWords } = await import("../modules/cashflow/recurring/view.js");
  assert.equal(hiddenWords("Gym Co", "subscription"), "Gym Co taken off this list and off Bills and regular payments. Your bank lines stay as they are.");
  const p = recurringPlan();
  const r = await renderPage(url("subscriptions"), p, "2026-09-15");
  const asked = [];
  const ui = await import("../core/ui/dom.js");
  const was = globalThis.confirm; globalThis.confirm = (q) => { asked.push(q); return false; };
  try { r.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Not a subscription").click(); } finally { globalThis.confirm = was; }
  assert.deepEqual(asked, [], "nothing asked first");
  assert.equal(r.saved.length, 1);
  assert.equal(r.saved[0].recurringIgnored.length, 1);
  const next = await renderPage(url("subscriptions"), r.saved[0], "2026-09-15");
  const line = next.root.all().find((e) => /\bnotice\b/.test(e.className || "") && /\bok\b/.test(e.className || ""));
  assert.match(textOf(line), /taken off this list and off Bills and regular payments\. Your bank lines stay as they are\. Undo$/);
  assert.ok(ui.undoable, "the kit's undoable carries the Undo");
});

// ---------------------------------------------------------------- look pass: Paycheck's shares read with amounts hidden
test("Paycheck (look pass): the shares of pay are percents, so they still say something when amounts are hidden", async () => {
  const { sharesWords } = await import("../modules/cashflow/paycheck/view.js");
  assert.equal(sharesWords({ taxes: 18, saved: 7, benefits: 0, net: 75 }), "Of your pay, 18% goes in tax, 7% into savings, and 75% reaches your account.");
  assert.equal(sharesWords({ taxes: 20, saved: 0, benefits: 3, net: 77 }), "Of your pay, 20% goes in tax, 3% to benefits, and 77% reaches your account.");
  assert.ok(!/\$/.test(sharesWords({ taxes: 1, saved: 1, benefits: 1, net: 97 })));
});

// ---------------------------------------------------------------- 10e. Sharing costs: the title fits one adult too; every row has a status
test("Sharing costs (10e): titled 'Sharing costs'; the quiet rows say 'what each keeps' and 'none yet'", async () => {
  const { default: m } = await import("../modules/cashflow/shared-costs/module.js");
  assert.equal(m.title, "Sharing costs");
  const r = await renderPage(url("shared-costs"), emptyPlan(), "2026-11-16");
  const st = r.root.all().filter((e) => e.tagName === "DETAILS" && e.dataset?.part === "bills").map((d) => textOf(d.querySelector(".fold-status")));
  assert.deepEqual(st, ["none yet"]);
});

// ---------------------------------------------------------------- 10d. Irregular expenses: add one here, not on Expenses
test("Irregular expenses (10d): the empty page holds its own add form (chips for how often); Add it writes one expense and says what it set aside, with Undo", async () => {
  const { costFrom, addedWords, ADD_PERIODS } = await import("../modules/cashflow/sinking-funds/view.js");
  assert.deepEqual(ADD_PERIODS.map(([, l]) => l), ["Once a year", "Every three months", "One time"]);
  assert.deepEqual(costFrom({ name: " Car insurance ", amount: "1200", period: "annual", startDate: "2027-03-01" }, "x1"),
    { id: "x1", name: "Car insurance", category: "insurance", amount: 1200, period: "annual", inflates: true, essential: false, nextDue: "2027-03-01" });
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  assert.equal(addedWords({ name: "Car insurance", amount: 1200, period: "annual" }, 100, money), "Added Car insurance: $1,200 once a year, $100 a month to set aside.");
  const r = await renderPage(url("sinking-funds"), emptyPlan(), "2026-11-16");
  const t = r.text();
  assert.ok(!t.includes("transactions"), t);
  const form = r.root.all().find((e) => e.tagName === "FORM");
  assert.ok(form, "the form is on the page");
  const chips = r.root.all().filter((e) => e.tagName === "BUTTON" && /\bchip\b/.test(e.className || "")).map((e) => textOf(e));
  assert.deepEqual(chips, ["Once a year", "Every three months", "One time"]);
  assert.ok(!r.root.all().some((e) => e.tagName === "A" && e.getAttribute("href") === "#/cashflow/expenses" && /\bbtn\b/.test(e.className || "") && !/secondary/.test(e.className)), "no filled hand-off to Expenses");
  const box = (n) => form.all().find((e) => (e.tagName === "INPUT" || e.tagName === "SELECT") && e.getAttribute("name") === n);
  box("name").value = "Car insurance"; box("amount").value = "1200"; box("period").value = "annual"; box("startDate").value = "2027-03-01";
  form.dispatch("submit");
  assert.equal(r.saved.length, 1, "one change");
  const e = r.saved[0].expenses.at(-1);
  assert.deepEqual({ name: e.name, amount: e.amount, period: e.period, nextDue: e.nextDue, startDate: e.startDate }, { name: "Car insurance", amount: 1200, period: "annual", nextDue: "2027-03-01", startDate: undefined });
  const next = await renderPage(url("sinking-funds"), r.saved[0], "2026-11-16");
  const n = next.text();
  assert.match(n, /\} Set aside \$100 a month/);   // after the page's scoped style
  assert.ok(n.includes("Added Car insurance: $1,200 once a year, $100 a month to set aside. Undo"), n);
  assert.ok(n.includes("+ Add another irregular cost"), "with something on the list, the form folds behind an outlined button");
});
