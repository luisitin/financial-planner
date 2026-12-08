// tests/vb-b2-stress-sense-export.test.mjs -- usability review 2026-11-26, batch vb track b2 (j3-19, j3-20, p12-06, p12-07,
// p12-15, p12-18, j8-save-copy; kits j55, j60, j68, j73, j96): Stress tests names its closest call in the hero (the page's own
// Spending room), says the no-shock figure is the average-markets one, has one filled button, opens a shock with the dip and ends
// with "More on this"; What matters most keeps its headline and limit sentence, opens the bars card with the row's own sentence
// (its figure named), has one filled button, one "how" fold and "More on this"; Export says "Save a copy" and puts the whole plan
// first.
import { test } from "node:test";
import assert from "node:assert/strict";
import { measurePage, HOUSEHOLDS } from "../qa/first-view-lib.mjs";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as Personas from "../qa/fixtures/setup-personas.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { compute as stressCompute, closestCall } from "../modules/scenarios/stress-tests/compute.js";
import { compute as senseCompute, heroLine } from "../modules/scenarios/sensitivity/compute.js";

const T = "2026-11-13";
const STRESS = new URL("../modules/scenarios/stress-tests/view.js", import.meta.url);
const SENSE = new URL("../modules/scenarios/sensitivity/view.js", import.meta.url);
const EXPORT = new URL("../modules/reports/export/view.js", import.meta.url);
const patLee = () => Personas.finishSetup("patLee", Personas.patLee(T), T);
const remote = (key, fn) => ({ [key]: (plan, params) => fn(plan, params) });
const stressPage = (plan) => renderPage(STRESS, plan, T, { computeRemote: remote("scenarios/stress-tests", stressCompute), route: { group: "scenarios", id: "stress-tests", rest: [], query: {} } });
const sensePage = (plan, tweak = (d) => d) => renderPage(SENSE, plan, T, { computeRemote: remote("scenarios/sensitivity", (p, o) => tweak(senseCompute(p, o))), route: { group: "scenarios", id: "sensitivity", rest: [], query: {} } });
const heroOf = (root) => root.all().find((e) => e.tagName === "SECTION" && e.classList.contains("hero"));
const shut = (n) => { for (let a = n.parentNode; a; a = a.parentNode) if (a.tagName === "DETAILS" && !a.hasAttribute("open")) return true; return false; };
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && !/secondary|chip|danger/.test(e.className) && !shut(e));
const linkRows = (root) => root.all().filter((e) => e.dataset?.links !== undefined).flatMap((c) => c.all().filter((a) => a.tagName === "A").map((a) => ({ href: a.getAttribute("href"), ask: textOf(a.all().find((x) => x.className === "t")), says: textOf(a.all().find((x) => x.className === "d")) })));

// ---------------------------------------------------------------- closestCall
test("closestCall: the passing shock with the least Spending room; null when none passes; ties go to the first", () => {
  const pat = closestCall(stressCompute(patLee(), { today: T }).scenarios);
  assert.equal(pat.title, "If Lee died this year");
  assert.equal(Math.round(pat.roomMonthly), 2686);
  const rc = closestCall(stressCompute(retiredCouplePlan(T), { today: T }).scenarios);
  assert.equal(rc.title, "If Sam died this year");
  assert.equal(Math.round(rc.roomMonthly), 1935);
  assert.equal(closestCall([{ success: false, roomMonthly: -50 }]), null);
  assert.equal(closestCall([]), null);
  assert.equal(closestCall(undefined), null);
  const a = { id: "a", success: true, roomMonthly: 100 }, b = { id: "b", success: true, roomMonthly: 100 };
  assert.equal(closestCall([{ id: "x", success: true, roomMonthly: 900 }, a, b, { success: false, roomMonthly: -5 }]), a);
});

// ---------------------------------------------------------------- Stress tests
test("Stress tests, all pass: the hero names the closest call, the average-markets figure, and one filled button to What matters most", async () => {
  const r = await stressPage(patLee());
  const hero = textOf(heroOf(r.root));
  assert.match(hero, /Your plan survives all 12 shocks/);
  assert.match(hero, /The closest call is “If Lee died this year”: the money still lasts, with about \$2,690 a month to spare\./);
  assert.match(hero, /Without any shock, if markets do as well as average, the money lasts to 2062 with about \$1,128,000 left \(today's dollars\)\./);
  assert.doesNotMatch(hero, /Worked out on/);
  const f = filled(r.root);
  assert.equal(f.length, 1);
  assert.equal(f[0].getAttribute("href"), "#/scenarios/sensitivity");
  assert.equal(textOf(f[0]), "What matters most? ›");
  const rc = await stressPage(retiredCouplePlan(T));
  // the room as the shock's own Spending room shows it: 1,934.69 to the nearest $10
  assert.match(textOf(heroOf(rc.root)), /The closest call is “If Sam died this year”: the money still lasts, with about \$1,930 a month to spare\./);
  assert.deepEqual(r.saved, []); assert.deepEqual(rc.saved, []);
});

test("Stress tests, some fail: the failures list as before, and the one filled button asks what it would take", async () => {
  const r = await stressPage(familyPlan(T));
  const hero = heroOf(r.root);
  assert.match(textOf(hero), /Your plan survives 9 of 12 shocks/);
  assert.match(textOf(hero), /The money runs out in 3 of them, marked below/);
  assert.doesNotMatch(textOf(hero), /closest call/);
  assert.ok(hero.querySelector(".records"), "the failures list stands");
  assert.ok(hero.querySelector(".progress"), "the progress bar stands");
  const f = filled(r.root);
  assert.equal(f.length, 1);
  assert.equal(f[0].getAttribute("href"), "#/scenarios/goal-seek");
  assert.equal(textOf(f[0]), "What would it take? ›");
});

test("Stress tests: an opened shock leads with the dip; what is left comes last; a failing one keeps Runs out first", async () => {
  const r = await stressPage(patLee());
  const folds = r.root.all().filter((e) => e.tagName === "DETAILS" && e.classList.contains("fold") && !e.classList.contains("fold-card"));
  assert.ok(folds.every((d) => !d.hasAttribute("open")), "each shock shut by default");
  const crash = folds.find((d) => /A crash like 2008/.test(textOf(d.querySelector("summary"))));
  const labels = crash.all().filter((e) => e.classList?.contains("stat-label")).map(textOf);
  assert.deepEqual(labels, ["At worst", "Spending room", "Left at the end"]);
  const body = textOf(crash);
  assert.match(body, /\d+% lower/);
  assert.match(body, /than your plan's path, in \d{4}/);
  assert.doesNotMatch(body, /% below/);
  const fam = await stressPage(familyPlan(T));
  const bad = fam.root.all().filter((e) => e.tagName === "DETAILS").find((d) => /Runs out at/.test(textOf(d.querySelector("summary") ?? d)));
  assert.equal(textOf(bad.all().find((e) => e.classList?.contains("stat-label"))), "Runs out");
});

test("Stress tests: the Markets line is short, and the page ends with More on this", async () => {
  const r = await stressPage(patLee());
  assert.match(r.text(), /A crash hurts most early in retirement:/);
  assert.deepEqual(linkRows(r.root), [{ href: "#/retirement/monte-carlo", ask: "What is the chance the money lasts?", says: "Chance the money lasts" }]);
});

// ---------------------------------------------------------------- What matters most
test("heroLine's fourth argument names the figure on the first side; the default keeps every caller's words", () => {
  const d = senseCompute(familyPlan(T), { today: T });
  assert.equal(heroLine(d.biggest, d.base, "USD"), d.headline);
  assert.equal(d.headline, "Inflation: 2.0% instead of 3.0% raises it by $1,980 a month; 4.0% cuts it by $1,310.");
  assert.equal(heroLine(d.biggest, d.base, "USD", { it: "the most it can pay" }), "Inflation: 2.0% instead of 3.0% raises the most it can pay by $1,980 a month; 4.0% cuts it by $1,310.");
  const p = senseCompute(patLee(), { today: T });
  assert.equal(heroLine(p.biggest, p.base, "USD", { it: "the most it can pay" }), "When Social Security starts: at 62 instead of at 67 cuts the most it can pay by $1,010 a month; at 70 raises it by $320.");
  assert.equal(heroLine(null, p.base, "USD", { it: "x" }), null);
});

test("What matters most: the hero keeps the headline and limit sentence, without the row's sentence; the bars card opens with it", async () => {
  const r = await sensePage(familyPlan(T));
  const hero = heroOf(r.root);
  assert.match(textOf(hero), /^Inflation moves your plan the most/);
  assert.match(textOf(hero), /If markets do as well as average, the most it can pay and still last is about \$8,430 a month\. That is a limit, not a target; you plan \$7,000\./);
  assert.doesNotMatch(textOf(hero), /raises/);
  const bars = r.root.all().find((e) => e.tagName === "SECTION" && /^Which numbers matter most/.test(textOf(e)));
  assert.equal(textOf(bars.querySelector("p")), "Inflation: 2.0% instead of 3.0% raises the most it can pay by $1,980 a month; 4.0% cuts it by $1,310.");
  const f = filled(r.root);
  assert.equal(f.length, 1);
  assert.equal(f[0].getAttribute("href"), "#/scenarios/goal-seek");
  assert.equal(textOf(f[0]), "How far each change could go ›");
  assert.ok(hero.all().includes(f[0]), "the filled button is in the hero");
  const how = r.root.all().filter((e) => e.tagName === "DETAILS" && e.classList.contains("fold-card"));
  assert.equal(how.length, 1);
  assert.match(textOf(how[0].querySelector("summary")), /How to read this and how it is worked out/);
  const last = how[0].all().filter((e) => e.tagName === "A").pop();
  assert.equal(textOf(last), "Check the figures we use ›");
  assert.deepEqual(linkRows(r.root), [{ href: "#/scenarios/stress-tests", ask: "Would my plan survive a crash?", says: "Stress tests" }]);
  assert.deepEqual(r.saved, []);
});

test("What matters most, nothing saved: the usual saving's line stands under the hero, in sight, marked worth money", async () => {
  const usual = "With the usual saving for pay like yours, the plan could pay about $1,000 a month.";
  const r = await sensePage(familyPlan(T), () => ({ ready: true, noSavings: true, nothingSaved: true, usualLine: { text: usual, affordableMonthly: 1000 } }));
  const hero = heroOf(r.root);
  assert.doesNotMatch(textOf(hero), /usual saving/);
  assert.equal(filled(r.root).map(textOf).join(), "Add what you own ›");
  const line = r.root.all().find((e) => e.dataset?.worth !== undefined);
  assert.equal(textOf(line), usual);
  assert.ok(!shut(line));
});

// ---------------------------------------------------------------- the first views (every household)
test("first views: the first card at most 40 words, one filled button (or Export's logged reason) on every household", async () => {
  for (const key of ["scenarios/stress-tests", "scenarios/sensitivity", "reports/export"]) {
    const r = await measurePage(key, { kind: key === "reports/export" ? "report" : "answer" });
    for (const who of HOUSEHOLDS) {
      const fc = r.hero?.[who];
      if (fc) assert.ok(fc.words <= 40, `${key} ${who}: the first card says ${fc.words} words`);
    }
    assert.deepEqual(r.checks.filter((c) => ["S17", "S18", "S19"].includes(c.id)), [], `${key}: ${JSON.stringify(r.checks)}`);
    if (key !== "reports/export") for (const who of HOUSEHOLDS) assert.equal(r.households[who].filled, 1, `${key} ${who}`);
  }
});

// ---------------------------------------------------------------- Export
test("Export with lists: 'Save a copy' in the hero, marked for its outlined downloads, and the whole plan second", async () => {
  const r = await renderPage(EXPORT, familyPlan(T), T, { route: { group: "reports", id: "export", rest: [], query: {} } });
  const hero = heroOf(r.root);
  assert.match(textOf(hero.querySelector("h1")), /^Save a copy: your whole plan and \d+ lists$/);
  assert.equal(textOf(hero.querySelector("p")), "Made on this device; nothing is sent anywhere. A spreadsheet opens the lists (CSV files).");
  assert.equal(hero.dataset.noFilled, "downloads");
  assert.equal(filled(r.root).length, 0);
  const cards = r.root.all().filter((e) => e.tagName === "SECTION" && e.classList.contains("card"));
  assert.ok(cards[0] === hero);
  assert.equal(textOf(cards[1].querySelector("h2")), "A copy of the whole plan");
  assert.match(textOf(cards[1]), /Everything in one JSON file: what Settings saves as a backup, and what Settings can load back in\./);
  assert.match(textOf(cards[1]), /Download the plan \(JSON\)/);
  assert.match(r.text(), /to check the numbers your own way, share them with an advisor, or keep a copy/);
  assert.deepEqual(r.saved, []);
});
