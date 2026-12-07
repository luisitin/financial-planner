// modules/cashflow/expenses/view.js -- DOM only. Totals, a breakdown by category with bars,
// a tappable list of expenses, one form to add or edit.
import { bankVsPlan } from "../income-statement/compute.js";
import { compute, billsFoldOpen, CATEGORIES, closeGap, addFromBank, fromBankWords, BANK_SPREAD } from "./compute.js";
import { PERIOD_OPTIONS, periodLabel, perMonth } from "../../../core/math/periods.js";
import { isGuess, clearGuess, applies } from "../../../core/estimate/index.js";
import { applyLeftOver, applyMonthTotal, spendAnswers } from "../../overview/setup/compute.js";
import { yearSavingWords, leftFromWords, leftGoalsWords } from "../../../core/math/leftover.js";
import { dayWords } from "../../overview/next-best-action/compute.js";
import { spendMissing, spendSaidComplete, spendAskAgain, spendBankNote, fillOffers } from "../../overview/guesses/compute.js";

/**
 * The groups named in the clash notice: at most four, then "and N more", so the names and the total it gives agree; a name
 * with a comma in it ("Car, gas and transit") is kept whole by joining with ";" (left2 fix round 1, L-8).
 */
export function groupNamesWords(names, max = 4) {
  const shown = names.slice(0, max), rest = names.length - shown.length;
  const list = rest > 0 ? [...shown, `${rest} more`] : shown;
  if (list.length <= 1) return list.join("");
  const sep = shown.some((x) => x.includes(",")) ? "; " : ", ";
  return `${list.slice(0, -1).join(sep)}${list.length > 2 && sep === "; " ? ";" : ""} and ${list[list.length - 1]}`;
}
import { missingCard, registryOf, sayNotice, undoOf } from "../../overview/guesses/view.js";
import { useFillGuesses } from "../../overview/guesses/compute.js";
import { progress } from "../../../core/ui/spark.js";
import { part, parts, links } from "../../../core/ui/more.js";
import { periodChips, foldStatus, expenseMoreWords, guessCategory, savedWords, removeWithUndo, placeNote, undoWhole, rewriteWords, eachWords } from "./short-form.js";

/** A share of the month as whole percent in words: "34%", and "under 1%" for a sliver (never "0%" for something paid). */
export const shareWords = (share) => (share > 0 && share < 0.005 ? "under 1%" : `${Math.round(share * 100)}%`);
/** The words of a share bar for a screen reader: "Groceries: 16% of your monthly spending". */
export const shareBarWords = (name, share) => `${name}: ${shareWords(share)} of your monthly spending`;
/** Each tile's own share of the month, in whole percent that add up to 100 ([82, 18]); never 100 and 0 while both are drawn. */
export function splitShares(mustPay, couldCut) {
  const a = Math.min(99, Math.max(1, Math.round((mustPay / (mustPay + couldCut)) * 100)));
  return [a, 100 - a];
}
/** The words of a tile's bar for a screen reader: "82% of your month". */
export const tileShareWords = (pct) => `${pct}% of your month`;

/**
 * The payments compute counts from the Debts page, as rows of the list (uc-c2 item 1): compute's own `fromDebts` by name, or,
 * when a filed loan line covers part and compute counts only the rest (`debtFromDebts` with no names), one row for that rest.
 * -> [{ id, name, monthly, icon, guessed }]. Pure: reads the plan and compute's answer only.
 */
export function debtLines(plan, d) {
  const acc = (id) => (plan.accounts ?? []).find((a) => a.id === id);
  const det = (id) => (plan.debts ?? []).find((x) => x.accountId === id);
  if (d.fromDebts?.length) return d.fromDebts.map((x) => {
    const t = det(x.id);
    return { id: x.id, name: x.name, monthly: x.monthly, icon: acc(x.id)?.type === "mortgage" ? "\u{1F3E0}" : "\u{1F4B3}", guessed: typeof t?.id === "string" && isGuess(plan, `debts[${t.id}].minPayment`) };
  });
  if (d.debtFromDebts > 0.005) return [{ id: "debts-rest", name: "Other loan payments", monthly: d.debtFromDebts, icon: "\u{1F4B3}", guessed: false }];
  return [];
}
/**
 * The line under a bill's name (j1-expenses-step): only what the amount on the right does not already say. "our guess: tap to
 * type yours" (or "from your bank files: ..."), "you typed this" beside guesses, the amount each time when it is not monthly
 * ("$220 every week"), and "starts" / "ended" / "until" dates. "" when there is nothing new.
 */
export function rowWords(x, { ours = false, bank = false, anyOurs = false, money = String, date = String } = {}) {
  const bits = [];
  if (ours) bits.push(bank ? "from your bank files: tap to type yours" : "our guess: tap to type yours");
  else if (anyOurs) bits.push("you typed this");
  // how often in the page's one way of saying it ("$220 a week", as the chips and the green line: c2-P10)
  if (x.period && x.period !== "monthly" && x.period !== "once") bits.push(`${money(x.amount)} ${eachWords(x.period)}`);
  // the rows the "Could be cut" tile adds up, said on them (c2-P7)
  if (x.active !== false && x.essential === false) bits.push("could be cut");
  if (x.upcoming) bits.push(`starts ${date(x.startDate)}`);
  if (x.ended) bits.push(`ended ${date(x.endDate)}`);
  else if (x.endDate) bits.push(`until ${date(x.endDate)}`);
  return bits.join(" \u00b7 ");
}
/**
 * "Just one number" on a plan that already has bills (p2-expenses-one-number-trap): what Save would do to the rows, in one
 * sentence, worked out on a copy before anything is written. before / after: the expense rows; o: { mode "left" | "spend",
 * amount (typed), month (spending after), now (spending before), goals, after (left over after goals, or null) }.
 * -> { text, button } or null when no row would change.
 */
export function oneNumberWords(before, after, o, money) {
  const was = new Map(before.map((x) => [x.id, x]));
  const added = after.filter((x) => !was.has(x.id));
  const changed = after.filter((x) => was.has(x.id) && (Number(was.get(x.id).amount) !== Number(x.amount) || was.get(x.id).period !== x.period));
  const gone = before.filter((x) => !after.some((y) => y.id === x.id));
  const n = added.length + changed.length + gone.length;
  if (!n) return null;
  const aim = o.mode === "left" ? (o.amount < 0 ? `To have your checking go down ${money(-o.amount)} a month` : `To leave ${money(o.amount)} a month`) : `To make your month ${money(o.amount)} in all`;
  const one = added.length === 1 && n === 1;
  const names = [...added, ...changed, ...gone].map((x) => x.name);
  const list = names.length <= 3 ? (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`) : `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`;
  const what = one ? `we add one line, ${added[0].name}, of ${money(perMonth(added[0].amount, added[0].period))} a month.` : `we change ${n} lines (${list}), and you spend ${money(o.month)} a month in all.`;
  const goals = o.mode === "left" && o.amount > 0 && o.goals >= 1 ? ` Your goals take ${money(o.goals)} of it, so the top of the page will say ${money(Math.max(0, o.after ?? o.amount - o.goals))} left over.` : "";
  return { text: `Your spending adds up to ${money(o.now)} a month. ${aim}, ${what}${goals}`, button: one ? "Add that line" : "Change them" };
}
/**
 * The answer at the top of a page with bills (p2-expenses-no-answer-first-view): what goes out, and what is left over in the
 * one left-over figure of the app (Next best action's spare), in a sentence each. Words only: every figure is compute's.
 * d: this page's compute; spare: Next best action's `spare` when it is ready, else null; o: { money, miss (the guesses'
 * "Is something missing?" answer, or null), waits (most of the month is our guesses), drawing (retired, living on savings as
 * the plan intends) }. -> { head, lede, guess } (guess: "" when no line of the month is ours).
 */
export function heroWords(d, spare, { money = String, miss = null, waits = !!spare?.waits, drawing = false } = {}) {
  const head = `${money(d.monthly)} goes out each month.`;
  let lede;
  if (!d.income) lede = "Add what comes in on Income to see what is left over.";
  // (our guesses more than comes in: said plainly, as the old tile did, part 3 review)
  else if (spare && waits) lede = spare.monthly < 0 ? "Most of this is our guess, and it is more than comes in, so it is probably too high. Type your real bills below."
    : "Most of this is our guess, so what is left over waits for your real bills.";
  else if (spare && miss) lede = `Your list may be missing about ${money(Math.round(miss.rest / 10) * 10)} a month: see "Is something missing?" just below.`;
  else if (spare) {
    const v = spare.monthly, held = spare.held > 0.5;
    if (v >= 0) lede = `After tax, spending and saving${spare.debtExtra > 0 ? `, and ${money(spare.debtExtra)} extra on debts` : ""}, ${money(v)} a month${held ? ", counting uneven pay at what you can count on," : ""} is left over.`;
    else if (drawing) lede = `About ${money(-v)} a month comes from your savings, as your retirement plan intends.`;
    else if (held) lede = `In a lean month, ${money(-v)} more goes out than comes in; when all your uneven pay comes in, ${spare.fullKind === "ahead" ? `about ${money(spare.fullAbout)} is left` : spare.fullKind === "even" ? "it only just about breaks even" : `it is still about ${money(-spare.fullAbout)} short`}.`;
    else lede = `After tax and saving, ${money(-v)} a month more goes out than comes in.`;
  } else lede = d.leftOver >= 0 ? `Before tax, ${money(d.leftOver)} a month of your pay is not spent; tax and saving are not taken out yet.`
    : `Before tax, ${money(-d.leftOver)} a month more goes out than your pay brings in; tax and saving are not taken out yet.`;
  const guess = !(d.guessedMonthly > 0) ? "" : d.monthly - d.guessedMonthly < 5 ? "All of it is our guess for now." : `About ${money(Math.round(d.guessedMonthly / 10) * 10)} of it is our guess for now.`;
  return { head, lede, guess };
}
/**
 * The hero's one filled link, or null while another filled button is on the first view (other: the "Is something missing?"
 * card, a card file to bring in, the bank showing more, a paid-off debt's Stop). Same inputs as heroWords. -> { label, href } | null.
 */
export function heroAction(d, spare, { waits = !!spare?.waits, drawing = false, other = false } = {}) {
  if (other) return null;
  if (!d.income) return { label: "Add what comes in ›", href: "#/cashflow/income" };
  if (!spare || waits || drawing) return { label: "See how it is worked out ›", href: "#/overview/next-best-action" };
  if (spare.monthly >= 100) return { label: "Choose where it goes ›", href: "#/overview/next-best-action" };
  return { label: "Set spending limits ›", href: "#/cashflow/budget" };
}
/** The empty page's one sentence:"People like you (one adult renting in Texas on about $48,000 a year) spend about $2,910 a month." */
export const emptyWords = (spend, money) => `People like you (${spend.who}) spend about ${money(spend.total)} a month${spend.mortgage ? ", besides the mortgage" : ""}.`;
/** What the list adds up to: { lines (counted this month), monthly (the headline's figure), notNow (ended, not yet, one time: the rows) }. */
export function linesTotal(d, debtRows = []) {
  const counted = d.items.filter((x) => x.active && x.period !== "once");
  return { lines: counted.length + debtRows.length, monthly: d.monthly, notNow: d.items.filter((x) => !counted.includes(x)) };
}
export const linesWords = (n) => `${n} ${n === 1 ? "line" : "lines"}`;
/** "13 lines add up to $5,826 a month" (c2-P12: one short sentence, the rows not counted said on their own quiet line). */
export const totalWords = (t, money) => `${linesWords(t.lines)} add${t.lines === 1 ? "s" : ""} up to ${money(t.monthly)} a month`;
/** The rows the month does not count, said once: "Daycare has ended and is not counted." / "Not counted in the month: ...". */
export function notNowWords(items) {
  if (!items?.length) return "";
  const why = (x) => (x.ended ? "has ended" : x.upcoming ? "has not started yet" : "is a one-time cost");
  if (items.length === 1) return `${items[0].name} ${why(items[0])} and is not counted.`;
  const tag = (x) => (x.ended ? "ended" : x.upcoming ? "not started yet" : "one time");
  const names = items.map((x) => `${x.name} (${tag(x)})`);
  return `Not counted in the month: ${names.slice(0, -1).join(", ")} and ${names.at(-1)}.`;
}

// The short form (j2-F15, p2-edit-form-far-and-long, 2026-11-26): what it is, how much, how often (chips), its kind and "I must pay
// this" first; the rest under the kit's "More details (optional)" (more: true), whose line says when it holds a change. The kind
// stays in sight (docs/OPTIONAL.md R21: a hidden default would mislead) and is guessed from the name on Add.
export const FIELDS = [
  // (no grey example in the box, smart guesses C6: grey means counted; the example is the help line)
  { key: "name", label: "What is it", type: "text", required: true, help: "for example, rent" },
  // no guess of ours here yet (README "Smart guesses C6"): an empty box with no guess gets an example (spec 9.2; C6 review round 2,
  // P8: a bare box on a blank plan)
  { key: "amount", label: "Amount", type: "money", required: true, min: 0, help: "what you pay each time, for example 1,200" },
  { key: "period", label: "How often", type: "select", options: PERIOD_OPTIONS },
  { key: "category", label: "Kind", type: "select", options: Object.entries(CATEGORIES).map(([value, c]) => ({ value, label: c.label })) },
  { key: "essential", label: "I must pay this", type: "checkbox" },
  { key: "inflates", label: "Goes up with prices over the years", type: "checkbox", more: true },
  { key: "startDate", label: "Starts", type: "date", help: "Leave empty if it has already started.", more: true },
  { key: "endDate", label: "Ends", type: "date", help: "Leave empty if it does not end.", more: true },
];

const periodWords = (p) => periodLabel(p).toLowerCase();
// The shell re-renders after store.update, so a confirmation waits here for the next render.
let pending = null;
let missingSaid = null;
// #/cashflow/expenses?edit=<id>&back=<group/id>: Bills, Subscriptions and Irregular expenses open one expense's form here (CF-5,
// F2), once per address; its green line then carries "Back to <that page> ›"
let landedOn = null;
let landedHere = false;   // this address carried ?back= (set each render from the route)   // the line "Is something missing?" leaves, shown where it was

export function render(root, ctx) {
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan, { today: fmt.today() });
  // a row our guesses read from the person's own bank files (R12, C7): said "from your bank", not "our guess"
  const isBank = (x) => typeof x?.id === "string" && plan.guesses?.[`expenses[${x.id}].amount`]?.s === BANK_SPREAD && isGuess(plan, `expenses[${x.id}].amount`);
  // One left-over figure across the app: what is left after tax, spending and saving, the same number the Dashboard
  // and Next best action show. Pay before tax minus spending (this page's own leftOver) left tax out and read about
  // twice as high; it shows only when the after-tax figure cannot be worked out yet, and says so.
  const nba = d.income ? ctx.computeOf("overview/next-best-action", { today: fmt.today() }) : null;
  // our guesses' cards here (spec 11.4, 11.6; overview/guesses): only while that page is in use. Nothing is written before a tap.
  const gm = ctx.modules?.get?.("overview/guesses");
  const reg = gm && ctx.isReady?.(gm) && ctx.features?.enabled?.(gm) ? registryOf(ctx) : null;
  const gOpts = reg ? { estimators: reg.estimators, tables: reg.tables, today: fmt.today() } : null;
  let miss = null;
  if (gOpts && d.count > 0) { try { miss = spendMissing(plan, gOpts); } catch { miss = null; } }
  if (!miss?.rows?.length) miss = null;
  // (the left-over tile became a sentence of the hero, heroWords: p2-expenses-no-answer-first-view; the same cases and words)
  const spare = nba?.ready ? nba.spare : null;
  const drawing = !!(spare && nba.drawing && spare.monthly < 0);
  // "Set your month in one number" (owner, 2026-11-07): the month said as what is left over in checking, or as one spending
  // figure; the other is worked out and written into the same rows Get started's spending question writes (setup compute.js
  // applyLeftOver / applyMonthTotal). The bills typed on this page stay; the rows are what is not listed here.
  // (p2-expenses-folds-look, 2026-11-26: a part of the one card under the answer, drawn by more.js, not a blue hand-written fold)
  const monthPart = () => {
    if (!d.income) return null;
    const m = (v) => fmt.money(Math.round(v), cur);
    const note = nba?.ready ? nba.spare.fromLeft : null;
    const guess = applies(plan) ? ctx.guess : null;
    const host = ui.h("div");
    const answers = spendAnswers(plan);
    // every write of the shortcut carries an Undo that puts the plan back whole: the bills, spending once work stops (which follows
    // the bills), Get started's notes and our guesses (c2-P1, c2-P2: the kit's field-by-field Undo kept what the guesses' refresh moved)
    const writeMonth = (mutate, text, retireMoved) => {
      const undo = undoWhole(ui, store, mutate, ["expenses", "retirement", "guide", "guesses"]);
      pending = { text, undo, undoneText: `Undone: your bills are back as they were${retireMoved ? ", and so is your spending once work stops" : ""}.` };
      if (!undo) store.update(() => { });   // (nothing changed: draw the page again, so the green line shows)
    };
    // what the change does to spending once work stops (the plan's own refresh included, when the store can say): a sentence or ""
    const retireWords = (mutate) => {
      let after = null;
      try { after = store.preview ? store.preview(mutate) : (() => { const c = structuredClone(plan); mutate(c); return c; })(); } catch { after = null; }
      const a = Number(after?.retirement?.spendingMonthly), b = Number(plan.retirement?.spendingMonthly);
      return a > 0 && Math.abs(a - (b > 0 ? b : 0)) >= 1 ? ` Your spending once work stops becomes ${m(a)} a month too.` : "";
    };
    const sayNo = (r, know, n, ins) => {
      const what = know === "left" ? (n < 0 ? "that" : `a ${m(n)} leftover`) : `${m(n)} a month`;
      // the spending groups typed on Get started are rows of this very list (setup-x-...): said by name, with the amount, and settled here
      // (follow-up 2026-11-07: this said "Get started, question 6" and gave no way to say the leftover is right)
      if (r.why === "typed") {
        const mine = (plan.expenses ?? []).filter((x) => typeof x.id === "string" && x.id.startsWith("setup-x-") && x.id !== "setup-x-total" && !isGuess(plan, `expenses[${x.id}].amount`));
        const names = groupNamesWords(mine.map((x) => x.name));
        // the leftover wins: the groups typed give way to our split of what it leaves room for (rows: {} = none typed). Worked out on
        // a copy first, so the question names each row with its new figure before the tap (c2-P1), and the write carries an Undo.
        const again = { ...ins, rows: {} };
        const c2 = structuredClone(plan), r2 = know === "left" ? applyLeftOver(c2, again, fmt.today(), { guess }) : null;
        const mut2 = (p) => { applyLeftOver(p, again, fmt.today(), { guess }); };
        const re = r2?.ok ? rewriteWords(plan.expenses ?? [], c2.expenses ?? [], m) : null;
        const ret2 = r2?.ok ? retireWords(mut2) : "";
        const pair = ui.h("div", { style: { display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "8px" } },
          ui.h("button", { type: "button", class: "secondary", onClick: () => host.replaceChildren() }, "My spending is right"),
          know === "left" ? ui.h("button", { type: "button", class: "secondary", onClick: () => {
            if (!r2?.ok) { sayNo(r2 ?? r, know, n, again); return; }
            host.replaceChildren();
            writeMonth(mut2, `Done: ${n < 0 ? `with your checking going down ${m(-n)} a month` : `with ${m(n)} left over each month`}, you spend about ${m(r2.month)} a month. ${re?.n ? `${re.n === 1 ? "One line" : `${re.n} lines`} you typed changed: ${re.text}.` : "The groups you typed were replaced by our split of that."}`, !!ret2);
          } }, "What's left over is right") : null);
        const ifLeft = re?.n ? ` If what's left over is right, we change ${re.n === 1 ? "one line" : `${re.n} lines`}: ${re.text}.${ret2}` : "";
        host.replaceChildren(ui.h("div", {}, ui.notice("warn", `The spending you typed in groups${names ? ` (${names})` : ""} comes to ${m(r.allowed + r.over)} a month, which is more than ${what} allows. With that ${know === "left" ? "leftover" : "month"}, your groups can add up to at most ${m(Math.max(0, r.allowed))} a month. They are in the list below. Which is right?${ifLeft}`), pair));
        return;
      }
      const text = r.why === "pay" ? "What comes in and your bills are needed first to work this out. Add them, then try again."
        : r.why === "more-than-pay" ? (r.available > 0 ? `That is more than comes in after tax and saving (about ${m(r.available)} a month). Check the amount.` : "That is more than comes in after tax and saving. Check the amount, or add what comes in first.")
        : r.why === "step" ? "We could not match that amount, even to within a couple of dollars. Try a figure a few dollars higher or lower."
        : `Your bills and loan payments listed on this page come to ${m(r.over)} a month more than ${what} allows. Which is right: this amount, or your bills? Check the bills below, or type a different amount.`;
      host.replaceChildren(ui.notice("error", text));
    };
    // the same plain choice as Get started, in the person's words: what stays in checking, or what they spend
    let know = "left";
    const formHost = ui.h("div");
    const drawForm = () => {
      const left = know === "left";
      formHost.replaceChildren(ui.form([
        // (not marked required: it sits in a shut part, and Save with it empty says so in the part: "Type an amount first")
        { key: "amount", label: left ? "How much does your checking go up in a normal month?" : "About how much do you spend in a month, in all?", type: "money",
          help: left ? "Before you move any to savings. Type a minus sign if it goes down, like -200. Not counting what comes out of your paycheck for retirement, or any extra you pay on debts." : "Everything, loan payments included." },
      ], { amount: left && note ? note.left : null }, (v) => {
        if (v.amount === null) { host.replaceChildren(ui.notice("error", "Type an amount first, like 1,000.")); return false; }
        const ins = left ? { ...answers, left: v.amount } : { ...answers, total: v.amount };
        const c = structuredClone(plan);
        const r = left ? applyLeftOver(c, ins, fmt.today(), { guess }) : applyMonthTotal(c, ins, fmt.today(), { guess });
        if (!r.ok) { sayNo(r, know, v.amount, ins); return false; }
        const goals = Number(r.spare?.goalSaving) || 0;
        // every group typed leaves the rest in one rough line that is not a bill you must pay: said plainly (follow-up 2026-11-07)
        const rough = c.expenses.find((x) => x.id === "setup-x-total" && x.essential === false);
        const roughWords = rough ? ` The ${m(rough.amount)} left after the groups you typed is one rough "Other spending" line, and it is not counted as bills you must pay.` : "";
        // with goals, the one left-over figure is what the top of the page says: what stays once the goals take theirs (c2-P6, G1)
        const after = Number.isFinite(r.spare?.monthly) ? r.spare.monthly : null;
        const withGoals = left && goals >= 1 && v.amount >= 0;
        const lead = left ? (withGoals ? `Done. ${m(Math.max(0, after ?? v.amount - goals))} is left over each month once your goals take their ${m(goals)}. You now spend ${r.about ? "about " : ""}${m(r.month)} a month.`
          : `Done: ${v.amount < 0 ? `with your checking going down ${m(-v.amount)} a month` : `with ${m(v.amount)} left over each month`}, you spend ${r.about ? "about " : ""}${m(r.month)} a month.`)
          + (!r.about ? "" : Math.round(r.left) < 0 ? ` The closest we can get is checking going down about ${m(-Math.round(r.left))} a month, because your tax credits move in steps.` : ` The closest we can get is a leftover of about ${m(Math.round(r.left))} a month, because your tax credits move in steps.`)
          : `Done: your month is ${m(v.amount)} in all. Your bills are kept${rough ? "." : " and the rest is shared over the usual groups."}`;
        const mut = (p) => { if (left) applyLeftOver(p, ins, fmt.today(), { guess }); else applyMonthTotal(p, ins, fmt.today(), { guess }); };
        const ret = retireWords(mut);
        const done = `${lead}${roughWords}${ret} ${left && r.spare ? yearSavingWords(r.spare, m) : ""}`.trim();
        // the shortcut writes the month with an Undo on its green line (p2-expenses-one-number-trap)
        const write = () => writeMonth(mut, done, !!ret);
        // on a plan with bills, it says first what it will do to them, in one sentence, and waits for a tap (nothing is written before)
        const said = d.count > 0 ? oneNumberWords(plan.expenses ?? [], c.expenses ?? [], { mode: left ? "left" : "spend", amount: v.amount, month: r.month, now: d.monthly, goals, after }, m) : null;
        if (!said) { write(); return; }
        host.replaceChildren(ui.h("div", { class: "notice info", role: "status" }, ui.h("p", { style: { margin: "0 0 10px" } }, `${said.text}${ret}`),
          ui.h("div", { class: "row" }, ui.button(said.button, () => { host.replaceChildren(); write(); }, { class: "secondary" }), ui.button("Keep my bills", () => host.replaceChildren(), { class: "secondary" }))));
        try { host.scrollIntoView?.({ behavior: "smooth", block: "nearest" }); } catch { /* old browsers */ }
        return false;   // the box keeps what was typed while it asks
      }, { submitLabel: "Save my month" }));
      // the left-over may go below zero ("-200"): a phone's number pad has no minus sign on an iPhone, so this box asks for the
      // keyboard that has one, as Get started's left-over box does (verify 2026-11-07)
      if (left) formHost.querySelector?.('input[name="amount"]')?.setAttribute?.("inputmode", "text");
    };
    const choice = ui.h("div", { class: "chips", role: "radiogroup", "aria-label": "What do you know?" });
    const drawChoice = () => choice.replaceChildren(...[["left", "I know what's left over"], ["spend", "I know what I spend"]].map(([k, label]) =>
      ui.h("button", { type: "button", class: `chip${know === k ? " on" : ""}`, role: "radio", "aria-checked": String(know === k), onClick: () => { know = k; host.replaceChildren(); drawChoice(); drawForm(); } }, label)));
    drawChoice(); drawForm();
    const moved = note ? nba.spare.leftOver - note.left : 0;
    // (kind "more", as the list: parts() draws the list, then this, then "How this is worked out": c2-P9)
    return { id: "month", kind: "more", title: "Just one number", says: note ? "set from left over" : "a shortcut", open: !!note,
      body: [
        ui.h("p", { class: "muted small" }, "Give one total instead of bill by bill: tell us what is left over in a normal month, or what you spend in all, and we work out the other."),
        // below zero with goals, what makes the shortfall is said too ("Your goals take another $300 ...": left2 fix round 1, L-3)
        // (with goals, the figure the top of the page says: what stays once they take theirs, never a second left-over figure: c2-P6)
        note ? ui.h("p", { class: "small" }, nba.spare.goalSaving >= 1 && note.left > 0 ? `Your spending was worked out on ${dayWords(note.on)} so that ${m(Math.max(0, note.left - nba.spare.goalSaving))} is left over each month once your goals take their ${m(nba.spare.goalSaving)}.` : `Your spending was worked out on ${dayWords(note.on)} from ${leftFromWords(note.left, m)}.`, `${Math.abs(nba.spare.leftOver - note.left) < 10 ? leftGoalsWords(note.left, nba.spare.goalSaving, m) : ""}`, Math.abs(moved) >= 10 ? ` Your pay, tax, bills or saving have changed since, so what is left over now reads ${nba.spare.leftOver < 0 ? `checking going down ${m(-nba.spare.leftOver)} a month` : m(nba.spare.leftOver)}. The spending stays as we worked it out. If ${note.left < 0 ? "that" : m(note.left)} is still right, type it again below and we will update your spending.` : "") : null,
        choice, formHost, host] };
  };
  // "Where it goes" is drawn (two bills share a kind): its rows carry the share bars, so the bills below carry none
  let whereShown = false;
  // short each month: say by how much, then the fewest nice-to-haves that close it (tap one to change it), the biggest
  // must-pays when that is not enough, and the goal saving that could pause; Next best action's first step lands here
  const gapCard = () => {
    if (!(nba?.ready && nba.spare.monthly < 0) || nba.spare.waits) return null;   // never what to cut on our guesses
    // retired and living on savings as the plan intends: a calm line, not a list of things to cut
    if (nba.drawing) return ui.h("section", { class: "card" }, ui.h("h2", {}, "Drawn from savings"),
      ui.h("p", {}, `About ${fmt.money(-nba.spare.monthly, cur)} a month comes from your savings. If your investments do about average, your plan can pay for ${fmt.money(nba.drawing.affordableMonthly, cur)} a month of spending and the money lasts; less in a bad run of years (Will the money last? shows how much less).`),
      ui.row(ui.h("a", { class: "btn secondary", href: "#/retirement/projection" }, "Will the money last? ›")));
    const g = closeGap(d.items, -nba.spare.monthly, { goalSaving: nba.spare.goalSaving });
    const m = (v) => fmt.money(v, cur);
    // short only on the careful month (Side income's "count on"): a month that brings the Income page's amount leaves money,
    // so good months make up for lean ones and no must-pay has to go (review 2026-11-02)
    const held = nba.spare.held > 0.5, kind = nba.spare.fullKind, lean = held && kind === "ahead";
    // the form opens under the tapped row of this card, not a screen away in the list (c2-P5)
    const row = (x, detail) => ui.h("li", { role: "button", tabindex: "0", style: { cursor: "pointer" }, onClick: (e) => editRow(x.id, { under: e.currentTarget }),
      onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } } },
      ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, x.name), ui.h("div", { class: "d" }, detail)),
      ui.h("span", { class: "st amount" }, ui.h("div", {}, m(x.monthly)), ui.h("div", { class: "muted small" }, "a month"), ui.h("div", { class: "muted small" }, "Change \u203a")));
    // a trim in the expense's own terms, the amount its form asks for: "$360 once a year instead of $3,000"
    const trimText = (x) => x.period === "monthly" ? `trimming it by ${m(x.trimBy)} a month is enough` : `${m(x.trimTo)} ${periodWords(x.period)} instead of ${m(x.amount)} is enough`;
    const lead = !g.picks.length ? (lean ? "There are no expenses you could cut. Good months make up for lean ones; keep your emergency fund for the months in between." : "There are no expenses you could cut, so the gap has to come from the must-pay bills below or from what goes to saving.")
      : g.enough ? (g.picks.length === 1 ? (g.picks[0].trimBy ? `${g.picks[0].name}: ${trimText(g.picks[0])}.` : `Cutting ${g.picks[0].name} closes it.`) : `Cutting ${g.picks.length === 2 ? "these two" : `these ${g.picks.length}`} expenses closes it:`)
      : `Cutting everything that could be cut (${m(g.niceTotal)} a month) still leaves ${m(g.gap - g.covered)} short${lean ? " in a lean month. Good months make up for the rest; keep your emergency fund for the months in between." : "."}`;
    const must = g.bigMustPays.length && !lean;
    return ui.h("section", { class: "card gap-card" },
      ui.h("h2", {}, "Close the gap"),
      ui.notice("warn", held ? `About ${m(g.gap)} a month more goes out than comes in, after tax and saving, counting uneven pay at what you can count on (Side income). ${lean ? `A month that brings the Income page's amount leaves about ${m(nba.spare.fullAbout)}, so this is about the lean months.` : kind === "even" ? "Even a month that brings the Income page's amount only just about breaks even. This is the first thing to fix." : `Even a month that brings the Income page's amount is about ${m(-nba.spare.fullAbout)} short. This is the first thing to fix.`}`
        : `About ${m(g.gap)} a month more goes out than comes in, after tax and what goes to saving. This is the first thing to fix.`),
      ui.h("p", {}, lead),
      g.picks.length ? ui.h("ul", { class: "page-list" }, g.picks.map((x) => row(x, x.trimBy ? `could be cut \u00b7 ${trimText(x)}` : "could be cut"))) : null,
      must ? ui.h("p", { class: "small", style: { margin: "12px 0 0" } }, g.picks.length ? "The rest has to come from cutting must-pay bills. The biggest:" : "The biggest must-pay bills:") : null,
      must ? ui.h("ul", { class: "page-list" }, g.bigMustPays.map((x) => row(x, "a must-pay bill \u00b7 a cheaper version closes part of it"))) : null,
      g.goalSaving > 0 ? ui.h("p", { class: "muted small" }, `Or for now: ${m(g.goalSaving)} a month goes to your goals, and pausing some of it closes ${g.goalSaving >= g.gap ? "the gap" : "part of the gap"}. `, ui.h("a", { href: "#/goals/goals" }, "Goals \u203a")) : null,
      // the saved debt plan's extra counts as spoken for; when it is what tips the month over, lowering it is a way out too
      nba.spare.debtExtra > 0 ? ui.h("p", { class: "muted small" }, `Or: ${m(nba.spare.debtExtra)} a month extra goes to debts on top of the required payments, and lowering it closes ${nba.spare.debtExtra >= g.gap ? "the gap" : "part of the gap"}. `, ui.h("a", { href: "#/debt/payoff" }, "Pay off debts ›")) : null,
      ui.h("p", { class: "muted small" }, "Tap one to change its amount or give it an end date. The leftover figure updates as soon as you save."),
    );
  };

  // "How this is worked out" (j1-expenses-step: "Next year about ..." left the first view): how the month adds up, next year, the
  // one-time costs not in it
  const howPart = () => ({ id: "how", kind: "how", says: "year and next year",
    body: [
      ui.h("p", {}, "Each line counts at what it comes to in a month: a weekly bill is 52 payments spread over 12 months, a yearly one a twelfth. Loan payments kept only on your Debts page are counted too, as their own lines."),
      // (with our guesses in the month, to three figures: it is not known to the dollar)
      ui.h("p", {}, `${fmt.money(d.yearly, cur)} a year. Next year about ${fmt.money(d.guessedMonthly > 0 ? Number(d.nextYear.toPrecision(3)) : d.nextYear, cur)} once prices rise.`),
      d.oneTime ? ui.h("p", {}, `One-time costs coming up: ${fmt.money(d.oneTime, cur)}, not in the monthly total.`) : null] });
  const out = ui.h("div");

  // the bills fold under one button when there are many and most are our guesses (part 3 of the path: the page opens short);
  // short lists and lists the person has mostly typed stay open. Every action that needs the list or the form opens it.
  // (billsFoldOpen in compute.js: counted by bills, so a plan fresh from Get started opens short)
  const shortOpen = billsFoldOpen(plan, d.items);
  const foldBody = ui.h("div", { style: { display: "grid", gap: "12px" } });
  // a save, edit or remove just happened inside the list: keep it open after the re-render, and show the confirmation above the
  // fold (inside a closed fold it was hidden: verify 2026-11-06)
  const billsOpen = shortOpen || !!pending;
  let fold = null;   // the bills part, once drawn
  const openFold = () => { if (fold) fold.open = true; };
  const backKey = /^[a-z0-9-]+\/[a-z0-9-]+$/.test(ctx.route?.query?.back ?? "") ? ctx.route.query.back : null;
  const backMod = backKey ? ctx.modules?.get?.(backKey) : null;
  landedHere = !!backMod;
  // with a way back the line stays (its button must not leave under the thumb) and is drawn where the form was; without, as before
  let backNote = null;
  // the green line: where the change was (under the saved row, or where a removed row stood, with its Undo: j2-F14) when the
  // list is drawn, else above the parts card; in the list it stays until the next change (c2-P4); above the card one with no Undo goes after 4 seconds, as before
  let rowNote = null;
  if (pending) {
    const said = typeof pending === "string" ? { text: pending } : pending;
    const n = ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: (r) => { pending = said.undoneText ? { text: ui.undoneWords(r, said.undoneText) } : { text: ui.undoneWords(r, `${said.name} is back.`), at: { after: said.id } }; } } : {});
    if (backMod) { n.append(ui.h("div", { class: "row", style: { marginTop: "8px" } }, ui.h("a", { class: "btn", href: `#/${backKey}` }, `Back to ${backMod.title} ›`))); backNote = n; }
    else if (said.at && d.count > 0) rowNote = { n, after: said.at.after ?? null };
    else { out.append(n); if (!said.undo) setTimeout(() => n.remove(), 4000); }
    pending = null;
  }

  // the guesses card's "Use these guesses" is the page's one filled button while it shows: the empty add form waits behind an outlined
  // "+ Add an expense", and the card's "I'll type mine" opens it (whole-app sweep x3, 2026-11-16: "Use these guesses" and "Add
  // expense" both filled on one first view)
  let offered = false;
  let act = null;   // the answer's one filled link (a page with bills), read again by "More on this" at the foot
  if (d.count === 0) {
    // one start (p2-expenses-empty-four-starts, 2026-11-26): one heading, one sentence with what households like this one spend
    // (our estimator, the figure the Dashboard's card gives), one filled "Start with $X", one outlined "I'll type my own bills",
    // and one quiet row for a month known only by what is left over. Nothing is written before a tap.
    let offer = null;
    if (gOpts) { try { offer = fillOffers(plan, { ...gOpts, ignoreLater: true, only: "spend" }); } catch { offer = null; } }
    const spend = offer?.find?.((x) => x.case === "spend") ?? null;
    offered = !!spend;
    if (missingSaid) { root.append(sayNotice(ctx, missingSaid, (kind, text, undo = null) => { missingSaid = { kind, text, undo }; })); missingSaid = null; }
    const mine = () => { if (!showForm) { showForm = true; drawForm(); } formHost.scrollIntoView?.({ behavior: "smooth", block: "start" }); formHost.querySelector?.("input")?.focus?.(); };
    const m0 = (v) => fmt.money(Math.round(v), cur);
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "What goes out each month?"),
      ui.h("p", { class: "lede" }, spend ? emptyWords(spend, m0) : "Add what you pay: rent, bills, groceries, the car. Rough numbers are fine to start."),
      // (a mortgage on Net worth with no payment on Debts: this figure leaves it out and nothing counts it yet: said, with the way)
      spend?.mortgageUnpaid ? ui.h("p", { class: "small" }, "Your mortgage's payment isn't on Debts yet, so it isn't counted. ", ui.h("a", { href: "#/balance/liabilities" }, "Add it on Debts ›")) : null,
      spend ? ui.row(
        ui.button(`Start with ${m0(spend.total)}`, () => {
          missingSaid = { kind: "ok", text: `Saved: about ${m0(spend.total)} a month of spending is counted now, as our guesses. Tap any line below to type what you really pay.`, undo: undoOf(plan) };
          store.update((draft) => { useFillGuesses(draft, { ...gOpts, ignoreLater: true, only: "spend" }); });
        }),
        ui.button("I'll type my own bills", mine, { class: "secondary" })) : null));
    // the quiet rows: a month known only by what is left over, and how the typical figure is made up
    const mp = monthPart();
    // (its own id: an explanation opened here is not remembered open on the full page after Start: c2-P15)
    const how = spend?.rows?.length ? { id: "how-typical", kind: "how", says: `${spend.rows.length} kinds`, body: [
      ui.h("p", {}, `Our guess is what households like yours spend (${spend.who}), kind by kind. Nothing is counted until you tap Start, and every line can be changed after.`),
      ui.h("ul", { class: "page-list" }, spend.rows.map((r) => ui.h("li", {}, ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, r.row === "housing" && spend.mortgage ? `${r.label} (not the mortgage)` : r.label)), ui.h("span", { class: "st amount" }, m0(r.value)))))] } : null;
    // the shortcut first, then how the figure is made up (c2-P9); titled for both its chips, left over or the month in all (c2-P15)
    const card = parts(ctx, mp ? { ...mp, title: "Give one total instead", says: "" } : null, how);
    if (card) root.append(card);
  } else {
    // the bank files compared with this list (bankVsPlan), worked out before the answer is drawn: its cards below carry a filled
    // button of their own, and the first view has one (the cards stay where they were)
    let bk = null;
    try { bk = bankVsPlan(plan, { today: fmt.today() }); } catch { bk = null; }
    const cf = bk?.cardFile;
    // the answer first (p2-expenses-no-answer-first-view): what goes out and what is left over, one sentence each, and one
    // filled link to the next step only while no card below has the page's filled button
    const hw = heroWords(d, spare, { money: (v) => fmt.money(v, cur), miss, drawing });
    act = heroAction(d, spare, { drawing, other: !!miss || !!cf || !!bk?.over || (d.ended ?? []).length > 0 });
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, hw.head),
      ui.h("p", { class: "lede" }, hw.lede),
      hw.guess ? ui.h("p", { class: "muted small" }, hw.guess) : null,
      act ? ui.row(ui.h("a", { class: "btn", href: act.href }, act.label)) : null));
    // "Is something missing?" (spec 11.6): the list typed here is far below what households like this spend; one question with
    // our guesses for the rows not listed (overview/guesses spendMissing; nothing is written before a tap)
    const sayMissing = (kind, text, undo = null) => { missingSaid = { kind, text, undo }; };
    if (missingSaid) { root.append(sayNotice(ctx, missingSaid, sayMissing)); ctx.announce?.(missingSaid.text); missingSaid = null; }
    if (miss) root.append(missingCard(ctx, miss, { reg, today: fmt.today(), say: sayMissing, here: "expenses" }));
    // "That's everything" said, and the list is still far short: one muted line to ask again (UX review 7)
    else if (gOpts && plan.guide?.spendComplete) {
      let again = false;
      try { again = spendSaidComplete(plan, gOpts); } catch { again = false; }
      if (again) root.append(ui.h("div", { class: "row", style: { alignItems: "center", margin: "4px 0 12px" } }, ui.h("span", { class: "muted small" }, "You said this list is everything."),
        ui.button("Ask me again", () => { missingSaid = { kind: "ok", text: "We'll ask again: the question is just below the totals." }; store.update((p) => { spendAskAgain(p); }); }, { class: "secondary small" })));
    }
    // two months of bank files that set no spending row yet: why not, and what to do (C7 UX reviews 1 and 3)
    let bankNote = null;
    if (gOpts) { try { bankNote = spendBankNote(plan, gOpts); } catch { bankNote = null; } }
    if (bankNote) root.append(ui.h("p", { class: "muted small", style: { margin: "0 0 12px" } }, bankNote.text, " ", ui.h("a", { href: bankNote.link.href }, bankNote.link.label)));
    // the bank files show more going out than this page lists (bankVsPlan): each kind the bank shows more of, one tap to add
    // the rest, so every figure in the plan follows (round 4, 2026-11-02)
    const ten = (v) => Math.round(v / 10) * 10;
    // months left out for a payment that went to one of two cards (ledger unsureWords), said under the card that compares
    const unsureNote = () => ((bk?.unsure ?? []).length ? ui.h("p", { class: "muted small" }, bk.unsure.map((u) => u.text).join(" ")) : null);
    // the gap is mostly payments to a card whose file isn't in: nobody has seen what they bought, so its file comes first,
    // never an "Add" for it (re-check 4, 2026-11-02)
    // (two cards at one bank with no file for either: "Bring in the card files", over the months whole but for them; re-check 5)
    if (cf) root.append(ui.h("section", { class: "card" }, ui.h("h2", {}, `${cf.title} before adding more here`),
      ui.h("p", {}, `Over the last ${cf.months}${cf.whole ? " whole" : ""} months about ${fmt.money(ten(cf.monthly), cur)} a month went to ${cf.the} from your bank, but ${cf.plural ? "their own files aren't in, so what they bought isn't sorted into kinds yet. Bring them in" : "its own file isn't in, so what it bought isn't sorted into kinds yet. Bring it in"}, then compare again.`),
      ui.row(ui.h("a", { class: "btn", href: cf.href }, cf.title)), unsureNote()));
    if (bk?.over) {
      root.append(ui.h("section", { class: "card" }, ui.h("h2", {}, "Your bank shows more going out"),
        ui.h("p", {}, `Over the last ${bk.months} whole months your bank files show about ${fmt.money(ten(bk.bankOut), cur)} a month going out; this page lists ${fmt.money(ten(bk.planOut), cur)}. Add what is missing, and every figure in the plan follows.${bk.cards >= 1 ? ` Another ${fmt.money(ten(bk.cards), cur)} a month went to cards whose files aren't in; that is not counted here until their files show what it bought.` : ""}`),
        bk.lines.length ? ui.h("ul", { class: "page-list" }, bk.lines.map((x) => ui.h("li", {},
          ui.h("span", { class: "ic" }, x.icon),
          // a row of ours (x.ours): the bank's figure takes the place of our guess, so the line says "our guess" and "Use"
          ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, x.label), ui.h("div", { class: "d" }, x.ours ? (x.plan - x.ours.amount > 0.5 ? `bank about ${fmt.money(ten(x.bank), cur)} a month, listed here ${fmt.money(ten(x.plan), cur)}, ${fmt.money(ten(x.ours.amount), cur)} of it our guess` : `bank about ${fmt.money(ten(x.bank), cur)} a month, our guess ${fmt.money(ten(x.plan), cur)}`) : x.plan > 0.5 ? `bank about ${fmt.money(ten(x.bank), cur)} a month, listed here ${fmt.money(ten(x.plan), cur)}` : `bank about ${fmt.money(ten(x.bank), cur)} a month, not listed here`)),
          ui.h("span", { class: "st" }, ui.button(x.ours ? `Use ${fmt.money(ten(x.bank), cur)}` : `Add ${fmt.money(ten(x.more), cur)}`, () => {
            // (the words first: the page draws again inside store.update)
            const id = ui.uid(), said = addFromBank(structuredClone(plan), x, id);
            if (!said) return;
            pending = fromBankWords(said, cur);
            store.update((p) => { addFromBank(p, x, id); });
          }, { class: "secondary small" }))))) : null,
        bk.unfiled >= 50 ? ui.h("p", { class: "muted small" }, `About ${fmt.money(ten(bk.unfiled), cur)} a month of it is not filed under a kind yet. `, ui.h("a", { href: "#/transactions/categorize" }, "File it \u203a")) : null, unsureNote()));
    }
    const gc = gapCard();
    if (gc) root.append(gc);
    // a debt paid off whose payment is still listed: one tap stops it from today, and the left-over figure grows by it
    for (const x of d.ended ?? []) {
      root.append(ui.h("section", { class: "card" }, ui.h("h2", {}, `${x.debtName} is paid off`),
        ui.h("p", {}, `Its payment, ${x.name} (${fmt.money(x.monthly, cur)} a month), is still counted here. Stop it, and that money is free for your next step.`),
        ui.row(ui.button(`Stop ${x.name} from today`, () => {
          pending = `${x.name} stopped: ${fmt.money(x.monthly, cur)} a month is free from today.`;
          const y = new Date(`${fmt.today()}T12:00:00`); y.setDate(y.getDate() - 1);
          const before = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}`;
          store.update((p) => { const e = (p.expenses ?? []).find((z) => z.id === x.id); if (e) e.endDate = before; });
        }), ui.button("It is something else", () => editRow(x.id), { class: "secondary" }))));
    }
    // a kind that is only Get started's rows is named as the row ("Eating out and fun", "Home costs"), and one that is only
    // our guesses says so, its bar in the calm colour (a guess never looks like a figure the person gave)
    const ofKind = (c) => d.active.filter((x) => (CATEGORIES[x.category] ? x.category : "other") === c.category);
    const isOurs = (x) => typeof x.id === "string" && isGuess(plan, `expenses[${x.id}].amount`) && !isBank(x);
    const barOf = (c) => {
      const xs = c.virtual ? [] : ofKind(c), setupOnly = xs.length > 0 && xs.every((x) => String(x.id ?? "").startsWith("setup-x-"));
      return { label: setupOnly ? xs.map((x) => x.name).join(", ") : c.label, ours: xs.length > 0 && xs.every(isOurs), bank: xs.length > 0 && xs.every(isBank) };
    };
    // the numbers drawn (F-024): each tile carries a bar of its own share of the month, inside the tile, so it reads the
    // same side by side or stacked at 320 px (a1-P2: one bar under both tiles read as a progress bar with no key);
    // nothing when one of them is zero
    const mustTile = ui.stat("Must-pay bills", fmt.money(d.essentialMonthly, cur), "a month, the ones that cannot wait");
    const cutTile = ui.stat("Could be cut", fmt.money(d.optionalMonthly, cur), "a month, nice to have but not needed");
    if (d.essentialMonthly > 0 && d.optionalMonthly > 0) {
      const [a, b] = splitShares(d.essentialMonthly, d.optionalMonthly);
      for (const [tile, pct] of [[mustTile, a], [cutTile, b]]) { const bar = progress(pct / 100, { label: tileShareWords(pct) }); if (bar) tile.append(ui.h("div", { style: { marginTop: "8px" } }, bar)); }
    }
    foldBody.append(ui.row(mustTile, cutTile));
    const activeCount = d.items.filter((x) => x.active).length;
    // one row per kind (Get started's seven rows): "Where it goes" would only repeat the list below it
    whereShown = d.byCategory.length > 0 && d.byCategory.length < activeCount;
    if (whereShown) foldBody.append(ui.h("section", { class: "ex-sec" }, ui.h("h3", {}, "Where it goes"),
      ui.h("ul", { class: "page-list" }, d.byCategory.map((c) => { const b = barOf(c); return ui.h("li", {},
        ui.h("span", { class: "ic" }, c.icon),
        ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, b.label), ui.h("div", { style: { margin: "6px 0 0" } }, progress(c.share, { label: shareBarWords(b.label, c.share), tone: b.ours ? "muted" : "accent" }))),
        ui.h("span", { class: "st amount" }, ui.h("div", {}, fmt.money(c.monthly, cur)), ui.h("div", { class: "muted small" }, b.ours ? `a month \u00b7 our guess` : b.bank ? `a month \u00b7 from your bank` : `a month \u00b7 ${c.percent}%`)),
      ); })),
      // a payment kept only on the Debts page is counted, and said by name, so the total is never short of it
    ));
  }
  // the before-tax "you spend more than comes in" gives way to the after-tax figure the tile shows, whichever way it falls
  for (const w of d.warnings) if (!(nba?.ready && w === d.overspend) && !(d.guessedShare >= 0.5 && w === d.overspend)) root.append(ui.notice("warn", w));
  const formCard = ui.card(null);
  const formHost = ui.h("div");
  let showForm = d.count === 0 && !offered;
  // one form: the add form at the foot of the list, or a bill's own form right under its row (ui.openUnder), never both open
  const buildForm = (x, { onCancel = null, head = false } = {}) => {
    const values = x ? { ...x, inflates: x.inflates !== false } : { category: "other", period: "monthly", essential: true, inflates: true };
    // (a bill's own form: its name box already holds the name, so no "for example, rent" under it: c2-P15)
    const f = ui.form(x ? FIELDS.map((fd) => (fd.key === "name" ? { ...fd, help: undefined } : fd)) : FIELDS, values, (v) => {
      const clean = { name: v.name.trim(), category: v.category, amount: v.amount ?? 0, period: v.period, essential: !!v.essential, inflates: !!v.inflates, startDate: v.startDate || "", endDate: v.endDate || "" };
      if (!clean.name) return;
      // our guess typed over: the person's now (said, since the box opened with our figure in it)
      const wasOurs = x && typeof x.id === "string" && isGuess(plan, `expenses[${x.id}].amount`);
      // the figure said back (j2-F44): "Eating out saved: $300 a month."
      const id = x ? x.id : ui.uid();
      const said = savedWords(clean.name, x ? "saved" : "added", clean.amount, clean.period, (v) => fmt.money(v, cur));
      pending = { text: wasOurs ? `${said} It is your figure now.` : said, at: { after: id } };
      store.update((p) => {
        p.expenses = p.expenses ?? [];
        // saving the form makes its amount the person's, even when it is the figure we guessed (it stops being ours)
        if (x) { const i = p.expenses.findIndex((y) => y.id === x.id); if (i >= 0) { p.expenses[i] = { ...p.expenses[i], ...clean }; clearGuess(p, `expenses[${x.id}].amount`); } }
        else p.expenses.push({ id, ...clean });
      });
    }, { submitLabel: x ? "Save changes" : "Add expense", resetAfter: !x, onCancel });
    periodChips(ui, f);
    foldStatus(ui, f, expenseMoreWords(values, fmt.date));
    // picking a kind suggests whether it is a must-pay; on Add, the name suggests the kind until the person picks one
    const catSel = f.querySelector?.('[name="category"]'), essBox = f.querySelector?.('[name="essential"]'), nameBox = f.querySelector?.('[name="name"]');
    if (catSel && essBox && !x) {
      let picked = false;
      catSel.addEventListener("change", (e) => { if (e?.isTrusted !== false) picked = true; essBox.checked = (CATEGORIES[catSel.value] ?? CATEGORIES.other).essential; });
      nameBox?.addEventListener?.("change", () => { const k = guessCategory(nameBox.value); if (k && !picked) { catSel.value = k; essBox.checked = CATEGORIES[k].essential; } });
    }
    const ours = x && typeof x.id === "string" && isGuess(plan, `expenses[${x.id}].amount`);
    return ui.h("div", {},
      x ? null : ui.h("h2", {}, "Add an expense"),
      // opened from another page or card: one line says which bill, with the way back beside it (c2-P5)
      x && head ? ui.h("div", { class: "row", style: { alignItems: "center", justifyContent: "space-between", margin: "0 0 8px" } }, ui.h("h2", { style: { margin: 0 } }, `Change ${x.name}`),
        backMod ? ui.h("a", { href: `#/${backKey}`, style: { display: "inline-flex", alignItems: "center", minHeight: "44px" } }, `Back to ${backMod.title} \u203a`) : null) : null,
      ours ? ui.h("p", { class: "muted" }, isBank(x) ? "This amount is what your bank files show going out on it, a month. It follows them until you type your own figure and save." : "This amount is our guess for now: what a household like yours usually spends. Type what you really pay and save, and it is yours.") : null,
      f,
      // removed at once, the green line with an outlined Undo where the row stood (p2-remove-browser-dialog-no-undo, j2-F14)
      x ? ui.h("p", { style: { marginTop: "12px" } }, ui.button(`Remove ${x.name}`, () => {
        const before = shownOrder[shownOrder.indexOf(x.id) - 1] ?? null;
        const undo = removeWithUndo(ui, store, "expenses", x.id);
        if (undo) pending = { text: `${x.name} removed.`, undo, name: x.name, id: x.id, at: { after: before } };
      }, { class: "danger" })) : null);
  };
  let refit = null;   // the empty page's form card shows only once it holds something
  const drawForm = () => { drawForm0(); refit?.(); };
  const drawForm0 = () => {
    formHost.innerHTML = "";
    if (backNote) formHost.append(backNote);
    // opened from another page with a way back: after Cancel (or with no save) that way back is still offered
    else if (backMod && landedHere) formHost.append(ui.h("div", { class: "row", style: { marginBottom: "12px" } }, ui.h("a", { class: "btn secondary", href: `#/${backKey}` }, `Back to ${backMod.title} ›`)));
    if (!showForm) {
      // (an empty page that offers our figure has "I'll type my own bills" in its hero: no second way to the same form)
      if (d.count > 0) formHost.append(ui.button("+ Add another line", () => { closeEdit?.(); showForm = true; drawForm(); }, { class: "secondary" }));
      return;
    }
    formHost.append(buildForm(null, { onCancel: (d.count > 0 || offered) ? () => { showForm = false; drawForm(); } : null }));
  };
  // a bill's own form, in place under its row (p2-edit-form-far-and-long): the page does not jump a screen away
  const rowEls = new Map();
  const shownOrder = [];   // the rows' ids in the order drawn: where a removed row stood
  let closeEdit = null;
  // under: the row tapped in another card ("Close the gap"); landed: opened from another page (?edit=): the row goes to the top of
  // the screen with a one-line heading, so the form is not cut off at the foot (c2-P5)
  const editRow = (id, { under = null, landed = false } = {}) => {
    const x = (plan.expenses ?? []).find((y) => y.id === id), li = under ?? rowEls.get(id);
    if (!x || !li) return;
    closeEdit?.(); closeEdit = null;
    if (showForm && d.count > 0) { showForm = false; drawForm(); }
    if (!under) openFold();
    const close = ui.openUnder(li, (holder) => holder.append(buildForm(x, { head: landed || !!under, onCancel: () => { closeEdit?.(); closeEdit = null; } })));
    closeEdit = close;
    // (after the shell has put the page where it lands: the row then goes to the top of the screen, under the top bar; the kit's
    // reveal leaves a row that is already on screen where it is, so this scrolls itself)
    if (landed && typeof document !== "undefined" && typeof window !== "undefined") setTimeout(() => {
      try {
        const bar = document.getElementById?.("topbar")?.getBoundingClientRect().bottom ?? 0;
        window.scrollTo({ top: Math.max(0, window.scrollY + li.getBoundingClientRect().top - bar - 8) });
      } catch { /* a page drawn without a screen (the view tests), or an old browser */ }
    }, 150);
  };
  drawForm();
  const fresh = ctx.route !== landedOn; landedOn = ctx.route;
  const askedEdit = fresh && ctx.route?.query?.edit ? (plan.expenses ?? []).find((x) => x.id === ctx.route.query.edit) ?? null : null;
  if (fresh && ctx.route?.query?.edit && !askedEdit) out.append(ui.notice("info", "That expense is no longer on the list. It may have been removed; the rest are below."));

  if (d.count > 0) {
    // a row says its name, the amount a month on the right, and under the name only what is new (j1-expenses-step): whose figure
    // it is while some of the list is ours, what it is each time when that is not a month, and its dates. Nothing else.
    const anyOurs = d.items.some((x) => typeof x.id === "string" && isGuess(plan, `expenses[${x.id}].amount`));
    const sub = (x) => rowWords(x, { ours: typeof x.id === "string" && isGuess(plan, `expenses[${x.id}].amount`), bank: isBank(x), anyOurs, money: (v) => fmt.money(v, cur), date: fmt.date });
    // the payments the month counts from the Debts page (j2-F18, p2-expenses-total-not-list): a read-only row each at the top of
    // the list, drawn like the others, so the list adds up to the headline. No figure changes: these are compute's own fromDebts.
    const debtRows = debtLines(plan, d);
    // ("Change on Debts" under the tag in the left column, which wraps; only the amount on the right: c2-P8, 320 px Largest text)
    const debtLi = (x) => ui.h("li", { class: "ex-debt" },
      ui.h("a", { href: "#/balance/liabilities", class: "ex-row-link", "aria-label": `${x.name}, ${fmt.money(x.monthly, cur)} a month, from your Debts page. Change it on Debts` },
        ui.h("span", { class: "ic" }, x.icon),
        ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, x.name), ui.h("div", { class: "d" }, x.guessed ? "from your Debts page · our guess" : "from your Debts page"), ui.h("div", { class: "d" }, "Change on Debts \u203a")),
        ui.h("span", { class: "st amount" }, ui.h("div", {}, fmt.money(x.monthly, cur)), ui.h("div", { class: "muted small" }, "a month"))));
    // the list ends with what it adds up to, the headline's own figure: "13 lines add up to $5,826 a month", and the rows not counted
    const totalLine = () => {
      const t = linesTotal(d, debtRows);
      return [ui.h("p", { class: "ex-total" }, ui.h("strong", {}, totalWords(t, (v) => fmt.money(v, cur)))), t.notNow.length ? ui.h("p", { class: "muted small ex-total" }, notNowWords(t.notNow)) : null];
    };
    const rowLi = (x, attrs, ...kids) => { const li = ui.h("li", attrs, ...kids); rowEls.set(x.id, li); return li; };
    const rows = [...d.items].sort((a, b) => Number(b.active) - Number(a.active) || b.monthly - a.monthly);
    shownOrder.push(...rows.map((x) => x.id));
    // the Debts rows come after the bills typed here (c2-P11: four of them filled the first screen), before the ones not counted
    const nActive = rows.filter((x) => x.active).length;
    // the numbers drawn (F-024): with one bill per kind there is no "Where it goes", so each bill counted in the month has
    // its share of the month as a bar under its line (the same bar; a figure of ours in the calm colour). Never both sets.
    // (a length with no track, the biggest bill the full width: a bar chart beside the amounts, never read as how much of a
    // bill is paid, a1-P6; its share of the month is said in words to a screen reader. No figure is added to the first view.)
    const biggest = Math.max(0, ...d.items.filter((x) => x.active && x.monthly > 0).map((x) => x.monthly));
    const shareBar = (x) => {
      if (whereShown || !x.active || !(x.monthly > 0) || !(d.monthly > 0) || !(biggest > 0)) return null;
      const share = x.monthly / d.monthly, ours = typeof x.id === "string" && isGuess(plan, `expenses[${x.id}].amount`) && !isBank(x);
      const bar = progress(x.monthly / biggest, { label: shareBarWords(x.name, share), tone: ours ? "muted" : "accent", track: false });
      return bar ? ui.h("div", { style: { margin: "6px 0 0" } }, bar) : null;
    };
    // a bill row: its name, the line of what is new, and on the right the amount and a ">" (c2-P7: a row you can change says so);
    // a row not counted this month says it once, by its date ("ended 8/31/2026"), with no amount (c2-P12)
    const billLi = (x) => rowLi(x, { role: "button", tabindex: "0", style: { cursor: "pointer", opacity: x.active ? 1 : 0.6 },
        onClick: () => editRow(x.id),
        onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } } },
        ui.h("span", { class: "ic" }, x.icon),
        ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, x.name), sub(x) ? ui.h("div", { class: "d" }, sub(x)) : null, shareBar(x)),
        ui.h("span", { class: "st amount ex-go" }, !x.active ? null : ui.h("div", {}, x.period === "once" ? fmt.money(x.amount, cur) : fmt.money(x.monthly, cur)), !x.active ? null : ui.h("div", { class: "muted small" }, x.period === "once" ? "one time" : "a month")),
        ui.h("span", { class: "ex-chev muted", "aria-hidden": "true" }, "\u203a"));
    foldBody.append(ui.h("section", { class: "ex-sec ex-list" },
      ui.h("ul", { class: "page-list" }, rows.slice(0, nActive).map(billLi), debtRows.map(debtLi), rows.slice(nActive).map(billLi)),
      totalLine(),
      ui.h("p", { class: "muted small" }, d.guessedMonthly > 0 ? "Tap a line to change it. Our guesses fill in what you haven't typed; as you type yours, the rest may adjust so the month stays near what households like yours spend in all." : "Tap a line to change it."),
      formHost,
    ));
    if (rowNote && !placeNote(ui, foldBody.querySelector?.(".ex-list")?.querySelector?.("ul"), rowEls, rowNote.n, rowNote.after)) out.append(rowNote.n);
    // the answer's parts, as rows of one card under it (p2-expenses-folds-look): the list a family uses most first, then "Just one
    // number", then "How this is worked out" (c2-P9)
    const mp = monthPart();
    // (kind "more": parts() keeps the order given among "more" parts, so the list comes first, then "Just one number", then "how")
    const card = parts(ctx, { id: "bills", kind: "more", title: "See or change each bill", says: linesWords(linesTotal(d, debtLines(plan, d)).lines), open: billsOpen, body: foldBody }, mp, howPart());
    fold = card?.querySelector?.('[data-part="bills"]') ?? [...(card?.querySelectorAll?.("details") ?? [])].at(-1) ?? null;
    root.append(out, card);
    // the way on, at the foot (kit j61): how the left-over figure is reached (left out while the answer's own button goes
    // there), and the bills that come back
    const linkCard = links(ctx, [
      act?.href === "#/overview/next-best-action" ? null : { href: "#/overview/next-best-action", ask: "How is what is left over worked out?", says: "What to do with spare money" },
      { href: "#/cashflow/recurring", ask: "Which bills come back every month?", says: "Bills and regular payments" }]);
    if (linkCard) root.append(linkCard);
  } else {
    formCard.append(out, formHost);
    // (an empty card says nothing: it shows once it holds the form or a line)
    const fit = () => { formCard.style.display = (formHost.childNodes?.length || out.childNodes?.length) ? "" : "none"; };
    fit(); refit = fit;
    root.append(formCard);
  }
  root.append(ui.h("style", {}, "[data-page='cashflow/expenses'] .st.amount { text-align: right; } [data-page='cashflow/expenses'] .ex-sec h3 { margin: 4px 0 0; font-size: var(--fs); } [data-page='cashflow/expenses'] .ex-row-link { display: flex; gap: 12px; align-items: flex-start; width: 100%; color: inherit; text-decoration: none; min-height: 44px; } [data-page='cashflow/expenses'] .ex-total { margin: 4px 0 0; text-align: right; } [data-page='cashflow/expenses'] .ex-chev { align-self: center; padding-left: 2px; } [data-page='cashflow/expenses'] .chips .chip.on { background: var(--accent-soft); color: var(--accent-ink); border-color: var(--accent); }"));
  // opened at one expense: its form open and in view (the page scrolls itself, so the shell's "start at the top" gives way)
  if (askedEdit) { const id = askedEdit.id; if (typeof document === "undefined" || !root.isConnected) editRow(id, { landed: true }); else setTimeout(() => editRow(id, { landed: true }), 0); }
}
