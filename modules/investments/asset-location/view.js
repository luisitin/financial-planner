// modules/investments/asset-location/view.js -- DOM only. The answer first (a headline and one sentence of about 25
// words), the swaps that get there, then what sits where; the rates and the rules of thumb wait in one shut part,
// "How this is worked out" (usability review 2026-11-26, p6-jargon).
import { compute, inSentence, noKind } from "./compute.js";
import { ASSET_CLASSES } from "../holdings/compute.js";
import { firstStep } from "../holdings/first.js";
import { parts } from "../../../core/ui/more.js";

const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
/** The rules of thumb, in plain words (each tax word said plainly first; the form's word once, where the rates are). */
export const RULES = Object.freeze([
  ["Pre-tax accounts take the tax-hungry funds", "Bonds, real estate funds and cash pay out income taxed at your full rate every year. Inside a 401(k) or IRA nothing is taxed until you take it out, so the bonds go there first."],
  ["Taxable accounts take broad stock funds", "Stock index funds pay small dividends, mostly taxed at the lower rate, and their growth is not taxed until you sell. International funds there also give back part of the tax paid abroad (the foreign tax credit)."],
  ["Roth takes the fastest growers", "Nothing that grows in a Roth is ever taxed, so the funds expected to grow most (stocks) do the most good there."],
  ["Same mix, different drawers", "Placement never changes how much stock or bond you own overall; it only changes which account holds which. The Allocation page keeps the mix; this page keeps the tax bill down."],
]);

/**
 * heroFor(d, money) -> { key, title, line }: the headline and its one sentence, one pair per case.
 *   one    fewer than two kinds of account hold anything: nothing to move
 *   none   no swap would help (a tie included: the same tax either way)
 *   small  swaps exist but save under $50 a year
 *   save   the swaps save $50 or more a year
 */
export function heroFor(d, money) {
  if (d.buckets.filter((b) => b.value > 0).length < 2) return { key: "one", title: "Nothing to move between accounts", line: "All your investments sit in one kind of account. Where a fund sits only saves tax when you have both a taxable account and a retirement account." };
  if (!d.swaps.length) return { key: "none", title: "Your investments are in the right accounts", line: `Each kind already sits where it costs the least tax: about ${money(d.dragNow)} a year on what your taxable accounts pay out.` };
  if (d.score === "good") return { key: "small", title: "Your investments are in the right accounts", line: `The swaps below would save only about ${money(d.saving)} a year in tax, so they can wait.` };
  const n = d.swaps.length;
  return { key: "save", title: `${COUNT[n] ?? n} swap${n === 1 ? "" : "s"} could save about ${money(d.saving)} a year in tax`, line: `Today you pay about ${money(d.dragNow)} a year in tax on what your taxable accounts pay out; placed better, the same mix would cost ${money(d.dragIdeal)}.` };
}
/** swapLine(s, money) -> the sentence under a swap, the kinds' names kept as written ("buy US stocks"). */
export function swapLine(s, money) {
  return `Sell ${money(s.amount)} of ${inSentence(s.sellLabel)} and buy ${inSentence(s.buyLabel)} for the same amount, inside ${s.accounts.join(" or ")}.${s.bucket === "taxable" ? " Selling in a taxable account can mean tax on its growth: check the Capital gains page first." : " No tax on this trade."}`;
}
/** unsortedLine(symbols) -> the line for an account whose holdings have no kind yet (no "ideal" mix then). */
export function unsortedLine(symbols) {
  const s = symbols.length === 1 ? symbols[0] : symbols.length === 2 ? `${symbols[0]} and ${symbols[1]}` : `${symbols.slice(0, -1).join(", ")} and ${symbols.at(-1)}`;
  return `${s} ${symbols.length === 1 ? "has" : "have"} no kind yet (stocks, bonds and so on), so this page cannot place ${symbols.length === 1 ? "it" : "them"}. Pick one on Holdings.`;
}

export function render(root, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan, { today: fmt.today() });
  const money = (n) => fmt.money(n, cur);
  if (!d.ready) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Which investments belong in which account"), ui.h("p", { class: "lede" }, "Bonds and real estate funds (REITs) pay income taxed like wages every year, so they belong in 401(k)s and IRAs; stock index funds pay little and belong in taxable accounts. Once your holdings are in, this page shows how much tax you lose because of where they are held now."), ...firstStep(ui, plan)));   // (c3 fix P14)
    return;
  }
  const hero = heroFor(d, money);
  root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, hero.title), ui.h("p", { class: "lede" }, hero.line)));
  // (the one-kind-of-account note says what the headline already says: not twice)
  for (const n of d.notes) if (hero.key !== "one" || !/one kind of account/.test(n)) root.append(ui.notice("info", n));
  if (d.swaps.length) root.append(ui.card("The swaps",
    ui.h("ul", { class: "records" }, d.swaps.map((s) => ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${s.bucketLabel}: ${s.sellLabel} → ${s.buyLabel}`), ui.h("span", { class: "rec-value" }, money(s.amount))),
      ui.h("div", { class: "rec-sub" }, swapLine(s, money))))),
    ui.h("p", { class: "muted small" }, "Do the taxable side with new money and dividends where you can, so nothing is sold at a gain."),
  ));
  const unsorted = noKind(plan, { today: fmt.today() });
  const mixOf = (classes, total) => Object.entries(classes).filter(([cls, v]) => v > 0 && cls !== "unknown").sort((x, y) => y[1] - x[1]).map(([cls, v]) => `${ASSET_CLASSES[cls].label} ${Math.round(v / total * 100)}%`).join(" · ");
  root.append(ui.card("What sits where",
    ui.h("ul", { class: "records" }, d.buckets.filter((b) => b.value > 0).map((b) => {
      const mine = unsorted.filter((x) => x.bucket === b.key);
      const now = mixOf(b.classes, b.value), ideal = mixOf(d.ideal[b.key], b.value);
      return ui.h("li", {},
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, b.label), ui.h("span", { class: "rec-value" }, money(b.value))),
        now ? ui.h("div", { class: "rec-sub" }, now) : null,
        // the best mix only for the kinds on file: "Ideal: Not classified yet 100%" compared a thing with itself
        now ? ui.h("div", { class: "rec-sub" }, `Ideal: ${ideal || "-"}`) : null,
        mine.length ? ui.h("div", { class: "rec-sub" }, unsortedLine(mine.map((x) => x.symbol))) : null,
        mine.length ? ui.h("div", { class: "rec-foot" }, ui.h("a", { class: "btn secondary", href: mine.length === 1 && mine[0].id ? `#/investments/holdings?edit=${mine[0].id}` : "#/investments/holdings" }, mine.length === 1 ? `Pick a kind for ${mine[0].symbol} ›` : "Open Holdings ›")) : null);
    })),
  ));
  const how = parts(ctx, { id: "how", kind: "how", says: `${fmt.pct(d.marginal, 0)} and ${fmt.pct(d.gainsRate, 0)}`, body: () => [
    ui.h("p", {}, `The yearly cost is what your taxable accounts pay out in a year times the tax on it: ${fmt.pct(d.marginal, 0)} on interest and most bond-fund payouts ${d.floored ? "(counted at a 10% minimum: your income pays little or no income tax, so the real rate is lower)" : "(the rate on your next dollar of pay)"}, ${fmt.pct(d.gainsRate, 0)} on stock dividends taxed at the lower rate (the tax form from your broker calls them "qualified"), and nothing inside retirement accounts. Growth and the tax on selling are not in this figure.`),
    ui.h("h3", {}, "Rules of thumb"),
    ui.h("ul", { class: "records" }, RULES.map(([t, s]) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, t)), ui.h("div", { class: "rec-sub" }, s)))),
  ] });
  if (how) root.append(how);
}
