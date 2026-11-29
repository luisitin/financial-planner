// tests/uc-c2-your-month.test.mjs -- usability batch uc, track c2 "Your month" (Income and Expenses), 2026-11-26.
// Every changed behaviour and sentence of the ten items, on the invented households in qa/fixtures. No compute.js changed in
// this track: the figures are compute's own (git diff 0ab3d75 -- '*compute.js' is empty).
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute } from "../modules/cashflow/expenses/compute.js";
import { debtLines, linesTotal, totalWords } from "../modules/cashflow/expenses/view.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import * as P from "../qa/fixtures/setup-personas.mjs";
import { migrate } from "../core/schema/migrate.js";
import * as fmt from "../core/format.js";

const T = "2026-11-29";
const money = (v) => fmt.money(v, "USD");
const persona = (n) => (P.finishSetup ? P.finishSetup(n, P[n](T), T) : P[n](T));
export const HOUSEHOLDS = () => ({ family: familyPlan(T), renterDebt: renterDebtPlan(), sam: persona("sam"), patLee: persona("patLee"), samMid: P.sam(T), jordan: persona("jordan"), ruth: persona("ruth") });

// ---- item 1 (j2-F18, p2-expenses-total-not-list): the list adds up to the headline -----------------------------------------
test("item 1: the rows counted this month and the Debts rows add up to the headline, for every invented household", () => {
  for (const [who, p0] of Object.entries(HOUSEHOLDS())) {
    const p = migrate(structuredClone(p0)), d = compute(p, { today: T });
    const debts = debtLines(p, d);
    const listed = d.items.filter((x) => x.active && x.period !== "once").reduce((t, x) => t + x.monthly, 0) + debts.reduce((t, x) => t + x.monthly, 0);
    assert.ok(Math.abs(listed - d.monthly) < 0.01, `${who}: rows ${listed} vs headline ${d.monthly}`);
    assert.equal(linesTotal(d, debts).monthly, d.monthly, who);
  }
});
test("item 1: renterDebt's card and car payments are rows 'from your Debts page'; the total line says the headline", () => {
  const p = migrate(renterDebtPlan()), d = compute(p, { today: T });
  const rows = debtLines(p, d);
  assert.ok(rows.length >= 1, "the payments kept only on Debts are rows");
  assert.ok(rows.every((x) => x.monthly > 0 && x.name));
  const t = linesTotal(d, rows);
  assert.equal(totalWords(t, money), `${t.lines} lines, ${money(d.monthly)} a month`);
  assert.equal(totalWords({ lines: 13, monthly: 5826, notNow: 1 }, money), "13 lines, $5,826 a month, and 1 not counted now");
  assert.equal(totalWords({ lines: 1, monthly: 400, notNow: 0 }, money), "1 line, $400 a month");
});
test("item 1: a Debts amount counted without a name (a filed loan line covers part) is one row 'Other loan payments'", () => {
  const rows = debtLines({ accounts: [], debts: [] }, { fromDebts: [], debtFromDebts: 120 });
  assert.deepEqual(rows.map((x) => [x.name, x.monthly]), [["Other loan payments", 120]]);
  assert.deepEqual(debtLines({}, { fromDebts: [], debtFromDebts: 0 }), []);
});
