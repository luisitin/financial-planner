// tests/ut-t8-tax-left.test.mjs -- ut-t8 (usability review 2026-11-26: p9-est-vs-owe, j8-fed-figures, p9-fed-amt,
// p9-est-notices; S17 and S18 on both tax pages): Federal estimate, Withholding check and Estimated payments say one figure
// for what is left to pay at filing (withholding taxAnswer().balance); Estimated payments says which part of it is the
// penalty-safe amount and which can wait until filing; the minimum-tax sentence says the usual way's tax is before credits;
// one filled button (or the asking mark) on each first view; "More on this" rows name their pages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute as estCompute } from "../modules/taxes/estimated/compute.js";
import { ledeOf } from "../modules/taxes/estimated/view.js";
import { compute as whCompute, taxAnswer } from "../modules/taxes/withholding/compute.js";
import * as MTX from "../modules/taxes/federal/minimum-tax.js";
import { migrate } from "../core/schema/migrate.js";
import { money as fmtMoney } from "../core/format.js";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { freelancerPlan } from "../qa/fixtures/round8-households.mjs";

const G = "2026-11-13";
const EST = new URL("../modules/taxes/estimated/view.js", import.meta.url).href;
const FED = new URL("../modules/taxes/federal/view.js", import.meta.url).href;
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const usd = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
const num = (s) => Number(String(s).replace(/[$,]/g, ""));
const date = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${m}/${d}/${y}`; };
const hero = (root) => root.all().find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className));
const shutAround = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open")) return true; return false; };
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && !/secondary|chip|link|ghost|small|danger/.test(e.className) && !shutAround(e));

const HOUSEHOLDS = {
  family: () => familyPlan(G),
  renterDebt: () => renterDebtPlan(G),
  freelancer: () => freelancerPlan(G),
  "retired couple after No, none": () => { const p = migrate(retiredCouplePlan(G)); p.taxes.thisYear = { ...(p.taxes.thisYear ?? {}), withheld: 0, withheldTyped: true }; return p; },
  "family with $500 of other payments": () => { const p = familyPlan(G); p.taxes = p.taxes ?? {}; p.taxes.thisYear = { ...(p.taxes.thisYear ?? {}), paid: 500 }; return p; },
};

test("one figure for what is left at filing: the Federal estimate, Withholding check and every 'in all' on Estimated payments", async () => {
  for (const [name, make] of Object.entries(HOUSEHOLDS)) {
    const p = migrate(make());
    const a = taxAnswer(p, { today: G });
    const left = fmtMoney(a.balance);
    assert.equal(whCompute(p, { today: G }).estimate.balance, a.balance, `${name}: Withholding check's tile`);
    const f = await renderPage(FED, p, G);
    const fh = textOf(hero(f.root));
    if (a.balance >= 1000) assert.ok(fh.includes(left), `${name}: Federal says ${left}: ${fh}`);
    const e = await renderPage(EST, p, G);
    const lede = textOf(hero(e.root).querySelector(".lede"));
    const all = [...lede.matchAll(/(\$[\d,]+) in all\b/g)].map((m) => m[1]);
    for (const x of all) assert.equal(x, left, `${name}: 'in all' ${x} is the Federal estimate's ${left}: ${lede}`);
    const d = estCompute(p, { today: G });
    const other = lede.match(/(?:The other )?(\$[\d,]+) (?:more can wait until filing|is due when you file)/);
    if (d.needsEstimates && other) {
      assert.equal(Math.round(d.remaining) + num(other[1]), num(left), `${name}: ${usd(d.remaining)} + ${other[1]} adds up to ${left}`);
      assert.ok(/stay clear of the penalty|quarters already past|Easiest/.test(lede), `${name}: the penalty-safe part named`);
    }
    if (name !== "renterDebt") assert.ok(all.length === 1, `${name}: one 'in all' in the lede: ${lede}`);
  }
});

test("the family's Estimated payments: the pay route, then what can wait until filing; the At filing time tile is the same figure", async () => {
  const r = await renderPage(EST, familyPlan(G), G);
  assert.equal(textOf(hero(r.root).querySelector(".lede")), "Easiest: have it taken from your pay before December 31; that counts for the quarters already past too. Or pay $2,836 now and $945 by 1/15/2027. $1,472 more can wait until filing: $5,253 in all.");
  assert.ok(textOf(r.root).replace(/\u200b/g, "").includes("$5,253 At filing time still to pay"), "the tile");
  const fr = await renderPage(EST, freelancerPlan(G), G);
  assert.equal(textOf(hero(fr.root).querySelector(".lede")), "Pay $6,731 now for the quarters already past, then $3,577 by 1/15/2027. The other $1,589 is due when you file: $11,898 in all.");
});

const base = { hasIncome: true, needsEstimates: true, year: 2026, totalTax: 14723, withholding: 9470, withholdingFrom: "paycheck", seTax: 0, creditsBack: 0, paid: 0,
  harbour: { required: 13250, label: "90% of this year's", basis: "this year" }, toPayByEstimates: 3781, perQuarter: 945.25, remaining: 3781, behind: 0, nextDue: null, balanceAtFiling: 3781, balanceAfterWithholding: 5253 };
const N = { due: "2027-01-15", amount: 945 };
const CASES = [
  ["pay route, behind", { ...base, behind: 2836, nextDue: N }, { viaPay: true, april: 5253 }, /Or pay \$2,836 now and \$945 by 1\/15\/2027\. \$1,472 more can wait until filing: \$5,253 in all\.$/],
  ["pay route, nothing more at filing", { ...base, behind: 2836, nextDue: N }, { viaPay: true, april: 3781.4 }, /Or pay \$2,836 now and \$945 by 1\/15\/2027\.$/],
  ["pay route, no due date left", { ...base }, { viaPay: true, april: 5253 }, /Or pay it yourself at irs\.gov\/payments\. \$1,472 more can wait until filing: \$5,253 in all\.$/],
  ["behind, then due", { ...base, behind: 2836, nextDue: N }, { april: 5253 }, /^Pay \$2,836 now for the quarters already past, then \$945 by 1\/15\/2027\. The other \$1,472 is due when you file: \$5,253 in all\.$/],
  ["behind, nothing more at filing", { ...base, behind: 2836, nextDue: N }, { april: 3781 }, /^Pay \$2,836 now for the quarters already past, then \$945 by 1\/15\/2027: \$3,781 in all for 2026\.$/],
  ["behind, nothing more due", { ...base, behind: 900, remaining: 900 }, { april: 5253 }, /^Pay it now for the quarters already past: the charge for paying late grows each day it waits\.$/],
  ["due by a date", { ...base, nextDue: N }, { april: 5253 }, /^Pay it by then to stay clear of the penalty; \$3,781 is left to pay by the due dates, and \$1,472 more when you file\.$/],
  ["the last payment", { ...base, remaining: 945, nextDue: N }, { april: 2000 }, /^Pay it by then to stay clear of the penalty: it is the last payment for 2026, and \$1,055 more is due when you file\.$/],
  ["due by a date, nothing more at filing", { ...base, nextDue: N }, { april: 3781 }, /^Pay it by then to stay clear of the penalty; \$3,781 is left to pay for 2026 in all\.$/],
  ["all four in", { ...base, paid: 3781, remaining: 0 }, { april: 1472 }, /^\$3,781 paid in, enough to stay clear of the penalty\. About \$1,472 is left to pay when you file in April\.$/],
  ["all four in, a refund", { ...base, paid: 3781, remaining: 0 }, { april: -200 }, /About \$200 comes back when you file\.$/],
  ["no april given: balanceAtFiling", { ...base, nextDue: N }, {}, /^Pay it by then to stay clear of the penalty; \$3,781 is left to pay for 2026 in all\.$/],
];
test("ledeOf with april: one written sentence per case, the rest said once, each at most 40 words", () => {
  for (const [name, d, o, re] of CASES) {
    const s = ledeOf(d, { money: usd, date, ...o });
    assert.match(s, re, name);
    assert.ok(words(s) <= 40, `${name}: ${words(s)} words`);
    assert.ok(!/undefined|NaN|null|\$-/.test(s), name);
  }
});

test("one filled button on each first view, or the asking mark", async () => {
  const fresh = migrate(retiredCouplePlan(G));
  for (const [name, p] of [...Object.entries(HOUSEHOLDS).map(([n, m]) => [n, m()]), ["retired couple, asked", fresh]]) {
    for (const U of [EST, FED]) {
      const r = await renderPage(U, p, G);
      const h = hero(r.root);
      const f = filled(r.root);
      if (h.dataset?.noFilled === "asking") assert.equal(f.length, 0, `${name}: no filled button over the question`);
      else assert.equal(f.length, 1, `${name} ${U.includes("estimated") ? "Estimated" : "Federal"}: ${f.map((x) => textOf(x)).join(" | ")}`);
    }
  }
  const asked = await renderPage(EST, fresh, G);
  assert.equal(hero(asked.root).dataset.noFilled, "asking");
  const rd = await renderPage(EST, renterDebtPlan(G), G);
  assert.deepEqual(filled(rd.root).map((x) => [textOf(x), x.getAttribute("href")]), [["Check your paychecks ›", "#/taxes/withholding"]]);
  const rf = await renderPage(FED, renterDebtPlan(G), G);
  assert.deepEqual(filled(rf.root).map((x) => textOf(x)), ["Check your paychecks"]);
});

test("'More on this' on both pages: every row names its page", async () => {
  const titles = { "#/taxes/brackets": "Bracket explorer", "#/taxes/projection": "Tax, year by year", "#/taxes/capital-gains": "Capital gains", "#/taxes/state": "State", "#/reports/tax": "Tax report", "#/taxes/withholding": "Withholding check", "#/taxes/federal": "Federal estimate" };
  for (const [U, want] of [[EST, ["#/taxes/withholding", "#/taxes/federal"]], [FED, ["#/taxes/brackets", "#/taxes/projection", "#/taxes/capital-gains", "#/taxes/state", "#/reports/tax"]]]) {
    const r = await renderPage(U, familyPlan(G), G);
    const card = r.root.all().find((x) => x.tagName === "SECTION" && x.dataset?.links !== undefined);
    const as = card.all().filter((a) => a.tagName === "A");
    assert.deepEqual(as.map((a) => a.getAttribute("href")), want);
    for (const a of as) assert.ok(textOf(a.querySelector(".d")).endsWith(titles[a.getAttribute("href")]), textOf(a));
  }
});

test("the notice points at the row by its name, and the where-to-pay line sits in What you paid", async () => {
  const r = await renderPage(EST, familyPlan(G), G);
  assert.ok(textOf(r.root).includes("Type last year's total tax and income under Last year's return:"));
  assert.ok(!/income below/.test(textOf(r.root)));
  const paid = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "paid");
  assert.ok(textOf(paid).includes("Pay at irs.gov/payments (Direct Pay, free) or with Form 1040-ES vouchers"));
});

test("the minimum-tax sentence says the usual way's tax is before credits", async () => {
  const s = { case: "below", tentative: 4351, regular: 16865 };
  assert.equal(MTX.sentence(s), "It adds nothing for you: worked out this second way, the tax would be $4,351, less than the $16,865 worked out the usual way, before credits.");
  assert.match(MTX.sentence({ case: "applies", amt: 100, tentative: 5000, regular: 4900 }), /more than the \$4,900 worked out the usual way, before credits\.$/);
  assert.match(MTX.sentence({ case: "separate-one", amt: 100, tentative: 5000, regular: 4900 }), /worked out the usual way, before credits\.$/);
  const r = await renderPage(FED, familyPlan(G), G);
  assert.ok(textOf(r.root).includes("less than the $16,865 worked out the usual way, before credits."), "the family's fold");
});
