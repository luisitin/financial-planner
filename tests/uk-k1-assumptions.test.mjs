// tests/uk-k1-assumptions.test.mjs -- the Assumptions page's answer in words (usability review 2026-11-26, p13-assump-answer):
// the three additions to modules/system/assumptions/compute.js, pctPlain, afterPricesWords and assumptionsSentence.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, pctPlain, afterPricesWords, assumptionsSentence } from "../modules/system/assumptions/compute.js";

test("pctPlain: as the box shows it, one decimal at most, no trailing zero", () => {
  assert.equal(pctPlain(0.03), "3%");
  assert.equal(pctPlain(0.025), "2.5%");
  assert.equal(pctPlain(1.07 / 1.03 - 1), "3.9%");
  assert.equal(pctPlain(0.15), "15%");
});

test("afterPricesWords: gains, loses or keeps pace, never a minus sign; the verb agrees with the noun", () => {
  assert.equal(afterPricesWords("stocks", 0.0388), "stocks gain about 3.9%");
  assert.equal(afterPricesWords("cash", 1.02 / 1.03 - 1, { plural: false }), "cash loses about 1%");
  assert.equal(afterPricesWords("bonds", -0.02), "bonds lose about 2%");
  assert.equal(afterPricesWords("cash", 0.0001, { plural: false }), "cash just keeps pace with prices");
  assert.equal(afterPricesWords("bonds", 0), "bonds just keep pace with prices");
});

test("assumptionsSentence: the defaults, and a plan with two numbers of its own", () => {
  assert.equal(assumptionsSentence(compute({ assumptions: {} }, { today: "2026-11-26" })),
    "The plan takes prices to rise 3% a year and stocks to grow 7%. After rising prices, stocks gain about 3.9% a year and cash loses about 1%.");
  const own = assumptionsSentence(compute({ assumptions: { inflation: 0.02, returnCash: 0.02 } }, { today: "2026-11-26" }));
  assert.match(own, /prices to rise 2% a year/);
  assert.match(own, /cash just keeps pace with prices\. 1 of the 10 numbers is your own\.$/);
  const two = assumptionsSentence(compute({ assumptions: { inflation: 0.04, returnStocks: 0.06 } }, { today: "2026-11-26" }));
  assert.match(two, /stocks gain about 1\.9% a year and cash loses about 1\.9%\. 2 of the 10 numbers are your own\.$/);
  assert.doesNotMatch(two, /-/);
});

test("assumptionsSentence: a stock return below zero is said in words, with no minus sign", () => {
  const s = assumptionsSentence(compute({ assumptions: { returnStocks: -0.1, inflation: 0.04 } }, { today: "2026-11-26" }));
  assert.match(s, /stocks to shrink 10%\./);
  assert.match(s, /stocks lose about 13\.5% a year/);
  assert.ok(!/-\d/.test(s), s);
});
