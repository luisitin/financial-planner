// tests/ue-e2-fix-forecast.test.mjs -- usability batch ue, track e2, critics' round (e2-P3): the pay that may be counted twice
// is settled on Forecast itself. "They are the same pay" takes the bank's deposit off the regular payments (as "Not regular
// pay" on Bills), every figure then counts the pay once, and the green line says so with an Undo. Until then the amber line
// says the figures under it count both. A deposit compute already counts in place of a typed salary is no alarm.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { withBankLines } from "../qa/fixtures/bank-lines.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";

const T = "2026-11-16";
const url = new URL("../modules/cashflow/forecast/view.js", import.meta.url).href;
const notices = (root, kind) => root.all().filter((e) => e.tagName === "DIV" && new RegExp(`\\bnotice ${kind}\\b`).test(e.className || ""));

test("Forecast (e2-P3): the renter's deposit and typed pay: said above the figures, settled here with Undo, then counted once", async () => {
  const { compute } = await import("../modules/cashflow/forecast/compute.js");
  const { migrate } = await import("../core/schema/migrate.js");
  const plan = withBankLines(renterDebtPlan(T), 2);
  const before = compute(migrate(structuredClone(plan)), { today: T, days: 90 });
  const r = await renderPage(url, plan, T);
  const warn = notices(r.root, "warn")[0];
  assert.ok(warn, "the amber line");
  assert.match(textOf(warn), /^One paycheck may be counted twice: your bank shows "Payroll Deposit" and Income has Riley's pay on the same rhythm\. The figures below count both until you say\. They are the same pay$/);
  const kids = r.root.children;
  assert.ok(kids.indexOf(warn) < kids.findIndex((e) => e.all().some((x) => /\bstat\b/.test(x.className || ""))), "right above the figures");
  warn.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "They are the same pay").click();
  assert.equal(r.saved.length, 1, "one change");
  assert.equal(r.saved[0].recurringIgnored.length, 1);
  const after = compute(migrate(structuredClone(r.saved[0])), { today: T, days: 90 });
  assert.ok(after.income < before.income - 1000, `pay counted once: ${before.income} -> ${after.income}`);
  const next = await renderPage(url, r.saved[0], T);
  assert.equal(notices(next.root, "warn").length, 0, "settled");
  const ok = notices(next.root, "ok")[0];
  assert.equal(textOf(ok), "\"Payroll Deposit\" is no longer counted: Riley's pay is counted once. Your bank lines stay as they are. Undo");
});
