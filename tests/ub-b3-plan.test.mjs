// tests/ub-b3-plan.test.mjs -- track b3 of the owner's usability review (2026-11-26): "Your plan tells the truth".
// Item 1 (j2-F35): two unmarried partners are two Single returns, never one; hand-worked 2026 figures (irs.gov, see
// modules/taxes/federal/README.md "Unmarried partners"). Items 2-11 change words and order only: every invented household's
// figures are what they were at 43cb4f0 (tests/ub-b3-digest.mjs, tests/ub-b3-plan.json).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import * as S from "../modules/overview/setup/compute.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { taxInputs, partnersAnswer } from "../modules/taxes/federal/compute.js";
import { federalTax, isSeparateReturns } from "../core/math/tax.js";
import { compute as planOf } from "../modules/overview/plan/compute.js";
import { digests, T } from "./ub-b3-digest.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;

/** Ana and Bo (invented): $80,000 and $55,000 of pay, Texas, one child born 2019 unless `kids` is 0. */
export function anaBo(who, kids = 1) {
  const p = migrate(emptyPlan());
  S.applyYou(p, { name: "Ana", who, partnerName: "Bo", kids, state: "TX" });
  S.applyMoney(p, { people: { "setup-self": { status: "work", amount: "80000", period: "annual" }, "setup-partner": { status: "work", amount: "55000", period: "annual" } } });
  S.applyAges(p, { people: { "setup-self": { month: 4, year: 1988, stopAge: 65, ss: { mode: "estimate" } }, "setup-partner": { month: 9, year: 1986, stopAge: 65, ss: { mode: "estimate" } } }, ...(kids ? { kids: { "setup-kid-1": 2019 } } : {}) }, T);
  S.applyHavePicks(p, ["checking", "savings"]);
  S.applyHaveAmounts(p, { checking: 6000, savings: 14000 }, T);
  S.applyOwePicks(p, ["none"]);
  S.applySpend(p, { mode: "rows", rows: { housing: 1900, utilities: 300, groceries: 800, transport: 500, insurance: 300, dining: 250, shopping: 200 } }, T);
  S.applyGoalPicks(p, ["cushion", "retire"]);
  return p;
}
const taxOf = (p) => { const ti = taxInputs(p, { today: T }); return { ti, r: federalTax(ti.inputs, ti.params) }; };

test("item 1: unmarried partners are two Single returns (hand-worked, 2026)", () => {
  // Ana: 80,000 - 16,100 standard deduction = 63,900 taxable: 10% of 12,400 (1,240) + 12% of 38,000 (4,560) + 22% of
  // 13,500 (2,970) = 8,770; the child on her return (the higher earner): - 2,200 child tax credit = 6,570.
  // Bo: 55,000 - 16,100 = 38,900: 1,240 + 12% of 26,500 (3,180) = 4,420. Together 10,990 (one return for both: 18,934).
  const { ti, r } = taxOf(anaBo("partner"));
  assert.equal(ti.filingStatus, "single");
  assert.equal(ti.inputs.partners, true);
  assert.equal(isSeparateReturns(ti.inputs), true);
  assert.deepEqual(r.separate.map((x) => [x.name, x.filingStatus, x.deduction.standard, x.totalTax]), [["Ana", "single", 16100, 6570], ["Bo", "single", 16100, 4420]]);
  assert.equal(r.totalTax, 10990);
  assert.equal(r.filingStatus, "single");
  const none = taxOf(anaBo("partner", 0)).r;
  assert.deepEqual(none.separate.map((x) => x.totalTax), [8770, 4420]);
  assert.equal(none.totalTax, 13190);
  assert.ok(ti.notes.some((n) => /^Worked out as two returns, each with its own pay and standard deduction; the child is on Ana's return\. /.test(n)));
  assert.ok(!ti.notes.some((n) => /Married couples usually file together/.test(n)), "no 'married' note for people who said they are not married");
});

test("item 1: married Ana and Bo keep their one joint return (hand-worked)", () => {
  // 135,000 - 32,200 = 102,800: 10% of 24,800 (2,480) + 12% of 76,000 (9,120) + 22% of 2,000 (440) = 12,040 - 2,200 = 9,840
  const { ti, r } = taxOf(anaBo("spouse"));
  assert.equal(ti.filingStatus, "married_joint");
  assert.equal(ti.inputs.partners, undefined);
  assert.equal(r.separate, undefined);
  assert.equal(r.totalTax, 9840);
});

test("item 1: partners whose pay names no one stay one return, and no page says April", () => {
  const p = anaBo("partner");
  for (const x of p.income) if (x.type === "salary") x.personId = null;
  const { ti, r } = taxOf(p);
  assert.equal(ti.inputs.partners, undefined);
  assert.equal(r.totalTax, 18934, "one Single return: 135,000 - 16,100 = 118,900 taxed, less 2,200 for the child");
  assert.equal(ti.partners.separate, false);
  assert.ok(ti.notes.some((n) => /names neither of you/.test(n)));
  const d = planOf(p, { today: T });
  const tax = d.groups.flatMap((g) => g.rows).find((x) => x.key === "taxes");
  assert.equal(tax.line, "You each file your own tax return. We can't yet say what each of you owes or gets back in April: some pay on the Income page names neither of you, so it is not known whose return it is on.");
  assert.equal(tax.href, "#/cashflow/income?from=plan", "the row opens Income to say whose pay is whose (critic b3-P3)");
  assert.equal(tax.value, null);
  assert.doesNotMatch(d.head.inShort, /April/);
  assert.ok(S.standing(p, { today: T }).later.some((l) => l.key === "couple"), "the left-over still reads low: said under Not counted yet");
});

test("item 1: Your plan gives each partner's return and no April verdict; the left-over counts two returns", () => {
  const p = anaBo("partner");
  const d = planOf(p, { today: T });
  const tax = d.groups.flatMap((g) => g.rows).find((x) => x.key === "taxes");
  // each one's own April from each one's own paychecks (estimated from pay: Ana's withholds about 6,570 less the child credit
  // payroll does not see, so Ana gets the 2,200 credit back; critic b3-P1)
  assert.match(tax.line, /^Ana gets about \$[\d,]+ back\. You each file your own return, so one's refund cannot pay the other's bill\. Ana: about \$6,570 of federal tax for 2026, about \$[\d,]+ taken out of Ana's pay\. Bo: about \$4,420 of federal tax for 2026, about \$[\d,]+ taken out of Bo's pay, estimated from your pay\.$/);
  assert.equal(tax.value, null);
  assert.doesNotMatch(d.head.inShort, /April|owe/);
  // the month: 7,943.75 less than the one-return tax a year = 662 a month more left over
  const st = S.standing(p, { today: T });
  const married = S.standing(anaBo("spouse"), { today: T });
  assert.ok(Math.abs(st.spare - married.spare) < 200, `partners ${st.spare} and spouses ${married.spare} are near each other, not $750 apart`);
  assert.ok(!st.later.some((l) => l.key === "couple"), "two returns are worked out: nothing about one return under Not counted yet");
});

test("item 1: the Federal estimate's words for partners: each one's own April, figures first, never a sum", () => {
  const each = [{ name: "Kim", tax: 5260 }, { name: "Dee", tax: 3580 }];
  const rets = [{ name: "Kim", tax: 5260, withheld: 7852, balance: -2592, verdict: "refund" }, { name: "Dee", tax: 3580, withheld: 988, balance: 2592, verdict: "owe" }];
  assert.deepEqual(partnersAnswer(each, { year: 2026, money, rets }), { case: "partners",
    head: "Kim would get about $2,592 back; Dee would owe about $2,592 in April", now: "Now Kim would get about $2,592 back; Dee would owe about $2,592 in April",
    lede: "Kim: about $5,260 of federal tax for 2026; Kim's paychecks take out about $7,852. Dee: about $3,580 of federal tax for 2026; Dee's paychecks take out about $988. You each file your own return, so one's refund cannot pay the other's bill." });
  assert.equal(partnersAnswer(each, { year: 2026, money, rets: rets.map((x) => ({ ...x, balance: 0, verdict: "about right" })) }).head, "About right for each of you: no big bill or refund");
  assert.equal(partnersAnswer([{ name: "Me", tax: 0 }, { name: "Bo", tax: 300 }], { year: 2026, money }).lede, "You: no federal tax for 2026. Bo: about $300 of federal tax for 2026. We can't yet say what each of you owes or gets back in April: type what each paycheck takes out on the Withholding check.");
  assert.deepEqual(partnersAnswer(null, { year: 2026, money }), { case: "partners-unnamed", head: "You each file your own tax return", now: "You each file your own tax return", lede: "We can't yet say what each of you owes or gets back in April: some pay on the Income page names neither of you, so it is not known whose return it is on." });
  for (const w of [partnersAnswer(each, { year: 2026, money, rets }), partnersAnswer(each, { year: 2026, money })]) assert.doesNotMatch(`${w.head} ${w.lede}`, /\$8,840|filing separately|together/i, "never the two added up, never the married words");
});

// ---------------------------------------------------------------- item 1 on every page that says April (critic b3-P1, b3-G1)
import { taxAnswer, byReturn, splitStatus } from "../modules/taxes/withholding/compute.js";
import { compute as estimatedOf } from "../modules/taxes/estimated/compute.js";
import { answerFor as quickAnswer } from "../modules/overview/quick/compute.js";
import { compute as alertsOf } from "../modules/overview/alerts/compute.js";
import { compute as reportOf } from "../modules/reports/tax/compute.js";
import { compute as peopleOf } from "../modules/household/people/compute.js";
/** Kim and Dee (invented): $62,000 and $48,000 of pay, Colorado, no child; partners or spouses. `stubs`: what each paycheck
 * withholds, typed from a pay stub (every two weeks). `unnamed`: Dee's pay names no one. */
export function kimDee(who, { stubs = null, unnamed = false } = {}) {
  const p = migrate(emptyPlan());
  S.applyYou(p, { name: "Kim", who, partnerName: "Dee", kids: 0, state: "CO" });
  S.applyMoney(p, { people: { "setup-self": { status: "work", amount: "62000", period: "annual" }, "setup-partner": { status: "work", amount: "48000", period: "annual" } } });
  S.applyAges(p, { people: { "setup-self": { month: 5, year: 1990, stopAge: 65, ss: { mode: "estimate" } }, "setup-partner": { month: 10, year: 1991, stopAge: 65, ss: { mode: "estimate" } } } }, T);
  S.applyHavePicks(p, ["checking", "savings"]);
  S.applyHaveAmounts(p, { checking: 4000, savings: 9000 }, T);
  S.applyOwePicks(p, ["none"]);
  S.applySpend(p, { mode: "rows", rows: { housing: 1800, utilities: 250, groceries: 700, transport: 450, insurance: 280, dining: 220, shopping: 180 } }, T);
  if (stubs) p.taxes = { ...(p.taxes ?? {}), withholding: { self: { perPaycheck: stubs[0], period: "biweekly" }, partner: { perPaycheck: stubs[1], period: "biweekly" } } };
  if (unnamed) delete p.income.find((x) => x.personId === "setup-partner").personId;
  return p;
}

test("item 1, every page: partners with uneven paychecks get each one's own April (hand-worked, 2026)", () => {
  // Kim: 62,000 - 16,100 = 45,900 taxable: 1,240 + 12% of 33,500 (4,020) = 5,260. Dee: 48,000 - 16,100 = 31,900: 1,240 +
  // 12% of 19,500 (2,340) = 3,580. Paychecks typed: Kim 302 x 26 = 7,852 withheld, 2,592 back; Dee 38 x 26 = 988, 2,592 to
  // pay. Added up they are "about right" (8,840 against 8,840): the old pages said so, and Dee's bill was hidden.
  // Dee's safe amount is her own: 90% of 3,580 = 3,222 (IRC 6654(d)(1)(B), Single: the 110% line is 150,000).
  const p = kimDee("partner", { stubs: [302, 38] });
  const a = taxAnswer(p, { today: T });
  assert.deepEqual(a.partners, { separate: true });
  assert.deepEqual(a.returns.map((x) => [x.name, Math.round(x.tax), Math.round(x.withheld), Math.round(x.balance), x.verdict]), [["Kim", 5260, 7852, -2592, "refund"], ["Dee", 3580, 988, 2592, "owe"]]);
  assert.equal(Math.round(a.returns[1].harbour.required), 3222);
  const q = quickAnswer("taxes", p, { today: T });
  assert.equal(q.headline, "Kim gets about $2,592 back; Dee owes about $2,592 in April");
  assert.equal(q.line, "You each file your own return, so one's refund cannot pay the other's bill. Kim: about $5,260 of federal tax for 2026, about $7,852 taken out of Kim's pay. Dee: about $3,580 of federal tax for 2026, about $988 taken out of Dee's pay, from your pay stubs.");
  const e = estimatedOf(p, { today: T });
  assert.deepEqual(e.returns.map((x) => [x.name, x.needsEstimates, Math.round(x.balanceAtFiling)]), [["Kim", false, -2592], ["Dee", true, 2592]]);
  const al = alertsOf(p, { today: T }).alerts;
  const bill = al.find((x) => x.id === "tax-bill");
  assert.equal(bill.title, "About $2,592 of tax to pay in April on Dee's return");
  assert.match(bill.detail, /^You each file your own return, so each one settles on its own, and one's refund cannot pay the other's bill\. Dee's return has about \$3,580 of federal tax and Dee's pay takes out about \$988\./);
  assert.ok(!al.some((x) => /^people/.test(x.id)), "no 'change your filing status' for people who are not married (critic b3-P17)");
  assert.deepEqual(peopleOf(p, { today: T }).warnings, []);
  const rp = reportOf(p, { today: T });
  assert.deepEqual(rp.partners, { separate: true });
  assert.deepEqual(rp.thisYear.returns.map((x) => [x.name, Math.round(x.total)]), [["Kim", 5260], ["Dee", 3580]]);
  assert.deepEqual(rp.paying.returns.map((x) => [x.name, x.verdict]), [["Kim", "refund"], ["Dee", "owe"]]);
});

test("item 1, every page: partners whose pay names no one get no April answer anywhere, never the one-return bill", () => {
  // one Single return for both would be 110,000 - 16,100 = 93,900: 15,370 of tax, "owe about $10,110" (the old bill)
  const p = kimDee("partner", { unnamed: true });
  const a = taxAnswer(p, { today: T });
  assert.deepEqual(a.partners, { separate: false });
  assert.equal(a.returns, null);
  const q = quickAnswer("taxes", p, { today: T });
  assert.deepEqual(q, { headline: "You each file your own tax return", line: "We can't yet say what each of you owes or gets back in April: some pay on the Income page names neither of you. Say whose pay is whose there.", status: "ok" });
  assert.ok(!alertsOf(p, { today: T }).alerts.some((x) => x.id === "tax-bill"), "no $10,110 bill");
  assert.deepEqual(estimatedOf(p, { today: T }).partners, { separate: false });
  assert.deepEqual(reportOf(p, { today: T }).partners, { separate: false });
  assert.equal(S.standing(p, { today: T }).later.find((l) => l.key === "couple")?.label, "Say whose pay is whose: until then your tax is worked out as one return, so the leftover reads low");
});

test("item 1, every page: spouses and one adult keep the household's one answer (no partners flag, no returns)", () => {
  const sp = kimDee("spouse");
  const fed = taxInputs(sp, { today: T });
  assert.equal(splitStatus({ filingStatus: fed.filingStatus, inputs: fed.inputs }), null);
  const a = taxAnswer(sp, { today: T });
  assert.equal(a.partners, undefined);
  assert.equal(a.returns, null);
  assert.match(quickAnswer("taxes", sp, { today: T }).headline, /^Owe about \$[\d,]+ in April$/);
  assert.equal(byReturn(sp, { filingStatus: "married_joint" }, {}), null);
});

test("items 2-11: every invented household's figures are what they were at 43cb4f0", async () => {
  const was = JSON.parse(fs.readFileSync(new URL("./ub-b3-plan.json", import.meta.url), "utf8"));
  const now = await digests(ROOT);
  assert.deepEqual(Object.keys(now).sort(), Object.keys(was).sort());
  for (const [name, w] of Object.entries(was)) {
    if (w.partners) continue;   // (none of the invented households is two unmarried partners today)
    assert.deepEqual(now[name], w, name);
  }
});

// ---------------------------------------------------------------- items 2-11
import * as Personas from "../qa/fixtures/setup-personas.mjs";
/** Sam (invented) finished the questions, picked paying off debt and an emergency fund, and saved $100 a month extra on Pay off debts. */
export function samDebt() {
  const p = Personas.finishSetup("sam", Personas.sam(T), T);
  S.applyGoalPicks(p, ["debt", "cushion"]);
  p.debtPlan = { ...(p.debtPlan ?? {}), extra: 100, order: "avalanche" };
  return p;
}

test("item 2: a saved debt plan is never handed back as 'make a plan'; the real-life act takes its place", () => {
  const p = samDebt();
  const moves = S.standing(p, { today: T }).moves;
  assert.ok(!moves.some((m) => m.id === "guide-debt"), "the debt guide is done: its plan is saved");
  const act = moves.find((m) => m.id === "debt-plan");
  assert.equal(act.title, "Pay $500 a month on Credit cards and Car loan: debt-free by March 2029");
  assert.equal(act.detail, "That is the $400 they ask for plus the $100 a month extra you chose.");
  assert.equal(act.href, "#/debt/payoff");
  assert.ok(planOf(p, { today: T }).moves.some((m) => m.title === act.title), "Your plan quotes it");
  // a finished guide is left out too
  const r = samDebt(); delete r.debtPlan; r.guide.journeys = { ...(r.guide.journeys ?? {}), debt: { finishedAt: T } };
  assert.ok(!S.standing(r, { today: T }).moves.some((m) => m.id === "guide-debt" || m.id === "debt-plan"));
});

test("item 6: headings follow their rows; 'See our 1 guess'; What to do next comes before the answers", async () => {
  const { groupTitle, GROUP_TITLES } = await import("../modules/overview/plan/compute.js");
  const { guessLink } = await import("../modules/overview/plan/view.js");
  assert.equal(groupTitle(GROUP_TITLES[1], [{ key: "retire" }]), "Retirement", "one adult, no life insurance row (j1-words 5)");
  assert.equal(groupTitle(GROUP_TITLES[1], [{ key: "protect" }, { key: "retire" }]), "Family and retirement");
  assert.equal(groupTitle(GROUP_TITLES[2], [{ key: "taxes" }]), "This year's tax", "no goal under it (p1-30)");
  assert.equal(groupTitle(GROUP_TITLES[2], [{ key: "goals" }]), "Goals");
  assert.equal(guessLink(1), "See our 1 guess ›");
  assert.equal(guessLink(9), "See all 9 of our guesses ›");
  assert.deepEqual(planOf(samDebt(), { today: T }).groups.map((g) => g.title), ["Right now", "Retirement", "This year's tax"]);
  const src = fs.readFileSync(new URL("../modules/overview/plan/view.js", import.meta.url), "utf8");
  assert.ok(src.indexOf("// ---- what to do next") < src.indexOf("// ---- the answers"), "What to do next is drawn before the answers");
  assert.doesNotMatch(src, /ui\.h\("details"/, "folds come from core/ui/more.js");
});

test("item 3: no 'Nothing urgent' while answers wait: say what they wait for and link to it", () => {
  const d = planOf(Personas.sam(T), { today: T });
  assert.equal(d.moves.length, 0);
  assert.deepEqual(d.head.waiting, { n: 3, line: "3 answers below are waiting for your spending.", link: "Add your spending ›", href: "#/overview/setup/spend?back=done&from=plan" });
  assert.equal(planOf(Personas.finishSetup("sam", Personas.sam(T), T), { today: T }).head.waiting, null, "with moves, nothing waits");
});

test("item 4: a goal with no date and nothing going in is not started, never on track; one goal is named", async () => {
  const { renterDebtPlan } = await import("../qa/fixtures/renter-debt-plan.mjs");
  const { goalsWords } = await import("../modules/overview/plan/words.js");
  const p = migrate(renterDebtPlan(T));
  const row = planOf(p, { today: T }).groups.flatMap((g) => g.rows).find((r) => r.key === "goals");
  // money already in it: "nothing going in each month yet", never "not started" beside $1,000 saved (critic b3-P14)
  assert.equal(row.line, "Emergency fund: $1,000 of $14,500; nothing going in each month yet.");
  assert.equal(row.status, "calm", "never green");
  // the Dashboard's tile reads the same words
  assert.equal(goalsWords({ count: 1, goals: [{ status: "no date", monthly: 0, remaining: 13500 }] }, { behind: [] }, money), "not started: no monthly amount yet");
  assert.equal(goalsWords({ count: 2, goals: [{ status: "no date", monthly: 0, remaining: 1 }, { status: "on track", monthly: 50, remaining: 9 }] }, { behind: [] }, money), "1 not started: no monthly amount yet");
  assert.equal(goalsWords({ count: 1, goals: [{ status: "no date", monthly: 25, remaining: 1 }] }, { behind: [] }, money), "all on track", "money going in, no date: as before");
  // the saved debt plan, when paying off debt is one of the things worked toward, is a row of its own
  p.guide.setup = { ...(p.guide.setup ?? {}), focus: ["debt"] };
  p.debtPlan = { ...(p.debtPlan ?? {}), extra: 50 };
  const row2 = planOf(p, { today: T }).groups.flatMap((g) => g.rows).find((r) => r.key === "goals");
  assert.match(row2.line, /^Emergency fund: \$1,000 of \$14,500; nothing going in each month yet\. Paying off debt: done by [A-Z][a-z]+ 20\d\d\.$/);
  // nothing saved yet: not started
  assert.equal(goalsWords({ count: 1, goals: [{ status: "no date", monthly: 0, remaining: 14500, funded: 0 }] }, { behind: [] }, money), "not started: no monthly amount yet");
  assert.equal(goalsWords({ count: 1, goals: [{ status: "no date", monthly: 0, remaining: 13500, funded: 1000 }] }, { behind: [] }, money), "nothing going in each month yet");
});

test("item 5: a row partly on our guesses keeps its colour and says '(our guess)'", () => {
  const src = fs.readFileSync(new URL("../modules/overview/plan/view.js", import.meta.url), "utf8");
  assert.match(src, /const dot = r\.status === "ok" \? "ok"/, "the dot is the row's own status, guessed or not");
  assert.match(src, /tag \? ui\.h\("span", \{ class: "pl-g" \}, " \(our guess\)"\)/);
  // the tag only when the sentence does not already say it (critic b3-P10: "(our guess)" twice in one row)
  assert.match(src, /const tag = r\.guessed && !\/our guess\/i\.test\(sentence\)/);
  const debts = planOf(Personas.finishSetup("sam", Personas.sam(T), T), { today: T }).groups.flatMap((g) => g.rows).find((r) => r.key === "debts");
  assert.deepEqual([debts.status, debts.guessed], ["ok", true], "green, with the tag (was a grey dot)");
});

// Sam (invented) part way: the debts typed, the spending left to our guesses except the boxes in `rows`
import { estimate, mergeEstimators, settle as settleGuesses } from "../core/estimate/index.js";
import { estimators as guessEstimators, TABLES as GUESS_TABLES } from "../modules/overview/guesses/compute.js";
const REG = mergeEstimators([{ from: "overview/guesses", estimators: guessEstimators, tables: GUESS_TABLES }, { from: "overview/setup", estimators: S.estimators }]);
const PT = "2026-11-02";
function samSpending(rows) {
  const GO = { estimators: REG.estimators, tables: REG.tables, today: PT };
  const p = Personas.sam(PT);
  S.applyOweAmounts(p, { credit: { owed: 3200, payment: 90 }, "car-loan": { owed: 9000, payment: 310 } }, PT);
  const before = structuredClone(p);
  S.applySpend(p, { mode: "rows", rows }, PT, { guess: (k, o = {}) => estimate(before, k, { ...GO, ...o }) });
  settleGuesses(p, GO);
  return p;
}
const monthRow = (p, today = PT) => planOf(p, { today }).groups.flatMap((g) => g.rows).find((r) => r.key === "month");

test("items 7 and 9: the month row says one figure, one rounding, and why it moved", () => {
  const fam = monthRow((Personas.finishSetup("sam", Personas.sam(T), T)), T);
  assert.match(fam.line, /^About \$\d[\d,]* is left each month after tax, bills and saving\.$/, "no year sum that cannot be added up (p1-06)");
  const d = monthRow(samDebt(), T);
  assert.equal(d.line, `About ${money(S.standing(samDebt(), { today: T }).spare)} is left each month after tax, bills, saving and the $100 a month extra on Credit cards and Car loan.`);
  // resting on our guesses: to the nearest $10, as the Dashboard's row, Get started's done page and Next best action say it
  // (critic b3-P4: "$604" here beside "about $600" on every other page)
  const w = monthRow(samSpending({}));
  assert.equal(w.line, `Most of your spending is our guesses, so this waits for yours. With our guesses, about ${money(Math.round(S.standing(samSpending({}), { today: PT }).spare / 10) * 10)} spare.`);
});

test("item 8: the left-over is given as an 'about' figure when it holds at both ends of our guesses", () => {
  const p = samSpending({ housing: 900 });
  assert.equal(S.standing(p, { today: PT }).spareWaits, true, "most of the spending is still ours");
  const r = monthRow(p);
  const amt = money(Math.round(S.standing(p, { today: PT }).spare / 10) * 10);
  assert.deepEqual([r.status, r.guessed, r.value], ["ok", true, `${amt} a month`], "the figure as the value, 'About' in the sentence (b3-P4)");
  assert.equal(r.line, `About ${amt} is left each month after tax, bills and saving, by our guesses of your spending. Even if you spend a good deal more than we guessed, some is still left.`);
  // What to do next on the same page no longer says the left-over "is not known yet" (b3-P4)
  const mv = planOf(p, { today: PT }).moves.find((m) => m.title === "Type what you really spend");
  if (mv) assert.doesNotMatch(mv.help, /not known yet/);
  // nothing typed: our guesses' range crosses $0, so it still waits
  const q = monthRow(samSpending({}));
  assert.deepEqual([q.status, q.value], ["calm", null]);
});

test("item 10: goals behind that the left-over can pay say the move; the retirement verdict says its age", async () => {
  const { coverWords } = await import("../modules/overview/plan/words.js");
  assert.equal(coverWords([{ name: "Next home", target: 60000, targetThen: 60000, targetDate: "2031-11-01" }], 1049, 1245, money),
    "put $1,050 of the $1,245 you have left toward next home and you reach $60,000 by November 2031");
  // several: the need as the Dashboard's tile says it, and no "behind" (critic b3-P11)
  assert.equal(coverWords([{}, {}, {}], 1664, 3884, money), "the 3 with dates need about $1,664 more a month between them, and the $3,884 you have left covers it (Goals shows each one's amount)");
  const { familyPlan } = await import("../qa/fixtures/family-plan.mjs");
  const d = planOf(migrate(familyPlan(T)), { today: T });
  const goals = d.groups.flatMap((g) => g.rows).find((r) => r.key === "goals");
  assert.match(goals.line, /^4 goals: the 3 with dates need about \$1,664 more a month between them, and the \$3,884 you have left covers it \(Goals shows each one's amount\); /);
  assert.equal(goals.status, "calm", "not amber: the money is there");
  const retire = d.groups.flatMap((g) => g.rows).find((r) => r.key === "retire");
  assert.equal(retire.value, "The money lasts if Ana stops at 65 and Bo at 62");
  const { stopWords } = await import("../modules/overview/plan/compute.js");
  assert.deepEqual(stopWords(Personas.patLee(T), T), { words: "if you both stop at 65", age: 65, guessed: true });
  // an age nobody typed is the plan's usual one, said so in the words, not "(our guess)" (critic b3-P10)
  const pl = planOf(Personas.finishSetup("patLee", Personas.patLee(T), T), { today: T }).groups.flatMap((g) => g.rows).find((r) => r.key === "retire");
  assert.equal(pl.value, "The money lasts if you both stop at 65, the usual age");
});

test("item 10 (fix round): the stop age names only who is still to stop, and the verdict reads one way (b3-P5, b3-P6, b3-G3)", async () => {
  const { stopWords } = await import("../modules/overview/plan/compute.js");
  const { retiredCouplePlan } = await import("../qa/fixtures/retired-couple-plan.mjs");
  const { widowPlan } = await import("../qa/fixtures/round8-households.mjs");
  // Ruth (72, stopped at 62) and Sam (69, no pay on the Income page): nobody is still to stop, so no age at all
  assert.equal(stopWords(migrate(retiredCouplePlan(T)), T), null);
  assert.equal(planOf(migrate(retiredCouplePlan(T)), { today: T }).groups.flatMap((g) => g.rows).find((r) => r.key === "retire").value, "The money lasts");
  assert.equal(stopWords(migrate(widowPlan()), T), null, "74 and no pay: never 'if you stop at 74'");
  // two adults, one still to stop: that one is named
  const two = migrate(retiredCouplePlan(T));
  const sam = two.household.people.find((p) => p.role !== "self" && p.role !== "dependent");
  two.income = [...(two.income ?? []), { id: "i-sam", type: "salary", name: "Sam's pay", amount: 30000, period: "annual", personId: sam.id }];
  assert.match(stopWords(two, T)?.words ?? "", new RegExp(`^if ${sam.name} stops at \\d+$`));
  // the row's words, one per verdict
  const ROW = (await import("../modules/overview/plan/compute.js")).ROWS;
  const S = (a, words) => ({ retire: () => a, st: () => ({}), plan: { household: { people: [{ id: "a", role: "self", birthDate: "1990-01-01", retirementAge: 65 }] }, income: [{ type: "salary", amount: 1, personId: "a" }] }, today: T });
  const v = (verdict, shortAge) => ROW.retire(S({ verdict, shortAge, line: "x.", headline: "h" })).value;
  assert.equal(v("tight"), "The money only just lasts if you stop at 65");
  assert.equal(v("runs out", 67), "Runs out at 67 (you stop at 65)");
  assert.equal(v("runs out", 65), "Runs out the year you stop, at 65");
  assert.equal(v("on track"), "The money lasts if you stop at 65");
});

test("items 6 and 7 (fix round): What to do next: one short line per move, amounts first, never 'Nothing urgent' over an amber row", async () => {
  const { moveHelp } = await import("../modules/overview/plan/compute.js");
  assert.equal(moveHelp({ title: "Take this year's required withdrawals", detail: "Al: take at least $16,260 from Al's IRA (worked out from today's balance) by December 31. Bea: take at least $16,260 from Bea's IRA (worked out from today's balance) by December 31. You can ask the account to hold back tax." }),
    "Al: at least $16,260. Bea: at least $16,260. Both by December 31.", "both people's amounts (b3-P7)");
  assert.equal(moveHelp({ title: "Get life insurance on Sam and Jo", detail: "If Sam died this year, Jo, Child 1 and Child 2 would be about $140,000 short. Term life insurance on Sam until about 2044 closes it. If Jo died this year, Sam, Child 1 and Child 2 would be about $53,000 short. Term life insurance on Jo closes it." }),
    "About $140,000 short if Sam died this year, about $53,000 if Jo did.");
  assert.equal(moveHelp({ title: "Ask if your employers add money when you save for retirement", detail: "Money an employer adds when you save for retirement. If there is a match, put in at least enough to get every dollar of it." }),
    "If they do, put in enough to get every dollar of it.", "never the title said again");
  assert.equal(moveHelp({ title: "Get life insurance on Jordan", detail: "If Jordan died in 2037, Child 1 and Child 2 would need about $338,000, in that year's dollars, the most in any year; if Jordan died today, about $135,000: the children's costs." }),
    "If Jordan died, Child 1 and Child 2 could be up to about $338,000 short.");
  // the retired couple: no move, nothing waiting, but this year's tax is amber with a payment past due
  const { retiredCouplePlan } = await import("../qa/fixtures/retired-couple-plan.mjs");
  const d = planOf(migrate(retiredCouplePlan(T)), { today: T });
  if (!d.moves.length && !d.head.waiting) {
    const warn = d.groups.flatMap((g) => g.rows).find((r) => r.status === "bad") ?? d.groups.flatMap((g) => g.rows).find((r) => r.status === "warn");
    assert.ok(warn, "an amber row");
    assert.deepEqual([d.head.attention.title, d.head.attention.href], [warn.label, warn.href]);
  }
  const src = fs.readFileSync(new URL("../modules/overview/plan/view.js", import.meta.url), "utf8");
  assert.match(src, /h\.attention \? \[ui\.h\("p", \{ class: "pl-help" \}, "Look at this first\."\)/);
});

test("item 11: the match step asks in plain words (j1-words 1)", () => {
  const p = migrate(emptyPlan());
  const w = (ask) => S.revealWords({ id: "match", status: "check", ask }, p).title;
  assert.equal(w([{ personId: "setup-self", name: "Me" }]), "Ask if your employer adds money when you save for retirement");
  assert.equal(w([{ personId: "p-riley", name: "Riley" }]), "Ask if Riley's employer adds money when Riley saves for retirement");
  assert.equal(w([{ name: "Ana" }, { name: "Bo" }]), "Ask if your employers add money when you save for retirement");
  assert.equal(S.revealWords({ id: "match", status: "done", ask: [] }, p).title, "Get all of your employer's match");
  for (const t of [w([{ name: "Me" }]), w([{ name: "Riley" }])]) assert.doesNotMatch(t, /job matches|jobs match/);
});
