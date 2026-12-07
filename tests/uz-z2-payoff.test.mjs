// tests/uz-z2-payoff.test.mjs -- batch uz, track z2 (job j137, findings j1-payoffhead, j1-savebtn, p4-payoff-headline-mortgage,
// p4-payoff-chip-vs-headline, p4-payoff-saveplan-no-undo, kit j84): Pay off debts keeps its plain headline and puts one move
// under it with one commit; the chips read against a dated None; the list is numbered in the order the debts end; every
// "More on this" row names its page. Drawn through the fake DOM at 2026-11-13, redrawn after each save as the shell does.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { noFilledReason } from "../qa/first-view-lib.mjs";
import { compute } from "../modules/debt/payoff/compute.js";
import nbaMod from "../modules/overview/next-best-action/module.js";
import ccMod from "../modules/debt/credit-cards/module.js";
import mortMod from "../modules/debt/mortgage/module.js";
import ratiosMod from "../modules/debt/ratios/module.js";

const T = "2026-11-13";
const VIEW = new URL("../modules/debt/payoff/view.js", import.meta.url).href;
const MENU = new Map([["overview/next-best-action", nbaMod], ["debt/credit-cards", ccMod], ["debt/mortgage", mortMod], ["debt/ratios", ratiosMod]].map(([k, m]) => [k, { title: m.title }]));
// Next best action says: pay the costly debt, with $487.40 left over a month (the j1 walk's figures)
const OFFER = { "overview/next-best-action": () => ({ ready: true, next: { id: "high-debt" }, spare: { monthly: 487.4 }, steps: [] }) };

async function live(plan, { computeOf = {} } = {}) {
  const { render } = await import(VIEW);
  const P = { plan: migrate(structuredClone(plan)), saved: [] };
  P.draw = () => {
    P.root = new FakeElement("main");
    render(P.root, { ui, fmt: { ...fmt, today: () => T }, plan: P.plan, route: { rest: [], query: {} }, modules: MENU,
      computeOf: (k, params = {}) => (computeOf[k] ? computeOf[k](P.plan, { today: T, ...params }) : null),
      store: { get: () => P.plan, update: (fn) => { const d = structuredClone(P.plan); fn(d); P.saved.push(d); P.plan = d; P.draw(); } } });
    return P;
  };
  P.text = () => textOf(P.root);
  P.all = () => P.root.all();
  P.buttons = () => P.all().filter((e) => e.tagName === "BUTTON");
  P.chips = () => P.buttons().filter((e) => String(e.className).includes("chip") && e.closest("[data-choice]")?.dataset.choice === "extra");
  P.hero = () => textOf(P.root.querySelector(".hero"));
  return P.draw();
}
// a button drawn filled, outside every shut part, as a person sees it
const filled = (P) => P.buttons().filter((e) => !/secondary|chip/.test(e.className) && !e.closest("details:not([open])"));
const insideShut = (e) => { for (let n = e.parentNode; n; n = n.parentNode) if (n.tagName === "DETAILS" && !n.hasAttribute("open")) return true; return false; };

// one card, $5,000 at 20%, $150 a month (modules/debt/payoff/module.test.mjs oneCard()), no plan saved yet
function oneCard() {
  const p = emptyPlan();
  p.accounts.push({ id: "visa", name: "Credit cards", type: "credit", balance: -5000 });
  p.debts = [{ accountId: "visa", rate: 0.2, minPayment: 150 }];
  return p;
}

test("the offer: the plain headline, then one move with one filled button 'Save plan: $480 a month'; the other amounts one tap away", async () => {
  const P = await live(oneCard(), { computeOf: OFFER });
  const d = compute(P.plan, { today: T });
  assert.match(P.hero(), /^Debt-free by [A-Z][a-z]+ \d{4} \$150 a month, as you pay now: \d+ years?( \d+ months?)? and \$[\d,]+ of interest\.$/);
  assert.match(P.hero(), new RegExp(`as you pay now: .* and \\${fmt.money(d.chosen.totalInterest)} of interest`));
  const f = filled(P);
  assert.equal(f.length, 1, f.map(textOf).join(" | "));
  assert.match(textOf(f[0]), /^Save plan: \$480 a month$/);
  assert.equal(P.buttons().filter((e) => /^Save plan/.test(textOf(e))).length, 1, "no second Save plan");
  const card = P.all().find((e) => e.dataset?.offer !== undefined);
  assert.equal(textOf(card.querySelector("h2")), "Put $480 a month on Credit cards");
  const para = textOf(card.querySelector("p"));
  assert.match(para, /^Of the \$487 left over each month after tax, bills and saving, put \$480 on top of the required payments: Credit cards gone by about [A-Z][a-z]+ \d{4} instead of [A-Z][a-z]+ \d{4}, with \$[\d,]+ less interest\. Then the \$480 is free again for your next step\.$/);
  assert.ok(!/\(What to do|the Credit cards|Or pick an amount/.test(P.text()));
  // the chips sit in one shut part, and opening it writes nothing
  const amounts = P.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "amounts");
  assert.ok(amounts && !amounts.hasAttribute("open"));
  assert.match(textOf(amounts.querySelector("summary")), /^Pick another amount 3 amounts/);
  assert.ok(P.chips().length >= 4 && P.chips().every(insideShut));
  amounts.setAttribute("open", ""); amounts.dispatch("toggle");
  assert.equal(P.saved.length, 0, "opening writes nothing");
  // one tap writes what "Use $480 a month" wrote, with the green line and an Undo
  f[0].dispatch("click");
  assert.equal(P.saved.length, 1);
  const dp = P.plan.debtPlan;
  assert.deepEqual([dp.extra, dp.order, dp.targets], [480, "avalanche", ["visa"]]);
  assert.ok(dp.startedAt, "counted from today, as before");
  assert.match(P.text(), /Plan saved: \$480 a month on Credit cards until it is paid off\. Undo/);
  // once saved the offer is gone, and the chips are out in the open with $480 lit in its place
  assert.ok(!P.all().some((e) => e.tagName === "DETAILS" && e.dataset.part === "amounts"));
  P.buttons().find((e) => textOf(e) === "Undo").dispatch("click");
  assert.deepEqual(P.plan.debtPlan ?? {}, {}, "the Undo leaves no plan");
  assert.ok(P.all().some((e) => e.dataset?.offer !== undefined), "and the offer is back");
});

test("the offer to two cards says 'the 2 costly debts', never 'is' on a name", async () => {
  const p = oneCard();
  p.accounts.push({ id: "store", name: "Store card", type: "credit", balance: -2000 });
  p.debts.push({ accountId: "store", rate: 0.27, minPayment: 70 });
  const P = await live(p, { computeOf: OFFER });
  const card = P.all().find((e) => e.dataset?.offer !== undefined);
  assert.equal(textOf(card.querySelector("h2")), "Put $480 a month on the costly debts");
  assert.match(textOf(card), /put \$480 on top of the required payments: the 2 costly debts gone by about /);
  assert.match(textOf(filled(P)[0]), /^Save plan: \$480 a month$/);
});

test("the family: the lede names the first debt gone; after Save plan the list is numbered in the order they end, with an Undo", async () => {
  const P = await live(familyPlan(T));
  assert.match(P.hero(), /^All paid off by January 2046 \$2,790 a month, as you pay now: \$192,984 of interest to come\. First paid off: Visa card, in July 2028\.$/);
  assert.deepEqual(filled(P).map(textOf), ["Save plan"]);
  P.buttons().find((e) => textOf(e) === "Save plan").dispatch("click");
  const ends = P.root.querySelectorAll(".card").find((c) => textOf(c.querySelector("h2")) === "When each debt ends");
  assert.match(textOf(ends), /^When each debt ends Soonest first\. 1 Visa card [A-Z][a-z]+ 2028 2 Car loan [A-Z][a-z]+ 20\d\d 3 Mortgage March 2039 /);
  assert.match(P.text(), /Plan saved: each finished debt's payment moves on to the next\. Debt-free by March 2039\. Undo/);
  P.buttons().find((e) => textOf(e) === "Undo").dispatch("click");
  assert.equal(P.plan.debtPlan?.order, undefined, "Undo takes the plan back out");
});

test("one card, no plan, no offer: the lede says 'as you pay now'; with a one-time payment it does not", async () => {
  const P = await live(oneCard());
  assert.match(P.hero(), /\$150 a month, as you pay now: /);
  const p = oneCard(); p.debtPlan = { lumps: [{ id: "a", month: "2027-02", amount: 1000 }] };
  const Q = await live(p);
  assert.ok(!/as you pay now/.test(Q.hero()), Q.hero());
  assert.match(Q.hero(), /^Debt-free by [A-Z][a-z]+ \d{4} \$150 a month: /);
});

test("renterDebt ($50 saved): None says its month, the lit chip is unchanged, no filled button and the hero says why", async () => {
  const P = await live(renterDebtPlan());
  assert.deepEqual(P.chips().map(textOf), ["None: Jan 2031", "+$50: Jul 2030, saves $1,824", "+$100: Mar 2030, saves $2,961", "+$200: Sep 2029, saves $4,358", "Type my own"]);
  assert.equal(P.chips()[1].getAttribute("aria-pressed"), "true");
  assert.equal(noFilledReason(P.root), "chips");
  assert.equal(filled(P).length, 0);
  assert.match(P.hero(), /^Debt-free by July 2030 /);
  // a saved $480 is a chip in its place, lit, after +$200, and no "Yours:"
  const p = renterDebtPlan(); p.debtPlan.extra = 480;
  const Q = await live(p);
  const words = Q.chips().map(textOf);
  assert.equal(words.length, 6);
  assert.match(words[4], /^\+\$480: [A-Z][a-z]{2} \d{4}, saves \$[\d,]+$/);
  assert.equal(Q.chips()[4].getAttribute("aria-pressed"), "true");
  assert.equal(words[5], "Type my own");
  assert.ok(!words.some((w) => /^Yours: /.test(w)));
  assert.equal(Q.chips().filter((c) => c.getAttribute("aria-pressed") === "true").length, 1);
});

test("every 'More on this' row is a question and names its page as the menu does", async () => {
  for (const [plan, opts] of [[renterDebtPlan(), {}], [familyPlan(T), {}], [oneCard(), { computeOf: OFFER }]]) {
    const P = await live(plan, opts);
    const card = P.all().find((e) => e.dataset?.links !== undefined);
    const rows = card.querySelectorAll("a");
    assert.ok(rows.length >= 2);
    for (const a of rows) {
      assert.match(textOf(a.querySelector(".t")), /\?$/);
      const href = a.getAttribute("href").replace(/^#\//, "");
      assert.equal(textOf(a.querySelector(".d")), MENU.get(href).title, href);
    }
  }
  const O = await live(oneCard(), { computeOf: OFFER });
  const first = O.all().find((e) => e.dataset?.links !== undefined).querySelector("a");
  assert.equal(first.getAttribute("href"), "#/overview/next-best-action");
  assert.equal(textOf(first), "Where else could the spare money go? What to do with spare money ›");
});
