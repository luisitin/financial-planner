// modules/cashflow/spending/view.js -- DOM only. Pick a month; see the total against last
// month, the categories with bars and change, the payees that took the most, the biggest single lines.
// Gap #13 (2026-11-13): a category that went up over the last twelve whole months is one amber line (at most two), a shop or
// category the person watches is one line; the twelve months and the watch list are two quiet parts at the foot (core/ui/more.js).
// Gap #24 (2026-11-14): with a tag on any line, a third quiet part, "Tags", says what each tag came to.
import { compute, tagWords, tagAllWords, tagAllLink, watchChoices, watchesOf, samePayee, MAX_WATCH, JUMP_SHARE, JUMP_MONTHLY } from "./compute.js";
import { bringWords, theCard, payerWords, shortDate, monthLabel } from "../../transactions/ledger/compute.js";
import { part, parts, rest, links } from "../../../core/ui/more.js";
import { compute as expensesOf } from "../expenses/compute.js";

const state = { month: "", route: null };   // route: the arrival the address's ?month= was last taken from (the Monthly review's link)
let pending = null;   // { part, text }: the green line after a save, drawn on the next draw inside the part saved in (R17)
const ord = (n) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;

export function render(root, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  const said = pending;
  pending = null;
  // opened from the Monthly review with ?month=2026-10 (or only ?review=2026-10): that month, until a month is picked here
  const ym = (v) => (/^\d{4}-\d{2}$/.test(v ?? "") ? v : null);
  const review = ym(ctx.route?.query?.review);
  const qm = ym(ctx.route?.query?.month) ?? review;
  // each arrival (a new route; a redraw after a save keeps the same one) takes the address's month; a month picked here stays
  if (qm && ctx.route !== state.route) state.month = qm;
  state.route = ctx.route;
  const d = compute(plan, { month: state.month, today: fmt.today() });

  if (!d.hasData) {
    // no bank file: what the plan knows answers first (e2-P12: a household with $5,826 a month typed on Expenses read only
    // "Import a bank file"); typing is the filled way, the bank file the outlined second (p2-empty-states-bank-first)
    const w = planWords(expensesOf(plan, { today: fmt.today() }), (n) => fmt.money(n, cur));
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, w.head), ui.h("p", { class: "lede" }, w.lede),
      ui.row(ui.h("a", { class: "btn", href: "#/cashflow/expenses" }, w.typed ? "See it on Expenses" : "Type what you spend"), ui.h("a", { class: "btn secondary", href: "#/transactions/import" }, "Import a bank file"))));
    return;
  }
  // a month the bank file only partly covers (downloaded mid-month) says so, and is compared with the same days of the month before
  const mon = (label) => label.slice(0, 3);
  const span = (label, a, b) => (a === b ? `${mon(label)} ${a}` : `${mon(label)} ${a} to ${b}`);
  const monthSel = ui.select(d.months.map((m) => ({ value: m.ym, label: m.cardOnly ? `${m.label} (card purchases not all in)` : m.holes ? `${m.label} (some days missing)` : m.full || !m.firstDay ? m.label : `${m.label} (${m.firstDay === 1 ? `to the ${ord(m.lastDay)}` : `from the ${ord(m.firstDay)}`})` })), d.month, { "aria-label": "Month", onChange: (e) => { state.month = e.target.value; root.innerHTML = ""; render(root, ctx); } });
  const today = fmt.today();
  const prevLabel = d.previous?.label ?? "";
  // the address named a month the bank files hold nothing in (ut-t6, j7: the November check-in opened on September): said
  const missing = qm && state.month === qm && d.months.length && !d.months.some((m) => m.ym === qm) ? `Nothing dated in ${monthName(qm, today)} is in your bank files yet, so this shows ${monthName(d.month, today)}.` : null;
  const fuller = fullerMonth(d, today);
  const fullerNote = fuller ? `Only ${d.cover.days === 1 ? `1 day of ${monthName(d.month, today)} is` : `${d.cover.days} days of ${monthName(d.month, today)} are`} in your file; ${monthName(fuller.ym, today)} ${fuller.full ? "is complete" : `has ${fuller.days}`}.` : null;
  const seeFuller = fuller ? ui.button(`See ${monthName(fuller.ym, today)}`, () => { state.month = fuller.ym; root.innerHTML = ""; render(root, ctx); }, { class: "secondary" }) : null;
  const coverNote = !d.cover ? null
    : !d.cover.full && d.cover.to === today ? `So far this month: ${span(d.label, d.cover.firstDay, d.cover.lastDay)}.${d.sameDays && d.previous ? ` Compared with ${span(prevLabel, d.sameDays.lo, d.sameDays.hi)}.` : ""}`
    : !d.cover.full ? `Your bank file covers ${span(d.label, d.cover.firstDay, d.cover.lastDay)} only (it ${d.cover.firstDay > 1 ? `starts on ${fmt.date(d.cover.from)}` : `stops on ${fmt.date(d.cover.to)}`}).${d.sameDays && d.previous ? ` Compared with ${span(prevLabel, d.sameDays.lo, d.sameDays.hi)}, the same days.` : d.noOverlap ? " Last month's days in the file are not the same days, so there is no change to show." : ""} Import a longer file to see the whole month.`
    : d.sameDays && d.previous ? `Your bank file starts partway through ${prevLabel}, so this month is compared on the same days: ${span(d.label, d.sameDays.lo, d.sameDays.hi)} against ${span(prevLabel, d.sameDays.lo, d.sameDays.hi)}.`
    : null;
  // days an account's files miss in the month (a gap between two files, lines that stop early or start late): the total
  // leaves out whatever happened then (2026-11-02)
  // a payment that went to one of two cards and is counted for neither is its own sentence, not "days" (re-check 4)
  const issues = (d.issues ?? []).filter((x) => x.kind !== "unsure"), unsure = (d.issues ?? []).find((x) => x.kind === "unsure") ?? null;
  const nameOf = (id) => (plan.accounts ?? []).find((a) => a.id === id)?.name ?? "that account";
  // a card's payment dated before its file starts counts in place of what it bought then (ledger cardPayments): said, so the
  // total is not read as leaving those days out (re-check 2026-11-02); a card with no lines at all this month says it below
  const before = d.byCategory.filter((c) => c.unimported && c.before);
  const beforeSay = before.filter((c) => !d.cards.some((x) => x.accountId === c.cardId)).map((c) => `What was paid to ${theCard(nameOf(c.cardId))} before its file starts${c.first ? ` on ${shortDate(c.first)}` : ""} (${fmt.money(c.total, cur)}) counts below as one line in place of what it bought then.`).join(" ");
  const holeNote = issues.length ? `${issues.slice(0, 2).map((x) => x.text).join(" ")}${beforeSay ? ` ${beforeSay}` : ""} Until then, ${d.label}'s total leaves out ${beforeSay ? "anything else" : "whatever happened"} on those days.` : null;
  const bring = [...new Set(issues.slice(0, 2).map((x) => x.accountId))];
  // the answer first (ue-e2 item 4, p2-spending-redesign): one sentence, then the month to look at
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, spendHead(d, (n) => fmt.money(n, cur), today)),
    ui.h("p", { class: "lede" }, spendLede(d, (n) => fmt.money(n, cur)))));
  root.append(ui.card(null, missing ? ui.h("p", { class: "small", style: { marginBottom: "10px" } }, missing) : null,
    ui.h("div", { class: "form" }, ui.field("Month", monthSel)), coverNote ? ui.h("p", { class: "muted small", style: { marginTop: "10px" } }, coverNote) : null,
    fullerNote ? ui.h("p", { class: "small", style: { marginTop: "10px" } }, fullerNote) : null,
    seeFuller ? ui.row(seeFuller) : null,
    holeNote ? ui.h("p", { class: "small", style: { marginTop: "10px" } }, holeNote) : null,
    holeNote ? ui.row(...bring.map((id) => ui.h("a", { class: "btn secondary", href: `#/transactions/import?accountId=${encodeURIComponent(id)}` }, bringWords(nameOf(id)).replace(/\.$/, "")))) : null,
    unsure ? ui.h("p", { class: "small", style: { marginTop: "10px" } }, `${unsure.text} Until then, ${d.label}'s total leaves it out.`) : null,
    unsure ? ui.row(...(unsure.cardIds ?? []).slice(0, 2).map((id) => ui.h("a", { class: "btn secondary", href: `#/transactions/import?accountId=${encodeURIComponent(id)}` }, bringWords(nameOf(id)).replace(/\.$/, "")))) : null));
  // a card whose own file is missing this month: what went to it counts as one line, until its file is in (2026-11-02)
  const paidCards = d.cards.filter((c) => c.paid > 0);
  if (paidCards.length) root.append(ui.h("section", { class: "card sp-cards" },
    ui.h("h2", {}, paidCards.length === 1 ? `${paidCards[0].name}'s purchases aren't in yet` : "Some cards' purchases aren't in yet"),
    // paid before the card's first line ever: "before its file starts on 8/1" (re-check 4, 2026-11-02)
    ...paidCards.map((c) => ui.h("p", {}, `${fmt.money(c.paid, cur)} went to ${theCard(c.name)} from ${payerWords(plan, c.from)} in ${new Date(Number(d.month.slice(0, 4)), Number(d.month.slice(5, 7)) - 1, 1).toLocaleDateString("en-US", { month: "long" })}${c.before && c.first ? `, before its file starts on ${shortDate(c.first)}, so that money counts below as one line instead of what you bought then.` : `. Its own file isn't in, so that money counts below as one line instead of what you bought.`}`)),
    ui.row(...paidCards.slice(0, 2).map((c, i) => ui.h("a", { class: i ? "btn secondary" : "btn", href: `#/transactions/import?accountId=${encodeURIComponent(c.accountId)}` }, bringWords(c.name).replace(/\.$/, ""))))));
  root.append(...yearAndWatchLines(ctx, d));
  const catRow = (c) => ui.h("li", { role: "button", tabindex: "0", style: { cursor: "pointer" }, onClick: () => (c.unimported ? ctx.go("transactions", "import", [], { accountId: c.cardId }) : c.category ? ctx.go("transactions", "ledger", ["month", d.month], { category: c.category }) : ctx.go("transactions", "categorize")),
      onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } } },
      ui.h("span", { class: "ic" }, c.icon),
      ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, c.category || c.unimported ? c.label : "Not sorted yet", c.unimported ? ui.h("span", { class: "pill warn" }, before.includes(c) ? "before its file" : "file not in") : null),
        ui.h("div", { class: "progress", style: { margin: "6px 0 2px" } }, ui.h("span", { style: { width: `${Math.round(c.share * 100)}%` } })),
        ui.h("div", { class: "d" }, c.unimported ? `${fmt.pct(c.share, 0)} · ${c.count === 1 ? "one payment" : `${c.count} payments`} to the card${before.includes(c) ? " before its file starts · tap to bring in the days before" : " · tap to bring in its file"}`
          : !c.category ? "Sort it \u203a" : rowChange(c, d, (n) => fmt.money(n, cur), mon(prevLabel))),
        c.subs ? ui.h("div", { class: "d" }, `Inside: ${c.subs.map((x) => `${x.label} ${fmt.money(x.total, cur)}`).join(" · ")}`) : null),
      ui.h("span", { class: "st" }, fmt.money(c.total, cur)));
  root.append(ui.card("Where it went", ...rest(ctx, { id: "kinds", items: d.byCategory, row: catRow, first: 5, noun: "kinds of spending", one: "kind of spending", list: "page-list", keep: (c) => !c.category || c.unimported })));
  const shops = d.topPayees.length ? { id: "shops", kind: "item", title: "Shops that got the most", says: `${d.topPayees.length} shops`, body: () => [ui.h("ul", { class: "page-list" }, d.topPayees.map((p) => ui.h("li", {}, ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, p.payee), ui.h("div", { class: "d" }, `${p.count} purchase${p.count === 1 ? "" : "s"}`)), ui.h("span", { class: "st" }, fmt.money(p.total, cur)))))] } : null;
  const biggest = d.biggest.length ? { id: "biggest", kind: "item", title: "Biggest single purchases", says: `${d.biggest.length}`, body: () => [ui.h("ul", { class: "page-list" }, d.biggest.map((t) => ui.h("li", {}, ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, t.payee), ui.h("div", { class: "d" }, `${fmt.date(t.date)} · ${t.categoryLabel}`)), ui.h("span", { class: "st" }, fmt.money(Math.abs(Number(t.amount)), cur)))))] } : null;
  // gap #13: the twelve months and the watch list, one tap away
  // gap #24: what each tag came to, one tap away (only when a line carries a tag). Listed in the order the screen shows
  // them: parts() puts a part with the person's own choices ("Watch") before a plain list ("Tags").
  root.append(ui.h("div", {}, parts(ctx, shops, biggest, yearPart(ctx, d), watchPart(ctx, d, said), tagsPart(ctx, d))));
  // Budget opens on the same month: the check-in's month when this page came from it, else the month shown (ut-t6)
  const budgetYm = review ?? d.month;
  const deeper = links(ctx, [
    { href: `#/cashflow/budget?month=${budgetYm}${review ? `&from=review&review=${review}` : ""}`, ask: "Am I inside my budget this month?", says: "Budget" },
    { href: "#/cashflow/recurring", ask: "Which bills come back every month?", says: "Bills and regular payments" },
  ]);
  if (deeper) root.append(deeper);
}

// ---------------------------------------------------------------- the answer (usability batch ue, track e2, item 4)
/** "October", or "October 2025" in another year than today's. */
const monthName = (ym, today) => { const t = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1, 1); const w = t.toLocaleDateString("en-US", { month: "long" }); return ym.slice(0, 4) === String(today ?? "").slice(0, 4) ? w : `${w} ${ym.slice(0, 4)}`; };
/**
 * A month in the files with more days than the one shown, when the one shown is a finished month the files hold under 7
 * days of (never the month in progress, today's month): the whole month first, else the most days; the newest on a tie. Null otherwise.
 *   { ym, full, days }   e.g. September holds Sep 1 to 2, August Aug 12 to 31: { ym: "2026-08", full: false, days: 20 }
 */
export function fullerMonth(d, today) {
  if (!d?.cover || d.cover.full || d.cover.to === today || d.month === String(today ?? "").slice(0, 7) || !(d.cover.days < 7)) return null;
  let best = null;
  for (const m of d.months ?? []) {
    if (m.ym === d.month) continue;
    const days = m.full ? new Date(Number(m.ym.slice(0, 4)), Number(m.ym.slice(5, 7)), 0).getDate() : m.lastDay - m.firstDay + 1;
    if (!(m.full || days > d.cover.days)) continue;
    const score = m.full ? 99 : days;
    if (!best || score > best.score) best = { ym: m.ym, full: !!m.full, days, score };
  }
  return best && { ym: best.ym, full: best.full, days: best.days };
}
/**
 * The headline, one sentence per case (tests/ue-e2-month.test.mjs reads each):
 *   "You spent $2,577 in October, $449 more than September."      a whole month against the one before
 *   "You spent $2,577 in October, $449 less than September."
 *   "You spent $2,577 in October, the same as September."
 *   "You spent $1,104 in November so far, 12% more than October 1 to 16."   part of a month (the same days, named: e2-P11)
 *   "You spent $2,577 in October."                                  nothing to compare (no month before, or days missing)
 */
export function spendHead(d, money, today) {
  const part = d.cover && !d.cover.full ? (d.cover.to === today ? " so far" : ` (${d.cover.firstDay === d.cover.lastDay ? `day ${d.cover.firstDay}` : `days ${d.cover.firstDay} to ${d.cover.lastDay}`} only)`) : "";
  const head = `You spent ${money(d.total)} in ${monthName(d.month, today)}${part}`;
  if (!d.previous || d.cmpGap || d.change === null || !Number.isFinite(d.change)) return `${head}.`;
  const prev = monthName(d.previous.ym, today);
  const days = d.sameDays ? `${prev.split(" ")[0]} ${d.sameDays.lo}${d.sameDays.hi > d.sameDays.lo ? ` to ${d.sameDays.hi}` : ""}${prev.includes(" ") ? `, ${prev.split(" ")[1]}` : ""}` : "";
  if (d.sameDays) return Math.abs(d.change) < 0.005 ? `${head}, the same as ${days}.` : `${head}, ${Math.round(Math.abs(d.change) * 100)}% ${d.change > 0 ? "more" : "less"} than ${days}.`;
  const diff = d.total - d.previous.total;
  return Math.abs(diff) < 0.5 ? `${head}, the same as ${prev}.` : `${head}, ${money(Math.abs(diff))} ${diff > 0 ? "more" : "less"} than ${prev}.`;
}
/** "The most went to Car, gas, transit ($1,312). 21 purchases, about $83 a day." */
/**
 * With no bank file, what the Expenses page says (e2-P12): { head, lede, typed }.
 *   typed  "Your plan says $5,826 a month goes out." / "The most goes to Mortgage payment, $1,980 a month. Bring in a file
 *          from your bank to see where it really went, by kind and by shop."
 *   none   "Add what you spend to see where it goes." / "Type it on Expenses, or bring in a file from your bank to see each
 *          shop." (ut-t6: what to do first, in one sentence)
 */
export function planWords(exp, money) {
  const top = [...(exp?.active ?? [])].filter((x) => x.monthly > 0).sort((a, b) => b.monthly - a.monthly)[0];
  if (!(exp?.monthly > 0.5)) return { typed: false, head: "Add what you spend to see where it goes.", lede: "Type it on Expenses, or bring in a file from your bank to see each shop." };
  return { typed: true, head: `Your plan says ${money(exp.monthly)} a month goes out.`, lede: `${top ? `The most goes to ${top.name}, ${money(top.monthly)} a month. ` : ""}Bring in a file from your bank to see where it really went, by kind and by shop.` };
}
export function spendLede(d, money) {
  const top = d.byCategory.find((c) => c.category && !c.unimported);
  return `${top ? `The most went to ${top.label} (${money(top.total)}). ` : ""}${d.count} purchase${d.count === 1 ? "" : "s"}, about ${money(d.perDay)} a day.`;
}
/** The line under a kind of spending: its share of the month's spending ("67% of spending") and how it moved, in dollars when a percent would be silly (under -90% or over +300%). */
export function rowChange(c, d, money, prevShort) {
  const share = `${Math.round(c.share * 100) || (c.share > 0 ? "under 1" : 0)}% of spending`;
  if (c.change === null) return c.previous === 0 && d.previous && !d.cmpGap ? `${share} · ${d.sameDays ? `none on the same days of ${prevShort}` : "new this month"}` : share;
  if (Math.abs(c.change) < 0.005) return `${share} · the same as ${prevShort}`;
  if (c.change > 3 || c.change < -0.9) return `${share} · ${money(Math.abs(c.total - c.previous))} ${c.change > 0 ? "more" : "less"} than ${prevShort}`;
  return `${share} · ${c.change > 0 ? "up" : "down"} ${Math.round(Math.abs(c.change) * 100)}% from ${prevShort}`;
}

// ---------------------------------------------------------------- gap #13: a category over twelve months; watch one shop or category
const mon3 = (ym) => monthLabel(ym).slice(0, 3);
/** "Aug to Oct": the last 3 of the twelve whole months. */
const latelyWords = (y) => `${mon3(y.lately[y.lately.length - 1])} to ${mon3(y.lately[0])}`;
/** The one amber line for a category that went up (design #13; the figures of "N more categories over 12 months"). */
function jumpLine(y, r, money) {
  return `${r.label}: ${money(r.recent)} a month from ${latelyWords(y)}, ${money(r.average)} a month over the year (up ${Math.round(r.up * 100)}%).`;
}
/** When the page's month is: "in Oct 2026", "in Nov 2026 so far", "in Oct 2026, Oct 1 to 9 only". */
function whenWords(d, today) {
  if (!d.cover || d.cover.full) return `in ${d.label}`;
  if (d.cover.to === today) return `in ${d.label} so far`;
  const m = d.label.slice(0, 3);
  return `in ${d.label}, ${d.cover.firstDay === d.cover.lastDay ? `${m} ${d.cover.firstDay}` : `${m} ${d.cover.firstDay} to ${d.cover.lastDay}`} only`;
}
/** The watched lines with their names: a category's label from the result, a shop's name from the plan (compute leaves it out). */
const watchedOf = (plan, d) => { const list = watchesOf(plan); return (d.watch ?? []).map((w) => ({ ...w, key: list[w.at]?.key, label: w.label ?? list[w.at]?.key ?? "" })); };
/** The amber lines and the watched lines: on the first view, right under the month's figures. */
function yearAndWatchLines(ctx, d) {
  const { ui, fmt, plan } = ctx, cur = plan.meta.currency, money = (x) => fmt.money(x, cur);
  const out = [];
  if (d.year) for (const r of d.year.jumps) out.push(ui.notice("warn", jumpLine(d.year, r, money)));
  const watched = watchedOf(plan, d);
  if (watched.length) {
    const when = whenWords(d, fmt.today());
    out.push(ui.card("What you watch", ui.h("ul", { class: "page-list" }, watched.map((w) => ui.h("li", {},
      ui.h("span", { class: "ic" }, w.icon),
      ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, w.label),
        ui.h("div", { class: "d" }, `${w.count ? `${w.count} time${w.count === 1 ? "" : "s"} ${when}` : `Nothing ${when}`}${w.usual === null ? "" : w.usual > 0.005 ? ` · ${money(w.usual)} a month over the year` : " · nothing over the year"}`)),
      ui.h("span", { class: "st" }, w.count ? money(w.total) : "None"))))));
  }
  return out;
}
/** "N more categories over 12 months": each category's average month and its last 3 months' average, and how a line is marked. */
function yearPart(ctx, d) {
  const y = d.year;
  if (!y || !y.rows.length) return null;
  const { ui, fmt, plan } = ctx, cur = plan.meta.currency, money = (x) => fmt.money(x, cur);
  const late = latelyWords(y);
  const change = (r) => (r.before <= 0.005 && r.recent > 0.005 ? "none before" : Math.abs(r.up ?? 0) < 0.005 ? "no change" : `${r.up > 0 ? "up" : "down"} ${Math.round(Math.abs(r.up) * 100)}%`);
  return { id: "year", kind: "more", n: y.rows.length, noun: "categories over 12 months", one: "category over 12 months",
    says: `${monthLabel(y.from)} to ${monthLabel(y.to)}`, lazy: y.rows.length > 40, body: () => [
      ui.h("p", { class: "muted small" }, `The 12 most recent whole months in your bank files: ${monthLabel(y.from)} to ${monthLabel(y.to)}.${y.left ? ` ${y.left === 1 ? "One month in between is" : `${y.left} months in between are`} left out: some days are missing, or a card's purchases are not in.` : ""}`),
      ui.h("ul", { class: "records" }, y.rows.map((r) => ui.h("li", {},
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, r.label), ui.h("span", { class: "rec-value" }, `${money(r.average)} a month`)),
        ui.h("div", { class: "rec-sub" }, `${money(r.recent)} a month from ${late} · ${change(r)}`, r.jump ? " " : null, r.jump ? ui.h("span", { class: "pill warn" }, "going up") : null)))),
      ui.h("p", { class: "muted small" }, `A category is marked when ${late} is at least ${Math.round(JUMP_SHARE * 100)}% and ${money(JUMP_MONTHLY)} a month above the 9 months before.`),
    ] };
}
/** "Tags": what each tag came to in the month shown and in all; a row opens its lines in the Ledger. */
function tagsPart(ctx, d) {
  const tags = d.tags ?? [];
  if (!tags.length) return null;
  const { ui, fmt, plan } = ctx, cur = plan.meta.currency, money = (x) => fmt.money(x, cur);
  return { id: "tags", kind: "item", title: "Tags", says: `${tags.length}`, lazy: tags.length > 40, body: () => [
    ui.h("ul", { class: "page-list" }, tags.map((t) => ui.h("li", {}, ui.h("a", { class: "row-link", href: `#/transactions/ledger/month/${t.count ? d.month : t.last}?q=${encodeURIComponent(`#${t.tag}`)}`, "aria-label": `${tagWords(t, d.label, money)}. See the lines.` },
      ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, tagWords(t, d.label, money)), ui.h("div", { class: "d" }, tagAllWords(t, d.month, money))),
      ui.h("span", { "aria-hidden": "true", style: { color: "var(--muted)", fontSize: "22px", lineHeight: "1", alignSelf: "center" } }, "›")),
      // the line under says what the tag came to in all: one tap shows those purchases too, in every month
      tagAllLink(t) ? ui.h("a", { style: { display: "flex", alignItems: "center", minHeight: "44px", fontSize: "var(--fs-sm)" }, href: `#/transactions/ledger/all?q=${encodeURIComponent(`#${t.tag}`)}`, "aria-label": `#${t.tag}: ${tagAllLink(t).toLowerCase()}` }, tagAllLink(t)) : null))),
    ui.h("p", { class: "muted small" }, "Money out only, refunds taken off. A purchase with two tags counts under each, so the tags do not add up to the month. To tag a purchase, tap it in the Ledger and open More details."),
  ] };
}
/** "Watch a shop or category": what is watched, each with Stop watching, then one box to pick another (at most MAX_WATCH). */
function watchPart(ctx, d, said) {
  const { ui, fmt, plan, store } = ctx, cur = plan.meta.currency, money = (x) => fmt.money(x, cur);
  const watched = watchedOf(plan, d);
  const when = whenWords(d, fmt.today());
  const same = (w) => (x) => !!x && x.kind === w.kind && (w.kind === "payee" ? samePayee(x.key, w.key) : x.key === w.key);
  const stop = (w) => {
    pending = { part: "watch", text: `Done. You no longer watch ${w.label}.` };
    store.update((p) => { const left = (Array.isArray(p.spendingWatch) ? p.spendingWatch : []).filter((x) => !same(w)(x)); if (left.length) p.spendingWatch = left; else delete p.spendingWatch; });
  };
  const save = (v) => {
    const s = String(v.what ?? ""), i = s.indexOf(":");
    // nothing picked: held at the box with the page's own words (the kit opens the part around it); the box is not
    // `required`, since a required box is never folded (docs/OPTIONAL.md R9 item 9) and this one is asked only here
    if (i < 1) return ui.fieldError(pick?.querySelector?.('[name="what"]'), "Pick a shop or a category first.");
    const w = { kind: s.slice(0, i), key: s.slice(i + 1) };
    // the green line names what the new line says (R7): the month's total there, worked out before the save
    const now = compute({ ...plan, spendingWatch: [w] }, { month: d.month, today: fmt.today() }).watch?.[0];
    const name = now?.label ?? w.key;
    pending = { part: "watch", text: now?.count ? `Saved. You now watch ${name}: ${money(now.total)} ${when}.` : `Saved. You now watch ${name}: nothing ${when}.` };
    store.update((p) => { p.spendingWatch = [...(Array.isArray(p.spendingWatch) ? p.spendingWatch : []), w]; });
  };
  let pick = null;
  if (watched.length < MAX_WATCH) {
    const ch = watchChoices(plan);
    pick = ui.form([{ key: "what", label: "What to watch", type: "select",
      options: [{ value: "", label: "Pick a shop or a category" }, ...ch.payees.map((x) => ({ value: `payee:${x.key}`, label: `Shop: ${x.key}` })), ...ch.categories.map((c) => ({ value: `category:${c.key}`, label: `Category: ${c.label}` }))] }],
    {}, save, { submitLabel: "Watch it" });
  }
  return { id: "watch", kind: "own", title: "Watch a shop or category", set: watched.length, holds: ["what"], open: said?.part === "watch", body: [
    said?.part === "watch" ? ui.notice("ok", said.text) : null,
    ui.h("p", { class: "small" }, "Pick a shop or a category to keep an eye on: its total for the month shows near the top of this page."),
    watched.length ? ui.h("ul", { class: "records" }, watched.map((w) => ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, w.label), ui.h("span", { class: "rec-value" }, w.count ? money(w.total) : "None")),
      ui.h("div", { class: "rec-sub" }, `${w.kind === "payee" ? "A shop" : "A category"} · ${w.count ? `${w.count} time${w.count === 1 ? "" : "s"}` : "nothing"} ${when}`),
      ui.h("div", { class: "rec-foot" }, ui.button("Stop watching", () => stop(w), { class: "secondary", "aria-label": `Stop watching ${w.label}` }))))) : null,
    pick ?? ui.h("p", { class: "small" }, `You watch ${MAX_WATCH} things, the most this page shows. Stop watching one to pick another.`),
  ] };
}
