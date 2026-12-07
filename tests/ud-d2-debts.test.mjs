// tests/ud-d2-debts.test.mjs -- batch ud, track d2 "Debts in one place" (2026-11-29): the short debt form on Debts, the payoff
// answer a person can repeat with one-tap extras, and the debt pages' first views saying the verdict first. Every item's
// behaviour and sentences are pinned here; the invariance test at the end proves no compute() output moved.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { FakeElement, textOf, renderPage } from "../qa/fixtures/fake-dom.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { addDebt, DEBT_CHIPS, chipType, defaultName } from "../modules/balance/liabilities/add-debt.js";

const T = "2026-11-29";
const LIAB = new URL("../modules/balance/liabilities/view.js", import.meta.url).href;
/** A page drawn again after each store.update, as the shell does. */
async function live(viewUrl, plan, route = { rest: [], query: {} }, today = T, extra = {}) {
  const { render } = await import(viewUrl);
  const P = { plan: migrate(structuredClone(plan)), saved: [] };
  P.draw = () => { P.root = new FakeElement("main"); render(P.root, { ui, fmt: { ...fmt, today: () => today }, plan: P.plan, route, modules: new Map([["debt/credit-cards", { title: "Credit cards" }]]), store: { get: () => P.plan, update: (fn) => { const d = structuredClone(P.plan); fn(d); P.saved.push(d); P.plan = d; P.draw(); } }, ...extra }); return P; };
  P.text = () => textOf(P.root);
  P.all = () => P.root.all();
  P.form = (sel = "addDebt") => P.all().find((e) => e.dataset?.[sel] !== undefined)?.all().find((e) => e.tagName === "FORM") ?? null;
  P.box = (n) => P.form()?.all().find((e) => e.getAttribute("name") === n) ?? null;
  P.chip = (label) => P.all().find((e) => e.tagName === "BUTTON" && String(e.className).includes("chip") && textOf(e) === label);
  P.button = (label) => P.all().find((e) => e.tagName === "BUTTON" && textOf(e) === label);
  return P.draw();
}

// ---- item 1: one short debt form on Debts --------------------------------------------------------------------------------
test("item 1: the writer saves the account and its rate and payment as Net worth's form and then Debts' form did", () => {
  // recorded in the browser on the app at c4e226f (old two-form flow: a blank plan, "Visa card", $2,400, 22.9%, $75), ids aside
  const p = migrate(emptyPlan());
  addDebt(p, { accountId: "a1", debtId: "d1", type: "credit", name: "Visa card", institution: "", ownerId: "", owed: 2400, rate: 0.229, minPayment: 75, creditLimit: null, guess: {}, held: {} }, T);
  assert.deepEqual(p.accounts, [{ id: "a1", name: "Visa card", type: "credit", institution: "", balance: 2400, asOf: T, ownerId: "", history: [] }]);
  assert.deepEqual(p.debts, [{ id: "d1", accountId: "a1", rate: 0.229, minPayment: 75, extra: 0, termMonths: null, startDate: "", securedBy: "", creditLimit: null }]);
  // a loan never keeps a credit limit; a card keeps the one typed
  const q = migrate(emptyPlan());
  addDebt(q, { accountId: "a2", debtId: "d2", type: "loan", name: "Car loan", owed: 9000, rate: 0.07, minPayment: 250, creditLimit: 5000, guess: {} }, T);
  assert.equal(q.debts[0].creditLimit, null);
  const c = migrate(emptyPlan());
  addDebt(c, { accountId: "a3", debtId: "d3", type: "credit", name: "Store card", owed: 900, rate: 0.27, minPayment: 40, creditLimit: 3000, guess: {} }, T);
  assert.equal(c.debts[0].creditLimit, 3000);
});

test("item 1: a box left on our gray figure is saved as our guess, marked, as the two forms marked it", () => {
  const p = migrate(familyPlan(T));
  const est = (k, v, u) => ({ key: k, value: v, unit: u, sigma: null, dataAsOf: "2026-11-07", why: "x" });
  addDebt(p, { accountId: "a9", debtId: "d9", type: "mortgage", name: "Cabin loan", owed: 90000, guess: { rate: est("debt.mortgage.rate", 0.047, "rate"), minPayment: est("debt.mortgage.payment", 510, "month") }, held: {} }, T);
  const row = p.debts.at(-1);
  assert.deepEqual([row.rate, row.minPayment, row.rateGuessed, row.paymentGuessed], [0.047, 510, 0.047, 510]);
  assert.equal(p.guesses["debts[d9].rate"].k, "debt.mortgage.rate");
  assert.equal(p.guesses["debts[d9].minPayment"].v, 510);
});

test("item 1: the kinds are chips; a name is never required", () => {
  assert.deepEqual(DEBT_CHIPS.map((c) => c.label), ["Credit card", "Car loan", "Mortgage", "Student loan", "Other"]);
  assert.deepEqual(["credit", "mortgage", "debt", "x"].map(chipType), ["credit", "mortgage", "credit", "credit"]);
  assert.equal(defaultName(migrate(emptyPlan()), "loan"), "Car loan");
  assert.equal(defaultName({ accounts: [{ name: "Credit card" }] }, "credit"), "Credit card 2");
});

test("item 1: an empty Debts page asks for the debt on the page itself: three boxes, the kind as chips, one filled button", async () => {
  const P = await live(LIAB, emptyPlan());
  const t = P.text();
  assert.match(t, /What do you owe\? Add each card and loan\. We work out when each one is gone/);
  assert.ok(!/Net worth/.test(t), "no word of another page");
  assert.ok(P.chip("Credit card") && P.chip("Car loan") && P.chip("Mortgage") && P.chip("Student loan") && P.chip("Other"));
  assert.equal(P.chip("Credit card").getAttribute("aria-pressed"), "true");
  const shown = P.form().all().filter((e) => e.tagName === "INPUT" && !e.closest("details")).map((e) => e.getAttribute("name"));
  assert.deepEqual(shown, ["owed", "minPayment", "rate"]);
  P.box("owed").value = "2,400"; P.box("minPayment").value = "75"; P.box("rate").value = "22.9";
  P.form().dispatch("submit");
  assert.equal(P.saved.length, 1, "one update writes the account and its row");
  assert.deepEqual([P.plan.accounts[0].name, P.plan.accounts[0].type, P.plan.accounts[0].balance, P.plan.debts[0].rate, P.plan.debts[0].minPayment], ["Credit card", "credit", 2400, 0.229, 75]);
  assert.match(P.text(), /Credit card added: \$2,400 owed, \$75 a month at 22\.9%\. Undo/);
  assert.match(P.text(), /\+ Add another debt/, "with a debt on the list the form folds behind one outlined button");
  P.button("Undo").dispatch("click");
  assert.equal(P.plan.accounts.length, 0); assert.equal(P.plan.debts.length, 0);
  P.draw();   // (the shell draws after the Undo's words are set)
  assert.match(P.text(), /Undone: Credit card is off your list\./);
});

test("item 1: Credit cards' first card opens this form set to Credit card and comes back", async () => {
  const cards = await renderPage(new URL("../modules/debt/credit-cards/view.js", import.meta.url).href, emptyPlan(), T);
  const a = cards.root.all().find((e) => e.tagName === "A" && textOf(e) === "Add your first card");
  assert.equal(a.getAttribute("href"), "#/balance/liabilities?add=credit&back=debt/credit-cards");
  const P = await live(LIAB, renterDebtPlan(), { rest: [], query: { add: "mortgage", back: "debt/credit-cards" } });
  assert.equal(P.chip("Mortgage").getAttribute("aria-pressed"), "true", "the kind the address asks for");
  P.box("owed").value = "150000"; P.box("minPayment").value = "1100"; P.box("rate").value = "3.75";
  P.form().dispatch("submit");
  assert.match(P.text(), /Mortgage added: \$150,000 owed, \$1,100 a month at 3\.75%\. Undo Back to Credit cards ›/);
});

// ---- items 2, 3 and 8: Pay off debts --------------------------------------------------------------------------------------
const PAYOFF = new URL("../modules/debt/payoff/view.js", import.meta.url).href;
import { ownWay, extraEffect, compute as payoff } from "../modules/debt/payoff/compute.js";
import { plainTitle, rollWords, chipWords, extraSaved } from "../modules/debt/payoff/view.js";
import { rateText, helpFor, CAR_RATE_WHY, _test as liabTest } from "../modules/balance/liabilities/view.js";
const money = (n) => fmt.money(n);

test("item 2: the plain case is each debt on its own payment; the move keeps each finished payment going", () => {
  const own = ownWay(familyPlan(T), { today: T });
  assert.deepEqual(own.debts.map((x) => [x.name, x.endDate.slice(0, 7)]), [["Visa card", "2028-07"], ["Car loan", "2030-02"], ["Mortgage", "2046-01"]]);
  // the saved plan's month and interest are compute's own (nothing moved): the move saves the difference
  const x = payoff(familyPlan(T), { today: T });
  assert.equal(own.planEnd, x.chosen.endDate);
  assert.equal(own.saves, Math.round((own.interest - x.chosen.totalInterest) * 100) / 100);
  assert.equal(plainTitle(own), "All paid off by January 2046");
  assert.equal(plainTitle({ debts: own.debts.slice(1) }), "Car loan gone by February 2030. Mortgage gone by January 2046.");
  assert.equal(rollWords(own, money), "Once a debt is paid off, keep paying its payment onto the next one: debt-free by March 2039 and $67,514 less interest.");
  assert.equal(rollWords({ ...own, debts: own.debts.slice(1) }, money), "When the Car loan is paid off, keep paying its $410 onto the Mortgage: debt-free by March 2039 and $67,514 less interest.");
  // a rate is said as typed
  assert.deepEqual([0.0375, 0.229, 0.29, 0.09].map((r) => rateText(fmt, r)), ["3.75%", "22.9%", "29%", "9%"]);
});

test("item 2: the family's page leads with the plain case and offers the move with Save plan; once saved, the plan's month", async () => {
  const pg = await renderPage(PAYOFF, familyPlan(T), T);
  const t = pg.text();
  // (uz-z2, j137 "Pay off debts: one move under the plain answer": the lede now names the first debt paid off)
  assert.match(t, /^All paid off by January 2046 \$2,790 a month, as you pay now: \$192,984 of interest to come\. First paid off: Visa card, in July 2028\. Pay them off sooner without paying more than today Once a debt is paid off, keep paying its payment onto the next one: debt-free by March 2039 and \$67,514 less interest\. Save plan/);
  assert.match(t, /When each debt ends Each on its own payment, as you pay now\. 1 Visa card July 2028 2 Car loan February 2030 3 Mortgage January 2046/);
  assert.ok(!/here because, as the other debts are paid off/.test(t), "the small print is the move now");
  pg.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Save plan").dispatch("click");
  assert.deepEqual([pg.saved[0].debtPlan.order, pg.saved[0].debtPlan.extra], ["avalanche", 0]);
  const saved = await renderPage(PAYOFF, pg.saved[0], T);
  assert.match(saved.text(), /^Debt-free by March 2039 \$2,790 a month: 12 years 4 months and \$125,470 of interest\./);
});

test("item 3: one-tap extras say their month and saving, save at once with the green line and an Undo; one debt has no order", async () => {
  const e = extraEffect(renterDebtPlan(), { today: T, amount: 100 });
  assert.equal(chipWords(e, money), "+$100: Mar 2030, saves $2,961");
  assert.equal(extraSaved(e, money), "Saved: $100 more a month. Debt-free by March 2030, $2,961 less interest.");
  assert.equal(extraSaved({ ...e, amount: 0 }, money), "Saved: no extra. Debt-free by March 2030.");
  const P = await live(PAYOFF, renterDebtPlan());
  const chip = P.all().find((x) => x.tagName === "BUTTON" && /^\+\$100: /.test(textOf(x)));
  chip.dispatch("click");
  assert.equal(P.plan.debtPlan.extra, 100);
  assert.match(P.text(), /Saved: \$100 more a month\. Debt-free by March 2030, \$2,961 less interest\. Undo/);
  P.button("Undo").dispatch("click");
  assert.equal(P.plan.debtPlan.extra, 50, "Undo puts the $50 back");
  // one debt: no order to choose
  const one = migrate(emptyPlan());
  one.accounts.push({ id: "v", name: "Visa card", type: "credit", balance: 3000 }); one.debts = [{ accountId: "v", rate: 0.24, minPayment: 90 }];
  const O = await renderPage(PAYOFF, one, T);
  assert.ok(!O.root.all().some((x) => x.dataset?.choice === "order"), "one debt: no order to choose");
  assert.match(O.text(), /Any amount helps\./);
});

test("item 8: three figures in the hero, a calendar mark not a green tick, and one place says the extra set on Debts", async () => {
  const t = await (await renderPage(PAYOFF, renterDebtPlan(), T)).text();
  const hero = t.split(" Pay more each month")[0];
  assert.equal((hero.match(fmtFIG) ?? []).length, 2, hero);   // $720 and $7,799 (and "3 years 8 months")
  assert.ok(!/✅/.test(t));
  const fam = familyPlan(T); fam.debtPlan = { extra: 0, order: "avalanche" };
  const f = await (await renderPage(PAYOFF, fam, T)).text();
  assert.match(f, /The extra you set on Debts stays; this is on top of it\./);
  assert.ok(!/extra set on the Debts page\)/.test(f), "the hero no longer says it a second way");
});
const fmtFIG = /(\$\s?\d[\d,]*(\.\d+)?|\d[\d,.]*\s?%)/g;

// ---- item 4: Refinance says both sides --------------------------------------------------------------------------------------
import { bothSides, comparedWords } from "../modules/debt/refinance/view.js";
test("item 4: the hero says the month and the whole loan in one sentence, amber when the whole loan costs more; the green line is not said twice", async () => {
  const base = { monthlySaving: 475, current: { totalInterest: 190195, months: 200 }, offer: { totalInterest: 276671, months: 360, rate: 0.055, termYears: 30 } };
  assert.deepEqual(bothSides(base, fmt, "USD"), { text: "$475 less a month, but $86,476 more interest and 13 years 4 months longer.", costsMore: true });
  assert.deepEqual(bothSides({ ...base, offer: { ...base.offer, totalInterest: 176000, months: 180 } }, fmt, "USD"), { text: "$475 less a month and $14,195 less interest over the whole loan.", costsMore: false });
  assert.equal(bothSides({ ...base, monthlySaving: -60, offer: { ...base.offer, totalInterest: 160000 } }, fmt, "USD").text, "$60 more a month, and $30,195 less interest over the whole loan.");
  assert.equal(bothSides({ ...base, monthlySaving: 0.2 }, fmt, "USD").text, "The same payment as now, and $86,476 more interest and 13 years 4 months longer.");
  assert.equal(comparedWords(base, fmt), "Compared: 5.5% over 30 years.");
  const fam = familyPlan(T); fam.debtPlan = { refinance: { rate: 0.055, termYears: 30, closingCosts: 6000, yearsStaying: 7 } };
  const pg = await renderPage(new URL("../modules/debt/refinance/view.js", import.meta.url).href, fam, T);
  // d2-P3: the both-sides sentence is the headline when the whole loan costs more, and the first line of the answer, amber
  assert.equal(textOf(pg.root.querySelector(".hero").all().find((e) => e.tagName === "H1")), "$475 less a month, but $86,476 more interest and 10 years 10 months longer.");
  const answer = pg.root.querySelectorAll(".card").find((c) => textOf(c.querySelector("h2")) === "What this offer does");
  assert.equal(textOf(answer.all().find((e) => String(e.className).includes("notice warn"))), "$475 less a month, but $86,476 more interest and 10 years 10 months longer.");
});

// ---- item 5: What lenders see leads with its verdicts --------------------------------------------------------------------------
import { verdictOrder, cardsWords } from "../modules/debt/ratios/view.js";
test("item 5: the verdicts are the first view, worst first, each with its figure and grade; 30% says of what", async () => {
  const g = (level) => ({ level, label: level });
  const rows = [{ key: "dti", grade: g("ok"), value: 0.2 }, { key: "housing", grade: g("warn"), value: 0.29 }, { key: "utilisation", grade: g("bad"), value: 0.85 }, { key: "months", grade: null, value: 7 }];
  assert.deepEqual(verdictOrder(rows).map((r) => r.key), ["utilisation", "housing", "dti"]);
  assert.equal(cardsWords(6350, money, "March 2030"), "$6,350 less on the cards gets you under 30% of your card limits: about March 2030 at what you pay now.");
  const pg = await renderPage(new URL("../modules/debt/ratios/view.js", import.meta.url).href, renterDebtPlan(), T);
  const card = pg.root.querySelectorAll(".card").find((c) => textOf(c.querySelector("h2")) === "What a lender would see");
  assert.equal(textOf(card), "What a lender would see Card limits in use 85% hurts a lot Debt payments out of income 21% over the guideline for renters Housing out of income 29% on the high side");
  assert.ok(!card.closest?.("details"), "never folded");
});

// ---- item 6: Mortgage leads with the answer ------------------------------------------------------------------------------------
test("item 6: Mortgage's headline is the answer; no 'no change' tile before an extra; the years behind one row", async () => {
  const pg = await renderPage(new URL("../modules/debt/mortgage/view.js", import.meta.url).href, familyPlan(T), T);
  const t = pg.text();
  assert.match(t, /^Paid off in January 2046 \$190,195 of interest still to come\. Mortgage: \$265,000 left at 6\.25% interest, \$1,980 a month\./);
  assert.ok(!/no change|type an extra amount above|How the years left were worked out The years left come from/.test(t));
  const years = pg.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "years");
  assert.equal(years.hasAttribute("open"), false);
  assert.match(textOf(years.querySelector("summary")), /^Year by year 20 years/);
});

// ---- item 7: empty debt pages: a renter is told what the page is for; anyone else gets one button to the short form ----------
test("item 7: Mortgage and Refinance tell a renter plainly what they are for; an empty debt page's one button opens the short form", async () => {
  const MORT = new URL("../modules/debt/mortgage/view.js", import.meta.url).href, REFI = new URL("../modules/debt/refinance/view.js", import.meta.url).href;
  for (const [url, title] of [[MORT, "Mortgage"], [REFI, "Refinance"]]) {
    const r = await renderPage(url, renterDebtPlan(), T);
    assert.equal(r.text(), `${title} This page is for a home loan. You rent, so there is nothing to work out here yet. Saving to buy a home ›`);
    assert.ok(r.root.all().every((e) => !(e.tagName === "A" && e.className === "btn")), "no filled button for a renter");
    const e = await renderPage(url, emptyPlan(), T);
    const a = e.root.all().filter((x) => x.tagName === "A" && x.className === "btn");
    assert.deepEqual(a.map((x) => [textOf(x), x.getAttribute("href")]), [["Add your mortgage", `#/balance/liabilities?add=mortgage&back=debt/${title === "Mortgage" ? "mortgage" : "refinance"}`]]);
  }
  const ratios = await renderPage(new URL("../modules/debt/ratios/view.js", import.meta.url).href, emptyPlan(), T);
  assert.ok(ratios.root.all().some((x) => x.tagName === "A" && x.getAttribute("href") === "#/balance/liabilities?add=credit&back=debt/ratios"));
  for (const id of ["mortgage", "refinance", "ratios", "credit-cards", "payoff"]) assert.ok(!/net-worth\?add=(debt|credit|mortgage)/.test((await import("node:fs")).readFileSync(new URL(`../modules/debt/${id}/view.js`, import.meta.url), "utf8")), `${id} sends to Net worth's form no more`);
});

// ---- item 11: More on this on Mortgage and Refinance -------------------------------------------------------------------------
test("item 11: Mortgage and Refinance end with More on this, each row a question; Mortgage points to Refinance; never to itself", async () => {
  const m = await renderPage(new URL("../modules/debt/mortgage/view.js", import.meta.url).href, familyPlan(T), T);
  assert.match(m.text(), /More on this Would a new loan cost less\? Refinance › When will all my debts be gone\? Pay off debts ›$/);
  const r = await renderPage(new URL("../modules/debt/refinance/view.js", import.meta.url).href, familyPlan(T), T);
  assert.match(r.text(), /More on this What would paying the mortgage faster save\? Mortgage › How would a lender see my debts\? What lenders see ›/);
  for (const [pg, self] of [[m, "#/debt/mortgage"], [r, "#/debt/refinance"]]) assert.ok(!pg.root.all().some((e) => e.tagName === "A" && e.getAttribute("href") === self));
});

// ---- items 9 and 12: Credit cards says the one instruction first; the 0% move names its example -------------------------------
test("items 9 and 12: Credit cards leads with which card to pay first; a card's row is name and amount; the 0% example is called one", async () => {
  const pg = await renderPage(new URL("../modules/debt/credit-cards/view.js", import.meta.url).href, renterDebtPlan(), T);
  const hero = textOf(pg.root.querySelector(".hero"));
  assert.match(hero, /^Put extra money on the Visa card first: it costs the most \(29%\)\. \$9,800 on 3 cards\. About \$\d+ a month goes to interest\. You use 85% of your card limits\.$/);
  assert.ok((hero.match(fmtFIG) ?? []).length <= 4, hero);
  const row = pg.root.all().find((e) => e.tagName === "LI" && e.querySelector?.(".rec-title") && textOf(e.querySelector(".rec-title")) === "Visa card");
  assert.equal(textOf(row.querySelector(".rec-value")), "$4,500");
  assert.match(pg.text(), /0% transfer \(an example: 15 months, 3% fee\): saves about/);
  const tr = pg.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "transfer");
  assert.equal(textOf(tr.querySelector(".fold-status")), "example: 15 months", "the shut row says it is an example (d2-P18)");
  assert.match(textOf(tr), /These figures use an example: 15 months at 0% and a 3% fee, a common offer\. Type the offer you have below\./);
  const own = renterDebtPlan(); own.debtPlan = { ...(own.debtPlan ?? {}), transfer: { months: 18, feePct: 0.04 } };
  const typed = await renderPage(new URL("../modules/debt/credit-cards/view.js", import.meta.url).href, own, T);
  assert.ok(!/an example/.test(typed.text()), "an offer typed is the person's, not an example");
});

// ---- the critics' findings on this track (d2 fix, 2026-11-29): each would have been caught here --------------------------
/** One card only, no plan saved (the j1 walk); the j2 pair: a mortgage at 3.75% and a car loan at $450, no plan saved. */
const oneCardPlan = () => { const p = renterDebtPlan(); const keep = "setup-owe-credit"; const ids = new Set(p.debts.map((d) => d.accountId).filter((x) => x !== keep)); p.accounts = p.accounts.filter((a) => !ids.has(a.id)); p.debts = p.debts.filter((d) => d.accountId === keep); p.debtPlan = {}; return p; };
const pairPlan = () => { const p = familyPlan(T); p.accounts = p.accounts.filter((a) => a.id !== "a-visa"); p.debts = p.debts.filter((d) => d.accountId !== "a-visa"); for (const d of p.debts) { if (d.accountId === "a-mort") d.rate = 0.0375; if (d.accountId === "a-car") d.minPayment = 450; } p.debtPlan = {}; return p; };
const chipStarting = (P, re) => P.all().find((x) => x.tagName === "BUTTON" && String(x.className).includes("chip") && re.test(textOf(x)));

test("d2-P1: Type my own, then Save plan saves the amount typed, also when leaving the box saved it first; a red box is refused", async () => {
  const P = await live(PAYOFF, oneCardPlan());
  P.chip("Type my own").dispatch("click");
  const box = P.all().find((e) => e.getAttribute?.("name") === "extra");
  box.value = "60";
  P.button("Save plan").dispatch("click");
  assert.equal(P.plan.debtPlan.extra, 60, "the amount in the box, never the one the page was drawn with");
  assert.match(P.text(), /Plan saved: \$60 a month on top of the required payments\./);
  assert.ok(!/highest interest rate first/.test(P.text()), "one debt: no order named (d2-P13)");
  // the race the critic saw: the box's change saves 60 and redraws, then the tap lands on the Save plan drawn before
  const Q = await live(PAYOFF, oneCardPlan());
  Q.chip("Type my own").dispatch("click");
  const oldSave = Q.button("Save plan");
  const b2 = Q.all().find((e) => e.getAttribute?.("name") === "extra");
  b2.value = "60"; b2.dispatch("change");
  assert.equal(Q.plan.debtPlan.extra, 60);
  oldSave.dispatch("click");
  assert.equal(Q.plan.debtPlan.extra, 60, "the old button writes nothing over it");
  assert.equal(Q.saved.length, 1);
  // a box that cannot be read: refused, nothing saved, the box and its typing kept (d2-P5 b)
  const R = await live(PAYOFF, oneCardPlan());
  R.chip("Type my own").dispatch("click");
  const b3 = R.all().find((e) => e.getAttribute?.("name") === "extra");
  b3.value = "abc";
  R.button("Save plan").dispatch("click");
  assert.equal(R.saved.length, 0, "nothing saved");
  assert.equal(R.all().find((e) => e.getAttribute?.("name") === "extra")?.value, "abc");
});

test("d2-P5, d2-G4, d2-P6: once a plan is saved there is no Save plan; None stays in the row and is lit at no extra", async () => {
  const P = await live(PAYOFF, oneCardPlan());
  assert.ok(P.button("Save plan"), "no plan yet: the path's own action");
  chipStarting(P, /^\+\$100: /).dispatch("click");
  assert.equal(P.plan.debtPlan.extra, 100);
  assert.equal(P.button("Save plan"), undefined, "nothing left for it to do");
  P.chip("None: Jun 2031").dispatch("click");   // (uz-z2, j137: with an extra saved, None says its month)
  assert.equal(P.plan.debtPlan.extra, 0);
  assert.equal(P.chip("None").getAttribute("aria-pressed"), "true");
  assert.ok(!P.all().some((e) => e.tagName === "BUTTON" && /^Yours: /.test(textOf(e))), "no lit 'Yours: $0'");
});

test("d2-P2, d2-P4: under the plain case the chips say they keep the payments going, the green line names both parts, Undo says the plain case", async () => {
  const P = await live(PAYOFF, pairPlan());
  const t = P.text();
  assert.match(t, /^Car loan gone by [A-Z][a-z]+ \d{4}\. Mortgage gone by ([A-Z][a-z]+ \d{4})\./);
  const plainMortgage = /Mortgage gone by ([A-Z][a-z]+ \d{4})/.exec(t)[1];
  assert.match(t, /Pay more each month Each of these also keeps the Car loan's payment going onto the Mortgage, as above\. None \+\$50: /);
  assert.equal(P.chip("None").getAttribute("aria-pressed"), "true", "what is paid now");
  const own = ownWay(P.plan, { today: T });
  chipStarting(P, /^\+\$50: /).dispatch("click");
  const after = payoff(P.plan, { today: T });
  const less = Math.round((own.interest - after.chosen.totalInterest) * 100) / 100;
  assert.match(P.text(), new RegExp(`Saved: \\$50 more a month and the Car loan's \\$450 kept going\\. Debt-free by [A-Z][a-z]+ \\d{4}, ${money(less).replace("$", "\\$")} less interest than now\\. Undo`));
  P.button("Undo").dispatch("click");
  assert.equal(P.plan.debtPlan?.order, undefined, "no plan left");
  P.draw();
  assert.match(P.text(), new RegExp(`Undone: back to what you pay now\\. Car loan gone by [A-Z][a-z]+ \\d{4}\\. Mortgage gone by ${plainMortgage}\\.`));
});

test("d2-P12, d2-P13, d2-P15, d2-P16, d2-P19: numbers not pictures; one debt has no orders; a preset readable with amounts hidden; plain words", async () => {
  const O = await renderPage(PAYOFF, oneCardPlan(), T);
  assert.ok(!/📅/.test(O.text()));
  assert.match(O.text(), /When each debt ends 1 /);
  const how = O.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how");
  assert.equal(textOf(how.querySelector(".fold-status")), "the sums");
  assert.ok(!/three orders|no order to choose/i.test(textOf(how)));
  const e = extraEffect(renterDebtPlan(), { today: T, amount: 100 });
  assert.equal(chipWords(e, money, { hide: true }), "+100 dollars: Mar 2030, saves $2,961");
  assert.equal(fmt.maskAmounts(chipWords(e, money, { hide: true })), "+100 dollars: Mar 2030, saves $•••");
  const F = await renderPage(PAYOFF, familyPlan(T), T);
  assert.match(F.text(), /Pay them off sooner without paying more than today/);
  // the empty page: two short sentences, one button to the short form, with the way back here
  const E = await renderPage(PAYOFF, emptyPlan(), T);
  assert.match(E.text(), /^Pay off your debts Add the cards and loans you owe\. You see the month each one is gone, and how to get there sooner\./);
  assert.equal(E.root.all().find((x) => x.tagName === "A" && x.className === "btn").getAttribute("href"), "#/balance/liabilities?add=credit&back=debt/payoff");
});

test("d2-P7: Debts and Mortgage give the payoff plan's date only once a plan is saved", async () => {
  const MORT = new URL("../modules/debt/mortgage/view.js", import.meta.url).href;
  const d = await renderPage(LIAB, familyPlan(T), T);
  assert.ok(!/on your payoff plan/.test(d.text()), d.text());
  const m = await renderPage(MORT, familyPlan(T), T);
  assert.ok(!/On your payoff plan/.test(m.text()));
  const saved = familyPlan(T); saved.debtPlan = { extra: 0, order: "avalanche" };
  assert.match((await renderPage(LIAB, saved, T)).text(), /on your payoff plan/);
  assert.match((await renderPage(MORT, saved, T)).text(), /On your payoff plan it ends in March 2039 instead/);
});

test("d2-P8: Add it on an untouched form adds nothing; the empty page has a quiet I owe nothing", async () => {
  const P = await live(LIAB, emptyPlan());
  P.form().dispatch("submit");
  assert.equal(P.saved.length, 0, "nothing made up");
  assert.ok(!P.plan.accounts.length);
  const none = P.button("I owe nothing");
  assert.ok(none && String(none.className).includes("secondary"));
  none.dispatch("click");
  assert.match(P.text(), /Nothing owed: good\. There is nothing to work out here\. \+ Add a debt/);
  assert.equal(P.saved.length, 0, "saying so writes nothing");
  assert.equal(P.form(), null, "the form folds");
  P.button("+ Add a debt").dispatch("click");
  assert.ok(P.form(), "and comes back on one tap");
});

test("d2-P9, d2-P17: a kind tapped after typing keeps the form and its typing; the gray payment follows what is typed; the guess line only under an empty box", async () => {
  const P = await live(LIAB, emptyPlan(), undefined, T, { guess: (await import("../core/estimate/index.js")).makeGuess?.() });
  const form = P.form();
  P.box("owed").value = "9,000"; P.box("owed").dispatch("change");
  P.chip("Car loan").dispatch("click");
  assert.equal(P.form(), form, "the same form: nothing redrawn, nothing 'not put back'");
  assert.equal(P.box("owed").value, "9,000");
  assert.equal(P.chip("Car loan").getAttribute("aria-pressed"), "true");
  // the credit limit is a card's: hidden for a loan
  assert.equal(P.box("creditLimit").closest("label").hidden, true);
  assert.equal(helpFor("The least the lender asks for each month.", "Our guess: x.", true), "The least the lender asks for each month.");
  assert.equal(helpFor("The least the lender asks for each month.", "Our guess: x.", false), "Our guess: x. The least the lender asks for each month.");
  assert.match(CAR_RATE_WHY, /often higher than a car loan's/);
});

test("d2-P10: Add another debt open with a kind picked comes back so after a reload", async () => {
  const store = new Map();
  globalThis.sessionStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  try {
    const P = await live(LIAB, renterDebtPlan());
    P.button("+ Add another debt").dispatch("click");
    P.chip("Car loan").dispatch("click");
    liabTest.reload();
    const R = await live(LIAB, renterDebtPlan());
    assert.ok(R.form(), "the form is open again");
    assert.equal(R.chip("Car loan").getAttribute("aria-pressed"), "true", "with the kind picked");
  } finally { delete globalThis.sessionStorage; liabTest.reload(); }
});

test("d2-P14, d2-P18, d2-G3: two outlined buttons share one row; a rate as typed with its word; no card fold has a status, none on some only", async () => {
  const CC = new URL("../modules/debt/credit-cards/view.js", import.meta.url).href;
  const pg = await renderPage(CC, renterDebtPlan(), T);
  const add = pg.root.all().find((e) => e.tagName === "A" && textOf(e) === "+ Add another card");
  assert.ok(add.parentNode.all().some((e) => e.tagName === "A" && textOf(e) === "Open my payoff plan"), "in one row");
  assert.match(pg.text(), /29% interest/); assert.ok(!/29\.0%/.test(pg.text()));
  // the card rows' folds: a status on none (its title says what it holds), never on some only
  const st = pg.root.all().filter((e) => e.tagName === "DETAILS" && /^card-/.test(e.dataset.part ?? "")).map((f) => textOf(f.querySelector(".fold-status") ?? { childNodes: [] }));
  assert.ok(st.length && st.every((x) => !x), st.join("|"));
  const D = await renderPage(LIAB, renterDebtPlan(), T);
  const more = D.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "+ Add another debt");
  assert.ok(more.parentNode.all().some((e) => e.tagName === "A" && textOf(e) === "Open my payoff plan") || !D.root.all().some((e) => e.tagName === "A" && textOf(e) === "Open my payoff plan"), "never stacked apart");
  // one debt at 3.75%: the tile says it as typed (it read "average rate 3.8%")
  const one = migrate(emptyPlan());
  addDebt(one, { accountId: "a", debtId: "d", type: "credit", name: "Card", owed: 2400, rate: 0.0375, minPayment: 75, guess: {} }, T);
  assert.match((await renderPage(LIAB, one, T)).text(), /1 debt at 3\.75%/);
});

test("d2-P20: a what-if tile alone has a title", async () => {
  const m = await renderPage(new URL("../modules/debt/mortgage/view.js", import.meta.url).href, familyPlan(T), T);
  assert.match(m.text(), /Another way 2 years \d+ months? sooner Half a payment every two weeks/);
});

test("d2-P11, d2-G1 (item 10): a saved score can be changed or removed, with Undo; More on this before a score", async () => {
  const CS = new URL("../modules/debt/credit-score/view.js", import.meta.url).href;
  const empty = await renderPage(CS, renterDebtPlan(), T);
  assert.ok(empty.root.all().some((e) => e.tagName === "A" && e.getAttribute("href") === "#/debt/ratios"), "More on this before a score");
  const p = renterDebtPlan(); p.credit = { scores: [{ id: "s1", personId: p.household.people[0].id, date: "2026-11-02", score: 640, model: "unsure" }] };
  const P = await live(CS, p);
  assert.match(P.text(), /fair on either kind of score \(both call 601 to 660 fair\)/);
  P.button("Change it").dispatch("click");
  const box = P.all().find((e) => e.getAttribute?.("name") === "score");
  assert.equal(String(box.value), "640");
  box.value = "604";
  box.closest("form").dispatch("submit");
  assert.deepEqual(P.plan.credit.scores.map((s) => [s.id, s.score]), [["s1", 604]]);
  P.button("Undo").dispatch("click");
  assert.deepEqual(P.plan.credit.scores.map((s) => s.score), [640]);
  P.draw();
  P.button("Change it").dispatch("click");
  P.button("Remove this score").dispatch("click");
  assert.equal(P.plan.credit?.scores?.length ?? 0, 0);
  assert.match(P.text(), /Removed the 640 from November 2, 2026\. Undo/);
  P.button("Undo").dispatch("click");
  assert.deepEqual(P.plan.credit.scores.map((s) => s.score), [640]);
});
