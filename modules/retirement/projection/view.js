// modules/retirement/projection/view.js -- DOM only. The verdict, the money over time, what the
// plan assumes, and the settings that every retirement page shares (folded, saved with a green line).
// Simple first (owner, 2026-11-12 and 2026-11-13; docs/OPTIONAL.md): the first view is the answer, the one line of what it rests
// on, the most it can pay a month and one filled button; the rest is one quiet tap away, in parts drawn by core/ui/more.js.
import { part, parts, rest, choice, links } from "../../../core/ui/more.js";
import { listOf as happeningsOf, effects as happeningEffects, lineWords, effectSay, noteWords, howWords, check as checkHappening, saveHappening, removeHappening, nextId, homeFacts, datedGoals, whoWords, clean as cleanHappening, AMOUNT_CEILING, MONTHLY_CEILING, MOVE_FROM, MOVE_INTO, MOVE_BUCKET, moveTail, wantsBrackets, moveHolds } from "../happenings.js";
import { buildInputs, compute, earlyNote, earlyTaxWords, savingsUnknown, nothingSaved, unknownWords, healthAdded, healthSummary, incomeWords, onJobWords, spouseWords, saveSpendingFigure, spendingLoanWords, middleWords, SPEND_RULES, easeWords, easeSaveWords, easeAgeCheck, EASE_CHIPS,
  roundShown, monthShown, stopWho, headWords, spendWords as spendSay, badRunWords, BAD_RUN_WAIT, healthOnceWords, planToWords, startSaving, startWords, START_CHIPS, stopChips, checkingWords, spendTryWords, meantMore, lowPoint } from "./compute.js";
import { twoDates } from "../../debt/payoff/compute.js";
import { STRATEGIES, EASE_MAX } from "../../../core/math/retirement.js";
import { lineChart } from "../charts.js";
import { needsFirst } from "../needs.js";
// the Social Security not in yet, said under the answer as one row (usability review 2026-11-26, p8): the same rule and the
// same save as ss-notice.js, which the other retirement pages still draw above their answer
import { ssMissingFor, lastsWithoutSs } from "../../overview/setup/compute.js";
import { carefulSettled } from "../monte-carlo/compute.js";
import { afterPaint, whenCareful, whenWorked, carefulKey, knownAnswer, keyOf, monthlyOf, CAREFUL_CHANCE, busyWords, leftWords, leftWhy, chanceWords, BAD_RUN, BAD_RUN_NOTE } from "../careful.js";
import { leverList, leverSteps, restsOnWords, valuesOf, changedKeys, changedWords, answerWords, outcomeOf, TAGS, answerOf, answerChangeWords, applyLeftover, lowerLeftover, leftoverAnswer, leftoverAccounts, trialAnswer, trialWords } from "../levers.js";
import { isYou, nameIn, NameIn, nameOf, verbFor } from "../../../core/words.js";
import { hopefulReturn } from "../../system/assumptions/compute.js";
import { isNowAccount } from "../contributions/compute.js";
import { perYear } from "../../../core/math/periods.js";
import { anyMoving, decidesWords, registryFrom } from "../../overview/guesses/ranges.js";
// the ways How much to take out offers (round 8 review UX 7: this list set the ways that page holds back, with no reason given),
// by the names that page gives them (batch 5b UX review 8)
import { wayOptions, wayOptionsFor, DESCRIPTIONS } from "../withdrawal-strategy/compute.js";

/** "a, b and c" */
const listOf = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

let pending = null;
// "What this rests on" (owner's request 2026-11-11, spec part A): the answer and the numbers last drawn on this visit, so coming
// back after a change elsewhere says "Before your change: ... Now: ..." (D-A6; a module-level memory as careful.js keeps). Only
// for the same household (the same adults): another plan opened on the same visit (a backup restored, the practice copy) is not
// "your change" (simple first, 2026-11-13)
let lastDrawn = null;
// the route the page was last drawn for: a new arrival (a link, Back) is told what changed in the card too; a redraw after a save
// on this page keeps the same route object (review 2026-11-12, F3)
let drawnFor = null;
// a tap that scrolls the page (the hero's "Check the numbers behind this ↓") puts other links under the still finger: taps on the
// page are let go for a moment after it (review 2026-11-12, B4)
let tapsHeldUntil = 0;
const TAP_HOLD_MS = 1000, TAP_HOLD_AFTER_SCROLL_MS = 400;
// the settings fold's save: the answer before it, so its notice can say what the save did to it (review 2026-11-12, P7)
let settingsBefore = null;
// the money left over, answered on the card (spec L4): what was saved and the answer before it, said on the next drawing
let leftPending = null;
// "Things that will happen" (gap design #1): what was just saved there and the answer before it, said on the next drawing (the
// green line names the new answer, and the part stays open: docs/OPTIONAL.md R7, R17)
let hapPending = null;
// "Try a change" on the card (gap design #19): what "Keep this" just saved and the answer before it, said on the next drawing.
// The trial itself is never here: it lives in the card that drew it and goes with it (a redraw, another page, Back)
let tryPending = null;
// "Stop work at" and "Spend a month" under the answer (usability review 2026-11-26, j3-02, j3-08): a figure tried here is a try,
// drawn in place and never saved: { route, ages: { [personId]: age }, split, spend: number | "today" | null }. It goes with a
// new arrival (another page, Back); "Keep" writes it through ui.undoable and keptPending says so on the next drawing
let trial = null;
let keptPending = null;
// "Won't get Social Security" from the row under the answer: its green line, with the kit's Undo, on the next drawing
let ssPending = null;
// nothing saved for retirement: the monthly figure the chips under the sentence try ($100 until one is tapped; never saved)
let startMonthly = 100;
// Next best action's month (`spare`, the money left over each month), worked out once per plan as it stands: it is a whole
// ladder of steps (about 80 ms on a PC), and a redraw that changed nothing else needs none of it again
const spareMemo = new Map();
function spareOf(ctx, plan, today) {
  let key = null;
  try { const { meta, ...rest } = plan; key = keyOf([today, rest]); } catch { key = null; }
  if (key !== null && spareMemo.has(key)) return spareMemo.get(key);
  let nba = null;
  try { nba = ctx.computeOf?.("overview/next-best-action", { today }) ?? null; } catch { nba = null; }
  const spare = nba?.ready ? nba.spare ?? null : null;
  if (key !== null) { spareMemo.clear(); spareMemo.set(key, spare); }
  return spare;
}

// "taxable, then pre-tax, then Roth" read as jargon in a list a person scrolls (money review UX 6): the same order in plain words
const orderWords = (label) => String(label).replace(/Taxable/g, "regular savings").replace(/\btaxable\b/g, "regular savings").replace(/Pre-tax/g, "retirement accounts you pay tax on later").replace(/\bpre-tax\b/g, "retirement accounts you pay tax on later").replace(/Roth/g, "Roth accounts (tax already paid)").replace(/^./, (c) => c.toLowerCase());
/**
 * The "Retirement money today" row without the empty parts: "$3,700, all of it cash" (never "$3,700: $3,700 cash, $0 taxable, ..."),
 * "none yet", and, when nothing is saved for retirement and only cash is counted, said so ("No retirement savings on file").
 */
export function moneyToday(b, noSavings, money) {
  const parts = [[b.cash, "in cash"], [b.taxable, "in regular savings"], [b.deferred, "in retirement accounts you pay tax on later"], [b.free, "you already paid tax on"]].filter(([v]) => v > 0.5);
  const total = b.cash + b.taxable + b.deferred + b.free;
  if (!parts.length) return "none on file yet";
  if (noSavings && parts.length === 1 && b.cash > 0.5) return `no retirement savings on file; ${money(b.cash)} in cash is counted`;
  if (parts.length === 1) return `${money(total)}, all of it ${parts[0][1]}`;
  return `${money(total)}: ${parts.map(([v, w]) => `${money(v)} ${w}`).join(", ")}`;
}

// the answer with its range (spec 8.2), worked out once per change of the plan (by the plan's whole text): a few more runs of
// the plan with a guess moved, so a redraw with nothing changed reuses it
let keptAnswer = null;
function rangedAnswer(ctx) {
  const { plan, fmt } = ctx;
  const today = fmt.today();
  // (estimates: a figure worked out here where nothing was typed, which the answer marks "(our estimate)"; spec 8.4)
  if (!anyMoving(plan)) return compute(plan, { today, showHealth: true, estimates: true });
  const key = `${today}|${JSON.stringify(plan)}`;
  if (keptAnswer?.key === key) return keptAnswer.d;
  const d = compute(plan, { today, showHealth: true, estimates: true, ranges: registryFrom(ctx.modules) });
  keptAnswer = { key, d };
  return d;
}
/**
 * The guess that decides the verdict (spec 8.2), only when moving our guesses to their middle-half ends could change it:
 * "Your 401(k) balance decides whether the money lasts: it is our guess for now." -> { text, ask, href } | null.
 */
export function decidesRetire(r) {
  const w = decidesWords(r?.decisive);
  if (!r?.crosses || !w) return null;
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const what = (r.kinds ?? []).includes("short") ? "whether the money lasts" : "whether the plan is on track or only just lasts";
  return { text: `${cap(r.decisive.label)} ${r.decisive.verb} ${what}: it is our guess for now.`, ask: w.ask, href: w.href };
}

/**
 * What the planned spending in retirement is marked with, while it is taken from today's Expenses with no figure set (compute's
 * `estimates`): " (our estimate)", or " (from your Expenses list)" once the person has said that list is everything ("That's
 * everything", guide.spendComplete; gy1 fix P3: it said "our estimate" right after they confirmed it); "" when a figure is set.
 */
export function spendingMark(d, plan) {
  if (!(d?.estimates ?? []).some((x) => x.key === "spending")) return "";
  return plan?.guide?.spendComplete ? " (from your Expenses list)" : " (our estimate)";
}

export function render(root, ctx) {
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta.currency;
  const d = rangedAnswer(ctx);   // showHealth: with the box ticked, still say what cover would cost
  // no Social Security in the plan: say so first (ss-notice.js); not while the page still needs its basics, where its filled button
  // stood above the one thing to do first (stress test 2026-11-11, x-5: four filled buttons on the first screen). While it shows,
  // its "Add Social Security" is the page's one filled button (the page looks worse than it is until then): the hero's are outlined
  // (it hands in its own answer: when that answer stands without the figure, the notice says the money lasts even so, never "this
  // page looks worse than it is" above "The money lasts"; z1 fix round, critic P3)
  // (usability review 2026-11-26, p8: the notice and its own filled button stood above the answer; it is now one row under it,
  // ssRow below, and the hero's button stays the page's one filled button)
  const ssMissing = d.ready ? ssMissingFor(plan) : [];
  const ss = ssMissing.length > 0;
  // a try from "Stop work at" or "Spend a month" lives for this arrival only (another page, Back: gone)
  if (trial && trial.route !== ctx.route) trial = null;
  // a figure just kept from the chips (or its Undo): its green line says the change once, so the hero's "before your change"
  // and "You changed" lines stay out of this drawing (critic of uc/c1, P13)
  const keptNow = !!keptPending;
  const rt = plan.retirement ?? {};
  // (a chip that is on under "Things that will happen" is a tint with a tick, not a solid fill: the solid fill is for the one
  // action on the screen, "Add it" or "Save"; critic of gap design #1, F5)
  // (an inline link is 44 px tall and at least 44 px wide: "Ages ›" alone was 40 px wide; the padding is taken back by the margin,
  // so the words do not move; z1 fix round, critic P5)
  root.append(ui.h("style", {}, ".pj-link { display: inline; padding: 14px 4px; margin: -14px -4px; } [data-part=\"happenings\"] .chip.on, .pj-tries .chip.on, .pj-start .chip.on, .pj-settings .chip.on { background: var(--accent-soft); border-color: var(--accent); color: var(--text); } [data-part=\"happenings\"] .chip.on::before, .pj-tries .chip.on::before, .pj-start .chip.on::before, .pj-settings .chip.on::before { content: \"\\2713\\00a0\"; color: var(--accent-ink); } .pj-tries { margin-top: 8px; } .pj-tries .chip { min-width: 44px; } .pj-reading .pj-two { display: inline-flex; flex-wrap: wrap; align-items: center; column-gap: 16px; max-width: 100%; vertical-align: middle; } .pj-two > * { white-space: nowrap; } .pj-also { display: flex; flex-wrap: wrap; align-items: center; column-gap: 16px; margin: 0; } .pj-tries .field { margin-bottom: 4px; } .pj-real h1 .muted, .pj-trybox h1 .muted { white-space: nowrap; } .pj-chart { margin: 8px 0; } .pj-chart-cap { margin: 0 0 2px; } button.pj-quiet { background: none; border: 0; color: var(--accent-ink); font-weight: 400; padding: 0; min-height: 44px; vertical-align: middle; text-decoration: none; text-align: left; } .pj-ss { margin-top: 12px; } .pj-ss .pj-ss-links { display: inline-flex; flex-wrap: wrap; align-items: center; column-gap: 16px; max-width: 100%; vertical-align: middle; } .pj-ss .pj-ss-links > * { white-space: nowrap; } .pj-ss button.pj-ss-wont { color: var(--muted); } .pj-result { margin: 4px 0; } .pj-result-box { margin-bottom: 8px; }"));
  const money = (n) => fmt.money(n, cur);
  // taps let go just after one that scrolled the page (B4): the second of a double tap lands on whatever slid under the finger
  // (the press too: it would move the focus to the link under the finger)
  // (only a tap at the place of the one that scrolled: a tap elsewhere on the card is the person's next step and goes through, N7)
  for (const type of ["click", "pointerdown", "mousedown"]) root.addEventListener?.(type, (e) => { if (nowMs() < tapsHeldUntil && nearHeld(e)) { e.preventDefault(); e.stopPropagation(); } }, true);

  if (!d.ready) {
    // one button for each thing still missing, the first one filled; what is done has none (stress test 2026-11-11, x-3: "People"
    // stayed the filled button after People was done, while the one thing missing was a box further down)
    const settings = settingsCard(ctx, d);
    const typeSpending = () => typeInto(settings);
    const steps = d.missing.map((m) => {
      const t = String(m);
      if (/People page/.test(t)) return { words: t.replace("a person with a birth date on the People page", "who is in the household, with birth dates (People page)"), act: ui.h("a", { href: "#/household/people" }, /^a person/.test(t) ? "Add people ›" : "Check People ›") };
      if (/Net worth page/.test(t)) return { words: "what you own: your savings and retirement accounts", act: ui.h("a", { href: "#/balance/net-worth" }, "Add what you own ›") };
      if (/spend in retirement/.test(t)) return { words: "what you will spend in retirement: type it under Retirement settings below, or list today's bills on the Expenses page", act: ui.h("button", { type: "button", onClick: typeSpending }, "Type what you'll spend ↓") };
      return { words: t, act: null };
    });
    const acts = steps.map((x) => x.act).filter(Boolean);
    acts.forEach((a, i) => { a.className = i ? "btn secondary" : "btn"; });
    if (steps.some((x) => /spend in retirement/.test(x.words))) acts.push(ui.h("a", { class: "btn secondary", href: "#/cashflow/expenses" }, "Expenses ›"));
    // the shared first-steps block (modules/retirement/needs.js), as Year by year and Chance the money lasts draw it, under one
    // line of what the page is for (round 2 of uc/c1, C3P6: this page still showed its 105-word intro and a list); the old list
    // only when no line of the block applies. "What you spend" is typed on this page: its line and button open the box below in
    // place (the path's ?guide stays), wherever the block's own button leads
    const fallback = () => [
      ui.h("p", { class: "lede" }, `This page runs your plan year by year to the end: what you have, what you add, what Social Security and pensions bring in, what you spend, and what is left each year. It needs ${steps.length === 1 ? "this" : "these"} first:`),
      ui.h("ul", {}, steps.map((x) => ui.h("li", {}, x.words))),
      ui.row(...acts)];
    const first = needsFirst(ui, d.missing, "Your plan run year by year to the end, to see whether the money lasts.", fallback);
    try {
      for (const n of first) for (const a of n.querySelectorAll?.("a") ?? []) {
        if (a.getAttribute?.("href") === "#/retirement/projection?type=spending") a.addEventListener?.("click", (e) => { e.preventDefault?.(); typeSpending(); });
      }
    } catch { /* the links still lead to the box by the address */ }
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Will the money last?"), ...first));
    root.append(settings);
    openAsked(ctx, settings);
    return;
  }
  // "(Contributions page)" and the like are links to that page, not plain text to go and find
  const PAGES = { "What you save for retirement": "#/retirement/contributions", "Social Security page": "#/retirement/social-security", "Assumptions": "#/system/assumptions", "Taxes pages": "#/taxes/federal" };
  // (the links are 44 px tall: inline links on a phone are hard to hit)
  const linked = (text) => String(text).split(/\((What you save for retirement|Social Security page|Assumptions|Taxes pages)\)/).map((part, i) => i % 2 ? (/page/.test(part) ? ["(", ui.h("a", { href: PAGES[part], class: "pj-link" }, part), ")"] : ["(on the ", ui.h("a", { href: PAGES[part], class: "pj-link" }, part), " page)"]) : part);
  // the line below is markets doing exactly as well as average every year; the careful figure (even in a bad run of years, from the
  // Monte Carlo page's engine) fills in under it once worked out (round 5, 2026-11-02: the average figure lasts in only
  // about 4 of 10 markets, and every page called it the most you could spend)
  // health cover (marketplace to 65, then Medicare) is added on top of the spending figure unless it already includes it (2026-11-02)
  const healthOn = healthAdded(d.health);
  // said once, as its own line under the answer (healthOnceWords; usability review 2026-11-26, j3-06): never again inside a sentence
  const onTop = "";
  // a projected figure on screen: to the nearest $100, or $1,000 from $100,000 (roundShown; j3-05); compute keeps the exact one
  const moneyR = (n) => money(roundShown(n));
  // what the plan spends in its first retirement year: with a way that sets its own withdrawal that is the way's figure, not the
  // one in the settings, and "Paid by income" below is against it (round 8, Batch 5b: "you plan on $36,000" sat beside "Paid by
  // income 299%" of the $16,880 the way then planned)
  const r0 = d.rows.find((r) => r.year === d.atRetirement?.year) ?? null;
  // a way that moves with markets is said as itself (batch 5b UX review 5: "The money lasts", "On track" and "you plan on $72,380"
  // beside "$0 left" and more than the plan can carry): what it spends a month the first year, how low it goes, and a way that
  // spends savings down says so
  const moving = d.strategy !== "fixed-real" && !!r0;
  const retiredRows = d.rows.filter((r) => r.retired);
  const lowest = retiredRows.length ? Math.min(...retiredRows.map((r) => r.spendingReal)) : 0;
  const thisYear = Number(String(fmt.today()).slice(0, 4));
  const movingText = moving ? `About ${money(r0.spendingReal / 12)} a month ${r0.year === thisYear ? "this year" : `in ${r0.year}`}, about ${money(lowest / 12)} at the lowest if markets do as well as average.` : null;
  const spentDown = moving && d.strategy === "vpw" && d.result.success && d.atEnd.totalReal < 1 ? `Savings are spent down to $0 by ${d.atEnd.year} on purpose.` : null;
  // the spending is taken from today's expenses, no figure set (compute's `estimates`, spec 8.4; critic F3: worked out and never
  // shown): the answer marks that figure "(our estimate)", once; once the person has said their Expenses list is everything
  // ("That's everything", guide.spendComplete), it is their list's figure: "(from your Expenses list)" (gy1 fix P3)
  // (usability review 2026-11-26, j3-04 and j4-02: the answer is ONE sentence in months a person can repeat, and where the
  // spending figure comes from is said in it: "what you spend today", never "(our estimate)" to a person who lives on it now)
  const ourEstimate = spendingMark(d, plan);
  const typedAge = (id) => Number((plan.household?.people ?? []).find((p) => p.id === id)?.retirementAge) > 0;
  // who stops work and at what age: the headline says it (j3-01), "(our guess)" while nobody typed it
  const stop = stopWho(d.people, d.inputs?.startYear ?? thisYear, typedAge);
  const spendKind = ourEstimate ? (plan.guide?.spendComplete ? "list" : "today") : d.health?.fromSetup ? "today" : "typed";
  const spendS = spendSay(monthShown(d.spendingYearly), { retired: stop.nobody, from: spendKind, money });
  const decides = decidesRetire(d.range);
  // the average-markets answer: in the fold "4 more numbers" (j3-04), a month first
  const avgText = d.affordable >= 1 ? `If markets do as well as average, it could pay about ${moneyR(d.affordable / 12)} a month (${moneyR(d.affordable)} a year).` : "";
  // the hero's sentence when it is not the bad-run line: a way that moves with markets, or a plan that runs out
  const verdictText = moving && d.verdict !== "short" ? movingText : d.verdict === "short" ? (moving
    ? `If markets do as well as average, this way runs out in ${d.shortYear} (age ${d.shortAge}).`
    : `${spendS} If markets do as well as average, the money runs out in ${d.shortYear}, ${d.affordable >= 1 ? `and the most it can pay is about ${moneyR(d.affordable / 12)} a month` : "and even spending nothing it would not last to the end"}.`) : null;
  // the careful line, drawn first with grey bars where its figures go (the same words, so the same height: nothing jumps when
  // they arrive), then filled in after the first paint (careful.js: on the PC, or here a slice at a time)
  const steady = d.strategy === "fixed-real";
  // under 9 in 10 at the planned spending: said here, in amber, next to the figure (one verdict word on every page: the headline
  // above stays the average-market verdict that the Dashboard, Quick answers, Timeline and Goal seek also show; review 2026-11-05)
  const fewer = (share) => (share !== null && share < CAREFUL_CHANCE ? ui.h("span", { class: "pill warn" }, "short in a bad run") : null);
  // the chance in the words How much to take out uses (UX review 7); the page it comes from is a button below, not a link (UX 17)
  // two short paragraphs, not one of five lines on a phone: what lasts even in a bad run of years, then how often the plan's own
  // figure does (path part 3: "Even in a bad run of years (only 1 in 10 is worse)" on this first screen; odds.js says it everywhere)
  // steady spending: the hero's one sentence, the spending a month and the most the money pays a month in a bad run of years
  // (badRunWords; j3-04: "You plan to spend about $2,550 a month. Even in a bad run of years your money could pay about $5,700 a
  // month."); the bad-run figure is the 9-in-10 one, BAD_RUN_NOTE's "(only 1 in 10 is worse)" said in the fold's chance line
  const careWords = (y, mo) => steady
    ? [`${spendS} Even in a bad run of years your money could pay about `, mo, " a month."]
    : ["Spent the same every year instead, about ", mo, ` a month${onTop} would last ${BAD_RUN} ${BAD_RUN_NOTE}.`];
  // the amber pill follows the full stop with a space ("lasts 7 in 10. short in a bad run"), never ".short in a bad run"
  // (a month, as the hero says it: usability review 2026-11-26, j3-04)
  const shareWords = (share, shareN = null) => { const f = fewer(shareN); return [`At the ${money(monthShown(d.spendingYearly))} a month you plan, it lasts `, share, ".", f ? " " : null, f]; };
  // a line's exact drawn height (offsetHeight rounds 67.9 up to 68, a 1 px move); 0 where there is no layout (tests)
  const heightOf = (el) => el.getBoundingClientRect?.().height ?? 0;
  // nothing lasts to the end even at $0 (affordable 0): no careful search, no placeholder; the average figure, named as such
  const noCare = !(d.affordable >= 1);
  // (the hero's lede while the spending is steady and lasts if markets are average; else a line of its own)
  // while the bad-run figure is worked out the sentence says so in words, never "could pay about  a month" with a grey bar where
  // the figure goes (round 2 of uc/c1, N1); an invisible copy of the longest sentence the figure can make holds the height, so
  // the card does not move when it lands (heldWords)
  const plannedM = monthShown(d.spendingYearly);
  const careWait = steady ? `${spendS} ${BAD_RUN_WAIT}` : "What would last spent the same every year is being worked out.";
  // (the copy is the sentence's likely form: the warning one only for an answer that is already tight if markets are average;
  // holding the longer one for every plan left a blank line under the sentence once a short one landed)
  const careGhost = steady ? `${spendS} ${d.verdict === "on track" ? badRunWords(Math.max(10, plannedM * 2), money) : badRunWords(Math.max(10, plannedM - 990), money, plannedM)}` : careWords(null, money(d.affordable / 12)).join("");
  const careLine = noCare ? null : ui.h("p", { class: steady && d.verdict !== "short" ? "lede" : null, "aria-live": "polite", "aria-busy": "true", dataset: { waiting: "" }, style: { color: "var(--muted)", display: "grid" } }, ...heldWords(ui, careWait, careGhost));
  // the placeholder keeps room for the amber pill too, and the line holds its height when filled: the pill used to arrive half a
  // second later on a line of its own and push the buttons below down 22 px (review round 1 N3)
  const careLine2 = noCare || !steady ? null : ui.h("p", { dataset: { waiting: "" }, style: { color: "var(--muted)", display: "grid" } }, ...heldWords(ui, `At the ${money(plannedM)} a month you plan, how often it lasts is being worked out.`, [...shareWords("in most pretend futures (93 of 100)"), " short in a bad run"].join("")));
  const careSub = `a year, today's dollars; ${moneyR(d.affordable)} if markets do as well as average`;
  const careStat = ui.h("div", { style: { display: "contents" } }, noCare ? ui.stat("Spending it can pay for", moneyR(d.affordable), "a year, today's dollars, if markets do as well as average") : ui.stat("Spending that lasts, even in a bad run of years", "...", careSub));
  // nothing saved for retirement is on file and the income alone does not carry the spending: the page cannot say the money
  // runs out, only that it does not know yet (review UX 3: a 26-year-old who never mentioned savings read "Runs out in 2065")
  const unknownYet = savingsUnknown(d);
  // (nothing saved for retirement: said as what it is, with what starting would do under it; j1-retire-nonanswer)
  const averageHead = unknownYet ? "Nothing saved for retirement yet" : d.verdict === "short" ? `Runs out in ${d.shortYear}` : moving ? "Your spending moves with markets" : d.verdict === "on track" ? "The money lasts" : "It lasts, just";
  // the headline the bad-run answer can still change (steady spending that lasts if markets are average): under 6 in 10 it says
  // so in the same words (UX review 7: "It lasts, just" over 47%); between 6 and 9 in 10 "The money lasts" over a line saying it
  // fails in a third of them contradicted itself (money review UX 1): "just" is for 9 in 10 or more
  const canTurn = !noCare && !unknownYet && steady && d.verdict !== "short";
  // (turnedHead: the same rule a try's headline uses, critic of uc/c1 P1)
  const finalHead = (c) => (!canTurn ? averageHead : turnedHead(averageHead, c));
  // a verdict is never shown before it is known (stress test 2026-11-11, HC-2, R-A1, W5): "The money lasts" stood for one to three
  // seconds and then turned into "It lasts in most cases, not all". Until the bad-run answer is in, the headline says it is being
  // checked, two lines tall (the longest verdict's height); an answer already worked out for this plan is used at once
  const known = canTurn ? knownAnswer(carefulKey(ctx)) : null;
  const waiting = canTurn && known === undefined;
  // the headline says the age it is about (headWords; j3-01, j4-02): "The money lasts if you stop at 65", "Your money lasts past
  // age 95"; "(our guess)" after it while the age is the plan's own 65, not typed. Kept apart from the verdict's own words (the
  // "Before your change" line compares those: a new age is not a new verdict)
  const guessMark = () => (stop.guessed && !unknownYet ? [" ", ui.h("span", { class: "muted", dataset: { guess: "" }, style: { fontSize: "var(--fs-md)", fontWeight: "400" } }, "(our guess)")] : []);
  const setHead = (el, core) => el.replaceChildren(headWords(core, d, stop), ...guessMark());
  const headline = waiting
    ? ui.h("h1", { "aria-busy": "true", style: { minHeight: "2.5em", color: "var(--muted)" } }, checkingWords(stop))   // names what is checked, with its ages (j3-03)
    : ui.h("h1", {}, headWords(canTurn ? finalHead(known) : averageHead, d, stop), ...guessMark());
  // what waits for the headline's own words while they are being checked (the "Before your change" line, review 2026-11-12, F5)
  const onHead = [];
  if (!noCare) whenCareful(ctx, careLine, (c) => {
    if (waiting) { headline.style.minHeight = `${heightOf(headline)}px`; setHead(headline, finalHead(c)); headline.removeAttribute("aria-busy"); headline.style.color = ""; for (const f of onHead) f(finalHead(c)); }   // the two lines stay held: a one-line verdict must not pull the page up 32 px (review of this change)
    // nothing worked out, or nothing lasts even in a bad run of years, even at $0: no careful line, the average figure named as such
    // the lines stay, in words, at the placeholder's height: removing them pulled the page up 174 px under the thumb (breaker on N3)
    if (!c || !(c.yearly > 0)) {
      for (const el of [careLine, careLine2]) if (el) { el.style.minHeight = `${heightOf(el)}px`; el.style.color = ""; el.style.display = ""; el.removeAttribute("aria-busy"); delete el.dataset.waiting; }
      careLine.replaceChildren(`${steady ? `${spendS} ` : ""}${c ? badRunWords(null) : "The spending that lasts in a bad run of years could not be worked out."}`);
      careLine2?.replaceChildren(...(c && Number.isFinite(c.planned) ? shareWords(chanceWords(c.planned), c.planned).filter((x) => x !== null) : []));
      careStat.replaceChildren(ui.stat("Spending it can pay for", moneyR(d.affordable), "a year, today's dollars, if markets do as well as average"));
      return;
    }
    careLine.style.minHeight = `${heightOf(careLine)}px`;   // never shorter than the placeholder it replaces (exact: offsetHeight rounds 67.9 up and moved the page 1 px)
    careLine.style.color = ""; careLine.style.display = ""; delete careLine.dataset.waiting;
    careLine.removeAttribute("aria-busy");
    // the share rounded down, so a figure just under 9 in 10 never reads "90%" (review 2026-11-05), in the shared words (UX review 7)
    // (steady: the one sentence warns when the bad-run figure is below the planned one, critic of uc/c1 P9)
    careLine.replaceChildren(...(steady ? [`${spendS} ${badRunWords(monthlyOf(c.yearly), money, monthShown(d.spendingYearly))}`] : careWords(money(c.yearly), money(monthlyOf(c.yearly)))));
    if (careLine2) { careLine2.style.minHeight = `${heightOf(careLine2)}px`; careLine2.style.color = ""; careLine2.style.display = ""; delete careLine2.dataset.waiting; careLine2.replaceChildren(...shareWords(chanceWords(c.planned), c.planned).filter((x) => x !== null)); }   // replaceChildren writes a null as the text "null"
    careStat.replaceChildren(ui.stat("Spending that lasts, even in a bad run of years", money(monthlyOf(c.yearly)), `a month (${moneyR(c.yearly)} a year), today's dollars; ${moneyR(d.affordable)} a year if markets do as well as average`));
  });
  // who starts retirement (fifth pass): the first adult, or the last working adult when Get started says the first does not work,
  // or nobody ("nobody in the plan works now")
  // the projection's own note about the spending figure, said where it can be changed (UX review 18: "on this page")
  const noteWords = (n) => n.replace("Social Security already paid, from the Income page:", "Social Security you already get (from the Income page):").replace("The plan assumes you will spend in retirement what you spend today; set your own figure on this page if it will differ.", "Retirement spending is set to what you spend today; change it under Retirement settings below.");
  const rb = d.retireBy ?? { name: d.people[0].name, age: d.atRetirement.age, first: true };
  // what the answer rests on (owner's request 2026-11-11, spec part A): the numbers, whose each is, worked out at once (no
  // projections: levers.js leverList); the card under the hero says what one change to each would do
  const today = fmt.today();
  const spare = spareOf(ctx, plan, today);
  let list = null;
  try { list = leverList(plan, { today, spare, money, d }); } catch (e) { console.warn("[planner] what this rests on", e); list = null; }
  // the answer as drawn now, and the one drawn before on this visit: a change made since (here or on another page) is said with
  // both answers and the number that moved (D-A6), in the answer's own unit (D-A1)
  const nowAnswer = d.result ? (() => { const last = d.rows.at(-1); return { lasts: !!d.result.success, age: d.result.success ? null : d.result.failAge, endAge: last?.ages?.[0] ?? null, endReal: last?.totalReal ?? 0 }; })() : null;
  const values = list?.ready ? valuesOf(list) : {};
  const drawKey = keyOf([today, d.inputs, values]);
  // the adults by their ids and names: another household's answer is never "before your change" (two plans made by Get started
  // share their ids; a renamed person moves no number, so nothing is lost)
  const who = JSON.stringify(d.people.map((p) => [p.id, p.name]));
  const prev = lastDrawn && lastDrawn.who === who && lastDrawn.key !== drawKey && lastDrawn.answer && nowAnswer ? lastDrawn : null;
  // the money going in as Roth 401(k) a year: a change of when the tax is paid is said with what this answer leaves out (spec D-C3)
  const rothIn = (plan.retirement?.contributions ?? []).filter((c) => isNowAccount((plan.accounts ?? []).find((a) => a.id === c.accountId), c.employerMatch)).reduce((t, c) => t + perYear(Number(c.amount) || 0, c.period), 0);
  // the headline's own words, once known (while they are checked, set when they come; F5)
  const nowHead = waiting ? null : canTurn ? finalHead(known) : averageHead;
  const drawn = { key: drawKey, who, answer: nowAnswer, values, rothIn, head: nowHead, verdict: d.verdict, unknown: unknownYet };
  lastDrawn = drawn;
  if (waiting) onHead.push((h) => { drawn.head = h; });
  const arrival = drawnFor !== ctx.route;
  drawnFor = ctx.route;
  const bothLeft = !!prev && prev.answer.lasts && nowAnswer.lasts;
  const moved = prev ? changedKeys(prev.values, values) : [];
  const taxMoved = !!prev && Math.abs((prev.rothIn ?? 0) - rothIn) > 0.5;
  // the headline turned (tight to on track, short to lasting): said first, in its own words (F5). A run-out year that moved is
  // not a new headline: the line below says it by age
  const headKind = (h) => (/^Runs out in \d{4}$/.test(h ?? "") ? "short" : h ?? null);
  const headTurned = !!prev?.head && (nowHead ? headKind(prev.head) !== headKind(nowHead) : prev.verdict !== d.verdict);
  const answerMoved = !!prev && answerWords(prev.answer, money, { left: bothLeft }) !== answerWords(nowAnswer, money, { left: bothLeft });
  // said only after a change that moved the answer, turned the headline, or changed a number the person sets (B6: a balance
  // update or a renamed account that moves nothing draws no line)
  const before = prev && (answerMoved || headTurned || moved.length || taxMoved) ? prev : null;
  const changeSay = (strongFirst = true, { split = false } = {}) => changeNodes(ui, { before, nowAnswer, nowHead, headTurned, bothLeft, moved: moved.map((x) => (x.to === "now counted" ? `${x.name} (now counted)` : `${x.name} (${x.from} → ${x.to})`)), taxMoved, money, onHead, strongFirst, split });
  // (the settings fold's own save says the same under its Save button: settingsCard, P7)
  // simple first (owner, 2026-11-12; review P12: up to five sentences stood between the headline and the answer's own words):
  // one sentence in the hero, the headline's turn or the answer before and now, and what was changed
  // (not after a save under "Things that will happen": its own green line, inside the part the person is in, says the answer
  // before and now; said in the hero too it pushed the answer down five lines at 320 px, critic of gap design #1, F4)
  // (2026-11-13, later: the rest was a row of its own, "What changed", and with it the first view held six rows that open where
  // the budget is five (docs/OPTIONAL.md R1). What was changed is one short sentence and is said in sight; the longer rest, the
  // average-market answer under a headline that turned and the note on tax, opens the card "What this answer rests on")
  // (nor after "Keep this" on a figure tried in the card: the card's green line, where the person is, says it)
  const beforeSay = before && !hapPending && !tryPending && !keptNow ? changeSay(true, { split: true }) : null;
  const beforeLine = beforeSay ? ui.h("p", { class: "lv-before" }, beforeSay.first) : null;
  const youLine = beforeSay?.you ? ui.h("p", { class: "small lv-what" }, beforeSay.you) : null;
  const restsLine = list?.ready && !unknownYet ? restsOnWords(list) : list?.ready && list.missing.length ? restsOnWords({ counts: {}, missing: list.missing }) : "";
  // the answer to "What happens to the money left over?" just saved: what was written, and the retirement answer before and after
  // (P6: when the headline turned, its own words lead, before and now; M7: after "We don't know yet" only the new answer)
  const leftNotice = leftPending ? (() => {
    const w = answerChangeWords(leftPending.before, nowAnswer, money, { unknown: !!leftPending.unknown });
    const turn = headTurned && prev && !leftPending.unknown ? [" ", headTurnNode(ui, { was: prev.head, now: nowHead, onHead, lead: "Before" })] : [];
    const lp = leftPending;
    // (with the kit's Undo: it puts back only what that answer wrote; j3-10)
    const n = lp.putBack ? ui.notice("ok", lp.text) : ui.notice("ok", [lp.text, ...turn, w ? ` Your retirement answer: ${w}.` : ""], lp.undo ? { undo: lp.undo, undone: (r) => { leftPending = { text: ui.undoneWords ? ui.undoneWords(r, "Put back: your answer about the money left over, as before.") : "Put back.", before: nowAnswer, putBack: true }; } } : {});
    leftPending = null;
    return n;
  })() : null;
  // a figure tried on the card and kept (gap design #19): what was saved and the answer now against the answer before it, with
  // the kit's one-tap Undo (it puts back only what "Keep this" wrote)
  const tryNotice = tryPending && !leftNotice ? (() => {
    const p = tryPending;
    let w = "";
    try { w = answerChangeWords(p.before, nowAnswer, money, { than: true }); } catch { w = ""; }
    const words = w ? `${p.text} Your retirement answer: ${w}.` : p.text;
    return p.putBack ? ui.notice("ok", ui.undoneWords ? ui.undoneWords(p.putBack, words) : words)
      : ui.notice("ok", words, p.undo ? { undo: p.undo, undone: (r) => { tryPending = { text: `Put back: ${p.was}, as before.`, before: nowAnswer, putBack: r }; } } : {});
  })() : null;
  tryPending = null;
  // coming back after a change made elsewhere (a link from the card, Back): the same sentence first in the card, where the person
  // lands, brought into view when the hero is not (F3). The card is a fold under every answer now (simple first, 2026-11-13): it
  // opens itself for that sentence under an answer that is short or tight (or not known yet), where the person works through the
  // numbers; under one on track the hero's own line says it, and the card stays one tap away (the changed row is first in it)
  const cardLazy = !unknownYet && d.verdict === "on track";
  const backNotice = before && arrival && !leftNotice && !tryNotice && !cardLazy ? ui.notice("ok", changeSay()) : null;
  const changed = Object.fromEntries(moved.filter((x) => x.to !== "now counted").map((x) => [x.key, `${x.from} → ${x.to}`]));
  const lvCard = list?.ready && list.rows.length ? leversCard(ctx, d, list, { unknownYet, money, notice: leftNotice ?? tryNotice ?? backNotice, leftJust: !!leftNotice, keptJust: !!tryNotice, changed: before && !keptNow ? changed : {}, heroLine: beforeLine, also: backNotice ? [] : beforeSay?.rest ?? [], openSpending: () => { const s = root.querySelector("details.pj-settings"); if (s) typeInto(s); } }) : null;
  const early = unknownYet ? null : earlyNote(d);
  const earlyLine = early?.tax > 0 ? ui.h("p", { class: "small", dataset: { worth: "" } }, `${earlyTaxWords(early, money)} `, ui.h("a", { href: "#/retirement/early-access", class: "pj-link" }, "Ways around it ›")) : null;
  // the page's one filled button (the Social Security row under the answer has none of its own now: p8); with nothing saved on
  // file the card is one quiet row below and the button is "Start saving" (off the path) or the path's own Next (on it)
  const onPath = !!ctx.route?.query?.guide;
  const checkButton = lvCard && !unknownYet ? ui.h("button", { type: "button", class: "btn", onClick: (e) => { holdTaps(e); openLevers(lvCard, { smooth: true }); } }, "Check the numbers behind this ↓") : null;
  // a stock return typed above the hopeful one (8%): the answer says it rests on it, in amber, with the way to check it (spec L5)
  const stocksNow = Number(plan.assumptions?.returnStocks ?? 0.07);
  const hopefulTag = !unknownYet && hopefulReturn(plan) ? ui.h("p", { class: "small" }, ui.h("span", { class: "pill warn" }, "on your hopeful return"), ` Stocks grow ${Number((stocksNow * 100).toFixed(2))}% a year in this answer: higher than any forecast we know. `, ui.h("a", { href: "#/system/assumptions?show=returnStocks", class: "pj-link" }, "Check it ›")) : null;
  // with stocks above our middle figure (7%), the middle figure's answer when it is worse (spec L10): Next best action, Benchmarks,
  // the guide's "What would help" step and "drawing as planned" go by it (savingVerdict), so this page says it too
  const middleSay = unknownYet ? null : middleWords(d);
  const middleLine = middleSay ? ui.h("p", { class: "small" }, middleSay) : null;
  // when retirement starts and how long the plan runs: the years the answer is about, in sight with the way to the age (stress test
  // 2026-11-11, A6: "Can I retire at 62?" had no way to the age; the critic of simple first, 2026-11-13: folded under "How this is
  // worked out", the first view no longer said what years "lasts" covers)
  // how long the plan runs, in ages (j4-02: "the plan runs to 2049" said nothing to a person who counts in ages), with the way
  // to change it; when work stops is the headline's and the chips' under it (j3-01, j3-02)
  const planToLine = unknownYet ? null : ui.h("p", { class: "small" }, `${planToWords(d)} `, ui.h("a", { href: "#/retirement/longevity", class: "pj-link" }, "Plan to a different age ›"));
  // the projection's own notes and the income not counted after work stops (recheck 2026-11-05; UX review 17, 18). A note that
  // names a guess the plan makes for the person or something not counted yet stays in sight, marked for the check (docs/OPTIONAL.md
  // R9 items 5 and 6, S5; the critic of 2026-11-13): spending in retirement taken as today's, no Social Security estimate, no
  // retirement saving entered, the money left over not added, income with no end date that stops when work does (with the way to
  // keep it). Said once: a note that the line of what it rests on, or the Social Security notice, already names is one tap away in
  // "How this is worked out", with what the sum leaves out by design (dividends already in the growth, money taken from the
  // person's own accounts) and what is only said (Social Security already paid)
  // (nothing by default: `d.inputs.ease` is there only once "Spending as you age" is set under Retirement settings)
  const easeSay = unknownYet ? "" : easeWords(d.inputs.ease, { endYear: d.inputs.endYear, nowYear: d.inputs.startYear });
  const easeLine = easeSay ? ui.h("p", { class: "small", dataset: { ease: "" } }, easeSay) : null;
  const DOUBT = [
    // (the hero's sentence says it now: "what you spend today", j4-02; the note is one tap away in "How this is worked out")
    [/^The plan assumes you will spend in retirement what you spend today/, "guess", false],
    [/^No Social Security estimate yet/, "guess", !ss],
    [/^You have not entered any retirement saving/, "worth", !/not counted yet: .*(retirement saving|what goes into)/.test(restsLine)],
    [/^You said about \$[\d,]+ a month is left over/, "worth", !/left over each month/.test(restsLine)],
  ];
  const doubtOf = (n) => DOUBT.find(([re, , keep]) => keep && re.test(n))?.[1] ?? null;
  // (leftWords' links get the page's 44 px inline link: "Income page" was 16 px tall on the first screen)
  const tall = (xs) => xs.map((x) => { if (x?.tagName === "A" && !x.className) x.className = "pj-link"; return x; });
  const notesP = (notes, left, mark) => (notes.length || left.length ? ui.h("p", { class: "small", dataset: mark }, ...linked(notes.map(noteWords).join(" ")), ...(left.length ? [notes.length ? " " : "", ...tall(leftWords(ui, money, left))] : [])) : null);
  const seenNotes = d.notes.filter((n) => doubtOf(n)), seenLeft = (d.otherLeft ?? []).filter((x) => x.why === "work");
  const doubtLine = notesP(seenNotes, seenLeft, { ...(seenNotes.some((n) => doubtOf(n) === "guess") ? { guess: "" } : {}), ...(seenLeft.length || seenNotes.some((n) => doubtOf(n) === "worth") ? { worth: "" } : {}) });
  const notesLine = notesP(d.notes.filter((n) => !doubtOf(n)), (d.otherLeft ?? []).filter((x) => x.why !== "work"), null);
  // simple first (owner, 2026-11-12 and 2026-11-13; docs/OPTIONAL.md), redrawn by the usability review of 2026-11-26 (j3-04,
  // j3-07): the headline with its age, ONE sentence in months, health insurance said once, the money over the years as a small
  // picture, how long the plan runs; then the Social Security row, the doubts and hints never folded, the chips that try a
  // figure without saving, and the one filled button with room under it. The average-markets answer and the four figures are in
  // "4 more numbers"; the deeper pages are "More on this" at the foot; what the answer rests on is the card under the hero
  const healthSay = unknownYet ? "" : healthOnceWords(d.health, money);
  const healthLine = healthSay ? ui.h("p", { class: "small" }, healthSay) : null;
  const heroLede = unknownYet ? startBlock(ctx, d, { money, onPath })
    : steady && d.verdict !== "short" && careLine ? careLine
    : ui.h("p", { class: "lede" }, verdictText);
  if (ourEstimate && heroLede?.dataset) heroLede.dataset.guess = "";
  const realBox = ui.h("div", { class: "pj-real" },
    headline,
    hopefulTag,
    // L10's words stay in sight: an answer that a hopeful return holds up is a reason to doubt it (docs/OPTIONAL.md R9 item 5)
    middleLine,
    beforeLine,
    youLine,
    // with no card under the answer to hold it, the rest is said here
    !lvCard && beforeSay?.rest.length ? ui.h("p", { class: "small lv-also" }, beforeSay.rest.join(" ")) : null,
    heroLede,
    // a way that moves with markets: what would last spent the same every year, under its own sentence
    !unknownYet && !steady && careLine ? careLine : null);
  // the picture, health insurance said once and how long the plan runs: under the chips and the filled button (round 2 of uc/c1,
  // P4: above them they pushed the button off the first screen on a step of the path; a person tapping a chip sees the headline
  // above change and the picture below redraw)
  const realPic = unknownYet ? null : ui.h("div", { class: "pj-real-pic" }, healthLine, chartBox(ui, d, moneyR), planToLine);
  // a figure tried with the chips is drawn here, in place of the answer above, until it is kept or let go (its picture in tryPic)
  const tryBox = ui.h("div", { class: "pj-trybox", hidden: true, style: { display: "none" } });
  const tryPic = ui.h("div", { class: "pj-trypic", hidden: true, style: { display: "none" } });
  const tries = unknownYet ? null : triesArea(ctx, d, { money, moneyR, stop, spendNow: d.figureMonthly ?? (Number(rt.spendingMonthly) > 0 ? Number(rt.spendingMonthly) : null), realBox, tryBox, realPic, tryPic, nowAnswer, spendFrom: spendKind, nowHead, onHead });
  const actions = unknownYet ? (onPath ? null : ui.row(ui.h("a", { class: "btn", href: "#/retirement/contributions" }, "Start saving ›"))) : checkButton ? ui.row(checkButton) : null;
  // (12 px above and under the filled button: the next line touched its bottom edge, j3-04; the link above "Start saving" overlapped
  // it, critic of uc/c1 P12)
  if (actions?.style) { actions.style.marginTop = "12px"; actions.style.marginBottom = "12px"; }
  root.append(ui.h("section", { class: "card accent hero" },
    realBox,
    tryBox,
    // Social Security not counted yet: one row under the answer (p8), amber only when the answer would change with it
    ssRow(ctx, d, ssMissing),
    // stage 2 (spec 8.2): a guess that could turn the verdict is named, with its box one tap away; a reason to doubt, never folded
    !unknownYet && decides ? ui.h("p", { class: "small", dataset: { guess: "", decides: "retire" } }, `${decides.text} `, ui.h("a", { href: decides.href, class: "pj-link" }, `${decides.ask} \u203a`)) : null,
    spentDown && d.verdict !== "short" && !unknownYet ? ui.h("p", {}, spentDown) : null,
    // money taken out of a 401(k) or IRA before 59½ (gap design #38): the extra 10% the answer already holds, and the page with
    // the ways around it; a hint worth money, so never folded
    earlyLine,
    // spending that eases with age, when the person set it (gap design #4): the figures above are where spending starts
    easeLine,
    doubtLine,
    // the chips, then the one filled button, then the picture (round 2 of uc/c1, P4: the lead's order; the button is whole on the
    // first screen at 390 x 844 on the path and off it)
    tries,
    actions,
    realPic,
    tryPic,
  ));
  // the card directly under the answer, folded: the filled button opens it (spec part D: two levels at most)
  if (lvCard) root.append(lvCard);
  // (with nothing saved on file the four figures would all read $0 or 0%: left out until there is something to measure)
  const tiles = unknownYet ? null : ui.row(
    ui.stat("At retirement", moneyR(d.atRetirement.totalReal), `${d.atRetirement.year}, in today's dollars`),
    careStat,
    // all the income that comes in that year, named by what it is (recheck 2026-11-05: "Guaranteed income ... Social Security,
    // pensions, a partner's pay" read 203% for a couple whose rent and dividends were in it), against that year's spending and
    // health cover (the health line is spending too)
    ui.stat("Paid by income", d.coverage !== null ? fmt.pct(d.coverage, 0) : "-", `of the first retirement year's spending${healthOn ? " and health insurance" : ""}${d.coverageFrom?.length ? `, from ${listOf(d.coverageFrom)}` : ": nothing comes in that year but savings"}`),
    ui.stat(`Left in ${d.atEnd.year}`, moneyR(Math.max(0, d.atEnd.totalReal)), d.atEnd.totalReal > 0 ? "today's dollars" : "nothing"),
  );
  // the average-markets answer, and the chance at the plan's own figure: in the fold with the four figures (j3-04)
  const avgLine = avgText && !(d.verdict === "short") ? ui.h("p", {}, avgText) : null;
  // the deeper pages, each the question it answers (docs/OPTIONAL.md "More on this"; j3-07: they sat inside "5 more numbers"):
  // at most five; "Money before 59½" takes the place of "two plans side by side" when retirement starts before 59½. Each row
  // names its page under the question (`says`, the menu title; ut/t4, j75 and S17), unless the question is that title already
  const deeper = unknownYet ? [] : [
    { href: "#/scenarios/goal-seek", ask: stop.nobody ? "What would change it?" : "Could you stop sooner?", says: "Goal seek" },
    noCare ? null : steady ? { href: "#/retirement/monte-carlo", ask: "How likely is it to last?", says: "Chance the money lasts" } : { href: "#/retirement/withdrawal-strategy", ask: "How much to take out?" },
    { href: "#/scenarios/sensitivity", ask: "What matters most?" },
    early?.before ? { href: "#/retirement/early-access", ask: "Money before 59½?" } : { href: "#/scenarios/compare", ask: "Compare two plans?", says: "Scenario compare" },
    // (no name under this one yet: "If history repeated" took the family's first view to 161 words of 160, ut/t4; the caption the
    // brief meant to shorten for it is hidden from the count)
    { href: "#/retirement/historical", ask: "What if history repeated?" },
  ].filter(Boolean);
  // the loans the spending holds (buildInputs `loans`): each paid as a fixed amount until Debts' payoff, then gone; the tax and
  // insurance inside a mortgage's payment stay. Said in plain sentences after the figure (compute spendingLoanWords; fix round 1,
  // 2026-11-11: one sentence with brackets inside brackets, and a loan-only figure no other page shows). A rental's loan is said
  // with the rental's lines under "Income counted" (incomeWords). When the payoff plan ends a loan sooner, its year is said too.
  let planEnds = {};
  try { planEnds = Object.fromEntries(Object.entries(twoDates(plan, { today: fmt.today() })).map(([id, x]) => [id, Number(String(x.plan).slice(0, 4))])); } catch { planEnds = {}; }
  const loanLines = spendingLoanWords(d.inputs, money, { planEnds });
  const typedHolds = d.spendingSource === "typed" && !d.health?.fromSetup && loanLines.length > 0;
  const spendFrom = d.health?.fromSetup ? "the figure from Set up my plan" : d.spendingSource === "expenses" ? "today's expenses" : typedHolds ? "the figure you typed" : "";
  const spendWords = `${money(d.spendingYearly)} a year in today's dollars${spendFrom ? `, ${spendFrom}` : ""}${spendFrom && d.health?.removedMonthly > 0 ? ` less ${money(d.health.removedMonthly)} a month of health insurance` : ""}${healthOn ? ", health insurance counted separately" : d.health?.included ? ", health insurance included" : ""}${loanLines.length ? `. ${loanLines.join(" ")}` : ""}${d.inputs.ease ? `${loanLines.length ? " " : ". "}${easeWords(d.inputs.ease, { endYear: d.inputs.endYear, nowYear: d.inputs.startYear, short: true })}` : ""}`;
  const intoList = ui.h("ul", { class: "records" }, [
      // the first adult who has stopped while a partner's pay comes in (seventh pass): their age on file is not when it starts
      // "You: retire at 65, plan to 95; your spouse: retires at 62, ..." (the first adult unnamed; round 7)
      ["People", d.people.map((p, i) => (rb.stopped && rb.id === p.id ? `${(i ? nameIn : NameIn)(p.name)}: ${rb.notWorking ? "not working now" : "stopped work"} (${p.retireAge} on file), plan to ${p.endAge}` : (thisYear - p.birthYear >= p.retireAge || plan.guide?.setup?.status?.[p.id] === "retired") ? `${(i ? nameIn : NameIn)(p.name)}: already retired (${thisYear - p.birthYear}), plan to ${p.endAge}` : `${(i ? nameIn : NameIn)(p.name)}: ${verbFor(p.name, "retires", "retire")} at ${p.retireAge}, plan to ${p.endAge}`)).join("; ")],
      ["Retirement money today", moneyToday(d.inputs.balances, unknownYet, money)],
      ["Added each year until retirement", d.inputs.contributions.length ? `${money(d.inputs.contributions.reduce((s, c) => s + c.yearly, 0))}, rising with pay (What you save for retirement)` : "nothing entered (What you save for retirement)"],
      // each line by its own name, with its ages or years (incomeWords: rent says "from 2033", never its owner's age)
      // the lines named for the unnamed first adult say "your Social Security": a capital only at the start of the record
      ["Income counted", d.inputs.incomes.length ? incomeWords(d.inputs, money).join("; ").replace(/^your /, "Your ") : "none entered (Social Security page)"],
      ...(d.otherLeft?.length ? [["Not counted", d.otherLeft.map((x) => `${x.name}: ${money(x.yearly)} a year, ${leftWhy(x)}`).join("; ")]] : []),
      ["Spending in retirement", spendWords],
      ["Growth and rising prices", `stocks ${fmt.pct(d.inputs.returns.stocks, 1)} a year, bonds ${fmt.pct(d.inputs.returns.bonds, 1)}, prices rising ${fmt.pct(d.inputs.rates.inflation, 1)} a year (Assumptions); ${Math.round(d.inputs.rates.stocksNow * 100)}% in stocks now, ${Math.round(d.inputs.rates.stocksRetired * 100)}% in retirement`],
      ["Taxes", d.inputs.tax?.mode === "brackets" ? `the federal brackets on each year's income, filing ${d.inputs.tax.filingStatus.replace(/_/g, " ").replace("married joint", "jointly").replace("married separate", "separately")} (Taxes pages); withdrawals ${orderWords(d.orderLabel)}${d.inputs.rothConversion ? `; Roth conversions fill the ${fmt.pct(d.inputs.rothConversion.fillRate, 0)} bracket before required withdrawals` : ""}; required withdrawals start at ${d.inputs.rmd.startAge}` : `${fmt.pct(d.inputs.rates.taxRate, 0)} on money taken from retirement accounts you pay tax on later; withdrawals ${orderWords(d.orderLabel)}; required withdrawals start at ${d.inputs.rmd.startAge}`],
    ].flatMap(([k, v]) => [ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, k)), ui.h("div", { class: "rec-sub" }, linked(v))),
      // health cover right under the spending it goes on top of (by its name: the "Not counted" row comes and goes above it)
      ...(k === "Spending in retirement" ? [healthRecord(ctx, d)] : [])]).filter(Boolean));
  // the parts, as quiet rows of one card (core/ui/more.js; the order more, then how, then the deeper pages): the chance at the plan's
  // own figure with the four figures and the money over the years; the notes not kept in sight above and what goes into the answer
  // (each account kind, the income, the spending, health insurance, growth and taxes). The deeper pages, each a question, close the first. With
  // nothing saved on file only what goes into it (F4: nine blocks of Medigap and tax rates under "we don't know yet" were folded
  // then too; P19: no deeper pages rank levers under a verdict that does not exist)
  // things that will happen (a home sold, working less, money in or out once, spending that changes) and goals with a date: one
  // quiet row; with nothing saved on file it shows only when something is already set (the answer counts it either way)
  const hap = happeningsPart(ctx, d, { money, unknownYet, nowAnswer, retireYear: d.atRetirement?.year ?? null, openSettingsAt: (name, e) => openSettingsAt(root, name, e) });
  if (hap?.how) intoList.append(hap.how);
  root.append(parts(ctx,
    unknownYet ? null : { id: "numbers", kind: "more", n: 4, noun: "numbers", one: "number", body: [avgLine, steady && d.verdict === "short" ? careLine : null, careLine2, tiles].filter(Boolean) },
    hap?.part ?? null,
    { id: "how", kind: "how", body: [notesLine, intoList] }));
  // a line just saved, added or removed under "Things that will happen": its green line is brought into view in this drawing, so
  // the shell does not repeat it as a note at the foot (as the left-over answer's below)
  if (hap?.notice && hap.notice.isConnected !== false) hap.notice.scrollIntoView?.({ block: "center" });
  if (lvCard) landCheck(ctx, lvCard);
  // an answer just saved on the card: its notice is brought into view now, in this drawing, so the shell sees it on the screen and
  // does not repeat it as a note at the foot that covers the row just answered (review 2026-11-12, F6/P13)
  if (leftNotice?.isConnected !== false && leftNotice) leftNotice.scrollIntoView?.({ block: "center" });
  // the settings every retirement page shares, at the foot (the guide's spending step says "near the bottom")
  const settings = settingsCard(ctx, d);
  root.append(settings);
  openAsked(ctx, settings);
  // "More on this" at the foot: a card off the path, one shut row on a step of it (links(); R6, S16)
  const more = deeper.length ? links(ctx, deeper) : null;
  if (more) root.append(more);
}

/** Under a Social Security row whose claim at 70 leaves less at the end (ut/t4, j3-09). */
const SS_YARDSTICKS = "Waiting to 70 gives bigger checks for life, but savings pay more until then. When to start Social Security counts the checks over your lives, which can favour 70.";
/** A line drawn while its figure is worked out: the words that say so, over an invisible copy of the longest sentence the figure
 * can make (both in one grid cell, so the line is as tall as the taller of the two and keeps that height when the figure lands;
 * the copy is hidden from screen readers). Its <p> carries display: grid until it is filled. (Round 2 of uc/c1, N1.) */
function heldWords(ui, words, ghost) {
  return [ui.h("span", { style: { gridArea: "1 / 1" } }, words),
    ui.h("span", { "aria-hidden": "true", dataset: { ghost: "" }, style: { gridArea: "1 / 1", visibility: "hidden" } }, ghost)];
}

// ---- the answer's picture, the chips that try a figure, nothing saved, Social Security (usability review 2026-11-26, uc/c1) --------
/** The money over the years, small (about 120 px on a phone: j3-04, j3-07), with the year work stops marked. */
function smallChart(d, moneyR, low = lowPoint(d)) {
  const rows = d.rows ?? [];
  const r = d.atRetirement;
  return lineChart({ years: rows.map((x) => x.year), series: [{ values: rows.map((x) => x.totalReal) }], height: 120, yearGap: 40,
    marks: r && r.year > (d.inputs?.startYear ?? 0) ? [{ year: r.year, label: "retire" }] : [],
    label: `Money over the years, in today's dollars: ${moneyR(rows[0]?.totalReal ?? 0)} now${r ? `, ${moneyR(r.totalReal)} in ${r.year}` : ""}, ${moneyR(Math.max(0, d.atEnd?.totalReal ?? 0))} in ${d.atEnd?.year}${low ? `; ${lowWords(low, moneyR)}` : ""}` });
}
/** The dip, in words (lowPoint; ut/t4, j3-05): "Lowest: about $460,000 in 2031." The point is not marked on the line: the chart
 * is the one every retirement page draws with (../charts.js). */
const lowWords = (low, moneyR) => `Lowest: about ${moneyR(low.real)} in ${low.year}.`;
/** The picture with words that say what it is (critic of uc/c1, P11: a line under "500k, 1M" and nothing else on screen). */
const chartBox = (ui, d, moneyR) => {
  const low = lowPoint(d);
  // the caption is hidden from screen readers (the chart's label says it); the lowest point is said to both, after it
  return ui.h("div", { class: "pj-chart" }, ui.h("p", { class: "small muted pj-chart-cap" }, ui.h("span", { "aria-hidden": "true" }, "Savings each year, in today's dollars"), low ? ui.h("span", { dataset: { low: "" } }, ` ${lowWords(low, moneyR)}`) : null), smallChart(d, moneyR, low));
};

/**
 * Nothing saved for retirement (j1-retire-nonanswer): what starting would do, in one sentence with a real figure (startSaving,
 * the plan's own growth), and chips "$50 / $100 / $200 a month" that redraw it; nothing is saved. A quiet way to say there is
 * something after all.
 */
function startBlock(ctx, d, { money }) {
  const { ui } = ctx;
  const I = d.inputs ?? {};
  const first = d.retireBy && !d.retireBy.nobody ? d.people.find((p) => p.id === d.retireBy.id) ?? d.people[0] : d.people[0];
  const ageNow = (I.startYear ?? 0) - (first?.birthYear ?? 0), stopAge = first?.retireAge ?? 65;
  const years = (first?.birthYear ?? 0) + stopAge - (I.startYear ?? 0);
  const box = ui.h("div", { class: "pj-start" });
  const line = ui.h("p", { class: "lede", "aria-live": "polite" });
  const say = () => line.replaceChildren(startWords({ age: ageNow, stopAge, monthly: startMonthly, money,
    value: startSaving({ monthly: startMonthly, years, stocks: I.returns?.stocks, bonds: I.returns?.bonds, inflation: I.rates?.inflation, share: I.rates?.stocksNow }) }));
  const chips = ui.h("div", { "data-not-money": "" });   // the app's own presets: readable with amounts hidden (P7)
  const draw = () => chips.replaceChildren(choice(ctx, { id: "start-monthly", label: "Try a monthly amount", value: startMonthly,
    presets: START_CHIPS.map((v) => ({ value: v, label: `${money(v)} a month` })), onPick: (v) => { startMonthly = v; say(); draw(); } }));
  say(); draw();
  box.append(line, chips, ui.h("p", { class: "small" }, "If you have some saved: ", ui.h("a", { href: "#/balance/net-worth", class: "pj-link" }, "Add what you own ›")));
  return box;
}

/**
 * The Social Security not counted yet, as one row under the answer (p8-projection-top-notice-above-answer): "Sam's Social
 * Security is not counted yet. Add it ›" on its first line and a quiet "Sam won't get it" under it, both at the text's left
 * edge (critic of uc/c1, P10, G1). "Won't get it" is saved as Get started's own "none", as ss-notice.js saves it, with the
 * kit's Undo. Amber only when the headline would change with it (lastsWithoutSs: not standing, and an answer to change: never
 * under "Nothing saved for retirement yet"); otherwise a plain row. Its green line, after the save, is drawn here next time.
 */
function ssRow(ctx, d, missing) {
  const { ui, store, plan, fmt } = ctx;
  if (ssPending) {
    const p = ssPending;
    ssPending = null;
    return p.putBack ? ui.notice("ok", p.text) : ui.notice("ok", p.text, p.undo ? { undo: p.undo, undone: (r) => { ssPending = { text: ui.undoneWords ? ui.undoneWords(r, "Put back: Social Security is not counted yet, as before.") : "Put back.", putBack: true }; } } : {});
  }
  if (!missing.length) return null;
  const adults = (plan.household?.people ?? []).filter((p) => p.role !== "dependent");
  const one = missing.length === 1 && adults.length > 1 ? missing[0] : null;
  const who = one ? `${nameOf(one.name)} Social Security is` : missing.length === 1 && isYou(missing[0].name) ? "Your Social Security is" : "Social Security is";
  const wont = one ? `${isYou(one.name) ? "I" : one.name} won't get it` : missing.length > 1 ? "We won't get it" : "I won't get it";
  let stands = null;
  try { stands = savingsUnknown(d) ? true : lastsWithoutSs(plan, { today: fmt.today(), proj: d }); } catch { stands = null; }
  const names = missing.map((m) => m.name).filter(Boolean).join(" and ");
  const save = () => {
    const pend = { text: `Saved: no Social Security for ${names || "you"}. Change it on the Social Security page.` };
    ssPending = pend;
    const write = (p) => { p.guide = p.guide ?? {}; p.guide.setup = p.guide.setup ?? {}; p.guide.setup.ss = p.guide.setup.ss ?? {}; for (const m of missing) p.guide.setup.ss[m.id] = "none"; };
    if (ui.undoable) { const u = ui.undoable(store, write); if (u) pend.undo = u; } else store.update(write);
  };
  // the two links as one group: beside the sentence when they fit, else together on the line under it, never one alone on a
  // line (round 2 of uc/c1, P10: "Add it ›" dropped alone to the second line for the family)
  const words = [ui.h("span", { class: "pj-ss-say" }, `${who} not counted yet.`), " ",
    ui.h("span", { class: "pj-ss-links" }, ui.h("a", { href: "#/retirement/social-security", class: "pj-link" }, "Add it ›"),
      ui.h("button", { type: "button", class: "secondary pj-quiet pj-ss-wont", onClick: save }, wont))];
  if (stands) return ui.h("div", { class: "small pj-ss", dataset: { ss: "" } }, ...words);
  const n = ui.notice("warn", words);
  n.classList?.add?.("pj-ss");
  return n;
}

/** The headline's verdict once the bad-run check is in (`c`: careful.js's answer, its `planned` the chance at the plan's own
 * spending): under 6 in 10 it says so, between 6 and 9 in 10 "It lasts in most cases, not all", else the average-markets
 * verdict. The page's own headline and a try's use the same rule (critic of uc/c1, P1: a try read "It lasts, just" where the
 * page, once it was kept, read "Lasts in about 4 of 10 pretend futures"). */
function turnedHead(average, c) {
  if (!c || !(c.yearly > 0) || !Number.isFinite(c.planned)) return average;
  return c.planned < 0.6 ? `Lasts ${chanceWords(c.planned, { exact: false })}` : c.planned < 0.9 ? "It lasts in most cases, not all" : average;
}
const lcFirst = (t) => String(t ?? "").replace(/^./, (x) => x.toLowerCase());

/**
 * "Stop work at" and "Spend each month" under the answer (j3-02, j3-08, j3-10): chips that try a figure on a copy of the plan
 * and draw that answer in place of the real one (realBox hidden, tryBox shown); nothing is saved. Under the row just tapped one
 * live line says what the try does ("The money lasts if Pat stops at 62 and Lee at 65. In a bad run of years ...") with an
 * outlined "Keep Pat 62" (naming everything it writes) and "Back to my plan" directly under it (critic P5). Keep writes the tried
 * figures through ui.undoable and the next drawing says so in the headline's own words with the kit's Undo.
 * Two adults still working: when the plan has them stopping the same year and the partner's age is our guess, one row moves both
 * ("Both stop in 2031 (Pat 62, Lee 60). Different years"); otherwise each row moves only the person it names, and "Both in the
 * same year" is the one tap (critic P2). A "(now)" chip puts back the plan's own age (P3). Nobody working: only the spending
 * row. Working: the spending row is one quiet tap away ("Try other spending"), so the card stays short (P4).
 */
function triesArea(ctx, d, { money, moneyR, stop, spendNow, realBox, tryBox, realPic = null, tryPic = null, nowAnswer, spendFrom, nowHead = null, onHead = [] }) {
  const { ui, fmt, plan } = ctx;
  const today = fmt.today();
  const nowYear = d.inputs?.startYear ?? Number(String(today).slice(0, 4));
  const area = ui.h("div", { class: "pj-tries" });
  const byId = Object.fromEntries((d.people ?? []).map((p) => [p.id, p]));
  const lead = stop.nobody ? null : stop.people[0], partner = stop.nobody ? null : stop.people[1] ?? null;
  const leadP = lead ? byId[lead.id] : null, partP = partner ? byId[partner.id] : null;
  const ageNow = (p) => nowYear - p.birthYear;
  // the figure a month the box holds now (before health insurance), and the chips' first one
  const base = Math.round(Number(spendNow) > 0 ? Number(spendNow) : (d.spendingYearly ?? 0) / 12);
  const fromToday = spendFrom === "today" || spendFrom === "list";
  // one row moves both only where the plan already has them stopping the same year and the partner's age is our guess (P2)
  const together0 = !!partner && lead.year === partner.year && partner.guessed;
  const t = () => (trial && trial.route === ctx.route ? trial : (trial = { route: ctx.route, ages: {}, split: !together0, spend: null, last: null, spendOpen: false }));
  const split = () => (trial && trial.route === ctx.route ? trial.split : !together0);
  const ageOf = (w) => trial?.ages?.[w.id] ?? w.age;
  const agesMoved = () => !!trial && stop.people.some((w) => trial.ages[w.id] !== undefined && trial.ages[w.id] !== w.age);
  const spendMoved = () => !!trial && trial.spend !== null && trial.spend !== undefined && Math.round(trial.spend) !== base;
  const changed = () => agesMoved() || spendMoved();
  const setAge = (x, w, a) => { if (a === w.age) delete x.ages[w.id]; else x.ages[w.id] = a; };
  // the partner in the same year as the lead's (tried) age, never before they are a year older
  const align = (x) => { if (partner) setAge(x, partner, Math.max(ageNow(partP) + 1, leadP.birthYear + ageOf(lead) - partP.birthYear)); };
  const writeTry = (draft, x) => {
    for (const [id, age] of Object.entries(x.ages ?? {})) { const q = (draft.household?.people ?? []).find((p) => p.id === id); if (q && age !== stop.people.find((w) => w.id === id)?.age) q.retirementAge = age; }
    if (x.spend !== null && x.spend !== undefined && Math.round(x.spend) !== base) saveSpendingFigure(draft, x.spend, spendNow);
  };
  const who = (w) => NameIn(w.name);
  const reading = () => {
    if (!lead || !partner) return "";
    const ya = leadP.birthYear + ageOf(lead), yb = partP.birthYear + ageOf(partner);
    if (!split()) return agesMoved() ? `Both stop in ${ya} (${who(lead)} ${ageOf(lead)}, ${nameIn(partner.name)} ${ageOf(partner)}).` : `${NameIn(partner.name)} stops the same year.`;
    return agesMoved() ? `${who(lead)} ${verbFor(lead.name, "stops", "stop")} in ${ya} (${ageOf(lead)}), ${nameIn(partner.name)} in ${yb} (${ageOf(partner)}).` : "";
  };
  const movedPeople = () => stop.people.filter((w) => trial.ages[w.id] !== undefined && trial.ages[w.id] !== w.age);
  const keepWords = () => {
    const parts = [];
    const ages = movedPeople();
    if (ages.length) parts.push(ages.map((w, i) => (i ? `${nameIn(w.name)} at ${trial.ages[w.id]}` : `${who(w)} ${verbFor(w.name, "stops", "stop")} at ${trial.ages[w.id]}`)).join(" and "));
    if (spendMoved()) parts.push(`spending in retirement ${money(trial.spend)} a month`);
    return parts;
  };
  // the "Trying:" line: as keepWords, with the spending said as a total and how far it is from now (j3-01: 800 typed meaning
  // "$800 more" read as a try of $800 a month with nothing to say so)
  const tryWords = () => { const parts = keepWords(); if (spendMoved()) parts[parts.length - 1] = spendTryWords(trial.spend, base, money); return parts; };
  // the button names everything it writes (P2, G4): "Keep 62" for one adult, "Keep Pat 62, Lee 60", "Keep $3,050 a month"
  const keepLabel = () => {
    const parts = movedPeople().map((w) => (stop.people.length > 1 || (d.people?.length ?? 1) > 1 ? `${NameIn(w.name)} ${trial.ages[w.id]}` : String(trial.ages[w.id])));
    if (spendMoved()) parts.push(`${money(trial.spend)} a month`);
    return `Keep ${parts.join(", ")}`;
  };
  const wasWords = () => {
    const parts = [];
    const ages = movedPeople();
    if (ages.length) parts.push(ages.map((w) => `${nameIn(w.name)} at ${w.age}`).join(" and "));
    if (spendMoved()) parts.push(fromToday ? "spending as you spend today" : `spending ${money(base)} a month`);
    return parts.join("; ");
  };
  const keep = () => {
    if (!changed()) return;
    const x = trial, said = keepWords(), was = wasWords();
    trial = null;
    const pend = { text: `Saved: ${said.join("; ")}.`, before: nowAnswer, was };
    keptPending = pend;
    if (ui.undoable) { const u = ui.undoable(ctx.store, (draft) => writeTry(draft, x)); if (u) pend.undo = u; } else ctx.store.update((draft) => writeTry(draft, x));
  };
  // the live line under the row just tapped, filled by drawTry
  let resultLine = null;
  const letGo = () => { trial = null; draw("back"); drawTry(); };
  /** The tried answer, drawn like the real one: headline with its age (checked against bad years first, as the page's own is),
   * the sentence, health once, the picture, how long; and the same answer said in the live line under the chips. */
  const drawTry = () => {
    const on = changed();
    for (const el of [realBox, realPic]) if (el) { el.hidden = on; el.style.display = on ? "none" : ""; }
    for (const el of [tryBox, tryPic]) if (el) { el.hidden = !on; el.style.display = on ? "" : "none"; }
    if (!on) { tryBox.replaceChildren(); tryPic?.replaceChildren(); return; }
    const copy = structuredClone(plan);
    writeTry(copy, trial);
    let dt = null;
    try { dt = compute(copy, { today, showHealth: true, estimates: true }); } catch { dt = null; }
    if (!dt?.ready) { tryPic?.replaceChildren(); tryBox.replaceChildren(ui.h("p", {}, "That could not be worked out. Try another figure.")); resultLine?.replaceChildren("That could not be worked out. Try another figure."); return; }
    const st = stopWho(dt.people, dt.inputs.startYear, () => true);
    const core = dt.verdict === "short" ? `Runs out in ${dt.shortYear}` : dt.strategy !== "fixed-real" ? "Your spending moves with markets" : dt.verdict === "on track" ? "The money lasts" : "It lasts, just";
    const sp = spendSay(monthShown(dt.spendingYearly), { retired: st.nobody, from: dt.spendingSource === "expenses" ? "today" : "typed", money });
    const planned = monthShown(dt.spendingYearly);
    const lede = ui.h("p", { class: "lede", "aria-live": "polite" });
    const head = ui.h("h1", {});
    const steadyT = dt.strategy === "fixed-real" && dt.verdict !== "short" && dt.affordable >= 1;
    const line = resultLine;
    if (steadyT) {
      // the same chance check as the page's own headline, with the same waiting words (P1)
      head.setAttribute?.("aria-busy", "true"); head.style.color = "var(--muted)";
      head.append(checkingWords(st));   // the try's own ages (j3-03)
      // (in words while it is worked out, never a sentence with a hole: N1)
      lede.style.display = "grid"; lede.dataset.waiting = "";
      lede.append(...heldWords(ui, `${sp} ${BAD_RUN_WAIT}`, `${sp} ${dt.verdict === "on track" ? badRunWords(Math.max(10, planned * 2), money) : badRunWords(Math.max(10, planned - 990), money, planned)}`));
      line?.replaceChildren("Checking this try against bad years.");
      let inputs = null;
      try { inputs = buildInputs(copy, { today }).inputs ?? null; } catch { inputs = null; }
      whenWorked(ctx, lede, { key: keyOf(["careful", today, 0, inputs]), steps: () => (inputs ? carefulSettled(copy, (q) => buildInputs(q, { today }).inputs ?? null, { legacy: 0, chance: CAREFUL_CHANCE }) : null) },
        (c) => {
          const words = headWords(turnedHead(core, c), dt, st);
          const bad = badRunWords(c && c.yearly > 0 ? monthlyOf(c.yearly) : null, money, planned);
          head.replaceChildren(words); head.removeAttribute?.("aria-busy"); head.style.color = "";
          lede.style.minHeight = `${lede.getBoundingClientRect?.().height ?? 0}px`; lede.style.display = ""; delete lede.dataset.waiting;
          lede.replaceChildren(`${sp} ${bad}`);
          line?.replaceChildren(`${words}. ${bad}`);
        });
    } else {
      const words = headWords(core, dt, st);
      head.append(words);
      const say = dt.verdict === "short" ? `If markets do as well as average, the money runs out in ${dt.shortYear}${dt.affordable >= 1 ? `, and the most it can pay is about ${moneyR(dt.affordable / 12)} a month` : ""}.` : `If markets do as well as average, it could pay about ${moneyR(dt.affordable / 12)} a month.`;
      lede.append(`${sp} ${say}`);
      line?.replaceChildren(`${words}. ${say}`);
    }
    const hs = healthOnceWords(dt.health, money);
    tryBox.replaceChildren(...[
      ui.h("p", { class: "small", dataset: { trying: "" } }, ui.h("strong", {}, "Trying: "), `${tryWords().join("; ")}. Nothing is saved unless you keep it.`),
      head,
      lede,
    ]);
    // the try's picture where the plan's own stands, under the chips and the button (P4)
    const pic = [hs ? ui.h("p", { class: "small" }, hs) : null, chartBox(ui, dt, moneyR), ui.h("p", { class: "small" }, planToWords(dt))].filter(Boolean);
    if (tryPic) tryPic.replaceChildren(...pic); else tryBox.append(...pic);
  };
  // the green line after "Keep", in the headline's own words, with the kit's Undo (j3-10; P1: "lasts to the end" stood under
  // "Lasts in about 4 of 10 pretend futures")
  let kept = null;
  if (keptPending) {
    const p = keptPending;
    keptPending = null;
    if (p.putBack) kept = ui.notice("ok", p.text);
    else {
      const headSpan = ui.h("span", {}, nowHead ? `Now: ${lcFirst(headWords(nowHead, d, stop))}.` : "");
      if (!nowHead) onHead.push((h) => headSpan.replaceChildren(`Now: ${lcFirst(headWords(h, d, stop))}.`));
      const b = p.before, a = nowAnswer;
      const diff = b?.lasts && a?.lasts ? (a.endReal ?? 0) - (b.endReal ?? 0) : 0;
      const left = Math.abs(diff) >= 100 ? ` About ${moneyR(Math.abs(diff))} ${diff > 0 ? "more" : "less"} left at ${a.endAge} than before, if markets do as well as average.` : "";
      kept = ui.notice("ok", [`${p.text} `, headSpan, left], p.undo ? { undo: p.undo, undone: (r) => { keptPending = { text: ui.undoneWords ? ui.undoneWords(r, `Put back: ${p.was}, as before.`) : `Put back: ${p.was}, as before.`, putBack: true }; } } : {});
    }
  }
  // after a redraw the tapped control has the focus again (P16): a keyboard or screen reader goes on from where it was
  const refocus = (sel) => { const el = sel ? area.querySelector?.(sel) : null; el?.focus?.(); };
  const pressedIn = (id) => `[data-choice="${id}"] [aria-pressed="true"]`;
  const plainChips = (node, labels) => { for (const b of node.querySelectorAll?.("button") ?? []) if (labels.includes(b.textContent)) b.setAttribute("data-not-money", ""); return node; };
  const resultBlock = (where) => {
    resultLine = ui.h("p", { class: "pj-result", "aria-live": "polite" });
    // a total far under today's may have been meant as an extra (j3-01): one quiet offer of the "more" reading; the figure typed
    // is still the one tried, and nothing is saved
    const more = where === "spend" && spendMoved() ? meantMore(trial.spend, base, SPEND_MONTHLY_CEILING) : null;
    const meant = more === null ? null : ui.h("button", { type: "button", class: "secondary pj-quiet", dataset: { meantMore: "" }, style: { display: "block" },
      onClick: () => { const x = t(); x.last = "spend"; x.spend = more; draw(pressedIn("spend-month")); drawTry(); } }, `Meant ${money(trial.spend)} more? Try ${money(more)}`);
    return ui.h("div", { class: "pj-result-box" }, resultLine, meant,
      ui.h("div", { class: "row pj-keep" }, ui.h("button", { type: "button", class: "btn secondary", onClick: keep }, keepLabel()), ui.h("button", { type: "button", class: "btn secondary", onClick: letGo }, "Back to my plan")));
  };
  const draw = (focus = null) => {
    const rows = [], alsoTry = [];
    resultLine = null;
    const after = (where) => (changed() && (trial.last ?? "lead") === where ? resultBlock(where) : null);
    const put = (where) => { const r = after(where); if (r) rows.push(r); };
    if (lead) {
      const presets = stopChips(lead.age, ageNow(leadP));
      if (presets.length > 1) {
        const lab = partner ? `${who(lead)} ${verbFor(lead.name, "stops", "stop")} work at` : "Stop work at";
        rows.push(ui.h("div", { class: "field", dataset: { stopAt: "" } }, ui.h("span", { class: "field-label" }, lab),
          choice(ctx, { id: "stop-at", label: lab, value: ageOf(lead), presets,
            own: { type: "number", label: "Stop at age", min: ageNow(leadP) + 1, max: 80, whole: true },
            onPick: (a) => {
              const x = t();
              x.last = "lead";
              // "(now)" puts back the plan's own ages (P3); one row moves both only in the same-year reading (P2)
              if (a === lead.age && !x.split) x.ages = {};
              else { setAge(x, lead, a); if (!x.split) align(x); }
              draw(pressedIn("stop-at")); drawTry();
            } })));
        put("lead");   // the result right under the row tapped (P5)
        // the partner's own row is one quiet tap away until it is wanted (simple first: two rows of chips stood open for every
        // couple, and the first view went over its budget)
        const partnerOpen = !!trial?.partnerOpen || (trial?.ages?.[partner?.id] !== undefined);
        // (said on the one "Also try:" line with the spending, under the rows: two lines of quiet links pushed the filled button off
        // the first screen at 320 px; round 2 of uc/c1, P4)
        if (partner && split() && !partnerOpen) {
          alsoTry.push(ui.h("button", { type: "button", class: "secondary pj-quiet", dataset: { openPartner: "" }, "aria-expanded": "false", "aria-label": `Change ${nameOf(partner.name)} age too`,
            onClick: () => { t().partnerOpen = true; draw(pressedIn("stop-partner")); } }, capFirst(`${nameOf(partner.name)} age`)));
        }
        if (partner && split() && partnerOpen) {
          const lab2 = `${NameIn(partner.name)} ${verbFor(partner.name, "stops", "stop")} work at`;
          rows.push(ui.h("div", { class: "field", dataset: { stopPartner: "" } }, ui.h("span", { class: "field-label" }, lab2),
            choice(ctx, { id: "stop-partner", label: lab2, value: ageOf(partner), presets: stopChips(partner.age, ageNow(partP)),
              own: { type: "number", label: "Stop at age", min: ageNow(partP) + 1, max: 80, whole: true },
              onPick: (a) => { const x = t(); x.last = "partner"; setAge(x, partner, a); draw(pressedIn("stop-partner")); drawTry(); } })));
          put("partner");
        }
        // the reading of both years, and the one tap to the other way of trying: "Different years" / "Both in the same year"
        // (split: only once an age is tried; the same year: always, so "Different years" can be found)
        if (partner && (!split() || agesMoved())) {
          const toggle = ui.h("button", { type: "button", class: "secondary pj-quiet", dataset: { split: "" }, "aria-pressed": split() ? "true" : "false",
            onClick: () => {
              const x = t();
              x.split = !x.split;
              x.last = "lead";
              // Different years: the partner goes back to their own age; the same year: lined up with the lead, and said so (P14)
              if (x.split) { delete x.ages[partner.id]; x.partnerOpen = true; } else { align(x); x.partnerOpen = false; }
              draw("[data-split]"); drawTry();
            } }, split() ? "Both in the same year" : "Different years");
          // "Lee at 62 too" beside the toggle (j3-02): the toggle lines Lee up by the calendar year, so Lee got 60 when Pat wanted
          // "both at 62"; this one sets the same age. Only where the toggle would give another age, and the age is open to Lee
          const la = ageOf(lead), yearAge = partner && partP ? Math.max(ageNow(partP) + 1, leadP.birthYear + la - partP.birthYear) : la;
          const same = split() && agesMoved() && la >= ageNow(partP) + 1 && ageOf(partner) !== la && yearAge !== la
            ? ui.h("button", { type: "button", class: "secondary pj-quiet", dataset: { same: "" },
              onClick: () => { const x = t(); setAge(x, partner, ageOf(lead)); x.partnerOpen = true; x.last = "lead"; draw("[data-split]"); drawTry(); } }, `${NameIn(partner.name)} at ${la} too`)
            : null;
          const r = reading();
          // (the two quiet links keep 16 px between them, and wrap whole: "Buttons keep room from their neighbours", 2026-11-26)
          rows.push(ui.h("p", { class: "small muted pj-reading" }, r ? `${r} ` : null, same ? ui.h("span", { class: "pj-two" }, toggle, " ", same) : toggle));
        }
      }
    }
    // the spending row: open for a household where nobody works (the one thing to try), else one quiet tap away
    const spendOpen = stop.nobody || !lead || !!trial?.spendOpen || spendMoved();
    if (spendOpen) {
      const v = trial?.spend ?? base;
      const ch = choice(ctx, { id: "spend-month", label: "Spend each month", value: v,
        presets: [{ value: base, label: fromToday ? "As today" : `${money(base)} (now)` }, { value: base + 500, label: "+$500" }, { value: base + 1000, label: "+$1,000" }],
        own: { type: "money", label: "Total a month, not the extra", min: 0, max: SPEND_MONTHLY_CEILING, blank: true, placeholder: Math.round(base).toLocaleString("en-US") },
        onPick: (val) => { const x = t(); x.last = "spend"; x.spend = Math.round(val) === base ? null : val; draw(pressedIn("spend-month")); drawTry(); } });
      rows.push(ui.h("div", { class: "field", dataset: { spendTry: "" } }, ui.h("span", { class: "field-label" }, "Spend each month"), plainChips(ch, ["+$500", "+$1,000"])));
    } else {
      alsoTry.push(ui.h("button", { type: "button", class: "secondary pj-quiet", dataset: { spendOpen: "" }, "aria-expanded": "false", "aria-label": "Try other spending",
        onClick: () => { t().spendOpen = true; draw(pressedIn("spend-month")); } }, "Spending"));
    }
    if (alsoTry.length) rows.push(ui.h("p", { class: "small pj-reading pj-also" }, ui.h("span", { class: "muted" }, "Also try:"), ...alsoTry));
    const res = after("spend");
    if (res) rows.push(res);
    area.replaceChildren(...[kept, ...rows].filter(Boolean));
    if (focus === "back") refocus(area.querySelector?.(pressedIn("stop-at")) ? pressedIn("stop-at") : pressedIn("spend-month"));
    else if (focus) refocus(focus);
  };
  draw();
  drawTry();
  if (kept) afterPaint(() => { if (kept.isConnected) kept.scrollIntoView?.({ block: "center" }); });
  return area;
}

// ---- Things that will happen (gap design #1; modules/retirement/happenings.js holds the sums and the words) --------------------
const HAP_CHIPS = { home: "Sell or move to a smaller home", less: "Work less or take a break", after: "Work after you retire", in: "Money coming in once", out: "A big cost once", spend: "Spending changes for some years", move: "Move money between accounts" };
/**
 * The accounts a move can come out of and go into (happenings.js MOVE_FROM, MOVE_INTO), and the pair a new move starts on: a
 * savings account (else another bank account) into the first investment account, as most moves are ("the savings into the
 * brokerage"), else the first
 * two that differ; fromId null when the plan has no such pair (the chip is not offered; a move already saved can still be
 * edited).
 */
export function movePair(accounts = []) {
  const list = (Array.isArray(accounts) ? accounts : []).filter((a) => a && typeof a === "object" && a.id);
  const from = list.filter((a) => MOVE_FROM.includes(a.type)), into = list.filter((a) => MOVE_INTO.includes(a.type));
  const bank = (a) => into.some((t) => t.id !== a.id && MOVE_BUCKET[t.type] === "taxable") && MOVE_BUCKET[a.type] === "cash";
  const f = from.find((a) => a.type === "savings" && bank(a)) ?? from.find(bank) ?? from.find((a) => into.some((t) => t.id !== a.id));
  const t = f ? into.find((x) => x.id !== f.id && MOVE_BUCKET[x.type] === "taxable") ?? into.find((x) => x.id !== f.id) : null;
  return { from, into, fromId: f?.id ?? null, toId: t?.id ?? null };
}
/**
 * The year chips a move's form offers (docs/OPTIONAL.md R23; critic of item 26, P4: a blank year box gave nothing to go on):
 * next year, in five years and the year retirement starts (when it is still ahead, and not one of the other two), low to high,
 * each within the plan; "Type my own" takes any other year.
 */
export function moveYears(nowYear, endYear, retireYear = null) {
  const out = [{ value: nowYear + 1, label: `Next year, ${nowYear + 1}` }, { value: nowYear + 5, label: `In 5 years, ${nowYear + 5}` }];
  if (Number.isInteger(retireYear) && retireYear > nowYear + 1 && retireYear !== nowYear + 5) out.push({ value: retireYear, label: `When you retire, ${retireYear}` });
  return out.filter((c) => c.value <= endYear).sort((a, b) => a.value - b.value);
}
const capFirst = (t) => String(t).replace(/^./, (c) => c.toUpperCase());
/**
 * The part "Things that will happen" and its row for "How this is worked out": { part (what parts() takes) | null, how (an
 * <li>) | null }. One line for each thing set, with what it alone does to the answer, Edit and Remove; then "Add one:" with a
 * chip for each kind (its form opens under the chips, five boxes at most); then, when the plan has goals with a date, the
 * choice to take them from savings when due. Every save, add or remove says the new answer in a green line and leaves this
 * part open.
 */
function happeningsPart(ctx, d, { money, unknownYet, nowAnswer, retireYear = null, openSettingsAt = null }) {
  const { ui, fmt, store, plan } = ctx;
  const today = fmt.today();
  const items = happeningsOf(plan), rt = plan.retirement ?? {};
  const I = d.inputs, nowYear = I.startYear, endYear = I.endYear, people = I.people;
  const goalsN = datedGoals(plan, { nowYear, endYear });
  const counted = rt.countGoals === true && goalsN > 0;
  if (unknownYet && !items.length && !counted) return null;
  // each line's own effect: the answer as it is against the answer of the plan without that line (two runs at average markets;
  // only when something is set)
  let fx = null;
  if (items.length || counted) {
    try { fx = happeningEffects(plan, (p, params) => buildInputs(p, { today, ...params }).inputs ?? null, { today }); } catch (e) { console.warn("[planner] things that will happen", e); fx = null; }
  }
  const facts = homeFacts(plan, { today });
  const accounts = plan.accounts ?? [], pair = movePair(accounts), taxMode = I.tax?.mode === "brackets" ? "brackets" : "flat";
  const env = { nowYear, endYear, people, hasHome: !!facts, accounts };
  const working = people.filter((p) => p.birthYear + p.retireAge > nowYear);
  const wasOpen = !!hapPending;
  // the green line: what was done, then the answer now against the answer before it
  let notice = null;
  if (hapPending) {
    let w = "";
    try { w = unknownYet ? "" : answerChangeWords(hapPending.before, nowAnswer, money); } catch { w = ""; }
    // a line just removed can be put back with one tap (critic of gap design #1, F3: a slip lost every box typed); the kit's
    // own Undo (ui.undoable: it works once, while this page is open, and puts back only what the tap took out)
    const p = hapPending;
    const words = w ? `${p.text} Your retirement answer: ${w}.` : p.text;
    notice = p.putBack ? ui.notice("ok", ui.undoneWords ? ui.undoneWords(p.putBack, words) : words)
      : ui.notice("ok", words, p.undo ? { undo: p.undo, undone: (r) => { hapPending = { text: p.back ?? `Put back: ${p.said}.`, before: nowAnswer, putBack: r }; } } : {});
    hapPending = null;
  }
  // the green line of the last save goes once the person moves on to another form, or a save is refused: next to a red line it
  // read as if the new attempt had worked (F7)
  const dropNotice = () => { notice?.remove?.(); };
  const before = () => { try { return unknownYet ? null : answerOf(plan, { today }); } catch { return null; } };
  const sayOf = (h) => { const it = fx?.items.find((x) => x.h.id === h.id); return lineWords(h, { people, sale: it?.sale ?? null, money, accounts, move: it?.move ?? null }); };

  const holder = ui.h("div", {});
  let openKind = null;
  const closeForm = () => { openKind = null; holder.replaceChildren?.(); for (const b of chipEls) b.setAttribute?.("aria-expanded", "false"); };
  /** The form for one kind: the boxes most entries need, the rest under "More details (optional)"; `was`: the line being edited. */
  const formFor = (kind, was = null, close = closeForm) => {
    const year = (key, label, extra = {}) => ({ key, label, type: "number", whole: true, min: nowYear, max: endYear, placeholder: `e.g. ${Math.min(endYear, nowYear + 10)}`, ...extra });
    const whoList = kind === "less" ? working : people;
    const who = whoList.length > 1 ? [{ key: "personId", label: "Who", type: "select", options: whoList.map((p) => ({ value: p.id, label: whoWords(p) })) }] : [];
    let share = was?.share ?? 0;
    // a move's year and "all of it", kept here until the form is saved (the chips below)
    let moveYear = was?.year ?? null, moveAll = kind === "move" && !!was && !(Number(was.amount) > 0);
    const FIELDS = {
      home: [year("year", "The year you sell", { required: true }),
        { key: "buyFor", label: "Buy the next home for", type: "money", min: 0, max: AMOUNT_CEILING, help: "in today's dollars. Leave blank if you will rent, then fill in the rent below" },
        { key: "rentMonthly", label: "Or rent, a month", type: "money", min: 0, max: MONTHLY_CEILING, help: "in today's dollars; 0 if the next place will cost you nothing" },
        { key: "sellCosts", label: "Selling costs", type: "percent", min: 0, max: 50, more: true, placeholder: `e.g. ${Number(((facts?.sellCosts ?? 0.06) * 100).toFixed(1))}`, help: `blank uses ${Number(((facts?.sellCosts ?? 0.06) * 100).toFixed(1))}% of the price: the agent and closing costs` },
        { key: "value", label: "What the home is worth today", type: "money", min: 0, max: AMOUNT_CEILING, more: true, help: facts ? `blank uses ${money(facts.value)}, from What you own` : "" }],
      less: [...who, year("year", "From year", { required: true }), year("untilYear", "Until year", { required: true, help: "the last year of working less" }),
        { key: "fromSavings", label: "Taken from savings each year of a break", type: "money", min: 0, max: AMOUNT_CEILING, more: true, help: "in today's dollars; leave blank for none" }],
      after: [...who, year("year", "From year", { required: true }), year("untilYear", "Until year", { required: true, help: "the last year of this work" }),
        { key: "monthly", label: "Pay a month", type: "money", min: 0, max: MONTHLY_CEILING, required: true, help: "before tax, in today's dollars" }],
      in: [{ key: "name", label: "What it is", type: "text", placeholder: "e.g. An inheritance" }, year("year", "The year", { required: true }),
        { key: "amount", label: "How much", type: "money", min: 0, max: AMOUNT_CEILING, required: true, help: "after any tax, in today's dollars" }],
      out: [{ key: "name", label: "What it is", type: "text", placeholder: "e.g. A new roof" }, year("year", "The year", { required: true }),
        { key: "amount", label: "How much", type: "money", min: 0, max: AMOUNT_CEILING, required: true, help: "in today's dollars" }],
      spend: [year("year", "From year", { required: true }), year("untilYear", "Until year", { help: "leave blank if it is for good" }),
        { key: "direction", label: "Spending goes", type: "select", options: [{ value: "up", label: "Up" }, { value: "down", label: "Down" }] },
        { key: "amount", label: "By how much a month", type: "money", min: 0, max: MONTHLY_CEILING, required: true, help: "in today's dollars" }],
      // money moved between accounts: From and Into, then the year and how much as chips (drawn below); a Roth or health savings
      // account is never offered (happenings.js MOVE_FROM). The help is one short line, and only where the plan has such an
      // account (critic of item 26, P3: two long grey paragraphs before the first box)
      move: [
        { key: "fromId", label: "From", type: "select", required: true, options: pair.from.map((a) => ({ value: a.id, label: a.name || "An account" })),
          help: accounts.some((a) => MOVE_BUCKET[a.type] === "free") ? "Not Roth or health savings accounts." : "" },
        { key: "toId", label: "Into", type: "select", required: true, options: pair.into.map((a) => ({ value: a.id, label: a.name || "An account" })),
          help: accounts.some((a) => MOVE_BUCKET[a.type] === "deferred" || MOVE_BUCKET[a.type] === "free") ? "Bank or investment accounts. Money into a 401(k) or IRA is set under What you save for retirement." : "" },
        { key: "amount", label: "The amount", type: "money", min: 0, max: AMOUNT_CEILING, help: "in today's dollars" }],
    }[kind];
    const values = was ? { ...was, ...(kind === "spend" ? { direction: was.monthly < 0 ? "down" : "up", amount: Math.abs(was.monthly) } : {}), ...(kind === "home" && !(was.buyFor > 0) ? { buyFor: null } : {}) } : { personId: whoList[0]?.id, direction: "up", ...(kind === "move" ? { fromId: pair.fromId, toId: pair.toId } : {}) };
    const form = ui.form(FIELDS, values, (v) => {
      const rec = cleanHappening({ ...v, id: was?.id ?? nextId(plan), kind, personId: v.personId ?? whoList[0]?.id ?? null, ...(kind === "less" ? { share } : {}), ...(kind === "spend" ? { monthly: (v.direction === "down" ? -1 : 1) * (v.amount ?? 0) } : {}),
        ...(kind === "move" ? { year: moveYear, amount: moveAll ? null : v.amount } : {}) });
      // a move: no year picked, or no amount and not "All of it" (a blank box no longer means all of it: M5, P5)
      const no = kind === "move" && moveYear === null ? { field: "year", words: "Pick the year the money moves." }
        : kind === "move" && !moveAll && !(Number(v.amount) > 0) && (v.amount === null || v.amount === undefined || v.amount === "") ? { field: "amount", words: "Type how much, or choose All of it." }
        : checkHappening(rec, env);
      if (no) {
        dropNotice();
        const box = form.querySelector?.(`[name="${kind === "spend" && no.field === "monthly" ? "amount" : no.field}"]`);
        if (box) return ui.fieldError(box, no.words);
        form.append(ui.notice("error", no.words));
        return false;
      }
      hapPending = { text: `${was ? "Saved" : "Added"}: ${sayAfter(rec)}.`, before: before(), back: was ? `Put back: ${sayOf(was)}, as before.` : `Taken out again: ${sayAfter(rec)}.` };
      saveWithUndo(ctx, hapPending, (p) => { saveHappening(p, rec); });
    }, { submitLabel: was ? "Save" : "Add it", onCancel: close });
    if (kind === "less") {
      // the pay kept while working less: two chips, or a share typed (docs/OPTIONAL.md R23); kept here until the form is saved
      const box = ui.h("div", { class: "field" });
      const draw = () => box.replaceChildren?.(ui.h("span", { class: "field-label" }, "Pay you keep while you do"),
        choice(ctx, { id: "share", label: "Pay you keep while you do", presets: [{ value: 0, label: "None (a break)" }, { value: 0.5, label: "Half" }], value: share,
          own: { type: "percent", label: "Share of the usual pay", min: 0, max: 100 }, onPick: (x) => { share = x; draw(); } }));
      draw();
      const at = form.querySelector?.(".form-more") ?? form.querySelector?.(".form-actions");
      if (at?.before) at.before(box); else form.append(box);
    }
    if (kind === "move") {
      // the year: chips from the plan's own dates, or one typed (moveYears); a chip redraws, a typed year stays in its box
      const years = moveYears(nowYear, endYear, unknownYet ? null : retireYear);
      const yearField = ui.h("div", { class: "field" });
      const drawYear = () => yearField.replaceChildren?.(ui.h("span", { class: "field-label" }, "The year"),
        choice(ctx, { id: "moveYear", label: "The year", presets: years, value: moveYear, own: { type: "number", name: "year", label: "The year", min: nowYear, max: endYear, whole: true },
          onPick: (x) => { moveYear = x; if (years.some((c) => c.value === x)) drawYear(); } }));
      drawYear();
      // how much: an amount (the box) or all of it, said with what that account holds today (M5, P5)
      const box = form.querySelector?.('[name="amount"]'), lab = box?.closest?.(".field") ?? null, fromBox = form.querySelector?.('[name="fromId"]');
      const allField = ui.h("div", { class: "field" });
      const drawAll = () => {
        const held = moveAll ? moveHolds(accounts, fromBox?.value) : null, name = accounts.find((a) => a.id === fromBox?.value)?.name || "That account";
        // (no null among the children: a browser's replaceChildren writes it as the word "null")
        allField.replaceChildren?.(...[ui.h("span", { class: "field-label" }, "How much"),
          choice(ctx, { id: "moveAll", label: "How much", presets: [{ value: "amount", label: "An amount" }, { value: "all", label: "All of it" }], value: moveAll ? "all" : "amount", onPick: (x) => { moveAll = x === "all"; drawAll(); } }),
          held !== null ? ui.h("small", { class: "help" }, `${capFirst(name)} holds ${money(held)} today; all it holds in that year moves.`) : null].filter(Boolean));
        // (hidden, and display none too: the kit's own .field rule shows a hidden label in a browser)
        if (lab) { lab.hidden = moveAll; lab.style.display = moveAll ? "none" : ""; }
        if (moveAll && box) box.value = "";
      };
      drawAll();
      fromBox?.addEventListener?.("change", () => { if (moveAll) drawAll(); });
      const at = lab ?? form.querySelector?.(".form-actions");
      if (at?.before) at.before(yearField, allField); else form.append(yearField, allField);
    }
    return form;
  };
  // the line as it will read once saved (a home's net is worked out on the next drawing: said without it here)
  const sayAfter = (rec) => lineWords(rec, { people, money, accounts });
  const chipEls = [];
  const kinds = Object.keys(HAP_CHIPS).filter((k) => (k !== "home" || (!!facts && !items.some((h) => h.kind === "home"))) && (k !== "less" || working.length > 0) && (k !== "move" || !!pair.fromId));
  for (const k of kinds) {
    const b = ui.h("button", { type: "button", class: "chip", "aria-expanded": "false", dataset: { add: k }, onClick: () => {
      if (openKind === k) { closeForm(); return; }
      closeForm(); dropNotice(); openKind = k; b.setAttribute?.("aria-expanded", "true");
      holder.replaceChildren?.(ui.h("h3", {}, HAP_CHIPS[k]), formFor(k));
    } }, HAP_CHIPS[k]);
    chipEls.push(b);
  }
  const row = (h) => {
    const it = fx?.items.find((x) => x.h.id === h.id) ?? null;
    const li = ui.h("li", { dataset: { key: h.id } });
    const notes = it && !it.skipped ? noteWords(it, { strategy: fx.strategy, people, money, retireYear: unknownYet ? null : retireYear, accounts, taxMode }) : [];
    // a move's effect ends with why, where the figure alone would mislead (moveTail: M2, P6); and a way to the brackets where
    // the plan's one simple tax rate leaves a tax out (P1, P2)
    const tail = it && !it.skipped ? moveTail(it, { taxMode }) : "";
    const toBrackets = it && !it.skipped && openSettingsAt && wantsBrackets(it, { taxMode })
      ? ui.h("div", { class: "rec-sub" }, ui.button("Choose tax brackets in Retirement settings ↓", (e) => openSettingsAt("taxMode", e), { class: "btn secondary small" })) : null;
    li.append(...[
      ui.h("div", { class: "rec-title" }, sayOf(h)),
      it?.skipped ? ui.h("div", { class: "rec-sub" }, ui.h("span", { class: "pill warn" }, "not counted"), ` ${it.skipped.words}`)
        : it && !unknownYet ? ui.h("div", { class: "rec-sub" }, `${capFirst(effectSay(it.with, it.without, money))}${tail ? `, ${tail}` : ""}.`) : null,
      notes.length ? ui.h("div", { class: "rec-sub" }, notes.join(" ")) : null,
      toBrackets,
      ui.h("div", { class: "rec-foot" },
        ui.button("Edit", () => {
          dropNotice();
          let close = () => { };
          const draw = (into) => into.append(formFor(h.kind, h, () => close()));
          if (ui.openUnder && li.parentElement) close = ui.openUnder(li, draw); else draw(li);
        }, { class: "btn secondary small" }),
        ui.button("Remove", () => {
          const said = sayOf(h), pend = { text: `Removed: ${said}.`, said, before: before() };
          hapPending = pend;
          if (!ui.undoable) { store.update((p) => { removeHappening(p, h.id); }); return; }
          const undo = ui.undoable(store, (p) => { removeHappening(p, h.id); });
          if (undo) pend.undo = undo;
        }, { class: "btn secondary small" }))].filter(Boolean));
    return li;
  };
  const goalsLine = counted && fx?.goals ? `Counted: ${fx.goals.list.map((g) => `${g.name}, ${money(Math.round(g.amount / 100) * 100)} in ${g.year}`).join("; ")}. ${unknownYet ? "" : `${capFirst(effectSay(fx.goals.with, fx.goals.without, money))}.`}`
    : counted ? "Your goals need nothing more from savings: what you set aside for them covers them." : "";
  const goalsBox = goalsN > 0 ? ui.h("div", {},
    ui.h("h3", {}, "Goals with a date"),
    choice(ctx, { id: "countGoals", label: "Goals with a date", value: rt.countGoals === true ? "in" : "out",
      presets: [{ value: "out", label: "Leave them out" }, { value: "in", label: `Take them from savings when due · ${goalsN} goal${goalsN === 1 ? "" : "s"}` }],
      onPick: (v) => {
        hapPending = { text: v === "in" ? "Saved. Goals with a date now come out of savings when due." : "Saved. Goals with a date are left out again.", before: before(), back: v === "in" ? "Put back: goals with a date are left out, as before." : "Put back: goals with a date come out of savings, as before." };
        saveWithUndo(ctx, hapPending, (p) => { p.retirement = p.retirement ?? {}; if (v === "in") p.retirement.countGoals = true; else delete p.retirement.countGoals; });
      } }),
    goalsLine ? ui.h("p", { class: "muted small" }, goalsLine) : null) : null;
  const skippedN = fx?.items.filter((x) => x.skipped).length ?? 0;
  const body = [
    notice,
    ui.h("p", { class: "muted small" }, items.length ? "The answer above counts these. Each line says what it alone does, in today's dollars." : "A home you will sell, some years of working less, money you expect once: add it here and the answer above counts it. Everything is in today's dollars."),
    ...(items.length ? rest(ctx, { id: "happenings-rest", items, row, noun: "things", one: "thing", keep: (h) => !!fx?.items.find((x) => x.h.id === h.id)?.skipped }) : []),
    kinds.length ? ui.h("div", {}, ui.h("p", { class: "small" }, "Add one:"), ui.h("div", { class: "chips", role: "group", "aria-label": "Add one" }, chipEls)) : null,
    holder,
    goalsBox,
  ];
  const how = fx && (items.length || counted) ? ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, "Things that will happen")),
    ui.h("div", { class: "rec-sub" }, [...fx.items.filter((x) => !x.skipped).map((x) => `${sayOf(x.h)}.`), ...howWords(fx, { money, taxMode })].join(" "))) : null;
  return {
    how, notice,
    part: { id: "happenings", kind: "own", title: "Things that will happen", open: wasOpen, fix: skippedN, set: items.length - skippedN > 0 ? items.length - skippedN : 0,
      says: items.length ? (counted ? "goals" : "") : counted ? "goals counted" : "none yet", holds: ["happenings", "countGoals"], body },
  };
}

/** Retirement settings opened at one of its boxes (a move's "Choose tax brackets in Retirement settings ↓": the box "How tax is
 * worked out", under More settings), scrolled to and focused; the plan does not change until that form is saved. */
function openSettingsAt(root, name, e = null) {
  const s = root?.querySelector?.("details.pj-settings");
  if (!s) return;
  holdTaps(e);
  s.open = true;
  const box = s.querySelector(`[name="${name}"]`), more = box?.closest?.("details.pj-more");
  if (more) more.open = true;
  (box ?? s).scrollIntoView?.({ behavior: "smooth", block: "center" });
  box?.focus?.({ preventScroll: true });
}
/** Retirement settings opened at the spending box, scrolled to and focused (the not-ready hero's "Type what you'll spend ↓"). */
function typeInto(settings) {
  settings.open = true;
  const box = settings.querySelector("input[name=spendingMonthly]") ?? settings.querySelector("input");
  settings.scrollIntoView({ behavior: "smooth", block: "start" });
  box?.focus({ preventScroll: true });
}

// ?type=spending (another retirement page's "Type what you'll spend ›", needs.js): the settings open at the box once per visit,
// not again on each redraw after a save (stress test 2026-11-11, RB2: those pages sent a newcomer here to read the list again)
let typedFor = null;
function openAsked(ctx, settings) {
  if (ctx.route?.query?.type !== "spending" || typedFor === ctx.route) return;
  typedFor = ctx.route;
  afterPaint(() => { if (settings.isConnected) typeInto(settings); });
}

/**
 * The health line as a record of "What goes into this" (2026-11-02): marketplace cover from retirement to 65 after the
 * credit, then Medicare, both worked out on their own pages and added on top of the spending figure, the cliff year when
 * there is one, and the box "My spending figure already includes health cover" (retirement.healthIncluded, saved on change).
 */
function healthRecord(ctx, d) {
  const { ui, fmt, store, plan } = ctx;
  const h = d.health;
  if (!h) return null;
  const around = (n) => fmt.money(Math.round(n / 10) * 10, plan.meta.currency);
  const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
  const span = (from, until, n) => (from === until ? `${from}` : n === 2 ? `${from} and ${until}` : `${from} to ${until}`);
  // years as words: "2053", "2053 and 2054", "2053 to 2056", or a list when they skip
  const yearsOf = (ys) => (ys.length === 1 ? `${ys[0]}` : ys.length === 2 || ys.at(-1) - ys[0] + 1 !== ys.length ? list(ys.map(String)) : `${ys[0]} to ${ys.at(-1)}`);
  // a sentence a part, naming the people and the years (healthSummary; fifth pass, 2026-11-02): "Bo: about $210 to $1,440 a
  // month, 2026 and 2027 (marketplace; with the credit in the years it applies). Ana: Medicare, about $240 a month from 2026.
  // Bo: Medicare from 2028 (about $480 a month for the two of you)." "after the credit" only when every year of a part has
  // one, "with the credit in the years it applies" when some do (creditWords)
  const say = (b, m, surcharge) => healthSummary(b, m, { money: (n) => fmt.money(n, plan.meta.currency), surcharge });
  const words = [];
  if (h.included) {
    const s = h.shown;
    words.push("Not added: you said your spending figure already includes it (Retirement settings, below).");
    if (s) words.push(`Without that, the plan would add about ${around(s.total)} in all, in today's dollars. ${say(s.bridge, s.medicare, false)}`);
  } else {
    const b = h.bridge, m = h.medicare;
    // the total names what it holds; a work premium kept while a partner works is said on its own line, with its own amount
    const jobTotal = h.jobPlan?.total ?? 0;
    if (b || m) words.push(`${say(b, m, true)} About ${around(h.total - jobTotal)} in all for ${list([b ? "the marketplace" : null, m ? "Medicare" : null].filter(Boolean))}, in today's dollars, added to what you spend.`);
    // married filing separately: no marketplace credit (26 U.S.C. 36B(c)(1)(C); seventh pass), said once
    if (b?.separate) words.push("You file separate returns, and a married couple filing separately gets no marketplace tax credit, so the full premium is counted. Only someone living apart from a spouse who abused or abandoned them can still get it (the instructions for IRS Form 8962 say how).");
    // what Medicare holds beyond Part B and the drug plan, and what it leaves out (seventh pass)
    if (m) words.push(`Medicare here is Part B, a drug plan and a supplement (${m.supplementDefault ? `about ${fmt.money(Math.round(m.supplementMonthly), plan.meta.currency)} a month each, the national average for Medigap Plan G; yours on the Medicare page` : m.supplementMonthly > 0 ? `${fmt.money(Math.round(m.supplementMonthly), plan.meta.currency)} a month each, as you entered on the Medicare page` : "none: you entered $0 on the Medicare page"}). Not counted: what you pay at the pharmacy, dental care, glasses, hearing aids and long-term care.`);
    if (b?.underLine?.length) words.push(`In ${yearsOf(b.underLine)} the plan's income is under the poverty line, where the marketplace gives no credit: Medicaid may cover people with that income instead (your state's marketplace site will say).`);
    if (h.paidBy) words.push(h.paidBy.era
      ? `Your expenses list "${h.paidBy.line}": with ${list(h.paidBy.names.map(nameIn))} 65 or over and retired, that counts as ${h.paidBy.names.length > 1 ? (h.paidBy.names.some(isYou) ? "your" : "their") : nameOf(h.paidBy.names[0])} Medicare and any supplement, so it stays in your spending and Medicare is not added again.`
      : `Medicare for ${list(h.paidBy.names.map(nameIn))} is already in your spending (your expenses list "${h.paidBy.line}"), so it is not added again.`);
    if (h.otherLine) words.push(`Your expenses list "${h.otherLine}": nobody here is 65 yet, so it stays in your spending as it is, and your own Medicare is added from 65.`);
    // the Medicare years left to a job's plan, a sentence for each worker's run of years (onJobWords; verify 2026-11-06)
    if (h.onJob) words.push(...onJobWords(h.onJob, list));
    // a husband's or wife's Medicare counted while the other still works, and how to leave it out (spouseWords; seventh pass)
    if (h.spouseOnJob) words.push(...spouseWords(h.spouseOnJob, list));
    if (h.coverLines?.length) words.push(`${list(h.coverLines.map((x) => `"${x.name}"`))} on Expenses ${h.coverLines.length === 1 ? "is" : "are"} left out of retirement spending: coverage from retirement on is worked out here instead.`);
    if (h.jobPlan) words.push(`While ${nameIn(h.jobPlan.worker)} still ${verbFor(h.jobPlan.worker, "works", "work")} (${span(h.jobPlan.fromYear, h.jobPlan.untilYear, h.jobPlan.years)}), the ${around(h.jobPlan.monthly)} a month stays in, for the plan at work: about ${around(h.jobPlan.total)}${b || m ? " more" : ""} over ${h.jobPlan.years === 1 ? "that year" : "those years"}.`);
    if (!words.length) return null;
  }
  // the cliff: which years are over it, by how little, what it costs and that the cost is already in the figure above
  const cliff = !h.included && h.bridge?.cliff ? h.bridge.cliff : null;
  const cliffYears = cliff ? yearsOf(cliff.yearsList) : "";
  // the box "My spending figure already includes health insurance" sits under the spending box in Retirement settings (simple
  // first, 2026-11-13): a box belongs in the form whose figure it qualifies, saved with it, not in the list of what goes in
  return ui.h("li", {},
    ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, "Health insurance")),
    ui.h("div", { class: "rec-sub" }, words[0]),
    // what is left out or kept, and why (a Medicare line, years on a job's plan, a premium), under the figure itself
    words.length > 1 ? ui.h("div", { class: "rec-sub", style: { marginTop: "6px" } }, words.slice(1).join(" ")) : null,
    cliff ? ui.h("div", { class: "rec-sub", style: { marginTop: "6px" } }, `In ${cliffYears} the plan's income is over ${fmt.money(Math.round(cliff.income), plan.meta.currency)} (by ${cliff.years > 1 ? "as little as" : "about"} ${around(cliff.overBy)}), so ${cliff.years > 1 ? "those years get" : "that year gets"} no marketplace credit: about ${around(cliff.lostTotal)}, already in the cost above. Taking ${cliff.years > 1 ? "those years'" : "that year's"} money from Roth or cash could keep the credit (Healthcare before 65 shows how).`) : null,
    // where the box went (the critic of simple first, 2026-11-13: the line said nothing of it once the box left this record)
    h.included ? null : ui.h("div", { class: "rec-sub", style: { marginTop: "6px" } }, "If your spending figure already includes health insurance, check the box for it under Retirement settings, below."),
    ui.row(ui.h("a", { class: "btn secondary", href: "#/retirement/healthcare" }, "Healthcare before 65 ›"), ui.h("a", { class: "btn secondary", href: "#/retirement/medicare" }, "Medicare ›")));
}
/** Is the health line drawn (so its box "My spending figure already includes health insurance" is offered in the settings)? */
const healthShown = (d) => !!d?.health && (d.health.included || !!(d.health.bridge || d.health.medicare || d.health.paidBy || d.health.otherLine || d.health.onJob || d.health.spouseOnJob || d.health.coverLines?.length || d.health.jobPlan));

// a slip of extra digits is refused at the box, in the box's own words (stress test 2026-11-11, R-A10: $99,999,999,999 a month
// was saved and the page said "Runs out in 2055"); far above any household this plan is for
export const SPEND_MONTHLY_CEILING = 100000;
function settingsCard(ctx, d) {
  const { ui, fmt, store, plan } = ctx;
  const rt = plan.retirement ?? {};
  const out = ui.h("div");
  const justSaved = !!pending;
  if (pending) {
    // what the save did to the answer, in the words Contributions and Assumptions use after theirs (review 2026-11-12, P7: only
    // "Retirement settings saved." showed, 4,000 px under the answer); a plain "saved" goes after 4 seconds, one with the answer stays
    let w = "";
    try { w = settingsBefore ? answerChangeWords(settingsBefore, answerOf(plan, { today: fmt.today() }), (n) => fmt.money(n, plan.meta.currency), { still: false }) : ""; } catch { w = ""; }
    // (an object since the usability review of 2026-11-26, j3-10: the save carries the kit's Undo, so its line stays until the
    // person moves on; a plain "Put back" goes after 4 seconds)
    const p = typeof pending === "string" ? { text: pending } : pending;
    const words = w && !p.putBack ? `${p.text} Your retirement answer: ${w}.` : p.text;
    const n = p.undo && !p.putBack ? ui.notice("ok", words, { undo: p.undo, undone: (r) => { pending = { text: ui.undoneWords ? ui.undoneWords(r, "Put back: the retirement settings as before.") : "Put back.", putBack: true }; settingsBefore = null; } }) : ui.notice("ok", words);
    out.append(n);
    if (!w && !p.undo) setTimeout(() => n.remove(), 4000);
    pending = null; settingsBefore = null;
  }
  // the box shows what the plan counts before health cover (figureMonthly; fourth pass, 2026-11-02): a typed figure as it is,
  // or Get started's own less the health insurance among today's bills that the health line replaces
  const spendNow = d.figureMonthly ?? (Number(rt.spendingMonthly) > 0 ? Number(rt.spendingMonthly) : null);
  // the month a person spends now, said first under the box: "$2,550, what you spend today: about $2,550 a month ($30,600 a year)."
  const todayMonthly = d.ready ? monthShown(d.spendingYearly) : 0;
  const amountWords = (n) => Math.round(n).toLocaleString("en-US");
  const monthYear = todayMonthly > 0 && spendNow ? `Now: about ${fmt.money(todayMonthly, plan.meta.currency)} a month (${fmt.money(roundShown(d.spendingYearly), plan.meta.currency)} a year). ` : "";
  const less = d.health?.fromSetup && d.health.removedMonthly > 0 ? ` (today's bills less ${fmt.money(Math.round(d.health.removedMonthly), plan.meta.currency)} a month of health insurance)` : "";
  // each way judged on its own run (review D2), as How much to take out does
  const ways = d.ready ? wayOptions(plan, { today: fmt.today() }, { inputs: d.inputs }) : wayOptionsFor(null, rt.strategy ?? "fixed-real");
  // (the four ways only: a plan on one of How much to take out's two named rules has it listed too)
  const waysLeft = Object.keys(STRATEGIES).length - ways.filter((w) => STRATEGIES[w.value]).length;
  const FIELDS = [
    // the help follows the box under Health cover: before cover (the plan adds it), or cover included (you said so)
    // (usability review 2026-11-26, j3-08: the box stood empty while the answer spoke in years; today's figure shows grey in it, the
    // month said first. Grey as a placeholder, not the kit's `guess`: a blank box saves blank, today's spending, as before)
    { key: "spendingMonthly", label: "Spending in retirement, a month", type: "money", min: 0, max: SPEND_MONTHLY_CEILING, placeholder: !spendNow && todayMonthly > 0 ? amountWords(todayMonthly) : undefined,
      // (blank: one sentence with the figure once, "Blank means what you spend today: about $2,550 a month ($30,600 a year), before
      // health insurance."; critic of uc/c1, P15b: 45 words with the figure twice)
      help: (() => {
        const loan = (d.inputs?.loans ?? []).length ? " A loan payment in this figure still stops when the loan is paid off, whatever you type." : "";
        const hi = rt.healthIncluded === true ? "health insurance included (you said so just below)" : `before health insurance${less}`;
        if (!spendNow && todayMonthly > 0) return `Blank means what you spend today: about ${fmt.money(todayMonthly, plan.meta.currency)} a month (${fmt.money(roundShown(d.spendingYearly), plan.meta.currency)} a year), ${hi}.${loan}`;
        return `${monthYear}Today's dollars, ${hi}; leave blank to use what you spend today.${loan}`;
      })() },
    // the box that says what the figure above holds, right under it and saved with it (it sat in the list of what goes in, saved on
    // a tap; simple first, 2026-11-13). Only where the health line is drawn, as before
    healthShown(d) ? { key: "healthIncluded", label: "My spending figure already includes health insurance", type: "checkbox" } : null,
    { key: "stocksNow", label: "Share in stocks now", type: "percent", min: 0, max: 100, help: "the rest counts as bonds" },
    { key: "stocksRetired", label: "Share in stocks once retired", type: "percent", min: 0, max: 100 },
    { key: "taxMode", label: "How tax is worked out", type: "select", options: [{ value: "flat", label: "A flat rate on pre-tax withdrawals (quick)" }, { value: "brackets", label: "The federal brackets on each year's income" }], help: "the brackets use the filing status from the People page and the rules on the Taxes pages" },
    { key: "taxRate", label: "Flat rate on money taken from pre-tax accounts", type: "percent", min: 0, max: 60, help: "used by the flat setting only" },
    { key: "strategy", label: "How much to take out each year", type: "select", options: ways, help: waysLeft ? `${waysLeft === 1 ? "One way is" : `${waysLeft} ways are`} left out: on your plan ${waysLeft === 1 ? "it" : "they"} would leave some of your income unspent (How much to take out says when)` : "How much to take out compares them on your plan" },
    { key: "withdrawalRate", label: "Starting withdrawal rate", type: "percent", min: 1, max: 15, help: `the share of savings "${DESCRIPTIONS.percent.name}" and "${DESCRIPTIONS.guardrails.name}" start from; 4 is the classic figure` },
  ].filter(Boolean);
  const healthAsked = FIELDS.some((f) => f.key === "healthIncluded");
  const values = { spendingMonthly: spendNow, healthIncluded: rt.healthIncluded === true, stocksNow: rt.stocksNow ?? 0.7, stocksRetired: rt.stocksRetired ?? 0.5, taxMode: rt.taxMode ?? "flat", taxRate: rt.taxRate ?? 0.15, strategy: rt.strategy ?? "fixed-real", withdrawalRate: rt.withdrawalRate ?? 0.04 };
  const form = ui.form(FIELDS, values, (v) => {
    const kept = { stocksNow: v.stocksNow ?? 0.7, stocksRetired: v.stocksRetired ?? 0.5, taxMode: v.taxMode === "brackets" ? "brackets" : "flat", taxRate: v.taxRate ?? 0.15, strategy: v.strategy, withdrawalRate: v.withdrawalRate ?? 0.04 };
    // the settings under "More settings" that this save changes, named (the final review F3: "Retirement settings saved." for an
    // 85% typed under a closed fold): "share in stocks now 70% → 85%"
    const low = (t) => `${t.charAt(0).toLowerCase()}${t.slice(1)}`;
    const named = FIELDS.filter((f) => f.key in kept).filter((f) => (f.type === "percent" ? Math.abs(Number(kept[f.key]) - Number(values[f.key])) > 1e-9 : kept[f.key] !== values[f.key]))
      .map((f) => (f.type === "percent" ? `${low(f.label)} ${Number((Number(values[f.key]) * 100).toFixed(2))}% → ${Number((Number(kept[f.key]) * 100).toFixed(2))}%` : `${low(f.label)}: ${low(f.options?.find((o) => o.value === kept[f.key])?.label ?? String(kept[f.key]))}`));
    const healthNow = healthAsked ? !!v.healthIncluded : null;
    if (healthAsked && healthNow !== values.healthIncluded) named.push(healthNow ? "health insurance is in your spending figure, so none is added" : "health insurance is added on top of your spending");
    // spending as you age (gap design #4): the chips and the age under them are kept here until this Save
    let easeSave = null;
    if (easeRow && !easeRow.hidden) {
      const ageNow = ease > 0 ? ui.readNumber(ageBox.input.value) : null;
      // (an age before retirement starts is refused with the age that would be used: P2)
      const ageNo = ease > 0 && ageBox.input.value.trim() ? easeAgeCheck(ageNow, { startAge, maxAge: ageMax, retires: startAge > ageMin }) : null;
      if (ageNo) return ui.fieldError(ageBox.input, ageNo);
      easeSave = { rate: ease, age: ageNow };
      const said = easeSaveWords({ rate: easeWas, age: ageWas }, easeSave);
      if (said) named.push(said);
    }
    pending = { text: `Retirement settings saved${named.length ? `: ${named.join("; ")}` : ""}.` };
    try { settingsBefore = d.ready && !savingsUnknown(d) ? answerOf(plan, { today: fmt.today() }) : null; } catch { settingsBefore = null; }
    saveWithUndo(ctx, pending, (p) => {
      // a figure typed here, other than the one shown, is the household's own: no longer Get started's (retireAuto), taken as typed
      saveSpendingFigure(p, v.spendingMonthly ?? null, spendNow);
      p.retirement = { ...(p.retirement ?? {}), ...kept };
      if (healthAsked) { if (healthNow) p.retirement.healthIncluded = true; else delete p.retirement.healthIncluded; }
      if (easeSave) {
        if (easeSave.rate > 0) p.retirement.spendingEase = easeSave.rate; else delete p.retirement.spendingEase;
        if (easeSave.rate > 0 && easeSave.age !== null) p.retirement.easeFromAge = easeSave.age; else delete p.retirement.easeFromAge;
      }
    });
  }, { submitLabel: "Save settings" });
  // "Spending as you age" (gap design #4, 2026-11-13): one row of chips under the spending box, "Stays the same" unless the
  // person says otherwise; a tap changes only the chips (nothing is saved until Save settings), and with easing chosen one box
  // more asks the age it starts at. Not offered while the plan takes a share of savings each year: the share sets the spending
  const first = d.people?.[0] ?? null;
  const easeWas = Math.min(Number(rt.spendingEase) > 0 ? Number(rt.spendingEase) : 0, EASE_MAX);
  let ease = easeWas;
  const yearNow = Number(String(fmt.today()).slice(0, 4));
  const ageMin = first ? Math.max(18, yearNow - first.birthYear) : 18, ageMax = first ? Math.max(ageMin, first.endAge - 1) : 110;
  // the first adult's age when the plan's retirement starts (their age now for a household already retired): easing never
  // starts before it (easeOf), so the box takes no earlier age, and one stored earlier by hand shows as this age (P2, F4)
  const retiresAt = first && Number.isFinite(d.inputs?.retireYear) ? d.inputs.retireYear - first.birthYear : first?.retireAge;
  const startAge = first ? Math.min(ageMax, Math.max(ageMin, retiresAt)) : 18;
  const ageWas = easeWas > 0 && Number(rt.easeFromAge) > 0 ? Math.max(startAge, Number(rt.easeFromAge)) : null;
  const ageBox = ui.numberBox({ name: "easeFromAge", value: ageWas ?? "", max: ageMax, whole: true, placeholder: `e.g. ${Math.min(ageMax, startAge + 10)}` });
  const ageField = ui.field(first && (d.people?.length ?? 0) > 1 ? `Start easing when ${nameIn(first.name)} ${verbFor(first.name, "is", "are")}` : "Start easing at age", ageBox.box,
    startAge > ageMin ? `leave blank to start when retirement starts (age ${startAge})` : "leave blank to start now");
  const easeRow = first && d.ready ? ui.h("div", { class: "field", dataset: { ease: "" } }) : null;
  // (replaceChildren writes a null as the text "null": only the parts there are)
  const drawEase = () => easeRow?.replaceChildren?.(...[
    ui.h("span", { class: "field-label" }, "Spending as you age"),
    choice(ctx, { id: "spendingEase", label: "Spending as you age", presets: EASE_CHIPS, value: ease,
      own: { type: "percent", label: "Less each year", min: 0, max: EASE_MAX * 100 }, onPick: (x) => { ease = Math.min(Math.max(0, Number(x) || 0), EASE_MAX); drawEase(); } }),
    ui.h("small", { class: "help" }, ease > 0 ? "in today's dollars: what you spend still rises with prices, a little slower. Health insurance is not eased." : "many people spend a little less each year as they get older; the usual figure is about 1% less"),
    ease > 0 ? ageField : null].filter(Boolean));
  drawEase();
  // (hidden and display both: the kit's .field sets its own display)
  const showEase = (on) => { if (easeRow) { easeRow.hidden = !on; easeRow.style.display = on ? "" : "none"; } };
  showEase(SPEND_RULES.includes(values.strategy));
  // simple first, detail on request (owner, 2026-11-12; review P7: "Change ›" on the spending row landed in seven boxes of
  // finance words with Save 950 px under the one the person came for): the spending box and Save, and the six technical
  // settings in a fold of their own that says when one of them is not the usual figure. Opening it changes nothing; the boxes
  // stay in the form, so Save saves them as before
  const USUAL = { stocksNow: 0.7, stocksRetired: 0.5, taxMode: "flat", taxRate: 0.15, strategy: "fixed-real", withdrawalRate: 0.04 };
  const changedN = Object.keys(USUAL).filter((k) => (typeof USUAL[k] === "number" ? Math.abs(Number(values[k]) - USUAL[k]) > 1e-9 : values[k] !== USUAL[k])).length;
  // (a form without querySelector is a test's stand-in: the boxes then stay where the form put them)
  const actions = typeof form.querySelector === "function" ? form.querySelector(".form-actions") : null;
  if (actions?.before) {
    const labs = Object.keys(USUAL).map((k) => form.querySelector(`[name="${k}"]`)?.closest?.("label")).filter(Boolean);
    // a row of the helper's (core/ui/more.js, kind "item": a row inside the settings part), like every other fold (usability
    // review 2026-11-26: it was written by hand); its line is the helper's status, kept up to date below as boxes are typed in
    const more = part(ctx, { id: "more-settings", kind: "item", title: "More settings (stocks, tax, how much to take out)", says: changedN ? `${changedN} changed` : "as usual", holds: Object.keys(USUAL), body: labs });
    more.classList?.add("pj-more");
    const status = more.querySelector(".fold-status") ?? { textContent: "" };
    actions.before(more);
    if (easeRow) { more.before?.(easeRow); form.addEventListener?.("change", () => { const w = form.querySelector('[name="strategy"]')?.value; if (w) showEase(SPEND_RULES.includes(w)); }); }
    // the line says when a box under it holds a figure typed or picked since the page was drawn, which Save keeps: "1 to save"
    // (owner's rule 4; the final review F3: it still said "as usual" over an 85 typed in "Share in stocks now", and Save saved it)
    const boxOf = (k) => form.querySelector(`[name="${k}"]`);
    const drawn = Object.fromEntries(Object.keys(USUAL).map((k) => [k, String(boxOf(k)?.value ?? "")]));
    const same = (a, b) => a === b || (a !== "" && b !== "" && Number(a) === Number(b));
    const say = () => {
      const typed = Object.keys(USUAL).filter((k) => boxOf(k) && !same(String(boxOf(k).value ?? ""), drawn[k])).length;
      status.textContent = typed ? `${typed} to save` : changedN ? `${changedN} changed` : "as usual";
    };
    say();
    form.addEventListener?.("input", say);
    form.addEventListener?.("change", say);
    // a box in the closed fold that the browser will not take (a figure outside its range): the fold opens so its message can show
    form.addEventListener?.("invalid", () => { more.open = true; }, true);
  }
  else if (easeRow) form.append(easeRow);
  // folded like every technical section, also on a first open (stress test 2026-11-11, R-A5, x-5: seven boxes in finance words opened
  // under "add these first"); the hero's "Type what you'll spend" opens it at the box when that is what is missing
  const noFigure = !spendNow && (d.spendingSource === "none" || (d.missing ?? []).some((m) => /spend in retirement/.test(String(m))));
  // open after its own Save, so its green line is seen (a review of the stress-test fixes: saved from the hero's "Type what you'll
  // spend", the note sat inside the shut section); the shell keeping the place after a save is wave 1's
  // a part of its own at the foot of the page (core/ui/more.js; its title is pinned: the guide's spending step names it). Its line
  // says the spending figure, "as you spend today" or "not set yet" (at most 20 characters: "spending = today's expenses" did
  // not fit beside the title at 320 px)
  const details = part(ctx, { id: "settings", kind: "own", title: "Retirement settings", card: true, open: justSaved, missing: noFigure,
    says: spendNow ? `${fmt.money(spendNow, plan.meta.currency)} a month` : noFigure ? "" : "as you spend today", holds: [...FIELDS.map((f) => f.key), "spendingEase", "easeFromAge"],
    body: [ui.h("p", { class: "muted small" }, "Shared by every retirement page. Ages and how long the plan runs come from the People page; growth and inflation from Assumptions."), out, form] });
  // (the class other code and tests find it by: "Change ›" on the spending row, ?type=spending)
  if (typeof details.className === "string") details.className += " pj-settings";
  return details;
}

const nowMs = () => (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now());
/**
 * Let taps on the page go for a moment: called by a tap that scrolls the page under the finger (B4). A second second, and as long as
 * the page is still gliding plus a little: a thumb's second tap of a double tap comes 100 to 700 ms after the first.
 */
let heldAt = null;
const nearHeld = (e) => !heldAt || !Number.isFinite(e?.clientX) || Math.hypot(e.clientX - heldAt.x, e.clientY - heldAt.y) < 48;
function holdTaps(e = null) {
  const t0 = nowMs();
  heldAt = Number.isFinite(e?.clientX) && (e.clientX || e.clientY) ? { x: e.clientX, y: e.clientY } : null;
  tapsHeldUntil = t0 + TAP_HOLD_MS;
  if (typeof addEventListener !== "function") return;
  const glide = () => { const t = nowMs(); if (t - t0 > 2000) { removeEventListener("scroll", glide); return; } tapsHeldUntil = Math.max(tapsHeldUntil, t + TAP_HOLD_AFTER_SCROLL_MS); };
  addEventListener("scroll", glide, { passive: true });
  setTimeout(() => removeEventListener("scroll", glide), 2100);
}
/**
 * The headline's turn in its own words, bold: "Before your change: It lasts in most cases, not all. Now: The money lasts."
 * (`lead` is "Before your change" in the hero's line, "Before" in a notice that has just said what was saved; P6). While the new
 * headline is being checked the words "being checked against bad years" hold its place and `onHead` fills it.
 */
function headTurnNode(ui, { was, now, onHead, lead }) {
  if (now) return ui.h("strong", {}, `${lead}: ${was}. Now: ${now}.`);
  // (in words while it is checked, never "Now: ." with a grey bar: round 2 of uc/c1, N1)
  const slotEl = ui.h("span", { style: { color: "var(--muted)" } }, "being checked against bad years");
  onHead.push((h) => {
    // the paragraph keeps the height it was drawn with: the words take the bar's place (nothing below moves)
    const host = slotEl.parentNode?.parentNode;
    const ht = host?.getBoundingClientRect?.().height ?? 0;
    if (host && ht) host.style.minHeight = `${ht}px`;
    slotEl.style.color = "";
    slotEl.replaceChildren(h);
  });
  return ui.h("strong", {}, `${lead}: ${was}. Now: `, slotEl, ".");
}

/**
 * The "Before your change" sentence (D-A6; review 2026-11-12, F5, B6), as nodes for a paragraph or a notice: the headline's own
 * words first when they turned ("Before your change: It lasts in most cases, not all. Now: The money lasts."; while the new one
 * is being checked a grey bar holds its place and `onHead` fills it), then the answer in its own unit, said as what it is, the
 * average-market answer ("If markets do as well as average, before your change: runs out at 70. Now: runs out at 74."), then
 * what the person changed, then the tax note (D-C3).
 */
function changeNodes(ui, { before, nowAnswer, nowHead, headTurned, bothLeft, moved, taxMoved, money, onHead, strongFirst = true, split = false }) {
  const out = [];
  if (headTurned) out.push(headTurnNode(ui, { was: before.head, now: nowHead, onHead, lead: "Before your change" }), " ");
  // split: { first (a node: the headline's turn, or the answer before and now), you ("You changed ..." or null), rest (the
  // longer sentences: the answer under a headline that turned, the tax note) } for the hero's two lines and the card (P12)
  if (split) {
    const avg = before.unknown ? `If markets do as well as average: ${answerWords(nowAnswer, money, { left: true })}.`
      : `If markets do as well as average, before your change: ${answerWords(before.answer, money, { left: bothLeft })}. Now: ${answerWords(nowAnswer, money, { left: bothLeft })}.`;
    return {
      first: headTurned ? out[0] : ui.h("strong", {}, avg),
      you: moved.length ? `You changed ${moved.slice(0, 2).join(" and ")}.` : null,
      rest: [...(headTurned ? [avg] : []),
        ...(taxMoved ? ["You changed when the tax is paid on money at work. This answer does not count the tax that paying later saves you each year, so paying now looks better here than it is."] : [])],
    };
  }
  // the page said "We don't know yet" before (nothing saved for retirement was on file): no answer is put in its mouth (M7)
  const avg = before.unknown ? `If markets do as well as average: ${answerWords(nowAnswer, money, { left: true })}.`
    : `If markets do as well as average, before your change: ${answerWords(before.answer, money, { left: bothLeft })}. Now: ${answerWords(nowAnswer, money, { left: bothLeft })}.`;
  out.push(headTurned || !strongFirst ? avg : ui.h("strong", {}, avg));
  if (moved.length) out.push(` You changed ${moved.slice(0, 2).join(" and ")}.`);
  if (taxMoved) out.push(" You changed when the tax is paid on money at work. This answer does not count the tax that paying later saves you each year, so paying now looks better here than it is.");
  return out;
}

/**
 * "What this rests on" (owner's request 2026-11-11, spec part A, levers.js): the numbers the answer rests on, whose each one is,
 * and what one sensible change to each would do, in the answer's own unit. A fold under every answer (it was open under a short
 * or tight one until simple first, 2026-11-13), opened by the hero's filled button. The rows are drawn as grey records of a fixed height first and filled in after the first paint a slice at a
 * time (careful.js whenWorked, levers.js leverSteps), so nothing above them moves; the five that matter most show, the rest fold.
 */
function leversCard(ctx, d, list, { unknownYet, money, notice = null, leftJust = false, keptJust = false, changed = {}, heroLine = null, also = [], openSpending = null }) {
  const { ui, fmt, plan } = ctx;
  const today = fmt.today();
  // a fold under every answer (simple first, owner 2026-11-12 and 2026-11-13: the hero's line says what it rests on, the filled
  // button opens the card). Under an answer that is short or tight (or not known yet) the rows are worked out at once, so they are
  // ready when it opens, as when the card was open there; under one on track, when it is first opened
  const lazy = !unknownYet && d.verdict === "on track";
  const intro = ui.h("p", { class: "muted small" }, unknownYet
    ? "Nothing saved for retirement is on file, so the plan cannot say yet. These are the things it does not count:"
    // (usability review 2026-11-26, j4-03: "whose each one is" was not English; "(today's dollars)" stood on every line)
    : "The numbers behind this answer, and what changing one would do. \"Usual figure\" means we filled it in; you can make it yours. All figures are in today's dollars.");
  // a grey record as tall as a filled one, for each row that will show (at most five)
  const bar = (w, h = "0.8em") => ui.h("span", { "aria-hidden": "true", style: { display: "block", width: w, maxWidth: "100%", height: h, borderRadius: "4px", background: "var(--line-2)", margin: "6px 0" } });
  // three rows (simple first, owner 2026-11-12), but never a number that is not counted yet (a match missed, the money left over:
  // a hint worth money is never folded) or one the person just changed
  const must = (r) => r.tag === "missing" || !!changed[r.key] || (leftJust && r.key === "leftover");
  const n = Math.min(list.rows.filter((r) => !r.foldOnly).length, Math.max(SHOWN_ROWS, list.rows.filter((r) => !r.foldOnly && must(r)).length));
  const rowsEl = ui.h("ul", { class: "records lv-rows", "aria-busy": "true" }, Array.from({ length: n }, () => ui.h("li", { style: { minHeight: "128px" } }, bar("60%", "1em"), bar("45%"), bar("85%"), bar("70%"), bar("40%", "2.2em"))));
  const busy = busyWords(ui, "Working out what each number does to the answer.");
  const tail = ui.h("div");
  // the longer part of "Before your change" (the hero says the first sentence and what was changed)
  const alsoLine = also.length ? ui.h("p", { class: "small lv-also" }, also.join(" ")) : null;
  const body = [intro, notice, alsoLine, busy, rowsEl, tail].filter(Boolean);
  // its line names a number it holds that is not counted yet (the final review F4: the family's left-over, "If it's invested: lasts
  // to the end, with about $4,455,000 more left", sat under "12 numbers"). A part of the helper's (core/ui/more.js, kind "how",
  // its title pinned in the check's list), so it behaves like every other fold (usability review 2026-11-26): the Settings tick
  // "Show how answers are worked out" opens it, a person's own tap is kept on this phone, its line is the helper's status
  const notCounted = list.rows.filter((r) => r.tag === "missing").length;
  // its line holds what the hero's "This answer rests on 9 numbers ..." said (usability review 2026-11-26, j3-04): our guesses and
  // what is not counted, both when they fit the 20 characters a line may hold ("2 guesses, 2 missing"), else what is not counted
  const card = part(ctx, { id: "levers", kind: "how", title: "What this answer rests on", card: true, says: restsStatus(list), body });
  card.classList?.add("lv");
  // the heading the hero's button and ?check=1 bring the focus to
  const head = card.querySelector?.(".fold-title") ?? null;
  head?.setAttribute?.("id", "lv-head"); head?.setAttribute?.("tabindex", "-1");
  card.append(ui.h("style", {}, ".lv .rec-head { flex-wrap: wrap; justify-content: flex-start; gap: 4px 8px; } .lv .rec-head .pill { margin-left: 0; } .lv .lv-eff { margin: 6px 0 0; } .lv .lv-eff p { margin: 2px 0; } .lv .rec-foot { justify-content: flex-start; } .lv-before { margin: 4px 0 8px; } .lv .lv-ans { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--line); } .lv .lv-ans .chips { flex-wrap: wrap; margin: 8px 0 12px; } .lv .lv-try-line { margin: 0 0 4px; } .lv .lv-try .rec-foot { margin-top: 8px; }"));
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    whenWorked(ctx, rowsEl, { key: keyOf(["levers", today, d.inputs, valuesOf(list), list.rows.map((r) => [r.key, r.tag, r.value])]), steps: () => leverSteps(ctx.store.get(), { today, spare: spareOf(ctx, ctx.store.get(), today), money, d }) }, (r) => fill(r));
  };
  // "Try a change" (gap design #19): one figure tried at a time, on one row; it lives here, in the card as drawn, and nowhere
  // else. Trying another row drops it; so does "Back to my plan", a redraw of the page, another page, Back
  let trial = null;
  const dropTrial = ({ focus = false } = {}) => {
    if (!trial) return;
    const t = trial;
    trial = null;
    t.panel.remove();
    t.eff?.removeAttribute("hidden");
    t.btn.setAttribute("aria-expanded", "false");
    if (focus) t.btn.focus?.({ preventScroll: true });
  };
  function openTrial(x, li, btn) {
    if (trial?.key === x.key) { trial.panel.querySelector?.("button")?.focus?.({ preventScroll: true }); return; }
    dropTrial();
    // the answer as it is, worked out when the row is opened; each chip tap is one more projection (never per keystroke: there
    // is no box)
    const base = (() => { try { return answerOf(plan, { today }); } catch { return null; } })();
    let picked = null, keeping = false;
    const chips = ui.h("div", {});
    const line = ui.h("p", { class: "lv-try-line", role: "status" });
    const note = ui.h("p", { class: "muted small", style: { margin: "0" } });
    const foot = ui.h("div", { class: "rec-foot" });
    const backBtn = ui.h("button", { type: "button", class: "btn secondary small", onClick: () => dropTrial({ focus: true }) }, "Back to my plan");
    const keep = () => {
      const t = picked;
      // once: the second tap of a double tap lands before the shell has drawn the page again, and a second save of the same
      // figure changes nothing, so it would leave a green line with no Undo for the first (review 2026-11-14, F1)
      if (!t || keeping) return;
      keeping = true;
      for (const b of panel.querySelectorAll?.("button") ?? []) b.disabled = true;
      const pend = { text: `Saved: ${t.kept}.`, before: base, was: `${x.name} (${x.short})` };
      trial = null;
      // one store.update; the shell draws the page again with the green line in this card, which stays open (R7, R17)
      tryPending = pend;
      if (ui.undoable) pend.undo = ui.undoable(ctx.store, (draft) => t.write(draft));
      else ctx.store.update((draft) => t.write(draft));
    };
    const draw = () => {
      chips.replaceChildren(choice(ctx, { id: `try-${x.key}`, label: x.tryAsk, presets: x.tries.map((t) => ({ value: t.id, label: t.label })), value: picked?.id,
        onPick: (id) => {
          picked = x.tries.find((t) => t.id === id) ?? null;
          draw();
          chips.querySelector?.('[aria-pressed="true"]')?.focus?.({ preventScroll: true });
        } }));
      if (!picked) {
        line.replaceChildren("Tap one to see what it would do to the answer. Nothing is saved unless you keep it.");
        line.className = "lv-try-line muted small";
        note.replaceChildren();
        foot.replaceChildren(backBtn);
        return;
      }
      // what "Keep this" would give: the store's own copy of that save, the guesses that follow the change included
      let out = null;
      try { out = trialAnswer(plan, today, picked, typeof ctx.store.preview === "function" ? (fn) => ctx.store.preview(fn) : null); } catch { out = null; }
      line.className = "lv-try-line";
      line.replaceChildren(ui.h("strong", {}, trialWords(picked, out, base, money)));
      note.replaceChildren(TRY_NOTE);
      foot.replaceChildren(...(out ? [ui.h("button", { type: "button", class: "btn secondary small", onClick: keep }, "Keep this")] : []), backBtn);
    };
    // (no title of its own: the row's title is right above and the chips say what they are; the group is named for a screen
    // reader by choice()'s label)
    const panel = ui.h("div", { class: "lv-ans lv-try", "data-try": x.key }, chips, line, note, foot);
    draw();
    // the row's own "At 4%: ..." lines step aside while its figures are tried (the line under the chips says the same, against
    // the answer as it is); they are back with "Back to my plan"
    const eff = li.querySelector?.(".lv-eff") ?? null;
    eff?.setAttribute("hidden", "");
    trial = { key: x.key, panel, btn, eff };
    li.append(panel);
    btn.setAttribute("aria-expanded", "true");
    chips.querySelector?.("button")?.focus?.({ preventScroll: true });
    panel.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
  }
  function fill(r) {
    trial = null;
    rowsEl.removeAttribute("aria-busy");
    busy.remove();
    if (!r?.ready) { rowsEl.replaceChildren(ui.h("li", {}, ui.h("div", { class: "rec-sub" }, "What each number does could not be worked out just now."))); return; }
    // the left-over just answered stays right under its notice (first), whatever its place in the order; so does a number the
    // person just changed elsewhere, with what it was and what it is now, even one that now moves the answer by less than a
    // year (review 2026-11-12, F3)
    const every = [...r.shown, ...r.folded, ...r.hidden];
    const first = [...(leftJust ? every.filter((x) => x.key === "leftover") : []), ...every.filter((x) => changed[x.key] && !(leftJust && x.key === "leftover"))];
    const rest = r.shown.filter((x) => !first.includes(x));
    const order = [...first, ...rest];
    const lastMust = order.reduce((k, x, i) => (must(x) ? i : k), -1);
    const shown = order.slice(0, Math.max(SHOWN_ROWS, lastMust + 1));
    const folded = [...rest.filter((x) => !shown.includes(x)), ...r.folded.filter((x) => !first.includes(x))];
    const hidden = r.hidden.filter((x) => !first.includes(x));
    rowsEl.replaceChildren(...shown.map((x) => record(x)));
    tail.replaceChildren();
    // the fold's line says how many of its numbers are the person's own, in the words of the line under the answer (owner's rule
    // 4; the final review F4: "6 more numbers" held "How fast investments grow, Yours, stocks 6%" and "How fast prices rise,
    // Yours, 3.5%" without a word)
    const yoursIn = folded.filter((x) => x.tag === "yours").length;
    // (a row inside the card, drawn by the helper: kind "item", the same words)
    if (folded.length) tail.append(part(ctx, { id: "levers-more", kind: "item", title: `${folded.length} more number${folded.length === 1 ? "" : "s"}${yoursIn ? `, ${yoursIn} you gave us` : ""}`, body: ui.h("ul", { class: "records" }, folded.map((x) => record(x))) }));
    // the rest are named, so the count in the answer adds up: each moves it by less than a year (D-A2's hidden rows)
    if (hidden.length) tail.append(ui.h("p", { class: "muted small" }, `Also counted (the change we tried on each moves the answer by less than a year): ${listWords(hidden.map((x) => `${x.name} (${x.short})`))}.`));
  }
  function record(x) {
    const li = ui.h("li", { "data-lever": x.key });
    // the money left over is answered here, in place (spec L4): the button opens the question under the row
    let panel = null;
    // "Answer" only opens (a second tap of a double tap finds the question open, B11); its Cancel closes it
    const close = (btn) => { if (!panel) return; panel.remove(); panel = null; btn.setAttribute("aria-expanded", "false"); btn.focus?.(); };
    const toggle = (btn) => {
      if (panel) { panel.querySelector?.("button")?.focus?.({ preventScroll: true }); return; }
      panel = leftoverPanel(ctx, x, money, () => close(btn), { unknown: unknownYet });
      li.append(panel);
      btn.setAttribute("aria-expanded", "true");
      panel.querySelector?.("button")?.focus?.({ preventScroll: true });
      panel.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    };
    // the left-over row's first question says what it asks (ut/t4, j3-08: a bare "Answer"); levers.js keeps its own word
    const acts = (x.acts ?? []).map((a) => (a.answer
      ? ui.h("button", { type: "button", class: "btn secondary small", "aria-expanded": "false", onClick: (e) => toggle(e.currentTarget) }, x.key === "leftover" && a.label === "Answer" ? "Say where it goes" : a.label)
      : a.keep
      ? ui.h("button", { type: "button", class: "btn secondary small", onClick: () => keepLeftover(ctx, x, money) }, a.label)
      : a.lower !== undefined
      ? ui.h("button", { type: "button", class: "btn secondary small", onClick: () => lowerNow(ctx, x, a.lower, money) }, a.label)
      // a box further down this same page: opened, scrolled to and focused in place. Never a link to this page's own address
      // (N4: the page was drawn again from the top and then moved, so the second tap of a double tap followed whatever link
      // passed under the thumb), and taps are let go while it glides
      : a.open === "spending"
      ? ui.h("button", { type: "button", class: "btn secondary small", onClick: (e) => { holdTaps(e); openSpending?.(); } }, a.label)
      : a.open === "settings"
      ? ui.h("button", { type: "button", class: "btn secondary small", onClick: (e) => { const s = document.querySelector("details.pj-settings"); if (s) { holdTaps(e); s.open = true; const m = s.querySelector("details.pj-more"); if (m) m.open = true; s.scrollIntoView({ behavior: "smooth", block: "start" }); s.querySelector("input[name=stocksRetired]")?.focus({ preventScroll: true }); } } }, a.label)
      : ui.h("a", { class: "btn secondary small", href: a.href }, a.label)));
    // "Try a change" (gap design #19): the row's chips, in place; nothing is saved until "Keep this". Not on spending whose
    // smaller figure comes out worse (the row shows no effect then either), nor before there is an answer to set it against
    if (x.tries?.length && !x.worse && !unknownYet) acts.push(ui.h("button", { type: "button", class: "btn secondary small", "aria-expanded": "false", "data-try-open": x.key, onClick: (e) => openTrial(x, li, e.currentTarget) }, "Try a change"));
    // (the DOM's own append writes a null as the text "null": only the parts there are)
    li.append(...[
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, x.label), ui.h("span", { class: "pill" }, TAGS[x.tag])),
      ui.h("div", { class: "rec-sub" }, x.value),
      changed[x.key] ? ui.h("p", { class: "small", style: { margin: "4px 0 0" } }, ui.h("strong", {}, "You just changed this: "), changed[x.key], ".") : null,
      // (the intro says "in today's dollars" once: j4-03)
      x.effects?.length ? ui.h("div", { class: "lv-eff small" }, x.effects.map((t) => ui.h("p", {}, String(t).replace(/ \(today's dollars\)/g, "").replace("As it is, counted as spent:", "Right now we count it as spent:")))) : null,
      // Social Security at 70 with less left at the end: the two yardsticks named (ut/t4, j3-09: When to start Social Security
      // counts the checks over your lives, this row the savings left at the end)
      /^ss:/.test(x.key) && (x.effects ?? []).some((t) => /^Claimed at 70:/.test(t) && t.includes(" less left at ")) ? ui.h("p", { class: "muted small", style: { margin: "4px 0 0" }, dataset: { yardsticks: "" } }, SS_YARDSTICKS) : null,
      x.note ? ui.h("p", { class: "muted small", style: { margin: "4px 0 0" } }, x.note) : null,
      acts.length ? ui.h("div", { class: "rec-foot" }, ...acts) : null].filter(Boolean));
    return li;
  }
  if (lazy) card.addEventListener?.("toggle", () => { if (card.open) start(); });
  // drawn open (the Settings tick, or the person opened it last time on this phone): its rows are worked out now
  if (!lazy || card.open || card.hasAttribute?.("open")) start();
  // opened on this arrival (its row, or the hero's filled button, which the shell's place memory does not see as a tap on the
  // row), it stays open when a save on this page draws the page again: after a save no other part opens or shuts (R17)
  card.addEventListener?.("toggle", () => { lvOpenFor = card.open ? ctx.route ?? null : null; });
  if (lvOpenFor && lvOpenFor === ctx.route && !card.open) { card.open = true; start(); }
  // after an answer saved on the card: the card stays open and its notice is brought into view (a fold on track included); back
  // from a change made elsewhere, the same, unless the hero's own "Before your change" line is on the screen (F3)
  if (notice) {
    card.open = true; start();
    notice.setAttribute("tabindex", "-1");
    afterPaint(() => {
      if (!notice.isConnected || (!leftJust && !keptJust && heroLine && onScreen(heroLine))) return;
      notice.scrollIntoView?.({ block: "center" }); notice.focus?.({ preventScroll: true });
    });
  }
  card.__start = start;
  card.__head = head;
  return card;
}
const SHOWN_ROWS = 3;
/**
 * The line of "What this answer rests on" (usability review 2026-11-26, j3-04): what is not counted ("2 not counted", the word the
 * card's own tags use: "2 missing" beside rows marked "Not counted" was two words for one thing, critic of uc/c1 G2, P15c), else
 * our guesses ("2 we guessed", "our guess"), or how many numbers it holds ("6 numbers"). One count, so it stays one short line
 * beside the title (R25: "2 guesses, 2 not counted" is longer than 20 characters and wrapped the title at 390 px).
 */
export function restsStatus(list) {
  const rows = list?.rows ?? [];
  const missing = rows.filter((r) => r.tag === "missing").length, guess = rows.filter((r) => r.tag === "guess").length;
  if (missing) return `${missing} not counted`;
  if (guess) return guess === 1 ? "our guess" : `${guess} we guessed`;
  return `${rows.length} numbers`;
}
// under a figure tried on the card: what the line assumes, and what waits for "Keep this" (the simulated markets are not run
// for a trial)
const TRY_NOTE = "This assumes markets do about average. The answer at the top, and the chance of getting through bad years, are worked out again once you keep this.";
// the route the card was last left open on (see leversCard): a redraw of the same arrival keeps it open
let lvOpenFor = null;
/** On the screen now (under the top bar): a line the person can read without scrolling. */
function onScreen(el) {
  const r = el.getBoundingClientRect?.();
  if (!r || !(r.height > 0)) return false;
  const top = document.getElementById?.("topbar")?.getBoundingClientRect?.().bottom ?? 0;
  return r.top >= top && r.bottom <= (globalThis.innerHeight ?? 0);
}

/**
 * "What happens to the money left over each month?" answered in place (spec L4, decisions D-B1 to D-B7): invested for later (a
 * monthly row into a brokerage account: one on file, or a new $0 "Investments for later"), it stays in the bank (a row into a
 * savings account, grown at the cash rate), or it gets spent / not sure (the answer only). The amount starts at the left-over
 * rounded down to $10 and is the person's to change; the emergency fund's gap is said first when there is one (D-B4).
 */
function leftoverPanel(ctx, x, money, close, { unknown = false } = {}) {
  const { ui, fmt, plan } = ctx;
  const today = fmt.today();
  const ans = leftoverAnswer(plan);
  let choice = ans?.answer ?? null;
  let gap = 0;
  try { gap = Number(ctx.computeOf?.("balance/liquidity", { today })?.gap) || 0; } catch { gap = 0; }
  const panel = ui.h("div", { class: "lv-ans" });
  const CHOICES = [["invest", "Invested for later"], ["bank", "It stays in the bank"], ["spend", "It gets spent / not sure"]];
  const save = (v) => {
    const fail = (t) => { panel.querySelector(".notice.error")?.remove(); panel.querySelector("form")?.prepend(ui.notice("error", t)); return false; };
    const before = (() => { try { return answerOf(plan, { today }); } catch { return null; } })();
    const total = Math.round(x.total * 100) / 100;
    if (choice === "spend") {
      leftPending = { text: "Saved: the money left over each month is counted as spent, as before.", before, unknown };
      saveWithUndo(ctx, leftPending, (draft) => applyLeftover(draft, { answer: "spend", monthly: total, today, personId: x.leadId }));
      return;
    }
    const amount = Number(v.amount);
    if (!(amount > 0)) return fail("Type how much goes there each month, like 500.");
    if (amount > total + 0.5) return fail(`That is more than is left over each month (${money(total)}). Type ${money(Math.floor(total))} or less.`);
    const fresh = choice === "bank" ? { name: "Savings for later", type: "savings" } : { name: "Investments for later", type: "brokerage" };
    const acct = v.accountId && v.accountId !== "new" ? (plan.accounts ?? []).find((a) => a.id === v.accountId) : null;
    // (in the bank it is not saving out of pay: the month's left-over stays as it is, and the money is counted for later; M3)
    leftPending = { text: choice === "bank" ? `Saved: ${fmt.money(amount, plan.meta.currency)} a month stays in ${acct?.name ?? fresh.name}${acct ? "" : " (a new account at $0, on Net worth)"}, counted for later.`
      : `Saved: ${fmt.money(amount, plan.meta.currency)} a month into ${acct?.name ?? fresh.name}${acct ? "" : " (a new account at $0, on Net worth)"}.`, before, unknown };
    saveWithUndo(ctx, leftPending, (draft) => applyLeftover(draft, { answer: choice, monthly: total, amount, accountId: acct?.id ?? null, newAccount: acct ? null : { id: ui.uid(), ...fresh }, personId: x.leadId, today }));
  };
  const draw = () => {
    const kids = [
      ui.h("p", { style: { margin: "0" } }, ui.h("strong", {}, `What happens to the ${money(x.total)} left over each month?`)),
      ui.h("div", { class: "chips", role: "group", "aria-label": "What happens to it" }, CHOICES.map(([k, label]) =>
        ui.h("button", { type: "button", class: `chip${choice === k ? " on" : ""}`, "aria-pressed": choice === k ? "true" : "false", onClick: () => { choice = k; draw(); panel.querySelector?.(`[data-choice="${k}"]`)?.focus?.({ preventScroll: true }); }, "data-choice": k }, label))),
    ];
    if (choice === "invest" || choice === "bank") {
      const accts = leftoverAccounts(plan, choice);
      const fresh = choice === "bank" ? "Savings for later" : "Investments for later";
      const was = ans?.row && ans.answer === choice ? ans.row : null;
      if (choice === "invest" && gap > 0.5) kids.push(ui.h("p", { class: "small" }, `Your emergency fund is ${money(gap)} short. Many people fill that first; count only what goes into investments.`));
      kids.push(ui.form([
        { key: "accountId", label: "Into which account", type: "select", options: [...accts.map((a) => ({ value: a.id, label: a.name })), { value: "new", label: `A new account: ${fresh}` }] },
        { key: "amount", label: "How much a month", type: "money", min: 0, required: true, help: `Left over each month: ${money(x.total)}. Count only what really goes there.` },
      // (the amount starts at what was said before, never above what is left over now: B3)
      ], { accountId: was && accts.some((a) => a.id === was.accountId) ? was.accountId : accts[0]?.id ?? "new", amount: was && Number(was.amount) <= x.total + 0.5 ? Math.round(Number(was.amount) * 100) / 100 : x.amount }, save, { submitLabel: "Save my answer", onCancel: close }));
    } else if (choice === "spend") {
      kids.push(ui.h("p", { class: "muted small" }, "The plan keeps counting it as spent: nothing goes into savings for later."));
      kids.push(ui.form([], {}, save, { submitLabel: "Save my answer", onCancel: close }));
    } else kids.push(ui.row(ui.button("Cancel", close, { class: "secondary" })));
    panel.replaceChildren(...kids);
  };
  draw();
  return panel;
}
/**
 * "Still right": the answer asked again is kept as it is, dated today, for the left-over as it is now (D-B6). Never an amount
 * above what is left over now (B3: the row then offers "Lower it" instead, and this does nothing).
 */
function keepLeftover(ctx, x, money) {
  const { fmt, plan } = ctx;
  if ((x.rowMonthly ?? 0) > x.total + 0.5) return;
  const before = (() => { try { return answerOf(plan, { today: fmt.today() }); } catch { return null; } })();
  leftPending = { text: `Saved: still right. We will ask again in a year, or when the ${money(x.total)} left over changes by a lot.`, before };
  saveWithUndo(ctx, leftPending, (draft) => { if (draft.retirement?.leftover) { draft.retirement.leftover.on = fmt.today(); draft.retirement.leftover.monthly = Math.round(x.total * 100) / 100; } });
}
/** "Lower it to $1,120" / "Stop counting it": the answered row brought down to what is left over now, or taken out (B3, B7). */
function lowerNow(ctx, x, to, money) {
  const { fmt, plan } = ctx;
  const before = (() => { try { return answerOf(plan, { today: fmt.today() }); } catch { return null; } })();
  leftPending = { text: to > 0 ? `Saved: ${money(to)} a month is counted now (it was ${money(x.rowMonthly ?? 0)}).` : `Saved: the ${money(x.rowMonthly ?? 0)} a month is no longer counted.`, before };
  saveWithUndo(ctx, leftPending, (draft) => lowerLeftover(draft, to, { today: fmt.today(), total: x.total }));
}
const listWords = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
/** One save that moves the answer, made so one tap takes it back (usability review 2026-11-26, j3-10): through ui.undoable when the
 * kit has it (Goal seek's "Use age N" does the same), its Undo kept on `pend` for the green line the next drawing shows. */
function saveWithUndo(ctx, pend, write) {
  if (typeof ctx.ui.undoable === "function") { const u = ctx.ui.undoable(ctx.store, write); if (u) pend.undo = u; }
  else ctx.store.update(write);
}

/** The card opened (a fold under an answer on track), brought to the top of the screen and its heading focused. */
function openLevers(card, { smooth = false } = {}) {
  if (card.tagName === "DETAILS") card.open = true;
  card.__start?.();
  card.scrollIntoView?.({ behavior: smooth ? "smooth" : "auto", block: "start" });
  card.__head?.focus?.({ preventScroll: true });
}

// ?check=1 (a link that should land on the card, spec part D): once per arrival, as ?type=spending does; a redraw after a save
// on this page keeps the same route object and is not brought back to it
let checkedFor = null;
function landCheck(ctx, card) {
  if (String(ctx.route?.query?.check ?? "") !== "1" || checkedFor === ctx.route) return;
  checkedFor = ctx.route;
  afterPaint(() => { if (card.isConnected) openLevers(card); });
}
