// tests/base-css.test.mjs -- rules of core/ui/base.css that a browser check proved once and a later edit could lose:
// printing only the page (F-035), a 44 px tap on a link inside a rendered document (F-027), and the room an element
// scrolled into view keeps under the sticky top bar.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { printTitle } from "../core/format.js";

const CSS = fs.readFileSync(new URL("../core/ui/base.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = (block) => Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
/** The text between the braces that open at `from` (nested braces counted). */
function braces(text, from) {
  const open = text.indexOf("{", from);
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}" && --depth === 0) return text.slice(open + 1, i);
  }
  throw new Error("unbalanced braces");
}
const PRINT = braces(CSS, CSS.indexOf("@media print"));
/** The declarations of the rule in the print block whose selector list holds `needle`. */
const printRule = (needle) => { const m = [...PRINT.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((x) => x[1].includes(needle)); assert.ok(m, `the print block has a rule for ${needle}`); return { selectors: m[1].replace(/\s+/g, " ").trim(), body: m[2] }; };

test("an element scrolled into view lands under the sticky top bar, with room to spare", () => {
  assert.match(CSS, /html \{ scroll-padding-top: calc\(var\(--topbar\) \+ 12px\); \}/);
  assert.match(CSS, /#topbar \{ position: sticky; top: 0;[^}]*height: var\(--topbar\);/, "the bar is as tall as the token the padding uses");
});

test("F-027: a link inside a rendered document takes a 44 px tap and moves no line", () => {
  const m = /\.doc a \{([^}]*)\}/.exec(CSS);
  assert.ok(m, "core/ui/base.css has .doc a");
  const pad = /padding:\s*(\d+)px 0 (\d+)px;/.exec(m[1]);
  assert.ok(pad, "vertical padding only, in px");
  // the link's own box is at least 19 px at the usual text size (15 px text): 19 + 25 = 44
  assert.ok(Number(pad[1]) + Number(pad[2]) >= 25, "at least 25 px of padding around a 19 px line of text");
  // links on lines that follow each other (24 px apart, 19 px of text): the room over a link is no more than the 5 px between
  // the lines, so the later link never lies over the text of the one above it
  assert.ok(Number(pad[1]) <= 5, "no more above the text than the gap between two lines");
  assert.doesNotMatch(m[1], /display|line-height|min-height|margin/, "an inline box: its padding changes no line's height");
  // a link in a table (13 px text): 41 px with the same padding, so 3 px more below (a2-P11)
  const td = /\.doc td a, \.doc th a \{ padding-bottom: (\d+)px; \}/.exec(CSS);
  assert.ok(td && Number(pad[1]) + Number(td[1]) >= 28, "a link inside a table cell takes 44 px too");
});

test("F-035: there is one print block, last in the file, and it is the only place that hides the shell", () => {
  assert.equal(CSS.split("@media print").length - 1, 1);
  const start = CSS.indexOf("@media print"), end = CSS.indexOf("{", start) + 1 + PRINT.length + 1;
  assert.equal(CSS.slice(end).trim(), "", "nothing follows the print block: it wins over every rule of equal weight above it");
  assert.doesNotMatch(CSS.slice(0, CSS.indexOf("@media print")), /#topbar[^{]*\{[^}]*display: none/, "on screen the top bar is never hidden");
});

test("F-035: printing hides the app around the page and everything a finger would use", () => {
  const hide = printRule("#topbar");
  assert.match(hide.body, /display: none !important;/);
  for (const s of ["body > :not(#app)", "#topbar", "#sidebar", "#scrim", "#sync-bar", ".nav-skip", ".save-echo", ".btn", ".chips", ".form-actions", ".fold-chev", ".stat-chev"]) {
    assert.ok(hide.selectors.split(",").map((x) => x.trim()).includes(s), `${s} is not printed`);
  }
  // what the shell draws above and below the page (the step bar, the Next card, "Continue your plan") goes; the page and the
  // gray "Some of this uses our guesses" row (a .page-list, a reason to doubt a figure) stay
  assert.ok(hide.selectors.includes("#content > :not([data-page]):not(.page-list)"));
  assert.doesNotMatch(hide.selectors, /\.card|\.notice(?!-actions)|\.stat(?!-chev)|\.records|table|input|svg/, "no card, notice, tile, row, table, box or chart is hidden");
  // a row of buttons only, and a card that held only its title and such a row, leave no empty box on the paper; each its own
  // rule (a2-P2: a selector the browser cannot read dropped the whole rule)
  // a button that holds only its words; one that holds a row of the page (an account, a document) prints
  assert.equal(printRule("button:not(:has(> *))").selectors, "button:not(:has(> *))");
  assert.equal(printRule(".row:not(:has(> :not(button, .btn)))").selectors, ".row:not(:has(> :not(button, .btn)))");
  assert.equal(printRule(".card:has(> h2:first-child + .row:last-child)").selectors, ".card:has(> h2:first-child + .row:last-child):not(:has(> .row > :not(button, .btn)))");
  // the words that lead into chips that do not print, and rows still being worked out (gray bars), are not printed
  for (const s of ["p:has(+ .chips)", "p:has(+ div > .chips:first-child)", '.records[aria-busy="true"]']) assert.match(printRule(s).body, /display: none !important;/);
});

test("a2-P2: no :has() inside another :has(), and one selector per rule that uses :has() (a browser drops such a rule whole)", () => {
  for (const m of CSS.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
    const sel = m[1].trim();
    for (const one of sel.split(/,(?![^(]*\))/)) {
      let depth = 0, inHas = [];
      for (let i = 0; i < one.length; i++) {
        if (one.startsWith(":has(", i)) { assert.ok(!inHas.length, `a :has() inside a :has(): ${one.trim()}`); inHas.push(depth); }
        if (one[i] === "(") depth++;
        else if (one[i] === ")") { depth--; if (inHas.length && inHas.at(-1) === depth) inHas.pop(); }
      }
    }
  }
  for (const m of PRINT.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
    const sel = m[1].trim();
    if (/:has\(/.test(sel)) assert.equal(sel.split(/,(?![^(]*\))/).length, 1, `one selector in a print rule with :has(): ${sel}`);
  }
});

test("a2-P4: the page's name and the day print above the page, not over a report's own sheet", () => {
  const r = printRule("#content[data-print-title]");
  assert.match(r.selectors, /:not\(:has\(\.rp-sheet\)\)::before/);
  assert.match(r.body, /content: attr\(data-print-title\);/);
  const app = fs.readFileSync(new URL("../core/app.js", import.meta.url), "utf8");
  assert.match(app, /root\.dataset\.printTitle = fmt\.printTitle\(title\);/, "the shell sets it on every page it draws");
  assert.equal(printTitle("Net worth", new Date(2026, 10, 27)), "Net worth \u00b7 November 27, 2026");
});

test("F-035: a printout is light whatever the phone or Settings > Screen asks, with every colour of the light palette", () => {
  const light = tokens(CSS.slice(CSS.indexOf(":root {"), CSS.indexOf("}", CSS.indexOf(":root {"))));
  const rule = printRule(":root[data-theme]");
  // as specific as the two dark blocks (one attribute or :not() on :root) and after them, so it wins in both
  assert.equal(rule.selectors, ':root:not([data-theme="light"]), :root[data-theme]');
  const printed = tokens(rule.body);
  const dark = tokens(CSS.slice(CSS.indexOf(':root[data-theme="dark"] {'), CSS.indexOf("}", CSS.indexOf(':root[data-theme="dark"] {'))));
  for (const k of Object.keys(dark)) {
    assert.ok(k in printed, `${k} (set in dark mode) is set back for print`);
    if (!k.startsWith("--shadow") && k !== "--bg") assert.equal(printed[k].toLowerCase(), light[k].toLowerCase(), `${k} prints as in light mode`);
  }
  assert.equal(printed["--bg"], "#ffffff", "the paper is white, not the screen's gray");
  assert.equal(printed["--shadow"], "none"); assert.equal(printed["--shadow-lg"], "none");
  assert.match(rule.body, /color-scheme: light;/);
  assert.match(printRule("html, body").body, /background: #fff;/);
});

test("F-035: cards print without a shadow and flow across sheets; small things stay whole; the page uses the paper's width", () => {
  const card = printRule(".card, .stat");
  assert.match(card.body, /box-shadow: none;/);
  // a2-P3: a card kept whole left most of a sheet empty (Social Security 4 sheets to 6): only small things stay whole
  assert.doesNotMatch(card.body, /break-inside/);
  for (const [k, v] of [[".stat, .notice, .action, .grid", /break-inside: avoid;/], ["tr, .records li", /break-inside: avoid;/], ["h1, h2, h3", /break-after: avoid;/]]) assert.match(printRule(k).body, v);
  assert.ok(!/\.card[^{]*\{[^}]*break-inside: avoid/.test(PRINT), "no card is kept whole");
  assert.match(PRINT, /\n\s*#content \{ max-width: none; margin: 0; padding: 0; \}/);
  assert.match(printRule(".table-wrap").body, /overflow: visible;/, "a wide table is not cut at a scroll box's edge");
  assert.match(PRINT, /@page \{ margin: 14mm 12mm; \}/);
});
