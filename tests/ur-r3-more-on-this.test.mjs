// tests/ur-r3-more-on-this.test.mjs -- usability review ur, r3 (p10-11 and what batch um's m5 and m6 left for later):
//   Gifting: no From box while the plan has no people (a gift saved then has from ""); "More on this" as links() rows.
//   Expected inheritance: with an answer, "What you might receive" and its form come before "If it is smaller, or later".
//   Healthcare before 65: the total tile reads "In all, until Medicare" and agrees with the sentence's yearly figure;
//     "More on this" as links() rows, never the hero's own filled button again.
// Drawn on the fake DOM with the invented households in qa/ and tests/uf-f3-plans.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf, renderPage } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { render as giftingView } from "../modules/estate/gifting/view.js";
import { compute as gifting } from "../modules/estate/gifting/compute.js";
import { render as inheritanceView } from "../modules/estate/inheritance/view.js";
import { compute as inheritance } from "../modules/estate/inheritance/compute.js";
import { compute as estateTax } from "../modules/estate/estate-tax/compute.js";
import { compute as coverOf } from "../modules/retirement/healthcare/compute.js";
import { coverWords } from "../modules/retirement/healthcare/view.js";
import { plans, T } from "./uf-f3-plans.mjs";

FakeElement.prototype.reset ??= function () {};
const TODAY = "2026-11-26";
const all = (el) => [el, ...el.all()];
const money = (n) => fmt.money(Math.round(n), "USD");
function draw(view, plan0, group, id) {
  let p = migrate(structuredClone(plan0));
  const saved = [];
  let root;
  const go = () => { root = new FakeElement("main"); view(root, { ui, fmt: { ...fmt, today: () => TODAY }, plan: p, route: { group, id, rest: [], query: {} }, module: { group, id },
    computeRemote: (key, prm) => ({ then: (ok) => ok(inheritance(p, prm)) }),
    store: { get: () => p, update: (fn) => { const d = structuredClone(p); fn(d); saved.push(d); p = d; go(); } }, redraw: go }); };
  go();
  return { root: () => root, saved, plan: () => p };
}
const boxes = (root) => all(root).filter((e) => ["INPUT", "SELECT", "TEXTAREA"].includes(e.tagName)).map((e) => e.getAttribute("name"));
/** "More on this": the card links() draws, as [title, under] per row. */
const moreRows = (root) => {
  const card = all(root).find((e) => e.dataset?.links !== undefined);
  if (!card) return null;
  assert.equal(textOf(card.querySelector("h2")), "More on this");
  return all(card).filter((e) => e.tagName === "A").map((a) => ({ href: a.getAttribute("href"), ask: textOf(a.querySelector(".t")), says: textOf(a.querySelector(".d")) }));
};
const lastCard = (root) => root.children.filter((e) => e.tagName !== "STYLE").at(-1);

// ---------------------------------------------------------------- Gifting
test("Gifting, no people on the plan: no From box; a gift saved has from \"\", and Estate tax reads it as from you as before", () => {
  const plan = emptyPlan();
  assert.equal(plan.household.people.length, 0);
  const pg = draw(giftingView, plan, "estate", "gifting");
  assert.deepEqual(boxes(pg.root()).slice(0, 3), ["to", "amount", "year"]);
  assert.ok(!boxes(pg.root()).includes("from"), "no list with nothing to pick");
  const form = all(pg.root()).find((e) => e.tagName === "FORM");
  all(form).find((e) => e.getAttribute("name") === "to").value = "Cy";
  all(form).find((e) => e.getAttribute("name") === "amount").value = "5000";
  form.dispatch("submit");
  assert.equal(pg.saved.length, 1);
  const g = pg.plan().estate.gifts[0];
  assert.equal(g.from, "", "never undefined");
  assert.ok(textOf(pg.root()).includes("Gift to Cy added."), "the green line still says so");
  // the figures read it exactly as a gift with no from did before
  // (the gift's own copy in compute's list carries its from field; every figure is the same)
  const before = structuredClone(pg.plan()); delete before.estate.gifts[0].from;
  const noFrom = (x) => JSON.parse(JSON.stringify(x, (k, v) => (k === "from" && typeof v !== "object" ? undefined : v)));
  assert.deepEqual(noFrom(gifting(pg.plan(), { today: TODAY })), noFrom(gifting(before, { today: TODAY })));
  assert.deepEqual(noFrom(estateTax(pg.plan(), { today: TODAY })), noFrom(estateTax(before, { today: TODAY })));
  assert.equal(gifting(pg.plan(), { today: TODAY }).gifts[0].givers[0].name, gifting(before, { today: TODAY }).gifts[0].givers[0].name);
  // changing it keeps its own from
  all(pg.root()).find((e) => e.tagName === "LI" && /Cy/.test(textOf(e))).dispatch("click");
  const f2 = all(pg.root()).find((e) => e.tagName === "FORM");
  assert.ok(!boxes(f2).includes("from"));
  all(f2).find((e) => e.getAttribute("name") === "amount").value = "6000";
  f2.dispatch("submit");
  assert.equal(pg.plan().estate.gifts[0].from, "");
  assert.equal(pg.plan().estate.gifts[0].amount, 6000);
});

test("Gifting, one adult: the From box is there (a list of one); a couple: 'Both of us, split half each' is still offered", () => {
  const one = emptyPlan(); one.household.people = [{ id: "me", name: "Me", role: "self", birthDate: "1980-01-01" }];
  const p1 = draw(giftingView, one, "estate", "gifting");
  assert.deepEqual(boxes(p1.root()).slice(0, 4), ["to", "amount", "year", "from"]);
  const sel1 = all(p1.root()).find((e) => e.getAttribute?.("name") === "from");
  assert.deepEqual(all(sel1).filter((e) => e.tagName === "OPTION").map((o) => o.getAttribute("value")), ["me"]);
  const fam = familyPlan(TODAY); fam.estate.gifts = [];
  const p2 = draw(giftingView, fam, "estate", "gifting");
  const sel2 = all(p2.root()).find((e) => e.getAttribute?.("name") === "from");
  assert.ok(all(sel2).some((o) => o.tagName === "OPTION" && textOf(o) === "Both of us, split half each (needs a gift tax return)"));
});

test("Gifting: 'More on this' is two questions with the page's name under each, still the last card", () => {
  const empty = draw(giftingView, emptyPlan(), "estate", "gifting");
  const fam = familyPlan(TODAY); fam.estate.gifts = [{ id: "gf1", to: "Cy", amount: 5000, year: 2026, from: fam.household.people[0].id, kind: "cash" }];
  const full = draw(giftingView, fam, "estate", "gifting");
  // uz z5: two rows while nothing is on file or a year needs a return; with gifts and no return the Estate tax row is the hero's button
  const over = familyPlan(TODAY); over.estate.gifts = [{ id: "gf1", to: "Cy", amount: 30000, year: 2026, from: over.household.people[0].id, kind: "cash" }];
  const due = draw(giftingView, over, "estate", "gifting");
  assert.deepEqual(moreRows(full.root()), [{ href: "#/goals/education", ask: "What will college cost?", says: "Education (529)" }]);
  assert.ok(all(full.root()).some((e) => e.tagName === "A" && e.getAttribute("href") === "#/estate/estate-tax" && /\bbtn\b/.test(e.className || "")), "the hero carries Estate tax");
  for (const pg of [empty, full, due]) {
    if (pg !== full) assert.deepEqual(moreRows(pg.root()), [
      { href: "#/estate/estate-tax", ask: "Could your estate owe estate tax?", says: "Estate tax" },
      { href: "#/goals/education", ask: "What will college cost?", says: "Education (529)" },
    ]);
    assert.ok(all(lastCard(pg.root())).some((e) => e.dataset?.links !== undefined), "the last card of the page");
    assert.ok(!all(pg.root()).some((e) => e.tagName === "A" && /\bbtn\b/.test(e.className || "") && /secondary/.test(e.className || "")), "no bare outlined buttons");
  }
  // with gifts on file the rules card comes just before it
  const t = textOf(full.root());
  assert.ok(t.indexOf("Bigger gifts and school bills") < t.indexOf("More on this"));
});

// ---------------------------------------------------------------- Expected inheritance
test("Expected inheritance with an answer: If it comes, then What you might receive and its form, then If it is smaller, or later", () => {
  const plan = familyPlan(TODAY);
  plan.estate.inheritance = { items: [{ id: "ih1", from: "Aunt Bea", amount: 200000, year: 2035, kind: "cash" }] };
  const pg = draw(inheritanceView, plan, "estate", "inheritance");
  const d = inheritance(pg.plan(), { today: TODAY });
  assert.ok(d.ready);
  const t = textOf(pg.root());
  const at = (s) => { const i = t.indexOf(s); assert.ok(i >= 0, s); return i; };
  assert.ok(at("If it comes") < at("What you might receive"));
  assert.ok(at("What you might receive") < at("+ Add another inheritance"));
  assert.ok(at("+ Add another inheritance") < at("If it is smaller, or later"));
  assert.ok(at("If it is smaller, or later") < at("More on this"));
  // the card itself unchanged: its four rows and its line
  for (const s of ["Without it (your plan)", "If it comes as expected", "Half as much", "10 years later", "What the plan could spend a month in retirement and still last, in each case. Spend it only once it has arrived."]) at(s);
  // a save's green line still sits with the form, before the cases
  all(pg.root()).find((e) => e.tagName === "LI" && /Aunt Bea/.test(textOf(e))).dispatch("click");
  const form = all(pg.root()).find((e) => e.tagName === "FORM");
  all(form).find((e) => e.getAttribute("name") === "amount").value = "250000";
  form.dispatch("submit");
  const t2 = textOf(pg.root());
  assert.ok(/Changes saved/.test(t2), t2.slice(0, 300));
  assert.ok(t2.indexOf("Changes saved") < t2.indexOf("If it is smaller, or later"));
  // no answer yet: the not-ready card stays before the list
  const bare = emptyPlan(); bare.estate.inheritance = { items: [{ id: "ih1", from: "Aunt Bea", amount: 200000, year: 2035, kind: "cash" }] };
  const nr = textOf(draw(inheritanceView, bare, "estate", "inheritance").root());
  assert.ok(nr.indexOf("To see what it would change, the plan needs") < nr.indexOf("What you might receive"), nr.slice(0, 300));
});

// ---------------------------------------------------------------- Healthcare before 65
const url = new URL("../modules/retirement/healthcare/view.js", import.meta.url).href;
const ALL = await plans();
const heroHref = (root) => { const hero = all(root).find((e) => /\bhero\b/.test(e.className || "")); return all(hero).find((e) => e.tagName === "A" && /\bbtn\b/.test(e.className || ""))?.getAttribute("href"); };

test("Healthcare: the total tile reads 'In all, until Medicare' and agrees with the sentence's yearly figure", async () => {
  let n = 0;
  for (const { name, plan } of ALL) {
    const d = coverOf(structuredClone(plan), { today: T });
    if (!d.ready || d.noBridge || !d.years?.length) continue;
    const r = await renderPage(url, plan, T);
    // ui.stat puts a zero-width space after each comma (it may wrap only there)
    const tile = all(r.root).find((e) => /\bstat\b/.test(e.className || "") && /\bIn all, until Medicare\b/.test(textOf(e)));
    assert.ok(tile, `${name}: the tile`);
    assert.ok(textOf(tile).replace(/\u200b/g, "").startsWith(`${money(d.total)} In all, until Medicare`), `${name}: ${textOf(tile)}`);
    assert.ok(coverWords(d, money).includes(`about ${money(d.total / d.years.length)} a year`), name);
    assert.ok(r.text().includes(`about ${money(d.total / d.years.length)} a year`), name);
    assert.ok(!r.text().includes("Coverage until 65 costs"), name);
    n++;
  }
  assert.ok(n >= 3, `${n} households with years before Medicare`);
});

test("Healthcare: 'More on this' never repeats the hero's own button; four states", async () => {
  const WO = { href: "#/retirement/withdrawal-order", ask: "Which account should pay first?", says: "Withdrawal order" };
  const MC = { href: "#/retirement/medicare", ask: "What does Medicare cost from 65?", says: "Medicare and IRMAA" };
  const seen = { cliff: 0, under: 0, medicare: 0, younger: 0 };
  for (const { name, plan } of ALL) {
    const d = coverOf(structuredClone(plan), { today: T });
    if (!d.ready) continue;
    const r = await renderPage(url, plan, T);
    const rows = moreRows(r.root), hero = heroHref(r.root);
    assert.ok(rows, name);
    assert.ok(!rows.some((x) => x.href === hero), `${name}: the hero's ${hero} is not said again`);
    assert.ok(!r.text().includes("Medicare at 65 Medicare at 65") && !all(r.root).some((e) => e.tagName === "A" && /\bsecondary\b/.test(e.className || "") && /^Medicare at 65$|^Withdrawal order$/.test(textOf(e))), name);
    if (!d.noBridge && d.cliffYears) { assert.deepEqual(rows, [MC], name); seen.cliff++; }
    else if (!d.noBridge) { assert.deepEqual(rows, [WO], name); seen.under++; }
    else if ((d.noBridgeWhy ?? []).some((w) => w.why !== "medicare")) { assert.equal(hero, "#/scenarios/compare", name); assert.deepEqual(rows, [WO, MC], name); seen.younger++; }
    else { assert.equal(hero, "#/retirement/medicare", name); assert.deepEqual(rows, [WO], name); seen.medicare++; }
  }
  assert.ok(seen.under >= 1 && seen.medicare >= 1 && seen.younger >= 1, JSON.stringify(seen));
  // a household over the cliff: the family with rent on top (as the module test builds one), if no invented one is
  if (!seen.cliff) {
    let found = false;
    for (const { plan } of ALL) {
      const p = structuredClone(plan); p.retirement = { ...(p.retirement ?? {}), aca: { rules: "law" } };
      const who = p.household.people.find((x) => x.role !== "dependent");
      if (!who) continue;
      p.income.push({ id: "ur3-rent", name: "Rent from the flat", type: "rental", personId: who.id, amount: 15000, period: "monthly", taxable: true });
      const d = coverOf(structuredClone(p), { today: T });
      if (!d.ready || d.noBridge || !d.cliffYears) continue;
      const r = await renderPage(url, p, T);
      assert.equal(heroHref(r.root), "#/retirement/withdrawal-order");
      assert.deepEqual(moreRows(r.root), [MC]);
      found = true; break;
    }
    assert.ok(found, "a household with years over the cliff");
  }
});
