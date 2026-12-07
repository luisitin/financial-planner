// modules/overview/dashboard/view.js -- DOM only. Welcome, start-here actions, setup
// steps, and what is coming. Money numbers appear once there is money in the plan: first where you stand (one plain
// sentence, three status lines and your next move, from overview/setup's standing()), then the owner's four tiles.
import { PHASES } from "../../../core/phases.js";
import { usable, offKeys } from "../guide/act.js";
import { pathSummary } from "../guide/compute.js";
import { goalsBehind } from "../alerts/compute.js";
import { checkInDue } from "../monthly-review/compute.js";
import { setupCard } from "../start/compute.js";
import { monthsNear } from "../../../core/words.js";
import { spareLabel, leftGoalsWords } from "../../../core/math/leftover.js";
import { homeNext, calmHeadline, SHORT_LABEL, spareWaitsRow, rowWords, retireRow, rowLabel, goalsTileLine, withRetireAge, ownGuessLine, startLine, headWithAttention, greeting } from "./compute.js";
import { lookNext } from "../../../core/demo/names.js";
import { goalsWords, guessedGoals } from "../plan/words.js";
import { aiHealth } from "../../ai/health.js";
import { fillCard, missingCard, upgradeCard, registryOf, sayNotice, rankedFor, undoOf } from "../guesses/view.js";
import { useFillGuesses } from "../guesses/compute.js";
import { retireWaitRow } from "./compute.js";

// scoped to the where-you-stand card (no new global CSS)
const STYLE = `
.db-now h1 { font-size: var(--fs-xl); margin: 0 0 6px; }
.db-now .db-head { color: var(--text); font-size: var(--fs-md); line-height: 1.45; margin: 0 0 14px; text-wrap: pretty; }
.db-now .db-rows { list-style: none; margin: 0 0 16px; padding: 0; }
@media (min-width: 360px) { .db-now .db-rows:has(+ .db-later) { margin-bottom: 0; } .db-now .db-later li:first-child a { border-top: 1px solid var(--line); } }
.db-now .db-rows li + li a { border-top: 1px solid var(--line); }
.db-now .db-rows a { display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 8px 2px; color: var(--text); text-decoration: none; }
.db-now .db-rows a:hover .db-k { color: var(--accent-ink); }
.db-now .db-dot { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--text-2); }
.db-now .db-dot.ok { background: var(--ok); } .db-now .db-dot.warn { background: var(--warn); } .db-now .db-dot.bad { background: var(--bad); }
.db-now .db-k { flex: 1; min-width: 0; font-weight: 600; line-height: 1.3; }
.db-now .db-s { display: block; font-weight: 400; font-size: var(--fs-sm); color: var(--text-2); margin-top: 2px; }
.db-now .db-v { flex: none; font-weight: 700; font-variant-numeric: tabular-nums; text-align: right; }
.db-now .db-v.open { font-weight: 600; color: var(--accent-ink); }
.db-now .db-chev { flex: none; color: var(--text-2); font-size: 20px; line-height: 1; }
.db-now .db-line { color: var(--text-2); margin: -6px 0 14px; line-height: 1.45; }
.db-now .db-head .db-att { display: inline-flex; align-items: center; min-height: 44px; margin: -8px 0; color: var(--accent-ink); font-weight: 600; text-decoration: none; }
.db-now .db-use { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 48px; margin-top: 10px; }
.db-now .db-go { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 52px; text-align: center; font-size: var(--fs-md); }
.db-now .db-all { display: flex; align-items: center; justify-content: center; min-height: 44px; margin-top: 6px; font-weight: 600; }
/* a 320 px phone: the row's explanation goes under its figure, so the filled button stays on the first screen (stress test 2026-11-11) */
/* ... and the check-in row goes under the filled button there (review 2026-11-11 N10: it pushed the button off a 568 px screen) */
@media (max-width: 359px) { .db-now { display: flex; flex-direction: column; } .db-now > * { order: 1; } .db-now > .db-later { order: 3; margin-top: 10px; } .db-now > .db-all { order: 2; } }
/* every phone (under 520 px): title and figure on the first line, the row's sentence full width beneath (review p1-03: at 390 px
   a 28-word sentence was squeezed into a 218 px column beside the figure; this layout began only under 360 px) */
@media (max-width: 519px) { .db-now .db-rows a { flex-wrap: wrap; row-gap: 2px; column-gap: 8px; } .db-now .db-k { display: contents; } .db-now .db-rows .db-s { order: 5; flex-basis: 100%; padding-left: 18px; margin-top: 0; } .db-now .db-v { margin-left: auto; } .db-now .db-t { flex: 1 1 0; min-width: 0; } }
@media (max-width: 359px) { .db-now .db-go { font-size: var(--fs); } }
.db-hero .db-go { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 52px; margin-top: 14px; text-align: center; font-size: var(--fs-md); }
.db-hero .db-will { margin: 18px 0 0; padding-top: 14px; border-top: 1px solid var(--line); }
.db-hero .db-will-h { margin: 0 0 6px; font-weight: 600; color: var(--text); }
.db-hero .db-will ul { list-style: none; margin: 0; padding: 0; }
.db-hero .db-will li { position: relative; padding: 3px 0 3px 20px; color: var(--text); line-height: 1.4; }
.db-hero .db-will li::before { content: ""; position: absolute; left: 4px; top: 0.75em; width: 7px; height: 7px; border-radius: 50%; background: var(--text-2); }
.db-hero .db-will-note { margin: 10px 0 0; color: var(--text-2); }
/* a long label never leaves its chevron alone on a second line ("Continue your plan: question 2 of 7" / "›"; fix P14) */
.db-hero .db-go, .db-now .db-go { text-wrap: balance; }
.db-hero .db-all { display: flex; align-items: center; justify-content: center; min-height: 44px; margin-top: 6px; font-weight: 600; }
@media (min-width: 720px) { .db-hero .db-go { width: auto; display: inline-flex; padding: 0 22px; } .db-now .db-go { width: auto; display: inline-flex; padding: 0 22px; } .db-now .db-all { display: inline-flex; margin: 0 0 0 16px; } }
`;

/**
 * The one decision while only the spending is missing (ub-b4 item 3, review p1-05): { head, line, use } from the fill card's
 * spending item (guesses guessCards: `total`, `mortgage`). The head never counts the missing figures (a count of one
 * was followed by "Add your retirement savings" once the spending was in: a row that waits on the spending is not drawn, so the
 * count could not be known; fix P6). `hidden`: amounts are hidden on this device, so the outlined button does not ask to accept
 * "$•••" (fix P12). Words only; the figure is the card's own.
 */
export function spendWords(item, { money = (n) => `$${Math.round(n)}`, hidden = false } = {}) {
  return {
    head: "What you spend is missing.",
    line: `Typical for a household like yours${item?.mortgage ? ", besides the mortgage" : ""}: about ${money(item?.total ?? 0)} a month.`,
    use: hidden ? "Use the typical figure for now" : `Use ${money(item?.total ?? 0)} for now`,
  };
}

/** A new phone's preview of what the plan will show (ub-b4 item 1): plain words, no numbers, nothing to tap. */
/** ... and the one quiet line under it (the setup's welcome said both; ub-b4 fix P13). */
export const WILL_NOTE = "Rough numbers are fine. Stop any time.";
export const WILL_SHOW = Object.freeze(["What you own and what you owe", "What's left each month, after tax, bills and saving", "Whether your money lasts once you stop working", "Your next moves, in the order that helps most"]);

/** Where the plan is kept, in the words Get started uses (ub-b4 item 2): a device on its own keeps the plan itself. */
export const PRIVACY = "It stays on this device; nothing goes to the cloud.";
/** ... and a device connected to the PC (store.backend() "server": the pill says "Saved on your computer"; ub-b4 fix P4). */
export const PRIVACY_PC = "It is kept on your own computer; nothing goes to the cloud.";
/** privacyWords(backend) -> the hero's sentence for where the plan is kept: "server" the PC's, anything else this device's. */
export const privacyWords = (backend) => (backend === "server" ? PRIVACY_PC : PRIVACY);

// The green line a tap on one of our guesses' cards leaves, shown where the card was on the next render (the shell re-renders
// after store.update).
let pending = null;

// Whether the AI helper answers, asked at most once a minute (the Dashboard re-renders after every change) and never
// waited for: the "Ask a question" tile is drawn at once and changes when the answer comes.
let aiSeen = { st: null, at: 0, asking: null };
const AI_RECHECK_MS = 60000;
function aiAnswers(ai) {
  if (aiSeen.st !== null && Date.now() - aiSeen.at < AI_RECHECK_MS) return Promise.resolve(aiSeen.st);
  aiSeen.asking ??= Promise.resolve().then(() => aiHealth(ai)).then((h) => h.st).catch(() => "unreachable")
    .then((st) => { aiSeen = { st, at: Date.now(), asking: null }; return st; });
  return aiSeen.asking;
}

export function render(root, ctx) {
  const { ui, fmt, plan, derived: d, computeOf, modules, isReady, store, go } = ctx;
  const cur = plan.meta.currency;
  const all = [...modules.values()];
  const readyN = all.filter(isReady).length;
  const today = fmt.today();
  const setupOn = usable(ctx, "overview/setup");
  let moveShown = false;   // the where-you-stand card holds the page's one filled button
  let shown = null;        // that button (homeNext), for the cards below that must not repeat or contradict it
  let alerts = null;       // Needs attention (overview/alerts compute), once there is money in the plan
  const way = setupOn ? (() => { try { return pathSummary(plan, { off: offKeys(ctx), today }); } catch { return null; } })() : null;
  const pathStarted = way?.started ? way : null;
  // "Set up my plan" stopped part way: every place that offers it picks up at the question reached (Get started's own card)
  const sc = setupOn ? setupCard(plan, { today }) : null;
  const underWay = !!way && way.started && !way.complete && !!way.next;
  // the page's one filled button, the same rule for every household (dashboard compute homeNext; stress test 2026-11-11)
  // inside a pretend family (core/demo/README.md) the button says "Look at: ..." (lookNext): nobody continues "their plan" there
  const nextOf = (move) => { const nx = homeNext({ setupOn, hasMoney: d.hasMoney, path: way, setup: sc, steps: d, move }); return store.demo?.() ? lookNext(nx) : nx; };
  root.append(ui.h("style", {}, STYLE));

  // ---- welcome / money
  if (!d.hasMoney) {
    // The hero says what to do first; the build progress bar lives in "What is coming"
    // (design log 2026-09-15).
    // The hero holds the page's one filled button on the first screen: the questions, picked up where they stopped, or the
    // path once they are answered (stress test 2026-11-11: x-4, F5, OV-7; design log 2026-11-06)
    const nx = nextOf(null);
    shown = nx;
    const bold = !setupOn ? "Start by adding your accounts. It takes about five minutes."
      : nx?.kind === "questions" ? `You're part way through the questions: question ${sc.q} of ${sc.total} is next. What you have answered is kept.`
      : nx?.kind === "path" && way?.next?.key !== "answers" ? `You've been through the questions. Next: ${way.next.name}, step ${way.step} of ${way.total} of your plan.`
      : nx?.kind === "plan" || nx?.kind === "move" ? "Your plan is complete. Add your accounts any time to see more."
      : "Start with a few easy questions: about five minutes for those, about 20 for your whole plan.";
    root.append(ui.h("section", { class: "card accent hero db-hero" },
      ui.h("h1", {}, "Your financial plan"),
      // (a phone was told its plan was on a computer; ub-b4, p1-21 / j2-F04: the words Get started uses; a device connected to
      // the PC is told the PC keeps it, as the pill above says; fix P4)
      ui.h("p", { class: "lede" }, `Everything about your money in one place. ${privacyWords(store.backend?.())}`),
      ui.h("p", { class: "lede", style: { marginTop: "10px", fontWeight: "600" } }, bold),
      // "Set up my plan" opens the first question, as Get started's "Let's go" does: the hero already said what the setup's own
      // welcome would (j2-F05: two welcomes, "about five minutes" twice)
      // ("?from=home": question 1's Back returns here, not to Get started's welcome; fix P13)
      nx && nx.kind !== "checklist" ? ui.h("a", { class: "btn db-go", href: nx.kind === "setup" && sc?.state === "new" ? `${sc.href}?from=home` : nx.href }, `${nx.label} ›`) : null,
      // a new phone, under the button (so it stays on a 320 px phone's first screen): what the plan will show, as plain words with no numbers and no links (review j2-F05, p1-04: six numbered
      // rows that opened the raw pages competed with the one button and were a second walk)
      nx?.kind === "setup" ? ui.h("div", { class: "db-will" }, ui.h("p", { class: "db-will-h" }, "Your plan will show"),
        ui.h("ul", {}, WILL_SHOW.map((w) => ui.h("li", {}, w))),
        // the old welcome's reassurance, kept in one quiet line (fix P13)
        ui.h("p", { class: "db-will-note" }, WILL_NOTE)) : null,
      // a plan with nothing in it yet but the questions answered or skipped still has a page to see: Your plan says what is missing
      setupOn && pathStarted && nx?.kind !== "plan" ? ui.h("a", { class: "db-all", href: pathStarted.planHref }, way?.complete ? "See your plan ›" : "See your plan so far ›") : null,
    ));
  } else {
    // ---- our guesses (spec 11.3): one card at a time. "Fill in what you skipped" and "Is something missing?" sit right under
    // where you stand (C7 UX review 2: a green "Left over" with the card a screen below read as money to spare); "Better
    // guesses are ready" after the money tiles. Dashboard compute's `guesses`; nothing is written before a tap.
    const reg = usable(ctx, "overview/guesses") ? registryOf(ctx) : null;
    const dg = reg ? computeOf("overview/dashboard", { today, estimators: reg.estimators, tables: reg.tables, ranked: rankedFor(plan, today) }) : null;
    const gc = dg?.guesses ?? null;
    const say = (kind, text, undo = null) => { pending = { kind, text, undo }; };
    const said = pending ? sayNotice(ctx, pending, say) : null;
    if (pending) { ctx.announce?.(pending.text); pending = null; }
    // only a card the month waits on (gc.waitsMonth: spending or a debt left out, or a list far too short) sits up here and makes
    // the rows wait; a card holding only goal amounts (gc.first "goals") never does: a goal's amount is not in the month (C3)
    const waits = !!gc?.waitsMonth;
    const fillSpend = waits && gc.first === "fill" ? gc.fill.find((x) => x.case === "spend") ?? null : null;
    // ---- where you stand: the setup's end screen, kept up to date, so every return starts with it
    const st = setupOn ? computeOf("overview/setup", { today, screen: "done" })?.standing ?? null : null;
    // only the spending is missing (the fill card would hold the spending and nothing else): one decision inside the card
    // below, not rows that say "See below" and a separate card asking the same thing a third way (review p1-05)
    const decide = !!fillSpend && gc.fill.every((x) => x.case === "spend") && !!st && !st.error;
    const guessCard = decide || !waits ? null : gc.first === "fill" ? fillCard(ctx, gc.fill, { reg, today, say, compact: true, quiet: setupOn }) : gc.first === "missing" ? missingCard(ctx, gc.missing, { reg, today, say, quiet: setupOn }) : null;
    // while the card is up, the rows it decides go calm and lead to it: one way to fill in spending, not two (UX review 4)
    const toCard = guessCard ? { onClick: (e) => { e.preventDefault(); guessCard.scrollIntoView?.({ behavior: "smooth", block: "start" }); } } : {};
    // balances more than a month old: one line here (not another card under What to do now, the owner's three)
    const bu = usable(ctx, "balance/update") ? computeOf("balance/update", { today }) : null;
    // Needs attention's own count, asked once here for the sentence above the rows and for the tile below
    alerts = computeOf("overview/alerts", { today: fmt.today() });
    if (st && !st.error) {
      // the household greeted, not one of its adults: "Hi Ana and Bo." (j7-dash-name; dashboard compute greeting)
      const hello = greeting(plan.household?.people);
      const money = (n) => fmt.money(Math.round(Number(n) || 0), cur);
      // part way through the questions, a row's "Add ›" picks them up at the question reached: a save from a single
      // question opened with ?back=done ends on the reveal and drops the questions not yet asked (stress test retest)
      const back = (id) => (sc?.state === "started" ? sc.href : `#/overview/setup/${id}?back=done`);
      const rows = [];
      // short on the careful month (Side income's "count on": uneven pay counted at what you can count on): the row says so,
      // with what a month that brings the Income page's amount leaves (setup's standing().lean, which also words the sentence
      // above the rows; review 2026-11-02, round 5: the Dashboard had its own sentence, the setup's done screen the plain one)
      const lean = st.lean ?? null;
      // a figure that cannot be worked out says what is really missing: setup's standing().tileWhy, the reason Get started's
      // summary gives on its own tile (C5 B9; hand-off H3), so the two screens never name different things
      const why = st.tileWhy ?? {};
      if (st.spare === null) { const hasPay = (plan.income ?? []).length > 0, hasSpend = (plan.expenses ?? []).length > 0; rows.push({ dot: "", k: "Left over each month", s: rowWords(why.spare) || (hasPay ? "Needs what you spend each month" : hasSpend ? "Needs your pay" : "Needs your pay and spending"), v: "Add ›", open: true, href: back(hasPay ? "spend" : "money") }); }
      // most of the spending, or half or more of the pay, is our guesses (spec 8.1, critic M1): no green or amber dot; what it
      // waits for (standing().spareWaitsOn), what our guesses say, and the question where the real figure is typed (C1, N7)
      else if (st.spareWaits) { const w = spareWaitsRow(st, money); rows.push({ dot: "", k: "Left over each month", s: w.s, v: w.v, open: true, href: back(w.at) }); }
      else if (st.drawing) rows.push({ dot: "", k: "Drawn from savings each month", s: "What a pension and Social Security don't cover", v: money(-st.spare), href: "#/retirement/projection" });
      // the bank files show more going out than Expenses lists: the figure is from Expenses, so it is amber and says so
      else if (st.bank) rows.push({ dot: "warn", k: "Left over each month", s: `By your plan. Your bank shows about ${money(Math.round(st.bank.gap / 10) * 10)} a month more going out`, v: money(st.spare), href: "#/cashflow/expenses" });
      // below zero the row is "Short each month $550", never "-$550 Left over" (left2 fix round 1, L-3)
      // (only "After tax, bills and saving" beside the figure: "About $58,000 a year builds up ..." next to "$3,884" could not be
      // added up by a reader, the goal saving being in one and not the other; the year's sum is Next best action's; review p1-06)
      else rows.push({ dot: st.spare >= 0 ? "ok" : "warn", k: spareLabel(st.spare).label, s: st.spare >= 0 ? `${st.debtExtra > 0 ? `After tax, bills, saving and ${money(st.debtExtra)} extra on ${st.debtOn ?? "debts"}` : "After tax, bills and saving"}` : lean ? `In a lean month. When all your uneven pay comes in, ${lean.kind === "ahead" ? `about ${money(lean.about)} is left` : lean.kind === "even" ? "it only just about breaks even" : `it is still about ${money(-lean.about)} short`}` : `More goes out than comes in${st.leftFrom && leftGoalsWords(st.leftFrom.left, st.leftFrom.goals, money) ? `.${leftGoalsWords(st.leftFrom.left, st.leftFrom.goals, money).replace(/\.$/, "")}` : ""}`, v: money(spareLabel(st.spare).value), href: "#/overview/next-best-action" });
      if (st.runway === null) { const hasSpend = (plan.expenses ?? []).length > 0, hasCash = (plan.accounts ?? []).some((a) => ["checking", "savings", "cash"].includes(a.type)); rows.push({ dot: "", k: "Emergency fund", s: rowWords(why.cushion) || (hasSpend ? "Needs your savings" : hasCash ? "Needs what you spend each month" : "Needs your spending and savings"), v: "Add ›", open: true, href: back(hasSpend ? "have" : "spend") }); }
      else if (st.runwayWaits) rows.push({ dot: "", k: "Emergency fund", s: `By our guesses of your bills. Aim for ${st.runwayTarget ?? 6} months`, v: `About ${monthsNear(st.runway, st.runwayTarget ?? 6)}`, href: "#/balance/liquidity" });
      else rows.push({ dot: st.runwayStatus === "ok" ? "ok" : st.cushionLater ? "" : st.runwayStatus === "bad" ? "bad" : "warn", k: "Emergency fund", s: st.runwayStatus === "ok" ? "Covered" : st.cushionLater ? `Enough for now; ${st.runwayTarget ?? 6} months after the costly debt` : `Aim for ${st.runwayTarget ?? 6} months`, v: st.runway > 0 ? monthsNear(st.runway, st.runwayTarget ?? 6) : "None yet", href: "#/balance/liquidity" });
      // the retirement row (dashboard/compute.js retireRow: the branches that were here, and the answer Will the money last? gives
      // while Social Security is the only thing missing and the money lasts without it; gy1, 2026-11-16)
      // (the age the answer is about, j3-01: "The money lasts if you stop at 65 (our guess)"; words only)
      // nothing saved yet (the plan says so: a $0 401(k), or "None" on Get started): Will the money last?'s own sentence with its
      // $100-a-month figure in place of "Add your retirement savings to see" (j1-retire; dashboard compute startLine); grey dot
      { const rr = retireRow(st, { plan, today, back }); const sl = rr?.open && st.retireSavingsUnknown ? startLine(plan, { today, st }) : null;
        rows.push(sl ? { ...rr, ...sl, dot: "" } : rr && !rr.open ? { ...rr, s: withRetireAge(rr.s, plan, today) } : rr); }
      // time for the monthly update: the oldest balance is 25 days old or more (or one has no date)
      const oldDays = bu?.rows?.length ? Math.max(...bu.rows.map((r) => (r.days === null ? Infinity : r.days))) : 0;
      // the month just ended and not checked in on: one row inviting the check-in, all month (not only the first ten days:
      // stress test 2026-11-11, MR-2), opening that month; its first step is the balances, so it takes the balances row's
      // place. Checked in: one quiet line that says so and when the next one is (unless the balances row is due).
      // (a plan made this month is never asked about last month: checkInDue wants something dated before the 1st)
      const due = usable(ctx, "overview/monthly-review") ? checkInDue(plan, today) : null;
      if (due && !due.done) rows.push({ late: true, dot: oldDays >= 25 ? "warn" : "", k: `Your ${due.name} check-in`, s: oldDays >= 25 ? "Starts with your balances: about ten minutes" : "A look back at where the money went: about ten minutes", v: "Start ›", open: true, href: `#/overview/monthly-review?month=${due.month}` });
      else if (due?.done && oldDays < 25) rows.push({ late: true, dot: "ok", k: `${due.name} check-in done \u2713`, s: `Next: early ${due.nextWhen}, to look back at ${due.nextName}`, v: "", href: `#/overview/monthly-review?month=${due.month}` });
      else if (oldDays >= 25) rows.push({ late: true, dot: "warn", k: "Your balances", s: Number.isFinite(oldDays) ? `The oldest is from ${fmt.date(bu.oldest)}, ${oldDays} days ago` : "Some have no date yet", v: "Update ›", open: true, href: "#/balance/update" });
      // (C7 UX reviews 2 and 4: with spending or a debt left out, or a list far too short, the month and retirement wait on the card)
      if (guessCard) {
        const waitWords = gc.first === "missing" ? `Depends on your spending: your list may be missing about ${money(Math.round(gc.missing.rest / 10) * 10)} a month` : fillSpend ? "Depends on your spending: not counted yet" : "Depends on what you owe: not all counted yet";
        for (const r of rows) {
          if (r.k === "Short each month") r.k = "Left over each month";   // waiting on the card: no verdict (L-3 keeps this row's name)
          if (r.k === "Left over each month" || (r.k === "Emergency fund" && r.open && fillSpend)) Object.assign(r, { dot: "", s: r.k === "Left over each month" ? waitWords : "Needs your spending", v: "See below ›", open: true, href: "#/overview/guesses", ...toCard });
          // (what it waits on, and an answer that lasts said on what is listed: dashboard/compute.js retireWaitRow; z1 fix round P1)
          else if (r.k === "Retirement" && !r.open) Object.assign(r, retireWaitRow(r, gc.first === "missing" ? "missing" : fillSpend ? "spend" : "debts"), { href: "#/overview/guesses", ...toCard });
        }
      }
      // one decision (p1-05): the rows that wait on the spending are not drawn; a row that does not wait on it stays
      if (decide) {
        // (the check-in too: it looks back at spending the plan does not have yet; p1-dash-action-mismatch)
        const waitsOnSpend = (r) => /^Your .+ check-in$/.test(r.k) || r.k === "Left over each month" || r.k === "Short each month" || (r.k === "Emergency fund" && r.open) || (r.k === "Retirement" && (!r.open || /spend/i.test(r.s)));
        const keep = rows.filter((r) => !waitsOnSpend(r));
        rows.length = 0; rows.push(...keep);
      }
      const move = st.moves[0] ?? null;
      // the path (Your plan) under way: the page's one filled button continues it, and the next move waits on Your plan;
      // complete: the next move, else "See your plan" (homeNext)
      const nx = nextOf(move);
      moveShown = !!nx; shown = nx;
      // the decision's two buttons: the filled one opens Get started's own spending question (one box, "Your best guess for a
      // normal month", Save returns here; fix P1: Expenses offered the same guess again and an eight-box form), or picks the
      // questions up where they stopped (back()); the outlined one uses our typical figure for now through the guesses page's
      // own writer (the spending alone, `only: "spend"`), with the card's green line and Undo on the next render. It writes
      // what "Use these guesses" wrote, guide.fillSkipped "used" included (the card held the spending alone; fix G2)
      const sw = decide ? spendWords(fillSpend, { money, hidden: !!fmt.hidden?.() }) : null;
      // the sentence above the rows; a calm one beside a warning on Needs attention says so and opens it (uu-u1)
      const headLine = () => {
        const calm = calmHeadline(st.headline, { underWay }), said = headWithAttention(calm, alerts);
        return said === calm ? calm : ui.h("a", { class: "db-att", href: "#/overview/alerts" }, `${String(said).replace(/\.$/, "")} \u203a`);
      };
      function decideButtons() {
        const figure = money(fillSpend.total);
        return [
          ui.h("a", { class: "btn db-go", href: back("spend") }, "Type what you spend \u203a"),
          ui.button(sw.use, () => {
            say("ok", `Saved: about ${figure} a month of spending is counted now. Type the real figures on Expenses when you have them.`, undoOf(ctx.plan));
            store.update((draft) => { useFillGuesses(draft, { estimators: reg.estimators, tables: reg.tables, today, only: "spend" }); draft.guide = draft.guide ?? {}; draft.guide.fillSkipped = { at: today ?? null, choice: "used" }; });
          }, { class: "secondary db-use" }),
        ];
      }
      // the decision first, its two buttons right under its line; the rows that do not wait on the spending follow them (fix
      // P5: "Retirement ... Add" and "Your balances ... Update" stood between the line and the buttons)
      const rowLists = () => [rows.filter((r) => !r.late), rows.filter((r) => r.late)].filter((list) => list.length).map((list, i) => ui.h("ul", { class: `db-rows${i ? " db-later" : ""}` }, list.map((r) => ui.h("li", {}, ui.h("a", { href: r.href, "aria-label": rowLabel(r), ...(r.onClick ? { onClick: r.onClick } : {}) },
        ui.h("span", { class: `db-dot ${r.dot}`, "aria-hidden": "true" }),
        ui.h("span", { class: "db-k", "aria-hidden": "true" }, ui.h("span", { class: "db-t" }, r.k), ui.h("span", { class: "db-s" }, r.s)),
        ui.h("span", { class: `db-v${r.open ? " open" : ""}`, "aria-hidden": "true" }, r.v),
        r.open ? null : ui.h("span", { class: "db-chev", "aria-hidden": "true" }, "›"))))));
      root.append(ui.h("section", { class: "card db-now", "aria-labelledby": "db-now-h" },
        ui.h("h1", { id: "db-now-h" }, hello),
        // never calm above a warning: "One thing needs a look ›", opening Needs attention (headWithAttention)
        ui.h("p", { class: "db-head" }, decide ? sw.head : headLine()),
        ...(decide ? [ui.h("p", { class: "db-line" }, sw.line), ...decideButtons(), ...rowLists()] : [
          ...rowLists(),
          nx?.line ? ui.h("p", { class: "db-s", style: { margin: "0 0 8px" } }, nx.line) : null,
          nx ? ui.h("a", { class: "btn db-go", href: nx.href }, `${nx.label} ›`) : null]),
        nx?.kind === "plan" ? null : ui.h("a", { class: "db-all", href: way?.started ? way.planHref : "#/overview/setup/done" }, underWay ? "See your plan so far ›" : way?.complete ? "See your plan ›" : move ? "See all your moves ›" : "See where you stand ›")));
    }
    if (said) root.append(said);
    if (guessCard) root.append(guessCard);

    const nw = computeOf("balance/net-worth", { today });   // change since the last point before today
    const savedToday = (nw.history ?? []).some((h) => h.date === today);
    const gl = computeOf("goals/goals", { today: fmt.today() }) ?? {};
    // how far behind, as money a month (Needs attention's own sum), not only how many; a goal past its date is said apart
    const gb = goalsBehind(gl, { nba: gl.count ? computeOf("overview/next-best-action", { today }) : null, today });
    // a goal whose turn comes later (Next best action funds it after the cards and the cushion) is not "behind"; one behind on
    // our guess of its amount says so, and a goal with no amount is never "on track" (plan/words.js goalsWords, the same line as
    // Your plan's; C5 hand-off H1, N1)
    // (`short`: a need worked out only from our amounts is left to Goals and Your plan, critic F5: the tile ran to four lines)
    const goalsLine = goalsWords(gl, gb, (n) => fmt.money(n, cur), { guessed: guessedGoals(plan), short: true });
    // Each tile is a link to its page (design log 2026-09-15, pass 2).
    // (`word`: a word in place of a figure, "Nothing" or "None yet", takes the stepped-down size a six-figure amount takes, so it
    // is never the loudest thing in the grid and both words are one size; fix P7)
    const tile = (href, label, value, sub, { word = false } = {}) => { const t = ui.stat(label, value, sub, { link: true }); if (word) t.querySelector(".stat-value")?.classList.add("long"); t.append(ui.h("span", { class: "stat-chev", "aria-hidden": "true" }, "\u203a")); return ui.h("a", { href, class: "stat-link" }, t); };
    const ownLine = ownGuessLine(plan, nw, (n) => fmt.money(n, cur));
    root.append(ui.card(null, ui.row(
      // (when You own says "Mostly ...", Net worth beside it says "Mostly our guesses", not "Partly"; fix P8)
      tile("#/balance/net-worth", "Net worth", fmt.money(nw.netWorth, cur), nw.partlyGuessed ? (ownLine ? "Mostly our guesses" : "Partly our guesses") : nw.change ? `${Math.abs(nw.change.sinceLast) < 0.5 ? "No change" : fmt.signed(nw.change.sinceLast, cur)} since ${fmt.date(nw.change.since)}${savedToday ? ", saved today" : ""}` : savedToday ? "saved today" : "Owned minus owed"),
      // (nothing owned is a word; none of it in cash says so, never "$0 in cash or easy to sell"; fix P9)
      nw.assets ? tile("#/balance/net-worth", "You own", fmt.money(nw.assets, cur), ownLine ?? (nw.liquid ? `${fmt.money(nw.liquid, cur)} in cash or easy to sell` : "None of it in cash or easy to sell"))
        : tile("#/balance/net-worth", "You own", "Nothing", null, { word: true }),
      // an empty figure is a word, not "$0" (review p1-34)
      tile("#/balance/liabilities", "You owe", nw.liabilities ? fmt.money(nw.liabilities, cur) : "Nothing", nw.liabilities ? "Loans, cards, mortgage" : null, { word: !nw.liabilities }),
      // no goal: "None yet" and "Set one", never "0" and "none set yet"; with goals, one short line ("3 behind"), the rest on Goals
      (gl.count ?? plan.goals?.length ?? 0) ? tile("#/goals/goals", (gl.count ?? plan.goals?.length ?? 0) === 1 ? "Goal" : "Goals", String(gl.count ?? plan.goals?.length ?? 0), goalsTileLine(goalsLine))
        : tile("#/goals/goals", "Goals", "None yet", "Set one", { word: true }),
    )));
    // goal amounts left blank (a home or education goal at $0, C5): after the money tiles, quiet; nothing in the month waits on
    // them. Its tap writes the goal amounts alone (`only`), so the spending and debt cases keep their own answers (C3)
    if (gc?.first === "goals") root.append(fillCard(ctx, gc.goals, { reg, today, say, compact: true, only: "goal", quiet: true }));
    if (gc?.first === "upgrade") root.append(upgradeCard(ctx, gc.upgrade, { reg, today, say, quiet: moveShown }));
    // "Make our guesses yours" (spec 11.3, C8): one quiet card while no other card about our guesses is up; a link to the page
    // where each is typed or kept with "That's about right" (nothing changes on opening it)
    else if (!gc?.first && dg?.yours) root.append(yoursCard(ctx, dg.yours));
  }

  // ---- start here
  // Before the first account: how to start. After it: what to do now (design log 2026-09-15, pass 2).
  const al = d.hasMoney ? alerts : null;
  const alN = al?.total ?? 0;
  // only while a step of the plan is still to do (the assumptions look aside): a plan built on its own pages after the
  // first question keeps its "N of 6 done" checklist, not "pick up at question 2" (review 2026-11-02)
  const resume = sc?.state === "started" && (!d.hasMoney || (d.next && d.next.key !== "assumptions")) ? sc : null;
  // with no money in the plan the hero holds the way on (the questions, or the path); the tile here would only repeat it
  // (OV-7, F5). Once the questions are answered the tile lets a person change an answer (x-4).
  const actions = !d.hasMoney ? [
    !setupOn ? { icon: "💰", t: "Add your accounts", d: "Checking, savings, retirement, loans. This is where the numbers start.", go: ["balance", "net-worth"] }
      : sc?.state === "done" ? { icon: "✏️", t: "Change an answer", d: "Your answers to the seven questions, one tap each.", go: ["overview", "setup"] } : null,
    { icon: "💬", t: "Ask a question", d: "Chat with the plan. It runs on your computer and only sees a summary.", go: ["ai", "assistant"] },
    { icon: "📱", t: "Put it on your phone", d: "Open the planner on your phone and add it to your home screen, so it opens like any other app.", go: ["system", "settings"] },
  ] : [
    { icon: "🔔", t: "Needs attention", d: alN ? `${alN} thing${alN === 1 ? "" : "s"} to look at, worst first.` : "Nothing needs your attention right now.", go: ["overview", "alerts"] },
    { icon: "📥", t: "Import a bank file", d: "Three months of transactions keeps the numbers real.", go: ["transactions", "import"] },
    { icon: "💬", t: "Ask a question", d: "Chat with the plan. It runs on your computer and only sees a summary.", go: ["ai", "assistant"] },
  ];
  // The household's view offers only what works: no "Ask a question" while the AI helper does not answer, and no
  // "connect this device to the PC" while there is no PC to connect to (core/view.js, docs/CONVENTIONS.md "View").
  for (let i = actions.length - 1; i >= 0; i--) if (!actions[i]) actions.splice(i, 1);
  if (ctx.view && !ctx.view.build) {
    const keep = actions.filter((a) => !(a.go?.[0] === "ai" && !ctx.live.ai) && !(a.go?.[0] === "system" && a.go?.[1] === "settings" && !ctx.live.pc));
    actions.splice(0, actions.length, ...keep);
  }
  const askOff = (st) => st !== "on";
  const tiles = actions.map((a) => ui.h("a", { href: a.href ?? `#/${a.go.join("/")}`, class: "action" },
    ui.h("span", { class: "ic" }, a.icon), ui.h("span", {}, ui.h("div", { class: "t" }, a.t), ui.h("div", { class: "d" }, a.d))));
  if (tiles.length) root.append(ui.card(d.hasMoney ? "What to do now" : setupOn ? "Also here" : "Start here", ui.h("div", { class: "grid" }, tiles)));
  // the AI helper off or not answering: the tile stays "Ask a question" (design log) and opens the plan's own answers
  const askTile = tiles[actions.findIndex((a) => a.go?.[0] === "ai")];
  const showAsk = (st) => { if (!askTile || !askOff(st)) return; askTile.setAttribute("href", "#/overview/quick"); askTile.querySelector(".d").textContent = st === "off" ? "The AI helper is turned off, so this opens your plan's own answers." : "The AI helper isn't answering right now, so this opens your plan's own answers."; };
  if (askTile) { if (aiSeen.st !== null) showAsk(aiSeen.st); aiAnswers(ctx.ai).then(showAsk); }

  // ---- setup steps (the six basics)
  // Every step row is one tappable link with a chevron (design log 2026-09-15). Drawn only while no filled button above names
  // the next thing (the questions turned off on this device): the list's own filled "Do step N" (ub-b4: with a filled button
  // above, the list is not drawn at all).
  const next = d.next;
  const nextIdx = next ? d.steps.indexOf(next) : -1;
  const filledAbove = !!shown && shown.kind !== "checklist";
  const stepsList = (markNext = true) => ui.h("ol", { class: "steps" }, d.steps.map((s, i) => {
      const m = modules.get(s.go.join("/"));
      const soon = m && !isReady(m) && ctx.view?.build;   // "coming soon" is build-view talk (core/view.js)
      return ui.h("li", { class: s.done ? "done" : (markNext && s === next ? "next" : "") },
        ui.h("a", { href: `#/${s.go.join("/")}`, class: "step-link" },
          ui.h("span", { class: "num" }, s.done ? "✓" : String(i + 1)),
          ui.h("span", { class: "lbl" }, s.label, soon ? ui.h("span", { class: "pill warn" }, "coming soon") : null),
          ui.h("span", { class: "chev", "aria-hidden": "true" }, "›")));
    }));
  const folded = (title, body) => ui.h("details", { class: "card fold fold-card" },
    ui.h("summary", {}, ui.h("h2", {}, title), ui.h("span", { class: "fold-chev", "aria-hidden": "true" }, "›")), ui.h("div", { class: "fold-body" }, ...body));
  if (resume && shown?.kind !== "questions") {
    // the questions part way through while the filled button goes elsewhere: one quiet way back to the question reached
    if (d.hasMoney) root.append(ui.card(`Set up my plan: question ${resume.q} of ${resume.total}`,
      ui.h("p", { class: "muted" }, `${resume.next ? `Next: ${resume.next}. ` : ""}What you have answered is kept.`),
      ui.h("div", { class: "steps-cta" }, ui.h("a", { href: resume.href, class: moveShown ? "btn secondary" : "btn" }, `Pick up at question ${resume.q}`))));
  } else if (resume) {
    // the filled button above already picks the questions up: nothing to repeat
  } else if (filledAbove) {
    // A filled button above already names the next thing (the questions, the path, the next move): the six basics are not
    // drawn at all, in any state (owner's review 2026-11-26, j2-F05 and p1-04; design log 2026-11-06 "one path": the list was
    // a second walk, numbered in another order than the questions, and a second count). A new phone sees the hero's plain
    // preview instead; the steps live on Your plan and Get started.
  } else if (!next || d.setupFinished) {
    // the questions turned off on this device and every step done (or "Set up my plan" finished): one folded line
    // (design log 2026-09-15, pass 2)
    root.append(folded(!next ? `Set up your plan: all ${d.total} steps done \u2713` : `What's in your plan: ${d.doneCount} of ${d.total} basics`, [stepsList()]));
  } else {
    root.append(ui.card(`Set up your plan: ${d.doneCount} of ${d.total} done`, stepsList(),
      ui.h("div", { class: "steps-cta" }, ui.h("a", { href: `#/${next.go.join("/")}`, class: "btn" }, `Do step ${nextIdx + 1}: ${SHORT_LABEL[next.key] ?? next.label}`))));
  }

  // ---- what is coming (build view only: the household's view has no build progress; design log 2026-11-06)
  if (!ctx.view || ctx.view.build) {
  const byPhase = new Map(PHASES.map((p) => [p.n, { ready: 0, total: 0 }]));
  for (const m of all) { const b = byPhase.get(Number(m.phase ?? 10)) ?? byPhase.get(10); b.total++; if (isReady(m)) b.ready++; }
  const nowPhase = PHASES.find((p) => { const b = byPhase.get(p.n); return b.total > b.ready; })?.n;
  const bar = ui.h("div", { class: "progress" }, ui.h("span", { style: { width: `${Math.max(2, Math.round(100 * readyN / all.length))}%` } }));
  root.append(ui.card("What is coming",
    ui.h("p", { class: "muted small" }, "The app is being built in phases. Tap a phase to see its pages."),
    bar,
    ui.h("div", { class: "small muted", style: { marginBottom: "10px" } }, `${readyN} of ${all.length} pages are ready to use. The rest are marked "soon" and you can leave notes on them.`),
    ui.h("div", {}, PHASES.map((p) => {
      const b = byPhase.get(p.n);
      const done = b.total > 0 && b.ready === b.total;
      return ui.h("a", { href: `#/overview/pages/phase-${p.n}`, class: `phase${done ? " done" : ""}${p.n === nowPhase ? " now" : ""}`, style: { color: "inherit", textDecoration: "none" } },
        ui.h("span", { class: "num" }, done ? "✓" : String(p.n)),
        ui.h("span", {}, ui.h("div", { class: "t" }, p.title), ui.h("div", { class: "d" }, p.blurb)),
        ui.h("span", { class: "n" }, b.total ? `${b.ready}/${b.total}` : ""));
    })),
    ui.row(ui.h("a", { href: "#/overview/pages", class: "btn secondary" }, "Browse all pages"), d.noteCount ? ui.h("span", { class: "muted small", style: { alignSelf: "center" } }, `You have left notes on ${d.noteCount} page${d.noteCount === 1 ? "" : "s"}.`) : null),
  ));
  }
}

/** "Make our guesses yours" (spec 11.3): how many of our guesses there are and how many change the answers most, and the way to
 * them. Outlined: the Dashboard's one filled button is the next step. */
export function yoursCard(ctx, y) {
  const { ui } = ctx;
  return ui.card("Make our guesses yours", ui.h("p", {}, yoursWords(y)),
    ui.row(ui.h("a", { class: "btn secondary", href: "#/overview/guesses" }, `Look at ${(y?.total ?? y?.count) === 1 ? "it" : "them"} \u203a`)));
}
/**
 * The card's sentence, one per case, with the guesses page's own numbers (critic F5, F8: "22 figures we guessed can change your
 * answers; ..." above a page that said "32 to look over"): the page's count, and, once the page has measured them, how many
 * change your answers the most.
 */
export function yoursWords(y) {
  const n = y?.total ?? y?.count ?? 0, k = y?.top ?? null;
  if (n === 1) return "One figure is our guess, and it can change your answers.";
  if (k === null || k >= n) return `${n} figures are our guesses; the ones that change your answers most come first.`;
  if (k === 0) return `${n} figures are our guesses; none of them changes your answers much.`;
  return `${n} figures are our guesses; ${k === 1 ? "one of them changes" : `${k} of them change`} your answers the most.`;
}
