// modules/reports/retirement/view.js -- DOM only. The retirement report as a printable sheet: a
// plain-words opening, the range of outcomes chart, the plan's figures, history, Social Security,
// how the money comes out, required withdrawals, the plan every five years, the market stress tests.
import { reportFrame, printSheet, figs, rtable, wideTable, section, list, settleReport, marked, markedCell, guessFoot } from "../report-kit.js";
import { bandChart } from "../../retirement/charts.js";
import { nameIn, NameOf, needItem } from "../../../core/words.js";
import { unknownWords, unknownParts } from "../../retirement/projection/compute.js";
import { needsFirst } from "../../retirement/needs.js";

/** The report's question inside the "we can't say yet" sentence (projection unknownWords; whole-app sweep x3). */
export const UNKNOWN_WHAT = "whether the money lasts";

const lc = (s) => String(s).charAt(0).toLowerCase() + String(s).slice(1);   // "Taxable, then pre-tax, then Roth" -> "taxable, then pre-tax, then Roth"

// the answer on top (usability review 2026-11-26, p12-04): one line that is the answer, a short version, then printing. Screen
// only: the printed sheet keeps its opening paragraph, which the answer repeats on screen, so the screen hides that paragraph
// inside the sheet (the paper keeps it; report-kit's print rules hide this card)
const ANSWER_CSS = `
.rr-answer h1 { font-size: 24px; line-height: 1.25; }
.rr-answer .rr-short { margin: 4px 0 12px; padding-left: 20px; color: var(--text-2); }
.rr-answer .rr-short li { margin: 4px 0; }
@media screen { .rr-host .rp-sheet > .rp-lead { display: none; } }
`;

/**
 * retireAnswer(d, { money, big, pct }) -> { head, lines }: the report's answer from its own compute (`d`, ready), so the screen
 * and the sheet say the same: `head` whether the money lasts and to when (runs out, or can't say yet), "if our guesses hold"
 * while it rests on them; `lines` the opening paragraph's other figures, a line each, under 20 words.
 */
export function retireAnswer(d, { money, big, pct }) {
  const p = d.plan, o = d.ours;
  const guess = o && (o.spending || o.savedBy || Object.keys(o.socialSecurity ?? {}).length) ? ", if our guesses hold" : "";
  const head = d.unknown ? "We can't say yet whether your money lasts"
    : p.success ? `Your money lasts to ${p.lastsTo} and leaves about ${big(p.endReal)}${guess}`
    : `Your money runs out in ${p.shortYear}${p.shortAge ? `, at ${p.shortAge}` : ""}${guess}`;
  const lines = [
    p.retireYear ? `Spending years start in ${p.retireYear}, at ${money(p.spendingMonthly)} a month.` : `The plan spends ${money(p.spendingMonthly)} a month.`,
    d.unknown ? unknownParts(d.unknown, UNKNOWN_WHAT).sentence : null,
    // the chance line names the middle pretend future's end, so it sits beside the head's expected-returns figure with a word
    // for why the two differ (review j3-19: "leaves about $1,128,000" beside a "Typical amount left" of $1,008,000)
    d.chance && !d.unknown ? chanceLine(d.chance, { big, pct }) : null,
    d.history && d.chance && !d.unknown ? `Replayed through history since ${d.history.from}, it lasts in ${pct(d.history.rate)} of ${d.history.windows} starting years.` : null,
    p.coverage !== null ? `Social Security and pensions cover ${pct(p.coverage)} of the first retirement year's spending.` : null,
  ].filter(Boolean);
  return { head, lines };
}

/** The short version's chance line: how often the money lasts, and what the middle pretend future leaves at the end (the last
 * band's middle figure, today's dollars, the one the band chart draws). Under 20 words. */
export function chanceLine(chance, { big, pct }) {
  const mid = chance.bands?.length ? chance.bands[chance.bands.length - 1].p50 : null;
  const lead = `The money lasts in ${pct(chance.rate)} of ${chance.paths.toLocaleString("en-US")} pretend futures`;
  if (mid === null || !Number.isFinite(mid)) return `${lead}.`;
  return mid >= 500 ? `${lead}; the middle one leaves about ${big(mid)}.` : `${lead}; in the middle one it runs out.`;
}

/**
 * survivorWords(survivorMonthly, names, money) -> the Social Security a widow or widower keeps, in one sentence, or null.
 * survivorMonthly is keyed by the one who SURVIVES (social-security couple()): equal amounts read "If either of you dies, the
 * other keeps $X a month."; different ones name who dies and who keeps what (p12-11: "$3,040 a month (Pat) or $3,040 a month (Lee)").
 */
export function survivorWords(survivorMonthly, names, money) {
  const e = Object.entries(survivorMonthly ?? {}).filter(([, v]) => Number.isFinite(Number(v)));
  if (!e.length) return null;
  const nm = (id) => (names?.[id] ? nameIn(names[id]) : "the other");
  const s3 = (id, verb) => `${nm(id)} ${nm(id) === "you" ? verb : `${verb}s`}`;   // "you keep", "Lee keeps"
  if (e.length === 1) { const [id, v] = e[0]; return `If one of you dies, ${s3(id, "keep")} ${money(v)} a month.`; }
  if (e.every(([, v]) => money(v) === money(e[0][1]))) return `If either of you dies, the other keeps ${money(e[0][1])} a month.`;
  const [[a, va], [b, vb]] = e;
  return `If ${s3(b, "die")}, ${s3(a, "keep")} ${money(va)} a month; if ${s3(a, "die")}, ${s3(b, "keep")} ${money(vb)} a month.`;
}

/** Under the plan-by-year table: which years it shows and what "Coming in" counts (checked against cash-flow's income lines). */
export const YEARS_NOTE = "The first year, every fifth year, the year spending starts and the last. Coming in is Social Security, pensions, rent and the pay of anyone who keeps working past the year spending starts; pay that stops when spending starts is not listed here.";

export function render(page, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => (n === null || n === undefined ? "-" : fmt.money(Math.round(n / 10) * 10, cur));
  const big = (n) => fmt.money(Math.round(n / 1000) * 1000, cur);
  const ageTxt = (a) => { const y = Math.floor(a + 1e-9), m = Math.round((a - y) * 12); return m ? `${y} and ${m} months` : String(y); };
  const longDate = (iso) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const host = ui.h("div", { class: "rr-host" }, ui.notice("info", "Putting the retirement report together (this tries your plan thousands of times)..."));
  page.append(host);
  settleReport(ctx.computeRemote("reports/retirement", { today: fmt.today(), estimates: true }), host, ui, "retirement report", (d) => {
    host.replaceChildren();
    if (!d || !d.ready) {
      // the shared needs block (one button for the first thing missing, a ticked checklist); a gate it does not know (a plan
      // longer than the history) keeps the list and one way on
      const lead = "Whether the money lasts, the chance it does, Social Security and the plan every five years, in one report to print.";
      host.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Retirement report"),
        ...needsFirst(ui, d?.missing ?? [], lead, () => [ui.h("p", { class: "lede" }, `${lead} It needs:`),
          ui.h("ul", {}, (d?.missing ?? []).map((m) => ui.h("li", {}, needItem(m)))), ui.row(ui.h("a", { class: "btn", href: "#/retirement/projection" }, "Check Will the money last? ›"))])));
      return;
    }
    const { wrap, sheet } = reportFrame(ui, { title: "Retirement report" });
    wrap.querySelector(".row")?.remove();   // the kit's own print button: this page's is under the answer (as If something happens does)
    const p = d.plan;
    // the answer first, then printing. Nothing saved for retirement and nothing going in: the way on beside the print button,
    // outlined (print stays the one filled button), outside the sheet so it never prints (fix round, critic P1: "no way to add savings")
    const ans = retireAnswer(d, { money, big, pct: (x) => fmt.pct(x, 0) });
    host.append(ui.h("section", { class: "card accent hero rr-answer" }, ui.h("style", {}, ANSWER_CSS),
      ui.h("h1", {}, ans.head),
      ui.h("ul", { class: "rr-short", "aria-label": "The short version" }, ans.lines.map((t) => ui.h("li", {}, t))),
      ui.row(ui.button("Print or save as PDF", () => printSheet("Retirement report", sheet)), d.unknown ? ui.h("a", { class: "btn secondary", href: "#/balance/net-worth" }, "Add what you own ›") : null)), wrap);
    const o = d.ours ?? {};
    sheet.append(ui.h("h1", {}, "Retirement report"), ui.h("p", { class: "rp-sub" }, `${plan.meta?.name ? `${plan.meta.name} · ` : ""}prepared ${longDate(d.today)} · today's dollars unless said otherwise`),
      ui.h("p", { class: "rp-lead" }, [
        p.retireYear ? `Retirement, when you live on your savings, starts in ${p.retireYear}, at ${money(p.spendingMonthly)} a month.` : `The plan spends ${money(p.spendingMonthly)} a month.`,
        // nothing saved for retirement and nothing going in: the projection's own "we can't say yet", and no chance or history
        // figure after it (whole-app sweep x3, 2026-11-16: "the money runs out in 2067 ... In 0% of 1,000 pretend futures")
        d.unknown ? unknownWords(d.unknown, UNKNOWN_WHAT) : p.success ? `At expected returns the money lasts to ${p.lastsTo} and leaves about ${big(p.endReal)}.` : `At expected returns the money runs out in ${p.shortYear}${p.shortAge ? `, at ${p.shortAge}` : ""}.`,
        d.chance && !d.unknown ? `In ${fmt.pct(d.chance.rate, 0)} of ${d.chance.paths.toLocaleString("en-US")} pretend futures the money lasts${d.history ? `; replayed through history since ${d.history.from} it lasts in ${fmt.pct(d.history.rate, 0)} of ${d.history.windows} starting years` : ""}.` : "",
        p.coverage !== null ? `Guaranteed income (Social Security and pensions) covers ${fmt.pct(p.coverage, 0)} of spending in the first retirement year.` : "",
      ].filter(Boolean).join(" ")));
    if (d.chance && !d.unknown) {
      const years = d.chance.bands.map((b) => b.year);
      sheet.append(section(ui, "The range of outcomes",
        bandChart({ years, low: d.chance.bands.map((b) => Math.max(0, b.p10)), high: d.chance.bands.map((b) => b.p90), mid: d.chance.bands.map((b) => Math.max(0, b.p50)), marks: p.retireYear ? [{ year: p.retireYear, label: "retire" }] : [], height: 200, label: "Savings by year: the middle 80% of pretend futures and the middle one" }),
        ui.h("p", { class: "rp-sub" }, "The band holds the middle 80% of the pretend futures; the line is the middle one. Today's dollars.")));
    }
    sheet.append(section(ui, "The plan at expected returns",
      // under "we can't say yet" the answer's own figures (what is left at the end, what the plan can carry) are left out with it
      // (fix round, critic P1: "Left at the end $0" and "Can carry $0" beside "Not known yet")
      figs(ui, [p.retireYear ? ["Spending years start", String(p.retireYear)] : null, p.atRetirementReal !== null ? [marked("Saved by then", o.savedBy), big(p.atRetirementReal)] : null, d.unknown ? ["Whether the money lasts", "Not known yet"] : p.success ? ["The money lasts", `to ${p.lastsTo}`, "good"] : ["The money runs out", String(p.shortYear), "bad"], d.unknown ? null : ["Left at the end", big(p.endReal)], d.unknown ? null : ["Can carry a month if markets do as well as average", money(p.affordableMonthly)], [marked("Planned a month", o.spending), money(p.spendingMonthly)]]),
      list(ui, [`Spending: ${lc(p.strategy)}.`, `Withdrawals: cash first, then ${lc(p.orderLabel)}.`, p.taxMode === "brackets" ? "Tax: the federal brackets on each year's income." : "Tax: one flat rate on pre-tax withdrawals."])));
    if (d.history && !d.unknown) sheet.append(section(ui, "If history repeated",
      ui.h("p", {}, `The plan replayed from every starting year with the real returns and inflation that followed (${d.history.from} to ${d.history.to}): the money lasts in ${d.history.windows ? fmt.pct(d.history.rate, 0) : "-"} of ${d.history.windows}.`),
      d.history.worst.length ? rtable(ui, [{ label: "Hardest starting years", get: (w) => String(w.startYear) }, { label: "Result", num: true, get: (w) => (w.failAge ? `runs out at ${w.failAge}` : `lasts, ${big(w.endReal)} left`) }], d.history.worst) : null));
    if (d.socialSecurity.people.length) sheet.append(section(ui, "Social Security",
      rtable(ui, [{ label: "", get: (x) => x.name }, { label: "Claims at", get: (x) => ageTxt(x.claimAge) }, { label: "A month", num: true, get: (x) => markedCell(ui, money(x.monthly), o.socialSecurity?.[x.name]) }, ...[62, 70].map((a) => ({ label: `At ${a}`, num: true, get: (x) => money(x.options.find((o) => o.claimAge === a)?.monthly) }))], d.socialSecurity.people),
      d.socialSecurity.survivorMonthly && survivorWords(d.socialSecurity.survivorMonthly, d.socialSecurity.names, money) ? ui.h("p", { class: "rp-sub" }, survivorWords(d.socialSecurity.survivorMonthly, d.socialSecurity.names, money)) : null));
    const out = [];
    if (d.order) out.push(d.order.best === d.order.current ? `The withdrawal order (${lc(d.order.current)}) is already the one that leaves the most after tax.` : `Drawing ${lc(d.order.best)} would leave about ${big(d.order.gain)} more after tax than the plan's ${lc(d.order.current)} (Withdrawal order).`);
    if (d.roth) out.push(d.roth.gain > 500 ? `Roth conversions (${lc(d.roth.best)}) would leave about ${big(d.roth.gain)} more after tax (Roth conversions).` : "Roth conversions would make little difference to what is left after tax.");
    for (const r of d.rmd) out.push(`${NameOf(r.name)} required withdrawals begin in ${r.startYear}${r.firstRmdReal ? `, about ${money(r.firstRmdReal)} the first year` : ""}.`);
    // how savings come out says nothing while there are none to take out (fix round, critic P1: "the withdrawal order ... leaves
    // the most after tax" for $0 of savings)
    if (out.length && !d.unknown) sheet.append(section(ui, "How the money comes out", list(ui, out)));
    // a year the money does not cover is red "short" only when the answer is known; under "we can't say yet" it shows what is
    // left, in the plain colour (critic P1). On a phone the value says what it is: "$1,000 left" (it read a bare "$1,000")
    const shortCell = (r) => r.short > 0 && !d.unknown;
    // (p12-11: the first year and the year spending starts are in the list on purpose, so it is "by year", not "every 5 years";
    // the labels say what each figure counts and the line under the table names the years and what "Coming in" is)
    sheet.append(section(ui, "The plan by year",
      wideTable(ui, [{ label: "Year", get: (r) => String(r.year) }, { label: "Ages", get: (r) => r.ages.join(" / ") }, { label: "Saved", num: true, get: (r) => (r.contributions ? big(r.contributions) : "-") }, { label: "Coming in", num: true, get: (r) => (r.income ? big(r.income) : "-") }, { label: "Spent, with health insurance", num: true, get: (r) => (r.spending ? big(r.spending) : "-") }, { label: "Tax", num: true, get: (r) => (r.taxes ? big(r.taxes) : "-") },
        { label: "Left", num: true, get: (r) => (shortCell(r) ? ui.h("span", { class: "rp-bad" }, "short") : big(r.end)), narrow: (r) => (shortCell(r) ? ui.h("span", { class: "rp-bad" }, "short") : `${big(r.end)} left`) }], d.years),
      ui.h("p", { class: "rp-sub" }, YEARS_NOTE)));
    if (d.market && !d.unknown) sheet.append(section(ui, `Market stress tests (starting in ${d.hitYear})`,
      rtable(ui, [{ label: "", get: (m) => m.title }, { label: "Result", num: true, get: (m) => (m.success ? ui.h("span", { class: "rp-ok" }, `lasts, ${big(m.endReal)} left`) : ui.h("span", { class: "rp-bad" }, `runs out at ${m.failAge}`)) }], d.market)));
    if (d.ours) sheet.append(guessFoot(ui));
    sheet.append(ui.h("p", { class: "rp-foot" }, `Prepared with Financial Planner on ${longDate(d.today)}. The pretend futures draw returns around the plan's assumptions; history repeats only in rhyme. Look at it again at least once a year.`));
  });
}
