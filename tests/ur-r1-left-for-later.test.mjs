// tests/ur-r1-left-for-later.test.mjs -- ur-r1 (2026-12-07): three things the checkers left for later on 2026-12-06.
// Estimated payments' one-return hero gets "Pay on irs.gov ›" (filled unless "Save payments" is open), the Tax report says
// one figure once when nothing is paid in, and Assumptions says prices "stay the same" at 0%.
import { test } from "node:test";
import assert from "node:assert/strict";
import { migrate } from "../core/schema/migrate.js";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { freelancerPlan, widowPlan } from "../qa/fixtures/round8-households.mjs";
import { compute as taxCompute } from "../modules/reports/tax/compute.js";
import { taxAnswer } from "../modules/reports/tax/view.js";
import { compute, assumptionsSentence } from "../modules/system/assumptions/compute.js";

const URL_ = new URL("../modules/taxes/estimated/view.js", import.meta.url).href;
const D = "2026-11-06";
const heroOf = (root) => root.all().find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className));
const shutAround = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open")) return true; return false; };
// the page's own filled() helper (tests/uj-j1-estimated.test.mjs)
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && !/secondary|chip|link|ghost|small|danger/.test(e.className) && !shutAround(e));
const link = (root) => root.all().find((e) => e.tagName === "A" && textOf(e) === "Pay on irs.gov ›") ?? null;
const withPaid = (paid) => { const p = migrate(freelancerPlan()); p.taxes.estimated = paid ? { paid, typedAt: D } : { paid: [0, 0, 0, 0] }; return p; };

test("Estimated payments: behind with payments typed, the hero's filled button is 'Pay on irs.gov ›', a link out that writes nothing", async () => {
  const r = await renderPage(URL_, freelancerPlan(), D);
  assert.match(textOf(heroOf(r.root)), /^\$6,731 behind: pay it now .*Pay on irs\.gov ›$/);
  assert.deepEqual(filled(r.root).map(textOf), ["Pay on irs.gov ›"]);
  const a = link(r.root);
  assert.equal(a.getAttribute("href"), "https://www.irs.gov/payments");
  assert.equal(a.getAttribute("target"), "_blank");
  assert.equal(a.getAttribute("rel"), "noopener");
  assert.equal(r.saved.length, 0);
});

test("Estimated payments: behind with none typed, the link is outlined and 'Save payments' is the one filled button", async () => {
  const r = await renderPage(URL_, withPaid(null), D);
  assert.match(textOf(heroOf(r.root)), /behind: pay it now/);
  assert.match(link(r.root).className, /\bbtn secondary\b/);
  assert.deepEqual(filled(r.root).map(textOf), ["Save payments"]);
});

test("Estimated payments: the next payment due, the link is filled; all four in, no link", async () => {
  const due = await renderPage(URL_, withPaid([3600, 3600, 3600, 0]), D);
  assert.match(textOf(heroOf(due.root)), /^\$3,509 due by 1\/15\/2027 /);
  assert.deepEqual(filled(due.root).map(textOf), ["Pay on irs.gov ›"]);
  const all = await renderPage(URL_, withPaid([5000, 5000, 5000, 5000]), D);
  assert.match(textOf(heroOf(all.root)), /^All four payments for 2026 are in/);
  assert.equal(link(all.root), null);
});

test("Estimated payments: the pay route, the IRA hold-back and the question get no link", async () => {
  for (const [p, t] of [[familyPlan("2026-11-13"), "2026-11-13"], [widowPlan(), D], [retiredCouplePlan("2026-11-13"), "2026-11-13"]]) {
    const r = await renderPage(URL_, p, t);
    assert.equal(link(r.root), null);
  }
});

test("Tax report: nothing paid in, the head says the figure once; other heads as before", () => {
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`, pct = (x) => `${Math.round(x * 100)}%`, ratePct = (x) => `${(x * 100).toFixed(1)}%`;
  const d = taxCompute(migrate(familyPlan("2026-11-13")), { today: "2026-11-13" });
  const base = { ...d, thisYear: { ...d.thisYear, totalTax: 4000, seTax: 0, returns: null }, partners: undefined };
  assert.equal(taxAnswer({ ...base, paying: { verdict: "owe", balance: 4000.2 } }, { money, pct, ratePct }).head, `About $4,000 of federal tax for ${d.year}, all of it left to pay at filing`);
  assert.equal(taxAnswer({ ...base, paying: { verdict: "owe", balance: 3999 } }, { money, pct, ratePct }).head, `About $4,000 of federal tax for ${d.year}; about $3,999 is left to pay at filing`);
});

test("Assumptions: prices set to rise 0% (or under 0.05%) stay the same; 0.1% still rises", () => {
  const say = (a) => assumptionsSentence(compute({ assumptions: a }, { today: "2026-11-26" }));
  assert.equal(say({ inflation: 0, returnCash: 0.025 }),
    "The plan takes prices to stay the same each year and stocks to grow 7%. With prices flat, stocks gain about 7% a year and cash gains about 2.5%. 2 of the 10 numbers are your own.");
  assert.match(say({ inflation: 0.0004 }), /^The plan takes prices to stay the same each year and stocks to grow 7%\. With prices flat, stocks gain about 7% a year and cash gains about 2%\. 1 of the 10 numbers is your own\.$/);
  assert.match(say({ inflation: 0, returnCash: 0 }), /and cash stays about the same\. 2 of the 10 numbers are your own\.$/);
  assert.match(say({ inflation: 0.001 }), /^The plan takes prices to rise 0\.1% a year and stocks to grow 7%\. After rising prices, /);
});
