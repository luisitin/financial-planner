import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { compute } from "./compute.js";
import { emptyPlan } from "../../../core/schema/migrate.js";

const TODAY = "2026-09-15";
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test("empty plan: nothing to show, status unknown", () => {
  const d = compute(emptyPlan(), { today: TODAY });
  assert.equal(d.accounts.length, 0); assert.equal(d.now, 0); assert.equal(d.status, "unknown"); assert.equal(d.expenses, null);
});
test("tiers: cash now, brokerage within a week, retirement later; liabilities ignored", () => {
  const p = emptyPlan();
  p.accounts.push(
    { id: "1", name: "Checking", type: "checking", balance: 3000 },
    { id: "2", name: "Savings", type: "savings", balance: 9000 },
    { id: "3", name: "Brokerage", type: "brokerage", balance: 20000 },
    { id: "4", name: "401k", type: "401k", balance: 100000 },
    { id: "5", name: "Visa", type: "credit", balance: 2000 },
    { id: "6", name: "Wallet", type: "cash", balance: -50 },
  );
  const d = compute(p, { today: TODAY });
  assert.equal(d.now, 11950, "signed: a negative wallet lowers usable cash; liabilities excluded");
  assert.equal(d.week, 20000);
  assert.equal(d.later, 100000);
  assert.equal(d.accounts.length, 5);
  assert.equal(d.accounts[0].name, "401k", "largest first");
  assert.ok(d.warnings.some((w) => w.includes("Add your expenses")));
});
test("runway and the emergency-fund target use must-pay expenses and the months assumption", () => {
  const p = emptyPlan();
  p.accounts.push({ id: "1", name: "Savings", type: "savings", balance: 9000 });
  p.expenses.push({ id: "e1", name: "Rent", category: "housing", amount: 2000, period: "monthly" }, { id: "e2", name: "Fun", category: "fun", amount: 1000, period: "monthly" });
  let d = compute(p, { today: TODAY });
  assert.equal(d.expenses.essentialMonthly, 2000);
  near(d.runwayMonths, 4.5);
  near(d.fullRunwayMonths, 3);
  assert.equal(d.targetMonths, 6);
  assert.equal(d.target, 12000);
  assert.equal(d.gap, 3000);
  near(d.fundedShare, 0.75);
  assert.equal(d.status, "warn");
  p.assumptions.emergencyMonths = 3;
  d = compute(p, { today: TODAY });
  assert.equal(d.target, 6000); assert.equal(d.gap, 0); assert.equal(d.status, "ok"); assert.equal(d.fundedShare, 1);
  p.accounts[0].balance = 2000;
  d = compute(p, { today: TODAY });
  assert.equal(d.status, "bad");
});
test("no must-pay expenses: target zero, a warning explains", () => {
  const p = emptyPlan();
  p.accounts.push({ id: "1", name: "Savings", type: "savings", balance: 9000 });
  p.expenses.push({ id: "e", name: "Fun", category: "fun", amount: 1000, period: "monthly" });
  const d = compute(p, { today: TODAY });
  assert.equal(d.target, 0); assert.equal(d.runwayMonths, null); assert.equal(d.status, "unknown");
  assert.ok(d.warnings.some((w) => w.includes("must-pay")));
});

// a freelancer of one: design work $78,000 a year, no paycheck, $16,900 in cash, a $1,800 card (invented)
const freelancer = (paid) => {
  const p = emptyPlan();
  p.household = { people: [{ id: "p-rae", name: "Rae", role: "self", birthDate: "1986-06-15", retirementAge: 65 }], filingStatus: "single", state: "CO" };
  p.accounts = [{ id: "a-chk", name: "Business checking", type: "checking", balance: 7400, asOf: "2026-11-02", history: [] }, { id: "a-sav", name: "Savings", type: "savings", balance: 9500, asOf: "2026-11-02", history: [] }, { id: "a-card", name: "Card", type: "credit", balance: 1800, asOf: "2026-11-02", history: [] }];
  p.debts = [{ id: "d-card", accountId: "a-card", rate: 0.229, minPayment: 60, extra: 0 }];
  p.income = [{ id: "i-fl", name: "Freelance design", type: "business", personId: "p-rae", amount: 6500, period: "monthly", growth: 0, taxable: true }];
  p.expenses = [{ id: "e-rent", name: "Rent", category: "housing", amount: 1900, period: "monthly", essential: true }, { id: "e-food", name: "Food", category: "groceries", amount: 600, period: "monthly", essential: true }, { id: "e-fun", name: "Fun", category: "fun", amount: 700, period: "monthly", essential: false }];
  p.taxes = { ...(p.taxes ?? {}), estimated: { paid }, priorYear: { tax: 11200, agi: 70000 } };   // last year's tax sets the safe amount: $2,800 a quarter
  return p;
};

test("usable cash leaves out a freelancer's unpaid tax on the year's earnings (taxOwed)", async () => {
  const { taxOwedNow } = await import("../../taxes/estimated/compute.js");
  const today = "2026-11-02";
  const plan = freelancer([2800, 2800, 2800, 0]);
  const d = compute(plan, { today });
  const t = taxOwedNow(plan, { today });
  assert.equal(d.nowAll, 16900);
  assert.ok(t.owedNow > 1000);
  assert.ok(Math.abs(d.taxOwed - t.owedNow) < 0.01);
  assert.ok(Math.abs(d.now - (16900 - t.owedNow)) < 0.01);
  assert.ok(Math.abs(d.runwayMonths - d.now / d.expenses.essentialMonthly) < 1e-9, "months of bills from the cash less the tax");
  // never more than the cash
  const poor = freelancer([0, 0, 0, 0]); poor.accounts[1].balance = 100;
  const dp = compute(poor, { today });
  assert.equal(dp.now, 0); assert.equal(dp.taxOwed, 7500);
  // without a date (or for a salaried household) nothing changes
  assert.equal(compute(plan, {}).taxOwed, 0);
});

// C3 (spec 8.1): the cushion waits while the must-pay bills are mostly our guesses
test("C3 waits: half or more of the must-pay bills are our guesses; no key on a plan without guesses", async () => {
  const { markGuess } = await import("../../../core/estimate/index.js");
  const p = emptyPlan();
  p.accounts = [{ id: "chk", name: "Checking", type: "checking", balance: 3000 }];
  p.expenses = [{ id: "setup-x-housing", name: "Rent", category: "housing", amount: 1200, period: "monthly", essential: true }, { id: "setup-x-groceries", name: "Groceries", category: "groceries", amount: 400, period: "monthly", essential: true }];
  assert.equal(compute(p, {}).waits, undefined);
  markGuess(p, "expenses[setup-x-groceries].amount", { key: "spend.groceries", value: 400, unit: "month", sigma: 0.25, dataAsOf: "2026-11-02" }, "2026-11-02");
  assert.deepEqual([compute(p, {}).waits, compute(p, {}).guessedShare], [false, 0.25]);
  markGuess(p, "expenses[setup-x-housing].amount", { key: "spend.housing", value: 1200, unit: "month", sigma: 0.25, dataAsOf: "2026-11-02" }, "2026-11-02");
  assert.equal(compute(p, {}).waits, true);
});

// path part 3: the first screen says things in plain words (the path walk's banned-word check, qa/flows/path-walk.js, runs it in the browser)
test("part 3: plain words on the first screen: no hard word in this page's view or compute strings", () => {
  const strip = (t) => t.replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[^]*?\*\//g, "");
  const view = strip(fs.readFileSync(fileURLToPath(new URL("./view.js", import.meta.url)), "utf8"));
  for (const w of ['the bills you have to pay', 'Change how many months', 'None yet', 'Under 1 month']) assert.ok(view.includes(w), w);
  for (const w of ['must-pay', 'Assumptions page', 'About ${months(d.runwayMonths)}']) assert.ok(!view.includes(w), w);
});

// ---- plain-words pass C10 (2026-11-13, SPEC 13.1): the tiers and the months in plain words, the sums as before -------------------
test("C10: the tiers say what they hold in plain words; their kinds and sums are unchanged", async () => {
  const { TIERS } = await import("./compute.js");
  assert.deepEqual(Object.values(TIERS).map((t) => [t.label, t.desc]), [
    ["Usable today", "cash, checking, savings"],
    ["Investments you could sell", "the money is yours within a week of selling"],
    ["Money you can't easily touch", "retirement, college and health accounts, your home and car, and the like"],
  ]);
  assert.deepEqual([TIERS.now.types, TIERS.week.types, TIERS.later.types], [["cash", "checking", "savings"], ["brokerage", "crypto"], null]);
  const p = emptyPlan();
  p.accounts = [{ id: "chk", name: "Checking", type: "checking", balance: 6300 }, { id: "brk", name: "Index funds", type: "brokerage", balance: 4000 }, { id: "c", name: "Coins", type: "crypto", balance: 500 },
    { id: "r", name: "Roth", type: "roth", balance: 9000 }, { id: "h", name: "House", type: "property", balance: 200000 }, { id: "cv", name: "Whole life", type: "cash_value_life", balance: 3000 }];
  p.expenses = [{ id: "rent", name: "Rent", category: "housing", amount: 1000, period: "monthly", essential: true }];
  const d = compute(p, {});
  assert.deepEqual([d.now, d.week, d.later, d.runwayMonths, d.target, d.status], [6300, 4500, 212000, 6.3, 6000, "ok"]);
  assert.deepEqual(d.accounts.find((a) => a.id === "brk").typeLabel, "Brokerage (taxable)", "the figures' own label is kept (Explain reads it)");
});

test("C10: the page shows the plain tiers and kinds, and the months near the target as monthsNear says them", async () => {
  const { pageText } = await import("../../../qa/fixtures/fake-dom.mjs");
  const view = new URL("./view.js", import.meta.url);
  const p = emptyPlan();
  p.accounts = [{ id: "chk", name: "Checking", type: "checking", balance: 6300 }, { id: "brk", name: "Index funds", type: "brokerage", balance: 4000 }, { id: "r", name: "Roth", type: "roth", balance: 9000 }, { id: "h", name: "House", type: "property", balance: 200000 }];
  p.expenses = [{ id: "rent", name: "Rent", category: "housing", amount: 1000, period: "monthly", essential: true }];
  const t = await pageText(view, p, "2026-11-13");
  assert.match(t, /6\.3 months covered/);
  assert.match(t, /Your usable cash covers 6\.3 months of the bills you have to pay; the plan aims for 6\. About \$300 above the target/);
  assert.match(t, /\$4,\u200b?000 Investments you could sell the money is yours within a week of selling/);
  assert.match(t, /Money you can't easily touch retirement, college and health accounts, your home and car, and the like/);
  assert.match(t, /Index funds Investments outside retirement/);
  assert.match(t, /Roth Roth \(tax-free later\)/);
  assert.match(t, /House A home or land/);
  for (const w of ["Sellable", "Locked up", "costly to tap", "brokerage", "Brokerage (taxable)", "Real estate", "HSA, 529"]) assert.ok(!t.includes(w), w);
  // just short of the target: one decimal, down (as before); a whole number of months otherwise (as before)
  p.accounts[0].balance = 5960;
  assert.match(await pageText(view, p, "2026-11-13"), /5\.9 months covered/);
  p.accounts[0].balance = 9000;
  assert.match(await pageText(view, p, "2026-11-13"), /9 months covered/);
  p.accounts[0].balance = 1500;
  assert.match(await pageText(view, p, "2026-11-13"), /1\.5 months covered/);
});

test("S11: after a save only the saved part changes: a months chip writes only the months to aim for, says so with Undo, and Where the money is stays shut", async () => {
  const { FakeElement, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const ui = await import("../../../core/ui/dom.js");
  const fmt = await import("../../../core/format.js");
  const { render } = await import("./view.js");
  const { migrate } = await import("../../../core/schema/migrate.js");
  let p = migrate(emptyPlan());
  p.accounts = [{ id: "chk", name: "Checking", type: "checking", balance: 2000 }, { id: "brk", name: "Index funds", type: "brokerage", balance: 4000 }];
  p.expenses = [{ id: "rent", name: "Rent", category: "housing", amount: 1000, period: "monthly", essential: true }];
  const first = structuredClone(p);
  let root;
  const draw = () => { root = new FakeElement("main"); render(root, { ui, fmt: { ...fmt, today: () => "2026-11-13" }, plan: p, route: { rest: [], query: {} }, computeOf: () => null,
    store: { get: () => p, update: (fn) => { const d = structuredClone(p); fn(d); p = d; draw(); } } }); };
  draw();
  const chip = (t) => root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === t);
  assert.equal(chip("6").getAttribute("aria-pressed"), "true", "the plan's 6 is the chip that is on");
  // (e3-P6) the four chips are short, so they sit on one line at 320 px and the filled button below does not move down
  const aim = root.all().find((e) => e.dataset?.choice === "aim");
  assert.deepEqual(aim.all().filter((e) => e.tagName === "BUTTON").map(textOf), ["3", "6", "12", "Type my own"]);
  assert.match(textOf(root), /Your usable cash covers 2 months of the bills you have to pay; the plan aims for 6\. \$4,​?000 more in savings gets you there\./);
  chip("3").dispatch("click");   // (e3-P6: the chips say the number alone, under "Months to aim for:")
  const { assumptions: a1, ...rest1 } = p, { assumptions: a0, ...rest0 } = first;
  assert.deepEqual(rest1, rest0, "nothing else in the plan moved");
  assert.deepEqual(a1, { ...a0, emergencyMonths: 3 });
  assert.match(textOf(root), /the plan aims for 3\. .*Aiming for 3 months now\. Undo/);
  const where = root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "where");
  assert.equal(where.hasAttribute("open"), false, "Where the money is stays shut");
  assert.match(textOf(where.querySelector("summary")), /^Where the money is/);
  chip("Undo").dispatch("click");
  assert.equal(p.assumptions.emergencyMonths, 6);
  assert.match(textOf(root), /Back to 6 months, as before\./);
  // the tiles: what is new only (the months and the target are said once, above)
  assert.doesNotMatch(textOf(root), /Months of bills covered|Emergency fund target|The target is/);
});

// ---- usability batch uz, track z3 (p3-liquidity-first, j93, p3-empty-pages-heading-sentence) ------------------------------------
test("ifCounted: the answer with that goal counted as the emergency fund; added is what the goal claimed", async () => {
  const { ifCounted } = await import("./compute.js");
  const p = emptyPlan();
  p.accounts = [{ id: "chk", name: "Checking", type: "checking", balance: 1000 }, { id: "sav", name: "Savings", type: "savings", balance: 5000 }];
  p.expenses = [{ id: "rent", name: "Rent", category: "housing", amount: 1000, period: "monthly", essential: true }];
  p.goals = [{ id: "g", name: "Rainy day", target: 5000, fundedBy: ["sav"], priority: 1 }];
  const d = compute(p, {});
  const c = ifCounted(p, {}, "g");
  assert.equal(d.earmarked, 5000);
  assert.deepEqual(c, { now: 6000, runwayMonths: 6, status: "ok", added: 5000 });
  assert.equal(p.goals[0].isEmergencyFund, undefined, "the plan is not changed");
  assert.deepEqual(ifCounted(p, {}, "none"), { now: d.now, runwayMonths: d.runwayMonths, status: d.status, added: 0 });
});

test("uz-z3: the empty page in one short sentence; the goal question in the first card; one 'More on this' row to Stress tests", async () => {
  const { renderPage } = await import("../../../qa/fixtures/fake-dom.mjs");
  const view = new URL("./view.js", import.meta.url).href;
  const e = await renderPage(view, emptyPlan(), "2026-11-13");
  assert.match(e.text(), /Add your accounts and your expenses, and this page says how many months of bills your cash would cover\./);
  assert.ok(e.root.all().some((x) => x.tagName === "A" && x.textContent === "Add your expenses"), "the lede's word matches the button");
  const p = emptyPlan();
  p.accounts = [{ id: "chk", name: "Checking", type: "checking", balance: 1000 }, { id: "sav", name: "Savings", type: "savings", balance: 5000 }];
  p.expenses = [{ id: "rent", name: "Rent", category: "housing", amount: 1000, period: "monthly", essential: true }];
  p.goals = [{ id: "g", name: "Rainy day", target: 5000, fundedBy: ["sav"], priority: 1 }];
  const r = await renderPage(view, p, "2026-11-13");
  const first = r.root.all().find((x) => x.tagName === "SECTION" && /months? covered/.test(x.textContent));
  assert.match(first.textContent, /The money in Savings is kept for your "Rainy day" goal, so it is not counted here\. Counting it, your cash would cover 6 months\./);
  const btn = first.all().find((x) => x.tagName === "BUTTON" && x.textContent === "Yes, count it as my emergency fund");
  assert.match(btn.className, /secondary/, "outlined: the question is not the page's main action");
  btn.click();
  assert.equal(r.saved.at(-1).goals[0].isEmergencyFund, true);
  const rows = r.root.all().find((x) => x.dataset?.links !== undefined);
  assert.deepEqual(rows.all().filter((x) => x.tagName === "A").map((a) => a.getAttribute("href")), ["#/scenarios/stress-tests"]);
  // covered: no question
  p.goals[0].isEmergencyFund = true;
  assert.doesNotMatch((await renderPage(view, p, "2026-11-13")).text(), /count it as my emergency fund/);
});
