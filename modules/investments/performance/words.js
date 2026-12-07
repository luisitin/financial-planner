// modules/investments/performance/words.js -- PURE. Every sentence the page's three quiet rows say (gap list, next 60,
// item 48), one written sentence per case (docs/OPTIONAL.md R5), each read by a test in module.test.mjs. The figures come
// from compute.js; this file only says them.
import { date, money as fmtMoney, pct } from "../../../core/format.js";
import { PERIODS, NEAR_DAYS, LAST_RETURN_YEAR } from "./compute.js";

const DAY = 86400000;
const days = (a, b) => (new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`)) / DAY;
/** "+12.3%" / "−4.1%" (a true minus sign, as the page writes it). */
export const pc = (x) => (x === null || x === undefined || !Number.isFinite(x) ? "-" : `${x < 0 ? "−" : "+"}${pct(Math.abs(x), 1)}`);
const money = (n, cur) => fmtMoney(n, cur);
/** "+$12,000" / "−$360". */
export const signed = (n, cur) => (n < 0 ? `−${money(-n, cur)}` : `+${money(n, cur)}`);
const whole = (x) => `${Math.round(Math.abs(x) * 100)}%`;
/** "Mar 2021" from "2021-03". */
export const monthWords = (ym) => { const [y, m] = String(ym).split("-").map(Number); return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "short", year: "numeric" }); };
const span = (b) => (b.from === b.to ? String(b.from) : `${b.from}-${b.to}`);

// ---------------------------------------------------------------- Pick the period
/** The status of "Pick the period": the chip that is on. */
export function periodStatus(per) {
  if (!per || per.fellBack) return "every saved point";
  if (per.key === "own") return "your own dates";
  return PERIODS.find((p) => p.key === per.key)?.status ?? "every saved point";
}
/** What is measured, in one sentence per case (compute's `period`). */
export function periodSentence(per) {
  if (!per?.from) return "";
  const from = date(per.from), to = date(per.to);
  if (per.key === "all" || !per.asked) return `From ${from}, the first saved point, to ${to}, the last.`;
  if (per.key === "own") return per.moved ? `You asked for ${date(per.asked.from)} to ${date(per.asked.to)}; the nearest saved points are ${from} and ${to}, so those are measured.` : `From ${from} to ${to}, as you asked.`;
  if (!per.moved) return `From ${from} to ${to}.`;
  // the stretch asked for reaches back before anything saved: it starts at the first saved point
  if (per.from === per.first && days(per.asked.from, per.from) > NEAR_DAYS) return `From ${from} to ${to}: your saved points go back only to ${from}.`;
  // this year so far starts in the year (or the December before), never at a point from last autumn
  if (per.key === "ytd" && per.from >= per.asked.from) return `From ${from} to ${to}: your first saved point this year and the one nearest to today.`;
  return `From ${from} to ${to}: the saved points nearest to ${PERIODS.find((p) => p.key === per.key)?.ask ?? "the start"} and to today.`;
}
/** The red line when a stretch holds fewer than two saved points of any account. */
export const FELL_BACK = "No two saved points fall in that stretch, so there is nothing to measure in it. The page shows every saved point instead.";
/** The date form's own refusal. */
export const DATES_BACKWARDS = "The first date has to be before the second.";

// ---------------------------------------------------------------- Compare with
/** A mix in words: "80% stocks and 20% bonds", "60% stocks, 30% bonds and 10% cash", "all stocks". */
export function mixWords(mix) {
  const parts = [["stocks", mix?.stocks], ["bonds", mix?.bonds], ["cash", mix?.bills]].filter(([, v]) => Number(v) > 0.0005);
  if (!parts.length) return "nothing";
  if (parts.length === 1) return `all ${parts[0][0]}`;
  const said = parts.map(([n, v]) => `${Math.round(Number(v) * 100)}% ${n}`);
  return said.length === 2 ? `${said[0]} and ${said[1]}` : `${said.slice(0, -1).join(", ")} and ${said.at(-1)}`;
}
/** The status of "Compare with". */
export const compareStatus = (mix) => (mix?.source === "own" ? "set by you" : `plan's ${Math.round((mix?.stocks ?? 0.7) * 100)}% stocks`);
/** Why there is no figure to set beside yours, one sentence per case (compute's `compare.why`). */
export function noFigureWords(why) {
  if (why === "picked") return "No figure for the stretch picked, which holds no whole calendar year; since the first saved point there is one.";
  if (why === "late") return `No figure: the yearly index returns here end with ${LAST_RETURN_YEAR}, and the stretch measured starts after 1/1/${LAST_RETURN_YEAR}.`;
  return "No figure yet: that needs your saved balances to cover a whole calendar year, January to December.";
}
/** The line inside "Compare with" under the chips: what the mix made, or why there is no figure. */
export function compareLine(mix, benchmark, why = "short") {
  const who = mix?.source === "own" ? `Your own mix, ${mixWords(mix)},` : `Your plan's mix, ${mixWords(mix)},`;
  if (!benchmark) return noFigureWords(why);
  return `${who} made ${pc(benchmark.annual)} a year over ${span(benchmark)}.`;
}
/** The green line after a pick (R7: it names the new answer, or says plainly that there is none yet and why). */
export function compareSaved(mix, benchmark, why = "short") {
  const own = mix?.source === "own";
  if (!benchmark) return `${own ? `Saved: you will compare with ${mixWords(mix)}.` : `Saved: you will compare with your plan's mix again, ${mixWords(mix)}.`} ${noFigureWords(why)}`;
  const said = own ? `Saved. You now compare with ${mixWords(mix)}` : `Saved. You compare with your plan's mix again: ${mixWords(mix)}`;
  return `${said}, which made ${pc(benchmark.annual)} a year over ${span(benchmark)}.`;
}
/** The words after Undo. */
export const compareBack = (mix) => `Back to comparing with ${mixWords(mix)}, as before.`;
/** The form's refusal when the three boxes do not come to 100. */
export const mixOff = (sum) => `These add up to ${Math.round(sum * 10) / 10}%. Make them come to 100%.`;

/** The hero's comparison clause, one per case: none, the plan's mix, the person's own. */
export function heroClause(stockShare, mix, benchmark) {
  if (!benchmark) return "";
  if (mix?.source === "own") return `; your own mix of ${mixWords(mix)} made ${pc(benchmark.annual)} a year over ${span(benchmark)}`;
  return `; a plain ${Math.round(stockShare * 100)}/${Math.round((1 - stockShare) * 100)} index mix made ${pc(benchmark.annual)} a year over ${span(benchmark)}`;
}

// ---------------------------------------------------------------- the hero when only some accounts are measured (uf-f3 item 5)
/** The investment accounts the hero speaks for when some are left out: { names, share } (share: their balances over every
 *  investment account's, 0..1, null when the balances add to nothing), or null when every investment account is measured. */
export function measuredPart(plan, d) {
  const all = d.accounts ?? [], ready = all.filter((a) => a.ready);
  if (!ready.length || ready.length === all.length) return null;
  const bal = (id) => Math.max(0, Number((plan.accounts ?? []).find((a) => a.id === id)?.balance) || 0);
  const whole = all.reduce((s, a) => s + bal(a.accountId), 0), part = ready.reduce((s, a) => s + bal(a.accountId), 0);
  return { names: ready.map((a) => a.name), share: whole > 0 ? part / whole : null };
}
const listOf = (names) => (names.length <= 2 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
/** "about 16%", "less than 1%", "almost all": a share of the whole said in plain words. */
export function shareOfWhole(x) {
  const p = Math.round(x * 100);
  if (p < 1) return "less than 1%";
  if (p >= 100) return "almost all";
  return `${p}%`;
}
/** The hero's title: the account's name first when only some are measured ("Brokerage: +15.0% a year"). */
export function heroTitle(part, rate, soFar) {
  const tail = `${pc(rate)} a year${soFar ? " so far" : ""}`;
  if (!part) return tail;
  return part.names.length === 1 ? `${part.names[0]}: ${tail}` : `${part.names.length} accounts: ${tail}`;
}
/** The note compute writes when accounts have only one saved balance (the hero says it instead: uf-f3 fix P13). */
export const ONE_BALANCE = /only one saved balance/;
/**
 * The hero's first sentence when only some are measured: which, how much of the whole they hold, and, when the others wait
 * for a second saved balance (`waiting`, their count), that too, so the notice under the hero is not said again (fix P13:
 * "Only Brokerage counts here" and, right under it, "Sam's 401(k), Lee's IRA, Sam's Roth are left out").
 */
export function heroPart(part, waiting = 0) {
  if (!part) return "";
  const one = part.names.length === 1, who = listOf(part.names);
  const share = part.share === null ? "" : `: ${one ? "it holds" : "they hold"} ${shareOfWhole(part.share)} of your investments`;
  const rest = waiting > 0 ? `; your other ${waiting === 1 ? "account needs" : `${waiting} accounts need`} one more saved balance` : "";
  return `Only ${who} ${one ? "is" : "are"} measured${share}${rest}. `;
}
/** The first tile's label: what it measures ("Brokerage earned" when only Brokerage is measured). */
export const earnedLabel = (part) => (!part ? "Investments earned" : part.names.length === 1 ? `${part.names[0]} earned` : "These accounts earned");
/** "You earned" is shown beside it only when it differs by a point or more (fix P13: +15.0% beside +15.1%). */
export const showOwn = (o) => o?.mwr !== null && o?.mwr !== undefined && Math.abs(o.mwr - o.twrAnnual) >= 0.01;

// ---------------------------------------------------------------- one answer, each account once (usability batch up, p5)
/** The first step with no investment account yet: one sentence and the filled button (holdings/first.js's address). */
export const NO_ACCOUNT = "Add the account you invest in, then save its balance now and again later: this page shows how it grew.";
export const NO_ACCOUNT_ACT = { label: "Add an investment account ›", href: "#/balance/net-worth?add=investment" };
/** The first step with accounts but none with two saved balances (compute's rule: two of any one account). */
export const ONE_POINT = "This page needs at least two saved balances of an account. Save today's totals on Net worth now, and again next month.";
export const ONE_POINT_ACT = { label: "Save today's totals on Net worth ›", href: "#/balance/net-worth" };
/** The not-ready page's sentence and button, one per case (compute's hasAccounts). */
export const firstStep = (d) => (d?.hasAccounts ? { text: ONE_POINT, ...ONE_POINT_ACT } : { text: NO_ACCOUNT, ...NO_ACCOUNT_ACT });

/** " with $11,992 added" / ", with nothing added" / " with $5,000 taken out": the money that went in or came out. */
export function flowWords(deposits, cur) {
  if (Math.abs(deposits) <= 0.5) return ", with nothing added";
  return deposits < 0 ? ` with ${money(-deposits, cur)} taken out` : ` with ${money(deposits, cur)} added`;
}
/**
 * The hero's growth sentence, one per case: "From 9/16/2025 to 9/16/2026: $120,000 grew to $151,000 with $11,992 added."
 * ("fell to" when the end is below the start). When the money added or taken out turns the change the other way from what
 * the investments themselves did (more added than a loss, or a gain under a withdrawal), the gain is said too, so the lede
 * never says "grew" beside a falling title: "..., so the investments themselves made −$2,000."
 */
export function growthSentence(o, cur) {
  const fell = o.end < o.start;
  const gain = fell !== (o.gain < 0) ? `, so the investments themselves made ${signed(o.gain, cur)}` : "";
  return `From ${date(o.from)} to ${date(o.to)}: ${money(o.start, cur)} ${fell ? "fell" : "grew"} to ${money(o.end, cur)}${flowWords(o.deposits, cur)}${gain}.`;
}
/** The tile of the plan's own assumption. */
export const PLAN_TILE = { label: "Plan counts on", sub: "a year, for a mix of stocks and bonds" };
/** The tile of the figure to set beside yours, or null with none: { label, value, sub }. */
export function benchTile(mix, benchmark) {
  if (!benchmark) return null;
  const own = mix?.source === "own";
  return { label: own ? "Your own mix made" : "A plain mix made", value: pc(benchmark.annual), sub: `a year over ${span(benchmark)}: ${mixWords(mix)}${own ? "" : " in index funds"}` };
}
/** One measured account's line in "Each account": "$120,000 to $151,000, $11,992 added, 9/16/2025 to 9/16/2026". */
export function accountSub(a, cur) {
  const flow = Math.abs(a.deposits) <= 0.5 ? "nothing added" : a.deposits < 0 ? `${money(-a.deposits, cur)} taken out` : `${money(a.deposits, cur)} added`;
  const own = a.mwr !== null && a.mwr !== undefined && Math.abs(a.mwr - a.twrAnnual) >= 0.01 ? `; you earned ${pc(a.mwr)}` : "";
  return `${money(a.start, cur)} to ${money(a.end, cur)}, ${flow}, ${date(a.from)} to ${date(a.to)}${own}`;
}
/** The card that lists each measured account once, when two or more are measured. */
export const EACH_TITLE = "Each account";
/** The first line inside "N more stretches". */
export const STRETCHES_INTRO = "Each stretch runs from one saved balance to the next.";
/** A stretch's second line: "$120,000 to $135,000 with +$6,000 added". */
export const stretchSub = (p, cur) => `${money(p.start, cur)} to ${money(p.end, cur)}${Math.abs(p.flow) > 0.5 ? ` with ${signed(p.flow, cur)} added` : ""}`;
/** compute's own note about a short stretch (said by the page in plain words instead, SHORT_STRETCH). */
export const SHORT_NOTE = /^Less than half a year of points/;
export const SHORT_STRETCH = "Less than half a year between saved balances: the yearly figures are worked out from a short time and jump around. They settle with time.";
/** "How this is worked out": plain first, the term after, with the labels the page shows ("You earned" only when drawn). */
export function howWords(label, own) {
  const twr = `"${label}" is what the funds themselves did, leaving out when you added money: the figure to set beside an index fund (a fund that holds a whole market list, such as the S&P 500). This is called the time-weighted return; money added between two saved balances counts as arriving halfway (the Modified Dietz method, a standard shortcut), and the stretches are chained together.`;
  const mwr = own ? " \"You earned\" counts when your money went in: the one yearly rate that grows each deposit from its date to today's value (the money-weighted return, or internal rate of return). Deposits just before a good run raise it; over a long stretch the two come together." : " What you earned counting when your money went in (the money-weighted return, or internal rate of return) is shown beside it only when the two are a point or more apart.";
  return `${twr}${mwr} Deposits come from the account's own records when it has them, else from the Retirement contributions page. A balance saved every month or quarter on Net worth makes ${own ? "both" : "it"} better.`;
}
/** The way on from a ready page: the topic's next questions (Dividends is the shell's own next row). */
export const WAY_ON = [
  { href: "#/investments/fees", ask: "What do your funds cost each year?", says: "Fees" },
  { href: "#/investments/allocation", ask: "Is your mix of stocks and bonds right?", says: "Allocation" },
  { href: "#/investments/backtest", ask: "What would your mix have done in past markets?", says: "Backtest" },
];

// ---------------------------------------------------------------- Gain on each holding since you bought it
/** The row's title: what it lists, so it is never read as what drove the stretch the page measures (critic P2). */
export const DRIVERS_TITLE = "Gain on each holding since you bought it";
/** The first sentence of the row, one per case. */
export function driversIntro(dr, cur) {
  const t = dr?.total;
  if (!t || !dr.rows.length) return "Type what you paid for each holding on Holdings, and this shows which gained and which lost since you bought them.";
  if (t.gain < 0) return `Since each was bought, your holdings are down ${money(-t.gain, cur)} on the ${money(t.paid, cur)} you paid (${pc(t.ret)}). Best first, worst last.`;
  return `Since each was bought, your holdings are up ${money(t.gain, cur)} on the ${money(t.paid, cur)} you paid (${pc(t.ret)}). Best first, worst last.`;
}
/** Said on the page that measures a period: what this list is not. */
export const NOT_THE_PERIOD = "This counts from when each was bought, not the stretch the page measures: the app keeps no record of each holding's value over time.";
/** A holding's share of the whole, one per case (the shares add up to 100%). */
export function shareWords(row, total) {
  if (row.share === null || row.share === undefined || !total || total.gain === 0) return "";
  if (total.gain > 0) return row.gain >= 0 ? `${whole(row.share)} of the whole gain` : `takes ${whole(row.share)} off the whole gain`;
  return row.gain <= 0 ? `${whole(row.share)} of the whole loss` : `makes the whole loss ${whole(row.share)} smaller`;
}
/** Since when, from the Tax lots: "about 7.9% a year since Mar 2021", "since Mar 2021", or nothing. */
export function sinceWords(row) {
  if (!row.since) return "";
  return row.yearly !== null && row.yearly !== undefined ? `about ${pc(row.yearly)} a year since ${monthWords(row.since)}` : `since ${monthWords(row.since)}`;
}
/** The line under a holding: "+40.0% on $30,000 paid, since Mar 2021 · 30% of the whole gain". */
export function driverSub(row, total, cur) {
  const since = sinceWords(row), share = shareWords(row, total);
  return `${pc(row.ret)} on ${money(row.paid, cur)} paid${since ? `, ${since}` : ""}${share ? ` · ${share}` : ""}`;
}
/** The holdings left out, in one line. */
export function leftWords(left) {
  if (!left?.length) return "";
  return `Left out: ${left.map((x) => `${x.symbol} (${x.why === "price" ? "no price typed in" : "no cost typed in"})`).join(", ")}.`;
}
/** Above ten holdings, the line between the best five and the worst five. */
export const betweenWords = (n) => `${n} more in between.`;
