// tests/uu-u1-dashboard-agree.test.mjs -- the Dashboard says what the pages it points to say (owner's usability review, uu-u1):
// the emergency fund that waits on purpose is grey, as on Your plan (j1-dashdot); nothing saved for retirement gets Will the money
// last?'s own sentence and figure (j1-retire); no check-in while the spending is missing (p1-dash-action-mismatch); the household
// is greeted (j7-dash-name); a calm sentence never sits over a warning. Drawn with qa/first-view-lib.mjs draw(); every household
// is invented (qa/fixtures).
import { test } from "node:test";
import assert from "node:assert/strict";
import { draw, loadApp, TODAY, isFilled } from "../qa/first-view-lib.mjs";
import { textOf } from "../qa/fixtures/fake-dom.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { sam } from "../qa/fixtures/setup-personas.mjs";
import { checkInDue } from "../modules/overview/monthly-review/compute.js";

const app = await loadApp();
/** A Riley-like renter: one Visa card of $2,500 at 22% paying $70, $800 checking, $1,500 savings, $42,000 pay, no debt plan. */
function rileyPlan() {
  const p = renterDebtPlan();
  delete p.debtPlan; p.whatIfs = {};
  const keep = { "setup-have-checking": 800, "setup-have-savings": 1500, "setup-owe-credit": 2500 };
  p.accounts = p.accounts.filter((a) => a.id in keep).map((a) => ({ ...a, balance: keep[a.id] }));
  p.debts = p.debts.filter((x) => x.accountId === "setup-owe-credit").map((x) => ({ ...x, rate: 0.22, minPayment: 70 }));
  p.income[0].amount = 42000;
  return p;
}
app.plans["uu-riley"] = app.migrate(rileyPlan());
// half-way through Get started with a balance dated last month: a check-in would be due, and only the spending is missing
const SAM_DAY = "2026-10-20";
app.plans["uu-sam"] = app.migrate(sam(SAM_DAY));

async function card(who) {
  const r = await draw("overview/dashboard", who);
  assert.equal(r.error, null, r.error);
  const now = r.root.querySelector(".db-now");
  assert.ok(now, `${who}: the where-you-stand card is drawn`);
  const rows = now.querySelectorAll("a").filter((a) => a.closest(".db-rows")).map((a) => ({
    k: textOf(a.querySelector(".db-t")), s: textOf(a.querySelector(".db-s")), v: textOf(a.querySelector(".db-v")), dot: String(a.querySelector(".db-dot")?.className ?? "").trim() }));
  return { r, now, h1: textOf(now.querySelector("h1")), head: textOf(now.querySelector(".db-head")), rows, row: (k) => rows.find((x) => x.k === k) ?? null };
}

test("(a) j1-dashdot: the emergency fund that waits on purpose behind the costly debt is grey here and calm on Your plan", async () => {
  const c = await card("uu-riley");
  const ef = c.row("Emergency fund");
  assert.ok(ef, JSON.stringify(c.rows));
  assert.match(ef.s, /^Enough for now; 6 months after the costly debt$/);
  assert.equal(ef.dot, "db-dot", "grey: no ok, warn or bad");
  const plan = app.modules.get("overview/plan").compute(app.plans["uu-riley"], { today: TODAY });
  // (Your plan's cushion row, wherever its group keeps it)
  let cushion = null;
  JSON.stringify(plan.groups, (k, v) => { if (v && v.key === "cushion") cushion = v; return v; });
  assert.equal(cushion?.status, "calm");
  // a fund that is short with no reason to wait stays as before (red or amber)
  const fam = await card("family");
  assert.equal(fam.row("Emergency fund").dot, "db-dot bad");
});

test("(b) j1-retire: nothing saved for retirement reads Will the money last?'s own sentence, with its figure", async () => {
  const c = await card("renterDebt");
  const rr = c.row("Retirement");
  assert.equal(rr.s, "Nothing saved yet: $100 a month from now would be about $94,600 at 65");
  assert.equal(rr.v, "Try it ›");
  assert.equal(rr.dot, "db-dot");
  const pj = await draw("retirement/projection", "renterDebt");
  const said = /\$100 a month from now would be about (\$[\d,]+) at (\d+)/.exec(textOf(pj.root));
  assert.ok(said, "the projection page draws its start sentence");
  assert.ok(rr.s.endsWith(`about ${said[1]} at ${said[2]}`), `${rr.s} vs ${said[0]}`);
  assert.equal(`${said[1]} at ${said[2]}`, "$94,600 at 65");
  // a plan that never told us its savings keeps asking for them
  const riley = await card("uu-riley");
  assert.equal(riley.row("Retirement").s, "Add your retirement savings to see");
});

test("(c) p1-dash-action-mismatch: while the spending is the one decision, no check-in row is drawn", async () => {
  assert.equal(checkInDue(app.plans["uu-sam"], TODAY)?.done, false, "a check-in would be due");
  const c = await card("uu-sam");
  assert.equal(c.head, "What you spend is missing.");
  assert.ok(!c.rows.some((x) => /^Your .+ check-in$/.test(x.k)), JSON.stringify(c.rows));
  // every other state keeps it (family: the October check-in)
  const fam = await card("family");
  assert.ok(fam.rows.some((x) => x.k === "Your October check-in"), JSON.stringify(fam.rows));
});

test("(d) j7-dash-name: the household is greeted, a single adult by name", async () => {
  assert.equal((await card("family")).h1, "Hi Ana and Bo.");
  assert.equal((await card("renterDebt")).h1, "Hi Riley.");
  assert.equal((await card("uu-sam")).h1, "Hi Sam.");
});

test("(e) never calm over a warning: the retired couple with tax to look at; the family's sentence unchanged", async () => {
  const rc = await card("retiredCouple");
  assert.notEqual(rc.head, "You're in good shape.");
  // (five words, not the brief's "You're in good shape, but one thing needs a look first.": the first view may not grow)
  assert.equal(rc.head, "One thing needs a look \u203a");
  assert.equal(rc.now.querySelector(".db-head a")?.getAttribute("href"), "#/overview/alerts");
  const al = app.modules.get("overview/alerts").compute(app.plans.retiredCouple, { today: TODAY });
  assert.equal(al.counts.bad + al.counts.warn, 1);
  const fam = await card("family");
  assert.equal(fam.head, "Your month works. Your emergency fund is thin.");
  assert.equal(fam.now.querySelector(".db-head a"), null);
});

test("(f) one filled button in every household's where-you-stand card, as before", async () => {
  for (const who of ["family", "renterDebt", "retiredCouple", "uu-riley", "uu-sam"]) {
    const c = await card(who);
    const filled = [...c.now.querySelectorAll("a"), ...c.now.querySelectorAll("button")].filter((el) => isFilled(el));
    assert.equal(filled.length, 1, `${who}: ${filled.map((x) => textOf(x)).join(" | ")}`);
  }
});
