// modules/overview/guesses/view.js -- DOM only. "Our guesses for you": the figures the plan filled in where a box was
// left empty, the ones that change your answers most first. Each row: what it is, our figure, one "Our guess:" line, a
// box to type the real figure (grey with ours) and "That's about right". Folded below: the ones that matter less, the
// market assumptions, and, last, where the figures come from. The plan changes only through ctx.store.update, with
// core/estimate's saveField (a typed figure is the person's: the guess on it is dropped) and confirmGuess.
import { compute, useNewGuesses, keepOldGuesses, lookedOver, sameLoan, twoLoans, useFillGuesses, fillLater, addSpendGuesses, spendIsComplete, fillOffers, fillEffect, escrowBefore, escrowKept, typeWhere } from "./compute.js";
import { mergeEstimators, saveField, confirmGuess } from "../../../core/estimate/index.js";
import { rankGuesses, rankWords, figuresKey } from "./rank.js";
import { part } from "../../../core/ui/more.js";
import { taxFromPay } from "../plan/words.js";

const STYLE = `
.gs-root input::placeholder { color: var(--muted); opacity: 1; }
.gs-root .gs-why { color: var(--text-2); font-size: var(--fs-sm); margin-top: 4px; line-height: 1.4; }
.gs-root .gs-note { color: var(--muted); font-size: var(--fs-sm); margin-top: 4px; }
.gs-root .gs-form { display: flex; gap: 8px; align-items: flex-start; margin-top: 10px; }
.gs-root .gs-form .money-in { flex: 1 1 auto; min-width: 0; }
.gs-root .gs-form button { flex: none; }
.gs-root .gs-foot { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-top: 8px; }
.gs-root .gs-err:empty { display: none; }
.gs-root .gs-src li { display: block; }
.gs-root .gs-src .rec-sub { margin-top: 2px; }
.gs-root .gs-src .btn { margin-top: 6px; }
.gs-root .gs-group { font-weight: 600; margin: 14px 0 2px; color: var(--text-2); font-size: var(--fs-sm); }
`;
let pending = null;   // the green or red line the last save leaves, shown on the next render (the shell re-renders after store.update)
// the measured ranking (spec 11.2, C8; rank.js): worked out when the plan's figures change, kept while they do not (a tap on
// "That's about right" changes only which figures are ours: nothing is worked out again for the others). The Dashboard reads it
// too (rankedFor) and falls back to the static weight until it is here.
let ranking = null;
/** This page's last ranking while it still holds for the plan's figures, else null (the Dashboard's "Make our guesses yours"). */
export const rankedFor = (plan, today) => (ranking?.key && ranking.key === figuresKey(plan, today) ? ranking.ranks : null);
let visit = { route: null, done: new Map(), hadBig: null, ord: new Map(), upH: 0, upGone: 0 };
// a settled row or card keeps its old height while the person is still going down the list. Once the page has been still for
// STILL_MS (any tap, scroll, key or wheel restarts the wait) it lets go on the person's next own scroll, never on the timer, so
// nothing moves under a thumb on its way to the next row or resting on the screen (review 2026-11-11 round 6, N20 at 390: the
// timed release dropped "Open Will the money last? ›" under the Insurance tap) (review 2026-11-11 N8: kept lines held 200 px around one line of text; N16: let go on a 0.7 s timer, the next row
// jumped 124 px mid-tap and the tap opened "Matters less"). A row settled before the last letting go is drawn at its own height.
const STILL_MS = 2000;
const held = new Set();
let releasedAt = 0, stillTimer = null, listening = false, lastTapY = 0, waitScroll = false;
// the row just kept or saved, and where it sat on screen: after the re-render (which may add the "Kept" notice above it) the
// page scrolls so its line is in the same place and the next row is where the thumb left it (attack on N16: +146 px)
let anchorRow = null;
// after letting go, the page keeps a blank foot so the scroll that held a control still was not clamped. Each later scroll
// shrinks it by the distance scrolled, down to the page's own height, never below what keeps the screen's bottom on the page
// (so a downward scroll is never pulled back), and without measuring the page with the foot removed (review round 7 N22: that
// forced a shorter layout on every scroll, the page snapped back and "Continue your plan" stayed hidden under the blank)
let footRoot = null, footH = 0, footNat = 0, footY = 0, footTop = 0, footBelow = 0;
function trimFoot() {
  const r = footRoot;
  if (!r?.isConnected) { footRoot = null; return; }
  const y = window.scrollY, keep = y + innerHeight - footTop - footBelow;
  footH = Math.max(footNat, keep, footH - Math.abs(y - footY));
  footY = y;
  if (footH <= footNat + 1) { r.style.minHeight = ""; footRoot = null; return; }
  r.style.minHeight = `${footH}px`;
}
function release() {
  stillTimer = null;
  const live = [...held].filter((el) => el.isConnected);
  if (!live.length) { held.clear(); releasedAt = Date.now(); return; }
  // the control the thumb may be aiming at: the first button or box on screen outside a held row. Letting go must not move it
  // (attack on N16: at 2 s the next button jumped 457 px under a thumb still aiming, and the tap pressed "These look fine")
  const root = live[0].closest(".gs-root");
  const inHeld = (el) => live.some((h) => h.contains(el));
  // going down the list, the next one is at or below the last tap: the first control there, else the first on screen
  const free = root ? [...root.querySelectorAll("button, input, summary, a")].filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.height > 0 && !inHeld(el); }) : [];
  // let go by the person's own scroll: hold still what is under the thumb (attack on N20: a wheel notch anchored on a control
  // above it and scrolled 580 px)
  const underThumb = () => { try { const e = document.elementFromPoint(innerWidth / 2, Math.min(Math.max(lastTapY, 1), innerHeight - 1)); return e && root?.contains(e) ? e : null; } catch { return null; } };
  const anchor = free.find((el) => el.getBoundingClientRect().top >= lastTapY) ?? underThumb() ?? free[0] ?? null;
  waitScroll = false; held.clear(); releasedAt = Date.now();
  const before = anchor?.getBoundingClientRect().top ?? 0, rootH = root?.getBoundingClientRect().height ?? 0;
  for (const el of live) el.style.minHeight = "";
  if (!anchor || !root) return;
  const moved = before - anchor.getBoundingClientRect().top;   // how far it rose: the height let go above it
  // the page keeps its length below the control (a blank foot until the next render), so the scroll is never clamped
  if (moved > 0) {
    const nat = root.getBoundingClientRect().height;   // the page's own height, read once here (the layout is already new)
    footRoot = root; footNat = nat; footH = Math.max(nat, rootH - moved); root.style.minHeight = `${footH}px`;
    footTop = root.getBoundingClientRect().top + window.scrollY;
    footBelow = Math.max(0, document.documentElement.scrollHeight - (footTop + footH));   // what the shell draws under the page
    window.scrollBy(0, -moved); footY = window.scrollY;
  }
}
function rearm(e) {
  // a tap or a key clears the wait (the page's own scroll after a keep must not let go); the touch that starts a swipe does
  // not, so the swipe's own scroll lets go at once (attack on N20: touchstart cleared it, and the page jumped 2.5 s later)
  if (e?.type === "keydown" || e?.type === "click") waitScroll = false;
  if (e && (e.type === "pointerdown" || e.type === "touchstart")) lastTapY = e.clientY ?? e.touches?.[0]?.clientY ?? lastTapY;
  if (footRoot && e?.type === "scroll") trimFoot();
  if (!held.size) return;
  // waiting for the person's scroll (N20): the page is moving under their own swipe, let go now (a tap first clears the wait,
  // so the page's own scroll after a keep never lets go)
  if (waitScroll && e && (e.type === "scroll" || e.type === "wheel")) { try { clearTimeout(stillTimer); } catch { /* none */ } release(); return; }
  // still for STILL_MS: from then on the person's own scroll lets go; the timer itself never moves anything (round 6, N20)
  const wait = () => { stillTimer = null; if (held.size) waitScroll = true; };
  try { clearTimeout(stillTimer); stillTimer = setTimeout(wait, STILL_MS); } catch { wait(); }
}
// once, from the first draw: the first tap of a visit must already be seen, to know where the thumb is going
function listen() {
  if (listening || typeof document === "undefined") return;
  listening = true;
  for (const t of ["pointerdown", "scroll", "keydown", "wheel", "touchstart", "click"]) document.addEventListener(t, rearm, { capture: true, passive: true });
}
function holdHeight(el, h, since) {
  if (!h || since <= releasedAt) return el;
  el.style.minHeight = `${h}px`;
  held.add(el);
  listen();
  rearm();
  return el;
}   // this visit's looked-over rows (see render)

// ---- the cards about our guesses, drawn here and on the Dashboard and Expenses (spec 11.3-11.6). Each lists what its filled
// button writes; nothing is written before a tap. `say(kind, text, undo)` keeps the page's notice for its next render; `undo` is
// the plan's parts the tap may change, as they were (sayNotice draws an outlined Undo that puts them back).
const CARD_STYLE = `
.gs-card .gs-why { color: var(--text-2); font-size: var(--fs-sm); margin-top: 4px; line-height: 1.4; }
.gs-card .gs-note { color: var(--muted); font-size: var(--fs-sm); margin: 8px 0 12px; line-height: 1.4; }
.gs-card .gs-effect { margin: 12px 0 0; line-height: 1.4; }
.gs-card .rec-value { white-space: normal; text-align: right; }
.gs-card details.fold { margin-top: 4px; }
.gs-card .gs-rows { list-style: none; margin: 0; padding: 0; }
.gs-card .gs-rows li { display: flex; justify-content: space-between; gap: 12px; padding: 4px 0; font-size: var(--fs-sm); color: var(--text-2); }
.gs-card .gs-rows li.gs-sum { border-top: 1px solid var(--line); margin-top: 4px; padding-top: 8px; color: var(--text); font-weight: 600; }
.gs-card .gs-ask { margin-top: 12px; }
.gs-card .gs-ask p { margin: 0 0 6px; font-weight: 600; font-size: var(--fs-sm); }
.gs-card .gs-ask .chips { margin-bottom: 0; }
.gs-card a.gs-link { display: flex; align-items: center; width: fit-content; min-height: 44px; }
.gs-undo { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.gs-undo .btn, .gs-undo button { flex: none; }
`;
/** The registry merged from every manifest (core/app.js merges the same at boot). */
export const registryOf = (ctx) => mergeEstimators([...(ctx.modules?.values?.() ?? [])].map((m) => ({ from: `${m.group}/${m.id}`, estimators: m.estimators, tables: m.guessTables })));
/** A why that may already end in a period ("in the U.S.") as one sentence: one period, never "U.S.." (stress test F11). */
const sentence = (t) => `${String(t ?? "").replace(/\.+$/, "")}.`;
/** Where a guessed figure lives once it is yours (stress test x-3: nothing said where to change it later). */
const HOME_OF = [[/^expenses\b/, "Expenses", "#/cashflow/expenses"], [/^debts\b/, "Debts", "#/balance/liabilities"], [/^accounts\b/, "Net worth", "#/balance/net-worth"],
  [/^income\b/, "Income", "#/cashflow/income"], [/^retirement\b/, "Will the money last?", "#/retirement/projection"], [/^goals\b/, "Goals", "#/goals/goals"], [/^household\b/, "People", "#/household/people"]];
/** A typed figure far from our guess: a money amount over three times it or under a tenth, a rate over three times it. */
export function farOff(r, v) {
  const g = Number(r?.value);
  if (!(g > 0) || !(v > 0) || (r?.kind !== "money" && r?.kind !== "percent")) return false;
  return v > 3 * g || (r.kind === "money" && v < g / 10);
}
export const homeOf = (path) => { const h = HOME_OF.find(([re]) => re.test(String(path ?? ""))); return h ? { name: h[1], href: h[2] } : null; };
const monthWords = (fmt, cur, v) => `${fmt.money(Math.round(v), cur)} a month`;
const listWords = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
/** The plan's parts a card's tap may change, as they are now: what Undo puts back (UX review 7). */
// (every part a guess's path can name: the cushion goal's target and the older flags move with "Use the new guesses" too)
const UNDO_KEYS = ["accounts", "debts", "expenses", "goals", "income", "household", "retirement", "guesses", "guide"];
export const undoOf = (plan) => Object.fromEntries(UNDO_KEYS.map((k) => [k, plan?.[k] === undefined ? { gone: true } : { v: structuredClone(plan[k]) }]));
function putBack(draft, undo) { for (const [k, x] of Object.entries(undo ?? {})) { if (x.gone) delete draft[k]; else draft[k] = structuredClone(x.v); } }
/** A card's notice: the green line, and after a tap that wrote figures an outlined Undo (the next render only). */
/** A rate typed as a number the box refuses only for its size (1350 for 13.5): say the range, not "type a number" (p1-16). */
export const RATE_MAX = { interest: 60, any: 100 };
const isInterest = (label) => /interest rate/i.test(String(label ?? ""));
export const tooHigh = (kind, raw, label = "") => { const n = Number(String(raw ?? "").replace(/[%\s,]/g, "")); return kind === "percent" && Number.isFinite(n) && n > (isInterest(label) ? RATE_MAX.interest : RATE_MAX.any); };
export const tooHighWords = (label) => (isInterest(label) ? "That looks too high for an interest rate. Type a rate between 0 and 60, like 6.5." : "That looks too high for a rate. Type a number between 0 and 100, like 6.5.");
/** A guess filled in after the person's last look (its ledger entry's `at` is later than that day): the look is no longer done. */
export const newerGuess = (plan, lookedAt) => Object.values(plan?.guesses ?? {}).some((g) => g && typeof g === "object" && g.at && String(g.at).slice(0, 10) > String(lookedAt).slice(0, 10));
export function sayNotice(ctx, said, say) {
  const { ui, store } = ctx;
  const n = ui.notice(said.kind, said.text);
  // a figure that is yours now: one 44 px link to the page where it lives from here on (stress test x-3)
  const link = said.home ? ui.h("a", { class: "btn secondary small", href: said.home.href }, `Open ${said.home.name} \u203a`) : null;
  if (!said.undo) return link ? ui.h("div", { class: "gs-undo" }, n, link) : n;
  return ui.h("div", { class: "gs-undo" }, n, link, ui.button("Undo", () => { say("ok", "Undone: your plan is as it was before the tap."); store.update((draft) => { putBack(draft, said.undo); }); }, { class: "secondary small" }));
}
/** What the fill card adds, in a few words, for its notice: "your mortgage (about $190,000 owed) and about $5,800 a month of spending". */
const filledWords = (fmt, cur, items) => listWords(items.map((x) => (x.case === "debt" ? `your ${x.name.toLowerCase()} (about ${fmt.money(Math.round(x.owed), cur)} owed)`
  : x.case === "goal" ? `the ${x.name.toLowerCase()} goal (about ${fmt.money(Math.round(x.value), cur)})` : `about ${monthWords(fmt, cur, x.total)} of spending`)));
/** One of question 6's taps, as chips (role radio); `onPick` answers it on the card only (nothing is written). */
function askChips(ui, ask, value, onPick) {
  const chips = ask.options.map((o) => ui.h("button", { type: "button", class: `chip${value === o.value ? " on" : ""}`, role: "radio", "aria-checked": String(value === o.value), onClick: () => onPick(o.value) }, o.label));
  return ui.h("div", { class: "gs-ask" }, ui.h("p", {}, ask.question), ui.h("div", { class: "chips", role: "radiogroup", "aria-label": ask.question }, chips));
}
/** What the tap does beside the spending, in one line (UX review 6): what is owed and the home, and what you own minus what you owe. */
function effectWords(fmt, cur, items, effect) {
  const m = (v) => fmt.money(Math.round(Math.abs(v) / 1000) * 1000, cur);
  const debts = items.filter((x) => x.case === "debt"), spend = items.find((x) => x.case === "spend");
  const parts = [];
  if (debts.length) {
    const owe = listWords(debts.map((x) => `the ${m(x.owed)} you owe on ${x.key === "mortgage" ? "your home" : `your ${x.name.toLowerCase()}`}`));
    const home = effect.home > 0 ? ` and your home, worth about ${m(effect.home)}` : "";
    parts.push(`This counts ${owe}${home}, so what you own minus what you owe goes ${effect.net >= 0 ? "up" : "down"} by about ${m(effect.net)}`);
  }
  if (spend) parts.push(`${debts.length ? "and" : "This counts"} about ${monthWords(fmt, cur, spend.total)} of spending`);
  return parts.length ? `${parts.join(", ")}.` : null;
}
let cardTaps = {};   // the card's own answers to question 6's taps, until its tap writes them (nothing is written before)
/**
 * "Fill in what you skipped" (spec 11.4): one record per debt (what is owed, the payment and rate; with a mortgage and no home
 * in the plan, the home's value) and one for the spending (the month in all; question 6's open taps as chips; the rows in a
 * fold), what the tap changes, then "Use these guesses" (filled) and "Not now" (outlined). compact: the Dashboard's (no rows
 * fold). only: one case alone. onMine: Expenses' card, whose outlined button is "I'll type mine" (it writes nothing: the form).
 */
// `quiet`: the page already has its one filled button (the Dashboard's "Continue your plan"), so the card's first button is
// outlined (stress test 2026-11-11: two filled buttons on one screen)
export function fillCard(ctx, items0, { reg, today, say, compact = false, only = null, ignoreLater = false, onMine = null, title = null, quiet = false }) {
  const { ui, fmt, store } = ctx;
  const cur = ctx.plan?.meta?.currency ?? "USD";
  const m = (v) => fmt.money(Math.round(v), cur);
  const pct = (r) => `${Number((r * 100).toFixed(2))}%`;
  const opts = { estimators: reg.estimators, tables: reg.tables, today };
  const card = ui.h("section", { class: "card gs-card" });
  const asked = items0.find((x) => x.case === "spend")?.asks ?? [];
  const draw = (items) => {
    const spend = items.find((x) => x.case === "spend");
    const li = (x) => {
      if (x.case === "debt") return ui.h("li", {},
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, x.name), ui.h("span", { class: "rec-value" }, `about ${m(x.owed)} owed`)),
        ui.h("div", { class: "rec-sub" }, x.paidAs ? `${monthWords(fmt, cur, x.payment)} (your “${x.paidAs}” on Expenses${x.paidUnder && x.paidUnder !== "debt" && x.paidUnder !== "housing" ? ", moved under Loan and card payments so it counts once" : ""}) at ${pct(x.rate)} a year` : `${monthWords(fmt, cur, x.payment)} at ${pct(x.rate)} a year`),
        x.home ? ui.h("div", { class: "rec-sub" }, `Your home: worth about ${m(x.home)}`) : null,
        ui.h("div", { class: "gs-why" }, `Our guess: ${sentence(x.why)}`));
      // a goal Get started left at 0 (C5): its amount, so Goals counts it
      if (x.case === "goal") return ui.h("li", {},
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${x.name} goal`), ui.h("span", { class: "rec-value" }, `about ${m(x.value)}`)),
        ui.h("div", { class: "gs-why" }, `Our guess: ${sentence(x.why)}`));
      if (x.case === "spend") return ui.h("li", {},
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, x.mortgage ? "Day-to-day spending (not the mortgage)" : "Everyday spending"), ui.h("span", { class: "rec-value" }, `about ${monthWords(fmt, cur, x.total)}`)),
        ui.h("div", { class: "gs-why" }, `Our guess: typical for ${x.who}.`),
        // (a mortgage on Net worth with no payment on Debts: this spending leaves it out, and nothing counts it yet; C7 verify V2)
        x.mortgageUnpaid ? ui.h("div", { class: "rec-sub" }, "Your mortgage's payment isn't on Debts yet, so it isn't counted.") : null,
        x.mortgageUnpaid ? ui.h("a", { class: "gs-link", href: "#/balance/liabilities" }, "Add it on Debts ›") : null,
        x.retire ? ui.h("div", { class: "rec-sub" }, `Once you stop working: about ${monthWords(fmt, cur, x.retire)}`) : null,
        // the questions it first asked stay, the answer picked (it can be changed until the tap)
        ...[...asked, ...x.asks.filter((a) => !asked.some((b) => b.key === a.key))].map((a) => askChips(ui, a, cardTaps[a.key] ?? null, (v) => { cardTaps = { ...cardTaps, [a.key]: v }; redraw(); })),
        compact ? null : ui.h("details", { class: "fold" },
          ui.h("summary", {}, ui.h("span", { class: "fold-title" }, "How it adds up"), ui.h("span", { class: "fold-chev", "aria-hidden": "true" }, "›")),
          ui.h("ul", { class: "gs-rows" }, x.rows.map((r) => ui.h("li", {}, ui.h("span", {}, r.row === "housing" && x.mortgage ? `${r.label} (tax and insurance are in the mortgage payment)` : r.label), ui.h("span", {}, m(r.value)))))));
      return null;
    };
    const effect = effectWords(fmt, cur, items, fillEffect(items));
    const spendOnly = items.length === 1 && items[0].case === "spend";
    const lead = onMine && spendOnly ? `Households like yours (${spend?.who ?? "like yours"}) spend about ${monthWords(fmt, cur, spend?.total ?? 0)}${spend?.mortgage ? ", besides the mortgage" : ""}. Use our guesses to start, and type your own figures as you learn them.`
      : `When your plan was set up, ${items.length === 1 && items[0].case === "spend" ? "your spending was left blank, so it isn't counted yet" : "some boxes were left blank, so these aren't counted yet"}. Here is what's typical for a household like yours.`;
    // (the DOM's own replaceChildren writes a null as the text "null": the parts left out are filtered first)
    card.replaceChildren(...[ui.h("style", {}, CARD_STYLE),
      ui.h("h2", {}, title ?? "Fill in what you skipped"),
      ui.h("p", {}, lead),
      ui.h("ul", { class: "records" }, items.map(li)),
      effect && !(onMine && spendOnly) ? ui.h("p", { class: "gs-effect" }, effect) : null,
      // (the pages of the card's own items: a goal's amount is typed on Goals; critic person 1)
      ui.h("p", { class: "gs-note" }, `Nothing changes until you tap. After that, you can type your real figures any time ${onMine ? "in the list below" : typeWhere(items)}.`),
      ui.h("div", { class: "row" },
        ui.button("Use these guesses", () => {
          const taps = cardTaps; cardTaps = {};
          say("ok", `Saved: ${filledWords(fmt, cur, items)} ${items.length > 1 ? "are" : "is"} counted now. Type the real figures ${onMine ? "in the list below" : typeWhere(items)} when you have them.`, undoOf(ctx.plan));
          store.update((draft) => { useFillGuesses(draft, { ...opts, taps, ...(only ? { only } : {}), ...(ignoreLater ? { ignoreLater } : {}) }); });
        }, quiet ? { class: "secondary" } : undefined),
        onMine
          ? ui.button("I'll type mine", () => { onMine(); }, { class: "secondary" })
          : ui.button("Not now", () => { cardTaps = {}; say("ok", "Nothing was changed. We'll ask again in a month; Our guesses for you keeps them until then."); store.update((draft) => { fillLater(draft, today); }); }, { class: "secondary" }))].filter((x) => x !== null && x !== undefined && x !== false));
  };
  const redraw = () => { let items = items0; try { items = fillOffers(ctx.plan, { ...opts, taps: cardTaps, ...(only ? { only } : {}), ...(ignoreLater ? { ignoreLater } : {}) }); } catch { items = items0; } draw(items.length ? items : items0); };
  if (Object.keys(cardTaps).length) redraw(); else draw(items0);
  return card;
}
/**
 * "Is something missing?" (spec 11.6): what households like this spend against what is listed (to the dollar), our guesses for
 * the rows with nothing of their own kind listed (less what is listed under their other kinds), what the list comes to with
 * them, then "Add our guesses for the rest" (filled) and "That's everything" (outlined, guide.spendComplete). here: the page it
 * is on ("expenses": the list is below it).
 */
export function missingCard(ctx, x, { reg, today, say, here = null, quiet = false }) {
  const { ui, fmt, store } = ctx;
  const cur = ctx.plan?.meta?.currency ?? "USD";
  const round = (v) => Math.round(v / (v >= 1000 ? 100 : 10)) * (v >= 1000 ? 100 : 10);
  const m = (v) => fmt.money(Math.round(v), cur);
  const where = here === "expenses" ? "in the list below" : "on Expenses";
  return ui.h("section", { class: "card gs-card", id: "gs-missing" }, ui.h("style", {}, CARD_STYLE),
    ui.h("h2", {}, "Is something missing?"),
    ui.h("p", {}, `Households like yours usually spend about ${fmt.money(round(x.usual), cur)} a month. You've listed ${m(x.typed)}.`),
    ui.h("ul", { class: "records" }, ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, "Not listed yet"), ui.h("span", { class: "rec-value" }, `about ${monthWords(fmt, cur, x.rest)}`)),
      ui.h("div", { class: "gs-why" }, "Our guesses for what's not on your list:"),
      ui.h("ul", { class: "gs-rows" },
        x.rows.map((r) => ui.h("li", {}, ui.h("span", {}, r.listed > 0.5 ? `${r.name}, besides the ${m(r.listed)} you listed` : r.name), ui.h("span", {}, m(r.value)))),
        ui.h("li", { class: "gs-sum" }, ui.h("span", {}, "With these, your list comes to"), ui.h("span", {}, `about ${fmt.money(round(x.withThese ?? x.typed + x.rest), cur)}`))))),
    ui.h("p", { class: "gs-note" }, "Nothing changes until you tap. Each one goes on your list of bills, and you can change it any time."),
    ui.h("div", { class: "row" },
      ui.button("Add our guesses for the rest", () => { say("ok", `Added our guesses for what wasn't listed: about ${monthWords(fmt, cur, x.rest)}. Change any of them ${where} when you know the real figure.`, undoOf(ctx.plan)); store.update((draft) => { addSpendGuesses(draft, { estimators: reg.estimators, tables: reg.tables, today }); }); }, quiet ? { class: "secondary" } : undefined),
      ui.button("That's everything", () => { say("ok", `Noted: what's listed is everything. ${here === "expenses" ? "You can ask for this again just below the totals." : "You can ask for this again on Expenses."}`); store.update((draft) => { spendIsComplete(draft, today); }); }, { class: "secondary" })));
}
/** A change of under 2% in an amount is not listed (it is still written with the rest): it would only be noise. */
export const smallChange = (x) => x.kind === "money" && Number(x.from) > 0 && Math.abs(x.to - x.from) / Number(x.from) < 0.02;
/** "Better guesses are ready" on the Dashboard (spec 11.5): the first change or two with why, the same two buttons as Our guesses
 *  for you, and a link to the rest there. */
export function upgradeCard(ctx, up, { reg, today, say, quiet: calm = false }) {
  const { ui, fmt, store } = ctx;
  const cur = ctx.plan?.meta?.currency ?? "USD";
  const words = (x, v) => (x.kind === "percent" ? `${Number((v * 100).toFixed(3))}%` : x.kind === "money" ? `${fmt.money(v, cur)}${x.unit === "month" ? " a month" : x.unit === "year" ? " a year" : ""}` : String(v));
  const listed = up.filter((x) => !smallChange(x)), quiet = up.length - listed.length;
  const shown = listed.slice(0, 2), more = listed.length - shown.length;
  return ui.h("section", { class: "card gs-card" }, ui.h("style", {}, CARD_STYLE),
    ui.h("h2", {}, "Better guesses are ready"),
    ui.h("p", {}, "We now fill in figures from where you live and what you told us. Some of the figures we filled in for you before would change:"),
    ui.h("ul", { class: "records" }, shown.map((x) => ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, x.label)),
      ui.h("div", { class: "rec-sub" }, `From ${words(x, x.from)} to ${words(x, x.to)}`),
      x.why ? ui.h("div", { class: "gs-why" }, `Our new guess: ${sentence(x.why)}`) : null))),
    ui.h("p", { class: "gs-note" }, [more ? `And ${more === 1 ? "one more" : `${more} more`}.` : "", quiet ? `Plus ${quiet === 1 ? "one small change" : `${quiet} small changes`} of under 2%.` : "", "Nothing moves until you say so."].filter(Boolean).join(" ")),
    // (its own line, 44 px tall: a link inside the sentence is a 16 px target on a phone)
    ui.h("a", { class: "gs-link", href: "#/overview/guesses", style: { marginBottom: "8px" } }, "See all on Our guesses for you ›"),
    ui.h("div", { class: "row" },
      ui.button("Use the new guesses", () => { say("ok", `Saved: ${up.length === 1 ? "the new guess is" : `the ${up.length} new guesses are`} in your plan. They follow your answers from now on.`, undoOf(ctx.plan)); store.update((draft) => { useNewGuesses(draft, { estimators: reg.estimators, tables: reg.tables, today }); }); }, calm ? { class: "secondary" } : undefined),
      ui.button("Keep the old ones", () => { say("ok", "Kept: your older figures stay as they are. We won't ask again."); store.update((draft) => { keepOldGuesses(draft, today); }); }, { class: "secondary" })));
}


export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const today = fmt.today();
  const cur = plan?.meta?.currency ?? "USD";
  const reg = registryOf(ctx);
  // which of our guesses change the answers most: measured, heavy, once per change of the figures (nothing is written)
  try { ranking = rankGuesses(plan, { today, registry: reg, before: ranking }); } catch (e) { console.warn("[planner] ranking our guesses", e); ranking = null; }
  const ranks = ranking && Object.keys(ranking.ranks).length ? ranking.ranks : null;
  const d = compute(plan, { estimators: reg.estimators, tables: reg.tables, today, ...(ranks ? { ranked: ranks } : {}) });
  const root = ui.h("div", { class: "gs-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  listen();
  if (anchorRow) {
    const a = anchorRow; anchorRow = null;
    const put = () => { try { const el = root.querySelector(`[data-gs-path="${CSS.escape(a.path)}"]`); if (el?.isConnected) { const dy = el.getBoundingClientRect().top - a.top; if (Math.abs(dy) >= 1) window.scrollBy(0, dy); } } catch { /* a nicety */ } };
    try { requestAnimationFrame(put); } catch { /* no frames (tests) */ }
  }

  // a rate as the plan keeps it: to a thousandth of a percent (6.125%, 6.875%), as Get started and the box save it
  const pctNumber = (v) => Number((v * 100).toFixed(3));
  const pctText = (v) => `${pctNumber(v)}%`;
  const accountNames = (ids) => (ids ?? []).map((id) => (plan.accounts ?? []).find((a) => a.id === id)?.name).filter(Boolean);
  const shown = (r) => {
    if (r.kind === "percent") return pctText(r.value);
    if (r.kind === "list") { const n = accountNames(r.value); return n.length ? n.join(", ") : "none yet"; }
    if (r.kind === "number") return String(r.value);
    return `${fmt.money(r.value, cur)}${r.unit === "month" ? " a month" : r.unit === "year" ? " a year" : ""}`;
  };
  const say = (kind, text, undo = null, home = null) => { pending = { kind, text, undo, home }; };
  // this visit (a new address is a new visit): the rows kept or saved, each shown as one line where it was until the person
  // leaves, so the next row does not slide under the thumb, and whether "Matters most" had rows when the visit began (F2)
  if (ctx.route !== visit.route) visit = { route: ctx.route, done: new Map(), hadBig: null, ord: new Map(), upH: 0, upGone: 0 };
  // each row's place as first drawn this visit: a kept row's line goes back to it (attack2: they came out in reverse order)
  const ordOf = (path) => { if (!visit.ord.has(path)) visit.ord.set(path, visit.ord.size); return visit.ord.get(path); };
  for (const r of [...d.big, ...d.small]) ordOf(r.path);
  const onHome = (home) => (home ? ` Change it any time on ${home.name}${/[?.!]$/.test(home.name) ? "" : "."}` : "");
  const left = d.big.length + d.small.length;
  // after "These look fine" the hero says what is left (p1-27): "Looked over on Nov 26. 2 figures are still our guesses."
  const lookedLine = (n) => d.lookedAt ? `Looked over on ${new Date(`${String(d.lookedAt).slice(0, 10)}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}. ${n === 1 ? "1 figure is" : `${n} figures are`} still our guesses.` : `${n} to look over`;
  visit.hadBig ??= d.big.length > 0;

  // the headline is the answer (ut/t2, p1-guesses-contradict): "3 to look over", "Looked over on Nov 26. 2 figures are still
  // our guesses.", "All looked over", "Nothing to look over" or "Nothing guessed yet". With a fill card or skipped figures and no
  // guesses left, the hero stays "Our guesses for you": "Nothing to look over" would say the opposite of the card below it.
  const fill = d.offers.fill ?? [], skipped = d.offers.skipped ?? [];
  const allLooked = !left && visit.done.size > 0;
  const nothing = !d.count && !allLooked && !fill.length && !skipped.length;
  const head = left ? lookedLine(left) : allLooked ? "All looked over" : nothing ? (d.planEmpty ? "Nothing guessed yet" : "Nothing to look over") : "Our guesses for you";
  if (nothing && !d.planEmpty) {
    // nothing guessed: the one figure still worked out for the person is the tax the paychecks take out (Your plan's "The tax
    // is estimated from your pay.", the same taxFromPay), so it is named, with the way to type it; else the way back is filled
    let fromPay = false; try { fromPay = taxFromPay(plan, { today }); } catch { fromPay = false; }
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, head),
      ui.h("p", { class: "lede" }, fromPay ? "Every figure you were asked for is one you typed. The tax your paychecks take out is worked out from your pay until you type it." : "Every figure you were asked for is one you typed."),
      ui.h("div", { class: "row" },
        fromPay ? ui.h("a", { class: "btn", href: "#/taxes/federal" }, "Type it on Federal estimate ›") : null,
        ui.h("a", { class: fromPay ? "btn secondary" : "btn", href: "#/overview/dashboard" }, "Back to the Dashboard"))));
  } else {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, head),
      ui.h("p", { class: "lede" }, d.count && d.bank.length === d.count
        ? "Your spending rows are read from your bank files and follow them as new ones come in. Type your own figure to keep one as it is."
        : d.count
        ? "We filled in what you skipped with typical figures, so your plan works before you know every number. The first few change your answers the most. Type the real figure when you have it."
        : "When you leave a box empty, we fill in a typical figure so your plan still works. Every figure we fill in shows up here.")));
  }
  if (pending) { root.append(sayNotice(ctx, pending, say)); ctx.announce?.(pending.text); pending = null; }

  // "Is this the same loan?" (C2 review D2): a debt or home Get started guessed beside one of its kind added later;
  // counted twice until the person says which it is
  const twins = d.offers.twins ?? [];
  if (twins.length) {
    const m = (v) => fmt.money(Math.round(v), cur);
    const noun = (t) => (t.kind === "home" ? "home" : "loan");
    root.append(ui.card(twins.length === 1 ? `Is this the same ${noun(twins[0])}?` : "Did you add any of these twice?",
      ui.h("ul", { class: "records" }, twins.map((t) => ui.h("li", {},
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${t.twinName} and ${t.name}`)),
        ui.h("p", {}, `You added ${t.twinName}, ${m(t.twinAmount)}. We also have ${t.name}, with our guess of about ${m(t.amount)}${t.kind === "home" ? "" : " still owed"}. If they're the same ${noun(t)}, it's counted twice now.`),
        ui.h("div", { class: "row" },
          ui.button(`Yes, the same ${noun(t)}`, () => { say("ok", `Done: ${t.twinName} counts once, and our guess for ${t.name} is gone.`); store.update((draft) => { sameLoan(draft, t.id, t.twinId); }); }),
          ui.button(`No, two ${noun(t)}s`, () => { say("ok", `Kept both: ${t.twinName} and ${t.name} count as two ${noun(t)}s. We won't ask about these two again.`); store.update((draft) => { twoLoans(draft, t.id, t.twinId, today); }); }, { class: "secondary" })))))));
  }

  // "Fill in what you skipped" (spec 11.4, C7): blanks a plan made before the guesses has, with our guess for each; after "Not
  // now" they stay here, folded, so the page never says there is nothing to look over while they wait (UX review 7)
  if (fill.length) root.append(fillCard(ctx, fill, { reg, today, say }));
  else if (skipped.length) {
    const what = listWords(skipped.map((x) => (x.case === "debt" ? `your ${x.name.toLowerCase()}` : "your spending")));
    root.append(ui.h("details", { class: "card fold fold-card" },
      ui.h("summary", {}, ui.h("h2", {}, `Skipped for now: ${what}`), ui.h("span", { class: "fold-status" }, "Show our guesses"), ui.h("span", { class: "fold-chev", "aria-hidden": "true" }, "›")),
      fillCard(ctx, skipped, { reg, today, say, ignoreLater: true })));
  }

  // "Better guesses are ready" (spec 11.5): the figures Get started filled in before stay as they are until a tap here.
  // A change of under 2% in an amount is not listed (it is still written with the rest): it would only be noise
  const up = d.offers.upgrade;
  const small = (x) => x.kind === "money" && Number(x.from) > 0 && Math.abs(x.to - x.from) / Number(x.from) < 0.02;
  const listed = up.filter((x) => !small(x)), quiet = up.length - listed.length;
  if (!listed.length && visit.upH) {
    // the card was here this visit and its figure was just settled: a short line keeps its height, so the rows below do not
    // move up under the thumb (attack2: Credit cards' "That's about right" slid under a tap meant for the car loan)
    visit.upGone ||= Date.now();
    // (p1-27: the emptied "Better guesses" card is not drawn; the rows below move up once)
  }
  if (listed.length) visit.upGone = 0;
  // a card above the rows with a filled button of its own (the same loan, fill in what you skipped, better guesses)
  const offerAbove = twins.length > 0 || fill.length > 0 || listed.length > 0;
  if (listed.length) {
    const words = (x, v) => (x.kind === "percent" ? pctText(v) : x.kind === "money" ? `${fmt.money(v, cur)}${x.unit === "month" ? " a month" : x.unit === "year" ? " a year" : ""}` : String(v));
    const upCard = ui.card("Better guesses are ready",
      ui.h("p", {}, `We now fill in figures from where you live and what you told us. ${listed.length === 1 ? "This one would change" : `These ${listed.length} would change`}; nothing moves until you say so.`),
      ui.h("ul", { class: "records" }, listed.map((x) => ui.h("li", {},
        // the label on its own line and the change under it: side by side, a long label broke into one word a line at 390 px
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, x.label)),
        ui.h("div", { class: "rec-value" }, `From ${words(x, x.from)} to ${words(x, x.to)}`),
        ui.h("div", { class: "gs-why" }, `Our new guess: ${sentence(x.why)}`)))),
      quiet ? ui.h("p", { class: "muted small" }, `Plus ${quiet === 1 ? "one small change" : `${quiet} small changes`} of under 2%.`) : null,
      ui.h("div", { class: "row" },
        ui.button("Use the new guesses", () => { say("ok", `Saved: ${up.length === 1 ? "the new guess is" : `the ${up.length} new guesses are`} in your plan. They follow your answers from now on.`, undoOf(ctx.plan)); store.update((draft) => { useNewGuesses(draft, { estimators: reg.estimators, tables: reg.tables, today }); }); }),
        ui.button("Keep the old ones", () => { say("ok", "Kept: your older figures stay as they are. We won't ask again."); store.update((draft) => { keepOldGuesses(draft, today); }); }, { class: "secondary" })));
    root.append(upCard);
    try { requestAnimationFrame(() => { visit.upH = Math.round(upCard.getBoundingClientRect?.()?.height ?? 0) || 0; }); } catch { /* no layout here (tests) */ }
  }

  if (!d.count && visit.done.size) {
    // the last row kept or typed this visit: the lines stay, and the page says it is all looked over (attack2: it said
    // "every figure is one you typed" about guesses just kept, and jumped to the top)
    const lines = [...visit.done.values()].sort((a, b) => a.at - b.at).map((x) => holdHeight(ui.h("li", { class: "gs-done", "data-gs-path": x.path }, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `\u2713 ${x.line}`))), x.h, x.t ?? 0));
    // (the headline says "All looked over" now: the card keeps the lines, and the way back is the one filled button)
    root.append(ui.card(null, ui.h("ul", { class: "records" }, ...lines),
      ui.h("div", { class: "row" }, ui.h("a", { class: "btn", href: "#/overview/dashboard" }, "Back to the Dashboard"))));
    root.append(sourcesFold());
    return;
  }
  if (!d.count) {
    // (with the fill card above, it is the page: "every figure is one you typed" would say the opposite of it)
    if (fill.length || skipped.length) { root.append(sourcesFold()); return; }
    // (the headline says "Nothing guessed yet" or "Nothing to look over": the empty plan's card keeps its lines and buttons;
    // with a plan, the hero is the whole answer)
    if (d.planEmpty) root.append(ui.card(null,
      ui.h("p", {}, "Answer the questions in Set up my plan. Any box you leave empty gets a figure typical for a household like yours, and it shows up here so you can check it or type the real one."),
      ui.h("div", { class: "row" }, ui.h("a", { class: "btn", href: "#/overview/setup" }, "Get started"), ui.h("a", { class: "btn secondary", href: "#/overview/dashboard" }, "Back to the Dashboard"))));
    root.append(sourcesFold());
    return;
  }

  /** One guess: what it is, our figure, why, the box for the real figure, and "That's about right". */
  function record(r, { bank = false } = {}) {
    const err = ui.h("div", { class: "gs-err", "aria-live": "polite" });
    let sure = null;   // the far-off figure the person was asked about, kept on a second Save
    const li = ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, r.label), r.kind !== "list" ? ui.h("span", { class: "rec-value" }, shown(r)) : null),
      r.kind === "list" ? ui.h("div", { class: "rec-sub" }, shown(r)) : null,
      // (a row read from the person's own bank files, R12, is theirs in all but name: "From your bank files, last three months.")
      ui.h("div", { class: "gs-why" }, r.frozen || r.stale ? r.why : /^your bank files\b/.test(r.why ?? "") ? `From ${sentence(r.why)}` : `Our guess: ${sentence(r.why)}`),
      // what it moves (spec 11.2): "If it's off, what's left each month could change by about $150." (tier 3 says nothing)
      !bank && ranks?.[r.path] && rankWords(ranks[r.path], cur) ? ui.h("div", { class: "gs-why", "data-rank": String(ranks[r.path].tier) }, rankWords(ranks[r.path], cur)) : null,
      err);
    const home = homeOf(r.path);
    // (the line keeps the row's height for this visit, so the next row stays where it was, not under the thumb)
    // (its height leaves out the red "far from our guess" line, so a one-line tick is not held in a 318 px box: attack on N16)
    const mark = (line) => {
      const box = li.getBoundingClientRect?.(), errH = err.getBoundingClientRect?.().height || 0;
      visit.done.set(r.path, { path: r.path, line, group: d.big.includes(r) ? "big" : "more", at: ordOf(r.path), h: Math.round(Math.max(0, (box?.height || 0) - errH)), t: Date.now() });
      if (box) anchorRow = { path: r.path, top: box.top };
    };
    // a guessed mortgage payment kept (or typed as the same figure) keeps the tax and insurance it held (escrowKept, 2026-11-07)
    const keep = () => {
      const undo = undoOf(ctx.plan);
      mark(`${r.label}: kept at ${shown(r)}`);
      say("ok", `Kept. ${r.label} stays at ${shown(r)}, and it counts as yours now.${onHome(home)}`, undo, home);
      const held = escrowBefore(ctx.plan, today);
      store.update((draft) => { confirmGuess(draft, r.path); escrowKept(draft, held, today); });
    };
    if (r.kind === "list") {
      li.append(ui.h("div", { class: "gs-foot" },
        ui.button("That's about right", keep, { class: "secondary small" }),
        r.href ? ui.h("a", { class: "btn secondary small", href: r.href }, "Change it on Goals ›") : null));
      return li;
    }
    const aria = `${r.label}, leave blank to use our guess of about ${shown(r)}`;
    let box, input, read;
    if (r.kind === "money") {
      ({ box, input } = ui.moneyBox({ name: "real", placeholder: fmt.amountText(r.value), label: aria, min: 0 }));
      read = () => ui.moneyValue(input);
    } else {
      input = ui.h("input", { type: "text", name: "real", inputmode: "decimal", autocomplete: "off", placeholder: r.kind === "percent" ? String(pctNumber(r.value)) : String(r.value), "aria-label": aria });
      box = ui.h("span", { class: "money-in" }, input, r.kind === "percent" ? ui.h("span", { class: "money-sign", "aria-hidden": "true", style: { left: "auto", right: "12px" } }, "%") : null);
      if (r.kind === "percent") input.style.paddingRight = "34px";
      read = () => {
        const t = String(input.value).replace(/[%\s,]/g, "");
        if (!t) return null;
        const n = Number(t);
        if (!Number.isFinite(n) || n < 0 || tooHigh(r.kind, t, r.label)) return NaN;
        return r.kind === "percent" ? Math.round(n * 1000) / 100000 : n;
      };
    }
    const form = ui.h("form", { class: "gs-form", onSubmit: (e) => {
      e.preventDefault();
      const v = read();
      if (v === null || Number.isNaN(v)) {
        err.replaceChildren(ui.notice("error", v === null ? "Type the real figure first, or tap “That's about right” to keep ours." : tooHigh(r.kind, input.value, r.label) ? tooHighWords(r.label) : r.kind === "percent" ? "Type the rate as a number, like 6.5 for 6.5%." : "Type an amount in numbers, like 4,500."));
        input.focus();
        return;
      }
      const words = r.kind === "percent" ? pctText(v) : `${fmt.money(v, cur)}${r.unit === "month" ? " a month" : r.unit === "year" ? " a year" : ""}`;
      // far off our guess (a slip of a key: 12500 for 1250): asked once, a second Save keeps it (attack2, 2026-11-11)
      if (farOff(r, v) && sure !== v) {
        sure = v;
        err.replaceChildren(ui.notice("error", `${words} is far from our guess of about ${shown(r)}. If it's right, tap Save again.`));
        input.focus();
        return;
      }
      // a debt's older payment was worked out at its rate: a new rate leaves it behind, so say so (it leads the page next)
      const pay = /^debts\[[^\]]+\]\.rate$/.test(r.path) && Math.abs(v - r.value) > 1e-9 ? d.rows.find((x) => x.path === r.path.replace(/\.rate$/, ".minPayment") && x.legacy && !x.stale) : null;
      const undo = undoOf(ctx.plan);
      mark(`${r.label}: ${words}, yours now`);
      say("ok", `Saved. ${r.label} is ${words} now. It's yours, so we won't change it.${pay ? ` Your payment of ${shown(pay)} was worked out at the old rate, so type your real one too.` : ""}${onHome(home)}`, undo, home);
      const held = escrowBefore(ctx.plan, today);
      store.update((draft) => { saveField(draft, r.path, { value: v, guessed: false }, null, today); escrowKept(draft, held, today); });
    } }, box, ui.h("button", { type: "submit", class: "secondary" }, "Save"));
    // outlined until something is typed in its box: three filled Saves beside empty boxes competed for the eye (F1)
    // (and stays outlined while "Use the new guesses" is the page's filled button: p1-16, two filled buttons on one screen)
    input.addEventListener?.("input", () => { form.querySelector?.("button[type=submit]")?.classList.toggle("secondary", !String(input.value).trim() || listed.length > 0); });
    li.append(form);
    if (!bank) li.append(ui.h("div", { class: "gs-foot" }, ui.button("That's about right", keep, { class: "secondary small" })));
    return li;
  }

  // at most four open at the top (a phone screen or so; C2 review, UX 10): the rest of the big ones fold with the small
  const lead = Math.max(4, d.big.filter((r) => r.frozen || r.stale).length);
  const big = d.big.slice(0, lead), more = [...d.big.slice(lead), ...d.small];
  // while what is left each month waits on our spending guesses (Next best action's spare.waits, spec 8.1), spending leads:
  // every other page says it is the figure to type next, so this one does too (C3 UX review 6). It opens question 6, the
  // screen made for typing it; the rows stay below one by one.
  let spendLead = null;
  try { const nba = ctx.computeOf?.("overview/next-best-action", { today }); if (nba?.ready && nba.spare.waits) spendLead = nba.spare; } catch { spendLead = null; }
  // (with a guessed mortgage payment in it, the figure says so: the fill card's "day-to-day spending" left the mortgage out; UX
  // review 4) and, with bank files that set no row yet, why not and what to do (UX review 3)
  const withMortgage = d.rows.some((r) => /^debts\[[^\]]+\]\.minPayment$/.test(r.path) && /^debt\.mortgage\./.test(r.k));
  const spendRecord = spendLead ? ui.h("li", {},
    ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, withMortgage ? "Spending, with the mortgage payment" : "Everyday spending"), ui.h("span", { class: "rec-value" }, `about ${fmt.money(Math.round(spendLead.guessedMonthly / 10) * 10, cur)} a month`)),
    ui.h("div", { class: "gs-why" }, `${spendLead.spending - spendLead.guessedMonthly < 5 ? "All of your spending is" : "Most of your spending is"} our guesses for now, and it decides whether your month works. Type what you really spend, row by row, on one screen.`),
    d.bankNote ? ui.h("div", { class: "gs-why" }, d.bankNote.text, " ", ui.h("a", { href: d.bankNote.link.href }, d.bankNote.link.label)) : null,
    // filled while it is the page's first ask; outlined under a card that asks with a filled button of its own (critic F1: "Use
    // the new guesses" and this, both filled, on one screen)
    ui.h("div", { class: "gs-foot" }, ui.h("a", { class: offerAbove ? "btn secondary small" : "btn small", href: "#/overview/setup/spend?back=done" }, "Type yours \u203a"))) : null;
  // the rows looked over this visit, one line each where they were (F2)
  const doneLine = (x) => holdHeight(ui.h("li", { class: "gs-done", "data-gs-path": x.path }, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `\u2713 ${x.line}`))), x.h, x.t ?? 0);
  const withDone = (rows, group) => {
    const out = rows.map(record);
    const items = rows.map((r, i) => ({ at: ordOf(r.path), el: out[i] }));
    for (const [path, x] of visit.done.entries()) if (x.group === group && !rows.some((r) => r.path === path)) items.push({ at: x.at, el: doneLine(x) });
    return items.sort((a, b) => a.at - b.at).map((x) => x.el);
  };
  const bigDone = [...visit.done.values()].some((x) => x.group === "big");
  if (big.length || spendRecord) root.append(ui.card(d.frozen || d.stale ? "Type these first" : "Matters most", ui.h("ul", { class: "records" }, spendRecord, ...withDone(big, "big"))));
  // the group finished this visit: it says so, rather than vanishing with the next group opening by itself (F2)
  else if (bigDone) root.append(ui.card("Matters most: all looked over", ui.h("ul", { class: "records" }, ...withDone([], "big"))));
  if (d.bank.length) {
    root.append(ui.h("details", { class: "card fold fold-card", open: big.length || spendRecord ? null : true },
      ui.h("summary", {}, ui.h("h2", {}, "Read from your bank files"), ui.h("span", { class: "fold-status" }, `${d.bank.length} ${d.bank.length === 1 ? "row" : "rows"}`), ui.h("span", { class: "fold-chev", "aria-hidden": "true" }, "›")),
      ui.h("p", { class: "muted small" }, "These follow your bank files as new ones come in. Type your own figure to keep one as it is."),
      ui.h("ul", { class: "records" }, d.bank.map((r) => record(r, { bank: true })))));
  }
  if (more.length) {
    // open by itself only when the page was opened with nothing above it; never as the first group empties (F2)
    // once the person opens or closes it, it stays that way through the keeps inside it (review round 7 N23: it folded shut
    // after every keep, so the person re-opened it 5 times)
    const moreFold = ui.h("details", { class: "card fold fold-card", open: (visit.moreOpen ?? !(big.length || visit.hadBig || spendRecord)) ? true : null },
      ui.h("summary", {}, ui.h("h2", {}, d.big.length > lead ? "More of our guesses" : "Matters less"), ui.h("span", { class: "fold-status" }, `${more.length} ${more.length === 1 ? "guess" : "guesses"}`), ui.h("span", { class: "fold-chev" }, "›")),
      ui.h("ul", { class: "records" }, ...withDone(more, "more")));
    moreFold.addEventListener?.("toggle", () => { visit.moreOpen = moreFold.open; });
    root.append(moreFold);
  }
  // the look stays said beside its button, done, until a guess newer than the look appears (ud/d3 P8: the confirmation had moved
  // to the hero, 1,000 px above, and the card read as unanswered once the green line went)
  const lookedDay = d.lookedAt ? new Date(`${String(d.lookedAt).slice(0, 10)}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "";
  const looked = !!d.lookedAt && !newerGuess(plan, d.lookedAt);
  root.append(ui.h("section", { class: "card flat", dataset: { looked: looked ? "done" : "" } },
    looked ? ui.h("p", {}, ui.h("span", { style: { color: "var(--ok)", fontWeight: "700" }, "aria-hidden": "true" }, "✓ "), `Looked over on ${lookedDay}.`) : null,
    ui.h("p", { class: "muted" }, looked ? "Type a real figure whenever you have one." : d.lookedAt ? `You looked these over on ${lookedDay}; we have filled in more since. Looked them over again? Say so here.` : "Looked them over? Say so here. You can type a real figure any time."),
    looked ? null : ui.h("div", { class: "row" }, ui.button("These look fine", () => { say("ok", "Thanks. Our guesses stay as they are until you type the real figures."); store.update((draft) => { lookedOver(draft, today); }); }, { class: "secondary" }))));

  const reviewed = plan?.assumptions?.reviewedAt;
  root.append(ui.h("details", { class: "card fold fold-card" },
    ui.h("summary", {}, ui.h("h2", {}, "What the plan assumes about prices and markets"), ui.h("span", { class: "fold-status" }, reviewed ? "Looked over" : "Worth a look"), ui.h("span", { class: "fold-chev" }, "›")),
    ui.h("p", {}, "How fast prices rise, what investments earn and how long the money has to last are the same for everyone until you change them. They are not guesses about you."),
    ui.h("div", { class: "row" }, ui.h("a", { class: "btn secondary", href: "#/system/assumptions" }, "Change them ›"))));
  root.append(sourcesFold());

  /**
   * Where the figures come from: for each table, our name for it, the publisher, the publisher's table, a plain "as of"
   * line and the day we read it, with a 44 px link to the table. The ones behind your guesses first. A plan that takes no
   * U.S. figures (core/estimate applies) is told so, with no list.
   */
  function sourcesFold() {
    const used = new Set(d.sources.used.map((s) => s.id));
    const item = (s) => ui.h("li", {},
      ui.h("div", { class: "rec-title" }, s.title),
      // (inside a publisher's own row its name is not said again under each table: ud/d3 P15)
      s.publisherShown || (s.shownBy && s.shownBy !== (s.org ?? s.publisher)) ? ui.h("div", { class: "rec-sub" }, s.shownBy ?? s.publisher) : null,
      s.tableShown ? ui.h("div", { class: "rec-sub" }, s.tableShown) : null,
      ui.h("div", { class: "rec-sub" }, `${s.asOf ?? s.vintage}. Read ${fmt.date(s.readOn)}.${s.industry ? " An industry survey." : ""}${s.derived ? " Worked out from the published data." : ""}`),
      s.url ? ui.h("a", { class: "btn secondary small", href: s.url, target: "_blank", rel: "noopener" }, "The table ›") : null);
    // one row a publisher, each opening its tables (p1-17: the part opened into 70 tables, 20 screens; docs/OPTIONAL.md R11
    // lets a part hold a list whose rows open); the publishers behind the guesses above come first
    const byOrg = new Map();
    for (const s of [...d.sources.used, ...d.sources.all.filter((x) => !used.has(x.id))]) {
      const org = s.org ?? s.publisher;
      if (!byOrg.has(org)) byOrg.set(org, []);
      byOrg.get(org).push(s);
    }
    // a publisher with one table is not worth a tap of its own (docs/OPTIONAL.md R14): those share one row, "Others"
    const rows = [...byOrg.entries()].filter(([, list]) => list.length > 1);
    const ones = [...byOrg.entries()].filter(([, list]) => list.length === 1);
    if (ones.length) rows.push([ones.length === 1 ? ones[0][0] : "Others", ones.flatMap(([org, list]) => list.map((x) => ({ ...x, shownBy: x.shownBy ?? org, publisherShown: ones.length > 1 })))]);
    // (the status counts publishers, the five in "Others" among them: a status is 20 characters at most, S3; ud/d3 P15)
    const status = d.applies ? `${d.sources.orgs} publishers` : "not used for you";
    return part(ctx, { id: "sources", kind: "more", title: "Where these numbers come from", says: status, card: true, body: () => [
      d.applies
        ? ui.h("p", { class: "muted small" }, "Public figures from government surveys, plus a few industry surveys where no public one exists. Some guesses are worked out from your own answers instead, and say so.")
        : ui.h("p", {}, `We fill in typical figures only for households in the U.S. that count in dollars, so none of these tables is used for your plan.${d.count ? " The figures above were filled in when a box was left blank: type the real ones when you have them." : ""}`),
      d.applies ? ui.h("div", { class: "folds gs-orgs" }, rows.map(([org, list]) => part(ctx, { id: `org-${org.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, kind: "item", title: org,
        says: `${list.length} ${list.length === 1 ? "table" : "tables"}`, body: () => ui.h("ul", { class: "records gs-src" }, list.map(item)) }))) : null,
    ] });
  }
}
