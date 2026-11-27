// tests/spark.test.mjs -- the numbers drawn (core/ui/spark.js, F-024): a small line of points, a bar of shares and a
// progress bar as inline SVG. Every figure here is invented. Nothing needs a browser: the three *Spec functions are pure
// (numbers in, a plain tree out), `markup` writes the tree as text, and `draw` is given a stand-in document.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { TONES, lineSpec, sharesSpec, progressSpec, markup, draw, line, shares, progress } from "../core/ui/spark.js";

const read = (rel) => fs.readFileSync(new URL(rel, import.meta.url), "utf8");
const SRC = read("../core/ui/spark.js");
const CODE = SRC.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/ .*$/gm, "");   // without its comments
const kid = (spec, tag) => spec.children.filter((c) => c.tag === tag);
const pointsOf = (spec) => kid(spec, "polyline")[0].attrs.points.split(" ").map((p) => p.split(",").map(Number));
const walk = (spec, fn) => { fn(spec); for (const c of spec.children ?? []) walk(c, fn); };
const L3 = { label: "three invented points" };

// ---------------------------------------------------------------- the file itself
test("the helper imports nothing, loads no code later, and reaches for the page only inside draw", () => {
  assert.equal(/^\s*import\s/m.test(SRC), false, "no import");
  assert.equal(/\bimport\s*\(/.test(SRC), false, "no dynamic import");
  assert.equal(/\b(window|localStorage|fetch|setTimeout|setInterval)\b/.test(CODE), false);
  assert.ok(CODE.length > 2000 && /createElementNS/.test(CODE), "the code itself was read");
  // (this file never loads a document: the pure halves below run without one, and the drawing halves return null)
  assert.equal(typeof globalThis.document, "undefined");
  assert.equal(line([1, 2, 3], L3), null);
  assert.equal(shares([3, 1], L3), null);
  assert.equal(progress(0.5, L3), null);
});

// ---------------------------------------------------------------- a small line of points
test("a line: nothing with fewer than two points; anything that is not a number is left out first", () => {
  for (const pts of [undefined, null, "12", [], [5], [NaN, 5], [null, 7], ["3", 4], [Infinity, 2], [{ x: 1, y: NaN }, { x: 2, y: 3 }], [{ x: null, y: 1 }, { x: 2, y: 3 }]])
    assert.equal(lineSpec(pts, L3), null, JSON.stringify(pts));
  assert.equal(pointsOf(lineSpec([NaN, 5, null, 9], L3)).length, 2, "two real points are enough");
});

test("a line: the lowest point sits at the bottom, the highest at the top, the steps are even, the dot is on the last point", () => {
  const s = lineSpec([100, 300, 200], L3);
  assert.equal(s.tag, "svg");
  assert.equal(s.attrs.viewBox, "0 0 120 32");
  assert.deepEqual(pointsOf(s), [[4, 28], [60, 4], [116, 16]]);
  const dot = kid(s, "circle")[0].attrs;
  assert.deepEqual([dot.cx, dot.cy], [116, 16]);
  assert.equal(kid(s, "line").length, 0, "no zero line: nothing here is below zero");
  // it fills the width it is given, up to a cap, and keeps its 2 px line at any width
  assert.match(s.attrs.style, /width:100%/); assert.match(s.attrs.style, /height:auto/); assert.match(s.attrs.style, /max-width:200px/);
  assert.equal(kid(s, "polyline")[0].attrs["vector-effect"], "non-scaling-stroke");
  assert.equal(kid(s, "polyline")[0].attrs.fill, "none");
  // another size when asked
  const big = lineSpec([1, 2], { ...L3, width: 200, height: 40, maxWidth: 320 });
  assert.equal(big.attrs.viewBox, "0 0 200 40");
  assert.deepEqual(pointsOf(big), [[4, 36], [196, 4]]);
  assert.match(big.attrs.style, /max-width:320px/);
});

test("a line: points with a date are spaced by the date, whatever order they arrive in", () => {
  // day numbers: a total saved on day 0, day 10 and day 100
  const s = lineSpec([{ x: 100, y: 30 }, { x: 0, y: 10 }, { x: 10, y: 20 }], L3);
  assert.deepEqual(pointsOf(s), [[4, 28], [15.2, 16], [116, 4]]);
  // two totals on the same day and nothing else: even steps instead of a division by nothing
  assert.deepEqual(pointsOf(lineSpec([{ x: 7, y: 1 }, { x: 7, y: 2 }], L3)).map((p) => p[0]), [4, 116]);
});

test("a line: a change smaller than minSpan stays nearly flat; equal points are a level line in the middle", () => {
  const full = pointsOf(lineSpec([1000, 1001], L3));
  assert.deepEqual(full.map((p) => p[1]), [28, 4], "without minSpan a move of one dollar fills the picture");
  const flat = pointsOf(lineSpec([1000, 1001], { ...L3, minSpan: 0.05 }));
  assert.ok(Math.abs(flat[0][1] - flat[1][1]) < 1, `nearly flat: ${flat.map((p) => p[1])}`);
  assert.ok(flat[1][1] < flat[0][1], "and still the right way up");
  // a real move is not flattened: 257,000 to 287,100 is more than a twentieth
  assert.deepEqual(pointsOf(lineSpec([257000, 287100], { ...L3, minSpan: 0.05 })).map((p) => p[1]), [28, 4]);
  assert.deepEqual(pointsOf(lineSpec([500, 500, 500], L3)).map((p) => p[1]), [16, 16, 16]);
  assert.deepEqual(pointsOf(lineSpec([0, 0], { ...L3, minSpan: 0.05 })).map((p) => p[1]), [16, 16]);
});

test("a line that crosses zero has a hairline at zero; one that stays on one side has none", () => {
  const s = lineSpec([-100, 100], L3);
  const zero = kid(s, "line");
  assert.equal(zero.length, 1);
  assert.deepEqual([zero[0].attrs.y1, zero[0].attrs.y2, zero[0].attrs.x1, zero[0].attrs.x2], [16, 16, 4, 116]);
  assert.equal(zero[0].attrs.stroke, "var(--line-2)");
  assert.equal(s.children[0].tag, "line", "under the line of points, not over it");
  assert.equal(kid(lineSpec([-300, -100], L3), "line").length, 0);
  assert.equal(kid(lineSpec([0, 100], L3), "line").length, 0, "touching zero is not crossing it");
});

// ---------------------------------------------------------------- a bar of shares
test("a bar of shares: nothing with fewer than two parts above zero", () => {
  for (const parts of [undefined, null, [], [5], [5, 0], [5, -1], [NaN, 3], [{ value: 4 }, { value: 0 }], [{ value: "4" }, { value: 2 }]])
    assert.equal(sharesSpec(parts, L3), null, JSON.stringify(parts));
});

test("a bar of shares: each part is as wide as its share, in the order given, and the bar always closes at 100%", () => {
  const s = sharesSpec([4768, 1058], { label: "82% bills you have to pay, 18% could be cut" });
  const [a, b] = kid(s, "rect").map((r) => r.attrs);
  assert.deepEqual([a.x, a.width, b.x, b.width], ["0%", "81.84%", "81.84%", "18.16%"]);
  assert.equal(parseFloat(b.x) + parseFloat(b.width), 100);
  assert.deepEqual([a["fill-opacity"], b["fill-opacity"]], [1, 0.3], "the first part reads strongest");
  assert.deepEqual([a.fill, b.fill], ["var(--accent)", "var(--accent)"], "one accent, lighter step by step");
  const gap = kid(s, "line");
  assert.equal(gap.length, 1);
  assert.deepEqual([gap[0].attrs.x1, gap[0].attrs.x2, gap[0].attrs.stroke], ["81.84%", "81.84%", "var(--panel)"]);
  assert.match(s.attrs.style, /width:100%/); assert.match(s.attrs.style, /height:8px/); assert.match(s.attrs.style, /border-radius:999px/); assert.match(s.attrs.style, /overflow:hidden/);
  // thirds: the rounding never leaves a hole at the right end
  const t = kid(sharesSpec([1, 1, 1], L3), "rect").map((r) => r.attrs);
  assert.deepEqual(t.map((r) => r.x), ["0%", "33.33%", "66.67%"]);
  assert.ok(Math.abs(parseFloat(t[2].x) + parseFloat(t[2].width) - 100) < 0.011);
  assert.deepEqual(t.map((r) => r["fill-opacity"]), [1, 0.65, 0.3]);
  // parts at zero are left out, not drawn as a hairline
  assert.equal(kid(sharesSpec([3, 0, 1], L3), "rect").length, 2);
});

test("a bar of shares: a part can say its own tone; the gap takes the colour the bar lies on; `of` makes the bar a share of a longer one", () => {
  const s = sharesSpec([{ value: 3, tone: "ok" }, { value: 1, tone: "bad" }], { ...L3, gap: "var(--bg)" });
  assert.deepEqual(kid(s, "rect").map((r) => [r.attrs.fill, "fill-opacity" in r.attrs]), [["var(--ok)", false], ["var(--bad)", false]]);
  assert.equal(kid(s, "line")[0].attrs.stroke, "var(--bg)");
  // 148 months on the plan + 82 months it saves = 230 of the longest bar's 230: full width; half as long: half the width
  assert.equal(sharesSpec([148, 82], { ...L3, of: 230 }).attrs.width, "100%");
  assert.equal(sharesSpec([33, 22], { ...L3, of: 110 }).attrs.width, "50%");
  assert.match(sharesSpec([33, 22], { ...L3, of: 110 }).attrs.style, /width:50%/);
  assert.equal(sharesSpec([1, 1], { ...L3, of: 1000 }).attrs.width, "3%", "never thinner than a sliver");
  assert.equal(sharesSpec([80, 80], { ...L3, of: 100 }).attrs.width, "100%", "never wider than the row");
  for (const of of [0, -5, NaN, null, undefined, "230"]) assert.equal(sharesSpec([1, 1], { ...L3, of }).attrs.width, "100%");
});

// ---------------------------------------------------------------- a progress bar
test("a progress bar: nothing for what is not a number; held between empty and full; a share above zero is at least a sliver", () => {
  for (const v of [undefined, null, NaN, Infinity, "0.5", {}]) assert.equal(progressSpec(v, L3), null, String(v));
  const wide = (v, o) => kid(progressSpec(v, { ...L3, ...o }), "rect").map((r) => r.attrs.width);
  assert.deepEqual(wide(0.58), ["100%", "58%"], "the track, then how far along");
  assert.deepEqual(wide(0), ["100%"], "nothing saved yet: the empty track alone");
  assert.deepEqual(wide(-3), ["100%"]);
  assert.deepEqual(wide(7), ["100%", "100%"]);
  assert.deepEqual(wide(0.001), ["100%", "1.5%"]);
  assert.deepEqual(wide(0.3333), ["100%", "33.3%"]);
  const s = progressSpec(0.58, L3);
  assert.equal(kid(s, "rect")[0].attrs.fill, "var(--line)");
  assert.equal(kid(s, "rect")[1].attrs.fill, "var(--accent)");
  assert.match(s.attrs.style, /width:100%/); assert.match(s.attrs.style, /height:8px/);
  assert.equal(kid(s, "rect")[1].attrs.rx, 4, "round ends");
  assert.match(progressSpec(0.5, { ...L3, height: 6 }).attrs.style, /height:6px/);
});

test("a progress bar without its track is a length to compare: nothing at zero, one bar otherwise", () => {
  assert.equal(progressSpec(0, { ...L3, track: false }), null);
  assert.equal(progressSpec(-1, { ...L3, track: false }), null);
  const s = progressSpec(0.24, { ...L3, track: false });
  assert.deepEqual(kid(s, "rect").map((r) => [r.attrs.width, r.attrs.fill]), [["24%", "var(--accent)"]]);
});

test("tones: the accent unless asked; green, amber and red only by name; an unknown name is the accent", () => {
  assert.deepEqual(TONES, { accent: "var(--accent)", ok: "var(--ok)", warn: "var(--warn)", bad: "var(--bad)", muted: "var(--muted)" });
  assert.ok(Object.isFrozen(TONES));
  for (const [tone, colour] of Object.entries(TONES)) {
    assert.equal(kid(progressSpec(0.5, { ...L3, tone }), "rect")[1].attrs.fill, colour);
    assert.equal(kid(lineSpec([1, 2], { ...L3, tone }), "polyline")[0].attrs.stroke, colour);
    assert.equal(kid(lineSpec([1, 2], { ...L3, tone }), "circle")[0].attrs.fill, colour);
  }
  assert.equal(kid(progressSpec(0.5, { ...L3, tone: "purple" }), "rect")[1].attrs.fill, "var(--accent)");
  assert.equal(kid(progressSpec(0.5, { ...L3, tone: "constructor" }), "rect")[1].attrs.fill, "var(--accent)");
});

// ---------------------------------------------------------------- the rules every picture keeps
const ALL = () => [
  lineSpec([257000, 262400, 259900, 287100], { label: "Line of your net worth: from $257,000 on 1/1/2026 to $287,100 today." }),
  lineSpec([-4000, 2500], { label: "Line of your net worth: from -$4,000 on 3/1/2026 to $2,500 today." }),
  sharesSpec([4768, 1058], { label: "82% bills you have to pay, 18% could be cut" }),
  sharesSpec([{ value: 148 }, { value: 82 }], { label: "Mortgage: ends March 2039 on your payoff plan, January 2046 without it", of: 230 }),
  progressSpec(0.58, { label: "House deposit: 58% saved" }),
  progressSpec(1, { label: "Holiday: reached", tone: "ok" }),
  progressSpec(1, { label: "Store card: never ends at this payment", tone: "bad", track: false }),
];

test("every picture says in words what it shows: role img and an aria-label, tidied", () => {
  for (const s of ALL()) {
    assert.equal(s.attrs.role, "img");
    assert.ok(s.attrs["aria-label"].length > 10);
    assert.equal("aria-hidden" in s.attrs, false);
    assert.match(s.attrs["data-spark"], /^(line|shares|progress)$/);
  }
  assert.equal(progressSpec(0.5, { label: "  House deposit:\n   58%   saved " }).attrs["aria-label"], "House deposit: 58% saved");
});

test("a picture asked for without its words fails in a test (on a person's page it would warn and still draw)", () => {
  for (const label of [undefined, "", "   ", 12, null]) {
    assert.throws(() => lineSpec([1, 2], { label }), /a line picture needs a label/);
    assert.throws(() => sharesSpec([1, 2], { label }), /a shares picture needs a label/);
    assert.throws(() => progressSpec(0.5, { label }), /a progress picture needs a label/);
  }
  assert.throws(() => progressSpec(0.5), /needs a label/);
  // nothing to draw: nothing to name, so no complaint either
  assert.equal(lineSpec([1]), null);
  assert.equal(sharesSpec([1]), null);
  assert.equal(progressSpec(NaN), null);
});

test("no picture holds any text: nothing for the text size to resize, a narrow screen to cut or Hide amounts to cover", () => {
  for (const s of ALL()) walk(s, (n) => {
    assert.match(n.tag, /^(svg|polyline|line|circle|rect)$/, n.tag);
    assert.ok(n.children === undefined || Array.isArray(n.children));
    for (const c of n.children ?? []) assert.equal(typeof c, "object", "a child is a shape, never a string");
    assert.equal("font-size" in n.attrs, false);
  });
  for (const s of ALL()) assert.equal(/<(text|title|tspan|desc)\b/.test(markup(s)), false);
  assert.equal(/font-size|font:/.test(SRC), false, "no size of its own anywhere in the helper");
});

test("colours come only from the variables base.css defines: nothing hard-coded, so dark mode and the theme follow", () => {
  const css = read("../core/ui/base.css");
  const seen = new Set();
  for (const s of [...ALL(), sharesSpec([1, 2], { ...L3, gap: "var(--bg)" }), progressSpec(0.5, { ...L3, tone: "warn" }), progressSpec(0.5, { ...L3, tone: "muted" })]) walk(s, (n) => {
    for (const k of ["fill", "stroke"]) {
      if (!(k in n.attrs) || n.attrs[k] === "none") continue;
      const m = /^var\((--[a-z0-9-]+)\)$/.exec(n.attrs[k]);
      assert.ok(m, `${n.tag} ${k}="${n.attrs[k]}"`);
      seen.add(m[1]);
    }
    assert.equal(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i.test(JSON.stringify(n.attrs)), false);
  });
  for (const v of seen) assert.ok(new RegExp(`${v}\\s*:`).test(css), `${v} is defined in core/ui/base.css`);
  assert.deepEqual([...seen].sort(), ["--accent", "--bad", "--bg", "--line", "--line-2", "--muted", "--ok", "--panel", "--warn"]);
  assert.equal(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i.test(CODE), false);
});

// ---------------------------------------------------------------- the tree as text, and as nodes
test("markup: the picture as SVG text, with its words escaped; nothing for nothing", () => {
  assert.equal(markup(null), "");
  assert.equal(markup(undefined), "");
  const out = markup(progressSpec(0.58, { label: "Rent & \"bills\" <58%>" }));
  assert.equal(out, "<svg xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" aria-label=\"Rent &amp; &quot;bills&quot; &lt;58%&gt;\" data-spark=\"progress\" width=\"100%\" height=\"8\" style=\"display:block;width:100%;height:8px\">"
    + "<rect x=\"0\" y=\"0\" width=\"100%\" height=\"8\" rx=\"4\" fill=\"var(--line)\"/><rect x=\"0\" y=\"0\" width=\"58%\" height=\"8\" rx=\"4\" fill=\"var(--accent)\"/></svg>");
  assert.match(markup(lineSpec([1, 2], L3)), /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" role="img" aria-label="three invented points" data-spark="line" viewBox="0 0 120 32"/);
});

// A stand-in for the few DOM calls draw makes (createElementNS, setAttribute, append) and the ones core/look.js makes
// when it covers the amounts (text nodes through a tree walker, attributes through getAttribute/setAttribute).
function standIn() {
  const doc = { nodeType: 9, made: [], createTreeWalker(root) { const all = []; const go = (n) => { for (const c of n.childNodes ?? []) { if (c.nodeType === 3) all.push(c); else go(c); } }; go(root); let i = -1; return { nextNode: () => all[++i] ?? null }; } };
  const below = (e) => e.childNodes.filter((c) => c.nodeType === 1).flatMap((c) => [c, ...below(c)]);
  const el = (ns, tagName) => {
    const e = { nodeType: 1, namespaceURI: ns, tagName, childNodes: [], ownerDocument: doc, parentNode: null, attrs: {},
      getAttribute(n) { return n in e.attrs ? e.attrs[n] : null; }, setAttribute(n, v) { e.attrs[n] = String(v); },
      append(...kids) { for (const k of kids) { const c = typeof k === "string" ? { nodeType: 3, nodeValue: k, ownerDocument: doc } : k; c.parentNode = e; e.childNodes.push(c); } },
      querySelectorAll(sel) { const names = [...sel.matchAll(/\[([\w-]+)\]/g)].map((m) => m[1]); return below(e).filter((x) => names.some((n) => n in x.attrs)); } };
    doc.made.push(e);
    return e;
  };
  doc.createElementNS = el;
  return { doc, el };
}

test("draw: the same tree as nodes in the SVG namespace; nothing for nothing, and nothing without a document", () => {
  const { doc } = standIn();
  const spec = lineSpec([-100, 100, 50], L3);
  const svg = draw(spec, doc);
  assert.equal(svg.tagName, "svg");
  assert.ok(doc.made.every((e) => e.namespaceURI === "http://www.w3.org/2000/svg"), "createElement would draw nothing: SVG needs its namespace");
  assert.deepEqual(svg.childNodes.map((c) => c.tagName), ["line", "polyline", "circle"]);
  assert.deepEqual(svg.attrs, Object.fromEntries(Object.entries(spec.attrs).map(([k, v]) => [k, String(v)])));
  assert.equal(svg.childNodes[1].attrs.points, spec.children[1].attrs.points);
  assert.equal(svg.childNodes.every((c) => c.parentNode === svg), true);
  assert.equal(draw(null, doc), null);
  assert.equal(draw(spec, undefined), null);
  assert.equal(draw(spec, {}), null);
  assert.equal(draw(spec), null, "this test has no document");
});

test("Hide amounts: the picture keeps its shape, its spoken words lose their amounts and get them back", async () => {
  const disk = new Map();
  globalThis.localStorage = { getItem: (k) => (disk.has(k) ? disk.get(k) : null), setItem: (k, v) => { disk.set(k, String(v)); }, removeItem: (k) => { disk.delete(k); } };
  const L = await import("../core/look.js");
  L._test.reset();
  const { doc, el } = standIn();
  const body = el(null, "BODY");
  const words = "Line of your net worth: from $257,000 on 1/1/2026 to $287,100 today.";
  const pics = [
    draw(lineSpec([257000, 262400, 259900, 287100], { label: words, minSpan: 0.05 }), doc),
    draw(sharesSpec([4768, 1058], { label: "82% bills you have to pay, 18% could be cut" }), doc),
    draw(progressSpec(0.58, { label: "House deposit: 58% saved" }), doc),
    draw(progressSpec(0.11, { label: "All goals together: $9,400 of $85,000 saved" }), doc),
  ];
  const tile = el(null, "DIV"); tile.append("Net worth $287,100", ...pics); body.append(tile);
  const shape = () => JSON.stringify(pics.map((p) => p.childNodes.map((c) => ({ ...c.attrs }))));
  const before = shape();
  L.coverAll(body);
  assert.equal(tile.childNodes[0].nodeValue, "Net worth $•••", "the figure beside the picture is covered");
  assert.equal(pics[0].attrs["aria-label"], "Line of your net worth: from $••• on 1/1/2026 to $••• today.");
  assert.equal(pics[1].attrs["aria-label"], "82% bills you have to pay, 18% could be cut", "a share is not an amount: it stays");
  assert.equal(pics[2].attrs["aria-label"], "House deposit: 58% saved");
  assert.equal(pics[3].attrs["aria-label"], "All goals together: $••• of $••• saved");
  assert.equal(shape(), before, "no point, width or colour moved");
  assert.equal(pics.every((p) => p.attrs.role === "img"), true);
  assert.equal(doc.createTreeWalker(pics[0]).nextNode(), null, "there is no text inside a picture to cover");
  L.uncoverAll(body);
  assert.equal(pics[0].attrs["aria-label"], words);
  assert.equal(pics[3].attrs["aria-label"], "All goals together: $9,400 of $85,000 saved");
  assert.equal(shape(), before);
  assert.ok(L.SAID_ATTRS.includes("aria-label"));
});
