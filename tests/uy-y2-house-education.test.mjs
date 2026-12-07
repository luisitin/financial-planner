// tests/uy-y2-house-education.test.mjs -- usability track uy/y2 (j8-house-hero, p5-house-two-buttons, p5-fold-label-late,
// p5-education-first-view; S17, S18, S19): House down payment's first card names the home the income supports for an owner,
// the save-a-month hint is a button that opens its line, a blank "Work it out" is held back with its words; Education opens
// on the monthly that pays for college, has one filled button and a "More on this" card. Every qa/fixtures plan, every
// ARCHETYPES base and the empty plan. Invented households only.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { validityWords } from "../core/ui/checks.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { compute as houseOf, mostHome } from "../modules/goals/house/compute.js";
import { render as houseRender, movingFrom, heroWords } from "../modules/goals/house/view.js";
import { compute as eduOf, coverAnswer, coverWords, shownAmount } from "../modules/goals/education/compute.js";
import { render as eduRender } from "../modules/goals/education/view.js";

const T = "2026-12-07";
const squeeze = (s) => String(s).replace(/​/g, "").replace(/\s+/g, " ").trim();

// every exported plan of qa/fixtures (a function named ...Plan or a household of phone-households), the archetypes, the empty plan
const FIX = new URL("../qa/fixtures/", import.meta.url);
const fixtures = [];
for (const f of fs.readdirSync(FIX).filter((n) => /\.mjs$/.test(n) && !/^(fake-dom|bank-lines|cpu-ms|guess-walk|retiree-cases|setup-personas|retype-households)\.mjs$/.test(n))) {
  const m = await import(new URL(f, FIX).href);
  for (const [k, fn] of Object.entries(m)) {
    if (typeof fn !== "function" || !(/Plan$/.test(k) || f === "phone-households.mjs" || k === "demoHousehold")) continue;
    let p = null;
    try { p = fn(T); } catch { p = null; }
    if (p && typeof p === "object" && p.meta) fixtures.push({ name: `${f}:${k}`, plan: p });
  }
}
const HOUSEHOLDS = [...fixtures, ...ARCHETYPES.map((a) => ({ name: a.id, plan: a.build() })), { name: "empty plan", plan: emptyPlan() }];

function page(render, plan0, id) {
  let cur = migrate(structuredClone(plan0));
  const pg = { saves: [], root: null };
  const store = { get: () => cur, update: (fn) => { const d = structuredClone(cur); fn(d); cur = d; pg.saves.push(d); pg.draw(); } };
  pg.draw = () => {
    pg.root = new FakeElement("main");
    render(pg.root, { ui, fmt: { ...fmt, today: () => T }, plan: cur, route: { group: "goals", id, rest: [], query: {} }, module: { group: "goals", id }, computeOf: () => null, store, redraw: () => pg.draw() });
    return pg;
  };
  pg.plan = () => cur;
  pg.text = () => squeeze(textOf(pg.root));
  pg.hero = () => pg.root.all().find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.getAttribute?.("class") ?? ""));
  pg.button = (re) => pg.root.all().find((e) => e.tagName === "BUTTON" && re.test(squeeze(textOf(e))));
  return pg.draw();
}
const shutAbove = (el) => { for (let a = el.parentNode; a; a = a.parentNode) if (a.tagName === "DETAILS" && !a.hasAttribute("open") && !a.open) return true; return false; };
const cls = (e) => String(e.getAttribute?.("class") ?? "").split(/\s+/);
// a filled button on the first view: a button or a.btn that is not outlined (secondary), not a chip, not behind a shut section
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && cls(e).includes("btn"))) && !cls(e).includes("secondary") && !cls(e).includes("chip") && !cls(e).includes("link") && !shutAbove(e)).map((e) => squeeze(textOf(e)));

// ---- House down payment
test("House: in state C with an income, the first card names mostHome's price and its payment, then the sale's sentence word for word", () => {
  let seen = 0;
  for (const { name, plan } of HOUSEHOLDS) {
    const p = migrate(structuredClone(plan));
    const P = page(houseRender, p, "house");
    const hero = P.hero();
    if (hero?.dataset.hero !== "C") continue;
    const move = movingFrom(p, T);
    const d = houseOf(p, { today: T, sale: move.net });
    const says = squeeze(textOf(hero.querySelector("p")));
    const money = (n) => fmt.money(Math.round(n / 10) * 10, p.meta.currency);
    if (d.maxPrice === null) { assert.match(says, /^Selling .+ Type a price below to see what your next home would cost you\.$/, name); continue; }
    const m = mostHome(d);
    seen++;
    assert.ok(says.startsWith(`Your income supports a home of up to about ${money(m.price)}, or ${money(m.monthly)} a month. Selling `), `${name}: ${says}`);
    assert.ok(says.endsWith(`would leave about ${money(move.net)} after its loan and the costs of selling.`), name);
    assert.equal(squeeze(textOf(hero.querySelector("h1"))), "Your next home", name);
  }
  assert.ok(seen >= 2, `state C with an income in ${seen} households`);
});

test("House: the family reads $574,250 and $3,990 a month in the first card; the tiles under it say the same home", () => {
  const P = page(houseRender, familyPlan(T), "house");
  assert.equal(squeeze(textOf(P.hero().querySelector("p"))), "Your income supports a home of up to about $574,250, or $3,990 a month. Selling your house would leave about $92,200 after its loan and the costs of selling.");
  assert.match(P.text(), /What your income supports \$574,250 Up to about at a [\d.]+% mortgage rate \$3,990 Its payment a month/);
  // what the sale leaves over the example home moved one tap away (the count of figures on the first view stays)
  assert.match(P.text(), /When you get there You have it: the sale covers the cash it takes\./);
  const how = P.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "move");
  assert.match(squeeze(textOf(how)), /Left over after buying this home \$[\d,]+/);
});

test("House: heroWords C without an income keeps today's sentence; B, A and E are as before", () => {
  const w = { money: (n) => `$${Math.round(n).toLocaleString("en-US")}`, exact: (n) => `$${n}`, pct: (x) => `${Math.round(x * 100)}%`, monthYear: (s) => s, homeName: "your house" };
  const d = { inputs: { price: 370000, downShare: 0.2, reserveMonths: 2 }, maxPrice: null, cash: { total: 1 } };
  assert.equal(heroWords(d, { move: { net: 92200 } }, w).says, "Selling your house would leave about $92,200 after its loan and the costs of selling. Type a price below to see what your next home would cost you.");
  assert.equal(heroWords(d, {}, w).state, "A");
});

test("House: the empty plan's When card is an outlined button that opens 'What you can save a month' and writes nothing", () => {
  const P = page(houseRender, emptyPlan(), "house");
  const b = P.button(/^Add what you can save a month$/);
  assert.ok(b, "the hint is a button");
  assert.ok(cls(b).includes("secondary"), "outlined, never a second filled button");
  assert.deepEqual(filled(P.root), ["Work it out"]);
  assert.doesNotMatch(P.text(), /Open “What you can save a month” above/);
  const fold = P.root.all().find((e) => e.tagName === "DETAILS" && cls(e).includes("form-more"));
  assert.ok(fold && !fold.open && !fold.hasAttribute("open"), "shut before the tap");
  b.click();
  assert.ok(fold.open, "the tap opens the line");
  assert.equal(P.saves.length, 0, "opening it changes nothing in the plan");
});

test("House: a blank 'Work it out' is held back with 'Type the price of a home you have in mind.' (the box is required)", () => {
  for (const plan of [emptyPlan(), familyPlan(T)]) {
    const P = page(houseRender, plan, "house");
    const box = P.root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "firstPrice");
    assert.ok(box.hasAttribute("required"), "the browser holds an empty required box back before any submit");
    assert.equal(box.dataset.missing, "Type the price of a home you have in mind.");
    // the words the kit puts at the box when the browser holds it back (core/ui/checks.js validityWords)
    assert.equal(validityWords({ valid: false, valueMissing: true, missing: box.dataset.missing, kind: box.dataset.kind, tag: "INPUT", type: "text" }), "Type the price of a home you have in mind.");
    // the tap as a browser makes it: an empty required box means no submit event, so nothing is saved
    const form = box.closest("form");
    const blocked = form.all().some((e) => e.hasAttribute?.("required") && !e.value);
    if (!blocked) form.dispatch("submit");
    assert.equal(P.saves.length, 0, "nothing saved");
  }
});

// ---- Education
const money = (n) => fmt.money(shownAmount(n), "USD");
const pct = (x) => `${Math.round(x * 100)}%`;

test("Education: the first card's h1 is coverWords' title and its figures are compute()'s; no lede says $0; exactly one filled button; More on this names its pages", () => {
  let kids = 0;
  for (const { name, plan } of HOUSEHOLDS) {
    const p = migrate(structuredClone(plan));
    const P = page(eduRender, p, "education");
    const d = eduOf(p, { today: T });
    const hero = P.hero();
    const h1 = squeeze(textOf(hero.querySelector("h1")));
    const lede = squeeze(textOf(hero.querySelector("p") ?? new FakeElement("p")));
    assert.doesNotMatch(lede, /\$0\b/, `${name}: ${lede}`);
    // every child's college behind them ("College is paid for"): nothing to do, so no filled button; otherwise exactly one
    assert.equal(filled(P.root).length, coverAnswer(d).case === "done" ? 0 : 1, `${name}: ${filled(P.root)}`);
    if (!d.children.length) {
      assert.equal(h1, "Saving for college", name);
      assert.deepEqual(filled(P.root), ["Add your children on People ›"], name);
      assert.ok(lede.split(" ").length + 2 <= 40, `${name}: the card at most 40 words`);
      continue;
    }
    kids++;
    const a = coverAnswer(d);
    const cw = coverWords(a, money, pct);
    assert.equal(h1, cw.title, name);
    if (a.case === "one") {
      assert.ok(h1.includes(money(a.monthly)), name);
      if (a.putIn >= 0.5) assert.equal(lede, `Today ${money(a.putIn)} a month goes in: with what is set aside, that covers about ${pct(a.covered)} of the ${money(a.total)} four years would cost.`, name);
    }
    const linksCard = P.root.all().find((e) => e.dataset && "links" in e.dataset);
    assert.ok(linksCard, `${name}: More on this`);
    assert.match(squeeze(textOf(linksCard)), /What does each child have saved\? Children's money › Do our other goals still fit\? Goals ›/, name);
  }
  assert.ok(kids >= 2, `children in ${kids} households`);
});

test("Education: the family reads Cy's answer first; the prices moved into 'How fast prices rise'; the button names the amount it writes", () => {
  const p = migrate(familyPlan(T));
  const P = page(eduRender, p, "education");
  const d = eduOf(p, { today: T });
  const c = d.children[0];
  assert.equal(squeeze(textOf(P.hero().querySelector("h1"))), `To pay for all of Cy's college, put in about ${money(c.neededMonthly)} a month`);
  assert.equal(squeeze(textOf(P.hero().querySelector("p"))), `Today ${money(c.monthly)} a month goes in: with what is set aside, that covers about ${pct(c.coveredShare)} of the ${money(c.total)} four years would cost.`);
  const amount = Math.round(c.totalToday * c.share / 1000) * 1000;
  assert.deepEqual(filled(P.root), [`Update "Cy's college" to ${fmt.money(amount, "USD")}`]);
  const growth = P.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "growth");
  assert.match(squeeze(textOf(growth)), /A year of a public college in your state costs about \$[\d,]+ with room and board; a private one about \$[\d,]+ \(2025-26 published prices\)\. College prices have risen faster than prices in general; the plan assumes 4\.0% a year\. Many families pay less after grants\./);
  assert.match(squeeze(textOf(growth)), /Money in a 529 plan is counted growing [\d.]+% a year\./);
  P.button(/^Update "Cy's college" to/).click();
  assert.equal(P.saves.length, 1);
  assert.equal(P.saves[0].goals.find((g) => g.id === c.goal.id).target, amount, "the amount on the button is the amount written");
  assert.match(P.text(), /Goal updated\./);
});

test("Education: two children's later cards stay outlined; the no-children card is short", () => {
  const p = migrate(familyPlan(T));
  p.household.people.push({ id: "kid2", name: "Bo", role: "dependent", birthDate: "2019-04-02" });
  const P = page(eduRender, p, "education");
  assert.equal(filled(P.root).length, 1, String(filled(P.root)));
  assert.match(squeeze(textOf(P.hero().querySelector("h1"))), /^To pay for your children's college, put in about \$[\d,]+ a month in all$/);
  const E = page(eduRender, emptyPlan(), "education");
  assert.equal(squeeze(textOf(E.hero().querySelector("p"))), "A year of public college in your state costs about $25,850 with room and board, a private one about $60,920 (2025-26 prices). Prices rise about 4.0% a year; many families pay less after grants.");
});
