// modules/retirement/buckets/view.js -- DOM only. The answer first (how much to keep in cash and in bonds, or that the plan
// needs almost none) as the headline and one sentence, with one step (which account pays first), the three buckets as one
// bar and three lines, the stock share they leave against the plan's; the years in each bucket, the withdrawals, how it
// works and how to refill them in quiet parts (core/ui/more.js); then "More on this".
import { needsFirst, unknownHero } from "../needs.js";
import { retirementUnknown, unknownWords } from "../projection/compute.js";
import { parts, links } from "../../../core/ui/more.js";
import { compute, answerOf, DEFAULTS } from "./compute.js";
import { needsWords } from "../../../core/words.js";

let pending = null;   // the confirmation shown on the next render

export const TITLE = "Three buckets";
/** The page's own question inside the "we can't say yet" sentence (projection unknownWords). */
export const UNKNOWN_WHAT = "how much to keep in cash and in bonds";
/** What the page does, said before the plan can run (the checklist of what it needs follows). */
export const LEAD = "How much of your retirement savings to keep in cash and in bonds, worked out from your own plan.";
/** Above the two boxes: what changing them does. */
export const YEARS_HELP = "More years in cash and bonds leave less in stocks: steadier when stocks fall, slower to grow. Changing them moves the buckets above, not the mix your plan assumes.";
/** How the strategy works (it was the hero's sentence; now the "How this is worked out" part). */
export const HOW = "A simple way to hold savings in retirement: the next couple of years of withdrawals in cash, the years after in bonds, the rest in stocks. When stocks fall you live on the cash and bonds and never have to sell low; in good years you top the buckets up from stocks.";

const STYLE = `
.bk-root .bk-bar { display: flex; height: 28px; border-radius: 8px; overflow: hidden; margin: 6px 0 12px; border: 1px solid var(--line); }
.bk-root .bk-bar span { display: block; height: 100%; }
.bk-root .bk-cash { background: color-mix(in srgb, var(--accent) 22%, var(--panel)); } .bk-root .bk-bonds { background: color-mix(in srgb, var(--accent) 55%, var(--panel)); } .bk-root .bk-stocks { background: var(--accent); }
.bk-root .bk-list { list-style: none; margin: 0; padding: 0; }
.bk-root .bk-list li { display: flex; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--line); }
.bk-root .bk-list li:last-child { border-bottom: 0; }
.bk-root .bk-dot { flex: none; width: 14px; height: 14px; border-radius: 4px; margin-top: 3px; }
.bk-root .bk-body { flex: 1; min-width: 0; }
.bk-root .bk-t { font-weight: 600; }
.bk-root .bk-d { color: var(--text-2); font-size: var(--fs-sm); }
.bk-root .bk-v { flex: none; text-align: right; white-space: nowrap; }
.bk-root .bk-v span { display: block; color: var(--muted); font-size: var(--fs-xs); }
`;

const isZero = (n) => Math.round(n / 100) === 0;
/** "2055", "2055 and 2056", "2057 to 2064". */
export const yearsWords = (from, to) => (to == null || to === from ? `${from}` : to === from + 1 ? `${from} and ${to}` : `${from} to ${to}`);

/**
 * answerWords(d, money) -> the page's first line, one written sentence per case (docs/OPTIONAL.md R5). `money` formats a
 * figure as the page shows it. Words only: every figure is compute()'s.
 */
export function answerWords(d, money) {
  const a = answerOf(d);
  const [cash, bonds, stocks] = d.buckets ?? [];
  switch (a.kind) {
    case "none": return "Your plan has no years of retirement, so there is nothing to put in cash or bonds yet. Set when you retire on Will the money last?";
    case "nothing": return `What comes in each year (Social Security, pensions, any pay) covers all your spending from ${yearsWords(a.from, a.to)}, so you need nothing in cash or bonds for now: your savings can stay invested.`;
    case "small": return `What comes in each year (Social Security, pensions, any pay) covers almost all your spending from ${yearsWords(a.from, a.to)}, so you need almost nothing in cash or bonds: about ${money(a.need)} in all.`;
    case "short": return isZero(d.savings)
      ? `By ${d.retireYear} your plan has almost nothing saved, and the next ${a.years} years of withdrawals need about ${money(a.need)} in cash and bonds: save more, or retire later.`
      : `By ${d.retireYear} your plan has about ${money(d.savings)} saved, less than the ${money(a.need)} the next ${a.years} years of withdrawals need in cash and bonds: keep fewer years in each, or retire later.`;
    case "buckets": {
      const keep = [
        !isZero(cash.amount) ? `${money(cash.amount)} in cash for ${yearsWords(cash.from, cash.to)}` : null,
        !isZero(bonds.amount) ? `${money(bonds.amount)} in bonds for ${yearsWords(bonds.from, bonds.to)}` : null,
      ].filter(Boolean);
      const rest = !isZero(stocks.amount) ? `; the other ${money(stocks.amount)} can stay in stocks` : "";
      return `Keep about ${keep.join(" and ")}, so a fall in stocks never makes you sell low${rest}.`;
    }
    default: return "";
  }
}

/**
 * headWords(d, money) -> the hero's headline: the answer itself (usability review p7-buckets-title: the heading was the page's
 * name). `a.need` is answerOf's cash plus bonds. TITLE still heads the not-ready and "can't say yet" heroes.
 */
export function headWords(d, money) {
  const a = answerOf(d);
  switch (a.kind) {
    case "buckets": case "small": return `Keep about ${money(a.need)} in cash and bonds`;
    case "nothing": return "You need nothing in cash or bonds for now";
    case "short": return `Your savings fall short of ${a.years} years of withdrawals`;
    case "none": return "No retirement years to plan for yet";
    default: return TITLE;
  }
}
/** The "Set my own numbers" status: the years put aside in all ("10 years put aside"; at most 18 characters at the maxima of
 * 5 and 20). Not "set aside": the first-view check S3 reads "set" as the person's state, which statusOf alone spells. */
export const yearsSetWords = (d) => { const n = d.cashYears + d.bondYears; return `${n} ${n === 1 ? "year" : "years"} put aside`; };
/** How to keep the buckets full: the last lines of "How this is worked out". */
export const KEEP_FULL = [
  "Once a year, spend from cash. After a year when stocks rose, refill the cash (and the bonds) by selling stocks.",
  "After a year when stocks fell, refill the cash from bonds instead, and leave stocks alone to recover.",
  "Inside retirement accounts, buckets are just labels: sell and buy within the account without tax.",
];

/** The line under the bar: the stock share the buckets leave, beside the plan's own, and why they differ. */
export function shareWords(d, pct) {
  const kind = answerOf(d).kind;
  const why = (kind === "nothing" || kind === "small") && d.impliedStocks > d.planStocks + 0.05 ? ` What comes in covers ${kind === "nothing" ? "all" : "most"} of the next years, so the buckets set ${kind === "nothing" ? "nothing" : "little"} aside; your plan's own mix keeps more in bonds than they need.`
    : d.impliedStocks > d.planStocks + 0.05 ? " With the next years' withdrawals set aside, the rest can ride out a fall in stocks."
    : d.impliedStocks < d.planStocks - 0.05 ? " The withdrawals are large next to the savings, so the buckets hold more in cash and bonds than your plan does."
    : " About the same.";
  return `Your plan assumes ${pct(d.planStocks)} of your savings in stocks in retirement; these buckets would leave ${pct(d.impliedStocks)} there.${why} Money in today's dollars.`;
}

/** The part's words under the withdrawal rows: how many years need nothing (the rows of $0 are not listed). */
export function zeroYearsWords(a) {
  if (!a.zeroYears) return null;
  if (a.zeroYears === a.years) return `None of these ${a.years} years needs money from savings: what comes in covers the spending.`;
  return `The other ${a.zeroYears} ${a.zeroYears === 1 ? "year needs" : "years need"} nothing from savings: what comes in covers the spending.`;
}

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n / 100) * 100, cur);
  const pct = (x) => `${Math.round(x * 100)}%`;
  const today = fmt.today();
  const d = compute(plan, { today });
  const root = ui.h("div", { class: "bk-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  if (pending) { const n = ui.notice("ok", pending); root.append(n); setTimeout(() => n.remove(), 4000); pending = null; }

  if (!d.ready) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, TITLE), ...needsFirst(ui, d.missing, LEAD, () => [ui.h("p", { class: "lede" }, LEAD), ui.h("p", { class: "muted" }, needsWords("First, the plan needs", d.missing)), ui.row(ui.h("a", { class: "btn", href: "#/retirement/projection" }, "Will the money last?"))])));
    return;
  }
  // nothing saved for retirement and nothing going in: the same "we can't say yet" as Will the money last?, never buckets of $0
  const unknown = retirementUnknown(plan, { today });
  if (unknown) { root.append(unknownHero(ui, unknownWords(unknown, UNKNOWN_WHAT), { title: TITLE })); return; }

  const a = answerOf(d);
  // the headline is the answer; the next step is which account the withdrawals come from (the same words as Year by year's)
  root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, headWords(d, money)), ui.h("p", { class: "lede" }, answerWords(d, money)),
    ui.row(a.kind === "none" ? ui.h("a", { class: "btn", href: "#/retirement/projection" }, "Will the money last? ›") : ui.h("a", { class: "btn", href: "#/retirement/withdrawal-order" }, "Which account pays first? ›"))));
  // the short savings and the missing retirement years are the answer itself: their warnings are not said twice
  if (a.kind !== "short" && a.kind !== "none") for (const w of d.warnings) root.append(ui.notice("warn", w));

  if (a.kind !== "none") {
    const colors = { cash: "bk-cash", bonds: "bk-bonds", stocks: "bk-stocks" };
    // (the savings are the three buckets' sum: the title no longer says them, so the headline's figure adds none to the first view)
    root.append(ui.card(`When you retire (${d.retireYear})`,
      ui.h("div", { class: "bk-bar", role: "img", "aria-label": d.buckets.map((b) => `${b.key} ${pct(b.share)}`).join(", ") }, d.buckets.filter((b) => b.share > 0).map((b) => ui.h("span", { class: colors[b.key], style: { width: `${b.share * 100}%` } }))),
      ui.h("ul", { class: "bk-list" }, d.buckets.map((b) => ui.h("li", {},
        ui.h("span", { class: `bk-dot ${colors[b.key]}` }),
        ui.h("span", { class: "bk-body" }, ui.h("div", { class: "bk-t" }, b.label), ui.h("div", { class: "bk-d" }, b.to ? `${b.from} to ${b.to}${b.key === "bonds" ? ", at what bonds earn above inflation" : ""}` : `${b.from} on`)),
        // a bucket of $0 says so in words (docs/OPTIONAL.md R9 row 10), never "$0 0%"
        ui.h("span", { class: "bk-v" }, ...(isZero(b.amount) ? [b.key === "stocks" ? "none left" : "none needed"] : [money(b.amount), ui.h("span", {}, pct(b.share))]))))),
      a.kind === "short" ? null : ui.h("p", { class: "bk-d", style: { marginTop: "10px" } }, shareWords(d, pct))));
  }

  const s = plan.retirement?.buckets ?? {};
  const set = [s.cashYears, s.bondYears].filter((x) => x !== null && x !== undefined && x !== "").length;
  const win = d.draws.slice(0, d.cashYears + d.bondYears);
  const shown = win.map((x, i) => ({ ...x, i })).filter((x) => !isZero(x.draw));
  // the withdrawals the buckets are sized from are how the answer is worked out: the years with money first, one line for the
  // years that need nothing (no row of $0); the title is the vocabulary's (docs/OPTIONAL.md), the status says what it holds
  root.append(ui.h("div", {}, parts(ctx,
    { id: "years", kind: "own", set, says: yearsSetWords(d), holds: ["cashYears", "bondYears"], body: () => [
      ui.h("p", { class: "bk-d" }, YEARS_HELP),
      ui.form([
        { key: "cashYears", label: "Years of withdrawals in cash", type: "number", min: 1, max: 5, step: "1", help: `leave blank for ${DEFAULTS.cashYears}` },
        { key: "bondYears", label: "Years in bonds after that", type: "number", min: 0, max: 20, step: "1", help: `leave blank for ${DEFAULTS.bondYears}` },
      ], { cashYears: s.cashYears ?? "", bondYears: s.bondYears ?? "" }, (v) => {
        pending = "Saved.";
        store.update((p) => { p.retirement = p.retirement ?? {}; p.retirement.buckets = { cashYears: v.cashYears ?? null, bondYears: v.bondYears ?? null }; });
      }, { submitLabel: "Save" })] },
    { id: "how", kind: "how", says: win.length ? (shown.length ? `${shown.length} ${shown.length === 1 ? "year needs" : "years need"} money` : "none needed") : "", body: () => [
      win.length ? ui.h("p", { class: "bk-d" }, `The withdrawals the buckets cover, ${yearsWords(a.from, a.to)}: each year's spending and tax less Social Security, pensions and other income that comes in, from your plan.`) : null,
      shown.length ? ui.h("ul", { class: "bk-list" }, shown.map((x) => ui.h("li", {}, ui.h("span", { class: `bk-dot ${x.i < d.cashYears ? "bk-cash" : "bk-bonds"}` }), ui.h("span", { class: "bk-body" }, `${x.year}`, ui.h("div", { class: "bk-d" }, `age ${x.age}`)), ui.h("span", { class: "bk-v" }, money(x.draw))))) : null,
      zeroYearsWords(a) ? ui.h("p", { class: "bk-d" }, zeroYearsWords(a)) : null,
      ui.h("p", {}, HOW),
      // how to keep them full: one tap away, not a card in sight (usability review p7-buckets-title)
      ui.h("p", {}, "Keeping them full:"),
      ui.h("ul", { class: "bk-keep" }, KEEP_FULL.map((t) => ui.h("li", {}, t))),
    ] })));

  // Withdrawal order is the hero's button: never twice
  root.append(ui.h("div", {}, links(ctx, [
    { href: "#/retirement/sequence-risk", ask: "What if bad years come first?", says: "Order of returns" },
    { href: "#/retirement/historical", ask: "What if markets repeat history?", says: "If history repeated" }])));
}
