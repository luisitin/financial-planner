import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, answerOf, DEFAULTS, SMALL_NEED } from "./compute.js";
import { compute as computeCashFlow } from "../cash-flow/compute.js";
import { familyPlan } from "../../../qa/fixtures/family-plan.mjs";
import { emptyPlan } from "../../../core/schema/migrate.js";

const TODAY = "2026-10-30";
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("not ready without the plan", () => {
  const d = compute(emptyPlan(), { today: TODAY });
  assert.equal(d.ready, false); assert.equal(d.cashYears, DEFAULTS.cashYears);
});

test("the family: cash for two years of withdrawals, bonds for eight (discounted), stocks the rest", () => {
  const p = familyPlan(TODAY);
  const d = compute(p, { today: TODAY });
  const cf = computeCashFlow(p, { today: TODAY, real: true });
  const ret = cf.rows.filter((r) => r.retired);
  const draw = (r) => Math.max(0, r.out.spending + r.out.taxes - r.in.income);
  assert.equal(d.retireYear, 2055);
  near(d.savings, cf.rows.find((r) => r.year === 2054).end.total);
  near(d.buckets[0].amount, draw(ret[0]) + draw(ret[1]));
  let bonds = 0; for (let i = 2; i < 10; i++) bonds += draw(ret[i]) / Math.pow(1 + d.bondRealRate, i);
  near(d.buckets[1].amount, bonds);
  near(d.buckets[2].amount, d.savings - d.buckets[0].amount - d.buckets[1].amount);
  near(d.buckets.reduce((s, b) => s + b.share, 0), 1);
  near(d.impliedStocks, d.buckets[2].share); assert.equal(d.planStocks, 0.5);
  assert.deepEqual([d.buckets[1].from, d.buckets[1].to, d.buckets[2].from], [2057, 2064, 2065]);
});

test("more years in the safe buckets leave less in stocks; too many is flagged", () => {
  const p = familyPlan(TODAY); p.retirement.buckets = { cashYears: 3, bondYears: 15 };
  const d = compute(p, { today: TODAY });
  assert.ok(d.impliedStocks < compute(familyPlan(TODAY), { today: TODAY }).impliedStocks);
  p.retirement.spendingMonthly = 30000; p.retirement.buckets = { cashYears: 5, bondYears: 20 };
  const big = compute(p, { today: TODAY });
  assert.equal(big.short, true); assert.equal(big.buckets[2].amount, 0); assert.match(big.warnings[0], /would not fill/);
});

test("answerOf: the window, the years that need nothing, cash + bonds as the need, and which sentence (p7-buckets-zeros)", () => {
  const d = compute(familyPlan(TODAY), { today: TODAY });
  const a = answerOf(d);
  assert.equal(a.kind, "buckets"); assert.equal(a.years, 10); assert.deepEqual([a.from, a.to], [2055, 2064]); assert.equal(a.zeroYears, 0);
  near(a.need, d.buckets[0].amount + d.buckets[1].amount);
  near(a.drawn, d.draws.slice(0, 10).reduce((t, x) => t + x.draw, 0));
  // income above spending from the start: every withdrawal is 0, so nothing goes in cash or bonds
  const p = familyPlan(TODAY); p.retirement.spendingMonthly = 100;
  const none = answerOf(compute(p, { today: TODAY }));
  assert.equal(none.kind, "nothing"); assert.equal(none.zeroYears, none.years); assert.ok(none.need < SMALL_NEED);
  const big = familyPlan(TODAY); big.retirement.spendingMonthly = 30000; big.retirement.buckets = { cashYears: 5, bondYears: 20 };
  assert.equal(answerOf(compute(big, { today: TODAY })).kind, "short");
});

test("S11: after a save only the saved part changes: the two years are written, nothing else, and How this is worked out stays shut", async () => {
  const { FakeElement, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const ui = await import("../../../core/ui/dom.js");
  const fmt = await import("../../../core/format.js");
  const { migrate } = await import("../../../core/schema/migrate.js");
  const { render } = await import("./view.js");
  let p = migrate(familyPlan(TODAY));
  const first = structuredClone(p);
  let root, writes = 0;
  const draw = () => { root = new FakeElement("main"); render(root, { ui, fmt: { ...fmt, today: () => TODAY }, plan: p, route: { rest: [], query: {} }, computeOf: () => null,
    store: { get: () => p, update: (fn) => { writes++; const d = structuredClone(p); fn(d); p = d; draw(); } } }); };
  draw();
  const parts = () => root.all().filter((e) => e.tagName === "DETAILS" && e.dataset?.part);
  assert.deepEqual(parts().map((e) => [e.dataset.part, e.hasAttribute("open")]), [["years", false], ["how", false]], "both start shut");
  // opening a part writes nothing
  const how = parts()[1]; how.setAttribute("open", ""); how.open = true; how.dispatch("toggle");
  assert.equal(writes, 0, "opening How this is worked out writes nothing");
  const form = parts()[0].all().find((e) => e.tagName === "FORM");
  form.querySelector('[name="cashYears"]').value = "3"; form.querySelector('[name="bondYears"]').value = "6";
  form.dispatch("submit");
  assert.equal(writes, 1);
  const { retirement: r1, ...rest1 } = p, { retirement: r0, ...rest0 } = first;
  assert.deepEqual(rest1, rest0, "nothing else in the plan moved");
  assert.deepEqual(r1, { ...r0, buckets: { cashYears: 3, bondYears: 6 } });
  assert.match(textOf(root), /Saved\./);
  assert.equal(parts().find((e) => e.dataset.part === "how").hasAttribute("open"), false, "How this is worked out stays shut");
  assert.match(textOf(parts()[0].querySelector(".fold-status")), /^2 set by you/);
});
