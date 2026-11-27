// core/ui/spark.js -- the numbers drawn: three small pictures as inline SVG, no library (F-024).
//
//   import { line, shares, progress } from "../../../core/ui/spark.js";
//   const pic = line(points, { label: "Line of your net worth: from $257,000 on 1/1/2026 to $287,100 today." });
//   if (pic) tile.append(pic);                                   // null when there is nothing to draw
//   ui.h("div", {}, progress(0.58, { label: "58% saved" }));     // ui.h leaves a null out by itself
//   shares([{ value: 4768 }, { value: 1058 }], { label: "82% bills you have to pay, 18% could be cut" });
//
// Each picture has two halves:
//   lineSpec / sharesSpec / progressSpec   PURE: numbers in, a plain tree { tag, attrs, children } out (or null). No
//                                          document, no window: they run in Node, and markup(spec) writes the tree as SVG text.
//   line / shares / progress               the same tree as nodes (document.createElementNS), or null without a document.
//
// The rules every picture keeps:
// - Nothing is drawn when there is nothing to show: a line with fewer than two points, a bar of shares with fewer than two
//   parts above zero, a progress bar for something that is not a number. The caller gets null and draws nothing.
// - A text alternative, always: role="img" and an aria-label that says in words what the picture shows. A picture asked
//   for without one throws in a test; on a person's page it is drawn hidden from screen readers and a warning is logged.
// - No text inside a picture. So the text-size choice (Settings > Screen) has nothing to resize, a 320 px screen has
//   nothing to cut, and "Hide amounts" has no figure to cover: the picture keeps its shape, and its spoken words
//   (aria-label) are covered by core/look.js like every other aria-label (SAID_ATTRS), then shown again when asked.
// - Colours only through the variables core/ui/base.css defines (--accent, --ok, --warn, --bad, --muted, --line,
//   --line-2, --panel, --bg), so dark mode and the chosen theme follow by themselves. One accent; green, amber and red only
//   through `tone`, for good, attention and bad.
// - A picture adds no words to a page: it is a child of the row or tile whose figure it draws.
// Imports nothing; safe to import in Node.

const NS = "http://www.w3.org/2000/svg";
const DOC = typeof document !== "undefined" && typeof document.addEventListener === "function" && !!document.documentElement;
/** Outside a browser (a test) a broken rule throws; a person's page never breaks for it (a warning, and it draws). */
const strict = (msg) => {
  if (!DOC) throw new Error(`core/ui/spark.js: ${msg}`);
  try { console.warn(`[planner] ${msg}`); } catch { /* no console */ }
};
/** The colour of a tone: the one accent, or what green, amber and red mean (good, attention, bad); muted for a guess. */
export const TONES = Object.freeze({ accent: "var(--accent)", ok: "var(--ok)", warn: "var(--warn)", bad: "var(--bad)", muted: "var(--muted)" });
const toneOf = (t) => (typeof t === "string" && Object.hasOwn(TONES, t) ? TONES[t] : TONES.accent);
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;
/** The attributes every picture carries: what it is to a screen reader, and which picture it is to a test. */
function said(kind, label) {
  const words = typeof label === "string" ? label.replace(/\s+/g, " ").trim() : "";
  if (!words) { strict(`a ${kind} picture needs a label: words that say what it shows`); return { "aria-hidden": "true", "data-spark": kind }; }
  return { role: "img", "aria-label": words, "data-spark": kind };
}

// ---------------------------------------------------------------- a small line of points
/**
 * lineSpec(points, { label, width = 120, height = 32, minSpan = 0, tone = "accent", maxWidth = 200 }) -> tree | null
 * points: numbers (drawn at even steps), or { x, y } where x grows with time (a day number). Anything that is not a finite
 * number is left out; fewer than two points left: null.
 * The line runs from the lowest to the highest point over the whole height. `minSpan` (a share of the largest figure, such
 * as 0.05) keeps a change smaller than that nearly flat: without it a move of a few dollars would fill the picture like a
 * move of thousands. All points equal: a level line in the middle. A hairline marks zero when the line crosses it. The last
 * point has a dot: where things stand now.
 */
export function lineSpec(points, { label, width = 120, height = 32, minSpan = 0, tone = "accent", maxWidth = 200 } = {}) {
  const pts = (Array.isArray(points) ? points : []).map((p, i) => (p !== null && typeof p === "object" ? { x: num(p.x), y: num(p.y) } : { x: i, y: num(p) }))
    .filter((p) => p.x !== null && p.y !== null).sort((a, b) => a.x - b.x);
  if (pts.length < 2) return null;
  const pad = 4, w = width - pad * 2, h = height - pad * 2;
  const ys = pts.map((p) => p.y);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  const least = Math.max(0, Number(minSpan) || 0) * Math.max(Math.abs(lo), Math.abs(hi));
  if (hi - lo < least) { const mid = (lo + hi) / 2; lo = mid - least / 2; hi = mid + least / 2; }
  if (hi === lo) { lo -= 1; hi += 1; }
  const x0 = pts[0].x, x1 = pts[pts.length - 1].x;
  const X = (p, i) => r1(pad + (x1 === x0 ? i / (pts.length - 1) : (p.x - x0) / (x1 - x0)) * w);
  const Y = (v) => r1(pad + (1 - (v - lo) / (hi - lo)) * h);
  const xy = pts.map((p, i) => [X(p, i), Y(p.y)]);
  const end = xy[xy.length - 1], colour = toneOf(tone);
  const children = [];
  if (lo < 0 && hi > 0) children.push({ tag: "line", attrs: { x1: pad, x2: width - pad, y1: Y(0), y2: Y(0), stroke: "var(--line-2)", "stroke-width": 1, "stroke-dasharray": "2 3" } });
  // (the stroke keeps its 2 px however wide the picture is drawn: a wide tile does not thicken the line)
  children.push({ tag: "polyline", attrs: { points: xy.map((p) => p.join(",")).join(" "), fill: "none", stroke: colour, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round", "vector-effect": "non-scaling-stroke" } });
  children.push({ tag: "circle", attrs: { cx: end[0], cy: end[1], r: 2.5, fill: colour } });
  return { tag: "svg", attrs: { ...said("line", label), viewBox: `0 0 ${width} ${height}`, style: `display:block;width:100%;height:auto;max-width:${maxWidth}px` }, children };
}

// ---------------------------------------------------------------- a bar of shares
/**
 * sharesSpec(parts, { label, height = 8, gap = "var(--panel)", of = null }) -> tree | null
 * parts: numbers, or { value, tone? }. One bar, one segment per part above zero, in the order given, each as wide as its
 * share of their sum. Fewer than two parts above zero: null (one share of everything is not a picture). A part with no
 * tone of its own is the accent, lighter step by step, so the first part reads strongest; a hairline in `gap` (the colour
 * the bar lies on) parts two segments. `of`: something longer the whole bar is itself a share of (the longest of the bars
 * beside it): the bar is then that much of the width, to compare lengths down a list.
 */
export function sharesSpec(parts, { label, height = 8, gap = "var(--panel)", of = null } = {}) {
  const list = (Array.isArray(parts) ? parts : []).map((p) => (p !== null && typeof p === "object" ? { value: num(p.value), tone: p.tone } : { value: num(p) })).filter((p) => p.value !== null && p.value > 0);
  if (list.length < 2) return null;
  const total = list.reduce((s, p) => s + p.value, 0);
  const children = [];
  let at = 0;
  list.forEach((p, i) => {
    const wide = (p.value / total) * 100, last = i === list.length - 1;
    children.push({ tag: "rect", attrs: { x: `${r2(at)}%`, y: 0, width: `${r2(last ? 100 - at : wide)}%`, height, fill: toneOf(p.tone), ...(p.tone ? {} : { "fill-opacity": r2(1 - (0.7 * i) / (list.length - 1)) }) } });
    at += wide;
    if (!last) children.push({ tag: "line", attrs: { x1: `${r2(at)}%`, x2: `${r2(at)}%`, y1: 0, y2: height, stroke: gap, "stroke-width": 2 } });
  });
  const whole = num(of), wide = whole !== null && whole > 0 ? Math.min(100, Math.max(3, r1((total / whole) * 100))) : 100;
  return { tag: "svg", attrs: { ...said("shares", label), width: `${wide}%`, height, style: `display:block;width:${wide}%;height:${height}px;border-radius:999px;overflow:hidden` }, children };
}

// ---------------------------------------------------------------- a progress bar
/**
 * progressSpec(value, { label, tone = "accent", track = true, height = 8 }) -> tree | null
 * value: a share, held between 0 and 1; not a finite number: null. With its track (the default) the bar is a part of a
 * whole: how far along, or how much of the total. `track: false` draws the bar alone, a length to compare with the bars
 * beside it (how long each debt runs), and nothing at 0. A share above zero is never drawn thinner than a sliver.
 */
export function progressSpec(value, { label, tone = "accent", track = true, height = 8 } = {}) {
  const v = num(value);
  if (v === null) return null;
  const share = Math.min(1, Math.max(0, v));
  if (!track && share === 0) return null;
  const wide = share === 0 ? 0 : Math.max(1.5, r1(share * 100));
  const children = [];
  if (track) children.push({ tag: "rect", attrs: { x: 0, y: 0, width: "100%", height, rx: height / 2, fill: "var(--line)" } });
  if (wide > 0) children.push({ tag: "rect", attrs: { x: 0, y: 0, width: `${wide}%`, height, rx: height / 2, fill: toneOf(tone) } });
  return { tag: "svg", attrs: { ...said("progress", label), width: "100%", height, style: `display:block;width:100%;height:${height}px` }, children };
}

// ---------------------------------------------------------------- the tree as SVG text, and as nodes
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** markup(spec) -> the picture as SVG text ("" for null). Pure: for a test, a printout or a downloaded page. */
export function markup(spec) {
  if (!spec) return "";
  const attrs = Object.entries({ ...(spec.tag === "svg" ? { xmlns: NS } : {}), ...spec.attrs }).filter(([, v]) => v !== null && v !== undefined).map(([k, v]) => ` ${k}="${esc(v)}"`).join("");
  const kids = (spec.children ?? []).map(markup).join("");
  return kids ? `<${spec.tag}${attrs}>${kids}</${spec.tag}>` : `<${spec.tag}${attrs}/>`;
}
/** draw(spec, doc = document) -> the picture as a node, or null (nothing to draw, or no document to draw it with). */
export function draw(spec, doc = globalThis.document) {
  if (!spec || typeof doc?.createElementNS !== "function") return null;
  const el = doc.createElementNS(NS, spec.tag);
  for (const [k, v] of Object.entries(spec.attrs ?? {})) if (v !== null && v !== undefined) el.setAttribute(k, String(v));
  for (const c of spec.children ?? []) { const kid = draw(c, doc); if (kid) el.append(kid); }
  return el;
}
/** The three pictures as nodes: what a view calls. Each returns null when there is nothing to show. */
export const line = (points, opts) => draw(lineSpec(points, opts));
export const shares = (parts, opts) => draw(sharesSpec(parts, opts));
export const progress = (value, opts) => draw(progressSpec(value, opts));
