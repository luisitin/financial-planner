// modules/overview/next-best-action/view.js -- DOM only. The next step for the next spare dollar as the
// hero, where each month's money goes now, then the whole order with what is left on each step and
// about when the spare money gets it done.
import { compute, monthLines, spendingWords, missingWords, HIGH_RATE, MODERATE_RATE } from "./compute.js";
import { setupCard } from "../start/compute.js";
import { anyMoving, decidesWords, registryFrom } from "../guesses/ranges.js";
import { spendMissing } from "../guesses/compute.js";
import { registryOf } from "../guesses/view.js";
import { parts, rest, links } from "../../../core/ui/more.js";
import { isLiability } from "../../balance/net-worth/compute.js";

const STYLE = `
.nb-root .nb-bar { display: flex; height: 14px; border-radius: 999px; overflow: hidden; background: var(--line); margin: 10px 0 12px; }
.nb-root .nb-bar span { display: block; height: 100%; }
.nb-root .nb-key { list-style: none; margin: 0; padding: 0; }
.nb-root .nb-key li { display: flex; align-items: center; gap: 10px; padding: 6px 0; border-bottom: 1px solid var(--line); font-size: var(--fs-sm); }
.nb-root .nb-key li:last-child { border-bottom: 0; font-weight: 700; font-size: var(--fs); }
.nb-root .nb-key i { flex: none; width: 12px; height: 12px; border-radius: 3px; }
.nb-root .nb-key .t { flex: 1; min-width: 0; }
.nb-root .nb-steps { list-style: none; margin: 0; padding: 0; }
.nb-root .nb-step > a, .nb-root .nb-step > div { display: flex; gap: 12px; align-items: flex-start; padding: 12px 0; border-bottom: 1px solid var(--line); color: inherit; text-decoration: none; min-height: 44px; }
.nb-root .nb-step:last-child > a, .nb-root .nb-step:last-child > div { border-bottom: 0; }
.nb-root .nb-num { flex: none; width: 30px; height: 30px; display: grid; place-items: center; font-size: var(--fs-sm); font-weight: 700; color: var(--muted); }
/* (ud/d3 P7: no step numbers, so nothing reads 3 then 6: a tick when done, a filled dot for now, an open dot for the rest) */
.nb-root .nb-num::before { content: ""; width: 14px; height: 14px; border-radius: 50%; box-sizing: border-box; border: 2px solid var(--line-2); background: var(--panel); }
.nb-root .done .nb-num { border-radius: 50%; background: var(--ok-soft); color: var(--ok); border: 1px solid var(--ok); }
.nb-root .done .nb-num::before { content: none; }
.nb-root .now .nb-num::before { background: var(--accent); border-color: var(--accent); }
.nb-root .check .nb-num::before { background: var(--warn-soft); border-color: var(--warn); }
.nb-root .underway .nb-num::before { background: var(--ok-soft); border-color: var(--ok); border-style: dashed; }
.nb-root .nb-pill { margin-top: 2px; }
.nb-root .nb-pill .pill { margin-left: 0; }
.nb-root .nb-body { flex: 1; min-width: 0; }
.nb-root .nb-t { font-weight: 650; }
.nb-root .nb-d { color: var(--text-2); font-size: var(--fs-sm); margin-top: 2px; }
.nb-root .nb-when { font-size: var(--fs-sm); font-weight: 600; color: var(--text); margin-top: 2px; }
.nb-root .nb-doneword { font-size: var(--fs-xs); font-weight: 600; color: var(--ok); margin-top: 2px; }
.nb-root .nb-lead { font-weight: 700; }
.nb-root .nb-how h3 { margin: 4px 0 0; font-size: var(--fs); }
.nb-root .nb-how ul { margin: 0; padding-left: 18px; display: grid; gap: 6px; }
.nb-root .nb-chev { flex: none; color: var(--muted); font-size: 22px; line-height: 1; align-self: center; }
`;

// the answer with its range (spec 8.2), worked out once per change of the plan (spec: memoised by meta.rev; here by the plan's
// whole text, which also catches a plan changed in place): moving a guess means working the month out again a few times, so
// a redraw or a return with nothing changed reuses it
let kept = null;
/** The page's answer: with `ranges` (and the registry, so a measured spread may be printed) while a guess can move. */
export function answerOf(ctx) {
  const { plan, fmt } = ctx;
  const today = fmt.today();
  if (!anyMoving(plan)) return compute(plan, { today });
  const key = `${today}|${JSON.stringify(plan)}`;
  if (kept?.key === key) return kept.d;
  const d = compute(plan, { today, ranges: registryFrom(ctx.modules) });
  kept = { key, d };
  return d;
}
/** The month's left-over that a guess decides (spec 8.2): "Jo's pay decides whether your month comes out short". */
export function decidesMonth(r) {
  const w = decidesWords(r?.decisive);
  if (!w) return null;
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  return { ...w, whether: `${cap(r.decisive.label)} ${r.decisive.verb} whether your month comes out short` };
}
/**
 * What the month card says under "With our guesses" while the left over waits (spec 8.1, 8.2), one case each (critic F1: the card
 * named Jo's pay as the figure that makes the month real while the spending, still all ours, kept it waiting):
 *   on the spending (stage 1), no other guess deciding it    "Type what you really spend and this becomes your real figure."
 *   on the spending, one of its rows deciding it             "Your rent decides it most. Type what you really spend and ..."
 *   on the spending, another guess deciding it most          "Jo's pay is our guess too, and it decides it most." (a quiet line
 *                                                             with its link; the card's button stays the spending's, as the hero's)
 *   on one guess (stage 2: the spending typed)                "Jo's pay is our guess for now, so whether your month comes out
 *                                                             short isn't known yet."
 * -> { says, too?, ask, href } (`too`: the quiet line about the other guess and its link), or null when it does not wait.
 */
export function waitWords(s) {
  if (s?.waits !== true) return null;
  const dm = decidesMonth(s.range);
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const spend = { ask: "Type what you spend", href: "#/overview/setup/spend?back=done" };
  const real = "Type what you really spend and this becomes your real figure.";
  if (s.waitsOn === "guess" && dm) return { says: `${cap(s.range.decisive.label)} is our guess for now, so whether your month comes out short isn't known yet.`, ask: dm.ask, href: dm.href };
  if (!dm) return { says: real, ...spend };
  if (s.range.decisive.kind === "spend") return { says: s.range.decisive.label === "your spending" ? real : `${dm.says} most. ${real}`, ask: dm.ask, href: dm.href };
  return { says: null, too: { says: `${cap(s.range.decisive.label)} is our guess too, and it decides it most.`, ask: dm.ask, href: dm.href }, ...spend };
}

/** The other guess's line on this page, saying what "it" is (ud/d3 P6): "Jo's pay is our guess too, and it changes what is left
 * each month the most." (waitWords keeps its words: Emergency fund says the same line about its own figure). */
export const tooWords = (t) => String(t ?? "").replace(/, and it decides it most\.$/, ", and it changes what is left each month the most.");

/**
 * The one line under a step's title in "The order" (ud/d3 P2): what is left and about when, in the person's words, or the
 * step's own short sentence; never more than about 20 words or two amounts (a 60-word, six-figure sentence was one row).
 * f: { mo (to the dollar), money (to the $10), month (iso -> "March 2027") }. -> a line, or null (the title says enough).
 */
export function stepLine(st, f) {
  const { mo, money, month } = f;
  if (st.id === "protect") {
    // the life-insurance step: the first person's own short title from Life insurance needs ("No life insurance on Jordan:
    // Child 1 and Child 2 would need up to about $338,000"); with more than one earner, who it is for
    const ppl = st.people ?? [];
    if (ppl.length === 1 && short(ppl[0].title)) return ppl[0].title;
    if (ppl.length > 1) return `Life insurance on ${ppl.map((x) => x.who).join(" and ")}`;
  }
  if (st.fromSavings > 0 && !st.gap) return "From savings, today.";
  if (st.id === "tax" && !st.gap && st.doneDate) return "From the cash kept apart for tax, today.";
  if (st.id !== "match") {
    // (to the dollar, as the step's own sentence in the hero says it: "$727 more in usable cash")
    if (st.gap > 0 && st.doneDate) return `${mo(st.gap)} to go, done by about ${month(st.doneDate)}`;
    if (st.gap > 0) return `${mo(st.gap)} to go`;
    if (st.startDate && st.monthly > 0) return `From ${month(st.startDate)}: about ${money(st.monthly)} a month`;
  }
  // the detail's first sentence; too long, its first clause (before ";" or ":"); still too long, none
  const first = String(st.detail ?? "").split(/(?<=[.!?])\s+/)[0];
  if (short(first)) return first;
  const clause = first.split(/[;:]\s/)[0];
  return short(clause) && clause.split(/\s+/).length >= 4 ? clause.replace(/[,]$/, "") : null;
}
/** A row's line is short: at most 20 words and two amounts. */
export const short = (t) => !!t && String(t).trim().split(/\s+/).length <= 20 && (String(t).match(/\$[\d,.]+/g) ?? []).length <= 2;

/** The page's name, in the menu, the top bar and the empty page (p1-09: "Next best action" was a consultant's title). */
export const TITLE = "What to do with spare money";

export function render(page, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n / 10) * 10, cur);
  // the month's own figures (left over, spending, saving, pay): to the dollar as the Dashboard says them, also with uneven pay held back
  // (wording follow-up n01, review D1). Goal amounts stay at the $10 their own pages show.
  const mo = (n) => fmt.money(Math.round(n), cur);
  const month = (iso) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const d = answerOf(ctx);
  const root = ui.h("div", { class: "nb-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  if (!d.ready) {
    // (p1-nba-empty-intro) the headline is what the page waits for (S19: the answer, which here is what is missing), one
    // sentence, one filled button; the usual order moved, word for word in plain words, into "How this is worked out"
    const keys = (d.needs ?? []).map((x) => x.key);
    const head = keys.includes("income") && keys.includes("expenses") ? "First, what comes in and what goes out" : keys.includes("income") ? "First, what comes in" : "First, what goes out";
    const b = missingButtons(ctx, d);
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, head),
      ui.h("p", { class: "lede" }, "Then this page puts your next spare dollar where it helps most, one step at a time."),
      ui.row(...b.buttons), b.quiet));
    root.append(parts(ctx, { id: "how", kind: "how", body: ui.h("div", { class: "nb-how", style: { display: "grid", gap: "10px" } },
      ui.h("h3", {}, "The usual order"), ui.h("ul", {}, emptyOrder().map((t) => ui.h("li", {}, t)))) }));
    const more = links(ctx, moreRows(plan, { drawing: false, ready: false }));
    if (more) root.append(more);
    return;
  }
  const n = d.next;
  // the saved debt plan's extra joins the spare money once its debts are gone: a date reached with it says so
  const freed = d.debtPlan?.until ? ` with the ${mo(d.debtPlan.extra)} a month that frees up after ${month(d.debtPlan.until)}` : "";
  // the tax step paid from the cash already kept apart for tax: today, not "at $X a month" of spare money
  // a step after the goals step (round 8 item 3: the goals now come before the full cushion) gets what is left once the
  // goals have their monthly, not the whole spare money: "at $3,530 a month" read as if a $20,580 cushion took 6 months
  const gs = d.steps.find((x) => x.id === "goals" && x.startDate && x.monthly > 0);
  const afterGoals = (s) => !!gs && s.n > gs.n && s.gap > 0 && !!s.doneDate && s.doneDate.slice(0, 7) > gs.startDate.slice(0, 7);
  // (the match: its detail says what it takes from take-home pay and where that comes from; a "From ...: about $X a month of the
  // $83 it could take" line beside it would read as a choice of how much, review D2)
  const when = (s) => s.id === "match" ? null : s.fromSavings > 0 && !s.gap ? "From savings, today." : s.id === "tax" && !s.gap && s.doneDate ? "From the cash kept apart for tax, today." : s.doneDate ? `Done by about ${month(s.doneDate)}${afterGoals(s) ? " with what is left each month once the goals have theirs" : d.spare.monthly >= 5 ? ` at ${mo(d.spare.monthly)} a month` : ""}${freed && s.doneDate > d.debtPlan.until ? `${d.spare.monthly >= 5 ? ", then more" : ""}${freed}` : ""}.` : s.startDate ? `From ${month(s.startDate)}: about ${money(s.monthly)} a month${s.monthly < s.roomYearly / 12 - 5 ? ` of the ${money(s.roomYearly / 12)} it could take` : ""}.` : null;
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("p", { class: "muted small", style: { margin: "0 0 4px" } }, n ? "Next, for your spare money" : "Everything on this list is done"),
    ui.h("h1", {}, n ? n.title : d.drawing ? "Living on your savings, as planned" : "Your choice from here"),
    // retired and drawing as planned: say that, not "the tax-sheltered accounts full"
    ui.h("p", { class: "lede" }, n ? n.detail : d.drawing ? `About ${mo(-d.spare.monthly)} a month comes from savings. If markets do as well as average, the plan can pay for about ${money(d.drawing.affordableMonthly)} a month of spending and the money lasts; less in a bad run of years (Will the money last? shows how much less). Check it once a year, or after a big fall in the markets.` : "Bills covered, emergency fund full, debt handled, and your tax-saving retirement accounts are full. From here it is priorities, not rules."),
    n && when(n) ? ui.h("p", {}, when(n)) : null,
    // (p1-nba-empty-intro) with nothing left on the list, the one filled button still goes somewhere: the plan, or whether
    // the money lasts while living on savings
    n ? ui.row(ui.h("a", { class: "btn", href: `#/${n.go[0]}/${n.go[1]}` }, `Open ${titleOf(ctx, n.go)} \u203a`))
      : ui.row(ui.h("a", { class: "btn", href: d.drawing ? "#/retirement/projection" : "#/overview/plan" }, d.drawing ? "Will the money last? \u203a" : "See your plan \u203a"))));

  // each month's money: worked out behind one quiet row, "How this is worked out" (p1-09); what the month waits on, a
  // guess that could turn it short and a list that may be missing bills stay in view (docs/OPTIONAL.md R9: a reason to
  // doubt a figure is never folded)
  const s = d.spare;
  // the lines between the pay and the spare money (monthLines: they add up, the child care account's lost money a line of
  // its own, Review 2026-11-06), each with its colour in the bar
  const COLOURS = { businessCosts: "var(--panel-2)", federalTax: "var(--muted)", payrollTax: "var(--line-2)", stateTax: "repeating-linear-gradient(135deg, var(--muted) 0 3px, var(--line-2) 3px 6px)",
    careLost: "repeating-linear-gradient(45deg, var(--warn) 0 3px, var(--line-2) 3px 6px)", spending: "var(--text-2)", retirementSaving: "var(--ok)", goalSaving: "var(--accent)",
    debtExtra: "repeating-linear-gradient(45deg, var(--accent) 0 3px, var(--accent-soft) 3px 6px)", held: "var(--line)" };
  // most of the spending is our guesses (spare.waits, spec 8.1): the Spending line says how much is ours, and the last line is
  // what our guesses give, in the calm colour, never red (P7)
  const waits = s.waits === true, onSpend = waits && s.waitsOn !== "guess";
  const dm = decidesMonth(s.range), ww = waitWords(s);
  const lines = monthLines(s, d.debtPlan).map((x) => [x.key === "spending" && onSpend ? `Spending (${s.spending - s.guessedMonthly < 5 ? "all" : `about ${mo(s.guessedMonthly)}`} of it our guesses)` : x.label, x.amount, COLOURS[x.key] ?? "var(--line)"]);
  // the list looks far short of what households like this one spend (our guesses' "Is something missing?" card, which the
  // Dashboard and Expenses show): the same amount the Dashboard's left-over row names, said under the figure it could lower
  // (gy1 fix P1); only while that page is in use, never on our own guesses of the spending (they wait already)
  const gm = ctx.modules?.get?.("overview/guesses");
  const reg = !waits && gm && ctx.isReady?.(gm) && ctx.features?.enabled?.(gm) ? registryOf(ctx) : null;
  let miss = null;
  if (reg) { try { miss = spendMissing(plan, { estimators: reg.estimators, tables: reg.tables, today: fmt.today() }); } catch { miss = null; } }
  if (!(miss?.rows?.length && miss.rest >= 5)) miss = null;
  const total = Math.max(s.gross, lines.reduce((t, p) => t + p[1], 0));
  // the Spending line's note: its own sentence while a tax filed on Expenses is in the tax lines (spendingWords), then "Saving is"
  const spendingOf = (sp) => { const w = spendingWords(sp, mo); return w.endsWith(".") ? `${w} Saving is` : `${w}; saving is`; };
  const stateMissing = !(s.stateTax > 0.5) && !s.stateKnown;

  // the order: the step just done, the one now and the one after it; the rest behind "N more steps" (p1-09). A row is its title
  // and one line; its reason is on the page it opens. A step to check (an employer match not taken: R9, a hint worth money)
  // always stays in view; what our guesses leave open is said by the hero and the card under the order.
  const idx = n ? d.steps.indexOf(n) : d.steps.length - 1;
  const ticked = (st) => st.status === "done" && !st.waits;
  let prev = -1, then = -1;
  for (let i = idx - 1; i >= 0; i--) if (ticked(d.steps[i])) { prev = i; break; }
  // "Then": the next step still to do (a step already done after the one now is not what comes next)
  for (let i = idx + 1; i < d.steps.length; i++) if (!ticked(d.steps[i])) { then = i; break; }
  const shownAt = new Set([prev, idx, then].filter((i) => i >= 0 && i < d.steps.length));
  const lineOf = (st) => (ticked(st) ? null : stepLine(st, { mo, money, month }));
  const row = (st) => {
    const i = d.steps.indexOf(st), on = ticked(st);
    const lead = st === n ? "Now: " : i === then && n && !/^Then\b/.test(st.title) ? "Then: " : "";
    const pill = st.status === "check" ? ui.h("span", { class: "pill warn" }, "check") : st.status === "underway" ? ui.h("span", { class: "pill ok" }, "under way") : null;
    const line = lineOf(st);
    return ui.h("li", { class: `nb-step ${st === n ? "now" : st.status === "done" && !on ? "waits" : st.status}` }, ui.h("a", { href: `#/${st.go[0]}/${st.go[1]}` },
      // (a done step: the green tick and the small word "Done", never gray or struck through: p1-24)
      // (no numeral: the rows shown are not one after another, so "3" then "6" sent the eye looking for 4 and 5; ud/d3 P7)
      ui.h("span", { class: "nb-num", "aria-hidden": "true" }, on ? "✓" : ""),
      ui.h("span", { class: "nb-body" },
        ui.h("div", { class: "nb-t" }, lead ? ui.h("span", { class: "nb-lead" }, lead) : null, st.title),
        // the pill in a block of its own, flush left under the title, as Needs attention draws it (ud/d3 P16)
        pill ? ui.h("div", { class: "nb-pill" }, pill) : null,
        on ? ui.h("div", { class: "nb-doneword" }, "Done") : line ? ui.h("div", { class: st === n ? "nb-when" : "nb-d" }, line) : null),
      ui.h("span", { class: "nb-chev", "aria-hidden": "true" }, "›")));
  };
  const keepRow = (st) => shownAt.has(d.steps.indexOf(st)) || st.status === "check";
  root.append(ui.h("section", { class: "card" }, ui.h("h2", {}, "The order"),
    ...rest(ctx, { id: "steps", items: d.steps, row, first: 0, keep: keepRow, noun: "steps", one: "step", list: "nb-steps" })));

  // what the month waits on (spec 8.2, stage 2; waitWords): the spending, as the hero asks, or the one guess that decides it,
  // named, with its box one tap away; another guess that decides it most while the spending is ours is one quiet line
  // (ud/d3 P6: while the hero's own step is this wait it already says it, with the figure and the button: the card says only
  // the other guess, with what "it" is, never a third control to the same box)
  const heroAsks = !!n?.waits;
  const doubts = [
    ww?.says && !heroAsks ? ui.h("p", {}, ww.says) : null,
    ww?.too ? ui.h("p", { class: "muted small", "data-decides": "month" }, `${tooWords(ww.too.says)} `, ui.h("a", { href: ww.too.href, style: { display: "inline-flex", alignItems: "center", minHeight: "44px" } }, `${ww.too.ask} ›`)) : null,
    ww && !heroAsks ? ui.row(ui.h("a", { class: "btn secondary", href: ww.href }, `${ww.ask} ›`)) : null,
    // not waiting (a left-over the person gave), but a guess could still turn the month short (or not): one quiet line, never a
    // colour (P7)
    !waits && dm && s.range?.crosses ? ui.h("p", { class: "muted small", "data-decides": "month" }, `${dm.whether}: it is our guess for now. `, ui.h("a", { href: dm.href, style: { display: "inline-flex", alignItems: "center", minHeight: "44px" } }, `${dm.ask} ›`)) : null,
    // (z1 (d): a quiet line: it says what could change, not the answer)
    miss ? ui.h("p", { class: "muted small", "data-missing": "spend" }, `${missingWords(s, miss.rest, money, !!d.drawing)} `, ui.h("a", { href: "#/cashflow/expenses", style: { display: "inline-flex", alignItems: "center", minHeight: "44px" } }, "Check your list ›")) : null,
    stateMissing ? ui.h("p", { class: "muted small", "data-state": "missing" }, "Your state's income tax is not counted yet: type its rate on the State tax page.") : null,
  ].filter(Boolean);
  if (doubts.length) root.append(ui.h("section", { class: "card" }, ...doubts));

  // how it is worked out: the month line by line, and why this order (p1-09: "Each month's money" and "Why this order" were a
  // card and a fold of their own)
  const monthPart = [ui.h("h3", {}, "Each month's money"),
    ui.h("div", { class: "nb-bar", role: "img", "aria-label": "Where each month's pay goes" }, [...lines, ["Left over", Math.max(0, s.monthly), "var(--accent-soft)"]].map(([, v, c]) => ui.h("span", { style: { width: `${(Math.max(0, v) / total) * 100}%`, background: c } }))),
    ui.h("ul", { class: "nb-key" },
      ui.h("li", {}, ui.h("i", { style: { background: "transparent" } }), ui.h("span", { class: "t" }, d.drawing ? "Income before tax" : "Pay and other income, before tax"), ui.h("span", {}, mo(s.gross))),
      // a federal tax below zero is a refund from credits (the child tax credit's refundable part): it adds, so it reads "+"
      lines.map(([t, v, c]) => ui.h("li", {}, ui.h("i", { style: { background: c } }), ui.h("span", { class: "t" }, v < 0 && t === "Federal income tax" ? "Federal income tax: credits pay back more than the tax" : t), ui.h("span", {}, v < 0 ? `+ ${mo(-v)}` : `- ${mo(v)}`))),
      // ("about": to the $10, as the hero and the Dashboard say it; critic F2 found $1,960 above and $1,964 here)
      waits ? ui.h("li", {}, ui.h("i", { style: { background: "var(--accent-soft)", border: "1px solid var(--accent)" } }), ui.h("span", { class: "t" }, "With our guesses"), ui.h("span", { class: "muted" }, `about ${money(Math.abs(s.monthly))} ${s.monthly < 0 ? "short" : "spare"}`))
        : ui.h("li", {}, ui.h("i", { style: { background: "var(--accent-soft)", border: "1px solid var(--accent)" } }), ui.h("span", { class: "t" }, s.monthly >= 0 ? "Left over each month" : d.drawing ? "From savings each month, as planned" : "Short each month"), ui.h("span", { class: s.monthly < 0 && !d.drawing ? "bad" : null }, d.drawing ? mo(-s.monthly) : mo(s.monthly)))),
    ui.h("p", { class: "muted small" }, `${s.stateTax > 0.5 ? "State income tax is worked out on this income from the State tax page, or from your state's own brackets; local taxes are not counted." : ""} ${spendingOf(s)} what the Contributions and Goals pages already put away${s.held > 0.5 ? "; side income above the careful figure you count on (Side income) is left out of the spare: a bonus to save when it comes" : ""}${s.debtExtra > 0 ? `; the extra on debts is the plan saved on Pay off debts${d.debtPlan?.until ? `, until about ${month(d.debtPlan.until)}, then it is spare again` : ""}` : ""}.`.trim())];
  const whyPart = [ui.h("h3", {}, "Why this order"), ui.h("ul", {},
    ui.h("li", {}, "It follows the order most planners and the well-known personal-finance guides agree on. Each step earns more, or protects more, than the ones after it."),
    ui.h("li", {}, `Expensive debt is anything at ${Math.round(HIGH_RATE * 100)}% or more; middling debt ${Math.round(MODERATE_RATE * 100)}% up to that. The mortgage is left to the last step: paying it early is a fine choice, not a must.`),
    ui.h("li", {}, "The dates assume every spare dollar goes to the steps in order, one-time amounts first, then this year's room in each account; interest on the debts and next year's new limits are left out, so they are about right, not exact."),
    ui.h("li", {}, "Spare money is pay after federal income tax (the Federal estimate page), Social Security and Medicare tax (7.65% of pay; about 14% of profit for the self-employed), spending, and the saving already set up."))];
  // the part's status names the month: to the dollar as the Dashboard says it, "about" to the $10 while our guesses carry it
  const howSays = waits ? `about ${money(Math.abs(s.monthly))} ${s.monthly < 0 ? "short" : "spare"}` : `${mo(Math.abs(s.monthly))} ${d.drawing ? "a month" : s.monthly < 0 ? "short" : "left over"}`;
  root.append(parts(ctx, { id: "how", kind: "how", says: howSays.length <= 20 ? howSays : "",
    body: ui.h("div", { class: "nb-how", style: { display: "grid", gap: "10px" } }, ...monthPart, ...whyPart) }));
  // the way on (p1-nba-empty-intro, S17): only the questions that apply to this plan
  const more = links(ctx, moreRows(plan, { drawing: !!d.drawing && !n, ready: true }));
  if (more) root.append(more);
}

/** The usual order, in plain words, for the page before it has figures (the old lede's order; not every step compute() takes). */
export function emptyOrder() {
  return [
    "Spend less than you bring in.",
    "A starter emergency fund: one month of the bills you have to pay, in cash.",
    "The whole employer match: money your employer adds when you save for retirement.",
    `Expensive debt: anything at ${Math.round(HIGH_RATE * 100)}% interest or more.`,
    "A full emergency fund: six months of bills.",
    "Then retirement accounts that cut your tax, like an IRA (individual retirement account) or more in a 401(k).",
    "With figures, this page adds the steps that fit you, like goals, tax set aside, life insurance and a health savings account.",
  ];
}

/**
 * The rows of "More on this" (p1-nba-empty-intro): at most three, only those that apply. "Will the money last?" while the
 * page has figures and the hero's own button does not already go there (heroGoes: living on savings with nothing left to do);
 * the goal prioritizer with a goal; Pay off debts with a debt owed.
 */
export function moreRows(plan, { drawing = false, ready = true } = {}) {
  const owes = (plan?.accounts ?? []).some((a) => isLiability(a.type) && Math.abs(Number(a.balance) || 0) > 0);
  return [
    ready && !drawing ? { href: "#/retirement/projection", ask: "Will the money last?" } : null,
    (plan?.goals ?? []).length ? { href: "#/goals/prioritizer", ask: "Which goal gets money first?", says: "Goal prioritizer" } : null,
    owes ? { href: "#/debt/payoff", ask: "When will my debts be gone?", says: "Pay off debts" } : null,
  ].filter(Boolean);
}

// The page a step opens, by its own title ("Open Emergency fund ›"; stress test OV-5: "Open the page" did not say where).
const titleOf = (ctx, go) => ctx.modules?.get?.(go.join("/"))?.title ?? "the page";

// Not ready: the one filled button fills the first thing missing ("Add what goes out ›", never a page already filled in); a
// second missing page is outlined. Part-way through Get started's questions, the questions ask for both, so the filled button
// picks them up where they stopped and the pages are outlined (stress test 2026-11-11, p-overview-home/x-1). A fresh plan:
// "Set up my plan ›" alone, the pages one quiet line under it (p1-nba-empty-intro: three buttons of three widths).
// -> { buttons, quiet } (quiet: the line, or null)
function missingButtons(ctx, d) {
  const { ui, plan, fmt } = ctx;
  let resume = null;
  let fresh = false;
  try {
    const sc = setupCard(plan, { today: fmt.today() }), setupOn = !!ctx.modules?.has?.("overview/setup");
    resume = sc.state === "started" && setupOn ? sc : null;
    // nothing in the plan and the questions never opened: the questions, as the Dashboard, Your plan and Get started say
    // (review 2026-11-11 N6: this page alone said "Add what comes in")
    fresh = setupOn && sc.state === "new" && !(plan.accounts ?? []).length;
  } catch { resume = null; }
  const needs = d.needs ?? [];
  if (fresh) {
    const link = (x) => ui.h("a", { href: `#/${x.go.join("/")}`, style: { display: "inline-flex", alignItems: "center", minHeight: "44px" } }, `${x.label} \u203a`);
    const quiet = needs.length ? ui.h("p", { class: "muted small", "data-quiet": "needs" }, "Or add them yourself: ", ...needs.flatMap((x, i) => (i ? [" or ", link(x)] : [link(x)]))) : null;
    return { buttons: [ui.h("a", { class: "btn", href: "#/overview/setup" }, "Set up my plan \u203a")], quiet };
  }
  return { buttons: [
    resume ? ui.h("a", { class: "btn", href: resume.href }, `Continue your plan: question ${resume.q} of ${resume.total} \u203a`) : null,
    ...needs.map((x, i) => ui.h("a", { class: !resume && i === 0 ? "btn" : "btn secondary", href: `#/${x.go.join("/")}` }, `${x.label} \u203a`)),
  ].filter(Boolean), quiet: null };
}
