// The full checks for this page are in tests/retirement-pages.test.mjs (fixture qa/fixtures/retirement-plan.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute } from "./compute.js";
import { retirementPlan } from "../../../qa/fixtures/retirement-plan.mjs";
import { emptyPlan } from "../../../core/schema/migrate.js";

test("sequence-risk: runs on the sample couple and on an empty plan", () => {
  const d = compute(retirementPlan(), { today: "2026-09-16", paths: 200, quick: true });
  assert.ok(d && typeof d === "object");
  assert.ok(compute(emptyPlan(), { today: "2026-09-16", paths: 200, quick: true }));
});

test("S11: the page saves nothing; opening How this is worked out writes nothing and shows the four runs", async () => {
  const { renderPage, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const r = await renderPage(new URL("./view.js", import.meta.url).href, retirementPlan(), "2026-09-16");
  const part = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "runs");
  assert.ok(part && !part.open, "shut at first");
  part.setAttribute("open", ""); part.dispatch("toggle");
  assert.match(textOf(part), /As it happened from \d{4}.*Worst years first.*Best years first.*Steady, as assumed/);
  assert.equal(r.saved.length, 0);
});

// uv-v1 (p8-seq-contradiction, S18, S19): orderSays adds hurt and why; the hero's one filled button is chosen by hurt
test("uv-v1: notWorse compares the low points (or gives the range), never 'do not lower'; hurt and why per case; the button by hurt", async () => {
  const { orderSays, nextOf, roundedMoney } = await import("./view.js");
  const run = (key, endReal, lowestReal, success = true, failAge = null) => ({ key, endReal, lowestReal, success, failAge });
  // case a: the bad years first end higher but fall lower on the way
  const a = orderSays({ runs: [run("worst-first", 980116, 297011), run("actual", 898517, 532442), run("best-first", 887834, 645908)] });
  assert.equal(a.key, "notWorse");
  assert.equal(a.text, "Your savings last in every order of the years. With the bad years first they fall to about $297,000 at their lowest, against about $532,000 in the order they really came, then recover.");
  assert.equal(a.hurt, false);
  assert.match(a.why, /^Ending higher with the bad years first can happen when little comes out of savings each year/);
  // case b: the low points round the same: the range of the three endings
  const b = orderSays({ runs: [run("worst-first", 980116, 500100), run("actual", 898517, 500200), run("best-first", 700000, 500300)] });
  assert.equal(b.text, `Your savings last in every order of the years: they end between about ${roundedMoney(700000)} and ${roundedMoney(980116)} whichever comes first.`);
  for (const x of [a, b]) assert.doesNotMatch(x.text, /do not lower/);
  // matters: the lesson leaves the first sentence for why; hurt when the bad years first rank lowest
  const m = orderSays({ runs: [run("worst-first", 1e6, 1e5), run("actual", 2e6, 1e5), run("best-first", 4e6, 1e5)] });
  assert.equal(m.key, "matters");
  assert.equal(m.hurt, true);
  assert.equal(m.why, "Bad years early, while you take money out, hurt more than the same years later.");
  assert.doesNotMatch(m.text, /hurt/);
  // someOut: hurt follows the ranking its last sentence says; small and sameOut: no lesson, no hurt
  const so = orderSays({ runs: [run("worst-first", 0, 0, false, 77), run("actual", 0, 0, false, 87), run("best-first", 3.8e6, 1e6)] });
  assert.equal(so.key, "someOut"); assert.equal(so.hurt, true); assert.equal(so.why, "");
  const so2 = orderSays({ runs: [run("worst-first", 1e6, 1e5), run("actual", 0, 0, false, 87), run("best-first", 3.8e6, 1e6)] });
  assert.equal(so2.key, "someOut"); assert.equal(so2.hurt, false);
  const sm = orderSays({ runs: [run("worst-first", 1e6, 1e5), run("actual", 1.01e6, 1e5), run("best-first", 1.02e6, 1e5)] });
  assert.deepEqual([sm.key, sm.hurt, sm.why], ["small", false, ""]);
  const same = orderSays({ runs: [run("worst-first", 0, 0, false, 66), run("actual", 0, 0, false, 66), run("best-first", 0, 0, false, 67)] });
  assert.deepEqual([same.key, same.hurt, same.why], ["sameOut", false, ""]);
  assert.deepEqual(nextOf(m), { href: "#/retirement/buckets", label: "Plan a cash buffer ›" });
  assert.deepEqual(nextOf(a), { href: "#/retirement/projection", label: "Will the money last? ›" });
});

test("uv-v1: the lesson is the first line inside the runs part; opening it writes nothing; More on this never repeats the button", async () => {
  const { renderPage, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const r = await renderPage(new URL("./view.js", import.meta.url).href, familyPlan("2026-11-13"), "2026-11-13");
  const part = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "runs");
  part.setAttribute("open", ""); part.dispatch("toggle");
  assert.match(textOf(part.querySelector(".fold-body")), /^Bad years early, while you take money out, hurt more than the same years later\./);
  const btn = r.root.all().find((e) => e.tagName === "A" && /\bbtn\b/.test(e.className));
  const rows = r.root.all().filter((e) => e.tagName === "A" && e.className === "row-link").map((e) => e.getAttribute("href"));
  assert.ok(rows.length >= 2 && !rows.includes(btn.getAttribute("href")));
  assert.equal(r.saved.length, 0);
});
