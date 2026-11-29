// modules/retirement/charts.js -- small inline-SVG charts for the retirement pages (no library).
// lineChart: one or more series over years; bandChart: a shaded band (10th to 90th percentile)
// with the median line. Colours come from the page's CSS variables so dark mode works.
const NS = "http://www.w3.org/2000/svg";
const el = (tag, attrs = {}, ...children) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) e.setAttribute(k, v); for (const c of children) e.append(c); return e; };
/** A figure along the side of a chart: "500k", "1M", "1.5M", "2.5k", "25". A figure of a thousand or more ends in k, M or
 * B, which is what core/format.js maskAxisLabel hides when amounts are hidden. At most 5 characters for a round step. Pure. */
export function tickLabel(v) {
  const a = Math.abs(v), trim = (x) => String(Number(x.toFixed(2)));
  return a >= 1e9 ? `${trim(v / 1e9)}B` : a >= 1e6 ? `${trim(v / 1e6)}M` : a >= 1e3 ? `${trim(v / 1e3)}k` : trim(v);
}
/**
 * niceTicks(lo, hi, most = 5) -> the values to label along the side: round steps (1, 2, 2.5 or 5 times a power of ten, never
 * under `minStep`, 1 by default: no "0.25" on a chart of dollars), the first at or under lo and the last at or over hi, so
 * the highest point is never above the top label. The side was cut in quarters of the top value before ("789k, 1.6M, 2.4M,
 * 3.2M"). Of the steps that give 3 to `most` labels, the one whose top label leaves the least room above the highest point
 * (on a tie, 4 labels before 5 before 3);
 * when even that leaves more than a quarter of the chart empty (2.06M under a 3M top), one label more is allowed if it
 * fills the chart better ("0, 500k ... 2.5M"). Pure.
 */
export function niceTicks(lo, hi, most = 5, { minStep = 1 } = {}) {
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
  if (!(hi > lo)) hi = lo + minStep;
  const round = (x) => Number(x.toPrecision(12));
  const range = hi - lo;
  const options = [];
  const e0 = Math.floor(Math.log10(range / (most + 1))) - 1;
  for (let e = e0; e <= e0 + 3; e++) {
    for (const m of [1, 2, 2.5, 5]) {
      const step = round(m * 10 ** e);
      if (step < minStep) continue;
      const a = Math.floor(lo / step + 1e-9), b = Math.ceil(hi / step - 1e-9), n = b - a + 1;
      if (n < 2 || n > most + 1) continue;
      options.push({ n, fill: range / ((b - a) * step), ticks: Array.from({ length: n }, (_, k) => round((a + k) * step)) });
    }
  }
  // the best fill; on a tie (the same top, cut finer or coarser), 4 labels, then 5, then 3, then 6
  const pref = (n) => [4, 5, 3, 6].indexOf(n) + 1 || 9;
  const best = (list) => list.reduce((x, o) => (!x || o.fill > x.fill + 1e-9 || (Math.abs(o.fill - x.fill) <= 1e-9 && pref(o.n) < pref(x.n)) ? o : x), null);
  const usual = best(options.filter((o) => o.n >= 3 && o.n <= most));
  if (usual && usual.fill >= 0.75) return usual.ticks;
  const more = best(options.filter((o) => o.n >= 3));
  return (more ?? usual ?? best(options))?.ticks ?? [lo, hi];
}
// Drawn at phone width so the 11 px labels stay 11 px on a 390 px screen; on desktop the svg
// stops growing at 560 px (design log 2026-09-16, pass 4).
const W = 360, padL = 40, padR = 8, padT = 12, padB = 24;

function scales(years, values, height) {
  const all = values.filter((v) => Number.isFinite(v));
  // nothing to draw (every point 0, as tax on a year with no income): one line at 0, labelled "0", and room above it; the
  // side read "0, 0.25, 0.5, 0.75, 1" (dollars) for a flat line (the print review a2-P6)
  if (!all.some((v) => v !== 0)) return { lo: 0, hi: 1, ticks: [0], x: (i) => padL + (i / Math.max(1, years.length - 1)) * (W - padL - padR), y: (v) => padT + (1 - v) * (height - padT - padB) };
  // the scale runs from the first round label to the last, so every point lies between two labelled lines
  const ticks = niceTicks(Math.min(0, ...all), Math.max(...all));
  const lo = ticks[0], hi = ticks.at(-1);
  return { lo, hi, ticks, x: (i) => padL + (i / Math.max(1, years.length - 1)) * (W - padL - padR), y: (v) => padT + (1 - (v - lo) / (hi - lo)) * (height - padT - padB) };
}
/**
 * yearSpots(years, x, gap) -> the indexes of the years to label along the bottom. Without `gap` (every chart but one), today's
 * rule: every `step`-th year that ends 42 units before the right edge, and the last. With `gap` (units of clear space between two
 * labels; Will the money last?'s small picture asks for 40, about 36 px on a 390 px phone and 28 px on a 320 px one: "2050 2054" nearly touched there,
 * round 2 of uc/c1, P11): a label is dropped when it would sit closer than that to the one before it, and the last one always
 * stays (the ones before it make way). A label is taken as 26 units wide (four digits at 11 px). Pure.
 */
export function yearSpots(years, x, gap = null) {
  const step = Math.max(1, Math.round(years.length / 5));
  const last = years.length - 1;
  const picked = years.map((_, i) => i).filter((i) => (i % step === 0 && (gap !== null || x(i) < W - padR - 42)) || i === last);
  if (gap === null) return picked;
  const LW = 26;
  const span = (i) => (i === last ? [x(i) - LW, x(i)] : i === 0 ? [x(i), x(i) + LW] : [x(i) - LW / 2, x(i) + LW / 2]);
  const out = [];
  for (const i of picked) {
    if (i === last) { while (out.length && span(i)[0] < span(out.at(-1))[1] + gap) out.pop(); out.push(i); continue; }
    if (!out.length || span(i)[0] >= span(out.at(-1))[1] + gap) out.push(i);
  }
  return out;
}
function frame(years, sc, height, marks, label, gap = null) {
  const svg = el("svg", { viewBox: `0 0 ${W} ${height}`, width: "100%", role: "img", "aria-label": label || "chart", style: "display:block; width:100%; max-width:560px; height:auto; margin:0 auto; font: 11px system-ui, sans-serif" });
  for (const v of sc.ticks) { svg.append(el("line", { x1: padL, x2: W - padR, y1: sc.y(v), y2: sc.y(v), stroke: "var(--line)", "stroke-width": 1 })); svg.append(el("text", { x: padL - 6, y: sc.y(v) + 4, "text-anchor": "end", fill: "var(--muted)" }, tickLabel(v))); }
  if (sc.lo < 0) svg.append(el("line", { x1: padL, x2: W - padR, y1: sc.y(0), y2: sc.y(0), stroke: "var(--bad)", "stroke-width": 1, "stroke-dasharray": "4 3" }));
  const last = years.length - 1;
  // a year label keeps clear of the last one: a middle label is about 26 units wide at 11 px, half of it left and right of its
  // point, so it stops 42 units before the right edge where the last label ends ("20462049" for a short plan; critic of uc/c1 P11)
  for (const i of yearSpots(years, sc.x, gap)) svg.append(el("text", { x: sc.x(i), y: height - 8, "text-anchor": i === last ? "end" : i === 0 ? "start" : "middle", fill: "var(--muted)" }, String(years[i])));
  for (const m of marks) { const i = years.indexOf(m.year); if (i < 0) continue; svg.append(el("line", { x1: sc.x(i), x2: sc.x(i), y1: padT, y2: height - padB, stroke: "var(--accent)", "stroke-width": 1, "stroke-dasharray": "3 3" })); svg.append(el("text", { x: sc.x(i) + 4, y: padT + 10, fill: "var(--accent)" }, m.label)); }
  return svg;
}
const line = (sc, values, s) => el("polyline", { points: values.map((v, i) => Number.isFinite(v) ? `${sc.x(i).toFixed(1)},${sc.y(v).toFixed(1)}` : null).filter(Boolean).join(" "), fill: "none", stroke: s.color ?? "var(--accent)", "stroke-width": s.width ?? 2, "stroke-linejoin": "round", "stroke-dasharray": s.dash ?? null });

/** lineChart({ years, series: [{ values, color?, width?, dash? }], marks?: [{ year, label }], height = 220, label, log = false, yearGap = null }) -> <svg>; log draws a log scale (values must be positive), ticks still labelled in plain money; yearGap: the clear space kept between two year labels (yearSpots; null: today's rule) */
export function lineChart({ years, series, marks = [], height = 220, label = "", log = false, yearGap = null }) {
  if (!log) {
    const sc = scales(years, series.flatMap((s) => s.values), height);
    const svg = frame(years, sc, height, marks, label, yearGap);
    for (const s of series) svg.append(line(sc, s.values, s));
    return svg;
  }
  const tf = (v) => Number.isFinite(v) && v > 0 ? Math.log10(v) : NaN;
  const logSeries = series.map((s) => ({ ...s, values: s.values.map(tf) }));
  const all = logSeries.flatMap((s) => s.values).filter(Number.isFinite);
  const lo = Math.floor(Math.min(...all)), hi = Math.ceil(Math.max(...all));
  const sc = { lo, hi, x: (i) => padL + (i / Math.max(1, years.length - 1)) * (W - padL - padR), y: (v) => padT + (1 - (v - lo) / Math.max(1e-9, hi - lo)) * (height - padT - padB) };
  const svg = el("svg", { viewBox: `0 0 ${W} ${height}`, width: "100%", role: "img", "aria-label": label || "chart", style: "display:block; width:100%; max-width:560px; height:auto; margin:0 auto; font: 11px system-ui, sans-serif" });
  for (let k = lo; k <= hi; k++) { svg.append(el("line", { x1: padL, x2: W - padR, y1: sc.y(k), y2: sc.y(k), stroke: "var(--line)", "stroke-width": 1 })); svg.append(el("text", { x: padL - 6, y: sc.y(k) + 4, "text-anchor": "end", fill: "var(--muted)" }, tickLabel(Math.pow(10, k)))); }
  const step = Math.max(1, Math.round(years.length / 5));
  const last = years.length - 1;
  // a year label keeps clear of the last one: a middle label is about 26 units wide at 11 px, half of it left and right of its
  // point, so it stops 42 units before the right edge where the last label ends ("20462049" for a short plan; critic of uc/c1 P11)
  years.forEach((yr, i) => { if ((i % step === 0 && sc.x(i) < W - padR - 42) || i === last) svg.append(el("text", { x: sc.x(i), y: height - 8, "text-anchor": i === last ? "end" : i === 0 ? "start" : "middle", fill: "var(--muted)" }, String(yr))); });
  for (const m of marks) { const i = years.indexOf(m.year); if (i < 0) continue; svg.append(el("line", { x1: sc.x(i), x2: sc.x(i), y1: padT, y2: height - padB, stroke: "var(--accent)", "stroke-width": 1, "stroke-dasharray": "3 3" })); svg.append(el("text", { x: sc.x(i) + 4, y: padT + 10, fill: "var(--accent)" }, m.label)); }
  for (const s of logSeries) svg.append(line(sc, s.values, s));
  return svg;
}
/** bandChart({ years, low, high, mid, marks?, height, label }) -> <svg>: the band between low and high, the mid line on top. */
export function bandChart({ years, low, high, mid, marks = [], height = 220, label = "" }) {
  const sc = scales(years, [...low, ...high, ...mid], height);
  const svg = frame(years, sc, height, marks, label);
  const up = high.map((v, i) => `${sc.x(i).toFixed(1)},${sc.y(v).toFixed(1)}`), down = low.map((v, i) => `${sc.x(i).toFixed(1)},${sc.y(v).toFixed(1)}`).reverse();
  svg.append(el("polygon", { points: [...up, ...down].join(" "), fill: "var(--accent)", opacity: 0.15 }));
  svg.append(line(sc, mid, { width: 2 }));
  return svg;
}
