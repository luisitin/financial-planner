// modules/reports/tax/view.js -- DOM only. The tax report as a printable sheet: this year's estimate
// step by step, the rates, the brackets, how it gets paid, gains, the HSA, and the tax in retirement.
import { reportFrame, printSheet, figs, rtable, section, list, settleReport } from "../report-kit.js";
import { ratePct } from "../../taxes/federal/compute.js";
import { isYou, nameOf, NameOf } from "../../../core/words.js";
import { unknownWords } from "../../retirement/projection/compute.js";

// the answer on top (usability review 2026-11-26, p12-04): one line, the year's tax and what comes back or is owed, a short
// version, then printing. Screen only: the printed sheet keeps its opening paragraph, which the answer repeats on screen, so
// the screen hides that paragraph inside the sheet (the paper keeps it; report-kit's print rules hide this card)
const ANSWER_CSS = `
.tr-answer h1 { font-size: 24px; line-height: 1.25; }
.tr-answer .tr-short { margin: 4px 0 12px; padding-left: 20px; color: var(--text-2); }
.tr-answer .tr-short li { margin: 4px 0; }
@media screen { .tr-host .rp-sheet > .rp-lead { display: none; } }
`;

/** Why the next dollar costs more than its bracket, in Bracket explorer's words (p12-10), or null when it does not. */
export function nextWhy(x, careMoves = false) {
  const nd = Number(x?.nextDollar ?? x?.marginal), br = Number(x?.bracketRate);
  if (!Number.isFinite(nd) || !Number.isFinite(br) || !(nd > br + 0.005)) return null;
  return careMoves ? "more than the bracket rate, because the child care credit also shrinks" : "more than the bracket: benefits or gains get pulled along";
}

/** A tax walk's label in plain words: the tax forms' "Adjusted gross income" reads "Income after adjustments" (p12-17). */
export const STEP_WORDS = { "Adjusted gross income": ["Income after adjustments", "what the tax forms call adjusted gross income"] };

/**
 * taxAnswer(d, { money, pct, ratePct }) -> { head, lines }: the report's answer from its own compute (`d`, ready): `head` the
 * year's federal tax and what comes back or is left to pay; `lines` the opening paragraph's other figures, a line each.
 */
export function taxAnswer(d, { money, pct, ratePct, whose = (x) => x.name ?? "One spouse's" }) {
  const t = d.thisYear, pay = d.paying ?? {};
  const rets = Array.isArray(t.returns) && t.returns.length > 1 ? t.returns : null;
  const settles = !d.partners && !rets && !(Array.isArray(pay.returns) && pay.returns.length > 1);
  // nothing paid in yet: the two figures are the same, said once (ur-r1, 2026-12-07: "about $4,000 ... about $4,000 is left")
  const allLeft = settles && pay.verdict === "owe" && t.totalTax >= -0.5 && money(pay.balance) === money(t.totalTax);
  const back = settles && pay.verdict === "refund" ? `; about ${money(-pay.balance)} comes back next spring`
    : allLeft ? ", all of it left to pay at filing"
    : settles && pay.verdict === "owe" ? `; about ${money(pay.balance)} is left to pay at filing`
    : settles && pay.verdict === "about right" ? "; what is paid in is about right" : "";
  const head = t.totalTax < -0.5 ? `No federal tax for ${d.year}${back || `; about ${money(-t.totalTax)} of credits come back`}`
    : `About ${money(t.totalTax)} of federal tax for ${d.year}${back}`;
  const lines = [t.totalTax < -0.5 ? `The credits are about ${money(-t.totalTax)} more than the tax.` : `That is ${ratePct(t.effectiveRate)} of income${t.seTax >= 1 ? `, ${money(t.seTax)} of it self-employment tax` : ""}.`];
  const room = (x) => (Number.isFinite(x.roomInBracket) ? `${money(x.roomInBracket)} more fits in the ${pct(x.bracketRate)} bracket` : "that is the top bracket");
  if (d.partners && !d.partners.separate) lines.push("Some pay names neither of you, so this is one return for both and reads high.");
  else if (rets) for (const x of rets) { const why = nextWhy(x); lines.push(`${whose(x)} return: next dollar taxed at ${pct(x.nextDollar)}${why ? `, ${why}` : `; ${room(x)}`}.`); }
  else {
    const why = nextWhy(t, t.careMoves);
    lines.push(`Your next dollar of regular income is taxed at ${pct(t.nextDollar ?? t.marginal)}.`);
    lines.push(why ? `That is ${why}.` : Number.isFinite(t.roomInBracket) ? `${money(t.roomInBracket)} more taxable income fits in the ${pct(t.bracketRate)} bracket before ${pct(t.nextRate)} starts.` : "That is the top bracket.");
  }
  return { head, lines };
}

/** What the report needs before it can be drawn (its own gate: what comes in), as a checklist with one button that says what to add. */
function needsCard(ui, missing) {
  const h = ui.h;
  const cap = (t) => String(t).charAt(0).toUpperCase() + String(t).slice(1);
  return h("section", { class: "card accent hero" }, h("h1", {}, "Tax report"),
    h("p", { class: "lede" }, "This year's federal tax step by step, your rates and brackets, how it gets paid and the tax in retirement, in one report to print. First it needs:"),
    ui.row(h("a", { class: "btn", href: "#/cashflow/income" }, "Add what comes in ›")),
    h("ol", { class: "steps", style: { marginTop: "12px" }, "aria-label": "What this report needs" },
      ...(missing.length ? missing : ["what comes in, on the Income page"]).map((m, i) => h("li", { class: i ? null : "next" }, h("span", { class: "num", "aria-hidden": "true" }, String(i + 1)), h("span", { class: "lbl" }, cap(m))))));
}

export function render(page, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => (n === null || n === undefined ? "-" : fmt.money(Math.round(n), cur));
  const big = (n) => fmt.money(Math.round(n / 100) * 100, cur);
  const pct = (x, dg = 1) => fmt.pct(x, dg);
  const longDate = (iso) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const host = ui.h("div", { class: "tr-host" }, ui.notice("info", "Putting the tax report together..."));
  page.append(host);
  settleReport(ctx.computeRemote("reports/tax", { today: fmt.today() }), host, ui, "tax report", (d) => {
    host.replaceChildren();
    if (!d || !d.ready) {
      host.append(needsCard(ui, d?.missing ?? []));
      return;
    }
    const { wrap, sheet } = reportFrame(ui, { title: `Tax report ${d.year}` });
    wrap.querySelector(".row")?.remove();   // the kit's own print button: this page's is under the answer (as If something happens does)
    const t = d.thisYear, pay = d.paying;
    // filing separately: each return's own bracket, room and next dollar, and its own ladder (compute thisYear.returns), not the
    // two returns' combined taxable income laid on one return's ladder (Review 2026-11-06)
    const sepRets = Array.isArray(t.returns) && t.returns.length > 1 ? t.returns : null;
    // the unnamed first adult ("Me" from Get started) reads "your"/"yours", the unnamed partner "your spouse's"; a typed
    // name reads as before (round 7, 2026-11-06)
    const who = (x) => (x.name == null ? "one spouse's" : nameOf(x.name));                                  // in a sentence
    const Whose = (x) => (x.name == null ? "one spouse's" : NameOf(x.name));                                // a heading
    const theirs = (x) => (x.name == null ? "one spouse's" : isYou(x.name) ? "yours" : nameOf(x.name));     // standing alone
    const Theirs = (x) => (x.name == null ? "one spouse's" : isYou(x.name) ? "Yours" : NameOf(x.name));
    // two unmarried partners (j2-F35): each one's own return, never "filing separately" (a married status) or the two added up;
    // a pay that names neither of them: the figures below are one return for both, said so
    const partnersLead = () => (sepRets
      ? `You each file your own return: ${sepRets.map((x, i) => `about ${money(Math.max(0, x.total ?? x.totalTax))}${i ? "" : ` of federal tax for ${d.year}`} on ${who(x)} return`).join(" and ")}. Each return has its own brackets: ${sepRets.map((x, i) => (i ? `on ${theirs(x)}, the next dollar is taxed at ${pct(x.nextDollar, 0)}, and ${roomWords(x, true)}` : `on ${who(x)} return the next dollar of regular income is taxed at ${pct(x.nextDollar, 0)}, and ${roomWords(x)}`)).join("; ")}.`
      : "You each file your own return, but some pay on the Income page names neither of you, so the figures below are one return for both and read high. Say whose each pay is on the Income page for each one's own return.");
    const roomWords = (x, short = false) => (Number.isFinite(x.roomInBracket) ? `${money(x.roomInBracket)} more ${short ? "" : "taxable income "}fits in the ${pct(x.bracketRate, 0)} bracket before ${pct(x.nextRate, 0)} starts` : `that is the top bracket`);
    // the answer first, then printing (the one filled button)
    const ans = taxAnswer(d, { money, pct: (x) => pct(x, 0), ratePct, whose: Whose });
    host.append(ui.h("section", { class: "card accent hero tr-answer" }, ui.h("style", {}, ANSWER_CSS),
      ui.h("h1", {}, ans.head),
      ui.h("ul", { class: "tr-short", "aria-label": "The short version" }, ans.lines.map((x) => ui.h("li", {}, x))),
      ui.row(ui.button("Print or save as PDF", () => printSheet(`Tax report ${d.year}`, sheet)))), wrap);
    // the next dollar costs more than its bracket: the reason, in Bracket explorer's words, and no promise of a rate after the room (p12-10)
    const why = nextWhy(t, t.careMoves);
    const whySep = sepRets ? sepRets.filter((x) => nextWhy(x)).map((x) => ` On ${who(x)} return the next dollar costs ${nextWhy(x)}.`).join("") : "";
    sheet.append(ui.h("h1", {}, `Tax report, ${d.year}`), ui.h("p", { class: "rp-sub" }, `${plan.meta?.name ? `${plan.meta.name} · ` : ""}federal income tax${d.isIndexed ? " (this year's tables are estimated from the latest published)" : ""} · prepared ${longDate(d.today)}`),
      ui.h("p", { class: "rp-lead" }, d.partners ? partnersLead() : `${t.totalTax < -0.5 ? `No federal tax for ${d.year}: the credits are about ${money(-t.totalTax)} more than the tax, and that comes back with the refund.` : `Federal tax for ${d.year} comes to about ${money(t.totalTax)}${t.seTax >= 1 ? ` (${money(t.seTax)} of it self-employment tax)` : ""}: ${ratePct(t.effectiveRate)} of income.`} ${sepRets
        ? `Filing separately, each return has its own brackets: ${sepRets.map((x, i) => (i ? `on ${theirs(x)}, the next dollar is taxed at ${pct(x.nextDollar, 0)}, and ${roomWords(x, true)}` : `on ${who(x)} return the next dollar of regular income is taxed at ${pct(x.nextDollar, 0)}, and ${roomWords(x)}`)).join("; ")}.${whySep}`
        : why ? `Your next dollar of regular income is taxed at ${pct(t.nextDollar ?? t.marginal, 0)}, ${why}.${Number.isFinite(t.roomInBracket) ? ` ${money(t.roomInBracket)} of room is left in the ${pct(t.bracketRate, 0)} bracket.` : ""}`
        : `Your next dollar of regular income is taxed at ${pct(t.nextDollar ?? t.marginal, 0)}; ${roomWords(t)}.`}`));
    sheet.append(section(ui, d.partners ? `${d.year}, step by step (${sepRets ? "your two returns added up, for the household budget only" : "one return for both, so it reads high"})` : `${d.year}, step by step`,
      rtable(ui, [{ label: "", get: (s) => { const [label, sub] = STEP_WORDS[s.label] ?? [s.label, s.sub]; return ui.h("span", {}, ui.h("b", {}, label), sub ? ui.h("span", { class: "rp-sub" }, ` · ${sub}`) : null); } }, { label: "Amount", num: true, get: (s) => money(s.amount) }], d.thisYear.steps)));
    const head = [t.totalTax < -0.5 ? ["Credits back", money(-t.totalTax)] : ["Federal tax", money(t.totalTax)], t.totalTax < -0.5 ? null : ["Of all income", ratePct(t.effectiveRate)]];
    // filing separately: the household's tax and rate, then a row a figure (the next dollar, the bracket, the room) with a
    // column a return, so the table stays inside a 360 px phone (verifier: a row a return with four columns was 329 px in a
    // 320 px section, and scrolled sideways at 360 px)
    const perReturn = [["The next dollar", (x) => pct(x.nextDollar, 0)], ["Bracket", (x) => pct(x.bracketRate, 0)], ["Room left in it", (x) => (Number.isFinite(x.roomInBracket) ? money(x.roomInBracket) : "top rate")]];
    sheet.append(sepRets
      ? section(ui, "The rates", d.partners ? null : figs(ui, head),
        rtable(ui, [{ label: "", get: ([label]) => ui.h("b", {}, label) }, ...sepRets.map((x) => ({ label: Theirs(x), num: true, get: ([, f]) => f(x) }))], perReturn))
      : section(ui, "The rates",
        figs(ui, [...head, ["The next dollar", pct(t.nextDollar ?? t.marginal, 0)], pct(t.bracketRate, 0) !== pct(t.nextDollar ?? t.marginal, 0) ? ["Your bracket", pct(t.bracketRate, 0)] : null, Number.isFinite(t.roomInBracket) ? ["Room left in it", big(t.roomInBracket)] : null]),
        why ? ui.h("p", { class: "rp-sub" }, `The next dollar costs ${why}.`) : null));
    const ladderTable = (rows, mine) => rtable(ui, [{ label: "Rate", get: (l) => ui.h("span", { class: l.current ? "rp-ok" : null }, pct(l.rate, 0)) }, { label: "Taxable income", get: (l) => (Number.isFinite(l.to) ? `${money(l.from)} to ${money(l.to)}` : `over ${money(l.from)}`) }, { label: mine, num: true, get: (l) => (l.filled > 0 ? money(l.filled) : "-") }, { label: "Tax", num: true, get: (l) => (l.tax > 0 ? money(l.tax) : "-") }], rows);
    sheet.append(sepRets
      ? section(ui, "The brackets", ui.h("p", {}, d.partners ? "You each file your own return, so each of you has your own brackets: the ones for a single person." : "Filing separately, each of you has your own brackets: the ones for a separate return."),
        ...sepRets.flatMap((x) => [ui.h("h3", {}, `${Whose(x)} return: ${money(x.ordinaryTaxable)} of taxable income (not counting long-term gains)`), ladderTable(x.ladder, `${Theirs(x)} in it`)]))
      : section(ui, "The brackets", ladderTable(d.ladder, "Yours in it")));
    const payLines = [];
    // the same answer as Withholding check: typed figures, else withholding estimated from pay
    // a retiree's tax on this year's IRA withdrawals: the cheaper route first, having tax held back from a withdrawal (it
    // counts as paid through the whole year), the quarters as the other way, not "past due" (round 8 review)
    const hb = !Array.isArray(pay.returns) || pay.returns.length < 2 ? pay.holdBack ?? null : null;
    const took = pay.noPay && pay.from === "none" ? `${hb ? "You have not entered any tax withheld" : "No tax is taken out of your pay"}${pay.estimatesPaid > 0 ? `. You have paid ${money(pay.estimatesPaid)} in estimates so far` : ""}`
      : `${pay.from === "typed" ? "Paychecks take out" : "Paychecks take out about"} ${money(pay.withheld)} by December${pay.from === "paycheck" ? " (our estimate, worked out from pay)" : pay.from === "mixed" ? " (partly our estimate, worked out from pay)" : ""}${pay.estimatesPaid > 0 ? ` and ${money(pay.estimatesPaid)} is paid in estimates` : ""}`;
    // filing separately: each return's own bill or refund, and its own estimated payments (compute `paying.returns`)
    const rets = Array.isArray(pay.returns) && pay.returns.length > 1 ? pay.returns : null;
    if (d.partners && !d.partners.separate) payLines.push("What each of you owes or gets back in April is not worked out yet: some pay on the Income page names neither of you, so whose paychecks pay whose tax is not known.");
    else if (rets) {
      payLines.push(d.partners ? "You each file your own return, so each return settles on its own, and one's refund cannot pay the other's bill." : `About ${money(pay.totalTax)} of tax on the two returns. ${took}. Filing separately, each return settles on its own, and one return's refund cannot pay the other's bill.`);
      for (const x of rets) payLines.push(`${Whose(x)} return: ${x.verdict === "owe" ? `about ${money(x.balance)} left to pay at filing${x.penaltyRisk ? ", enough to risk the underpayment penalty" : ""}` : x.verdict === "refund" ? `a refund of about ${money(-x.balance)} next spring` : `about right (${x.balance >= 0 ? `${money(x.balance)} to pay` : `${money(-x.balance)} back`} at filing)`}.`);
      for (const x of rets.filter((y) => y.needsEstimates)) {
        if (x.overdue) payLines.push(`Estimated payments on ${who(x)} return: ${money(x.overdue.amount)} of the payments due since ${longDate(x.overdue.due)} is not marked as paid.`);
        if (x.nextDue) payLines.push(`Estimated payments on ${who(x)} return: the ${x.nextDue.label} payment of ${money(x.nextDue.amount)} is due ${longDate(x.nextDue.due)}.`);
      }
    }
    else if (pay.verdict === "unknown") payLines.push("Whether paychecks take enough out is not known yet: the Withholding check page works it out from a pay stub.");
    else if (pay.verdict === "refund") payLines.push(`About ${money(pay.totalTax)} of tax. ${took}${pay.from === "none" && !(pay.estimatesPaid > 0) ? "; " : ", so "}you can expect a refund of about ${money(-pay.balance)} next spring.`);
    else if (pay.verdict === "owe") payLines.push(`About ${money(pay.totalTax)} of tax. ${took}, so about ${money(pay.balance)} is left to pay at filing${pay.penaltyRisk ? ", enough to risk the underpayment penalty" : ""}.`);
    else payLines.push(`About ${money(pay.totalTax)} of tax. ${took}. That is about right (${pay.balance >= 0 ? `${money(pay.balance)} to pay` : `${money(-pay.balance)} back`} at filing).`);
    if (!(d.partners && !d.partners.separate) && !rets && hb) payLines.push(`Have about ${money(hb.amount)} of tax held back from your IRA withdrawal before December 31: tax held back counts as paid through the whole year, so the quarters already past are covered too${hb.whole > hb.amount + 50 ? ` (about ${money(hb.whole)} leaves nothing to pay in April)` : ""}.`);
    if (!(d.partners && !d.partners.separate) && !rets && hb && pay.needsEstimates && (pay.overdue || pay.nextDue)) payLines.push(`Or pay by quarters instead: ${pay.overdue ? `${money(pay.overdue.amount)} now for the quarters past` : ""}${pay.overdue && pay.nextDue ? ", then " : ""}${pay.nextDue ? `${money(pay.nextDue.amount)} by ${longDate(pay.nextDue.due)}` : ""}.`);
    if (!(d.partners && !d.partners.separate) && !rets && !hb && pay.verdict !== "unknown" && pay.needsEstimates && pay.overdue) payLines.push(`Estimated payments: ${money(pay.overdue.amount)} of the payments due since ${longDate(pay.overdue.due)} is not marked as paid.`);
    if (!(d.partners && !d.partners.separate) && !rets && !hb && pay.verdict !== "unknown" && pay.needsEstimates && pay.nextDue) payLines.push(`Estimated payments: the ${pay.nextDue.label} payment of ${money(pay.nextDue.amount)} is due ${longDate(pay.nextDue.due)}.`);
    sheet.append(section(ui, "Paying it", list(ui, payLines)));
    const more = [];
    if (d.gains.hasSales) more.push(`Sales this year add about ${money(d.gains.taxOnGains)} of tax.${d.gains.carryForward < 0 ? ` ${money(-d.gains.carryForward)} of loss carries to next year.` : ""}`);
    if (d.gains.zeroRoom > 0) more.push(`You could still take about ${money(d.gains.zeroRoom)} of long-term gains this year and pay 0% tax on them.`);
    if (d.hsa) more.push(`The health savings account saves about ${money(d.hsa.taxSaved)} of tax this year; ${money(d.hsa.room)} of this year's ${money(d.hsa.limit)} limit is left.`);
    if (more.length) sheet.append(section(ui, "Gains and the HSA", list(ui, more)));
    const r = d.retirement;
    // no retirement year inside the plan (it ends before retirement, or everyone is past its end age): there is no peak year,
    // so the section says why instead of reading r.peak (Review 2026-11-06: 17 qa households never finished)
    if (r.ready && !(r.years > 0)) sheet.append(section(ui, "Tax in retirement",
      ui.h("p", {}, `There are no retirement years to tax: ${r.noYears?.why ?? "the plan has no years after work stops"}. Check ${r.noYears?.check ?? 'the retirement age and "Plan to age"'} on the People page.`)));
    // nothing saved for retirement: the shared "we can't say yet" and nothing else, never "$0 of federal tax" (p12-13)
    else if (r.ready && r.unknown) sheet.append(section(ui, "Tax in retirement", ui.h("p", {}, unknownWords(r.unknown, "its tax in retirement"))));
    else if (r.ready) sheet.append(section(ui, "Tax in retirement",
      ui.h("p", {}, `Over ${r.years === 1 ? "1 retirement year" : `${r.years} retirement years`} the plan pays about ${big(r.total)} of federal tax in today's dollars${r.years === 1 ? "" : `, ${big(r.average)} a year on average`}${r.peak && r.years > 1 ? `; the most in ${r.peak.year} (${big(r.peak.taxes)}${r.peak.why ? `, ${r.peak.why}` : ""})` : ""}.${r.bracketsOn ? "" : ` The plan itself uses a flat rate (which would charge ${big(r.flatTaxes)}); these figures run the same years through the real brackets.`}`),
      rtable(ui, [{ label: "Bracket", get: (b) => pct(b.rate, 0) }, { label: "Years in it", num: true, get: (b) => String(b.years) }], r.byBracket)));
    sheet.append(ui.h("p", { class: "rp-foot" }, `Prepared with Financial Planner on ${longDate(d.today)}. An estimate of federal income tax from the plan's figures, not a return: state tax, some credits and, after this year, the alternative minimum tax are not included. Check with the return you file.`));
  });
}
