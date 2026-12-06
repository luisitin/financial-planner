// tests/uk-k3-tax-lots.test.mjs -- usability batch uk, track k3 (2026-11-26 review: p6-tax-lots-redesign, p6-hero-walls,
// p6-jargon): Tax lots leads with the answer, one sentence and one filled button in every state; one list of losses first,
// the order to sell in for cash and the 30-day rule one tap away; retirement holdings one quiet group. Invented households only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { compute, sharesText, heldWords, needLots, pageState, cashRows, washTripped, headline, SHELTERED, WASH_SHORT, WASH_FULL } from "../modules/investments/tax-lots/compute.js";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { render } from "../modules/investments/tax-lots/view.js";

const T = "2026-09-16";
const money = (n) => `$${Math.round(Math.abs(n)).toLocaleString("en-US")}`;
FakeElement.prototype.getBoundingClientRect ??= () => ({ top: 100, bottom: 140 });
const words = (s) => s.trim().split(/\s+/).length;

/** The investments couple, changed by `fn`. */
const plan = (fn = () => {}) => { const p = investmentsPlan(); fn(p); return migrate(p); };
const H = (p, id) => p.holdings.find((h) => h.id === id);
const gainsOnly = (p) => { H(p, "h2").price = 90; H(p, "h1").lots[1].cost = 25000; H(p, "h1").costBasis = 63000; };
const untyped = (p) => { gainsOnly(p); H(p, "h1").lots = []; };
const sheltered = (p) => { p.holdings = p.holdings.filter((h) => !["h1", "h2", "h3"].includes(h.id)); };

function draw(p) {
  const P = { plan: p, saved: [] };
  P.draw = () => { P.root = new FakeElement("main"); render(P.root, { ui, fmt: { ...fmt, today: () => T }, plan: P.plan, route: { group: "investments", id: "tax-lots", rest: [], query: {} }, module: { group: "investments", id: "tax-lots" },
    store: { get: () => P.plan, update: (fn) => { const d = structuredClone(P.plan); fn(d); P.saved.push(d); P.plan = d; P.draw(); } }, redraw: P.draw }); return P; };
  P.draw();
  P.hero = () => P.root.all().find((e) => String(e.className).includes("hero"));
  P.filled = () => P.root.all().filter((e) => (e.tagName === "BUTTON" || e.tagName === "A") && /(^|\s)btn(\s|$)/.test(String(e.className)) && !/secondary/.test(String(e.className)) && !e.closest("details") || (e.tagName === "BUTTON" && !/secondary|link/.test(String(e.className)) && !e.closest("details") && !e.closest("form"))).map((e) => textOf(e));
  return P;
}

test("the small helpers: a share and shares, how long held in words, the accounts that need no lots", () => {
  assert.equal(sharesText(1), "1 share"); assert.equal(sharesText(700), "700 shares"); assert.equal(sharesText(0.5), "0.5 shares"); assert.equal(sharesText(12900), "12,900 shares");
  assert.equal(heldWords({ term: "short", date: "2026-05-02" }), "held a year or less");
  assert.equal(heldWords({ term: "long", date: "2021-03-10" }), "held over a year");
  assert.equal(heldWords({ term: "long", date: null }), "no date, counted as held over a year");
  assert.equal(heldWords(null), "");
  assert.deepEqual([...SHELTERED], ["deferred", "free"]);
  assert.ok(words(WASH_SHORT) <= 25); assert.equal(WASH_FULL.length, 3);
});

test("every first view: the answer, about 25 words and one filled button (losses, none, only gains, no lots typed, no taxable account, nothing invested)", () => {
  const cases = [
    ["losses", plan(), "Selling at a loss could cut your tax by about", "Add the lots for BND"],
    ["losses", plan((p) => { H(p, "h2").lots = [{ id: "b1", date: "2023-01-10", shares: 700, cost: 56000 }]; H(p, "h3").lots = [{ id: "s1", date: "2024-01-10", shares: 12900, cost: 12900 }]; }), "Selling at a loss could cut your tax by about", "See which to sell"],
    ["gains", plan(gainsOnly), "No losses to use right now", "Add the lots for BND"],
    ["gains", plan((p) => { gainsOnly(p); H(p, "h2").lots = [{ id: "b1", date: "2023-01-10", shares: 700, cost: 56000 }]; H(p, "h3").lots = [{ id: "s1", date: "2024-01-10", shares: 12900, cost: 12900 }]; }), "No losses to use right now", "What to sell first for cash"],
    ["untyped", plan(untyped), "No losses to use right now", "Add the lots for VTI"],
    ["sheltered", plan(sheltered), "No tax on selling your funds", "See your holdings ›"],
    ["empty", migrate(emptyPlan()), "Tax lots and harvesting", "Add an investment account ›"],
  ];
  for (const [state, p, title, button] of cases) {
    const d = compute(p, { today: T });
    assert.equal(pageState(d), state, title);
    const h = headline(d, money);
    assert.ok(h.title.startsWith(title), `${state}: ${h.title}`);
    assert.ok(words(h.lede) <= 32, `${state}: ${words(h.lede)} words: ${h.lede}`);
    assert.doesNotMatch(h.lede, /harvesting|cost basis|wash-sale|realize/i, state);
    const P = draw(p);
    const hero = P.hero();
    assert.match(textOf(hero), new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    const filled = hero.all().filter((e) => (e.tagName === "BUTTON" && !/secondary/.test(String(e.className))) || (e.tagName === "A" && /(^|\s)btn(\s|$)/.test(String(e.className))));
    assert.deepEqual(filled.map((e) => textOf(e)), [button], state);
    // no other filled button outside a shut part or a form
    const others = P.root.all().filter((e) => e.tagName === "BUTTON" && !/secondary|link|undo/i.test(String(e.className)) && !e.closest("details") && !e.closest("form") && !hero.all().includes(e));
    assert.deepEqual(others.map((e) => textOf(e)), [], state);
  }
});

test("one list first: the losses, held in words, no 'long' or 'short' pill; the cash order one tap away repeats no row and drops none", () => {
  const p = plan();
  const d = compute(p, { today: T });
  const cash = cashRows(d);
  // every row of the order to sell in is either in the losses list or in cashRows, never both
  const harvested = new Set(d.harvest.map((x) => x.lot));
  for (const x of d.sellFirst) assert.ok(harvested.has(x.lot) !== cash.includes(x), x.symbol);
  assert.deepEqual(cash.map((x) => [x.symbol, x.lot.shares]), [["SPAXX", 12900], ["VTI", 200]]);
  // a loss of $1 or less is no harvest candidate: it stays in the cash order
  const tiny = compute(plan((p2) => { H(p2, "h3").costBasis = 12900.8; }), { today: T });
  assert.ok(cashRows(tiny).some((x) => x.symbol === "SPAXX"));
  assert.ok(!tiny.harvest.some((x) => x.symbol === "SPAXX"));
  const P = draw(p);
  const t = textOf(P.root);
  assert.equal((t.match(/Worth selling at a loss/g) ?? []).length, 1);
  assert.match(t, /VTI · 100 shares −\$3,000 Brokerage · bought 5\/2\/2026 · paid \$320 a share · held a year or less/);
  assert.match(t, /BND · 700 shares −\$4,900 Brokerage · purchases not typed · paid \$80 a share · counted as held over a year/);
  assert.ok(!P.root.all().some((e) => String(e.className).includes("pill")), "no pill");
  assert.doesNotMatch(t, /sell these first|this is called tax-loss harvesting\)|not split into lots/);
  // the cash part: shut, its rows only the ones not above; opening it writes nothing
  const part = P.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "cash");
  assert.equal(part.hasAttribute("open"), false);
  part.open = true; part.setAttribute?.("open", ""); part.dispatch("toggle");
  const body = textOf(part);
  assert.match(body, /SPAXX · 12,900 shares no gain/); assert.match(body, /VTI · 200 shares \+\$20,000/);
  assert.doesNotMatch(body, /BND|100 shares/);
  assert.equal(P.saved.length, 0, "opening a part changes nothing in the plan");
});

test("the 30-day rule: one line under the losses, in full one tap away, amber only when a purchase in the plan trips it", () => {
  const P = draw(plan());
  const harvest = P.root.all().find((e) => e.dataset?.harvest !== undefined);
  assert.ok(textOf(harvest).includes(WASH_SHORT));
  assert.ok(!harvest.all().some((e) => String(e.className).includes("notice")), "quiet when nothing trips it");
  const wash = P.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "wash");
  assert.equal(textOf(wash.querySelector(".fold-title")), "The 30-day rule");
  assert.ok(!wash.all().some((e) => String(e.className).includes("notice")), "no notice inside a shut part");
  assert.match(textOf(wash), /This is called the wash-sale rule\./);
  // a purchase of VTI 10 days ago in the IRA: the rule trips, the line turns amber
  const p = plan((q) => { q.holdings.push({ id: "h9", accountId: "ira", symbol: "VTI", name: "", shares: 20, price: 290, priceAsOf: T, costBasis: 5800, assetClass: "", expenseRatio: null, yield: null, lots: [{ id: "x9", date: "2026-09-06", shares: 20, cost: 5800 }] }); });
  assert.equal(washTripped(compute(p, { today: T })), true);
  const Q = draw(p);
  const h2 = Q.root.all().find((e) => e.dataset?.harvest !== undefined);
  const n = h2.all().find((e) => String(e.className).includes("notice"));
  assert.ok(n && String(n.className).includes("warn")); assert.equal(textOf(n), WASH_SHORT);
  assert.match(textOf(h2), /You bought 20 more shares of VTI on .* a retirement account, within 30 days/);
  // with no loss, no rule and no line
  const G = draw(plan(gainsOnly));
  assert.ok(!G.root.all().some((e) => e.tagName === "DETAILS" && e.dataset.part === "wash"));
  assert.doesNotMatch(textOf(G.root), /30 days/);
});

test("lots are typed only where they matter: taxable cards keep + Add a lot, retirement holdings are one quiet group; parts stay five at most", () => {
  const P = draw(plan());
  const cards = P.root.all().filter((e) => e.getAttribute?.("data-holding")).map((e) => e.getAttribute("data-holding"));
  assert.deepEqual(cards, ["h1", "h2", "h3"]);
  const group = P.root.all().find((e) => e.dataset?.sheltered !== undefined);
  assert.match(textOf(group), /^Accounts with no tax on selling Selling inside these accounts is not taxed, so their purchases need no lots\. Sam's 401\(k\): FXAIX, VFFVX Lee's IRA: VTIAX, VNQ Sam's Roth: ACME$/);
  assert.ok(!group.all().some((e) => e.tagName === "BUTTON"));
  assert.equal(P.root.all().filter((e) => e.tagName === "BUTTON" && textOf(e) === "+ Add a lot").length, 3);
  // the word at its first use, and what you paid in place of "cost"
  assert.match(textOf(P.root), /Each purchase is a lot: when you bought, the shares and what you paid\./);
  assert.match(textOf(P.root), /200 shares, bought 3\/10\/2021 \+\$20,000 paid \$38,000 \(\$190 a share\) · worth \$58,000 · held over a year/);
  // a retirement holding with a lot typed keeps its card, so the lot can still be removed
  const R = draw(plan((p) => { H(p, "h4").lots = [{ id: "r1", date: "2020-01-02", shares: 1, cost: 100 }]; }));
  assert.ok(R.root.all().some((e) => e.getAttribute?.("data-holding") === "h4"));
  assert.doesNotMatch(textOf(R.root.all().find((e) => e.dataset?.sheltered !== undefined)), /FXAIX/);
  // a single lot of one share reads right
  const S = draw(plan((p) => { H(p, "h1").shares = 201; H(p, "h1").lots = [{ id: "l1", date: "2021-03-10", shares: 200, cost: 38000 }, { id: "l2", date: "2026-05-02", shares: 1, cost: 320 }]; }));
  assert.match(textOf(S.root), /1 share, bought 5\/2\/2026/);
  // at most five parts, in one card
  assert.ok(P.root.all().filter((e) => e.tagName === "DETAILS" && e.dataset.part).length <= 5);
});
