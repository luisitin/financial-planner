// modules/taxes/federal/view.js -- DOM only. Simple first (docs/OPTIONAL.md; opt C3, the rule's first page): the answer
// (what happens in April, or what is overdue now), one sentence with the year's tax and what is already being paid toward
// it, and the page's one action. Then five quiet rows: "N more numbers" (the rates and the taxable income), the three
// forms ("Figures the plan cannot see", with what the plan already knows under its boxes; "Itemized deductions"; "Year and
// people") and "How this is worked out" (the walk, what the estimate leaves out, where the tables come from); then "More on
// this". The alternative minimum tax ("a second tax check") sits in "N more numbers"; when it adds to the tax the answer says
// so in one line. Empty boxes (smart guesses C11): "Federal tax withheld so far" shows in gray what an empty box already counts
// (the paychecks so far); the itemized boxes name the plan's own figures in their help, and when itemizing those would pay,
// the first view says how much (blanks.js).
import { compute, ratePct, partnersAnswer } from "./compute.js";
import { withheldSoFar, fromPlan as planFigures, planSentence, hintSentence, helpFor } from "./blanks.js";
import { known } from "./known.js";
import { taxAnswer, fullSteps } from "../withholding/compute.js";
import { compute as computeEstimated, asksFirst } from "../estimated/compute.js";
import { ASK } from "../estimated/view.js";
import { FILING_STATUSES } from "../../../core/math/tax.js";
import { isYou, nameIn, nameOf, NameOf, verbFor } from "../../../core/words.js";
import { parts, links } from "../../../core/ui/more.js";
import { summary as minimumTaxSummary, sentence as mtSentence, pushSentence, rowsOf as mtRows, returnRows as mtReturnRows, howSays, heroLine, optionsLine, isoSpreadOf, MT_LEAD, MT_HEADING } from "./minimum-tax.js";

// what the last save was, kept for the redraw the shell makes after it: { part (the part saved in, or null), said, head
// (the headline then), total (the tax then) }. The saved part stays open with its green line (R17); the line names the
// new answer when the headline changed (R7)
let pending = null;

const lowFirst = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);
const upFirst = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
// a try at the next save that the kit refuses (a box held back: "Use $0 or more.") takes the last save's green line away at
// once, so a refused try never reads as saved (critic, opt C3: the two lines stood together for up to 4 s)
const refusedEnds = (form, green) => { if (green) form.addEventListener("invalid", () => green.remove(), true); };

/** Under the question (uk/k6, p9-overdue-on-nothing): why it is asked, in one idea; never "overdue", "behind" or "late". */
export const ASK_LEDE = "A pension, an IRA withdrawal or a paycheck often has some taken out. Until we know, we can't say what is left to pay.";

/**
 * answerFor(a, { money, date }) -> { case, head, now, lede, more }: the page's answer, one written sentence per case
 * (docs/OPTIONAL.md R3 to R5): the headline, the same headline as the green line after a save says it ("You would now owe
 * ..."), and the sentence under it. `a`: { year, hasIncome, total (the year's federal tax; below 0 when credits come back),
 * owes (what is left to pay in April, below 0 a refund; null when what the pay takes out is not known), gross (the year's
 * income), paidBy (what is already being paid toward the tax, a sentence without its full stop), retWords (filing
 * separately: each return's own refund or bill, else ""), sched ({ behind, next: { amount, due } | null, later }: estimates
 * still to pay with no pay to take them from, else null), holdBack ({ amount, whole }: tax a retiree can have held back from
 * an IRA withdrawal, else null), ask (true: nothing withheld or paid is typed and the plan sees none, the condition
 * Estimated payments asks on: its compute's asksFirst) }.
 * `lede` is one idea of about 25 words (p9-hero-density-everywhere); `more` (or null) is the rest, said at the top of the shut
 * part "How this is worked out".
 */
export function answerFor(a, { money, date }) {
  const { year, total, owes, paidBy } = a;
  const taxWords = total < -0.5 ? `No federal tax for ${year}: about ${money(-total)} of credits come back` : total < 0.5 ? `No federal tax for ${year}` : `About ${money(total)} of federal tax for ${year}`;
  const typeIt = "type it under Figures the plan cannot see, below.";
  const rest = (s) => (s.later ? ", and the Estimated payments page has the rest of the year" : ", and the rest when you file");
  // the year's tax and what is already paid toward it; after "credits come back" (a colon already in it) as two sentences
  const andPaid = total < -0.5 ? `${taxWords}. ${paidBy}.` : `${taxWords}, and ${lowFirst(paidBy)}.`;
  if (!a.hasIncome) return { case: "start", head: `Federal tax for ${year}`, now: `Federal tax for ${year}`,
    lede: "Add what you earn first, then this page works out your tax. Type your pay here, or add all your income on the Income page.", more: null };
  // nothing about tax withheld or paid is known: Estimated payments' question, never a bill built on a $0 nobody typed
  // (uk/k6, p9-overdue-on-nothing; design log 2026-11-26 "Ask before saying behind")
  if (a.ask) return { case: "ask", head: ASK, now: ASK, lede: ASK_LEDE, more: `${taxWords}. ${paidBy}.` };
  // two unmarried partners (Pub. 501: each files their own return): each one's own April and figures, person by person, or each
  // return's tax when the paychecks are not known; never a figure for the two of them together (j2-F35)
  if (a.partners) { const w = partnersAnswer(a.partners.each, { year, money, rets: a.partners.rets }); return { case: w.case, head: w.head, now: w.now, lede: w.lede, more: null }; }
  if (a.retWords) return { case: "split", head: upFirst(a.retWords), now: `Now ${a.retWords}`,
    lede: `${taxWords}, the two returns added up. ${paidBy}.`, more: "Filing separately, each return settles on its own: one return's refund cannot pay the other's bill." };
  if (owes === null) return total < -0.5
    ? { case: "credits", head: taxWords, now: `Now ${lowFirst(taxWords)}`, lede: `What comes back in April depends on the tax taken out of your pay: ${typeIt}`, more: null }
    : { case: "unknown", head: `Your federal tax for ${year} is about ${money(total)}`, now: `Your federal tax for ${year} is now about ${money(total)}`,
      lede: `What you would owe or get back in April depends on the tax taken out of your pay: ${typeIt}`, more: null };
  if (Math.abs(owes) < 500) {
    if (total < 0.5) return { case: "nothing", head: `No federal tax to pay for ${year}`, now: `Now no federal tax to pay for ${year}`,
      lede: owes <= -0.5 ? `Your deductions and credits cover the tax on your ${money(a.gross)} of income, and about ${money(-owes)} comes back in April.`
        : `Your deductions and credits cover the tax on your ${money(a.gross)} of income.`, more: null };
    const head = owes >= 0.5 ? `You would owe about ${money(owes)} in April` : owes <= -0.5 ? `You would get about ${money(-owes)} back in April` : "Nothing to pay or get back in April";
    const now = owes >= 0.5 ? `You would now owe about ${money(owes)} in April` : owes <= -0.5 ? `You would now get about ${money(-owes)} back in April` : "Now nothing to pay or get back in April";
    return { case: "right", head, now, lede: `${andPaid} That is about right.`, more: "About right means within a few hundred dollars of the tax, either way." };
  }
  // what is left to pay and by when, in one sentence; the year's tax and what is already paid toward it go to `more`
  const s = a.sched;
  if (owes > 0 && s && s.behind > 0.5) return { case: "overdue", head: `${money(s.behind)} of tax is overdue now`, now: `${money(s.behind)} of tax is overdue now`,
    lede: `You still owe about ${money(owes)}: ${money(s.behind)} is overdue now${s.next ? `, ${money(s.next.amount)} is due by ${date(s.next.due)}` : ""}${rest(s)}.`, more: `${taxWords}. ${paidBy}.` };
  if (owes > 0 && s && s.next) return { case: "due", head: `${money(s.next.amount)} of tax is due by ${date(s.next.due)}`, now: `Now ${money(s.next.amount)} of tax is due by ${date(s.next.due)}`,
    lede: `You still owe about ${money(owes)}: ${money(s.next.amount)} is due by ${date(s.next.due)}${rest(s)}.`, more: `${taxWords}. ${paidBy}.` };
  const hb = a.holdBack;
  if (owes > 0 && hb) return { case: "holdback", head: `You still owe about ${money(owes)} of tax for ${year}`, now: `Now about ${money(owes)} of tax is still to pay for ${year}`,
    lede: `Ask the IRA firm to hold back about ${money(hb.amount)} of tax from a withdrawal before December 31.`,
    more: `${andPaid} Tax held back counts as paid through the whole year, so the quarters already past are covered too${hb.whole > hb.amount + 50 ? ` (that is enough to avoid the penalty; about ${money(hb.whole)} leaves nothing to pay in April)` : ""}.` };
  if (owes > 0) return { case: "owe", head: `You would owe about ${money(owes)} in April`, now: `You would now owe about ${money(owes)} in April`, lede: andPaid, more: null };
  return { case: "back", head: `You would get about ${money(-owes)} back in April`, now: `You would now get about ${money(-owes)} back in April`, lede: andPaid, more: null };
}

export function render(root, ctx) {
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan, { today: fmt.today() });
  const just = pending; pending = null;
  // the page's figures: the answer keys' return (d.result, d.steps: untouched) with what the plan already knows put in, one
  // step at a time (known.js: this year's IRA and 401(k) withdrawals, stock pay, a business at its profit, rentals after
  // costs, the IRA deduction as the income limits allow it, student loan interest). The answer, the numbers, the walk and the
  // sources all read it, so the taxable income and the bracket are the return's own (round 8, freelancer-4: "22%" for a 12% return)
  const k = known(plan, { today: fmt.today() }, d);
  const r = k.result;
  const money = (n) => fmt.money(n, cur);
  // two unmarried partners on two Single returns: "Your own returns", never "Single" for the two of them (critic b3-P9)
  const twoOwn = !!d.partners?.separate;
  const statusLabel = twoOwn ? "Your own returns" : FILING_STATUSES.find((s) => s.id === d.filingStatus)?.label ?? "Single";
  // refund or owe: the year's tax against what the paychecks take out by December (typed on Withholding check, else
  // estimated from pay) and the estimated payments: the same answer as Withholding check, Estimated payments and Quick answers
  // any income counted, the plan's withdrawals included (known.js hasIncome), not the Income page alone (round 8 review: a
  // retiree living on IRA withdrawals read "Nothing on the Income page yet" above 6,953 of tax)
  const hasIncome = k.hasIncome;
  const ans = hasIncome ? taxAnswer(plan, { today: fmt.today() }) : null;
  // the whole year's federal tax, self-employment tax included (the same total as Withholding check, Quick answers and
  // Needs attention), and the walk that ends at it; d.result stays the income tax the answer keys check
  const full = fullSteps(plan, d, { today: fmt.today() }, k);
  const total = full.total;
  // no pay at all (a freelancer): nothing is withheld, so what is still to pay is known from the estimates paid alone
  const noPay = !(r.income.wages > 0);
  const owes = ans && (ans.from !== "none" || noPay) ? ans.balance : null;
  // filing separately, each return settles on its own: one return's refund cannot pay the other's bill (withholding
  // byReturn; Review 2026-11-06: "you would get about $540 back" while Bo's own return owed 1,660)
  const rets = owes !== null && Array.isArray(ans.returns) && ans.returns.length > 1 ? ans.returns : null;
  // a return with no paycheck figure has the verdict "unknown"; the answer only gets here with withholding known (typed or
  // estimated) or with no pay at all (nothing withheld), so its balance is known: read it (Review 2026-11-06, verifier: two
  // self-employed spouses each owing thousands read "Gus's is about right, and Hal's is about right")
  const verdictOf = (x) => (x.verdict !== "unknown" ? x.verdict : Math.abs(x.balance) < 500 ? "about right" : x.balance > 0 ? "owe" : "refund");
  const retWords = rets ? rets.map((x) => verdictOf(x) === "owe" ? `${nameIn(x.name)} would owe about ${money(x.balance)}` : verdictOf(x) === "refund" ? `${nameIn(x.name)} would get about ${money(-x.balance)} back` : `${isYou(x.name) ? "yours" : nameOf(x.name)} is about right`).join(", and ") : "";
  const oweMost = rets ? Math.max(...rets.map((x) => x.balance)) : owes;
  // no pay and estimates needed (a freelancer, a retiree): what Estimated payments says is behind now and due next, not one
  // April figure (round 8, freelancer-4: "about $11,898 still to pay in April" while $6,731 was already past due)
  let est = null;
  if (hasIncome) { try { est = computeEstimated(plan, { today: fmt.today() }); } catch { est = null; } }
  const es = owes !== null && noPay && !rets ? est : null;
  // nothing withheld or paid typed and none the plan can see: the question Estimated payments asks, on the same condition
  // (its compute's asksFirst), so the two pages never have one asking while the other says overdue (uk/k6, p9-overdue-on-nothing)
  const asking = hasIncome && asksFirst(plan, est);
  const sched = es && es.needsEstimates && es.remaining > 0.5 && !es.holdBack ? es : null;
  const laterQuarters = sched?.nextDue ? sched.quarters.filter((q) => q.due > sched.nextDue.due).length : 0;
  // stock vesting this year: the employer holds back tax from it, inside `projected` (withholding withholdingEstimate)
  const stockHeld = Number(ans?.stock) || 0;
  // nothing withheld: "out of pay" for someone with a business; a retiree's pension or IRA may have tax held back the plan
  // has not been told about (typed under "Federal tax withheld so far")
  // "No, none" answered (withheld 0, typed): said as the person's answer, not as something still to enter (uk/k6)
  const saidNone = plan.taxes?.thisYear?.withheldTyped === true && !(Number(plan.taxes.thisYear.withheld) > 0);
  const noneHeld = full.se ? "No tax is taken out of your pay" : saidNone ? "You said no tax is taken out" : "You have not entered any tax withheld";
  const paidBy = !ans ? "" : ans.from === "none" ? (ans.paid > 0 ? `${noneHeld}. You have paid ${money(ans.paid)} in estimates so far` : full.se || saidNone ? `${noneHeld}, and you have not entered any estimated payments yet` : `${noneHeld} or any estimated payments yet`)
    : `${ans.from === "typed" ? "The paychecks take out" : "Your paychecks take out about"} ${money(ans.projected)} by December${ans.from === "paycheck" ? ` (estimated from your pay${stockHeld >= 0.5 ? `, with about ${money(stockHeld)} held back from the stock as it vests` : ""})` : ans.from === "mixed" ? " (partly estimated from pay)" : stockHeld >= 0.5 ? `, with about ${money(stockHeld)} held back from the stock as it vests` : ""}${ans.paid > 0 ? ` and ${money(ans.paid)} is already paid` : ""}`;
  // unmarried partners: each one's own return (full.returns: a business's self-employment tax on its owner's) and, with the
  // paychecks known, each one's own April (withholding byReturn on the two Single returns)
  const pt = hasIncome && d.partners ? d.partners : null;
  const ptRets = pt?.separate ? (Array.isArray(full.returns) && full.returns.length > 1 ? full.returns.map((x) => ({ name: x.name, tax: Number(x.total) || 0 })) : (r.separate ?? []).map((x) => ({ name: x.name, tax: x.totalTax }))) : null;
  const answer = answerFor({ year: d.year, hasIncome, ask: asking, total, owes, gross: r.income.gross, paidBy, retWords, partners: pt ? { each: ptRets?.length > 1 ? ptRets : null, rets: rets ? rets.map((x) => ({ name: x.name, tax: Number(x.tax) || 0, withheld: Number(x.withheld) || 0, balance: x.balance, verdict: verdictOf(x) })) : null } : null,
    sched: sched ? { behind: sched.behind, next: sched.nextDue ? { amount: sched.nextDue.amount, due: sched.nextDue.due } : null, later: laterQuarters > 0 } : null,
    holdBack: es?.holdBack ? { amount: es.holdBack.amount, whole: es.holdBack.whole } : null }, { money, date: fmt.date });
  const head = answer.head;
  // the green line after a save names the new answer (R7): the headline when it changed, else the tax when that did
  const said = just ? (just.plain ? just.said : head !== just.head ? `${just.said} ${answer.now}.`
    : hasIncome && Math.abs(total - just.total) >= 0.5 ? `${just.said} ${total < -0.5 ? `No federal tax for ${d.year} now: about ${money(-total)} of credits come back.` : `Federal tax for ${d.year} is now about ${money(total)}.`}`
    : just.said) : null;
  const green = () => {
    const n = ui.notice("ok", said);
    // "No, none" is taken back from its green line: the year's figures go back as they were, and the page asks again
    if (just.undo) n.append(" ", ui.button("Undo", () => {
      pending = { part: null, plain: true, said: "Undone: the page asks again whether tax was taken out.", head, total };
      store.update((p) => { p.taxes = p.taxes ?? {}; if (just.undo.was) p.taxes.thisYear = structuredClone(just.undo.was); else delete p.taxes.thisYear; });
    }, { class: "secondary small" }));
    setTimeout(() => n.remove(), just.undo ? 10000 : 4000);
    return n;
  };
  const saved = (part) => (said && just.part === part ? green() : null);
  const remember = (part, words) => { pending = { part, said: words, head, total }; };

  // the next dollar's cost and what sets it: the child care credit when it moves it (careSets), else the bracket
  const cents = Math.round(k.nextDollar * 100);
  // the care credit itself covers all the income tax only when it is held to it; otherwise (Lee: 2,100 of care credit on 2,148
  // of tax) it is the credits together, the child tax credit's refundable part already at its most (Review 2026-11-06, verifier)
  const careCoversAll = r.credits.careCredit >= r.incomeTax - 0.5;
  // the minimum tax (the second tax check) in force: the next dollar costs its rate (26% or 28%, more while its exemption shrinks), not the bracket's
  const mtRate = (Number(r.minimumTax?.amt) || 0) >= 0.5 && k.nextDollar > r.bracketRate + 0.005;
  const why = k.careSets === "covers"
    ? (cents === 0 ? (careCoversAll ? "the child care credit is more than the tax, so it covers the tax on more pay too" : "with the child care credit, your credits are more than the tax, so they cover the tax on more pay too") : `less than the ${fmt.pct(r.bracketRate, 0)} rate: the child care credit covers part of the tax on more pay`)
    : k.careSets === "falls" || k.careFalls ? `the ${fmt.pct(r.bracketRate, 0)} rate, and the child care credit getting smaller`
    // more than the bracket: each dollar also pulls Social Security (or gains at the 0% rate) into tax, as the tile says
    : mtRate ? `the second tax check's rate, not the ${fmt.pct(r.bracketRate, 0)} bracket`
    : k.nextDollar > r.bracketRate + 0.005 ? `more than the ${fmt.pct(r.bracketRate, 0)} rate: ${r.income.socialSecurity > 0 ? "each dollar also makes more of your Social Security taxed" : "each dollar pulls other income into tax"}`
    : `the ${fmt.pct(r.bracketRate, 0)} rate${Number.isFinite(r.roomInBracket) ? `, ${money(r.roomInBracket)} of room left before it goes up` : ""}`;
  // credits worth more than the tax: the tax is below zero and the rest comes back (the walk's last line says the same)
  const negative = total < -0.5;
  // the alternative minimum tax (gap list, next 60, item 29): what "N more numbers" shows of it, and, when it adds to the tax,
  // one line in the answer that says where the jump comes from (critic t1 F3)
  const mt = hasIncome ? minimumTaxSummary(plan, k) : null;
  const mtLine = heroLine(mt, money);
  // the page's one action: the paychecks (Withholding check) or, with no pay, Estimated payments; filled when there is a
  // bill to fix, and filled too when it is about right (ut-t8, S18: it is then the one step); nothing to plan with no pay and no bill (opt spec 6.1: no "See the
  // estimated payments" when nothing is owed)
  // partners: each paycheck is checked on the Withholding check (their own returns); a pay that names neither of them, say
  // whose it is first (critic b3-P3: the page had no way on)
  const action = asking ? null : pt && !pt.separate ? ui.h("a", { class: "btn", href: "#/cashflow/income?from=federal" }, "Say whose pay is whose ›")
    : owes === null || (pt && !rets) ? null : noPay
    ? (oweMost >= 500 ? ui.h("a", { class: "btn", href: "#/taxes/estimated" }, es?.holdBack ? "How to have tax held back" : "Plan the estimated payments") : null)
    : ui.h("a", { class: "btn", href: "#/taxes/withholding" }, oweMost >= 500 ? "Fix it in your paychecks" : pt ? "Check each paycheck" : "Check your paychecks");
  root.append(ui.h("section", { class: "card accent hero", ...(asking ? { dataset: { noFilled: "asking" } } : {}) },
    ui.h("h1", {}, head),
    ui.h("p", { class: "lede" }, answer.lede),
    // the question's two answers: "No, none" saves what Estimated payments saves (withheld 0, typed); "Yes, I'll type it" opens
    // "Figures the plan cannot see" at its box and writes nothing
    asking ? ui.h("div", { class: "chips", role: "group", "aria-label": ASK },
      ui.h("button", { type: "button", class: "chip", onClick: () => toBox(root, ui, "withheld") }, "Yes, I'll type it"),
      ui.h("button", { type: "button", class: "chip", onClick: () => {
        const was = plan.taxes?.thisYear ? structuredClone(plan.taxes.thisYear) : null;
        pending = { part: null, said: "Saved: nothing withheld this year.", head, total, undo: { was } };
        store.update((p) => { p.taxes = p.taxes ?? {}; p.taxes.thisYear = { ...(p.taxes.thisYear ?? {}), withheld: 0, withheldTyped: true }; });
      } }, "No, none")) : null,
    mtLine ? ui.h("p", { dataset: { mt: "" }, style: { margin: "0" } }, mtLine) : null,
    // nothing earned on file: one box and one filled button instead of four $0 tiles (stress test A8, T3)
    hasIncome ? null : quickPay(ctx, remember),
    action ? ui.row(action) : null,
    ui.h("p", { class: "muted small" }, `${d.isIndexed ? `No official ${d.year} figures yet: the latest brackets and deductions, inflated. ` : ""}An estimate, not tax advice.`),
  ));
  // the engine's note that self-employment tax is left out is answered by the walk's business rows; then what the plan's own
  // figures could not count, or would count twice (known.js notes). Notices are never folded (docs/OPTIONAL.md R9)
  // a household whose only income is the plan's own (this year's IRA and 401(k) withdrawals) is not told the estimate is
  // built from what is typed (round 8 verify: an early retiree read that above 14,127 of tax worked from the plan's draw)
  const fromPlan = !d.hasIncome && k.hasIncome && (Number(k.withdrawal?.counted) || 0) >= 0.5;
  const fromWhat = (x) => (fromPlan ? x.replace(/([Tt])he estimate is built from what you type below\./, "$1he estimate is built from this year's IRA and 401(k) withdrawals the plan takes (What the plan already knows) and what you type below.") : x);
  // pay typed on this page (the quick box, or "Wages this year") replaces the Income page's for the tax: say so once the
  // Income page has pay too, with one tap back to it (review: a quick figure silently outlived the Income page)
  const typedPay = plan.taxes?.thisYear?.wages;
  if (typedPay !== null && typedPay !== undefined && (plan.income ?? []).some((x) => x.type === "salary" && Number(x.amount) > 0)) root.append(ui.notice("info", `Your pay is the ${money(typedPay)} typed on this page, not the pay on your Income page.`),
    ui.row(ui.button("Use the Income page's pay", () => { remember(null, "Now using the pay on your Income page."); store.update((p) => { p.taxes.thisYear = { ...(p.taxes.thisYear ?? {}), wages: null }; }); }, { class: "secondary" })));
  if (hasIncome) for (const x of d.notes) if (!(full.se && /self-employment tax/i.test(x))) root.append(ui.notice("info", fromWhat(x)));
  for (const n of k.notes) root.append(ui.notice("info", n));
  // children under 13 and no care on Expenses: the credit is there to be had once the care is listed; with a child care
  // account chosen, what to say first is that its money would be lost (care fourth pass: with a 5,000 account and one child
  // the page promised a credit that stays 0). Money the person could claim stays on the first view (R9 item 6: data-worth)
  const careHint = hasIncome && d.care && d.care.persons > 0 && !(d.care.expensesAll > 0) && (d.filingStatus !== "married_separate" || d.care.elected > 0.5);
  const acctHint = careHint && d.care.elected > 0.5;
  const credLeft = careHint && d.filingStatus !== "married_separate" && (d.care.persons >= 2 ? 6000 : 3000) > Math.min(d.care.elected, d.care.benefitLimit) + 0.5;
  // the plan's own mortgage interest, property tax and state income tax for the itemized boxes left empty (blanks.js): said in
  // "Itemized deductions"; when itemizing them would save HINT_FROM or more it is money the person could keep, so
  // it is on the first view (R9 item 6: data-worth), with one tap to the boxes
  const own = hasIncome ? planFigures(plan, { today: fmt.today(), d, k }) : null;
  const hint = own ? hintSentence(own, money) : "";
  if (hint) root.append(ui.card(null,
    ui.h("p", { dataset: { worth: "" }, style: { margin: "0" } }, hint),
    ui.h("a", { class: "small", href: `#/taxes/federal?show=${own.lines[0].key}`, style: { display: "inline-flex", alignItems: "center", minHeight: "44px" } }, "Type them under Itemized deductions ›")));
  if (careHint) root.append(ui.card(null,
    ui.h("p", { dataset: { worth: "" }, style: { margin: "0" } }, acctHint
      ? `Paying for child care so you can work? Add it on Expenses: the child care account pays it back. With no care to pay, the ${money(d.care.elected)} in the account would be lost.${credLeft ? " Care the account does not pay can still count for the child care credit." : ""}`
      : "Paying for child care so you can work? Add it on Expenses and the child care credit comes off your tax."),
    ui.h("a", { class: "small", href: "#/cashflow/expenses", style: { display: "inline-flex", alignItems: "center", minHeight: "44px" } }, "Add child care on Expenses ›")));

  // ---- the parts: the rest of the figures, the three forms, the working (docs/OPTIONAL.md R12: one card, this order)
  const tiles = hasIncome ? [
    negative ? null : ui.stat("Of your income", ratePct(full.rate), "your overall rate"),
    noPay && full.se ? ui.stat("On the next dollar", fmt.pct(full.se.nextDollar, 0), `of business profit: the ${fmt.pct(r.bracketRate, 0)} rate and self-employment tax, less its deductions`)
      : ui.stat("On the next dollar", fmt.pct(k.nextDollar, 0), k.careSets === "covers" ? (cents === 0 && !careCoversAll ? "the credits cover it" : "the child care credit covers it")
        : k.careSets === "falls" || k.careFalls ? `the ${fmt.pct(r.bracketRate, 0)} rate, and a smaller child care credit`
        : mtRate ? `the second tax check's rate, not the ${fmt.pct(r.bracketRate, 0)} bracket`
        : k.nextDollar > r.bracketRate + 0.005 ? `more than the ${fmt.pct(r.bracketRate, 0)} rate: benefits or gains get pulled along` : `the ${fmt.pct(r.bracketRate, 0)} rate`),
    ui.stat(twoOwn ? "Taxable income, both returns" : "Taxable income", money(r.taxableIncome), `after ${money(r.deduction.amount + (Number(r.deduction.qbi) || 0))} of deductions${Number(r.deduction.qbi) >= 0.5 ? ", the business one included" : ""}`),
    full.se ? ui.stat("Self-employment tax", money(full.se.tax), "Social Security and Medicare on the business, in the tax above") : null,
  ].filter(Boolean) : [];
  // the alternative minimum tax, after the rates: the page's five parts are full (R12); the row's status names it only when it
  // adds to the tax, so every other household's first view is as it was
  const numbers = hasIncome && tiles.length ? { id: "numbers", kind: "more", n: tiles.length, noun: "numbers", one: "number", says: howSays(mt, money) ?? "", body: () => [ui.row(...tiles),
    ui.h("p", { class: "muted small", style: { margin: "0" } }, `${statusLabel}, ${money(r.income.gross)} of income${twoOwn ? " between you" : ""}. ${negative ? "The credits are more than the tax, so the rest comes back with the refund" : `That is ${ratePct(full.rate)} of it overall`}; ${noPay && full.se ? `the next dollar the business makes costs ${Math.round(full.se.nextDollar * 100)} cents (the ${fmt.pct(r.bracketRate, 0)} rate and self-employment tax, less its deductions)` : `the next dollar ${r.separate ? earnsWords(r) : "you earn"} costs ${cents} cents (${why})`}.${full.se ? ` It includes ${money(full.se.tax)} of self-employment tax on the business.` : ""}`),
    ...(mt ? minimumTaxBody(ctx, mt, money, { year: d.year, toBox: () => toBox(root, ui, "isoSpread") }) : [])] } : null;
  const figures = figuresPart(ctx, { year: d.year, owes, hasIncome, open: just?.part === "figures", green: saved("figures"), remember, known: hasIncome ? knownBody(ctx, { d, k, statusLabel: twoOwn ? "single, each of you" : statusLabel, money }) : null });
  const itemized = deductionsPart(ctx, d, r, { open: just?.part === "itemized", green: saved("itemized"), remember, own });
  const year = yearPart(ctx, d, { open: just?.part === "year", green: saved("year"), remember });
  const how = { id: "how", kind: "how", says: hasIncome ? `${full.steps.length} steps` : "sources", body: () => [answer.more ? ui.h("p", { style: { margin: "0" } }, answer.more) : null, ...howBody(ctx, { d, full, rets: r.separate, hasIncome, money })].filter(Boolean) };
  // nothing earned on file: no rows that hold nothing yet (p9-federal-empty-folds). A form part stays when something in it is
  // set, it was just saved in, or a step of a guide opens it by its title
  const onGuide = !!ctx.route?.query?.guide;
  const keep = (x) => hasIncome || (x && (x.set > 0 || x.open || (onGuide && x.id === "figures")));
  root.append(parts(ctx, numbers, keep(figures) ? figures : null, keep(itemized) ? itemized : null, keep(year) ? year : null, how));
  // a save outside the parts (the pay box at the top, "Use the Income page's pay") says itself at the foot of the page, and
  // the shell repeats it at the bottom of the screen: nothing above the button moves
  if (said && !just.part) root.append(green());
  // the deeper pages, each row the question it answers (R24, G8); one shut row on a step of a guide (R6)
  const more = hasIncome ? links(ctx, [
    // each row names its page (S17)
    { href: "#/taxes/brackets", ask: "What would more income cost?", says: noPay && full.se ? "Bracket explorer" : `${fmt.pct(k.nextDollar, 0)} on the next dollar · Bracket explorer` },
    { href: "#/taxes/projection", ask: "What is the tax in later years?", says: "Tax, year by year" },
    { href: "#/taxes/capital-gains", ask: "What is the tax on what you sell?", says: "Capital gains" },
    { href: "#/taxes/state", ask: "What does your state take?", says: "State" },
    { href: "#/reports/tax", ask: "Can you print all of this on one page?", says: "Tax report" },
  ]) : null;
  if (more) root.append(more);
}

/** The spouse whose return the next dollar and the bracket figures are for (the engine's `separateTo`, else the first). */
const firstName = (r) => (r.separate.find((x) => x.personId != null && x.personId === r.separateTo) ?? r.separate[0]).name ?? null;
/** "you earn" for the first adult Get started left unnamed ("Me"), "your spouse earns", "Ana earns" (round 7). */
const earnsWords = (r) => { const n = firstName(r); return n === null ? "the first spouse earns" : `${nameIn(n)} ${verbFor(n, "earns", "earn")}`; };

/** With nothing earned on file: one box for this year's pay and one filled button (it writes the same figure as "Wages this year"). */
function quickPay(ctx, remember) {
  const { ui, store } = ctx;
  const m = ui.moneyBox({ name: "wages", required: true, min: 1, max: 1e9, label: "Your pay this year, before tax" });
  return ui.h("form", { class: "form", style: { marginTop: "12px" }, onSubmit: (e) => {
    e.preventDefault();
    const n = ui.moneyValue(m.input);
    if (!(n > 0)) return;
    remember(null, "Pay saved.");
    store.update((p) => { p.taxes = p.taxes ?? {}; p.taxes.thisYear = { ...(p.taxes.thisYear ?? {}), wages: n }; });
  } }, ui.field("Your pay this year, before tax", m.box, "wages or salary, before anything is taken out. Used for the tax until you add your pay on the Income page (then one tap switches to it)"),
    ui.h("div", { class: "form-actions" }, ui.h("button", { type: "submit" }, "Show my tax")),
    // the other way in, quiet: one filled button on the first view (p9-federal-empty-folds)
    ui.h("a", { class: "small", href: "#/cashflow/income", style: { display: "inline-flex", alignItems: "center", minHeight: "44px" } }, "Or add all your income on the Income page ›"));
}

/**
 * "How this is worked out": filing separately each return's own tax, the walk from income to tax, what the estimate leaves
 * out, and where the tables come from. (What the plan already knows sits under the boxes that replace it, in "Figures the
 * plan cannot see": with it here the part was 1,644 px open for the family, over R15's 1,300.)
 */
/** Rows of { label, amount, sub } as records (the walk's, the minimum tax's); `bold` names the row whose figure is the total. */
function records(ui, money, rows, bold = null) {
  return ui.h("ul", { class: "records" }, rows.map((s) => ui.h("li", {},
    ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, s.label), ui.h("span", { class: "rec-value", style: s.label === bold ? { fontWeight: 700 } : null }, s.amount < -0.005 ? `−${money(-s.amount)}` : money(Math.abs(s.amount) < 0.005 ? 0 : s.amount))),
    s.sub ? ui.h("div", { class: "rec-sub" }, s.sub) : null)));
}

/**
 * "A second tax check (the alternative minimum tax)", in "N more numbers" (gap list, next 60, item 29): what the check is in
 * one sentence, then the sentence for the case and what pushes it; the working as rows only when it adds to the tax (critic
 * t1 F1: a household it adds nothing for reads the two sentences alone); with incentive options on Equity compensation and
 * no gain typed for the year, the line about the box and an outlined button that opens it (critic t1 F4: it was three folds
 * deep and the line was no link). Its rarer parts left out and its sources are builder details: the README (How keeps its
 * height to the pixel; its sources line already names the revenue procedures the check's figures are in).
 * In this part, not in "How this is worked out": the page's five parts are full (R12) and the working is already near its
 * 1,300 px when open (R15).
 */
function minimumTaxBody(ctx, mt, money, { year, toBox }) {
  const { ui, plan } = ctx;
  const rows = mt.returns ? mtReturnRows(mt, money) : mtRows(mt, money);
  const line = optionsLine(plan, year);
  return [ui.h("h3", {}, MT_HEADING),
    ui.h("p", { style: { margin: "0" } }, [MT_LEAD, mtSentence(mt, money), pushSentence(mt, money)].filter(Boolean).join(" ")),
    rows.length ? records(ui, money, rows, "Added to your tax") : null,
    line ? ui.h("p", { class: "muted small", style: { margin: "0" } }, line) : null,
    line ? ui.row(ui.button("Type the gain on them", toBox, { class: "secondary", dataset: { iso: "" } })) : null,
    line ? ui.h("a", { class: "small", href: "#/career/equity", style: { display: "inline-flex", alignItems: "center", minHeight: "44px", justifySelf: "start" } }, "See Equity compensation ›") : null];
}

/** "Type the gain on them" (isoSpread), "Yes, I'll type it" (withheld): opens "Figures the plan cannot see" (and its "More
 * details (optional)" when the box is in it), brings the box under the top bar and puts the cursor in it. Opening changes
 * nothing in the plan; a part a script opens is never remembered. */
function toBox(root, ui, name) {
  const box = root?.querySelector?.(`[data-part="figures"] [name="${name}"]`);
  if (!box) return;
  for (let d = box.closest?.("details:not([open])"); d; d = d.parentNode?.closest?.("details:not([open])")) d.open = true;
  ui.reveal?.(box.closest?.(".field") ?? box.closest?.("label") ?? box, { block: "start" });
  try { box.focus?.({ preventScroll: true }); } catch { box.focus?.(); }
}

function howBody(ctx, { d, full, rets, hasIncome, money }) {
  const { ui, fmt } = ctx;
  const out = [];
  // filing separately: each return's own tax, a business's self-employment tax and deductions on its owner's return
  // (fullSteps `returns`, withholding separateBusiness), so "the two added up" is exact (care fourth pass: 8,590 + 6,482 was
  // shown under a tax of 15,742)
  if (rets) {
    const own = (x) => full.returns?.find((y) => y.personId === x.personId) ?? null;
    out.push(ui.h("h3", {}, "Two returns"),
      ui.h("p", { class: "muted small" }, d.partners ? "You each file your own return. Here is each one; the walk below adds the two up, for your household budget only." : "Filing separately, each of you files your own return. The tax above is the two added up."),
      // a return with a business: its own income, taxable income and bracket with the business at its profit and its
      // deductions (separateBusiness), not the engine's with the business counted in full (Review 2026-11-06: Bo's read
      // "$50,500 taxed ... the 22% bracket" where his return taxes 48,653 in the 12%)
      ui.h("ul", { class: "records" }, rets.map((x) => { const o = own(x), se = o ? o.se + o.addl : 0, b = o && o.taxableIncome != null ? o : null;
        const gross = b?.gross ?? x.income.gross, taxable = b ? b.taxableIncome : x.taxableIncome, ded = b ? b.deduction : x.deduction, bracket = b ? b.bracketRate : x.bracketRate, half = Number(b?.half) || 0;
        return ui.h("li", {},
          ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${x.name === null || x.name === undefined ? "Spouse's" : NameOf(x.name)} return`), ui.h("span", { class: "rec-value" }, money(o ? o.total : x.totalTax))),
          ui.h("div", { class: "rec-sub" }, `${money(gross)} of income, ${money(taxable)} taxed after ${money(ded.amount + (ded.qbi || 0) + half)} of deductions${ded.used === "itemized" ? " (itemized)" : ""}${[ded.qbi >= 0.5 ? `the 20% business deduction (${money(ded.qbi)})` : null, half >= 0.5 ? `half the self-employment tax (${money(half)})` : null].filter(Boolean).map((t, i) => `${i ? " and " : ", including "}${t}`).join("")}; the ${fmt.pct(bracket, 0)} bracket${se >= 0.5 ? `; with the business on this return: ${money(o.incomeTax)} of income tax and ${money(se)} of self-employment tax` : ""}`)); })));
  }
  if (hasIncome) {
    out.push(ui.h("h3", {}, rets && d.partners ? "From income to tax, the two returns added up" : "From income to tax"), records(ui, money, full.steps, "Federal tax"));
  }
  out.push(ui.h("h3", {}, "What this leaves out"),
    ui.h("p", { class: "muted small" }, `An estimate laid out like Form 1040, not tax advice. It counts the child tax credit, the alternative minimum tax and ${d.filingStatus === "married_separate" ? "no child care credit (a separate return gets none, unless you lived apart from your spouse for the last six months of the year)" : "the child care credit"}. It leaves out ${full.se ? "" : "the business deduction, "}the earned income and education credits, the credit for caring for an adult who cannot look after themselves, and state tax.`),
    ui.h("h3", {}, "Where the tables come from"),
    ui.h("p", { class: "muted small" }, "Brackets and deductions: the IRS's yearly tables (Revenue Procedures 2023-34 for 2024, 2024-40 for 2025 and 2025-32 for 2026) with the 2025 tax law's changes. The Social Security pay limit comes from the Social Security Administration. Later years grow with inflation from the last table; the limits the law fixes in dollars stay put."));
  return out;
}

/** "What the plan already knows": each figure the estimate takes from the plan, the page it comes from, and the people
 * counted; under the boxes that replace them ("Leave a box blank to use the plan's figure"). */
/** "What the plan already knows": each figure the estimate takes from the plan, the page it comes from, and the people
 * counted; drawn under the boxes that replace them ("Leave a box blank to use the plan's figure"). */
function knownBody(ctx, { d, k, statusLabel, money }) {
  const { ui } = ctx;
  // the pages the figures come from: the base ones, then each page a known.js step read
  const PAGE = { withdrawals: "Required withdrawals", stock: "Equity compensation", business: "Self-employment", rental: "Rental analysis", loanInterest: "Debts" };
  const pages = ["Income", "Contributions", ...(d.care?.expensesAll > 0 ? ["Expenses"] : []), ...k.lines.filter((l) => l.from === "plan").map((l) => PAGE[l.key]).filter(Boolean)];
  const pageList = [...new Set(pages)];
  return [ui.h("h3", {}, "What the plan already knows"),
    ui.h("p", { class: "muted small", style: { margin: "0" } }, `Yearly figures from your ${pageList.join(", ")} and People pages. Leave a box blank to use the plan's figure; anything you type replaces it.`),
    ui.h("ul", { class: "records" }, k.sources.map((s) => ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, s.label, " ", ui.h("span", { class: s.from === "typed" ? "pill accent" : "pill" }, s.from === "typed" ? "typed" : "from the plan")), ui.h("span", { class: "rec-value" }, s.amount < -0.005 ? `−${money(-s.amount)}` : money(Math.abs(s.amount) < 0.005 ? 0 : s.amount))),
      s.detail ? ui.h("div", { class: "rec-sub" }, s.detail) : null))),
    ui.h("p", { class: "muted small", style: { margin: "0" } }, `${d.people.adults} adult${d.people.adults === 1 ? "" : "s"}${d.people.ages65plus ? `, ${d.people.ages65plus} aged 65 or more` : ""}; ${d.people.dependentsUnder17} dependent${d.people.dependentsUnder17 === 1 ? "" : "s"} under 17${d.people.otherDependents ? ` and ${d.people.otherDependents} other` : ""}${d.care?.persons ? `; ${d.care.persons} under 13 ${d.care.turning13?.length ? "for some or all of the year" : "at the end of the year"}${d.filingStatus === "married_separate" ? "" : ", for the child care credit"}` : ""}. Filing ${statusLabel.toLowerCase()} (change it on the People page).`)];
}

/** "Figures the plan cannot see": the box the tax guide asks for first ("Federal tax withheld so far") with its Save in
 * sight, the other nine under "More details (optional)" (R13; the guide step opens this part by its title); then the green
 * line of its save, then what the plan already knows (the figures a box left blank uses). */
function figuresPart(ctx, { year, owes, hasIncome, open, green, remember, known }) {
  const { ui, store, plan, fmt } = ctx;
  const ty = plan.taxes?.thisYear ?? {};
  // the gray figure in the empty "withheld so far" box: what the paychecks took out by today, which an empty box already counts
  // (Withholding check runs the whole year at the paycheck rate). Drawn as the C9 calculators draw theirs (the placeholder and
  // "Our guess: ..."), never saved: the box saved empty is still empty, and every figure on every page is as it was
  const ws = hasIncome ? withheldSoFar(plan, { today: fmt.today() }) : null;
  let g = null;
  if (ws && typeof ctx.guess === "function") { try { g = ctx.guess("taxes/federal:withheld", { path: "taxes.thisYear.withheld", args: { soFar: ws.soFar, from: ws.from } }); } catch { g = null; } }
  if (!(g && Number.isFinite(g.value))) g = null;
  const WITHHELD_HELP = "from pay stubs, and from a pension or IRA (Form 1099-R box 4); last year's W-2 as a guide";
  const FIELDS = [
    { key: "withheld", label: "Federal tax withheld so far", type: "money", min: 0,
      ...(g ? { placeholder: ui.guessText({ ...g, value: Math.round(g.value) }, "money"), help: `${ui.guessLine(g)} ${upFirst(WITHHELD_HELP)}.` } : { help: WITHHELD_HELP }) },
    { key: "wages", label: "Wages this year", type: "money", min: 0, more: true, help: "leave blank to use the Income page (pay less pre-tax 401(k) money, the health FSA and the child care account)" },
    { key: "iraWithdrawals", label: "IRA and 401(k) withdrawals this year", type: "money", min: 0, more: true, help: "the taxable part (Form 1099-R box 2a); leave blank to use the plan's required withdrawal" },
    { key: "otherOrdinary", label: "Other income taxed at regular rates", type: "money", min: 0, more: true, help: "interest, non-qualified dividends, Roth conversions; withdrawals go in the box above" },
    { key: "qualifiedIncome", label: "Qualified dividends", type: "money", min: 0, more: true, help: "taxed at the lower gains rates; long-term gains come from the Capital gains page" },
    { key: "taxExemptInterest", label: "Tax-exempt interest", type: "money", min: 0, more: true, help: "municipal bonds; counts toward Social Security taxation only" },
    { key: "socialSecurity", label: "Social Security benefits this year", type: "money", min: 0, more: true, help: "leave blank to use the Income page" },
    { key: "adjustments", label: "Other adjustments", type: "money", min: 0, more: true, help: "educator expenses and the like; student loan interest is worked out from Debts (a figure here replaces it), IRA and HSA contributions from their pages" },
    // the spread on incentive stock options exercised this year and kept (Form 6251 line 2i): only the minimum tax counts it,
    // and only for the year it is typed for (critic t1 M2); "the gain on them" on screen, with an example (critic t1 F4)
    { key: "isoSpread", label: "Incentive stock options exercised this year", type: "money", min: 0, more: true, help: `the gain on them, for shares you still hold at year end: what they were worth the day you bought them less the price you paid (20,000 shares bought at $2 when worth $12: $200,000). Only the second tax check counts it, and only for ${year}` },
    { key: "paid", label: "Other payments", type: "money", min: 0, more: true, help: "quarterly payments are on the Estimated payments page" },
  ];
  const values = { wages: ty.wages ?? null, iraWithdrawals: ty.iraWithdrawals ?? null, otherOrdinary: ty.otherOrdinary || null, qualifiedIncome: ty.qualifiedIncome || null, taxExemptInterest: ty.taxExemptInterest || null, socialSecurity: ty.socialSecurity ?? null, adjustments: ty.adjustments || null, withheld: ty.withheldTyped === true ? (ty.withheld ?? 0) : ty.withheld || null, paid: ty.paid || null, isoSpread: isoSpreadOf(plan, year) || null };
  const form = ui.form(FIELDS, values, (v) => {
    remember("figures", "Figures saved.");
    store.update((p) => { p.taxes.thisYear = { ...(p.taxes.thisYear ?? {}), wages: v.wages ?? null, iraWithdrawals: v.iraWithdrawals ?? null, otherOrdinary: v.otherOrdinary ?? 0, qualifiedIncome: v.qualifiedIncome ?? 0, taxExemptInterest: v.taxExemptInterest ?? 0, socialSecurity: v.socialSecurity ?? null, adjustments: v.adjustments ?? 0, withheld: v.withheld ?? 0, withheldTyped: v.withheld !== null && v.withheld !== undefined, paid: v.paid ?? 0 };
      // written with its year only when there is one, and taken off when the box is left blank: a plan without it reads as
      // before. A gain kept for another year (the year set back to last year's return) stays until that year's box is cleared
      const t = p.taxes.thisYear;
      if (Number(v.isoSpread) > 0) { t.isoSpread = Number(v.isoSpread); t.isoSpreadYear = year; }
      else if (!(Number(t.isoSpreadYear) > 0) || Number(t.isoSpreadYear) === year) { delete t.isoSpread; delete t.isoSpreadYear; } });
  }, { submitLabel: "Save figures" });
  refusedEnds(form, green);
  // a withdrawal typed as 0 is typed (none this year: it replaces the plan's)
  const typed = Object.entries(values).filter(([key, v]) => v !== null && (v !== 0 || key === "iraWithdrawals")).length;
  // the gray figure is ours: the status says so ("our guess") in place of "none typed"
  return { id: "figures", kind: "own", title: "Figures the plan cannot see", holds: FIELDS.map((f) => f.key), set: typed, guess: g ? 1 : 0, says: typed || g ? "" : "none typed",
    // what the pay takes out is not known (pay typed here, no paycheck to work it from): the box the answer waits for
    missing: hasIncome && owes === null && !typed, open,
    body: [ui.h("p", { class: "muted small", style: { margin: "0" } }, "Yearly amounts, whole dollars. Your last return or year-end statements have these."), form, green, known] };
}

function deductionsPart(ctx, d, r, { open, green, remember, own = null }) {
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta.currency;
  const it = plan.taxes?.itemized ?? {};
  // a box left empty names the plan's own figure in its help (blanks.js fromPlan): a labelled figure, never counted and never
  // gray (an empty box here counts nothing, and a typed 0 is stored like an empty box, so a guess written from it could not
  // tell "none" from "not typed")
  const money = (n) => fmt.money(n, cur);
  const mine = (key, help) => { const l = own?.lines?.find((x) => x.key === key); return l ? [help ? `${upFirst(help)}.` : "", helpFor(l, money)].filter(Boolean).join(" ") : help; };
  const FIELDS = [
    { key: "mortgageInterest", label: "Mortgage interest", type: "money", min: 0, help: mine("mortgageInterest", "Form 1098 from the lender") },
    { key: "propertyTax", label: "Property tax", type: "money", min: 0, help: mine("propertyTax", undefined) },
    { key: "stateTax", label: "State and local income tax", type: "money", min: 0, help: mine("stateTax", `together with property tax, capped at ${fmt.money(d.itemized.saltCap, cur)}`) },
    { key: "charitable", label: "Charitable gifts", type: "money", min: 0 },
    { key: "medical", label: "Medical and dental", type: "money", min: 0, help: "only the part over 7.5% of income counts" },
    { key: "other", label: "Other itemized", type: "money", min: 0 },
  ];
  const values = Object.fromEntries(FIELDS.map((f) => [f.key, it[f.key] || null]));
  const form = ui.form(FIELDS, values, (v) => {
    remember("itemized", "Deductions saved.");
    store.update((p) => { p.taxes.itemized = { ...(p.taxes.itemized ?? {}), ...Object.fromEntries(FIELDS.map((f) => [f.key, v[f.key] ?? 0])) }; });
  }, { submitLabel: "Save deductions" });
  refusedEnds(form, green);
  const used = r.deduction.used;
  const typed = Object.values(values).filter((v) => v !== null).length;
  return { id: "itemized", kind: "own", title: "Itemized deductions", holds: FIELDS.map((f) => f.key), set: typed, says: used === "itemized" ? `itemizing ${fmt.money(d.itemized.total, cur)}` : "standard is better", open,
    body: [ui.h("p", { class: "muted small", style: { margin: "0" } }, `You get the larger of the standard deduction (${fmt.money(r.deduction.standard, cur)} ${d.partners?.separate ? "between your two returns: each of you has your own" : "for you"}) and these added up (${fmt.money(d.itemized.total, cur)} now). Most households take the standard one.`),
      planSentence(own, money) ? ui.h("p", { class: "muted small", style: { margin: "0" } }, planSentence(own, money)) : null,
      d.itemized.lines.length ? ui.h("ul", { class: "records" }, d.itemized.lines.map((l) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, l.label), ui.h("span", { class: "rec-value" }, fmt.money(l.amount, cur))), l.note ? ui.h("div", { class: "rec-sub" }, l.note) : null))) : null,
      form, green] };
}

function yearPart(ctx, d, { open, green, remember }) {
  const { ui, fmt, store, plan } = ctx;
  const t = plan.taxes ?? {};
  const thisYear = Number(fmt.today().slice(0, 4));
  const yearOptions = [...new Set([...d.years, thisYear, thisYear + 1])].sort().map((y) => ({ value: String(y), label: `${y}${d.years.includes(y) ? "" : " (the last table, raised for inflation)"}` }));
  const FIELDS = [
    { key: "year", label: "Tax year", type: "select", options: yearOptions },
    { key: "dependentsUnder17", label: "Children under 17 at year end", type: "number", min: 0, step: "1", help: "leave blank to count from the People page" },
    { key: "otherDependents", label: "Other dependents", type: "number", min: 0, step: "1", help: "leave blank to count from the People page" },
    { key: "blind", label: "Blind (you or your spouse)", type: "number", min: 0, max: 2, step: "1", help: "adds the same allowance as age 65" },
  ];
  const separate = d.filingStatus === "married_separate";
  if (separate) FIELDS.push({ key: "livedApart", label: "We lived apart all year", type: "checkbox", help: "filing separately: Social Security is then taxed as for a single person" });
  const values = { year: String(d.year), dependentsUnder17: t.dependentsUnder17 ?? null, otherDependents: t.otherDependents ?? null, blind: t.blind || null, livedApart: t.livedApart === true };
  const form = ui.form(FIELDS, values, (v) => {
    remember("year", "Saved.");
    store.update((p) => { p.taxes.year = Number(v.year) === thisYear ? null : Number(v.year); p.taxes.dependentsUnder17 = v.dependentsUnder17 ?? null; p.taxes.otherDependents = v.otherDependents ?? null; p.taxes.blind = v.blind ?? 0; if (separate) p.taxes.livedApart = v.livedApart ? true : null; });
  }, { submitLabel: "Save" });
  refusedEnds(form, green);
  // what the person set here (a year other than this one, a count in place of People's, the blind allowance, living apart)
  const typed = [t.year !== null && t.year !== undefined, values.dependentsUnder17 !== null, values.otherDependents !== null, values.blind !== null, separate && values.livedApart].filter(Boolean).length;
  return { id: "year", kind: "own", title: "Year and people", holds: FIELDS.map((f) => f.key), set: typed, says: `${d.year}`, open,
    body: [ui.h("p", { class: "muted small", style: { margin: "0" } }, "Ages come from birth dates on the People page; the filing status is set there too."), form, green] };
}
