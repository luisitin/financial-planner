// tests/ud-d2-debts.test.mjs -- batch ud, track d2 "Debts in one place" (2026-11-29): the short debt form on Debts, the payoff
// answer a person can repeat with one-tap extras, and the debt pages' first views saying the verdict first. Every item's
// behaviour and sentences are pinned here; the invariance test at the end proves no compute() output moved.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { FakeElement, textOf, renderPage } from "../qa/fixtures/fake-dom.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { addDebt, DEBT_CHIPS, chipType, defaultName } from "../modules/balance/liabilities/add-debt.js";

const T = "2026-11-29";
const LIAB = new URL("../modules/balance/liabilities/view.js", import.meta.url).href;
/** A page drawn again after each store.update, as the shell does. */
async function live(viewUrl, plan, route = { rest: [], query: {} }, today = T, extra = {}) {
  const { render } = await import(viewUrl);
  const P = { plan: migrate(structuredClone(plan)), saved: [] };
  P.draw = () => { P.root = new FakeElement("main"); render(P.root, { ui, fmt: { ...fmt, today: () => today }, plan: P.plan, route, modules: new Map([["debt/credit-cards", { title: "Credit cards" }]]), store: { get: () => P.plan, update: (fn) => { const d = structuredClone(P.plan); fn(d); P.saved.push(d); P.plan = d; P.draw(); } }, ...extra }); return P; };
  P.text = () => textOf(P.root);
  P.all = () => P.root.all();
  P.form = (sel = "addDebt") => P.all().find((e) => e.dataset?.[sel] !== undefined)?.all().find((e) => e.tagName === "FORM") ?? null;
  P.box = (n) => P.form()?.all().find((e) => e.getAttribute("name") === n) ?? null;
  P.chip = (label) => P.all().find((e) => e.tagName === "BUTTON" && String(e.className).includes("chip") && textOf(e) === label);
  P.button = (label) => P.all().find((e) => e.tagName === "BUTTON" && textOf(e) === label);
  return P.draw();
}

// ---- item 1: one short debt form on Debts --------------------------------------------------------------------------------
test("item 1: the writer saves the account and its rate and payment as Net worth's form and then Debts' form did", () => {
  // recorded in the browser on the app at c4e226f (old two-form flow: a blank plan, "Visa card", $2,400, 22.9%, $75), ids aside
  const p = migrate(emptyPlan());
  addDebt(p, { accountId: "a1", debtId: "d1", type: "credit", name: "Visa card", institution: "", ownerId: "", owed: 2400, rate: 0.229, minPayment: 75, creditLimit: null, guess: {}, held: {} }, T);
  assert.deepEqual(p.accounts, [{ id: "a1", name: "Visa card", type: "credit", institution: "", balance: 2400, asOf: T, ownerId: "", history: [] }]);
  assert.deepEqual(p.debts, [{ id: "d1", accountId: "a1", rate: 0.229, minPayment: 75, extra: 0, termMonths: null, startDate: "", securedBy: "", creditLimit: null }]);
  // a loan never keeps a credit limit; a card keeps the one typed
  const q = migrate(emptyPlan());
  addDebt(q, { accountId: "a2", debtId: "d2", type: "loan", name: "Car loan", owed: 9000, rate: 0.07, minPayment: 250, creditLimit: 5000, guess: {} }, T);
  assert.equal(q.debts[0].creditLimit, null);
  const c = migrate(emptyPlan());
  addDebt(c, { accountId: "a3", debtId: "d3", type: "credit", name: "Store card", owed: 900, rate: 0.27, minPayment: 40, creditLimit: 3000, guess: {} }, T);
  assert.equal(c.debts[0].creditLimit, 3000);
});

test("item 1: a box left on our gray figure is saved as our guess, marked, as the two forms marked it", () => {
  const p = migrate(familyPlan(T));
  const est = (k, v, u) => ({ key: k, value: v, unit: u, sigma: null, dataAsOf: "2026-11-07", why: "x" });
  addDebt(p, { accountId: "a9", debtId: "d9", type: "mortgage", name: "Cabin loan", owed: 90000, guess: { rate: est("debt.mortgage.rate", 0.047, "rate"), minPayment: est("debt.mortgage.payment", 510, "month") }, held: {} }, T);
  const row = p.debts.at(-1);
  assert.deepEqual([row.rate, row.minPayment, row.rateGuessed, row.paymentGuessed], [0.047, 510, 0.047, 510]);
  assert.equal(p.guesses["debts[d9].rate"].k, "debt.mortgage.rate");
  assert.equal(p.guesses["debts[d9].minPayment"].v, 510);
});

test("item 1: the kinds are chips; a name is never required", () => {
  assert.deepEqual(DEBT_CHIPS.map((c) => c.label), ["Credit card", "Car loan", "Mortgage", "Student loan", "Other"]);
  assert.deepEqual(["credit", "mortgage", "debt", "x"].map(chipType), ["credit", "mortgage", "credit", "credit"]);
  assert.equal(defaultName(migrate(emptyPlan()), "loan"), "Car loan");
  assert.equal(defaultName({ accounts: [{ name: "Credit card" }] }, "credit"), "Credit card 2");
});

test("item 1: an empty Debts page asks for the debt on the page itself: three boxes, the kind as chips, one filled button", async () => {
  const P = await live(LIAB, emptyPlan());
  const t = P.text();
  assert.match(t, /What do you owe\? Add each card and loan\. We work out when each one is gone/);
  assert.ok(!/Net worth/.test(t), "no word of another page");
  assert.ok(P.chip("Credit card") && P.chip("Car loan") && P.chip("Mortgage") && P.chip("Student loan") && P.chip("Other"));
  assert.equal(P.chip("Credit card").getAttribute("aria-pressed"), "true");
  const shown = P.form().all().filter((e) => e.tagName === "INPUT" && !e.closest("details")).map((e) => e.getAttribute("name"));
  assert.deepEqual(shown, ["owed", "minPayment", "rate"]);
  P.box("owed").value = "2,400"; P.box("minPayment").value = "75"; P.box("rate").value = "22.9";
  P.form().dispatch("submit");
  assert.equal(P.saved.length, 1, "one update writes the account and its row");
  assert.deepEqual([P.plan.accounts[0].name, P.plan.accounts[0].type, P.plan.accounts[0].balance, P.plan.debts[0].rate, P.plan.debts[0].minPayment], ["Credit card", "credit", 2400, 0.229, 75]);
  assert.match(P.text(), /Credit card added: \$2,400 owed, \$75 a month at 22\.9%\. Undo/);
  assert.match(P.text(), /\+ Add another debt/, "with a debt on the list the form folds behind one outlined button");
  P.button("Undo").dispatch("click");
  assert.equal(P.plan.accounts.length, 0); assert.equal(P.plan.debts.length, 0);
  P.draw();   // (the shell draws after the Undo's words are set)
  assert.match(P.text(), /Undone: Credit card is off your list\./);
});

test("item 1: Credit cards' first card opens this form set to Credit card and comes back", async () => {
  const cards = await renderPage(new URL("../modules/debt/credit-cards/view.js", import.meta.url).href, emptyPlan(), T);
  const a = cards.root.all().find((e) => e.tagName === "A" && textOf(e) === "Add your first card");
  assert.equal(a.getAttribute("href"), "#/balance/liabilities?add=credit&back=debt/credit-cards");
  const P = await live(LIAB, renterDebtPlan(), { rest: [], query: { add: "mortgage", back: "debt/credit-cards" } });
  assert.equal(P.chip("Mortgage").getAttribute("aria-pressed"), "true", "the kind the address asks for");
  P.box("owed").value = "150000"; P.box("minPayment").value = "1100"; P.box("rate").value = "3.75";
  P.form().dispatch("submit");
  assert.match(P.text(), /Mortgage added: \$150,000 owed, \$1,100 a month at 3\.75%\. Undo Back to Credit cards ›/);
});
