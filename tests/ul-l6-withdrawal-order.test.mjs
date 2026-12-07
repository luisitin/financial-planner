// tests/ul-l6-withdrawal-order.test.mjs -- usability review p8-withdrawal-order-three-notices (2026-11-26): Withdrawal order
// said "Your order is the best one at the real tax rates" over three boxes, the first of which said the order changes nothing
// yet. Now the answer and its first sentence agree in every case (each a tested sentence here); on one flat rate the answer
// says the order changes nothing yet and its one filled button is "Work out tax at the real rates"; the plan's givens are one
// shut part, "What this assumes", that says how many notes it holds; a note that says something is not counted stays in sight;
// the best order's row has room inside its tint, its pill on its own line; a tie reads as a tie. compute.js is untouched.
// Invented households only (qa/fixtures).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import * as V from "../modules/retirement/withdrawal-order/view.js";

const DAY = "2026-11-15";
const money = (n) => "$" + Math.round(n).toLocaleString("en-US");

/** The page on the fake DOM with a store that draws again after each change, as the shell does. */
function draw(plan0) {
  const s = { p: migrate(plan0), saved: [] };
  s.draw = () => {
    s.root = new FakeElement("main");
    V.render(s.root, { ui, fmt: { ...fmt, today: () => DAY }, plan: s.p, route: { group: "retirement", id: "withdrawal-order", rest: [], query: {} }, module: { group: "retirement", id: "withdrawal-order" },
      store: { get: () => s.p, update: (fn) => { const d = structuredClone(s.p); fn(d); s.saved.push(d); s.p = d; s.draw(); } } });
  };
  s.draw();
  s.button = (t) => s.root.all().find((e) => e.tagName === "BUTTON" && e.textContent === t);
  s.filled = () => s.root.all().filter((e) => e.tagName === "BUTTON" && !/secondary|chip/.test(e.className)).map((e) => e.textContent);
  s.notices = () => s.root.all().filter((e) => /\bnotice\b/.test(e.className ?? ""));
  s.part = (id) => s.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === id);
  // what shows before a tap: a shut part's summary, not its body
  s.outside = () => { const walk = (n) => (n.tagName === "DETAILS" && !n.hasAttribute("open") ? n.children.filter((c) => c.tagName === "SUMMARY").map((c) => c.textContent).join(" ") : n.tagName ? n.childNodes.map(walk).join(" ") : String(n.textContent ?? "")); return walk(s.root).replace(/\s+/g, " ").trim(); };
  s.hero = () => s.root.all().find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className));
  s.row = (label) => s.root.all().find((e) => e.tagName === "LI" && e.textContent.startsWith(label));
  return s;
}
const flat = (p) => p;
const real = (p) => { p.retirement = { ...(p.retirement ?? {}), taxMode: "brackets" }; return p; };

test("answerWords: one sentence per case, and the headline never says what the first sentence takes back", () => {
  const o = (label, end, extra = {}) => ({ label, endAfterTaxReal: end, success: true, current: false, ...extra });
  const share = o("A share from every account", 840251), tx = o("Taxable, then pre-tax, then Roth", 836544, { current: true });
  const mine = { ...share, current: true };
  const far = { gainVsWorst: 18123 }, near = { gainVsWorst: 312 }, none = { gainVsWorst: 0 };
  // the real rates on: the old answers stand where the order matters
  assert.deepEqual(V.answerWords({ best: share, current: tx, five: far, bracketsOn: true }, money), V.heroWords({ best: share, current: tx, five: far, bracketsOn: true }, money));
  assert.equal(V.answerWords({ best: mine, current: mine, five: far, bracketsOn: true }, money).title, "Your order is the best one for this plan");
  // the real rates on, within a hair: the order hardly matters
  assert.deepEqual(V.answerWords({ best: mine, current: mine, five: near, bracketsOn: true }, money),
    { title: "The order you draw from hardly matters for you", lede: "Your order leaves about $840,251 at the end, after tax and in today's dollars; the worst leaves only $312 less." });
  assert.deepEqual(V.answerWords({ best: mine, current: mine, five: none, bracketsOn: true }, money),
    { title: "The order you draw from hardly matters for you", lede: "Your order leaves about $840,251 at the end, after tax and in today's dollars; every other order leaves the same." });
  const close = o("Roth first", 840000, { current: true });
  assert.deepEqual(V.answerWords({ best: share, current: close, five: far, bracketsOn: true }, money),
    { title: "The order you draw from hardly matters for you", lede: 'Yours leaves about $840,000 at the end, after tax and in today\'s dollars; "A share from every account" leaves $251 more.' });
  assert.equal(V.answerWords({ best: share, current: o("Roth first", 840251, { current: true }), five: far, bracketsOn: true }, money).lede,
    'Yours leaves about $840,251 at the end, after tax and in today\'s dollars; "A share from every account" leaves as much.');
  // one flat rate: the order changes nothing yet, then what the real rates would show
  const pre = "Your plan works out tax at one flat rate. At the real rates,";
  assert.deepEqual(V.answerWords({ best: mine, current: mine, five: far, bracketsOn: false }, money),
    { title: "The order changes nothing yet", lede: `${pre} your order is the best one: it leaves about $840,251 at the end, after tax and in today's dollars.` });
  assert.deepEqual(V.answerWords({ best: mine, current: mine, five: near, bracketsOn: false }, money),
    { title: "The order changes nothing yet", lede: `${pre} the order would hardly matter for you: yours leaves about $840,251 at the end, after tax and in today's dollars.` });
  assert.equal(V.answerWords({ best: share, current: tx, five: far, bracketsOn: false }, money).lede,
    `${pre} "A share from every account" would be the best one: it leaves about $840,251 at the end, after tax and in today's dollars, $3,707 more than yours.`);
  assert.equal(V.answerWords({ best: share, current: { ...tx, success: false, failYear: 2061 }, five: far, bracketsOn: false }, money).lede,
    `${pre} "A share from every account" would be the best one and last; under yours the money runs out in 2061.`);
  assert.equal(V.answerWords({ best: share, current: null, five: far, bracketsOn: false }, money).lede,
    `${pre} "A share from every account" would be the best one: it leaves about $840,251 at the end, after tax and in today's dollars.`);
  // every order runs out: the alarm stays the headline, on either rate
  const runs = (x, failYear) => ({ ...x, success: false, failYear });
  const fail = [runs(tx, 2061), runs(share, 2064)];
  for (const bracketsOn of [true, false]) assert.deepEqual(V.answerWords({ best: fail[1], current: fail[0], five: far, bracketsOn, orders: fail, people: [] }, money), V.heroWords({ best: fail[1], current: fail[0], five: far, bracketsOn, orders: fail, people: [] }, money));
  // no headline on one flat rate says an order is best
  for (const a of [{ best: mine, current: mine, five: far }, { best: share, current: tx, five: far }, { best: share, current: null, five: far }])
    assert.ok(!/best/.test(V.answerWords({ ...a, bracketsOn: false }, money).title));
});

test("withinHair, factWords, factsSays and choseWords' new case", () => {
  const o = (end, extra = {}) => ({ endAfterTaxReal: end, success: true, current: false, ...extra });
  assert.equal(V.HAIR, 500);
  assert.equal(V.withinHair({ best: o(1000, { current: true }), current: null, five: { gainVsWorst: 500 } }), true);
  assert.equal(V.withinHair({ best: o(1000, { current: true }), current: null, five: { gainVsWorst: 501 } }), false);
  assert.equal(V.withinHair({ best: o(1000), current: o(500.4, { current: true }), five: { gainVsWorst: 9000 } }), true);
  assert.equal(V.withinHair({ best: o(1000), current: o(499, { current: true }), five: { gainVsWorst: 9000 } }), false);
  assert.equal(V.withinHair({ best: o(1000), current: null, five: { gainVsWorst: 0 } }), false, "an order none of the five");
  assert.equal(V.withinHair({ best: o(1000), current: { ...o(900), success: false, current: true }, five: { gainVsWorst: 0 } }), false);
  assert.equal(V.withinHair({ best: { success: false }, current: null, five: {} }), false);
  const spend = "The plan assumes you will spend in retirement what you spend today; set your own figure on this page if it will differ.";
  const ss = "Social Security already paid, from the Income page: Ruth's Social Security $25,200 a year.";
  const doubt = "No Social Security estimate yet (Social Security page): the plan assumes none.";
  assert.deepEqual(V.factWords([spend, ss, doubt]), {
    seen: ["No Social Security estimate yet: the plan assumes none."],   // j3-26: the page's name leaves the sentence (its link ends the notice)
    facts: ["Retirement spending is set to what you spend today; change it under Retirement settings on Will the money last?", ss, "Amounts are in today's dollars.", "Every order spends the same each year; only the tax differs."],
  });
  assert.deepEqual(V.factWords([doubt]), { seen: ["No Social Security estimate yet: the plan assumes none."], facts: [] }, "no part for the standing facts alone");
  assert.deepEqual(V.factWords(), { seen: [], facts: [] });
  assert.equal(V.factsSays(["a"]), "1 note"); assert.equal(V.factsSays(["a", "b", "c"]), "3 notes");
  assert.equal(V.choseWords({ label: "Pre-tax, then taxable, then Roth" }, { bracketsOn: false, above: true }), "The plan now draws pre-tax, then taxable, then Roth. It changes nothing until tax is worked out at the real rates (the button above).");
  assert.equal(V.choseWords({ label: "Pre-tax, then taxable, then Roth" }, { bracketsOn: false }), "The plan now draws pre-tax, then taxable, then Roth. It changes nothing until tax is worked out at the real rates (the button below).", "as before without it");
});

test("the retired couple on one flat rate: the answer and its first sentence agree, no box before the list, one filled button", () => {
  const s = draw(retiredCouplePlan());
  // j3-25: PAGES_WORDS is the first fact of "What this assumes", no longer under the lede
  assert.ok(s.outside().startsWith("The order changes nothing yet Your plan works out tax at one flat rate. At the real rates, the order would hardly matter for you: yours leaves about $888,771 at the end, after tax and in today's dollars. Work out tax at the real rates The five orders"), s.outside().slice(0, 400));
  assert.equal(s.notices().length, 0, "no box between the answer and the list");
  assert.deepEqual(s.filled(), ["Work out tax at the real rates"]);
  assert.ok(s.hero().all().includes(s.button("Work out tax at the real rates")), "in the answer");
  // a tie reads as a tie: no order called best, none tinted; theirs says "your plan"
  assert.equal(s.root.all().filter((e) => /\bpill\b/.test(e.className ?? "") && /best/.test(e.textContent)).length, 0);
  assert.equal(s.root.all().filter((e) => e.tagName === "LI" && e.style?.background).length, 0);
  assert.deepEqual(s.row("Taxable, then pre-tax, then Roth").all().filter((e) => /\bpill\b/.test(e.className ?? "")).map((e) => e.textContent), ["your plan"]);
  // the button keeps its name and its save
  s.button("Work out tax at the real rates").click();
  assert.equal(s.p.retirement.taxMode, "brackets");
  assert.ok(s.outside().startsWith("The order you draw from hardly matters for you Your order leaves about $888,771 at the end, after tax and in today's dollars; every other order leaves the same."), s.outside().slice(0, 300));
  assert.ok(s.notices().some((n) => /\bok\b/.test(n.className) && /now works out tax at the real rates/.test(n.textContent)));
});

test("What this assumes: one shut part after the orders that says how many notes it holds; opening it writes nothing", () => {
  const s = draw(retiredCouplePlan());
  const a = s.part("assume");
  assert.ok(a && !a.hasAttribute("open"), "shut");
  assert.equal(a.dataset.kind, "item");
  assert.equal(a.querySelector(".fold-title").textContent, "What this assumes");
  assert.equal(a.querySelector(".fold-status").textContent, "5 notes");   // j3-25: PAGES_WORDS first, on a flat rate
  const t = a.textContent;
  for (const w of [V.PAGES_WORDS, "Retirement spending is set to what you spend today; change it under Retirement settings on Will the money last?", "Social Security already paid, from the Income page: Ruth's Social Security $25,200 a year.", "Amounts are in today's dollars.", "Every order spends the same each year; only the tax differs."]) assert.ok(t.includes(w), w);
  const kids = s.root.children.map((e) => e.dataset?.part ?? (/\bhero\b/.test(e.className) ? "hero" : e.children.find((k) => k.tagName === "H2")?.textContent ?? e.tagName));
  assert.ok(kids.indexOf("assume") > kids.indexOf("The five orders"), kids.join(" | "));
  a.setAttribute("open", ""); a.dispatch("toggle"); a.querySelector("summary").dispatch("click", { isTrusted: true });
  assert.equal(s.saved.length, 0);
});

test("a note that says something is not counted stays in sight; every order running out keeps the alarm and the real rates' button", () => {
  const s = draw(renterDebtPlan());
  assert.ok(s.outside().startsWith("At the real tax rates, the money runs out under every order All five orders run out in 2067, when you are 65."), s.outside().slice(0, 200));
  assert.ok(s.notices().some((n) => /You have not entered any retirement saving/.test(n.textContent)));
  assert.ok(!s.part("assume") || !/You have not entered/.test(s.part("assume").textContent));
  assert.deepEqual(s.filled(), ["Work out tax at the real rates"]);
});

test("the family: on one flat rate the real rates are the filled button, Use ... outlined; on the real rates the best row has room and its pill under its name", () => {
  const s = draw(flat(familyPlan(DAY)));
  assert.deepEqual(s.filled(), ["Work out tax at the real rates"]);
  assert.match(s.button('Use "A share from every account" with the real tax rates').className, /secondary/);
  const t = draw(real(familyPlan(DAY)));
  assert.ok(t.outside().startsWith('"A share from every account" works best for you This order leaves about $840,251 at the end, after tax and in today\'s dollars: $3,707 more than yours. Use "A share from every account"'), t.outside().slice(0, 300));
  assert.deepEqual(t.filled(), ['Use "A share from every account"']);
  const row = t.row("A share from every account");
  assert.equal(row.style.padding, "12px", "room inside the tint");
  assert.equal(row.style.background, "var(--accent-soft)");
  const pills = row.all().find((e) => e.className === "wo-pills");
  assert.equal(pills.style.display, "block", "the pill on its own line under the order's name");
  assert.deepEqual(pills.children.map((e) => e.textContent), ["best"]);
  // choosing another order keeps its green line with Put it back
  t.root.all().find((e) => e.dataset?.part === "orders").all().find((e) => e.tagName === "BUTTON" && e.textContent === "Use this order").click();
  const line = t.notices().find((n) => /\bok\b/.test(n.className));
  assert.ok(line && /^The plan now draws /.test(line.textContent) && t.button("Put it back"), line?.textContent);
  t.button("Put it back").click();
  assert.deepEqual(t.p.retirement.withdrawalOrder ?? null, migrate(real(familyPlan(DAY))).retirement.withdrawalOrder ?? null);
});
