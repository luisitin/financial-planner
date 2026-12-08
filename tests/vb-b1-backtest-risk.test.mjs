// tests/vb-b1-backtest-risk.test.mjs -- usability review p6-backtest-headline, p6-redesign-backtest, p6-risk-empty-confident
// and Risk's part of p6-unknown-class-hidden (batch vb, track b1). Backtest: a short note under the sentence, the plan's
// default mix said as typical, one filled step (set the mix you aim for, or how rough the ride is), the low point marked
// "lowest, <year>", the log-scale note first in "9 more numbers", "More on this" last. Risk: "A typical mix" while the
// plan's mix is nobody's choice, one filled step in the first card, the two frequencies told apart in "How this is worked
// out", holdings with no kind said with the way to pick one, "More on this" last. Nothing here writes the plan. The
// invented households of qa/ only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as dom from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { draw, HOUSEHOLDS, firstCard, isFilled, unseen } from "../qa/first-view-lib.mjs";
import * as BT from "../modules/investments/backtest/view.js";
import * as RK from "../modules/investments/risk/view.js";
import { compute as riskCompute } from "../modules/investments/risk/compute.js";

const T = "2026-11-15";
const squeeze = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const walk = (n) => (!(n instanceof FakeElement) ? n.data ?? "" : n.tagName === "STYLE" || n.hidden ? "" : n.childNodes.map(walk).join(" "));
const words = (el) => squeeze(walk(el));
/** The filled buttons a person sees before any tap. */
function filled(root) {
  const seen = (e) => { for (let p = e; p && p !== root; p = p.parentNode) { if (unseen(p)) return false; if (p !== e && p.tagName === "DETAILS" && !p.hasAttribute("open") && !e.closest?.("summary")) return false; } return true; };
  return root.all().filter((e) => isFilled(e) && seen(e)).map((e) => ({ words: words(e), href: e.getAttribute("href") }));
}
const linksRows = (root) => {
  const card = root.all().find((e) => e.tagName === "SECTION" && e.dataset?.links !== undefined);
  return card ? card.all().filter((e) => e.tagName === "A").map((a) => ({ href: a.getAttribute("href"), text: words(a) })) : null;
};
/** A page drawn by hand with a plan of our own (the shell's ctx, cut down). */
function page(view, key, plan) {
  const P = { plan: migrate(structuredClone(plan)), saved: [] };
  P.draw = () => {
    P.root = new FakeElement("main");
    view.render(P.root, { ui: dom, fmt: { ...fmt, today: () => T }, plan: P.plan, route: { group: "investments", id: key, rest: [], query: {} }, module: { group: "investments", id: key },
      store: { get: () => P.plan, update: (fn) => { const d = structuredClone(P.plan); fn(d); P.saved.push(d); P.plan = d; P.draw(); } }, redraw: P.draw });
    return P;
  };
  return P.draw();
}
const bt = (plan) => { BT.resetChoices(); BT.resetFlow(); return page(BT, "backtest", plan); };
const rk = (plan) => { RK.resetStretch(); return page(RK, "risk", plan); };

test("(a) every household and the empty plan: exactly one filled button, in its own words, and a first card of at most 40 words", async () => {
  const want = {
    "investments/backtest": { family: "Set the mix you aim for ›", renterDebt: "Set the mix you aim for ›", retiredCouple: "Set the mix you aim for ›", empty: "Set the mix you aim for ›" },
    "investments/risk": { family: "Set the mix you aim for ›", renterDebt: "Type your first fund ›", retiredCouple: "Set the mix you aim for ›", empty: "Add an investment account ›" },
  };
  const hrefOf = { "Set the mix you aim for ›": "#/investments/allocation", "Type your first fund ›": "#/investments/holdings", "Add an investment account ›": "#/balance/net-worth?add=investment" };
  for (const key of Object.keys(want)) for (const who of HOUSEHOLDS) {
    const { root, error, calls } = await draw(key, who);
    assert.equal(error, null, `${key} ${who}`);
    const f = filled(root);
    assert.deepEqual(f, [{ words: want[key][who], href: hrefOf[want[key][who]] }], `${key} ${who}`);
    const fc = firstCard(root);
    assert.ok(fc && fc.words <= 40, `${key} ${who}: ${fc?.words} words`);
    assert.equal(calls.update, 0, `${key} ${who}: drawing writes nothing`);
  }
  // a mix of one's own: Backtest's filled step is how rough that mix's ride is; Risk's is to change the mix aimed for
  const I = bt(investmentsPlan());
  assert.deepEqual(filled(I.root), [{ words: "How rough is the ride? ›", href: "#/investments/risk" }]);
  const R = rk(investmentsPlan());
  assert.deepEqual(filled(R.root), [{ words: "Change the mix you aim for ›", href: "#/investments/allocation" }]);
  // the chips stay a tint: the first mix's chips are not filled buttons
  assert.ok(!I.root.all().some((e) => e.tagName === "BUTTON" && isFilled(e) && /chip/.test(e.getAttribute("class") ?? "")));
});

test("(a) Backtest's line under the sentence: the plan's default mix is typical; a changed one says where it was set", () => {
  const F = bt(familyPlan(T));
  const hero = F.root.children[0];
  assert.match(words(hero), /Not adjusted for rising prices; the past is no forecast\. Your plan's mix is a typical 70% in stocks until you set your own\. Set the mix you aim for ›$/);
  const link = hero.all().find((e) => e.tagName === "A");
  assert.equal(link.style.minHeight, "44px");
  const p = familyPlan(T); p.retirement.stocksNow = 0.6;
  const S = bt(p);
  assert.match(words(S.root.children[0]), /Your plan's mix is the 60% in stocks set on the Will the money last\? page until you set your own\./);
  assert.doesNotMatch(words(S.root.children[0]), /typical/);
});

test("(b) Risk says \"A typical mix\" only while the plan's share is the usual one, with no target and no holdings", () => {
  const lede = (P) => words(P.root.all().find((e) => e.getAttribute?.("class") === "lede"));
  const F = rk(familyPlan(T));
  assert.match(lede(F), /^A typical mix \(70% stocks\): a bad year is the kind that comes about one year in six; /);
  const p = familyPlan(T); p.retirement.stocksNow = 0.6;
  assert.match(lede(rk(p)), /^Your plan's mix \(60% stocks\): /);
  // with holdings and a target of one's own the names stay
  assert.match(lede(rk(investmentsPlan())), /^What you hold \(/);
  const own = familyPlan(T); own.investments = { ...(own.investments ?? {}), target: { us_stocks: 0.5, intl_stocks: 0.2, bonds: 0.3 } };
  assert.match(lede(rk(own)), /^Your target mix \(70% stocks\)/);
  // heroSentence keeps compute's own label when handed it
  const d = riskCompute(migrate(familyPlan(T)), { today: T });
  assert.equal(RK.heroMix(d, migrate(familyPlan(T))).label, "A typical mix");
  assert.equal(d.main.label, "Your plan's mix", "compute's own label is unchanged");
  // the note under the first card says the same (it said "your plan's mix" one line under "A typical mix")
  const note = d.notes.find((n) => n.startsWith("No holdings yet"));
  assert.equal(RK.noteWords(note, d, migrate(familyPlan(T))), "No holdings yet: the figures use a typical mix and the balances of your investment accounts.");
  assert.match(textOf(F.root), /No holdings yet: the figures use a typical mix and the balances/);
  const d60 = riskCompute(migrate(p), { today: T });
  assert.match(RK.noteWords(d60.notes.find((n) => n.startsWith("No holdings yet")), d60, migrate(p)), /use your plan's mix \(the stock share set on the Will the money last\? page\)/);
});

test("(b) Risk's \"How this is worked out\" first tells the headline's bad year from a losing year", () => {
  const F = rk(familyPlan(T));
  const how = F.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how");
  const first = how.all().find((e) => e.tagName === "P");
  assert.equal(words(first), "A bad year here is a fall as big as the mix's usual yearly swing (13%), which comes about one year in six; a year that loses any money at all comes about one year in four.");
  assert.equal(RK.twoKinds({ stdev: 0.05, lossShare: 0 }, (x) => fmt.pct(x, 0)), "A bad year here is a fall as big as the mix's usual yearly swing (5%), which comes about one year in six; this mix has not lost money in any year since 1871.");
});

test("(c) the investments household's Risk says ACME has no kind yet, with the way to pick one", () => {
  const R = rk(investmentsPlan());
  const note = R.root.all().find((e) => /notice/.test(e.getAttribute?.("class") ?? "") && /no kind yet/.test(words(e)));
  assert.ok(note, "the notice");
  assert.match(words(note), /^ACME \(\$90,000\) has no kind yet \(stocks, bonds and so on\), so it is left out of these figures\. Pick a kind for ACME ›$/);
  const a = note.all().find((e) => e.tagName === "A");
  assert.match(a.getAttribute("href"), /^#\/investments\/holdings\?edit=/);
  assert.ok(!isFilled(a), "an outlined link, not a second filled button");
  // several: the same words as Allocation, Rebalance and Stocks by age
  const money = (n) => fmt.money(n, "USD");
  assert.equal(RK.unsortedSentence([{ symbol: "AAA", value: 1 }, { symbol: "BBB", value: 2 }, { symbol: "CCC", value: 3 }], 6, money), "3 holdings ($6) have no kind yet (stocks, bonds and so on), so they are left out of these figures: AAA, BBB and CCC.");
  assert.equal(RK.unsortedSentence([], 0, money), "");
  assert.equal(RK.unsortedGo([{ id: "h 1", symbol: "AAA" }]).href, "#/investments/holdings?edit=h%201");
  // the family holds nothing, so no such notice
  assert.ok(!rk(familyPlan(T)).root.all().some((e) => /no kind yet/.test(words(e)) && /notice/.test(e.getAttribute?.("class") ?? "")));
});

test("(d) heroNoteShort's two cases; heroNote is unchanged", () => {
  assert.equal(BT.heroNoteShort({ real: false }), "Not adjusted for rising prices; the past is no forecast.");
  assert.equal(BT.heroNoteShort({ real: true }), "In today's dollars; the past is no forecast.");
  assert.equal(BT.heroNote({ real: false }), "In each year's dollars, before rising prices. The past shows what markets did, not what they will do.");
});

test("(e) the low point is marked \"lowest, <year>\"; the log-scale note opens \"9 more numbers\"", () => {
  assert.equal(BT.lowMark(1932), "lowest, 1932");
  const F = bt(familyPlan(T));
  const svgText = F.root.all().filter((e) => e.tagName === "TEXT" || e.tagName === "text").map(words);
  assert.ok(svgText.includes("lowest, 1932"), svgText.join(" | "));
  assert.doesNotMatch(words(F.root.children[1]), /Log scale/);
  const nums = F.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "numbers");
  nums.setAttribute("open", ""); nums.dispatch?.("toggle");
  const firstP = nums.all().find((e) => e.tagName === "P");
  assert.equal(words(firstP), BT.LOG_NOTE);
  assert.equal(F.saved.length, 0);
});

test("(f) both pages end on \"More on this\"", async () => {
  const B = await draw("investments/backtest", "family");
  assert.deepEqual(linksRows(B.root), [{ href: "#/investments/allocation", text: "Is my mix right? Allocation ›" }]);
  const R = await draw("investments/risk", "family");
  assert.deepEqual(linksRows(R.root), [{ href: "#/investments/backtest", text: "How did this mix do in the past? Backtest ›" }, { href: "#/retirement/sequence-risk", text: "What if a crash comes as I retire? Order of returns ›" }]);
  for (const r of [B.root, R.root]) assert.equal(r.childNodes.filter((n) => n instanceof FakeElement).at(-1).dataset.links, "");
});

test("(g) drawing and opening every part writes nothing", () => {
  for (const P of [bt(familyPlan(T)), bt(investmentsPlan()), rk(familyPlan(T)), rk(investmentsPlan())]) {
    const before = JSON.stringify(P.plan);
    for (const el of P.root.all().filter((e) => e.tagName === "DETAILS")) { el.setAttribute("open", ""); el.dispatch?.("toggle"); el.removeAttribute("open"); el.dispatch?.("toggle"); }
    assert.equal(JSON.stringify(P.plan), before);
    assert.equal(P.saved.length, 0);
  }
});
