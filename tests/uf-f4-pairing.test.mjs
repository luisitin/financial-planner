// tests/uf-f4-pairing.test.mjs -- usability batch uf, track f4 (2026-11-30, critic P4 of track f3): Forecast and Bills pair the
// bank's outgoing charges with the typed lines the same way. A found charge stands for a typed bill or a Debts payment only
// when Bills says so (recurring's inPlan); Forecast's own word test ("water" inside "tidewater") and same-money test are kept
// for income only. Every found outgoing charge is then one of the three things Bills shows: a stand-in for a line, a charge
// maybe inside a line (left out and named), or a bill of its own. Over every invented household of tests/uf-f3-plans.mjs,
// with and without bank lines.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { bankPlans, familyBank, T } from "./uf-f3-plans.mjs";
import { compute, plannedDates } from "../modules/cashflow/forecast/compute.js";
import * as R from "../modules/cashflow/recurring/compute.js";
import { compute as expensesOf } from "../modules/cashflow/expenses/compute.js";
import { addDays } from "../modules/cashflow/recurring/compute.js";

const PLANS = await bankPlans();
const STORED = JSON.parse(fs.readFileSync(new URL("./uf-f3-invariance.json", import.meta.url), "utf8"));
const digest = (v) => crypto.createHash("sha256").update(JSON.stringify(v) ?? "undefined").digest("base64url").slice(0, 22);
const events = (f) => f.days.flatMap((d) => d.events);
const TO = addDays(T, 90);

// what Bills says of a plan: its found rows, its maybe rows, and the charges it already holds as lines (inPlan)
function bills(plan) {
  const d = R.compute(structuredClone(plan), { today: T }), mayHold = R.mayHoldOf(plan, d);
  const b = R.billsOf(d, expensesOf(structuredClone(plan), { today: T }), { maybe: (r) => mayHold(r).length > 0 });
  return { d, b, exp: expensesOf(structuredClone(plan), { today: T }), found: b.rows.filter((x) => x.kind === "found").map((x) => x.r), maybe: b.maybe, held: new Map((d.inPlan ?? []).map((x) => [x.key, x])) };
}

const cases = PLANS.map(({ name, plan }) => {
  const f = compute(structuredClone(plan), { today: T });
  if (!f.hasData) return null;
  const old = compute(structuredClone(plan), { today: T, pairing: false });
  const ids = new Set(f.accounts.map((a) => a.id));
  const B = bills(plan);
  // the bank's outgoing charges on the forecast's accounts that fall in the days ahead (the old count puts each on its dates)
  const ahead = new Set(events(old).filter((e) => e.source === "found" && e.amount < 0).map((e) => e.name));
  const mine = (list) => list.filter((r) => ids.has(r.accountId) && ahead.has(r.payee));
  return { name, plan, f, old, B, mine, own: new Set(events(f).filter((e) => e.source === "found" && e.amount < 0).map((e) => e.name)) };
}).filter(Boolean);

test("the households: every invented one, with and without a bank file, and enough of them with charges to pair", () => {
  assert.ok(PLANS.length >= 135, `${PLANS.length} plans`);
  assert.ok(cases.length >= 100, `${cases.length} with a forecast`);
  assert.ok(cases.filter((c) => c.B.maybe.length).length >= 30, "charges Bills leaves out");
  assert.ok(cases.filter((c) => c.B.held.size).length >= 5, "charges Bills holds as lines (the card-gap fixture, the student and the single adult with regular charges)");
});

test("(i) the bank charges Forecast counts on their own dates are Bills' found bills and the charges that stand for a line", () => {
  for (const c of cases) {
    const standIns = c.mine(c.B.d.detected.filter((r) => r.amount < 0 && c.B.held.has(r.key)));
    const want = new Set([...c.mine(c.B.found), ...standIns].map((r) => r.payee));
    assert.deepEqual([...c.own].sort(), [...want].sort(), c.name);
  }
});

test("(ii) every live typed bill with a date ahead is counted once: by itself or by the charge that stands for it, never both, never neither", () => {
  let lines = 0, byCharge = 0;
  for (const c of cases) {
    const planned = events(c.f).filter((e) => e.source === "planned");
    const standing = new Map();
    // a charge Bills says pays a debt stands for the Expenses line Expenses matched to that debt's account ("Car payment")
    const lineOf = (h) => h?.expenseId !== undefined ? h.expenseId : c.B.exp.debtMatches?.[(c.plan.debts ?? []).find((x) => x.id === h?.debtId)?.accountId];
    for (const r of c.mine(c.B.d.detected.filter((x) => x.amount < 0))) { const id = lineOf(c.B.held.get(r.key)); if (id !== undefined) standing.set(String(id), r.payee); }
    for (const e of c.plan.expenses ?? []) {
      if (!e || e.period === "once" || !plannedDates({ ...e, signed: -(Number(e.amount) || 0) }, T, TO).length) continue;
      const self = planned.some((x) => x.name === e.name), by = standing.get(String(e.id));
      assert.ok(self !== !!by, `${c.name}: "${e.name}" ${self ? "counted itself" : "not counted"}${by ? ` and stood for by ${by}` : ""}`);
      lines++; if (by) byCharge++;
    }
    // a payment kept on Debts that a bank charge pays (Bills: inPlan's debt) is not counted a second time from Debts
    for (const r of c.mine(c.B.d.detected.filter((x) => x.amount < 0))) {
      const h = c.B.held.get(r.key);
      if (h?.debtId === undefined) continue;
      const debt = (c.plan.debts ?? []).find((x) => x.id === h.debtId), acct = (c.plan.accounts ?? []).find((a) => a.id === debt?.accountId);
      assert.ok(c.own.has(r.payee), `${c.name}: ${r.payee} pays ${acct?.name}`);
      if (acct?.name) assert.ok(!planned.some((x) => x.fromDebts && x.name.startsWith(acct.name.replace(/^Credit cards$/i, "Credit card"))), `${c.name}: ${acct.name} paid twice`);
    }
  }
  assert.ok(lines > 500 && byCharge >= 15, `${lines} lines, ${byCharge} by a charge`);
});

test("(iii) the charges Forecast names as left out are exactly the ones Bills says may already be in a line", () => {
  let n = 0;
  for (const c of cases) {
    const want = c.mine(c.B.maybe).map((r) => r.payee).sort();
    assert.deepEqual((c.f.leftOut ?? []).map((x) => x.name).sort(), want, c.name);
    for (const r of want) assert.ok(!c.own.has(r), `${c.name}: ${r} left out and counted`);
    n += want.length;
  }
  assert.ok(n >= 60, `${n} left out`);
});

test("(iv) with pairing: false, the old count: what Forecast said before batch uf, for every household", () => {
  for (const { name, plan } of PLANS) assert.equal(digest(compute(structuredClone(plan), { today: T, pairing: false })), STORED.month[name]["cashflow/forecast"], name);
});

test("the family with its bank file: the $260 line is back on the 1st, Tidewater Power is left out and named, three left out as on Bills", () => {
  const f = compute(familyBank(), { today: T });
  const ev = f.days.flatMap((d) => d.events.map((e) => ({ date: d.date, ...e })));
  for (const day of ["2026-12-01", "2027-01-01", "2027-02-01"]) assert.ok(ev.some((e) => e.date === day && e.name === "Electric, water, gas" && e.amount === -260), day);
  assert.ok(!ev.some((e) => e.name === "Tidewater Power"));
  assert.deepEqual(f.leftOut.find((x) => x.name === "Tidewater Power"), { name: "Tidewater Power", amount: -62, monthly: 62, cadence: "monthly", in: "Electric, water, gas" });
  assert.equal(f.leftOut.length, 3);
  assert.equal(bills(familyBank()).maybe.length, 3, 'Bills: "3 more charges"');
  // 90 days of spending $16,729.00; the lowest day Sunday, December 6, $11,037.00
  assert.equal(Math.round(f.spending * 100) / 100, 16729);
  assert.deepEqual(f.lowest, { date: "2026-12-06", balance: 11037 });
});
