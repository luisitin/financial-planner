// tests/ub-b2-shell.test.mjs -- the shell's usability fixes of 2026-11-26 (batch ub, track b2): the owner's review found a
// blank screen after Add or Remove, a search that put topic names above the page named for the word, a step of the path
// with three names, and more. Each test names the finding it answers. Pure rules run in Node; what only a browser can do
// (the scroll, the menu) is pinned by the source of core/app.js, core/place.js and the guide's frame.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { shortAfterSave, namedRow, nameWords } from "../core/place.js";

const read = (p) => fs.readFileSync(fileURLToPath(new URL(p, import.meta.url)), "utf8");
const APP = read("../core/app.js"), PLACE = read("../core/place.js");

// ---------------------------------------------------------------- 1. j2-F25: no blank screen after Add or Remove
test("j2-F25: a redrawn page shorter than where the person stood is short; one that reaches the place is not", () => {
  assert.equal(shortAfterSave(1140, 138), true, "Income after Remove: stood at 1,140, the page now ends at 138");
  assert.equal(shortAfterSave(138, 138), false);
  assert.equal(shortAfterSave(139, 138), false, "a pixel of rounding is not short");
  assert.equal(shortAfterSave(0, 0), false);
});
test("j2-F25: the save's line names the row it added (the row sharing the most of its words)", () => {
  const rows = ["ana 59% of the total $6,667 a month", "weekend tutoring $300 every month · ana $300 a month edit ›", "bo 41% of the total"];
  assert.equal(namedRow(rows, "Weekend tutoring added. 1 of our guesses moved with it."), 1, "not the share rows that changed with it");
  assert.equal(namedRow(rows, "Changes saved."), null, "a line that names nothing names no row");
  assert.deepEqual(nameWords("Piano lessons added."), ["piano", "lessons"]);
});
test("j2-F25: afterSave lets the room go at once and brings the changed row under the top bar when the page is short", () => {
  const after = PLACE.slice(PLACE.indexOf("export function afterSave("), PLACE.indexOf("export function tappedRect("));
  assert.match(after, /if \(!late && root\.style\.minHeight\) \{/, "only a page not working out its answer");
  assert.match(after, /root\.style\.minHeight = "";[\s\S]*shortAfterSave\(want\(\), maxY\)[\s\S]*changedThing\(root, snap\)/);
  assert.match(after, /else root\.style\.minHeight = room;/, "a page long enough keeps today's hold");
  const before = PLACE.slice(PLACE.indexOf("export function before("), PLACE.indexOf("export function afterSave("));
  assert.match(before, /rows: new Set\(rowsOf\(root\)\.map\(rowWords\)\), notes: new Set\(notesOf\(root\)\.map\(rowWords\)\)/, "the rows and lines as they were drawn");
  // the bottom note of an earlier save goes when this save's own line can be read (no "added" note after a remove)
  assert.match(APP, /if \(fresh\.some\(readable\)\) \{ document\.querySelector\("\.save-echo:not\(\.info\)"\)\?\.remove\(\); return; \}/);
});
