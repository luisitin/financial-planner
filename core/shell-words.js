// core/shell-words.js -- what the shell (core/app.js) says in its own words, as pure functions, so tests can read them
// without the shell's boot. PURE: no document, no window, no storage. (The owner's usability review, 2026-11-26.)
import { money } from "./format.js";

const lowerFirst = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : "");
/** One guessed figure in words, by its estimator's unit, or null when it is not a figure a person reads as money or a rate. */
export function guessFigure(v, unit, label = "", currency = "USD") {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  const has = (w) => new RegExp(`\\b${w}\\b`, "i").test(label);
  if (unit === "money" || unit === "total" || unit === "once") return money(v, currency);
  if (unit === "month") return `${money(v, currency)}${has("month") ? "" : " a month"}`;
  if (unit === "year") return `${money(v, currency)}${has("year") ? "" : " a year"}`;
  if (unit === "rate" || unit === "percent" || unit === "share") return `${Number((Math.abs(v) <= 1.5 ? v * 100 : v).toFixed(2))}%`;
  return null;
}
/** The page ("group/id") an estimator's guess is shown on: its `page` read the way the guesses page reads it (b2-P1). */
export function guessPage(e) {
  let p = e?.page;
  if (typeof p === "function") { try { p = p(); } catch { p = null; } }   // every real estimator: page: () => "#/balance/liabilities"
  if (typeof p !== "string") return "";
  return p.replace(/^#?\/?/, "").split(/[?#]/)[0].split("/").filter(Boolean).slice(0, 2).join("/");
}
/**
 * j2-F26: the words a save's green line adds about the guesses that moved with it ("1 of our guesses moved with it." named
 * nothing). Only a guess shown on this page is said, with its old and new figure: "Our guess for groceries went from $620
 * a month to $640 a month."; a second one on this page adds "1 more of our guesses here moved too."; a guess shown on
 * another page is not said (Our guesses for you carries it). `changed`: store.takeSettled().changed ([{ path, k, from, to }]);
 * `estimators`: the merged estimators ({ [k]: { label, unit, page } }, `page` a function returning "#/group/id?..." as every
 * real estimator has it, or a string); `page`: "group/id". Returns "" or a sentence.
 */
export function movedWords(changed, { estimators = {}, page = "", currency = "USD" } = {}) {
  const here = (changed ?? []).filter((c) => { const e = estimators[c?.k]; return e && guessPage(e) === page; })
    .map((c) => {
      const e = estimators[c.k];
      // "Credit card payment a month": the "a month" goes with the figures ("from $70 a month to $40 a month")
      const label = String(e.label ?? "").replace(/,?\s+(a|per|each) (month|year)$/i, "");
      const a = guessFigure(c.from, e.unit, label, currency), b = guessFigure(c.to, e.unit, label, currency);
      return a && b && a !== b && label ? { label, a, b } : null;
    })
    .filter(Boolean);
  if (!here.length) return "";
  const [f] = here, more = here.length - 1;
  return `Our guess for ${lowerFirst(f.label)} went from ${f.a} to ${f.b}.${more ? ` ${more} more of our guesses here moved too.` : ""}`;
}
