// modules/balance/liabilities/view.js -- DOM only. Totals, a tappable list of debts, and one
// form for the selected debt's rate and payments.
import { compute, HIGH_RATE, DTI_LINES, rentsHome, shownShare, renterLevel } from "./compute.js";
import { isGuess, guessAt, same, saveField, applies, debtKind, markGuess } from "../../../core/estimate/index.js";
import { twoDates, compute as computePayoff } from "../../debt/payoff/compute.js";
import { escrowBefore, escrowKept, answerEscrow, escrowSaid } from "../../overview/guesses/estimators/home.js";
import { monthsBetween } from "../../../core/math/dates.js";
import { parts, part } from "../../../core/ui/more.js";
import { progress, shares } from "../../../core/ui/spark.js";
import { addDebt, DEBT_CHIPS, chipType, defaultName } from "./add-debt.js";
import { balanceGuessKey, balanceGuessPath } from "../net-worth/compute.js";

// The shell re-renders after store.update, so a confirmation waits here for the next render.
let pending = null;
// "July 2030" from an ISO date (view-only wording, design log 2026-09-15).
const monthYear = (iso, locale) => { const d = new Date(`${String(iso).slice(0, 10)}T12:00:00`); return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString(locale, { month: "long", year: "numeric" }); };

// the address #/balance/liabilities/<id> opens that debt's form once; the redraw after a save has the same route object
let landedOn = null;
let pendingBack = null;   // { href, label }: "Back to Mortgage ›" on the green line after a save
// the short debt form on this page (d2 item 1): open or shut, the kind picked, and the Undo of the last add
let addOpen = false, addKind = "credit", pendingUndo = null;
// "Add another debt" open, and the kind picked, kept in this tab for an hour (d2-P10: a phone that reloads the page when you
// come back from the bank's app shut the form and put Credit card back, while its typing was kept): a per-tab convenience
const ADD_KEY = "planner.debts.addForm";
const readAdd = () => { try { const r = JSON.parse(sessionStorage.getItem(ADD_KEY) ?? "null"); return r && Date.now() - r.at < 3600000 && DEBT_CHIPS.some((c) => c.type === r.kind) ? r : null; } catch { return null; } };
const keepAdd = () => { try { if (addOpen) sessionStorage.setItem(ADD_KEY, JSON.stringify({ open: true, kind: addKind, at: Date.now() })); else sessionStorage.removeItem(ADD_KEY); } catch { /* not kept */ } };
let addRead = false;
/** For tests only: read the tab's memory of the form again on the next draw, as a reload does. */
export const _test = { reload() { addRead = false; addOpen = false; addKind = "credit"; oweNothing = false; } };
// "I owe nothing" on the empty page (d2-P8): the form folds behind "+ Add a debt" for this visit; nothing is written
let oweNothing = false;
/** The help under a box: the plain words always, our gray guess's line only while the box is empty (d2-P17: "Our guess"
 * stayed under figures the person had typed, as if the app doubted them). */
export const helpFor = (plain, guessLine, typed) => (typed || !guessLine ? plain : `${guessLine} ${plain}`);
/** Our rate guess said for the kind picked (d2-P17: under "Car loan" it read "the average bank rate on a two-year personal
 * loan"): the figure is the same table's, the words say what it is. */
export const CAR_RATE_WHY = "the average bank rate on a two-year loan, often higher than a car loan's: type yours if you know it";
/** A rate as it was typed: 3.75% stays 3.75%, 22.9% and 29% as typed (j2-F21, j2-F23: 3.75% showed as 3.8%). */
export const rateText = (fmt, r) => { const p = Math.round(Number(r) * 1e6) / 1e4; const digits = Math.abs(p - Math.round(p)) < 1e-9 ? 0 : Math.abs(p * 10 - Math.round(p * 10)) < 1e-6 ? 1 : 2; return fmt.pct(r, digits); };
/** The green line after the short form adds a debt (R7: the name and its figures back; our guesses named). */
export function addedWords(name, { owed, pay, rate }, guessed, money, pct) {
  const said = `${name} added: ${money(owed)} owed, ${money(pay)} a month at ${pct(rate)}.`;
  const w = [guessed.includes("owed") ? "what you owe" : null, guessed.includes("rate") ? "the rate" : null, guessed.includes("minPayment") ? "the payment" : null].filter(Boolean);
  if (!w.length) return said;
  const list = w.length === 1 ? w[0] : `${w.slice(0, -1).join(", ")} and ${w[w.length - 1]}`;
  return `${said} ${list[0].toUpperCase()}${list.slice(1)} ${w.length === 1 ? "is our guess" : "are our guesses"} for now: type the real ${w.length === 1 ? "one" : "ones"} when you have ${w.length === 1 ? "it" : "them"}.`;
}
/** The empty page's one sentence (d2 item 1). */
export const EMPTY_LEDE = "Add each card and loan. We work out when each one is gone and what the interest costs you.";
// a card has no loan length, start or security; a loan has no credit limit (j-debt-fixer D3: seven boxes for every debt,
// with Save below the screen)
const CARD_ONLY = new Set(["creditLimit"]), LOAN_ONLY = new Set(["termMonths", "startDate", "securedBy"]);
const fieldsFor = (type) => FIELDS.filter((f) => type === "credit" ? !LOAN_ONLY.has(f.key) : !CARD_ONLY.has(f.key))
  .map((f) => f.key === "creditLimit" ? { ...f, label: "Credit limit" } : f.key === "termMonths" ? { ...f, help: "for loans with a fixed term, e.g. 360 for a 30-year mortgage" } : f);
const FIELDS = [
  // (plain-words pass C10, SPEC 13.1: "Interest rate a year", "Payment a month"; the help keeps it the lender's minimum, and the
  // extra is on top of it, so no one types the two together. "Loan length in months" stays: it is the whole term counted from
  // "Started" (the guesses read the months left from the two), so "Months left to pay" would ask for another figure)
  // (smart guesses C6, spec 12.1: left blank, each is our guess, counted and marked; `required` holds only a box with no guess,
  // as for a plan outside the U.S., so a blank is never a silent 0 and never a refusal)
  { key: "rate", label: "Interest rate a year", type: "percent", required: true, min: 0, max: 100, help: "on the statement; type 22.9 for 22.9%" },
  { key: "minPayment", label: "Payment a month", type: "money", required: true, min: 0, help: "the minimum the lender asks for" },
  { key: "extra", label: "Extra you pay a month", type: "money", min: 0, help: "on top of that minimum; leave blank for none" },
  { key: "termMonths", label: "Loan length in months", type: "number", min: 0, step: "1", help: "for loans with a fixed term, e.g. 360 for a 30-year mortgage; leave blank for cards" },
  { key: "startDate", label: "Started", type: "date" },
  // (no grey example in the box, C6: grey means counted; the example is in the help line)
  { key: "securedBy", label: "What it is borrowed against", type: "text", help: "for example, the house or the car; leave blank if nothing" },
  { key: "creditLimit", label: "Credit limit (cards only)", type: "money", min: 0, help: "the Credit cards page shows how much of it you use" },
];
// a mortgage on the home you live in: is the tax and insurance in the payment? (2026-11-07: a payment typed from a statement
// usually holds them, and only what is left pays the loan off)
const ESCROW_FIELDS = (guess) => [
  { key: "escrowSaid", label: "Does this payment include property tax and home insurance?", type: "select", options: [{ value: "", label: "Choose one" }, { value: "yes", label: "Yes" }, { value: "no", label: "No, I pay them myself" }, { value: "unsure", label: "Not sure" }], help: "Most mortgage payments do: the lender keeps an escrow account and pays the two bills for you. Not sure? We count the usual amount in it, as our guess." },
  // (shown only under Yes: fix round 1, 2026-11-11; it sat under "No" with help that contradicted it, and a figure typed there was dropped)
  { key: "escrowMonthly", label: "Of that, tax and insurance a month (if you know it)", type: "money", min: 0, placeholder: guess ? `about ${Math.round(guess)}` : "", help: "On the statement as escrow. Blank: our guess of the usual amount." },
];

/** The one quiet row under the debts (F-024, the numbers drawn): its title is pinned in qa/first-view-lib.mjs. */
export const ENDS_TITLE = "When each debt ends";
/** Why a later debt ends sooner on the payoff plan: said inside the row, under the picture (it stood under the list). */
export const PLAN_WORDS = "On your payoff plan, each debt's payment moves onto the next one once it is paid off, so the later ones end sooner without paying more each month.";
/**
 * endsOf(rows, planMonths) -> what "When each debt ends" draws, or null when there is nothing to compare. Every debt still
 * owed, soonest first: `months` is compute's own (at the payment kept up); `planMonths(id, row)` gives { months, date } on
 * the payoff plan (debt/payoff), used when the plan ends the debt sooner, and for a debt whose own payment does not cover
 * its interest (`never`): the plan may still end that one, with the payments that move onto it. A `never` debt the plan
 * does not end either is `stuck` (a full red bar, after the dated ones); a debt with no rate or payment yet is `unknown`
 * (no bar, last). A paid-off debt is left out. Null with no end to draw, with fewer than two bars, and when the row would
 * hold too little to be worth a tap (two debts the plan does not shorten: their rows already say it; docs/OPTIONAL.md R14).
 * -> { list: [{ id, name, months (its own payment; Infinity when it never ends), plan (months on the payoff plan when
 *      sooner, else null), ends (the sooner of the two), date, share (of the longest bar), never, stuck, unknown }],
 *      longest, dated, shortened, never (how many are stuck), unknown, last (the debt that ends last) }
 */
export function endsOf(rows, planMonths = () => null) {
  const owed = (rows ?? []).filter((r) => r.owed > 0);
  const unknown = owed.filter((r) => !r.neverPaysOff && r.months === null);
  const drawn = owed.filter((r) => r.neverPaysOff || (Number.isFinite(r.months) && r.months > 0)).map((r) => {
    const pm = planMonths(r.id, r), on = Number.isFinite(pm?.months) && pm.months > 0;
    const base = { id: r.id, name: r.name, unknown: false };
    if (r.neverPaysOff) return { ...base, months: Infinity, plan: on ? pm.months : null, ends: on ? pm.months : Infinity, date: on ? pm.date ?? null : null, never: true, stuck: !on };
    const plan = on && pm.months < r.months ? pm.months : null;
    return { ...base, months: r.months, plan, ends: plan ?? r.months, date: (plan ? pm.date : null) ?? r.payoffDate ?? null, never: false, stuck: false };
  }).sort((a, b) => (a.ends === b.ends ? 0 : a.ends - b.ends));
  const dated = drawn.filter((x) => !x.stuck), stuck = drawn.filter((x) => x.stuck);
  if (!dated.length || drawn.length < 2) return null;
  const longest = Math.max(...dated.map((x) => (x.never ? x.plan : x.months)));
  const shortened = dated.filter((x) => x.plan !== null).length;
  // a debt only the plan ends (`rescued`) draws a red end after its months: every bar then shares the scale that leaves
  // room for that end (the longest plus a seventh of it), so each blue length is still its months (a1-P4)
  const rescued = dated.filter((x) => x.never).length, faded = dated.filter((x) => !x.never && x.plan !== null).length;
  const cap = rescued ? longest * 0.15 : 0, scale = longest + cap;
  const list = [...drawn.map((x) => ({ ...x, share: x.stuck ? 1 : (x.never ? x.plan : x.months) / longest })),
    ...unknown.map((r) => ({ id: r.id, name: r.name, months: null, plan: null, ends: null, date: null, never: false, stuck: false, unknown: true, share: null }))];
  if (list.length < 3 && !shortened) return null;
  return { list, longest, scale, cap, dated: dated.length, shortened, faded, rescued, never: stuck.length, unknown: unknown.length, last: dated[dated.length - 1] };
}
/** The row's status while it is shut, at most 20 characters: the last month ("all by Jun 2031"), or what stands in its way
 * ("1 never ends", "1 only on your plan": a debt that ends only because other payments move onto it). */
export function endsStatus(e, monthShort) {
  if (e.never) return e.never === 1 ? "1 never ends" : `${e.never} never end`;
  // a debt whose own payment never ends it: the last month holds only on the plan, so the status says that (a1-P3)
  if (e.rescued) return `${e.rescued} only on your plan`;
  if (e.unknown) return `${e.dated} of ${e.dated + e.unknown} have a date`;
  return e.last.date ? `all by ${monthShort(e.last.date)}` : "";
}
/** The words of one bar for a screen reader: what its length, and its faded or red end, say. `dur`: months as words. */
export function endsBarWords(x, e, dur) {
  if (x.stuck) return `${x.name}: never ends at this payment`;
  if (x.never) return `${x.name}: ${dur(x.plan)} on your payoff plan, never at this payment alone`;
  if (x.plan !== null) return `${x.name}: ${dur(x.plan)} on your payoff plan, ${dur(x.months)} without it`;
  return x.months === e.longest ? `${x.name}: ${dur(x.months)}, the longest of your debts` : `${x.name}: ${dur(x.months)}, ${Math.max(1, Math.round(x.share * 100))}% as long as your longest debt`;
}
/** The line under one bar. */
export function endsSubWords(x, dur) {
  if (x.stuck) return "The payment does not cover the interest.";
  if (x.unknown) return "Add its rate and payment above.";
  if (x.never) return `${dur(x.plan)} from now; never at this payment alone`;
  return x.plan !== null ? `${dur(x.plan)} from now; ${dur(x.months)} without your payoff plan` : `${dur(x.months)} from now`;
}

/** The kind a debt's guesses are keyed by: Get started's own (setup-owe-<kind>, setup-debt-<kind>), else the account's type. */
export const kindOf = (plan, r) => /^setup-owe-(.+)$/.exec(r?.id ?? "")?.[1] ?? debtKind(plan, r?.detail ?? { accountId: r?.id });
/** The why under a box whose figure of ours is no longer what today's table gives (an older plan's, or one kept frozen). */
export const KEPT_WHY = "what we filled in for now";
/** Which of a row's figures are our guesses, in words for its one muted line (spec 9.4). */
const GUESS_WORDS = { owed: "what's owed", rate: "the rate", payment: "the payment" };
/** The green line after a save: which figures stay our guesses (spec 9.4's words). */
export function savedGuessWords(name, guessed) {
  const w = guessed.map((k) => ({ rate: "rate", minPayment: "payment" })[k]).filter(Boolean);
  if (!w.length) return `Saved ${name}.`;
  return `Saved ${name}. ${w.length === 2 ? "Rate and payment are our guesses" : `The ${w[0]} is our guess`} for now: type the real ${w.length === 2 ? "ones" : "one"} when you have ${w.length === 2 ? "them" : "it"}.`;
}

/** The green line after a save that moved our payment guess (a new rate): one sentence, the figures as the page shows them. */
export const movedPayWords = (name, was, now) => `Saved ${name}. Our guess for its payment went from ${was} to ${now} a month: type the real one when you have it.`;

/** The first card's sentence (va/a2, p3-liabilities-stats): what is paid a month and how much of it is interest, both figures
 * compute's own (`payments`, `interestMonthly`); `money` formats a figure. */
export function paySentence(d, money) {
  const pay = money(d.payments), int = d.interestMonthly > 0 ? money(d.interestMonthly) : null;
  if (!int) return `You pay ${pay} a month.`;
  return d.interestMonthly > d.payments ? `You pay ${pay} a month; the interest alone is ${int}.` : `You pay ${pay} a month, ${int} of it interest.`;
}

export function render(root, ctx) {
  // a chosen chip is drawn soft (accent tint), never like the filled button (design log 2026-11-26, j2-F15)
  { const st = ctx.ui.h("style", {}, "[data-page='balance/liabilities'] .chips .chip.on { background: var(--accent-soft); color: var(--accent-ink); border-color: var(--accent); }"); st.hidden = true; root.append(st); }   // (hidden: a style still applies; read as no words)
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta.currency;
  const renterTile = (d) => {
    const R = DTI_LINES.renter, level = renterLevel(d.dtiRequired), req = d.payments > d.minimums + 0.5 ? "required payments: " : "";
    return ui.stat("Income going to debts", fmt.pct(shownShare(d.dtiRequired), 0), level === "stretched" ? `${req}above ${fmt.pct(R.high, 0)}: stretched, even before rent`
      : level === "over" ? `${req}over the ${fmt.pct(R.good, 0)} guideline for renters (rent not counted)` : `${req}within the ${fmt.pct(R.good, 0)} guideline for renters`);
  };
  const d = compute(plan, { today: fmt.today() });
  const fresh = ctx.route !== landedOn; landedOn = ctx.route;
  let selected = fresh && ctx.route.rest?.[0] ? d.rows.find((r) => r.id === ctx.route.rest[0]) ?? null : null;
  const landedOnForm = !!selected;
  const backKey = /^[a-z0-9-]+\/[a-z0-9-]+$/.test(ctx.route.query?.back ?? "") ? ctx.route.query.back : null;
  const backMod = backKey ? ctx.modules?.get?.(backKey) : null;
  const backLink = backMod ? { href: `#/${backKey}`, label: `Back to ${backMod.title} ›` } : null;

  // ---- the short debt form (d2 item 1, j2-F19): one form on this page, the same three boxes the questions ask, the kind as chips;
  // it writes the account and its rate and payment in one update (add-debt.js), as Net worth's form and then this page's did
  const asked = fresh && ctx.route.query?.add ? ctx.route.query.add : null;
  if (asked) { addOpen = true; addKind = chipType(asked); oweNothing = false; }
  if (fresh && !asked && d.count > 0) addOpen = false;
  // the first draw in this tab: the form as it was left (open, its kind) within the hour
  if (!addRead) { addRead = true; const r = readAdd(); if (r && !asked) { addOpen = true; addKind = r.kind; } }
  // Get started's "I don't owe anything" reads the same as tapping "I owe nothing" here
  const saidNone = (plan.guide?.setup?.picks?.owe ?? []).includes?.("none");
  let two = {};
  // the payoff plan's dates only once a plan is saved on Pay off debts (d2-P7: "October 2038 on your payoff plan" and "all by
  // Oct 2038" stood here while Pay off debts said "Mortgage gone by May 2041" and offered 2038 behind a Save button)
  const planSaved = !!plan.debtPlan?.order;
  if (planSaved) try { two = twoDates(plan, { today: fmt.today() }); } catch { two = {}; }
  // the way to the payoff plan, beside "+ Add another debt" in one row (d2-P14: the two outlined buttons touched): with two
  // or more debts, when the costly notice above does not hold it already
  const payoffLink = () => (d.costly.count < 1 && (Object.keys(two).length || (!planSaved && d.withDetail >= 2)) ? ui.h("a", { class: "btn secondary", href: "#/debt/payoff" }, "Open my payoff plan") : null);
  const addHost = ui.h("div", { dataset: { addDebt: "" } });
  const adults = (plan.household?.people ?? []).filter((x) => x && x.role !== "dependent");
  const drawAdd = (keep = null) => {
    addHost.replaceChildren();
    if (!addOpen && d.count > 0) { addHost.append(ui.row(payoffLink(), ui.button("+ Add another debt", () => { addOpen = true; keepAdd(); drawAdd(); addHost.querySelector("button.chip")?.focus({ preventScroll: true }); }, { class: "secondary" }))); return; }
    // no debts, and the person said so (here, or "I don't owe anything" on Get started): one calm line, one quiet way to add
    if (d.count === 0 && (oweNothing || saidNone) && !addOpen) { addHost.append(ui.h("p", {}, "Nothing owed: good. There is nothing to work out here."), ui.row(ui.button("+ Add a debt", () => { addOpen = true; oweNothing = false; keepAdd(); drawAdd(); addHost.querySelector("button.chip")?.focus({ preventScroll: true }); }, { class: "secondary" }))); return; }
    const accId = ui.uid();
    const today = fmt.today();
    // our gray figures (C6) for a debt of this kind, worked out on a copy that holds it, as the two forms worked them out
    const guessesFor = (type, owed, rateTyped) => {
      if (!ctx.guess || !applies(plan)) return {};
      const draft = structuredClone(plan);
      draft.accounts = [...(Array.isArray(draft.accounts) ? draft.accounts : []), { id: accId, name: "", type, institution: "", ownerId: "", balance: Number(owed) || 0, history: [] }];
      let balance = null;
      if (owed === null || owed === undefined || owed === "") {
        const key = balanceGuessKey(plan, type, accId);
        let first = null; try { first = key ? ctx.guess(key, { path: balanceGuessPath(plan, type, accId, ""), plan: draft }) : null; } catch { first = null; }
        if (first) { draft.accounts.at(-1).balance = first.value; markGuess(draft, `accounts[${accId}].balance`, first, today); try { balance = ctx.guess(key, { path: `accounts[${accId}].balance`, plan: draft }); } catch { balance = null; } if (balance) draft.accounts.at(-1).balance = balance.value; }
      }
      const kind = debtKind(draft, { accountId: accId }), at = `accounts[${accId}].balance`;
      let rate = null, pay = null;
      try { rate = ctx.guess(`debt.${kind}.rate`, { path: at, plan: draft }); } catch { rate = null; }
      if (Number(draft.accounts.at(-1).balance) > 0) try { pay = ctx.guess(`debt.${kind}.payment`, { path: at, plan: draft, args: { rate: rateTyped ?? null } }); } catch { pay = null; }
      return { balance, rate, minPayment: pay && pay.value > 0 ? pay : null };
    };
    // what you owe is asked, never guessed (d2-P8: "Add it" on an untouched form added a made-up $3,100 card); our gray rate
    // shows at once, the payment's once what you owe is typed
    const said = (est) => (est && addKind === "loan" ? { ...est, why: CAR_RATE_WHY } : est);
    const g0 = guessesFor(addKind, keep?.owed ?? null, keep?.rate ?? null);
    // the same boxes for every kind (d2-P9: a tap on a kind drew another form, and the page said the typing "was not put back"):
    // the credit limit is drawn for every kind and shown for a card only
    const limitBox = [{ key: "creditLimit", label: "Credit limit", type: "money", min: 0, more: true, help: "the Credit cards page shows how much of it you use" }];
    const whose = adults.length > 1 ? [{ key: "ownerId", label: "Whose it is", type: "select", more: true, options: [{ value: "", label: adults.length === 2 ? "Both of us" : "Shared" }, ...adults.map((x) => ({ value: x.id, label: x.name || "Unnamed" }))] }] : [];
    const fields = [
      { key: "owed", label: "What you owe", type: "money", required: true, min: 0, missing: "Type what you owe today, like 2,400." },
      { key: "minPayment", label: "Paid a month", type: "money", required: true, min: 0, guess: g0.minPayment, help: "The least the lender asks for each month." },
      { key: "rate", label: "Interest rate a year", type: "percent", required: true, min: 0, max: 100, guess: said(g0.rate), help: "The yearly rate on your statement." },
      { key: "name", label: "What to call it", type: "text", more: true, help: `Left empty, it is called ${defaultName(plan, addKind)}.` },
      { key: "institution", label: "Lender", type: "text", more: true },
      ...whose, ...limitBox,
    ];
    const theForm = ui.form(fields, keep ?? {}, (v, meta = { guessed: new Set(), guess: {} }) => {
      const type = addKind, name = String(v.name ?? "").trim() || defaultName(plan, type);
      if (!(Number(v.owed) >= 0) || v.owed === null || v.owed === undefined || v.owed === "") return ui.fieldError(theForm.querySelector?.('[name="owed"]'), "Type what you owe today, like 2,400.");
      const gs = guessesFor(type, meta.guessed.has("owed") ? null : v.owed, meta.guessed.has("rate") ? null : v.rate);
      const guess = { balance: meta.guessed.has("owed") ? gs.balance ?? meta.guess.owed ?? null : null, rate: meta.guessed.has("rate") ? gs.rate ?? meta.guess.rate ?? null : null, minPayment: meta.guessed.has("minPayment") ? gs.minPayment ?? meta.guess.minPayment ?? null : null };
      const input = { accountId: accId, debtId: ui.uid(), type, name, institution: String(v.institution ?? "").trim(), ownerId: v.ownerId ?? "", owed: v.owed, rate: v.rate, minPayment: v.minPayment, creditLimit: type === "credit" ? v.creditLimit ?? null : null, guess, held: escrowBefore(plan, today) };
      const figs = { owed: guess.balance ? guess.balance.value : Number(v.owed) || 0, pay: guess.minPayment ? guess.minPayment.value : Number(v.minPayment) || 0, rate: guess.rate ? guess.rate.value : Number(v.rate) || 0 };
      const text = addedWords(name, figs, [guess.balance ? "owed" : null, guess.rate ? "rate" : null, guess.minPayment ? "minPayment" : null].filter(Boolean), (n) => fmt.money(n, cur), (r) => rateText(fmt, r));
      // (the shell may draw again inside store.update: the Undo is reached through a box filled right after)
      let undo = null;
      addOpen = false; keepAdd(); pendingBack = backLink; pending = text; pendingUndo = { undo: () => undo?.(), name };
      undo = ui.undoable(store, (p) => { addDebt(p, input, today); });
    }, { submitLabel: "Add it", ...(d.count > 0 ? { onCancel: () => { addOpen = false; keepAdd(); drawAdd(); } } : {}) });
    const box = (k) => theForm.querySelector(`[name="${k}"]`);
    const helpOf = (k) => box(k)?.closest?.("label")?.querySelector?.(".help") ?? null;
    // the gray figures follow what is typed and the kind picked (C6: gray is what is counted; d2-P9: after a kind was tapped
    // the gray payment was worked out from a $2,000 balance nobody typed); the guess line only while its box is empty
    const tidyHelp = () => { for (const f of fields.filter((x) => x.key === "minPayment" || x.key === "rate")) { const el = box(f.key), help = helpOf(f.key); if (!el || !help) continue; const g = el.dataset?.guess !== undefined ? ui.guessLine?.(f.key === "rate" ? lastRate : lastPay) ?? "" : ""; help.textContent = helpFor(f.help, g, String(el.value ?? "").trim() !== ""); help.hidden = !help.textContent; } };
    let lastRate = said(g0.rate), lastPay = g0.minPayment;
    const follow = () => { const owed = ui.moneyValue(box("owed")), r = ui.pctValue ? ui.pctValue(box("rate")) : null; const gs = guessesFor(addKind, owed, r); lastRate = said(gs.rate ?? null); lastPay = gs.minPayment ?? null; ui.setGuess?.(theForm, "rate", lastRate); ui.setGuess?.(theForm, "minPayment", lastPay); tidyHelp(); };
    for (const k of ["owed", "rate"]) box(k)?.addEventListener("change", follow);
    for (const k of ["minPayment", "rate"]) box(k)?.addEventListener("input", tidyHelp);
    tidyHelp();
    // the credit limit's box, for a card only
    const limitLab = box("creditLimit")?.closest?.("label") ?? null;
    const showLimit = () => { if (limitLab) { limitLab.hidden = addKind !== "credit"; limitLab.style.display = addKind === "credit" ? "" : "none"; } };   // (display too: the form's own label style shows a [hidden] label)
    showLimit();
    const nameHelp = helpOf("name");
    // a tap on a kind changes the form in place: the boxes, what is typed in them and the place.js typing stay as they are
    const chips = ui.h("div", { class: "chips", role: "group", "aria-label": "What kind" }, DEBT_CHIPS.map((c) => ui.h("button", { type: "button", class: c.type === addKind ? "chip on" : "chip", "aria-pressed": c.type === addKind ? "true" : "false", dataset: { kind: c.type },
      onClick: () => {
        if (c.type === addKind) return;
        addKind = c.type; keepAdd();
        for (const b of chips.querySelectorAll("button")) { const on = b.dataset.kind === addKind; b.className = on ? "chip on" : "chip"; b.setAttribute("aria-pressed", on ? "true" : "false"); }
        if (nameHelp) nameHelp.textContent = `Left empty, it is called ${defaultName(plan, addKind)}.`;
        showLimit(); follow();
      } }, c.label)));
    addHost.append(ui.h("h2", { style: { marginTop: d.count ? "20px" : "0" } }, d.count ? "Add another debt" : "Add a debt"), ui.h("div", { class: "field" }, ui.h("span", { class: "field-label" }, "What kind"), chips), theForm);
  };
  drawAdd();

  if (d.count === 0) {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "What do you owe?"),
      ui.h("p", { class: "lede" }, EMPTY_LEDE)));
    const said = ui.h("div");
    if (pending) { said.append(ui.notice("ok", pending)); pending = null; pendingUndo = null; }
    // a quiet "I owe nothing" under the form (d2-P8): the one filled button no longer the only way off an empty page
    const none = addOpen || !(oweNothing || saidNone) ? ui.row(ui.button("I owe nothing", () => { oweNothing = true; addOpen = false; keepAdd(); none?.remove?.(); drawAdd(); addHost.querySelector("button")?.focus({ preventScroll: true }); }, { class: "secondary" })) : null;
    root.append(ui.card(null, said, addHost, none));
    return;
  }

  // the first card: what you owe, and one sentence of what you pay (compute's own figures, no sum here); the other tiles one
  // quiet tap away, but a share of income above its line stays in sight (docs/OPTIONAL.md R9). va/a2, p3-liabilities-stats.
  const rents = rentsHome(plan, d.rows);
  // a renter's required payments against the renters' line (CFPB: 15 to 20% or less, rent not counted); a homeowner's against
  // 36% (round 8, 2026-11-06: a renter's 21% read "under 36%: comfortable"; review: a renter's share is of the required
  // payments, as a lender counts them, and every share is graded at the percent shown)
  const ratio = d.dti === null ? null : rents ? renterTile(d) : ui.stat("Income going to debts", fmt.pct(shownShare(d.dti), 0), shownShare(d.dti) > 0.43 ? "above 43%: lenders see this as stretched" : shownShare(d.dti) > 0.36 ? "above 36%: on the high side" : "under 36%: comfortable");
  const ratioHigh = d.dti !== null && (rents ? ["over", "stretched"].includes(renterLevel(d.dtiRequired)) : shownShare(d.dti) > 0.36);
  const folded = [
    ui.stat("Paying each month", fmt.money(d.payments, cur), d.payments > d.minimums ? `${fmt.money(d.minimums, cur)} required plus extra` : "the required payments"),
    d.interestMonthly ? ui.stat("Interest each month", fmt.money(d.interestMonthly, cur), "what borrowing costs you right now") : null,
    ratioHigh ? null : ratio,
  ].filter(Boolean);
  root.append(ui.card(null, ui.row(
    ui.stat("You owe", fmt.money(d.owed, cur), `${d.count} ${d.count === 1 ? "debt" : "debts"}${d.avgRate === null ? "" : d.rows.filter((r) => r.detail && r.owed > 0).length === 1 ? ` at ${rateText(fmt, d.avgRate)}` : `, average rate ${fmt.pct(d.avgRate, 1)}`}`),
    ratioHigh ? ratio : null),
  ui.h("p", { dataset: { paySentence: "" }, style: { margin: "12px 0 0" } }, paySentence(d, (n) => fmt.money(n, cur))),
  ui.h("div", { class: "folds" }, part(ctx, { id: "numbers", kind: "more", n: folded.length, noun: "numbers", one: "number", body: () => ui.row(...folded) }))));
  // two or more costly debts: one notice with what they cost together, the order, and the one filled way on (D7); one costly
  // debt keeps its own sentence
  for (const w of d.stuck) root.append(ui.notice("warn", w));
  if (d.costly.count >= 2) {
    const lead = d.costly.before.length ? `the ${d.costly.before.join(" and the ")} first, then ` : "";
    const named = d.costly.order.map((c, i) => i === 0 && !lead ? `${c.name} first (${Math.round(c.rate * 1000) / 10}%)` : c.name);
    const list = named.length === 2 ? `${named[0]}, then ${named[1]}` : `${named.slice(0, -1).join(", then ")}, then ${named[named.length - 1]}`;
    root.append(ui.h("div", { class: "notice warn" }, `${d.costly.count} debts cost about ${fmt.money(Math.round(d.costly.interestMonthly), cur)} a month in interest. ${d.order === "avalanche" ? "Pay them down in this order" : "Your payoff plan pays them in this order"}: ${lead}${list}.`,
      ui.h("div", { class: "row", style: { marginTop: "8px" } }, ui.h("a", { class: "btn", href: "#/debt/payoff" }, "See my payoff plan"))));
  } else for (const w of d.warnings.filter((x) => !d.stuck.includes(x))) {
    // one costly debt: its sentence with the same one filled way on (Needs attention sends people here; MR-7's other half)
    const n = ui.notice("warn", w);
    if (d.costly.count === 1) n.append(ui.h("div", { class: "row", style: { marginTop: "8px" } }, ui.h("a", { class: "btn", href: "#/debt/payoff" }, "See my payoff plan")));
    root.append(n);
  }
  if (d.withDetail < d.count) root.append(ui.notice("info", `${d.count - d.withDetail} of your debts ${d.count - d.withDetail === 1 ? "has" : "have"} no rate or payment yet. Tap it below to add them.`));

  const formHost = ui.h("div");
  const drawForm = () => {
    formHost.innerHTML = "";
    if (!selected) return;
    const r = selected;
    const values = r.detail ? { ...r.detail } : {};
    // our guesses for the two boxes (C6): a figure still ours opens grey (null), never as typed text (spec P2); the payment's
    // guess follows what the screen holds (a rate typed above it, the tax-and-insurance answer), so the grey figure is what
    // saving the blank box writes, and stays so after the refresh that follows
    const kind = kindOf(plan, r), at = `accounts[${r.id}].balance`, rowId = typeof r.detail?.id === "string" ? r.detail.id : null;
    const ours = (f) => !!rowId && isGuess(plan, `debts[${rowId}].${f}`);
    const guessOf = (key, args) => { if (!ctx.guess || !applies(plan)) return null; try { return ctx.guess(key, { path: at, ...(args ? { args } : {}) }); } catch { return null; } };
    // a figure still ours shows grey as the figure the plan counts now (the ledger's, or an older plan's rateGuessed /
    // paymentGuessed), never today's table read again, and saved untouched it stays exactly as it is (fix F1/P2, 2026-11-14:
    // an older plan's 7.17% car-loan rate showed 11.2 grey and a Save with nothing typed wrote 11.2%; a card's 22.36% became
    // 22.4%). Its why is today's when today's figure is the same one, else KEPT_WHY
    const kept = (f, fresh) => {
      const e = rowId ? guessAt(plan, `debts[${rowId}].${f}`) : null;
      if (!e || typeof e.v !== "number" || !Number.isFinite(e.v)) return null;
      return { key: e.k, value: e.v, unit: e.u, sigma: e.s ?? null, dataAsOf: e.d ?? null, why: fresh && same(fresh.value, e.v, e.u) ? fresh.why : KEPT_WHY, kept: true };
    };
    const keptRate = ours("rate") ? kept("rate", guessOf(`debt.${kind}.rate`)) : null;
    if (ours("rate")) values.rate = null;
    if (ours("minPayment")) values.minPayment = null;
    // the extra opens empty when there is none (P4: a typed "$ 0" under "leave blank for none"); empty saves 0, as before
    if (!(Number(values.extra) > 0)) values.extra = null;
    const gRate = keptRate ?? guessOf(`debt.${kind}.rate`);
    // the payment's guess is worked out with the rate the plan will count: the one typed, else the one on file of ours
    const payArgs = (v) => ({ rate: v.rate ?? keptRate?.value ?? null, ...(v.escrowSaid === "no" ? { escrow: 0 } : v.escrowSaid === "yes" && Number(v.escrowMonthly) > 0 ? { escrow: Number(v.escrowMonthly) } : {}) });
    // a paid-off debt is asked for no new payment of ours, and a payment of ours that rounds to $0 (a $1 loan, a $250 mortgage)
    // is no payment: the box is asked instead (fix F2, round 2: a guessed $0 was counted, marked, and gave no payoff date)
    const payFor = (v) => { const g = r.owed > 0 ? guessOf(`debt.${kind}.payment`, payArgs(v)) : null; return g && g.value > 0 ? g : null; };
    // a payment still ours stays the one on file while what it was worked out from is as on file (the rate box left as it was,
    // the tax-and-insurance answer unchanged), and always on a paid-off debt (F4: its box opened empty and required, so Save
    // did nothing); a rate typed above it works it out again
    const asOnFile = (v) => (v.rate === null ? ours("rate") : !ours("rate") && !!r.detail && same(v.rate, Number(r.detail.rate), "rate"))
      && (v.escrowSaid ?? "") === (values.escrowSaid ?? "") && (Number(v.escrowMonthly) || 0) === (Number(values.escrowMonthly) || 0);
    const keptPay = ours("minPayment") ? kept("minPayment", r.owed > 0 ? payFor({ rate: null, escrowSaid: values.escrowSaid, escrowMonthly: values.escrowMonthly }) : null) : null;
    const payShown = (v) => (keptPay && (r.owed <= 0 || asOnFile(v)) ? keptPay : payFor(v));
    const title = ui.h("h2", { tabindex: "-1", style: { marginTop: "20px" } }, `${r.name}: rate and payments`);
    // the escrow question: for a mortgage that is not a rental's loan (a rental's tax and insurance are its running costs)
    const homeLoan = r.type === "mortgage" && !(plan.property ?? []).some((e) => e?.kind === "rental" && e.loanAccountId === r.id);
    const ourEsc = r.detail && typeof r.detail.id === "string" && isGuess(plan, `debts[${r.detail.id}].escrowMonthly`);
    if (homeLoan) { values.escrowSaid = r.detail ? escrowSaid(plan, r.detail) ?? "" : ""; values.escrowMonthly = r.detail && !ourEsc && Number(r.detail.escrowMonthly) > 0 ? r.detail.escrowMonthly : null; }
    const shown = fieldsFor(r.type);
    const withGuess = shown.map((f) => (f.key === "rate" ? { ...f, guess: gRate } : f.key === "minPayment" ? { ...f, guess: payShown(values) } : f));
    const fields = homeLoan ? [...withGuess.slice(0, 2), ...ESCROW_FIELDS(r.escrow > 0 ? r.escrow : null), ...withGuess.slice(2)] : withGuess;
    const theForm = ui.form(fields, values, (v, meta = { guessed: new Set(), guess: {} }) => {
        // a box the form does not show for this kind keeps what is on file
        const keep = (k, x) => (k in v ? x : values[k] ?? (k === "startDate" || k === "securedBy" ? "" : null));
        // a blank box that showed our guess is that guess (the payment's worked out from what the screen saved, as on screen)
        const gotRate = meta.guessed.has("rate") ? meta.guess.rate : null;
        const gotPay = meta.guessed.has("minPayment") ? payShown(v) ?? meta.guess.minPayment : null;
        const clean = { accountId: r.id, rate: gotRate ? gotRate.value : v.rate ?? 0, minPayment: gotPay ? gotPay.value : v.minPayment ?? 0, extra: v.extra ?? 0, termMonths: keep("termMonths", v.termMonths ?? null), startDate: keep("startDate", v.startDate || ""), securedBy: keep("securedBy", (v.securedBy || "").trim()), creditLimit: keep("creditLimit", v.creditLimit ?? null) };
        const still = [gotRate ? "rate" : null, gotPay ? "minPayment" : null].filter(Boolean);
        // a figure of the person's cleared back to ours: said, with the figure we now use (spec 9.2)
        const cleared = still.filter((k) => r.detail && !ours(k) && Number(r.detail[k]) > 0);
        // our payment guess worked out again from a new rate (or tax answer): said once, with both figures (fix round d1-P7)
        const payWas = ours("minPayment") && r.detail ? Number(r.detail.minPayment) : null;
        const payMoved = !cleared.length && still.length === 1 && still[0] === "minPayment" && payWas > 0 && gotPay && fmt.money(payWas, cur) !== fmt.money(gotPay.value, cur) && !fmt.hidden?.();
        pending = payMoved ? movedPayWords(r.name, fmt.money(payWas, cur), fmt.money(gotPay.value, cur))
          : cleared.length === 1 && still.length === 1 ? `Saved ${r.name}. ${ui.clearedWords?.(cleared[0] === "rate" ? gotRate : gotPay, cleared[0] === "rate" ? "percent" : "money") ?? ""}`.trim() : savedGuessWords(r.name, still);
        pendingBack = backLink;
        // the tax and insurance a guessed payment held (kept when the same payment is saved, so the payoff does not jump)
        const held = escrowBefore(plan, fmt.today());
        store.update((p) => {
          p.debts = p.debts ?? [];
          const i = p.debts.findIndex((x) => x.accountId === r.id);
          if (i >= 0) p.debts[i] = { ...p.debts[i], ...clean }; else p.debts.push({ id: ui.uid(), ...clean });
          const row = p.debts[i >= 0 ? i : p.debts.length - 1];
          // a figure typed is the person's, even equal to ours (spec S2); a box left blank over our grey figure is our guess,
          // marked (saveField: the guess, or the typed figure with any guess on it dropped)
          // (a guess of ours left untouched is not written again: its figure, its entry and an older plan's flag stay as they are)
          if (typeof row.id === "string") {
            if (!gotRate?.kept) saveField(p, `debts[${row.id}].rate`, { value: clean.rate, guessed: !!gotRate }, gotRate, fmt.today());
            if (!gotPay?.kept) saveField(p, `debts[${row.id}].minPayment`, { value: clean.minPayment, guessed: !!gotPay }, gotPay, fmt.today());
          }
          if (homeLoan && v.escrowSaid) {
            // what the answer wrote, said with the save (fix round 1, 2026-11-11: a figure cut or not used went by without a word)
            const typedAmount = v.escrowSaid === "yes" && Number(v.escrowMonthly) > 0 ? Number(v.escrowMonthly) : null;
            const did = answerEscrow(p, row.id, v.escrowSaid, typedAmount, fmt.today());
            const now = Number(row.escrowMonthly) || 0;
            if (did === "typed" && typedAmount > now + 0.005) pending = `Saved ${r.name}. Tax and insurance cannot be more than the payment, so we used ${fmt.money(now, cur)}.`;
            else if (did === "ours" && now > 0.5) pending = `Saved ${r.name}. We count about ${fmt.money(Math.round(now), cur)} of the payment as property tax and home insurance: our guess of the usual amount.`;
            else if (did === "ours") pending = `Saved ${r.name}. This payment leaves no room for property tax and home insurance, so we count none in it. If your statement shows an amount, choose Yes and type it.`;
            else if (did === "ask") pending = `Saved ${r.name}. We could not work out the usual property tax and home insurance for this loan: choose Yes and type the amount from your statement.`;
          } else escrowKept(p, held, fmt.today());
        });
        selected = null;
      }, { submitLabel: "Save", onCancel: () => { selected = null; drawForm(); } });
    // the payment's grey figure follows the rate typed above it and the tax-and-insurance answer (C6: grey is what is counted)
    const box = (k) => theForm.querySelector(`[name="${k}"]`);
    const follow = () => { const v = { rate: ui.pctValue ? ui.pctValue(box("rate")) : null, escrowSaid: box("escrowSaid")?.value ?? "", escrowMonthly: box("escrowMonthly") ? ui.moneyValue(box("escrowMonthly")) : null }; ui.setGuess?.(theForm, "minPayment", payShown(v)); };
    for (const k of ["rate", "escrowSaid", "escrowMonthly"]) box(k)?.addEventListener("change", follow);
    // the amount box shows only under "Yes" (as on Get started)
    const saidBox = theForm.querySelector("[name=escrowSaid]"), amountBox = theForm.querySelector("[name=escrowMonthly]")?.closest("label");
    if (saidBox && amountBox) { const show = () => { const on = saidBox.value === "yes"; amountBox.hidden = !on; amountBox.style.display = on ? "" : "none"; }; saidBox.addEventListener("change", show); show(); }   // (display too: the form's own label style shows a [hidden] label)
    const anyGuess = !!(gRate || payShown(values));
    formHost.append(ui.h("div", {},
      title,
      ui.h("p", { class: "muted small" }, `${fmt.money(r.owed, cur)} owed. The balance itself is edited on the Net worth page.${anyGuess ? " Not sure? Leave a box empty and we'll use the gray figure." : ""}`),
      theForm,
      r.detail ? ui.h("p", { style: { marginTop: "12px" } }, ui.button("Clear these details", () => { if (ui.confirm(`Clear the rate and payments for ${r.name}?`)) { const id = r.id; selected = null; pending = `Cleared ${r.name}.`; store.update((p) => { p.debts = (p.debts ?? []).filter((x) => x.accountId !== id); }); } }, { class: "secondary" })) : null,
    ));
  };

  // the saved order costs more interest than highest rate first? (verify 2026-11-07: an own order that is highest rate first read
  // "Paying the highest interest rate first would save more"; Pay off debts works both, so the note says it only when it is so)
  let dearer = false;
  if (d.order !== "avalanche") try { const po = computePayoff(plan, { today: fmt.today() }); dearer = po?.plans?.[po.order]?.totalInterest - po?.plans?.avalanche?.totalInterest >= 0.5; } catch { dearer = false; }
  const sub = (r) => {
    if (!r.detail) return "add the rate and payment";
    // paid off: nothing is due any more, so no payment is said (it counts as $0 a month)
    // a date holds only while the same payment is kept up (round 8, 2026-11-06: a card's bank minimum shrinks with the
    // balance, so "on its own payment" read as "paying the minimum"); the payment is said once, in the date
    const dated = !r.paidOff && !r.neverPaysOff && r.months !== 0 && !!r.payoffDate;
    const bits = r.paidOff || dated ? [rateText(fmt, r.rate)] : [rateText(fmt, r.rate), `${fmt.money(r.payment, cur)} a month`];   // the rate as typed (j2-F23)
    const keep = `if you keep paying ${fmt.money(r.payment, cur)} a month`;
    if (r.neverPaysOff) bits.push("never pays off at this payment");
    else if (r.months === 0) bits.push("paid off");
    // the payoff plan finishes it sooner (finished debts' payments move onto it): both dates, so no page seems to disagree
    else if (r.payoffDate && two[r.id]) bits.push(`paid off by ${monthYear(r.payoffDate, plan.meta.locale)} ${keep}, ${monthYear(two[r.id].plan, plan.meta.locale)} on your payoff plan`);
    else if (r.payoffDate) bits.push(`paid off by ${monthYear(r.payoffDate, plan.meta.locale)} ${keep}`);
    // a mortgage payment that holds tax and insurance: say the split where the payoff is printed (fix round 1, 2026-11-11: the whole
    // payment stood beside a payoff worked from the rest of it, and nothing said so)
    if (!r.paidOff && r.escrow > 0.5) bits.push(`${fmt.money(r.escrow, cur)} of the payment is property tax and home insurance${r.escrowOurs ? " (our guess)" : ""}; the other ${fmt.money(r.payment - r.escrow, cur)} pays the loan`);
    if (r.totalInterest) bits.push(`${fmt.money(r.totalInterest, cur)} interest to come`);
    if (r.securedBy) bits.push(`borrowed against ${r.securedBy}`);   // (the box's own words, "What it is borrowed against")
    return bits.join(" · ");
  };
  // one muted line on a debt whose figures are our guesses (spec 9.4), and, when its balance and rate are both ours, its
  // interest said calmly instead of the amber "expensive" (spec P7: a guess never turns a figure amber by itself)
  const ours = (r) => (r.guessed ?? []).map((k) => GUESS_WORDS[k]).filter(Boolean);
  const oursLine = (r) => { const o = ours(r); if (!o.length) return null; const w = o.length === 1 ? o[0] : `${o.slice(0, -1).join(", ")} and ${o[o.length - 1]}`; return ui.h("div", { class: "d muted" }, `${w[0].toUpperCase()}${w.slice(1)} ${o.length === 1 ? "is our guess" : "are our guesses"} for now.${r.byGuesses && r.rate >= HIGH_RATE && r.interestMonthly ? ` By our guesses it costs about ${fmt.money(r.interestMonthly, cur)} a month in interest.` : ""}`); };
  const out = ui.h("div");
  // opened from another page to give a debt its rate (Mortgage, Refinance, Credit cards, Pay off debts): the green line after the
  // save carries the way back there, and stays (walk 2026-11-11: you were left on Debts with no word of what comes next)
  if (pending) {
    // an add from the short form carries its Undo (the account and its row go together), and stays until the next change
    const u = pendingUndo;
    const n = ui.notice("ok", pending, u ? { undo: u.undo, undone: (r) => { pending = ui.undoneWords(r, `Undone: ${u.name} is off your list.`); pendingUndo = null; } } : {}); out.append(n);
    if (pendingBack) n.append(ui.h("div", { class: "row", style: { marginTop: "8px" } }, ui.h("a", { class: u ? "btn secondary" : "btn", href: pendingBack.href }, pendingBack.label)));
    else if (!u) setTimeout(() => n.remove(), 4000);
    pending = null; pendingBack = null; pendingUndo = null;
  }
  // the numbers drawn (F-024): when each debt ends, as bars on one scale, one tap away under the list
  // (the plan's own end of a debt whose payment does not cover its interest: twoDates leaves those out, so the plan is
  // read for them, and only when there is one)
  let chosen = null;
  if (planSaved && d.rows.some((r) => r.owed > 0 && r.neverPaysOff)) try { chosen = computePayoff(plan, { today: fmt.today() })?.chosen?.debts ?? null; } catch { chosen = null; }
  const ends = endsOf(d.rows, (id, r) => {
    if (two[id]) return { months: monthsBetween(fmt.today(), two[id].plan), date: two[id].plan };
    const c = r?.neverPaysOff ? chosen?.find((x) => x.id === id) : null;
    return c && Number.isFinite(c.months) && c.endDate ? { months: c.months, date: c.endDate } : null;
  });
  root.append(ui.card("Your debts",
    ui.h("ul", { class: "page-list" }, d.rows.map((r) => ui.h("li", { role: "button", tabindex: "0", style: { cursor: "pointer" },
      onClick: () => { selected = r; drawForm(); formHost.scrollIntoView({ behavior: "smooth", block: "start" }); formHost.querySelector("h2")?.focus({ preventScroll: true }); },
      onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } } },
      ui.h("span", { class: "ic" }, r.icon),
      ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, r.name, " ", r.expensive ? ui.h("span", { class: "pill warn" }, "expensive") : null, !r.detail ? ui.h("span", { class: "pill" }, "needs details") : null), ui.h("div", { class: "d" }, sub(r)), oursLine(r)),
      ui.h("span", { class: "st" }, ui.h("div", {}, fmt.money(r.owed, cur)), ui.h("div", { class: "muted small", style: { textAlign: "right" } }, "Edit ›")),
    ))),
    ui.h("p", { class: "muted small" }, d.order === "snowball" ? `Your payoff plan pays the smallest balance first.${dearer ? " Paying the highest interest rate first would save more in interest." : ""}` : d.order === "custom" ? `Your payoff plan pays in the order you chose.${dearer ? " Paying the highest interest rate first would save more in interest." : ""}` : "Highest interest rate first: that is the order that saves the most if you pay extra.", " Tap a debt to enter or change its rate and payments."),
    // (why the plan's dates are sooner: said under the picture in "When each debt ends" when that row is drawn, F-024)
    Object.keys(two).length && !ends ? ui.h("p", { class: "small" }, PLAN_WORDS) : null,
    // its own 44 px button (B8, FF8: a link broken over two lines, 19 px each); not twice when the costly notice has it
    // (the way to the payoff plan sits in the row of "+ Add another debt", below; with that form open, here)
    addOpen && payoffLink() ? ui.row(payoffLink()) : null,
    // a loan or card not on the list: the short form, here (d2 item 1; it sent you to Net worth's form before)
    out, addHost, formHost,
  ));
  if (ends) {
    const monthShort = (iso) => { const x = new Date(`${String(iso).slice(0, 10)}T12:00:00`); return Number.isNaN(x.getTime()) ? String(iso) : x.toLocaleDateString(plan.meta.locale, { month: "short", year: "numeric" }); };
    const dur = fmt.yearsMonthsWords;
    // one bar per debt on one scale (the longest = the full width, no track: a length, not a part of a whole); a debt the
    // payoff plan finishes sooner has a faded end: the time the plan saves
    // (a debt that never ends at its own payment but does on the plan: its bar ends in red, never less than a seventh of it)
    // (every bar on ends.scale: with a red end somewhere, the longest plus room for that end, so blue lengths stay months)
    const bar = (x) => (x.unknown ? null : x.never && !x.stuck
      ? shares([{ value: x.plan, tone: "accent" }, { value: ends.cap, tone: "bad" }], { of: ends.scale, label: endsBarWords(x, ends, dur) })
      : x.plan !== null ? shares([{ value: x.plan }, { value: x.months - x.plan }], { of: ends.scale, label: endsBarWords(x, ends, dur) })
        : progress(x.stuck ? 1 : x.months / ends.scale, { label: endsBarWords(x, ends, dur), track: false, tone: x.stuck ? "bad" : "accent" }));
    const record = (x) => ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, x.name), ui.h("span", { class: "rec-value" }, x.stuck ? "never" : x.unknown ? "not known yet" : monthYear(x.date, plan.meta.locale))),
      x.unknown ? null : ui.h("div", { style: { margin: "6px 0" } }, bar(x)),
      ui.h("div", { class: "rec-sub" }, endsSubWords(x, dur)));
    root.append(ui.h("div", {}, parts(ctx, { id: "ends", kind: "more", title: ENDS_TITLE, says: endsStatus(ends, monthShort), body: () => [
      ui.h("p", { class: "muted small" }, `How long each debt takes ${ends.shortened ? "on your payoff plan" : "if you keep paying what you pay now"}. The longer the bar, the longer it takes.`),
      ui.h("ul", { class: "records" }, ends.list.map(record)),
      // the key says only what is drawn: a faded end only when a bar has one, a red end only when one is red (a1-P5)
      ends.shortened ? ui.h("p", { class: "small" }, [ends.faded ? "The faded end of a bar is the time your payoff plan saves." : "", ends.rescued ? "A red end: at its own payment alone, that debt would never end." : "", PLAN_WORDS].filter(Boolean).join(" ")) : null,
    ] })));
  }
  drawForm();
  // opened at one debt (#/balance/liabilities/<id>, from Pay off debts, Mortgage or Net worth): its form in view
  if (landedOnForm) { formHost.scrollIntoView({ block: "start" }); formHost.querySelector("h2")?.focus({ preventScroll: true }); }
}
