// tests/uv-v3-wo-rates-undo.test.mjs -- usability review j3-25, j3-26, j46 item 5 and j94 item 3 (Withdrawal order).
// "Work out tax at the real rates" changes every retirement page in one tap: its green line now has "Put it back", which takes back
// the tax setting and nothing else, and on the real rates the answer always ends with one filled button (the next step, "Will the
// money last? ›", when there is no "Use ..."). PAGES_WORDS left the first card for the shut "What this assumes". The projection's
// notes no longer name a page in brackets; each ends with that page's link. "More on this" closes the page.
// Invented households only (qa/fixtures).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";
import { firstCard } from "../qa/first-view-lib.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import * as V from "../modules/retirement/withdrawal-order/view.js";

const DAY = "2026-11-15";
const PLANS = { family: () => familyPlan(DAY), retiredCouple: retiredCouplePlan, renterDebt: renterDebtPlan };

/** The page on the fake DOM with a store that draws again after each change, as the shell does; every save counted. */
function draw(plan0) {
  const s = { p: migrate(plan0), saved: [] };
  s.draw = () => {
    s.root = new FakeElement("main");
    const store = { get: () => s.p, update: (fn) => { const d = structuredClone(s.p); fn(d); s.saved.push(d); s.p = d; s.draw(); } };
    V.render(s.root, { ui, fmt: { ...fmt, today: () => DAY }, plan: s.p, route: { group: "retirement", id: "withdrawal-order", rest: [], query: {} }, module: { group: "retirement", id: "withdrawal-order" }, store });
  };
  s.draw();
  s.button = (t) => s.root.all().find((e) => e.tagName === "BUTTON" && e.textContent === t);
  // a filled button: a button that is not outlined or a chip, or a link drawn as a filled button
  s.filled = () => s.root.all().filter((e) => (e.tagName === "BUTTON" && !/secondary|chip|notice-action/.test(e.className)) || (e.tagName === "A" && e.className === "btn")).map((e) => e.textContent);
  s.notices = () => s.root.all().filter((e) => /\bnotice\b/.test(e.className ?? ""));
  s.part = (id) => s.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === id);
  s.hero = () => s.root.all().find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className));
  return s;
}
const strip = (p) => { const c = structuredClone(p); delete c.meta; delete c.retirement.taxMode; return JSON.stringify(c); };

for (const who of ["family", "retiredCouple"]) {
  test(`${who}: the real rates' tap has its Put it back, which takes back the tax setting only; one filled button after it`, () => {
    const s = draw(PLANS[who]());
    const before = structuredClone(s.p);
    assert.equal(before.retirement.taxMode ?? "flat", "flat");
    s.button("Work out tax at the real rates").click();
    assert.equal(s.saved.length, 1, "one save");
    assert.equal(s.p.retirement.taxMode, "brackets");
    assert.equal(strip(s.p), strip(before), "nothing else written");
    const line = s.notices().find((n) => /\bok\b/.test(n.className));
    assert.ok(line, "the green line");
    assert.ok(line.textContent.startsWith(V.RATES_WORDS), line.textContent);
    assert.equal(V.RATES_WORDS, "Your plan now works out tax at the real rates, so the order counts. Every retirement page's figures change with it.");
    assert.ok(!/to go back, pick the flat rate|federal brackets/.test(line.textContent), "the way back is a button, not words");
    assert.equal(line.all().filter((e) => e.tagName === "A").length, 0, "no second link under the notice");
    assert.ok(line.all().includes(s.button("Put it back")), "Put it back in the green line");
    assert.deepEqual(s.filled(), [who === "family" ? 'Use "A share from every account"' : "Will the money last? ›"], "one filled button on the first view");
    if (who === "retiredCouple") assert.ok(s.hero().all().some((e) => e.tagName === "A" && e.getAttribute("href") === "#/retirement/projection" && e.textContent === V.NEXT_WORDS), "the next step ends the answer");
    // the way back: the tax setting as it was, and the plan byte for byte
    const t = draw(PLANS[who]());
    t.button("Work out tax at the real rates").click();
    t.button("Put it back").click();
    assert.equal(t.saved.length, 2, "one save each way");
    assert.equal(JSON.stringify({ ...t.p, meta: null }), JSON.stringify({ ...migrate(PLANS[who]()), meta: null }), "the plan as it was");
    assert.ok(t.notices().some((n) => n.textContent === V.RATES_BACK), "said");
    assert.equal(V.RATES_BACK, "Back to the flat tax rate, as before.");
    assert.deepEqual(t.filled(), ["Work out tax at the real rates"], "back on the flat rate, its button again");
  });
}

test("every household: the first card says at most 40 words; on a flat rate PAGES_WORDS is in 'What this assumes', not in sight", () => {
  for (const who of Object.keys(PLANS)) {
    const s = draw(PLANS[who]());
    const fc = firstCard(s.root);
    assert.ok(fc && fc.words <= 40, `${who}: ${fc?.words} words`);
    assert.ok(!s.hero().textContent.includes(V.PAGES_WORDS), who);
    const a = s.part("assume");
    assert.ok(a && !a.hasAttribute("open"), `${who}: the part, shut`);
    const rows = a.all().filter((e) => e.tagName === "LI").map((e) => e.textContent);
    assert.equal(rows[0], V.PAGES_WORDS, `${who}: its first fact`);
    assert.equal(a.querySelector(".fold-status").textContent, V.factsSays(rows), "its status counts it");
    // opening it saves nothing
    a.setAttribute("open", ""); a.dispatch("toggle");
    assert.equal(s.saved.length, 0);
  }
  // the renter's hero keeps its first sentence only
  assert.equal(V.heroFlat(V.flatWords({ yoursBest: true, allFail: true, sameYear: true })), "Your plan works out tax at one flat rate, so the order changes nothing yet.");
  assert.equal(V.heroFlat(V.flatWords({ yoursBest: false, allFail: true })), V.flatWords({ yoursBest: false, allFail: true }), "any other line as it is");
});

test("every household on the real rates: one filled button; no PAGES_WORDS part of its own", () => {
  for (const who of Object.keys(PLANS)) {
    const p = PLANS[who](); p.retirement = { ...(p.retirement ?? {}), taxMode: "brackets" };
    const s = draw(p);
    assert.equal(s.filled().length, 1, `${who}: ${s.filled().join(" | ")}`);
    assert.ok(!s.part("assume") || !s.part("assume").textContent.includes(V.PAGES_WORDS), who);
  }
});

test("renterDebt: the note about retirement saving reads without brackets and ends with its link, in sight", () => {
  const s = draw(renterDebtPlan());
  const n = s.notices().find((e) => /You have not entered any retirement saving/.test(e.textContent));
  assert.ok(n, "a notice in sight");
  assert.ok(n.textContent.startsWith("You have not entered any retirement saving, so the plan adds nothing to savings before you retire."), n.textContent);
  assert.ok(!/\(/.test(n.textContent), "no brackets");
  const a = n.all().find((e) => e.tagName === "A");
  assert.equal(a.getAttribute("href"), "#/retirement/contributions");
  assert.equal(a.textContent, "Add what you save ›");
  assert.match(a.className, /\bbtn\b/); assert.match(a.className, /\bsecondary\b/);
});

// the projection's three notes, word for word as modules/retirement/projection/compute.js buildInputs writes them
test("note (a): no retirement saving", () => {
  const raw = "You have not entered any retirement saving (What you save for retirement), so the plan adds nothing to savings before you retire.";
  assert.equal(V.noteSaid(raw), "You have not entered any retirement saving, so the plan adds nothing to savings before you retire.");
  assert.deepEqual(V.noteLink(V.noteSaid(raw)), { href: "#/retirement/contributions", label: "Add what you save ›" });
  assert.deepEqual(V.factWords([raw]).seen, [V.noteSaid(raw)], "a reason to doubt: in sight");
});
test("note (b): what is left over", () => {
  const raw = "You said about $1,200 a month is left over. That stays in checking and savings and is not added to your retirement savings here; only what you put into retirement accounts (What you save for retirement) is.";
  assert.equal(V.noteSaid(raw), "You said about $1,200 a month is left over. That stays in checking and savings and is not added to your retirement savings here; only what you put into retirement accounts is.");
  assert.deepEqual(V.noteLink(V.noteSaid(raw)), { href: "#/retirement/contributions", label: "Add what you save ›" });
  assert.deepEqual(V.factWords([raw]).seen, [V.noteSaid(raw)]);
});
test("note (c): no Social Security estimate", () => {
  const raw = "No Social Security estimate yet (Social Security page): the plan assumes none.";
  assert.equal(V.noteSaid(raw), "No Social Security estimate yet: the plan assumes none.");
  assert.deepEqual(V.noteLink(V.noteSaid(raw)), { href: "#/retirement/social-security", label: "Add Social Security ›" });
  assert.deepEqual(V.factWords([raw]).seen, [V.noteSaid(raw)]);
});
test("every other note keeps its words and has no link", () => {
  const other = ["Social Security already paid, from the Income page: Ruth's Social Security $25,200 a year.", "Amounts are in today's dollars."];
  for (const n of other) { assert.equal(V.noteSaid(n), n); assert.equal(V.noteLink(n), null); }
  assert.equal(V.noteSaid("The plan assumes you will spend in retirement what you spend today; set your own figure on this page if it will differ."), "Retirement spending is set to what you spend today; change it under Retirement settings on Will the money last?");
});

test("More on this closes the page: two questions, each with its page's name", () => {
  const s = draw(familyPlan(DAY));
  const last = s.root.children[s.root.children.length - 1];
  assert.equal(last.dataset.links, "");
  const rows = last.all().filter((e) => e.tagName === "A").map((e) => [e.getAttribute("href"), e.textContent.replace(/›$/, "")]);
  assert.deepEqual(rows, [["#/retirement/rmd", "When must I start taking money out?Required withdrawals"], ["#/retirement/roth-conversions", "Would moving money to a Roth help?Roth conversions"]]);
  assert.equal(V.SHARE_NOTE, "each account pays its share, so pre-tax, taxable and Roth money go down together");
});
