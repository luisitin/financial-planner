// tests/charts.test.mjs -- the side of the shared line chart (modules/retirement/charts.js): round steps, at most five
// labels, the top one at or above the highest point, short labels, and amounts that stay hidden when the person hides them.
import test from "node:test";
import assert from "node:assert/strict";
import { niceTicks, tickLabel } from "../modules/retirement/charts.js";
import { maskAxisLabel } from "../core/format.js";
import fs from "node:fs";

const labels = (lo, hi) => niceTicks(lo, hi).map(tickLabel);

test("the labels are round steps: what the charts of the invented family read before and now", () => {
  // Human capital (top 3.15M): "789k, 1.6M, 2.4M, 3.2M" before
  assert.deepEqual(labels(0, 3_154_000), ["0", "1M", "2M", "3M", "4M"]);
  // Will the money last? (top 1.23M): "308k, 617k, 925k, 1.2M" before
  assert.deepEqual(labels(0, 1_233_000), ["0", "500k", "1M", "1.5M"]);
  // the retired couple (top 967k): "242k, 483k, 725k, 967k" before
  assert.deepEqual(labels(0, 967_000), ["0", "250k", "500k", "750k", "1M"]);
  // Rent vs buy (top 2.06M): "0, 1M, 2M, 3M" left a third of the chart empty (the print review a2-P13); one label more fills it
  assert.deepEqual(labels(0, 2_060_000), ["0", "500k", "1M", "1.5M", "2M", "2.5M"]);
  // Net worth over time (1.67M), Historical (7.25M), Salary (101k), Taxes over time (6.9k)
  assert.deepEqual(labels(0, 1_670_000), ["0", "500k", "1M", "1.5M", "2M"]);
  assert.deepEqual(labels(0, 7_250_000), ["0", "2.5M", "5M", "7.5M"]);
  assert.deepEqual(labels(0, 101_000), ["0", "25k", "50k", "75k", "100k", "125k"]);
  assert.deepEqual(labels(0, 6_900), ["0", "2.5k", "5k", "7.5k"]);
  // a share of stocks in percent (top 90): "23, 45, 68, 90" before
  assert.deepEqual(labels(0, 90), ["0", "25", "50", "75", "100"]);
  // money that runs below zero keeps a line at 0
  assert.deepEqual(labels(-300_000, 1_200_000), ["-500k", "0", "500k", "1M", "1.5M"]);
  assert.deepEqual(labels(0, 2_400), ["0", "1k", "2k", "3k"]);
  assert.deepEqual(labels(0, 9_000), ["0", "2.5k", "5k", "7.5k", "10k"], "2.5k is not rounded to 3k");
});

test("every scale: a step of 1, 2, 2.5 or 5 times a power of ten, at most six labels, the top at or above the highest point", () => {
  const tops = [];
  for (let e = 0; e <= 9; e++) for (const m of [1, 1.01, 1.2, 1.5, 1.99, 2, 2.4, 2.5, 3.15, 4, 4.99, 5, 6.2, 7.5, 8, 9.67, 9.99]) tops.push(m * 10 ** e);
  for (const hi of tops) for (const lo of [0, -hi / 3, -hi]) {
    const t = niceTicks(lo, hi);
    assert.ok(t.length >= 2 && t.length <= 6, `${lo}..${hi}: ${t.length} labels`);
    // a sixth label only where five or fewer would leave more than a quarter of the chart empty, and then fills it better
    const fill = (hi - lo) / (t.at(-1) - t[0]);
    if (t.length === 6) assert.ok(fill > 0.75 || niceTicks(lo, hi, 4).length <= 5, `${lo}..${hi}: six labels fill ${fill}`);
    if (hi >= 10 && lo === 0) assert.ok(fill >= 0.6, `${lo}..${hi}: the lines use ${Math.round(fill * 100)}% of the chart`);
    assert.ok(t[0] <= lo + 1e-6 && t.at(-1) >= hi - 1e-6, `${lo}..${hi}: ${t[0]}..${t.at(-1)} holds every point`);
    const step = t[1] - t[0], mant = step / 10 ** Math.floor(Math.log10(step) + 1e-9);
    assert.ok(step >= 1, `${lo}..${hi}: no step under 1 (a chart of dollars never reads 0.25)`);
    assert.ok([1, 2, 2.5, 5].some((m) => Math.abs(mant - m) < 1e-6), `${lo}..${hi}: a step of ${step}`);
    for (let i = 2; i < t.length; i++) assert.ok(Math.abs(t[i] - t[i - 1] - step) < step * 1e-6, "even steps");
    if (lo === 0) assert.equal(t[0], 0, "money that starts at nothing starts at 0");
    assert.ok(t.includes(0), "a line at zero");
    // not wasteful: one step less would not reach the highest point
    assert.ok(t.at(-2) < hi, `${lo}..${hi}: the label under the top one is under the highest point`);
    for (const x of t) assert.ok(tickLabel(x).length <= 5, `"${tickLabel(x)}" fits the room left of the plot (5 characters)`);
  }
});

test("a flat or empty series still gets a scale, never in steps under 1", () => {
  // the print review a2-P6: Sam's "Tax each year", flat at 0, read "0, 0.25, 0.5, 0.75, 1" (dollars)
  assert.deepEqual(niceTicks(0, 0), [0, 1]);
  assert.deepEqual(niceTicks(0, 1), [0, 1]);
  assert.deepEqual(niceTicks(0, 0.3), [0, 1]);
  assert.deepEqual(niceTicks(NaN, 5), [0, 1]);
  assert.deepEqual(niceTicks(0, 0.3, 5, { minStep: 0.1 }), [0, 0.1, 0.2, 0.3], "a caller may allow finer steps");
});

test("a chart with nothing to draw labels its side 0 only", () => {
  const src = fs.readFileSync(new URL("../modules/retirement/charts.js", import.meta.url), "utf8");
  // scales(): every point 0 -> one labelled line at 0 (the svg is drawn in a browser; the rule is read from the source)
  assert.match(src, /if \(!all\.some\(\(v\) => v !== 0\)\) return \{ lo: 0, hi: 1, ticks: \[0\]/);
});

test("the labels: no needless .0, a letter from a thousand up, and hidden amounts stay hidden", () => {
  assert.equal(tickLabel(1_000_000), "1M"); assert.equal(tickLabel(1_500_000), "1.5M"); assert.equal(tickLabel(100_000_000), "100M");
  assert.equal(tickLabel(250_000), "250k"); assert.equal(tickLabel(2_500), "2.5k"); assert.equal(tickLabel(1_000), "1k");
  assert.equal(tickLabel(2_500_000_000), "2.5B"); assert.equal(tickLabel(-500_000), "-500k"); assert.equal(tickLabel(0), "0"); assert.equal(tickLabel(750), "750");
  // Settings > Screen > Hide amounts: core/look.js runs every label inside a chart through maskAxisLabel
  for (const hi of [6_900, 101_000, 967_000, 1_233_000, 3_154_000, 7_250_000, 2_500_000_000]) {
    for (const l of labels(-hi / 4, hi).filter((x) => x !== "0")) assert.match(maskAxisLabel(l), /^-?\$?•+$|^-?•+$/, `"${l}" is hidden`);
  }
  assert.equal(maskAxisLabel("2055"), "2055", "a year along the bottom is not an amount");
});

test("the year along the bottom never touches the last one (critic of uc/c1, P11: Ruth's read \"20462049\")", async () => {
  await import("../qa/fixtures/fake-dom.mjs");
  const { lineChart } = await import("../modules/retirement/charts.js");
  for (const n of [12, 18, 24, 29, 36, 40]) {
    const years = Array.from({ length: n }, (_, i) => 2026 + i);
    const svg = lineChart({ years, series: [{ values: years.map((_, i) => 1000 * (n - i)) }], height: 120 });
    const xs = svg.all().filter((e) => e.tagName === "TEXT" && /^\d{4}$/.test(e.textContent)).map((e) => Number(e.getAttribute("x")));
    const [a, b] = xs.slice(-2);
    // the last label ends at its x, the one before is centred on its own: 26 units of text at 11 px, and a gap
    assert.ok(b - a >= 13 + 26 + 3, `${n} years: ${a} and ${b}`);
  }
});
