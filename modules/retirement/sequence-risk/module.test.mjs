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
