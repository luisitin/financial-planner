// tests/uz-z5-gifting-inheritance.test.mjs -- usability batch uz, track z5 (p10-01, p10-05): with gifts on file Gifting opens on
// its answer in words (no tax and no forms; a gift tax return but no tax; a return only because the gifts are split) and one
// filled button; Expected inheritance with an answer opens on "If it comes, you could spend about $X a month more", its tiles
// What arrives and In all, a month, and one filled button; not ready, on the question and Will the money last?. Nothing on
// file, both pages stay as the design log chose. Drawn on the fake DOM with the invented households in qa/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { isFilled, firstCard, unseen } from "../qa/first-view-lib.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { render as giftingView, giftingHero } from "../modules/estate/gifting/view.js";
import { compute as gifting } from "../modules/estate/gifting/compute.js";
import { render as inheritanceView, inheritanceHero } from "../modules/estate/inheritance/view.js";
import { compute as inheritance, answerSentence } from "../modules/estate/inheritance/compute.js";

FakeElement.prototype.reset ??= function () {};
const TODAY = "2026-11-26";
const all = (el) => [el, ...el.all()];
const words = (t) => t.split(" ").filter((w) => /[A-Za-z0-9]/.test(w)).length;
const gMoney = (n) => fmt.money(Math.round(n), "USD");
const iMoney = (n) => fmt.money(Math.round(n / 10) * 10, "USD");
function draw(view, plan0, id) {
  let p = migrate(structuredClone(plan0));
  const saved = [];
  let root;
  const go = () => { root = new FakeElement("main"); view(root, { ui, fmt: { ...fmt, today: () => TODAY }, plan: p, route: { group: "estate", id, rest: [], query: {} }, module: { group: "estate", id },
    computeRemote: (key, prm) => ({ then: (ok) => ok(inheritance(p, prm)) }),
    store: { get: () => p, update: (fn) => { const d = structuredClone(p); fn(d); saved.push(d); p = d; go(); } }, redraw: go }); };
  go();
  return { root: () => root, saved, plan: () => p };
}
/** The filled buttons a person sees without opening anything. */
const filled = (root) => all(root).filter((e) => isFilled(e) && !(() => { for (let n = e; n; n = n.parentNode) { if (unseen(n)) return true; if (n !== e && n.tagName === "DETAILS" && !n.hasAttribute("open")) return true; } return false; })());
const hero = (root) => all(root).find((e) => /\bhero\b/.test(e.className || ""));
const firstOf = (root) => all(root).find((e) => /\bcard\b/.test(e.className || "") && e.tagName === "SECTION");
const giftPlan = (gifts) => { const p = familyPlan(TODAY); p.estate.gifts = gifts.map((g, i) => ({ id: `gf${i}`, year: 2026, kind: "cash", ...g, from: g.from === "both" ? "both" : p.household.people[0].id })); return p; };

// ---------------------------------------------------------------- Gifting
test("Gifting, nothing on file, every household: the hero unchanged and Add gift the one filled button", () => {
  for (const [who, mk] of [["family", () => familyPlan(TODAY)], ["renter", renterDebtPlan], ["retired", retiredCouplePlan], ["empty", emptyPlan]]) {
    const plan = mk(); plan.estate = { ...(plan.estate ?? { documents: [], beneficiaries: [] }), gifts: [] };
    const pg = draw(giftingView, plan, "gifting");
    const h = hero(pg.root());
    assert.equal(textOf(h.querySelector("h1")), "Giving while you are alive", who);
    assert.deepEqual(filled(pg.root()).map(textOf), ["Add gift"], who);
  }
});

const STATES = [
  ["a return, no tax", [{ to: "Cy", amount: 30000 }], (d) => ({ h1: "Your 2026 gifts need a gift tax return (Form 709), but no tax", lede: `${gMoney(d.byYear[0].overTotal)} is over the yearly limit and uses part of your lifetime exemption; the form is due April 15, 2027.`, button: "See the gift tax returns" })],
  ["no forms", [{ to: "Cy", amount: 10000 }], (d) => ({ h1: "Your gifts need no tax and no forms", lede: `In 2026 you give ${gMoney(10000)} in all, each within the ${gMoney(d.annualExclusion)} a giver can give one person.`, button: "Could the estate owe estate tax? ›" })],
  ["split only", [{ to: "Cy", amount: 15000, from: "both" }], () => ({ h1: "Your 2026 gifts need a gift tax return only because they are split", lede: "Entered as from one of you, no form is needed: tap the gift and change From.", button: "See the gift tax returns" })],
  ["split, over one giver's limit", [{ to: "Cy", amount: 30000, from: "both" }], () => ({ h1: "Your 2026 gifts need a gift tax return (Form 709), but no tax", lede: "Splitting the gifts between you is chosen on that form, due April 15, 2027.", button: "See the gift tax returns" })],
];
for (const [name, gifts, want] of STATES) test(`Gifting with gifts (${name}): the answer in words first, one filled button, no tile, no $0 line`, () => {
  const plan = giftPlan(gifts);
  const d = gifting(migrate(structuredClone(plan)), { today: TODAY });
  const w = want(d);
  const pg = draw(giftingView, plan, "gifting");
  const first = firstOf(pg.root());
  assert.ok(/\bhero\b/.test(first.className), "the hero is the first card");
  assert.equal(textOf(first.querySelector("h1")), w.h1);
  assert.equal(textOf(first.querySelector(".lede")), w.lede);
  assert.ok(words(textOf(first)) <= 40, `${words(textOf(first))} words in the first card`);
  assert.equal(first.querySelectorAll(".stat").length, 0, "no tile in the first card");
  assert.ok(!all(pg.root()).some((e) => /\bstat\b/.test(e.className || "")), "the two tiles are gone");
  assert.deepEqual(filled(pg.root()).map(textOf), [w.button]);
  const fc = firstCard(pg.root());
  assert.equal(fc.heading, w.h1); assert.ok(fc.words <= 40);
  const t = textOf(pg.root());
  const line = t.match(/Lifetime exemption these gifts use: [^.]*\./)?.[0] ?? "";
  assert.ok(!/\$0\b/.test(line), line);
  // the list still leads the cards under the hero; the add form waits behind its outlined button; the rules card comes last
  assert.ok(t.indexOf(w.h1) < t.indexOf("Your gifts Tap") && t.indexOf("Your gifts Tap") < t.indexOf("+ Add another gift") && t.indexOf("+ Add another gift") < t.indexOf("with no tax and no paperwork"));
  // the lifetime exemption left waits in the rules part, which still says 3 rules
  const rules = all(pg.root()).find((e) => e.tagName === "DETAILS" && e.dataset.part === "rules");
  assert.equal(textOf(rules.querySelector(".fold-status")), "3 rules");
  assert.ok(textOf(rules).includes(`Lifetime exemption left: ${gMoney(Math.min(...Object.values(d.lifetimeLeft)))}, the lower of yours.`));
  assert.ok(!seenWords(pg.root()).includes("Lifetime exemption left"), "out of the first view");
});

/** The words a person sees without opening anything. */
function seenWords(el) {
  const walk = (n) => (n.data !== undefined ? n.data : n.hidden ? "" : n.tagName === "DETAILS" && !n.hasAttribute("open") ? walk(n.childNodes.find((c) => c.tagName === "SUMMARY") ?? { data: "" }) : n.tagName === "STYLE" ? "" : n.childNodes.map(walk).join(" "));
  return walk(el).replace(/\s+/g, " ").trim();
}

test("Gifting with a return: the filled button writes nothing, and the lifetime line names only who uses some", () => {
  const pg = draw(giftingView, giftPlan([{ to: "Cy", amount: 30000 }]), "gifting");
  filled(pg.root())[0].dispatch("click");
  assert.equal(pg.saved.length, 0);
  assert.match(textOf(pg.root()), /Lifetime exemption these gifts use: Ana \$11,000\./);
  // a gift saved still says so in green
  all(pg.root()).find((e) => e.tagName === "LI" && /Cy/.test(textOf(e))).dispatch("click");
  all(pg.root()).find((e) => e.tagName === "FORM").dispatch("submit");
  assert.equal(pg.saved.length, 1);
  assert.match(textOf(pg.root()), /Changes saved\./);
});

test("Gifting: giftingHero says gift tax may be due once a lifetime exemption is used up (no household in qa/ reaches it)", () => {
  const d = gifting(migrate(structuredClone(giftPlan([{ to: "Cy", amount: 30000 }]))), { today: TODAY });
  const h = giftingHero({ ...d, lifetimeLeft: { ...d.lifetimeLeft, [d.givers[0].id]: 0 } }, gMoney);
  assert.equal(h.title, "Your gifts go past the lifetime exemption: gift tax may be due");
  assert.equal(h.state, "spent"); assert.ok(!h.estateTax);
  assert.equal(giftingHero(d, gMoney).state, "over");
});

// ---------------------------------------------------------------- Expected inheritance
const inhPlan = (amount = 200000) => { const p = familyPlan(TODAY); p.estate.inheritance = { items: [{ id: "ih1", from: "Aunt Bea", amount, year: 2035, kind: "cash" }] }; return p; };
test("Expected inheritance with an answer: the headline names the month more, tiles What arrives and In all, a month, Long-term care filled", () => {
  const pg = draw(inheritanceView, inhPlan(), "inheritance");
  const d = inheritance(pg.plan(), { today: TODAY });
  assert.ok(d.ready && d.withIt.success);
  const first = firstOf(pg.root());
  assert.ok(/\bhero\b/.test(first.className));
  assert.equal(textOf(first.querySelector("h1")), `If it comes, you could spend about ${iMoney(d.extraMonthly)} a month more`);
  assert.equal(textOf(first.querySelector(".lede")), answerSentence(d, iMoney));
  const tiles = first.querySelectorAll(".stat").map((s) => textOf(s).replace(/\u200b/g, ""));   // a tile's figure may wrap after a comma
  assert.equal(tiles.length, 2);
  assert.ok(tiles[0].includes("What arrives") && tiles[1].includes("In all, a month") && tiles[1].includes(iMoney(d.withIt.affordableMonthly)));
  assert.ok(!textOf(pg.root()).includes(`+${iMoney(d.extraMonthly)}`), "the tile that repeated the headline is gone");
  const f = filled(pg.root());
  assert.equal(f.length, 1); assert.equal(textOf(f[0]), "Could care in later life use it up? ›"); assert.equal(f[0].getAttribute("href"), "#/insurance/ltc");
  assert.ok(firstCard(pg.root()).words <= 40);
  const card = all(pg.root()).find((e) => e.dataset?.links !== undefined);
  const rows = textOf(card);
  assert.ok(!rows.includes("Could care in later life use it up first?"), "More on this never repeats the hero's button");
  assert.ok(rows.includes("What does more income cost you this year?") && rows.includes("Bracket explorer") && !rows.includes("Your tax bracket"));
});

test("Expected inheritance: the headline's three cases, read from compute's fields", () => {
  const d = inheritance(migrate(inhPlan()), { today: TODAY });
  assert.equal(inheritanceHero(d, iMoney).state, "more");
  assert.equal(inheritanceHero({ ...d, extraMonthly: 4 }, iMoney).title, "If it comes, it changes little");
  const short = { ...d, withIt: { ...d.withIt, success: false, failYear: 2070 }, base: { ...d.base, success: false, failYear: 2065 } };
  const h = inheritanceHero(short, iMoney);
  assert.equal(h.title, "Even with it, the money could run out before the plan ends");
  assert.equal(h.lede, "Even with it the money runs out, in 2070 instead of 2065.");
});

test("Expected inheritance not ready: the question, what the plan needs, Will the money last? filled", () => {
  const plan = inhPlan(); for (const p of plan.household.people) delete p.birthDate;
  const pg = draw(inheritanceView, plan, "inheritance");
  const d = inheritance(pg.plan(), { today: TODAY });
  assert.ok(!d.ready);
  const first = firstOf(pg.root());
  assert.equal(textOf(first.querySelector("h1")), "What would it change if it came?");
  assert.ok(words(textOf(first.querySelector(".lede"))) <= 40);
  assert.deepEqual(filled(pg.root()).map(textOf), ["Will the money last? ›"]);
  assert.ok(textOf(pg.root()).includes("+ Add another inheritance"));
  // not ready, More on this still offers Long-term care
  assert.ok(textOf(all(pg.root()).find((e) => e.dataset?.links !== undefined)).includes("Long-term care"));
});

test("Expected inheritance, nothing on file: the empty hero unchanged, Add the one filled button", () => {
  const plan = familyPlan(TODAY); plan.estate.inheritance = { items: [] };
  const pg = draw(inheritanceView, plan, "inheritance");
  assert.equal(textOf(hero(pg.root()).querySelector("h1")), "An inheritance you might receive");
  assert.deepEqual(filled(pg.root()).map(textOf), ["Add"]);
});
