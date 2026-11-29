// modules/reports/annual-review/view.js -- DOM only. The year in review as a printable sheet: an
// opening, net worth over the year, the money in and out, where it went, the months reviewed and
// their notes, the goals, the plan's health, and what next year holds.
import { reportFrame, figs, rtable, wideTable, section, list, settleReport, marked, guessFoot } from "../report-kit.js";
import { lineChart } from "../../retirement/charts.js";
import { theCard, monthsWords, shortDate } from "../../transactions/ledger/compute.js";
import { sentenceOf, staleWords } from "../../balance/net-worth/path.js";

let year = null;   // the year picked on this device
/** What the page says while there is nothing to review (p12-02). */
export const GATE = "This review needs the basics first: your accounts on the Net worth page.";

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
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
  const host = ui.h("div", {}, ui.notice("info", "Rolling the year up..."));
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
    host.append(ui.h("div", { class: "chips", role: "group", "aria-label": "Year" }, [thisYear, thisYear - 1].map((y) => ui.h("button", { type: "button", class: `chip${d.year === y ? " on" : ""}`, "aria-pressed": d.year === y ? "true" : "false", onClick: () => { year = y; store.update(() => {}); } }, y === thisYear ? `${y} so far` : String(y)))));
    const { wrap, sheet } = reportFrame(ui, { title: `${d.year} in review` });
    host.append(wrap);
    const nw = d.netWorth, m = d.money;
    const monthsIn = d.partial ? Number(d.today.slice(5, 7)) : 12;
    sheet.append(ui.h("h1", {}, `${d.year} in review`), ui.h("p", { class: "rp-sub" }, `${plan.meta?.name ? `${plan.meta.name} · ` : ""}${d.partial ? "the year so far · " : ""}prepared ${longDate(d.today)}`),
      ui.h("p", { class: "rp-lead" }, [
        !nw ? "No net-worth points were saved this year: save one each month on Net worth and next year's review will show the change."
          : nw.change === null ? `Net worth is ${money(nw.last.netWorth)} ${nw.last.live ? "today" : `on ${longDate(nw.last.date)}`}. Save it each month on Net worth and the review will show the change through the year.`
          : `Net worth went from ${money(nw.first.netWorth)} on ${longDate(nw.first.date)} to ${money(nw.last.netWorth)} ${nw.last.live ? "today" : `on ${longDate(nw.last.date)}`}: ${Math.abs(nw.change) < 0.5 ? "no change" : `${nw.change >= 0 ? "up" : "down"} ${money(Math.abs(nw.change))}`}.${nw.lastSaved ? ` (The last total saved that year is from ${longDate(nw.lastSaved)}.)` : ""}`,
        m ? `${money(m.in)} came in and ${money(m.out)} went out${m.rate !== null ? `; ${fmt.pct(m.rate, 0)} of it was kept` : ""}.${cardSay(m)}${gapSay(m)}` : "",
        `${d.reviews.count} of ${monthsIn} ${monthsIn === 1 ? "month" : "months"} ${d.reviews.count === 1 ? "was" : "were"} reviewed.`,
        d.health ? (d.health.notYet ? `The plan's health score: not yet (${d.health.notYet === "spending" ? "it needs what you spend" : "two of its parts cannot be worked out yet"}).` : `The plan's health today: ${d.health.score} out of 100 (${d.health.band.toLowerCase()}).`) : "",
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
    sheet.append(section(ui, "The months reviewed", d.reviews.count ? list(ui, d.reviews.months.map((r) => ui.h("span", {}, ui.h("b", {}, r.label), r.note ? `: ${r.note}` : ""))) : ui.h("p", {}, "No months were marked reviewed: the Monthly review page walks through one in ten minutes.")));
    sheet.append(section(ui, "Goals", list(ui, [d.goals.reached.length ? `Reached: ${d.goals.reached.join(", ")}.` : "No goal is marked reached yet.", d.goals.open.length ? `Still open: ${d.goals.open.map((g) => `${g.name} (${g.status})`).join(", ")}.` : null])));
    sheet.append(section(ui, `What ${d.ahead.year} holds`,
      d.ahead.moments.length ? rtable(ui, [{ label: "When", get: (e) => (e.date ? new Date(Number(e.date.slice(0, 4)), Number(e.date.slice(5, 7)) - 1, 1).toLocaleDateString("en-US", { month: "short" }) : "") }, { label: "", get: (e) => `${e.icon} ${e.title}` }], d.ahead.moments) : ui.h("p", {}, "No dated moments on the timeline next year."),
      d.ahead.steps.length ? ui.h("ol", { class: "rp-list" }, d.ahead.steps.map((s) => ui.h("li", {}, ui.h("b", {}, `${s.title}. `), s.detail))) : null));
    if (d.ours) sheet.append(guessFoot(ui));
    sheet.append(ui.h("p", { class: "rp-foot" }, `Prepared with Financial Planner on ${longDate(d.today)} from the plan's saved points, monthly reviews and bank files.`));
  });
}
