// tests/uq-q1-house.test.mjs -- Saving for a home (goals/house) leads with the answer (p5-hero-long, p5-gray-figure, j2-F28):
// the first card's heading and one sentence in every state, one home in the tiles, the over-the-income line said with money,
// the breakdown one tap away, our guesses in plain words, and a goal written in one tap with Undo. Invented households only.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { compute, mostHome, pageWarnings, monthlyCost } from "../modules/goals/house/compute.js";
import { render, movingFrom } from "../modules/goals/house/view.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";

const T = "2026-11-13";
const squeeze = (s) => s.replace(/​/g, "").replace(/\s+/g, " ").trim();
const goal = (name, target) => ({ id: "g", name, icon: "🏠", target, targetDate: "", saved: 0, monthly: 0, fundedBy: [], priority: 2 });
const noHouseGoals = (p) => { p.goals = (p.goals ?? []).filter((g) => !/house|home/i.test(g.name)); return p; };

// the page on the stand-in DOM, with a store that keeps its changes and draws again after each one (as the shell does)
function page(plan0) {
  let cur = migrate(structuredClone(plan0));
  const pg = { saves: [], root: null };
  const store = { get: () => cur, update: (fn) => { const d = structuredClone(cur); fn(d); cur = d; pg.saves.push(d); } };
  pg.draw = () => {
    pg.root = new FakeElement("main");
    render(pg.root, { ui, fmt: { ...fmt, today: () => T }, plan: cur, route: { group: "goals", id: "house", rest: [], query: {} }, module: { group: "goals", id: "house" }, computeOf: () => null, store, redraw: () => pg.draw() });
    return pg;
  };
  pg.plan = () => cur;
  pg.text = () => squeeze(textOf(pg.root));
  pg.hero = () => pg.root.all().find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.getAttribute?.("class") ?? ""));
  pg.title = () => squeeze(textOf(pg.hero().querySelector("h1")));
  pg.says = () => squeeze(textOf(pg.hero().querySelector("p")));
  pg.button = (re) => pg.root.all().find((e) => e.tagName === "BUTTON" && re.test(squeeze(textOf(e))));
  pg.part = (id) => pg.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === id);
  return pg.draw();
}
const shutAbove = (el) => { for (let a = el.parentNode; a; a = a.parentNode) if (a.tagName === "DETAILS" && !a.hasAttribute("open")) return true; return false; };

// ---- the first card, state by state
test("A: no income, nothing saved, no house goal: what a home would cost, and one quiet row to the Income page", () => {
  const P = page(emptyPlan());
  assert.equal(P.title(), "See what a home would cost you");
  assert.equal(P.says(), "Type a price below and we work out the payment each month and the cash it takes to buy. Add your income to see how much home it supports.");
  const way = P.hero().all().find((e) => e.tagName === "A");
  assert.equal(squeeze(textOf(way)), "Add your income ›");
  assert.equal(way.getAttribute("href"), "#/cashflow/income");
  assert.match(way.getAttribute("class"), /\bhs-way\b/);
  assert.doesNotMatch(P.text(), /Add your pay|What your income supports/);
  assert.equal(P.saves.length, 0, "opening writes nothing");
});
test("B: a renter with income: the most it supports is the heading; one home in the tiles", () => {
  const p = renterDebtPlan(T);
  const P = page(p);
  assert.equal(P.title(), "Your income supports a home of up to about $77,440");
  assert.equal(P.says(), "That is the most lenders usually allow with your income and your other loans. Type a price below to see what a home would cost you.");
  const d = compute(P.plan(), { today: T }), m = mostHome(d);
  const money = (n) => "$" + (Math.round(n / 10) * 10).toLocaleString("en-US");
  assert.match(P.text(), new RegExp(`What your income supports \\$77,440 Up to about at a 6\\.5% mortgage rate \\${money(m.monthly)} Its payment a month with property tax and insurance`));
  assert.doesNotMatch(P.text(), /This home a month|An example home a month|Add your income/);
  assert.match(P.text(), /"Supports" is not "comfortable": check the budget on Expenses\./);
  assert.ok(P.part("rules") && !P.part("rules").hasAttribute("open"));
  assert.equal(P.saves.length, 0);
});
test("C: an owner whose sale leaves cash: 'Your next home' and the sale's own figure, Your home's", () => {
  const P = page(familyPlan(T));
  assert.equal(movingFrom(P.plan(), T).net > 0, true);
  assert.equal(P.title(), "Your next home");
  assert.equal(P.says(), "Your income supports a home of up to about $574,250, or $3,990 a month. Selling your house would leave about $92,200 after its loan and the costs of selling.");   // uy-y2 (j8-house-hero): the income's answer first
  assert.doesNotMatch(P.text(), /under “Cash needed” below/);
  const r = page(retiredCouplePlan(T));
  assert.equal(r.title(), "Your next home");
  assert.match(r.says(), /^Your income supports a home of up to about \$[\d,]+, or \$[\d,]+ a month\. Selling your house would leave about \$488,800 after its loan/);   // uy-y2 (j8-house-hero)
});
test("D: a renter's house goal: what it buys is the heading; over the income it says so with money; a long name is cut", () => {
  const p = renterDebtPlan(T); noHouseGoals(p); p.goals.push(goal("House down payment", 30000));
  const P = page(p);
  assert.equal(P.title(), 'Your "House down payment" goal of $30,000 buys a home of about $124,000');
  assert.equal(P.says(), "That counts 20% down, closing costs and 2 months of payments kept in reserve. That is more than lenders would likely allow for your income: up to about $77,440. Change the figures below to try another home.");
  const q = structuredClone(p); q.goals.at(-1).name = "Our very own little house by the river";
  assert.equal(page(q).title(), "Your home goal of $30,000 buys a home of about $124,000");
  // within the income: no over line
  const f = renterDebtPlan(T); noHouseGoals(f); f.goals.push(goal("House down payment", 15000));
  const F = page(f);
  assert.equal(F.says(), "That counts 20% down, closing costs and 2 months of payments kept in reserve. Change the figures below to try another home.");
});
test("E: an owner's house goal: 'Your next home' and the design log's sentence, never the first-time buyer's", () => {
  const p = noHouseGoals(familyPlan(T)); p.goals.push(goal("House down payment", 60000));
  const P = page(p);
  assert.equal(P.title(), "Your next home");
  assert.equal(P.says(), 'Selling your house would leave about $92,200 after its loan and the costs of selling. With your "House down payment" goal of $60,000 on top, that buys a home of about $574,000, the most your pay supports. Change the figures below to try another home.');
  assert.doesNotMatch(P.text(), /goal of \$60,000 buys a home/);
});
test("F (renter): saved: the home's month is the heading; the sentence by case", () => {
  const at = (h) => { const p = renterDebtPlan(T); p.whatIfs = { house: h }; return page(p); };
  let P = at({ price: 70000, monthly: 300 });
  assert.equal(P.title(), "A $70,000 home would cost about $450 a month");
  assert.equal(P.says(), "It takes about $17,010 in cash to buy; at $300 a month you have it by June 2031.");
  assert.equal(at({ price: 70000, monthly: 300, saved: 4200 }).says(), "With $4,200 set aside and $300 a month you have the $17,010 it takes to buy by April 2030.");
  assert.equal(at({ price: 70000 }).says(), "It takes about $17,010 in cash to buy. Type what you can save a month below to see when you have it.");
  assert.equal(at({ price: 70000, saved: 90000 }).says(), "You have the $17,010 in cash it takes to buy it.");
  assert.match(at({ price: 70000, monthly: 1 }).says(), /^At \$0 a month you would not reach the \$17,010 it takes\.$/);
  P = at({ price: 200000 });
  assert.equal(P.title(), "A $200,000 home would cost about $1,290 a month");
  assert.equal(P.says(), "That is more than lenders would likely allow for your income: up to about $77,440.");
});
test("F (owner): saved: the sale first, then when the rest is there", () => {
  const at = (h) => { const p = familyPlan(T); p.whatIfs = { house: h }; return page(p); };
  const P = at({ price: 450000, monthly: 1000 });
  assert.equal(P.title(), "Your next home");
  assert.equal(P.says(), "Selling your house leaves about $92,200 of the $109,750 in cash it takes; at $1,000 a month you have the rest by March 2028.");
  assert.equal(at({ price: 300000 }).says(), "Selling your house leaves about $92,200, enough for the $73,170 in cash it takes.");
  assert.equal(at({ price: 450000 }).says(), "Selling your house leaves about $92,200 of the $109,750 in cash it takes. Type what you can save a month below to see when you have the rest.");
  assert.match(at({ price: 450000, monthly: 1000, saved: 4200 }).says(), /^Selling your house leaves about \$92,200 and you have \$4,200 set aside: \$96,400 of the \$109,750 in cash it takes; at \$1,000 a month you have the rest by November 2027\.$/);
  assert.equal(at({ price: 900000 }).says(), "Selling your house leaves about $92,200, but a $900,000 home is more than lenders would likely allow for your income: up to about $574,250.");
});
test("an owner whose sale leaves nothing reads as a renter: nothing about the sale", () => {
  const p = familyPlan(T);
  const h = p.accounts.find((a) => a.type === "mortgage"); h.balance = 10_000_000;
  const m = movingFrom(migrate(structuredClone(p)), T);
  assert.ok(m && m.net <= 0, "the sale leaves nothing");
  const P = page(p);
  assert.match(P.title(), /^Your income supports a home of up to about \$/);
  assert.doesNotMatch(P.text(), /Selling your|From selling|How the sale is counted/);
});
test("no income, an owner: 'Your next home' with the row to the Income page", () => {
  const p = familyPlan(T); p.income = [];
  const P = page(p);
  assert.equal(P.title(), "Your next home");
  assert.ok(P.hero().all().some((e) => e.tagName === "A" && squeeze(textOf(e)) === "Add your income ›"));
});

// ---- the helpers
test("mostHome: the most the income supports and its own payment, which is the lenders' budget", () => {
  for (const [name, p, want] of [["family", familyPlan(T), 3990], ["renterDebt", renterDebtPlan(T), 500], ["retiredCouple", retiredCouplePlan(T), 1680]]) {
    const d = compute(p, { today: T });
    const m = mostHome(d);
    assert.equal(m.price, d.maxPrice, name);
    assert.ok(Math.abs(m.monthly - monthlyCost(d.maxPrice, d.inputs)) < 1e-9, name);
    assert.ok(Math.abs(m.monthly - Math.min(d.maxFront, d.maxBack)) <= 1, `${name}: ${m.monthly}`);
    assert.equal(Math.round(m.monthly / 10) * 10, want, name);
  }
  assert.equal(mostHome(compute(emptyPlan(), { today: T })), null, "no income: no home to show");
  assert.equal(mostHome(null), null);
});
test("pageWarnings: compute's lines without the over-the-income one, found by its condition, never by its words", () => {
  const p = renterDebtPlan(T); p.whatIfs = { house: { price: 200000, downShare: 0.1 } };
  const d = compute(p, { today: T });
  assert.equal(d.warnings.length, 2, "compute still writes both (its answer is unchanged)");
  assert.deepEqual(pageWarnings(d), [d.warnings[0]]);
  // the condition, not the words: a reworded line is still dropped
  assert.deepEqual(pageWarnings({ ...d, warnings: [d.warnings[0], "anything"] }), [d.warnings[0]]);
  const ok = compute(familyPlan(T), { today: T });
  assert.deepEqual(pageWarnings(ok), ok.warnings, "within the income: nothing dropped");
  assert.deepEqual(pageWarnings(compute(emptyPlan(), { today: T })), compute(emptyPlan(), { today: T }).warnings, "no income: nothing dropped");
  assert.deepEqual(pageWarnings(null), []);
});
test("the raw 'At 1614 a month' line is never drawn", () => {
  for (const p of [renterDebtPlan(T), retiredCouplePlan(T)]) {
    assert.doesNotMatch(page(p).text(), /At \d+ a month/);
    const q = structuredClone(p); q.whatIfs = { house: { price: 2000000 } };
    assert.doesNotMatch(page(q).text(), /At \d+ a month/);
  }
});

// ---- the home card and our guesses
test("the home card: the month and the cash in sight, the breakdown in one shut '5 more numbers' (6 with the association fee)", () => {
  const P = page(renterDebtPlan(T));
  const n = P.part("numbers");
  assert.ok(n && !n.hasAttribute("open"));
  assert.equal(n.dataset.kind, "more");
  assert.equal(squeeze(textOf(n.querySelector("summary"))).replace(/ ›$/, ""), "5 more numbers");
  for (const w of ["Mortgage (principal and interest)", "Property tax and insurance", "Down payment (20%)", "Closing costs (about 3%)", "Cash left over after buying (2 months of the payment)"]) assert.ok(textOf(n).includes(w), w);
  const big = P.root.all().filter((e) => e.tagName === "LI" && !shutAbove(e)).map((e) => squeeze(textOf(e)));
  assert.ok(big.some((t) => /^A month \$/.test(t)) && big.some((t) => /^Cash needed \$/.test(t)));
  const p = renterDebtPlan(T); p.whatIfs = { house: { price: 70000, hoaMonthly: 50 } };
  const Q = page(p);
  assert.match(squeeze(textOf(Q.part("numbers").querySelector("summary"))), /^6 more numbers/);
  assert.match(textOf(Q.part("numbers")), /Home owners' association fee \(HOA\) \$50/);
  assert.match(Q.text(), /Home owners' association fee a month \(HOA\)/);
  // the owner's "How the sale is counted" stays an item, shut
  const F = page(familyPlan(T));
  assert.equal(F.part("move").dataset.kind, "item");
  assert.ok(!F.part("move").hasAttribute("open"));
});
test("p5-gray-figure: our guesses in plain words, outside every shut part, from the first visit; inside The figures, what a faint figure is", () => {
  const src = fs.readFileSync(new URL("../modules/goals/house/view.js", import.meta.url), "utf8");
  assert.doesNotMatch(src.replace(/^\s*\/\/.*$/gm, ""), /gray figure/);
  for (const p of [emptyPlan(), renterDebtPlan(T), familyPlan(T)]) {
    const P = page(p);
    assert.doesNotMatch(P.text(), /gray figure/);
    assert.doesNotMatch(P.says(), /gray|faint|typical/);
    const line = P.root.all().find((e) => e.tagName === "P" && /^Our guess(es)? for now:/.test(squeeze(textOf(e))));
    assert.ok(line && !shutAbove(line), "the guesses line is outside every shut part");
    assert.doesNotMatch(squeeze(textOf(line)), /the price/, "while the figures are an example the Example line names the price");
    const faint = P.part("figures").all().find((e) => e.tagName === "P" && /^An empty box uses a typical figure for /.test(squeeze(textOf(e))));
    assert.ok(faint, "said where the boxes are");
    assert.equal(faint.getAttribute("class"), "muted small");
  }
  assert.ok(page(familyPlan(T)).text().includes("An empty box uses a typical figure for Texas, shown faint in the box."));
  assert.ok(page(emptyPlan()).text().includes("An empty box uses a typical figure for the U.S., shown faint in the box."));
  // saved with the boxes empty: the price is named too
  const p = renterDebtPlan(T); p.whatIfs = { house: { price: null } };
  assert.match(page(p).text(), /Our guesses for now: the price, the rate, property tax and insurance\./);
  // no guesses (another currency): none of it
  const e = renterDebtPlan(T); e.meta.currency = "EUR";
  assert.doesNotMatch(page(e).text(), /Our guess|An empty box uses/);
});

// ---- one tap writes the goal, with Undo
test("Make it a goal: one tap, a green line naming it, and Undo gives back the plan exactly", () => {
  const p = noHouseGoals(renterDebtPlan(T)); p.whatIfs = { house: { price: 70000, monthly: 300 } };
  const P = page(p);
  const before = structuredClone(P.plan());
  const b = P.button(/^Make it a goal \(\$17,000\)$/);
  assert.ok(b && /\bsecondary\b/.test(b.getAttribute("class")), "outlined");
  b.click();
  assert.equal(P.saves.length, 1);
  assert.equal(P.plan().goals.at(-1).name, "House down payment");
  P.draw();
  assert.match(P.text(), /Goal added: House down payment, \$17,000\./);
  const undo = P.button(/^Undo$/);
  assert.ok(undo, "the green line carries Undo");
  undo.click();
  assert.deepEqual(P.plan(), before, "the plan is exactly as before");
  P.draw();
  assert.match(P.text(), /The House down payment goal is taken off the Goals page\./);
});
test("Change the goal: one tap, 'Goal changed to $X.', and Undo puts the old amount back", () => {
  const p = noHouseGoals(renterDebtPlan(T)); p.goals.push(goal("House down payment", 30000)); p.whatIfs = { house: { price: 70000, monthly: 300 } };
  const P = page(p);
  const before = structuredClone(P.plan());
  const b = P.button(/^Change the goal from \$30,000 to \$17,000$/);
  assert.ok(b && /\bsecondary\b/.test(b.getAttribute("class")));
  b.click();
  assert.equal(P.plan().goals.find((g) => g.id === "g").target, 17000);
  P.draw();
  assert.match(P.text(), /Goal changed to \$17,000\./);
  P.button(/^Undo$/).click();
  assert.deepEqual(P.plan(), before);
  P.draw();
  assert.match(P.text(), /The House down payment goal is back at \$30,000\./);
});

// ---- one filled button, and the way on
test("one filled button on the first view, and 'More on this' asks a question and names the page", () => {
  for (const p of [emptyPlan(), renterDebtPlan(T), familyPlan(T)]) {
    const P = page(p);
    const filled = P.root.all().filter((e) => e.tagName === "BUTTON" && !shutAbove(e) && !/\b(secondary|ghost|link|notice-action)\b/.test(e.getAttribute?.("class") ?? ""));
    assert.deepEqual(filled.map((e) => squeeze(textOf(e))), ["Work it out"]);
    assert.match(P.text(), /Is it better to rent or buy\? Rent vs buy › How would a lender see my debts\? What lenders see ›/);
  }
});
