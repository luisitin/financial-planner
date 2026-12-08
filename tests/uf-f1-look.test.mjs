// tests/uf-f1-look.test.mjs -- the shared look of batch uf, track f1 (the owner's usability review, 2026-11-26): what
// core/ui/base.css and the form kit draw for every page. Read from the stylesheet and the kit, no browser.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const css = fs.readFileSync(new URL("../core/ui/base.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
/** The declarations of the rule whose selector list is exactly `sel` (outside @media), as { prop: value }. */
const rule = (sel) => {
  const flat = css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  const re = new RegExp(`(?:^|\\})\\s*${sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`, "m");
  const m = flat.match(re);
  assert.ok(m, `base.css has a rule for ${sel}`);
  return Object.fromEntries(m[1].split(";").map((d) => d.trim()).filter(Boolean).map((d) => { const i = d.indexOf(":"); return [d.slice(0, i).trim(), d.slice(i + 1).trim()]; }));
};
/** A token's value in the light :root block, the dark media block and the [data-theme="dark"] block. */
const token = (name) => {
  const val = (block) => block.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, "i"))?.[1];
  const light = val(css.match(/:root\s*\{([^}]*)\}/)[1]);
  const dark = val(css.match(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/)[1]);
  const media = val(css.match(/@media \(prefers-color-scheme: dark\)\s*\{\s*:root:not\(\[data-theme="light"\]\)\s*\{([^}]*)\}/)[1]);
  return { light, dark, media };
};
const lum = (hex) => { const [r, g, b] = hex.slice(1).match(/../g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// ---------------------------------------------------------------------------------------------------- item 1 (p1-08)
test("item 1: a chosen chip is a tint with an accent edge, never the solid accent of the one filled button", () => {
  const on = rule(".chip.on");
  assert.equal(on.background, "var(--accent-soft)");
  assert.equal(on["border-color"], "var(--accent)");
  assert.equal(on.color, "var(--accent-ink)");
  assert.ok(Number(on["font-weight"]) > 600, "heavier than a chip that is not chosen (600)");
  assert.match(on["box-shadow"], /inset 0 0 0 1px var\(--accent\)/, "the 2 px edge is drawn inside: the edge adds no width");
  assert.ok(!/var\(--on-accent\)/.test(on.color) && !/^var\(--accent\)$/.test(on.background), "not the filled button's paint");
  // the button keeps the solid accent: the one filled thing on a screen
  const btn = rule("button, .btn");
  assert.equal(btn.background, "var(--accent)");
});

test("item 1: the chosen chip's words read at 4.5:1 or more on its tint, light and dark", () => {
  const ink = token("--accent-ink"), soft = token("--accent-soft");
  for (const k of ["light", "dark", "media"]) {
    assert.ok(ink[k] && soft[k], `tokens found (${k})`);
    assert.ok(contrast(ink[k], soft[k]) >= 4.5, `${k}: ${contrast(ink[k], soft[k]).toFixed(2)}:1`);
  }
});

// ---------------------------------------------------------------------------------------- item 2 (j1-btn-text-gap, p1-33)
/** The declarations of the first rule whose selector text contains every piece given. */
const ruleWith = (...pieces) => {
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (pieces.every((p) => m[1].includes(p))) return m[2];
  return null;
};
test("item 2: a row of buttons keeps 10 px from the words under it and 12 px from what is above it", () => {
  const under = ruleWith(".row:has(> :is(.btn, button:not(.chip))) + :is(p, small, .help, .muted");
  assert.match(under ?? "", /margin-top: 10px/, "words under a row of buttons");
  // what is not drawn between the row and the words is skipped: an empty answer box, a hidden line (Voice notes), the file
  // boxes behind "Choose a PDF or picture" / "Take a photo" (Statements: two of them), so the margin lands on the drawn words
  const SKIP = ':is(.out:empty, [hidden], input[type="file"])';
  assert.ok(css.includes(`.row:has(> :is(.btn, button:not(.chip))) + ${SKIP} + :is(p`), "one thing not drawn between");
  assert.ok(css.includes(`.row:has(> :is(.btn, button:not(.chip))) + ${SKIP} + ${SKIP} + :is(p`), "two things not drawn between");
  const above = ruleWith(":is(p, small, .help, .muted, ul, ol, .field, label, textarea, form, .notice) + .row:has(");
  assert.match(above ?? "", /margin-top: 12px/, "a sentence, a box, a form or a notice above a row of buttons");
  const card = ruleWith(".row:has(> :is(.btn, button:not(.chip))) + :is(.card, section, nav)");
  assert.match(card ?? "", /margin-top: 14px/, "a row of buttons over the next card (the Undo that sat on the next card)");
  // a lone button in a card or a part, both ways
  assert.match(ruleWith(":is(.card, .fold-body, .hero) > :is(.btn, button:not(.chip)) + :is(p") ?? "", /margin-top: 10px/);
  assert.match(ruleWith(":is(.card, .fold-body, .hero) > :is(p, small, .help, .muted, .field) + :is(.btn") ?? "", /margin-top: 12px/);
});
test("item 2: rows that space their own children (chips, a form's buttons, a record's buttons) are left to their gap", () => {
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*margin-top: 1[024]px[^{}]*)\}/g)) {
    if (!/\.row:has|\.btn\)? \+|button:not\(\.chip\)\) \+/.test(m[1])) continue;
    assert.doesNotMatch(m[1], /\.chips|\.form-actions|\.rec-actions/, `no rhythm rule reaches inside a gapped row: ${m[1].trim()}`);
  }
});

// ------------------------------------------------------------- item 3 (p2-form-kit-tick-and-heading, p4-score-checkbox-layout)
import "../qa/fixtures/fake-dom.mjs";
import { FakeElement } from "../qa/fixtures/fake-dom.mjs";
const ui = await import("../core/ui/dom.js");
const all = (el) => (el instanceof FakeElement ? el.all() : []);
const boxOf = (f, name) => all(f).find((e) => ["INPUT", "TEXTAREA", "SELECT"].includes(e.tagName) && e.getAttribute("name") === name);
const EXPENSE = [
  { key: "name", label: "What is it", type: "text", required: true, help: "for example, rent" },
  { key: "amount", label: "Amount", type: "money", required: true, min: 0, help: "what you pay each time, for example 1,200" },
  { key: "essential", label: "I must pay this", type: "checkbox" },
  { key: "note", label: "Note", type: "text", help: "e.g. paid by card" },
];
test("item 3: a tick box is drawn on its words' row, the whole label the tap target", () => {
  const f = ui.form(EXPENSE, {}, () => {});
  const lab = boxOf(f, "essential").closest("label");
  assert.ok(lab.classList.contains("field") && lab.classList.contains("field-tick"), "label.field.field-tick");
  assert.equal(lab.querySelector(".field-label").textContent, "I must pay this", "its words are in the same label");
  // other boxes are not tick rows
  assert.ok(!boxOf(f, "name").closest("label").classList.contains("field-tick"));
  // the look: box then words on one row, 44 px tall, help under the words
  const tick = rule(".field.field-tick");
  assert.equal(tick.display, "grid");
  assert.equal(tick["grid-template-columns"], "auto 1fr");
  assert.equal(tick["min-height"], "44px");
  assert.equal(rule('.field.field-tick > input[type="checkbox"]')["grid-column"], "1");
  assert.equal(rule(".field.field-tick > .field-label")["grid-column"], "2");
  assert.equal(rule(".field.field-tick > .help")["grid-column"], "2");
});
test("item 3: an example hint shows under a box that opens empty, decided when the form is drawn, never while typing", () => {
  const helpOf = (f, k) => boxOf(f, k).closest("label").querySelector(".help");
  const empty = ui.form(EXPENSE, {}, () => {});
  assert.equal(helpOf(empty, "name").hidden, false, "a new expense: \"for example, rent\" is shown");
  assert.equal(helpOf(empty, "note").hidden, false);
  const edit = ui.form(EXPENSE, { name: "Eating out", amount: 350, note: "" }, () => {});
  assert.equal(helpOf(edit, "name").hidden, true, "editing Eating out: the rent example is not shown");
  assert.equal(helpOf(edit, "amount").hidden, false, "a help that says what to type, with an example at its end, stays");
  // never while typing: a line that went at the first letter moved every box under it up 23 px under the thumb (review P7)
  const box = boxOf(empty, "name");
  box.value = "R"; box.dispatch("input"); box.dispatch("change");
  assert.equal(helpOf(empty, "name").hidden, false, "typing in a new expense's name: the example stays, nothing moves");
  box.value = ""; box.dispatch("input"); box.dispatch("change");
  assert.equal(helpOf(empty, "name").hidden, false);
  assert.equal(ui.isExample("for example, rent"), true);
  assert.equal(ui.isExample("e.g. 5.5% on the offer"), true);
  assert.equal(ui.isExample("what you pay each time, for example 1,200"), false);
  assert.equal(ui.isExample(null), false);
});
test("item 3: a heading right over a form keeps 12 px from the form's first label", () => {
  assert.match(ruleWith(":is(h2, h3, h4) + :is(form, .form)") ?? "", /margin-top: 12px/);
  assert.ok(css.includes(":is(h2, h3, h4) + div:empty + :is(form, .form)"), "an empty question holder between is skipped (Income's Add an income)");
});

// ---------------------------------------------------------------------------------------- item 4 (p8-pill-and-notice-colours)
test("item 4: an information box is quiet: no coloured edge, yet a box with a grey edge and dark words", () => {
  const info = rule(".notice.info");
  assert.doesNotMatch(Object.values(info).join(" "), /--accent/, "blue means chosen or the action, never 'for your information'");
  // still a box: a grey edge (it also answers a tap, "Everything in this file is already on file."; review P2: with no edge it
  // was 1.05:1 against a white card and read as loose grey help text) and the page's own dark words
  assert.equal(info["border-color"], "var(--line-2)", "a grey edge, never transparent");
  assert.equal(info.background, "var(--panel-2)");
  assert.equal(info.color, "var(--text)", "dark words, not the grey of help text");
  const tx = token("--text"), p2 = token("--panel-2");
  for (const k of ["light", "dark", "media"]) assert.ok(contrast(tx[k], p2[k]) >= 4.5, `${k}: ${contrast(tx[k], p2[k]).toFixed(2)}:1`);
  // green, amber and red keep their edges: they mean good, attention and bad
  assert.equal(rule(".notice.ok")["border-color"], "var(--ok)");
  assert.equal(rule(".notice.warn")["border-color"], "var(--warn)");
  assert.equal(rule(".notice.error")["border-color"], "var(--bad)");
});

// ----------------------------------------------------------------------------------------------------------- item 5 (p1-24)
test("item 5: a done step is grey with its green tick, never struck through", () => {
  assert.doesNotMatch(css, /line-through/, "no strike-through anywhere in the shared look");
  assert.equal(rule(".steps li.done .lbl").color, "var(--muted)");
  const tick = rule(".steps li.done .num");
  assert.equal(tick.color, "var(--ok)");
  assert.equal(tick["border-color"], "var(--ok)");
});

// ======================================================================================== round 2 (items 6 to 10)
// ----------------------------------------------------------------------------------------------------------- item 6 (p1-25)
test("item 6: Needs attention keeps its pill on the title's first line; other lists keep the kit's pill after the words", () => {
  // a list's own choice (review G1/P5: as a rule for every .page-list it detached Goals' and Debts' pills from their names
  // and drew "[ended] ended" on Income): the kit has no pill-row rule
  assert.doesNotMatch(css, /\.page-list \.t:has\(> \.pill\)/, "no shared pill-row rule");
  const src = fs.readFileSync(new URL("../modules/overview/alerts/view.js", import.meta.url), "utf8");
  assert.doesNotMatch(src, /al-pill/, "the pill is no longer on a line of its own");
  assert.match(src, /ui\.h\("div", \{ class: "t al-t" \}, ui\.h\("span", \{ class: "al-tt" \}, a\.title\), pills \? ui\.h\("span", \{ class: pillClass\[a\.level\] \}/);
  // the title keeps at least 60% of the row; a pill that would leave it less wraps under the words
  assert.match(src, /\.al-root \.al-t \{ display: flex; flex-wrap: wrap;/);
  assert.match(src, /\.al-root \.al-t > \.al-tt \{ flex: 1 1 60%; min-width: 0; \}/);
  assert.match(src, /\.al-root \.al-t > \.pill \{ flex: none;/);
});

// --------------------------------------------------------------------------------------------------- item 7 (p13-hero-size)
test("item 7: Backups' long intro keeps one sentence and folds the rest in a named part; the Change log's stays whole", () => {
  const src = fs.readFileSync(new URL("../modules/system/backups/view.js", import.meta.url), "utf8");
  // the kit's part (44 px row, a title that says what it holds, remembered on the phone), not a bare "More" of its own
  assert.match(src, /import \{ part \} from "\.\.\/\.\.\/\.\.\/core\/ui\/more\.js";/);
  // the lede now says where the plan is kept first (help/where.js, p13-where-kept), then this sentence while the computer keeps it
  assert.match(src, /const COPIES = "Every time your plan changes, your computer first keeps a copy of how it was\.";/);
  assert.match(src, /ui\.h\("p", \{ class: "lede" \}, `\$\{whereKept\(pcKeeps\)\} \$\{pcKeeps \? COPIES : COPIES_LATER\}`\),/);
  assert.match(src, /part\(ctx, \{ id: "about", kind: "item", title: "More about these copies", body: \[ui\.h\("p", \{ class: "lede" \}, "The newest are at the top/);
  // the card stays the plain one it was (the tinted hero drew the first sentence larger and grey: review P3)
  // (vc c3, p13-backups-words: the heading is now the answer from headOf(); the page's name stays its fallback)
  assert.match(src, /ui\.h\("section", \{ class: "card" \}, ui\.h\("h1", \{\}, headOf\(state, \{ sandbox, newest: list\.length \? at\(list\[0\]\.when\) : null \}\)\)/);
  assert.match(src, /const HEAD = "Earlier copies of your plan";/);
  assert.match(src, /function headOf\(state, [^)]*\) \{[\s\S]*?\n  return HEAD;\n\}/);
  // the Change log's two sentences stay as they were: a fold would save less than its own row
  const audit = fs.readFileSync(new URL("../modules/system/audit/view.js", import.meta.url), "utf8");
  assert.match(audit, /ui\.h\("p", \{ class: "lede" \}, "Each time your plan is saved, your computer keeps a copy of how it was just before\. Putting the copies in order shows what every save changed, newest first\."\)/);
  // no intro helper of the kit's own beside core/ui/more.js
  assert.equal(typeof ui.intro, "undefined");
  assert.doesNotMatch(css, /\.intro-more/);
});

// ------------------------------------------------------------------------------------ item 9 (p3-guess-line-under-own-value)
test("item 9: 'Our guess: ...' is said under an empty box only; the person's own figure keeps the field's own help", () => {
  const RATE = { value: 0.218, why: "the average rate on cards that charge interest" };
  const PAY = { value: 120, why: "the month's interest plus 1% of what you owe" };
  const DEBT = [
    { key: "rate", label: "Interest rate a year", type: "percent", help: "on the statement; type 22.9 for 22.9%", guess: RATE },
    { key: "payment", label: "Payment a month", type: "money", guess: PAY },
  ];
  const helpOf = (f, k) => boxOf(f, k).closest("label").querySelector(".help");
  const guessOf = (f, k) => helpOf(f, k).querySelector(".help-guess");
  // an empty box: our guess's line, then the field's own help
  const empty = ui.form(DEBT, {}, () => {});
  assert.equal(helpOf(empty, "rate").textContent, "Our guess: the average rate on cards that charge interest. On the statement; type 22.9 for 22.9%.");
  assert.equal(guessOf(empty, "rate").hidden, false);
  assert.equal(helpOf(empty, "payment").hidden, false);
  // the person's own 23.9: the guess's words are hidden (still in the help), the own help stays
  const own = ui.form(DEBT, { rate: 0.239, payment: 190 }, () => {});
  assert.equal(guessOf(own, "rate").hidden, true, "no 'Our guess' under the person's own 23.9");
  assert.equal(helpOf(own, "rate").hidden, false, "the field's own help still shows");
  assert.equal(helpOf(own, "rate").textContent, "Our guess: the average rate on cards that charge interest. On the statement; type 22.9 for 22.9%.");
  assert.equal(helpOf(own, "payment").hidden, true, "a field with no help of its own: the whole line goes");
  // never while typing (review P7: the line went at the first digit and the boxes under it jumped): typing into an empty
  // guessed box keeps the guess's line until the form is drawn again
  const box = boxOf(empty, "rate");
  box.value = "2"; box.dispatch("input"); box.dispatch("change");
  assert.equal(guessOf(empty, "rate").hidden, false, "typing: nothing under the box moves");
  const pay = boxOf(own, "payment");
  pay.value = ""; pay.dispatch("input"); pay.dispatch("change");
  assert.equal(helpOf(own, "payment").hidden, true, "emptied while typing: nothing moves either");
  // a guess set after the form is drawn (setGuess) follows the same rule
  const later = ui.form([{ key: "payment", label: "Payment a month", type: "money", help: "the minimum the lender asks for" }], { payment: 150 }, () => {});
  assert.equal(ui.setGuess(later, "payment", PAY), true);
  assert.equal(guessOf(later, "payment").hidden, true);
  assert.equal(helpOf(later, "payment").hidden, false);
  boxOf(later, "payment").value = "";
  assert.equal(ui.setGuess(later, "payment", PAY), true);
  assert.equal(guessOf(later, "payment").hidden, false, "setGuess on an empty box says the guess");
});
