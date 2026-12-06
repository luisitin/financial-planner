// modules/reports/plan-summary/view.js -- DOM only. The plan summary as a document: a plain-words
// opening paragraph, then where you stand, each month's money, retirement, protection, goals, debts,
// the milestones ahead, the next steps, the plan's health and the assumptions. "Print or save as PDF"
// prints the same sheet on its own (report-kit.js). Runs on the PC when connected.
import { reportFrame, printSheet, figs, rtable, section, list, settleReport, marked, markedCell, guessFoot } from "../report-kit.js";
import { NEEDS, needButtons } from "../../retirement/needs.js";
import { isYou, nameIn } from "../../../core/words.js";
import { STATE_NAMES } from "../../taxes/state/compute.js";
import { unknownParts } from "../../retirement/projection/compute.js";

// a person inside a sentence: the unnamed first adult ("Me" from Get started) is "you", the unnamed partner "your spouse",
// a typed name as typed; someone else left without a name stays as they are (round 7, 2026-11-06)
const said = (p) => (p.role === "self" || !isYou(p.name) ? nameIn(p.name) : p.name);

/** Why the Plan health page shows no score yet, in the summary's words (c3 fix P1/G1; the yearly review says the same). */
const NOT_YET = { spending: "it needs what you spend", parts: "it needs two of its parts worked out first", basics: "it needs who you are, what you own and what you spend" };
const NOT_YET_LINE = { spending: "The score appears once the plan knows what you spend.", parts: "The score appears once more of its parts can be worked out.", basics: "The score appears once the plan knows who you are, what you own and what you spend." };

// the answer on top (usability review 2026-11-26, p12-04): one line that is the answer, a short version of three or four lines,
// then printing. Screen only: the printed sheet keeps its opening paragraph, which the answer repeats on screen, so the screen
// hides that paragraph inside the sheet (the paper keeps it; report-kit's print rules hide this card)
const ANSWER_CSS = `
.ps-answer h1 { font-size: 24px; line-height: 1.25; }
.ps-answer .ps-short { margin: 4px 0 12px; padding-left: 20px; color: var(--text-2); }
.ps-answer .ps-short li { margin: 4px 0; }
.ps-answer .needs-block + .row { margin-top: 10px; }
@media screen { .ps-host .rp-sheet > .rp-lead { display: none; } }
/* the debts table's five columns inside a 320 px phone (it ran 10 px off the edge) */
@media screen and (max-width: 360px) { .ps-host .rp-sheet th, .ps-host .rp-sheet td { padding-left: 3px; padding-right: 3px; } .ps-host .rp-sheet th { letter-spacing: 0; } }
`;

/** Clauses joined by "; " into one sentence with a capital and a full stop, or null with none. */
const sentence = (parts) => { const t = parts.filter(Boolean).join("; "); return t ? `${t.charAt(0).toUpperCase()}${t.slice(1)}.` : null; };
/** The guesses a retirement answer rests on (the summary's own marks): true while one of them is ours. */
const restsOnGuesses = (o) => !!(o && (o.planned || o.savedBy || o.socialSecurity));

/**
 * summaryAnswer(d, { money, big, pct, who }) -> { head, lines }: the plan summary's answer from its own compute (`d`, ready), so
 * the screen and the sheet say the same: `head` whether the money lasts and to when (or runs out, or is not known yet), "if our
 * guesses hold" while the answer rests on them; `lines` the opening paragraph's other figures, a line each, under 20 words.
 */
export function summaryAnswer(d, { money, big, pct, who }) {
  const r = d.retirement ?? {};
  const guess = restsOnGuesses(d.ours) ? ", if our guesses hold" : "";
  const head = !r.ready ? "Whether your money lasts is not known yet"
    : r.unknown ? "We can't say yet whether your money lasts"
    : r.success ? `Your money lasts to ${r.lastsTo} and leaves about ${big(r.endReal)}${guess}`
    : `Your money runs out in ${r.shortYear}${r.shortAge ? `, at ${r.shortAge}` : ""}${guess}`;
  const lines = [
    `For ${who}.`,
    `You own ${money(d.netWorth.assets)} and owe ${money(d.netWorth.liabilities)}: a net worth of ${money(d.netWorth.netWorth)}.`,
    r.ready && r.unknown ? unknownParts({ nothingSaved: !!r.nothingSaved }, "whether the money will last").sentence : null,
    r.ready && !r.unknown ? sentence([r.retireYear ? `spending years start in ${r.retireYear}` : null, r.chance !== null ? `the money lasts in ${pct(r.chance)} of ${r.paths.toLocaleString("en-US")} pretend futures` : null]) : null,
    d.health ? (d.health.notYet ? `Plan health: no score yet (${NOT_YET[d.health.notYet]}).` : `Plan health: ${d.health.score} out of 100 (${d.health.band.toLowerCase()}).`) : null,
  ].filter(Boolean);
  return { head, lines };
}

/** What the summary needs before it can be drawn (its own gate: the people), as a checklist with one button that says what to add. */
function needsCard(ui, missing) {
  const h = ui.h;
  const people = NEEDS[0];
  const cap = (t) => String(t).charAt(0).toUpperCase() + String(t).slice(1);
  return h("section", { class: "card accent hero" }, h("h1", {}, "Plan summary"),
    h("p", { class: "lede" }, "A printable overview of your whole plan: where you stand, each month's money, retirement, goals, debts and the next steps. First it needs:"),
    ui.row(h("a", { class: "btn", href: people.href }, "Add who is in the plan ›")),
    h("ol", { class: "steps", style: { marginTop: "12px" }, "aria-label": "What this report needs" },
      ...(missing.length ? missing : ["the people in your household"]).map((m, i) => h("li", { class: i ? null : "next" }, h("span", { class: "num", "aria-hidden": "true" }, String(i + 1)), h("span", { class: "lbl" }, cap(m))))));
}

export function render(page, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  // the month's own figures and the net worth: to the dollar as the Dashboard says them, also with uneven pay held back (wording follow-up n01, D1);
  // estimates (goal targets, what the plan can carry, the stress cuts) keep the $10 their own pages show (D2)
  const money = (n) => (n === null || n === undefined ? "-" : fmt.money(Math.round(n), cur));
  const est = (n) => (n === null || n === undefined ? "-" : fmt.money(Math.round(n / 10) * 10, cur));
  const big = (n) => fmt.money(Math.round(n / 1000) * 1000, cur);
  const pct = (x, d = 0) => fmt.pct(x, d);
  const longDate = (iso) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const monthYear = (iso) => iso ? new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, 1).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "-";
  const host = ui.h("div", { class: "ps-host" }, ui.notice("info", "Putting your plan summary together..."));
  page.append(host);
  settleReport(ctx.computeRemote("reports/plan-summary", { today: fmt.today(), estimates: true }), host, ui, "plan summary", (d) => {
    host.replaceChildren();
    if (!d || !d.ready) {
      host.append(needsCard(ui, d?.missing ?? []));
      return;
    }
    const title = `Financial plan summary${d.household.name ? `: ${d.household.name}` : ""}`;
    const { wrap, sheet } = reportFrame(ui, { title });
    wrap.querySelector(".row")?.remove();   // the kit's own print button: this page's is under the answer (as If something happens does)
    const names = d.household.people.map((p) => `${said(p)}${p.age !== null ? ` (${p.age})` : ""}`);
    const who = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0];
    const adults = d.household.people.filter((p) => p.role !== "dependent");
    const r = d.retirement;
    const o = d.ours ?? {};
    const dm = (x) => o.debts?.[d.debts.indexOf(x)] ?? {};

    // the answer first, then printing; with the retirement answer waiting on a page, the shared needs block's way on, outlined
    // under the one filled Print (as the Retirement report's "Add what you own ›")
    const ans = summaryAnswer(d, { money, big, pct, who });
    host.append(ui.h("section", { class: "card accent hero ps-answer" }, ui.h("style", {}, ANSWER_CSS),
      ui.h("h1", {}, ans.head),
      ui.h("ul", { class: "ps-short", "aria-label": "The short version" }, ans.lines.map((t) => ui.h("li", {}, t))),
      r.ready ? null : needButtons(ui, r.missing, { quiet: true }),
      ui.row(ui.button("Print or save as PDF", () => printSheet(title, sheet)))), wrap);

    // the opening paragraph
    const lead = [
      `This plan is for ${who}.`,
      r.ready && r.retireYear ? `${adults.length > 1 ? "The household's" : "The"} spending years start in ${r.retireYear}.` : null,
      `Today ${adults.length > 1 ? "you own" : "you own"} ${money(d.netWorth.assets)} and owe ${money(d.netWorth.liabilities)}: a net worth of ${money(d.netWorth.netWorth)}.`,
      // not known yet: Will the money last?'s own words for its two cases (told us nothing, or told us nothing is saved; z2)
      r.ready && r.unknown ? `Retirement: not known yet. ${unknownParts({ nothingSaved: !!r.nothingSaved }, "whether the money will last").sentence}` : null,
      r.ready && !r.unknown ? (r.success ? `At the plan's own assumptions the money lasts to ${r.lastsTo}, leaving about ${big(r.endReal)} in today's dollars` : `At the plan's own assumptions the money runs out in ${r.shortYear}${r.shortAge ? `, at ${r.shortAge}` : ""}`) + (r.chance !== null ? `; in ${pct(r.chance)} of ${r.paths.toLocaleString("en-US")} pretend futures it lasts.` : ".") : null,
      d.health ? (d.health.notYet ? `Plan health: no score yet (${NOT_YET[d.health.notYet]}).` : `Plan health: ${d.health.score} out of 100 (${d.health.band.toLowerCase()}).`) : null,
    ].filter(Boolean).join(" ");
    sheet.append(
      ui.h("h1", {}, "Financial plan summary"),
      ui.h("p", { class: "rp-sub" }, `${d.household.name ? `${d.household.name} · ` : ""}${d.household.filing}${d.household.state ? ` · ${STATE_NAMES[d.household.state] ?? d.household.state}` : ""} · prepared ${longDate(d.today)}`),
      ui.h("p", { class: "rp-lead" }, lead));

    sheet.append(section(ui, "Where you stand",
      // a figure resting on our guesses says so in its label (smart guesses C8; d.ours, only while one does)
      figs(ui, [[marked("Net worth", o.netWorth), money(d.netWorth.netWorth)], [marked("What you own", o.assets), money(d.netWorth.assets)], [marked("What you owe", o.liabilities), money(d.netWorth.liabilities)], [marked("Cash", o.cash), money(d.netWorth.cash)], [marked("Invested for later", o.investable), money(d.netWorth.investable)]]),
      d.netWorth.investable > 0 ? ui.h("p", { class: "rp-sub" }, `Invested money by tax treatment: taxable ${money(d.netWorth.byTaxBucket.taxable)}, pre-tax ${money(d.netWorth.byTaxBucket.deferred)}, tax-free ${money(d.netWorth.byTaxBucket.free)}.`) : null));

    if (d.cashflow) {
      const c = d.cashflow;
      // every line Next best action takes off the month, so the rows add up to the bottom line (review 2026-11-02: business
      // costs, state tax, the extra on debts and the side income held back were missing); a federal tax below zero is a credit
      const off = (v) => (v < 0 ? `+ ${money(-v)}` : `- ${money(v)}`);
      const some = (v) => (v ?? 0) > 0.5;
      sheet.append(section(ui, "Each month",
        rtable(ui, [{ label: "", get: (x) => x[0] }, { label: "a month", num: true, get: (x) => x[1] }], [
          [marked("Income before tax", o.income), money(c.gross)], ...(some(c.businessCosts) ? [["Business costs", off(c.businessCosts)]] : []),
          ["Federal income tax", off(c.federalTax)], ["Social Security and Medicare tax", off(c.payrollTax)], ...(some(c.stateTax) ? [["State income tax", off(c.stateTax)]] : []), [marked("Spending", o.spending), off(c.spending)],
          [marked("Retirement saving", o.retirementSaving), off(c.retirementSaving)], ["Saving for goals", off(c.goalSaving)], ...(some(c.debtExtra) ? [["Extra on debts (Pay off debts)", off(c.debtExtra)]] : []),
          ...(some(c.held) ? [["Side income above what you count on, after its tax", off(c.held)]] : []), [c.monthly >= 0 ? "Left over" : "Short", money(c.monthly)],
        ]),
        ui.h("p", { class: "rp-sub" }, `${some(c.stateTax) ? "State income tax is worked out on this income from the State tax page, or from your state's own brackets; local taxes are not counted." : c.stateKnown ? "Local taxes are not counted." : "State income tax is not counted yet: its rate goes on the State tax page."}${some(c.held) ? " Side income above the careful figure you count on is left out of the spare: a bonus to save when it comes." : ""}`)));
    }

    if (r.ready) sheet.append(section(ui, "Retirement",
      figs(ui, [
        ["Spending years start", r.retireYear ? String(r.retireYear) : "now"],
        // nothing saved for retirement on file: said so, never a $0 that reads as a figure (critic F3)
        r.unknown ? ["Retirement savings", r.nothingSaved ? "Nothing saved yet" : "Not entered yet"] : r.atRetirementReal !== null ? [marked("Saved by then (today's dollars)", o.savedBy), big(r.atRetirementReal)] : null,
        r.unknown ? ["Does the money last?", "Not known yet"] : r.success ? ["The money lasts", `to ${r.lastsTo}`, "good"] : ["The money runs out", String(r.shortYear), "bad"],
        r.chance !== null && !r.unknown ? ["Chance it lasts (pretend futures)", pct(r.chance), r.chance >= 0.85 ? "good" : r.chance < 0.7 ? "bad" : null] : null,
        r.unknown ? null : ["You could spend each month if markets do as well as average", est(r.affordableMonthly)], [marked("Planned a month", o.planned), money(r.spendingMonthly)],
        r.socialSecurityMonthly > 0 ? [marked("Social Security a month", o.socialSecurity), money(r.socialSecurityMonthly)] : null,
      ]),
      // short: Goal seek's own answers (the Plan health score's hint), never planned less affordable, which can be all of the
      // spending and still not make it last (round 8 review, 2026-11-06)
      r.unknown ? null : ui.h("p", {}, r.affordableMonthly >= r.spendingMonthly ? `If markets do as well as average, the plan can pay for about ${est(r.affordableMonthly - r.spendingMonthly)} a month more than it spends, steady after inflation; less in a bad run of years (Will the money last? shows how much less).` : r.hint ?? "To last even if markets do as well as average, the plan needs more saving, a later retirement or less spending: Goal seek works out each.")));

    // with no retirement savings on file the stress tests have nothing to test: "Retirement: not known yet" above, so no "survives
    // 0 of 10 shocks ... runs out at 65" under it (critic F4)
    if (d.protection && r.ready && r.unknown) sheet.append(section(ui, "Protection: the stress tests",
      ui.h("p", {}, "The stress tests need your retirement savings first. Add what you have saved, and the plan is tried against ten shocks, from a market crash to a job loss or a long life.")));
    else if (d.protection) sheet.append(section(ui, "Protection: the stress tests",
      ui.h("p", {}, `The plan survives ${d.protection.passed} of ${d.protection.total} shocks: five real market crises, lower returns, a job loss, never working again, a death, a long life and a care home.`),
      // a cut as big as the planned spending is no answer: said plainly (round 8 review)
      d.protection.failing.length ? list(ui, d.protection.failing.map((f) => ui.h("span", {}, ui.h("span", { class: "rp-bad" }, `${f.title}: `), `runs out ${f.failAge ? `at ${f.failAge}` : `in ${f.failYear}`}; ${r.ready && -f.roomMonthly >= r.spendingMonthly - 0.5 ? "even spending nothing would not make it last" : `about ${est(-f.roomMonthly)} a month less spending would make it last`}.`))) : ui.h("p", { class: "rp-ok" }, "No shock runs the money out.")));

    if (d.goals.length) sheet.append(section(ui, "Goals",
      rtable(ui, [{ label: "Goal", get: (g) => `${g.icon ? g.icon + " " : ""}${g.name}` }, { label: "Target", num: true, get: (g) => markedCell(ui, est(g.target), o.goals?.[d.goals.indexOf(g)]) }, { label: "By", get: (g) => monthYear(g.targetDate) }, { label: "Status", get: (g) => ui.h("span", { class: g.status === "done" || g.status === "on track" ? "rp-ok" : g.status === "behind" || g.status === "past due" ? "rp-warn" : null }, g.startsIn ? `starts ${g.startsIn}` : g.status) }], d.goals)));

    if (d.debts.length) sheet.append(section(ui, "Debts",
      rtable(ui, [{ label: "Debt", get: (x) => x.name }, { label: "Owed", num: true, get: (x) => markedCell(ui, money(x.owed), dm(x).owed) }, { label: "Rate", num: true, get: (x) => (x.rate === null ? "-" : markedCell(ui, pct(x.rate, 1), dm(x).rate)) }, { label: "Payment", num: true, get: (x) => (x.payment ? markedCell(ui, money(x.payment), dm(x).payment) : "-") }, { label: "Paid off", get: (x) => monthYear(x.payoffDate) }], d.debts),
      // the payoff plan's dates: say so, and the own-payment date where it differs (the Debts page's)
      // a date holds while the same payment is kept up ("on its own payment" read as "paying the minimum"; round 8 review)
      d.debts.some((x) => x.ownPayoffDate) ? ui.h("p", { class: "small" }, `Paid off: on the payoff plan, each debt's payment moving onto the next once it is paid off. If you keep paying today's payments, ${d.debts.filter((x) => x.ownPayoffDate).map((x) => `the ${x.name} runs to ${monthYear(x.ownPayoffDate)}`).join(", ")}.`) : null));

    if (d.milestones.length) sheet.append(section(ui, "The next ten years",
      rtable(ui, [{ label: "When", get: (e) => (e.date ? monthYear(e.date) : String(e.year)) }, { label: "", get: (e) => `${e.icon} ${e.title}` }], d.milestones)));

    if (d.nextSteps.length) sheet.append(section(ui, "Next steps", ui.h("ol", { class: "rp-list" }, d.nextSteps.map((s) => ui.h("li", {}, ui.h("b", {}, `${s.title}. `), s.detail)))));

    // (retirement not known yet: the parts waiting for that answer, retirement and protection, read "not known yet", as the Plan
    // health page says it, not "0 out of 25"; every other part keeps its points, as on every sheet; z2 and its fix round, M2)
    // (a part the score could not judge for its own reason, Goals with no dated goal, says that reason under its name in the
    // score's words, as a guess mark sits under a figure, and the score's next step for it when Next steps above do not; ha (b))
    // no score yet on the Plan health page: one line, no score and no points table (c3 fix P1/G1)
    // (two parts not measured: the parts' table stays, as the Plan health page keeps "The 7 parts" one tap away; no total)
    if (d.health?.notYet && d.health.notYet !== "parts") sheet.append(section(ui, "Plan health: no score yet", NOT_YET_LINE[d.health.notYet]));
    else if (d.health) sheet.append(section(ui, d.health.notYet ? "Plan health: no score yet" : `Plan health: ${d.health.score} out of 100`, d.health.notYet ? NOT_YET_LINE.parts : null,
      rtable(ui, [{ label: "Part", get: (p) => (p.why ? ui.h("span", {}, p.title, ui.h("span", { class: "rp-sub", style: { display: "block" } }, p.step ? `${p.why} ${p.step}` : p.why)) : p.title) }, { label: "Points", num: true, get: (p) => (p.notKnown ? "not known yet" : `${Number.isInteger(p.points) ? p.points : p.points.toFixed(1)} out of ${p.max}`) }], d.health.parts)));

    const as = d.assumptions;
    sheet.append(section(ui, "Assumptions",
      list(ui, [`Inflation ${pct(as.inflation, 1)} a year; stocks earn ${pct(as.returnStocks, 1)} and bonds ${pct(as.returnBonds, 1)} a year before inflation.`,
        `Retirement at ${adults.map((p) => `${p.retirementAge ?? as.retirementAge} for ${said(p)}`).join(", ")}; the plan runs to age ${as.planEndAge}.`,
        as.taxMode === "brackets" ? "Tax in retirement through the federal brackets." : "Tax in retirement at one flat rate on pre-tax withdrawals.",
        "Amounts are in today's dollars unless said otherwise."])),
      // (spread: a null handed to append is written as the word "null")
      ...(d.ours ? [guessFoot(ui)] : []),
      ui.h("p", { class: "rp-foot" }, `Prepared with Financial Planner on ${longDate(d.today)} from the figures in the plan. Projections are estimates built on the assumptions above, not promises; markets, laws and lives change. Look at it again at least once a year.`));
  });
}
