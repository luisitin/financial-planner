// modules/investments/allocation/words.js -- PURE. What the row "Regions and sectors" says (gap list, next 60, item 49),
// one written sentence per case (docs/OPTIONAL.md R5), each read by a test in module.test.mjs.
import { money } from "../../../core/format.js";
import { REGIONS, SECTORS } from "./compute.js";
import { ASSET_CLASSES } from "../holdings/compute.js";

const pc = (x) => `${Math.round((Number(x) || 0) * 100)}%`;
const and = (list) => (list.length <= 1 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);
const WHERE = { ...Object.fromEntries(REGIONS.map((r) => [r.key, r.words])), outside: "outside the US, not split yet" };

/** The first line inside the row. */
export const SPLITS_INTRO = "Our rough guide only tells US from international. A fund's own page on its company's website, usually under \"Portfolio\" or \"Composition\", lists where its stocks are and what kinds of business they are in: copy those percentages here.";
/** The stocks by region in words: "57% in the United States, 31% in other rich countries and 12% in emerging countries". */
export const regionWords = (rows) => and(rows.filter((r) => r.share > 0.0005).map((r) => `${pc(r.share)} ${WHERE[r.key]}`));
/** The green line after a region split is saved (R7: the new answer). */
export const regionSaved = (symbol, rows) => `Saved for ${symbol}. Your stocks are now ${regionWords(rows)}.`;
/** The green line after a split by kind of business is saved: its largest part. */
export function sectorSaved(symbol, sectors, cur) {
  const top = [...sectors.rows].sort((a, b) => b.share - a.share)[0];
  const words = SECTORS.find((s) => s.key === top.key)?.words ?? top.label.toLowerCase();
  return `Saved for ${symbol}. Of the ${money(sectors.split, cur)} of stocks split by kind of business, ${pc(top.share)} is ${words}, the largest part.`;
}
/** The green line after "Use our rough guide again". */
export const tableAgain = (symbol, kind, rows) => (kind === "region" ? `Saved: ${symbol} uses our rough guide again. Your stocks are now ${regionWords(rows)}.` : `Saved: ${symbol} is no longer split by kind of business.`);
/** The words after Undo. */
export const splitBack = (symbol) => `${symbol}'s split is as it was.`;
/** The one line under the regions: which funds still use the table (only US and international). */
export function regionTableLine(table) {
  if (!table.length) return "Every fund's stocks are split by region.";
  if (table.length === 1) return `${table[0]} still splits only into US and international, from our rough guide.`;
  return `${table.length} funds still split only into US and international, from our rough guide: ${and(table)}.`;
}
/** The line under the kinds of business. */
export function sectorLine(sectors, cur) {
  if (!sectors.typed) return "No fund is split by kind of business yet.";
  if (!sectors.table.length) return `Every fund's stocks are split by kind of business, ${money(sectors.split, cur)} in all.`;
  return `Over the ${money(sectors.split, cur)} of stocks split so far; not split yet: ${and(sectors.table)}.`;
}
/** Under a fund: where its split comes from. */
export function fundSub(x) {
  const region = x.regions ? `your split: ${pc(x.regions.us)} US, ${pc(x.regions.rich)} other rich, ${pc(x.regions.emerging)} emerging`
    : x.table.intl > 0.0005 ? `our rough guide: ${pc(x.table.us)} US, ${pc(x.table.intl)} international` : `our rough guide: ${pc(x.table.us)} US`;
  return `${region}${x.sectors ? " · split by kind of business" : ""}`;
}
/** A fund's name on its button: the symbol when it is short, else "it" ("Split VFFVX by region", "Split it by region"). */
const shortName = (x) => (String(x.symbol ?? "").length <= 10 ? x.symbol : null);
/** The fund's button: "Split VFFVX by region" until it has a split of its own, then "Change VFFVX's split". */
export const splitButton = (x) => {
  const n = shortName(x);
  return x.regions || x.sectors ? (n ? `Change ${n}'s split` : "Change its split") : `Split ${n ?? "it"} by region`;
};
/** Over the region boxes, what our rough guide says, so the form opens with the United States share in it (critic P3). */
export function guideLine(x) {
  const us = Math.round((x.table?.us ?? 0) * 100), intl = 100 - us;
  if (intl <= 0) return `Our rough guide puts all of ${x.symbol}'s stocks in the United States. Check it against the fund's page.`;
  if (us <= 0) return `Our rough guide puts all of ${x.symbol}'s stocks outside the US: split the 100 between other rich and emerging countries as the fund's page shows.`;
  return `Our rough guide puts ${us}% of ${x.symbol}'s stocks in the United States and ${intl}% outside it: check the ${us} against the fund's page, then split the ${intl} between the other two.`;
}
/** The region boxes as the form opens with no split of the fund's own: the United States share from our rough guide. */
export const guideValues = (x) => {
  const us = Math.round((x.table?.us ?? 0) * 100);
  return us > 0 ? { us } : {};
};

// ---- the drift card and its rows (usability review 2026-11-26: p6-allocation-words, p6-hero-walls) ----------------
// Each row says both numbers by name ("58% now, aiming for 50%"), a pill for the direction and the dollars to move in a
// verb; the first card is the headline and one idea whose stock figures are the plan's own stock share (the figure Holdings and Stocks by age say).

/** A share as the rows say it: "none" under half a percent, else a whole percent. */
export const shareWord = (x) => (Math.round((Number(x) || 0) * 100) === 0 ? "none" : pc(x));
/** The row's value: "58% now, aiming for 50%" ("none now, aiming for 5%", "8% now, aiming for none"). */
export const rowValue = (r) => `${shareWord(r.actual)} now, aiming for ${shareWord(r.target)}`;
/** The row's pill against a target of your own: "too much" / "too little" (amber, flagged by the drift rule) or "on track" (green). */
export const rowPill = (r) => (r.flagged ? { text: r.drift > 0 ? "too much" : "too little", tone: "warn" } : { text: "on track", tone: "ok" });
/** The row's value, kept short so the kind's name keeps its line at 320 px: "58% now" ("none now"). */
export const rowNow = (r) => `${shareWord(r.actual)} now`;
/** The row's line under it: what you aim for, the dollars to move in a plain verb, then the dollars held
 * ("Aiming for 50% · sell about $73,250 · $513,000 held"). */
export function rowSub(r, cur, opts = {}) {
  const m = (n) => money(n, cur), amt = Math.abs(Number(r.move) || 0);
  const aim = `Aiming for ${shareWord(r.target)}`, held = r.value > 0.5 ? `${m(r.value)} held` : "none held yet";
  if (amt < 1) return `${aim} · right on it · ${held}`;
  // while a rebalance is due (opts.due: some kind is marked), Rebalance brings every kind back to its aim, this one too
  // (p6-rebalance-contradict): the row says so, so "close enough" here and "Sell VTIAX" there never read as a contradiction
  if (!r.flagged && opts?.due) return `${aim} · close enough, but a full rebalance ${r.move < 0 ? "sells" : "buys"} about ${m(amt)} · ${held}`;
  if (!r.flagged) return `${aim} · close enough · ${held}`;
  if (r.target <= 0) return `${aim} · sell about ${m(amt)} · ${held}`;
  return `${aim} · ${r.move < 0 ? "sell" : "buy"} about ${m(amt)} · ${held}`;
}
/** The stock part of the rows as one whole percent: the exact shares of the stock kinds (US, international, real estate) added up, then
 * rounded once. The same figure as compute's stockShareActual, so this page, Holdings and Stocks by age say one number ("90%"); adding
 * the rows' own rounded percents (58 + 25 + 8) can come out one point away, and that sum is never said. */
export const stockSum = (rows, key) => Math.round(rows.filter((r) => ASSET_CLASSES[r.cls]?.kind === "stocks").reduce((s, r) => s + (Number(r[key]) || 0), 0) * 100);
/** A kind's name inside a sentence: "bonds", "US stocks", "real estate (REITs)". */
const inSentence = (label) => (/^[A-Z]{2}\b/.test(label) ? label : label.charAt(0).toLowerCase() + label.slice(1));
/** The drift card's headline. */
export const driftHead = (n) => (n === 1 ? "One kind of investment is off your target" : n > 1 ? `${n} kinds of investment are off your target` : "Your mix is close to the target");
/** The drift card's one idea (about 25 words): the stock share held and aimed for (the plan's own figure), then the biggest gap. */
export function driftLede(d) {
  const rows = d.rows ?? [], held = stockSum(rows, "actual"), aim = stockSum(rows, "target");
  const what = rows.some((r) => r.cls === "real_estate") ? "in stocks and real estate" : "in stocks";
  const first = held === 0 && aim === 0 ? "You hold no stocks, and your target has none." : `You hold ${held}% ${what}, aiming for ${aim}%.`;
  const w = d.worst;
  return `${first} ${d.flaggedCount && w ? `The biggest gap is ${inSentence(w.label)}: ${rowValue(w)}.` : "No kind of investment has drifted too far from its target."}`;
}
/** "How this is worked out" on the drift card: the drift rule in plain words, with the band saved on the plan. */
export const ruleWords = (band) => {
  const b = Math.round((Number(band) || 0.05) * 100);
  return `A kind is marked too much or too little when it is more than ${b} points away from what you aim for, or more than a quarter of its own aim away (aiming for 4%, under 3% or over 5%). The Rebalance page uses the same rule.`;
};
/** The sentence Allocation's and Rebalance's "How this is worked out" end on: the rule only decides that a rebalance is
 *  due; the rebalance itself is a full one (p6-rebalance-contradict). */
export const FULL_REBALANCE = "When any kind is marked, Rebalance brings every kind back to what you aim for, so it also trims or tops up a kind that is close enough.";
/** ruleWords(band) with its last sentence ("The Rebalance page uses the same rule.") said truly: FULL_REBALANCE. */
export const ruleWordsFull = (band) => ruleWords(band).replace(/ The Rebalance page uses the same rule\.$/, ` ${FULL_REBALANCE}`);
/**
 * unsortedWords(list, total, money) -> the one sentence for holdings with no kind picked (p6-unknown-class-hidden), the same
 * on Allocation, Rebalance and Stocks by age: list = [{ id, symbol, value }] (holdings compute's items with cls "unknown"),
 * total = the dollars with no kind (compute's own figure), money = (n) => "$90,000". "" when the list is empty.
 */
export function unsortedWords(list, total, money) {
  const xs = (list ?? []).filter(Boolean);
  if (!xs.length) return "";
  const name = (x) => x.symbol || x.name || "a holding";
  if (xs.length === 1) return `${name(xs[0])} (${money(xs[0].value)}) has no kind yet (stocks, bonds and so on), so it is left out of these figures.`;
  return `${xs.length} holdings (${money(total)}) have no kind yet (stocks, bonds and so on), so they are left out of these figures: ${and(xs.map(name))}.`;
}
/** The link under that sentence: Holdings' form for the first of them, opened by ?edit=<id>. */
export const unsortedLink = (list) => {
  const x = (list ?? [])[0];
  return x ? { href: x.id ? `#/investments/holdings?edit=${encodeURIComponent(x.id)}` : "#/investments/holdings", text: `Pick a kind for ${x.symbol || x.name || "it"} ›` } : null;
};
/** The status of that part (one line at 320 px). */
export const ruleStatus = (band) => `over ${Math.round((Number(band) || 0.05) * 100)} points`;
