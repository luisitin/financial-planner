// tests/us-s3-first-card.test.mjs -- first-view check S19 (qa/first-view-lib.mjs firstCard, entryFor, judge;
// docs/OPTIONAL.md R4 and section 13): a page's first card is a headline that is the answer, then about 25 words and
// never more than 40 before its first button, tile, list or part (review findings p9-hero-density-everywhere, p6-hero-walls,
// p10-05, p5-hero-long, p7-hero-longtext, p10-16).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as K from "./first-view.kinds.mjs";
import { loadApp, firstCard, entryFor, judge, readKnown } from "../qa/first-view-lib.mjs";

const app = await loadApp();
const ui = app.ui, h = ui.h;
const page = (...kids) => h("div", { dataset: { page: "taxes/check" } }, ...kids);
const card = (...kids) => h("section", { class: "card" }, ...kids);
const say = (n) => Array.from({ length: n }, (_, i) => `word${i + 1}`).join(" ") + ".";

test("S19: firstCard counts the words under the headline, up to the first stopper", () => {
  const plain = firstCard(page(card(h("h1", {}, "You would owe about $5,253 in April"), h("p", {}, say(25)))));
  assert.equal(plain.words, 25); assert.equal(plain.heading, "You would owe about $5,253 in April"); assert.equal(plain.stop, "end");
  const btn = firstCard(page(card(h("h1", {}, "Your taxes"), h("p", {}, say(20)), ui.button("Save"), h("p", {}, say(30)))));
  assert.deepEqual([btn.words, btn.stop, btn.after], [20, "button", 30], "words after a button are loose text, not the card's words");
  const notice = firstCard(page(card(h("h1", {}, "Your taxes"), ui.notice("warn", say(50)), h("p", {}, say(10)))));
  assert.equal(notice.words, 10, "a notice's words are not counted");
  const shut = firstCard(page(card(h("h1", {}, "Your taxes"), h("p", {}, say(5)), h("details", {}, h("summary", {}, "How this is worked out"), h("p", {}, say(80))))));
  assert.deepEqual([shut.words, shut.stop, shut.after], [5, "part", 0], "a shut part stops and nothing inside it is loose text");
  const prog = firstCard(page(card(h("h1", {}, "Your fund"), h("p", {}, say(8)), h("div", { class: "progress" }), h("p", {}, say(3)))));
  assert.deepEqual([prog.words, prog.stop], [8, "picture"]);
});

test("S19: the headline is an h1-h3, else a tile met before any text, else the first block holding text", () => {
  const tile = firstCard(page(card(ui.stat("Left after bills", "$1,234,567"), h("p", {}, say(12)))));
  assert.equal(tile.words, 12, "the tile is the headline, its words are not counted");
  assert.equal(tile.heading.includes("1, 234"), false, "the zero-width space ui.stat puts after a comma is no space");
  const noH = firstCard(page(card(h("p", {}, "Most of your money is in one place"), h("p", {}, say(14)))));
  assert.deepEqual([noH.heading, noH.words], ["Most of your money is in one place", 14]);
  const zw = firstCard(page(card(h("h2", {}, "Saved"), h("p", {}, "about $1,​234,​567 so far"))));
  assert.equal(zw.words, 4, "a figure that ui.stat may wrap at its commas is one word");
});

test("S19: a page that opens on its parts or links card, or has no card, has no first card", () => {
  assert.equal(firstCard(page(h("section", { class: "card", dataset: { parts: "" } }, h("p", {}, say(60))), card(h("h1", {}, "x"), h("p", {}, say(60))))), null);
  assert.equal(firstCard(page(h("h1", {}, "Your taxes"), h("p", {}, say(60)))), null);
  const hidden = firstCard(page(h("details", {}, h("summary", {}, "More"), card(h("h1", {}, "Inside"), h("p", {}, say(60)))), card(h("h1", {}, "Seen"), h("p", {}, say(3)))));
  assert.deepEqual([hidden.heading, hidden.words], ["Seen", 3], "a card inside a shut part is never the first card");
});

const result = (words, who = "family") => ({
  key: "taxes/check", households: { family: { words: 50, figs: 1, boxes: 0, tiles: 0, filled: 1, parts: 0, rows: 0 } },
  checks: words > 40 ? [{ id: "S19", who, what: "over" }] : [], late: [], notes: [], hero: { [who]: { words, heading: "Your taxes", stop: "end", after: 0 } },
});

test("S19: entryFor writes the worst first card rounded up to ten; judge holds the page to it", () => {
  assert.deepEqual(entryFor(result(57), "answer", K), { checks: { S19: 1 }, hero: 60 });
  assert.equal(entryFor(result(30), "answer", K), null, "a first card within 40 words needs no entry");
  assert.match(judge(result(57), "answer", null, K).fails.join("\n"), /^S19: 1 time/, "S19 with no entry fails");
  assert.deepEqual(judge(result(57), "answer", { checks: { S19: 1 }, hero: 60 }, K).fails, []);
  const up = judge(result(66), "answer", { checks: { S19: 1 }, hero: 60 }, K);
  assert.deepEqual(up.fails, ["first card: 66 words under the headline (family), above this page's entry 60 in tests/first-view.known.json (budget 40): a count there may only go down"]);
  const done = judge(result(30), "answer", { checks: { S19: 1 }, hero: 60 }, K);
  assert.deepEqual(done.fails, []); assert.ok(done.notes.some((x) => /^lower me: first card 30 words .*delete "hero"/.test(x)));
  assert.ok(judge(result(43), "answer", { checks: { S19: 1 }, hero: 60 }, K).notes.some((x) => /lower "hero" to 50/.test(x)));
  assert.deepEqual(judge(result(57), "answer", { checks: { S19: 1 }, hero: 60 }, { BUDGETS: K.BUDGETS, EMPTY_BUDGET: K.EMPTY_BUDGET }).fails, [], "the budget defaults to 40");
});

test("S19: every entry with the check in the counts file has a hero of 50 or more, rounded to ten", () => {
  assert.equal(K.FIRST_CARD.words, 40); assert.equal(K.FIRST_CARD.aim, 25);
  const known = readKnown();
  for (const [key, e] of Object.entries(known)) {
    if (key.startsWith("_")) continue;
    assert.equal(e.checks?.S19 !== undefined, e.hero !== undefined, `${key}: checks.S19 and hero come together`);
    if (e.hero === undefined) continue;
    assert.ok(e.hero >= 50 && e.hero % 10 === 0, `${key}: hero ${e.hero}`);
    assert.ok(!K.CLAUDE_A_LANE.includes(key), `${key} is claude-a's`);
  }
});
