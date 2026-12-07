// The full checks for this page are in tests/investments.test.mjs (fixture qa/fixtures/investments-plan.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute } from "./compute.js";
import { investmentsPlan } from "../../../qa/fixtures/investments-plan.mjs";
import { emptyPlan } from "../../../core/schema/migrate.js";

test("asset-location: runs on the investments fixture and on an empty plan", () => {
  const d = compute(investmentsPlan(), { today: "2026-09-16" });
  assert.ok(d && typeof d === "object");
  assert.ok(compute(emptyPlan(), { today: "2026-09-16" }));
});

// usability review 2026-11-26 (p6-jargon): the rates and the rules of thumb wait in one shut part; opening it writes nothing
test("S11: the page saves nothing (no box, no form, no store.update); 'How this is worked out' starts shut and opening it writes nothing", async () => {
  const { renderPage, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const r = await renderPage(new URL("./view.js", import.meta.url), investmentsPlan(), "2026-11-15", { route: { rest: [], query: {} } });
  const how = r.root.querySelectorAll("details").find((x) => x.dataset.part === "how");
  assert.ok(how && !how.hasAttribute("open"));
  how.querySelector("summary").dispatch?.("click", { isTrusted: false });
  how.setAttribute("open", "");
  how.dispatch?.("toggle", { newState: "open" });
  assert.match(textOf(how), /Rules of thumb/);
  assert.equal(r.saved.length, 0);
  const src = (await import("node:fs")).readFileSync(new URL("./view.js", import.meta.url), "utf8");
  assert.doesNotMatch(src, /store\.update|"form"/);
});
