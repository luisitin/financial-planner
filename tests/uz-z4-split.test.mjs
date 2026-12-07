// tests/uz-z4-split.test.mjs -- usability batch uz, track z4 (p2-budget-percent-savings-is-leftover, p2-take-home-four-numbers,
// p2-leftover-words): Budget (50/30/20) keeps saving apart from money nothing in the plan sends anywhere ("Left over", its own
// muted row), names the Income page's bank figure beside its month after tax with only what is exact between them, and draws
// one filled button by its headline; Sharing costs says its take-home total is Income's bank figure.
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import { compute, placedSplit, versusBank, SLACK } from "../modules/cashflow/budget-percent/compute.js";
import { verdictCase, verdictWords, leftOverWords, versusBankWords, nextStep, unlistedWords, versusPaycheck } from "../modules/cashflow/budget-percent/view.js";
import { compute as paycheck } from "../modules/cashflow/paycheck/compute.js";
import { compute as shareCosts } from "../modules/cashflow/shared-costs/compute.js";
import { bankWords } from "../modules/cashflow/shared-costs/view.js";

const T = "2026-11-13";
const BP = new URL("../modules/cashflow/budget-percent/view.js", import.meta.url).href;
const SC = new URL("../modules/cashflow/shared-costs/view.js", import.meta.url).href;
const INC = new URL("../modules/cashflow/income/view.js", import.meta.url).href;
const usd = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
const FIX = { family: familyPlan(T), renterDebt: renterDebtPlan(), retiredCouple: retiredCouplePlan() };
const ALL = [...Object.entries(FIX).map(([n, p]) => ({ name: n, plan: migrate(structuredClone(p)) })),
  ...ARCHETYPES.map((a) => ({ name: a.id, plan: migrate(structuredClone(a.build())) }))];
const filled = (root) => [...root.querySelectorAll("button"), ...root.querySelectorAll("a")].filter((b) => (b.tagName === "BUTTON" || /\bbtn\b/.test(b.className)) && !/secondary|chip/.test(b.className) && !b.closest("details"));
const bankOnIncome = async (plan) => { const m = (await renderPage(INC, plan, T)).text().match(/About \$([\d,]+) reaches your bank/); return m ? Number(m[1].replace(/,/g, "")) : null; };

test("uz-z4 placedSplit: the family saves $2,478 (21%, on target); $3,884 (32%) is left over, apart", () => {
  const d = compute(migrate(structuredClone(FIX.family)), { today: T });
  const [n, w, s, u] = placedSplit(d);
  assert.equal(n, d.buckets[0]); assert.equal(w, d.buckets[1]);
  assert.equal(s.key, "saving"); assert.equal(s.label, "Savings");
  assert.equal(Math.round(s.monthly * 100) / 100, 2478.33);
  assert.equal(Math.round(s.share * 100), 21); assert.equal(s.status, "on");
  assert.equal(s.target, d.targets.savings); assert.equal(s.targetMonthly, d.month.afterTax * d.targets.savings); assert.equal(s.gap, s.monthly - s.targetMonthly);
  assert.deepEqual([u.key, u.label, Math.round(u.monthly * 100) / 100, Math.round(u.share * 100), u.target, u.status], ["unplaced", "Left over", 3884.22, 32, null, null]);
  // the headline still reads d.buckets (compute() unchanged): savings there count the money left over
  assert.equal(d.buckets[2].monthly, s.monthly + u.monthly);
  assert.equal(verdictWords(d, usd), "Your must-pay bills take 40% of what comes in after tax. The usual limit is 50%, so you have room.");
});

test("uz-z4 placedSplit: the retired couple saves nothing placed (0%, under); $3,003 is left over", () => {
  const d = compute(migrate(structuredClone(FIX.retiredCouple)), { today: T });
  const [, , s, u] = placedSplit(d);
  assert.deepEqual([Math.round(s.monthly), Math.round(s.share * 100), s.status], [0, 0, "under"]);
  assert.equal(Math.round(u.monthly), 3003);
});

test("uz-z4 placedSplit, every household: the four rows hold the month as the three buckets do, by bucket()'s own rule", () => {
  for (const { name, plan } of ALL) {
    const d = compute(plan, { today: T });
    if (!d.ready) continue;
    const rows = placedSplit(d);
    const s = rows[2], u = rows[3];
    assert.ok(Math.abs(s.monthly + (u?.monthly ?? 0) - d.buckets[2].monthly) < 0.51, name);
    assert.equal(!!u, d.saving.leftover > 0.5, name);
    if (d.month.afterTax > 0) assert.equal(s.status, s.share < d.targets.savings - SLACK ? "under" : "on", name);
    else assert.equal(s.share, null, name);
  }
});

test("uz-z4 versusBank: the family's bank figure is Income's, its paychecks' savings and benefits are Paycheck's own lines", async () => {
  const plan = migrate(structuredClone(FIX.family));
  const d = compute(plan, { today: T });
  assert.deepEqual(versusBank(plan, { today: T, d }), { bank: 11398, fromPay: 1018, after: 11979 });
  assert.equal(versusBankWords({ bank: 11398, fromPay: 1018, after: 11979 }, usd),
    "Income says about $11,398 a month reaches your bank. This page counts $11,979 after tax: the $1,018 a month your paychecks put into savings and benefits counts as yours, and tax here is the year's whole bill, not what your pay has taken out so far.");
  assert.equal(versusBankWords({ bank: 5000, fromPay: 0, after: 5200 }, usd),
    "Income says about $5,000 a month reaches your bank. This page counts $5,200 after tax: tax here is the year's whole bill, not what your pay has taken out so far.");
  const rc = migrate(structuredClone(FIX.retiredCouple));
  assert.equal(versusBank(rc, { today: T, d: compute(rc, { today: T }) }), null, "no paycheck: no bank figure");
  // the fold says it, and no amount for the tax between the two
  const r = await renderPage(BP, plan, T);
  const month = textOf(r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "month"));
  assert.ok(month.includes("Income says about $11,398 a month reaches your bank."));
  assert.ok(!month.includes(versusPaycheck));
  assert.ok(!/\$437/.test(month));
});

test("uz-z4 versusBank, every household: bank is the figure Income draws; fromPay is Paycheck's take-outs other than tax", async () => {
  let seen = 0;
  for (const { name, plan } of ALL) {
    const d = compute(plan, { today: T });
    const v = versusBank(plan, { today: T, d });
    if (!v) continue;
    seen++;
    assert.equal(v.bank, await bankOnIncome(plan), name);
    const pc = paycheck(plan, { today: T });
    assert.equal(v.fromPay, Math.round(pc.people.reduce((t, p) => t + (p.gross - p.net - p.taxesTotal) * p.paychecks / 12, 0)), name);
    assert.equal(v.after, Math.round(d.month.afterTax), name);
    assert.ok(Math.abs(v.after - v.bank) >= 1, name);
  }
  assert.ok(seen >= 3, `${seen} households with both figures`);
});

test("uz-z4 Budget, the family: Savings and Left over rows, the say line reads the placed figure, the debt rule in How", async () => {
  const r = await renderPage(BP, FIX.family, T);
  const text = r.text();
  assert.ok(text.includes(leftOverWords("$3,884")));
  assert.ok(!text.includes(unlistedWords("$3,884")), "left over money is not called saved");
  assert.ok(!text.includes("counts as saved"));
  const rows = r.root.querySelectorAll("li").filter((li) => li.querySelector(".rec-title") && ["Savings", "Left over"].includes(textOf(li.querySelector(".rec-title"))));
  assert.deepEqual(rows.map(textOf), [
    "Savings 21% $2,478 a month; the target 20% is $2,396. Retirement $1,318, goals $950, extra on debts $210.",
    "Left over 32% $3,884 a month: nothing in your plan says where it goes.",
  ]);
  assert.ok(/\bmuted\b/.test(rows[1].className) && !rows[1].querySelector(".bp-bar"), "the left over row is quiet, with no bar");
  assert.ok(text.includes("Within your split: needs 40%, wants 7%, savings 21%."));
  const how = textOf(r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "how"));
  assert.ok(how.includes("into goals and extra on debts; money left over is shown on its own line."));
  assert.ok(how.trim().endsWith("so the savings share here can look a little higher.") || /so the savings share here can look a little higher\./.test(how));
  const groups = r.root.querySelectorAll("section").find((s) => /Needs, wants and savings/.test(textOf(s.querySelector("h2") ?? s)));
  assert.ok(!/above its required payment/.test(textOf(groups).replace(how, "")), "the debt rule is said once, in How");
  assert.deepEqual(filled(r.root).map((b) => [textOf(b), b.getAttribute("href")]), [["Choose where it goes ›", "#/overview/next-best-action"]]);
});

test("uz-z4 Budget, the retired couple: the say line says savings are under, as the Savings row shows", async () => {
  const r = await renderPage(BP, FIX.retiredCouple, T);
  assert.ok(r.text().includes("Needs and wants are within your split. Savings are 0%, under 20%: the money left over could close the gap."));
  const d = compute(migrate(structuredClone(FIX.retiredCouple)), { today: T });
  assert.equal(placedSplit(d)[2].status, "under");
  const rd = await renderPage(BP, FIX.renterDebt, T);
  const dd = compute(migrate(structuredClone(FIX.renterDebt)), { today: T });
  const s = placedSplit(dd)[2];
  if (verdictCase(dd) !== "savings" && dd.buckets[2].status === "under") {
    assert.equal(s.status, "under");
    assert.ok(rd.text().includes(`Savings reach ${Math.round(s.share * 100)}%: ${usd(-s.gap)} a month more would reach 20%.`));
  }
});

// a plan built as a person would on the module's own pages: one adult, pay or a business, bills, a goal
const mk = ({ pay = 6000, biz = 0, bizCost = 0, needs = 0, wants = 0, goal = 0 } = {}) => {
  const p = migrate(emptyPlan());
  p.household.people = [{ id: "p1", role: "self", name: "Sam", birthDate: "1990-01-01" }];
  p.income = [];
  if (pay) p.income.push({ id: "i1", name: "Pay", type: "salary", amount: pay, period: "monthly", personId: "p1", taxable: true });
  if (biz) p.income.push({ id: "i2", name: "Shop", type: "business", amount: biz, period: "monthly", personId: "p1", taxable: true });
  if (bizCost) p.whatIfs = { ...(p.whatIfs ?? {}), selfEmployment: { expenses: bizCost } };
  p.expenses = [];
  if (needs) p.expenses.push({ id: "e1", name: "Rent", category: "housing", amount: needs, period: "monthly", essential: true });
  if (wants) p.expenses.push({ id: "e2", name: "Fun", category: "entertainment", amount: wants, period: "monthly", essential: false });
  if (goal) p.goals = [{ id: "g1", name: "Trip", target: 100000, monthly: goal }];
  return p;
};
const CASES = [
  ["short", { needs: 9000 }, "Look for bills to cut ›", "#/cashflow/expenses"],
  ["needs", { needs: 3500 }, "Look for bills to cut ›", "#/cashflow/expenses"],
  ["wants", { needs: 1000, wants: 2500 }, "Look for bills to cut ›", "#/cashflow/expenses"],
  ["savings", { needs: 2550, wants: 1550 }, "Choose where it goes ›", "#/overview/next-best-action"],
  ["within", { needs: 2000, wants: 1000, goal: 1500 }, "Set spending limits ›", "#/cashflow/budget"],
  ["within", { needs: 2000, wants: 1000 }, "Choose where it goes ›", "#/overview/next-best-action"],
  ["none", { pay: 0, biz: 1000, bizCost: 12000, needs: -10 }, "Check my income ›", "#/cashflow/income"],
];

test("uz-z4 Budget: every headline case has exactly one filled button, its next step, and More on this never repeats it", async () => {
  for (const [lead, o, label, href] of CASES) {
    const plan = mk(o);
    const d = compute(plan, { today: T });
    assert.equal(verdictCase(d), lead, JSON.stringify(o));
    assert.deepEqual(nextStep(d), { label, href });
    const r = await renderPage(BP, plan, T);
    assert.deepEqual(filled(r.root).map((b) => [textOf(b), b.getAttribute("href")]), [[label, href]], `${lead} ${JSON.stringify(o)}`);
    const card = r.root.querySelectorAll("section").find((x) => x.dataset?.links !== undefined);
    const hrefs = card ? card.querySelectorAll("a").map((a) => a.getAttribute("href")) : [];
    assert.ok(!hrefs.includes(href), `${lead}: the button's page is not a row too`);
    if (href !== "#/cashflow/budget") assert.ok(card.querySelectorAll("a").some((a) => a.getAttribute("href") === "#/cashflow/budget" && /Budget ›$/.test(textOf(a))), "the Budget row names its page");
  }
  // the savings case with money left over: the Savings row says the headline's figure too, counting it
  const d = compute(mk(CASES[3][1]), { today: T });
  const r = await renderPage(BP, mk(CASES[3][1]), T);
  assert.ok(r.text().includes(`Counting the money left over it is ${Math.round(d.buckets[2].share * 100)}%, as the sentence above says.`));
});

test("uz-z4 Budget, the empty plan: the short lede and what it needs", async () => {
  const t = (await renderPage(BP, emptyPlan(), T)).text();
  assert.ok(t.includes("A simple check: about half of what comes in after tax for must-pay bills, up to 30% for the rest, and at least 20% saved."));
  assert.ok(t.includes("It needs what comes in (Income) and what you spend (Expenses)."));
});

test("uz-z4 Sharing costs: the take-home total is Income's bank figure; one filled button to Budget (50/30/20)", async () => {
  let seen = 0;
  for (const { name, plan } of ALL) {
    const d = shareCosts(plan, { today: T });
    const said = bankWords(d, usd);
    if (!said) continue;
    const bank = await bankOnIncome(plan);
    if (bank === null) continue;
    seen++;
    assert.equal(said, `Each person's income here is their take-home pay; together that is ${usd(bank)} a month.`, name);
  }
  assert.ok(seen >= 2, `${seen} couples with both figures`);
  const r = await renderPage(SC, FIX.family, T);
  const how = textOf(r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "how"));
  assert.ok(how.includes("Each person's income here is their take-home pay; together that is $11,398 a month."));
  assert.ok(r.text().includes("the same shares as your take-home pay"));
  assert.deepEqual(filled(r.root).map((b) => [textOf(b), b.getAttribute("href")]), [["See what is left each month ›", "#/cashflow/budget-percent"]]);
  const card = r.root.querySelectorAll("section").find((x) => x.dataset?.links !== undefined);
  assert.ok(!card.querySelectorAll("a").some((a) => a.getAttribute("href") === "#/cashflow/budget-percent"));
  const one = await renderPage(SC, FIX.renterDebt, T);
  assert.ok(!one.text().includes("See what is left each month"), "one adult keeps its own hero");
});

test("uz-z4: opening a part on Budget writes nothing", async () => {
  const r = await renderPage(BP, FIX.family, T);
  for (const el of r.root.all().filter((e) => e.tagName === "DETAILS")) { el.open = true; el.dispatchEvent?.({ type: "toggle" }); }
  assert.equal(r.saved.length, 0);
});

test("a few dollars left over (under 1% of the month) get no 'Left over 0%' row; the family's 32% row stays", async () => {
  const rd = await renderPage(BP, FIX.renterDebt, T);
  const dd = compute(migrate(structuredClone(FIX.renterDebt)), { today: T });
  const u = placedSplit(dd).find((b) => b.key === "unplaced");
  if (u && Math.round(u.share * 100) < 1) assert.ok(!/Left over\s*0%/.test(rd.text()), "no row that says 0%");
  const fam = await renderPage(BP, FIX.family, T);
  assert.match(fam.text(), /Left over\s*32%/);
});
