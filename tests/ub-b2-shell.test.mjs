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

// ---------------------------------------------------------------- 2. j1-search-rank, j2-F41: Best matches and plain words
import { bestMatches, PATH_PAGES, titleHit, PLAIN } from "../core/search.js";
import { PATH_STEPS } from "../modules/overview/guide/journeys.js";
import { GROUPS } from "../core/groups.js";
import registry from "../modules/registry.js";
const offered = [];
for (const r of registry) { const m = (await r.load()).default; if (m.status !== "planned" && !m.placeholder && !m.builderOnly) offered.push(m); }
const best = (q) => bestMatches(offered, q, { groupTitle: (m) => GROUPS.find((g) => g.id === m.group)?.title ?? "", groupAt: (m) => GROUPS.findIndex((g) => g.id === m.group) }).map((m) => m.title);
test("j1-search-rank: the pages named for the word come first, the path's pages first among them", () => {
  assert.deepEqual(best("debt").slice(0, 2), ["Pay off debts", "Debts"], "was 9th and 1st under 'Assets and debts'");
  assert.equal(best("spend")[0], "Expenses", "was 6th, after four retirement pages");
  assert.deepEqual(best("budget").slice(0, 2), ["Budget", "Expenses"], "the page whose title is the word, then the one whose plain words are");
  assert.equal(best("tax")[0], "Federal estimate");
  assert.ok(best("am i ok").includes("Your plan") && best("am i ok").includes("Dashboard"), "found nothing");
  assert.ok(best("debt").length <= 5);
  assert.deepEqual(best(""), []);
  assert.equal(titleHit({ title: "Pay off debts" }, "debt"), 1, "a title holding the word, by its stem");
});
test("j2-F41: plain words find the pages that answer them", () => {
  for (const q of ["car loan", "my debts", "what I owe", "credit card debt"]) assert.ok(best(q).includes("Debts") && best(q).includes("Pay off debts"), `${q}: ${best(q)}`);
  for (const q of ["died", "die", "if my partner died", "widow", "death"]) assert.equal(best(q)[0], "Life insurance needs", q);
  for (const q of ["move house", "bigger house"]) assert.equal(best(q)[0], "House down payment", q);
  assert.ok(best("moving house").slice(0, 2).includes("House down payment"), "with Life events, whose own phrase it is");
  for (const q of ["bigger text", "font", "large print", "hard to read"]) assert.equal(best(q)[0], "Settings", q);
});
test("b2-P8, b2-G4: Best matches holds only strong hits: a title that is or holds the word, or a plain phrase that is it", () => {
  assert.deepEqual(best("insurance"), ["Life insurance needs"], "was Mortgage, Healthcare before 65, Medicare (phrases holding the word)");
  assert.equal(best("print").length, 0, "was Settings alone, above the pages that print");
  assert.equal(best("read").length, 0, "was Settings above Document reader");
  assert.ok(!best("car").includes("Credit cards"), "a word start is not a best match");
  assert.ok(!best("savings").includes("How much to take out"));
  assert.equal(best("save")[0] !== "Goal seek", true);
  assert.notEqual(best("tax")[1], "Estate tax", "the Taxes topic's pages before Estate tax");
  assert.equal(best("owe")[0], "Debts", "was Federal estimate");
  assert.ok(!PLAIN["system/settings"].includes("letters"), "a bare word that pulled Settings into every search for letters");
});
test("b2-G3, b2-P9: one page and one title are listed once", () => {
  for (const q of ["emergency", "job", "car", "debt", "car loan"]) { const b = best(q); assert.equal(new Set(b).size, b.length, `${q}: ${b}`); }
  const nav = APP.slice(APP.indexOf("function buildNav("), APP.indexOf("function hideRow("));
  assert.match(nav, /pagesInGroup\(g\.id\)\.filter\(\(m\) => !q \|\| \(m\.group === g\.id && !best\.includes\(m\)\)\)/, "a best match is not again under a topic; the `also` copy is not drawn while typing");
  assert.match(nav, /if \(q && !groups\.length && !best\.length\) \{/, "no 'No page matches' under best matches");
});
test("b2-P5: every step's name finds its page first", () => {
  for (const st of PATH_STEPS) {
    const page = offered.find((m) => `${m.group}/${m.id}` === st.page);
    if (!page) continue;
    const pick = bestMatches(offered, st.name, { groupTitle: (m) => GROUPS.find((g) => g.id === m.group)?.title ?? "", groupAt: (m) => GROUPS.findIndex((g) => g.id === m.group) });
    assert.ok(pick.slice(0, 2).includes(page), `${st.name}: ${pick.map((m) => m.title)}`);
    const said = [...(page.aliases ?? []), ...(PLAIN[st.page] ?? [])].map((a) => a.toLowerCase());
    assert.ok(said.includes(st.name.toLowerCase()) || page.title.toLowerCase() === st.name.toLowerCase(), `${st.name} is one of ${st.page}'s plain words`);
  }
});
test("the search's path pages are Your plan, the Dashboard and the guide's path steps, in order", () => {
  assert.deepEqual(PATH_PAGES.slice(0, 2), ["overview/plan", "overview/dashboard"]);
  assert.deepEqual(PATH_PAGES.slice(2), PATH_STEPS.map((s) => s.page));
});
test("the menu draws Best matches before the topics, only while a word is typed", () => {
  const nav = APP.slice(APP.indexOf("function buildNav("), APP.indexOf("function hideRow("));
  assert.match(nav, /if \(q\) \{\n\s+const offered = [\s\S]*bestMatches\(offered, q,/);
  assert.ok(nav.indexOf('"Best matches"') < nav.indexOf("for (const g of GROUPS)"), "before the topics");
});

// ---------------------------------------------------------------- 3. j2-F20: the topic Debt holds Debts
test("j2-F20: the menu's Debt topic lists Debts first, and the topic of what you own says so in plain words", () => {
  const debt = GROUPS.find((g) => g.id === "debt"), bal = GROUPS.find((g) => g.id === "balance");
  assert.deepEqual(debt.also, ["balance/liabilities"]);
  assert.equal(bal.title, "What you own and owe", "rule 14: 'what you own', not 'assets'");
  for (const g of GROUPS) for (const k of g.also ?? []) assert.ok(offered.some((m) => `${m.group}/${m.id}` === k && m.group !== g.id), `${g.id} also lists ${k}, a page of another topic`);
  const fn = APP.slice(APP.indexOf("function pagesInGroup("), APP.indexOf("// ---------------------------------------------------------------- sidebar"));
  assert.match(fn, /return \[\.\.\.also, \.\.\.own\];/, "listed first");
});

// ---------------------------------------------------------------- 4. p2-way-on-links-to-itself, p1-28: one way on, never to itself
import { wayOn, sameWay, pathOf } from "../modules/overview/guide/frame.js";
test("p2: the way-on row never links to the page it sits on; it says where the person is", () => {
  assert.deepEqual(wayOn({ text: "Continue your plan: Enter what goes out ›", href: "#/cashflow/expenses" }, "cashflow/expenses"),
    { kind: "line", text: "You are on the next step of your plan: enter what goes out." });
  assert.deepEqual(wayOn({ text: "Continue your plan: Enter what goes out ›", href: "#/cashflow/expenses" }, "cashflow/income"), { kind: "link" });
  assert.deepEqual(wayOn({ text: "This is step 2 of 8 of your plan ›", href: "#/cashflow/expenses?guide=plan&step=month" }, "cashflow/expenses"), { kind: "link" }, "it opens the step in place");
  assert.equal(wayOn(null, "x/y"), null);
  assert.equal(pathOf("#/overview/setup/ages?x=1"), "overview/setup/ages");
});
test("p1-28: the row is not drawn while the page's own filled button goes to the same place", () => {
  assert.equal(sameWay(["#/overview/setup"], "#/overview/setup"), true, "an empty Monthly check-in: 'Set up my plan ›' once");
  assert.equal(sameWay(["#/overview/setup?from=x"], "#/overview/setup"), true);
  assert.equal(sameWay(["#/household/people"], "#/overview/setup"), false);
  assert.equal(sameWay([], "#/overview/setup"), false);
  const f = read("../modules/overview/guide/frame.js");
  assert.match(f, /row\.hidden = sameWay\(\[\.\.\.page\.querySelectorAll\("a\.btn\[href\]:not\(\.secondary\)"\)\]/);
  assert.match(f, /\.gb-compact\[hidden\] \{ display: none; \}/);
});
