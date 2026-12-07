// modules/debt/payoff/view.js -- DOM only. Pick the extra and the order; see when each debt ends. Simple first
// (docs/OPTIONAL.md): the debt-free month, the box and the order, and each debt's month on the first view; one-time
// payments and how it is worked out (each debt's figures, the three orders, the printed month-by-month plan) one tap away.
import { compute, offer as offerFor, monthByMonth, LUMP_MAX, against, againstSays, stampStart, ownWay, extraEffect } from "./compute.js";
import { rateText } from "../../balance/liabilities/view.js";
import { ORDERS } from "../../../core/math/payoff.js";
import { addMonths } from "../../../core/math/dates.js";
import { part, parts, rest, choice, links } from "../../../core/ui/more.js";
import { reportFrame, rtable, printSheet } from "../../reports/report-kit.js";

const monthYear = (iso) => { const dt = new Date(`${String(iso).slice(0, 10)}T12:00:00`); return Number.isNaN(dt.getTime()) ? String(iso) : dt.toLocaleDateString(undefined, { month: "long", year: "numeric" }); };
let pending = null;   // confirmation kept across the shell re-render
let pendingMove = null;   // "Visa card moved up to 3rd.", shown in the My own order card (where the thumb is)
let pendingLump = null;   // the green line in "One-time payments" after an add, a remove or an Undo: { added } | { removed, undo } | { putBack, r }
let lumpsOpen = false;    // "One-time payments" was just saved in: drawn open on the next draw, and no other part moves (R17)
let pendingUndo = null;  // the Undo of the last one-tap extra (d2 item 3)
let lumpShow = null;      // which of its two forms is out ("lump" | "skip"); null: the lump form while there is no line, else neither
const lumpAt = { lump: 1, skip: 1 };   // the month picked in each form, in months from now (1 = next month)
const ordinal = (n) => { const t = n % 100, u = n % 10; return `${n}${t >= 11 && t <= 13 ? "th" : u === 1 ? "st" : u === 2 ? "nd" : u === 3 ? "rd" : "th"}`; };
// the most a month this page takes: a slip of the thumb (99999999999) is refused at the box, not saved
const EXTRA_MAX = 1000000;

const monthOf = (ym) => monthYear(`${ym}-15`);
/** "$2,500 in March 2027 on the Visa card" / "$300 less in March 2027": how a one-time line is named. */
export const lumpHead = (l, money) => l.amount > 0 ? `${money(l.amount)} in ${monthOf(l.month)}${l.debtName ? ` on the ${l.debtName}` : ""}` : `${money(-l.amount)} less in ${monthOf(l.month)}`;
/**
 * One written sentence per case for a saved one-time line (docs/OPTIONAL.md R5), from compute's lumpLines (its `kind`): what
 * it does to the debt-free month and the interest, against the same plan without it.
 */
export function lumpSentence(l, money) {
  const head = lumpHead(l, money), more = l.amount > 0, cost = money(Math.round(Math.abs(l.interestDelta)));
  const now = monthYear(l.endDate), was = monthYear(l.endWithout);
  switch (l.kind) {
    case "past": return more ? `${head} is past, so the plan leaves it out. If you paid it, update the balance on Debts.` : `${head} is past, so the plan leaves it out.`;
    case "after": return `${head}: your debts are paid off before then, so it changes nothing.`;
    case "never": return more ? `${head}: at these payments the debts are still never paid off.` : `${head}: at these payments the debts would never be paid off.`;
    case "ends": return `${head}: debt-free by ${now}; without it the debts are never paid off.`;
    case "sooner": return `${head}: debt-free by ${now} instead of ${was}, about ${cost} less interest.`;
    case "later": return `${head}: debt-free by ${now} instead of ${was}, about ${cost} more interest.`;
    case "same": return more ? `${head}: still debt-free by ${now}, about ${cost} less interest.` : `${head}: still debt-free by ${now}, about ${cost} more interest.`;
    default: return more ? `${head}: still debt-free by ${now}, with less than ${money(1)} of interest saved.` : `${head}: nothing above the required payments is paid that month, so it changes nothing.`;
  }
}
/**
 * The green line after a line is saved (docs/OPTIONAL.md R7): the new answer, in one sentence per case; the line's own sentence
 * is right under it in the list, so it is not said twice.
 */
export function lumpSaved(l) {
  const now = monthYear(l.endDate);
  if (l.kind === "sooner" || l.kind === "later") return `Saved. Debt-free by ${now} now, instead of ${monthYear(l.endWithout)}.`;
  if (l.kind === "ends") return `Saved. Debt-free by ${now} now.`;
  if (l.kind === "never") return "Saved. At these payments the debts are still never paid off.";
  return `Saved. Still debt-free by ${now}.`;
}
/** The answer now, for the green line after a remove or an Undo (R7). */
const answerNow = (x) => (Number.isFinite(x.chosen.months) && x.chosen.endDate ? `Debt-free by ${monthYear(x.chosen.endDate)} now.` : "At these payments the debts are never paid off.");
/** The plain case's headline (d2 item 2, j2-F21): each debt on its own payment, as on the loan papers; three or more, the last. */
export function plainTitle(own) {
  if (own.debts.length <= 2) return own.debts.map((x) => `${x.name} gone by ${monthYear(x.endDate)}.`).join(" ");
  return `All paid off by ${monthYear(own.endDate)}`;
}
/** The move under it: each finished debt's payment kept going onto the next one, with what it saves (d2 item 2). */
export function rollWords(own, money) {
  const first = own.debts[0], tail = `debt-free by ${monthYear(own.planEnd)}${own.saves >= 1 ? ` and ${money(own.saves)} less interest` : ""}.`;
  if (own.debts.length === 2) return `When the ${first.name} is paid off, keep paying its ${money(first.payment)} onto the ${own.debts[1].name}: ${tail}`;
  return `Once a debt is paid off, keep paying its payment onto the next one: ${tail}`;
}
/** "Jul 2038": a chip's month. */
const shortMonth = (iso) => new Date(`${String(iso).slice(0, 10)}T12:00:00`).toLocaleDateString("en-US", { month: "short", year: "numeric" });
/** A one-tap extra's chip (d2 item 3): "+$100: Jul 2038, saves $7,433". */
export function chipWords(e, money, { saves = true, hide = false } = {}) {
  const m = shortMonth(e.endDate);
  return `${presetWords(e.amount, money, hide)}: ${m}${saves && e.saves >= 1 ? `, saves ${money(e.saves)}` : ""}`;
}
/** A preset's own amount ("+$50"): a choice, not a balance, so with amounts hidden it stays readable ("+50 dollars") while
 * the saving beside it is covered (d2-P15: three chips read "+$•••" and could not be told apart). */
export const presetWords = (amount, money, hide = false) => (hide ? `+${Math.round(amount).toLocaleString("en-US")} dollars` : `+${money(amount)}`);
/** The green line after a one-tap extra is saved (R7: the new answer). */
export function extraSaved(e, money, own = null) {
  if (!e) return "Saved. At these payments the debts are never paid off.";
  if (!(e.amount > 0)) return `Saved: no extra. Debt-free by ${monthYear(e.endDate)}.`;
  // under the plain case the tap also keeps each finished payment going: both parts named, and the saving against what is
  // paid now (d2-P2: "$50 more a month ... $1,878 less interest" while the interest fell by $13,988)
  if (own) {
    const kept = own.debts.length === 2 ? `the ${own.debts[0].name}'s ${money(own.debts[0].payment)} kept going` : "each finished payment kept going";
    const less = Math.round((own.interest - e.interest) * 100) / 100;
    return `Saved: ${money(e.amount)} more a month and ${kept}. Debt-free by ${monthYear(e.endDate)}${less >= 1 ? `, ${money(less)} less interest than now` : ""}.`;
  }
  return `Saved: ${money(e.amount)} more a month. Debt-free by ${monthYear(e.endDate)}${e.saves >= 1 ? `, ${money(e.saves)} less interest` : ""}.`;
}
/** The words after an Undo (d2-P4): with no plan left saved, the plain case, as the headline says it. */
export function undoneAnswer(p, today) {
  if (!p?.debtPlan?.order) {
    const o = ownWay(p, { today });
    if (o) { const t = plainTitle(o); return `Undone: back to what you pay now. ${t}${/[.]$/.test(t) ? "" : "."}`; }
  }
  return `Undone: ${answerNow(compute(p, { today }))}`;
}
/** The month chips: next month, March (most tax refunds are paid by the end of March) and December (a bonus), soonest first. */
export function monthPresets(today) {
  const m = Number(String(today).slice(5, 7)) || 1;
  const until = (target) => ((target - m + 12) % 12) || 12;   // months from this month to the next `target` month after it
  const all = [{ value: 1, label: "Next month" }, { value: until(3), label: "March (a tax refund)" }, { value: until(12), label: "December (a bonus)" }];
  return all.filter((p, i) => all.findIndex((q) => q.value === p.value) === i).sort((a, b) => a.value - b.value);
}

export function render(root, ctx) {
  // a chosen chip is drawn soft (accent tint), never like the filled button (design log 2026-11-26, j2-F15)
  { const st = ctx.ui.h("style", {}, "[data-page='debt/payoff'] .chips .chip.on { background: var(--accent-soft); color: var(--accent-ink); border-color: var(--accent); }"); st.hidden = true; root.append(st); }   // (hidden: a style still applies; read as no words)
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan, { today: fmt.today() });
  const monthsText = (m) => !Number.isFinite(m) ? "never" : m < 12 ? `${m} month${m === 1 ? "" : "s"}` : `${Math.floor(m / 12)} year${Math.floor(m / 12) === 1 ? "" : "s"}${m % 12 ? ` ${m % 12} month${m % 12 === 1 ? "" : "s"}` : ""}`;

  if (!d.hasData) {
    // two short sentences and one button to the short debt form, with the way back here (d2-P19, as its sister pages)
    const first = d.missingRows?.[0];
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "Pay off your debts"),
      ui.h("p", { class: "lede" }, d.missing.length ? `Add what you pay a month and the rate for ${d.missing.length === 1 ? `the ${d.missing[0]}` : "each debt"}. Then you see the month each one is gone.` : "Add the cards and loans you owe. You see the month each one is gone, and how to get there sooner."),
      ui.row(ui.h("a", { class: "btn", href: first ? `#/balance/liabilities/${encodeURIComponent(first.id)}?back=debt/payoff` : "#/balance/liabilities?add=credit&back=debt/payoff" }, d.missing.length ? "Add the rate and payment" : "Add your debts"))));
    return;
  }
  // The Dashboard's next move sends people here with an amount already worked out (Next best action's left-over after tax,
  // bills and saving). Until an extra has been saved, offer that amount and the date it gives, so the move is one tap.
  const nba = !d.extraSaved ? ctx.computeOf?.("overview/next-best-action", { today: fmt.today() }) : null;
  const step = nba?.ready && nba.next && (nba.next.id === "high-debt" || nba.next.id === "mid-debt") ? nba.next : null;
  const of = step ? offerFor(plan, { today: fmt.today(), amount: nba.spare.monthly, stepId: step.id }) : null;
  const offered = !!of;
  const namesOf = (ts) => ts.length === 1 ? `the ${ts[0].name}` : ts.length === 2 ? `the ${ts[0].name} and the ${ts[1].name}` : `the ${ts.length} costly debts`;
  // an extra aimed at some debts (from the offer) goes to them until they are paid off, then stops
  const aimedNames = (x) => namesOf(x.targets.map((id) => x.debts.find((y) => y.id === id)).filter(Boolean));
  const aimedEnd = (x) => x.targets.map((id) => x.chosen.debts.find((y) => y.id === id)?.endDate).filter(Boolean).sort().pop() ?? null;
  // what the month's payment is made of: the minimums, extras already set on the Debts page, and the extra chosen here
  const extraPart = (x) => x.targets.length ? `${fmt.money(x.extra, cur)} more on ${aimedNames(x)}${aimedEnd(x) ? ` until about ${monthYear(aimedEnd(x))}` : ""}` : `${fmt.money(x.extra, cur)} more from this plan`;
  const paySplit = (x) => x.alreadyExtra > 0 || x.extra > 0 ? `(${[`${fmt.money(x.required, cur)} required`, x.alreadyExtra > 0 ? `${fmt.money(x.alreadyExtra, cur)} extra set on the Debts page` : null, x.extra > 0 ? extraPart(x) : null].filter(Boolean).join(", ")})` : "(the required payments)";
  const heroTitle = ui.h("h1", {}), heroLede = ui.h("p", { class: "lede" });
  // the plain case first (d2 item 2, j2-F21): until a plan is saved here, each debt on its own payment, as on the loan papers;
  // keeping each finished payment going onto the next is offered under it as the move, with what it saves
  const own = !plan.debtPlan?.order && !d.extra && !d.targets.length && !(d.lumps ?? []).length && d.rollover.length ? ownWay(plan, { today: fmt.today() }) : null;
  // the headline and its sentence for a plan (the hero, and the printed sheet of the saved plan): at most three figures (R4)
  const heroWords = (x) => {
    const p0 = x.chosen;
    return {
      title: Number.isFinite(p0.months) ? `Debt-free ${p0.endDate ? `by ${monthYear(p0.endDate)}` : `in ${monthsText(p0.months)}`}` : "This plan never ends",
      lede: Number.isFinite(p0.months) ? `${fmt.money(x.budget, cur)} a month: ${monthsText(p0.months)} and ${fmt.money(p0.totalInterest, cur)} of interest.` : "The payments do not cover the interest on every debt. Add an extra amount below.",
    };
  };
  // the lede says which case it is (uz-z2, j1-payoffhead): the plain case says "as you pay now"; under three or more debts the
  // first one gone is named, so the headline's last date is not the only one (p4-payoff-headline-mortgage)
  const plainNow = !plan.debtPlan?.order && !d.extra && !d.targets.length && !(Array.isArray(plan.debtPlan?.lumps) ? plan.debtPlan.lumps : []).length;
  if (own) {
    const first = own.debts.length >= 3 && own.debts[0].endDate ? ` First paid off: ${own.debts[0].name}, in ${monthYear(own.debts[0].endDate)}.` : "";
    heroTitle.textContent = plainTitle(own); heroLede.textContent = `${fmt.money(d.budget, cur)} a month, as you pay now: ${fmt.money(own.interest, cur)} of interest to come.${first}`;
  } else {
    const w = heroWords(d); heroTitle.textContent = w.title;
    // (heroWords stays as it is: the printed sheet and a saved plan's hero keep their words)
    heroLede.textContent = plainNow && Number.isFinite(d.chosen.months) ? `${fmt.money(d.budget, cur)} a month, as you pay now: ${monthsText(d.chosen.months)} and ${fmt.money(d.chosen.totalInterest, cur)} of interest.` : w.lede;
  }
  let drawLists = () => {};
  let movedNow = null;   // set below, once the cards' places are on the page
  const heroEl = ui.h("section", { class: "card accent hero" }, heroTitle, heroLede,
    // each debt left out is a button to its own form on Debts (a sentence of names gave no way to fix it)
    d.missingRows.length ? ui.h("p", { class: "muted small" }, `Not in the plan yet, because ${d.missingRows.length === 1 ? "it has" : "they have"} no rate or payment: ${d.missing.join(", ")}.`) : null,
    d.missingRows.length ? ui.row(...d.missingRows.map((r) => ui.h("a", { class: "btn secondary", href: `#/balance/liabilities/${encodeURIComponent(r.id)}?back=debt/payoff` }, `Add ${r.name}'s rate and payment ›`))) : null,
  );
  root.append(heroEl);
  const out = ui.h("div");
  if (pending) {
    const u = pendingUndo;
    const n = ui.notice("ok", pending, u ? { undo: u, undone: (r) => { pending = ui.undoneWords(r, undoneAnswer(store.get?.() ?? plan, fmt.today())); pendingUndo = null; } } : {});
    out.append(n); if (!u) setTimeout(() => n.remove(), 4000); pending = null; pendingUndo = null;
  }

  // savings above a full cushion can pay the costly debt today (Next best action's `fromSavings`): say so first, with the
  // cushion that is left, and where to record it once the money is moved
  const nbAll = nba ?? ctx.computeOf?.("overview/next-best-action", { today: fmt.today() });
  const fromSav = nbAll?.ready ? nbAll.steps.find((x) => x.id === "high-debt" && x.status !== "done" && x.fromSavings > 0) : null;
  if (fromSav) root.append(ui.h("section", { class: "card" },
    ui.h("h2", {}, `Pay ${fmt.money(fromSav.fromSavings, cur)} from savings`),
    ui.h("p", {}, fromSav.detail),
    ui.row(ui.h("a", { class: "btn", href: "#/balance/update" }, "I moved it: update my balances")),
    ui.h("p", { class: "muted small" }, "Make the payment from your bank's app, then type the new balances of the savings account and the card.")));

  // the one move under the plain answer, with its one commit (uz-z2, j1-payoffhead, j1-savebtn): the left-over as other pages
  // say it ($487) beside the rounded amount put on the debt ($480, offer()'s); a name the person typed is said bare ("Credit
  // cards gone by"), never "the Credit cards is"; its button starts "Save plan", the guide's step action, and has an Undo
  const offerCard = of && !fromSav;
  if (offerCard) {
    const one = of.targets.length === 1, who = one ? of.targets[0].name : `the ${of.targets.length} costly debts`, amt = fmt.money(of.amount, cur);
    root.append(ui.h("section", { class: "card", dataset: { offer: "" } },
      ui.h("h2", {}, `Put ${amt} a month on ${one ? of.targets[0].name : "the costly debts"}`),
      ui.h("p", {}, `Of the ${fmt.money(nba.spare.monthly, cur)} left over each month after tax, bills and saving, put ${amt} on top of the required payments: ${who} gone by about ${monthYear(of.soon)}${of.now ? ` instead of ${monthYear(of.now)}` : ""}${of.interestSaved >= 1 ? `, with ${fmt.money(of.interestSaved, cur)} less interest` : ""}. Then the ${amt} is free again for your next step.`),
      ui.row(ui.button(`Save plan: ${amt} a month`, () => {
        pending = `Plan saved: ${amt} a month on ${who} until ${one ? "it is" : "they are"} paid off.`;
        let undo = null; pendingUndo = () => undo?.();
        undo = ui.undoable(store, (p) => { p.debtPlan = { ...(p.debtPlan ?? {}), extra: of.amount, order: d.order, targets: of.targets.map((x) => x.id) }; stampStart(p, fmt.today()); });
      })),
      out));
  }

  // Save plan: the path's own action (the guide's step "Your debts"), the one filled button unless paying from savings or the
  // offer holds it; under the plain case it is the move's button. Only until a plan is saved (d2-P5, d2-G4): the chips and
  // the box save at once, so once saved there is nothing left for it to do and the path's Next is the filled way on.
  const planSaved = !!plan.debtPlan?.order;
  let chipsEl = null;   // the extra's chips, with "Type my own"'s box when it is open (read at the tap, d2-P1)
  const orderWords = (o) => (d.debts.length > 1 ? `, ${ORDERS[o].toLowerCase()}` : "");   // one debt has no order (d2-P13)
  const savePlan = () => ui.button("Save plan", () => {
    // the amount comes from the box when it is open (d2-P1: leaving the box saved its 60, then this tap wrote the 0 it had
    // been drawn with): a box that cannot be read is refused at the box with its own words, and its typing kept
    const live = store.get?.() ?? plan;
    const box = chipsEl?.querySelector?.('[name="extra"]') ?? null;
    let extra = d.extra;
    if (box && String(box.value ?? "").trim() !== "") {
      if (box.checkValidity && !box.checkValidity()) { box.reportValidity?.(); return; }
      const n = ui.moneyValue(box);
      if (n === null || n === undefined || !Number.isFinite(Number(n))) { ui.fieldError(box, "Type an amount a month, like 100."); return; }
      extra = Math.min(EXTRA_MAX, Math.max(0, Math.round(Number(n) * 100) / 100));
    }
    // the box's own save got there first (the tap left the box): nothing more to write, its green line stands
    if (live?.debtPlan?.order && Math.abs((Number(live.debtPlan.extra) || 0) - extra) < 0.005) return;
    pending = own && !(extra > 0) ? `Plan saved: each finished debt's payment moves on to the next. Debt-free by ${monthYear(own.planEnd)}.` : extra > 0 ? `Plan saved: ${fmt.money(extra, cur)} a month on top of the required payments${orderWords(d.order)}.` : `Plan saved: the required payments only${orderWords(d.order)}.`;
    // an Undo on its green line, as the chips have (uz-z2, p4-payoff-saveplan-no-undo)
    let undo = null; pendingUndo = () => undo?.();
    undo = ui.undoable(store, (p) => { p.debtPlan = { ...(p.debtPlan ?? {}), extra, order: d.order }; stampStart(p, fmt.today()); });
  }, fromSav || of ? { class: "secondary" } : {});
  if (own) root.append(ui.h("section", { class: "card", dataset: { move: "" } },
    ui.h("h2", {}, "Pay them off sooner without paying more than today"),
    ui.h("p", {}, rollWords(own, (n) => fmt.money(n, cur))),
    ui.row(savePlan())));

  // one-tap extras (d2 item 3, j1-debt-one-tap): chips before the box, each with the month it gives and what it saves; a tap
  // saves at once with the green line and an Undo
  const money = (n) => fmt.money(n, cur);
  const effectOf = (amount) => extraEffect(plan, { today: fmt.today(), amount });
  const hide = !!fmt.hidden?.();
  const presets = [50, 100, 200].map((amount) => { const e = effectOf(amount); return { value: amount, label: e ? chipWords(e, money, { saves: !own, hide }) : presetWords(amount, money, hide) }; });
  // (under the plain case a chip says its month only: its saving would mix two moves, the extra and the payments kept going,
  // and the first view keeps to its eight figures, R4; the line above the chips says it in normal text and the green line
  // after the tap names both parts with the saving against what is paid now, d2-P2)
  // "None" is always in the row and lit at no extra (d2-P6: a lit "Yours: $0" took its place); under the plain case it is
  // what is paid now, so it is the one lit
  // a saved extra that is none of the three is a chip in its place, lit there (never "Yours: $480" after "+$200")
  if (d.extra > 0 && !presets.some((x) => Math.abs(x.value - d.extra) < 0.005)) {
    const e = effectOf(d.extra);
    presets.push({ value: d.extra, label: e ? chipWords(e, money, { saves: !own, hide }) : presetWords(d.extra, money, hide) });
    presets.sort((a, b) => a.value - b.value);
  }
  // with an extra saved, "None" says its month, so each chip's saving reads against a date on the row (uz-z2,
  // p4-payoff-chip-vs-headline); with none saved the headline says it
  const none = d.extra > 0 ? effectOf(0) : null;
  presets.unshift({ value: 0, label: none?.endDate ? `None: ${shortMonth(none.endDate)}` : "None" });
  const pickExtra = (v) => {
    const amount = Math.min(EXTRA_MAX, Math.max(0, Math.round(Number(v) * 100) / 100 || 0));
    // the words come from the plan as it will be saved (its order, aim and one-time payments)
    const after = structuredClone(plan); after.debtPlan = { ...(after.debtPlan ?? {}), extra: amount, order: d.order };
    pending = extraSaved(extraEffect(after, { today: fmt.today(), amount }), money, amount > 0 ? own : null);
    let undo = null; pendingUndo = () => undo?.();
    undo = ui.undoable(store, (p) => { p.debtPlan = { ...(p.debtPlan ?? {}), extra: amount, order: d.order }; stampStart(p, fmt.today()); });
  };
  const chips = choice(ctx, { id: "extra", label: "Extra each month", presets, value: d.extra || (d.extraSaved || planSaved || own ? 0 : null),
    own: { type: "money", name: "extra", label: "Extra each month", min: 0, max: EXTRA_MAX }, onPick: pickExtra });
  // a box being typed in again takes the last green line away (p4-payoff-stale-ok: it stayed beside a red box)
  chipsEl = chips;
  chips.addEventListener?.("input", () => { for (const n of out.querySelectorAll?.(".notice.ok") ?? []) n.remove(); });
  // one place says the extra (p4-payoff-two-extras): what is paid now, and the part already set on Debts
  const now = d.alreadyExtra > 0 ? "The extra you set on Debts stays; this is on top of it." : null;
  const help = d.targets.length ? `Goes to ${aimedNames(d)} until ${d.targets.length === 1 ? "it is" : "they are"} paid off, then stops.` : own ? null : d.debts.length > 1 ? "Each finished debt's payment then moves onto the next." : "Any amount helps.";
  // under the plain case, said before the chips in normal text: a chip also keeps the finished payments going (d2-P2)
  const alsoKept = own ? ui.h("p", {}, own.debts.length === 2 ? `Each of these also keeps the ${own.debts[0].name}'s payment going onto the ${own.debts[1].name}, as above.` : "Each of these also keeps the finished payments going, as above.") : null;
  // (beside the offer, Save plan is not drawn: the offer's button is the one commit, and "None" saves the no-extra plan)
  const ownRow = !own && ((!planSaved && !offerCard) || d.targets.length || d.targetsDone) ? ui.row(!planSaved && !offerCard ? savePlan() : null,
      // an aimed extra can be kept going to every debt; once its debts are paid off it can be put on the rest
      d.targets.length || d.targetsDone ? ui.button(d.targetsDone ? `Put ${fmt.money(d.extraTyped, cur)} a month on the other debts` : "Keep it going to the next debts", () => { pending = d.targetsDone ? `Plan saved: ${fmt.money(d.extraTyped, cur)} a month on the other debts.` : "Plan saved: the extra moves on to the next debt when these are paid off."; store.update((p) => { const { targets, ...others } = p.debtPlan ?? {}; void targets; p.debtPlan = others; }); }, { class: "secondary" }) : null) : null;
  const amountsBody = [now ? ui.h("p", { class: "muted small" }, now) : null, alsoKept, chips, help ? ui.h("p", { class: "muted small" }, help) : null,
    ownRow,
    d.targetsDone ? ui.h("p", { class: "muted small" }, `The debts the extra was aimed at are paid off, so the ${fmt.money(d.extraTyped, cur)} a month has stopped and is free for your next step.`) : null,
    offerCard ? null : out];
  // beside the offer the other amounts wait one tap away (uz-z2, j1-payoffhead: the chips read as rival advice); opening it
  // writes nothing, and any tap saves a plan, which ends the offer, so the card is then drawn open as before
  root.append(offerCard ? part(ctx, { id: "amounts", kind: "own", title: "Pick another amount", says: "3 amounts", card: true, body: amountsBody })
    : ui.card("Pay more each month", ...amountsBody));
  // one filled button in every household (uz-z2, S18): once a plan is saved the one-tap extras are the page's actions and save
  // at once (design log 2026-11-26 "One-tap extras on Pay off debts"); Save plan is gone once saved (d2-P5)
  if (planSaved && !fromSav && !offerCard) heroEl.dataset.noFilled = "chips";
  // the order, saved at once from its chips inside "How this is worked out" (one debt has no order to choose: not drawn)
  const pickOrder = (o) => {
    pending = `Saved: ${ORDERS[o].toLowerCase()}.`; pendingUndo = null;
    store.update((p) => { p.debtPlan = { ...(p.debtPlan ?? {}), extra: d.extra, order: o }; stampStart(p, fmt.today()); });
  };
  // "My own order", "When each debt ends" and "The three orders" follow what is typed above, as the headline does (round 8,
  // 2026-11-06: typing $150 moved only the headline to December 2029 while the list and the orders stayed on the saved $50)
  // "Each debt" (its figures) and the three orders now sit in "How this is worked out" (simple first, opt C9): they follow
  // the typing too, from inside the part
  const customHost = ui.h("div"), endsHost = ui.h("div"), eachHost = ui.h("div", { style: { display: "grid", gap: "4px" } }), ordersHost = ui.h("div", { style: { display: "grid", gap: "4px" } });
  root.append(customHost, endsHost);
  drawLists = (x) => {
    const c = x.chosen;
    // Up saves the order together with "My own order" and the amount typed above: it used to save only the order, and the
    // redraw put the Order box back on the saved order and the box on the saved amount, so the whole card vanished
    const moved = pendingMove; pendingMove = null; if (moved) movedNow = moved;
    customHost.replaceChildren(...[x.order === "custom" ? ui.card("My own order",
      ui.h("p", { class: "muted small" }, "The top debt gets the extra first. Tap Up to move a debt earlier."),
      ui.h("ul", { class: "page-list" }, c.debts.map((y, i) => ui.h("li", { dataset: { debt: y.id } },
        ui.h("span", { class: "ic" }, String(i + 1)), ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, y.name, moved?.id === y.id ? ui.h("span", { class: "pill ok" }, "moved") : null)),
        ui.h("span", { class: "st" }, i > 0 ? ui.button("Up", (ev) => {
          const keep = null;   // (the extra is saved by its own chips now; Up keeps it as it is)
          pendingMove = { id: y.id, top: ev.currentTarget.closest("li")?.getBoundingClientRect().top ?? null, text: `${y.name} moved up to ${ordinal(i)}. Plan saved with this order${keep !== null && keep !== d.extra ? ` and ${fmt.money(keep, cur)} extra a month` : ""}.` };
          store.update((p) => { const ids = c.debts.map((z) => z.id); [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]]; p.debtPlan = { ...(p.debtPlan ?? {}), customOrder: ids, order: "custom", ...(keep !== null ? { extra: keep } : {}) }; stampStart(p, fmt.today()); });
        }, { class: "secondary small", "aria-label": `Move ${y.name} up to ${ordinal(i)}` }) : null)))),
      // under the list, so the rows do not slide down under the thumb
      moved ? ui.notice("ok", moved.text) : null) : null].filter(Boolean));
    // the first view keeps one line per debt with the month it ends (six, then "N more debts"); its figures are in "Each debt"
    // a calendar mark for a debt still owed, never a green tick (p4-payoff-ticks); in the plain case each debt's own month
    const ownEnd = (y) => own?.debts.find((z) => z.id === y.id)?.endDate ?? null;
    // the row's number (soonest first under the plain case, else the order paid), never a picture (d2-P12: the calendar
    // mark drew "JUL 17" beside every month)
    const endRow = (y, i) => ui.h("li", {},
      ui.h("span", { class: "ic", "aria-hidden": "true" }, Number.isFinite(y.months) ? String(i + 1) : "⚠️"),
      ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, y.name)),
      ui.h("span", { class: "st", style: { textAlign: "right", fontWeight: "600" } }, ownEnd(y) ? monthYear(ownEnd(y)) : y.endDate ? monthYear(y.endDate) : monthsText(y.months)));
    // with a plan saved the number is the order they end too (uz-z2, p4-payoff-headline-mortgage: "1 Visa July 2028, 2 Mortgage
    // March 2039, 3 Car loan February 2030"): soonest first, a debt that never ends last; "My own order" keeps the order paid
    const byEnd = !own && planSaved && c.debts.length > 1;
    const listed = own ? [...c.debts].sort((a, b) => String(ownEnd(a)).localeCompare(String(ownEnd(b))))
      : byEnd ? [...c.debts].sort((a, b) => (Number.isFinite(a.months) ? a.months : Infinity) - (Number.isFinite(b.months) ? b.months : Infinity)) : c.debts;
    endsHost.replaceChildren(ui.card("When each debt ends",
      own ? ui.h("p", { class: "muted small" }, "Each on its own payment, as you pay now.") : byEnd ? ui.h("p", { class: "muted small" }, "Soonest first.") : null,
      ...rest(ctx, { id: "debts", items: listed, row: endRow, noun: "debts", one: "debt", list: "page-list", keep: (y) => !Number.isFinite(y.months) }),
      // the Debts and Mortgage pages give each debt's date on its own payment; say why this plan's is sooner
      ...(own ? [] : x.rollover).map((r) => ui.h("p", { class: "muted small" }, `${r.name}: ${monthYear(r.planEnd)} here because, as the other debts are paid off, their payments move to it. If you keep paying just its own payment, it ends ${monthYear(r.ownEnd)}, the date on the Debts page.`)),
    ));
    eachHost.replaceChildren(ui.h("h3", {}, "Each debt"),
      ui.h("ul", { class: "page-list" }, c.debts.map((y) => { const src = x.debts.find((z) => z.id === y.id); return ui.h("li", {},
        ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, y.name), ui.h("div", { class: "d" }, `${fmt.money(src.balance, cur)} at ${rateText(fmt, src.rate)} · ${fmt.money(src.required, cur)} a month required${src.extraSet > 0 ? ` plus ${fmt.money(src.extraSet, cur)} extra` : ""} · ${fmt.money(y.interest, cur)} interest to come · ${Number.isFinite(y.months) ? `gone in ${monthsText(y.months)}` : "never paid off"}`))); })));
    // every order within a dollar of the least interest is "least interest"; the trophy only when one order alone wins
    const least = ["avalanche", "snowball", "custom"].filter((k) => x.plans[k].totalInterest - x.plans[x.best].totalInterest < 1);
    const rowFor = (k) => { const p = x.plans[k]; return ui.h("li", {},
      ui.h("span", { class: "ic" }, least.length === 1 && k === x.best ? "🏆" : ""),
      ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, ORDERS[k], k === x.order ? ui.h("span", { class: "pill accent" }, "chosen") : null, least.includes(k) ? ui.h("span", { class: "pill ok" }, "least interest") : null), ui.h("div", { class: "d" }, Number.isFinite(p.months) ? `${monthsText(p.months)}${p.endDate ? `, by ${monthYear(p.endDate)}` : ""}` : "the debts would never be paid off")),
      ui.h("span", { class: "st" }, Number.isFinite(p.months) ? `${fmt.money(p.totalInterest, cur)} interest` : "interest keeps growing")); };
    ordersHost.replaceChildren(ui.h("h3", {}, "The three orders, same money"),
      // a tie has no winner: one sentence instead of three equal rows and a trophy
      x.tie ? ui.h("p", {}, !Number.isFinite(c.months) ? (x.debts.length === 1 ? "With one debt there is no order to choose; at this payment it would never be paid off." : "Here every order costs the same: the debts are never paid off, and the interest keeps growing.") : x.debts.length === 1 ? `With one debt there is no order to choose: ${fmt.money(c.totalInterest, cur)} of interest, debt-free ${c.endDate ? `by ${monthYear(c.endDate)}` : `in ${monthsText(c.months)}`}.` : `Here every order costs the same: ${fmt.money(c.totalInterest, cur)} of interest, debt-free ${c.endDate ? `by ${monthYear(c.endDate)}` : `in ${monthsText(c.months)}`}.${x.extra + x.alreadyExtra > 0 ? "" : " The order starts to matter once there is extra money each month."}`)
        : ui.h("ul", { class: "page-list" }, ["avalanche", "snowball", "custom"].map(rowFor)),
      // today's payments with nothing extra, each finished debt's payment moving on (compute's baseline): "with the required
      // payments only" read as paying the bank's shrinking minimum (round 8 review, 2026-11-06)
      x.baseline ? ui.h("p", { class: "muted small" }, `If you pay nothing more than today's ${x.alreadyExtra > 0 ? "payments" : "required amounts"} (each finished debt's payment moving to the next): ${Number.isFinite(x.baseline.months) ? `${monthsText(x.baseline.months)} and ${fmt.money(x.baseline.totalInterest, cur)} of interest` : "the debts would never be paid off"}.`) : null,
    );
  };
  drawLists(d);

  // ---- the optional parts: one-time payments, and how it is worked out (with the printed month-by-month plan)
  const today = fmt.today();
  const lines = d.lumpLines ?? [];
  const lumpHost = ui.h("div", { style: { display: "grid", gap: "12px" } });
  drawLumps(ctx, { d, lines, host: lumpHost, today, money });
  const sheetHost = ui.h("div");
  const printPlan = () => {
    const rows = monthByMonth(d, today), title = "Your debt payoff plan, month by month", words = heroWords(d);
    const { wrap, sheet } = reportFrame(ui, { title });
    // on the screen the sheet is not shown (it is drawn for the printer only); scoped to this page's own class
    wrap.className = `${wrap.className} po-print`;
    wrap.append(ui.h("style", {}, ".po-print { display: none; } @media print { .po-print { display: block !important; } }"));
    const cols = [{ label: "Month", get: (r) => monthOf(r.month) }, { label: "Paid", num: true, get: (r) => money(r.paid) }, { label: "Interest", num: true, get: (r) => money(r.interest) },
      ...(lines.length ? [{ label: "One-time", num: true, get: (r) => (r.once ? money(r.once) : "") }] : []),
      ...d.chosen.debts.map((y) => ({ label: y.name, num: true, get: (r) => money(r.balances[y.id] ?? 0) })), { label: "Left to pay", num: true, get: (r) => money(r.total) }];
    sheet.append(ui.h("h1", {}, title), ui.h("p", { class: "rp-sub" }, `From your plan on ${fmt.date(today)}.`), ui.h("p", { class: "rp-lead" }, `${words.title}. ${words.lede}`),
      lines.length ? ui.h("ul", { class: "rp-list" }, lines.map((l) => ui.h("li", {}, lumpSentence(l, money)))) : null,
      rtable(ui, cols, rows),
      ui.h("p", { class: "rp-foot" }, "Each month every debt is charged its balance × its yearly rate ÷ 12, every debt gets its own payment, and the rest goes to the first debt in the order. The balances are what is left after that month's payments."));
    sheetHost.replaceChildren(wrap);
    if (typeof window !== "undefined" && typeof window.print === "function") printSheet(title, sheet);
  };
  // against the plan (gap #29): what is owed now beside what the saved plan said by now, once a month has gone by since it was
  // first saved; the row is not drawn before then
  const ag = against(plan, { today });
  const againstBody = () => {
    if (!ag) return [];
    const dayOf = (iso) => { const dt = new Date(`${String(iso).slice(0, 10)}T12:00:00`); return Number.isNaN(dt.getTime()) ? String(iso) : dt.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" }); };
    const since = dayOf(ag.since);
    const restart = ui.row(ui.button("Start counting from today", () => {
      pending = "Counting from today. Update your balances next month to see how you are doing against the plan.";
      store.update((p) => { stampStart(p, fmt.today(), { again: true }); });
    }, { class: "secondary" }));
    if (ag.waiting) return [ui.h("p", {}, `Update your balances to see how you are doing against this plan since ${since}.`),
      ui.row(ui.h("a", { class: "btn secondary", href: "#/balance/update" }, "Update my balances ›")), restart];
    const months = (n) => `${n} month${n === 1 ? "" : "s"}`;
    const how = (x) => x.more ? "more than at the start" : x.ahead > 0 ? `about ${months(x.ahead)} ahead` : x.ahead < 0 ? `about ${months(-x.ahead)} behind` : "on track";
    const t = ag.total;
    const lead = t.more ? `You owe ${money(t.owedNow)}, more than when you started counting on ${since}.`
      : `You owe ${money(t.owedNow)}. Your plan said ${money(t.planned)} by now: ${how(t)}.`;
    return [
      ui.h("p", {}, lead),
      ag.debts.length > 1 ? ui.h("ul", { class: "records" }, ag.debts.map((x) => ui.h("li", { dataset: { debt: x.id } },
        ui.h("div", {}, ui.h("strong", {}, x.name), ` ${money(x.owedNow)}`),
        ui.h("div", { class: "muted small" }, x.nowDate === today ? `The plan said ${money(x.planned)} by now: ${how(x)}.` : `Owed on ${dayOf(x.nowDate)}; the plan said ${money(x.planned)} by then: ${how(x)}.`)))) : null,
      ag.left.length ? ui.h("p", { class: "muted small" }, `Not counted: ${ag.left.map((x) => x.name).join(", ")} (no balance from ${since} or before).`) : null,
      ui.h("p", { class: "muted small" }, `Counted from ${since}, with the plan as it is saved now and today's payments. The latest balance you typed for each debt is what you owe now.`),
      restart,
    ].filter(Boolean);
  };
  root.append(parts(ctx,
    { id: "lumps", kind: "own", title: "One-time payments", ...(lines.length ? { set: lines.length } : { says: "none yet" }), open: lumpsOpen, holds: ["lumpAmount", "skipAmount", "lumpDebt"], body: [lumpHost] },
    ag && { id: "against", kind: "item", title: "Against your plan", says: againstSays(ag), body: againstBody() },
    { id: "how", kind: "how", says: d.debts.length > 1 ? "3 orders" : "the sums", body: [
      ui.h("ol", { style: { margin: "0", paddingLeft: "20px", display: "grid", gap: "6px" } },
        ui.h("li", {}, "Each month every debt is charged its balance × its yearly rate ÷ 12."),
        ui.h("li", {}, "Every debt gets its own payment."),
        ui.h("li", {}, "The rest (the extra, and the payment of each debt already paid off) goes to the first debt in your order."),
        ui.h("li", {}, "A one-time payment goes to the debt you picked, or the first in your order; a month you pay less holds back only what is above the debts' own payments.")),
      eachHost, d.debts.length > 1 ? ordersHost : null,
      // the order is chosen here, beside what each one costs (d2 item 2: one tap away; one debt has none to choose)
      d.debts.length > 1 ? ui.h("div", { class: "field" }, ui.h("span", { class: "field-label" }, "Pay in this order"),
        choice(ctx, { id: "order", label: "Pay in this order", presets: Object.entries(ORDERS).map(([value, label]) => ({ value, label })), value: d.order, onPick: pickOrder }),
        ui.h("small", { class: "help" }, "Highest rate first costs the least; smallest balance first gives quick wins.")) : null,
      ui.row(ui.button("Print the month-by-month plan", printPlan, { class: "secondary" })),
    ] }));
  lumpsOpen = false;
  root.append(sheetHost);
  // the deeper pages, each row the question it answers: the two that fit these debts (the first view stays short)
  const hasType = (t) => d.debts.some((x) => x.type === t);
  // each row names its page as the menu does (uz-z2, S17); beside the offer, where else the spare money could go comes first
  // (a third row only then: without the offer two rows keep the family's first view inside its words)
  const titleOf = (id, fallback) => ctx.modules?.get?.(id)?.title ?? fallback;
  const deeper = links(ctx, [
    offerCard && { href: "#/overview/next-best-action", ask: "Where else could the spare money go?", says: titleOf("overview/next-best-action", "What to do with spare money") },
    hasType("credit") && { href: "#/debt/credit-cards", ask: "What does paying only the minimum on a card cost?", says: titleOf("debt/credit-cards", "Credit cards") },
    hasType("mortgage") && { href: "#/debt/mortgage", ask: "What would paying the mortgage faster save?", says: titleOf("debt/mortgage", "Mortgage") },
    { href: "#/debt/ratios", ask: "How would a lender see these debts?", says: titleOf("debt/ratios", "What lenders see") },
  ].filter(Boolean).slice(0, offerCard ? 3 : 2));
  if (deeper) root.append(deeper);
  // the moved debt stays under the thumb: the page scrolls by the row it climbed, so a second Up moves the same debt again
  // (two quick taps used to land on the debt that slid down and put the order back)
  if (movedNow) {
    const li = customHost.querySelector(`li[data-debt="${CSS.escape(movedNow.id)}"]`);
    if (li && movedNow.top !== null) { const dy = li.getBoundingClientRect().top - movedNow.top; if (Math.abs(dy) > 2) window.scrollBy(0, dy); }
    li?.querySelector("button")?.focus({ preventScroll: true });
  }
}

/**
 * "One-time payments" (gap #3): the saved lines, each with what it does, and two short forms: a lump sum on top (when, how
 * much; which debt under "More details (optional)") and a month you can't pay the extra (when, how much less). One form is
 * out at a time; with lines saved both wait behind outlined buttons. Saving keeps the part open with a green line that names
 * the new debt-free month (docs/OPTIONAL.md R7, R17); a removed line can be put back with Undo.
 */
function drawLumps(ctx, { d, lines, host, today, money }) {
  const { ui, store } = ctx;
  const note = (() => {
    const p = pendingLump; pendingLump = null;
    if (!p) return null;
    if (p.added) { const l = lines.find((x) => x.id === p.added); return l ? ui.notice("ok", lumpSaved(l)) : null; }
    if (p.removed) return ui.notice("ok", `Removed: ${p.removed}. ${answerNow(d)}`, p.undo ? { undo: p.undo, undone: (r) => { pendingLump = { putBack: p.removed, r }; lumpsOpen = true; } } : {});
    if (p.putBack) return ui.notice("ok", ui.undoneWords(p.r, `Put back: ${p.putBack}. ${answerNow(d)}`));
    return null;
  })();
  const save = (entry) => {
    pendingLump = { added: entry.id }; lumpsOpen = true; lumpShow = null; lumpAt.lump = 1; lumpAt.skip = 1;
    store.update((p) => { const dp = p.debtPlan ?? {}; p.debtPlan = { ...dp, lumps: [...(Array.isArray(dp.lumps) ? dp.lumps : []), entry] }; stampStart(p, today); });
  };
  const remove = (l) => {
    const head = lumpHead(l, money);
    lumpsOpen = true; pendingLump = { removed: head };
    const undo = ui.undoable(store, (p) => {
      const dp = p.debtPlan ?? {};
      const left = (Array.isArray(dp.lumps) ? dp.lumps : []).filter((x, i) => String(x?.id ?? `lump-${i}`) !== l.id);
      const { lumps, ...others } = dp; void lumps;
      p.debtPlan = left.length ? { ...others, lumps: left } : others;
    });
    if (undo) pendingLump = { removed: head, undo };
  };
  // "When": three chips (next month, a tax refund, a bonus) and "Type my own" (months from now); the month it is, under them
  const when = (kind) => {
    // data-no-keep: the "Type my own" box is used up when its month is picked (the chips are drawn again without it), so
    // wave 1 must not keep its typing as "not saved yet" (seen in the walk of 2026-11-13)
    const holder = ui.h("div", { style: { display: "grid", gap: "6px" }, dataset: { noKeep: "" } });
    const draw = () => holder.replaceChildren(
      choice(ctx, { id: `${kind}At`, label: "When", presets: monthPresets(today), value: lumpAt[kind],
        own: { type: "number", name: `${kind}At`, label: "How many months from now (1 is next month)", min: 1, max: 360, whole: true, show: (v) => monthYear(addMonths(today, Number(v))) },
        onPick: (v) => { lumpAt[kind] = Math.min(360, Math.max(1, Math.round(Number(v)) || 1)); draw(); } }),
      ui.h("small", { class: "help" }, `In ${monthYear(addMonths(today, lumpAt[kind]))}.`));
    draw();
    return ui.h("div", { class: "field" }, ui.h("span", { class: "field-label" }, "When"), holder);
  };
  let show = lumpShow ?? (lines.length ? null : "lump");
  const close = () => { show = lumpShow = lines.length ? null : "lump"; drawWays(); };
  // the amount is asked for only by this optional form, inside a shut part: no `required` (docs/OPTIONAL.md R9 item 9 keeps a
  // box the answer needs out of a shut part; this one the answer never needs). An empty amount is held at the box with the
  // same words, the part opens around it, and nothing is saved.
  const lumpForm = ui.form([
    { key: "lumpAmount", label: "How much", type: "money", min: 1, max: LUMP_MAX },
    { key: "lumpDebt", label: "Which debt it goes to", type: "select", more: true, options: [{ value: "", label: "The next one in your order" }, ...d.chosen.debts.map((y) => ({ value: y.id, label: y.name }))], help: "Once that debt is paid off, the rest goes to the next one." },
  ], {}, (v) => {
    const amount = Math.round((Number(v.lumpAmount) || 0) * 100) / 100;
    if (!(amount > 0)) return ui.fieldError(lumpForm.querySelector?.('[name="lumpAmount"]'), "Type the amount, like 2,500.");
    save({ id: ui.uid(), month: String(addMonths(today, lumpAt.lump)).slice(0, 7), amount, debtId: v.lumpDebt || "" });
  }, { submitLabel: "Add this payment", ...(lines.length ? { onCancel: close } : {}) });
  lumpForm.prepend(when("lump"));
  const skipForm = ui.form([
    { key: "skipAmount", label: "How much less than usual", type: "money", min: 1, max: LUMP_MAX, help: "The debts' own payments are always paid." },
  ], {}, (v) => {
    const amount = Math.round((Number(v.skipAmount) || 0) * 100) / 100;
    if (!(amount > 0)) return ui.fieldError(skipForm.querySelector?.('[name="skipAmount"]'), "Type how much less, like 300.");
    save({ id: ui.uid(), month: String(addMonths(today, lumpAt.skip)).slice(0, 7), amount: -amount, debtId: "" });
  }, { submitLabel: "Save this month", onCancel: close });
  skipForm.prepend(when("skip"));
  // (no display style on these two: a style would beat the `hidden` that folds the one not in use)
  const lumpBox = ui.h("div", {}, ui.h("h3", { style: { margin: "0 0 8px" } }, "Put a lump sum on a debt"), lumpForm);
  const skipBox = ui.h("div", {}, ui.h("h3", { style: { margin: "0 0 8px" } }, "A month you can't pay the extra"), skipForm);
  const ways = ui.h("div", { class: "row" });
  const drawWays = () => {
    lumpBox.hidden = show !== "lump"; skipBox.hidden = show !== "skip";
    ways.replaceChildren(...[
      show !== "lump" ? ui.button(lines.length ? "+ Add another lump sum" : "Put a lump sum on a debt", () => { show = lumpShow = "lump"; drawWays(); }, { class: "secondary" }) : null,
      show !== "skip" ? ui.button("A month you can't pay the extra", () => { show = lumpShow = "skip"; drawWays(); }, { class: "secondary" }) : null,
    ].filter(Boolean));
  };
  drawWays();
  host.append(...[note,
    lines.length
      ? ui.h("ul", { class: "records" }, lines.map((l) => ui.h("li", { dataset: { lump: l.id } },
        ui.h("div", {}, lumpSentence(l, money)),
        ui.h("div", { class: "rec-foot" }, ui.h("span", {}, ""), ui.h("div", { class: "rec-actions" }, ui.button("Remove", () => remove(l), { class: "secondary small", "aria-label": `Remove ${lumpHead(l, money)}` }))))))
      : ui.h("p", { class: "muted small" }, "A tax refund or a bonus paid on top once ends the debts sooner; a month you can't pay the extra moves the date later."),
    lumpBox, skipBox, ways].filter(Boolean));
}
