// modules/balance/net-worth/view.js -- DOM only.
import { ACCOUNT_TYPES, isLiability, countedBalance, typeName, balanceGuessKey, balanceGuessPath, labelTotals, compute as worthOf } from "./compute.js";
import { labelsOf, hasLabel, labelsIn, planLabels, labelChange, labelWords, sameLabel } from "./labels.js";
import { LABELS_FIELD, labelPicks, readLabels, labelChips } from "./labels-view.js";
import { keepOnFile, looksLikeSlip, correctSlip, markTyped } from "../update/compute.js";
import { isGuess, clearGuess, guessAt, markGuess, applies, same } from "../../../core/estimate/index.js";
import { escrowBefore, escrowKept } from "../../overview/guesses/estimators/home.js";
import { guessTwins } from "../../overview/guesses/compute.js";
import { snapshotOf, keepSnapshot, dropSnapshot, against, sentenceOf, statusWords, staleWords, comingOn, comingWords, savedWords, wouldKeep, tooSmall } from "./path.js";
import { part, parts, choice, links } from "../../../core/ui/more.js";
import { line } from "../../../core/ui/spark.js";
import { monthsNear } from "../../../core/words.js";
import { isMetal, metalOf, metalValue, metalLine, metalSaid, NEED_WEIGHT, NEED_PRICE } from "./metals.js";
import { isPrivate, privateOf, privatesOf, promisedOf, flowsOf, planFlow, addFlow, removeFlow, privateSentence, staleLine, keepReadyLine, keepReadyAll, rowRate, rowPromised,
  privateStatus, flowTitle, flowAsk, flowAddedSaid, flowRemovedSaid, FLOW_UNDONE, HOW } from "./private-fund.js";
import { sectionsOf, sectionKey, asOne, itemize, unmarkOnAdd, rowLine, statusWords as oneStatus, sectionLine, holdWords, askWords, doneWords, itemizeWords, undoneWords as oneUndone, addWords, INTRO, PART_TITLE } from "./one-figure.js";
import { CURRENCIES, SHARES, codeOf, shareOf, trustOf, trustAsked, rateOf, workedOf, fullOnFile, toBalance, writeTyped, setRate, trustsOf, spellTrust, lineOf, savedWords as workedSavedWords, rateWords,
  trustWords, trustCounted, howStatus, currencyName, ownMoney, rateMoney, planCode, shareWords, TRUST_WORDS, NOT_COVERED, CHANGE_RATE } from "./worked.js";

// The shell re-renders after store.update, so a confirmation waits here for the next render:
// { card: "accounts" | "history", text }.
let pending = null;
/** A green line as an item of a list (`cls` its own class): the line itself is the <li>, with no wrapper of the page's own,
 * so the shell, which keeps a line with Undo by its place among the page's nodes, puts it back where the row stood after a
 * look at another page and Back (e3-P8), not at the top of the page. */
const asItem = (ui, n, cls) => {
  const li = ui.h("li", { class: `${n.className} ${cls}` });
  for (const [k, v] of Object.entries(n.dataset ?? {})) li.dataset[k] = v;
  // (its words as new text, its buttons moved: a text node is never moved, for the stand-in DOM the tests draw into)
  li.append(...[...(n.childNodes ?? [])].map((c) => (c?.nodeType === 1 || c?.tagName ? c : String(c?.textContent ?? ""))));
  ui.reveal?.(li, { block: "nearest" });
  return li;
};
// The label the Accounts list is narrowed to by its chips (gap next-60 #44): a choice of this visit, never the plan's.
let shownLabel = null;
// A page that sends people here to add one thing opens the form already set to it (DP-3, B4, D1, CF-1):
//   ?add=<type>   the add form open, Type chosen, a heading and a name hint for that kind ("add=debt": a loan or card)
//   ?edit=<id>    that account's edit form open
//   ?back=<group/id>   after the save, the green line carries "Back to <that page> ›"
//   ?from=import  sent by Import for a file's account (gap #33): with ?name=<the file's name for it> the name box starts with
//                 it, and the balance may be left empty (added at $0 with no date, said in the green line): a person moving
//                 their history in rarely knows it then, and must not have to make one up
// Read once per address: the shell redraws with the same route object after a save, so the form does not open again.
let landedOn = null;
// "One figure or item by item" (gap next-60 #11): the green line after a tap in that part ({ text, undo?, r? }), and, for this
// visit, whether the person acted in it (it stays open, R17) and which kinds they changed (still listed with one row left)
let oneSaid = null, oneOpen = false;
const oneTouched = new Set();
// "Private investments" (gap list, next 60, item 45): the green line after a change in that row ({ text, undo?, error? }), whether
// it opens on the next draw (an investment just added there by the form), "+ Add money in or out" tapped, and what was typed in
// that form when another investment was picked (it is drawn again for it)
let privSaid = null, privOpen = false, privAdding = false, privDraft = null;
// gold and silver by weight, a private investment: the kinds of "Something else I own" (the box "What it is", shown only for it)
const KIND_OPTIONS = [{ value: "", label: "Something else: I type what it is worth" }, { value: "gold", label: "Gold, by its weight" }, { value: "silver", label: "Silver, by its weight" }, { value: "private", label: "A private fund, or a share in a business" }];
const UNIT_OPTIONS = [{ value: "oz", label: "ounces (troy)" }, { value: "g", label: "grams" }];   // the troy ounce: the one gold and silver are priced in
const kindOfAccount = (a) => (isMetal(a) ? a.metal.kind : isPrivate(a) ? "private" : "");
/** The boxes that hold the new kinds' details, hidden (and not read) unless Type is "Something else I own" and its kind asks. */
const KIND_FIELDS = [
  { key: "kindOf", label: "What it is", type: "select", options: KIND_OPTIONS },
  { key: "weight", label: "How much gold", type: "number", min: 0, max: 1e9, step: "any", help: "the metal's own weight: a one-ounce coin is 1" },
  { key: "unit", label: "Weighed in", type: "select", options: UNIT_OPTIONS },
  { key: "price", label: "Price of one ounce", type: "money", min: 0, max: 1e7, help: "Type the price you see: this app never looks prices up." },
  { key: "promised", label: "Still promised", type: "money", min: 0, help: "money you agreed to put in but have not put in yet; leave it empty if none" },
];
// An account in another currency, a part share of it, a trust as its owner (gap list, next 60, items 18 and 19; worked.js): their
// boxes sit under "More details (optional)", asked from the second account on (as the labels: the empty page's first form stays as
// it was). The rate, its day and an exact share show only when the choice above them asks for them (showWorked below).
const capital = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
const WORKED_KEYS = ["currency", "rate", "rateOn", "shareOf", "sharePct", "trust"];
// (the boxes' own names never change once drawn: wave 1 keeps typing under a form's box names, and a name changed after typing
// left the typing behind as "Not saved yet" after the save; what follows the currency is said in the help line under a box)
const rateLabel = (plan) => `Exchange rate, in ${currencyName(planCode(plan))}`;
const rateHelp = (code, plan) => `What 1 ${currencyName(code, 1)} is worth, for example 1.08 if 1 ${currencyName(code, 1)} buys ${rateMoney(1.08, plan)}: your bank's app or a currency site shows today's. One rate for all your accounts in ${currencyName(code)}.`;
function workedFields(plan) {
  const pc = planCode(plan), ours = currencyName(pc);
  return [
    { key: "currency", label: "Currency of this account", type: "select", more: true, options: [{ value: "", label: capital(ours) }, ...CURRENCIES.filter((c) => c.code !== pc).map((c) => ({ value: c.code, label: `${capital(c.many)} (${c.code})` }))],
      help: `The balance counts in ${ours} at the rate you type. Bank lines and investments in this account are still read as ${ours}.` },
    { key: "rate", label: rateLabel(plan), type: "number", more: true, min: 0, step: "any", help: rateHelp("EUR", plan) },
    { key: "rateOn", label: "Rate as of", type: "date", more: true, max: "today", help: "Leave it empty if it is today's rate." },
    { key: "shareOf", label: "How much of it is yours", type: "select", more: true, options: [{ value: "", label: "All of it" }, ...SHARES.map((x) => ({ value: x.value, label: x.label })), { value: "own", label: "Another share" }],
      help: "For an account you share with someone outside your household, such as a parent or a sibling: type its whole balance above, and only your share counts." },
    { key: "sharePct", label: "Your share", type: "percent", more: true, min: 0, max: 100 },
    { key: "trust", label: "Owned by a trust", type: "text", more: true, help: "The trust's name, if a trust owns it. Leave it empty if not." },
  ];
}
/** The adults' names, in order (a trust's accounts count as joint money between them: worked.js jointWords). */
const adultNames = (plan) => (plan.household?.people ?? []).filter((p) => p.role !== "dependent").map((p) => p.name || "");
/** The boxes' starting values for an account (an empty set for a new one). */
function workedStart(plan, a) {
  const code = a ? codeOf(plan, a) : null, sh = a ? shareOf(a) : 1, r = code ? rateOf(plan, code) : null;
  const preset = SHARES.find((x) => Math.abs(x.share - sh) < 1e-6);
  return { currency: code ?? "", rate: r?.rate ?? null, rateOn: r?.asOf ?? "", shareOf: sh < 1 ? preset?.value ?? "own" : "", sharePct: sh < 1 && !preset ? sh : null, trust: (a && trustOf(a)) ?? "" };
}
/** Sets an account's kind details as the form saved them (`kp`: { metal?, private?, drop }); nothing without `kp`. */
const applyKind = (acc, kp) => { if (!acc || !kp) return; for (const k of kp.drop ?? []) delete acc[k]; if (kp.metal) acc.metal = kp.metal; if (kp.private) acc.private = kp.private; };
const ADD_AS = {
  debt: { type: "credit", title: "Add a loan or card", hint: "e.g. Visa card or Car loan", help: "Pick the kind under Type." },
  credit: { title: "Add a credit card", hint: "e.g. Visa card" },
  loan: { title: "Add a loan", hint: "e.g. Car loan" },
  mortgage: { title: "Add the mortgage", hint: "e.g. Home loan" },
  student_loan: { title: "Add a student loan", hint: "e.g. Federal student loan" },
  property: { title: "Add your home", hint: "e.g. Our home", help: "Type what it would sell for today." },
  vehicle: { title: "Add a car", hint: "e.g. Family car" },
  checking: { title: "Add an account", hint: "e.g. Main checking", help: "Pick the kind under Type." },
  savings: { title: "Add a savings account", hint: "e.g. Emergency savings" },
  investment: { type: "brokerage", title: "Add an investment account", hint: "e.g. Investment account", help: "A retirement account? Pick 401(k), IRA or Roth under Type." },
  belonging: { type: "property", title: "Add a home or car", hint: "e.g. Our home or Family car", help: `Under Type, pick "${typeName("property")}" or "${typeName("vehicle")}", and type what it would sell for today.` },
};
// the words a kind of account is asked in: a home is not an "account" with an "institution" and a "balance" (walk 2026-11-11)
const WORDS = {
  asset: { name: "Account name", institution: "Bank or company", balance: "Current balance", submit: "Add account", title: "Add an account" },
  debt: { name: "What to call it", institution: "Lender (optional)", balance: "What you owe now", submit: "Add it", title: "Add something you owe" },
  thing: { name: "What to call it", institution: null, balance: "What it would sell for today", submit: "Add it", title: "Add something you own" },
};
const wordsFor = (type) => isLiability(type) ? WORDS.debt : type === "property" || type === "vehicle" || type === "other_asset" ? WORDS.thing : WORDS.asset;
// a page's name as a way back: "Back to Your home", not "Back to Home" (which reads like the app's first screen)
const BACK_NAMES = { "property/home": "Your home", "balance/accounts": "your account", "balance/assets": "your list of belongings" };
// any other kind in the address: the form set to it, under the heading for its sort (its own words, "A home or land" or
// "Roth (tax-free later)", do not fit inside "Add a ... account")
const addAs = (q) => ADD_AS[q] ? { type: ADD_AS[q].type ?? q, ...ADD_AS[q] } : ACCOUNT_TYPES[q] ? { type: q, title: wordsFor(q).title, hint: null } : null;

// the balance box of an account added for a file on Import (gap #33): it may be left empty
const balanceLater = (zero) => `Not sure now? Leave it empty: it is added at ${zero}, and you type the balance later.`;
// (no grey example in a box, smart guesses C6: grey means counted; the example is the name box's help line, "For example, ...")
const exampleOf = (hint) => (hint ? `For example, ${hint.replace(/^e\.g\. /, "")}.` : null);
const FIELDS = [
  { key: "name", label: "Account name", type: "text", required: true, help: exampleOf("e.g. Main checking") },
  { key: "type", label: "Type", type: "select", options: Object.keys(ACCOUNT_TYPES).map((value) => ({ value, label: typeName(value) })) },
  { key: "institution", label: "Bank or company", type: "text" },
  { key: "balance", label: "Current balance", type: "money", required: true, help: "for a loan or card, the amount still owed" },
  { key: "asOf", label: "Balance as of", type: "date" },
];
// Whose account: one of the people on the People page, saved as their id (the tax pages put an account's sales and
// contributions on its owner's return); "Both of us" (two adults; "Shared" with more) saves "". A name typed before this
// was a choice stays selectable. With one adult there is no "Both of us" (plain-words pass C10): the adult's choice saves ""
// as before (every page counts an account nobody owns as the one adult's), or their id when that is what is on file; with
// nothing to choose (one adult and no one else) the box is not shown and what is on file is kept (null here).
const ownerField = (plan, current) => {
  const people = plan.household?.people ?? [];
  const adults = people.filter((p) => p.role !== "dependent");
  const one = adults.length === 1 ? adults[0] : null;
  const opt = (p) => ({ value: p.id, label: p.name || "Unnamed" });
  const options = one ? [{ value: current === one.id ? one.id : "", label: one.name || "Unnamed" }, ...people.filter((p) => p !== one).map(opt)]
    : [{ value: "", label: adults.length === 2 ? "Both of us" : "Shared" }, ...people.map(opt)];
  if (current && !people.some((p) => p.id === current)) options.push({ value: current, label: `${current} (typed before; choose a person)` });
  return options.length > 1 ? { key: "ownerId", label: "Whose account", type: "select", options } : null;
};

/** The line under the label chips (one sentence per case): what carries the label and its subtotal. */
export function labelLine(t, money) {
  const n = `${t.count} account${t.count === 1 ? "" : "s"} labeled ${t.label}`;
  if (t.hasAssets && t.hasDebts) return `${n}: ${money(t.assets)} owned, ${money(t.liabilities)} owed, ${money(t.net)} in all.`;
  if (t.hasDebts) return `${n}: ${money(t.liabilities)} owed.`;
  return `${n}: ${money(t.assets)}.`;
}
/** Every balance counted is our guess (the hero says "A rough start", not "Partly", P1: a first account saved empty). */
const allOurs = (d) => (d.guessedAssets ?? 0) + (d.guessedLiabilities ?? 0) > 0 && Math.abs((d.guessedAssets ?? 0) - (d.assets ?? 0)) < 0.5 && Math.abs((d.guessedLiabilities ?? 0) - (d.liabilities ?? 0)) < 0.5;

/** The row in Over time that holds every saved total (pinned in qa/first-view-lib.mjs PINNED_TITLES, with its reason). */
export const TOTALS_TITLE = "Saved totals";
/**
 * The percent beside the change since the last saved total ("+11.7%"), or "": said only when it tells something. Not when
 * the earlier total was zero or below (a percent of nothing, or of a debt, reads wrong), not when it rounds under 0.1%, and
 * not above 100% (more than doubled is mostly accounts added since, not growth: the dollars say it, a1-P7). The figure is
 * compute's own `sinceLastPct`.
 */
export function changePercent(d, fmt) {
  const x = d.change?.sinceLastPct, was = (d.history ?? []).filter((h) => h.date === d.change?.since).pop()?.netWorth;
  if (typeof x !== "number" || !Number.isFinite(x) || !(Number(was) > 0)) return "";
  const shown = Math.round(Math.abs(x) * 1000) / 10;
  return shown < 0.1 || shown > 100 ? "" : `${x < 0 ? "-" : "+"}${fmt.pct(Math.abs(x), 1)}`;
}
/**
 * The line under the Net worth figure, one sentence per case (README "The numbers drawn"): our guesses first (never said as
 * settled fact), then the change since the last saved total with its percent, "No change", and with nothing saved before
 * today what the figure is.
 */
export function changeWords(d, { fmt, cur, savedToday = false }) {
  if (d.partlyGuessed) return allOurs(d) ? "A rough start, from our guesses. Type the real balances below." : "Partly our guesses. Type the real balances below.";
  if (!d.change) return savedToday ? "saved today" : "what you own minus what you owe";
  const tail = savedToday ? ", saved today" : "";
  if (Math.abs(d.change.sinceLast) < 0.5) return `No change since ${fmt.date(d.change.since)}${tail}`;
  const pc = changePercent(d, fmt);
  return `${fmt.signed(d.change.sinceLast, cur)} since ${fmt.date(d.change.since)}${pc ? ` (${pc})` : ""}${tail}`;
}
/**
 * What the small line by the Net worth figure draws: every total saved before today, oldest first, then today's figure:
 * [{ date, x (a day number, so the line keeps the real time between two saves), y }]. Fewer than two: nothing is drawn.
 */
export function historyPoints(d, today) {
  const day = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? "")); return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 864e5 : null; };
  const pts = (d.history ?? []).filter((h) => String(h.date) < String(today)).map((h) => ({ date: h.date, x: day(h.date), y: Number(h.netWorth) })).filter((p) => p.x !== null && Number.isFinite(p.y));
  return day(today) !== null && Number.isFinite(d.netWorth) ? [...pts, { date: today, x: day(today), y: d.netWorth }] : pts;
}
/** The status of the shut "Saved totals" row: how many, and the day of the last one ("6, last 11/1/2026"), so a person
 * deciding whether to save this month sees it under the button (a1-P8). */
export function savedStatus(history, fmt) {
  const list = history ?? [], last = list.map((h) => String(h.date ?? "")).filter(Boolean).sort().pop();
  return last ? `${list.length}, last ${fmt.date(last)}` : String(list.length);
}
/** The picture's words for a screen reader (and what "Hide amounts" covers): where the line starts and where it ends. */
export const historyWords = (pts, { fmt, cur }) => `Line of your net worth: from ${fmt.money(pts[0].y, cur)} on ${fmt.date(pts[0].date)} to ${fmt.money(pts[pts.length - 1].y, cur)} today.`;

export function render(root, ctx) {
  const { ui, fmt, store, derived, plan } = ctx;
  // worked out with today's date: "since" is the last point before today, and a point saved today says so as well
  const d = ctx.computeOf?.("balance/net-worth", { today: fmt.today() }) ?? derived;
  const savedToday = (d.history ?? []).some((h) => h.date === fmt.today());
  const cur = plan.meta.currency;
  // a price with its cents (an ounce of silver is a few dollars): "$2,400.00"
  const price = (n) => { try { return new Intl.NumberFormat("en-US", { style: "currency", currency: cur || "USD" }).format(Number(n) || 0); } catch { return `$${(Number(n) || 0).toFixed(2)}`; } };
  const q = ctx.route?.query ?? {};
  const fresh = ctx.route !== landedOn; landedOn = ctx.route;
  if (fresh) { oneOpen = false; oneTouched.clear(); }
  const asked = fresh ? addAs(q.add) : null;
  // an account added for a bank or app file on Import (the form the address opened): its name from the file, and its
  // balance can wait (gap #33)
  const forImport = !!asked && q.from === "import";
  const startName = forImport ? String(q.name ?? "").trim().slice(0, 60) : "";
  // the page to go back to after the save; Import is named by what comes next there
  const backKey = q.from === "import" ? "transactions/import" : q.back;
  // group/id, or group/id/<one more part> (Account detail opened at one account)
  const backMod = backKey && /^[a-z0-9-]+\/[a-z0-9-]+(\/[A-Za-z0-9_-]+)?$/.test(backKey) ? ctx.modules?.get(backKey.split("/").slice(0, 2).join("/")) : null;
  const backLink = backMod ? { href: `#/${backKey}`, label: backKey === "transactions/import" ? "Now import the bank file ›" : `Back to ${BACK_NAMES[backKey.split("/").slice(0, 2).join("/")] ?? backMod.title} ›` } : null;
  // ?edit=<id>: that account's form opens under its row once the list is drawn (p3-nw-edit-jump)
  const landedEdit = fresh && q.edit ? plan.accounts.find((a) => a.id === q.edit) ?? null : null;
  let editing = null;

  const empty = plan.accounts.length === 0;
  if (empty) {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "No accounts yet"),
      ui.h("p", { class: "lede" }, "Net worth is what you own minus what you owe; add each account with today's balance and this page tracks it over time."),
      ui.h("p", { class: "muted small" }, "Start with the big ones; you can add the rest later."),
    ));
  } else {
    // smart guesses C2 (spec 8.1): a guessed balance that is half or more of either side says so, never as settled fact
    const worth = ui.stat("Net worth", fmt.money(d.netWorth, cur), changeWords(d, { fmt, cur, savedToday }));
    // the numbers drawn (F-024): the saved totals and today as one small line under the sentence, only with a history to
    // draw (two points) and never from our guesses. A change under a twentieth of the figure stays nearly level.
    const pts = d.partlyGuessed ? [] : historyPoints(d, fmt.today());
    // (the tile is the card's whole width since the answer-first redraw: the picture fills it, "today" under its end; e3-P13)
    const pic = pts.length >= 2 ? line(pts, { label: historyWords(pts, { fmt, cur }), minSpan: 0.05, width: 240, height: 40, maxWidth: 2000 }) : null;
    // under the ends of the line, where it starts and "today": the stretch it covers is not the sentence's (a1-P1). Dates,
    // not amounts: Hide amounts leaves them, and the text-size choice grows them (--fs-xs)
    if (pic) worth.append(ui.h("div", { style: { marginTop: "8px" } }, pic,
      ui.h("div", { class: "muted", dataset: { spark: "ends" }, style: { display: "flex", justifyContent: "space-between", gap: "8px", fontSize: "var(--fs-xs)", marginTop: "2px" } },
        ui.h("span", {}, fmt.date(pts[0].date)), ui.h("span", {}, "today"))));
    // the answer first (p3-nw-first-view): the figure with its change, one sentence of what it is made of, and the rest one
    // quiet tap away ("2 more numbers"); the list follows, owned and owed apart
    const liq = cashLine(ctx, d, fmt, cur);
    root.append(ui.h("section", { class: "card", dataset: { nwHero: "" } }, worth,
      ui.h("p", { style: { margin: "12px 0 0" } }, ownOweWords(d, (n) => fmt.money(n, cur))),
      ui.h("div", { class: "folds", style: { marginTop: "8px" } }, part(ctx, { id: "numbers", kind: "more", n: 2, noun: "numbers", one: "number", says: "cash and invested", body: () => [ui.row(
        ui.stat(liq.label, liq.value, liq.sub),
        ui.stat("Invested for later", fmt.money(d.investable, cur), investedLine(d, fmt, cur))),
        liq.href ? ui.h("a", { href: liq.href, class: "small", style: { display: "inline-flex", alignItems: "center", minHeight: "44px" } }, "How long your cash would last \u203a") : null] }))));
  }

  const said = (card) => {
    if (pending?.card !== card) return null;
    if (card === "form" && pending.at && !placing) return null;   // a row's save: its line is drawn under that row (placeRowNote)
    // a row's save says the new answer when it moved (e3-P10): "House saved. Your net worth is now $302,100."
    const moved = typeof pending.worthWas === "number" && Number.isFinite(d.netWorth) && Math.abs(d.netWorth - pending.worthWas) >= 0.5 && !/net worth is now/i.test(pending.text);
    const n = ui.notice("ok", moved ? `${pending.text} Your net worth is now ${fmt.money(d.netWorth, cur)}.` : pending.text, pending.undo ? { undo: pending.undo, undone: pending.undone } : {});
    if (pending.at !== undefined) n.dataset.at = pending.at ?? "";
    if (pending.links?.length) n.append(ui.h("div", { class: "row", style: { marginTop: "8px" } }, ...pending.links.map((l) => ui.h("a", { class: l.filled ? "btn" : "btn secondary", href: l.href }, l.label))));
    pending = null; return n;
  };
  // The form stays open on the first visit; once accounts exist it folds behind a button
  // (design log 2026-09-15). Edit opens it filled in.
  let showForm = empty || !!asked;
  let shownNote = null;
  const formHost = ui.h("div");
  let placing = false;
  let closeEdit = null;          // takes away the form open under a row
  const rowEls = new Map();      // account id -> its record on a phone (the form opens under it; a removed row's green line goes after the one above)
  const editBtns = new Map();    // account id -> that record's Edit button (it says whether the form under the row is open)
  let underTable = false;        // the open form is under a row of the wide table (no Delete on that row: Remove is in the form)
  // host: the add form's place under the list, or the holder under a row whose Edit was tapped (ui.openUnder), for that account's own form
  const drawForm = (host = formHost) => {
    if (host === formHost) host.innerHTML = "";
    const n = said("form");
    if (n) { host.append(n); if (n.querySelector("a")) shownNote = n; }
    if (!showForm && !editing) {
      host.append(ui.h("div", { style: { marginTop: "12px" } }, ui.button("+ Add another account", () => { const c = closeEdit; closeEdit = null; editing = null; c?.(); showForm = true; drawForm(); }, { class: "secondary" })));
      return;
    }
    const values = editing ? { ...editing } : { type: asked?.type ?? "checking", asOf: fmt.today(), ...(startName ? { name: startName } : {}) };
    // (a row's own form opens under the row, which names it: no heading of its own; p3-nw-edit-jump). It is named for the
    // account all the same ("Change Chase checking", read by core/place.js as the old "Edit Chase checking" heading was), so
    // typing left in one row's form is kept for that account when another row is opened, and the notes name it (e3-P1)
    if (editing) { const sec = ui.h("section", { class: "nw-edit", "aria-label": `Change ${editing.name || "this account"}` }); host.append(sec); host = sec; }
    if (!editing) host.append(ui.h("h2", {}, asked?.title ?? "Add an account"));
    if (!editing && asked?.help) host.append(ui.h("p", { class: "muted small" }, asked.help));
    // the id the new account will have: the guess is worked out for it, and saved under it
    const newId = editing ? editing.id : ui.uid();
    const ourBalance = !!editing && isGuess(plan, `accounts[${editing.id}].balance`);
    // on Edit, a balance the person typed is never swapped for ours: its box stays required, as before C6 (fix F2, 2026-11-14:
    // cleared, it saved our $130,000 over a typed $500,000, with no word and no point in the history)
    const typedBalance = !!editing && !ourBalance && editing.balance !== null && editing.balance !== undefined && editing.balance !== "";
    if (ourBalance) host.append(ui.h("p", { class: "muted small" }, "This balance is our guess for now. Type the real one; left empty, it stays our guess."));
    // our guess for the balance box (C6, spec 12.1): by kind, for the owner chosen; a balance still ours is the figure the plan
    // counts now (it reopens grey, never as typed text). None for a file's account on Import (it waits at $0 instead)
    const guessFor = (type, ownerId) => {
      if (typedBalance || (forImport && !editing) || !ctx.guess || !applies(plan)) return null;
      if (ourBalance && type === editing.type) {
        const e = guessAt(plan, `accounts[${editing.id}].balance`);
        // its why is today's when today's figure is the one on file (as Add said it), else the figure is one we filled in earlier
        let fresh = null; try { fresh = ctx.guess(e.k, { path: e.path }); } catch { fresh = null; }
        return { key: e.k, value: e.v, unit: e.u ?? "total", sigma: e.s ?? null, dataAsOf: e.d ?? null, why: fresh && same(fresh.value, e.v, e.u ?? "total") ? fresh.why : "what we filled in for now" };
      }
      const key = balanceGuessKey(plan, type, newId);
      if (!key) return null;
      let first = null;
      try { first = ctx.guess(key, { path: balanceGuessPath(plan, type, newId, ownerId) }); } catch { first = null; }
      if (!first) return null;
      // worked out again with the account on file as the save leaves it (its kind, its owner, our figure, marked), on the path
      // the plan keeps it under: that is what settle counts after the save, so the grey figure is never one the plan then
      // moves (fix F1, round 2: a home for a household that owned none read $330,000 grey, and once it was on file, an
      // owner's, the plan counted $270,000). None when that reading gives none (the box is asked, as for a kind with no table)
      try {
        const draft = structuredClone(plan);
        const was = draft.accounts.find((a) => a?.id === newId);
        if (was) Object.assign(was, { type, ownerId: ownerId ?? "" }); else draft.accounts.push({ id: newId, name: "", type, ownerId: ownerId ?? "", balance: first.value, history: [] });
        markGuess(draft, `accounts[${newId}].balance`, first, fmt.today());
        return ctx.guess(key, { path: `accounts[${newId}].balance`, plan: draft });
      } catch { return null; }
    };
    const ask = ui.h("div");   // "was the old figure a typing mistake?", above the form
    host.append(ask);
    const save = (v, typo, g = null, kp = null, wk = null) => {
      const was = editing;
      const id = newId;
      // the green line is drawn where the form was (where the thumb is), with what comes next: the page that sent you here,
      // and for a new loan or card its rate and payment on Debts (a debt with neither is left out of every plan)
      const links = [];
      const rateLink = { href: `#/balance/liabilities/${encodeURIComponent(id)}${backMod && !backKey.startsWith("balance/liabilities") && /^[a-z0-9-]+\/[a-z0-9-]+$/.test(backKey) ? `?back=${backKey}` : ""}`, label: "Next: its rate and payment ›" };
      // sent from Debts: back there, straight to the new debt's rate and payment
      if (backLink && backKey.startsWith("balance/liabilities") && !was && isLiability(v.type)) links.push({ ...rateLink, filled: true });
      else {
        if (backLink) links.push({ ...backLink, filled: true });
        if (!was && isLiability(v.type)) links.push({ ...rateLink, filled: !backLink });
      }
      // a balance left as our guess is said with its figure (spec 9.4's words)
      // (the row says how to change it, "Our guess for now. Tap Edit to type the real one.": said once, P5)
      const ours = g ? ` Its balance is our guess for now: about ${fmt.money(Math.abs(g.value), cur)}.` : "";
      // a change of labels is said (gap next-60 #44); the list stays narrowed only if the record still carries that label
      const labelled = labelsNow === null ? "" : (() => { const ch = labelChange(was ? labelsOf(was) : [], labelsNow); return ch ? ` ${labelWords(ch)}` : ""; })();
      if (shownLabel && labelsNow !== null && !labelsNow.some((l) => sameLabel(l, shownLabel))) shownLabel = null;
      // another account of a kind kept as one figure lists that kind item by item again (gap next-60 #11)
      const unmark = !was ? sectionsOf(plan).find((s) => s.mode === "one" && s.key === sectionKey({ ...v, ownerId: v.ownerId ?? "" })) : null;
      const relisted = unmark ? ` ${addWords(unmark.name)}` : "";
      const specialText = kindWords(v, was, kp, labelled);
      pending = { card: "form", ...(was ? { at: was.id, worthWas: d.netWorth } : {}), links, text: specialText ? specialText : !was ? (v.later ? `${v.name} added at ${fmt.money(0, cur)} for now. When you know its balance, tap Edit beside it here.${labelled}${relisted}` : `${v.name} added.${ours}${labelled}${relisted}`) : typo ? `${v.name || was.name} corrected to ${fmt.money(Math.abs(Number(v.balance)), cur)}, with its history: no fall is shown.${labelled}` : `${v.name || was.name} saved.${ours}${labelled}` };
      const setLabels = (acc) => { if (!acc || labelsNow === null) return; if (labelsNow.length) acc.labels = labelsNow; else delete acc.labels; };
      // a mortgage balance of ours saved here becomes the person's: the tax and insurance its payment was read with stay in that
      // payment, so the payoff date does not jump (home.js escrowKept; fix round 1, 2026-11-11)
      const held = escrowBefore(plan, fmt.today());
      const mutate = (p) => {
        if (was) {
          const i = p.accounts.findIndex((a) => a.id === was.id);
          if (i >= 0 && g) {
            // left as our guess: the figure we count, marked; a guess is not a balance anyone saw, so no point goes in its history
            p.accounts[i] = { ...p.accounts[i], ...v, balance: g.value };
            markGuess(p, `accounts[${was.id}].balance`, g, fmt.today());
            setLabels(p.accounts[i]);
            applyKind(p.accounts[i], kp);
            applyWorked(p, p.accounts[i], wk);
          } else if (i >= 0) {
            const old = p.accounts[i];
            const moved = Number(v.balance) !== Number(old.balance);
            // a typing mistake is fixed where it stood (its points and the saved totals), never kept as a point
            if (moved && typo) { correctSlip(p, old.id, Number(v.balance)); p.accounts[i] = { ...p.accounts[i], ...v, balance: p.accounts[i].balance }; applyWorked(p, p.accounts[i], wk); markTyped(p, old.id, fmt.today()); setLabels(p.accounts[i]); applyKind(p.accounts[i], kp); return; }
            // a new balance is today's unless you dated it yourself; the old one stays a point on its own date
            if (moved) keepOnFile(p, old, v.asOf && v.asOf !== (old.asOf ?? "") ? v.asOf : fmt.today());
            p.accounts[i] = { ...p.accounts[i], ...v, ...(moved && (v.asOf ?? "") === (old.asOf ?? "") ? { asOf: fmt.today() } : {}) };
            // another currency, a share, a trust (worked.js): the terms, the rate (every account in it moves) and the balance from them
            const wr = applyWorked(p, p.accounts[i], wk);
            if (moved) markTyped(p, old.id, fmt.today()); else if (wr?.moved.length) totalsToday(p);
            // saved from the form, even unchanged, the balance is the person's: it is no longer our guess (spec S2)
            clearGuess(p, `accounts[${old.id}].balance`);
            escrowKept(p, held, fmt.today());
            setLabels(p.accounts[i]);
            applyKind(p.accounts[i], kp);
          }
        }
        else {
          const { later, ...typed } = v;
          p.accounts.push({ id, ...typed, ...(g ? { balance: g.value } : {}), history: [] });
          if (g) markGuess(p, `accounts[${id}].balance`, g, fmt.today());
          setLabels(p.accounts.at(-1));
          applyKind(p.accounts.at(-1), kp);
          if (applyWorked(p, p.accounts.at(-1), wk)?.moved.length) totalsToday(p);
          if (unmark) unmarkOnAdd(p, p.accounts.at(-1));
        }
      };
      // another currency, a share, a trust: the green line says what the balance is worked from (R7), worked out on a copy first
      if (!specialText && wk) pending.text = workedSaid(v, was, wk, id, labelled, relisted, mutate);
      // gold and silver by weight, a private investment, another currency, a share, a trust: the green line has Undo (every other
      // save stays as it was)
      if (kp || wk) {
        let undo = null;
        const name = v.name || was?.name || "";
        // (a rate changed with it: the rate goes back too, and every account in that currency)
        const rated = wk?.rateSet && wk.before.rate !== null ? ` and the ${currencyName(wk.rateSet.code, 1)} rate are` : " is";
        pending.undo = () => undo?.();
        pending.undone = (res) => { pending = { card: "form", text: ui.undoneWords(res, was ? `Undone: ${name}${rated} back as ${rated === " is" ? "it was" : "they were"}.` : `Undone: ${name} is off your list${rated === " is" ? "" : `, and the ${currencyName(wk.rateSet.code, 1)} rate is back as it was`}.`) }; };
        if (kp?.private && !was) privOpen = true;   // the row where its amounts go opens once, under the list
        undo = ui.undoable(store, mutate);
      } else store.update(mutate);
      // done with what the address asked: Back or Reload must not open an empty "Add a loan or card" again (walk 2026-11-11);
      // the history entry is replaced, so no page change happens
      if (q.add || q.edit) {
        const keep = Object.entries(q).filter(([k]) => k !== "add" && k !== "edit").map(([k, x]) => `${encodeURIComponent(k)}=${encodeURIComponent(x)}`).join("&");
        try { history.replaceState(history.state, "", `#/balance/net-worth${keep ? `?${keep}` : ""}`); } catch { /* not allowed: Back reopens the form, nothing worse */ }
      }
      editing = null;
    };
    const w = wordsFor(values.type);
    const g0 = guessFor(values.type, values.ownerId ?? "");
    if (ourBalance) values.balance = null;
    // an account in another currency or only partly yours: its box holds the whole, in its own currency (worked.js)
    const wasWorked = editing ? workedOf(plan, editing) : null;
    if (wasWorked && wasWorked.full !== null) values.balance = wasWorked.full;
    const fields = FIELDS.map((f) => f.key === "name" ? { ...f, label: w.name, ...(!editing && asked?.hint ? { help: exampleOf(asked.hint) } : editing ? { help: null } : {}) }
      : f.key === "balance" && forImport && !editing ? { ...f, label: w.balance, required: false, help: balanceLater(fmt.money(0, cur)) }
      // (where our guesses apply, the box's grey figure and its line say what it is: "for a loan or card, the amount still owed" goes,
      // the box's own name already says "What you owe now" for a loan or card)
      : f.key === "balance" ? { ...f, label: w.balance, help: (ctx.guess && applies(plan)) || isLiability(values.type) || w === WORDS.thing ? null : f.help, guess: g0 }
      : f.key === "asOf" && w !== WORDS.asset ? { ...f, label: w === WORDS.thing ? "Worth that on" : "Owed that on" }
      : f.key === "institution" ? (w.institution ? { ...f, label: w.institution } : null) : f).filter(Boolean);
    // gold and silver by weight, a private investment (gap list, next 60, item 45): their boxes come right after Type, hidden
    // unless Type is "Something else I own" (showKind below), so every other kind's form says and saves what it did
    fields.splice(fields.findIndex((f) => f.key === "type") + 1, 0, ...KIND_FIELDS);
    const mo = editing ? metalOf(editing) : null;
    const kindStart = { kindOf: editing ? kindOfAccount(editing) : "", weight: mo?.weight ?? null, unit: mo?.unit ?? "oz", price: mo ? mo.price : null, promised: editing && isPrivate(editing) ? promisedOf(editing) || null : null };
    // a trust's account: "Whose account" holds whose it was before the trust (shown again once the trust's name is cleared)
    if (!empty && editing && trustOf(editing) && typeof editing.ownerBeforeTrust === "string") values.ownerId = editing.ownerBeforeTrust;
    const owner = ownerField(plan, values.ownerId);
    // your own labels (gap next-60 #44): not asked on the first account (the empty page's first view stays as it was)
    const known = planLabels(plan);
    const askLabels = !empty;
    // another currency, a part share, a trust (gap next-60 #18, #19): asked from the second account on, as the labels
    const askWorked = !empty;
    let labelsNow = null;   // what Save writes: null = the form had no labels box (nothing changes)
    if (askLabels && editing) values.labelsText = labelsOf(editing).join(", ");
    const start = { ownerId: "", ...values, ...kindStart, ...(askWorked ? workedStart(plan, editing) : {}) };
    // cleared on Edit, a typed balance is asked for again with the way back in view (P5, round 2: "Type an amount first." alone)
    const keepWords = typedBalance ? `Type the ${w === WORDS.debt ? "amount owed" : w === WORDS.thing ? "value" : "balance"}, or tap Cancel to keep ${wasWorked?.code && wasWorked.full !== null ? ownMoney(wasWorked.code, Math.abs(wasWorked.full)) : fmt.money(Math.abs(wasWorked?.full ?? (Number(editing.balance) || 0)), cur)}.` : null;
    const theForm = ui.form([...fields.map((f) => (keepWords && f.key === "balance" ? { ...f, missing: keepWords } : f)), ...(owner ? [w === WORDS.asset ? owner : { ...owner, label: "Whose it is" }] : []), ...(askWorked ? workedFields(plan) : []), ...(askLabels ? [LABELS_FIELD] : [])], start, (typed0, meta) => {
      // the labels box is read apart: Save writes `labels` (or takes it off), never the box's text; the kind's boxes are read
      // apart too (kindPatch): only for "Something else I own", and they never go on the account as they are typed
      const { labelsText, kindOf, weight, unit, price, promised, currency, rate, rateOn, shareOf: sharePick, sharePct, trust, ...typed } = typed0;
      if (askLabels) { const r = readLabels(labelsText, known); if (r.error) return ui.fieldError(theForm.querySelector('[name="labelsText"]'), r.error); labelsNow = r.list; }
      // no "Whose account" box (one adult): the owner saved is what the box would have held, as before
      let v = owner ? typed : { ...typed, ownerId: start.ownerId ?? "" };
      const kk = kindPatch(v, { kindOf, weight, unit, price, promised });
      if (kk === false) return false;
      if (kk?.error) return ui.fieldError(theForm.querySelector(`[name="${kk.field}"]`), kk.error);
      const kp = kk?.kp ?? null;
      if (kk?.balance !== undefined) v = { ...v, balance: kk.balance, asOf: v.asOf || fmt.today() };
      // another currency, a part share, a trust: the whole typed is worked into the balance (worked.js); null = none of it
      const wk = askWorked ? workedPatch(v, kp, { currency, rate, rateOn, sharePick, sharePct, trust }) : null;
      if (wk?.error) return ui.fieldError(theForm.querySelector(`[name="${wk.field}"]`), wk.error);
      if (wk?.worked) v = { ...v, balance: wk.dollars };
      // a trust owns it: saved as joint (ownerId ""), and whose it was is kept, for the day the trust's name is cleared
      if (wk?.trust) { wk.ownerWas = v.ownerId ?? ""; v = { ...v, ownerId: "" }; }
      // the balance box left empty over our grey figure: that guess, for the kind and owner the form holds now
      const g = meta?.guessed?.has("balance") ? guessFor(v.type, v.ownerId ?? "") ?? meta.guess.balance : null;
      if (g) { save({ ...v, balance: g.value }, false, g, kp, wk); return; }
      // added for a file on Import with the balance left empty: $0 for now, with no date (it is not a balance anyone saw)
      if (forImport && !editing && (v.balance === null || v.balance === undefined || v.balance === "")) v = { ...v, balance: 0, asOf: "", later: true };
      // a new figure that looks like the old one with a key slipped (115,000 for 11,500): ask once which it was (never about our
      // guess: nobody typed it, so it cannot be a slip, F3)
      // (an account in another currency or partly yours: the whole is compared, in its own currency, while its terms stay the same)
      const slipWas = wk?.worked ? (wk.sameTerms ? fullOnFile(plan, editing) : null) : editing?.balance;
      const slipNow = wk?.worked ? wk.full : v.balance;
      const slipMoney = (n) => (wk?.worked && wk.code ? ownMoney(wk.code, Math.abs(Number(n))) : fmt.money(Math.abs(Number(n)), cur));
      if (editing && !ourBalance && slipWas !== null && looksLikeSlip(slipWas, slipNow)) {
        const wrong = slipMoney(slipWas), right = slipMoney(slipNow);
        // "it changed" is the default answer (a real change can look like a slip); the other rewrites the history (review 2026-11-02)
        ask.replaceChildren(ui.notice("warn", `${wrong} on file, ${right} typed. Did it change, or was ${wrong} a typing slip?`),
          ui.h("div", { class: "row" },
            ui.button("It changed", () => save(v, false, null, kp, wk)),
            ui.button(`${wrong} was a mistake`, () => save(v, true, null, kp, wk), { class: "secondary" }),
            ui.button("Let me fix what I typed", () => { ask.replaceChildren(); ask.style.marginBottom = ""; const box = host.querySelector('input[name="balance"]'); box?.focus(); box?.select?.(); }, { class: "secondary" })),
          ui.h("p", { class: "muted small" }, "A mistake on file is fixed in the history too, so net worth does not show a fall (or a jump) that never happened."));
        ask.style.marginBottom = "16px";
        ask.scrollIntoView({ behavior: "smooth", block: "center" });
        return false;   // keep the form as typed behind the question
      }
      save(v, false, null, kp, wk);
    }, { submitLabel: editing ? "Save changes" : asked && w !== WORDS.asset ? w.submit : "Add account", resetAfter: !editing, onCancel: editing ? () => { const c = closeEdit; closeEdit = null; editing = null; c?.(); } : !empty ? () => { editing = null; showForm = false; drawForm(); } : null });
    host.append(theForm);
    // the row's own Remove, under its form (p3-nw-delete-no-undo): at once, with Undo in the green line where the row stood
    // (a phone row has Delete on its own name line, design log 2026-09-15: one place for one action, so Remove is here only
    // under a row of the wide table, which has Edit alone)
    if (editing && underTable) { const a = editing; host.append(ui.h("p", { style: { marginTop: "12px" } }, ui.button(`Remove ${a.name || "this account"}`, () => removeAccount(a), { class: "danger" }))); }
    if (askLabels) labelPicks(ui, theForm, known);
    // another kind picked under Type: the boxes' words follow it
    const typeSel = host.querySelector('select[name="type"]');
    typeSel?.addEventListener("change", () => {
      const x = wordsFor(typeSel.value);
      const lab = (k) => host.querySelector(`[name="${k}"]`)?.closest("label");
      const set = (k, t) => { const l = lab(k)?.querySelector(".field-label"); if (l && t) l.textContent = t; };
      set("name", x.name); set("balance", x.balance);
      // (hidden for a thing; its inline display too, as base.css's flex label outranks the hidden attribute)
      if (lab("institution")) { set("institution", x.institution ?? WORDS.asset.institution); lab("institution").hidden = !x.institution; lab("institution").style.display = x.institution ? "" : "none"; }
      showKind();   // (first: a kind's guess, set next, decides whether the worth box is asked)
      ui.setGuess?.(theForm, "balance", guessFor(typeSel.value, ownerSel?.value ?? start.ownerId ?? ""));
      showWorked();   // (last: the balance box's words and sign follow another currency or a share, and lose our guess)
    });
    // "What it is" (only for "Something else I own"): gold or silver ask the weight and the price of one ounce in place of the
    // worth (the worth is worked out from them); a private investment asks what is still promised. Hidden boxes are not asked.
    const kindSel = host.querySelector('select[name="kindOf"]');
    const balBox = host.querySelector('input[name="balance"]');
    const balRequired = !!balBox?.required;
    const kLab = (key) => host.querySelector(`[name="${key}"]`)?.closest("label");
    const asOf0 = kLab("asOf")?.querySelector(".field-label")?.textContent ?? null;
    let balHidden = false, asOfSet = false;   // what showKind changed, so it is put back for another Type
    function showKind() {
      const t = typeSel?.value ?? values.type;
      const k = t === "other_asset" ? kindSel?.value ?? "" : "";
      const metal = k === "gold" || k === "silver";
      // (a label is a flex box in base.css, which outranks the hidden attribute: the inline display hides it in a browser)
      const hide = (key, h) => { const l = kLab(key); if (l) { l.hidden = h; l.style.display = h ? "none" : ""; } };
      const set = (key, text) => { const l = kLab(key)?.querySelector(".field-label"); if (l && text && l.textContent !== text) l.textContent = text; };
      hide("kindOf", t !== "other_asset");
      for (const key of ["weight", "unit", "price"]) hide(key, !metal);
      hide("promised", k !== "private");
      // gold or silver: the worth is worked out, so its box goes (and is not asked); any other choice puts it back as it was
      if (metal !== balHidden) { hide("balance", metal); if (balBox) balBox.required = metal ? false : balRequired; balHidden = metal; }
      if (t === "other_asset") {
        set("weight", `How much ${k === "silver" ? "silver" : "gold"}`);
        set("asOf", metal ? "Price as of" : "Worth that on"); asOfSet = true;
        set("balance", k === "private" ? "What it is worth now" : WORDS.thing.balance);
      } else if (asOfSet) { set("asOf", asOf0); asOfSet = false; }
    }
    kindSel?.addEventListener("change", () => { showKind(); showWorked(); });
    showKind();
    // a retirement account's guess is its owner's: it follows "Whose account"
    const ownerSel = host.querySelector('select[name="ownerId"]');
    ownerSel?.addEventListener("change", () => { ui.setGuess?.(theForm, "balance", guessFor(typeSel?.value ?? values.type, ownerSel.value)); showWorked(); });
    // Another currency, a part share (worked.js): the rate and its day show only with a currency, the exact share only with
    // "Another share"; the balance box asks the whole in that currency ("Current balance, in euros (all of it)", its sign "EUR")
    // and our dollar guess leaves it (a guess in dollars is no balance in euros). Back to dollars and all of it: as it was.
    const wbox = (k) => host.querySelector(`[name="${k}"]`);
    const signEl = wbox("balance")?.parentNode?.querySelector?.(".money-sign") ?? null;
    const sign0 = signEl?.textContent ?? "$", pad0 = balBox?.style?.paddingLeft ?? "";   // (a code is wider than "$": its box leaves it room)
    let wasWorkedNow = false;
    function showWorked() {
      if (!askWorked || !wbox("currency")) return;
      const code = wbox("currency").value || "", pick = wbox("shareOf")?.value || "";
      const hide = (key, h) => { const l = kLab(key); if (l) { l.hidden = h; l.style.display = h ? "none" : ""; } };
      hide("rate", !code); hide("rateOn", !code); hide("sharePct", pick !== "own");
      showOwner();
      if (code) {
        const help = kLab("rate")?.querySelector(".help"); if (help) help.textContent = rateHelp(code, plan);
        // the plan's rate for it, when it has one and nothing is typed yet
        const r = rateOf(plan, code);
        if (r && !wbox("rate").value) { wbox("rate").value = String(r.rate); if (r.asOf && !wbox("rateOn").value) wbox("rateOn").value = r.asOf; }
      }
      const part = pick !== "";
      // under the balance box, one line on what to type there (its name stays as drawn)
      const said = code && part ? `Type the whole balance, in ${currencyName(code)}: only your share counts.` : code ? `Type it in ${currencyName(code)}.` : part ? "Type the whole balance: only your share counts." : "";
      const lb = kLab("balance");
      let note = lb?.querySelector?.(".worked-note") ?? null;
      if (lb && said && !note) { note = ui.h("small", { class: "help worked-note" }); lb.append(note); }
      if (note) { if (said) note.textContent = said; else note.remove(); }
      if (signEl) { signEl.textContent = code || sign0; if (balBox) balBox.style.paddingLeft = code ? `${20 + code.length * 11}px` : pad0; }
      const now = !!code || part;
      if (now) ui.setGuess?.(theForm, "balance", null);
      else if (wasWorkedNow) ui.setGuess?.(theForm, "balance", guessFor(typeSel?.value ?? values.type, ownerSel?.value ?? start.ownerId ?? ""));
      wasWorkedNow = now;
    }
    for (const k of ["currency", "shareOf"]) wbox(k)?.addEventListener("change", showWorked);
    // A trust: not asked for a 401(k), an IRA, a Roth or an HSA (worked.js NO_TRUST_TYPES: held in one person's name); while a
    // trust's name is typed, "Whose account" is not asked (the trust owns it; whose it was comes back if the name is cleared)
    function showOwner() {
      if (!askWorked || !wbox("trust")) return;
      const hide = (key, h) => { const l = kLab(key); if (l) { l.hidden = h; l.style.display = h ? "none" : ""; } };
      const asks = trustAsked(typeSel?.value ?? values.type);
      hide("trust", !asks);
      hide("ownerId", asks && !!String(wbox("trust").value ?? "").trim());
    }
    wbox("trust")?.addEventListener("input", showOwner);
    showWorked();
  };
  drawForm();

  /**
   * What the form's kind boxes save (gap list, next 60, item 45), for the account `v` the form holds now: null for every
   * kind but "Something else I own" when the account had no such details (nothing changes); else { kp: { metal?, private?,
   * drop }, balance? (gold or silver: ounces x the price of one ounce) }, { field, error } for an empty box it needs, or
   * false when a private investment's amounts would be lost and the person says no.
   */
  function kindPatch(v, { kindOf, weight, unit, price, promised }) {
    const k = v.type === "other_asset" ? kindOf || "" : "";
    const hadMetal = !!editing && isMetal(editing), hadPrivate = !!editing && isPrivate(editing);
    if (k === "gold" || k === "silver") {
      if (!(Number(weight) > 0)) return { field: "weight", error: NEED_WEIGHT(k) };
      if (!(Number(price) > 0)) return { field: "price", error: NEED_PRICE };
      const metal = { kind: k, weight: Number(weight), unit: unit === "g" ? "g" : "oz", price: Number(price) };
      return { kp: { metal, drop: ["private"] }, balance: metalValue(metal) };
    }
    if (k === "private") {
      const pv = { ...(hadPrivate ? structuredClone(editing.private) : { flows: [] }) };
      if (Number(promised) > 0) pv.promised = Math.round(Number(promised) * 100) / 100; else delete pv.promised;
      return { kp: { private: pv, drop: ["metal"] } };
    }
    if (!hadMetal && !hadPrivate) return null;
    const n = hadPrivate ? flowsOf(editing).length : 0;
    if (n && !ui.confirm(`${editing.name} has ${n} ${n === 1 ? "amount" : "amounts"} put in or paid back on file. Saved as something else, ${n === 1 ? "it is" : "they are"} no longer kept. Save it anyway?`)) return false;
    return { kp: { drop: ["metal", "private"] } };
  }
  /**
   * What the form's boxes for another currency, a part share and a trust save (gap list, next 60, items 18 and 19; worked.js),
   * for the account `v` the form holds now (its balance as typed: the whole, in its own currency): null when none of it is
   * asked now or was on the account before (every other save is as it was); { field, error } for a box it needs; else
   * { worked, code, share, trust, before: { code, share, trust, rate }, rateSet: { code, rate, asOf } | null, full, dollars,
   * sameTerms }: `dollars` the balance worked out on the terms typed (the rate typed counts already).
   */
  function workedPatch(v, kp, { currency, rate, rateOn, sharePick, sharePct, trust }) {
    const was = editing;
    const code = currency && currency !== planCode(plan) && CURRENCIES.some((c) => c.code === currency) ? currency : null;
    let share = 1;
    if (sharePick === "own") {
      const x = Number(sharePct);
      if (sharePct === null || sharePct === undefined || sharePct === "" || !Number.isFinite(x)) return { field: "sharePct", error: "Type your share, for example 50 for half." };
      if (!(x > 0) || !(x < 1)) return { field: "sharePct", error: "Type a share above 0% and below 100%. All of it is yours? Pick \"All of it\" above." };
      share = x;
    } else share = SHARES.find((x) => x.value === sharePick)?.share ?? 1;
    const t = String(trust ?? "").replace(/\s+/g, " ").trim();
    if (t.length > 80) return { field: "trust", error: "Keep the trust's name to 80 letters or fewer." };
    // (a 401(k), an IRA, a Roth or an HSA: its trust box is not asked, and a name left in it is not saved)
    const trustName = t && trustAsked(v.type) ? spellTrust(t, plan) : null;
    const before = { code: was ? codeOf(plan, was) : null, share: was ? shareOf(was) : 1, trust: was ? trustOf(was) : null, rate: null };
    const worked = !!code || share < 1;
    if (!worked && !before.code && before.share === 1 && !trustName && !before.trust) return null;
    // gold or silver is worked from its weight and the price of an ounce, in dollars: not from a whole in another currency
    if (worked && kp?.metal) return { field: code ? "currency" : "shareOf", error: "Gold or silver counts at your price of an ounce: leave its currency and share as they are." };
    let rateSet = null, r = null;
    if (code) {
      r = Number(rate);
      if (rate === null || rate === undefined || rate === "" || !Number.isFinite(r)) return { field: "rate", error: `Type what 1 ${currencyName(code, 1)} is worth in ${currencyName(planCode(plan))}.` };
      if (!(r > 0)) return { field: "rate", error: "Type a rate above 0." };
      // a new rate is today's unless you dated it yourself (the day box still holding the old rate's day: today), as a balance is
      const now = rateOf(plan, code);
      const moved = !now || Math.abs(now.rate - r) > 1e-12;
      const on = !rateOn || (moved && now && rateOn === (now.asOf ?? "")) ? fmt.today() : rateOn;
      before.rate = now?.rate ?? null;
      if (moved || (now.asOf ?? "") !== on) rateSet = { code, rate: r, asOf: on };
    }
    if (worked && (v.balance === null || v.balance === undefined || v.balance === "")) return { field: "balance", error: code ? `Type its balance in ${currencyName(code)}.` : "Type the whole balance." };
    const full = worked ? Number(v.balance) : null;
    const terms = { type: v.type, balance: was?.balance ?? 0, ...(code ? { currency: code } : {}), ...(share < 1 ? { share } : {}) };
    const dollars = worked ? toBalance({ meta: { currency: planCode(plan) }, currencyRates: { [code ?? "_"]: { rate: r } } }, terms, full) : undefined;
    return { worked, code, share, trust: trustName, before, rateSet, full, dollars, sameTerms: worked && before.code === code && Math.abs(before.share - share) < 1e-12 };
  }
  /** The terms the form saved, on the account `acc` of the plan `p` (inside the save's update): the rate first (every account
   *  in that currency is priced again: setRate), then the currency, the share and the trust, then the balance from the whole
   *  typed (writeTyped). -> what setRate did, or null. */
  function applyWorked(p, acc, wk) {
    if (!acc || !wk) return null;
    const r = wk.rateSet ? setRate(p, wk.rateSet.code, wk.rateSet.rate, wk.rateSet.asOf) : null;
    if (wk.code) acc.currency = wk.code; else delete acc.currency;
    if (wk.share < 1) acc.share = wk.share; else delete acc.share;
    if (wk.trust) {
      acc.trust = wk.trust; acc.ownerId = "";
      if (wk.ownerWas) acc.ownerBeforeTrust = wk.ownerWas; else delete acc.ownerBeforeTrust;
    } else {
      // no trust (taken off): whose it was is in "Whose account" again, and saved from there
      delete acc.trust; delete acc.ownerBeforeTrust;
    }
    if (wk.worked) writeTyped(p, acc, wk.full); else delete acc.fullBalance;
    return r;
  }
  /** Today's saved totals, when there are some, follow balances a new rate moved (as markTyped does for a balance typed). */
  function totalsToday(p) {
    const i = (p.netWorthHistory ?? []).findIndex((h) => h?.date === fmt.today());
    if (i < 0) return;
    const t = worthOf(p, { today: fmt.today() });
    p.netWorthHistory[i] = { ...p.netWorthHistory[i], assets: t.assets, liabilities: t.liabilities, netWorth: t.netWorth };
  }
  /** The green line after such a save (R7), worked out on a copy of the plan: "Paris savings added. EUR 12,000 at $1.08 =
   *  $12,960.", what a new rate moved, net worth when other accounts moved, and the trust. */
  function workedSaid(v, was, wk, id, labelled, relisted, mutate) {
    const dry = structuredClone(plan);
    mutate(dry);
    const acc = dry.accounts.find((a) => a.id === id);
    const name = v.name || was?.name || "";
    const money0 = (n) => fmt.money(n, cur);
    const w = acc ? workedOf(dry, acc) : null;
    const head = w ? workedSavedWords(name, !was, w, money0, dry) : `${name} ${was ? "saved" : "added"}.`;
    const r = wk.rateSet ? { code: wk.rateSet.code, from: wk.before.rate, to: wk.rateSet.rate, moved: (dry.accounts ?? []).filter((a) => a.id !== id && codeOf(dry, a) === wk.rateSet.code).map((a) => ({ id: a.id, name: a.name || "An account", to: countedBalance(a) })) } : null;
    const rate = rateWords(r, money0, dry, id);
    const nw = rate && r.moved.length ? ` Net worth is now ${money0(worthOf(dry, { today: fmt.today() }).netWorth)}.` : "";
    return `${head}${rate}${nw}${trustWords(wk.before.trust, wk.trust, adultNames(plan))}${labelled}${relisted}`;
  }
  /** The green line after the form saves one of these kinds (null for every other save: its own words, as before). */
  function kindWords(v, was, kp, labelled) {
    if (!kp?.metal && !kp?.private) return null;
    const name = v.name || was?.name || "";
    if (kp.metal) return `${metalSaid(name, { ...metalOf({ type: "other_asset", metal: kp.metal, balance: v.balance }), value: v.balance }, !was, price, (n) => fmt.money(n, cur))}${labelled}`;
    if (!was) return `${name} added. Next: what you put in and when, under Private investments below.${labelled}`;
    return `${name} saved.${kp.private.promised ? ` Still promised: ${fmt.money(kp.private.promised, cur)}.` : ""}${labelled}`;
  }
  // a row's own form opens under the row (p3-nw-edit-jump), one at a time; the add form folds while it is open
  // A second tap on the row's Edit shuts it again (e3-P13); the Edit button says whether it is open (aria-expanded).
  const edit = (a, rowEl) => {
    const again = editing?.id === a.id && closeEdit;
    const c = closeEdit; closeEdit = null; editing = null; c?.();
    if (again) return;
    if (showForm && !empty && !asked) { showForm = false; drawForm(); }
    const at = rowEl ?? rowEls.get(a.id);
    if (!at?.parentNode) return;
    editing = a;
    underTable = /^tr$/i.test(at.tagName ?? "");
    const btn = underTable ? null : editBtns.get(a.id);
    const opened = (shut) => { btn?.setAttribute?.("aria-expanded", "true"); closeEdit = () => { btn?.setAttribute?.("aria-expanded", "false"); shut(); }; };
    if (at.parentElement) { opened(ui.openUnder(at, (holder) => drawForm(holder))); return; }
    // (a page drawn without a browser, the view tests: the same holder, put in by hand)
    const holder = ui.h(/^li$/i.test(at.tagName ?? "") ? "li" : "div", { class: "rec-form" });
    at.after(holder); drawForm(holder);
    opened(() => holder.remove?.());
  };
  // Remove: no pop-up; the account goes at once and the green line where it stood carries Undo (p3-nw-delete-no-undo)
  function removeAccount(a) {
    const name = a.name || "The account";
    const shown = rows.filter((x) => isLiability(x.type) === isLiability(a.type));
    const before = shown[shown.indexOf(shown.find((x) => x.id === a.id)) - 1]?.id ?? null;
    const c = closeEdit; closeEdit = null; editing = null; c?.();
    // (the line is set before the change: a store that draws the page again at once finds it)
    let undo = null;
    pending = { card: "list", at: before, group: isLiability(a.type) ? "owe" : "own", text: `${name} removed.`,
      // (the line after Undo is set before the plan is put back: a store that draws again at once finds it)
      undo: () => { const back = { card: "list", at: a.id, text: `${name} is back.` }; pending = back; const r = undo?.() ?? { done: 0, kept: 0 }; back.text = ui.undoneWords(r, back.text); return r; },
      undone: () => { } };
    undo = ui.undoable(store, (p) => { p.accounts = (p.accounts ?? []).filter((x) => x.id !== a.id); });
    if (!undo) pending = null;
  }
  const guessed = (a) => isGuess(plan, `accounts[${a.id}].balance`);
  const typeLabel = (a) => typeName(a.type);
  // Anything that counts against you (a loan, or an overdrawn asset) shows a minus in red (F-008).
  const balance = (a) => { const against = isLiability(a.type) || countedBalance(a) < 0; return ui.h("span", { class: against ? "bad" : "" }, (against ? "-" : "") + fmt.money(Math.abs(countedBalance(a)), cur)); };
  // your own labels (gap next-60 #44): chips narrow the list to one label and say its subtotal; the figures above stay the whole plan's
  const ownLabels = labelsIn(plan.accounts);
  if (shownLabel && !ownLabels.some((l) => sameLabel(l, shownLabel))) shownLabel = null;
  const pills = (a) => labelsOf(a).map((l) => ui.h("span", { class: "pill" }, l));
  // a row that holds its kind as one figure says so ("One figure for your savings accounts"; gap next-60 #11)
  const kinds = sectionsOf(plan);
  const oneLine = (a) => rowLine(plan, a, kinds);
  // gold or silver by weight, a private investment (gap list, next 60, item 45): the row says how its worth is made, or its own
  // return; null for every other row (which reads as before)
  const kindLine = (a) => {
    const m = metalOf(a);
    if (m) return metalLine(m, price, fmt.date);
    if (!isPrivate(a)) return null;
    const rr = rowRate(privateOf(a, { today: fmt.today() }));
    return `${a.asOf ? `as of ${fmt.date(a.asOf)}` : "no day typed"}${rr ? ` \u00b7 ${rr}` : ""}`;
  };
  const callsLine = (a) => (isPrivate(a) ? rowPromised(privateOf(a, { today: fmt.today() }), (n) => fmt.money(n, cur)) : "");
  // another currency, a part share, a trust (worked.js): the row says what its balance is worked from, and on a line of its own
  // who owns it; none for every other row (which reads as before): "EUR 12,000 at $1.08 = $12,960, rate of 11/17/2026" /
  // "Owned by Rivera Family Trust"
  const workedLines = (a) => {
    const wd = workedOf(plan, a), t = trustOf(a);
    return [wd ? `${lineOf(wd, (n) => fmt.money(n, cur), plan)}${wd.code && wd.rateAsOf && wd.rate !== null ? `, rate of ${fmt.date(wd.rateAsOf)}` : ""}` : null, t ? `Owned by ${t}` : null].filter(Boolean);
  };
  const rows = [...plan.accounts].filter((a) => !shownLabel || hasLabel(a, shownLabel)).sort((a, b) => Number(isLiability(a.type)) - Number(isLiability(b.type)) || Math.abs(b.balance) - Math.abs(a.balance));
  const redrawHere = () => (ctx.redraw ? ctx.redraw() : (root.replaceChildren(), render(root, ctx)));
  const filter = ownLabels.length ? ui.h("div", { dataset: { labels: "" } },
    labelChips(ui, ownLabels, shownLabel, (l) => { shownLabel = l; redrawHere(); }, "All accounts"),
    shownLabel ? ui.h("p", { class: "small" }, labelLine(labelTotals(plan, shownLabel), (n) => fmt.money(n, cur))) : null) : null;
  // Desktop: a table. Phone: one stacked record per account (tester F-002).
  const table = ui.h("div", { class: "only-wide" }, ui.table([
    { key: "name", label: "Account", render: (a) => (labelsOf(a).length || oneLine(a) || kindLine(a) || workedLines(a).length ? ui.h("span", {}, a.name ?? "", ...pills(a), oneLine(a) ? ui.h("div", { class: "muted small" }, oneLine(a)) : null, kindLine(a) ? ui.h("div", { class: "muted small" }, kindLine(a)) : null, ...workedLines(a).map((l) => ui.h("div", { class: "muted small" }, l)), callsLine(a) ? ui.h("div", { class: "small" }, callsLine(a)) : null) : (a.name ?? "")) },
    { key: "type", label: "Type", render: typeLabel },
    { key: "institution", label: "Bank or company" },
    { key: "balance", label: "Balance", align: "right", render: balance },
    { key: "asOf", label: "Balance as of", render: (a) => (guessed(a) ? "our guess for now" : fmt.date(a.asOf)) },
    // (its form opens under the table row; Remove is inside it, with Undo)
    { key: "actions", label: "", render: (a) => ui.button("Edit", (e) => edit(a, e?.currentTarget?.closest?.("tr")), { class: "secondary small" }) },
  ], rows, { empty: "No accounts yet. Add your first one below." }));
  // Phone record: the name with Edit and Delete on the first line, the kind and the amount on the second (the owner's choice,
  // design log 2026-09-15, Pass 2 round 4: B, both buttons kept, small, on the name line; docs/OPTIONAL.md R9 row 10). The
  // row itself is not a button: the two buttons are the only ways in, so a thumb that scrolls the list opens nothing. Edit
  // opens the row's form under it (a second Edit shuts it); Delete takes it off at once with Undo where it stood
  // (p3-nw-edit-jump, p3-nw-delete-no-undo). A date only when it is not the list's usual one (said once under the heading).
  // Owned and owed apart.
  const usual = usualDate(rows.filter((a) => !guessed(a)).map((a) => a.asOf));
  const rowSub = (a) => guessed(a) ? "Our guess for now. Tap Edit to type the real one." : kindLine(a) ?? (oneLine(a) ? `${oneLine(a)}${a.asOf ? `, as of ${fmt.date(a.asOf)}` : ""}` : a.asOf && a.asOf !== usual ? `as of ${fmt.date(a.asOf)}` : "");
  const record = (a) => {
    const name = a.name || "this account";
    const editBtn = ui.button("Edit", () => edit(a, li), { class: "secondary small", "aria-expanded": "false", "aria-label": `Edit ${name}` });
    const li = ui.h("li", { class: "nw-row" },
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, a.name),
        ui.h("span", { class: "rec-actions" }, editBtn, ui.button("Delete", () => removeAccount(a), { class: "danger small", "aria-label": `Delete ${name}` }))),
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-sub" }, [typeLabel(a), a.institution].filter(Boolean).join(" \u00b7 ")), ui.h("span", { class: "rec-value" }, balance(a))),
      rowSub(a) || pills(a).length ? ui.h("div", { class: "rec-sub" }, rowSub(a), ...pills(a)) : null,
      callsLine(a) ? ui.h("div", { class: "rec-sub" }, callsLine(a)) : null,
      ...workedLines(a).map((l) => ui.h("div", { class: "rec-sub" }, l)));
    rowEls.set(a.id, li); editBtns.set(a.id, editBtn);
    return li;
  };
  const owned = rows.filter((a) => !isLiability(a.type)), owedRows = rows.filter((a) => isLiability(a.type));
  const group = (title, list, key) => (list.length ? [ui.h("h3", { class: "nw-group" }, title), ui.h("ul", { class: "records", dataset: { group: key } }, list.map(record))] : []);
  const records = ui.h("div", { class: "only-narrow" },
    usual && rows.length > 1 ? ui.h("p", { class: "muted small", style: { margin: "0" } }, `Balances as of ${fmt.date(usual)}.`) : null,
    ...group("What you own", owned, "own"), ...group("What you owe", owedRows, "owe"));
  // the green line of a save or a removal goes where the row is (or stood): under the row above it, or first in its group
  const listNote = pending?.card === "list" ? pending : null;
  const placeAt = (n, at, key) => {
    if (!n) return;
    // the line IS the list item (no wrapper of its own): the shell keeps a line with Undo by its place among the page's own
    // nodes, so after a look at another page and Back it goes back where the row stood, not to the top (e3-P8)
    const li = asItem(ui, n, "nw-note");
    const prev = at ? rowEls.get(at) : null;
    if (prev?.parentNode) prev.after(li);
    else { const lists = [...(records.childNodes ?? [])].filter((x) => x?.dataset?.group); const ul = lists.find((x) => x.dataset.group === (key ?? "own")) ?? lists[0] ?? null; if (ul) ul.insertBefore(li, ul.firstChild ?? null); else records.append(li); }
  };
  if (listNote) placeAt(said("list"), listNote.at, listNote.group);
  if (pending?.card === "form" && pending.at) {
    placing = true; const at = pending.at, n = said("form"); placing = false;
    if (n && rowEls.has(at)) placeAt(n, at); else if (n) formHost.prepend(n);
    if (n?.querySelector("a")) shownNote = n;
  }
  // a debt typed here beside one Get started guessed: asked once on Our guesses for you, so it is not counted twice
  const twins = guessTwins(plan);
  if (twins.length) root.append(ui.h("ul", { class: "page-list" }, twins.map((t) => ui.h("li", {}, ui.h("a", { href: "#/overview/guesses", class: "muted" }, `Is ${t.twinName} the ${t.name.toLowerCase()} we guessed? Tell us, so it counts once ›`)))));
  root.append(ui.card(empty ? null : "Your accounts",
    said("accounts"),
    empty ? null : ui.h("p", {}, ui.h("a", { href: "#/balance/update", class: "btn secondary" }, "Update all balances at once")),
    empty ? null : filter,
    empty ? null : table, empty ? null : records,
    empty ? null : onePart(),
    formHost,
  ));

  // "Private investments" (gap list, next 60, item 45): one quiet row under the list, drawn only while one is on file
  const pp = privatePart();
  const wparts = workedParts();
  if (pp || wparts.length) root.append(ui.h("div", {}, parts(ctx, pp, ...wparts)));
  // the green line with its next steps, in view (on a small phone it sat under the top bar after the form folded away)
  if (shownNote) { const r = shownNote.getBoundingClientRect(); if (r.top < 70 || r.bottom > window.innerHeight) shownNote.scrollIntoView({ block: "start" }); }
  // landed here to add or change one thing: the form in view and its first box ready (the page scrolls itself, so the shell's
  // "a new address starts at the top" gives way)
  if (fresh && asked && !empty) {
    const h2 = formHost.querySelector("h2");
    h2?.scrollIntoView({ block: "start" });
    const box = formHost.querySelector('input[name="name"]');
    try { box?.focus({ preventScroll: true }); } catch { /* old browsers */ }
  }
  // opened at one account (?edit=): its form under its row, the row brought under the top bar and the balance box ready
  if (landedEdit) {
    // (drawn at once, so the form is there on the first draw; brought into view once the page is on the screen)
    edit(landedEdit);
    const li = rowEls.get(landedEdit.id);
    if (typeof window !== "undefined" && typeof document !== "undefined" && li?.getBoundingClientRect) setTimeout(() => {
      try {
        const bar = document.getElementById?.("topbar")?.getBoundingClientRect().bottom ?? 0;
        window.scrollTo({ top: Math.max(0, window.scrollY + li.getBoundingClientRect().top - bar - 8) });
        li.nextSibling?.querySelector?.('input[name="balance"]')?.focus({ preventScroll: true });
      } catch { /* an old browser */ }
    }, 0);
  }
  // "One figure or item by item" (gap next-60 #11; README): one quiet row under the list, drawn only while a kind of account can
  // be put together into one figure or is kept as one (a kind = one kind of account of one owner: Savings, Ana's 401(k)).
  // Inside: each such kind with its two chips; One figure asks first, in place, then replaces the rows with one (Undo);
  // Item by item keeps the one row as the first of the list. Nothing here is drawn for a plan with nothing to choose.
  function onePart() {
    const money = (n) => fmt.money(n, cur);
    const all = sectionsOf(plan, { all: true });
    const shown = all.filter((s) => s.count >= 2 || s.mode === "one" || oneTouched.has(s.key));
    const said = oneSaid; oneSaid = null;
    if (!said && !shown.some((s) => s.changes || oneTouched.has(s.key))) return null;
    const after = (dr) => worthOf(dr, { today: fmt.today() }).netWorth;
    const act = (s, mutate, words) => {
      oneOpen = true; oneTouched.add(s.key);
      let r = null, nw = d.netWorth;
      const undo = ui.undoable(store, (dr) => { r = mutate(dr); nw = after(dr); });
      if (!r) return;
      oneSaid = { text: words(r, nw), r, nw, undo };
    };
    const putTogether = (s) => act(s, (dr) => asOne(dr, s.key, fmt.today()), (r, nw) => doneWords(r, s, money, nw));
    const toItems = (s) => act(s, (dr) => itemize(dr, s.key), (r) => itemizeWords(r));
    // One figure asks first, in place; while it asks, its chip is the one lit (review 2026-11-16 P2: the old choice stayed lit and
    // the tap looked lost). "Keep them as they are", or a tap on the other chip, puts the block back as it was. Nothing is written.
    const block = (s) => {
      const host = ui.h("div", { dataset: { kind: s.key }, style: { display: "grid", gap: "8px" } });
      // the chip lit now keeps the focus when the block is drawn again under the finger (the tapped control is replaced)
      const lit = () => { try { host.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true }); } catch { /* old browsers */ } };
      const draw = (asking, focus = false) => {
        const ask = !asking ? null : ui.h("div", { style: { display: "grid", gap: "8px" } }, ui.h("p", {}, askWords(plan, s, money, d.netWorth)),
          ui.row(ui.button("Replace with one line", () => putTogether(s), { class: "secondary" }), ui.button("Keep them as they are", () => draw(false, true), { class: "secondary" })));
        const pick = (v) => {
          if (asking) return draw(false, true);      // the other chip while asking: the question goes, nothing changes
          if (v === "items") return toItems(s);
          if (!s.join.length) return putTogether(s);   // one row: only marked, nothing to replace
          draw(true, true);
        };
        host.replaceChildren(...[   // (a native replaceChildren writes a null as the word "null": left out)
          ui.h("p", {}, ui.h("strong", {}, s.name), ` \u00b7 ${sectionLine(s, money)}`),
          s.changes || oneTouched.has(s.key) ? choice(ctx, { id: `one-${s.key}`, label: `${s.name}: one figure or item by item`, value: asking ? "one" : s.mode, onPick: pick,
            presets: [{ value: "one", label: "One figure" }, { value: "items", label: "Item by item" }] }) : null,
          ...s.held.map((h) => ui.h("p", { class: "muted small" }, holdWords(h))),
          ask].filter(Boolean));
        if (focus) lit();
      };
      draw(false);
      return host;
    };
    const note = said ? ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: (res) => { oneOpen = true; oneSaid = { text: ui.undoneWords(res, oneUndone(said.r, money, said.nw)) }; } } : {}) : null;
    return ui.h("div", { class: "folds", style: { marginTop: "8px" } }, part(ctx, { id: "asOne", kind: "own", title: PART_TITLE, says: oneStatus(shown),
      open: !!said || oneOpen, body: [note, ui.h("p", {}, INTRO), ...shown.map(block)] }));
  }
  // ---- another currency, a part share, a trust (gap list, next 60, items 18 and 19; worked.js): drawn only while an account
  // has one. "How this is worked out": each rate with its day and its accounts, the accounts only partly yours, how to change a
  // rate and what is not covered. Each trust (at most three, so the card keeps to five rows): its accounts, its total, and what
  // this app does and does not do for it.
  function workedParts() {
    const money0 = (n) => fmt.money(n, cur);
    const list = Array.isArray(plan.accounts) ? plan.accounts : [];
    const inCur = list.filter((a) => codeOf(plan, a)), shared = list.filter((a) => shareOf(a) < 1);
    const codes = [...new Set(inCur.map((a) => codeOf(plan, a)))];
    const out = [];
    if (inCur.length || shared.length) {
      const body = [];
      for (const c of codes) {
        const r = rateOf(plan, c), names = inCur.filter((a) => codeOf(plan, a) === c).map((a) => a.name || "An account");
        body.push(ui.h("p", {}, `${r ? `1 ${currencyName(c, 1)} = ${rateMoney(r.rate, plan)}, ${r.asOf ? `your rate of ${fmt.date(r.asOf)}` : "your rate, with no day typed"}` : `${capital(currencyName(c))}: no rate on file yet`}, for ${names.length === 1 ? names[0] : `${names.length} accounts: ${names.join(", ")}`}. Each balance in ${currencyName(c)} times the rate is what counts here.`));
      }
      if (shared.length === 1) body.push(ui.h("p", {}, `Only your ${shareWords(shareOf(shared[0]))} of ${shared[0].name || "an account"} counts: its whole balance times your share.`));
      else if (shared.length) body.push(ui.h("p", {}, `Only your share counts for ${shared.length} accounts: ${shared.map((a) => `${a.name || "An account"} (your ${shareWords(shareOf(a))})`).join(", ")}. Each whole balance times your share is what counts here.`));
      if (codes.length) body.push(ui.h("p", { class: "muted small" }, CHANGE_RATE), ui.h("p", { class: "muted small" }, NOT_COVERED));
      out.push({ id: "worked", kind: "how", says: howStatus(plan, codes, shared.length), body });
    }
    for (const t of trustsOf(plan).slice(0, 3)) {
      const accts = list.filter((a) => trustOf(a)?.toLowerCase() === t.name.toLowerCase());
      out.push({ id: `trust-${t.ids[0]}`, kind: "item", title: t.name, says: money0(t.hasDebts ? t.net : t.assets), body: [
        ui.h("ul", { class: "records" }, accts.map((a) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, a.name || "An account"), ui.h("span", { class: "rec-value" }, balance(a)))))),
        ui.h("p", {}, t.hasDebts ? `In all: ${money0(t.assets)} owned and ${money0(t.liabilities)} owed, ${money0(t.net)} counted in your net worth.` : `In all: ${money0(t.assets)} of what you own.`),
        ui.h("p", { class: "muted small" }, `${trustCounted(adultNames(plan))} ${TRUST_WORDS}`),
      ] });
    }
    return out;
  }
  // ---- "Private investments": each one's own yearly return from its dated amounts, what it can still ask for, and the form
  // that adds money put in or paid back (private-fund.js; asked first and with Undo for a removal, Undo after an add)
  function privatePart() {
    const all = privatesOf(plan, { today: fmt.today() });
    if (!all.list.length) { privSaid = null; privOpen = false; return null; }
    const said = privSaid, open = !!said || privOpen;
    privSaid = null; privOpen = false;
    const m0 = (n) => fmt.money(n, cur);
    return { id: "private", kind: "item", title: "Private investments", says: privateStatus(all, m0), open: open ? true : undefined, holds: ["flowAmount", "flowDate"], body: () => privateBody(all, said) };
  }
  function privateBody(all, said) {
    const m0 = (n) => fmt.money(n, cur);
    const out = [];
    if (said) {
      // the list above the tapped button changes: the green line is brought under the top bar (ui.reveal)
      const n = ui.notice(said.error ? "error" : "ok", said.text);
      out.push(n, said.undo ? ui.row(ui.button("Undo", said.undo, { class: "secondary" })) : null);
      ui.reveal?.(n, { block: "start" });
    }
    const allLine = keepReadyAll(all, m0);
    if (allLine) out.push(ui.h("p", {}, ui.h("strong", {}, allLine)));
    for (const r of all.list) {
      out.push(ui.h("h3", {}, r.name), ui.h("p", {}, privateSentence(r, m0)));
      const st = staleLine(r);
      if (st) out.push(ui.h("p", { class: "small" }, st));
      const kr = keepReadyLine(r, m0);
      if (kr) out.push(ui.h("p", {}, ui.h("strong", {}, kr)));
      if (r.flows.length) {
        const shown = [...r.flows].reverse().slice(0, 10);
        out.push(ui.h("ul", { class: "records" }, shown.map((f) => ui.h("li", {},
          ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, flowTitle(f)), ui.h("span", { class: "rec-value" }, m0(f.amount))),
          ui.h("div", { class: "rec-foot" }, ui.button("Remove", () => takeOff(r, f), { class: "secondary small" }))))));
        if (r.flows.length > 10) out.push(ui.h("p", { class: "muted small" }, `and ${r.flows.length - 10} earlier amounts, counted above.`));
      }
    }
    const host = ui.h("div");
    drawFlowForm(host, all, all.list.some((r) => r.flows.length) && !privAdding);
    out.push(host, ui.h("p", { class: "muted small" }, HOW));
    return out;
  }
  // an amount taken off asks first, says the new return in green, and offers Undo
  function takeOff(r, f) {
    const m0 = (n) => fmt.money(n, cur);
    if (!ui.confirm(flowAsk(f, m0))) return;
    const dry = structuredClone(plan);
    removeFlow(dry, r.id, f.id);
    let undo = null;
    privSaid = { text: flowRemovedSaid(f, privateOf(dry.accounts.find((x) => x.id === r.id), { today: fmt.today() }), m0), undo: () => { privSaid = { text: FLOW_UNDONE }; undo?.(); } };
    undo = ui.undoable(store, (p) => { removeFlow(p, r.id, f.id); });
  }
  // "Add money in or out": open while nothing is typed, else behind an outlined "+ Add money in or out" (R20)
  function drawFlowForm(host, all, folded) {
    host.replaceChildren?.();
    if (folded) { host.append(ui.row(ui.button("+ Add money in or out", () => { privAdding = true; drawFlowForm(host, all, false); host.querySelector?.("input, select")?.focus?.({ preventScroll: true }); }, { class: "secondary" }))); return; }
    const m0 = (n) => fmt.money(n, cur);
    const list = all.list;
    const r = list.find((x) => x.id === privDraft?.inv) ?? list[0];
    const fields = [
      list.length > 1 ? { key: "inv", label: "Which one", type: "select", options: list.map((x) => ({ value: x.id, label: x.name })) } : null,
      { key: "flowKind", label: "What happened", type: "select", options: [{ value: "in", label: "You put money in" }, { value: "back", label: "It paid money back to you" }] },
      { key: "flowAmount", label: "How much", type: "money", required: true, min: 0, max: 1e10 },
      { key: "flowDate", label: "On", type: "date", required: true, max: fmt.today() },
      r.promised > 0 ? { key: "fromPromised", label: "It was money the fund asked for: take it off what is still promised", type: "checkbox" } : null,
    ].filter(Boolean);
    const values = { inv: r.id, flowKind: privDraft?.flowKind ?? "in", flowAmount: privDraft?.flowAmount ?? null, flowDate: privDraft?.flowDate ?? fmt.today(), fromPromised: privDraft?.fromPromised ?? true };
    const f = ui.form(fields, values, (v) => {
      const target = list.find((x) => x.id === (v.inv ?? r.id)) ?? r;
      const w = planFlow({ kind: v.flowKind, amount: v.flowAmount, date: v.flowDate }, { today: fmt.today() });
      if (!w.ok) {
        const box = f.elements?.[w.field === "amount" ? "flowAmount" : "flowDate"];
        if (box) return ui.fieldError(box, w.error);
        f.prepend(ui.notice("error", w.error));
        return false;
      }
      const fromPromised = !!v.fromPromised && w.flow.kind === "in" && target.promised > 0;
      const id = ui.uid();
      const dry = structuredClone(plan);
      addFlow(dry, target.id, w.flow, id, { fromPromised });
      let undo = null;
      privSaid = { text: flowAddedSaid(w.flow, privateOf(dry.accounts.find((x) => x.id === target.id), { today: fmt.today() }), m0, undefined, { fromPromised }), undo: () => { privSaid = { text: FLOW_UNDONE }; undo?.(); } };
      privAdding = false; privDraft = null;
      undo = ui.undoable(store, (p) => { addFlow(p, target.id, w.flow, id, { fromPromised }); });
    }, { submitLabel: "Add it", onCancel: all.list.some((x) => x.flows.length) ? () => { privAdding = false; privDraft = null; drawFlowForm(host, all, true); host.querySelector?.("button")?.focus?.(); } : undefined });
    // another investment: the form is drawn again for it (its tick follows what it still has promised), keeping what was typed
    f.elements?.inv?.addEventListener?.("change", () => { privDraft = { inv: f.elements.inv.value, flowKind: f.elements.flowKind?.value ?? "in", flowAmount: f.elements.flowAmount?.value ?? null, flowDate: f.elements.flowDate?.value ?? "", fromPromised: f.elements.fromPromised?.checked ?? true }; drawFlowForm(host, all, false); });
    host.append(ui.h("h3", {}, "Add money in or out"), f);
  }
  // "Your earlier plan" (gap #35): one quiet row in Over time, drawn only once a path kept by "Save today's totals"
  // is six months old. It reads the plan and writes nothing; without a kept path the page is as it was. While a kept path
  // is younger than that, one small line says from which day the comparison shows.
  function againstPart() {
    const longDay = (d) => fmt.parseDate(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
    const a = against(plan, fmt.today());
    if (!a) { const on = comingOn(plan, fmt.today()); return on ? ui.h("p", { class: "muted small", dataset: { path: "coming" } }, comingWords(on, longDay)) : null; }
    const m = (n) => fmt.money(Math.round(n), cur);
    const day = longDay(a.at);
    return part(ctx, { id: "path", kind: "how", title: "Your earlier plan", says: statusWords(a, m), body: () => [
      ui.h("p", {}, sentenceOf(a, fmt.today(), m)),
      a.staleFrom ? ui.h("p", {}, staleWords(a, longDay)) : null,
      a.staleFrom ? ui.row(ui.h("a", { href: "#/balance/update", class: "btn secondary" }, "Update my balances")) : null,
      ui.h("ul", { class: "records" },
        ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, "Where that plan put you by today"), ui.h("span", { class: "rec-value" }, m(a.expected)))),
        ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, a.staleFrom ? "Your savings on file" : "Your savings today"), ui.h("span", { class: "rec-value" }, m(a.now))))),
      ui.h("p", { class: "muted small" }, `Both are in today's dollars. Savings here are the money your retirement plan draws on: bank accounts, investments and retirement accounts. A home or a car is not counted.`),
      ui.h("p", { class: "muted small" }, `The earlier plan is the one this page kept when you saved your totals on ${day}. It assumed steady saving and steady growth, so a good or a bad stretch for investments moves this as much as your own saving does.`),
    ] });
  }
  const histOut = ui.h("div");
  // a saved total just removed: its row stays open on the redraw that follows (R17); read before the green line takes `pending`
  const keepTotals = pending?.card === "history" && pending.part === "totals";
  const histSaid = said("history");
  if (histSaid) { histOut.append(histSaid); if (!histSaid.querySelector("button")) setTimeout(() => histSaid.remove(), 4000); }
  const against0 = empty ? null : againstPart();
  const comingLine = against0?.dataset?.path === "coming" ? against0 : null, earlier = against0 && !comingLine ? against0 : null;
  const totalsPart = empty || d.history.length === 0 ? null : part(ctx, { id: "totals", kind: "more", title: TOTALS_TITLE, says: savedStatus(d.history, fmt),
    open: keepTotals || undefined, body: () => snapshots([...d.history].reverse()) });
  const overTime = empty ? null : ui.card("Over time",
    ui.h("p", { class: "muted small" }, "Save today's totals now and then (monthly is plenty). Each save becomes a point on your history; saving twice in one day just updates that day."),
    // one filled button on the screen: while the green line offers its filled way on, this one is outlined (review N3)
    ui.row(ui.button("Save today's totals", () => {
      // where today's retirement plan puts the savings in the years ahead, kept at most once a month (gap #35, path.js):
      // six months on, "Your earlier plan" below can say ahead or behind. Worked out before the save, written with it.
      const path = snapshotOf(plan, fmt.today());
      // the green line says so when this save keeps the plan too (a later day of a month that already has one keeps none;
      // nothing is promised about a few thousand dollars with no saving going in, which the comparison would pass over)
      pending = { card: "history", text: savedWords(wouldKeep(plan, path) && !tooSmall(plan, path, fmt.today())) };
      store.update((p) => {
      keepSnapshot(p, path);
      p.netWorthHistory = (p.netWorthHistory ?? []).filter((h) => h.date !== fmt.today());
      p.netWorthHistory.push({ date: fmt.today(), assets: d.assets, liabilities: d.liabilities, netWorth: d.netWorth });
      for (const a of p.accounts ?? []) { a.history = (a.history ?? []).filter((h) => h.date !== fmt.today()); a.history.push({ date: fmt.today(), balance: Number(a.balance) || 0 }); }   // per-account points feed investments/performance
    }); }, shownNote?.querySelector("a.btn:not(.secondary)") ? { class: "secondary" } : {})),
    histOut,
    comingLine,
    // the numbers drawn (F-024): the line by the Net worth figure shows the saved totals, so their dated figures and
    // Remove wait one tap away in a quiet row; "Your earlier plan" is the same card's other row
    totalsPart || earlier ? ui.h("div", { class: "folds", style: { marginTop: "8px" } }, totalsPart, earlier) : null,
  );
  if (overTime) root.append(overTime);
  // the way on: the pages next to this one, each the question it answers (p3-nw-first-view)
  const more = empty ? null : links(ctx, NEXT.filter((r) => !ctx.modules?.get || !!ctx.modules.get(r.href.slice(2))));
  if (more) root.append(more);
  root.append(ui.h("style", {}, "[data-page='balance/net-worth'] h3.nw-group { margin: 16px 0 0; font-size: var(--fs-sm); text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); } [data-page='balance/net-worth'] .records li.nw-note { border: 1px solid var(--ok); padding: 12px 14px; margin: 8px 0; }"));
  // the check-in's "save today's totals" step (#/balance/net-worth?at=history, MR-5): the Over time card in view, once per address
  if (fresh && q.at === "history" && !asked && !editing && overTime) overTime.scrollIntoView({ block: "start" });
  // a total saved on a bad day (a balance mistyped then) can be taken out; the accounts themselves are not touched
  function snapshots(list) {
    // at once, with Undo (p3-nw-delete-no-undo); the accounts themselves are not touched
    const drop = (h) => {
      let undo = null;
      pending = { card: "history", part: "totals", text: `The totals of ${fmt.date(h.date)} are removed. Your accounts are not changed.`, undo: () => { const back = { card: "history", part: "totals", text: `The totals of ${fmt.date(h.date)} are back.` }; pending = back; const r = undo?.() ?? { done: 0, kept: 0 }; back.text = ui.undoneWords(r, back.text); return r; },
        undone: () => { } };
      undo = ui.undoable(store, (p) => { p.netWorthHistory = (p.netWorthHistory ?? []).filter((x) => x.date !== h.date); dropSnapshot(p, h.date); });
      if (!undo) pending = null;
    };
    return ui.h("div", {},
      ui.h("div", { class: "only-wide" }, ui.table([
        { key: "date", label: "Date", render: (h) => fmt.date(h.date) },
        { key: "assets", label: "You own", align: "right", render: (h) => fmt.money(h.assets, cur) },
        { key: "liabilities", label: "You owe", align: "right", render: (h) => fmt.money(h.liabilities, cur) },
        { key: "netWorth", label: "Net worth", align: "right", render: (h) => fmt.money(h.netWorth, cur) },
        { key: "actions", label: "", render: (h) => ui.button("Remove", () => drop(h), { class: "danger small" }) },
      ], list)),
      ui.h("ul", { class: "records only-narrow" }, list.map((h) => ui.h("li", {},
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, fmt.date(h.date)), ui.h("span", { class: "rec-value" }, fmt.money(h.netWorth, cur))),
        ui.h("div", { class: "rec-sub" }, `You own ${fmt.money(h.assets, cur)} · you owe ${fmt.money(h.liabilities, cur)}`),
        ui.h("div", { class: "rec-foot" }, ui.button("Remove", () => drop(h), { class: "danger small" }))))));
  }
}

// Small line under "Invested for later": plain words at zero, no $0 parts otherwise.
function investedLine(d, fmt, cur) {
  if (!d.investable) return "nothing yet: retirement and investment accounts count here";
  const b = d.byTaxBucket;
  const parts = [];
  // (plain-words pass C10: "pre-tax" and "taxable" said as what they mean; the same three sums)
  if (b.deferred) parts.push(`${fmt.money(b.deferred, cur)} in retirement accounts, taxed when taken out`);
  if (b.free) parts.push(`${fmt.money(b.free, cur)} tax-free`);
  if (b.taxable) parts.push(`${fmt.money(b.taxable, cur)} in other investments`);
  return parts.join("; ");
}

/** The rows of "More on this" (p3-nw-first-view): each a question, never this page. */
const NEXT = [
  { href: "#/balance/liabilities", ask: "What do my debts cost?", says: "Debts" },
  { href: "#/balance/liquidity", ask: "How long would my cash last?", says: "Emergency fund" },
  { href: "#/balance/projection", ask: "What could I be worth in ten years?", says: "Net worth projection" },
  { href: "#/balance/statement", ask: "Can I print it all on one page?", says: "Balance sheet" },
];
/** The sentence under the Net worth figure: "You own $572,700 and owe $285,600." (nothing owed: "and owe nothing"). */
export function ownOweWords(d, money) {
  const owe = Number(d.liabilities) > 0.5 ? `owe ${money(d.liabilities)}` : "owe nothing";
  return Number(d.assets) > 0.5 ? `You own ${money(d.assets)} and ${owe}.` : `You own nothing on file yet and ${owe}.`;
}
/** The date most rows' balances are from (the list says it once); null when no date is shared by two rows. */
export function usualDate(dates) {
  const n = new Map();
  for (const x of dates) if (x) n.set(x, (n.get(x) ?? 0) + 1);
  let best = null, top = 1;
  for (const [x, c] of n) if (c > top || (c === top && best !== null && x > best)) { best = x; top = c; }
  return best;
}
/**
 * The cash tile in "2 more numbers" (p3-months-disagree): the same figure and words as Cash on hand (balance/liquidity's own
 * compute: cash you can use today and the months of bills it covers), so the two pages never say two things. Without that page's
 * answer (a stand-in kit), the old line: what is cash or easy to sell.
 */
export function cashLine(ctx, d, fmt, cur) {
  let q = null;
  try { q = ctx.computeOf?.("balance/liquidity", { today: fmt.today() }) ?? null; } catch { q = null; }
  if (!q || typeof q.now !== "number") return { label: "Cash or easy to sell", value: fmt.money(d.liquid, cur), sub: "cash, checking, savings and investments you could sell", href: null };
  const months = q.expenses && typeof q.runwayMonths === "number" ? `covers ${monthsNear(q.runwayMonths, q.targetMonths)} of the bills you have to pay` : null;
  const aside = q.earmarked > 0.5 ? `${fmt.money(q.earmarked, cur)} more is set aside for goals` : null;
  // the same clauses as Emergency fund's "Usable today" tile, so the parts add up to every cash account (nowAll = now + earmarked
  // + taxOwed), the total the Balance sheet shows (p3-cash-figures-differ)
  const tax = q.taxOwed > 0.5 ? `${fmt.money(q.taxOwed, cur)} more is this year's tax, not paid yet` : null;
  const all = typeof q.nowAll === "number" && Math.abs(q.nowAll - q.now) >= 0.5 ? `${fmt.money(q.nowAll, cur)} in all` : null;
  return { label: "Cash you can use today", value: fmt.money(q.now, cur), sub: [months, aside, tax, all].filter(Boolean).join("; ") || "cash, checking, savings", href: "#/balance/liquidity" };
}
