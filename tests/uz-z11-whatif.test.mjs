// tests/uz-z11-whatif.test.mjs -- batch uz, track z11 (usability review p3-rvb-hero, p3-purchase-example, j57, j80): Rent vs
// buy opens on its answer (who comes out ahead and by how much, the same lead as the two tiles under it); while nothing is
// saved, the three what-if pages draw "The figures" right under the first card; the example stays marked in sight; every
// "More on this" row names its page; the first card stays at 40 words or fewer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { render as rentVsBuy } from "../modules/property/rent-vs-buy/view.js";
import { render as purchase } from "../modules/property/purchase/view.js";
import { render as renovation } from "../modules/property/renovation/view.js";
import { estimators } from "../modules/property/rent-vs-buy/compute.js";
import { estimators as houseEstimators } from "../modules/goals/house/compute.js";
import { estimate } from "../core/estimate/index.js";
import { TABLES } from "../modules/overview/guesses/compute.js";
import { firstCard } from "../qa/first-view-lib.mjs";

const T = "2026-11-13";
const OPTS = { estimators: { ...houseEstimators, ...estimators }, tables: TABLES, today: T };
function draw(render, plan0, id, query = {}) {
  const plan = migrate(structuredClone(plan0)); const saved = []; const root = new FakeElement("main");
  render(root, { ui, fmt: { ...fmt, today: () => T }, plan, route: { group: "property", id, rest: [], query }, module: { group: "property", id }, computeOf: () => null,
    store: { get: () => plan, update: (fn) => { const d = structuredClone(plan); fn(d); saved.push(d); } },
    guess: (k, o = {}) => estimate(plan, k, { ...OPTS, ...o }) });
  return { root, saved, text: textOf(root).split("​").join("").replace(/\s+/g, " ") };
}
const HOUSEHOLDS = { family: () => familyPlan(T), renterDebt: renterDebtPlan, retiredCouple: () => retiredCouplePlan(T), empty: emptyPlan };
const withRvb = (s) => { const p = familyPlan(T); p.whatIfs = { rentVsBuy: s }; return p; };
const num = (s) => Number(String(s).replace(/[^\d]/g, ""));
const tileValue = (root, label) => {
  const t = root.all().find((e) => (e.className ?? "").split(" ").includes("stat") && textOf(e).includes(label));
  return t ? num(textOf(t.querySelector(".stat-value"))) : null;
};
const before = (text, a, b) => { const i = text.indexOf(a), j = text.indexOf(b); assert.ok(i >= 0 && j >= 0, `${a} / ${b}`); return i < j; };

// the rent vs buy headline and its two tiles, read from the drawn text
function rvbAnswer(P) {
  const h1 = textOf(P.root.querySelector("h1")).split("​").join("");
  const buy = tileValue(P.root, "If you buy"), rent = tileValue(P.root, "If you rent");
  return { h1, buy, rent };
}
function checkHeadline(P, { example }) {
  const { h1, buy, rent } = rvbAnswer(P);
  assert.ok(buy !== null && rent !== null, "two tiles: If you buy, If you rent");
  const lead = Math.abs(buy - rent);
  if (lead === 0) assert.match(h1, /come out about even after \d+ years?$/);
  else {
    const m = h1.match(/(buying|renting) comes out ahead by about \$([\d,]+) after (\d+) years?$/i);
    assert.ok(m, h1);
    assert.equal(m[1].toLowerCase(), buy > rent ? "buying" : "renting", "the winner is the larger tile");
    assert.equal(num(m[2]), lead, "the lead is the buyer tile less the renter tile");
    assert.ok(P.text.includes(`After ${m[3]} year`), "the card says the same years");
  }
  if (example) assert.match(h1, /^In this example, /); else assert.doesNotMatch(h1, /example/i);
  return { h1, buy, rent, lead };
}

test("rent vs buy, nothing saved: the headline is the example's answer, the same lead as the two tiles; the boxes come first", () => {
  for (const [who, make] of Object.entries(HOUSEHOLDS)) {
    const P = draw(rentVsBuy, make(), "rent-vs-buy");
    assert.equal(P.saved.length, 0, `${who}: opening writes nothing`);
    checkHeadline(P, { example: true });
    assert.match(P.text, /(A typical [\w. ]+ home of|A \S+ home with) /, who);
    assert.match(P.text, /Put in yours below: an empty box counts the gray figure\.|These are example figures/, who);
    assert.ok(before(P.text, "The figures", "If you buy"), `${who}: The figures before the two tiles`);
    assert.ok(before(P.text, "Compare", "If you buy"), `${who}: the filled button on the first screen`);
    assert.doesNotMatch(P.text, /Buying pulls ahead [a-z]+ \d+ years? Buying|not in 40 years/, "the old tile went");
    assert.match(P.text, /Buying pulls ahead after \d+ years?, if you stay that long\.|Buying does not catch up within 40 years\./);
    assert.match(P.text, /The renter invests what buying costs up front \(\$[\d,]+\) and each year, at [\d.]+% a year\. Not adjusted for rising prices\. Rounded\./);
  }
  // family: the typical home of its state, never a fixed word
  const F = draw(rentVsBuy, familyPlan(T), "rent-vs-buy");
  assert.match(textOf(F.root.querySelector(".lede")), /^A typical [A-Z][\w. ]+ home of \$[\d,]+ with \d+% down, against renting a similar one for \$[\d,]+ a month\.$/);
  const E = draw(rentVsBuy, emptyPlan(), "rent-vs-buy");
  assert.match(textOf(E.root.querySelector(".lede")), /^A typical U\.S\. home of/);
});

test("rent vs buy, saved both ways and about even: the headline names the winner of the tiles; the figures fold under the answer", () => {
  const seen = new Set();
  for (const s of [{ price: 250000, rentMonthly: 3200, years: 15 }, { price: 600000, rentMonthly: 1200, years: 5 }, { price: 320000, rentMonthly: 2000, years: 10 }, { price: 400000, rentMonthly: 2200 }]) {
    const P = draw(rentVsBuy, withRvb(s), "rent-vs-buy");
    const { buy, rent, lead } = checkHeadline(P, { example: false });
    seen.add(lead === 0 ? "even" : buy > rent ? "buy" : "rent");
    assert.match(P.text, /A \$[\d,]+ home with \d+% down, against \$[\d,]+ rent a month\./);
    assert.ok(before(P.text, "If you buy", "The figures"), "once saved, The figures sits under the answer");
    assert.equal(P.root.querySelector('details[data-part="figures"]').hasAttribute("open"), false, "and shut");
  }
  assert.ok(seen.has("buy") && seen.has("rent"), [...seen].join(","));
  // about even: a rent where the two rounded figures meet reads "about even", never a winner of $0
  const even = (() => {
    for (let r = 1500; r <= 3500; r += 5) {
      const P = draw(rentVsBuy, withRvb({ price: 400000, rentMonthly: r, years: 10 }), "rent-vs-buy");
      const { buy, rent } = rvbAnswer(P);
      if (buy === rent) return P;
    }
    return null;
  })();
  assert.ok(even, "a rent where the two figures meet");
  assert.match(rvbAnswer(even).h1, /^Renting and buying come out about even after 10 years$/);
});

test("purchase and renovation: while nothing is typed the form comes before the ways, and the example is marked in sight", () => {
  for (const [who, make] of Object.entries(HOUSEHOLDS)) {
    const P = draw(purchase, make(), "purchase");
    assert.ok(before(P.text, "The figures", "Three ways to buy the example"), `${who}: purchase asks first`);
    assert.match(P.text, /Save up pick a date Choose when you want it/);
    assert.equal(P.root.querySelector('[name="name"]').getAttribute("placeholder"), "e.g. a sofa, a laptop, a ring");
    const R = draw(renovation, make(), "renovation");
    assert.ok(before(R.text, "The figures", "For the example"), `${who}: renovation asks first`);
    assert.ok(before(R.text, "For the example", "Adds to the home's value"), `${who}: the tiles card says it is the example`);
    const how = R.root.querySelector('details[data-part="how"]');
    assert.ok(how && !how.hasAttribute("open"), "How this is worked out, shut");
    assert.match(textOf(how), /The value added is the cost times the share a project of this kind usually recovers \(\d+% for /);
    assert.equal(P.saved.length + R.saved.length, 0, "opening writes nothing");
  }
  // once a price or a cost is the person's, the ways and the tiles are theirs, and the figures fold under them
  const p = familyPlan(T); p.whatIfs = { purchase: { name: "Sofa", price: 2000 }, renovation: { project: "bath", cost: 20000 } };
  const P = draw(purchase, p, "purchase");
  assert.ok(before(P.text, "Three ways to buy it", "The figures")); assert.doesNotMatch(P.text, /the example/);
  const R = draw(renovation, p, "renovation");
  assert.ok(before(R.text, "Ways to pay", "The figures")); assert.doesNotMatch(R.text, /For the example/);
});

test("every 'More on this' row names its page; the first card is 40 words or fewer on every household", () => {
  const NAMES = { "#/goals/house": "House down payment", "#/debt/mortgage": "Mortgage", "#/goals/goals": "Goals", "#/goals/prioritizer": "Goal prioritizer", "#/balance/liquidity": "Emergency fund" };
  for (const [who, make] of Object.entries(HOUSEHOLDS)) {
    for (const [render, id] of [[rentVsBuy, "rent-vs-buy"], [purchase, "purchase"], [renovation, "renovation"]]) {
      const P = draw(render, make(), id);
      const rows = P.root.querySelector("[data-links]").querySelectorAll("a");
      assert.equal(rows.length, 2);
      for (const a of rows) assert.equal(textOf(a.querySelector(".d")), NAMES[a.getAttribute("href")], `${id} ${who}`);
      const fc = firstCard(P.root);
      assert.ok(fc && fc.words <= 40, `${id} ${who}: ${fc?.words} words under "${fc?.heading}"`);
    }
  }
  const S = draw(rentVsBuy, withRvb({ downShare: 0.2 }), "rent-vs-buy");   // saved, with the price and rent still guessed
  assert.match(S.text, /Our guesses for now:/);
  assert.ok(firstCard(S.root).words <= 40, `saved and guessed: ${firstCard(S.root).words}`);
});
