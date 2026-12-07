// uw-w5 (p2-take-home-four-numbers, p2-paycheck-self-employed-empty, p2-income-reaches-bank-missing-freelancer,
// p2-empty-intros-jargon): Paycheck says what its headline counts and gives Income's "reaches your bank" figure beside it;
// each page with no paycheck says why; one filled button on each first view.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadApp, draw, count, TODAY } from "../qa/first-view-lib.mjs";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import { textOf } from "../qa/fixtures/fake-dom.mjs";
import { compute as sharedCosts } from "../modules/cashflow/shared-costs/compute.js";
import { bankOf, takeHome } from "../modules/cashflow/paycheck/compute.js";
import { bankWords, otherWords, noPayCase } from "../modules/cashflow/paycheck/view.js";
import { incomeWayOn } from "../modules/cashflow/income/view.js";

const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
const HOUSES = ["family", "renterDebt", "retiredCouple", ...ARCHETYPES.map((a) => a.id)];
let app = null;
const ready = async () => {
  if (app) return app;
  app = await loadApp();
  for (const a of ARCHETYPES) app.plans[a.id] = app.migrate(structuredClone(a.build()));
  // a freelancer whose only income is business income (invented)
  const free = app.migrate(structuredClone(ARCHETYPES[0].build()));
  const me = free.household.people[0].id;
  free.income = [{ id: "i-free", name: "Design work", type: "business", amount: 5200, period: "monthly", personId: me, taxable: true }];
  app.plans.freelancer = free;
  // the family's pay starting next year only: nothing comes in today
  const later = structuredClone(app.plans.family);
  later.income = later.income.map((x) => ({ ...x, startDate: "2027-06-01" }));
  app.plans.later = later;
  return app;
};
const words = (r) => r.root.all().filter((e) => /^(H1|P)$/.test(e.tagName) && e.closest?.(".hero")).map(textOf);
const bankOn = (r) => { for (const t of words(r)) { const m = /About (\$[\d,]+) reaches your bank\./.exec(t); if (m) return m[1]; } return null; };
const dollars = (s) => Number(String(s).replace(/[$,]/g, ""));

test("bankWords, otherWords, noPayCase, incomeWayOn: the words", () => {
  assert.equal(bankWords(10799, money), "About $10,799 a month lands in your account from your paychecks.");
  assert.equal(otherWords({ bank: 11398.31, onIncome: true }, true, money), "With business income before tax, $11,398 a month reaches your bank, as on Income.");
  assert.equal(otherWords({ bank: 6916.02, onIncome: false }, false, money), "With other income, $6,916 a month reaches your bank.");
  const line = (type, period = "monthly") => ({ type, period });
  assert.equal(noPayCase({ active: [line("business"), line("business")] }), "business");
  assert.equal(noPayCase({ active: [line("pension"), line("social"), line("other", "once")] }), "other");
  assert.equal(noPayCase({ active: [line("business"), line("pension")] }), "other");
  assert.equal(noPayCase({ active: [] }), "none");
  assert.equal(noPayCase({ active: [line("other", "once")] }), "none");
  assert.equal(incomeWayOn({ business: true, ready: false }).href, "#/taxes/self-employment");
  assert.equal(incomeWayOn({ business: true, ready: true, expenses: 0 }).href, "#/cashflow/expenses");
  assert.equal(incomeWayOn({ business: false, ready: true, expenses: 3 }).label, "See what is left each month ›");
});

test("(a) wherever Income says what reaches your bank, Paycheck says the same dollars", async () => {
  await ready();
  let seen = 0;
  for (const who of HOUSES) {
    const inc = await draw("cashflow/income", who), pc = await draw("cashflow/paycheck", who);
    assert.equal(inc.error ?? pc.error, null, who);
    const x = bankOn(inc);
    if (!x) continue;
    seen++;
    const said = words(pc).join(" ");
    const b = bankOf(app.plans[who], { today: TODAY });
    if (said.includes(x)) continue;
    // two earners and no other income: the headline adds the rounded lines (log e2-G4), so within $1
    assert.ok(b.other < 1, `${who}: Paycheck should say ${x}: ${said}`);
    const m = /About (\$[\d,]+) lands in your account each month\./.exec(said);
    assert.ok(m && Math.abs(dollars(m[1]) - dollars(x)) <= 1, `${who}: ${said} against ${x}`);
  }
  assert.ok(seen >= 12, `bank lines seen: ${seen}`);
  // the family, as the finding has it
  const fam = words(await draw("cashflow/paycheck", "family"));
  assert.equal(fam[0], "About $10,799 a month lands in your account from your paychecks.");
  assert.ok(fam.includes("With business income before tax, $11,398 a month reaches your bank, as on Income."), fam.join(" | "));
  const rd = words(await draw("cashflow/paycheck", "renterDebt"));
  assert.ok(!rd.some((t) => /reaches your bank/.test(t)), "no other income: no line");
});

test("(b) Sharing costs' total, from take-home, is Income's bank figure to the dollar", async () => {
  await ready();
  let seen = 0;
  for (const who of HOUSES) {
    const d = sharedCosts(app.plans[who], { today: TODAY });
    if (!d.ready || !(d.leftOut < 0.5) || d.basis !== "take-home") continue;
    const x = bankOn(await draw("cashflow/income", who));
    assert.ok(x, `${who}: Income draws a bank line`);
    assert.equal(Math.round(d.total), dollars(x), who);
    assert.equal(Math.round(d.total), Math.round(takeHome(app.plans[who], { today: TODAY }).monthly), who);
    seen++;
  }
  assert.ok(seen >= 1);
});

test("(c) one filled button: each Paycheck with no paycheck, the two-jobs state, and Income", async () => {
  await ready();
  const cases = [["freelancer", "No paycheck: nobody takes tax out of self-employed pay.", "See what to set aside ›"],
    ["retiredCouple", "No pay from a job in your plan, so there is no paycheck to show.", "Open Income"],
    ["empty", "No pay from a job yet.", "Open Income"], ["later", "No pay from a job yet.", "Open Income"]];
  for (const [who, head, btn] of cases) {
    const r = await draw("cashflow/paycheck", who);
    const w = words(r);
    assert.equal(w[0], head, who);
    assert.equal(count(r.root).filled, 1, who);
    assert.equal(textOf(r.root.all().find((e) => e.tagName === "A" && /\bbtn\b/.test(e.className))), btn, who);
    assert.ok(w.slice(1).join(" ").split(/\s+/).length <= 40, who);
  }
  assert.ok(words(await draw("cashflow/paycheck", "retiredCouple")).includes("What comes in, $6,000 a month before tax, is on Income."));
  const fam = await draw("cashflow/paycheck", "family");
  assert.ok(fam.root.all().some((e) => /\bnotice warn\b/.test(e.className || "")), "the family's two-jobs line");
  assert.equal(count(fam.root).filled, 1);
  assert.ok(!textOf(fam.root).includes("Will my paychecks cover my tax bill?"), "the Withholding check is the button, never twice");
  for (const who of ["family", "renterDebt", "retiredCouple", "freelancer", "empty"]) assert.equal(count((await draw("cashflow/income", who)).root).filled, 1, `income ${who}`);
  const fi = words(await draw("cashflow/income", "freelancer"));
  assert.ok(fi.includes("Nobody takes tax out of business income for you."), fi.join(" | "));
  assert.ok(!words(await draw("cashflow/income", "family")).some((t) => /Nobody takes tax/.test(t)), "never beside a salary");
});
