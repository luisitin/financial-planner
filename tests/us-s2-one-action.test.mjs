// tests/us-s2-one-action.test.mjs -- first-view check S18 (qa/first-view-lib.mjs NO_FILLED, noFilledReason, oneAction;
// docs/OPTIONAL.md section 13): every household's first view shows at least one filled button, the page's next step,
// unless the page marks the state data-no-filled with a reason the design log chose (review finding p10-15).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadApp, count, structure, handWritten, oneAction, noFilledReason, NO_FILLED, ROOT } from "../qa/first-view-lib.mjs";

const app = await loadApp();
const ui = app.ui, h = ui.h;
const page = (...kids) => h("div", { dataset: { page: "taxes/check" } }, ...kids);
const s18 = (root) => oneAction(count(root), root).map((c) => c.id);
const shut = (...body) => h("details", { class: "fold" }, h("summary", {}, "More options"), ...body);

test("S18: no filled button is found; a known reason lets it pass; an unknown one and a hidden marker do not", () => {
  assert.deepEqual(s18(page(h("h1", {}, "Your taxes"))), ["S18"], "a heading alone");
  assert.deepEqual(s18(page(h("h1", {}, "Your taxes"), ui.button("Save"))), [], "a filled Save");
  assert.deepEqual(s18(page(h("section", { class: "card", dataset: { noFilled: "asking" } }, h("p", {}, "Did you pay anything this year?")))), [], "a known reason");
  const odd = page(h("section", { class: "card", dataset: { noFilled: "because" } }, h("p", {}, "Nothing to do.")));
  assert.deepEqual(s18(odd), ["S18"], "an unknown reason");
  assert.match(oneAction(count(odd), odd)[0].what, /data-no-filled="because" is not a reason in NO_FILLED.*does-not-apply, asking/);
  assert.deepEqual(s18(page(h("h1", {}, "Your taxes"), shut(h("p", { dataset: { noFilled: "asking" } }, "Hidden")))), ["S18"], "a marker inside a shut part");
  assert.deepEqual(s18(page(h("h1", {}, "Your taxes"), shut(ui.button("Save")))), ["S18"], "a filled button inside a shut part");
  assert.match(oneAction(count(page(h("h1", {}, "x"))), page())[0].what, /no filled button on the first view/);
});

test("S18: a missing count, a drawing that failed or one with a filled button is never judged", () => {
  assert.deepEqual(oneAction(undefined, page()), []);
  assert.deepEqual(oneAction({ error: "it threw" }, page()), []);
  assert.deepEqual(oneAction({ filled: 1 }, page()), []);
});

test("noFilledReason reads the first marker a person could see, and a summary counts as seen", () => {
  assert.equal(noFilledReason(page(h("p", {}, "x"))), null);
  assert.equal(noFilledReason(page(h("section", { dataset: { noFilled: "" } }, "x"))), null, "an empty marker is none");
  assert.equal(noFilledReason(page(h("div", { class: "only-wide", dataset: { noFilled: "chips" } }), h("div", { dataset: { noFilled: "downloads" } }))), "downloads", "the wide markup is not read");
  assert.equal(noFilledReason(page(h("details", { class: "fold" }, h("summary", { dataset: { noFilled: "chips" } }, "More")))), "chips");
});

test("NO_FILLED: five lowercase ids, each in plain words naming its source", () => {
  assert.deepEqual(Object.keys(NO_FILLED), ["does-not-apply", "asking", "at-the-bank", "chips", "downloads"]);
  for (const [id, why] of Object.entries(NO_FILLED)) {
    assert.match(id, /^[a-z]+(-[a-z]+)*$/, id);
    assert.match(why, /design log 2026-\d\d-\d\d '[^']+'/, `${id} names its design log entry`);
  }
});

test("S18 is judged in measurePage only: structure() and handWritten() still pass a drawing with no filled button", () => {
  const root = page(h("h1", {}, "Your taxes"), h("p", {}, "Nothing to do here yet."));
  assert.deepEqual(structure(root), []);
  assert.deepEqual(handWritten(root), []);
  const src = fs.readFileSync(path.join(ROOT, "qa", "first-view-lib.mjs"), "utf8");
  assert.equal((src.match(/oneAction\(/g) ?? []).length, 3, "defined once, named once in its doc comment, called once in take()");
  assert.match(src, /r\.households\[who\] = count\(d\.root\);\n\s+add\(who, oneAction\(r\.households\[who\], d\.root\)\);/);
});
