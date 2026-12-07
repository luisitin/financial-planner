// tests/uj-j1-estimated.test.mjs -- j14 (usability review 2026-11-26: p9-estimated-hero, p9-hero-density-everywhere,
// p9-record-shape): Estimated payments says what to pay and by when in about 25 words, the why once in "How this is worked
// out", one "You have paid ... so far" over the rows, and the question's condition as compute's asksFirst.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, asksFirst } from "../modules/taxes/estimated/compute.js";
import { ASK, ledeOf, whyOf } from "../modules/taxes/estimated/view.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { freelancerPlan, widowPlan } from "../qa/fixtures/round8-households.mjs";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";

const G = "2026-11-13";
const URL_ = new URL("../modules/taxes/estimated/view.js", import.meta.url).href;
const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
const date = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${m}/${d}/${y}`; };
const words = (s) => s.split(/\s+/).filter(Boolean).length;

/** The condition as view.js drew it inline before j14, copied word for word, to prove asksFirst is the same. */
function askedBefore(plan, d) {
  const rets = Array.isArray(d.returns) && d.returns.length > 1 ? d.returns : null;
  const needing = rets ? rets.filter((x) => x.needsEstimates) : [];
  const S = needing.length === 1 ? { ...needing[0], withholding: needing[0].withheld } : d;
  const viaPay = S.needsEstimates && S.withholding > 0 && S.remaining > 0 && d.withholdingFrom !== "none";
  const hb = !rets && !viaPay ? d.holdBack ?? null : null;
  return !!(!rets && !hb && !viaPay && d.hasIncome && d.needsEstimates && !(d.seTax >= 1) && d.withholdingFrom === "none" && !plan.taxes?.thisYear?.withheldTyped && !d.paidTyped);
}

test("asksFirst: the same answer as the view's old inline condition, over the fixtures and every invented household", () => {
  const said = (p) => { const q = migrate(structuredClone(p)); q.taxes.thisYear = { ...(q.taxes.thisYear ?? {}), withheld: 0, withheldTyped: true }; return q; };
  const plans = [["family", familyPlan(G)], ["renterDebt", renterDebtPlan()], ["retiredCouple", retiredCouplePlan(G)], ["retiredCouple said none", said(retiredCouplePlan(G))],
    ["freelancer", freelancerPlan()], ["widow", widowPlan()], ["empty", emptyPlan()], ...ARCHETYPES.map((a) => [a.id, a.build()])];
  let yes = 0;
  for (const [name, p0] of plans) {
    const p = migrate(structuredClone(p0));
    for (const today of [G, "2026-03-01"]) {
      const d = compute(p, { today });
      assert.equal(asksFirst(p, d), askedBefore(p, d), `${name} on ${today}`);
      if (asksFirst(p, d)) yes++;
    }
  }
  assert.ok(yes >= 1, "the retired couple is asked");
  assert.equal(asksFirst(migrate(retiredCouplePlan(G)), compute(migrate(retiredCouplePlan(G)), { today: G })), true);
  assert.equal(asksFirst(emptyPlan(), null), false);
});

// one written sentence per case (docs/OPTIONAL.md R5), each about 25 words and never assembled into a wall
const base = { hasIncome: true, needsEstimates: true, year: 2026, totalTax: 14723, withholding: 9470, withholdingFrom: "paycheck", seTax: 0, creditsBack: 0, paid: 0,
  harbour: { required: 13250, label: "90% of this year's", basis: "this year" }, toPayByEstimates: 3781, perQuarter: 945.25, remaining: 3781, behind: 0, nextDue: null, balanceAtFiling: 5253, balanceAfterWithholding: 5253 };
const CASES = {
  "no income": [{ ...base, hasIncome: false, needsEstimates: false }, {}, /^When money comes in with no tax taken out, .* Add your income first\.$/],
  "none needed": [{ ...base, needsEstimates: false, balanceAfterWithholding: 600 }, {}, /^2026: about \$14,723 of federal tax, \$9,470 of it withheld from pay\. You would owe less than \$1,000 when you file, so you do not need to pay quarterly\.$/],
  "more from pay": [{ ...base, behind: 2836, nextDue: { due: "2027-01-15", amount: 945 } }, { viaPay: true }, /^Easiest: have it taken from your pay before December 31; that counts for the quarters already past too\. Or pay \$2,836 now and \$945 by 1\/15\/2027\. \$1,472 more can wait until filing: \$5,253 in all\.$/],
  "more from pay, nothing behind": [{ ...base, nextDue: { due: "2027-01-15", amount: 945 } }, { viaPay: true }, /Or pay \$945 by 1\/15\/2027 and the rest by the later due dates\. \$1,472 more can wait until filing: \$5,253 in all\.$/],
  "behind now": [{ ...base, withholdingFrom: "none", withholding: 0, behind: 1241, remaining: 1655, nextDue: { due: "2027-01-15", amount: 414 } }, {}, /^Pay \$1,241 now for the quarters already past, then \$414 by 1\/15\/2027\. The other \$3,598 is due when you file: \$5,253 in all\.$/],
  "behind now, nothing more at filing": [{ ...base, withholdingFrom: "none", withholding: 0, behind: 1241, remaining: 1655, balanceAtFiling: 1655, nextDue: { due: "2027-01-15", amount: 414 } }, {}, /^Pay \$1,241 now for the quarters already past, then \$414 by 1\/15\/2027: \$1,655 in all for 2026\.$/],
  "behind, nothing more due": [{ ...base, behind: 900, remaining: 900 }, {}, /^Pay it now for the quarters already past: the charge for paying late grows each day it waits\.$/],
  "due by a date": [{ ...base, remaining: 2100 + 2100, nextDue: { due: "2027-01-15", amount: 2100 } }, {}, /^Pay it by then to stay clear of the penalty; \$4,200 is left to pay by the due dates, and \$1,053 more when you file\.$/],
  "due by a date, nothing more at filing": [{ ...base, remaining: 4200, balanceAtFiling: 4200, nextDue: { due: "2027-01-15", amount: 2100 } }, {}, /^Pay it by then to stay clear of the penalty; \$4,200 is left to pay for 2026 in all\.$/],
  "the last payment": [{ ...base, remaining: 2100, nextDue: { due: "2027-01-15", amount: 2100 } }, {}, /^Pay it by then to stay clear of the penalty: it is the last payment for 2026, and \$3,153 more is due when you file\.$/],
  "the last payment, nothing more at filing": [{ ...base, remaining: 2100, balanceAtFiling: 2100, nextDue: { due: "2027-01-15", amount: 2100 } }, {}, /^Pay it by then to stay clear of the penalty: it is the last payment for 2026\.$/],
  "all four in": [{ ...base, paid: 8400, remaining: 0, balanceAtFiling: 300 }, {}, /^\$8,400 paid in, enough to stay clear of the penalty\. About \$300 is left to pay when you file in April\.$/],
};
test("ledeOf: one written sentence per case, about 25 words, saying what to do and by when", () => {
  for (const [name, [d, o, re]] of Object.entries(CASES)) {
    const s = ledeOf(d, { money, date, ...o });
    assert.match(s, re, name);
    // ut-t8 (p9-est-vs-owe): one sentence more says what waits until filing; at most 40 words (S19)
    assert.ok(words(s) <= 40, `${name}: ${words(s)} words`);
    assert.ok(!/undefined|NaN|null/.test(s), name);
  }
});
test("whyOf: the year's figures and the safe amount once; why pay or a withdrawal counts as paid evenly on those routes", () => {
  const pay = whyOf({ ...base, behind: 2836 }, { money, viaPay: true });
  assert.match(pay[0], /^2026: about \$14,723 of federal tax and about \$9,470 withheld from pay \(estimated from your paychecks\)\. To stay clear of the penalty you need \$13,250 paid in during the year \(90% of this year's\)/);
  assert.match(pay[1], /^The IRS treats tax taken from pay as paid evenly through the year, .* \(about \$5,253 more clears the April bill too\)\./);
  const hb = whyOf({ ...base, withholdingFrom: "none", withholding: 0, behind: 100 }, { money, hb: { withdrawal: 16078, amount: 3600, whole: 4000 } });
  assert.match(hb[1], /^Tax held back from a withdrawal counts as paid evenly through the year, .*Federal tax withheld so far/);
  assert.match(whyOf({ ...base, behind: 10 }, { money })[1], /^The penalty grows like interest/);
  assert.equal(whyOf({ ...base, needsEstimates: false }, { money }), null);
  assert.equal(whyOf({ ...base, hasIncome: false }, { money }), null);
});

const partOf = (root, id) => root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === id) ?? null;
const heroText = (root) => textOf(root.all().find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className)));
const shutAround = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open")) return true; return false; };
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && !/secondary|chip|link|ghost|small|danger/.test(e.className) && !shutAround(e));

test("the family on a paycheck: what to cover, more from pay first (the filled button), paying the quarters as the other way; the why shut", async () => {
  const r = await renderPage(URL_, familyPlan(G), G);
  const h = heroText(r.root);
  assert.match(h, /^About \$3,781 more tax to cover this year Easiest: have it taken from your pay before December 31; that counts for the quarters already past too\. Or pay \$2,836 now and \$945 by 1\/15\/2027\. \$1,472 more can wait until filing: \$5,253 in all\. Work out the W-4 change$/); // ut-t8: what waits until April
  // ut-t8: one sentence more (what waits until filing); the lede itself stays within S19's 40 words
  assert.ok(words(h) <= 50, `${words(h)} words in the first card`);
  assert.deepEqual(filled(r.root).map((b) => textOf(b)), ["Work out the W-4 change"]);
  const why = partOf(r.root, "why");
  assert.ok(why && !why.hasAttribute("open"), "the why is shut");
  assert.equal(textOf(why.querySelector(".fold-title")), "How this is worked out");
  assert.equal(textOf(why.querySelector(".fold-status")), "90% of this year");
  assert.ok(textOf(why).includes("The IRS treats tax taken from pay as paid evenly through the year"));
  // said once: nowhere else on the page
  assert.equal(r.text().split("treats tax taken from pay as paid evenly").length, 2);
  assert.equal(r.saved.length, 0, "drawing writes nothing");
});

test("opening the why part writes nothing to the plan", async () => {
  const r = await renderPage(URL_, freelancerPlan(), "2026-11-06");
  const why = partOf(r.root, "why");
  why.setAttribute("open", "");
  why.dispatch?.("toggle");
  why.querySelector("summary").click?.();
  assert.equal(r.saved.length, 0);
});

test("a sum typed once shows once: 'You have paid $4,000 so far' over the rows; a row has date, amount and status only", async () => {
  const r = await renderPage(URL_, freelancerPlan(), "2026-11-06");
  const t = r.text();
  assert.ok(t.includes("The four payments for 2026 You have paid $4,000 so far. 1st quarter paid late $3,577 due 4/15/2026 · covers Jan to Mar 2026 2nd quarter behind"), t.slice(t.indexOf("The four payments"), t.indexOf("The four payments") + 200));
  assert.doesNotMatch(t, /\$1,333 paid/);
  // nothing typed: no paid line
  const e = await renderPage(URL_, familyPlan(G), G);
  assert.doesNotMatch(e.text(), /You have paid/);
});

test("the other states keep their sentence: the question, the IRA hold-back, behind after 'No, none'", async () => {
  const q = await renderPage(URL_, retiredCouplePlan(G), G);
  assert.ok(q.text().startsWith(`${ASK} A pension, an IRA withdrawal or a paycheck often has some taken out.`));
  const w = await renderPage(URL_, widowPlan(), "2026-11-06");
  assert.match(heroText(w.root), /^Have about \$3,600 of tax held back from your IRA withdrawal Ask the firm that holds your IRA to hold it back from a withdrawal before December 31; that counts for the quarters already past too\. Or pay it yourself: \$2,676 now, then \$892 by 1\/15\/2027\./);
  assert.ok(textOf(partOf(w.root, "why")).includes("Federal tax withheld so far"));
  const p = migrate(retiredCouplePlan(G)); p.taxes.thisYear = { ...(p.taxes.thisYear ?? {}), withheld: 0, withheldTyped: true };
  const n = await renderPage(URL_, p, G);
  assert.match(heroText(n.root), /^\$1,241 behind: pay it now You said no tax was taken out\. Change Pay \$1,241 now/);
});
