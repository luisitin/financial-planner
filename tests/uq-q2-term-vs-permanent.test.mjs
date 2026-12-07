// tests/uq-q2-term-vs-permanent.test.mjs -- usability review 2026-11-26, batch uq track q2 (p10-05, p10-11, p10-15, p10-18):
// Term vs permanent asks first, then answers. Drawn on the fake DOM for the empty plan and the invented family, with and
// without the test quote: exactly one filled button in sight in each state, no complaint from the first-view structure
// checks, no hand-written fold, and every money figure on screen one that compute() returned.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { count, structure, handWritten } from "../qa/first-view-lib.mjs";
import { compute } from "../modules/insurance/term-vs-permanent/compute.js";
import * as fmt from "../core/format.js";

const T = "2026-10-30";
const URL_ = new URL("../modules/insurance/term-vs-permanent/view.js", import.meta.url).href;
const QUOTE = { deathBenefit: 500000, wholePremium: 6200, termPremium: 420, termYears: 20, cashValue: 150000, cashValueGuaranteed: 112000, taxed: true, returnRate: null };
const withQuote = (p, c = QUOTE) => { p.insurance = { policies: [], compare: c }; return p; };
const STATES = {
  "empty plan": () => emptyPlan(),
  "family": () => familyPlan(T),
  "empty plan, quote": () => withQuote(emptyPlan()),
  "family, quote": () => withQuote(familyPlan(T)),
  "family, quote at 2%": () => withQuote(familyPlan(T), { ...QUOTE, returnRate: 0.02 }),
};
const money = (n) => fmt.money(Math.round(n), "USD");
/** Every money figure compute() returned for this plan, as the page writes it. */
function figuresOf(plan) {
  const d = compute(migrate(structuredClone(plan)));
  if (!d.ready) return new Set();
  const s = d.scenario, e = d.atEnd;
  return new Set([e.sideFund, e.cashValue, e.cashValueGuaranteed, Math.abs(e.ahead), d.difference, s.deathBenefit, ...d.rows.flatMap((r) => [r.deathTerm, r.deathWhole])].filter((x) => x !== null).map(money));
}

for (const [name, make] of Object.entries(STATES)) {
  test(`${name}: one filled button, no structure complaint, every money figure from compute()`, async () => {
    const plan = make();
    const r = await renderPage(URL_, plan, T);
    const c = count(r.root);
    assert.equal(c.filled, 1, `filled buttons: ${c.filled}`);
    assert.deepEqual(structure(r.root, { key: "insurance/term-vs-permanent" }), []);
    assert.deepEqual(handWritten(r.root), []);
    const ready = compute(migrate(structuredClone(plan))).ready;
    assert.equal(c.boxes, ready ? 0 : 5, "five boxes before the answer; none in sight after");
    const shown = (textOf(r.root).replace(/\u200b/g, "").match(/\$\d{1,3}(?:,\d{3})*/g) ?? []);
    const allowed = figuresOf(plan);
    for (const f of shown) assert.ok(allowed.has(f), `${f} is not a figure compute() returned (${[...allowed].join(" ")})`);
    if (ready) assert.ok(shown.length >= 5);
  });
}
