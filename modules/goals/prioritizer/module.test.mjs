import { test } from "node:test";
import assert from "node:assert/strict";
import { compute } from "./compute.js";
import { compute as computeGoals } from "../goals/compute.js";
import { familyPlan } from "../../../qa/fixtures/family-plan.mjs";
import { emptyPlan } from "../../../core/schema/migrate.js";

const TODAY = "2026-10-30";
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const withAvailable = (n) => { const p = familyPlan(TODAY); p.whatIfs = { prioritizer: { available: n } }; return p; };

test("no goals: nothing to share", () => {
  assert.equal(compute(emptyPlan(), { today: TODAY }).count, 0);
});

test("the family: must-haves first, then by date; everyone on time with money to spare", () => {
  const d = compute(familyPlan(TODAY), { today: TODAY });
  assert.deepEqual(d.rows.map((r) => r.name), ["Emergency fund", "Replace Bo's car", "Cy's college", "Japan trip"]);
  const needs = Object.fromEntries(computeGoals(familyPlan(TODAY), { today: TODAY }).goals.map((g) => [g.id, g.neededMonthly]));
  for (const r of d.rows) { near(r.needed, needs[r.id]); near(r.allocated, r.needed); assert.equal(r.onTime, true); assert.equal(r.slipMonths, 0); }
  near(d.leftover, d.available - d.neededTotal); assert.equal(d.short, 0); assert.equal(d.override, null);
});

test("too little: the order decides who waits, and how long", () => {
  const d = compute(withAvailable(1500), { today: TODAY });
  const [ef, car, col, trip] = d.rows;
  near(ef.allocated, ef.needed); assert.equal(ef.onTime, true);
  near(car.allocated, 1500 - ef.needed); assert.equal(car.onTime, false); assert.ok(car.slipMonths > 0);
  assert.equal(col.allocated, 0); assert.equal(trip.allocated, 0);
  near(d.short, d.neededTotal - 1500); assert.equal(d.override, 1500); assert.equal(d.leftover, 0);
});

test("an undated goal gets what is left, up to a year's worth", () => {
  const p = withAvailable(10000); p.goals.push({ id: "g-x", name: "New sofa", target: 2400, targetDate: "", priority: 3, saved: 0, fundedBy: [], monthly: 0, rate: null, inflates: false });
  const d = compute(p, { today: TODAY });
  const sofa = d.rows.find((r) => r.id === "g-x");
  assert.equal(sofa.noDate, true); near(sofa.allocated, 200); assert.equal(sofa.onTime, null);
});

test("round 8 item 18: a goal whose date has passed is due now: listed apart, never shared a month's money", async () => {
  const { emptyPlan } = await import("../../../core/schema/migrate.js");
  const p = emptyPlan();
  p.goals = [{ id: "old", name: "Child 2's college", target: 103000, targetDate: "2023-08-15", saved: 0, monthly: 0, inflates: true },
    { id: "car", name: "Car", target: 12000, targetDate: "2028-11-06", saved: 0, monthly: 0, inflates: false }];
  p.whatIfs = { prioritizer: { available: 1000 } };
  const d = compute(p, { today: "2026-11-06" });
  assert.deepEqual(d.rows.map((r) => r.id), ["car"]);
  assert.deepEqual(d.pastDue.map((x) => [x.id, x.dueNow]), [["old", 103000]]);
  assert.ok(d.rows[0].allocated > 0);
});

// Round 8 batch 2 review (UX 4): "mark it done" was said where no button does it
test("round 8 review UX 4: a goal whose date has passed says what Goals can do, not 'mark it done'", async () => {
  const { emptyPlan } = await import("../../../core/schema/migrate.js");
  const { render } = await import("./view.js");
  const fmt = await import("../../../core/format.js");
  const p = emptyPlan();
  p.goals = [{ id: "old", name: "Boat", target: 8000, targetDate: "2026-06-01", saved: 0, monthly: 0, inflates: false },
    { id: "car", name: "Car", target: 12000, targetDate: "2028-11-06", saved: 0, monthly: 0, inflates: false }];
  p.whatIfs = { prioritizer: { available: 1000 } };
  const node = (tag, kids = [], extra = {}) => { const x = { tag, kids: [], style: {}, ...extra, append(...k) { for (const c of k.flat(Infinity)) if (c !== null && c !== undefined && c !== false) x.kids.push(c); }, remove() {}, get textContent() { return x.kids.map((c) => (typeof c === "object" ? c.textContent : String(c))).join(" "); } }; x.append(...kids); return x; };
  const isAttrs = (a) => a && typeof a === "object" && !Array.isArray(a) && !("kids" in a);
  const ui = { h: (tag, a, ...k) => node(tag, isAttrs(a) ? k : [a, ...k]), card: (t, ...k) => node("card", [t, ...k]), button: (l, fn) => node("button", [l], { onClick: fn }), notice: (lv, t) => node("notice", [t]), row: (...k) => node("row", k), stat: (l, v, s) => node("stat", [l, v, s]), form: () => node("form"), uid: () => "x" };
  const root = node("root");
  render(root, { ui, fmt: { ...fmt, today: () => "2026-11-06" }, plan: p, store: { update() {} }, computeOf: () => null });
  const text = root.textContent.replace(/\s+/g, " ");
  assert.match(text, /Boat: its date has passed, with \$8,000 still to go\. Set a new date for it on Goals, or lower its amount if less is needed\./);
  assert.doesNotMatch(text, /mark it done/);
});

test("S11: after a save only the saved part changes: How much for goals opens with its green line naming the answer", async () => {
  const { FakeElement, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const ui = await import("../../../core/ui/dom.js");
  const fmt = await import("../../../core/format.js");
  const { migrate } = await import("../../../core/schema/migrate.js");
  const { render, answerOf } = await import("./view.js");
  const P = { plan: migrate(familyPlan(TODAY)) };
  P.draw = () => { P.root = new FakeElement("main"); render(P.root, { ui, fmt: { ...fmt, today: () => TODAY }, plan: P.plan, route: { rest: [] },
    store: { get: () => P.plan, update: (fn) => { const d = structuredClone(P.plan); fn(d); P.plan = d; } }, redraw: P.draw }); };
  P.draw();
  const parts = () => P.root.all().filter((e) => e.tagName === "DETAILS" && e.dataset.part).map((e) => [e.dataset.part, e.hasAttribute("open")]);
  // (uf-f3 fix P11: how the amounts are chosen is its own quiet row, How this is worked out)
  assert.deepEqual(parts(), [["amount", false], ["how", false]]);
  const form = P.root.all().find((e) => e.tagName === "FORM" && e.querySelector('[name="available"]'));
  form.querySelector('[name="available"]').value = "1000"; form.dispatch("submit");
  P.draw();
  assert.equal(P.plan.whatIfs.prioritizer.available, 1000);
  assert.deepEqual(parts(), [["amount", true], ["how", false]]);
  const d = compute(P.plan, { today: TODAY });
  assert.match(textOf(P.root.all().find((e) => e.tagName === "DETAILS")), new RegExp(`Saved\\. ${answerOf(d).title}\\.`));
  P.draw();
  assert.deepEqual(parts(), [["amount", false], ["how", false]], "the next draw: shut, as the page draws it");
});

// ---- uy/y1: "Use these amounts" sets whole dollars rounded up (p5-goals-on-track-contradiction) ----------------------------
import { monthlyToSet } from "./compute.js";
import { answerOf } from "./view.js";
import { goalsBehind } from "../../overview/alerts/compute.js";
import { compute as computeNext } from "../../overview/next-best-action/compute.js";
import { migrate } from "../../../core/schema/migrate.js";
test("monthlyToSet: whole dollars, rounded up; nothing for nothing", () => {
  assert.equal(monthlyToSet(866.27), 867);
  assert.equal(monthlyToSet(589.06), 590);
  assert.equal(monthlyToSet(400), 400);
  assert.equal(monthlyToSet(400.0000001), 400, "a float a hair over a whole dollar stays on it");
  assert.equal(monthlyToSet(0), 0); assert.equal(monthlyToSet(-5), 0); assert.equal(monthlyToSet(NaN), 0);
});
test("the family at 2026-12-07: the amounts set make every goal on track, nothing behind, and the answer says so", () => {
  const T = "2026-12-07";
  const p = migrate(familyPlan(T));
  for (const r of compute(p, { today: T }).rows) p.goals.find((g) => g.id === r.id).monthly = monthlyToSet(r.allocated);
  const g = computeGoals(p, { today: T });
  assert.deepEqual(g.goals.map((x) => x.status), ["on track", "on track", "on track", "on track"]);
  assert.deepEqual(goalsBehind(g, { nba: computeNext(p, { today: T }), today: T }).behind, []);
  assert.equal(answerOf(compute(p, { today: T })).title, "Your goals are on track");
});
