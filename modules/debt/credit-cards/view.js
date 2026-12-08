// modules/debt/credit-cards/view.js -- DOM only. Cards with their limit use, the cost of
// minimum payments, and whether a balance transfer pays. Simple first (docs/OPTIONAL.md): the answer and each card's line
// first; each card's other ways to pay, the 0% transfer's own figures and the free help are parts (core/ui/more.js). The
// credit score question (gap design #18) is the page's "More on this" row (links()), for every household: in sight, never
// behind a shut part (integ2 check 1, finding 3), with the score as its answer once one is kept on Your credit score.
import { compute } from "./compute.js";
import { ISSUER_FLOORS, ISSUER_SHARE } from "../../../core/math/payoff.js";
import { part, parts, rest, links } from "../../../core/ui/more.js";
import { headlineOf as scoreHeadline } from "../credit-score/compute.js";
import { rateText } from "../../balance/liabilities/view.js";

let pending = null;   // confirmation kept across the shell re-render
// the row names the page it opens ("Your credit score", its menu title), and once a score is kept the score then the name
// (va-a4, kit j84: a row that named no page left a person guessing where it went)
const SCORE = { href: "#/debt/credit-score", ask: "What is my credit score?" };
let transferOpen = false;   // "Use these numbers" was tapped: its section stays open so its green line is seen

// scoped to this page (AGENTS rule 6): the folded "Other ways to pay it off" of each card, outlined
const STYLE = `
.cc-root .page-list .ic { display: none; }
.cc-root .page-list .st { align-self: flex-start; }
.cc-root .page-list li { padding-top: 10px; padding-bottom: 10px; }
.cc-root .cc-more { margin-top: 2px; border: 1px solid var(--line); border-radius: var(--radius-sm, 10px); padding: 0 12px; }
.cc-root .cc-more .fold-body { display: flex; flex-direction: column; gap: 6px; padding: 0 0 10px; }
`;

export function render(page, ctx) {
  const { ui, fmt, store, plan } = ctx;
  const root = ui.h("div", { class: "cc-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  const cur = plan.meta.currency;
  const d = compute(plan, { today: fmt.today() });
  const monthYear = (iso) => { const t = new Date(`${String(iso).slice(0, 10)}T12:00:00`); return Number.isNaN(t.getTime()) ? String(iso) : t.toLocaleDateString(plan.meta.locale, { month: "long", year: "numeric" }); };
  const monthsText = (m) => !Number.isFinite(m) ? "never" : m < 12 ? `${m} month${m === 1 ? "" : "s"}` : `${Math.floor(m / 12)} year${Math.floor(m / 12) === 1 ? "" : "s"}${m % 12 ? ` ${m % 12} month${m % 12 === 1 ? "" : "s"}` : ""}`;
  const money = (n) => fmt.money(Math.round(n), cur);
  // what the bank asks, as a range (the floor under it is not known): years to the nearest year, a half year up, as the
  // statement's own box rounds (12 CFR 1026.7(b)(12)(i)(B)); under 2 years in months; interest to $100 (to $10 under $1,000)
  const yrs = (m) => Math.floor(m / 12 + 0.5);
  const mo = (n) => `${n} month${n === 1 ? "" : "s"}`;   // "1 month", never "1 months" (verify, 2026-11-06)
  const spanText = (q, s) => s < 24 ? (q === s ? mo(q) : `${q} to ${s} months`) : q < 24 ? `${mo(q)} to ${yrs(s)} years` : yrs(q) === yrs(s) ? `${yrs(q)} year${yrs(q) === 1 ? "" : "s"}` : `${yrs(q)} to ${yrs(s)} years`;
  const roughMoney = (n) => fmt.money(n >= 1000 ? Math.round(n / 100) * 100 : Math.round(n / 10) * 10, cur);
  const range = (a, z) => (a === z ? a : `${a} to ${z}`);
  // round 8 review (2026-11-06): one word for the bank's figure ("the minimum"), the reason it takes so long in the line itself,
  // and the card's own kind of minimum (core/math/payoff.js bankMinimum): its floor gives one figure, the whole balance no interest
  const bankLine = (c) => {
    const b = c.bank;
    if (b.kind === "full") return "The bank asks for the whole balance each month: no interest while you keep paying it in full.";
    const none = b.quick.interest < 0.5 && b.slow.interest < 0.5;
    if (b.kind === "floor") return `If you pay only the minimum (${money(b.first)} a month until the balance is under it): ${monthsText(b.quick.months)} and ${none ? "no interest" : `${money(b.quick.interest)} of interest`}.`;
    // why it is a range ("it gets smaller as you owe less") is said once, in the page's foot (va-a4, p4-credit-cards-repeats)
    const lead = b.kind === "typed" ? "If you pay only the minimum" : "If you pay only what most banks ask";
    const why = b.kind === "below-interest" ? ` (your ${money(c.minPayment)} minimum is less than this month's ${money(c.interestMonthly ?? 0)} of interest: check it on your statement)`
      : b.kind === "unmatched" ? ` (your ${money(c.minPayment)} minimum does not match a bank's usual formula)` : "";
    return `${lead}: about ${spanText(b.quick.months, b.slow.months)} and ${none ? "no interest while the rate is 0%" : `${range(roughMoney(b.quick.interest), roughMoney(b.slow.interest))} of interest`}${why}.`;
  };
  // keeping today's minimum level as the bank's drops: what it saves (the typed minimum held level, the answer key's reading)
  const keepLine = (c) => {
    const b = c.bank;
    if (!b || !c.trap || !(c.minPayment > 0) || c.paying || ["full", "floor", "below-interest"].includes(b.kind) || !Number.isFinite(c.trap.months) || !(c.trap.months < b.quick.months)) return null;
    return `Keep paying ${money(c.minPayment)} even when the minimum drops: done in ${monthsText(c.trap.months)}, ${money(c.trap.interest)} of interest, about ${range(roughMoney(b.quick.interest - c.trap.interest), roughMoney(b.slow.interest - c.trap.interest))} less.`;
  };
  // the 0% move's months and fee are an example until the person types the offer they have (d2 item 12, p4-zero-card-two-defaults)
  const example = !plan.debtPlan?.transfer;
  // the rate is in the pill from 20%: not again here; a minimum not typed is said, never "$0 a month required"
  const detailLine = (c) => !c.hasDetail ? "add the rate and payment on the Debts page" : [c.rate !== null && c.rate >= 0.2 ? null : `${rateText(fmt, c.rate)} interest`,
    c.minPayment > 0 ? `minimum this month ${money(c.minPayment)}` : "minimum not entered yet (Debts page)", c.limit ? `limit ${money(c.limit)}` : null].filter(Boolean).join(" · ");
  const transferLine = (c) => !c.transfer || c.bank?.kind === "full" || !(c.transfer.interestNow >= 0.5) ? null : c.transfer.atClear.saves > 0
    ? `0% transfer${example ? ` (an example: ${c.transfer.promoMonths} months, ${fmt.pct(d.feePct, 0)} fee)` : ""}: saves about ${money(c.transfer.atClear.saves)} over ${c.transfer.promoMonths} months if you are approved and pay ${money(c.transfer.atClear.pay)} a month.`
    : `0% transfer: does not pay; the fee is more than the ${money(c.transfer.atClear.interest)} of interest.`;

  const bestIsTransfer = (c) => !!c.carried && !!c.transfer?.atClear && c.transfer.atClear.saves > 0 && d.cards.filter((x) => x.carried && x.transfer?.atClear?.saves > 0).length === 1;
  const moreWays = (c) => {
    const keep = keepLine(c), tr = transferLine(c);
    if (!keep && !tr) return null;
    // a transfer that does not pay (its fee is more than the interest) is not offered in the title: "Keep paying more", or "Moving to a 0% card does not pay"
    const pays = !!c.transfer?.atClear && c.transfer.atClear.saves > 0;
    const title = keep && tr && pays ? "Pay more, or move this balance to a 0% card" : keep ? "Keep paying more" : pays ? "Move this balance to a 0% card" : "Moving to a 0% card does not pay";
    // one part per card (kind "item", titled for what it holds), outlined by this page's scoped .cc-more (pinned by the tests)
    // (no status beside a card's row, on any card: its title says what is in it, and the first view keeps to its words and
    // figures; d2-P18 asked for a status on each or none on any)
    const el = part(ctx, { id: `card-${c.id}`, kind: "item", title, open: bestIsTransfer(c) && tr ? true : undefined,
      body: [keep ? ui.h("div", { class: "d", style: { color: "var(--text)" } }, keep) : null, tr ? ui.h("div", { class: "d", style: { color: "var(--text)" } }, tr) : null] });
    el.className = `${el.className} cc-more`;
    return el;
  };

  if (!d.hasData) {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "Credit cards"),
      ui.h("p", { class: "lede" }, "Add a card: what you owe on it, what you pay a month and its rate. This page then shows what paying only the minimum costs, and whether moving the balance would help."),
      // opens the short debt form on Debts already set to Credit card, with a way back here after the save (d2 item 1)
      ui.row(ui.h("a", { class: "btn", href: "#/balance/liabilities?add=credit&back=debt/credit-cards" }, "Add your first card"))));
    return;
  }
  const carriedInterest = d.cards.filter((c) => c.carried).reduce((t, c) => t + (c.interestMonthly ?? 0), 0);
  // which card to put extra money on: the dearest one that is carried (highest rate first saves the most interest); not said when a
  // payoff plan with another saved order is in place, or the dearest is the only card or under 20% (review UX 2, 2026-11-07)
  // its rate as the card's own pill has it, to the tenth when it is not whole (verify 2026-11-07: a 29.9% card read "(30%)")
  const first = firstCard(d.cards, plan.debtPlan?.order);
  // highest rate first is the whole plan's order (Pay off debts), not just the cards': a loan that costs more gets the extra first, and the page says so
  let payoffDebts = [];
  try { payoffDebts = ctx.computeOf?.("debt/payoff", { today: fmt.today() })?.debts ?? []; } catch { payoffDebts = []; }
  const dearer = first ? dearerLoan(payoffDebts, d.cards, first.rate) : null;
  // the one instruction first (d2 item 9, p4-cards-hero-long): which card gets extra money; at most three figures in the hero, the
  // card limits in use one quiet row below
  const pctOf = (r) => fmt.pct(r, Math.round(r * 1000) % 10 ? 1 : 0);
  const order = dearer ? `Put extra money on ${loanPhrase(dearer.name)} first: it costs the most (${pctOf(dearer.rate)}), more than any card.` : first ? `Put extra money on ${cardPhrase(first.name)} first: it costs the most (${pctOf(first.rate)}).` : null;
  const total = `${fmt.money(d.totalBalance, cur)} on ${d.count} card${d.count === 1 ? "" : "s"}`;
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, order ?? total),
    // interest only on balances carried: a card paid in full each month is charged none (round 8 review, 2026-11-06)
    ui.h("p", { class: "lede" }, `${order ? `${total}. ` : ""}${carriedInterest >= 0.5 ? `About ${fmt.money(carriedInterest, cur)} a month goes to interest.` : "No interest is charged while each card is paid in full."}${d.utilisation !== null ? ` You use ${fmt.pct(d.utilisation, 0)} of your card limits.` : ""}`),
    dearer ? ui.h("p", { class: "muted small" }, `It is not one of the ${d.count} card${d.count === 1 ? "" : "s"} here; Pay off debts shows the full order.`) : null,
    d.missing.length ? ui.h("p", { class: "muted small" }, `No rate or payment yet: ${d.missing.join(", ")}.`) : null,
    // the next step is the card's own form, filled, with a way back here (walk 2026-11-11: an outlined button to the list)
    d.missing.length ? (() => { const c0 = d.cards.find((c) => !c.hasDetail); return ui.row(ui.h("a", { class: "btn", href: c0 ? `#/balance/liabilities/${encodeURIComponent(c0.id)}?back=debt/credit-cards` : "#/balance/liabilities" }, c0 ? `Add ${c0.name}'s rate and payment ›` : "Add them on Debts ›")); })() : null,
  ));
  // how much less gets the cards under 30% of their limits (round 4, 2026-11-02): under the list of cards, with its way on
  const limitsBody = [
    d.under && d.under.less30 > 0.5 ? ui.h("p", {}, `${fmt.money(d.under.less30, cur)} less on the cards gets you under 30% of your limits${d.under.date30 ? `: about ${monthYear(d.under.date30)} at what you pay now` : ""}${d.under.date10 && d.under.less10 > 0.5 ? `, and under 10% (best for your score) about ${monthYear(d.under.date10)}` : ""}.`) : d.under && d.under.less10 > 0.5 ? ui.h("p", {}, `Under 30% already. ${fmt.money(d.under.less10, cur)} less gets you under 10%, best for your score${d.under.date10 ? `: about ${monthYear(d.under.date10)} at what you pay now` : ""}.`) : null,
  ];
  // the way to the payoff plan and "+ Add another card" in one row with the usual gap (d2-P14: stacked, they touched); the
  // payoff plan is the page's next step, filled (va-a4, kit j66), "+ Add another card" stays outlined (R20)
  const payoffWay = d.under && d.under.less30 > 0.5 ? ui.h("a", { class: "btn", href: "#/debt/payoff" }, "Open my payoff plan") : null;
  // each card one row; past six, "N more cards" (core/ui/more.js rest)
  // a card's row: its name and what is owed on the first line, the rest full width under them (d2 item 9, p4-cards-row-layout)
  const cardRow = (c) => ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, c.name), ui.h("span", { class: "rec-value" }, fmt.money(c.balance, cur))),
      ui.h("div", {},
        ui.h("div", { class: "t" }, c.utilisation !== null ? ui.h("span", { class: `pill ${c.utilisation > 0.3 ? "warn" : "ok"}` }, `${fmt.pct(c.utilisation, 0)} of limit`) : null, c.rate !== null && c.rate >= 0.2 ? ui.h("span", { class: "pill warn" }, `${rateText(fmt, c.rate)} interest`) : null),
        c.utilisation !== null ? ui.h("div", { class: "progress", style: { margin: "6px 0 2px" } }, ui.h("span", { style: { width: `${Math.min(100, Math.round(c.utilisation * 100))}%`, background: c.utilisation > 0.3 ? "var(--warn)" : "var(--ok)" } })) : null,
        ui.h("div", { class: "d" }, detailLine(c)),
        // what you really pay first (the Debts page's payment), then the minimum-payment trap beside it
        c.paying ? ui.h("div", { class: "d", style: { color: "var(--text)" } }, `You pay ${fmt.money(c.paying.payment, cur)} a month: ${c.paying.never ? "it never ends at that payment" : `paid off ${c.paying.endDate ? `about ${monthYear(c.paying.endDate)}` : `in ${monthsText(c.paying.months)}`}${c.paying.interest ? `, ${fmt.money(c.paying.interest, cur)} of interest to come` : ""}`}.`) : null,
        // what the bank asks shrinks with the balance (round 8, 2026-11-06): that first, as a range; then today's minimum kept up
        c.bank ? ui.h("div", { class: "d", style: { color: "var(--text)", marginTop: "6px" } }, bankLine(c)) : null,
        // the other ways (keeping the payment up, a 0% transfer) fold into one outlined row per card, closed unless the transfer
        // is plainly this household's best move (the only card whose transfer pays): round 8 batch 4 follow-up, 2026-11-07
        moreWays(c)));
  root.append(ui.card("Each card",
    ...rest(ctx, { id: "cards", items: d.cards, row: cardRow, noun: "cards", one: "card", list: "records" }),
    ...limitsBody,
    // a card not on the list yet: this page had no way to add one, and nothing said where it is done (D1)
    ui.row(payoffWay, ui.h("a", { class: "btn secondary", href: "#/balance/liabilities?add=credit&back=debt/credit-cards" }, "+ Add another card")),
    d.cards.some((c) => c.bank && !["full", "floor"].includes(c.bank.kind)) ? ui.h("p", { class: "muted small" }, `Banks ask for the month's interest plus about ${fmt.pct(ISSUER_SHARE, 0)} of what you owe (at least ${money(ISSUER_FLOORS.low)} to ${money(ISSUER_FLOORS.high)}), and that gets smaller as you owe less, so the time is a range. The box called Minimum Payment Warning on your statement has your bank's own figure.`) : null,
  ));
  // a balance carried and either the cards over half full, or little left each month (under $100 after bills, saving and the debt
  // plan, Next best action) with less cash in the bank than is owed on the cards (all of it, goal money too: Liquidity's nowAll):
  // a nonprofit counselor's debt management plan is worth a call (round 8, 2026-11-06; review: not for a household that pays its
  // card in full, or one with the cash to clear it; CFPB, "What is credit counseling?")
  let spare = null, cash = null;
  try { const nb = ctx.computeOf?.("overview/next-best-action", { today: fmt.today() }); spare = nb?.ready ? nb.spare?.monthly ?? null : null; } catch { spare = null; }
  try { const lq = ctx.computeOf?.("balance/liquidity", { today: fmt.today() }); cash = Number.isFinite(lq?.nowAll) ? lq.nowAll : Number.isFinite(lq?.now) ? lq.now : null; } catch { cash = null; }
  const overHalf = d.utilisation !== null && d.utilisation > 0.5, tight = spare !== null && spare < 100 && cash !== null && cash < d.totalBalance;
  // the free help and the 0% transfer's own figures: rows of one parts card (the transfer's boxes first, then the help)
  const help = d.carried && (overHalf || tight) ? { id: "help", kind: "how", title: "If payments are too much", says: "free help", body: [
    ui.h("p", {}, "A nonprofit credit counselor can go through your budget with you and may offer a debt management plan: you make one payment a month to them, they pay the card companies, often at lower interest and fees. nfcc.org (National Foundation for Credit Counseling) and fcaa.org (Financial Counseling Association of America) can point you to one, and most work by phone or online as well as in person. Before you pay anything, check that your card companies have agreed to the plan.")] } : null;
  const out = ui.h("div");
  if (pending) { const n = ui.notice("ok", pending); out.append(n); setTimeout(() => n.remove(), 4000); pending = null; }
  // round 8 (2026-11-06): a saving that holds only if a 0% card is granted, and the limit it gives may be smaller than the debt;
  // review: when the month cannot carry what clearing the cards in time takes, say so, and what the 0% months do at today's payments
  const tp = d.transferPlan;
  const short = tp && spare !== null && spare < tp.payToClear - tp.paying - 0.5;
  const them = !tp ? "" : tp.count === 1 ? "it" : tp.count === 2 ? "both" : `all ${["three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][tp.count - 3] ?? tp.count}`;
  // nothing carried (every card paid in full): no interest for a transfer to save, so no offer to compare
  const keepOpen = transferOpen; transferOpen = false;
  // status at most 20 characters beside the title (docs/OPTIONAL.md R25): the tight month's words are in the part itself
  const transfer = d.carried ? { id: "transfer", kind: "own", title: "Moving a balance to a 0% card", says: example ? `example: ${d.promoMonths} months` : `${d.promoMonths} months, ${fmt.pct(d.feePct, 0)} fee`, open: keepOpen ? true : undefined,
    holds: ["promoMonths", "feePct"], body: [
    example ? ui.h("p", {}, `These figures use an example: ${d.promoMonths} months at 0% and a ${fmt.pct(d.feePct, 0)} fee, a common offer. Type the offer you have below.`) : null,
    ui.h("p", { class: "muted small" }, `The 0% transfer figures under each card use these months and fee, and need a card company to approve you. A 0% card usually needs good credit, and its limit may not take all ${fmt.money(d.totalBalance, cur)} you owe on cards.`),
    short ? ui.h("p", {}, `Clearing ${them} in ${d.promoMonths} months takes about ${money(tp.payToClear)} a month, ${money(tp.payToClear - tp.paying)} more than you pay on ${tp.count === 1 ? "it" : "them"} now, and your month ${spare >= 0 ? `has about ${money(spare)} to spare` : `is already about ${money(-spare)} short`}.${tp.atPay.saves > 0.5 ? ` At what you pay now (${money(tp.paying)} a month), the 0% months would save about ${roughMoney(tp.atPay.saves)} of interest and leave about ${roughMoney(tp.atPay.owedAfter)} to pay when they end.` : ""}`) : null,
    transferForm(), out] } : null;
  const more = parts(ctx, transfer, help);
  if (more) root.append(more);
  // "More on this": the credit score question with the page it opens under it, "Your credit score" (its menu title); once a
  // score is kept there, the answer then the name ("Your score: 712 · Your credit score"), as links() says a row does
  let kept = null;
  try { const cs = ctx.computeOf?.("debt/credit-score", { today: fmt.today() }); kept = cs && !cs.empty ? scoreHeadline(cs) : null; } catch { kept = null; }
  const scoreName = ctx.modules?.get?.("debt/credit-score")?.title ?? "Your credit score";
  const deeper = links(ctx, [{ ...SCORE, says: kept ? `${kept} · ${scoreName}` : scoreName }]);
  if (deeper) root.append(deeper);

  /** The two boxes and "Use these numbers": one form (a box in a part sits in a form, and its filled button is that form's
   * Save: docs/OPTIONAL.md R18, R32). The boxes' own limits (1 to 36 whole months, 0 to 10%) hold the save at the box: 600
   * months and a 150% fee were kept under "Using these numbers.", and an empty months box became 15 without a word (DP-4, D2). */
  function transferForm() {
    const form = ui.form([
      { key: "promoMonths", label: "Promotional 0% months", type: "number", whole: true, min: 1, max: 36, help: "typical offers: 12 to 21" },
      { key: "feePct", label: "Transfer fee, percent", type: "number", min: 0, max: 10, help: "typical: 3 to 5" },
    ], { promoMonths: d.promoMonths, feePct: Math.round(d.feePct * 100 * 10) / 10 }, (v) => {
      const box = (k) => form.querySelector?.(`[name="${k}"]`);
      const typed = (x) => x !== null && x !== undefined && x !== "";
      if (!typed(v.promoMonths)) return ui.fieldError(box("promoMonths"), "Type how many months the 0% lasts, like 15.");
      const months = Math.round(Number(v.promoMonths)), feePct = typed(v.feePct) ? Number(v.feePct) / 100 : 0;
      if (!(months >= 1 && months <= 36)) return ui.fieldError(box("promoMonths"), "Use a number from 1 to 36.");
      if (!(feePct >= 0 && feePct <= 0.1)) return ui.fieldError(box("feePct"), "Use a number from 0 to 10.");
      transferOpen = true;
      pending = `Using ${months} months at 0% and a ${Number((feePct * 100).toFixed(2))}% fee.`;
      store.update((p) => { p.debtPlan = { ...(p.debtPlan ?? {}), transfer: { months, feePct } }; });
    }, { submitLabel: "Use these numbers" });
    return form;
  }
}

/** A card's name inside a sentence: "the Visa card" (it ends in "card"), "Card A" (it starts with the word), "the Gold card" otherwise. */
export function cardPhrase(name) {
  const n = String(name ?? "").trim();
  if (/^card\b/i.test(n) || /\bcard\b/i.test(n) && !/card$/i.test(n)) return n;
  return /card$/i.test(n) ? `the ${n}` : `the ${n} card`;
}
/** A loan's name inside a sentence: "the Car loan"; a name that already says whose ("Pat's car loan") has no "the". */
export const loanPhrase = (name) => { const n = String(name ?? "").trim(); return /'s\b|’s\b/i.test(n) ? n : `the ${n}`; };

/**
 * The debt, not a card, that costs more than the dearest card: the highest rate among the plan's other debts with a balance (a
 * mortgage is left out as the payoff plan leaves it out of "extra money"), when it is above `cardRate`; else null.
 * `debts` are Pay off debts' own rows ({ id, name, type, balance, rate }).
 */
export function dearerLoan(debts, cards, cardRate) {
  const ids = new Set((cards ?? []).map((c) => c.id));
  const others = (debts ?? []).filter((x) => !ids.has(x.id) && x.type !== "credit" && x.type !== "mortgage" && x.balance > 0 && Number.isFinite(x.rate));
  const top = [...others].sort((a, b) => b.rate - a.rate || b.balance - a.balance)[0];
  return top && top.rate > cardRate ? top : null;
}

/** The card to put extra money on: the highest rate among cards that carry a balance, when there are two or more such cards, it is
 * 20% or more, and the saved payoff order (if any) is highest-rate-first; else null. Exported for the test. */
export function firstCard(cards, savedOrder) {
  if (["snowball", "custom"].includes(savedOrder)) return null;
  const carried = (cards ?? []).filter((c) => c.carried && c.rate !== null && c.balance > 0);
  if (carried.length < 2) return null;
  const top = [...carried].sort((a, b) => b.rate - a.rate || b.balance - a.balance)[0];
  return top.rate >= 0.2 && top.rate > carried.filter((c) => c !== top).reduce((m, c) => Math.max(m, c.rate), 0) ? top : null;
}
