// tests/ul-l3-sensitivity.test.mjs -- What matters most, usability review 2026-11-26 (p12-09, p12-16, p12-08): the big figure
// is named as Will the money last? names it ("if markets do as well as average, the most it can pay"), the planned figure beside
// it is the person's own and the most is a limit, never a target (a warning when it is below the plan); the headline names a tie;
// the bars carry no good-or-bad colour; a plan that cannot answer shows the retirement pages' checklist and one verb button.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, spendFit, tiedWith, MOVES } from "../modules/scenarios/sensitivity/compute.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { emptyPlan } from "../core/schema/migrate.js";
import { renderPage } from "../qa/fixtures/fake-dom.mjs";

const T = "2026-11-11";
const VIEW = new URL("../modules/scenarios/sensitivity/view.js", import.meta.url);
const live = (tweak = (d) => d) => ({ "scenarios/sensitivity": (plan, params) => tweak(compute(plan, params)) });
const heroOf = (r) => r.root.querySelectorAll("section").find((x) => x.classList.contains("hero"));

test("spendFit: above, equal (to the nearest $10, as shown) and below; null without a figure", () => {
  assert.equal(spendFit({ affordableMonthly: 6220, spendingMonthly: 2550 }), "above");
  assert.equal(spendFit({ affordableMonthly: 2552, spendingMonthly: 2549 }), "equal");
  assert.equal(spendFit({ affordableMonthly: 2100, spendingMonthly: 2780 }), "below");
  assert.equal(spendFit({ affordableMonthly: null, spendingMonthly: 2780 }), null);
  assert.equal(spendFit(null), null);
});

test("tiedWith: the next row that moves the measure as far as the biggest (within MOVES), else null", () => {
  const r = (id, lo, hi) => ({ id, low: { affordableMonthly: lo }, high: { affordableMonthly: hi }, moves: { spend: true } });
  const a = r("a", 5000, 6000), b = r("b", 5100, 6098), c = r("c", 5500, 6000);
  assert.equal(tiedWith([a, b, c], a, "spend"), b);
  assert.equal(tiedWith([a, c], a, "spend"), null);
  assert.equal(tiedWith([a, { ...b, moves: { spend: false } }], a, "spend"), null);
  assert.equal(tiedWith([a, b], null, "spend"), null);
  assert.equal(MOVES.spend, 5);
  // compute carries it: on the family's plan nothing ties with the biggest
  const d = compute(familyPlan(T), { today: T });
  assert.ok("tied" in d);
  assert.equal(d.tied, tiedWith(d.rows, d.biggest, d.measure, d.runoutCap));
});

test("the figure says what it is: the most it can pay and still last, the person's own plan beside it, a limit not a target", async () => {
  const d = compute(familyPlan(T), { today: T });
  assert.equal(spendFit(d.base), "above");
  const r = await renderPage(VIEW, familyPlan(T), T, { computeRemote: live() });
  const hero = heroOf(r).textContent;
  assert.match(hero, /If markets do as well as average, the most it can pay and still last is about \$[\d,]+ a month\. That is a limit, not a target; you plan \$[\d,]+\./);
  assert.doesNotMatch(r.text(), /against the \$[\d,]+ it plans/);
  assert.equal(heroOf(r).querySelectorAll(".notice").length, 0);
  assert.deepEqual(r.saved, []);
});

test("equal: just what you plan to spend; below: said as a warning, with when the money runs out", async () => {
  const eq = await renderPage(VIEW, familyPlan(T), T, { computeRemote: live((d) => ({ ...d, base: { ...d.base, spendingMonthly: d.base.affordableMonthly } })) });
  assert.match(heroOf(eq).textContent, /the most it can pay and still last is about \$[\d,]+ a month, just what you plan to spend: nothing to spare\./);
  const lo = await renderPage(VIEW, familyPlan(T), T, { computeRemote: live((d) => ({ ...d, base: { ...d.base, spendingMonthly: d.base.affordableMonthly + 700, success: false, failYear: 2051, runsOutAge: 84 } })) });
  const warn = heroOf(lo).querySelectorAll(".notice").find((n) => n.classList.contains("warn"));
  assert.ok(warn, "below the plan is a warning");
  assert.match(warn.textContent, /the most it can pay and still last is about \$[\d,]+ a month, less than the \$[\d,]+ you plan to spend, so the money runs out in 2051 \(age 84\)\./);
  assert.deepEqual(eq.saved, []); assert.deepEqual(lo.saved, []);
});

test("the headline names what moves it most, both on a tie, and says so when nothing does", async () => {
  const one = await renderPage(VIEW, familyPlan(T), T, { computeRemote: live() });
  const d = compute(familyPlan(T), { today: T });
  assert.equal(heroOf(one).querySelector("h1").textContent, `${d.biggest.label} moves your plan the most`);
  const second = d.rows.find((x) => x !== d.biggest && x.id === "claim");
  const tie = await renderPage(VIEW, familyPlan(T), T, { computeRemote: live((x) => ({ ...x, tied: second })) });
  assert.equal(heroOf(tie).querySelector("h1").textContent, `${d.biggest.label} and when Social Security starts move your plan the most`);
  const none = await renderPage(VIEW, familyPlan(T), T, { computeRemote: live((x) => ({ ...x, biggest: null, tied: null })) });
  assert.equal(heroOf(none).querySelector("h1").textContent, "None of these numbers changes the answer");
});

test("bars: a neutral shade and the accent, never amber or green; 'less' and 'more' with the figures at the ends; a one-sided bar reads", async () => {
  const r = await renderPage(VIEW, familyPlan(T), T, { computeRemote: live() });
  const svgs = r.root.querySelectorAll("svg");
  assert.ok(svgs.length >= 3);
  const fills = svgs.flatMap((s) => s.querySelectorAll("rect").map((x) => x.getAttribute("fill")));
  assert.ok(fills.every((f) => !/--(warn|ok|bad)\b/.test(f)), fills.join(" "));
  assert.ok(fills.includes("var(--accent)") && fills.includes("var(--muted)"));
  for (const s of svgs) {
    const t = s.querySelectorAll("text").map((x) => x.textContent);
    assert.match(t[0], /^less · .+: \$[\d,]+$/); assert.match(t[1], /^more · .+: \$[\d,]+$/);
  }
  // the trust-fund row only cuts: its "more" end is the plan as it is, "in full"
  const cut = r.root.querySelectorAll(".sn-row").find((x) => /Social Security paid in full/.test(x.textContent));
  if (cut) assert.match(cut.querySelectorAll("text")[1].textContent, /^more · in full: \$[\d,]+$/);
});

test("a plan that cannot answer: one block, a checklist and one verb button; the page saves nothing", async () => {
  const r = await renderPage(VIEW, emptyPlan(), T, { computeRemote: live() });
  const hero = heroOf(r);
  const filled = hero.querySelectorAll("a").filter((a) => a.classList.contains("btn") && !a.classList.contains("secondary"));
  assert.deepEqual(filled.map((a) => [a.textContent, a.getAttribute("href")]), [["Add the people in your home ›", "#/household/people"]]);
  assert.ok(hero.querySelector(".needs-block") && hero.querySelectorAll("ol").some((o) => o.classList.contains("steps")));
  assert.doesNotMatch(hero.textContent, /Will the money last\?/);
  assert.deepEqual(r.saved, []);
});

test("the words-back helper takes out only `tied`, only from What matters most", async () => {
  const { l3Back } = await import("./ul-l3-words-back.mjs");
  assert.deepEqual(l3Back("scenarios/sensitivity", { ready: true, tied: null, biggest: 1 }), { ready: true, biggest: 1 });
  assert.deepEqual(l3Back("scenarios/goal-seek", { tied: null }), { tied: null });
  assert.equal(l3Back("scenarios/sensitivity", null), null);
});
