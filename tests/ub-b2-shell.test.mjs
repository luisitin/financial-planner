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
  assert.equal(bal.title, "Own and owe", "rule 14: 'what you own', not 'assets'; three words, as before, so Settings and Help stay at their counts");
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

// ---------------------------------------------------------------- 5. j2-F26: a moved guess is named, or not said
import { movedWords, guessFigure, guessPage } from "../core/shell-words.js";
test("j2-F26: only a guess shown on this page is said, by name, with its old and new figure", () => {
  const est = { "spend:groceries": { label: "Groceries", unit: "month", page: "cashflow/expenses" }, "overview/setup:ss": { label: "Social Security at full age", unit: "month", page: "retirement/social-security" }, "debt.mortgage.rate": { label: "Mortgage interest rate", unit: "rate", page: "balance/liabilities" }, "x": { label: "Pay a month", unit: "month", page: "#/cashflow/income" } };
  // j2's typed-in family: adding Weekend tutoring on Income moved the Social Security guess, shown on another page
  assert.equal(movedWords([{ k: "overview/setup:ss", from: 2910, to: 3006 }], { estimators: est, page: "cashflow/income" }), "", "was '1 of our guesses moved with it.'");
  assert.equal(movedWords([{ k: "spend:groceries", from: 620, to: 640 }], { estimators: est, page: "cashflow/expenses" }), "Our guess for groceries went from $620 a month to $640 a month.");
  assert.equal(movedWords([{ k: "spend:groceries", from: 620, to: 640 }, { k: "spend:groceries", from: 100, to: 110 }], { estimators: est, page: "cashflow/expenses" }), "Our guess for groceries went from $620 a month to $640 a month. 1 more of our guesses here moved too.");
  assert.equal(movedWords([{ k: "debt.mortgage.rate", from: 0.065, to: 0.0625 }], { estimators: est, page: "balance/liabilities" }), "Our guess for mortgage interest rate went from 6.5% to 6.25%.");
  assert.equal(movedWords([{ k: "x", from: 10, to: 20 }], { estimators: est, page: "cashflow/income" }), "Our guess for pay went from $10 a month to $20 a month.", "a page written '#/...' is the same page; 'a month' said once, with the figures");
  assert.equal(movedWords([{ k: "unknown", from: 1, to: 2 }], { estimators: est, page: "cashflow/expenses" }), "");
  assert.equal(guessFigure(3, "age"), null, "an age is not said as money");
  assert.doesNotMatch(APP, /of our guesses moved with it/, "the old words are gone");
  assert.match(APP, /movedWords\(moved, \{ estimators: GUESS\.estimators, page: `\$\{m\.group\}\/\$\{m\.id\}`/);
});
test("b2-P1: with the app's own merged estimators (page is a function), a guess shown on the page saved is named", async () => {
  const { default: registry } = await import("../modules/registry.js");
  const { mergeEstimators } = await import("../core/estimate/index.js");
  const mods = [];
  for (const e of registry) { const m = (await e.load()).default; mods.push({ from: `${e.group}/${e.id}`, estimators: m.estimators, tables: m.guessTables }); }
  const real = mergeEstimators(mods).estimators;
  assert.ok(Object.keys(real).length > 20);
  for (const [k, e] of Object.entries(real)) assert.match(guessPage(e), /^[a-z-]+\/[a-z0-9-]+$/, `${k}: its page is read as group/id`);
  assert.equal(movedWords([{ k: "debt.credit.payment", from: 70, to: 40 }], { estimators: real, page: "balance/liabilities" }), "Our guess for credit card payment went from $70 a month to $40 a month.");
  assert.equal(movedWords([{ k: "spend.groceries", from: 620, to: 640 }], { estimators: real, page: "cashflow/expenses" }), "Our guess for groceries went from $620 a month to $640 a month.");
  assert.equal(movedWords([{ k: "account.retire.balance", from: 24000, to: 26000 }], { estimators: real, page: "balance/net-worth" }), "Our guess for retirement savings at work went from $24,000 to $26,000.");
  assert.equal(movedWords([{ k: "taxes/federal:withheld", from: 5000, to: 5200 }], { estimators: real, page: "taxes/federal" }).startsWith("Our guess for federal tax withheld"), true, "an address with ?show= is the same page");
  assert.equal(movedWords([{ k: "overview/setup:ss", from: 2910, to: 3006 }], { estimators: real, page: "cashflow/income" }), "", "shown on another page: not said");
  assert.equal(guessPage({ page: () => { throw new Error("x"); } }), "");
});

// ---------------------------------------------------------------- 6-8. the path's step: one name, a slim strip, one filled button, a short note
import { SAY_AT } from "../modules/overview/guide/frame.js";
const FRAME = read("../modules/overview/guide/frame.js");
const PATH = FRAME.slice(FRAME.indexOf("function pathMode()"));
test("j2-F31, j1-step-names, p1-23, j2-F32: one slim strip with the step's one name; the same name at the foot and in the top bar", () => {
  assert.match(PATH, /ui\.h\("nav", \{ class: "gb-strip", "aria-label": "Your plan" \}/, "a strip, not a card");
  assert.doesNotMatch(PATH, /class: "card gb-root"|gb-task/, "no card and no long instruction at the top");
  assert.match(PATH, /`\$\{where\} · `\), name\)/, "Step 2 of 8 · Your month");
  assert.match(PATH, /ui\.h\("h2", \{ class: "gn-k", id: "gn-h" \}, `\$\{where\} · \$\{name\}`\)/, "the foot card says the same name (was the step's title, a third name)");
  assert.match(PATH, /after: afterEl, title: name \}/, "the frame hands the shell the step's name");
  assert.match(APP, /if \(frame\?\.title\) \{ document\.getElementById\("page-title"\)\.textContent = frame\.title;/, "the top bar says it");
  assert.match(PATH, /bar\.index === 2 \? ui\.h\("p", \{ class: "gn-line" \}, "You can leave any time\. Your place is saved\."\)/, "said once, at the foot of step 2");
  assert.match(FRAME, /\.gb-strip \.gb-links \{ display: flex; flex-wrap: wrap; align-items: baseline;/, "the two text links on one baseline");
  assert.match(PATH, /showBtn\.hidden = !t \|\| !below\(t\)/, "Show me where only while the place is below the first screen");
});
import { outlineNext, sayAt, SAY_GUESS } from "../modules/overview/guide/frame.js";
test("j2-F46, b2-P2, b2-G1, b2-P13: Next is outlined only while another filled button is on the screen with it", () => {
  const r = (top, h = 44) => ({ top, bottom: top + h, height: h });
  const TOP = 56, BOT = 844;
  assert.equal(outlineNext(r(700), [r(600)], TOP, BOT), true, "Your month with the add form open: Add expense just above Next");
  assert.equal(outlineNext(r(700), [r(-900)], TOP, BOT), false, "Emergency fund: 'Save the new balance' 1,500 px higher leaves Next filled");
  assert.equal(outlineNext(r(700), [r(30, 20)], TOP, BOT), false, "a button under the top bar is not on the screen");
  assert.equal(outlineNext(r(700), [r(500, 0)], TOP, BOT), false, "a button not drawn");
  assert.equal(outlineNext(r(1200), [r(600)], TOP, BOT), false, "Next not on the screen: nothing to choose between");
  assert.equal(outlineNext(r(700), [], TOP, BOT), false);
  assert.match(PATH, /nextEl\.classList\.toggle\("secondary", outlineNext\(nextEl\.getBoundingClientRect\(\), filledOf\(\)\.map/, "measured on the screen");
  assert.match(PATH, /addEventListener\("scroll", later, \{ passive: true \}\)/, "again as the person scrolls");
  assert.match(PATH, /getComputedStyle\(b\)\.backgroundColor === acc/, "a button counts by its look: filled with the accent");
  assert.doesNotMatch(PATH, /formOpen/, "an open form far above no longer outlines Next");
});
test("b2-P3: a waiting step says what it needs once, in the foot card with its 44 px 'Add it', not again in the strip", () => {
  const strip = PATH.slice(PATH.indexOf("const barEl = "), PATH.indexOf("// the card at the bottom"));
  assert.doesNotMatch(strip, /bar\.waiting|Add it/, "was a 45 x 16 px 'Add it ›' in the strip, the same sentence as the foot card's");
  assert.match(PATH, /const stateLine = bar\.waiting \? \["This step needs ", bar\.waiting\.what, " first\. ", bar\.waiting\.href \? navP\(bar\.waiting\.href, "Add it ›", null\)/);
  assert.match(FRAME, /\.gn-root \.gn-state a \{ font-weight: 600; display: inline-flex; align-items: center; min-height: 44px;/, "44 px there");
});
test("b2-P10: the bills note speaks of the 'our guess' mark only where a bill carries it", () => {
  const fold = (text) => ({ textContent: `See or change each bill${text}` });
  const at = (text) => ({ label: "See or change each bill", el: { textContent: "See or change each bill", closest: () => fold(text) } });
  assert.equal(sayAt(at("Rent $1,900 Groceries $700")), "These are your bills. Tap one to change it.", "the family: 0 of 13 bills marked");
  assert.equal(sayAt(at("Groceries $620 our guess")), SAY_GUESS["See or change each bill"]);
  assert.equal(sayAt({ label: "Save plan", el: { closest: () => null } }), SAY_AT["Save plan"]);
  assert.equal(sayAt({ label: "nothing here", el: { closest: () => null } }), null);
});
test("b2-P11: typing in a form is said once, on the next page; only boxes with no form warn before leaving", () => {
  assert.match(FRAME, /isDirty\(\[\.\.\.page\.querySelectorAll\("input, select, textarea"\)\]\.filter\(\(c\) => !c\.form\), starts\)/);
});
test("j1-guide-toast: the note says only what to do there, in 12 words or fewer, under the top bar, and goes by itself", () => {
  for (const [label, words] of Object.entries(SAY_AT)) {
    assert.ok(words.split(/\s+/).length <= 12, `${label}: ${words}`);
    assert.ok(words.includes(label) || label === "See or change each bill", `${label}: names the button it shows`);
    assert.doesNotMatch(words, /our guess/, `${label}: the mark is said only where a row carries it (SAY_GUESS)`);
  }
  const style = FRAME.slice(FRAME.indexOf(".gb-toast {"), FRAME.indexOf("\n", FRAME.indexOf(".gb-toast {")));
  assert.doesNotMatch(style, /bottom:/, "never fixed to the bottom");
  assert.match(style, /pointer-events: none/, "no button of its own; taps go through");
  const show = FRAME.slice(FRAME.indexOf("function showTarget("), FRAME.indexOf("function checkAi("));
  assert.match(show, /setTimeout\(close, 5000\)/);
  assert.match(show, /const evs = \["scroll", "touchstart", "pointerdown", "keydown", "wheel"\];/, "the first scroll, tap or key");
  assert.doesNotMatch(FRAME, /showTarget\(t, (step\.)?ask, ui\)/, "never the whole task again");
});

// ---------------------------------------------------------------- 9. j2-F40: a half-typed form left behind is said on the next page
import { unsavedWords, UNSAVED_WAYS } from "../core/shell-words.js";
import { typedSummary } from "../core/place.js";
test("j2-F40: the next page names what was typed and not added, and where", () => {
  const rec = { title: "Add an expense", boxes: [{ k: "C|INPUT|text|name|what is it", j: 0, v: "Piano lessons", d: "" }, { k: "C|INPUT|text|amount|amount", j: 0, v: "90", d: "" }, { k: "C|SELECT||period|how often", j: 0, v: "monthly", d: "monthly" }] };
  const sum = typedSummary(rec);
  assert.deepEqual(sum, { title: "Add an expense", button: "", name: "Piano lessons", amount: 90, box: null, boxKey: "C|INPUT|text|amount|amount" });
  assert.equal(unsavedWords([sum], "Your month"), "Piano lessons ($90) on Your month was not added.");
  assert.equal(unsavedWords([{ title: "Edit Groceries", button: "save changes", name: null, amount: 700, box: "Amount" }], "Expenses"), "Groceries: your change to $700 was not saved.", "b2-P7: the row is named");
  assert.equal(unsavedWords([sum, sum], "Your month"), "Piano lessons ($90) (and 1 more) on Your month was not added.");
  assert.equal(unsavedWords([], "x"), "");
  assert.equal(typedSummary({ title: "x", boxes: [{ k: "C|INPUT|text|name|what is it", v: "", d: "" }] }).name, null);
  assert.equal(UNSAVED_WAYS.back, "Go back and add it ›");
  assert.equal(UNSAVED_WAYS.dropped, "Dropped. Nothing was added.", "b2-P14: was 'Let go. Nothing was added.'");
  const show = APP.slice(APP.indexOf("async function show("), APP.indexOf("function keepWays("));
  assert.match(show, /if \(entry\.kind === "new" && fromKey !== place\.pageKeyOf\(location\.hash\)\) \{ const left = place\.unsavedOn\(fromKey\);/, "only a forward move to another page");
  assert.match(show, /if \(leftLine\) root\.append\(leftLine\);/, "at the top of the next page");
  assert.match(APP, /dataset: \{ back: "" \} \}, added \? UNSAVED_WAYS\.back : UNSAVED_WAYS\.backSave\)/, "the way back is the phone's Back when that page is just behind");
  assert.match(APP, /place\.forgetPage\(c\.key\)/, "Let it go forgets that typing");
});
import { droppedWords, formKind } from "../core/shell-words.js";
import { shortName } from "../core/place.js";
// the records as the app keeps them (b2 fix: read from the browser's session storage after typing on each page)
const rec = (fk, title, boxes) => ({ fk, title, boxes });
const named = (box, sum) => ({ ...sum, box });
test("b2-P6: a calculator left typed is not said ('See the answer', 'Compare', 'Work it out' save nothing)", () => {
  const quick = typedSummary(rec("will my savings last?§c:will my savings last?§see the answer§C|INPUT|text|saved|saved for retirement", "Will my savings last?", [{ k: "C|INPUT|text|saved|saved for retirement", j: 0, v: "77", d: "" }]));
  assert.equal(unsavedWords([quick], "Quick answers"), "", "was '$77 on Quick answers was not saved.'");
  const purchase = typedSummary(rec("the figures§f:the figures§compare§C|INPUT|text|price|price", "The figures", [{ k: "C|INPUT|text|price|price", j: 0, v: "77", d: "" }]));
  assert.equal(unsavedWords([purchase], "Big purchase planner"), "");
  const house = typedSummary(rec("the figures§f:the figures§work it out§C|INPUT|text|price|home price", "The figures", [{ k: "C|INPUT|text|price|home price", j: 0, v: "450000", d: "" }]));
  assert.equal(unsavedWords([house], "House down payment"), "");
  assert.equal(unsavedWords([house, typedSummary(rec("add an expense§c:expenses§add expense§x", "Add an expense", [{ k: "C|INPUT|text|name|what is it", j: 0, v: "Piano lessons", d: "" }]))], "Expenses"), "Piano lessons on Expenses was not added.", "the form that saves is the one said");
  const show = APP.slice(APP.indexOf("async function show("), APP.indexOf("function keepWays("));
  assert.match(show, /const leftLine = carried \? unsavedLine\(carried\) : null;[^\n]*\n\s+if \(leftLine\) root\.append\(leftLine\);/, "no empty amber line");
});
test("b2-P7: an unsaved edit names its row or its box, and letting it go says what stays", () => {
  const edit = typedSummary(rec("edit mortgage payment§c:expenses§save changes§C|INPUT|text|amount|amount", "Edit Mortgage payment", [{ k: "C|INPUT|text|amount|amount", j: 0, v: "55", d: "1,980" }]));
  assert.equal(unsavedWords([edit], "Expenses"), "Mortgage payment: your change to $55 was not saved.", "was '$55 on Expenses was not saved.'");
  assert.equal(droppedWords(edit), "Dropped. Mortgage payment stays as it was.", "was 'Let go. Nothing was added.'");
  const bal = named("Checking", typedSummary(rec("what you own§§save all balances§C|INPUT|text|setup-have-checking|checking", "What you own", [{ k: "C|INPUT|text|setup-have-checking|checkingupdated 2 days ago$checking", j: 0, v: "77", d: "1,200" }])));
  assert.equal(unsavedWords([bal], "Update my balances"), "Checking: your change to $77 on Update my balances was not saved.");
  assert.equal(droppedWords(bal), "Dropped. Checking stays as it was.");
  assert.equal(droppedWords(typedSummary(rec("add an expense§c:expenses§add expense§x", "Add an expense", [{ k: "C|INPUT|text|name|what is it", j: 0, v: "Piano", d: "" }]))), "Dropped. Nothing was added.");
  assert.deepEqual(formKind({ title: "Edit Groceries", button: "save changes" }), { add: false, row: "Groceries" });
  assert.equal(shortName("If you have no record: monthly benefit at full retirement age"), "Monthly benefit at full retirement age");
  assert.equal(shortName("Checking"), "Checking");
  assert.ok(shortName("a".repeat(10) + " " + "b".repeat(50)).endsWith("…"));
  assert.match(PLACE, /if \(c\) sum\.box = nameOf\(c\) \|\| null;/, "the box is named from the page still drawn; the kept record is unchanged (tests/place.test.mjs ha (a) invariance)");
});
test("b2-P14: a long name is cut at a word and ends with …", () => {
  const long = typedSummary({ title: "Add an expense", boxes: [{ k: "C|INPUT|text|name|what is it", v: "Private violin and piano lessons for both of the children on Saturdays", d: "" }, { k: "C|INPUT|text|amount|amount", v: "1234568", d: "" }] });
  assert.equal(long.name, "Private violin and piano lessons for both of the children…");
  assert.equal(unsavedWords([long], "Expenses"), "Private violin and piano lessons for both of the children… ($1,234,568) on Expenses was not added.");
});

// ---------------------------------------------------------------- 10. j3-09: the same long sentence never twice
import { SAVED_SHORT } from "../core/shell-words.js";
test("j3-09: a save's line partly under the top bar comes down under it; else the bottom note says only 'Saved.'", () => {
  assert.equal(SAVED_SHORT, "Saved.");
  const dec = APP.slice(APP.indexOf("const decide = () => {"), APP.indexOf("const s1 = place.scrolls();"));
  assert.match(dec, /if \(r\.top < bar \+ 12 && r\.height <= window\.innerHeight - bar - 24\) \{ place\.cancelHold\(\); place\.scrollTo\(0, Math\.max\(0, Math\.round\(window\.scrollY - \(bar \+ 12 - r\.top\)\)\)\);/, "12 px under the bar");
  assert.match(dec, /echo\(SAVED_SHORT, "ok", \[\], place\.tappedRect\(root\)\);/, "one word, not the sentence again");
  assert.ok(dec.indexOf("SAVED_SHORT") < dec.indexOf("const n0 = fresh.find"), "before the full copy, which stays for a line not on the screen at all");
});

// ---------------------------------------------------------------- 11. j4-01: the text size two taps away
import { TEXT_ROW } from "../core/shell-words.js";
import { WORDS as LOOK_WORDS } from "../modules/system/settings/looks.js";
import { TEXTS } from "../core/look.js";
test("j4-01: the menu's text size row offers Settings' own three sizes, in its words, and sets the same device setting", () => {
  assert.deepEqual(TEXT_ROW.sizes.map(([t]) => t), [...TEXTS]);
  for (const [t, label] of TEXT_ROW.sizes) { assert.equal(label, LOOK_WORDS.texts[t], "one name for each size everywhere"); assert.equal(TEXT_ROW.said[t], LOOK_WORDS.textSaid[t]); }
  assert.equal(TEXT_ROW.title, LOOK_WORDS.text);
  const nav = APP.slice(APP.indexOf("function buildNav("), APP.indexOf("function hideRow("));
  assert.match(nav, /out\.push\(hideRow\(\)\);[^\n]*\n\s+out\.push\(textRow\(\)\);/, "right under Hide amounts, on the menu's first screen");
  const row = APP.slice(APP.indexOf("function textRow("), APP.indexOf("function markActive("));
  assert.match(row, /look\.set\(\{ text: t \}\);/);
  assert.doesNotMatch(row, /store\.(update|replace)/, "never the plan");
  assert.match(APP, /\.nav-text button \{ min-height: 44px; min-width: 44px;/, "44 px taps");
  const st = APP.slice(APP.indexOf("const TEXT_STYLE"), APP.indexOf("function textRow("));
  assert.doesNotMatch(st, /font-size: \d/, "sizes are --fs-* tokens");
  // b2-P12: each button an "A" at the size it gives (was the three words at --fs-sm, on a second line)
  assert.match(st, /button\[data-size="usual"\] \{ font-size: var\(--fs\); \}/);
  assert.match(st, /button\[data-size="larger"\] \{ font-size: var\(--fs-md\); \}/);
  assert.match(st, /button\[data-size="largest"\] \{ font-size: var\(--fs-lg\); \}/);
  assert.match(row, /"aria-label": label, title: label, dataset: \{ size: t \}, onClick: \(\) => pick\(t\) \}, "A"\)/, "Settings' word is what a screen reader says");
  // b2-G2: the style lives in the row, not in the document head
  assert.doesNotMatch(APP, /document\.head\.append\(ui\.h\("style", \{ id: "nav-text-style" \}/);
  assert.match(row, /ui\.h\("style", \{\}, TEXT_STYLE\)/);
});
