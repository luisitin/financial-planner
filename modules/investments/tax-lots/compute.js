// modules/investments/tax-lots/compute.js -- PURE. Each lot you bought (date, shares, cost)
// against today's price: the gain or loss, whether a sale would be short- or long-term, the
// lots in taxable accounts that could be sold to harvest a loss (what that saves this year, what
// carries to next year, what a recent purchase cancels), and the order to sell in when you need
// cash (the smallest gain per share first).
import { compute as computeHoldings } from "../holdings/compute.js";
import { lossCarryover, todaysReturn } from "../../taxes/federal/compute.js";
import { taxView } from "../../taxes/federal/known.js";
import { fullSteps } from "../../taxes/withholding/compute.js";
import { federalTax } from "../../../core/math/tax.js";
import { daysBetween, isoOf } from "../../../core/math/dates.js";

/** The first day a lot bought on `date` is long-term. The holding period starts the day after the buy and a lot is long-term
 *  when held more than one year (IRS Pub. 550: "begin counting on the date after the day you acquired the property"; IRC
 *  1222(3)), so it is long-term from one year after that first day: a buy on February 29, 2024 starts March 1 and is long-term
 *  on March 1, 2025; a buy on February 28, 2023 starts March 1, 2023, its year ends February 29, 2024, so March 1, 2024 too
 *  (Rev. Rul. 66-7: an asset bought on the last day of a month is long-term from the first day of the 13th month). */
export function longOn(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date ?? "").slice(0, 10));
  if (!m) return null;
  const [y, mo, d] = isoOf(+m[1], +m[2], +m[3] + 1).split("-").map(Number);   // the first day of the holding period
  return isoOf(y + 1, mo, d);   // a year on (February 29 in a year without one rolls to March 1)
}

/** A sale today is worked in today's tax year (`todaysReturn` lives with the Federal estimate; re-exported for Crypto). */
export { todaysReturn };

/** The carryover worksheet (Pub. 550 Worksheet 4-1) lives with the Federal estimate; re-exported here for this page's tests. */
export { carryoverWorksheet as carryover } from "../../taxes/federal/compute.js";

/**
 * Wash sales (IRC 1091(a)): a loss is not allowed on the shares matched by the same security bought in the 30 days before
 * the sale (or after it: the page cannot know that yet, so it says so). Every candidate is taken as sold today. Replacement
 * shares: lots of the same symbol, in any account of the household, an IRA too (Pub. 550 item 4; Rev. Rul. 2008-5), dated
 * from today - 30 days to today, not sold in this harvest, with a date. The sold lots of a symbol take them in order of
 * their own purchase, undated ones first (26 CFR 1.1091-1(b)); replacements are used in order of purchase, share for share,
 * each share once (1.1091-1(c)-(e)). Sets `allowed`, `disallowed` and `washedBy` [{ symbol, account, bucket, date, shares }]
 * (and each match's lot and disallowed loss) on each candidate. Conventions (answer key W1-W4): the same ticker is "substantially identical", another ticker is not.
 */
export function washSales(harvest, holdings, today) {
  const flat = holdings.flatMap((x) => x.lots.map((l) => ({ x, l })));
  const order = new Map(flat.map((e, n) => [e.l, n]));
  const sold = new Set(harvest.map((c) => c.lot));
  const acq = (e) => [e.l.date ? 1 : 0, e.l.date ?? "", order.get(e.l)];
  const cmp = (a, b) => { const p = acq(a), q = acq(b); return p[0] - q[0] || (p[1] < q[1] ? -1 : p[1] > q[1] ? 1 : 0) || p[2] - q[2]; };
  for (const c of harvest) { c.allowed = c.loss; c.disallowed = 0; c.washedBy = []; }
  if (!today) return harvest;
  for (const sym of new Set(flat.filter((e) => sold.has(e.l)).map((e) => e.x.symbol))) {
    const same = flat.filter((e) => e.x.symbol === sym);
    const pool = same.filter((e) => !sold.has(e.l) && e.l.date && daysBetween(e.l.date, today) >= 0 && daysBetween(e.l.date, today) <= 30).sort(cmp);
    const left = new Map(pool.map((e) => [e.l, e.l.shares]));
    for (const e of same.filter((y) => sold.has(y.l)).sort(cmp)) {
      const c = harvest.find((y) => y.lot === e.l);
      let need = e.l.shares;
      for (const r of pool) {
        if (need <= 1e-12) break;
        const take = Math.min(need, left.get(r.l));
        if (take > 0) { left.set(r.l, left.get(r.l) - take); need -= take; c.washedBy.push({ symbol: r.x.symbol, account: r.x.account, bucket: r.x.bucket, date: r.l.date, shares: take, lot: r.l, disallowed: e.l.shares > 0 ? c.loss * take / e.l.shares : 0 }); }
      }
      const matched = e.l.shares - Math.max(0, need);
      c.disallowed = e.l.shares > 0 ? c.loss * matched / e.l.shares : 0;
      c.allowed = c.loss - c.disallowed;
    }
  }
  return harvest;
}

/** The lots of one enriched holding, with an "unassigned" lot for shares no lot covers. */
export function lotsOf(h, today) {
  const price = h.price;
  const rows = (h.lots ?? []).map((l) => {
    const shares = Number(l.shares) || 0, cost = Number(l.cost) || 0;
    const value = price !== null ? shares * price : cost;
    const from = l.date && today ? longOn(l.date) : null;   // no date (or no today): counted as long-term
    const days = from ? daysBetween(today, from) : null;
    return { id: l.id, date: l.date ?? null, shares, cost, costPerShare: shares > 0 ? cost / shares : 0, value, gain: value - cost, term: days === null || days <= 0 ? "long" : "short", daysToLong: days === null ? 0 : Math.max(0, days), longOn: from, assigned: true };
  });
  const covered = rows.reduce((s, l) => s + l.shares, 0), coveredCost = rows.reduce((s, l) => s + l.cost, 0);
  const rest = h.shares - covered;
  if (rest > 1e-6) {
    const cost = Math.max(0, h.costBasis - coveredCost);
    const value = price !== null ? rest * price : cost;
    rows.push({ id: null, date: null, shares: rest, cost, costPerShare: rest > 0 ? cost / rest : 0, value, gain: value - cost, term: "long", daysToLong: 0, assigned: false });
  }
  return rows;
}

/**
 * compute(plan, { today }) -> {
 *   ready, holdings: [{ id, symbol, name, account, bucket, priced, price, lots: [lot], gain, unassignedShares }],
 *   harvest: [{ symbol, account, lot, loss, taxSaved (the loss at its rate, orders the list), allowed, disallowed, washedBy }], harvestTotal (every loss),
 *   taxSavedTotal (what selling them all today cuts this year's federal tax by), disallowedTotal / allowedTotal (wash sales),
 *   carry: { short, long, total } (the loss carried to next year if harvested), carryAdded (the part the harvest adds), capLimit, returns (2 filing separately as two returns),
 *   sellFirst: [{ symbol, account, lot }] (taxable, lowest gain per share first), shortLosses, longLosses, marginal (1,000 more short-term gain), shortRate (a short-term gain: the Federal estimate's next dollar plus the 3.8% where it applies), payRate, payIs ("pay", or "business": the Federal estimate's headline next dollar, of business profit when there is no pay), gainsRate, notes
 * }
 */
export function compute(plan, params = {}) {
  const today = params.today ?? null;
  const h = computeHoldings(plan, params);
  const yr = todaysReturn(plan, today);
  const ti = taxView(yr.plan, params);
  // the tax on $1,000 more of short- or long-term gain, the 3.8% on investment income included (a true 0% stays 0%)
  const base = ti.result.totalTax;
  const invested = (Number(ti.inputs.investmentIncome ?? ti.inputs.qualifiedIncome) || 0) + 1000;
  const rateOn = (more) => Math.max(0, (federalTax({ ...ti.inputs, ...more, investmentIncome: invested }, ti.params).totalTax - base) / 1000);
  const marginal = rateOn({ otherOrdinary: (Number(ti.inputs.otherOrdinary) || 0) + 1000 });
  // the rates the page quotes (Verify b1f). Pay: the Federal estimate's headline next dollar, so both pages say one figure: with a
  // business and no pay, what the next dollar the business makes costs (income and self-employment tax, fullSteps' se.nextDollar);
  // else the next dollar of income over whole child care credit steps (known()'s nextDollar). A short-term gain raises income like
  // that dollar (no self-employment tax: it is not business profit) and is also investment income, so it adds the 3.8% (IRC 1411)
  const bizNext = ti.known?.se && !(Number(ti.result.income?.wages) > 0) ? fullSteps(yr.plan, ti.known.fed, params, ti.known).se?.nextDollar ?? null : null;
  const payIs = bizNext !== null ? "business" : "pay";
  const payRate = bizNext ?? ti.nextDollar ?? marginal;
  const o1 = { ...ti.inputs, otherOrdinary: (Number(ti.inputs.otherOrdinary) || 0) + 1000 };
  const niitOf = (inp) => Number(federalTax(inp, ti.params).niit) || 0;
  const shortRate = ti.nextDollar === undefined || ti.nextDollar === null ? marginal : ti.nextDollar + Math.max(0, (niitOf({ ...o1, investmentIncome: invested }) - niitOf(o1)) / 1000);
  const gainsRate = rateOn({ qualifiedIncome: (Number(ti.inputs.qualifiedIncome) || 0) + 1000 });
  const ownerOf = new Map((plan.accounts ?? []).map((a) => [a.id, a.ownerId || null]));   // filing separately, a sale is on its owner's return
  const holdings = h.items.map((x) => {
    const lots = lotsOf(x, today);
    return { id: x.id, symbol: x.symbol, name: x.name, account: x.accountName, accountId: x.accountId, personId: ownerOf.get(x.accountId) ?? null, bucket: x.bucket, priced: x.priced, price: x.price, shares: x.shares, lots, gain: lots.reduce((s, l) => s + l.gain, 0), unassignedShares: lots.find((l) => !l.assigned)?.shares ?? 0, cls: x.cls };
  });
  const harvest = [];
  for (const x of holdings.filter((y) => y.bucket === "taxable" && y.priced)) for (const l of x.lots) if (l.gain < -1) harvest.push({ symbol: x.symbol, account: x.account, personId: x.personId, lot: l, loss: -l.gain, taxSaved: -l.gain * (l.term === "short" ? marginal : gainsRate) });
  harvest.sort((a, b) => b.taxSaved - a.taxSaved);   // the loss at its rate orders the list (not shown: what a sale saves this year is the total below)
  washSales(harvest, holdings, today);
  // what the harvest saves this year: the federal total now less the total with every candidate sold today, its allowed
  // loss added to the year's sales, short or long by its term. The engine nets it against the year's gains (short against
  // short, long against long, then across) and lets a net loss take at most 3,000 (1,500 filing separately) off other income
  // (IRC 1211(b), 1222; Schedule D); the rest carries to next year (1212(b)) and saves nothing this year.
  const baseCarry = lossCarryover(ti, ti.result);
  let taxSavedTotal = 0, carry = baseCarry;
  // one sale row per term and owner (filing separately, each spouse's own losses are on their own return)
  const rows = [];
  for (const held of ["short", "long"]) for (const pid of new Set(harvest.map((x) => x.personId))) {
    const basis = harvest.filter((x) => x.lot.term === held && x.personId === pid).reduce((s, x) => s + x.allowed, 0);
    if (basis > 0) rows.push({ id: `harvest-${held}-${pid ?? "joint"}`, proceeds: 0, basis, held, ...(pid ? { personId: pid } : {}) });
  }
  if (harvest.length) {
    const p2 = structuredClone(yr.plan);
    p2.taxes = { ...(p2.taxes ?? {}), gains: [...(p2.taxes?.gains ?? []), ...rows] };
    const t2 = taxView(p2, params), r2 = t2.result;
    taxSavedTotal = Math.max(0, base - r2.totalTax);
    carry = lossCarryover(t2, r2);
  }
  const disallowedTotal = harvest.reduce((s, x) => s + x.disallowed, 0);
  const sellFirst = [];
  for (const x of holdings.filter((y) => y.bucket === "taxable" && y.priced)) for (const l of x.lots) sellFirst.push({ symbol: x.symbol, account: x.account, lot: l, gainPerShare: l.shares > 0 ? l.gain / l.shares : 0 });
  sellFirst.sort((a, b) => a.gainPerShare - b.gainPerShare);
  const shortLosses = harvest.filter((x) => x.lot.term === "short").reduce((s, x) => s + x.loss, 0), longLosses = harvest.filter((x) => x.lot.term === "long").reduce((s, x) => s + x.loss, 0);
  const notes = [];
  const unassigned = holdings.filter((x) => x.unassignedShares > 1e-6 && x.bucket === "taxable").length;
  if (yr.other && harvest.length) notes.push(`The Federal estimate is set to ${yr.other}, but a sale today falls in ${yr.year}: the tax saved below is ${yr.year}'s, without the ${yr.other} sales typed on Capital gains.`);
  if (h.hasData && unassigned) notes.push(`${unassigned} taxable holding${unassigned === 1 ? " has" : "s have"} shares not split into lots: they are treated as one long-term lot holding whatever cost your typed lots leave over. Type the lots (date, shares, cost) from the brokerage's cost-basis page for the real picture.`);
  if (harvest.length) notes.push("Buying the same fund within 30 days before or after you sell it at a loss, in any of your accounts (an IRA too) or your spouse's, cancels the loss on that many shares (the wash-sale rule). Buy something similar but not the same, such as another company's total-market fund, or wait 31 days.");
  const capLimit = ti.filingStatus === "married_separate" ? 1500 : 3000;
  const returns = ti.separate?.length || 1;   // filing separately as two returns: the limit is on each
  return { ready: h.hasData, returns, year: yr.year, otherYear: yr.other, holdings, harvest, harvestTotal: harvest.reduce((s, x) => s + x.loss, 0), taxSavedTotal, disallowedTotal, allowedTotal: harvest.reduce((s, x) => s + x.allowed, 0), carry, carryAdded: { short: Math.max(0, carry.short - baseCarry.short), long: Math.max(0, carry.long - baseCarry.long), total: Math.max(0, carry.short - baseCarry.short) + Math.max(0, carry.long - baseCarry.long) }, capLimit, sellFirst: sellFirst.slice(0, 8), shortLosses, longLosses, marginal, shortRate, payRate, payIs, gainsRate, notes, taxableCount: holdings.filter((x) => x.bucket === "taxable").length };
}

/**
 * The holding's "What you paid in all" after a lot is added (review N6: one cost for a holding). The lots' cost after the
 * add, `inLots`; when the lots then hold every share, the holding's cost is theirs; otherwise the larger of the typed cost and
 * theirs (a lot carved out of a total typed on Holdings leaves it alone; a lot for shares that had no cost raises it).
 */
export function costAfterLot(holding, lot) {
  const lots = holding?.lots ?? [];
  const inLots = lots.reduce((t, l) => t + (Number(l.cost) || 0), 0) + (Number(lot?.cost) || 0);
  const shares = lots.reduce((t, l) => t + (Number(l.shares) || 0), 0) + (Number(lot?.shares) || 0);
  const typed = Number(holding?.costBasis);
  if (shares >= (Number(holding?.shares) || 0) - 1e-9) return Math.round(inLots * 100) / 100;
  return Math.round(Math.max(Number.isFinite(typed) && holding?.costBasis !== null ? typed : 0, inLots) * 100) / 100;
}

/** A share count as people write it: at most six decimals, trailing zeros dropped, commas (0.1 + 0.2 reads "0.3"). */
export const shareText = (n) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(Number(n) || 0);

/**
 * When two or more lots hold every share, the holding's cost is theirs and is changed on Tax lots, one purchase at a time
 * (review N9: a new "What you paid in all" on Holdings saved silently and disagreed with the lots). Returns
 * { count, total } then, else null (one lot follows a change on Holdings; shares outside the lots take the typed rest).
 */
export function costFromLots(holding) {
  const lots = holding?.lots ?? [];
  if (lots.length < 2) return null;
  const shares = lots.reduce((t, l) => t + (Number(l.shares) || 0), 0);
  if (shares < (Number(holding?.shares) || 0) - 1e-9) return null;
  return { count: lots.length, total: Math.round(lots.reduce((t, l) => t + (Number(l.cost) || 0), 0) * 100) / 100 };
}

// ---- the page's words, worked out here so they are tested (usability review 2026-11-26: p6-tax-lots-redesign) -----------------

/** "1 share", "700 shares", "0.5 shares": the count as shareText writes it, with its noun. */
export const sharesText = (n) => `${shareText(n)} ${Number(n) === 1 ? "share" : "shares"}`;

/** How long a lot has been held, in words: "held over a year" (long-term), "held a year or less" (short-term); a lot with no
 *  date counts as long-term (lotsOf), and says so. */
export function heldWords(lot) {
  if (!lot) return "";
  if (lot.term === "short") return "held a year or less";
  return lot.date ? "held over a year" : "no date, counted as held over a year";
}

/** The taxable holdings whose shares are not all in typed lots (the first one is what "Add the lots for ..." opens). */
export const needLots = (d) => (d?.holdings ?? []).filter((x) => x.bucket === "taxable" && x.unassignedShares > 1e-6);

/** The accounts where selling is never taxed (401(k), IRA, Roth, HSA, 529): their holdings need no lots. */
export const SHELTERED = Object.freeze(["deferred", "free"]);

/**
 * pageState(d) -> which first view the page shows:
 *   "empty"     nothing invested (d.ready false)
 *   "losses"    a purchase in a taxable account is worth less than it cost (d.harvest)
 *   "sheltered" holdings, but none in a taxable account (selling is never taxed, so lots change nothing)
 *   "untyped"   taxable holdings, no loss, and not one purchase typed in any of them
 *   "gains"     taxable holdings, purchases typed, every one worth at least what it cost
 */
export function pageState(d) {
  if (!d?.ready) return "empty";
  if ((d.harvest ?? []).length) return "losses";
  if (!d.taxableCount) return "sheltered";
  const taxable = (d.holdings ?? []).filter((x) => x.bucket === "taxable");
  return taxable.some((x) => x.lots.some((l) => l.assigned)) ? "gains" : "untyped";
}

/**
 * The order to sell in for cash (d.sellFirst, the smallest gain per share first) without the purchases the list "Worth selling at
 * a loss" already shows: a row only in this list is never dropped (a lot whose loss is $1 or less is not a harvest candidate, so it
 * stays here). Each row as in d.sellFirst.
 */
export function cashRows(d) {
  const shown = new Set((d?.harvest ?? []).map((x) => x.lot));
  return (d?.sellFirst ?? []).filter((x) => !shown.has(x.lot));
}

/** True when a purchase in the plan cancels part of a suggested loss (the wash-sale rule, as washSales works it out). */
export const washTripped = (d) => (d?.harvest ?? []).some((x) => (x.washedBy ?? []).length > 0);

/** The one line under the losses (the whole rule is one tap away, in "The 30-day rule"). */
export const WASH_SHORT = "Do not buy the same fund in the 30 days before or after you sell, in any account, or the loss does not count.";

/** The rule in full: the note compute() adds, then what to do instead. */
export const WASH_FULL = [
  "Buying the same fund within 30 days before or after you sell it at a loss, in any of your accounts (a retirement account too) or your spouse's, cancels the loss on that many shares. This is called the wash-sale rule.",
  "A loss canceled by a purchase in a taxable account is not lost: it is added to what you paid for the new shares. One canceled by a purchase in a retirement account is lost for good.",
  "To keep your mix, buy something similar but not identical that same day, such as another company's total-market fund, or wait 31 days before buying the same fund again.",
];

/**
 * headline(d, money) -> { title, lede } for the first view: the answer the page works out, and one sentence of about 25 words.
 * `money` formats a whole amount ($7,900).
 */
export function headline(d, money) {
  const state = pageState(d);
  const need = needLots(d)[0] ?? null;
  if (state === "losses") {
    const n = d.harvest.length, one = n === 1;
    return {
      title: d.taxSavedTotal >= 1 ? `Selling at a loss could cut your tax by about ${money(d.taxSavedTotal)}` : `${money(d.harvestTotal)} of losses you could use`,
      lede: `${one ? "One purchase is" : `${n} purchases are`} worth less than you paid: selling ${one ? "it" : "them"} counts ${money(d.harvestTotal)} of losses against your tax.${need ? ` ${need.symbol}'s purchases are not typed yet, so it counts as one.` : ""}`,
    };
  }
  if (state === "sheltered") return { title: "No tax on selling your funds", lede: "All your funds are in accounts where selling is not taxed, such as a 401(k) or a Roth, so when you bought and what you paid change nothing here." };
  if (state === "untyped") return { title: "No losses to use right now", lede: "No purchases are typed for your taxable funds yet, so each counts as one, held over a year. Type them to see each one's gain or loss." };
  if (state === "gains") return { title: "No losses to use right now", lede: `Every purchase in a taxable account is worth more than you paid. Selling at a loss cuts your tax only after a fall.${need ? ` ${need.symbol}'s purchases are not typed yet.` : ""}` };
  return { title: "Tax lots and harvesting", lede: "Every purchase is a lot with its own cost and date. Selling the right lot turns a taxable sale into a small gain or a useful loss." };
}
