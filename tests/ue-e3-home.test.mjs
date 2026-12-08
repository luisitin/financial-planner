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
  // (uz z11 p3-purchase-example: the boxes come first while nothing is typed; the ways' title says they are the example's)
  const ways = cards.find((c) => /^Three ways to buy/.test(textOf(c)));
  assert.match(textOf(ways), /^Three ways to buy the example \$3,​?000 Price/);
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
  assert.match(textOf(more), /^More on this What does my mortgage cost\? Mortgage › What would a project cost\? Renovation ›$/);   // va-a6: shorter questions, each names its page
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
  assert.match(t, /Not adjusted for rising prices\. Rounded\./);   // (e3-P13: plainer than "In the dollars of that year, rounded.")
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

// ---- (8) j2-F28: the home goal for an owner who moves
import { render as house, movingFrom } from "../modules/goals/house/view.js";
import { compute as homeCompute } from "../modules/property/home/compute.js";
test("j2-F28: an owner's home goal says first what selling the present home leaves, Your home's own figure", () => {
  const p = owner();
  const m = movingFrom(p, T), h = homeCompute(p, { today: T });
  assert.equal(m.net, h.sale.net, "the same figure as Your home's 'You would keep'");
  assert.equal(m.value, 380000); assert.equal(m.owed, 265000);
  const P = draw(house, p, "goals", "house");
  const t = P.text();
  assert.match(t, /Your next home/);
  // uq-q1 (p5-hero-long): the first card names the sale's own figure (the old "would leave cash ... under Cash needed" sentence went)
  assert.match(t, /Selling your house would leave about \$92,200 after its loan and the costs of selling\. Type a price below to see what your next home would cost you\./);
  assert.match(t, /From selling your house \$92,200/, "the figure itself, once, where it is counted");
  assert.doesNotMatch(t, /count only your savings/, "the sale is counted, not only mentioned (e3-P2)");
  const how = P.root.all().find((e) => e.dataset?.part === "move");
  assert.ok(how && !how.hasAttribute("open"), "the breakdown is one quiet tap away");
  assert.match(textOf(how), /What it is worth \$380,000/);
  assert.match(textOf(how), /Keeping your house instead\? Then only what you set aside counts toward the \$[\d,]+ this home needs: \$0 now\./);
});

// e3-P2: the sale is counted in the answer (compute's params.sale), the goal's "buys" sentence is never an owner's answer, and
// "When you get there" works from the same cash; without params.sale compute is exactly as before
import { compute as houseCompute } from "../modules/goals/house/compute.js";
test("e3-P2: an owner with a house goal: the cash at hand is the sale plus what is set aside, everywhere on the page", () => {
  const p = owner();
  p.income = [{ id: "i", name: "Pay", amount: 9000, period: "monthly", personId: "a" }];
  p.goals = [{ id: "g", name: "House down payment", target: 60000, targetDate: "2031-06-01", priority: 2, saved: 0, fundedBy: [], monthly: 500 }];
  const net = movingFrom(p, T).net;
  const was = houseCompute(p, { today: T });
  const d = houseCompute(p, { today: T, sale: net });
  assert.equal(d.sale, net); assert.equal(d.have, d.saved + net);
  assert.ok(d.inputs.price > was.inputs.price, "the goal and the sale buy more home than the goal alone");
  assert.ok(d.inputs.price <= Math.round(d.maxPrice / 1000) * 1000, "never above what the pay supports");
  assert.ok(d.monthsToGo === 0 || d.monthsToGo < was.monthsToGo || was.monthsToGo === null, "the sale brings the day nearer");
  // without params.sale: exactly as before, for every page that quotes this answer
  assert.ok(!("sale" in was) && !("have" in was), "no new keys in the answer without a sale");
  assert.deepEqual(houseCompute(p, { today: T, sale: 0 }), was);
  const t = draw(house, p, "goals", "house").text();
  assert.doesNotMatch(t, /goal of \$60,000 buys a home/, "never the first-time buyer's sentence for an owner");
  assert.match(t, /With your "House down payment" goal of \$60,000 on top, that buys a home of about \$[\d,]+/);
  assert.match(t, /From selling your house \$[\d,]+ (Still to save|Left over after buying) \$[\d,]+/);
  assert.match(t, new RegExp(`With \\$${Math.round(net / 10) * 10 >= 1000 ? "[\\d,]+" : "\\d+"} from the sale and|You have it: \\$[\\d,]+ from the sale`));
  assert.doesNotMatch(t, /enough for the cash/, "no second answer beside the first");
});

test("j2-F28: a renter's home goal is as before, with no Moving house card", () => {
  const p = earner();
  assert.equal(movingFrom(p, T), null);
  const t = draw(house, p, "goals", "house").text();
  assert.doesNotMatch(t, /Moving house|from the sale|Selling your/);
  assert.match(t, /Your income supports a home of up to about \$[\d,]+/);   // uq-q1 (p5-hero-long): the renter's heading is the answer
});
test("j2-F28: the lenders' two rules wait one tap away; the warning that supports is not comfortable stays in sight", () => {
  const P = draw(house, earner(), "goals", "house");
  const rules = P.root.all().find((e) => e.dataset?.part === "rules");
  assert.ok(rules && !rules.hasAttribute("open"));
  assert.match(textOf(rules), /Lenders like housing under 28% of income before tax/);
  assert.match(P.text(), /"Supports" is not "comfortable": check the budget on Expenses\./);
});

// ---- (9) j2-F29: the life insurance answer in one sentence, the reasons one tap away (first view only; no figure changes)
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { render as lifeNeeds } from "../modules/insurance/life-needs/view.js";
import { compute as lifeCompute } from "../modules/insurance/life-needs/compute.js";
function lifePage(plan) {
  const p = migrate(structuredClone(plan)); const root = new FakeElement("main");
  lifeNeeds(root, { ui, fmt: { ...fmt, today: () => T }, plan: p, route: { rest: [], query: {} }, module: { group: "insurance", id: "life-needs" }, computeOf: () => null,
    computeRemote: (id, params) => ({ then: (ok) => ok(lifeCompute(p, params)) }), store: { get: () => p, update() {} }, redraw() {} });
  const hero = root.all().find((e) => /\bhero\b/.test(e.getAttribute?.("class") ?? ""));
  return { root, hero, why: root.all().find((e) => e.dataset?.part === "why"), d: lifeCompute(p, { today: T }) };
}
test("j2-F29: one person short keeps the headline's amount and its two sentences (a fold of one figure is not worth a tap)", () => {
  const { hero, why, d } = lifePage(familyPlan(T));
  const ana = d.people.find((p) => p.name === "Ana");
  const lede = hero.all().filter((e) => e.tagName === "P").map((e) => textOf(e));
  assert.equal(why, undefined);
  assert.equal(lede[0], `If Ana died this year, Bo and Cy would need about $${ana.need.toLocaleString("en-US")} to stay on track; no life insurance is on file. Term life insurance until about 2042 (Cy turns 22) is the usual way to buy it.`);
  assert.match(textOf(hero), new RegExp(`Ana needs about \\$${ana.gap.toLocaleString("en-US")} more life insurance`));
});
test("j2-F29: two people short: one line each with the amount, the usual cover said once", () => {
  const plan = familyPlan(T);
  plan.income.find((i) => i.id === "i-bo").amount = 12000; plan.income.find((i) => i.id === "i-ana").amount = 1500;
  const { hero, why, d } = lifePage(plan);
  const rows = hero.all().filter((e) => /\bln-row\b/.test(e.getAttribute?.("class") ?? "")).map((e) => textOf(e));
  assert.deepEqual(rows, d.people.filter((p) => p.raise).map((p) => `If ${p.name} died: about $${p.gap.toLocaleString("en-US")} short.`));
  assert.equal(rows.length, 2);
  assert.equal((textOf(hero).match(/is the usual way to cover it/g) ?? []).length, 1);
  assert.equal(textOf(why).split("would need about").length - 1, 2, "both full sentences inside");
});

// ---- (11) words: one list of type names, "today's money" kept for prices taken out, figures years out rounded
import { render as rentVsBuy } from "../modules/property/rent-vs-buy/view.js";
import { compute as rvbCompute } from "../modules/property/rent-vs-buy/compute.js";
import { render as accountsPage } from "../modules/balance/accounts/view.js";
import { roundShown } from "../modules/retirement/projection/compute.js";
test("p3-realestate-word: Your home and Renovation name the type as Net worth's list does", () => {
  const t = draw(home, emptyPlan(), "property", "home").text();
  assert.match(t, /Add your home on Net worth with what it is worth today; this page then shows how much is yours, its yearly cost and what selling would leave\. The mortgage goes in as its own account\./);   // va-a6: the button's address chooses the type
  assert.doesNotMatch(t, /Real estate/);
  const r = draw(renovation, emptyPlan(), "property", "renovation").text();
  assert.match(r, /Add your home on Net worth \(type: A home or land\) to see the equity you could borrow against\./);
  const a = draw(accountsPage, owner(), "balance", "accounts", { id: "h" }).text();
  assert.match(a, /A home or land/); assert.doesNotMatch(a, /Real estate/);
});
test("p3-todays-dollars-two-meanings: Renovation says what its figure counts, never 'today's dollars'", () => {
  const t = draw(renovation, owner(), "property", "renovation").text();
  assert.doesNotMatch(t, /today's dollars/i);
  assert.match(t, /more than cash, counting what cash earns/);
  assert.match(t, /That allows for the [\d.]+% a year your cash could earn meanwhile/);
});
test("p3-proj-precision, p3-todays-dollars-two-meanings: Rent or buy rounds the figures years out and says whose dollars", () => {
  const P = draw(rentVsBuy, earner(), "property", "rent-vs-buy");
  const t = P.text();
  const e = rvbCompute(P.plan, { today: T }).atEnd;
  assert.match(t, /Not adjusted for rising prices\. Rounded\./);   // (e3-P13: plainer than "In the dollars of that year, rounded.")
  assert.doesNotMatch(t, /not adjusted for inflation/);
  const m = (n) => `$${(Math.round(roundShown(n) / 10) * 10).toLocaleString("en-US")}`;
  // (uz z11 p3-rvb-hero: the two rounded figures are the two tiles now, "If you buy" and "If you rent")
  const tile = (label) => textOf(P.root.all().find((x) => (x.className ?? "").split(" ").includes("stat") && textOf(x).includes(label))).split("\u200b").join("");
  assert.ok(tile("If you buy").startsWith(m(e.buyerWealth)) && tile("If you rent").startsWith(m(e.renterWealth)), t.slice(0, 600));
  // (e3-P7) the lead is the difference of the two rounded parts: the three figures shown add up
  const lead = Math.abs(roundShown(e.buyerWealth) - roundShown(e.renterWealth));
  const plain = t.split("\u200b").join("");
  assert.ok(plain.includes(`$${lead.toLocaleString("en-US")} `) && /ahead by/.test(plain), plain.slice(0, 300));
  assert.equal(lead, Math.abs(roundShown(e.buyerWealth) - roundShown(e.renterWealth)));
});
