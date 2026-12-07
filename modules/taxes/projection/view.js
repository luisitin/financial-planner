// modules/taxes/projection/view.js -- DOM only. Lifetime tax and the worst year first, the tax
// line over the years, then the year-by-year table (a list on the phone: six years, then "N more years"). Simple first
// (core/ui/more.js, docs/OPTIONAL.md): the gains each year could take at 0% (gap list, next 60, item 25) and how the tax is
// worked out, the state's rules among it (gap design #40), are two quiet rows of one card; "More on this" links the pages
// that go deeper.
import { needItem } from "../../../core/words.js";
import { parts, rest, links } from "../../../core/ui/more.js";
import { compute, stateLine, stateNames, stateNameOf, GAINS_TITLE, gainsStatus, gainsWords, gainsUseLine, FLAT_NOTE_END, FLAT_NOTE_HREF, mainBracket, rowLine, headWords } from "./compute.js";
import { lineChart } from "../../retirement/charts.js";
import { statusLabel } from "../../../core/math/tax.js";
import { unknownWords } from "../../retirement/projection/compute.js";

/** What the years count when nothing is saved for retirement yet (whole-app sweep x3): the projection's sentence, then this. */
export const UNKNOWN_WHAT = "whether the money lasts";
export const UNKNOWN_COUNTS = "These years count only your income.";

const state = { real: true };

export function render(root, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan, { today: fmt.today(), real: state.real, gains: true });
  const money = (n) => fmt.money(n, cur);
  const redraw = () => { root.innerHTML = ""; render(root, ctx); };
  if (!d.ready && !d.noYears) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Tax, year by year"), ui.h("p", { class: "lede" }, "Federal tax in every year of your retirement plan, worked out with the actual tax brackets. It needs the same answers as the Will the money last? page:"), ui.h("ul", {}, d.missing.map((m) => ui.h("li", {}, needItem(m)))), ui.row(ui.h("a", { class: "btn", href: "#/retirement/projection" }, "Open Will the money last?"))));
    return;
  }
  // no retirement year inside the plan (it ends first, or everyone is past its end age): say why, not "failed to render"
  // (Review 2026-11-06)
  if (!d.rows.length) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Tax, year by year"),
      ui.h("p", { class: "lede" }, `There are no retirement years to tax: ${d.noYears.why}. Check ${d.noYears.check} on the People page, and this page shows the federal tax in each year after work stops.`),
      ui.row(ui.h("a", { class: "btn", href: "#/household/people" }, "People"))));
    return;
  }
  const first = d.rows[0];
  const taxed = d.totals.taxes >= 0.5;
  const dollars = d.real ? "in today's dollars" : "in each year's dollars";
  // one idea: the years with the ages they start at, the yearly tax and the most in one year (kit j47, p9-proj-dup). Filing
  // status, the biggest year's cause, the years that owe nothing and the share of Social Security taxed are at the top of How
  // this is worked out. No tax: no span sentence (the headline says it). What is not counted stays here (R9: never folded).
  const span = !taxed ? "" : d.rows.length === 1 ? `1 year, ${first.year}, ${dollars}.`
    : `${d.rows.length} years from ${first.year} (${d.people.length > 1 ? "ages" : "age"} ${first.ages.join(" and ")}), ${dollars}: about ${money(d.average)} a year; the most is ${money(d.peak.taxes)} in ${d.peak.year}.`;
  const after = d.unknown ? `${unknownWords(d.unknown, UNKNOWN_WHAT)} ${UNKNOWN_COUNTS}` : !d.success ? `The money runs out in ${d.failYear}: the years after it show no tax because there is nothing left to tax.` : "";
  const lede = [span, after].filter(Boolean).join(" ");
  // the one filled step: with tax and savings on file, whether a Roth move lowers it (a question, not advice); otherwise the
  // page these years come from. That row leaves "More on this" (kit j67, j76)
  const roth = taxed && !d.unknown;
  const step = roth ? { href: "#/retirement/roth-conversions", says: "See if a Roth move lowers it ›" } : { href: "#/retirement/projection", says: "Open Will the money last? ›" };
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, headWords(d, money)),
    lede ? ui.h("p", { class: "lede" }, lede) : null,
    // the state's one sentence stays in sight (R9: "not counted yet" is never folded); how brackets rise is under How this is worked out
    ui.h("p", { class: "muted small" }, stateLine(d.state, money, d.rows.length === 1, d.state ? null : stateNameOf(plan.household?.state))),
    ui.row(ui.h("a", { class: "btn", href: step.href }, step.says)),
  ));
  // the flat-rate note says where the switch is, with one outlined button there: Withdrawal order owns the save (p9-projection-dev-notice)
  for (const n of d.notes) {
    const box = ui.notice("info", n);
    if (n.endsWith(FLAT_NOTE_END)) box.append(ui.h("div", { class: "notice-actions" }, ui.h("a", { class: "btn secondary", href: FLAT_NOTE_HREF }, "Open Withdrawal order")));
    root.append(box);
  }
  // the state's tax as a second line on the chart and a tile of its own when there is some (gap #40)
  const st = d.state && !d.state.none && d.state.total >= 1 ? d.state : null;
  const main = mainBracket(d.byBracket);
  // the federal total and the yearly average are the hero's words; the state's tile (when it has tax) and the brackets stay
  // (p9-proj-dup); no tile left, no tile card
  const tiles = [
    st ? ui.stat(`${st.name} tax`, money(st.total), `over the plan, ${money(st.average)} a year`) : null,
    // the flat rate's figure is the note's alone (no tile repeats it); the brackets as a short value and its sentence (p9-projection-rows)
    main ? ui.stat("Years by bracket", main.years === main.total ? (main.total === 1 ? "The one year" : "Every year") : `${main.years} of ${main.total} years`,
      `in the ${fmt.pct(main.rate, 0)} bracket${main.others.length ? `; ${main.others.map((x) => `${x.years} in the ${fmt.pct(x.rate, 0)} bracket`).join(", ")}` : ""}`) : null,
  ].filter(Boolean);
  if (tiles.length) root.append(ui.card(null, ui.row(...tiles)));
  const years = d.rows.map((r) => r.year);
  // a key under the chart for the two lines: a short sample of each beside its name (inline, scoped to these two spans)
  const sample = (style) => ui.h("span", { "aria-hidden": "true", style: `display:inline-block; width:24px; margin-right:6px; vertical-align:middle; border-top:2px ${style}` });
  root.append(ui.card("Tax each year",
    lineChart({ years, series: [{ values: d.rows.map((r) => r.taxes) }, ...(st ? [{ values: d.rows.map((r) => r.state), color: "var(--muted)", dash: "5 4" }] : [])], marks: d.peak ? [{ year: d.peak.year, label: "peak" }] : [], label: st ? `federal and ${st.name} tax by year` : "federal tax by year" }),
    st ? ui.h("p", { class: "muted small" }, ui.h("span", { style: "margin-right:16px; white-space:nowrap" }, sample("solid var(--accent)"), "Federal tax"), " ", ui.h("span", { style: "white-space:nowrap" }, sample("dashed var(--muted)"), `${st.name} income tax`)) : null,
    ui.h("div", { class: "form" }, ui.field("Show amounts in", ui.select([{ value: "real", label: "today's dollars" }, { value: "nominal", label: "each year's dollars" }], state.real ? "real" : "nominal", { "aria-label": "Dollars", onChange: (e) => { state.real = e.target.value === "real"; redraw(); } }))),
  ));
  const stateCol = d.state && !d.state.none;
  const recordRow = (r) => ui.h("li", {},
    ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${r.year} · ${d.people.length > 1 ? "ages" : "age"} ${r.ages.join(" / ")}`), ui.h("span", { class: "rec-value" }, money(r.taxes))),
    // the year, the ages and the tax first; what it counts under it in plain words (rowLine, p9-projection-rows)
    ui.h("div", { class: "rec-sub" }, rowLine(r, money, (x) => fmt.pct(x, 0), stateCol ? d.state.name : null)));
  root.append(ui.card("Year by year",
    ui.h("div", { class: "only-wide" }, ui.table([
      { key: "year", label: "Year" }, { key: "ages", label: d.people.length > 1 ? "Ages" : "Age", render: (r) => r.ages.join(" / ") },
      { key: "ordinary", label: "Pay and withdrawals", align: "right", render: (r) => money(r.ordinary) },
      { key: "socialSecurity", label: "Social Security", align: "right", render: (r) => r.socialSecurity > 0 ? `${money(r.socialSecurity)} (${money(r.taxableSocialSecurity)} taxed)` : "-" },
      { key: "qualified", label: "Gains, dividends", align: "right", render: (r) => r.qualified > 0 ? money(r.qualified) : "-" },
      { key: "taxableIncome", label: "Taxable", align: "right", render: (r) => money(r.taxableIncome) },
      { key: "bracketRate", label: "Bracket", align: "right", render: (r) => r.bracketRate !== null ? fmt.pct(r.bracketRate, 0) : "-" },
      { key: "taxes", label: "Tax", align: "right", render: (r) => money(r.taxes) },
      ...(stateCol ? [{ key: "state", label: `${d.state.name} tax`, align: "right", render: (r) => money(r.state) }] : []),
    ], d.rows)),
    ui.h("div", { class: "only-narrow" }, ...rest(ctx, { id: "years", items: d.rows, row: recordRow, noun: "years", one: "year" })),
  ));
  // two quiet rows of one card: the gains each year could take at 0% (only when some retirement year starts with gain in
  // taxable accounts), then how this is worked out: the federal steps, then the state's rules (gap #40) or why there are none
  root.append(ui.h("div", {}, parts(ctx,
    d.gains && { id: "gains", kind: "more", title: GAINS_TITLE, says: gainsStatus(d.gains), body: () => gainsBody(ui, d, money) },
    { id: "how", kind: "how", says: d.state && !d.state.none ? d.state.name : "", body: () => howBody(ui, d, plan) })));
  root.append(ui.h("div", {}, links(ctx, [
    { href: "#/taxes/state", ask: "What is my state's income tax this year?", says: "State" },
    roth ? null : { href: "#/retirement/roth-conversions", ask: "Would moving money to a Roth lower these taxes?", says: "Roth conversions" },
    roth ? { href: "#/retirement/projection", ask: "Will the money last?" } : null,
  ])));
}

const cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
/** The words inside "How this is worked out": what each year taxes, then the state's rules or why it has none here. */
export function howBody(ui, d, plan) {
  const s = d.state;
  // what the hero's one sentence leaves out (kit j47): the filing status and the biggest year's cause, then the years that owe
  // nothing and the share of Social Security taxed
  const big = d.peak && d.rows.length > 1 && d.totals.taxes >= 0.5 ? `; the biggest year, ${d.peak.year}, is driven by ${d.peak.why}` : "";
  const also = [d.zeroYears ? `${d.zeroYears} year${d.zeroYears === 1 ? "" : "s"} owe${d.zeroYears === 1 ? "s" : ""} nothing at all` : null,
    d.totals.taxableSocialSecurity > 0 ? `${Math.round((d.totals.taxableSocialSecurity / d.totals.socialSecurity) * 100)}% of Social Security ends up taxed` : null].filter(Boolean);
  const out = [
    ui.h("p", { class: "small" }, `These years are worked out filing ${statusLabel(d.filingStatus).toLowerCase()}${big}.${also.length ? ` ${cap(also.join(", and "))}.` : ""}`),
    ui.h("p", { class: "small" }, "Each year of retirement goes through that year's federal brackets: pensions, a partner's pay, money taken out of pre-tax accounts and Roth conversions as ordinary income; part of what is taken from taxable accounts as gains, with their dividends; and the part of Social Security the law taxes. The tax is paid from your savings in the plan's withdrawal order, so it counts the tax on the money taken out to pay it."),
    ui.h("p", { class: "small" }, "Brackets and deductions rise with the plan's inflation rate. By law the Social Security thresholds do not, so more of the benefit gets taxed over time."),
  ];
  if (!s) {
    const code = String(plan.household?.state ?? "").toUpperCase();
    // the states in the table, the three of the ten largest still to come (their tax pages could not be read yet: README), and
    // where this year's tax for the plan's own state is worked out
    const names = stateNames();
    out.push(ui.h("p", { class: "small" }, code
      ? `The app has the income tax rules of ${names.slice(0, -1).join(", ")} and ${names.at(-1)}, and of the states with no income tax. Pennsylvania, Ohio and Michigan come next. For ${stateNameOf(code) ?? "your state"}, the State tax page works out this year's tax from your own figures.`
      : "Pick your state on the State tax page, and this page adds its income tax when the app has its rules."));
  } else if (s.none) {
    out.push(ui.h("p", { class: "small" }, `${s.name}: ${s.rules[0]}.`));
  } else {
    // the state's rules, one plain line each
    out.push(ui.h("div", { class: "small" }, `${s.name}:`, ui.h("ul", { style: "margin:4px 0 12px; padding-left:20px" }, s.rules.map((x) => ui.h("li", {}, `${cap(x)}.`)))));
    if (s.yearWords) out.push(ui.h("p", { class: "small" }, `${cap(s.yearWords)}.`));
    out.push(ui.h("p", { class: "small" }, s.indexed ? `In later years ${s.name}'s brackets and deductions rise with the plan's inflation rate.` : `In later years ${s.name}'s figures stay as written in its law, so as prices rise more of the same income is taxed.`));
    if (s.local) out.push(ui.h("p", { class: "small" }, `${cap(s.local)} are not counted.`));
    // the federal tax is paid from the plan's savings; the state's is shown beside it only (README: Builder's choices)
    out.push(ui.h("p", { class: "small" }, `${s.name}'s tax is shown here only: Will the money last? does not take it out of your savings yet.`));
  }
  out.push(ui.h("p", { class: "muted small" }, s && !s.none ? "Federal brackets from the IRS; the state's from its own tax department, read in November 2026." : "Federal brackets from the IRS."));
  return out;
}

/**
 * The words inside "Gains you could take tax-free" (gap list, next 60, item 25): the line, the profit the plan counts and the years
 * whose room would cover it, the next years with room (five at most, in date order, as records: the page's list is already the
 * year list above; each says what the plan's own profit uses of its room, fix round r2), the years at or past the line, what taking it buys, what to watch when taking that profit, that nothing is
 * saved, and the next step (critic P8, 2026-11-15: the Capital gains page, last in the part). Information only: no box, no button.
 */
export function gainsBody(ui, d, money) {
  const g = d.gains, w = gainsWords(g, money);
  const stateName = g.state && g.state.counted !== false ? g.state.name : null;
  const who = d.people.length > 1 ? "ages" : "age";
  // each year's line says what the plan's own gain does there: all of the room, part of it, or none (fix round r2)
  const used = new Map(g.taken.map((t) => [t.year, t]));
  const rec = (y) => {
    const sub = gainsUseLine(y, used.get(y.year), money, stateName, { rest: g.taken.length > 0 && g.taken[0].year !== y.year });
    return ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${y.year} · ${who} ${y.ages.join(" / ")}`), ui.h("span", { class: "rec-value" }, money(y.room))),
      sub ? ui.h("div", { class: "rec-sub" }, sub) : null);
  };
  const tail = [w.total, w.over].filter(Boolean).join(" ");
  return [
    ui.h("p", { class: "small" }, w.intro),
    w.held ? ui.h("p", { class: "small" }, w.held) : null,
    g.roomYears ? ui.h("div", {}, w.label ? ui.h("p", { class: "small", style: "margin:0 0 4px" }, w.label) : null, ui.h("ul", { class: "records" }, g.next.slice(0, 5).map(rec))) : null,
    tail ? ui.h("p", { class: "small" }, tail) : null,
    w.buys ? ui.h("p", { class: "small" }, w.buys) : null,
    w.watch.length ? ui.h("div", { class: "small" }, "What to watch:", ui.h("ul", { style: "margin:4px 0 0; padding-left:20px" }, w.watch.map((x) => ui.h("li", {}, x)))) : null,
    ui.h("p", { class: "muted small" }, w.note),
    ui.h("ul", { class: "page-list" }, ui.h("li", {}, ui.h("a", { href: "#/taxes/capital-gains", class: "row-link" },
      ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, "What would selling some shares this year cost?")),
      ui.h("span", { "aria-hidden": "true", style: { color: "var(--muted)", fontSize: "22px", lineHeight: "1", alignSelf: "center" } }, "›")))),
  ];
}
