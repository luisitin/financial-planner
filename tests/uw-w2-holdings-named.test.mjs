// tests/uw-w2-holdings-named.test.mjs -- batch uw track w2 (usability review 2026-11-26: p6-unpriced-holding,
// p6-unknown-class-hidden, p6-holdings-first-view): Holdings names each holding that is not counted (no price and nothing
// paid: never "$0"; no kind yet: left out of the stock share) with the button that opens its box, refuses a holding with
// neither price nor cost, and its first card is short with the add button in reach. compute.js is unchanged. Invented
// households only (qa/).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { renderPage, textOf, FakeElement } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { compute } from "../modules/investments/holdings/compute.js";

FakeElement.prototype.getBoundingClientRect ??= () => ({ top: 100, bottom: 200 });
globalThis.window ??= { innerHeight: 844 };
// the box the page puts the cursor in (the stand-in DOM's focus() does nothing)
let focused = null;
FakeElement.prototype.focus = function () { focused = this; };
const T = "2026-11-26";
const view = new URL("../modules/investments/holdings/view.js", import.meta.url);
const route = { rest: [], query: {} };
const page = async (plan) => {
  const r = await renderPage(view, plan, T, { route });
  return { ...r, button: (w) => r.root.querySelectorAll("button").find((b) => textOf(b) === w), notices: () => r.root.children.filter((c) => c.classList?.contains("notice")) };
};
const vtiOnly = () => { const p = familyPlan(T); p.holdings = [{ id: "hv", accountId: "a-brk", symbol: "VTI", shares: 10 }]; return p; };

test("(a) VTI with 10 shares and nothing else: no $0 in the first card, named headline, no tiles, one notice whose button opens VTI's price box", async () => {
  const before = JSON.stringify(compute(vtiOnly(), { today: T }));
  const r = await page(vtiOnly());
  const hero = r.root.querySelector(".hero");
  assert.doesNotMatch(textOf(hero), /\$0\b/);
  assert.equal(textOf(hero.querySelector("h1")), "VTI has no price yet");
  assert.equal(textOf(hero.querySelector(".lede")), "Type the price of one share (it is on your statement) so it counts.");
  assert.equal(r.root.querySelectorAll(".stat").length, 0, "no tile card: '0% In stocks' said nothing true");
  const n = r.notices();
  assert.equal(n.length, 1);
  assert.equal(textOf(n[0]), "VTI has no price yet, so it is not counted. Add VTI's price");
  assert.doesNotMatch(r.text(), /cost stands in|\$0 in 1 holding|add up to \$0/);
  assert.match(r.text(), /Brokerage \(taxable\) · 1 holding, no price yet/);
  focused = null;
  r.button("Add VTI's price").click();
  assert.match(r.text(), /Edit: VTI/);
  assert.equal(focused?.getAttribute("name"), "price", "the cursor goes in the price box");
  assert.equal(r.saved.length, 0, "opening the form writes nothing");
  assert.equal(JSON.stringify(compute(vtiOnly(), { today: T })), before, "compute unchanged");
  // two of them: counted and named
  const two = vtiOnly(); two.holdings.push({ id: "hb", accountId: "a-roth", symbol: "BND", shares: 4 });
  const t = await page(two);
  assert.equal(textOf(t.root.querySelector("h1")), "2 holdings have no price yet");
  assert.equal(textOf(t.notices()[0]), "2 holdings have no price yet, so they are not counted: VTI and BND. Add VTI's price");
});

test("(a') some valued, some not: the total, and the lede names the one not counted; cost alone keeps compute's sentence", async () => {
  const p = investmentsPlan(); p.holdings.push({ id: "hz", accountId: "brk", symbol: "VXUS", shares: 3 });
  const r = await page(p);
  assert.equal(textOf(r.root.querySelector("h1")), "$969,500 invested");
  assert.equal(textOf(r.root.querySelector(".lede")), "9 funds and stocks in 4 accounts; VXUS has no price yet, so it is not counted.");
  const q = investmentsPlan(); q.holdings.push({ id: "hc", accountId: "brk", symbol: "VXUS", shares: 3, costBasis: 150 });
  const c = await page(q);
  assert.ok(c.notices().some((n) => textOf(n) === "1 holding has no price, so its cost stands in for its value."));
});

test("(b) the investments fixture: ACME named with its worth, its button opens h8, the tile says what it leaves out", async () => {
  const r = await page(investmentsPlan());
  const n = r.notices().find((x) => /ACME/.test(textOf(x)));
  assert.equal(textOf(n), "ACME ($90,000) has no kind yet (stocks, bonds and so on), so Allocation, Rebalance and Stocks by age leave it out. Pick a kind for ACME");
  assert.doesNotMatch(r.text(), /asset class/);
  const tile = r.root.querySelectorAll(".stat").find((s) => textOf(s.querySelector(".stat-label")) === "In stocks");
  assert.equal(textOf(tile.querySelector(".stat-sub")), "not counting ACME");
  r.button("Pick a kind for ACME").click();
  assert.equal(r.root.querySelectorAll("li").find((li) => li.getAttribute("aria-expanded") === "true").getAttribute("data-id"), "h8");
  assert.match(r.text(), /Edit: ACME/);
  assert.equal(r.saved.length, 0);
  // all known: the share is of every holding
  const k = investmentsPlan(); k.holdings.find((h) => h.id === "h8").assetClass = "us_stocks";
  const a = await page(k);
  assert.equal(textOf(a.root.querySelectorAll(".stat").find((s) => textOf(s.querySelector(".stat-label")) === "In stocks").querySelector(".stat-sub")), "of all your holdings");
});

test("(c) adding with price and what you paid both blank is refused at the price box, with nothing saved", async () => {
  const p = investmentsPlan(); p.holdings = [];
  const r = await page(p);
  const form = r.root.querySelector("form");
  for (const [k, v] of Object.entries({ accountId: "brk", symbol: "VTI", shares: "10", price: "", costBasis: "" })) form.querySelector(`[name="${k}"]`).value = v;
  form.reset = () => {};
  form.dispatch("submit");
  assert.equal(r.saved.length, 0, "no store.update");
  const src = fs.readFileSync(view, "utf8");
  assert.ok(src.includes(`ui.fieldError(f.elements.price, "Type the price of one share (it is on your statement), or what you paid in all, so this holding counts.")`));
  // with a price it goes in
  form.querySelector('[name="price"]').value = "250";
  form.dispatch("submit");
  assert.equal(r.saved.length, 1);
});

test("(d) every household's first card is at most 40 words; with holdings the hero carries the outlined add", async () => {
  const { loadApp, draw, firstCard, HOUSEHOLDS } = await import("../qa/first-view-lib.mjs");
  await loadApp();
  for (const who of HOUSEHOLDS) {
    const d = await draw("investments/holdings", who);
    const fc = firstCard(d.root);
    assert.ok(fc.words <= 40, `${who}: ${fc.words} words: ${fc.text}`);
    assert.equal(d.calls.update, 0);
  }
  const r = await page(investmentsPlan());
  const hero = r.root.querySelector(".hero");
  const add = hero.querySelectorAll("button").find((b) => textOf(b) === "+ Add a holding");
  assert.ok(add?.classList.contains("secondary"));
  assert.doesNotMatch(textOf(hero), /all read this list/);
  focused = null;
  add.click();
  assert.ok(r.root.querySelectorAll("h2").some((h) => textOf(h) === "Add a holding"), "the form at the foot opens");
  assert.equal(focused?.getAttribute("name"), "accountId", "the cursor in its first box");
  assert.equal(r.saved.length, 0);
});

test("(e) opening the importer part writes nothing", async () => {
  const r = await page(investmentsPlan());
  const imp = r.root.querySelectorAll("details").find((x) => x.dataset.part === "import");
  imp.open = true; imp.setAttribute("open", ""); imp.dispatch("toggle");
  assert.match(textOf(imp), /Choose the file/);
  assert.equal(r.saved.length, 0);
});
