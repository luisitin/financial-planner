// modules/balance/liquidity/view.js -- DOM only. The emergency-fund check: months of bills
// covered, the target, and every asset account sorted by how fast it turns into cash.
import { compute, ifCounted, TIERS } from "./compute.js";
import { saveAll } from "../update/compute.js";
import { cushionLater, monthWords } from "../../overview/next-best-action/compute.js";
import { monthsNear } from "../../../core/words.js";
import { typeName } from "../net-worth/compute.js";
import { anyMoving, decidesWords, registryFrom } from "../../overview/guesses/ranges.js";
import { choice, part, links } from "../../../core/ui/more.js";

// The shell re-renders after store.update, so the confirmation waits here for the next render: { step } (the move saved for).
let pending = null;
// the green line of a change of the months to aim for, with its Undo, shown under the chips on the next render
let aimSaid = null;
/** The months-to-aim-for chips: the presets (3, 6, 12) as round reference points, low to high (p3-liq-first-view). */
export const AIM_PRESETS = [3, 6, 12];
export const aimWords = (n) => `${n} month${n === 1 ? "" : "s"}`;
// an emergency goal, in the same words goals/emergency-fund looks for
const EMERGENCY = /emergency|rainy ?day|cushion/i;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// the app's list style, no comma before "and" ("Ally savings, Chase checking and Cash jar"), as namesIn and the other pages write it
const joinAnd = (list) => list.length < 3 ? list.join(" and ") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
const monthYear = (iso) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

// the answer with its range (spec 8.2), worked out once per change of the plan (by the plan's whole text): a redraw with
// nothing changed reuses it
let kept = null;
function answerOf(ctx) {
  const { plan, fmt } = ctx;
  const today = fmt.today();
  if (!anyMoving(plan)) return compute(plan, { today });
  const key = `${today}|${JSON.stringify(plan)}`;
  if (kept?.key === key) return kept.d;
  const d = compute(plan, { today, ranges: registryFrom(ctx.modules) });
  kept = { key, d };
  return d;
}
const capFirst = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
/** "your checking balance", "your checking balance and your savings balance": the moves a printed range rests on. */
const andWords = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
/**
 * The cushion's stage-2 line (spec 8.2), one of: a printed range, only when every guess in it has a measured spread ("Between
 * 0.3 and 2 months, depending on your checking balance (our guess)."; two or more: "It could be from 0.6 to 7.6 months, depending
 * on your checking balance and your savings balance (our guesses)."); the guess that decides whether it is enough; nothing.
 * -> { kind: "range" | "decides" | "too", text, ask, href } | null. `waits`: the bills are mostly our guesses (stage 1).
 */
export function cushionLine(d, monthsOf, months) {
  const r = d?.range;
  const w = decidesWords(r?.decisive);
  if (!r || !w) return null;
  const lo = Math.max(0, r.low), hi = Math.max(0, r.high);
  const labels = r.labels?.length ? r.labels : [r.decisive.label];
  // one guess: its own middle half, "Between ..."; several: each at its own worse and better end added up, wider than a middle
  // half, so said as what it could be (critic F6)
  const ends = (r.each ?? []).filter((x) => x.side > 0).length > 1 ? `It could be from ${months(lo)} to ${monthsOf(hi)}` : `Between ${months(lo)} and ${monthsOf(hi)}`;
  const between = r.printable && months(lo) !== months(hi) ? `${ends}, depending on ${andWords(labels)} (${labels.length > 1 ? "our guesses" : "our guess"}).` : null;
  if (d.waits) return r.decisive.kind === "spend" ? null : { kind: "too", text: `${capFirst(r.decisive.label)} is our guess too, and it decides it most.`, ask: w.ask, href: w.href };
  // the range crosses the target: the card waits (calm, no pill), said in the guess's own words, the range when it may be printed
  if (r.crosses) return { kind: "waits", text: between, says: `${capFirst(r.decisive.label)} is our guess for now, so whether your cash covers ${d.targetMonths} months isn't known yet.`, ask: w.ask, href: w.href, label: r.decisive.label };
  if (between) return { kind: "range", text: between, ask: w.ask, href: w.href };
  return null;
}

/** The cash accounts a goal (not the emergency fund) saves in: their money is set aside, not usable today. */
export function setAsideIds(plan, d) {
  const claimed = new Set((plan.goals ?? []).filter((g) => !g.isEmergencyFund).flatMap((g) => g.fundedBy ?? []));
  return d.earmarked > 0.5 ? new Set(d.accounts.filter((a) => a.tier === "now" && claimed.has(a.id)).map((a) => a.id)) : new Set();
}
/** The line over them: Net worth's own words for the same money (balance/net-worth view.js cashLine). */
export const asideWords = (d, fmt, cur) => `${fmt.money(d.earmarked, cur)} more is set aside for goals (not counted)`;

export function render(root, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const d = answerOf(ctx);
  // Whole months; one decimal only under 2 months, where the difference matters (design log 2026-09-15). Near the target, as
  // core/words.js monthsNear says them everywhere (C10): just short, one decimal rounded down, so "3 months" never stands beside
  // "$914 to go" (j-first-family x-2, asked by claude-f); just over, one decimal rounded up, so "6 months" never stands beside
  // "above the target" (6.3 of 6 is "6.3 months"). The figure itself is the same.
  const monthsOf = (m) => (m === null ? "- months" : monthsNear(m, d.targetMonths));
  const months = (m) => (m === null ? "-" : monthsOf(m).replace(/ months?$/, ""));
  // amounts that rest on our guesses of the bills you have to pay: to $100, as Next best action and Get started's cushion say them
  // "About 0 months" says nothing: with our guesses of the bills, no cash at all is "none yet", under a month is "under 1 month"
  const aboutMonths = (m) => (m === null ? "-" : m < 0.05 ? "None yet" : m < 1 ? "Under 1 month" : `About ${monthsOf(m)}`);
  // how many months to aim for: chips in place (3, 6, 12, Type my own: the numbers alone under "Months to aim for:", so the four
  // fit on one line at 320 px and the filled button stays where it was; e3-P6), writing the same field Assumptions writes, with an Undo on
  // its green line (p3-liq-first-view: the link left the page for Assumptions); which bills count stays one quiet link
  const targetNote = () => {
    const pick = (v) => {
      const was = d.targetMonths, n = Number(v);
      if (!(n > 0)) return;
      let undo = null;
      // (the line is set before the change: the shell draws the page again at once)
      aimSaid = { text: `Aiming for ${aimWords(n)} now.`, undo: () => { const back = { text: `Back to ${aimWords(was)}, as before.` }; aimSaid = back; const r = undo?.() ?? { done: 0, kept: 0 }; back.text = ui.undoneWords(r, back.text); return r; } };
      undo = ui.undoable(store, (p) => { p.assumptions = p.assumptions ?? {}; p.assumptions.emergencyMonths = n; });
      if (!undo) aimSaid = null;
    };
    const said = aimSaid; aimSaid = null;
    return ui.h("div", { class: "small", dataset: { aim: "" } },
      ui.h("p", { class: "muted", style: { margin: "8px 0 4px" } }, "Months to aim for:"),
      choice(ctx, { id: "aim", label: "Change how many months to aim for", value: d.targetMonths, presets: AIM_PRESETS.map((n) => ({ value: n, label: String(n) })),
        own: { type: "number", label: "Months to aim for", min: 1, max: 36, whole: true, show: (v) => String(Number(v)) }, onPick: pick }),
      said ? ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: () => { } } : {}) : null,
      ui.h("div", { class: "lq-links" }, ui.h("a", { href: "#/cashflow/expenses", class: "lq-link" }, "Choose which bills you have to pay \u203a")));
  };
  const billMoney = (n) => fmt.money(d.waits ? Math.round(n / 100) * 100 : n, cur);
  const stage2 = cushionLine(d, monthsOf, months);
  const crossWaits = !d.waits && stage2?.kind === "waits";
  const calm = d.waits || crossWaits;

  if (!d.accounts.length) {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "How long could you last?"),
      ui.h("p", { class: "lede" }, "Add your accounts and your expenses, and this page says how many months of bills your cash would cover."),
      ui.row(ui.h("a", { class: "btn", href: "#/balance/net-worth" }, "Add your accounts"), ui.h("a", { class: "btn secondary", href: "#/cashflow/expenses" }, "Add your expenses")),
    ));
    return;
  }

  const today = fmt.today();
  // The Dashboard's next move is often the cushion ("Keep one month of bills in cash", "Build your cushion to 6 months").
  // Then this page starts with that move: how much more, when the money left over each month gets there, and the
  // cash accounts' balance boxes to type the new amounts once the money is moved (dated today, as Update my balances does).
  if (pending) {
    const was = pending; pending = null;
    const nba = ctx.computeOf?.("overview/next-best-action", { today });
    const step = nba?.ready ? nba.steps.find((x) => x.id === was.step) : null;
    const mv = ctx.computeOf?.("overview/setup", { today, screen: "done" })?.standing?.moves?.[0] ?? null;
    const done = step && step.status === "done";
    const lead = was.text ?? "Saved.";
    const text = done ? `${lead} ${was.step === "starter" ? "One month of the bills you have to pay is covered" : `${d.targetMonths} months of the bills you have to pay are covered`} ✓`
      : `${lead} Your cash now covers ${monthsOf(d.runwayMonths)} of the bills you have to pay${step?.gap ? `; ${fmt.money(step.gap, cur)} more to go` : ""}.`;
    const n = ui.notice("ok", text);
    if (done && mv) n.append(" ", ui.h("a", { href: mv.href }, `Your next move: ${mv.title} ›`));
    // "count it as my emergency fund" changed the plan in one tap: the line says how to take it back (x-4)
    if (was.goalId) n.append(ui.h("div", { class: "row", style: { marginTop: "8px" } }, ui.button("Undo", () => {
      pending = { step: was.step, text: "Undone: that goal's money is kept for the goal again, not counted as your emergency fund." };
      store.update((p) => { const g = (p.goals ?? []).find((y) => y.id === was.goalId); if (g) g.isEmergencyFund = false; });
    }, { class: "secondary" })));
    root.append(n);
    // the card that was tapped is gone, so the line (and its Undo) is brought into view instead of left above the screen
    if (was.goalId) n.scrollIntoView({ block: "start" });
  }
  const nba = d.expenses ? ctx.computeOf?.("overview/next-best-action", { today }) : null;
  const move = nba?.ready && nba.next && (nba.next.id === "starter" || nba.next.id === "full-fund") && nba.next.gap >= 0.5 ? nba.next : null;
  // the move card goes right under the fund card: the owner put the fund card first, months as the headline (DESIGN_LOG
  // 2026-09-15, round 13, Finding 2), so the move follows it instead of pushing it down
  let moveCard = null;
  // a goal that is the emergency fund itself in all but the tick (F-034's opt-in, the same tick as on goals/emergency-fund): the
  // question goes in the first card, beside the months it would change, with the months it would give (ifCounted, from compute;
  // p3-liquidity-first). The pill keeps the plan's own figure: the person has not said otherwise yet.
  const efGoal = d.earmarked > 0 && d.status !== "ok" ? (plan.goals ?? []).find((g) => !g.isEmergencyFund && (EMERGENCY.test(g.name ?? "") || g.icon === "🛟") && (g.fundedBy ?? []).some((id) => d.accounts.some((a) => a.id === id && a.tier === "now"))) ?? null : null;
  const goalQuestion = () => {
    if (!efGoal) return null;
    const c = ifCounted(plan, { today }, efGoal.id);
    const goalName = String(efGoal.name ?? "").trim();
    const goalWords = goalName ? `your "${goalName}" goal` : "one of your goals (it has no name)";
    const goalOwn = goalName ? `the "${goalName}" goal's` : "that goal's";
    const names = joinAnd((efGoal.fundedBy ?? []).map((id) => d.accounts.find((a) => a.id === id)?.name).filter(Boolean));
    return ui.h("div", { class: "notice info", dataset: { efGoal: "" }, style: { marginTop: "10px" } },
      ui.h("p", { style: { margin: 0 } }, `The money in ${names} is kept for ${goalWords}, so it is not counted here.${c.runwayMonths === null ? "" : ` Counting it, your cash would cover ${monthsOf(c.runwayMonths)}.`}`),
      ui.h("div", { style: { marginTop: "8px" } }, ui.button("Yes, count it as my emergency fund", () => {
        pending = { step: move?.id, goalId: efGoal.id, text: `Done: ${goalOwn} money now counts as your emergency fund.` };
        store.update((p) => { const g = (p.goals ?? []).find((y) => y.id === efGoal.id); if (g) g.isEmergencyFund = true; });
      }, { class: "secondary" })));
  };
  if (move) {
    const spare = Math.max(0, nba.spare.monthly);
    const essential = d.expenses?.essentialMonthly ?? 0;
    // money put in an account a goal saves in counts for that goal, not the cushion (F-020), so the boxes are the cash
    // accounts no goal claims; a goal that is the emergency fund itself can be counted as the cushion in one tap (F-034's
    // opt-in, the same tick as on goals/emergency-fund)
    const claimed = new Set((plan.goals ?? []).filter((g) => !g.isEmergencyFund).flatMap((g) => g.fundedBy ?? []));
    const cash = d.accounts.filter((a) => a.tier === "now" && !claimed.has(a.id));
    const into = cash.find((a) => a.type === "savings") ?? cash[0] ?? null;
    // the cushion grows from the money left over each month, kept in savings rather than spent
    const where = into ? (into.type === "savings" ? `in ${into.name}` : `in ${into.name} and leave it unspent`) : "in a savings account no goal uses";
    const when = !spare ? ` Once the month leaves money over, keep it ${where}.`
      // (the amount is said once, at the start of the sentence: a first view counts each figure it shows)
      : spare >= move.gap ? ` This month's leftover covers it: keep that much of it ${where}.`
      : ` Keep the ${fmt.money(spare, cur)} left over each month ${where}${move.doneDate ? `, and you are there by about ${monthYear(move.doneDate)}` : ""}.`;
    const boxes = cash.map((a) => ({ a, m: ui.moneyBox({ name: a.id, value: Number(a.balance) || 0, label: `${a.name}: balance` }) }));
    for (const b of boxes) b.m.input.setAttribute("enterkeyhint", "done");
    const form = ui.h("form", { novalidate: null, onSubmit: (e) => {
      e.preventDefault();
      const typed = Object.fromEntries(boxes.map((b) => [b.a.id, ui.moneyValue(b.m.input)]));
      if (!Object.values(typed).some((x) => x !== null && x !== undefined && x !== "")) { form.querySelector(".lq-err")?.remove(); const n = ui.notice("error", "Nothing was saved: the box is empty. Type the new balance, then tap Save."); n.classList.add("lq-err"); form.append(n); return; }
      let r = null;
      pending = { step: move.id };
      store.update((draft) => { r = saveAll(draft, typed, today); });
      if (!r || !r.saved) pending = null;
    } },
      boxes.length ? ui.h("p", { class: "small", style: { margin: "12px 0 6px" } }, `When the money is in, type the new balance${cash.length === 1 ? "" : "s"}:`) : null,
      ...boxes.map((b) => ui.h("label", { class: "lq-row" }, ui.h("span", { class: "lq-name" }, b.a.name), b.m.box)),
      boxes.length ? ui.h("div", { style: { marginTop: "12px" } }, ui.h("button", { type: "submit" }, cash.length === 1 ? "Save the new balance" : "Save the new balances")) : ui.row(ui.h("a", { class: "btn", href: "#/balance/net-worth?add=savings&back=balance/liquidity" }, "Add a savings account")));
    moveCard = ui.h("section", { class: "card", "aria-labelledby": "lq-move-h" },
      ui.h("h2", { id: "lq-move-h" }, move.id === "starter" ? "Your next move: one month of bills in cash" : `Your next move: ${d.targetMonths} months of bills in cash`),
      ui.h("p", {}, move.id === "starter"
        ? `${billMoney(move.gap)} more in cash gets you to one month of the bills you have to pay (${billMoney(essential)}${d.waits ? ", by our guesses of them" : ""}).${when}`
        : `${billMoney(move.gap)} more in cash gets you to ${d.targetMonths} months of the bills you have to pay (${billMoney(d.target)}${d.waits ? ", by our guesses of them" : ""}).${when}`),
      // (while the fund card waits on our guesses it has no verdict to sit beside, so the question stays here, as before)
      calm && d.target ? goalQuestion() : null,
      form);
  }

  // the plan pays costly debt before the full cushion (Next best action's order): one month in cash is enough for now
  const later = (d.status === "bad" || d.status === "warn") ? cushionLater(nba) : null;
  const statusText = later ? "enough for now" : { ok: "covered", warn: "getting there", bad: "thin", unknown: "" }[d.status];
  // The fund card comes first with the months as the headline; the tiles follow.
  // While the bills you have to pay are mostly our guesses (d.waits, spec 8.1) the months are said "about", to one decimal, by our
  // guesses, with no pill and a calm bar: no green, amber or red, and no money move, rests on figures the person never gave.
  // Stage 2 (spec 8.2): the bills typed, but a guess of the cash (or of one bill) moved to its middle-half ends would put the
  // months on the other side of the target: the card waits the same calm way, naming that guess, with its range in months only
  // when every spread in it is measured
  if (d.target && (d.waits || crossWaits)) {
    // (whole months, one decimal under 2: the owner's rule for this page, DESIGN_LOG 2026-09-15 round 13)
    root.append(ui.card("Emergency fund",
      ui.h("div", { class: "fund-head" },
        ui.h("div", {}, ui.h("div", { class: "stat-value" }, aboutMonths(d.runwayMonths)),
          ui.h("div", { class: "muted small" }, `${d.waits ? "by our guesses of the bills you have to pay" : "by our guesses"}; target: ${d.targetMonths} months`))),
      ui.h("div", { class: "progress" }, ui.h("span", { style: { width: `${Math.round((d.fundedShare ?? 0) * 100)}%`, background: "var(--muted)" } })),
      ui.h("p", { class: "small" }, d.waits ? `Most of the bills you have to pay are our guesses for now, so how many months your cash covers isn't known yet. Type your real bills and we'll tell you ${d.gap > 0.5 ? "how much more you need" : "whether you have more than you need"}.`
        : `${stage2.says} Type it and we'll tell you ${d.gap > 0.5 ? "how much more you need" : "whether you have more than you need"}.`),
      stage2 && d.waits ? ui.h("p", { class: "small muted", "data-decides": "cushion" }, `${stage2.text} `, ui.h("a", { href: stage2.href, class: "lq-link" }, `${stage2.ask} \u203a`)) : null,
      stage2 && !d.waits && stage2.text ? ui.h("p", { class: "small muted", "data-decides": "cushion" }, stage2.text) : null,
      ui.row(d.waits ? ui.h("a", { class: "btn secondary", href: "#/cashflow/expenses" }, "Type your bills on Expenses \u203a") : ui.h("a", { class: "btn secondary", href: stage2.href }, `${stage2.ask} \u203a`)),
      d.taxOwed > 0.5 ? ui.h("p", { class: "small" }, `${fmt.money(d.taxOwed, cur)} of your cash is this year's federal tax on what you have earned so far, not paid yet, so it is left out of your emergency fund.`) : null,
      targetNote(),
    ));
  } else if (d.target) {
    const above = d.now - d.target;
    root.append(ui.card("Emergency fund",
      ui.h("div", { class: "fund-head" },
        ui.h("div", {}, ui.h("div", { class: "stat-value" }, d.expenses ? `${monthsOf(d.runwayMonths)} covered` : fmt.money(d.now, cur))),
        // "enough for now" is the plan's own order, not a warning: the plain pill and a calm bar (p3-liq-first-view)
        ui.h("span", { class: later ? "pill" : `pill ${d.status === "ok" ? "ok" : "warn"}` }, statusText)),
      ui.h("div", { class: "progress" }, ui.h("span", { style: { width: `${Math.round((d.fundedShare ?? 0) * 100)}%`, background: later ? "var(--muted)" : d.status === "ok" ? "var(--ok)" : d.status === "warn" ? "var(--warn)" : "var(--bad)" } })),
      later ? ui.h("p", { class: "small" }, `Your usable cash covers ${monthsOf(d.runwayMonths)} of the bills you have to pay: enough for now. Your plan puts the money left over each month on costly debt first${later.until ? `; once it is paid off (about ${monthWords(later.until)})` : "; after that"} it builds this to ${d.targetMonths} months.`) : null,
      later ? ui.row(ui.h("a", { class: "btn secondary", href: "#/debt/payoff" }, "Open my payoff plan")) : null,
      later ? null : ui.h("p", { class: "small" },
        d.status === "ok" ? `Your usable cash covers ${monthsOf(d.runwayMonths)} of the bills you have to pay; the plan aims for ${d.targetMonths}.${above > 0 ? ` About ${fmt.money(above, cur)} above the target could work harder elsewhere.` : ""}`
        : `Your usable cash covers ${monthsOf(d.runwayMonths)} of the bills you have to pay; the plan aims for ${d.targetMonths}. ${fmt.money(d.gap, cur)} more in savings gets you there.`),
      // stage 2 (spec 8.2): a range said in months only from measured spreads, or the one guess that decides it; one quiet line
      stage2 ? ui.h("p", { class: "small muted", "data-decides": "cushion" }, `${stage2.text} `, ui.h("a", { href: stage2.href, class: "lq-link" }, `${stage2.ask} \u203a`)) : null,
      goalQuestion(),
      d.taxOwed > 0.5 ? ui.h("p", { class: "small" }, `${fmt.money(d.taxOwed, cur)} of your cash is this year's federal tax on what you have earned so far, not paid yet, so it is left out of your emergency fund. `, ui.h("a", { href: "#/taxes/estimated" }, d.tax?.overdue && !d.tax.paidTyped ? `No payments typed yet: type what you paid (if none, ${fmt.money(d.tax.overdue.amount, cur)} is past due)` : d.tax?.overdue ? `${fmt.money(d.tax.overdue.amount, cur)} is past due: pay it now` : d.tax?.nextDue ? `Next payment: ${fmt.money(d.tax.nextDue.amount, cur)} by ${fmt.date(d.tax.nextDue.due)}` : "Estimated payments"), ".") : null,
      targetNote(),
    ));
  }
  if (moveCard) root.append(moveCard);
  root.append(ui.card(null, ui.row(
    ui.stat("Usable today", fmt.money(d.now, cur), [TIERS.now.desc, d.earmarked ? `${fmt.money(d.earmarked, cur)} more is set aside for goals` : null, d.taxOwed > 0.5 ? `${fmt.money(d.taxOwed, cur)} more is this year's tax, not paid yet` : null,
      // the parts add up to every cash, checking and savings account (nowAll = now + earmarked + taxOwed), the Balance sheet's total
      Math.abs(d.nowAll - d.now) >= 0.5 ? `${fmt.money(d.nowAll, cur)} in all` : null].filter(Boolean).join("; ")),
    d.oneOffs > 0 ? ui.stat("After one-time costs", fmt.money(d.nowAfterOneOffs, cur), `${fmt.money(d.oneOffs, cur)} of one-time costs are coming up${d.runwayAfterOneOffs !== null ? `: ${monthsOf(d.runwayAfterOneOffs)} of the bills you have to pay after them` : ""}`) : null,
    // (the months and the target are said once, in the card above: p3-liq-first-view took their two tiles out)
    ui.stat(TIERS.week.label, fmt.money(d.week, cur), TIERS.week.desc),
  )));
  for (const w of d.warnings) root.append(ui.notice("info", w));

  // an account a goal saves in is not counted as usable today: it goes under its own line, in the words Net worth uses for the
  // same money ("$11,500 more is set aside for goals"), so the list adds up to the figure above it (p3-months-disagree)
  const asideIds = setAsideIds(plan, d);
  const accountRow = (a) => ui.h("li", {},
    ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, a.name), ui.h("div", { class: "d" }, [typeName(a.type), a.institution].filter(Boolean).join(" · "))),
    ui.h("span", { class: "st" }, fmt.money(a.balance, cur)));
  // the three lists are one quiet part, "Where the money is" (p3-liq-first-view)
  const groups = [];
  for (const [tier, t] of Object.entries(TIERS)) {
    const rows = d.accounts.filter((a) => a.tier === tier);
    if (!rows.length) continue;
    const kept = tier === "now" ? rows.filter((a) => asideIds.has(a.id)) : [];
    const counted = rows.filter((a) => !kept.includes(a));
    groups.push(ui.h("div", { dataset: { tier } },
      ui.h("h3", { style: { margin: "0" } }, t.label),
      ui.h("p", { class: "muted small", style: { margin: "2px 0 0" } }, t.desc),
      counted.length ? ui.h("ul", { class: "page-list" }, counted.map(accountRow)) : null,
      kept.length ? ui.h("p", { class: "small", dataset: { aside: "" }, style: { margin: "14px 0 0" } }, asideWords(d, fmt, cur)) : null,
      kept.length ? ui.h("ul", { class: "page-list", dataset: { aside: "" } }, kept.map(accountRow)) : null));
  }
  if (groups.length) root.append(part(ctx, { id: "where", kind: "item", title: "Where the money is", card: true, body: groups }));
  root.append(ui.h("p", { class: "muted small" }, "Balances come from the accounts on ", ui.h("a", { href: "#/balance/net-worth", class: "lq-link" }, "Net worth"), "."), ui.row(ui.h("a", { href: "#/balance/update", class: "btn secondary" }, "Update my balances")));
  // one way on (j93): what a lost job would do to this cushion
  root.append(links(ctx, [{ href: "#/scenarios/stress-tests", ask: "What if I lost my job?", says: "Stress tests" }]));
  // scoped style for the fund headline row and the move's balance boxes
  root.append(ui.h("style", {}, ".fund-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 6px; } .fund-head .pill { margin-top: 6px; } .lq-links { display: flex; flex-direction: column; } .lq-link { display: inline-flex; align-items: center; min-height: 44px; } .lq-row { display: block; margin-top: 8px; } .lq-name { display: block; font-weight: 600; margin-bottom: 4px; } [data-aim] [data-choice='aim'] .chip { min-width: 56px; justify-content: center; }"));
}
