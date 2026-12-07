// tests/uy-y4-side-state.test.mjs -- usability batch uy, track y4 (2026-12-07): Side income and Small business said
// different tax for the same money. Side income's state part is now the state's rate on the profit less half the
// self-employment tax (Schedule 1 (Form 1040) line 15, IRC 164(f)), as Small business works it, so with nothing extra
// typed on Small business and no months typed on Side income the two pages say the same tax to the cent.
// The invented family's $30 (2,225.01 against 2,255.01, no state income tax) is the Self-employment page's federal
// figure, not this change: Side income's federal part is that page's businessTax, as before.
import { test } from "node:test";
import assert from "node:assert/strict";
import { migrate } from "../core/schema/migrate.js";
import { freelancerPlan } from "../qa/fixtures/round8-households.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { compute as side } from "../modules/career/side-income/compute.js";
import { compute as biz } from "../modules/career/business/compute.js";
import { compute as selfEmployment } from "../modules/taxes/self-employment/compute.js";
import { compute as stateTax } from "../modules/taxes/state/compute.js";

const T = "2026-11-13";
const cents = (x) => Math.round(x * 100) / 100;

test("the freelancer: Side income's state part and year's tax are Small business's, to the cent", () => {
  const p = migrate(freelancerPlan());
  assert.equal(p.whatIfs?.sideIncome, undefined, "no months typed on Side income");
  assert.equal(p.whatIfs?.business, undefined, "nothing typed on Small business (no health premiums, retirement money or costs of its own)");
  assert.equal(p.whatIfs?.selfEmployment, undefined, "no expenses typed");
  const s = side(p, { today: T }).setAside, b = biz(p, { today: T }).tax;
  assert.equal(b.health, 0);
  assert.equal(cents(s.state), 3189.54); assert.equal(cents(b.state), 3189.54);
  assert.equal(cents(s.yearly), 19087.98); assert.equal(cents(b.total), 19087.98);
  assert.equal(cents(s.federal), 15898.44);
  const se = selfEmployment(p, { today: T }), st = stateTax(p, { today: T });
  assert.equal(s.stateBase, se.net - se.half);
  assert.equal(s.state, st.rate * (se.net - se.half));
  assert.equal(s.quarter, s.yearly / 4);
  assert.ok(Math.abs(s.rate - s.yearly / 78000) < 1e-12);
});

test("the family: no state income tax, so the state part stays 0; the federal part is still the Self-employment page's", () => {
  const p = migrate(familyPlan(T));
  const s = side(p, { today: T }).setAside, se = selfEmployment(p, { today: T });
  assert.equal(s.state, 0);
  assert.equal(s.federal, se.businessTax);
  assert.equal(s.yearly, se.businessTax);
  assert.equal(cents(s.yearly), 2225.01);
  // the $30 is the Self-employment page's income-tax part, not the state part
  assert.equal(cents(biz(p, { today: T }).tax.total), 2255.01);
});
