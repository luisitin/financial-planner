// tests/um-m1-goals-answer.test.mjs -- Goals opens with one sentence that is the answer (owner's usability review, 2026-11-26:
// p5-goals-no-answer, p5-goals-row-dense, p5-tiles-orphans). goalsAnswer() in modules/goals/goals/compute.js says how far short
// of all the goals the monthly saving is by the Dashboard's rule (overview/alerts goalsBehind's `need`), or that every goal is on
// track, or that all are reached; a goal with no date asks for one and never says "$0". The page draws it above one tile, and
// each goal row is two short lines with its pills on their own line.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, goalsAnswer } from "../modules/goals/goals/compute.js";
import { goalsBehind } from "../modules/overview/alerts/compute.js";
import { goalsWords } from "../modules/overview/plan/words.js";
import { emptyPlan } from "../core/schema/migrate.js";
import { money } from "../core/format.js";
import { renderPage } from "../qa/fixtures/fake-dom.mjs";

const T = "2026-11-26";
const VIEW = new URL("../modules/goals/goals/view.js", import.meta.url).href;
const planOf = (goals, extra = {}) => { const p = emptyPlan(); p.goals = goals; Object.assign(p, extra); return p; };
const goal = (o) => ({ priority: 2, saved: 0, fundedBy: [], monthly: 0, rate: 0, inflates: false, ...o });
const answer = (p) => { const d = compute(p, { today: T }); const gb = goalsBehind(d, { today: T }); return { d, gb, a: goalsAnswer(d, gb, { money: (n) => money(n) }) }; };

test("one goal behind: the gap is what it needs less what goes in, by its date", () => {
  const { d, gb, a } = answer(planOf([goal({ id: "g1", name: "Emergency fund", target: 20000, saved: 11500, targetDate: "2027-06-30", monthly: 400 })]));
  const g = d.goals[0];
  assert.equal(g.status, "behind");
  assert.ok(Math.abs(a.short - (g.neededMonthly - 400)) < 1e-9);
  assert.equal(a.short, gb.need, "the Dashboard's rule, no new sum");
  assert.equal(a.tone, "warn");
  assert.equal(a.lead, `You are about ${money(g.neededMonthly - 400)} a month short of what Emergency fund needs to be reached by 2027-06-30.`);
  assert.equal(a.more, "");
});

test("several goals behind: one figure for all of them, the same the Dashboard's Goals line says", () => {
  const p = planOf([
    goal({ id: "a", name: "Car", target: 25000, saved: 3500, targetDate: "2029-03-01", monthly: 300 }),
    goal({ id: "b", name: "College", target: 90000, saved: 4000, targetDate: "2038-08-15", monthly: 250 }),
  ]);
  const { d, gb, a } = answer(p);
  const sum = d.goals.reduce((t, g) => t + g.neededMonthly - g.monthly, 0);
  assert.ok(Math.abs(a.short - sum) < 1e-9);
  assert.equal(a.lead, `You are about ${money(sum)} a month short of what your goals need to be on time.`);
  // the Dashboard's words carry the very same figure
  assert.ok(goalsWords(d, gb, money).includes(`about ${money(gb.need)} more a month`));
  assert.ok(!/\$0\b/.test(a.text));
});

test("nothing put in: it says nothing goes in yet, and what is needed", () => {
  const { d, a } = answer(planOf([goal({ id: "a", name: "Car", target: 12000, targetDate: "2028-09-15" }), goal({ id: "b", name: "Trip", target: 4000, targetDate: "2027-09-15" })]));
  assert.equal(a.lead, `Nothing goes into your goals yet: they need about ${money(d.neededMonthly)} a month to be on time.`);
  const one = answer(planOf([goal({ id: "a", name: "Car", target: 12000, targetDate: "2028-09-15" })]));
  assert.match(one.a.lead, /^Nothing goes into Car yet: it needs about \$[\d,]+ a month to be reached by 2028-09-15\.$/);
});

test("saving equal to the need: on track, never short", () => {
  const p = planOf([goal({ id: "a", name: "Car", target: 12000, targetDate: "2028-09-15" })]);
  const need = compute(p, { today: T }).goals[0].neededMonthly;
  p.goals[0].monthly = need;
  const { d, a } = answer(p);
  assert.equal(d.goals[0].status, "on track");
  assert.equal(a.short, 0); assert.equal(a.tone, "ok");
  assert.equal(a.lead, "Car is on track: what you put in each month gets it there by 2028-09-15.");
  const two = answer(planOf([goal({ id: "a", name: "Car", target: 1000, targetDate: "2028-09-15", monthly: 500 }), goal({ id: "b", name: "Trip", target: 1000, targetDate: "2027-09-15", monthly: 500 })]));
  assert.equal(two.a.lead, "Every goal is on track: what you put in each month gets each one there on time.");
});

test("all reached, and a mix of reached and on track", () => {
  assert.equal(answer(planOf([goal({ id: "a", name: "Car", target: 1000, saved: 1000 })])).a.lead, "You have reached Car.");
  assert.equal(answer(planOf([goal({ id: "a", name: "Car", target: 1000, saved: 1000 }), goal({ id: "b", name: "Trip", target: 500, saved: 600 })])).a.lead, "You have reached all 2 goals.");
  const mix = answer(planOf([goal({ id: "a", name: "Car", target: 1000, saved: 1000 }), goal({ id: "b", name: "Trip", target: 1000, targetDate: "2027-09-15", monthly: 500 }), goal({ id: "c", name: "Sofa", target: 1000, targetDate: "2027-09-15", monthly: 500 })]));
  assert.equal(mix.a.lead, "Every goal is on track: what you put in each month gets each one there on time.");
});

test("no date: says what to add, never '$0'", () => {
  const one = answer(planOf([goal({ id: "a", name: "New sofa", target: 2000 })]));
  assert.equal(one.a.text, "Add a date to New sofa to see what it needs each month.");
  assert.equal(one.a.lead, ""); assert.equal(one.a.tone, "");
  const two = answer(planOf([goal({ id: "a", name: "Sofa", target: 2000 }), goal({ id: "b", name: "Desk", target: 900, monthly: 50 }), goal({ id: "c", name: "Car", target: 1000, targetDate: "2027-09-15", monthly: 500 })]));
  assert.equal(two.a.text, "Car is on track: what you put in each month gets it there by 2027-09-15. Add dates to 2 goals to see what they need each month.");
  assert.ok(!/\$0\b/.test(two.a.text));
});

test("past its date, no amount, and an empty plan", () => {
  const late = answer(planOf([goal({ id: "a", name: "Boat", target: 9000, targetDate: "2025-06-01" })]));
  assert.equal(late.a.text, "$9,000 is due now on Boat, whose date has passed."); assert.equal(late.a.tone, "warn");
  const blank = answer(planOf([goal({ id: "a", name: "Trip", target: 0, targetDate: "2027-09-15" })]));
  assert.equal(blank.a.text, "Add an amount to Trip.");
  assert.deepEqual(goalsAnswer(compute(emptyPlan(), { today: T }), null), { tone: "", text: "", lead: "", more: "", short: 0 });
});

test("a goal waiting its turn or paid from savings is not short", () => {
  const d = compute(planOf([goal({ id: "a", name: "Trip", target: 8000, saved: 1200, targetDate: "2027-10-01" }), goal({ id: "b", name: "Bill", target: 3000, targetDate: "2027-01-15" })]), { today: T });
  const gb = { behind: [], need: 0, queued: [d.goals[0]], fromCash: [{ id: "b", amount: 3000 }], turn: "2027-01" };
  const a = goalsAnswer(d, gb, { money: (n) => money(n), startWords: "in January, once the emergency fund has one month in it" });
  assert.equal(a.lead, ""); assert.equal(a.short, 0);
  assert.equal(a.text, "Saving for Trip starts in January, once the emergency fund has one month in it. Bill is paid from savings when it is due.");
});

// ---- the page --------------------------------------------------------------------------------------------------------------
const FAMILY = () => planOf([
  goal({ id: "g-ef", name: "Emergency fund", priority: 1, target: 20000, targetDate: "2027-06-30", monthly: 400, fundedBy: ["a-sav"] }),
  goal({ id: "g-car", name: "Replace the car", target: 25000, saved: 3500, targetDate: "2029-03-01", monthly: 300, inflates: true }),
  goal({ id: "g-x", name: "Old account goal", target: 1000, fundedBy: ["gone"] }),
], { accounts: [{ id: "a-sav", name: "Rainy day savings", type: "savings", balance: 11500, ownerId: "", history: [] }] });

test("the page: the sentence first, no count tile and no 'Needed each month', a link to Goal prioritizer by its name", async () => {
  const pg = await renderPage(VIEW, FAMILY(), T);
  const text = pg.text().replace(/\s+/g, " ");
  const first = pg.root.querySelectorAll("p").find((x) => /goals-answer\b/.test(x.className));
  assert.ok(first, "the answer is drawn");
  assert.match(first.textContent, /^You are about \$[\d,]+ a month short of what 2 of your 3 goals need to be on time\.$/);
  assert.doesNotMatch(text, /Needed each month|none reached yet|\$0 Needed/);
  assert.equal(pg.root.querySelectorAll("div").filter((x) => /\bstat\b/.test(x.className) && !/stat-/.test(x.className)).length, 1, "one tile: Saved so far");
  assert.match(text, /Saved so far/);
  const link = pg.root.querySelectorAll("a").find((x) => x.getAttribute("href") === "#/goals/prioritizer");
  assert.equal(link.textContent, "See which goal to fund first on Goal prioritizer ›");
  assert.doesNotMatch(text, /takes Prioritizer/);
  assert.equal(pg.saved.length, 0, "drawing writes nothing");
});

test("the page: a row is two short lines; the pills sit on their own line; must have, the account, check account and the cost link stay", async () => {
  const pg = await renderPage(VIEW, FAMILY(), T);
  const rows = pg.root.querySelectorAll("li").filter((li) => li.getAttribute("role") === "button");
  const ef = rows.find((li) => li.textContent.includes("Emergency fund"));
  const title = ef.querySelectorAll("div").find((x) => x.className === "t");
  assert.equal(title.textContent, "Emergency fund", "the title holds the name alone");
  const pills = ef.querySelectorAll("span").filter((s) => /\bpill\b/.test(s.className)).map((s) => s.textContent);
  assert.deepEqual(pills, ["behind", "must have"]);
  const lines = ef.querySelectorAll("div").filter((x) => x.className === "d").map((x) => x.textContent);
  assert.match(lines[0], /^\$11,500 of \$20,000 by 6\/30\/2027$/);
  assert.match(lines[1], /^needs \$[\d,]+ a month; you put in \$400$/);
  assert.equal(lines[2], "in Rainy day savings");
  assert.ok(ef.querySelectorAll("a").some((a) => /^What it costs: Emergency fund ›$/.test(a.textContent)));
  assert.match(ef.textContent, /Edit ›/);
  const car = rows.find((li) => li.textContent.includes("Replace the car"));
  assert.ok(car.querySelectorAll("div").some((x) => x.className === "d" && /^about \$[\d,]+ by then with rising prices$/.test(x.textContent)));
  const old = rows.find((li) => li.textContent.includes("Old account goal"));
  assert.ok(old.querySelectorAll("span").some((s) => s.textContent === "check account"));
  assert.ok(old.querySelectorAll("div").some((x) => x.className === "d" && x.textContent === "add a date to see what it needs a month"));
  assert.doesNotMatch(old.textContent, /\$0 a month|needs \$0/);
});

test("the page: a row stays one tap from its form, and the empty plan stays as it was", async () => {
  const pg = await renderPage(VIEW, FAMILY(), T);
  const row = pg.root.querySelectorAll("li").find((li) => li.getAttribute("role") === "button");
  row.click?.();
  assert.ok(/Edit Emergency fund/.test(pg.text()), "one tap opens its form");
  assert.equal(pg.saved.length, 0);
  const empty = (await renderPage(VIEW, emptyPlan(), T)).text().replace(/\s+/g, " ");
  assert.match(empty, /What are you saving for\?/); assert.match(empty, /Add goal/);
  assert.doesNotMatch(empty, /short of|on track:/);
});
