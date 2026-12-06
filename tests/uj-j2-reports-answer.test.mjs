// tests/uj-j2-reports-answer.test.mjs -- usability review 2026-11-26 (p12-04, p12-08, p12-10, p12-17): Plan summary,
// Retirement report and Tax report open with the answer (one line, then a short version), then printing, one filled button;
// the sheet keeps every section and its opening paragraph for paper; the Tax report gives the reason when the next dollar
// costs more than its bracket; a report that cannot be drawn yet says what to add with one verb button.
import { test } from "node:test";
import assert from "node:assert/strict";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { compute as taxCompute } from "../modules/reports/tax/compute.js";
import { compute as bracketsCompute } from "../modules/taxes/brackets/compute.js";
import { compute as summaryCompute } from "../modules/reports/plan-summary/compute.js";
import { compute as retireCompute } from "../modules/reports/retirement/compute.js";
import { nextWhy, taxAnswer, STEP_WORDS } from "../modules/reports/tax/view.js";
import { summaryAnswer } from "../modules/reports/plan-summary/view.js";
import { retireAnswer } from "../modules/reports/retirement/view.js";

const T = "2026-11-13";   // qa/first-view-lib's held TODAY
const PLANS = { family: () => migrate(familyPlan(T)), renterDebt: () => migrate(renterDebtPlan()), retiredCouple: () => migrate(retiredCouplePlan(T)) };
const textOf = (el) => (el.data !== undefined && !el.tagName ? el.data : el.tagName === "STYLE" ? "" : (el.childNodes ?? []).map(textOf).join(" ")).replace(/\s+/g, " ").trim();
const cls = (e) => String(e.getAttribute?.("class") ?? "").split(/\s+/);
let L = null;
async function drawn(key, plan) {
  L = L ?? await import("../qa/first-view-lib.mjs");
  const app = await L.loadApp();
  app.plans.j2 = migrate(structuredClone(plan));
  const d = await L.draw(key, "j2");
  assert.ok(!d.error, `${key}: ${d.error}`);
  const all = d.root.all();
  return { root: d.root, all, text: textOf(d.root), filled: all.filter((n) => L.isFilled(n)).map((n) => textOf(n)) };
}
const words = (t) => t.split(/\s+/).filter(Boolean).length;

const PAGES = [["reports/plan-summary", "ps"], ["reports/retirement", "rr"], ["reports/tax", "tr"]];

test("each report opens with the answer: a headline, a short version of 3 or 4 lines under 20 words, then Print, the one filled button; the sheet keeps its opening and every section", async () => {
  for (const [who, mk] of Object.entries(PLANS)) for (const [key, pre] of PAGES) {
    const r = await drawn(key, mk());
    const card = r.all.find((e) => e.tagName === "SECTION" && cls(e).includes(`${pre}-answer`));
    assert.ok(card, `${key} ${who}: the answer card`);
    // the answer card comes before the sheet, and is not inside it (so it never prints)
    const sheet = r.all.find((e) => e.tagName === "ARTICLE" && cls(e).includes("rp-sheet"));
    assert.ok(sheet && r.all.indexOf(card) < r.all.indexOf(sheet), `${key} ${who}: the answer comes first`);
    assert.ok(!sheet.all?.().includes(card));
    const head = card.all().find((e) => e.tagName === "H1");
    assert.ok(head && textOf(head).length > 10 && textOf(head).length < 110, `${key} ${who}: ${head && textOf(head)}`);
    const lines = card.all().filter((e) => e.tagName === "LI").map(textOf);
    assert.ok(lines.length >= 3 && lines.length <= 4, `${key} ${who}: ${lines.join(" | ")}`);
    for (const l of lines) assert.ok(words(l) < 20, `${key} ${who}: "${l}"`);
    // printing: in the card, after the short version, and the one filled button on the page
    const btns = card.all().filter((e) => e.tagName === "BUTTON").map(textOf);
    assert.deepEqual(btns, ["Print or save as PDF"], `${key} ${who}`);
    assert.deepEqual(r.filled, ["Print or save as PDF"], `${key} ${who}`);
    // the sheet still opens with its paragraph (paper), and the kit's own print row is gone
    assert.ok(sheet.all().some((e) => cls(e).includes("rp-lead")), `${key} ${who}: the sheet's opening`);
    assert.ok(sheet.all().some((e) => cls(e).includes("rp-foot")), `${key} ${who}: the foot line`);
    assert.equal(r.all.filter((e) => e.tagName === "BUTTON" && textOf(e) === "Print or save as PDF").length, 1);
  }
});

test("the headline is the sheet's own answer: lasts to the year the compute says, runs out, or can't say; 'if our guesses hold' only while it rests on them", async () => {
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`, big = (n) => money(Math.round(n / 1000) * 1000), pct = (x) => `${Math.round(x * 100)}%`;
  const fam = summaryCompute(PLANS.family(), { today: T, estimates: true });
  const a = summaryAnswer(fam, { money, big, pct, who: "Ana (36), Bo (38) and Cy (6)" });
  assert.equal(a.head, `Your money lasts to ${fam.retirement.lastsTo} and leaves about ${big(fam.retirement.endReal)}`);
  assert.ok(a.lines.includes(`You own ${money(fam.netWorth.assets)} and owe ${money(fam.netWorth.liabilities)}: a net worth of ${money(fam.netWorth.netWorth)}.`));
  assert.ok(a.lines.some((l) => l.includes(`${pct(fam.retirement.chance)} of 1,000 pretend futures`) && l.includes(String(fam.retirement.retireYear))));
  assert.ok(a.lines.some((l) => l.startsWith("Plan health: ")));
  // runs out, from the same figures
  const short = { ...fam, ours: null, retirement: { ...fam.retirement, success: false, shortYear: 2071, shortAge: 83 } };
  assert.equal(summaryAnswer(short, { money, big, pct, who: "x" }).head, "Your money runs out in 2071, at 83");
  // the retired couple's spending is our guess: the headline says so
  const rc = summaryCompute(PLANS.retiredCouple(), { today: T, estimates: true });
  assert.match(summaryAnswer(rc, { money, big, pct, who: "Ruth (72) and Sam (69)" }).head, /, if our guesses hold$/);
  // nothing saved: can't say, and the reason in a line
  const rd = summaryCompute(PLANS.renterDebt(), { today: T, estimates: true });
  const u = summaryAnswer(rd, { money, big, pct, who: "Riley (24)" });
  assert.equal(u.head, "We can't say yet whether your money lasts");
  assert.ok(u.lines.some((l) => /Nothing is saved for retirement/.test(l)) && !u.lines.some((l) => /pretend futures/.test(l)));
  // the Retirement report the same way, one person or a couple
  const rr = retireCompute(PLANS.family(), { today: T, estimates: true, maxPaths: 200 });
  const ra = retireAnswer(rr, { money, big, pct });
  assert.equal(ra.head, `Your money lasts to ${rr.plan.lastsTo} and leaves about ${big(rr.plan.endReal)}`);
  assert.ok(ra.lines.some((l) => l.startsWith(`Spending years start in ${rr.plan.retireYear}`)));
  assert.equal(retireAnswer(retireCompute(PLANS.renterDebt(), { today: T, maxPaths: 50 }), { money, big, pct }).head, "We can't say yet whether your money lasts");
});

test("Tax report: the next dollar above its bracket says why, in Bracket explorer's words, and promises no rate; nothing extra when it is not", async () => {
  assert.equal(nextWhy({ nextDollar: 0.19, bracketRate: 0.10 }), "more than the bracket: benefits or gains get pulled along");
  assert.equal(nextWhy({ nextDollar: 0.23, bracketRate: 0.12 }, true), "more than the bracket rate, because the child care credit also shrinks");
  assert.equal(nextWhy({ nextDollar: 0.12, bracketRate: 0.12 }), null);
  assert.equal(nextWhy({ nextDollar: 0.10, bracketRate: 0.12 }), null);
  const rc = await drawn("reports/tax", PLANS.retiredCouple());
  const d = taxCompute(PLANS.retiredCouple(), { today: T });
  assert.ok(d.thisYear.nextDollar > d.thisYear.bracketRate + 0.005, "the retired couple's next dollar is above its bracket");
  assert.ok(rc.text.includes("Your next dollar of regular income is taxed at 19%, more than the bracket: benefits or gains get pulled along."), rc.text.slice(0, 900));
  assert.doesNotMatch(rc.text, /fits in the 10% bracket before 12% starts|settles at/);
  assert.match(rc.text, /The next dollar costs more than the bracket: benefits or gains get pulled along\./);
  // the renter's next dollar is its bracket: the room as before, no reason
  const rd = await drawn("reports/tax", PLANS.renterDebt());
  assert.doesNotMatch(rd.text, /pulled along|child care credit also shrinks/);
  assert.match(rd.text, /more taxable income fits in the 12% bracket before 22% starts/);
});

test("Tax report: careMoves is Bracket explorer's own flag; the headline is the year's tax and what comes back or is left to pay", () => {
  for (const mk of Object.values(PLANS)) {
    const p = mk();
    assert.equal(taxCompute(p, { today: T }).thisYear.careMoves, !!bracketsCompute(p, { today: T }).careMoves);
  }
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`, pct = (x) => `${Math.round(x * 100)}%`, ratePct = (x) => `${(x * 100).toFixed(1)}%`;
  const d = taxCompute(PLANS.family(), { today: T });
  const base = { ...d, thisYear: { ...d.thisYear, totalTax: 4000, seTax: 0, returns: null }, partners: undefined };
  assert.equal(taxAnswer({ ...base, paying: { verdict: "refund", balance: -540 } }, { money, pct, ratePct }).head, `About $4,000 of federal tax for ${d.year}; about $540 comes back next spring`);
  assert.equal(taxAnswer({ ...base, paying: { verdict: "owe", balance: 1200 } }, { money, pct, ratePct }).head, `About $4,000 of federal tax for ${d.year}; about $1,200 is left to pay at filing`);
  assert.equal(taxAnswer({ ...base, paying: { verdict: "unknown" } }, { money, pct, ratePct }).head, `About $4,000 of federal tax for ${d.year}`);
  const neg = { ...base, thisYear: { ...base.thisYear, totalTax: -900 } };
  assert.equal(taxAnswer({ ...neg, paying: { verdict: "refund", balance: -1300 } }, { money, pct, ratePct }).head, `No federal tax for ${d.year}; about $1,300 comes back next spring`);
  for (const l of taxAnswer({ ...neg, paying: {} }, { money, pct, ratePct }).lines) assert.doesNotMatch(l, /\(\$/);
});

test("Tax report: 'Adjusted gross income' reads in plain words once; no amount in brackets", async () => {
  assert.deepEqual(STEP_WORDS["Adjusted gross income"][0], "Income after adjustments");
  for (const mk of Object.values(PLANS)) {
    const r = await drawn("reports/tax", mk());
    assert.ok(r.text.includes("Income after adjustments") && !r.text.includes("Adjusted gross income"));
    assert.equal(r.text.split("adjusted gross income").length - 1, 1);
    assert.doesNotMatch(r.text, /\(\$[\d,]+\)/);
  }
});

test("a report that cannot be drawn yet: what to add as a checklist, one verb button to where it is added", async () => {
  const cases = [["reports/plan-summary", "Add who is in the plan ›", "#/household/people"], ["reports/tax", "Add what comes in ›", "#/cashflow/income"], ["reports/retirement", "Add the people in your home ›", "#/household/people"]];
  for (const [key, label, href] of cases) {
    const r = await drawn(key, emptyPlan());
    assert.deepEqual(r.filled, [label], key);
    const a = r.all.find((e) => e.tagName === "A" && textOf(e) === label);
    assert.equal(a.getAttribute("href"), href, key);
    assert.ok(r.all.some((e) => e.tagName === "OL" && cls(e).includes("steps")), `${key}: a checklist`);
    assert.doesNotMatch(r.text, /\bPeople\b(?! page)|Federal estimate ›|Will the money last\?$/, key);
  }
  // Plan summary with the people but no retirement answer yet: the shared needs block, its button outlined under the one filled Print
  const p = familyPlan(T); p.expenses = []; p.accounts = []; for (const k of ["spendingYearly", "spendingMonthly", "spending"]) if (p.retirement) delete p.retirement[k];
  const r = await drawn("reports/plan-summary", p);
  assert.deepEqual(r.filled, ["Print or save as PDF"]);
  assert.ok(r.all.some((e) => cls(e).includes("needs-block")), r.text.slice(0, 600));
  assert.match(r.text, /Whether your money lasts is not known yet/);
});
