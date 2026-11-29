// tests/ud-d3-overview.test.mjs -- usability batch ud, track d3 (2026-11-26): Overview's other pages lead with the answer and
// one action. The behaviour each item changed, and the proof that no figure moved.
import { test } from "node:test";
import assert from "node:assert/strict";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";

const T = "2026-11-26";

// ---------------------------------------------------------------- p1-12: the check-in saves today's totals itself
test("p1-12: saveTotals writes what Net worth's own button writes, and Undo puts the plan back exactly", async () => {
  const { saveTotals, totalsBefore, putTotalsBack, totalsNow } = await import("../modules/overview/monthly-review/compute.js");
  const { compute: nwOf } = await import("../modules/balance/net-worth/compute.js");
  const { snapshotOf, keepSnapshot } = await import("../modules/balance/net-worth/path.js");
  const plan = familyPlan(T), start = JSON.stringify(plan);
  // what modules/balance/net-worth/view.js does on "Save today's totals"
  const byNetWorth = structuredClone(plan), d = nwOf(byNetWorth, { today: T }), path = snapshotOf(byNetWorth, T);
  keepSnapshot(byNetWorth, path);
  byNetWorth.netWorthHistory = (byNetWorth.netWorthHistory ?? []).filter((h) => h.date !== T);
  byNetWorth.netWorthHistory.push({ date: T, assets: d.assets, liabilities: d.liabilities, netWorth: d.netWorth });
  for (const a of byNetWorth.accounts ?? []) { a.history = (a.history ?? []).filter((h) => h.date !== T); a.history.push({ date: T, balance: Number(a.balance) || 0 }); }
  const here = structuredClone(plan), before = totalsBefore(here);
  assert.equal(saveTotals(here, T).netWorth, totalsNow(plan, T));
  assert.equal(JSON.stringify(here), JSON.stringify(byNetWorth));
  putTotalsBack(here, before);
  assert.equal(JSON.stringify(here), start);
});

test("p1-12: the step says today's totals only; once saved it is done", async () => {
  const { compute, saveTotals } = await import("../modules/overview/monthly-review/compute.js");
  const plan = familyPlan(T);
  const st = compute(plan, { today: T }).steps.find((s) => s.id === "net-worth");
  assert.match(st.detail, /^Today's totals: \$287,100\.$/);
  saveTotals(plan, T);
  assert.equal(compute(plan, { today: T }).steps.find((s) => s.id === "net-worth").status, "done");
});
