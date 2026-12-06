import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, datasetCsv, DATASETS } from "./compute.js";
import { familyPlan } from "../../../qa/fixtures/family-plan.mjs";
import { emptyPlan } from "../../../core/schema/migrate.js";
import { parseCsv, toObjects } from "../../../core/csv.js";

const TODAY = "2026-10-30";

test("every dataset builds on an empty plan and on the family; the counts match", () => {
  const e = compute(emptyPlan(), { today: TODAY });
  assert.equal(e.total, 0);
  const d = compute(familyPlan(), { today: TODAY });
  const n = (id) => d.datasets.find((x) => x.id === id).rows;
  assert.equal(n("accounts"), 10); assert.equal(n("income"), 3); assert.equal(n("expenses"), 13); assert.equal(n("debts"), 3); assert.equal(n("goals"), 4);
  assert.equal(n("retirement-years"), 2085 - 2026 + 1); assert.ok(n("timeline") > 20);
  assert.equal(d.datasets.length, DATASETS.length);
});

test("a CSV reads back with its headers, its rows and its numbers", () => {
  const csv = datasetCsv(familyPlan(), "debts", TODAY);
  assert.ok(csv.endsWith("\r\n"));
  const rows = toObjects(parseCsv(csv));
  const visa = rows.find((r) => r.name === "Visa card");
  assert.equal(visa.rate_pct, "23.9"); assert.equal(visa.owed, "6400"); assert.equal(visa.payment, "400");
  const acc = toObjects(parseCsv(datasetCsv(familyPlan(), "accounts", TODAY)));
  assert.equal(acc.find((a) => a.name === "Ana's 401(k)").owner, "Ana");
  assert.equal(acc.find((a) => a.name === "House").owner, "household");
});

test("text with commas and quotes is quoted; an unknown dataset throws", () => {
  const p = familyPlan(); p.expenses.push({ id: "x", name: 'Gifts, "big" ones', category: "gifts", amount: 100, period: "monthly", essential: false });
  const csv = datasetCsv(p, "expenses", TODAY);
  assert.ok(csv.includes('"Gifts, ""big"" ones"'));
  assert.equal(toObjects(parseCsv(csv)).some((r) => r.name === 'Gifts, "big" ones'), true);
  assert.throws(() => datasetCsv(p, "nope", TODAY));
});

// gap #24 (2026-11-14): a purchase split across categories is one row per part
const { withBankLines } = await import("../../../qa/fixtures/bank-lines.mjs");
test("gap #24 test 3: a split purchase exports one row per part with a part_of column; with no split the file is what it was", () => {
  const tx = DATASETS.find((d) => d.id === "transactions");
  const p = withBankLines(familyPlan(TODAY), 3), before = tx.build(p, TODAY);
  assert.deepEqual(before.headers, ["date", "account", "payee", "amount", "category", "tags", "note"]);
  const t = p.transactions.find((x) => Number(x.amount) < -30 && x.category && !x.transferId && x.category !== "transfer");
  const rest = Math.round((Number(t.amount) + 10) * 100) / 100;
  t.splits = [{ category: "gifts", amount: -10 }, { category: t.category, amount: rest }]; t.tags = ["trip"];
  const d = tx.build(p, TODAY);
  assert.deepEqual(d.headers, [...before.headers, "part_of"]);
  assert.equal(d.rows.length, before.rows.length + 1);
  const parts = d.rows.filter((r) => r[7] !== "");
  assert.deepEqual(parts.map((r) => [r[3], r[4], r[5], r[7]]), [[-10, "gifts", "trip", `1 of 2 of ${t.amount}`], [rest, t.category, "trip", `2 of 2 of ${t.amount}`]]);
  const sum = (x) => x.rows.reduce((s, r) => s + r[3], 0);
  assert.ok(Math.abs(sum(d) - sum(before)) < 0.005, "the amounts still add up to the transactions: nothing twice");
  assert.match(datasetCsv(p, "transactions", TODAY), /part_of/);
});

// ul-l4 (p12-03): the page as drawn. Export saves nothing to the plan; a download only shows its green line.
const { FakeElement, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
const ui = await import("../../../core/ui/dom.js");
const fmt = await import("../../../core/format.js");
const { render } = await import("./view.js");
const { widowPlan } = await import("../../../qa/fixtures/widow-plan.mjs");
function drawn(plan) {
  const saved = [], root = new FakeElement("main");
  render(root, { ui, fmt: { ...fmt, today: () => TODAY }, plan, route: { group: "reports", id: "export", rest: [], query: {} }, module: { group: "reports", id: "export" },
    store: { get: () => plan, update: (fn) => { const d = structuredClone(plan); fn(d); saved.push(d); } }, redraw: () => {} });
  return { root, saved };
}
const every = (el) => [el, ...el.all()];
test("S11: opening the empty lists' part writes nothing, and the lists with rows keep their download", () => {
  const { root, saved } = drawn(widowPlan());
  const fold = every(root).find((e) => e.tagName === "DETAILS" && e.dataset.part === "empty");
  assert.ok(fold && !fold.hasAttribute("open"));
  fold.open = true; fold.dispatch?.("toggle");
  assert.equal(saved.length, 0, "opening a part never changes the plan");
  assert.ok(every(root).some((e) => e.tagName === "BUTTON" && textOf(e) === "Download CSV"));
});
test("one or two empty lists are named in one quiet line, not a part (a part must be worth a tap)", () => {
  const p = familyPlan(TODAY);
  const none = compute(p, { today: TODAY }).datasets.filter((x) => !x.rows);
  const { root } = drawn(p);
  if (none.length > 0 && none.length < 3) {
    assert.ok(!every(root).some((e) => e.tagName === "DETAILS" && e.dataset.part === "empty"));
    assert.ok(textOf(root).includes(`Nothing to download yet in ${none.map((x) => x.title).join(" and ")}.`));
  }
});
