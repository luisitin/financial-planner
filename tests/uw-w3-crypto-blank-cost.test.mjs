// tests/uw-w3-crypto-blank-cost.test.mjs -- usability track uw/w3 (2026-11-26 review: p6-crypto-no-cost, p6-crypto-empty-first-view):
// a coin added with "What you paid" left blank stays unknown (never today's worth, never $0), the page says so and asks for it
// in the coin's row; compute() is unchanged (its tax block lifted into taxOf), costGaps adds the figures without those coins;
// the empty page's first card is short and its form shows five boxes.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import * as phone from "../qa/fixtures/phone-households.mjs";
import * as round8 from "../qa/fixtures/round8-households.mjs";
import * as personas from "../qa/fixtures/setup-personas.mjs";
import { compute, costGaps } from "../modules/investments/crypto/compute.js";
import { render } from "../modules/investments/crypto/view.js";
import { computeBefore } from "./uw-w3-crypto-words-back.mjs";

const T2 = "2026-11-16";
FakeElement.prototype.getBoundingClientRect ??= () => ({ top: 100, bottom: 140 });
const money = (n) => fmt.money(Math.round(n), "USD");

/** One adult filing single, pay 100,000 a year, an empty crypto wallet (the coins are added by the test). */
function person(holdings = []) {
  const p = emptyPlan();
  p.household.people = [{ id: "a1", name: "Adult 1", role: "self", birthDate: "1980-01-01" }];
  p.household.filingStatus = "single";
  p.income = [{ id: "pay", name: "Pay", type: "salary", personId: "a1", amount: 100000, period: "annual", taxable: true }];
  p.accounts = [{ id: "w", name: "Wallet", type: "crypto", balance: holdings.reduce((s, h) => s + h.shares * h.price, 0), history: [] }];
  p.holdings = holdings;
  return migrate(p);
}
const btc = (extra = {}) => ({ id: "c1", accountId: "w", symbol: "BTC", shares: 0.25, price: 100000, priceAsOf: T2, costBasis: 17000, lots: [{ id: "l1", date: "2023-03-01", shares: 0.1, cost: 2500 }, { id: "l2", date: "2025-12-01", shares: 0.15, cost: 14500 }], ...extra });
const eth = (extra = {}) => ({ id: "c2", accountId: "w", symbol: "ETH", shares: 2, price: 3000, priceAsOf: T2, costBasis: null, lots: [], ...extra });

function page(plan) {
  const P = { plan: migrate(structuredClone(plan)), saved: [] };
  P.draw = () => { P.root = new FakeElement("main"); render(P.root, { ui, fmt: { ...fmt, today: () => T2 }, plan: P.plan, route: { group: "investments", id: "crypto", rest: [], query: {} }, module: { group: "investments", id: "crypto" },
    store: { get: () => P.plan, update: (fn) => { const d = structuredClone(P.plan); fn(d); P.saved.push(d); P.plan = d; P.draw(); } }, redraw: () => P.draw() }); return P; };
  P.text = () => textOf(P.root).replace(/​/g, "");
  P.button = (t) => P.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === t);
  return P.draw();
}
const shown = (e) => { for (let x = e; x; x = x.parentNode) if (x.hidden || (x.tagName === "DETAILS" && !x.open && x !== e && !x.hasAttribute?.("open"))) return false; return true; };
const boxes = (root) => root.all().filter((e) => (e.tagName === "SELECT" || e.tagName === "TEXTAREA" || (e.tagName === "INPUT" && !["checkbox", "radio", "hidden", "submit", "button"].includes(e.getAttribute("type") ?? "text"))) && shown(e));
const words = (s) => s.replace(/​/g, "").split(/\s+/).filter((w) => /[\p{L}\p{N}$]/u.test(w)).length;

function addBtc(P, { cost = "", date = "" } = {}) {
  const f = P.root.all().find((e) => e.tagName === "FORM" && e.querySelector('[name="symbol"]'));
  f.querySelector('[name="symbol"]').value = "BTC"; f.querySelector('[name="shares"]').value = "0.5"; f.querySelector('[name="price"]').value = "60000";
  f.querySelector('[name="cost"]').value = cost; f.querySelector('[name="date"]').value = date;
  f.dispatch("submit");
}

test("(a) adding BTC 0.5 at $60,000 with What you paid left blank saves no cost: costBasis null, and the purchase's cost null", () => {
  const P = page(person());
  addBtc(P);
  assert.equal(P.saved.length, 1);
  const h = P.plan.holdings.find((x) => x.symbol === "BTC");
  assert.equal(h.costBasis, null, "a blank is not known, never today's worth");
  assert.deepEqual(h.lots, []);
  const Q = page(person()); addBtc(Q, { date: "2026-01-15" });
  const q = Q.plan.holdings.find((x) => x.symbol === "BTC");
  assert.equal(q.costBasis, null); assert.equal(q.lots.length, 1); assert.equal(q.lots[0].cost, null);
  // a typed cost is kept as typed, on the holding and its purchase
  const R = page(person()); addBtc(R, { cost: "20,000", date: "2026-01-15" });
  const r = R.plan.holdings.find((x) => x.symbol === "BTC");
  assert.equal(r.costBasis, 20000); assert.equal(r.lots[0].cost, 20000);
  assert.equal(R.plan.accounts[0].balance, 30000, "the wallet's balance follows its coins");
});

test("(b) a coin with no cost: never +$0 or 'nothing has gained or lost'; the tax card asks for what was paid; the lede says the gain is not known", () => {
  const P = page(person()); addBtc(P, { date: "2026-01-15" });
  const t = P.text();
  assert.ok(!/\+\$0\b/.test(t), t);
  assert.ok(!t.includes("No tax: nothing has gained or lost."));
  assert.ok(t.includes("Type what you paid for BTC to see the tax if you sold."));
  assert.ok(t.includes("Your crypto is worth $30,000"));
  assert.ok(t.includes("What you paid is not typed yet, so the gain and the tax are not known."));
  assert.ok(!t.includes("Gained so far"), "no tile: nothing to count");
  assert.ok(!t.includes("$0 paid") && !t.includes("+$30,000"), "the row says no gain either");
  assert.ok(t.includes("bought Jan 15, 2026: what you paid is not typed yet"));
  assert.ok(P.button("Save what I paid"), "the box to type it, in the coin's row");
  assert.ok(P.button("Update price"), "beside Update price");
  assert.equal(String(P.button("Save what I paid").className), "secondary", "outlined");
});

test("(c) Save what I paid writes the cost and the purchase's, says so in green, and the tax card is compute's for a $5,000 gain; a blank or 0 is refused", () => {
  const P = page(person()); addBtc(P, { date: "2026-01-15" });
  const id = P.plan.holdings[0].id;
  const box = P.root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === `paid-${id}`);
  assert.ok(box, "the money box");
  assert.ok(P.text().includes("What you paid for them, in all"));
  // refused: blank, then 0
  P.button("Save what I paid").click();
  assert.equal(P.saved.length, 1, "nothing saved"); assert.ok(P.text().includes("Type what you paid in all, with fees."));
  P.root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === `paid-${id}`).value = "0";
  P.button("Save what I paid").click();
  assert.equal(P.saved.length, 1, "nothing saved");
  P.root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === `paid-${id}`).value = "25,000";
  P.button("Save what I paid").click();
  assert.equal(P.saved.length, 2);
  const h = P.plan.holdings[0];
  assert.equal(h.costBasis, 25000); assert.equal(h.lots[0].cost, 25000, "the one purchase that holds all its coins");
  const t = P.text();
  assert.ok(t.includes("Saved: you paid $25,000 for BTC."), t.slice(0, 600));
  assert.equal(costGaps(P.plan, { today: T2 }), null);
  const d = compute(P.plan, { today: T2 });
  assert.equal(d.tax.shortGain, 5000);
  assert.ok(d.tax.total > 0.5);
  assert.ok(t.includes(`About ${money(d.tax.total)} more federal tax this year.`));
  assert.ok(t.includes("Gained so far") && t.includes("on $25,000 paid"));
  assert.ok(!P.button("Save what I paid"), "the box goes once a cost is on file");
  // two purchases, or one that does not hold all the coins: only the holding's cost is written
  const Q = page(person([eth({ lots: [{ id: "x1", date: "2026-02-01", shares: 1, cost: null }, { id: "x2", date: "2026-03-01", shares: 1, cost: null }] })]));
  Q.root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "paid-c2").value = "4000";
  Q.button("Save what I paid").click();
  assert.equal(Q.plan.holdings[0].costBasis, 4000); assert.deepEqual(Q.plan.holdings[0].lots.map((l) => l.cost), [null, null]);
});

test("costGaps: null when every coin has a cost; the coins without one, and the cost, gain and count of the others (hand sums)", () => {
  assert.equal(costGaps(person([btc()]), { today: T2 }), null);
  assert.equal(costGaps(emptyPlan(), { today: T2 }), null);
  // a cost typed on a purchase is a cost (sales.js onFile); 0 typed is a cost
  assert.equal(costGaps(person([eth({ lots: [{ id: "x", date: "2026-01-01", shares: 2, cost: 5000 }] })]), { today: T2 }), null);
  assert.equal(costGaps(person([eth({ costBasis: 0 })]), { today: T2 }), null);
  for (const blank of [null, undefined, ""]) {
    const g = costGaps(person([btc(), eth({ costBasis: blank })]), { today: T2 });
    assert.deepEqual(g.noCost, [{ id: "c2", symbol: "ETH", value: 6000 }]);
    // BTC: worth 25,000, paid 17,000, gain 8,000; ETH left out
    assert.deepEqual(g.costed, { cost: 17000, gain: 8000, count: 1 });
  }
  // compute() itself counts the blank as $0 (Holdings' reading), unchanged
  const d = compute(person([btc(), eth()]), { today: T2 });
  assert.equal(d.cost, 17000); assert.equal(d.gain, 14000);
});

test("(d) compute() is what it was, key for key, over every stored plan, the fixtures and every household (taxOf lifted out unchanged)", async () => {
  const plans = [];
  const dir = path.resolve("qa/fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) plans.push([name, fn(T2)]);
  }
  for (const a of ARCHETYPES) plans.push([a.id, a.build()]);
  for (const [name, fn] of Object.entries(phone)) if (typeof fn === "function") plans.push([name, fn()]);
  for (const [name, fn] of Object.entries(round8)) if (typeof fn === "function" && /Plan$/.test(name)) plans.push([name, fn()]);
  for (const n of ["sam", "jordan", "patLee", "ruth"]) plans.push([n, personas.finishSetup(n, personas[n](T2), T2)]);
  plans.push(["empty", emptyPlan()], ["btc", person([btc()])], ["btc + eth with no cost", person([btc(), eth()])], ["eth only, no cost", person([eth()])]);
  assert.ok(plans.length > 40, `${plans.length} plans`);
  for (const [name, raw] of plans) {
    const p = migrate(structuredClone(raw));
    const now = compute(structuredClone(p), { today: T2 }), was = computeBefore(structuredClone(p), { today: T2 });
    assert.deepEqual(now, was, name);
    assert.equal(JSON.stringify(now), JSON.stringify(was), `${name}: the same keys in the same order`);
    if (!p.holdings?.some((h) => h && (h.costBasis === null || h.costBasis === undefined || h.costBasis === ""))) assert.equal(costGaps(p, { today: T2 }), null, name);
  }
});

test("(e) costGaps(...).taxCosted is compute()'s tax with the coin that has no cost taken off the plan", () => {
  for (const extra of [{}, { lots: [{ id: "x", date: "2026-06-01", shares: 2, cost: null }] }]) {
    const p = person([btc(), eth(extra)]);
    const without = structuredClone(p); without.holdings = without.holdings.filter((h) => h.id !== "c2");
    assert.deepEqual(costGaps(p, { today: T2 }).taxCosted, compute(without, { today: T2 }).tax);
  }
});

test("the tax card with some coins costed: the tax of those, and the others named as left out; a wait-for-long-term line of a coin with no cost is not drawn", () => {
  const P = page(person([btc(), eth()]));
  const t = P.text();
  const g = costGaps(P.plan, { today: T2 });
  assert.ok(t.includes(`About ${money(g.taxCosted.total)} more federal tax this year.`), t);
  assert.ok(t.includes("ETH is left out: what you paid is not typed yet."));
  assert.ok(t.includes("Gained so far") && t.includes("on $17,000 paid, not counting ETH"));
  assert.ok(!t.includes("$14,000"), "never the gain counted with ETH at $0");
  // two coins without: "are", and "BTC and ETH" when none has a cost
  const Q = page(person([btc({ costBasis: null, lots: [] }), eth()]));
  assert.ok(Q.text().includes("Type what you paid for BTC and ETH to see the tax if you sold."));
  // a short-term purchase with no cost, 60 days from long-term: no "wait until" line for it
  const lot = { id: "y", date: "2026-01-15", shares: 2, cost: null };
  const R = page(person([eth({ lots: [lot] })]));
  assert.ok(compute(R.plan, { today: T2 }).waitLong.some((w) => w.symbol === "ETH"), "compute still lists it");
  assert.ok(!/ETH bought .* wait until/.test(R.text()));
});

test("(f) the empty page and every household: the first card is at most 40 words, the form five boxes; 'Its symbol' opens with Another coin", () => {
  const all = [["empty", emptyPlan()], ...ARCHETYPES.map((a) => [a.id, a.build()])];
  for (const [name, plan] of all) {
    const P = page(plan);
    const hero = P.root.all().find((e) => e.tagName === "SECTION" && String(e.className).includes("hero"));
    assert.ok(hero, name);
    assert.ok(words(textOf(hero)) <= 40, `${name}: ${words(textOf(hero))} words: ${textOf(hero)}`);
    assert.ok(boxes(P.root).length <= 5, `${name}: ${boxes(P.root).length} boxes`);
  }
  const E = page(emptyPlan());
  assert.equal(boxes(E.root).length, 5);
  const hero = E.root.all().find((e) => e.tagName === "SECTION" && String(e.className).includes("hero"));
  assert.equal(textOf(hero), "Crypto What your coins and coin funds are worth against what you paid, the tax if you sold, and how much they could swing. Add a coin below.");
  assert.match(E.text(), /Add a coin A bitcoin or ether fund bought in a brokerage account \(IBIT, FBTC, ETHA \.\.\.\) shows up here once it is on Holdings\. Coin/);
  // Another coin: the symbol box shows (six boxes) and an empty symbol is still refused
  const sel = E.root.all().find((e) => e.tagName === "SELECT" && e.getAttribute("name") === "symbol");
  const other = E.root.all().find((e) => e.getAttribute?.("name") === "other");
  assert.ok(!shown(other));
  sel.value = ""; sel.dispatch("change");
  assert.ok(shown(other)); assert.equal(boxes(E.root).length, 6);
  sel.value = "ETH"; sel.dispatch("change");
  assert.ok(!shown(other));
  sel.value = ""; sel.dispatch("change");
  const f = E.root.all().find((e) => e.tagName === "FORM" && e.querySelector('[name="symbol"]'));
  f.querySelector('[name="shares"]').value = "1"; f.querySelector('[name="price"]').value = "10";
  f.dispatch("submit");
  assert.equal(E.saved.length, 0); assert.ok(E.text().includes("Choose the coin, or type its symbol."));
  other.value = "ARB"; f.dispatch("submit");
  assert.equal(E.saved.length, 1); assert.ok(E.plan.holdings.some((h) => h.symbol === "ARB"));
  // the second form, behind + Add another coin, the same
  const P = page(person([btc()]));
  P.button("+ Add another coin").click();
  const o2 = P.root.all().find((e) => e.getAttribute?.("name") === "other");
  assert.ok(o2 && !shown(o2));
  // a household with a crypto balance and no coins listed: what was paid is said in muted words, never $0
  const hn = ARCHETYPES.find((a) => a.id === "12-high-net-worth");
  if (hn) { const H = page(hn.build()); assert.ok(H.text().includes("What you paid is not entered."), "12-high-net-worth"); assert.ok(!H.text().includes("Gained so far")); }
});

test("(g) More on this: each row a question with its page's name", () => {
  const P = page(person([btc()]));
  assert.match(P.text(), /More on this Where is everything I hold\? Holdings › Which shares of a fund should I sell\? Tax lots and harvesting › Could my family find my coins\? Digital assets ›/);
  const E = page(emptyPlan());
  assert.ok(!E.text().includes("More on this"), "the empty page as before: no links");
});
