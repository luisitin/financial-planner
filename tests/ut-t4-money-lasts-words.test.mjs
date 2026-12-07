// tests/ut-t4-money-lasts-words.test.mjs -- Will the money last?, the words after the usability review (track ut/t4): "More on this"
// names the page under each question (j75, S17); the health line says it "comes on top" of the figures (j3-28), proved first;
// a dip in the line says how low it goes (j3-05, lowPoint); the left-over row asks "Say where it goes" and says "Right now we
// count it as spent" (j3-08); a Social Security row at 70 with less left names the two yardsticks (j3-09). No figure moves:
// tests/uc-c1-invariance.test.mjs pins them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, buildInputs, healthAdded, healthOnceWords, lowPoint, roundShown } from "../modules/retirement/projection/compute.js";
import { settledAtChance } from "../modules/retirement/monte-carlo/compute.js";
import { compute as nbaCompute } from "../modules/overview/next-best-action/compute.js";
import { migrate } from "../core/schema/migrate.js";
import * as personas from "../qa/fixtures/setup-personas.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";

const T = "2026-11-26";
const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
const moneyR = (n) => money(roundShown(n));
const VIEW = new URL("../modules/retirement/projection/view.js", import.meta.url).href;
const household = (n) => migrate(personas.finishSetup(n, personas[n](T), T));
const both62 = () => { const p = household("patLee"); for (const x of p.household.people) if (x.role !== "dependent") x.retirementAge = 62; return p; };
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const busyIn = (r, sel) => r.root.all().some((e) => e.getAttribute?.("aria-busy") === "true" && sel.some((s) => e.closest?.(s)));
async function draw(plan) {
  const { renderPage, fullSelectors } = await import("../qa/fixtures/fake-dom.mjs");
  fullSelectors();
  const r = await renderPage(VIEW, plan, T, { route: { rest: [], query: {} }, computeOf: { "overview/next-best-action": nbaCompute } });
  for (let i = 0; i < 200 && busyIn(r, [".hero"]); i++) await sleep(50);
  return r;
}
async function settled(r) {
  for (let i = 0; i < 200; i++) {
    const h = r.root.querySelector(".pj-trybox h1");
    if ((!h || !/^Checking/.test(h.textContent)) && !busyIn(r, [".pj-trybox", ".pj-tries"])) return r;
    await sleep(50);
  }
  return r;
}
async function rested(r) {
  const lv = r.root.querySelector(".lv");
  lv.open = true; lv.__start?.();
  for (let i = 0; i < 200 && r.root.querySelector(".lv-rows")?.getAttribute("aria-busy"); i++) await sleep(50);
  return r;
}
const button = (root, text, within = null) => (within ?? root).all().find((e) => e.tagName === "BUTTON" && e.textContent === text);
const chipsOf = (root, id) => root.all().find((e) => e.dataset?.choice === id);

// ---- (2) health insurance comes on top: proved before it is said --------------------------------------------------------------
test("j3-28 proof: the bad-run figure is spending before health insurance (Pat and Lee at 62: a plan spending it still adds the health line)", () => {
  const p = both62();
  const d = compute(p, { today: T });
  assert.equal(healthAdded(d.health), true, "the plan adds health insurance");
  const c = settledAtChance(p, (q) => buildInputs(q, { today: T }).inputs ?? null);
  assert.ok(c.yearly > 0, "a bad-run figure");
  const q = structuredClone(p); q.retirement.spendingMonthly = c.yearly / 12;
  const b = buildInputs(q, { today: T });
  assert.equal(healthAdded(b.health), true, "spending the bad-run figure, the health line still goes on top");
  assert.ok(b.health.total > 0, "and it costs something");
  assert.ok(Math.abs(b.inputs.spending.yearly - c.yearly) < 1, "the figure is the spending, health insurance not inside it");
});

test("j3-28 healthOnceWords: 'comes on top', same rounding and branches", () => {
  assert.equal(healthOnceWords({ bridge: { monthlyLow: 474, monthlyHigh: 520 } }, money), "Health insurance comes on top: about $470 a month before 65.");
  assert.equal(healthOnceWords({ bridge: { parts: [{ monthlyLow: 210, monthlyHigh: 1440 }] } }, money), "Health insurance comes on top: up to about $1,440 a month before 65.");
  assert.equal(healthOnceWords({ medicare: { monthlyLow: 868, monthlyHigh: 900 } }, money), "Health insurance comes on top: Medicare, about $870 a month from 65.");
  assert.equal(healthOnceWords({ jobPlan: { monthly: 100 } }, money), "Health insurance comes on top of these figures.");
  assert.equal(healthOnceWords({ included: true, bridge: { monthlyLow: 400, monthlyHigh: 480 } }, money), "", "health already in the spending: nothing");
  assert.equal(healthOnceWords(null, money), "");
});

// ---- (3) the lowest point ------------------------------------------------------------------------------------------------------
const rowsOf = (vals, { from = 2030, retireAt = 2030 } = {}) => {
  const rows = vals.map((v, i) => ({ year: from + i, totalReal: v, retired: from + i >= retireAt }));
  const r = rows.find((x) => x.year === retireAt);
  return { rows, atRetirement: r ? { year: r.year, totalReal: r.totalReal } : null, atEnd: { year: rows.at(-1).year, totalReal: rows.at(-1).totalReal } };
};
test("j3-05 lowPoint: a dip says its year and figure; a fall, a rise, a run-out and no retirement say nothing", () => {
  assert.deepEqual(lowPoint(rowsOf([300, 500, 400, 350, 420, 600], { retireAt: 2031 })), { year: 2033, real: 350 }, "a dip");
  assert.equal(lowPoint(rowsOf([500, 450, 400, 300])), null, "only falls: the lowest is the last year");
  assert.equal(lowPoint(rowsOf([500, 550, 600, 700])), null, "only rises: the lowest is the retirement year");
  assert.equal(lowPoint(rowsOf([500, 200, 0, 0, 50])), null, "runs out: the headline says so");
  assert.equal(lowPoint({ ...rowsOf([500, 400, 600]), atRetirement: null }), null, "no retirement year");
  assert.equal(lowPoint(null), null);
});

test("j3-05 on the households: the family and Pat and Lee as planned have no dip; both at 62 dip after Pat stops", () => {
  assert.equal(lowPoint(compute(migrate(familyPlan(T)), { today: T })), null, "the family's line is lowest in its last year");
  assert.equal(lowPoint(compute(household("patLee"), { today: T })), null, "Pat and Lee as planned: lowest when work stops");
  const d = compute(both62(), { today: T }), low = lowPoint(d);
  assert.ok(low && low.year > d.atRetirement.year && low.year < d.atEnd.year && low.real < d.atRetirement.totalReal);
  assert.deepEqual([low.year, roundShown(low.real)], [2031, 460000]);
});

test("j3-05 the try's picture says how low it goes (Pat at 62, then 'Lee at 62 too'); the plan's own picture says nothing", async () => {
  const r = await draw(household("patLee"));
  assert.equal(r.root.querySelector(".pj-real-pic .pj-chart-cap").textContent, "Savings each year, in today's dollars");
  assert.equal(r.root.querySelector(".pj-real-pic [data-low]"), null);
  button(r.root, "62", chipsOf(r.root, "pj-stop")).click(); await settled(r);
  button(r.root, "Lee at 62 too").click(); await settled(r);
  const low = lowPoint(compute(both62(), { today: T }));
  const cap = r.root.querySelector(".pj-trypic .pj-chart-cap");
  assert.equal(cap.textContent, `Savings each year, in today's dollars Lowest: about ${moneyR(low.real)} in ${low.year}.`);
  assert.notEqual(cap.querySelector("[data-low]").getAttribute("aria-hidden"), "true", "said to a screen reader too");
  assert.match(r.root.querySelector(".pj-trypic svg").getAttribute("aria-label") ?? r.root.querySelector(".pj-trypic [role=img]")?.getAttribute("aria-label") ?? "", /; Lowest: about \$460,000 in 2031\.$/);
  assert.match(r.root.querySelector(".pj-trypic").textContent, /Health insurance comes on top: (up to )?about \$[\d,]+ a month before 65\./);
});

// ---- (4) and (5) the rows of "What this answer rests on" -----------------------------------------------------------------------
test("j3-08 the left-over row: 'Say where it goes' opens the same question; 'Right now we count it as spent'", async () => {
  const r = await rested(await draw(household("patLee")));
  const li = r.root.all().find((e) => e.getAttribute?.("data-lever") === "leftover");
  assert.ok(li, "the left-over row");
  assert.equal(button(r.root, "Answer", li), undefined);
  const say = button(r.root, "Say where it goes", li);
  assert.ok(say);
  assert.match(li.querySelector(".lv-eff").textContent, /Right now we count it as spent: lasts to the end/);
  assert.doesNotMatch(li.textContent, /As it is, counted as spent/);
  const saves = r.saved.length;
  say.click();
  assert.equal(say.getAttribute("aria-expanded"), "true", "it opens the question in place");
  assert.equal(r.saved.length, saves, "opening it saves nothing");
});

test("j3-09 Pat's Social Security row at 70 with less left names the two yardsticks", async () => {
  const r = await rested(await draw(household("patLee")));
  const rows = r.root.all().filter((e) => /^ss:/.test(e.getAttribute?.("data-lever") ?? ""));
  const pat = rows.find((e) => /Claimed at 70: lasts to the end, with about \$[\d,]+ less left at 97/.test(e.textContent));
  assert.ok(pat, "Pat's row says less is left at 97");
  assert.equal(pat.querySelector("[data-yardsticks]").textContent, "Waiting to 70 gives bigger checks for life, but savings pay more until then. When to start Social Security counts the checks over your lives, which can favour 70.");
  for (const e of rows.filter((x) => x !== pat)) if (!/ less left at /.test(e.textContent)) assert.equal(e.querySelector("[data-yardsticks]"), null);
});
