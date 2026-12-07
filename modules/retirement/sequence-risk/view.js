// modules/retirement/sequence-risk/view.js -- DOM only. The same years of returns in three
// orders, on your own plan, next to the steady line you assume. The first sentence says what this
// household's own endings show (usability batch uf, track f3: for a couple whose income pays the
// spending, "worst years first" ended highest under an intro saying bad early years hurt); the four
// runs are one quiet tap away, under How this is worked out.
import { needsFirst, unknownHero } from "../needs.js";
import { unknownWords } from "../projection/compute.js";
import { parts, links } from "../../../core/ui/more.js";
import { compute } from "./compute.js";
import { money } from "../../../core/format.js";

/** The page's own question inside the "we can't say yet" sentence (projection unknownWords). */
export const UNKNOWN_WHAT = "how the order of good and bad years would change your plan";
/** The quiet part that holds the four runs: how the sentence is worked out (core/ui/more.js kind "how"). */
export const RUNS_TITLE = "How this is worked out";
/** Endings of the three orders of history within this share of the highest: the order "hardly changes" the ending. */
export const SMALL_SHARE = 0.03;

/** The page's title: a question every household can open the page with (uf-f3 fix P9: "Why ... matters" stood over "hardly changes"). */
export const TITLE = "Does the order of good and bad years matter?";

/** A rounded amount for a sentence: "$1.8 million", "$980,000" (the exact figures are in the runs, one tap down). */
export const roundedMoney = (n, cur = "USD") => {
  const v = Math.max(0, Number(n) || 0);
  if (v >= 1e6) return `${money(v / 1e6, cur || "USD", "en-US", 1).replace(/\.0$/, "")} million`;
  return money(v >= 1e4 ? Math.round(v / 1000) * 1000 : v, cur || "USD");
};

/**
 * rankOf(run): how good a run's ending is, one number: a run that lasts beats every run that runs out (1e15 + what is left);
 * among runs that run out, the later age is better (uf-f3 fix P1: every run that ran out once counted as the same ending).
 */
export const rankOf = (r) => (r.success ? 1e15 + Math.max(0, r.endReal) : Number(r.failAge) || 0);

/**
 * orderSays(d, cur) -> { key, text, hurt, why }: the page's first words, true to its own three historical runs (d.runs), ranked by
 * rankOf (lasts or not, the age it runs out, what is left). The steady run is the plan's assumption, not an order of the
 * same years, so it never decides.
 *   sameOut   all three run out, within 2 years of each other: the order is not what decides it;
 *   someOut   at least one runs out: each order's ending, bad years first, then as they came, then good years first;
 *   small     all last and the endings are within SMALL_SHARE of the highest;
 *   notWorse  all last and the bad years first end no lower than the years in their real order;
 *   matters   all last and the bad years first end lower: how much less than with the good years first.
 * hurt (uv-v1, p8-seq-contradiction): the bad years first rank lowest of the three by rankOf (someOut and matters only); the
 * page offers a cash buffer only then. why: the general lesson, said as general, drawn first inside the runs part (never in
 * the first card); "" where there is none (sameOut, small, someOut, whose last sentence is this household's own ranking).
 * notWorse (uv-v1): the bad years first may end higher; the sentence compares the low points (lowestReal) when the bad years
 * first fall lower on the way, else it gives the range of the three endings. It never says "do not lower" next to an ending.
 */
export function orderSays(d, cur = "USD") {
  const by = Object.fromEntries(d.runs.map((r) => [r.key, r]));
  const worst = by["worst-first"], best = by["best-first"], real = by.actual;
  const about = (n) => `about ${roundedMoney(n, cur)}`;
  const three = [worst, real, best];
  if (three.every((r) => !r.success)) {
    const ages = three.map((r) => r.failAge), lo = Math.min(...ages), hi = Math.max(...ages);
    if (hi - lo <= 2) {
      const when = hi - lo <= 1 ? `at about ${lo}` : `between ${lo} and ${hi}`;
      return { key: "sameOut", text: `Your savings run out ${when} whichever order the good and bad years come in. The order is not what decides it: Will the money last? shows what would help.`, hurt: false, why: "" };
    }
  }
  if (three.some((r) => !r.success)) {
    const first = worst.success ? `${about(worst.endReal)} is left` : `your savings run out at ${worst.failAge}`;
    const then = (r) => (r.success ? `${about(r.endReal)} is left` : `at ${r.failAge}`);
    const hurt = rankOf(worst) < rankOf(real) && rankOf(worst) < rankOf(best);
    return { key: "someOut", text: `With the bad years first, ${first}; in the order they really came, ${then(real)}; with the good years first, ${then(best)}. ${hurt ? "Bad years early, while you take money out, hurt most." : "The order moves how long the money lasts by a few years."}`, hurt, why: "" };
  }
  const ends = three.map((r) => r.endReal), hi = Math.max(...ends), lo = Math.min(...ends);
  const lasts = "Your savings last whichever order the years come in";
  if (hi > 0 && (hi - lo) / hi <= SMALL_SHARE) {
    const said = roundedMoney(lo, cur) === roundedMoney(hi, cur) ? `${about(hi)} either way` : `between ${about(lo)} and ${roundedMoney(hi, cur)}`;
    return { key: "small", text: `${lasts}, and the order hardly changes where you end up: ${said}.`, hurt: false, why: "" };
  }
  if (worst.endReal >= real.endReal) {
    // uv-v1 (p8-seq-contradiction): "do not lower where you end up" beside the higher ending read as "bad years help"; the
    // low point is the honest comparison (compute's own lowestReal), else the range of the three endings
    const why = "Ending higher with the bad years first can happen when little comes out of savings each year; what matters then is how low the savings fall on the way.";
    const text = roundedMoney(worst.lowestReal, cur) !== roundedMoney(real.lowestReal, cur) && worst.lowestReal < real.lowestReal
      ? `Your savings last in every order of the years. With the bad years first they fall to ${about(worst.lowestReal)} at their lowest, against ${about(real.lowestReal)} in the order they really came, then recover.`
      : `Your savings last in every order of the years: they end between ${about(lo)} and ${roundedMoney(hi, cur)} whichever comes first.`;
    return { key: "notWorse", text, hurt: false, why };
  }
  const share = best.endReal > 0 ? worst.endReal / best.endReal : 1;
  const drop = share <= 0.5 ? "less than half as much" : `about ${Math.max(1, Math.round((1 - share) * 100))}% less`;
  return { key: "matters", text: `${lasts}, but with the bad years first you end with ${drop}: ${about(worst.endReal)}, against ${about(best.endReal)} with the good years first.`, hurt: rankOf(worst) < rankOf(real) && rankOf(worst) < rankOf(best), why: "Bad years early, while you take money out, hurt more than the same years later." };
}

export function render(root, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan, { today: fmt.today() });
  const money = (n) => fmt.money(Math.max(0, n), cur);
  if (!d.ready) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, TITLE), ...needsFirst(ui, d.missing, "Bad years early in retirement, while you are withdrawing, hurt far more than the same bad years later. This page shows it on your own plan.", () => [ui.h("p", { class: "lede" }, "Bad years early in retirement, while you are withdrawing, hurt far more than the same bad years later. This page shows it on your own plan; it needs the answers from Will the money last? first."), ui.row(ui.h("a", { class: "btn", href: "#/retirement/projection" }, "Open Will the money last?"))])));
    return;
  }
  // nothing saved for retirement and nothing going in: the same "we can't say yet" as Will the money last?, and nothing under it
  // (whole-app sweep x3, 2026-11-16: "runs out at 65" in all four rows beside its "We don't know yet")
  if (d.unknown) { root.append(unknownHero(ui, unknownWords(d.unknown, UNKNOWN_WHAT), { title: TITLE })); return; }
  const said = orderSays(d, cur);
  // the one filled button (uv-v1): a cash buffer only where this household's own runs rank the bad years first lowest
  const next = nextOf(said);
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, TITLE),
    ui.h("p", { class: "lede" }, said.text),
    ui.row(ui.h("a", { class: "btn", href: next.href }, next.label)),
  ));
  const rows = [...d.runs, { ...d.steady, key: "steady" }];
  root.append(ui.h("div", {}, parts(ctx, { id: "runs", kind: "how", says: "4 runs", body: () => [
    said.why ? ui.h("p", {}, said.why) : null,
    ui.h("p", {}, `The ${d.years} years of actual returns starting in ${d.startYear} (average ${fmt.pct(d.average.stocks, 1)} a year for stocks, ${fmt.pct(d.average.bonds, 1)} for bonds, ${fmt.pct(d.average.inflation, 1)} inflation), in three orders after retirement, beside the steady growth your plan assumes.`),
    ui.h("ul", { class: "records" }, rows.map((r) => ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, r.name), ui.h("span", { class: `rec-value ${r.success ? "" : "bad"}` }, r.success ? money(r.endReal) : `runs out at ${r.failAge}`)),
      ui.h("div", { class: "rec-sub" }, `${r.note}${r.success ? `; lowest point ${money(r.lowestReal)}` : ""}`)))),
    ui.h("p", { class: "muted small" }, "Right column: what is left at the end, in today's dollars, at your planned spending. This is sequence-of-returns risk: it is why the first ten years of retirement matter most, and why a cash buffer or a flexible spending rule (How much to take out) helps."),
  ].filter(Boolean) })));
  // "More on this" last, never a second way to where the filled button leads
  root.append(ui.h("div", {}, links(ctx, MORE.filter((r) => r.href !== next.href))));
}

/** The hero's one filled button (uv-v1), chosen by orderSays' fields, never by its words. */
export const nextOf = (said) => (said?.hurt ? { href: "#/retirement/buckets", label: "Plan a cash buffer ›" } : { href: "#/retirement/projection", label: "Will the money last? ›" });
/** "More on this" (uv-v1): the row the filled button leads to is left out. */
export const MORE = Object.freeze([
  { href: "#/retirement/buckets", ask: "Would a cash buffer help?", says: "Bucket strategy" },
  { href: "#/retirement/historical", ask: "What if history repeated?", says: "If history repeated" },
  { href: "#/retirement/projection", ask: "Will the money last?" },
]);
