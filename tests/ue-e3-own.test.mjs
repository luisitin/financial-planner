// tests/ue-e3-own.test.mjs -- batch ue, track e3 (What you own and your home): the behaviour and the sentences this track changed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { compute as worthOf } from "../modules/balance/net-worth/compute.js";
import { compute as liquidityOf } from "../modules/balance/liquidity/compute.js";
import { render as netWorth, ownOweWords, usualDate, cashLine } from "../modules/balance/net-worth/view.js";

const T = "2026-11-16";
const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
function household() {
  const p = emptyPlan();
  p.household.people = [{ id: "a", name: "Ana", role: "self", birthDate: "1988-01-01" }];
  p.accounts.push(
    { id: "h", name: "House", type: "property", balance: 380000, asOf: "2026-11-11" },
    { id: "c", name: "Checking", type: "checking", balance: 4200, asOf: "2026-11-11" },
    { id: "s", name: "Savings", type: "savings", balance: 11500, asOf: "2026-10-01" },
    { id: "m", name: "Mortgage", type: "mortgage", balance: 265000, asOf: "2026-11-11" },
    { id: "v", name: "Visa card", type: "credit", balance: 6400, asOf: "2026-11-11" });
  p.expenses.push({ id: "e1", name: "Rent", category: "housing", amount: 2000, period: "monthly", essential: true });
  return p;
}
/** Net worth drawn with a store that keeps its changes and draws again, as the app does. */
function page(plan, query = {}) {
  const P = { plan: migrate(structuredClone(plan)), saved: [], asked: [] };
  const route = { rest: [], query };
  const keys = { "balance/net-worth": (p, o) => worthOf(p, o), "balance/liquidity": (p, o) => liquidityOf(p, o) };
  P.draw = () => {
    P.root = new FakeElement("main");
    netWorth(P.root, { ui: { ...ui, confirm: (t) => { P.asked.push(t); return true; } }, fmt: { ...fmt, today: () => T }, plan: P.plan, route,
      computeOf: (k, o = {}) => keys[k]?.(P.plan, { today: T, ...o }) ?? null,
      store: { get: () => P.plan, update: (fn) => { const d = structuredClone(P.plan); fn(d); P.saved.push(d); P.plan = d; P.draw(); } }, redraw: () => P.draw() });
    return P;
  };
  P.text = () => textOf(P.root);
  P.rows = () => P.root.all().filter((e) => e.classList?.contains("nw-row"));
  P.row = (name) => P.rows().find((li) => textOf(li.querySelector(".rec-title")) === name);
  P.button = (t, within = P.root) => within.all().find((e) => e.tagName === "BUTTON" && textOf(e) === t);
  return P.draw();
}

test("Net worth, first view: the figure, one sentence of what it is made of, the rest one quiet row; no Edit or Delete on a phone row", () => {
  assert.equal(ownOweWords({ assets: 395700, liabilities: 271400 }, money), "You own $395,700 and owe $271,400.");
  assert.equal(ownOweWords({ assets: 4200, liabilities: 0 }, money), "You own $4,200 and owe nothing.");
  assert.equal(ownOweWords({ assets: 0, liabilities: 900 }, money), "You own nothing on file yet and owe $900.");
  const P = page(household());
  const hero = P.root.all().find((e) => e.dataset?.nwHero !== undefined);
  assert.match(textOf(hero), /You own \$395,700 and owe \$271,400\./);
  const more = hero.all().find((e) => e.tagName === "DETAILS");
  assert.equal(more.dataset.part, "numbers"); assert.equal(more.hasAttribute("open"), false, "shut");
  assert.match(textOf(more.querySelector("summary")), /^2 more numbers/);
  const narrow = P.root.all().find((e) => e.tagName === "DIV" && String(e.className) === "only-narrow");
  assert.equal(narrow.all().filter((e) => e.tagName === "BUTTON").length, 0, "a row is one tap: no buttons on it");
  assert.deepEqual(narrow.all().filter((e) => e.tagName === "H3").map(textOf), ["What you own", "What you owe"]);
  // the usual day said once; a row from another day says its own
  assert.equal(usualDate(["2026-11-11", "2026-11-11", "2026-10-01", null]), "2026-11-11");
  assert.equal(usualDate(["2026-11-11"]), null, "one row: no usual day");
  assert.match(textOf(narrow), /^Balances as of 11\/11\/2026\. Tap one to change it\./);
  assert.match(textOf(narrow), /Savings \$11,500 › Savings or money market as of 10\/1\/2026/);
  assert.doesNotMatch(textOf(P.row("Checking")), /as of/);
  // the way on: questions, never this page
  assert.match(P.text(), /More on this What do my debts cost\? › How long would my cash last\? › What could I be worth in ten years\? › Everything on one page, to print ›/);
});

test("Net worth: the cash figure is Cash on hand's own (one function, one figure on both pages)", () => {
  const p = migrate(household());
  const q = liquidityOf(p, { today: T });
  const c = cashLine({ computeOf: (k, o) => (k === "balance/liquidity" ? liquidityOf(p, o) : null) }, worthOf(p, { today: T }), { ...fmt, today: () => T }, "USD");
  assert.equal(c.value, fmt.money(q.now, "USD"));
  assert.match(c.sub, /^covers .* of the bills you have to pay/);
  assert.equal(c.href, "#/balance/liquidity");
  // with no such answer (a stand-in), the old figure: what is cash or easy to sell
  const d = worthOf(p, { today: T });
  assert.equal(cashLine({}, d, { ...fmt, today: () => T }, "USD").value, fmt.money(d.liquid, "USD"));
});

test("Net worth: a tapped row opens its own form right under it; Cancel puts the row back alone", () => {
  const P = page(household());
  const li = P.row("Checking");
  li.dispatch("click");
  const next = li.parentNode.childNodes[li.parentNode.childNodes.indexOf(li) + 1];
  assert.ok(next?.classList?.contains("rec-form"), "the form is the next item of the list");
  assert.ok(next.all().find((e) => e.getAttribute?.("name") === "balance"), "with the balance box");
  assert.ok(P.button("Remove Checking", next), "and its Remove");
  assert.equal(P.root.all().filter((e) => e.tagName === "FORM").length, 1, "one form open");
  P.button("Cancel", next).dispatch("click");
  assert.equal(P.root.all().filter((e) => e.classList?.contains("rec-form")).length, 0);
  // ?edit=<id> (another page sends here): the same form, under its row
  const Q = page(household(), { edit: "s" });
  const s = Q.row("Savings");
  assert.ok(s.parentNode.childNodes[s.parentNode.childNodes.indexOf(s) + 1]?.classList?.contains("rec-form"));
});

test("e3-P1: each row's form is named for its account, so typing left in one is kept for that account (core/place.js reads the name)", () => {
  const P = page(household());
  const formIn = (li) => li.parentNode.childNodes[li.parentNode.childNodes.indexOf(li) + 1];
  P.row("Checking").dispatch("click");
  const a = formIn(P.row("Checking")).all().find((e) => e.classList?.contains("nw-edit"));
  assert.equal(a?.getAttribute("aria-label"), "Change Checking", "the form's section names the account, as the old heading 'Edit Checking' did");
  assert.ok(a.all().some((e) => e.tagName === "FORM"), "the form sits in that section");
  assert.equal(a.all().filter((e) => /^H[1-4]$/.test(e.tagName)).length, 0, "no heading inside that would name it otherwise");
  P.row("Savings").dispatch("click");
  const b = formIn(P.row("Savings")).all().find((e) => e.classList?.contains("nw-edit"));
  assert.equal(b?.getAttribute("aria-label"), "Change Savings", "another row: another name, so the two forms are never the same form");
  assert.equal(P.root.all().filter((e) => e.tagName === "FORM").length, 1, "still one form open");
});

test("e3-P13/G6: a second tap on the open row shuts it, and the row says whether it is open", () => {
  const P = page(household());
  const li = P.row("Checking");
  assert.equal(li.getAttribute("aria-expanded"), "false");
  li.dispatch("click");
  assert.equal(li.getAttribute("aria-expanded"), "true");
  assert.equal(P.root.all().filter((e) => e.classList?.contains("rec-form")).length, 1);
  li.dispatch("click");
  assert.equal(P.root.all().filter((e) => e.classList?.contains("rec-form")).length, 0, "shut again");
  assert.equal(li.getAttribute("aria-expanded"), "false");
  assert.equal(P.saved.length, 0, "opening or closing never changes the plan");
});

test("e3-P10: a row's save says the new net worth when it moved", () => {
  const P = page(household());
  P.row("House").dispatch("click");
  const box = (n) => P.root.all().find((e) => e.getAttribute?.("name") === n && e.closest?.(".rec-form"));
  box("balance").value = "395,000";
  P.root.all().find((e) => e.tagName === "FORM" && e.closest?.(".rec-form")).dispatch("submit");
  assert.equal(P.plan.accounts.find((a) => a.id === "h").balance, 395000);
  assert.match(P.text(), /House saved\. Your net worth is now \$139,300\./);
  // a save that moves nothing says only that it is saved
  P.row("Checking").dispatch("click");
  P.root.all().find((e) => e.tagName === "FORM" && e.closest?.(".rec-form")).dispatch("submit");
  assert.match(P.text(), /Checking saved\.(?! Your net worth)/);
});

test("Net worth: Remove takes the account off at once, says so where it stood with Undo, and Undo puts it back", () => {
  const P = page(household());
  P.row("Checking").dispatch("click");
  P.button("Remove Checking").dispatch("click");
  assert.deepEqual(P.asked, [], "no pop-up");
  assert.equal(P.saved.length, 1);
  assert.equal(P.plan.accounts.some((a) => a.id === "c"), false);
  const note = P.root.all().find((e) => e.classList?.contains("nw-note"));
  assert.match(textOf(note), /^Checking removed\./);
  const kids = note.parentNode.childNodes;
  assert.equal(textOf(kids[kids.indexOf(note) - 1].querySelector(".rec-title")), "Savings", "where the row stood: under the one above it (Savings, $11,500, sorts above Checking, $4,200)");
  P.button("Undo", note).dispatch("click");
  assert.equal(P.plan.accounts.find((a) => a.id === "c")?.balance, 4200, "back, as it was");
  assert.match(P.text(), /Checking is back\./);
  // the first row of a group: its line goes first in that group
  P.row("Mortgage").dispatch("click");
  P.button("Remove Mortgage").dispatch("click");
  const ul = P.root.all().find((e) => e.dataset?.group === "owe");
  assert.match(textOf(ul.childNodes[0]), /^Mortgage removed\./);
});

test("Net worth: a saved total is removed at once with Undo", () => {
  const p = household();
  p.netWorthHistory = [{ date: "2026-01-01", assets: 1, liabilities: 0, netWorth: 1 }, { date: "2026-06-01", assets: 2, liabilities: 0, netWorth: 2 }];
  const P = page(p);
  const removes = P.root.all().filter((e) => e.tagName === "BUTTON" && textOf(e) === "Remove" && e.closest("li"));
  removes[removes.length - 1].dispatch("click");
  assert.deepEqual(P.asked, []);
  assert.deepEqual(P.plan.netWorthHistory.map((h) => h.date), ["2026-06-01"]);
  const n = P.root.all().find((e) => e.classList?.contains("notice") && /The totals of 1\/1\/2026 are removed\./.test(textOf(e)));
  P.button("Undo", n).dispatch("click");
  assert.deepEqual(P.plan.netWorthHistory.map((h) => h.date), ["2026-01-01", "2026-06-01"]);
  assert.match(P.text(), /The totals of 1\/1\/2026 are back\./);
});
