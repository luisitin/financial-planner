// tests/uw-w1-invest-one-story.test.mjs -- usability batch uw, track w1 (2026-12-07): Allocation, Rebalance and Stocks by
// age tell one story.
//   p6-rebalance-contradict: while a rebalance is due, an Allocation row that is close enough says what the rebalance does
//     to it ("close enough, but a full rebalance sells about $40,100"), and Rebalance's trade of that kind says why it is in the
//     list ("close enough on its own; ..."); the figures are compute's own and agree.
//   p6-unknown-class-hidden: a holding with no kind is named in one sentence, the same on the three pages, with a 44 px way
//     to Holdings' form for it.
//   j89 / j49: "More on this" on each page; Rebalance's no-holdings hero in about 25 words.
// Words only: no compute.js is changed. Every plan is an invented household from qa/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { compute as allocOf } from "../modules/investments/allocation/compute.js";
import { compute as rebOf } from "../modules/investments/rebalance/compute.js";
import { compute as holdingsOf } from "../modules/investments/holdings/compute.js";
import { unsortedWords } from "../modules/investments/allocation/words.js";
import { money as moneyOf } from "../core/format.js";

const T = "2026-11-30";
const url = (k) => new URL(`../modules/investments/${k}/view.js`, import.meta.url).href;
const route = (id) => ({ group: "investments", id, rest: [] });
const draw = (id, plan) => renderPage(url(id), plan, T, { route: route(id) });
const inv = () => migrate(investmentsPlan(T));
const money = (n) => moneyOf(n, "USD");
const HOUSEHOLDS = [...ARCHETYPES.map((a) => ({ name: a.id, plan: migrate(a.build()) })), { name: "empty plan", plan: migrate(emptyPlan()) }];
const rowsOf = (root) => root.all().filter((e) => e.tagName === "LI" && e.dataset?.cls);
const linksOf = (root) => {
  const card = root.all().find((e) => e.dataset && "links" in e.dataset);
  return card ? card.all().filter((e) => e.tagName === "A").map((a) => [textOf(a.all().find((x) => x.className === "t")), textOf(a.all().find((x) => x.className === "d")), a.getAttribute("href")]) : null;
};
const unsortedNotices = (root) => root.all().filter((e) => /\bnotice\b/.test(e.className || "") && e.all().some((x) => x.dataset && "unsorted" in x.dataset));
const tradeRecords = (root) => {
  const card = root.children.find((c) => /^The trades/.test(textOf(c)));
  return card ? card.all().filter((e) => e.tagName === "LI").map(textOf) : [];
};

test("(a) the investments fixture: Allocation's dollars to move are Rebalance's trades, and both say why", async () => {
  const plan = inv();
  const a = allocOf(structuredClone(plan), { today: T }), r = rebOf(structuredClone(plan), { today: T });
  assert.ok(a.flaggedCount > 0 && r.needed);
  let close = 0;
  for (const row of a.rows.filter((x) => Math.abs(x.move) >= 1)) {
    const mine = r.trades.filter((t) => t.cls === row.cls);
    if (row.move < 0) assert.ok(Math.abs(mine.filter((t) => t.kind === "sell").reduce((s, t) => s + t.amount, 0) + row.move) < 1, row.cls);
    else {
      const left = r.leftover.filter((l) => l.cls === row.cls).reduce((s, l) => s + l.amount, 0);
      assert.ok(Math.abs(mine.filter((t) => t.kind === "buy").reduce((s, t) => s + t.amount, 0) + left - row.move) < 1, row.cls);
    }
    if (!row.flagged) close++;
  }
  assert.ok(close >= 1, "the fixture has a kind that is close enough and still traded");
  const A = await draw("allocation", plan);
  const intl = rowsOf(A.root).find((e) => e.dataset.cls === "intl_stocks");
  assert.match(textOf(intl), /on track/);
  assert.match(textOf(intl), /close enough, but a full rebalance sells about \$40,100/);
  // a marked row reads as before
  assert.match(textOf(rowsOf(A.root).find((e) => e.dataset.cls === "us_stocks")), /Aiming for 50% · sell about \$73,250 · \$513,000 held/);
  const R = await draw("rebalance", plan);
  const vtiax = tradeRecords(R.root).find((t) => /^Sell VTIAX/.test(t));
  assert.match(vtiax, /close enough on its own; sold so the buys can be paid for/);
  assert.ok(tradeRecords(R.root).filter((t) => /close enough on its own/.test(t)).length === r.trades.filter((t) => !r.rows.find((x) => x.cls === t.cls).flagged).length);
  // both "How this is worked out" parts say the rebalance is a full one
  for (const P of [A, R]) {
    const how = P.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "how");
    how.open = true; how.dispatch("toggle");
    assert.match(textOf(how), /When any kind is marked, Rebalance brings every kind back to what you aim for, so it also trims or tops up a kind that is close enough\./);
  }
});

test("(b) every household and the empty plan: no row says 'but a full rebalance', no trade is drawn", async () => {
  for (const { name, plan } of HOUSEHOLDS) {
    const A = await draw("allocation", plan);
    assert.doesNotMatch(A.text(), /but a full rebalance/, name);
    const R = await draw("rebalance", plan);
    assert.equal(tradeRecords(R.root).length, 0, name);
  }
});

test("(c) a holding with no kind is named word for word on the three pages; with a kind picked, none is", async () => {
  const plan = inv();
  const h = holdingsOf(structuredClone(plan), { today: T });
  const list = h.items.filter((x) => x.cls === "unknown");
  assert.deepEqual(list.map((x) => x.symbol), ["ACME"]);
  const words = unsortedWords(list, h.byClass.find((c) => c.cls === "unknown").value, money);
  assert.equal(words, "ACME ($90,000) has no kind yet (stocks, bonds and so on), so it is left out of these figures.");
  for (const id of ["allocation", "rebalance", "glide-path"]) {
    const P = await draw(id, plan);
    const n = unsortedNotices(P.root);
    assert.equal(n.length, 1, id);
    assert.equal(textOf(n[0]), `${words} Pick a kind for ACME ›`, id);
    const a = n[0].all().find((x) => x.tagName === "A");
    assert.equal(a.getAttribute("href"), "#/investments/holdings?edit=h8", id);
    assert.match(String(a.className), /\bbtn secondary\b/, id);
    assert.doesNotMatch(P.text(), /no asset class yet|no kind of investment picked yet/, id);
  }
  // Stocks by age: right under the hero, before the chart
  const G = await draw("glide-path", plan);
  assert.equal(G.root.children[1], unsortedNotices(G.root)[0]);
  const sorted = inv();
  sorted.holdings.find((x) => x.id === "h8").assetClass = "us_stocks";
  for (const id of ["allocation", "rebalance", "glide-path"]) {
    const P = await draw(id, sorted);
    assert.equal(unsortedNotices(P.root).length, 0, id);
    assert.doesNotMatch(P.text(), /has no kind yet|have no kind yet/, id);
  }
});

test("(d) More on this: each page's questions, names and addresses", async () => {
  const plan = inv();
  assert.deepEqual(linksOf((await draw("allocation", plan)).root), [
    ["What should I buy or sell to get back?", "Rebalance", "#/investments/rebalance"],
    ["How much could it drop in a bad year?", "Risk", "#/investments/risk"]]);
  assert.deepEqual(linksOf((await draw("rebalance", plan)).root), [
    ["Is my target mix right?", "Allocation", "#/investments/allocation"],
    ["Can I sell with less tax?", "Tax lots and harvesting", "#/investments/tax-lots"]]);
  assert.deepEqual(linksOf((await draw("glide-path", plan)).root), [
    ["What is my mix today?", "Allocation", "#/investments/allocation"],
    ["What would I buy or sell?", "Rebalance", "#/investments/rebalance"]]);
  // Allocation with no target of its own ("pick"): Risk only (nothing to trade back to); Rebalance while waiting: none;
  // none with no holdings
  const pick = inv(); pick.investments.target = null;
  assert.deepEqual(linksOf((await draw("allocation", pick)).root), [["How much could it drop in a bad year?", "Risk", "#/investments/risk"]]);
  assert.equal(linksOf((await draw("rebalance", pick)).root), null, "waiting");
  for (const id of ["allocation", "rebalance", "glide-path"]) assert.equal(linksOf((await draw(id, migrate(emptyPlan()))).root), null, id);
});

test("(e) Rebalance with no holdings: the hero is at most 40 words in every household", async () => {
  for (const { name, plan } of HOUSEHOLDS) {
    const R = await draw("rebalance", plan);
    const hero = R.root.children[0];
    const lede = textOf(hero.all().find((e) => /\blede\b/.test(e.className || "")));
    assert.equal(lede, "The trades that bring your mix back to its target: sell where it costs no tax, buy with the cash that frees up.", name);
    const words = textOf(hero).replace(/^Rebalance\s*/, "").split(/\s+/).filter(Boolean).length;
    assert.ok(words <= 40, `${name}: ${words} words`);
  }
  // the dropped sentence opens "How this is worked out" once there are trades
  const R = await draw("rebalance", inv());
  const how = R.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "how");
  how.open = true; how.dispatch("toggle");
  assert.match(textOf(how), /It works from your funds and the mix you aim for\. Sells come first/);
});

test("(f) opening any part on the three pages writes nothing", async () => {
  for (const plan of [inv(), migrate(emptyPlan())]) for (const id of ["allocation", "rebalance", "glide-path"]) {
    const P = await draw(id, plan);
    for (const d of P.root.all().filter((e) => e.tagName === "DETAILS")) { d.open = true; d.dispatch("toggle"); d.open = false; d.dispatch("toggle"); }
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(P.saved.length, 0, id);
  }
});
