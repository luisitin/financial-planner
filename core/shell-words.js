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
export function movedWords(changed, { estimators = {}, page = "", currency = "USD", said = "" } = {}) {
  const bare = (s) => String(s).replace(/ a (month|year)$/, "");
  const here = (changed ?? []).filter((c) => { const e = estimators[c?.k]; return e && guessPage(e) === page; })
    .map((c) => {
      const e = estimators[c.k];
      // "Credit card payment a month": the "a month" goes with the figures ("from $70 to $40 a month")
      const label = String(e.label ?? "").replace(/,?\s+(a|per|each) (month|year)$/i, "");
      const a = guessFigure(c.from, e.unit, label, currency), b = guessFigure(c.to, e.unit, label, currency);
      return a && b && a !== b && label ? { label, a, b } : null;
    })
    // a move the page's own green line already says (both figures in it: Debts' "Our guess for its payment went from $70 to
    // $40 a month") is not said twice (fix round d1-P7)
    .filter((x) => x && !(said && String(said).includes(bare(x.a)) && String(said).includes(bare(x.b))));
  if (!here.length) return "";
  const [f] = here, more = here.length - 1;
  // one "a month" for both figures (d1-P7: "from $70 a month to $40 a month")
  const tail = f.a.slice(bare(f.a).length);
  const span = tail && tail === f.b.slice(bare(f.b).length) ? `${bare(f.a)} to ${bare(f.b)}${tail}` : `${f.a} to ${f.b}`;
  return `Our guess for ${lowerFirst(f.label)} went from ${span}.${more ? ` ${more} more of our guesses here moved too.` : ""}`;
}
/**
 * b2-N1: the guesses a save moved, read from the guess ledger before and after it (`plan.guesses`: { [path]: { k, v, ... } }).
 * A page that writes its own guess in the same save (Debts: a card's new rate moves our guess for its payment, the page's own
 * markGuess) leaves settle's list empty; the ledger still shows the move. Only an entry that is there before and after, with the
 * same key and another figure, is a move (a new guess, a guess dropped or typed over, or one that changed what it guesses is
 * not). -> [{ path, k, from, to }]
 */
export function ledgerMoves(before, after) {
  const entry = (e) => e && typeof e === "object" && !Array.isArray(e) && typeof e.k === "string" && typeof e.v === "number" && Number.isFinite(e.v);
  const was = before && typeof before === "object" ? before : {}, now = after && typeof after === "object" ? after : {};
  const out = [];
  for (const [path, a] of Object.entries(now)) {
    const b = Object.prototype.hasOwnProperty.call(was, path) ? was[path] : null;
    if (entry(a) && entry(b) && a.k === b.k && Math.abs(a.v - b.v) > 1e-9) out.push({ path, k: a.k, from: b.v, to: a.v });
  }
  return out;
}
/** The moves so far and this save's (settle's own and the ledger's), each path once: from its first figure to its last. */
export function mergeMoves(...lists) {
  const at = new Map();
  for (const c of lists.flat()) {
    if (!c?.path) continue;
    const was = at.get(c.path);
    at.set(c.path, was ? { ...was, to: c.to } : { ...c });
  }
  return [...at.values()];
}
/** b2-P6: the words of a form's button that put something into the plan ("Add expense", "Save changes", "Save all
 * balances"); a calculator's "See the answer", "Compare" or "Work it out" saves nothing, so leaving it is not said. */
export const SAVES = /^(add|save|update|keep|record|log|set|change|apply|create|put|submit|done)\b/i;
/** What the form was: an add form ("Add an expense", "Add expense"), else an edit ({ add, row }: "Edit Mortgage payment"
 * names its row, "Mortgage payment"). */
export function formKind(f) {
  const t = String(f?.title ?? "").trim(), b = String(f?.button ?? "").trim();
  const add = /^add\b/i.test(t) || /^add\b/i.test(b) || (!t && !b);
  const row = !add && /^(edit|change)\s+\S/i.test(t) ? t.replace(/^(edit|change)\s+/i, "").trim() : null;
  return { add, row };
}
/**
 * j2-F40: the amber line at the top of the next page when the person left a page with a form typed in and not saved.
 * `left`: place.unsavedOn() ([{ title, button, name, amount, box }], newest first); `page`: the name the page had in the
 * top bar ("Your month"). Only forms whose button saves are said (b2-P6). An add form: "Piano lessons ($90) on Your month
 * was not added."; an edit names its row or its box (b2-P7): "Mortgage payment: your change to $55 was not saved.",
 * "Checking: your change to $77 on Update my balances was not saved.". More than one: "(and 1 more)". "" when there is
 * nothing to say.
 */
export function unsavedWords(left, page = "", currency = "USD") {
  const saving = (left ?? []).filter((f) => f && !(f.button && !SAVES.test(f.button)) && (f.name || (typeof f.amount === "number" && Number.isFinite(f.amount))));
  const f = saving[0];
  if (!f) return "";
  const amt = typeof f.amount === "number" && Number.isFinite(f.amount) ? money(f.amount, currency) : null;
  const more = saving.length > 1 ? ` (and ${saving.length - 1} more)` : "";
  const on = page ? ` on ${page}` : "";
  const { add, row } = formKind(f);
  if (add) return `${f.name ? (amt ? `${f.name} (${amt})` : f.name) : amt}${more}${on} was not added.`;
  if (row) return `${row}: your change${amt ? ` to ${amt}` : ""} was not saved${more ? `${more}` : ""}.`;
  if (f.box) return `${f.box}: your change${amt ? ` to ${amt}` : f.name ? ` to ${f.name}` : ""}${on} was not saved${more}.`;
  return `${f.name ? (amt ? `${f.name} (${amt})` : f.name) : amt}${more}${on} was not saved.`;
}
/** What "Let it go" says once the typing is dropped (b2-P7, b2-P14): the row or box that stays as it was, after an edit. */
export function droppedWords(f) {
  if (!f) return UNSAVED_WAYS.dropped;
  const { add, row } = formKind(f);
  if (add) return UNSAVED_WAYS.dropped;
  const what = row ?? f.box;
  return what ? `Dropped. ${what} stays as it was.` : "Dropped. Nothing was changed.";
}
/** core/place.js: typing put back after a reload or Back. On a form or card that saves: "Not saved yet." and "Undo my typing";
 * where nothing can be saved (a what-if: p4-notsaved-no-save): "Still here from last time." and "Clear it". */
export const KEPT = Object.freeze({ cue: "Not saved yet", undo: "Undo my typing", here: "Still here from last time.", clear: "Clear it" });
/** The two ways on from that line. */
export const UNSAVED_WAYS = Object.freeze({ back: "Go back and add it ›", backSave: "Go back and save it ›", drop: "Let it go", dropped: "Dropped. Nothing was added." });
/** j3-09: the bottom note when the save's own line is partly on the screen: one word, not the same sentence twice. */
export const SAVED_SHORT = "Saved.";
/** j4-01: the menu's text size row, the same three sizes and words as Settings > Screen (modules/system/settings/looks.js
 * WORDS: one name for each size everywhere; tests/ub-b2-shell.test.mjs keeps them the same). */
export const TEXT_ROW = Object.freeze({
  title: "Text size",
  sizes: Object.freeze([["usual", "Usual"], ["larger", "Larger"], ["largest", "Largest"]]),
  said: Object.freeze({
    usual: "Done. Text is back to its usual size.",
    larger: "Done. Text is now larger on this phone.",
    largest: "Done. Text is now at its largest on this phone.",
  }),
});
