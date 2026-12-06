// tests/ul-l5-fees-risk.test.mjs -- usability review p6-fees-headline, p6-hero-walls, p6-jargon (2026-11-26, track l5):
//   Fees: the headline is what a person could act on (what lower-cost funds would keep), named for what the code compares
//     (no advisor's fee, no trading fees, a plan at work's own fee still paid); the whole cost second, in one sentence;
//     the end balances in "How this is worked out"; one fee rate on the first view.
//   Risk: one large figure, one sentence on how often such a year comes and the worst on record; the paragraph that said
//     the four tiles again waits in "How this is worked out"; three tiles.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute as fees, headlineOf, sentenceOf, ledeOf, keepsMore, notOnFile, cheapDrops, savedWords, CHEAP_ER } from "../modules/investments/fees/compute.js";
import { compute as risk } from "../modules/investments/risk/compute.js";
import { heroSentence } from "../modules/investments/risk/view.js";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import * as fmt from "../core/format.js";

const T = "2026-09-16";
const money = (n) => fmt.money(n, "USD");
const pct0 = (x) => fmt.pct(x, 0);
const words = (s) => s.split(" ").filter((w) => /[A-Za-z0-9]/.test(w)).length;
const RATE = /\d+(\.\d+)?%/g;
const feesOf = (set) => { const p = investmentsPlan(); set?.(p); return fees(migrate(p), { today: T }); };

test("fees headline: funds only, what lower-cost funds would keep; the whole cost second; one rate", () => {
  const d = feesOf();
  assert.equal(keepsMore(d), true); assert.deepEqual(cheapDrops(d), []);
  assert.equal(headlineOf(d, money), "Lower-cost funds could keep you about $13,571 more");
  const s = sentenceOf(d, money);
  assert.equal(s, "That assumes every fund at 0.05% a year, what a broad index fund charges. Your fees take $519 a year now, about $205,346 over 37 years.");
  assert.deepEqual(s.match(RATE), ["0.05%"], "one fee rate: the comparison's");
  assert.ok(words(s) <= 30);
  assert.ok(!/11,\d{3},\d{3}/.test(headlineOf(d, money) + s), "no end balance on the first card");
});

test("fees headline: with an advisor's fee typed the saving says it drops the advisor (reviewer's fix); trading the same; a plan fee still paid", () => {
  const a = feesOf((p) => { p.investments.advisoryFee = 0.01; });
  assert.deepEqual(cheapDrops(a), ["no advisor's fee"]);
  assert.match(headlineOf(a, money), /^Lower-cost funds and no advisor's fee could keep you about \$[\d,]+ more$/);
  assert.equal(a.cheapSaves > 1000, true);
  const t = feesOf((p) => { p.investments.tradingFees = { year: 2026, amount: 240 }; });
  assert.equal(headlineOf(t, money), "Lower-cost funds and no trading fees could keep you about $44,441 more");
  const all = feesOf((p) => { p.investments.advisoryFee = 0.01; p.investments.planFees = { k401: { dollars: 100 } }; p.investments.tradingFees = { year: 2026, amount: 240 }; });
  assert.equal(headlineOf(all, money), "Lower-cost funds, no advisor's fee and no trading fees could keep you about $3,267,599 more");
  assert.equal(sentenceOf(all, money), "That assumes every fund at 0.05% a year, what a broad index fund charges, still paying your plan's own fee. Your fees take $10,554 a year now, about $3,472,247 over 37 years.");
  // the figures stay the code's: the headline's amount is cheapSaves, the sentence's lifetimeCost
  assert.ok(headlineOf(all, money).includes(money(all.cheapSaves)) && sentenceOf(all, money).includes(money(all.lifetimeCost)));
  assert.equal(CHEAP_ER, 0.0005);
});

test("fees headline: already low, nothing to pay, every fee unknown, nothing invested", () => {
  const low = feesOf((p) => { for (const x of p.holdings) x.expenseRatio = 0.0003; });
  assert.equal(keepsMore(low), false);
  assert.equal(headlineOf(low, money), "Your investments cost almost nothing to hold");
  assert.match(sentenceOf(low, money), /^Your fees take \$291 a year now, about \$[\d,]+ over 37 years; a broad index fund at 0\.05% would not cost less\.$/);
  const zero = feesOf((p) => { for (const x of p.holdings) x.expenseRatio = 0; });
  assert.equal(headlineOf(zero, money), "Your investments cost almost nothing to hold");
  assert.equal(sentenceOf(zero, money), "0.00% on average across $969,500: index-fund territory. Nothing to change here.");
  const unknown = feesOf((p) => { for (const x of p.holdings) { x.expenseRatio = null; x.symbol = `ZZ${x.id}`; } });
  assert.equal(notOnFile(unknown), true);
  assert.equal(headlineOf(unknown, money), "Your funds' yearly fees are not on file yet");
  assert.match(sentenceOf(unknown, money), /yearly fee \(the "expense ratio" on its statement\)/);
  assert.equal(savedWords("x", unknown, money), "Saved.", "never 'almost nothing' while nothing is known");
  assert.equal(notOnFile(feesOf()), false, "one unknown among priced funds: the notice says it, the headline stands");
  const none = fees(emptyPlan(), { today: T });
  assert.equal(none.ready, false);
  assert.equal(savedWords("x", none, money), "Saved. These fees count once your funds are on the Holdings page.");
});

test("fees: the long line (ledeOf) is unchanged and is in 'How this is worked out'; the first card holds no end balance", async () => {
  assert.match(ledeOf(feesOf(), money, (x) => fmt.pct(x, 1)), /the money ends at \$11,168,265 instead of \$11,373,611/);
  const { FakeElement } = await import("../qa/fixtures/fake-dom.mjs");
  const ui = await import("../core/ui/dom.js");
  const { render } = await import("../modules/investments/fees/view.js");
  const saved = [];
  const plan = migrate(investmentsPlan());
  const root = new FakeElement("main");
  render(root, { ui, fmt: { ...fmt, today: () => T }, plan, module: { group: "investments", id: "fees" }, route: { group: "investments", id: "fees", rest: [], query: {} }, go: () => {}, store: { get: () => plan, update: (fn) => saved.push(fn) }, redraw: () => {} });
  const hero = root.children[0];
  assert.equal(hero.textContent.match(RATE).length, 1, hero.textContent);
  assert.ok(!/11,1|11,3/.test(hero.textContent));
  const how = root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how");
  assert.ok(how && !how.hasAttribute("open"));
  assert.match(how.textContent, /instead of \$11,373,611/);
  assert.ok(!root.all().some((e) => /\bstat\b/.test(e.className ?? "")), "no tiles: the sentence says the yearly and whole cost");
  // opening a part writes nothing
  how.setAttribute("open", ""); how.dispatch?.("toggle");
  assert.equal(saved.length, 0);
  assert.ok(!/expense ratio not on file/.test(root.textContent), "the row says 'yearly fee not on file'");
});

test("risk sentence: how often such a year comes and the worst on record, with money and without", () => {
  const d = risk(investmentsPlan(), { today: T });
  const s = heroSentence(d.main, d.amount, money, pct0);
  assert.match(s, /^What you hold \(\d+% stocks\): a bad year is the kind that comes about one year in six; the worst on record, 1931, lost \d+% \(\$[\d,]+ of yours\)\.$/);
  assert.ok(words(s) <= 30);
  const e = risk(emptyPlan(), { today: T });
  assert.equal(heroSentence(e.main, 0, money, pct0), "Your plan's mix (70% stocks) has lost money in about one year in four since 1871; the worst on record, 1931, lost 31%.");
  assert.ok(!/bad year/.test(heroSentence(e.main, 0, money, pct0)));
  // made-up mixes for the other branches
  const m = { label: "A mix", weights: { stocks: 0 }, worstYear: 0.004, worstYearWhen: 1946, worstYearDollars: 0, lossShare: 0 };
  assert.equal(heroSentence(m, 0, money, pct0), "A mix (0% stocks) has not lost money in any year since 1871; even its worst year on record, 1946, grew 0%.");
});

test("risk page: three tiles, the old paragraph in 'How this is worked out', not on the first card", async () => {
  const { FakeElement, textOf } = await import("../qa/fixtures/fake-dom.mjs");
  const ui = await import("../core/ui/dom.js");
  const { render } = await import("../modules/investments/risk/view.js");
  for (const plan0 of [investmentsPlan(), familyPlan(T), emptyPlan()]) {
    const plan = migrate(structuredClone(plan0));
    const root = new FakeElement("main");
    render(root, { ui, fmt: { ...fmt, today: () => T }, plan, module: { group: "investments", id: "risk" }, route: { group: "investments", id: "risk", rest: [], query: {} }, store: { get: () => plan, update: () => assert.fail("nothing saved") }, redraw: () => {} });
    const hero = textOf(root.children[0]);
    assert.ok(!/typical swing|averaged/.test(hero), hero);
    assert.equal(root.all().filter((e) => /\bstat\b/.test(e.className ?? "") && e.tagName !== "SPAN").length >= 3, true);
    assert.deepEqual(root.all().filter((e) => e.classList?.contains?.("stat")).length, 3);
    const how = root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how");
    how.setAttribute("open", "");
    assert.match(textOf(how), /since 1871, a mix like this has averaged [\d.]+% a year, with a typical swing of \d+% up or down/);
  }
});
