// tests/ue-e3-home.test.mjs -- batch ue, track e3, second part (your home pages, the home goal, life insurance's first view):
// the behaviour and the sentences this run changed. Every figure a compute gives is pinned elsewhere; here, the words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { render as purchase, missingFor } from "../modules/property/purchase/view.js";
import { render as renovation } from "../modules/property/renovation/view.js";

const T = "2026-11-16";
export function draw(render, plan0, group, id, query = {}) {
  const P = { plan: migrate(structuredClone(plan0)), saved: [] };
  P.draw = () => {
    P.root = new FakeElement("main");
    render(P.root, { ui, fmt: { ...fmt, today: () => T }, plan: P.plan, route: { rest: [], query }, module: { group, id }, computeOf: () => null,
      store: { get: () => P.plan, update: (fn) => { const d = structuredClone(P.plan); fn(d); P.saved.push(d); P.plan = d; P.draw(); } }, redraw: () => P.draw() });
    return P;
  };
  P.text = () => textOf(P.root);
  return P.draw();
}
function earner() {
  const p = emptyPlan();
  p.household.people = [{ id: "a", name: "Ana", role: "self", birthDate: "1990-01-01" }];
  p.income.push({ id: "i", name: "Pay", type: "salary", amount: 5000, period: "monthly", owner: "a" });
  p.expenses.push({ id: "e", name: "Rent", category: "housing", amount: 1500, period: "monthly", essential: true });
  p.accounts.push({ id: "c", name: "Checking", type: "checking", balance: 9000, asOf: "2026-11-11" });
  return p;
}

test("p3-purchase-empty-wrong: an empty plan gets no $0 left over and no green Fits, but one line saying what to add", () => {
  const P = draw(purchase, emptyPlan(), "property", "purchase");
  const t = P.text();
  assert.doesNotMatch(t, /Left over each month/);
  assert.doesNotMatch(t, /Fits in the money left/);
  assert.doesNotMatch(t, /There is not this much usable cash/);
  assert.doesNotMatch(t, /Goals give way/);
  assert.match(t, /Add your income, spending and accounts to see whether it fits\. Add them ›/);
  // (e3-P5) the one first step is a 44 px row of its own, not a link inside the sentence
  assert.equal(P.root.querySelector(".pu-miss").querySelector("a"), null);
  const way = P.root.querySelector(".pu-way");
  assert.equal(way.getAttribute("href"), "#/cashflow/income");
  assert.match(P.root.querySelector("style").textContent, /\.pu-root \.pu-way \{[^}]*min-height: 44px/);
  assert.equal(P.root.querySelectorAll(".pu-ok").length, 0);
  // (e3-P13) the price is not a lone tile in a card of its own: it heads the card of the ways
  const cards = P.root.all().filter((e) => e.tagName === "SECTION" && e.classList.contains("card") && !e.classList.contains("hero"));
  assert.match(textOf(cards[0]), /^Three ways to buy it \$3,​?000 Price/);
});

test("e3-P4: a plan with accounts but no cash account (a home and its loan, a retirement account) is not told about its cash", () => {
  const p = earner(); p.accounts = [{ id: "h", name: "House", type: "property", balance: 300000 }, { id: "m", name: "Mortgage", type: "mortgage", balance: 200000 }, { id: "r", name: "401(k)", type: "401k", balance: 50000 }];
  const m = missingFor(p, T);
  assert.equal(m.cash, false, "a home or a retirement account is no cash to pay with");
  assert.equal(m.words, "your bank accounts"); assert.equal(m.href, "#/balance/net-worth?add=checking");
  const t = draw(purchase, p, "property", "purchase").text();
  assert.doesNotMatch(t, /There is not this much usable cash/);
  assert.match(t, /Add your bank accounts to see whether it fits\. Add them ›/);
  const r = draw(renovation, p, "property", "renovation").text();
  assert.doesNotMatch(r, /Usable cash is \$0/);
  assert.doesNotMatch(r, /Cheapest way to pay/, "no way named cheapest while the cash is not known");
  assert.match(r, /Add your bank accounts to see whether you could pay cash, and the cheapest way for you\. Add them ›/);
});

test("p3-purchase-empty-wrong: with income, spending and an account the page answers as before", () => {
  const t = draw(purchase, earner(), "property", "purchase").text();
  assert.match(t, /Left over each month/);
  assert.match(t, /Fits in the money left each month/);
  assert.match(t, /Leaves \$\d[\d,]* of usable cash/);
  assert.doesNotMatch(t, /to see whether it fits/);
});

test("p3-purchase-empty-wrong: what is missing is named one part at a time", () => {
  const p = earner(); p.accounts = [];
  assert.deepEqual(missingFor(p, T), { spare: true, cash: false, words: "your accounts", href: "#/balance/net-worth", link: "Add them ›" });
  const q = earner(); q.expenses = [];
  const m = missingFor(q, T);
  assert.equal(m.words, "your spending"); assert.equal(m.link, "Add it ›"); assert.equal(m.href, "#/cashflow/expenses");
  const debtOnly = earner(); debtOnly.accounts = [{ id: "v", name: "Card", type: "credit", balance: 900 }];
  assert.equal(missingFor(debtOnly, T).cash, false, "a card owed is no cash to pay with");
});

test("p3-purchase-empty-wrong: a month short with no goal to take from is never green", () => {
  const p = earner(); p.whatIfs = { purchase: { price: 200000 } };
  const P = draw(purchase, p, "property", "purchase");
  assert.match(P.text(), /Needs \$[\d,]+ a month more than you have left\./);
  assert.doesNotMatch(P.text(), /Fits in the money left/);
});

test("p3-purchase-empty-wrong: Renovation with no account says what to add, not 'Usable cash is $0'", () => {
  const t = draw(renovation, emptyPlan(), "property", "renovation").text();
  assert.doesNotMatch(t, /Usable cash is \$0/);
  assert.doesNotMatch(t, /There is not this much cash\./);
  assert.match(t, /Add your accounts to see whether you could pay cash, and the cheapest way for you\. Add them ›/);
  assert.doesNotMatch(t, /Cheapest way to pay/, "an empty plan's $0 of cash names no cheapest way (e3-P4)");
  assert.match(draw(renovation, earner(), "property", "renovation").text(), /Usable cash is \$9,000: not enough to pay cash|Paying cash leaves/);
});
