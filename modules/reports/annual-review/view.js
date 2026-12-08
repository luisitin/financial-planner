// modules/reports/annual-review/view.js -- DOM only. The year in review as a printable sheet: an
// opening, net worth over the year, the money in and out, where it went, the months reviewed and
// their notes, the goals, the plan's health, and what next year holds.
import { reportFrame, printSheet, figs, rtable, wideTable, section, list, settleReport, marked, guessFoot } from "../report-kit.js";
import { lineChart } from "../../retirement/charts.js";
import { theCard, monthsWords, shortDate } from "../../transactions/ledger/compute.js";
import { sentenceOf, staleWords } from "../../balance/net-worth/path.js";

let year = null;   // the year picked on this device
/** What the page says while there is nothing to review (p12-02). */
export const GATE = "This review needs the basics first: your accounts on the Net worth page.";

// the answer on top (usability review 2026-11-26, p12-04), as the Retirement report does: one line that is the answer, a short
// version, then printing. Screen only: the printed sheet keeps its opening paragraph, which the answer repeats on screen, so the
// screen hides that paragraph inside the sheet (the paper keeps it; report-kit's print rules hide this card)
const ANSWER_CSS = `
.ar-answer h1 { font-size: 24px; line-height: 1.25; }
.ar-answer .ar-short { margin: 4px 0 12px; padding-left: 20px; color: var(--text-2); }
.ar-answer .ar-short li { margin: 4px 0; }
.ar-answer .ar-note { margin: 0 0 12px; }
@media screen { .ar-host .rp-sheet > .rp-lead { display: none; } }
`;

/** The plan's health in the sheet's own words (one sentence on screen and on paper). */
export const healthWords = (h) => (!h ? null : h.notYet ? `The plan's health score: not yet (${h.notYet === "spending" ? "it needs what you spend" : "two of its parts cannot be worked out yet"}).` : `The plan's health today: ${h.score} out of 100 (${String(h.band).toLowerCase()}).`);

/**
 * reviewAnswer(d, { money, pct, longDate }) -> { head, lines }: the year's answer from the review's own compute (`d`, ready),
 * every figure as the compute returns it (nothing summed here): `head` how net worth moved over the year, else what was kept of
 * what came in, else the net worth, else that nothing from the year is in the plan; `lines` the rest, a line each, under 20
 * words, at most four (the least needed left for the sheet). A net-worth head that rests on our guesses says so.
 */
export function reviewAnswer(d, { money, pct, longDate }) {
  const nw = d.netWorth, m = d.money;
  const when = d.partial ? `In ${d.year} so far` : `In ${d.year}`;
  const kept = m && m.rate !== null && m.rate >= 0;
  const mark = (t) => (d.ours ? marked(t, "partly") : t);
  const at = (x) => (x.live ? "today" : `on ${longDate(x.date)}`);
  let head, used = null;
  if (nw && nw.change !== null) {
    const same = Math.abs(nw.change) < 0.5, dir = nw.change >= 0 ? "up" : "down";
    head = mark(nw.last.live
      ? (same ? `Your net worth is the same as on ${longDate(nw.first.date)}: ${money(nw.last.netWorth)}` : `Your net worth is ${dir} ${money(Math.abs(nw.change))} since ${longDate(nw.first.date)}, to ${money(nw.last.netWorth)}`)
      : (same ? `In ${d.year} your net worth stayed at ${money(nw.last.netWorth)}` : `In ${d.year} your net worth went ${dir} ${money(Math.abs(nw.change))}, to ${money(nw.last.netWorth)}`));
    used = "nw";
  } else if (m) {
    head = kept ? `${when} you kept ${pct(m.rate)} of the ${money(m.in)} that came in` : `${when} ${money(m.in)} came in and ${money(m.out)} went out`;
    used = "money";
  } else if (nw) {
    head = mark(nw.last.netWorth >= 0
      ? (nw.last.live ? `Your net worth today is ${money(nw.last.netWorth)}` : `Your net worth on ${longDate(nw.last.date)} was ${money(nw.last.netWorth)}`)
      : `You owe ${money(-nw.last.netWorth)} more than you own ${at(nw.last)}`);
    used = "nw";
  } else head = `Nothing from ${d.year} is in the plan yet`;
  const monthsIn = d.partial ? Number(d.today.slice(5, 7)) : 12, n = d.reviews.count;
  const g = d.goals, open = g.open.length, reached = g.reached.length;
  const goalLine = !open && !reached ? null
    : !reached ? `${open} goal${open === 1 ? "" : "s"} still open, none reached yet.`
    : `${reached > 2 ? `${reached} goals reached` : `Reached: ${g.reached.join(" and ")}`}${open ? `; ${open} still open` : ""}.`;
  // each line with how much it is needed (the lowest goes first when there are more than four)
  const all = [
    [1, used !== "money" && m ? `${money(m.in)} came in and ${money(m.out)} went out${kept ? `; ${pct(m.rate)} of it was kept` : ""}.` : null],
    [5, used === "money" && nw ? `${nw.last.netWorth >= 0 ? `Your net worth ${nw.last.live ? "today is" : `on ${longDate(nw.last.date)} was`} ${money(nw.last.netWorth)}` : `You owe ${money(-nw.last.netWorth)} more than you own ${at(nw.last)}`}.` : null],
    // (p12-09: "0 of 12 months checked in on yet." read as a failure; none yet says the way on)
    [2, n ? `${n} of ${monthsIn} ${monthsIn === 1 ? "month" : "months"} checked in on.` : "No month checked in on yet: the Monthly check-in takes ten minutes."],
    [4, goalLine],
    [3, healthWords(d.health)],
    [6, !nw || nw.change === null ? "Save your totals each month on Net worth and next year's review shows the change." : null],
  ].filter(([, t]) => t);
  const keep = new Set(all.map(([w]) => w).sort((a, b) => a - b).slice(0, 4));
  return { head, lines: all.filter(([w]) => keep.has(w)).map(([, t]) => t) };
}

export function render(page, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const today = fmt.today();
  const longDate = (iso) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  // what went to a card whose own file isn't in, card by card with its months: "$640 of what went out in July went to the
  // Visa card; its July file isn't in, so it counts as one line until you import it." (2026-11-02)
  // a card whose file starts after some of those payments: "before its file starts on 8/20" (re-check 2026-11-02: "its files
  // for those months aren't in" was said of an August whose file is in from the 20th)
  const cardSay = (m) => (m.cardMonths ?? []).filter((c) => c.total >= 1).map((c) => {
    const when = monthsWords(c.months), one = c.months.length === 1, from = / to /.test(when) ? "from" : "in";
    if (c.first && c.months.every((ym) => ym <= c.first.slice(0, 7))) return ` ${money(c.total)} of what went out ${from} ${when} went to ${theCard(c.name)} before its file starts on ${shortDate(c.first)}; it counts as one line ${one ? "" : "a month "}until you import the days before.`;
    return ` ${money(c.total)} of what went out ${from} ${when} went to ${theCard(c.name)}; ${one ? `its ${when} file isn't in, so it counts as one line until you import it.` : "its files for those months aren't in, so it counts as one line a month until you import them."}`;
  }).join("") || (m.cards >= 1 ? ` ${money(m.cards)} of what went out was paid to a card whose own file isn't in, so it counts as one line until that file is imported.` : "");
  // the days an account's files miss: "Chase checking has no lines from 7/31 to 8/2, so July and August leave out what happened then."
  // a payment counted for neither card is its own sentence: "$2,610 went to one of your Chase cards in October; bring in ..." (re-check 4)
  const gapSay = (m) => (m.gaps ?? []).slice(0, 2).map((g) => (g.unsure ? ` ${g.why}.` : ` ${g.why}, so ${monthsWords(g.yms)} ${g.yms.length > 1 ? "leave" : "leaves"} out what happened then.`)).join("");
  const host = ui.h("div", { class: "ar-host" }, ui.notice("info", "Rolling the year up..."));
  page.append(host);
  settleReport(ctx.computeRemote("reports/annual-review", { today, year }), host, ui, "year in review", (d) => {
    host.replaceChildren();
    if (!d || !d.ready) { host.append(ui.notice("warn", `The review needs ${(d?.missing ?? []).join(", ")}.`)); return; }
    // nothing to review yet: no account and no bank file. The same gate as the other reports, one button, no print and no
    // score (review 2026-11-26, p12-02: "The plan's health today: 0 out of 100 (needs work)" under a filled Print on an empty plan)
    if (!(plan.accounts ?? []).length && !(plan.transactions ?? []).length) {
      host.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Annual review pack"),   // (one name on the screen, the page's own title; c3 fix P18)
        ui.h("p", { class: "lede" }, GATE),
        ui.row(ui.h("a", { class: "btn", href: "#/balance/net-worth" }, "Add what you own \u203a"))));
      return;
    }
    const thisYear = Number(today.slice(0, 4));
    host.append(ui.h("div", { class: "chips", role: "group", "aria-label": "Year" }, [thisYear, thisYear - 1].map((y) => ui.h("button", { type: "button", class: `chip${d.year === y ? " on" : ""}`, "aria-pressed": d.year === y ? "true" : "false", onClick: () => { year = y; ctx.redraw(); } }, y === thisYear ? `${y} so far` : String(y)))));
    // (a year chip only redraws the page: opening a year writes nothing to the plan)
    const { wrap, sheet } = reportFrame(ui, { title: `${d.year} in review` });
    wrap.querySelector(".row")?.remove();   // the kit's own print button: this page's is under the answer (as the Retirement report does)
    const nw = d.netWorth, m = d.money;
    const ans = reviewAnswer(d, { money, pct: (x) => fmt.pct(x, 0), longDate });
    // the caveats the sheet's opening paragraph carries, kept on screen (that paragraph is hidden there): a card's file or an
    // account's days not in, and the date of a finished year's last saved total
    const note = [m ? `${cardSay(m)}${gapSay(m)}`.trim() : "", nw?.lastSaved ? `The last total saved that year is from ${longDate(nw.lastSaved)}.` : ""].filter(Boolean).join(" ");
    host.append(ui.h("section", { class: "card accent hero ar-answer" }, ui.h("style", {}, ANSWER_CSS),
      ui.h("h1", {}, ans.head),
      ui.h("ul", { class: "ar-short", "aria-label": "The short version" }, ans.lines.map((t) => ui.h("li", {}, t))),
      note ? ui.h("p", { class: "muted small ar-note" }, note) : null,
      ui.row(ui.button("Print or save as PDF", () => printSheet(`${d.year} in review`, sheet)))), wrap);
    const monthsIn = d.partial ? Number(d.today.slice(5, 7)) : 12;
    sheet.append(ui.h("h1", {}, `${d.year} in review`), ui.h("p", { class: "rp-sub" }, `${plan.meta?.name ? `${plan.meta.name} · ` : ""}${d.partial ? "the year so far · " : ""}prepared ${longDate(d.today)}`),
      ui.h("p", { class: "rp-lead" }, [
        !nw ? "No totals were saved on Net worth this year: save one each month and next year's review will show the change."
          : nw.change === null ? `Net worth is ${money(nw.last.netWorth)} ${nw.last.live ? "today" : `on ${longDate(nw.last.date)}`}. Save it each month on Net worth and the review will show the change through the year.`
          : `Net worth went from ${money(nw.first.netWorth)} on ${longDate(nw.first.date)} to ${money(nw.last.netWorth)} ${nw.last.live ? "today" : `on ${longDate(nw.last.date)}`}: ${Math.abs(nw.change) < 0.5 ? "no change" : `${nw.change >= 0 ? "up" : "down"} ${money(Math.abs(nw.change))}`}.${nw.lastSaved ? ` (The last total saved that year is from ${longDate(nw.lastSaved)}.)` : ""}`,
        m ? `${money(m.in)} came in and ${money(m.out)} went out${m.rate !== null ? `; ${fmt.pct(m.rate, 0)} of it was kept` : ""}.${cardSay(m)}${gapSay(m)}` : "",
        `${d.reviews.count} of ${monthsIn} ${monthsIn === 1 ? "month" : "months"} ${d.reviews.count === 1 ? "was" : "were"} reviewed.`,
        healthWords(d.health) ?? "",
      ].filter(Boolean).join(" ")));
    if (nw) sheet.append(section(ui, "Net worth",
      figs(ui, [nw.first ? [`On ${longDate(nw.first.date)}`, money(nw.first.netWorth)] : null, [marked(nw.last.live ? "Today" : `On ${longDate(nw.last.date)}`, d.ours?.netWorth), money(nw.last.netWorth)], nw.change === null ? null : ["Change", `${nw.change >= 0 ? "+" : "-"}${money(Math.abs(nw.change))}`, nw.change >= 0 ? "good" : "bad"]].filter(Boolean)),
      nw.points.length >= 3 ? lineChart({ years: nw.points.map((p) => new Date(Number(p.date.slice(0, 4)), Number(p.date.slice(5, 7)) - 1, 1).toLocaleDateString("en-US", { month: "short" })), series: [{ values: nw.points.map((p) => p.netWorth) }], height: 170, label: "Net worth through the year" }) : null));
    // gap #35: today's savings against the path an earlier plan drew, only once Net worth has kept one six months ago
    if (d.path) sheet.append(section(ui, "Savings against your earlier plan",
      // savings only, said in the sentence's own paragraph: "Net worth" just above counts the home too and can move the other way
      ui.h("p", {}, sentenceOf(d.path, d.today, money), ` This is savings only: a home or a car is not counted${nw ? ", so it can move differently from the net worth above" : ""}.`),
      d.path.staleFrom ? ui.h("p", {}, staleWords(d.path, longDate)) : null,
      figs(ui, [["Where that plan put you by today", money(d.path.expected)], [d.path.staleFrom ? "Your savings on file" : "Your savings today", money(d.path.now)]]),
      ui.h("p", { class: "muted small" }, `Both are in today's dollars. Savings are the money the retirement plan draws on: bank accounts, investments and retirement accounts. The earlier plan was kept on ${longDate(d.path.at)}, when today's totals were saved on Net worth.`)));
    if (m) sheet.append(section(ui, "Money in and out (the bank files)",
      wideTable(ui, [{ label: "Month", get: (r) => r.label }, { label: "In", num: true, get: (r) => money(r.in) }, { label: "Out", num: true, get: (r) => money(r.out) }, { label: "Kept", num: true, get: (r) => money(r.net) }], m.months),
      d.categories.length ? rtable(ui, [{ label: "Where it went", get: (c) => c.label }, { label: "", num: true, get: (c) => money(c.total) }, { label: "Share", num: true, get: (c) => fmt.pct(c.share, 0) }], d.categories.slice(0, 10)) : null));
    // a section only when it holds something; the ones left out named in one line before the foot, with the way to fill them
    // (review 2026-11-26, p12-18: "No goal is marked reached yet." read as a failure)
    const missing = [];
    if (d.reviews.count) sheet.append(section(ui, "The months reviewed", list(ui, d.reviews.months.map((r) => ui.h("span", {}, ui.h("b", {}, r.label), r.note ? `: ${r.note}` : "")))));
    else missing.push("months you checked in on (the Monthly check-in page walks through one in ten minutes)");
    if (d.goals.reached.length || d.goals.open.length) sheet.append(section(ui, "Goals", list(ui, d.goals.reached.length ? [`Reached: ${d.goals.reached.join(", ")}.`, d.goals.open.length ? `Still open: ${d.goals.open.map((g) => `${g.name} (${g.status})`).join(", ")}.` : null] : [`Still open: ${d.goals.open.map((g) => `${g.name} (${g.status})`).join(", ")}.`, "None reached yet."])));
    else missing.push("goals");
    // a Plan health part not scored yet is a wait note, not a step (p12-09: "Protection. Scored as soon as the retirement part above is.")
    const steps = d.ahead.steps.filter((s) => !s.wait);
    if (d.ahead.moments.length || steps.length) sheet.append(section(ui, `What ${d.ahead.year} holds`,
      d.ahead.moments.length ? rtable(ui, [{ label: "When", get: (e) => (e.date ? new Date(Number(e.date.slice(0, 4)), Number(e.date.slice(5, 7)) - 1, 1).toLocaleDateString("en-US", { month: "short" }) : "") }, { label: "", get: (e) => `${e.icon} ${e.title}` }], d.ahead.moments) : null,
      steps.length ? ui.h("ol", { class: "rp-list" }, steps.map((s) => ui.h("li", {}, ui.h("b", {}, `${s.title}. `), s.detail))) : null));
    else missing.push("next year's moments");
    if (missing.length) sheet.append(ui.h("p", { class: "rp-sub" }, `Not in this review yet: ${missing.length > 1 ? `${missing.slice(0, -1).join(", ")} and ${missing[missing.length - 1]}` : missing[0]}.`));
    if (d.ours) sheet.append(guessFoot(ui));
    sheet.append(ui.h("p", { class: "rp-foot" }, `Prepared with Financial Planner on ${longDate(d.today)} from the plan's saved points, monthly reviews and bank files.`));
  });
}
