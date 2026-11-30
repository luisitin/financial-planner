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

// ---- (7) Your home: a cost nobody typed is said; the figures ahead say whose they are, rounded; ten boxes become four
import { render as home, notCounted } from "../modules/property/home/view.js";
function owner() {
  const p = emptyPlan();
  p.household.people = [{ id: "a", name: "Ana", role: "self", birthDate: "1984-01-01" }];
  p.accounts.push({ id: "h", name: "House", type: "property", balance: 380000, asOf: "2026-11-11" },
    { id: "m", name: "Mortgage", type: "mortgage", balance: 265000, asOf: "2026-11-11" });
  p.debts.push({ id: "d", accountId: "m", name: "Mortgage", rate: 0.0625, minPayment: 1980 });
  return p;
}
test("p3-home-year-cost-silent: property tax and insurance nobody typed are named under the year, with a link to their box", () => {
  const P = draw(home, owner(), "property", "home");
  const miss = P.root.querySelector(".hm-miss");
  assert.ok(miss, "the line is drawn");
  assert.match(textOf(miss), /^Not counted yet: property tax and home insurance\.$/);
  // (e3-P5) its one step is a 44 px row of its own right under the line, not a 16 px link inside the sentence
  const way = miss.parentNode.childNodes[miss.parentNode.childNodes.indexOf(miss) + 1];
  assert.equal(String(way.className), "hm-way");
  assert.equal(textOf(way), "Add them ›");
  assert.equal(way.getAttribute("href"), "#/property/home?show=propertyTax");
  assert.match(P.root.querySelector("style").textContent, /\.hm-root \.hm-way \{[^}]*min-height: 44px/);
  // (e3-P13) the way on is the app's "More on this" rows of questions, as on Net worth, not two bare buttons
  const more = P.root.all().find((e) => e.dataset?.links !== undefined);
  assert.match(textOf(more), /^More on this What is my mortgage costing me\? › What would a home project cost\? ›$/);
  assert.deepEqual(notCounted([{ key: "tax", label: "Property tax", amount: 1 }]), ["home insurance"]);
  assert.deepEqual(notCounted([{ key: "tax", label: "Property tax and home insurance, in your mortgage payment", amount: 1 }]), []);
  const typed = owner(); typed.property = [{ id: "x", kind: "home", accountId: "h", propertyTax: 6800, insurance: 2400 }];
  assert.equal(draw(home, typed, "property", "home").root.querySelector(".hm-miss"), null, "both typed: no line");
});
test("p3-home-year-cost-silent: the save's green line names the year's new cost", () => {
  const P = draw(home, owner(), "property", "home");
  const form = P.root.all().find((e) => e.tagName === "FORM" && e.querySelector('[name="propertyTax"]'));
  form.querySelector('[name="propertyTax"]').value = "6800"; form.querySelector('[name="insurance"]').value = "2400";
  form.dispatch("submit");
  assert.equal(P.saved.length, 1);
  assert.match(P.text(), /Saved\. A year of owning it is now \$[\d,]+\./);
  assert.equal(P.root.querySelector(".hm-miss"), null);
});
test("p3-home-ahead-unlabelled, p3-proj-precision: the figures ahead say whose they are, rounded, in the dollars of that year", () => {
  const t = draw(home, owner(), "property", "home").text();
  assert.match(t, /In 5 years \(2031\) \$[\d,]+000 yours, of a home worth about \$[\d,]+000; \$[\d,]+000 still owed/);
  assert.match(t, /In the dollars of that year, rounded\./);
  assert.doesNotMatch(t, /Not in today's dollars/);
});
test("p3-home-ahead-unlabelled: the details open on four boxes; the other six fold until one holds the person's own figure", () => {
  const P = draw(home, owner(), "property", "home");
  const more = P.root.all().find((e) => e.tagName === "FORM" && e.querySelector('[name="propertyTax"]')).all().find((e) => /\bform-more\b/.test(e.getAttribute?.("class") ?? ""));
  assert.ok(more && !more.hasAttribute("open"), "folded for a home with nothing of its own typed");
  const inMore = new Set(more.all().map((e) => e.getAttribute?.("name")).filter(Boolean));
  for (const k of ["purchaseDate", "improvements", "hoaMonthly", "maintenance", "appreciation", "sellCosts"]) assert.ok(inMore.has(k), k);
  for (const k of ["purchasePrice", "boughtYear", "propertyTax", "insurance"]) assert.ok(!inMore.has(k), k);
  const own = owner(); own.property = [{ id: "x", kind: "home", accountId: "h", hoaMonthly: 120 }];
  assert.ok(draw(home, own, "property", "home").root.all().find((e) => e.tagName === "FORM" && e.querySelector('[name="propertyTax"]')).all().find((e) => /\bform-more\b/.test(e.getAttribute?.("class") ?? "")).hasAttribute("open"));
});
