// modules/overview/benchmarks/view.js -- DOM only. Each comparison as a ruler: where you are, where the
// benchmark is, a word for which side of it you are on, a sentence and its source. va/a1 (p1-benchmarks-mixed): the lede
// counts what the headline does not, the grey pill says "behind, plan lasts", the hero's one filled button is What to do with
// spare money's next step (the plan's one order), and "More on this" links Will the money last?.
import { compute } from "./compute.js";
import { monthsNear } from "../../../core/words.js";
import { part, links } from "../../../core/ui/more.js";
import { answerOf } from "../next-best-action/view.js";

const STYLE = `
.bm-root .bm-items { list-style: none; margin: 0; padding: 0; }
.bm-root .bm-item { padding: 14px 0; border-bottom: 1px solid var(--line); }
.bm-root .bm-item:last-child { border-bottom: 0; }
.bm-root .bm-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 44px; color: inherit; text-decoration: none; }
.bm-root .bm-head:hover .bm-t { text-decoration: underline; }
.bm-root .bm-t { font-weight: 650; flex: 1; min-width: 0; color: var(--accent-ink); }
.bm-root .bm-chev { color: var(--muted); font-size: 22px; line-height: 1; }
.bm-root .bm-item svg { display: block; width: 100%; max-width: 640px; height: auto; margin: 8px 0 4px; }
/* the bar's two labels in the page's own text sizes, so they grow with "Text size" (ud/d3 P12: 11 px inside the picture) */
.bm-root .bm-key { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 16px; font-size: var(--fs-sm); color: var(--text-2); margin: 0 0 6px; max-width: 640px; }
.bm-root .bm-key .you { color: var(--text); font-weight: 700; }
.bm-root .bm-key .dash { display: inline-block; width: 0; height: 0.9em; border-left: 2px dashed var(--text); margin-right: 6px; vertical-align: -0.1em; }
.bm-root .bm-s { color: var(--text-2); font-size: var(--fs-sm); }
.bm-root .bm-src { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; color: var(--text-2); font-size: var(--fs-sm); }
.bm-root .bm-src b { color: var(--text); font-weight: 600; }
.bm-root .bm-intro { margin: 0; color: var(--text-2); font-size: var(--fs-sm); }
`;
// "lasts": retired and the plan's own answer is that the money lasts, counted as ahead (round 8 review, 2026-11-06)
const PILL = { ahead: ["ok", "ahead"], "on par": ["accent", "on par"], behind: ["warn", "behind"], rule: ["", "behind, plan lasts"], lasts: ["ok", "your plan lasts"], unknown: ["", "not yet"] };

export function render(page, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan, { today: fmt.today() });
  const root = ui.h("div", { class: "bm-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  if (!d.ready) {
    // what it starts from, said as the headline (va/a1); a birth date after today is a different fix
    const late = (d.missing ?? []).some((m) => /before today/.test(m));
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, late ? "Check the birth date" : "First, your birth date"),
      ui.h("p", { class: "lede" }, late ? "The birth date on the People page is after today. Fix it, and this page compares what you own, save and owe with households your age."
        : "Then this page compares what you own, save and owe with households your age and the usual rules of thumb."),
      ui.row(ui.h("a", { class: "btn", href: "#/household/people" }, "Add your birth date \u203a"))));
    return;
  }
  const way = nextStep(ctx);
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, d.judged ? `Ahead on ${d.ahead} of ${d.judged}` : "How am I doing?"),
    // what the headline does not count, then the one sentence (p1-19); "Compared with ..." is the sources' first line (va/a1)
    ui.h("p", { class: "lede" }, `${countWords(d).text ? `${countWords(d).text} ` : ""}A compass, not a grade.`),
    ui.row(ui.h("a", { class: "btn", href: way.href }, way.words))));
  // the figures in words a person reads: years of pay, not "0.9x pay"; nothing is a word, never "0.0x" or "0%" (p1-19)
  const show = (x, v) => (v === null ? "-" : x.unit === "money" ? fmt.money(Math.round(v / 100) * 100, cur) : x.unit === "multiple" ? `${v.toFixed(1)} years of pay` : x.unit === "months" ? monthsNear(v, x.benchmark) : `${Math.round(v * 100)}%`);
  root.append(ui.h("section", { class: "card" }, ui.h("ul", { class: "bm-items" }, d.items.map((x) => {
    const [tone, word] = PILL[x.verdict];
    return ui.h("li", { class: "bm-item" },
      ui.h("a", { class: "bm-head", href: `#/${x.go[0]}/${x.go[1]}` }, ui.h("span", { class: "bm-t" }, x.title), ui.h("span", { class: `pill ${tone}` }, word), ui.h("span", { class: "bm-chev", "aria-hidden": "true" }, "›")),
      x.you !== null && x.benchmark !== null ? ruler(x, show, ui) : null,
      ui.h("div", { class: "bm-s" }, rowSentence(x)));
  }))));
  // the sources once, at the foot, one quiet tap away (p1-19: a source line stood under every card)
  const seen = new Set(), sources = d.items.filter((x) => x.source && !seen.has(x.source) && seen.add(x.source));
  if (sources.length) root.append(part(ctx, { id: "sources", kind: "more", title: "Where these numbers come from", card: true,
    body: [ui.h("p", { class: "bm-intro" }, "Compared with households your age and the usual rules of thumb."), ui.h("ul", { class: "bm-src" }, sources.map((x) => ui.h("li", {}, ui.h("b", {}, `${x.title}: `), x.id === "net-worth" ? `${x.source}; households whose head is ${d.group.label}` : x.source)))] }));
  root.append(links(ctx, MORE_ROWS));
}

/** "More on this" (design log 2026-11-26): one row, the page that answers whether a plan lasts (its name is the question). */
export const MORE_ROWS = Object.freeze([Object.freeze({ href: "#/retirement/projection", ask: "Will the money last?" })]);

/**
 * countWords(d) -> { behind, rule, par, unknown, text }: what the lede counts that "Ahead on N of M" does not (va/a1,
 * p1-benchmarks-mixed): "Behind on 1; behind the rule of thumb on 2, but your own plan lasts." Clauses only above zero, in this
 * order; text is "" when there is none. d.ahead already holds the "lasts" rows, so d.ahead + behind + rule + par = d.judged.
 */
export function countWords(d) {
  const n = (v) => (d?.items ?? []).filter((x) => x.verdict === v).length;
  const behind = n("behind"), rule = n("rule"), par = n("on par"), unknown = n("unknown");
  const c = [behind && `behind on ${behind}`, rule && `behind the rule of thumb on ${rule}, but your own plan lasts`, par && `about even on ${par}`, unknown && `not known yet on ${unknown}`].filter(Boolean);
  const t = c.join("; ");
  return { behind, rule, par, unknown, text: t ? `${t.charAt(0).toUpperCase()}${t.slice(1)}.` : "" };
}

/** The tail compute adds to a "rule" row; the pill and the lede say it, and "More on this" opens that page (va/a1). */
export const RULE_TAIL = " Behind the rule of thumb, but your own plan lasts (see the Will the money last? page).";
/** A row's sentence on this page: plainSentence's, without RULE_TAIL on a "rule" row, and the no-pay row in words (va/a1). */
export function rowSentence(x) {
  const t = plainSentence(x);
  if (x?.verdict === "rule" && t.endsWith(RULE_TAIL)) return t.slice(0, -RULE_TAIL.length);
  if (x?.verdict === "unknown" && t === "Needs pay on the Income page.") return "This compares savings with pay, and the Income page has no pay now.";
  return t;
}

/** The hero's button: What to do with spare money's next step, in that page's words and address (the plan's one order);
 * with no step, the plan. Read through its answerOf, as that page draws it. */
export function nextStep(ctx) {
  try {
    const a = answerOf(ctx);
    if (a?.ready && a.next) return { href: `#/${a.next.go[0]}/${a.next.go[1]}`, words: `Open ${ctx.modules?.get?.(a.next.go.join("/"))?.title ?? "the page"} \u203a` };
  } catch { /* no answer: the plan */ }
  return { href: "#/overview/plan", words: "See your plan \u203a" };
}

/**
 * The card's sentence as a person says it (ud/d3 P12): the survey's words ("the median for families whose head is 35 to 44")
 * become "what a typical household your age has", and nothing saved is never "0.0 times a year's pay". The compute's
 * sentence is left as it is (other pages and the invariance digests read it); only these two shapes are said again here.
 */
export function plainSentence(x) {
  const t = String(x?.sentence ?? "");
  const nw = /^(About [\d.]+ times|About the same as|About \d+% of|Below zero, under) the median for families whose head is [^:]+: half of them have less than (\S+), half more\.$/.exec(t);
  if (nw) return `${nw[1]} what a typical household your age has (${nw[2]}): half have less, half more.`;
  const none = /^\S+ in retirement accounts is 0\.0 times a year's pay \((\S+)\); the guideline at (\d+) is about ([\d.]+) times\.$/.exec(t);
  if (none && x.you === 0) return `Nothing in retirement accounts yet. The guideline at ${none[2]} is about ${none[3]} times a year's pay (${none[1]}).`;
  return t;
}

function ruler(x, show, ui) {
  const NS = "http://www.w3.org/2000/svg";
  const e = (t, a, txt) => { const n = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) n.setAttribute(k, v); if (txt !== undefined) n.textContent = txt; return n; };
  const W = 360, pad = 10;
  const max = Math.max(x.you, x.benchmark, 0) * 1.3 || 1, min = Math.min(0, x.you);
  const px = (v) => pad + ((v - min) / (max - min)) * (W - 2 * pad);
  // what the dashed line is called, said the same under the bar and to a screen reader ("benchmark" was a word for builders)
  const mark = `${x.better === "lower" ? "under " : x.id === "net-worth" ? "typical household your age: " : "aim "}${show(x, x.benchmark)}`;
  // nothing in words (p1-19: "you 0.0x pay")
  const youWords = x.you === 0 && x.unit === "multiple" ? "you: nothing saved yet" : x.you === 0 && x.id === "saving-rate" ? "you: nothing going in yet" : `you: ${show(x, x.you)}`;
  const s = e("svg", { viewBox: `0 0 ${W} 24`, role: "img", "aria-label": `${x.title}: ${youWords}, ${mark}` });
  s.append(e("rect", { x: pad, y: 8, width: W - 2 * pad, height: 8, rx: 4, fill: "var(--line)" }));
  const good = x.verdict === "ahead" ? "var(--ok)" : x.verdict === "behind" ? "var(--warn)" : "var(--accent)";
  s.append(e("rect", { x: px(Math.min(0, x.you)), y: 8, width: Math.max(2, Math.abs(px(x.you) - px(0))), height: 8, rx: 4, fill: good }));
  s.append(e("line", { x1: px(x.benchmark), x2: px(x.benchmark), y1: 2, y2: 22, stroke: "var(--text)", "stroke-width": 2, "stroke-dasharray": "3 2" }));
  // the labels under the bar, in text (aria-hidden: the picture's label says both)
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const key = ui.h("div", { class: "bm-key", "aria-hidden": "true" }, ui.h("span", { class: "you" }, cap(youWords)), ui.h("span", {}, ui.h("i", { class: "dash" }), cap(mark)));
  return ui.h("div", {}, s, key);
}
