import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, scenarioOf, planReturn, TAX_DRAG, DEFAULT_TERM_YEARS } from "./compute.js";
import { fv } from "../../../core/math/finance.js";
import { familyPlan } from "../../../qa/fixtures/family-plan.mjs";
import { emptyPlan } from "../../../core/schema/migrate.js";

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const QUOTE = { deathBenefit: 500000, wholePremium: 6200, termPremium: 420, termYears: 20, cashValue: 150000, cashValueGuaranteed: 112000, taxed: true, returnRate: null };
const planWith = (compare, policies = []) => { const p = familyPlan("2026-10-30"); p.insurance = { policies, compare }; return p; };

test("nothing entered: what is missing", () => {
  const d = compute(emptyPlan());
  assert.equal(d.ready, false); assert.equal(d.missing.length, 4); assert.equal(d.scenario.termYears, DEFAULT_TERM_YEARS);
});

test("the default return: the plan's mix now, less the tax drag in an ordinary account", () => {
  const p = planWith(QUOTE);
  const mix = 0.7 * p.assumptions.returnStocks + 0.3 * p.assumptions.returnBonds;
  near(planReturn(p), (p.retirement.stocksNow ?? 0.7) * p.assumptions.returnStocks + (1 - (p.retirement.stocksNow ?? 0.7)) * p.assumptions.returnBonds);
  near(scenarioOf(p).returnRate, planReturn(p) - TAX_DRAG);
  near(scenarioOf(planWith({ ...QUOTE, taxed: false })).returnRate, planReturn(p));
  near(scenarioOf(planWith({ ...QUOTE, returnRate: 0.04 })).returnRate, 0.04);
  assert.ok(mix > 0);
});

test("a whole-life policy on file fills in the death benefit and the premium", () => {
  const s = scenarioOf(planWith({}, [{ id: "w", kind: "whole", benefit: 100000, premium: 100, period: "monthly" }]));
  assert.equal(s.deathBenefit, 100000); assert.equal(s.wholePremium, 1200); assert.equal(s.fromPolicy, true);
});

test("term and invest against the illustration: the side fund, the breakeven return, whole life's own return", () => {
  const d = compute(planWith({ ...QUOTE, returnRate: 0.056 }));
  assert.equal(d.ready, true); assert.equal(d.difference, 5780);
  near(d.atEnd.sideFund, fv(0.056, 20, 5780, 0, true));
  near(fv(d.breakeven, 20, 5780, 0, true), 150000, 1e-4);
  near(fv(d.breakevenGuaranteed, 20, 5780, 0, true), 112000, 1e-4);
  assert.ok(d.breakevenGuaranteed < 0, "the guaranteed values lose money on the difference");
  near(fv(d.wholeReturn, 20, 6200, 0, true), 150000, 1e-4);
  assert.equal(d.verdict, "term");
  assert.equal(d.rows.length, 20); near(d.rows[0].deathTerm, 500000 + 5780 * 1.056); assert.equal(d.rows[19].deathWhole, 500000);
});

test("the verdict follows the return against the breakeven", () => {
  const be = compute(planWith(QUOTE)).breakeven;
  assert.equal(compute(planWith({ ...QUOTE, returnRate: be - 0.01 })).verdict, "whole");
  assert.equal(compute(planWith({ ...QUOTE, returnRate: be + 0.001 })).verdict, "close");
});

test("a term premium at or above the whole-life premium is not a comparison", () => {
  const d = compute(planWith({ ...QUOTE, termPremium: 7000 }));
  assert.equal(d.ready, false); assert.match(d.missing[0], /term premium below/);
});

// ---------------------------------------------------------------- the page (asks first, then answers; usability review
// 2026-11-26, p10-05, p10-11, p10-15, p10-18), drawn on the fake DOM. Every figure read here comes from compute().
const { FakeElement, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
const ui = await import("../../../core/ui/dom.js");
const fmt = await import("../../../core/format.js");
const { migrate } = await import("../../../core/schema/migrate.js");
const { render, _reset, MORE, figuresStatus } = await import("./view.js");
const TODAY = "2026-10-30";
const money = (n) => fmt.money(Math.round(n), "USD");
const pct = (x) => `${(Math.round(x * 1000) / 10).toFixed(1)}%`;
const allOf = (el) => [el, ...el.all()];
function page(plan0, { modules = null } = {}) {
  _reset();
  let p = migrate(structuredClone(plan0));
  const saved = [];
  let root;
  const go = () => { root = new FakeElement("main"); render(root, { ui, fmt: { ...fmt, today: () => TODAY }, plan: p, route: { group: "insurance", id: "term-vs-permanent", rest: [], query: {} }, module: { group: "insurance", id: "term-vs-permanent" }, modules,
    store: { get: () => p, update: (fn) => { const d = structuredClone(p); fn(d); saved.push(d); p = d; go(); } }, redraw: go }); };
  go();
  return { root: () => root, saved, plan: () => p, text: () => textOf(root).replace(/\u200b/g, "").replace(/^[^]*?\} (?=[A-Z])/, "") };   // the words, without the page's own style rules
}
const partsOf = (root) => allOf(root).filter((e) => e.tagName === "DETAILS" && e.dataset.part).map((e) => [e.dataset.part, e.hasAttribute("open")]);
const h1Of = (root) => textOf(allOf(root).find((e) => e.tagName === "H1"));
const formOf = (root) => allOf(root).find((e) => e.tagName === "FORM");
const shutAround = (el) => { for (let x = el.parentNode; x; x = x.parentNode) if (x.tagName === "DETAILS" && !x.hasAttribute("open")) return x; return null; };
const boxNames = (root, shut) => formOf(root).all().filter((e) => /^(INPUT|SELECT)$/.test(e.tagName) && e.getAttribute("name")).filter((e) => !!shutAround(e) === shut).map((e) => e.getAttribute("name"));

test("not compared yet: the question in one sentence, the five boxes in sight, the three that refine it folded, then Compare", () => {
  for (const plan of [emptyPlan(), familyPlan(TODAY)]) {
    const pg = page(plan);
    assert.equal(h1Of(pg.root()), "Whole life, or term and invest the rest?");
    assert.match(pg.text(), /^Whole life, or term and invest the rest\? Type five figures from the agent's illustration to see which leaves more\. From the illustration Death benefit/);
    assert.deepEqual(boxNames(pg.root(), false), ["deathBenefit", "wholePremium", "termPremium", "termYears", "cashValue"]);
    assert.deepEqual(boxNames(pg.root(), true), ["cashValueGuaranteed", "taxed", "returnRate"]);
    const required = formOf(pg.root()).all().filter((e) => e.tagName === "INPUT" && e.hasAttribute("required")).map((e) => e.getAttribute("name"));
    assert.deepEqual(required, ["deathBenefit", "wholePremium", "termPremium", "cashValue"]);
    assert.equal(formOf(pg.root()).querySelector('[name="termYears"]').value, String(DEFAULT_TERM_YEARS));
    const more = allOf(pg.root()).find((e) => e.tagName === "DETAILS" && e.classList.contains("form-more"));
    assert.ok(more && !more.hasAttribute("open"), "More details (optional) starts shut");
    assert.match(pg.text(), new RegExp(`leave blank to use ${pct(planReturn(migrate(structuredClone(plan))) - TAX_DRAG).replace(".", "\\.")}: your plan's`));
    assert.deepEqual(partsOf(pg.root()), []);
  }
});

test("not compared yet: a saved figure of the three opens More details (optional); nothing saved leaves it to the kit", () => {
  for (const c of [{ taxed: false }, { returnRate: 0.04 }, { cashValueGuaranteed: 9000 }]) {
    const more = allOf(page(planWith(c)).root()).find((e) => e.tagName === "DETAILS" && e.classList.contains("form-more"));
    assert.ok(more.hasAttribute("open"), JSON.stringify(c));
  }
});

test("a whole-life policy on Policies fills the first two boxes and says so", () => {
  const pg = page(planWith({}, [{ id: "w", kind: "whole", benefit: 100000, premium: 100, period: "monthly" }]));
  assert.equal(formOf(pg.root()).querySelector('[name="deathBenefit"]').getAttribute("value") ?? formOf(pg.root()).querySelector('[name="deathBenefit"]').value, "100,000");
  assert.match(pg.text(), /Death benefit \(what it pays your family\) \$ from your whole-life policy on Policies/);
});

test("the headline, term ahead: one written sentence from compute's figures, then the return that decides it", () => {
  const d = compute(planWith(QUOTE));
  assert.equal(d.verdict, "term");
  const pg = page(planWith(QUOTE));
  assert.equal(h1Of(pg.root()), `Term and investing the rest comes out about ${money(d.atEnd.ahead)} ahead after 20 years.`);
  assert.match(pg.text(), new RegExp(`Whole life only comes out ahead if the \\${money(d.difference)} a year invested earns less than ${pct(d.breakeven).replace(".", "\\.")} a year; you are assuming ${pct(d.scenario.returnRate).replace(".", "\\.")}\\. Change the figures`));
  assert.ok(!allOf(pg.root()).some((e) => e.classList?.contains("ok") || e.classList?.contains("warn")), "no green or amber on the answer");
});

test("the headline, whole life ahead", () => {
  const d = compute(planWith({ ...QUOTE, returnRate: 0.02 }));
  assert.equal(d.verdict, "whole");
  assert.equal(h1Of(page(planWith({ ...QUOTE, returnRate: 0.02 })).root()), `Whole life comes out about ${money(-d.atEnd.ahead)} ahead after 20 years.`);
});

test("the headline, about even", () => {
  const be = compute(planWith(QUOTE)).breakeven;
  const c = { ...QUOTE, returnRate: be + 0.001 };
  assert.equal(compute(planWith(c)).verdict, "close");
  assert.equal(h1Of(page(planWith(c)).root()), "After 20 years the two come out about even.");
});

test("the headline, a cash value so low any return beats it: the term headline and its own sentence", () => {
  const c = { ...QUOTE, cashValue: 1, cashValueGuaranteed: null };
  const d = compute(planWith(c));
  assert.equal(d.breakeven, null); assert.equal(d.verdict, "term");
  const pg = page(planWith(c));
  assert.equal(h1Of(pg.root()), `Term and investing the rest comes out about ${money(d.atEnd.ahead)} ahead after 20 years.`);
  assert.match(pg.text(), /The illustrated cash value is so low that any return on the invested difference beats it\. Change the figures/);
});

test("compared: one filled button opens The figures in place and writes nothing; the parts in their order, all shut", () => {
  const pg = page(planWith(QUOTE));
  assert.deepEqual(partsOf(pg.root()), [["figures", false], ["how", false], ["along", false]]);
  const btn = allOf(pg.root()).find((e) => e.tagName === "BUTTON" && textOf(e) === "Change the figures");
  assert.ok(btn);
  btn.click();
  assert.deepEqual(partsOf(pg.root()), [["figures", true], ["how", false], ["along", false]]);
  assert.equal(pg.saved.length, 0);
  const d = compute(planWith(QUOTE));
  assert.match(pg.text(), new RegExp(`\\${money(d.atEnd.sideFund)} Term and invest \\${money(d.difference)} a year invested at ${pct(d.scenario.returnRate).replace(".", "\\.")} \\${money(d.atEnd.cashValue)} Whole life cash value \\${money(QUOTE.cashValueGuaranteed)} guaranteed`));
  assert.match(pg.text(), /How this is worked out 4 things left out › That is against the illustrated cash value; against the guaranteed cash value, less than −0\.3% \(a loss\) a year\./);
  assert.match(pg.text(), /What this leaves out Whole life can suit a lifelong need: an estate tax bill, a dependent who will always need support\. Taxes on the way out:/);
});

test("opening and shutting each part writes nothing to the plan", () => {
  const pg = page(planWith(QUOTE));
  for (const el of allOf(pg.root()).filter((e) => e.tagName === "DETAILS" && e.dataset.part)) {
    el.setAttribute("open", ""); el.dispatch("toggle"); el.removeAttribute("open"); el.dispatch("toggle");
  }
  assert.equal(pg.saved.length, 0);
});

test("the figures' status: the headline inputs, or only the years past 20 characters", () => {
  assert.equal(figuresStatus("$500,000", 20), "$500,000, 20 years");
  assert.equal(figuresStatus("$10,000,000", 20), "20 years");
  assert.equal("$10,000,000, 20 years".length, 21);
  const big = page(planWith({ ...QUOTE, deathBenefit: 10000000 }));
  assert.match(big.text(), /The figures 20 years ›/);
  assert.match(page(planWith(QUOTE)).text(), /The figures \$500,000, 20 years ›/);
});

test("S11: after a save only The figures part changes: it stays open with the green line; the first Compare opens no part", () => {
  // the first Compare, from the card in sight: the answer is the view, no part opens
  const pg = page(familyPlan(TODAY));
  const f = formOf(pg.root());
  for (const [k, v] of Object.entries({ deathBenefit: "500,000", wholePremium: "6,200", termPremium: "420", cashValue: "150,000" })) f.querySelector(`[name="${k}"]`).value = v;
  f.dispatch("submit");
  assert.equal(pg.saved.length, 1);
  const d1 = compute(pg.plan());
  assert.deepEqual(pg.saved[0].insurance.compare, { deathBenefit: 500000, wholePremium: 6200, termPremium: 420, termYears: 20, cashValue: 150000, cashValueGuaranteed: null, taxed: true, returnRate: null });
  assert.match(pg.text(), new RegExp(`^.*Compared\\. After 20 years: term and invest \\${money(d1.atEnd.sideFund)}, whole life \\${money(d1.atEnd.cashValue)}\\.`));
  const before = partsOf(pg.root());
  assert.deepEqual(before, [["figures", false], ["how", false], ["along", false]]);
  // a later Save changes, made inside The figures: that part stays open, saying so; no other part moves
  allOf(pg.root()).find((e) => e.tagName === "BUTTON" && textOf(e) === "Change the figures").click();
  const g = formOf(pg.root());
  g.querySelector('[name="cashValue"]').value = "160,000";
  g.dispatch("submit");
  assert.equal(pg.saved.length, 2);
  const d2 = compute(pg.plan());
  assert.deepEqual(partsOf(pg.root()), [["figures", true], ["how", false], ["along", false]]);
  const figures = allOf(pg.root()).find((e) => e.tagName === "DETAILS" && e.dataset.part === "figures");
  assert.match(textOf(figures).replace(/\u200b/g, ""), new RegExp(`Saved\\. After 20 years: term and invest \\${money(d2.atEnd.sideFund)}, whole life \\${money(160000)}\\.`));
  assert.equal(pg.saved[1].insurance.compare.cashValue, 160000);
});

test("a blank figure at Save: 'still needed' just above the buttons, nothing saved", () => {
  const pg = page(planWith(QUOTE));
  allOf(pg.root()).find((e) => e.tagName === "BUTTON" && textOf(e) === "Change the figures").click();
  const f = formOf(pg.root());
  f.querySelector('[name="cashValue"]').value = "";
  f.dispatch("submit");
  assert.equal(pg.saved.length, 0);
  const warn = allOf(pg.root()).find((e) => e.classList?.contains("notice") && e.classList.contains("warn"));
  assert.match(textOf(warn), /^To compare, still needed: the illustration's cash value after 20 years\.$/);
  const holder = warn.parentNode, kids = holder.parentNode.children;
  assert.ok(kids[kids.indexOf(holder) + 1].classList.contains("form-actions"), "the line sits right above the buttons");
  assert.ok(!shutAround(warn), "never inside a shut section");
});

test("More on this: two questions, each with the linked page's own name (read from the menu when given)", async () => {
  const lifeNeeds = (await import("../life-needs/module.js")).default, cashValue = (await import("../cash-value/module.js")).default;
  assert.deepEqual(MORE.map((r) => r.says), [lifeNeeds.title, cashValue.title]);
  assert.deepEqual(MORE.map((r) => r.href), ["#/insurance/life-needs", "#/insurance/cash-value"]);
  assert.ok(MORE.every((r) => r.href !== "#/insurance/term-vs-permanent"), "never a link to the page itself");
  assert.match(page(emptyPlan()).text(), /More on this How much coverage does your family need\? Life insurance needs › Already have a whole-life policy\? Is it worth keeping\? Cash-value model ›$/);
  const renamed = new Map([["insurance/life-needs", { ...lifeNeeds, title: "Coverage needed" }], ["insurance/cash-value", cashValue]]);
  assert.match(page(emptyPlan(), { modules: renamed }).text(), /How much coverage does your family need\? Coverage needed ›/);
});
