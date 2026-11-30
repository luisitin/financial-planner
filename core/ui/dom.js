// core/ui/dom.js -- the tiny UI kit every module uses. No framework, no build step.
// Keep it small; a module that needs something fancier adds it to its own view.js.
// The form kit's answers (wave 1, docs/CONVENTIONS.md "Forms: asking, checking, answering"): the engine (the invalid
// listener, the silent checkValidity, the finger-down hold) is adapted from the forms2 design's prototype (same repo,
// MIT); the words and decisions are pure in ./checks.js (tests/ui-checks.test.mjs).
import { readAmount, amountText } from "../format.js";
import { PERIODS } from "../math/periods.js";
import { readNumber, numberText, boxWords, validityWords, summaryWords, keyText, sameRowIndex, keyHint, holdsSomething, FLOOR_DATE } from "./checks.js";
import { changesOf, takeBack } from "./undo.js";
export { FLOOR_DATE };
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
    else if (k === "dataset") Object.assign(el.dataset, v);
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === true) el.setAttribute(k, "");
    else el.setAttribute(k, v);
  }
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
export const card = (title, ...body) => h("section", { class: "card" }, title ? h("h2", {}, title) : null, ...body);
export const row = (...children) => h("div", { class: "row" }, ...children);
export const muted = (text) => h("p", { class: "muted" }, text);
/**
 * A notice. kind: ok | error | warn | info. opts.undo (from ui.undoable) puts one outlined 44 px "Undo" on its own line
 * under the words; tapping it takes the change back and calls opts.undone({ done, kept }), where the page sets its next
 * `pending` (ui.undoneWords). opts.action = { label, run } is the same for any one button. A notice with a button brings
 * itself into view (the least scroll) once it is on the page, so the way back is never above the screen. A red notice
 * is read out (role="alert") the first time its words are drawn on a visit to a page, not again on every redraw.
 */
let justBack = null;   // the words of the line after an Undo, which brings itself into view once drawn
export const notice = (kind, text, opts = {}) => {
  const n = h("div", { class: `notice ${kind}` }, text);
  if (kind === "error" && DOC && firstTime(n.textContent)) n.setAttribute("role", "alert");
  const way = opts.undo ? { label: "Undo", run: () => { const r = opts.undo(); opts.undone?.(r); } } : opts.action;
  if (way) {
    n.append(h("div", { class: "notice-actions" }, h("button", { type: "button", class: "secondary notice-action", onClick: way.run }, way.label)));
    if (DOC) reveal(n, { block: "nearest" });
  } else if (DOC && typeof text === "string" && text === justBack) { justBack = null; reveal(n, { block: "nearest" }); }   // the line after an Undo (e1-P9)
  return n;
};
export const button = (label, onClick, attrs = {}) => h("button", { type: "button", onClick, ...attrs }, label);
// Long figures step down a size and may wrap only after a comma, never inside a digit group
// (design log 2026-09-15, tester F-004). { link: true }: a tile in a two-across row with a chevron (the Dashboard's),
// which has less room, so a figure steps down from 8 characters ("$572,700"), one size earlier.
export const stat = (label, value, sub, { link = false } = {}) => {
  const text = typeof value === "string" ? value : String(value ?? "");
  const size = text.length > (link ? 12 : 13) ? " xlong" : text.length > (link ? 7 : 9) ? " long" : "";
  const shown = typeof value === "string" ? value.replace(/,/g, ",\u200b") : value;
  return h("div", { class: "stat" }, h("div", { class: `stat-value${size}` }, shown), h("div", { class: "stat-label" }, label), sub ? h("div", { class: "stat-sub" }, sub) : null);
};

export function field(label, control, help) {
  return h("label", { class: "field" }, h("span", { class: "field-label" }, label), control, help ? h("small", { class: "help" }, help) : null);
}
export function input(attrs = {}) { return h("input", { type: "text", ...attrs }); }

// ---- boxes the kit reads itself (money, number, percent): their words live in the box's own validity ------------------
const SPEC = new WeakMap(), SAID = new WeakMap();
/** Put the kit's words for this box in its validity, without wiping words a page put there itself. Returns the words. */
function assertWords(c) {
  const spec = SPEC.get(c);
  if (!spec) return "";
  const mine = boxWords(spec, c.value);
  const was = SAID.get(c) ?? "";
  if (mine) { c.setCustomValidity(mine); SAID.set(c, mine); }
  else if (was) { if ((c.validationMessage ?? was) === was) c.setCustomValidity(""); SAID.delete(c); }
  return mine;
}
/** At the start of a submit: the kit's words back in its boxes (a page's own input listener may have cleared them), and
 * a number box holds the plain number, so a page that reads Number(box.value) gets it ("5,000" -> "5000"). */
function readyBoxes(boxes) {
  for (const c of boxes) {
    const spec = SPEC.get(c);
    if (!spec || assertWords(c) || spec.kind === "money" || !c.value.trim()) continue;
    c.value = numberText(c.value, { percent: spec.kind === "percent" });
  }
}
const limit = (n) => (n === null || n === undefined || n === "" || !Number.isFinite(Number(n)) ? null : String(Number(n)));
// The plan's currency sign in front of every money box; the shell sets it from plan.meta.currency.
let moneySign = "$";
export const setMoneySign = (sign) => { moneySign = sign || "$"; };
/**
 * A money box: the sign sits in front, the phone shows its number pad, and "4,500", "$4,500", "4500.50" and "72k" are
 * all understood (a number box refuses a comma or a pasted "$", and on an iPhone silently saves nothing). Leaving the
 * box puts the commas back ("380,000"), so an extra zero shows. Something that is not an amount, or is outside
 * min/max, holds the form with a plain message at the box; max defaults to under a billion (a slip of extra digits;
 * max: null for none). missing: the words for an empty required box. Returns { box, input }: put `box` on the page, read `input`.
 */
export function moneyBox({ name, value, required, min, max, placeholder, label, missing } = {}) {
  const c = h("input", { type: "text", name, value: typeof value === "number" || (value !== "" && value !== null && value !== undefined && readAmount(value) !== null) ? amountText(readAmount(value)) : (value ?? ""), inputmode: "decimal", autocomplete: "off", required: required ? true : null, placeholder, "aria-label": label, min: limit(min), max: limit(max), dataset: missing ? { kind: "money", missing } : { kind: "money" } });
  SPEC.set(c, { kind: "money", min, max, sign: moneySign });
  c.addEventListener("input", () => assertWords(c));
  c.addEventListener("blur", () => { if (!assertWords(c)) { const n = readAmount(c.value); if (n !== null) c.value = amountText(n); } });
  assertWords(c);
  const box = h("span", { class: "money-in" }, h("span", { class: "money-sign", "aria-hidden": "true" }, moneySign), c);
  c.style.paddingLeft = `${16 + moneySign.length * 9}px`;
  return { box, input: c };
}
/** The number in a money box, rounded to cents; blank or not an amount is null. */
export const moneyValue = (el) => { const n = readAmount(el?.value); return n === null ? null : Math.round(n * 100) / 100; };
/**
 * A number or percent box: a text box with the number pad that the kit reads itself ("1,200", "2.555", "7%" in a percent
 * box), so no phone speaks of "the two nearest valid values" and an iPhone never saves a half-typed number as nothing.
 * Leaving it writes the plain number back ("5,000" -> "5000"). whole: whole numbers only. A percent box shows "%" inside
 * and holds the percentage (value 0.07 shows 7). Returns { box, input }: put `box` on the page, read `input` (ui.readNumber).
 */
export function numberBox({ name, value, required, min, max, whole, percent, placeholder, label, missing } = {}) {
  const kind = percent ? "percent" : "number";
  const shownValue = percent && value !== null && value !== undefined && value !== "" ? Number((Number(value) * 100).toPrecision(10)) : (value ?? "");
  // min and max are written on the box for tools and tests to read (a text box does not check them: the kit does)
  const c = h("input", { type: "text", name, value: shownValue, inputmode: "decimal", autocomplete: "off", required: required ? true : null, placeholder, "aria-label": label, min: limit(min), max: limit(max), dataset: missing ? { kind, missing } : { kind } });
  SPEC.set(c, { kind, min, max, whole });
  c.addEventListener("input", () => assertWords(c));
  c.addEventListener("change", () => { if (!assertWords(c) && c.value.trim()) c.value = numberText(c.value, { percent }); });
  assertWords(c);
  const box = percent ? h("span", { class: "unit-in" }, c, h("span", { class: "unit", "aria-hidden": "true" }, "%")) : c;
  return { box, input: c };
}
export { readNumber };
/** A percent box: the "%" inside the box on the right, the number pad, and the kit's own reading ("6", "6%", "2.5"); it
 * holds the percentage and stores a fraction (pctValue). Returns { box, input }: put `box` on the page, read `input`. */
export function pctBox({ name, value, required, min, max, placeholder, label, missing } = {}) {
  return numberBox({ name, value, required, min, max, placeholder, label, missing, percent: true });
}
/** The value of a percent box (the element, or its text) as a fraction, or null: "6" -> 0.06, "6%" -> 0.06, "" -> null. */
export const pctValue = (el) => { const n = readNumber(typeof el === "string" ? el : el?.value, { percent: true }); return n === null ? null : Number((n / 100).toPrecision(12)); };

// ---- our guesses in a box (smart guesses C6, docs/CONVENTIONS.md "Guesses"): the grey figure is exactly what the plan
// counts if the box stays empty; a box with no guess shows no grey text at all
const GUESSABLE = new Set(["money", "percent", "number"]);
/** An Estimate a box can show: an object with a finite number value (a guess still waiting on a tap has none). */
const usableGuess = (g) => !!g && typeof g === "object" && typeof g.value === "number" && Number.isFinite(g.value);
/** The grey figure, written as typed text would be: money "1,200", a percent "4.6" (the "%" is the box's own), a number "2016".
 * A percent is the figure saved, to its last digit that means anything (four places: float dust like 21.79999 reads 21.8): our
 * rates are kept to a tenth of a percent, so "4.6", and one kept finer (an older plan's 7.17%, 0.05%) is never shown as another
 * figure ("7.2", "0.1") than the one counted (C6 review round 2, F3). */
export function guessText(est, type = "money") {
  if (!usableGuess(est)) return "";
  if (type === "percent") return String(Number((est.value * 100).toFixed(4)));
  if (type === "money") return amountText(Math.round(est.value * 100) / 100);
  return String(Number(est.value.toPrecision(12)));
}
/** The guess with its sign, for words: "$1,200", "4.6%", "2016". */
export function guessWords(est, type = "money") {
  const t = guessText(est, type);
  return !t ? "" : type === "money" ? `${moneySign}${t}` : type === "percent" ? `${t}%` : t;
}
/** The help line for a guess: "Our guess: typical rent for one person in Texas." (+ " Type 0 if you have none."). A why
 * that is already a sentence keeps its own stop. */
export function guessLine(est, { zeroOk = false } = {}) {
  if (!usableGuess(est)) return "";
  const why = String(est.why ?? "").trim();
  const line = why ? `Our guess: ${why}${/[.!?]$/.test(why) ? "" : "."}` : "Our guess for now.";
  return zeroOk ? `${line} Type 0 if you have none.` : line;
}
/** What a screen reader hears for a box showing our guess: "Interest rate a year, blank uses our guess of about 21.8%". */
export const guessLabel = (label, est, type = "money") => `${label}, blank uses our guess of about ${guessWords(est, type)}`;
/** The green words after a typed figure was cleared back to ours: "Cleared: we'll use our guess, about $1,200, until you type yours." */
export const clearedWords = (est, type = "money") => `Cleared: we'll use our guess, about ${guessWords(est, type)}, until you type yours.`;
/** The one muted line a page that rests on big guesses shows (the shell draws it from a manifest's `restsOn`): the two
 * biggest named, then "and N more". "" for none. */
export function guessNoteWords(names) {
  const list = [...new Set((Array.isArray(names) ? names : []).filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim()))];
  if (!list.length) return "";
  return `Some of this uses our guesses: ${list.slice(0, 2).join(" and ")}${list.length > 2 ? `, and ${list.length - 2} more` : ""}.`;
}
/** A debt's guesses in the note, said together by its kind ("your credit card's rate and payment"), in the row's order. */
const NOTE_DEBT = { credit: "credit card", "car-loan": "car loan", mortgage: "mortgage", student: "student loan", loan: "loan" };
const NOTE_PART = { owed: "balance", rate: "rate", payment: "payment" };
/**
 * The names the page note gives the guesses a page rests on. entries: [{ k }] in the order to name them; labelOf(k): the
 * estimator's label. A debt's balance, rate and payment are one name in plain words, "your credit card's balance, rate and
 * payment" (C6 review round 2, P4: "credit card interest rate and credit card payment a month" read like a list of labels);
 * any other guess is its label as written, its first letter lowered (it follows "our guesses: "), unless the label starts
 * with a proper name, an acronym or a word with a digit in it: "Social Security at full retirement age", "HOA a month",
 * "401(k) match" stay as they are (the whole label was lower-cased until 2026-11-26: "social security"). Each name once.
 */
const PROPER_START = /^(Social Security|Medicare|Medicaid|Roth|Marketplace|Treasury|IRS)\b/;
const noteName = (label) => {
  const t = String(label).trim(), first = t.split(/\s/)[0];
  return PROPER_START.test(t) || /^[A-Z]{2,}/.test(first) || /\d/.test(first) || first === "I" ? t : `${t.charAt(0).toLowerCase()}${t.slice(1)}`;
};
export function guessNoteNames(entries, labelOf = () => null) {
  const order = [], debts = new Map();
  for (const e of Array.isArray(entries) ? entries : []) {
    const k = typeof e?.k === "string" ? e.k : "";
    const m = /^debt\.([a-z-]+)\.(owed|rate|payment)$/.exec(k);
    if (m && NOTE_DEBT[m[1]]) { if (!debts.has(m[1])) { debts.set(m[1], new Set()); order.push({ debt: m[1] }); } debts.get(m[1]).add(m[2]); continue; }
    let label = null; try { label = labelOf(k); } catch { label = null; }
    order.push({ name: typeof label === "string" && label.trim() ? noteName(label) : "a figure we filled in" });
  }
  const said = (kind) => { const p = ["owed", "rate", "payment"].filter((x) => debts.get(kind).has(x)).map((x) => NOTE_PART[x]); return `your ${NOTE_DEBT[kind]}'s ${p.length > 1 ? `${p.slice(0, -1).join(", ")} and ${p[p.length - 1]}` : p[0]}`; };
  return [...new Set(order.map((x) => x.name ?? said(x.debt)))];
}
/** That line as one tappable 44 px row (a .page-list row: chevron, no new CSS), linking to the guesses page; null for none. */
export function guessNote(names, { href = "#/overview/guesses" } = {}) {
  const words = guessNoteWords(names);
  return words ? h("ul", { class: "page-list" }, h("li", {}, h("a", { class: "muted", href }, `${words} \u203a`))) : null;
}
/** A field's own help as a sentence after our guess's line: its first letter raised, a stop at its end. */
const asSentence = (t) => { const x = String(t ?? "").trim(); return x ? `${x[0].toUpperCase()}${x.slice(1)}${/[.!?]$/.test(x) ? "" : "."}` : ""; };
/** The help under a box: our guess's line first, then the field's own help as a new sentence. */
const helpWith = (fd, g) => (g ? [guessLine(g, { zeroOk: fd.zeroOk }), asSentence(fd.help)].filter(Boolean).join(" ") : fd.help);
/**
 * Our guess's line is for an empty box only (uf f1, p3-guess-line-under-own-value: under the person's own 23.9 it still said
 * "Our guess: the average rate on cards..."). The help is drawn as <span class="help-guess">Our guess: ...</span> and the
 * field's own help after it; while the box holds something the guess's words are hidden (the whole line when the field has
 * no help of its own). Decided when the form is drawn (and by setGuess, and at the form's reset), never while typing.
 * Every word stays in the help, hidden or not.
 */
const GUESS_OWN = new WeakMap();   // a help line -> whether it holds the field's own words after the guess's
function fillGuessHelp(help, fd, g) {
  const own = asSentence(fd.help);
  help.textContent = "";
  help.append(h("span", { class: "help-guess" }, guessLine(g, { zeroOk: fd.zeroOk })), own ? ` ${own}` : "");
  GUESS_OWN.set(help, !!own);
}
function guessSay(x) {
  const help = x.help, gs = help?.querySelector?.(".help-guess");
  if (!gs) return;
  const filled = String(x.input.value ?? "").trim() !== "";
  gs.hidden = filled;
  help.hidden = filled && !GUESS_OWN.get(help);
}
/**
 * What a form's boxes say, read the way ui.form reads them (pure: the tests read it without a page). raw: { [key]: the
 * box's text, or a tick box's true/false }; guess: { [key]: Estimate | null } (the guesses the boxes show now).
 * -> { values, meta: { guessed: Set<key>, guess: { [key]: Estimate } } }. A blank box that shows our guess reads null
 * and is in meta.guessed; a typed figure is the person's, even when it equals ours (it is never in meta.guessed).
 */
export function readValues(fields, raw = {}, guess = {}) {
  const values = {}, guessed = new Set(), shown = {};
  for (const fd of fields) {
    const r = raw[fd.key];
    if (fd.type === "checkbox") values[fd.key] = !!r;
    else if (fd.type === "money") { const n = readAmount(r); values[fd.key] = n === null ? null : Math.round(n * 100) / 100; }
    else if (fd.type === "number") values[fd.key] = readNumber(r);
    else if (fd.type === "percent") values[fd.key] = pctValue(String(r ?? ""));   // typed 7 -> stored 0.07 (2.555 -> 0.02555)
    else values[fd.key] = r ?? "";
    const g = GUESSABLE.has(fd.type) && usableGuess(guess?.[fd.key]) ? guess[fd.key] : null;
    if (!g) continue;
    shown[fd.key] = g;
    if (values[fd.key] === null && !String(r ?? "").trim()) guessed.add(fd.key);
  }
  return { values, meta: { guessed, guess: shown } };
}
const FORMS = new WeakMap();   // a ui.form -> { fields: { [key]: { fd, input, lab } }, guess: { [key]: Estimate } }
/**
 * Change the guess a box of a ui.form shows, once the form is drawn (a page whose guess follows another box: a debt's
 * payment follows the rate typed above it; an account's balance follows its type). est null: no guess (a required box is
 * required again). -> true when the form has that box.
 */
export function setGuess(f, key, est) {
  const rec = FORMS.get(f), x = rec?.fields[key];
  if (!x) return false;
  const g = GUESSABLE.has(x.fd.type) && usableGuess(est) ? est : null;
  const c = x.input;
  if (g) {
    rec.guess[key] = g;
    c.setAttribute("placeholder", guessText(g, x.fd.type));
    c.setAttribute("aria-label", guessLabel(x.fd.label, g, x.fd.type));
    c.dataset.guess = "";
    c.removeAttribute("required");
  } else {
    delete rec.guess[key];
    if (x.fd.placeholder) c.setAttribute("placeholder", x.fd.placeholder); else c.removeAttribute("placeholder");
    c.removeAttribute("aria-label");
    delete c.dataset.guess;
    if (x.fd.required) c.setAttribute("required", "");
  }
  const text = helpWith(x.fd, g) ?? "";
  let help = x.help;
  if (!help && text) { help = h("small", { class: "help" }); x.lab.append(help); x.help = help; }
  if (help) { if (g) fillGuessHelp(help, x.fd, g); else help.textContent = text; help.hidden = !text; }
  guessSay(x);
  return true;
}
export function select(options, value, attrs = {}) {
  return h("select", attrs, options.map((o) => {
    const opt = typeof o === "string" ? { value: o, label: o } : o;
    return h("option", { value: opt.value, selected: String(opt.value) === String(value) ? true : null }, opt.label ?? opt.value);
  }));
}

/** columns: [{ key, label, render?(row), align? }]  rows: objects */
export function table(columns, rows, opts = {}) {
  const thead = h("thead", {}, h("tr", {}, columns.map((c) => h("th", { class: c.align ? `align-${c.align}` : null }, c.label))));
  const tbody = h("tbody", {}, rows.map((r) => h("tr", { onClick: opts.onRow ? () => opts.onRow(r) : null, class: opts.onRow ? "clickable" : null },
    columns.map((c) => h("td", { class: c.align ? `align-${c.align}` : null }, c.render ? c.render(r) : (r[c.key] ?? ""))))));
  if (!rows.length) tbody.append(h("tr", {}, h("td", { colspan: columns.length, class: "muted" }, opts.empty ?? "Nothing here yet.")));
  return h("div", { class: "table-wrap" }, h("table", {}, thead, tbody));
}

// A whole-number box: whole: true, or a step of 1 or more (a coarser step is a hint, never a refusal: 11,200 miles at step 500)
const isWhole = (fd) => !!fd.whole || (fd.step !== undefined && fd.step !== null && fd.step !== "any" && Number(fd.step) >= 1 && Number.isInteger(Number(fd.step)));
/**
 * Build a form from an input schema (see docs/CONVENTIONS.md "Input schemas" and "Forms: asking, checking, answering").
 * fields: [{ key, label, type: "text"|"number"|"money"|"percent"|"date"|"select"|"checkbox"|"textarea"|"tel"|"email",
 *            options?, help?, required?, missing?, step?, whole?, min?, max? ("today" on a date; null on money: no ceiling),
 *            more?, guess?: Estimate | null, zeroOk? }]
 * guess (money, percent, number): our guess shows grey in the empty box (exactly what saving it blank counts), `required`
 * is ignored, the help starts "Our guess: ..." (zeroOk adds "Type 0 if you have none."), and the box is never folded.
 * Without a guess a percent box shows no grey text. setGuess(form, key, est) changes it once drawn.
 * more: true puts an optional box under one quiet line right above the buttons ("More details (optional)"), closed until
 * the person opens it, so a form opens short; it opens by itself when one of those boxes already holds something (a
 * saved record), when one of them is held back at Save, and when the person opened it before on this visit.
 * values: initial values (null for a box that shows our guess).  onSubmit(values, meta) is called with typed values and
 * meta = { guessed: Set<key> (blank boxes that showed our guess: their values are null), guess: { [key]: Estimate } };
 * return false to keep the form as typed. A page that ignores meta saves null for a blank box, as before.
 * opts: { submitLabel, onCancel, resetAfter, opener, moreLabel, moreOpen (true | false: the page decides), moreHeld (false: the
 *   optional boxes hold only the page's own defaults for a new item, so they do not open the fold; "Show every box in forms"
 *   and the person's own tap still do; c3 fix P4) }
 */
export function form(fields, values = {}, onSubmit, opts = {}) {
  const controls = {};
  // a handler that returns false keeps what was typed (it is asking a question first, "Did you mean a year?")
  let sentAt = -1e9;
  const f = h("form", { class: "form", onSubmit: (e) => {
    e.preventDefault();
    if (!DOC) { const r = readForm(fields, controls, guesses); const kept = onSubmit(r.values, r.meta) === false; if (opts.resetAfter && !kept) f.reset(); return; }
    if (performance.now() - sentAt < 800) return;       // Return (or a bounce) twice: the first one saved; the second adds nothing
    const seen = new Set(document.querySelectorAll(".notice.error")), marks = errSeq;
    const r = readForm(fields, controls, guesses);
    const kept = onSubmit(r.values, r.meta) === false;
    // a refusal the page drew anywhere is said right above the buttons (pageError); a box it marked in this try
    // (ui.fieldError, or its own reportValidity()) speaks for itself; with neither, the last try's red line and the
    // page's words from an earlier try go, the buttons kept still under the thumb
    const said = pageError(f, seen) || errSeq !== marks;
    if (!said && live(f)) steady(q(f, ":scope > .form-actions"), () => { clearFormError(f); for (const c of elementsOf(f)) if (ERR.get(c)?.page) clearError(c); });
    if (!kept && !said) {
      sentAt = performance.now();
      // a row's form under its row (ui.openUnder) that went through: the row is on screen for the redraw that follows
      // (the form goes with it), so a Save made far down a tall form leaves the person at the row, not below it
      const rowEl = UNDER.get(closestOf(f, ".rec-form") ?? f);
      if (rowEl && live(rowEl)) reveal(rowEl, { block: "nearest" });
    }
    if (opts.resetAfter && !kept && !said) HTMLFormElement.prototype.reset.call(f);
  } });
  const extra = [];   // the optional boxes (more: true), in the order given
  const guesses = {}, rec = { fields: {}, guess: guesses };
  for (const fd of fields) {
    let c, box = null;
    const v = values[fd.key];
    // our guess in an empty box: grey, never required, said under the box, read back in meta (C6)
    const g = GUESSABLE.has(fd.type) && usableGuess(fd.guess) ? fd.guess : null;
    if (g) guesses[fd.key] = g;
    const req = fd.required && !g;
    const ph = g ? guessText(g, fd.type) : fd.placeholder;
    const said = g ? guessLabel(fd.label, g, fd.type) : undefined;
    switch (fd.type) {
      case "select": c = select(fd.options ?? [], v ?? "", { name: fd.key, required: fd.required ? true : null }); break;
      case "checkbox": c = h("input", { type: "checkbox", name: fd.key, checked: v ? true : null, required: fd.required ? true : null }); break;
      case "textarea": c = h("textarea", { name: fd.key, rows: fd.rows ?? 3 }, v ?? ""); break;
      // a year typed as 0026 is held at the box (min 1900 unless the field says otherwise); max: "today" is today
      case "date": c = input({ type: "date", name: fd.key, value: v ?? "", required: fd.required ? true : null, min: fd.min ?? FLOOR_DATE, max: fd.max === "today" ? todayIso() : fd.max }); break;
      // a phone number or an email address: the phone's own keyboard for it
      case "tel": case "email": c = input({ type: fd.type, name: fd.key, value: v ?? "", required: fd.required ? true : null, placeholder: fd.placeholder,
        inputmode: fd.type, autocomplete: fd.type, autocapitalize: fd.type === "email" ? "off" : null, spellcheck: "false" }); break;
      case "money": ({ box, input: c } = moneyBox({ name: fd.key, value: v, required: req, min: fd.min, max: fd.max, placeholder: ph, label: said })); break;
      // percent fields store a fraction (0.219) and show a percentage (21.9), both ways; both are text boxes the kit reads.
      // A percent box with no guess shows no grey text (the "e.g. 7" example went in C6: grey means counted)
      case "number": case "percent":
        ({ box, input: c } = numberBox({ name: fd.key, value: v, required: req, min: fd.min, max: fd.max, whole: isWhole(fd), percent: fd.type === "percent", placeholder: ph, label: said })); break;
      default: c = input({ type: "text", name: fd.key, value: v ?? "", required: fd.required ? true : null, placeholder: fd.placeholder });
    }
    if (fd.missing) c.dataset.missing = fd.missing;   // the words for this box when it is empty at Save
    if (g) c.dataset.guess = "";                       // a box showing our guess (the first-view checks look for it)
    controls[fd.key] = c;
    const lab = field(fd.label, box ?? c, helpWith(fd, g));
    // a tick box sits on its words' row, the whole row the tap target (base.css .field-tick; uf f1, p2-form-kit-tick-and-heading)
    if (fd.type === "checkbox") lab.classList?.add("field-tick");
    // an example ("for example, rent") is for a box that opens empty: decided when the form is drawn, never while typing
    if (!g && isExample(fd.help) && fd.type !== "checkbox" && fd.type !== "select") exampleHint(c, lab, f);
    if (GUESSABLE.has(fd.type)) {
      const x = { fd, input: c, lab, help: lab.querySelector?.(".help") ?? null };
      rec.fields[fd.key] = x;
      // our guess's words under a box that opens empty only; the box's own figure keeps its own help (guessSay). Decided when
      // the form is drawn and at its reset, never per keystroke: a line that went at the first digit moved every box under it
      // up under the thumb (uf f1 review, P7)
      if (g && x.help) fillGuessHelp(x.help, fd, g);
      const say = () => guessSay(x);
      say();
      f.addEventListener?.("reset", () => setTimeout(say, 0));
    }
    // a box that must be filled in, or that shows our guess, is never folded away
    if (fd.more && !fd.required && !g) extra.push({ fd, lab }); else f.append(lab);
  }
  FORMS.set(f, rec);
  // less first: the optional boxes wait under one line just above the buttons (moreFold below)
  if (extra.length) f.append(moreFold(extra.map((x) => x.lab), { label: opts.moreLabel, submitLabel: opts.submitLabel, open: opts.moreOpen, held: opts.moreHeld ?? extra.some((x) => holdsSomething(x.fd, values[x.fd.key])) }));
  // A money box followed by a "how often" choice says what that comes to, live: "That's $864,000 a year ($72,000 a month)."
  // (a yearly salary typed under the default "Every month" was saved as $864,000 a year with a green "added")
  fields.forEach((fd, i) => {
    const next = fields[i + 1];
    if (fd.type !== "money" || next?.type !== "select" || !(next.options ?? []).some((o) => o?.value === "biweekly")) return;
    const line = h("small", { class: "help", "aria-live": "polite" });
    controls[next.key].closest("label")?.append(line);
    const say = () => {
      const n = moneyValue(controls[fd.key]), per = PERIODS[controls[next.key].value]?.perYear;
      line.textContent = n && per ? `That's ${moneySign}${amountText(Math.round(n * per))} a year (${moneySign}${amountText(Math.round(n * per / 12))} a month).` : n && controls[next.key].value === "once" ? "Once, not every month or year." : "";
    };
    controls[fd.key].addEventListener("input", say); controls[next.key].addEventListener("change", say); say();
    f.addEventListener("reset", () => setTimeout(say, 0));   // a reset clears the boxes without an input event: clear the line too
  });
  // Cancel goes back to the row or button that opened the form, when the kit knows it for sure (backTo)
  f.append(h("div", { class: "form-actions" }, h("button", { type: "submit" }, opts.submitLabel ?? "Save"), opts.onCancel ? button("Cancel", () => { opts.onCancel(); if (DOC) backTo(OPENER.get(f)); }, { class: "secondary" }) : null));
  if (DOC) {
    // Return in a box goes to the next box a person types in (a notes box too); only the last one saves. A choice or a
    // tick box keeps its value and is skipped: Return never opens a picker wheel, nor stops where it can do nothing.
    on(f, "keydown", (e) => {
      if (e.key !== "Enter" || e.isComposing || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || !isLine(e.target)) return;
      const next = nextControl(f, e.target);
      if (!next) return;            // the last box: the browser's own submit runs, and the checks with it
      e.preventDefault();
      next.focus();
    });
    // the keyboard's key says what Return does: "next", and "done" in the last box (again on focus: a box shown later)
    on(f, "focusin", (e) => { if (isLine(e.target)) e.target.enterKeyHint = nextControl(f, e.target) ? "next" : "done"; });
    const all = elementsOf(f).filter(typeable);
    all.forEach((c, i) => { if (isLine(c)) c.enterKeyHint = keyHint(i, all.length); });
    // what opened this form: only a form that was not on the page before the tap or key (a page that redraws itself on a
    // chip press builds its other forms again: they were not opened). Opened from the keyboard, the cursor goes in;
    // a touch opens no keyboard by itself. opts.opener names the opener when the page knows it better.
    const opener = opts.opener ? noteOf(opts.opener, act?.el === opts.opener && act.key, true) : act && !act.el.closest("form") ? act : null;
    if (opener) setTimeout(() => {
      if (!live(f)) return;
      if (!opener.given && (opener.forms.has(formId(f)) || opener.claimed)) return;
      opener.claimed = true;
      OPENER.set(f, opener);
      if (opener.key && !inside(f, document.activeElement)) controlsOf(f)[0]?.focus();
    }, 0);
  }
  return f;
}
/** A help line that is only an example of what to type ("for example, rent", "e.g. 712"): said under a box that opens empty. */
export const isExample = (help) => typeof help === "string" && /^\s*(for example|e\.g\.)/i.test(help);
function exampleHint(c, lab, f) {
  const help = lab.querySelector?.(".help");
  if (!help) return;
  // decided when the form is drawn and when it is emptied by its reset (after an Add), never per keystroke: hiding the line
  // at the first letter moved every box under it 23 px up under the thumb (uf f1 review, P7)
  const say = () => { help.hidden = String(c.value ?? "").trim() !== ""; };
  say();
  f.addEventListener?.("reset", () => setTimeout(say, 0));
}
/** The form's boxes as readValues reads them: { values, meta }. */
function readForm(fields, controls, guess = {}) {
  const raw = {};
  for (const fd of fields) { const c = controls[fd.key]; raw[fd.key] = fd.type === "checkbox" ? !!c.checked : c.value; }
  return readValues(fields, raw, guess);
}
/**
 * The line "More details (optional)" over a form's optional boxes: ui.form draws it for its `more: true` fields, and a page
 * that builds its own form (Social Security's, with its earnings-record box) calls it with its own labelled boxes, so there is
 * one markup and one memory. Open when the page says so (`open`: true | false), else when "Show every box in forms" is on,
 * when the person opened this form's line before on this visit, or when one of the boxes already holds something (`held`:
 * nothing saved is hidden). labels: the ui.field nodes. -> the <details class="fold form-more">.
 */
export function moreFold(labels, { label, submitLabel, open, held = false } = {}) {
  label = label ?? "More details (optional)";
  const memo = `${DOC ? String(location.hash).split("?")[0] : ""}|${label}|${submitLabel ?? "Save"}`;
  const isOpen = open ?? (moreAll || MORE_OPEN.has(memo) || held);
  const head = h("summary", {}, h("span", { class: "fold-title" }, label), h("span", { class: "fold-chev", "aria-hidden": "true" }, "\u203a"));
  const fold = h("details", { class: "fold form-more", open: isOpen ? true : null }, head, h("div", { class: "fold-body" }, labels));
  // the person's own choice is kept for this visit (a tap or a key on the line, not the kit opening it for a held box)
  head.addEventListener("click", (e) => { if (e.isTrusted) setTimeout(() => { if (fold.open) MORE_OPEN.add(memo); else MORE_OPEN.delete(memo); }, 0); });
  return fold;
}
const MORE_OPEN = new Set();   // forms whose "More details" line the person opened on this visit (page | line | button)
let moreAll = false;
/** For someone who wants every box on screen: every form's optional boxes open from the start (a page's own
 * `moreOpen` still decides for its form). The shell calls it from a device setting; off unless it does. */
export const setMoreOpen = (on) => { moreAll = !!on; };
const UNDER = new WeakMap();   // an openUnder holder -> the row it was opened under
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
export const confirm = (text) => window.confirm(text);

// ================================================================== the form kit's answers (wave 1)
// A real page: the view tests' stand-in document (qa/fixtures/fake-dom.mjs) has no document listeners and no layout, so
// the kit installs no listeners there; boxes are built and read the same way in both.
const DOC = typeof document !== "undefined" && typeof document.addEventListener === "function" && !!document.documentElement;
const squeeze = (t) => String(t ?? "").replace(/\s+/g, " ").trim();
// A form element is never asked for a property or a method by name: a box named "name", "target" or "contains" stands
// in for it (docs/CONVENTIONS.md). Everything the kit asks of a form goes through the prototypes.
const EP = DOC ? Element.prototype : null;
const live = (n) => (DOC ? Object.getOwnPropertyDescriptor(Node.prototype, "isConnected").get.call(n) : true);
const q = (n, sel) => (DOC ? EP.querySelector.call(n, sel) : n.querySelector(sel));
const qa = (n, sel) => [...(DOC ? EP.querySelectorAll.call(n, sel) : n.querySelectorAll(sel))];
const inside = (n, x) => !!x && DOC && Node.prototype.contains.call(n, x);
const closestOf = (n, sel) => (DOC && n instanceof Element ? EP.closest.call(n, sel) : null);
const elementsOf = (f) => [...Object.getOwnPropertyDescriptor(HTMLFormElement.prototype, "elements").get.call(f)];
const formOf = (c) => (c && typeof c === "object" && "form" in c ? c.form : null);   // a box's own form (a property of the box)
const quietForm = (f) => !!f && EP.hasAttribute.call(f, "novalidate");               // Get started, Goal seek, Social Security check themselves
const isLine = (c) => c?.tagName === "INPUT" && /^(text|number|email|tel|search|url|date)$/.test(c.type) && !c.disabled && !c.readOnly;
const isControl = (c) => (c?.tagName === "INPUT" && !/^(hidden|submit|button|reset|image|file)$/.test(c.type)) || c?.tagName === "SELECT" || c?.tagName === "TEXTAREA";
const shown = (c) => c.getClientRects().length > 0 && !c.closest("details:not([open]) > :not(summary)");
const controlsOf = (f) => elementsOf(f).filter((c) => isControl(c) && !c.disabled && shown(c));
const on = (n, type, fn, o) => EventTarget.prototype.addEventListener.call(n, type, fn, o);
// the boxes a person types in: Return walks them (a notes box too)
const typeable = (c) => isLine(c) || (c?.tagName === "TEXTAREA" && !c.disabled && !c.readOnly);
const nextControl = (f, c) => { const all = controlsOf(f).filter(typeable), i = all.indexOf(c); return i >= 0 ? all[i + 1] ?? null : null; };
const topbarBottom = () => document.getElementById("topbar")?.getBoundingClientRect().bottom ?? 0;
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const recordOf = (el) => {
  const v = el.validity ?? {};
  return { tag: el.tagName, type: el.type, kind: el.dataset?.kind, missing: el.dataset?.missing, title: el.title, min: el.min, max: el.max, step: el.step, value: el.value,
    maxLength: el.maxLength, minLength: el.minLength, today: todayIso(), message: el.validationMessage,
    valid: v.valid, customError: v.customError, valueMissing: v.valueMissing, badInput: v.badInput, typeMismatch: v.typeMismatch, rangeUnderflow: v.rangeUnderflow,
    rangeOverflow: v.rangeOverflow, stepMismatch: v.stepMismatch, tooLong: v.tooLong, tooShort: v.tooShort, patternMismatch: v.patternMismatch };
};
/** The words for a box the browser holds back (for tools and tests that hold a real element). */
export const wordsFor = (el) => validityWords(recordOf(el));
// A box holding something that cannot be used (an empty box is not: it waits for Save). A box in no form whose only
// trouble is a coarse step (Capital gains' "Gain" at step 1000 holding 1,250) is fine: no Save checks it, the page uses it.
const stepOnly = (v) => v.stepMismatch && !v.badInput && !v.customError && !v.rangeUnderflow && !v.rangeOverflow && !v.typeMismatch && !v.patternMismatch && !v.tooLong && !v.tooShort;
const unusable = (el) => !!el.willValidate && !!el.validity && !el.validity.valid && !el.validity.valueMissing && !(!formOf(el) && stepOnly(el.validity));
/** Keep `anchor` still on the screen while `change()` adds or removes something above it (Safari has no scroll anchoring). */
function steady(anchor, change) {
  const top = anchor && DOC && live(anchor) ? anchor.getBoundingClientRect().top : null;
  change();
  if (top === null || !live(anchor)) return;
  const d = anchor.getBoundingClientRect().top - top;
  if (Math.abs(d) >= 1) window.scrollTo(0, window.scrollY + d);
}
let errSeq = 0, errId = 0;   // errSeq: how many times words were drawn at a box (a submit reads it: did this try mark a box?)
const ERR = new WeakMap();
/** Draw `text` right under the box (above its help line) and mark the box; "" takes it away. `aloud`: the words are
 * drawn while the person is somewhere else (they left the box), so a screen reader is told (role="alert"); words drawn
 * at the box that has the cursor are read with it as its description. */
function showError(el, text, page = false, aloud = false) {
  if (!text) return clearError(el);
  errSeq++;
  let e = ERR.get(el);
  if (!e?.msg.isConnected) {
    const msg = h("small", { class: "help field-error", id: `field-error-${++errId}`, "data-kit": "" });
    const fieldEl = el.closest(".field, label"), box = el.closest(".money-in, .unit-in") ?? el;
    if (fieldEl && fieldEl.contains(box)) box.after(msg); else el.after(msg);
    e = { msg, page }; ERR.set(el, e);
  }
  if (aloud) e.msg.setAttribute("role", "alert"); else e.msg.removeAttribute("role");
  e.msg.textContent = text; e.page = page;
  el.setAttribute("aria-invalid", "true");
  const ids = new Set(squeeze(el.getAttribute("aria-describedby")).split(" ").filter(Boolean)); ids.add(e.msg.id);
  el.setAttribute("aria-describedby", [...ids].join(" "));
}
function clearError(el) {
  const e = ERR.get(el);
  if (!e) return;
  const ids = squeeze(el.getAttribute("aria-describedby")).split(" ").filter((x) => x && x !== e.msg.id);
  if (ids.length) el.setAttribute("aria-describedby", ids.join(" ")); else el.removeAttribute("aria-describedby");
  el.removeAttribute("aria-invalid");
  e.msg.remove(); ERR.delete(el);
  const f = formOf(el);
  if (f) countLine(f, true);
}
/** The stretch from the top of `a` to the bottom of `b` (a message and the buttons under it), for reveal(). */
export const spanOf = (a, b) => ({ get isConnected() { return live(a) && live(b); }, getBoundingClientRect: () => { const r = a.getBoundingClientRect(), s = b.getBoundingClientRect(); return { top: Math.min(r.top, s.top), bottom: Math.max(r.bottom, s.bottom), height: Math.max(r.bottom, s.bottom) - Math.min(r.top, s.top), width: r.width }; } });
/**
 * Bring `el` into view, only when it is not wholly on screen already (no jump for something you can see). The screen is
 * what the person sees: under the top bar and above the keyboard. block "start": its top just under the top bar (an
 * answer, a box with its label); "center": mid-screen (a row); "nearest": the least scroll. Instant. Called while a page
 * draws, it waits until the element is on the page (up to about half a second). Right before it scrolls it tells the
 * shell (window event "planner:reveal"), which then stops holding the place it kept.
 */
export function reveal(el, { block = "start", margin = 8 } = {}) {
  if (!DOC || !el) return false;
  if (!el.isConnected) { let n = 0; const later = () => { if (el.isConnected) reveal(el, { block, margin }); else if (++n < 30) requestAnimationFrame(later); }; requestAnimationFrame(later); return false; }
  const vv = window.visualViewport;
  const vTop = vv ? vv.offsetTop : 0, vH = vv ? vv.height : window.innerHeight;
  const top = Math.max(topbarBottom(), vTop) + margin, bottom = vTop + vH - margin, r = el.getBoundingClientRect();
  if (r.height === 0 && r.width === 0) return false;
  if (r.top >= top && r.bottom <= bottom) return false;
  const room = bottom - top;
  const y = block === "center" && r.height < room ? window.scrollY + r.top - top - (room - r.height) / 2
    : block === "nearest" && r.height < room && r.bottom > bottom ? window.scrollY + r.bottom - bottom
    : window.scrollY + r.top - top;
  window.dispatchEvent(new CustomEvent("planner:reveal"));
  window.scrollTo(0, Math.max(0, Math.round(y)));
  return true;
}
/** The box at fault: its label and box on screen, the cursor in it (a fold it sits in opens: a hidden box cannot be fixed). */
function bringTo(el) {
  for (let d = el.closest("details:not([open])"); d; d = d.parentElement?.closest("details:not([open])")) d.open = true;
  const box = el.closest(".field") ?? el.closest("label") ?? el;
  // the form's title comes along when it fits on the screen with the box: at 320 px "Add an account" was left cut through its
  // letters under the top bar, the box just below it (the print and phone review a2-P7)
  const head = formHead(el);
  const room = (window.visualViewport?.height ?? window.innerHeight) - topbarBottom() - 16;
  const fits = head && head.getBoundingClientRect().top <= box.getBoundingClientRect().top && box.getBoundingClientRect().bottom - head.getBoundingClientRect().top <= room;
  reveal(fits ? spanOf(head, box) : box);
  try { el.focus({ preventScroll: true }); } catch { el.focus(); }
}
/** The title of the form a box is in: its own first heading, else the nearest heading or summary before it inside its
 * card or fold ("Add an account" over Net worth's form). Null when there is none. */
export function formHead(el) {
  const f = el.closest("form");
  if (!f) return null;
  const own = [...f.children].find((c) => c.matches("h2, h3, legend"));
  if (own) return own;
  for (let n = f; n && n.id !== "content"; n = n.parentElement) {
    if (n !== f && n.matches(".card, details")) break;
    for (let p = n.previousElementSibling; p; p = p.previousElementSibling) if (p.matches("h2, h3, summary")) return p;
  }
  return null;
}
// ---- what opened a form (a button, a row), for a keyboard open and for Cancel
let act = null;                     // the control just activated inside the page, for the rest of that task
const OPENER = new WeakMap();       // a form -> the note of what opened it
const formId = (f) => { const first = controlsOf(f)[0]; return `${squeeze(q(f, "[type=submit]")?.textContent)}|${squeeze(((b) => (b ? q(b, "summary, h1, h2, h3") : null))(closestOf(f, "details, section, .card:not(form), li"))?.textContent).slice(0, 60)}|${first ? labelOf(first) : ""}`; };
const formIds = () => new Set(qa(document.getElementById("content") ?? document.body, "form.form").map(formId));
const rowOf = (el) => el.closest("li, tr");
function rowNote(el) {
  const r = rowOf(el);
  if (!r?.parentElement || r.closest("form")) return null;
  const sibs = [...r.parentElement.children].filter((x) => x.tagName === r.tagName);
  if (sibs.length > 300) return null;   // a long ledger: reading every row on each tap costs more than it gives
  return { tag: r.tagName, keys: sibs.map((x) => keyText(x.textContent)), index: sibs.indexOf(r) };
}
const noteOf = (el, key, given = false) => ({ el, key: !!key, given, text: squeeze(el.textContent), dataKey: el.closest("[data-key]")?.dataset.key ?? null, row: rowNote(el), forms: given ? new Set() : formIds() });
/** The control that opened a form, drawn again: the same node; else the one with the same words in the one row with the
 * same data-key; else the row at the same place in a list that reads the same row for row. Never a guess. */
function findOpener(o) {
  if (!o) return null;
  if (o.el.isConnected) return o.el;
  const page = document.getElementById("content") ?? document.body;
  const within = (r) => { const hits = [...r.querySelectorAll(o.el.tagName)].filter((e) => squeeze(e.textContent) === o.text); return hits.length === 1 ? hits[0] : r.matches?.(o.el.tagName) && squeeze(r.textContent) === o.text ? r : null; };
  if (o.dataKey) { const rows = [...page.querySelectorAll(`[data-key="${CSS.escape(o.dataKey)}"]`)]; return rows.length === 1 ? within(rows[0]) ?? rows[0] : null; }
  if (!o.row) return null;
  const lists = new Map();
  for (const r of page.querySelectorAll(o.row.tag)) if (r.parentElement && !r.closest("form")) { const l = lists.get(r.parentElement) ?? []; l.push(r); lists.set(r.parentElement, l); }
  const hits = [...lists.values()].map((rows) => ({ rows, i: sameRowIndex(o.row.keys, rows.map((x) => keyText(x.textContent)), o.row.index) })).filter((x) => x.i >= 0);
  if (hits.length !== 1) return null;
  const r = hits[0].rows[hits[0].i];
  return within(r) ?? r;
}
/** Cancel: back to the row or button that opened the form, mid-screen if it was off it, with the focus on it. */
function backTo(o) {
  const el = findOpener(o);
  if (!el) return;
  reveal(el.closest("li, tr, [data-key]") ?? el, { block: "center" });
  const target = el.matches("button, a[href], summary, input, select, textarea, [tabindex]") ? el : el.querySelector("button, a[href]");
  try { target?.focus({ preventScroll: true }); } catch { }
}
/**
 * A row's edit form, right under the row: `const close = ui.openUnder(rowEl, (holder) => holder.append(editForm))`, called
 * from the tap's handler (not while the page draws). The holder is the form's own (an <li>, a table row, or a <div>), so
 * a half-typed add form elsewhere is left alone. The row and the form's first box are brought on screen together when
 * they are not (the least scroll); opened from the keyboard, the cursor goes in the first box. close() takes the holder
 * away and puts the focus back on what opened it.
 */
export function openUnder(rowEl, build) {
  if (!rowEl?.parentElement) return () => { };
  const opener = act?.el && rowEl.contains(act.el) ? act.el : rowEl;
  const keyOpen = !!act?.key;
  const holder = rowEl.tagName === "LI" ? h("li", { class: "rec-form" }) : rowEl.tagName === "TR" ? h("tr", { class: "rec-form" }) : h("div", { class: "rec-form" });
  const inner = rowEl.tagName === "TR" ? h("td", { colspan: rowEl.children.length }) : holder;
  if (inner !== holder) holder.append(inner);
  rowEl.after(holder);
  UNDER.set(holder, rowEl);
  build(inner);
  if (DOC) {
    const form = holder.querySelector("form");
    const first = form ? controlsOf(form)[0] : holder.querySelector("input, select, textarea");
    const fieldEl = first?.closest(".field") ?? first;
    reveal(fieldEl ? spanOf(rowEl, fieldEl) : spanOf(rowEl, holder), { block: "nearest" });
    if (keyOpen && first) try { first.focus({ preventScroll: true }); } catch { }
  }
  return () => {
    holder.remove();
    if (DOC && opener.isConnected) { const t = opener.matches("button, a[href], [tabindex]") ? opener : opener.querySelector("button, a[href]"); try { t?.focus({ preventScroll: true }); } catch { } }
  };
}
// a red notice is read out once per visit to a page (a page that draws the same red line on every redraw is not read again)
const readOut = new Set();
const firstTime = (text) => { const k = `${String(location.hash).split("?")[0]}|${squeeze(text)}`; if (readOut.has(k)) return false; readOut.add(k); return true; };
/**
 * A change one tap can take back: `const undo = ui.undoable(ctx.store, (d) => { ... })` makes the change (one
 * store.update) and returns undo(), or null when the tap changed nothing. undo() puts back exactly what that change did
 * and nothing changed since (another device, another tab), in one store.update, and returns { done, kept }. It works
 * once, and only while the same page is open. Draw it with ui.notice("ok", words, { undo, undone }) where the tapped
 * control was. Only the list of changes is kept, worked out inside the update (so neither another tab's save nor the
 * guesses' refresh is in it).
 */
export function undoable(store, mutate) {
  let changes = [];
  store.update((d) => { const before = store.get(); mutate(d); changes = changesOf(before, d); });
  if (!changes.length) return null;
  const page = DOC ? String(location.hash).split("?")[0] : null;
  let used = false;
  return () => {
    if (used || (DOC && String(location.hash).split("?")[0] !== page)) return { done: 0, kept: 0 };
    used = true;
    let r = { done: 0, kept: 0 };
    store.update((d) => { r = takeBack(d, changes); });
    return r;
  };
}
/**
 * Take one thing out of the plan at once, with an Undo (owner's review 2026-11-26: no browser pop-up for a removal).
 * `pending = ui.removeWithUndo(ctx.store, (d) => { d.goals = d.goals.filter((g) => g.id !== id); }, "Replace Bo's car")`
 * makes the change (ui.undoable: one store.update) and returns null when the tap changed nothing, else
 * { name, text: "Replace Bo's car removed.", back: "Replace Bo's car is back.", undo, at, opts(set), notice(set) }. On the next
 * render draw `pending.notice((t, at) => { pending = ... })` where the row stood (`at`, the page's own note of the place, e.g.
 * { list: "lots", index: 2 }; ui.atRow puts a line there): the green line with one outlined Undo; after the Undo `set` gets the
 * words for the line after ("... is back.", or ui.undoneWords' when part was changed since) and the same `at`, and that line
 * brings itself into view when it is drawn, so the row that came back is on screen. `opts(set)` is the same as notice
 * options, for a page that draws its own line. { text, back } are the page's own words when "X removed." does not say it
 * ("Deleted Green Cart Grocery, $129.12."). A second removal on the same page and store while the first one's Undo is still
 * unused takes it along (e1-P2): "Pat Example and Kim Sample removed." and one Undo puts both back (newest first), until the
 * person leaves the page.
 */
let lastGone = null;
const andList = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
// a sentence starts with a capital only where the kit's own word starts it ("the check of ..."); a name stays as typed ("visa-nov.csv")
const upFirst = (t) => (/^(the|those|that|this) /.test(t ?? "") ? t[0].toUpperCase() + t.slice(1) : t);
export function removeWithUndo(store, mutate, name, { text, back, at } = {}) {
  const one = undoable(store, mutate);
  if (!one) return null;
  const page = DOC ? String(location.hash).split("?")[0] : null;
  const prev = lastGone && lastGone.store === store && lastGone.page === page && !lastGone.said.used ? lastGone.said : null;
  const own = text ?? `${name} removed.`;
  const said = { name, names: [...(prev?.names ?? []), name], plain: (prev ? prev.plain : true) && text === undefined, at, used: false };
  said.text = !prev ? own : said.plain ? `${upFirst(andList(said.names))} removed.` : `${own} Undo also puts back ${andList(prev.names)}.`;
  said.back = !prev ? back ?? `${name} is back.` : `${upFirst(andList(said.names))} are back.`;
  said.undo = () => {
    if (said.used) return { done: 0, kept: 0 };
    const r = one();
    if (!r.done && !r.kept) return r;   // another page: nothing done, the earlier one stays as it is
    said.used = true;
    if (!prev) return r;
    const q = prev.undo();
    return { done: r.done + q.done, kept: r.kept + q.kept };
  };
  said.opts = (set) => ({ undo: said.undo, undone: (r) => { const w = undoneWords(r, said.back); justBack = w; set?.(w, said.at); } });
  said.notice = (set) => notice("ok", said.text, said.opts(set));
  lastGone = { store, page, said };
  return said;
}
/** Put a page's line where a row stood: the list's rows (in order) with `line` in its own <li class="row-line"> at `index`. */
export const atRow = (items, line, index) => {
  if (!line) return items;
  const k = Math.max(0, Math.min(Number.isFinite(index) ? index : 0, items.length));
  return [...items.slice(0, k), h("li", { class: "row-line" }, line), ...items.slice(k)];
};
/** The words after an Undo: the page's own ("Back to $7,000 a month, as before."), plus one plain line when part was kept. */
export const undoneWords = (r, words) => (r?.kept && r.done ? `${words} What you changed after that was left as it is.` : r?.kept ? "Nothing to put back: it was changed again after that." : words);
/** A page's own "no" about one box: the same words at the box as the kit's. `return ui.fieldError(box, "...")` keeps the form. */
export function fieldError(control, text) { if (control && DOC) { showError(control, text, true); bringTo(control); } return false; }
function clearFormError(f) { for (const n of qa(f, ":scope > .form-error")) n.remove(); }
const labelOf = (c) => squeeze(c.closest(".field")?.querySelector(".field-label")?.textContent ?? c.getAttribute("aria-label") ?? c.name);
let lastDown = null;   // where the last finger (or mouse) went down: a refusal after a tap on Save keeps Save under the thumb
/** One red line right above the form's buttons (where the thumb is). What stays still: the buttons after a tap on them
 * (a page's refusal), else the box being typed in (Return, or the box the kit just put the cursor in), else the buttons.
 * A second line replaces the first in place. */
function formError(f, content, cls = "", { keepBox = false } = {}) {
  const actions = q(f, ":scope > .form-actions"), a = document.activeElement;
  const tapped = !keepBox && actions && lastDown && performance.now() - lastDown.t < 1500 && inside(actions, lastDown.el);
  const anchor = !tapped && inside(f, a) && isControl(a) ? a : actions;
  let n = null;
  steady(anchor, () => {
    clearFormError(f);
    n = h("div", { class: `notice error form-error${cls}`, role: "alert", "data-kit": "" }, content);
    if (actions) actions.before(n); else EP.append.call(f, n);
  });
  return n;
}
/** More than one box held back: say how many, and which, above the buttons; counted again as each is put right. */
function countLine(f, recount = false) {
  if (!DOC || !EP.matches.call(f, ".form") || !q(f, ":scope > .form-actions")) return;
  const line = q(f, ":scope > .form-error.kit-count");
  if (recount && !line) return;
  const text = summaryWords(elementsOf(f).filter((c) => c.willValidate && c.validity && !c.validity.valid).map(labelOf));
  if (!text) { if (line) steady(q(f, ":scope > .form-actions"), () => line.remove()); return; }
  if (line) line.textContent = text; else formError(f, text, " kit-count", { keepBox: true });
}
/** A page's handler put a red notice somewhere (often the top of the page or form, out of sight): say it above the buttons
 * instead, once (its own copy goes: some remove themselves after 6 s; ours stays until the next try). */
function pageError(f, seen) {
  const fresh = [...document.querySelectorAll(".notice.error")].filter((n) => !seen.has(n) && !n.classList.contains("form-error"));
  if (!fresh.length) return false;
  if (!live(f)) return true;
  const words = [...fresh[0].childNodes];   // the page's own words and any link in them, moved (not copied)
  for (const n of fresh) { n.dataset.moved = "kit"; n.remove(); }
  const n = formError(f, words);
  const actions = q(f, ":scope > .form-actions");
  reveal(actions ? spanOf(n, actions) : n, { block: "nearest" });
  return true;
}

if (DOC && !document.documentElement.dataset.formsKit) {
  document.documentElement.dataset.formsKit = "1";   // a second copy of this module (a framed copy, a cache-busted import) installs nothing
  addEventListener("hashchange", () => { readOut.clear(); if (lastGone && lastGone.page !== String(location.hash).split("?")[0]) lastGone = null; });   // leaving a page ends its run of removals
  // checkValidity() stays the browser's silent check; only a report (reportValidity, a held submit) speaks
  let quiet = 0;
  for (const C of [globalThis.HTMLInputElement, globalThis.HTMLSelectElement, globalThis.HTMLTextAreaElement, globalThis.HTMLFormElement]) {
    const own = C?.prototype?.checkValidity;
    if (typeof own !== "function") continue;
    C.prototype.checkValidity = function () { quiet++; try { return own.call(this); } finally { quiet--; } };
  }
  // a finger (or mouse) is down: nothing may move under it until its click has landed
  let down = false, downTimer = null;
  const held = new Set();
  const flush = () => {
    clearTimeout(downTimer); down = false;
    const focused = document.activeElement;
    for (const el of held) if (el.isConnected && el.validity && !el.validity.valid && document.activeElement !== el) steady(focused, () => showError(el, wordsFor(el), false, true));
    held.clear();
  };
  document.addEventListener("pointerdown", (e) => { down = true; clearTimeout(downTimer); lastDown = { el: e.target, t: performance.now() }; }, true);
  // Enter or Space being handled: a row's own keydown that clicks the row (`e.currentTarget.click()`) is a key open too
  // (forms1 K4: rows opened from the keyboard got no cursor in their form)
  let keying = false;
  document.addEventListener("keydown", (e) => { if (!e.isTrusted || (e.key !== "Enter" && e.key !== " ")) return; keying = true; setTimeout(() => { keying = false; }, 0); }, true);
  document.addEventListener("pointerup", () => { clearTimeout(downTimer); downTimer = setTimeout(flush, 400); }, true);
  document.addEventListener("pointercancel", () => { clearTimeout(downTimer); downTimer = setTimeout(flush, 0); }, true);
  document.addEventListener("click", (e) => {
    // a submit (a tap on Save, or Return, which clicks the form's default button): the kit's own words go back into its
    // boxes first, in case a page's input listener cleared them, so the check sees them; number boxes hold plain numbers
    const sub = closestOf(e.target, "button, input[type=submit]");
    const sf = sub?.type === "submit" ? formOf(sub) : null;
    if (sf) readyBoxes(elementsOf(sf));
    // what was activated inside the page, for this task only (a keyboard click only when a person pressed a key: a page
    // that calls el.click() must not raise the keyboard, unless it does so from that key's own handler)
    const el = closestOf(e.target, "button, a, summary, [role=button], li, tr, [data-key]");
    if (el && el.closest("#content")) {
      act = noteOf(el, (e.isTrusted && e.detail === 0) || (!e.isTrusted && keying));
      setTimeout(() => { if (act?.el === el) act = null; }, 0);
    }
    down = false; clearTimeout(downTimer);
    if (held.size) setTimeout(flush, 0);
  }, true);
  // the browser holds a box back (a submit, Return, reportValidity()): our words at the box instead of its bubble
  let pass = null;
  document.addEventListener("invalid", (e) => {
    if (quiet) return;
    const el = e.target;
    if (!isControl(el) || quietForm(formOf(el))) return;
    e.preventDefault();
    if (down) { held.add(el); return; }   // a box left by a tap: words once the tap has landed; the cursor goes where the tap put it
    showError(el, wordsFor(el));
    if (pass) return;
    pass = el; setTimeout(() => { pass = null; }, 0);
    const f = formOf(el);
    if (f) steady(q(f, ":scope > .form-actions"), () => clearFormError(f));
    bringTo(el);
    if (f) setTimeout(() => countLine(f), 0);   // after the pass: every box of it has its words
  }, true);
  // the words go as soon as the box is right (a page's own words go at the next change)
  // (this runs before the box's own listeners: a box the kit reads has its words worked out here first)
  // (still wrong, in another way: the words under it follow, "Use a number from 0% to 100%." -> "Type a number, like 3.5 for 3.5%.";
  // emptied on the way to retyping it: the old words stay, an empty box says nothing new until Save)
  const settle = (e) => {
    const el = e.target, er = ERR.get(el);
    if (!er) return;
    if (SPEC.has(el)) assertWords(el);
    if (er.page || el.validity?.valid) return clearError(el);
    const now = el.validity?.valueMissing ? "" : wordsFor(el);
    if (now && now !== er.msg.textContent) er.msg.textContent = now;
  };
  document.addEventListener("input", settle, true);
  document.addEventListener("change", settle, true);
  // leaving a box with something in it that cannot be used: say so (empty boxes wait for Save); if a tap left it, once
  // that tap has landed, and the box the person is in now stays where it is
  document.addEventListener("focusout", (e) => {
    const el = e.target;
    if (!isControl(el) || quietForm(formOf(el)) || !unusable(el)) return;
    if (down) { held.add(el); return; }
    setTimeout(() => { if (el.isConnected && document.activeElement !== el && !el.validity.valid) steady(document.activeElement, () => showError(el, wordsFor(el), false, true)); }, 0);
  }, true);
  // back in a box whose words were said aloud: from here they are read with the box, not again at every key
  document.addEventListener("focusin", (e) => { ERR.get(e.target)?.msg.removeAttribute("role"); }, true);
  // Return in a what-if box that is in no form: a box holding something that cannot be used says why (the same test as
  // leaving it); otherwise the next box of the same card, or, with none, the keyboard goes down (the page's change runs).
  // A page's own Enter (Ask's send, a search) runs first and is left alone.
  const blockOf = (el) => el.closest(".form, .card, fieldset") ?? null;
  const nextIn = (el) => { const b = blockOf(el); if (!b) return null; const all = [...b.querySelectorAll("input, textarea")].filter((c) => typeable(c) && !formOf(c) && c.type !== "search" && shown(c)); const i = all.indexOf(el); return i >= 0 ? all[i + 1] ?? null : null; };
  document.addEventListener("keydown", (e) => {
    const el = e.target;
    if (e.key !== "Enter" || e.defaultPrevented || e.isComposing || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || !isLine(el) || formOf(el) || el.type === "search" || !el.closest("#content")) return;
    e.preventDefault();
    if (unusable(el)) { el.reportValidity(); return; }
    const next = nextIn(el);
    if (next) next.focus(); else el.blur();
  });
  document.addEventListener("focusin", (e) => { const el = e.target; if (isLine(el) && !formOf(el) && el.type !== "search" && el.closest?.("#content")) el.enterKeyHint = nextIn(el) ? "next" : "done"; }, true);
}
