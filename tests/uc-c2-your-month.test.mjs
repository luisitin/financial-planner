// tests/uc-c2-your-month.test.mjs -- usability batch uc, track c2 "Your month" (Income and Expenses), 2026-11-26.
// Every changed behaviour and sentence of the ten items, on the invented households in qa/fixtures. No compute.js changed in
// this track: the figures are compute's own (git diff 0ab3d75 -- '*compute.js' is empty).
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute } from "../modules/cashflow/expenses/compute.js";
import { debtLines, linesTotal, totalWords, rowWords } from "../modules/cashflow/expenses/view.js";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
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

// a page drawn with the real kit on the fake DOM (as the module tests do)
export function drawPage(viewMod, plan0, { today = T, update = null, route = { query: {}, rest: [] } } = {}) {
  FakeElement.prototype.reset ??= function () {};
  const p = migrate(structuredClone(plan0)), root = new FakeElement("main");
  let next = null;
  const store = { get: () => p, update: (fn) => { next = structuredClone(p); fn(next); update?.(next); } };
  viewMod.render(root, { ui, fmt: { ...fmt, today: () => today }, plan: p, modules: new Map(), route, go() {}, announce() {}, computeOf: () => null, store });
  return { root, plan: p, text: () => textOf(root).replace(/\s+/g, " "), next: () => next };
}

// ---- item 7 (j1-expenses-step): a row says its name, the amount on the right, and only what is new ---------------------------
test("item 7: the line under a bill says only what is new", () => {
  const m = (v) => money(v), dt = (x) => x;
  assert.equal(rowWords({ period: "monthly", amount: 400 }, { money: m }), "", "a typed monthly bill: nothing under its name");
  assert.equal(rowWords({ period: "monthly", amount: 400 }, { ours: true, anyOurs: true, money: m }), "our guess: tap to type yours");
  assert.equal(rowWords({ period: "monthly", amount: 400 }, { ours: true, bank: true, money: m }), "from your bank files: tap to type yours");
  assert.equal(rowWords({ period: "monthly", amount: 400 }, { anyOurs: true, money: m }), "you typed this");
  assert.equal(rowWords({ period: "weekly", periodLabel: "Every week", amount: 220 }, { money: m }), "$220 every week");
  assert.equal(rowWords({ period: "once", periodLabel: "One time only", amount: 8000 }, { money: m }), "", "a one-time amount is on the right already");
  assert.equal(rowWords({ period: "monthly", amount: 1150, ended: true, endDate: "2026-08-31" }, { money: m, date: dt }), "ended 2026-08-31");
});
test("item 7: on the family's page no row repeats its kind or amount, and 'Next year about' is inside How this is worked out", async () => {
  const V = await import("../modules/cashflow/expenses/view.js");
  const S = drawPage(V, familyPlan(T));
  const list = S.root.querySelector(".ex-list");
  assert.doesNotMatch(textOf(list), /Rent or mortgage|a bill you have to pay|could be cut|Edit ›/);
  assert.match(textOf(list), /Groceries ?\$220 every week/);
  const how = S.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how");
  assert.ok(how && !how.open, "a shut 'How this is worked out'");
  assert.match(textOf(how), /How this is worked out/);
  assert.match(textOf(how), /Next year about \$[\d,]+ once prices rise\./);
  const outside = S.root.all().filter((e) => e.tagName === "P" && /once prices rise/.test(textOf(e)) && !how.all().includes(e));
  assert.equal(outside.length, 0, "not on the first view any more");
});

// ---- item 10 (p2-three-meanings-of-bills, j2-F02): one vocabulary on Expenses ------------------------------------------------
test("item 10: the tiles say 'Going out each month', 'Must-pay bills' and 'Could be cut', each 'a month'; the one-number row gives one total", async () => {
  const V = await import("../modules/cashflow/expenses/view.js");
  const S = drawPage(V, renterDebtPlan());
  const t = S.text();
  for (const w of ["Going out each month", "Must-pay bills", "a month, the ones that cannot wait", "a month, nice to have but not needed", "Just one number"]) assert.ok(t.includes(w), w);
  for (const w of ["Per month", "per month", "Bills you have to pay", "Set your month in one number"]) assert.ok(!t.includes(w), w);
  const month = S.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "month");
  assert.match(textOf(month), /Give one total instead of bill by bill/);
});
