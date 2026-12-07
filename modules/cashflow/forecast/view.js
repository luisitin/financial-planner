// modules/cashflow/forecast/view.js -- DOM only. The lowest day ahead, a simple bar strip of
// the daily balance (inline, no library), and the dated list of what is expected.
import { compute, biggestDayOut } from "./compute.js";
import { compute as recurringOf } from "../recurring/compute.js";
import { part, links } from "../../../core/ui/more.js";

const state = { days: 90, accountId: "", touched: false };   // touched: a pick inside "The figures" keeps it open on the redraw
// what a tap did ("They are the same pay"), said on the next draw under the answer: { text, undo?, undone? }
let pending = null;

export function render(root, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan, { today: fmt.today(), days: state.days, accountId: state.accountId });
  const redraw = () => { root.innerHTML = ""; render(root, ctx); };

  if (!d.hasData) {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "Cash-flow forecast"),
      ui.h("p", { class: "lede" }, EMPTY_LEDE[0]),
      ui.h("p", {}, EMPTY_LEDE[1]),
      ui.row(ui.h("a", { class: "btn", href: "#/balance/net-worth?add=checking&back=cashflow/forecast" }, "Add an account"), ui.h("a", { class: "btn secondary", href: "#/transactions/import" }, "Import a bank file"))));
    return;
  }
  const money = (n, typed = false) => (n < 0 ? "-" : "+") + fmt.money(Math.abs(n), cur, undefined, typed ? 0 : 2);
  // "ends lower than today" only when it holds over 90 days too: a short window can end just after the bills on the 1st and
  // before the next pay, which says nothing about the trend (a household with $4,170 left over a month read "$1,809 lower")
  const long = state.days >= 90 ? d : compute(plan, { today: fmt.today(), days: 90, accountId: state.accountId });
  const drifts = d.end < d.start - 0.5 && long.end < long.start - 0.5;
  // too little to go on: nothing comes in on a known day, or fewer than three dated items (review 2026-11-26,
  // p2-forecast-alarm-on-nothing: "Short on 11/29/2026" for a freelancer with no bills and no payday, built on two
  // estimated-tax lines). The headline says so and leads to the two pages that fill it; what is worked out so far waits
  // one tap away under "The figures".
  const thin = thinForecast(d);
  if (thin) {
    // one row for each thing missing, the kit's .steps rows (c3 fix P5: Sam, whose pay is typed, was asked "When are you
    // paid?"; G4: the chevron is the kit's .chev, no size of its own)
    const row = (href, t) => ui.h("li", {}, ui.h("a", { href, class: "step-link" }, ui.h("span", { class: "lbl" }, t), ui.h("span", { class: "chev", "aria-hidden": "true" }, "\u203a")));
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, THIN_HEAD),
      ui.h("p", { class: "lede" }, thinLede(thin)),
      ui.h("ol", { class: "steps" },
        thin.noPay ? row("#/cashflow/income", "When are you paid?") : null,
        thin.noBills ? row("#/cashflow/expenses", "Add your bills") : null)));
    // what is worked out so far, without its own headline (c3 fix P16: "Short on ..." came back inside the fold)
    const holder = ui.h("div");
    root.append(ui.h("div", { class: "card" }, part(ctx, { id: "figures", kind: "figures", lazy: true, open: state.touched, body: () => { drawFull(holder, false); return [holder]; } })));
    return;
  }
  // the day with the most going out: said in place of a lowest day that is today itself (usability batch uy, track y3)
  const big = biggestDayOut(d);
  const flat = !d.shortfallDate && !!big && lowIsToday(d, fmt.today());
  drawFull(root, true);
  root.append(links(ctx, WAYS_ON));
  function drawFull(root, hero) {
  if (hero) {
    const w = forecastWords(d, { days: state.days, drifts, today: fmt.today(), money: (n) => fmt.money(n, cur), big });
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, w.head), ui.h("p", { class: "lede" }, w.lede)));
  }
  const said = pending; pending = null;
  if (said) root.append(ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: (r) => { pending = { text: ui.undoneWords(r, said.undone) }; } } : {}));
  // one paycheck that may be counted twice: the bank's deposit and the pay typed on Income, both on the same rhythm
  // (p2-forecast-pay-twice). Settled here (e2-P3: "Check it on Bills" landed on a shut fold): "They are the same pay" takes
  // the bank's deposit off the regular payments (plan.recurringIgnored, as "Not regular pay" on Bills does), with Undo.
  // Until then the line says, right above the figures, that they count both.
  const twice = payTwice(d, plan, fmt.today());
  if (twice) root.append(ui.notice("warn", twiceWords(twice), { action: { label: "They are the same pay", run: () => {
    const keys = recurringOf(plan, { today: fmt.today() }).detected.filter((r) => r.amount > 0 && twice.bank.includes(r.payee)).map((r) => r.key);
    const undo = ui.undoable(store, (p) => { p.recurringIgnored = [...new Set([...(p.recurringIgnored ?? []), ...keys])]; });
    if (undo) pending = { text: onceWords(twice), undo, undone: `Undone: ${quote(twice.bank)} is counted again.` };
  } } }));
  root.append(ui.card(null, ui.row(
    ui.stat("Today", fmt.money(d.start, cur), d.accounts.map((a) => a.name).join(", ")),
    hero && flat ? ui.stat("Biggest day out", fmt.money(big.out, cur), `on ${dayWords(big.date, fmt.today(), "short")}`)
      : ui.stat("Lowest point", fmt.money(d.lowest.balance, cur), `on ${dayWords(d.lowest.date, fmt.today(), "short")}`),
    ui.stat(`In ${state.days} days`, fmt.money(d.end, cur), `${fmt.money(d.income, cur)} in, ${fmt.money(d.spending, cur)} out`),
  )));
  // the two choices as chips under the chart (p2-forecast-first-view): how far ahead, and the account only when there is more
  // than one everyday account
  const chip = (label, on, pick) => ui.h("button", { type: "button", class: `chip${on ? " on" : ""}`, "aria-pressed": on ? "true" : "false", onClick: () => { pick(); state.touched = true; redraw(); } }, label);
  const daysChips = ui.h("div", { class: "chips", role: "group", "aria-label": "How far ahead" }, [30, 60, 90].map((n) => chip(`${n} days`, state.days === n, () => { state.days = n; })));
  const all = state.accountId ? compute(plan, { today: fmt.today(), days: 7 }).accounts : d.accounts;
  const acctChips = all.length > 1 ? ui.h("div", { class: "chips", role: "group", "aria-label": "Account" }, [{ id: "", name: "All" }, ...all].map((a) => chip(a.name, state.accountId === a.id, () => { state.accountId = a.id; }))) : null;
  // Day by day: one balance line with the lowest day marked and month labels; a red band
  // only where the line dips below zero (design log 2026-09-16, pass 2).
  root.append(ui.card("Day by day", balanceChart([{ date: d.days[0]?.date ?? fmt.today(), balance: d.start, events: [], start: true }, ...d.days], d.lowest, fmt, cur),
    daysChips, acctChips,
    d.payBeforeTax ? ui.h("p", { class: "muted small" }, d.payUnlinked ? "Some pay counts before tax here, so the line is too high: say whose pay it is on the Income page (and add the people on Household > People) so tax comes out." : "Some pay counts before tax here, so the line is too high: the Paycheck page cannot work out its take-home yet.") : null,
    // the footnote, one quiet tap away (it was 60 words of builder talk under the chart)
    ui.h("div", { class: "folds" }, part(ctx, { id: "how", kind: "how", body: () => [
      ui.h("p", { class: "muted small" }, howWords(d)),
      // (moved here from above "What is expected" to keep the first view within the answer page's 160 words: usability
      // batch uy, track y3)
      ui.h("p", { class: "muted small" }, RIGHT_COLUMN),
      // the two pages it names, as buttons (F2: named with no link)
      d.sources.planned ? ui.row(ui.h("a", { class: "btn secondary", href: "#/cashflow/expenses" }, "Change bills on Expenses"), ui.h("a", { class: "btn secondary", href: "#/cashflow/income" }, "Change what comes in")) : null,
    ] }))));
  // What is expected: grouped by month, the first month open, the rest folded.
  const withEvents = d.days.filter((x) => x.events.length);
  const months = [];
  for (const x of withEvents) {
    const ym = String(x.date).slice(0, 7);
    let m = months[months.length - 1];
    if (!m || m.ym !== ym) { m = { ym, label: monthName(x.date), days: [] }; months.push(m); }
    m.days.push(x);
  }
  // a deposit the forecast counts in place of a typed salary says which (e2-P3: the family's deposit stood for Bo's salary
  // while the line named Ana's)
  const stands = standsFor(d, plan, fmt.today());
  const dayRows = (days) => ui.h("ul", { class: "page-list" }, days.map((x) => ui.h("li", { style: { alignItems: "flex-start" } },
    ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, dayWords(x.date, fmt.today(), "short")), ...x.events.map((e) => ui.h("div", { class: "d" }, `${money(e.amount, e.source === "planned")} ${e.name}${e.beforeTax !== undefined ? `, take-home (${fmt.money(e.beforeTax, cur)}\u00a0before\u00a0tax)` : e.payBeforeTax ? ", before tax" : e.fromDebts ? " \u00b7 from Debts" : e.source === "planned" ? "" : twice?.bank.includes(e.name) && e.amount > 0 ? ` \u00b7 from your bank, maybe the same pay as ${twice.typed.join(" or ")}` : stands && e.amount > 0 && stands.bank === e.name ? ` \u00b7 from your bank, counted as ${stands.typed}` : " \u00b7 from your bank"}`))),
    ui.h("span", { class: "st", style: { fontWeight: "600", color: x.balance < 0 ? "var(--bad)" : "inherit" } }, fmt.money(x.balance, cur)))));
  const leftOut = leftOutWords(d, (n) => fmt.money(n, cur, undefined, Math.abs(n - Math.round(n)) > 0.004 ? 2 : 0));
  root.append(ui.card("What is expected",
    // each month one row of the helper (no fold written by hand), the first open
    ui.h("div", { class: "folds" }, months.map((m, k) => part(ctx, { id: `month-${m.ym}`, kind: "item", title: m.label, says: `ends at ${fmt.money(m.days[m.days.length - 1].balance, cur)}`, open: k === 0, body: () => dayRows(m.days) }))),
    // the charges left out, named under the days they are missing from (uf-f3 fix P5: only a count, in the closed fold)
    leftOut ? ui.h("p", { class: "muted small" }, `${leftOut} `, ui.h("a", { href: "#/cashflow/recurring" }, "Settle them on Bills ›")) : null,
  ));
  }
}

/** The headline while the forecast has too little to go on (p2-forecast-alarm-on-nothing). */
export const THIN_HEAD = "Not enough to go on yet";
/**
 * thinForecast(d) -> null, or { noPay, noBills } when compute's answer rests on too little to say "Short on" or "the lowest
 * point": no money comes in on a known day in the window, or no bill goes out on one (c3 fix P5: it was "fewer than three
 * dated items", which hid a calm forecast for pay and two bills and asked a person whose pay is typed when they are paid).
 * Reads compute's own output only; nothing is worked out again.
 */
export function thinForecast(d) {
  if (!d?.hasData) return null;
  const events = (d.days ?? []).flatMap((x) => x.events ?? []);
  // (the estimated-tax lines the app works out itself, `tax`, are not bills the person gave: on their own they made the
  // freelancer's "Short on 11/29/2026")
  const noPay = !events.some((e) => e.amount > 0), noBills = !events.some((e) => e.amount < 0 && !e.tax);
  return noPay || noBills ? { noPay, noBills } : null;
}
/** The one sentence under the headline: what is missing, and only that. */
export function thinLede(t) {
  if (t.noPay && t.noBills) return "The forecast needs your payday and your bills to see ahead.";
  if (t.noPay) return "Nothing comes in on a known day yet. Add when your pay comes in to see the lows.";
  return "Your pay is in. Add your bills to see the lows.";
}

/** The empty page's two sentences: what the page shows, then what it needs. */
export const EMPTY_LEDE = Object.freeze(["Where your everyday cash is heading over the next three months, day by day.", "It needs a checking, savings or cash account with a balance, and bills on Expenses or a bank file."]);
/** The words for the right-hand figure of each day under "What is expected" (in "How this is worked out"). */
export const RIGHT_COLUMN = "Under What is expected, the figure on the right of each day is what is left after that day.";
/** "More on this" under the forecast: questions, each with its page's menu name (two: a third, Expenses, took the first view
 * past the answer page's 160 words). */
export const WAYS_ON = Object.freeze([
  { href: "#/cashflow/recurring", ask: "Which bills come next?", says: "Bills and regular payments" },
  { href: "#/balance/liquidity", ask: "How long would my cash last?", says: "Emergency fund" },
]);
/**
 * lowIsToday(d, today) -> true when the lowest day says nothing: it falls within 7 days of today and is at least 95% of
 * today's balance (the balance only climbs from here). Reads compute's own output only.
 */
export function lowIsToday(d, today) {
  if (!d?.lowest || !today) return false;
  const gap = (new Date(`${String(d.lowest.date).slice(0, 10)}T12:00:00`) - new Date(`${String(today).slice(0, 10)}T12:00:00`)) / 864e5;
  return gap >= 0 && gap <= 7 && d.lowest.balance >= 0.95 * d.start;
}
/**
 * The headline and the sentence under it (p2-forecast-first-view): the verdict is the headline, the lowest day in words; when
 * that day is today and says nothing (lowIsToday), the biggest day out instead (`big`, biggestDayOut; usability batch uy).
 * forecastWords(d, { days, drifts, today, money, big }) -> { head, lede }. Reads compute's own output only.
 */
export function forecastWords(d, { days, drifts = false, today, money, big = null }) {
  if (d.shortfallDate) return { head: `You run short on ${dayWords(d.shortfallDate, today)}.`, lede: "At this pace your everyday accounts go below zero that day. Move money in before then, or push back a bill." };
  const end = drifts ? ` They end ${money(d.start - d.end)} lower than today.` : "";
  const head = `No shortfall in the next ${days} days.`;
  if (big && lowIsToday(d, today)) return { head, lede: `Your cash barely dips. The biggest day out is ${dayWords(big.date, today)}: ${money(big.out)} goes out.${end}` };
  return { head, lede: `Your lowest day is ${dayWords(d.lowest.date, today)}, with ${money(d.lowest.balance)}.${end}` };
}
/** A day in words: "Saturday, December 12" ("short": "Sat, Dec 12"); the year only when it is not this year's. */
export function dayWords(iso, today = "", form = "long") {
  const dt = new Date(`${String(iso).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return String(iso);
  const year = String(iso).slice(0, 4) !== String(today).slice(0, 4) ? { year: "numeric" } : {};
  return dt.toLocaleDateString("en-US", form === "short" ? { weekday: "short", month: "short", day: "numeric", ...year } : { weekday: "long", month: "long", day: "numeric", ...year });
}
/**
 * payTwice(d) -> null, or { bank: [names], typed: [names] } when a regular deposit found in the bank files and pay typed on
 * Income both land in the window on the same rhythm (as many paydays, give or take one) and compute did not pair them
 * (p2-forecast-pay-twice: "Payroll Deposit" and "Ana's salary" on the same days). Nothing is worked out again.
 */
export function payTwice(d, plan = null, today = "") {
  if (!d?.hasData) return null;
  const count = (keep) => { const m = new Map(); for (const x of d.days ?? []) for (const e of x.events ?? []) if (keep(e)) m.set(e.name, (m.get(e.name) ?? 0) + 1); return m; };
  const bank = count((e) => e.source === "found" && e.amount > 0), typed = count((e) => e.source === "planned" && e.amount > 0 && (e.beforeTax !== undefined || e.payBeforeTax));
  // a deposit that already stands in for a typed salary (compute paired them: that salary has no day of its own here) is not
  // a second count (e2-P3: the family's one deposit stood for Bo's salary; the line named Ana's)
  if (plan && bank.size && bank.size <= coveredPay(d, plan, today).length) return null;
  const b = [...bank].filter(([, n]) => n >= 2 && [...typed.values()].some((t) => Math.abs(t - n) <= 1)).map(([k]) => k);
  const t = [...typed].filter(([, n]) => n >= 2 && [...bank.values()].some((k) => Math.abs(k - n) <= 1)).map(([k]) => k);
  return b.length && t.length ? { bank: b, typed: t } : null;
}
const quote = (names) => names.map((n) => `"${n}"`).join(" and ");
/** The typed salaries the forecast lists on no day because a bank deposit took their place (compute's pairing), by name. */
export function coveredPay(d, plan, today = "") {
  const named = new Set((d?.days ?? []).flatMap((x) => (x.events ?? []).filter((e) => e.source === "planned").map((e) => e.name)));
  const last = (d?.days ?? []).at(-1)?.date ?? "";
  return (plan?.income ?? []).filter((i) => i.type === "salary" && i.period !== "once" && Number(i.amount) > 0 && !named.has(i.name)
    && !(i.endDate && String(i.endDate) < String(today)) && !(i.startDate && last && String(i.startDate) > last)).map((i) => i.name);
}
/** One bank deposit standing for one typed salary: { bank, typed }, said on its rows; else null. */
export function standsFor(d, plan, today = "") {
  const bank = [...new Set((d?.days ?? []).flatMap((x) => (x.events ?? []).filter((e) => e.source === "found" && e.amount > 0).map((e) => e.name)))];
  const typed = coveredPay(d, plan, today);
  return bank.length === 1 && typed.length === 1 ? { bank: bank[0], typed: typed[0] } : null;
}
/** The amber line for payTwice: what may be counted twice, and that the figures under it count both until the person says. */
export function twiceWords(t) {
  return `One paycheck may be counted twice: your bank shows ${quote(t.bank)} and Income has ${t.typed.join(" and ")} on the same rhythm. The figures below count both until you say.`;
}
/** The green line after "They are the same pay". */
export function onceWords(t) {
  return `${quote(t.bank)} is no longer counted: ${t.typed.join(" and ")} ${t.typed.length === 1 ? "is" : "are"} counted once. Your bank lines stay as they are.`;
}
/**
 * leftOutWords(d, money) -> "" or one line naming the bank charges compute left out because a counted line on Expenses may
 * already hold them (d.leftOut, as on Bills), grouped by that line: 'Left out: Streamwell $15.99 and Ironworks Gym $39 a
 * month, which may already be in "Streaming".' (uf-f3 fix P5). Reads compute's own output only.
 */
export function leftOutWords(d, money) {
  const rows = d?.leftOut ?? [];
  if (!rows.length) return "";
  const and = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
  const by = new Map();
  for (const r of rows) { const k = r.in || ""; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
  const groups = [...by].map(([line, rs]) => `${and(rs.map((r) => `${r.name} ${money(r.monthly)}`))} a month, which may already be in ${line ? `"${line}"` : "a line on Expenses"}`);
  return `Left out: ${groups.join("; ")}.`;
}

/** "How this is worked out": where the items come from and the days typed items land on (it was the footnote). */
export function howWords(d) {
  const s = d.sources ?? {};
  // (batch uf, track f3: a bank charge a counted line on Expenses may hold is left out, as on Bills, and said so)
  const paired = s.paired ? ` ${s.paired === 1 ? "One charge your bank shows may already be in a line on Expenses, so it is counted once, in that line, as on Bills." : `${s.paired} charges your bank shows may already be in lines on Expenses, so they are counted once, in those lines, as on Bills.`}` : "";
  // (usability batch uy, track y3: "0 regular payments found in your bank files" led the part when there was no file)
  const pl = s.planned ?? 0, fd = s.fromDebts ?? 0, fo = s.found ?? 0;
  const built = `Built from ${pl} bill${pl === 1 ? "" : "s"} and pay item${pl === 1 ? "" : "s"} you typed${fd ? ` and ${fd} debt payment${fd === 1 ? "" : "s"}` : ""}${fo ? ` and ${fo} regular payment${fo === 1 ? "" : "s"} found in your bank files` : ""}.`;
  return `${built}${paired}${d.takeHome ? " Pay counts as take-home: what reaches the bank after tax (from the Paycheck page)." : ""} Typed items land on the 1st (bills) or the 15th (pay) unless they have a start date; estimated tax lands on the tax office's due dates (January 15, April 15, June 15, September 15). Touch the line for a day's balance.`;
}

function monthName(iso) { const dt = new Date(`${String(iso).slice(0, 10)}T12:00:00`); return dt.toLocaleDateString(undefined, { month: "long", year: "numeric" }); }

const LABEL_GAP = 30;   // chart units between two month labels
/** Where the lowest label goes: right of the point when it fits, else left of it, else from the chart's left edge. */
export function lowLabel(px, chars, W = 360, L = 8, R = 8) {
  const wide = chars * 6.3;   // 11 px bold figures and letters, a little generous
  if (px + 8 + wide <= W - R) return { x: px + 8, anchor: "start" };
  if (px - 8 - wide >= L) return { x: px - 8, anchor: "end" };
  return { x: L, anchor: "start" };
}

// Inline SVG: balance over the days. 2 px accent line, soft fill to the baseline, red band
// below zero, an 8 px marker on the lowest day, month labels, and a touch/hover readout.
function balanceChart(days, lowest, fmt, cur) {
  const W = 360, H = 150, L = 8, R = 8, T = 14, B = 26;
  const n = days.length; if (!n) return document.createElement("div");
  const ns = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, text) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text != null) e.textContent = text; return e; };
  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", height: String(H), role: "img", "aria-label": `Balance over ${n} days, lowest ${fmt.money(lowest.balance, cur)} on ${fmt.date(lowest.date)}`, style: "display:block; touch-action: pan-y" });
  const vals = days.map((x) => x.balance);
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = Math.max(1, (hi - lo) * 0.12);
  // The vertical range hugs the data (so a 10 % dip is visible); zero is only in view when the
  // balance actually crosses it.
  const yMin = lo < 0 ? lo - pad : Math.max(0, lo - pad), yMax = hi + pad;
  const y = (v) => T + (H - T - B) * (1 - (v - yMin) / (yMax - yMin));
  const x = (k) => L + (W - L - R) * (n === 1 ? 0.5 : k / (n - 1));
  const pts = vals.map((v, k) => `${x(k).toFixed(1)},${y(v).toFixed(1)}`);
  const y0 = lo < 0 ? y(0) : H - B;
  // two faint gridlines with the range, in muted text
  for (const [v, anchor] of [[yMax - pad, "top"], [yMin + (lo < 0 ? pad : Math.min(pad, lo))]]) {
    const yy = y(v);
    svg.append(el("line", { x1: L, x2: W - R, y1: yy.toFixed(1), y2: yy.toFixed(1), stroke: "var(--line)", "stroke-width": "1", "stroke-dasharray": "2 3" }));
    svg.append(el("text", { x: W - R, y: (yy - 3).toFixed(1), "font-size": "10", fill: "var(--muted)", "text-anchor": "end" }, fmt.money(v, cur)));
    void anchor;
  }
  // below-zero band
  if (lo < 0) svg.append(el("rect", { x: L, y: y0, width: W - L - R, height: Math.max(0, y(lo) - y0 + 4), fill: "var(--bad-soft)" }));
  // baseline
  if (lo < 0) svg.append(el("line", { x1: L, x2: W - R, y1: y0.toFixed(1), y2: y0.toFixed(1), stroke: "var(--bad)", "stroke-width": "1" }));
  // area + line
  svg.append(el("path", { d: `M${pts[0]} L${pts.join(" L")} L${x(n - 1).toFixed(1)},${y0.toFixed(1)} L${x(0).toFixed(1)},${y0.toFixed(1)} Z`, fill: "var(--accent-soft)", opacity: "0.7" }));
  svg.append(el("path", { d: `M${pts.join(" L")}`, fill: "none", stroke: "var(--accent)", "stroke-width": "2", "stroke-linejoin": "round" }));
  // month labels at the first day of each month
  // (p2-forecast-chart-labels: "Nov" and "Dec" drew on top of each other as "NoDec"): a label 30 or more units from the one
  // before; when a month starts too close to today's label, the month's own label wins
  const marks = []; let last = "";
  days.forEach((dd, k) => { const ym = String(dd.date).slice(0, 7); if (ym === last) return; last = ym;
    if (k > 1 && x(k) >= W - 20) return;
    const m = { k, label: new Date(`${dd.date}T12:00:00`).toLocaleDateString("en-US", { month: "short" }) };
    const prev = marks[marks.length - 1];
    if (prev && x(k) - x(prev.k) < LABEL_GAP) { if (prev.k === 0) marks[marks.length - 1] = m; return; }
    marks.push(m); });
  for (const m of marks) svg.append(el("text", { x: x(m.k).toFixed(1), y: H - 8, "font-size": "11", fill: "var(--muted)", "text-anchor": m.k === 0 ? "start" : "middle" }, m.label));
  // lowest day marker + label
  let lk = 0; vals.forEach((v, k) => { if (v < vals[lk]) lk = k; });
  svg.append(el("circle", { cx: x(lk).toFixed(1), cy: y(vals[lk]).toFixed(1), r: "5", fill: vals[lk] < 0 ? "var(--bad)" : "var(--accent)", stroke: "var(--panel)", "stroke-width": "2" }));
  // the label (p2-forecast-chart-labels): short, on the side with room, kept inside the chart, with a halo of the card's colour
  // where it crosses the line
  const words = `lowest ${fmt.money(vals[lk], cur)}, ${new Date(`${String(lowest.date).slice(0, 10)}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
  const at = lowLabel(x(lk), words.length, W, L, R);
  svg.append(el("text", { x: at.x.toFixed(1), y: Math.max(T + 10, y(vals[lk]) - 8).toFixed(1), "font-size": "11", "font-weight": "600", fill: "var(--text-2)", "text-anchor": at.anchor, stroke: "var(--panel)", "stroke-width": "3", "paint-order": "stroke", "stroke-linejoin": "round" }, words));
  // hover / touch readout
  const cross = el("line", { y1: T, y2: H - B, stroke: "var(--line-2)", "stroke-width": "1", visibility: "hidden" });
  const dot = el("circle", { r: "4", fill: "var(--accent)", stroke: "var(--panel)", "stroke-width": "2", visibility: "hidden" });
  const tip = document.createElement("div"); tip.className = "muted small"; tip.style.minHeight = "20px"; tip.textContent = "";
  svg.append(cross, dot);
  const readout = (ev) => {
    const r = svg.getBoundingClientRect(); const px = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width * W;
    const k = Math.max(0, Math.min(n - 1, Math.round((px - L) / (W - L - R) * (n - 1))));
    cross.setAttribute("x1", x(k).toFixed(1)); cross.setAttribute("x2", x(k).toFixed(1)); cross.setAttribute("visibility", "visible");
    dot.setAttribute("cx", x(k).toFixed(1)); dot.setAttribute("cy", y(vals[k]).toFixed(1)); dot.setAttribute("visibility", "visible");
    tip.textContent = `${fmt.date(days[k].date)}: ${fmt.money(vals[k], cur)}${days[k].events.length ? ` \u00b7 ${days[k].events.length} payment${days[k].events.length === 1 ? "" : "s"}` : ""}`;
  };
  const clear = () => { cross.setAttribute("visibility", "hidden"); dot.setAttribute("visibility", "hidden"); tip.textContent = ""; };
  svg.addEventListener("mousemove", readout); svg.addEventListener("mouseleave", clear);
  svg.addEventListener("touchstart", readout, { passive: true }); svg.addEventListener("touchmove", readout, { passive: true });
  const wrap = document.createElement("div"); wrap.append(svg, tip);
  return wrap;
}
