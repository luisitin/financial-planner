// modules/retirement/projection/compute.js -- PURE. Turns the plan into the engine's inputs
// (people, buckets, contributions, guaranteed income, spending, rates) and runs the expected-
// return projection. Every other retirement page starts from buildInputs() so they all agree.
import { isGuess, clearGuess } from "../../../core/estimate/index.js";
import { project, affordableSpending, easeChanges, guardRule, EASE_MAX, isWayKey } from "../../../core/math/retirement.js";
import { rmdStartAge, RMD_ACCOUNT_TYPES } from "../../../core/math/rmd.js";
import { halfYear, leftAt55Year, seppLastYear, SEPP_METHODS, SEPP_RATE_FLOOR, SEPP_MIN_AGE } from "../../../core/math/early.js";
import { ACCOUNT_TYPES, countedBalance } from "../../balance/net-worth/compute.js";
import { compute as computeExpenses } from "../../cashflow/expenses/compute.js";
import { compute as computeIncome } from "../../cashflow/income/compute.js";
import { compute as computeSocialSecurity } from "../social-security/compute.js";
import { perYear } from "../../../core/math/periods.js";
import { leftMarker } from "../../../core/math/leftover.js";
import { nper } from "../../../core/math/finance.js";
import { ageOn, addMonths } from "../../../core/math/dates.js";
import { compute as computeLiabilities, loanMonths } from "../../balance/liabilities/compute.js";
import { escrowAfterLoan, taxOrInsuranceBilled } from "../../overview/guesses/estimators/home.js";
import { guessMoves, measure, anyMoving } from "../../overview/guesses/ranges.js";
// a rental's rent after its running costs, its loan, and which Income rent lines are its rent (a leaf: no page graph)
import { rentalsOf, runningOf, rentalValue, rentAfterCosts, loanOf, rentEndedFor } from "../../property/rental/running.js";
import { paramsFor } from "../../../core/math/tax.js";
// careful, middle and hopeful returns (Assumptions, spec L5) and the plan's default bond and cash returns: a leaf, no page graph
import { RETURN_PRESETS, ASSUMPTIONS, healthGrowthOf, healthFactor, healthGrowthWords } from "../../system/assumptions/compute.js";
import { FEDERAL } from "../../taxes/federal/data/federal.js";
// health cover (marketplace to 65, Medicare from 65): both pages run the plan through buildInputs({ health: false }) for its
// income, so this import cycle is calls inside functions only, never at load
import { compute as computeHealthcare } from "../healthcare/compute.js";
import { compute as computeMedicare, planIncome } from "../medicare/compute.js";
// "Stop sooner" on Roth conversions (gap design #26): an income line a year's conversion also stops at (a call inside buildInputs only)
import { conversionCeiling } from "../roth-conversions/ceiling.js";
// a person inside a sentence: "you", "your spouse" or the name as typed (Get started names the first adult "Me")
import { isYou, nameIn, nameOf, verbFor, namesIn, NamesIn } from "../../../core/words.js";
// things that will happen (a home sold, working less, money in or out once, spending that changes; gap design #1): turned into
// the engine's own hooks at the end of buildInputs, so every page that starts here counts them (calls inside functions only)
import { apply as applyHappenings } from "../happenings.js";
import { deferredIncomes } from "../../career/equity/deferred.js";

/** The withdrawal orders a plan can choose (after cash, which always goes first). */
export const WITHDRAWAL_ORDERS = {
  "taxable-first": { label: "Taxable, then pre-tax, then Roth", order: ["taxable", "deferred", "free"], note: "the textbook order: let tax-sheltered money grow longest" },
  "deferred-first": { label: "Pre-tax, then taxable, then Roth", order: ["deferred", "taxable", "free"], note: "drains the 401(k) early, in low-tax years, before required withdrawals" },
  "roth-last-taxable": { label: "Pre-tax, then Roth, then taxable", order: ["deferred", "free", "taxable"], note: "keeps taxable investment accounts for last (heirs then owe no tax on the growth up to the day of death)" },
  "roth-first": { label: "Roth, then taxable, then pre-tax", order: ["free", "taxable", "deferred"], note: "the usual worst: spends the tax-free money first" },
};
export const orderKey = (order) => Object.keys(WITHDRAWAL_ORDERS).find((k) => WITHDRAWAL_ORDERS[k].order.join() === (order ?? []).join()) ?? "custom";
/**
 * The fifth order, beside the four (gap list, next 60, item 22; 2026-11-15): after cash, every account pays its share of what the
 * year needs, by what it holds at the start of the year (core/math/retirement.js `withdrawalSplit`). Saved as
 * `retirement.withdrawalSplit: "proportional"`; `withdrawalOrder` is kept as the order for money that comes in during a year to an
 * account that held nothing at its start. Not in WITHDRAWAL_ORDERS, whose four the golden key and the tax pages' tests hold.
 */
export const WITHDRAWAL_SHARE = Object.freeze({ key: "proportional", label: "A share from every account", note: "each account pays its share of what comes out, by what it holds at the start of the year, so pre-tax, taxable and Roth money go down together" });
/** Does the plan take a share from every account? (`retirement.withdrawalSplit`; any other value, or none: the order) */
export const sharesWithdrawals = (rt) => rt?.withdrawalSplit === WITHDRAWAL_SHARE.key;

/**
 * The owner's switches (critics' review of 2026-11-13). Each is a change the reviews found right, kept off until the owner says yes
 * because it moves figures other answer keys or other pages' tests hold (rv/eng/golden.md and rv/eng/fix.md say which, by how
 * much and why). A test or a what-if can turn one on for a run with `params.switches` (buildInputs); no page does.
 * - incomePaysTaxFirst (critic-engine F1): in a retired year with the same spending every year, guaranteed income pays the year's
 *   spending, health cover AND tax first, and savings only what it cannot (core/math/retirement.js), as the ways that set a
 *   withdrawal already do. Off: the year's tax comes out of savings on top of the gap even when income is above spending (a
 *   retired couple with $67,200 coming in and $34,560 of spending runs out at 89 in brackets mode). Moves seven frozen
 *   Roth-conversion keys.
 * - newIncomeSaved (critic-law 2): a pension or Social Security that today's month does not hold (it starts after today, or is on
 *   the Pensions or Social Security page only), paid before the household retires to someone who has stopped work (a pension
 *   whatever their work), goes into savings after its own tax (`notInMonth`). Off: it is dropped with the month's income.
 * - partnerPayNet (critic-law 4): a partner's pay in the household's retired years pays their own saving (it is not also spent),
 *   their pre-tax saving is not taxed, and in brackets mode Social Security and Medicare tax comes off it (`ownSaving`, `own`,
 *   `payrollRate`). Off: the whole pay is income, taxed whole, with no payroll tax, while their saving also goes in.
 */
export const SWITCHES = Object.freeze({ incomePaysTaxFirst: false, newIncomeSaved: false, partnerPayNet: false });
/** Social Security and Medicare tax on pay (critic-law 4, 2026-11-13): the employee's 7.65% (6.2% Social Security + 1.45% Medicare,
 * IRS Topic 751), and on a business's net earnings 15.3% of 92.35% (IRS Topic 554, Schedule SE), both read 2026-11-13. The wage base
 * and the 0.9% additional Medicare tax are left out (README "A partner at work after the household retires"). */
export const PAYROLL = { wages: 0.0765, business: 0.153 * 0.9235 };
/** Which engine bucket an account type feeds. Property, vehicles and 529s are not retirement money. */
export const BUCKET_OF = { checking: "cash", savings: "cash", cash: "cash", brokerage: "taxable", crypto: "taxable", "401k": "deferred", ira: "deferred", cash_value_life: "deferred", roth: "free", hsa: "free" };

/** The engine's tax settings from the plan: the flat rate, or the federal brackets with the household's filing status and the plan's inflation indexing the tables. */
export function taxSettings(plan, overrides = {}) {
  const rt = plan.retirement ?? {};
  const mode = overrides.mode ?? rt.taxMode ?? "flat";
  if (mode !== "brackets") return { mode: "flat" };
  const inflation = Number(plan.assumptions?.inflation ?? 0.03);
  const filingStatus = FEDERAL[Math.max(...Object.keys(FEDERAL).map(Number))].status[plan.household?.filingStatus] ? plan.household.filingStatus : "single";
  const cache = new Map();
  return { mode: "brackets", filingStatus, paramsFor: (y) => { if (!cache.has(y)) cache.set(y, paramsFor(FEDERAL, y, { inflation })); return cache.get(y); }, gainShare: Number(rt.gainShare ?? 0.5), dividendYield: Number(rt.dividendYield ?? 0.02), itemized: 0 };
}

/**
 * Pensions typed on the Income page (type "pension"), as engine incomes. One already being paid
 * (no start date, or one in the past) counts from now, as the Income page counts it; a future one
 * from the age its owner reaches in the start year; an end date stops it after that year's age.
 * A rise typed on the item means it keeps up with inflation (cola). One-off pension payments,
 * ended items and items that repeat a `retirement.pensions` entry (same person, and the same name
 * or the same monthly amount within a dollar) are left out.
 * incomePensions(plan, people, pensions, today) -> [{ name, yearly, personId, startAge, endAge?, cola, taxable, source: "income", startsOn? }]
 * startsOn: the item's own start date, only when it is after today (not paid yet, so today's month does not hold it).
 */
export function incomePensions(plan, people, pensions, today) {
  const out = [];
  if (!people.length) return out;
  const nowYear = Number(String(today).slice(0, 4));
  for (const x of plan.income ?? []) {
    if (x.type !== "pension" || x.period === "once") continue;
    const yearly = perYear(x.amount, x.period);
    if (!(yearly > 0)) continue;
    if (x.endDate && String(x.endDate) < String(today)) continue;
    const who = people.find((p) => p.id === x.personId) ?? people[0];
    const name = String(x.name || "Pension").trim();
    const dup = pensions.some((pn) => (pn.personId || people[0].id) === who.id && (String(pn.name ?? "").trim().toLowerCase() === name.toLowerCase() || Math.abs(Number(pn.monthly) * 12 - yearly) < 12));
    if (dup) continue;
    const later = x.startDate && String(x.startDate) > String(today);
    const startYear = later ? Number(String(x.startDate).slice(0, 4)) : nowYear;
    const endAge = x.endDate ? Number(String(x.endDate).slice(0, 4)) - who.birthYear : undefined;
    out.push({ name, yearly, personId: who.id, startAge: startYear - who.birthYear, endAge, cola: Number(x.growth) > 0, taxable: x.taxable !== false, type: "pension", source: "income", ...(later ? { startsOn: String(x.startDate) } : {}) });
  }
  return out;
}

/**
 * Social Security already being paid, typed on the Income page (type "social"), for an adult with no figure or record
 * on the Social Security page: counted from now (or its start date), rising with inflation, so a retiree who typed it
 * there is not told "Social Security is not counted yet". A Social Security page figure wins, so nothing counts twice.
 * incomeSocial(plan, people, ssPeople, today) -> [{ name, yearly, personId, startAge, cola, taxable, kind: "social", source: "income", startsOn? }]
 * startsOn: the line's own start date, only when it is after today (it starts this calendar year in the plan, but is not
 * paid yet: recheck 2026-11-05, a line from next month read "already being paid").
 */
export function incomeSocial(plan, people, ssPeople, today) {
  const out = [];
  if (!people.length) return out;
  const nowYear = Number(String(today).slice(0, 4));
  for (const x of plan.income ?? []) {
    if (x.type !== "social" || x.period === "once") continue;
    const yearly = perYear(x.amount, x.period);
    if (!(yearly > 0)) continue;
    if (x.endDate && String(x.endDate) < String(today)) continue;
    const who = people.find((p) => p.id === x.personId) ?? people[0];
    if ((ssPeople ?? []).some((q) => q.id === who.id && q.yearly > 0)) continue;
    const later = x.startDate && String(x.startDate) > String(today);
    const startYear = later ? Number(String(x.startDate).slice(0, 4)) : nowYear;
    out.push({ name: String(x.name || `${nameOf(who.name)} Social Security`).trim(), yearly, personId: who.id, startAge: startYear - who.birthYear, cola: true, taxable: x.taxable !== false, kind: "social", source: "income", ...(later ? { startsOn: String(x.startDate) } : {}) });
  }
  return out;
}

/** The Income page's kinds of pay (a job: salary, bonus; or a business): they stop when that person stops work. Rent,
 * dividends, pensions, Social Security and other income are not pay, so they never make anyone "work" (workRule). */
export const PAY_TYPES = ["salary", "bonus", "business"];
/** Income that is neither pay, a pension nor Social Security (rent, dividends and interest, support, other). */
export const OTHER_INCOME_TYPES = ["rental", "investment", "support", "other"];
/** Child support with no end date runs to the year the child turns this age (most US states end it at 18). */
export const CHILD_SUPPORT_UNTIL = 18;
const KNOWN_TYPES = [...PAY_TYPES, "pension", "social", ...OTHER_INCOME_TYPES];
const CHILD_WORDS = /\b(child|children|kids?)\b/i;
const yearOf = (d) => Number(String(d).slice(0, 4));

/**
 * ownAccountMoney(name) -> true when an income's name says it is money taken out of the household's own accounts (an IRA,
 * a 401(k), 403(b), 457(b) or TSP, a Roth, a required minimum distribution, or withdrawals or draws from savings, a brokerage
 * or a portfolio). The plan already draws on those accounts (Net worth), so such a line is never added on top (recheck
 * 2026-11-05: H-0796's "IRA withdrawals" with an end date counted the IRA twice: $85,416 a year became $106,606). "IRA",
 * "RMD", "TSP" and "HSA" are matched in capitals only, so "Help from Ira" is not one; a trust's or an annuity's payout is not
 * one either (it is money from outside the plan's accounts). Review 2026-11-06: 401(k), 403(b) and 457(b) only as the plans
 * ("Unit 401B", "457 Elm St" are not), "Roth" only next to an account or a withdrawal word ("Grandma Roth" is not), and a
 * draw from a business or against pay is not one. Rent is never checked (otherIncome).
 */
const BUSINESS_SOURCE = /\bowner['’]?s\b|\bcommissions?\b|\bbonus(es)?\b|\bpartnership\b|\bLLC\b/i;
const FROM_BUSINESS = /\bfrom\s+(?:the\s+|my\s+|our\s+|a\s+)?(?:business|company|firm)\b(?!\s+stock)/i;
const OWN_WORD = /\b(brokerage|savings|investments?|portfolio|nest egg|stock)\b/i;
export function ownAccountMoney(name) {
  const n = String(name ?? "");
  if (/\btrust\b|\bannuit/i.test(n)) return false;
  // 401(k), 403(b) and 457(b) only as the plans ("Unit 401B" is a flat, "457 Elm St" a house), and "Roth" only next to an account
  // or a withdrawal word ("Help from Grandma Roth" is a person): review 2026-11-06
  const ROTH = /\broth\b[\s\S]*\b(ira|401|403|457|accounts?|withdrawals?|distributions?|conversions?|draws?)\b|\b(withdrawals?|distributions?|draws?)\b[\s\S]*\broth\b/i;
  if (/\b(IRA|RMD|TSP|HSA)s?\b/.test(n) || /\b401\s*\(?\s*k\b|\b403\s*\(?\s*b\b|\b457\s*(\(b\)|b\b|plan\b)|required minimum/i.test(n) || ROTH.test(n)) return true;
  // draws from a business or against pay are not the household's savings ("Owner's draw from business account", "Account
  // manager bonus draws": review 2026-11-06), but only when the business is the source (seventh pass, fire-ver8b: "Withdrawals
  // from my brokerage firm account", "Draws from company stock account", "Savings account draws for the business" and
  // "Withdrawals from the investment firm" are the household's own accounts, and were counted on top of them): an owner's
  // draw, a commission, a bonus, a partnership or an LLC; money "from the business / company / firm" (not company stock); or a
  // business word with no word for the household's own account (brokerage, savings, investments, a portfolio, stock)
  if (BUSINESS_SOURCE.test(n) || FROM_BUSINESS.test(n) || (/\b(business|company|firm)\b/i.test(n) && !OWN_WORD.test(n))) return false;
  return /\b(withdrawals?|draws?|drawdowns?)\b[\s\S]*\b(savings|brokerage|portfolio|investments?|accounts?|nest egg)\b|\b(savings|brokerage|portfolio|investments?|accounts?|nest egg)\b[\s\S]*\b(withdrawals?|draws?|drawdowns?)\b/i.test(n);
}

/**
 * Rent, dividends and interest, support and other income typed on the Income page (anyone's, or the household's, which
 * belongs to the first adult), after work stops (recheck 2026-11-05: round 5 counted all of it for the rest of the plan):
 * - rent (`rental`): counted from the household's first retirement year (or its own later start date) for life, or to its
 *   end date. Gross: the rental's own costs (tax, insurance, repairs) are not taken off.
 * - support and other: counted after work only up to an end date they carry. Without one they stop when their owner stops
 *   work (a partner who works on after the household retires keeps it until then, as inside their pay before round 5;
 *   the first adult's and the household's stop at the household's retirement), and are listed in `left` (why "work").
 *   Child support with no end date ends instead in the year the child it names, else the youngest dependent with a birth
 *   date, turns 18; with no such dependent it is like any other support. Child support is a name with "support" and "child",
 *   "children", "kid(s)" or a dependent's first name ("Support for Leo"), or a support line with one of those words (recheck
 *   2026-11-05: "Children's book royalties" typed as other was counted to a grandchild's 18th).
 * - withdrawals from the household's own accounts typed as support or other (ownAccountMoney: "IRA withdrawals", "RMD"):
 *   never, end date or not, as the plan already draws on those accounts; listed in `left` (why "accounts"). Rent is not
 *   checked, whatever its name ("Rent from condo 401B": review 2026-11-06).
 * - dividends and interest (`investment`): never, the accounts' own growth already holds them; listed in `left` (why "growth").
 * Each rises with inflation when the item has a raise (cola, as pensions), taxed unless marked untaxed. One-off and ended items
 * are left out, and so is an item that ends before retirement. An unknown type is "other", as on the Income page.
 * Review 2026-11-06: `works` (workRule) is the one rule for who stops work: support and other with no end date of an owner Get
 * started says is retired or not working, and the first adult's, never count from the household's retirement on.
 * otherIncome(plan, people, retireYear, today, works?) -> {
 *   counted: [{ name, yearly, personId, startAge (its owner's age in the year it starts), endAge?, cola, taxable, type, source: "income", whileWorking? }],
 *   left: [{ name, yearly, type, personId, why: "work" | "growth" | "accounts" }]
 * }
 */
export function otherIncome(plan, people, retireYear, today, works = null) {
  const counted = [], left = [];
  if (!people.length) return { counted, left };
  const deps = (plan.household?.people ?? []).filter((p) => p.role === "dependent" && /^\d{4}/.test(String(p.birthDate ?? "")));
  // the child a "Child support for Zoe" line names, else every dependent; the youngest of them
  const wordsOf = (name) => String(name).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const namesDep = (name) => { const words = wordsOf(name); return deps.filter((d) => words.includes(String(d.name ?? "").trim().split(/\s+/)[0].toLowerCase())); };
  const childSupport = (name, type) => (/\bsupport\b/i.test(name) && (CHILD_WORDS.test(name) || namesDep(name).length > 0)) || (type === "support" && CHILD_WORDS.test(name));
  const childEnd = (name) => {
    const named = namesDep(name);
    const pool = named.length ? named : deps;
    return pool.length ? Math.max(...pool.map((d) => yearOf(d.birthDate))) + CHILD_SUPPORT_UNTIL : null;
  };
  // rent for a place on Rental analysis is counted there, after its running costs (rentalLines; round 8 batch 6, landlord-5):
  // only the rest of an Income rent line, rent for a place not on that page, is counted here, before its costs
  const isRent = (x) => (KNOWN_TYPES.includes(x.type) ? x.type : "other") === "rental" && x.period !== "once" && perYear(x.amount, x.period) > 0 && !(x.endDate && String(x.endDate) < String(today));
  const rentRows = (plan.income ?? []).filter(isRent);
  const rentLeft = new Map(rentAfterCosts(plan, rentRows.map((x) => ({ name: x.name, yearly: perYear(x.amount, x.period) }))).map((m, j) => [rentRows[j], m.left]));
  for (const x of plan.income ?? []) {
    const type = KNOWN_TYPES.includes(x.type) ? x.type : "other";
    if (!OTHER_INCOME_TYPES.includes(type) || x.period === "once") continue;
    const yearly = type === "rental" && rentLeft.has(x) ? rentLeft.get(x) : perYear(x.amount, x.period);
    if (!(yearly > (type === "rental" ? 0.005 : 0))) continue;
    if (x.endDate && String(x.endDate) < String(today)) continue;
    const who = people.find((p) => p.id === x.personId) ?? people[0];
    const name = String(x.name || "Other income").trim();
    if (type === "investment") { left.push({ name, yearly, type, personId: who.id, why: "growth" }); continue; }
    // rent is never money out of the household's own accounts, whatever its name ("Rent from condo 401B", "457 Elm St duplex":
    // review 2026-11-06, the name check dropped it and said it came out of the accounts)
    if (type !== "rental" && ownAccountMoney(name)) { left.push({ name, yearly, type, personId: who.id, why: "accounts" }); continue; }
    const from = Math.max(retireYear, x.startDate && String(x.startDate) > String(today) ? yearOf(x.startDate) : retireYear);
    let until = x.endDate ? yearOf(x.endDate) : null, whileWorking = false;
    if (until === null && type !== "rental") {
      const kid = childSupport(name, type) ? childEnd(name) : null;
      if (kid !== null) until = kid;
      else {
        // the first adult's (and the household's) stop at the household's retirement, which can now come before their own
        // retirement age (householdRetireYear); one Get started says has stopped work has none after it (review 2026-11-06)
        const own = who.birthYear + who.retireAge - 1;
        until = who.id === people[0].id || works?.status(who) === "stopped" ? Math.min(own, retireYear - 1) : own;
        whileWorking = true; left.push({ name, yearly, type, personId: who.id, why: "work" });
      }
    }
    if (until !== null && until < from) continue;
    counted.push({ name, yearly, personId: who.id, startAge: from - who.birthYear, endAge: until === null ? undefined : until - who.birthYear, cola: Number(x.growth) > 0, taxable: x.taxable !== false, type, source: "income", ...(whileWorking ? { whileWorking: true } : {}) });
  }
  return { counted, left };
}

/**
 * The rentals on Rental analysis as retirement income (round 8 batch 6, landlord-5: the plan counted the Income page's gross
 * rent, $25,200 a year, and none of the condo's running costs). For each rental, from the household's first retirement year
 * (to the last end date of the Income rent lines that are its rent, when each has one: selling it):
 * - "rent": its rent less empty months and running costs (running.js runningOf: `noi`, today's money, rising with inflation,
 *   taxed as the rest of the income is); when the costs are more than the rent, "short": what the household pays on top of the
 *   rent (negative, rising with inflation, untaxed: no tax saving is counted for the loss);
 * - its loan (running.js loanOf), paid until it is paid off (today + nper(rate / 12, payment, balance) months; a payment below
 *   the interest never ends it) or the place is sold, whichever is first (`ends`):
 *   - "loan": a payment the retirement spending does not carry (`inSpending(loan)` is 0: a figure you typed, or a loan typed only
 *     on Rental analysis) comes off, payment x 12 a year (negative, a fixed amount as the payment is, untaxed), until `ends`;
 *   - "loan back" (only without `fixed`; Will the money last? passes `fixed` and spends a carried payment as a fixed amount until
 *     the loan ends, spendingLoans: fix round 1, 2026-11-11, the payment rose with prices while the loan ran and came back as a
 *     rising income): a payment the spending carries (`inSpending(loan)`: the monthly amount it carries, Get started's figure the
 *     loan's minimum, setupLoans, or what today's bills on Expenses count for it, expenses debtsCounted) stays in that spending
 *     every year, rising with it, so that amount x 12 comes back from the year after `ends` (rising with inflation as the
 *     spending does; untaxed: it is spending no longer needed, not income);
 *   - "loan rest": the part of the payment the spending does not carry (an extra paid on Debts, say), until `ends`, as "loan".
 *   (review 2026-11-06, money 1 to 5: the payment came back when the spending never held it, at the payment with its extra, and
 *   taxed; while the loan ran the rent counted as a fixed "after costs and loan" figure that did not rise; a rental whose costs
 *   were above its rent dropped its loan altogether)
 * rentalLines(plan, people, retireYear, today, { inSpending }) -> [{ name, yearly, personId, startAge, fromYear?, untilYear?, cola,
 *   taxable, type: "rental", source: "rental", afterCosts: true, rental (its name), part, monthly? (a loan line's payment a month),
 *   loanEnds? ("YYYY-MM": its last payment), sold? (the year it is sold, when that ends the loan) }]
 */
export function rentalLines(plan, people, retireYear, today, { inSpending = () => 0, fixed = false, soldBy = null } = {}) {
  const list = rentalsOf(plan);
  if (!list.length || !people.length) return [];
  const who = people[0], li = computeLiabilities(plan, { today });
  const rows = (plan.income ?? []).filter((x) => x.type === "rental" && x.period !== "once" && perYear(x.amount, x.period) > 0 && !(x.endDate && String(x.endDate) < String(today)));
  const split = rentAfterCosts(plan, rows.map((x) => ({ name: x.name, yearly: perYear(x.amount, x.period) })));
  const out = [];
  list.forEach((r) => {
    const name = String(r.name || "Rental").trim();
    const run = runningOf(r, rentalValue(plan, r));
    // an end date on every Income rent line that is this rental's rent (selling it, say): its last year
    const mine = rows.filter((x, j) => split[j].names.includes(r.name || "Rental"));
    // an Income rent line that is this rental's by name and has ENDED (sold, tenant gone) ends its rent too, when no line going today
    // holds it: the rent stopped in that line's last year (follow-up 2026-11-07: the ended line was dropped from `rows` and the rent went on forever)
    // By name means the same name, or the name and "rent" ("Condo rent", "Condo's rental income"), case and spaces aside; never a
    // name only part of the other (left2 fix round 1, B-2, 2026-11-12: "Old condo across town" ended "Condo", "Rental income"
    // ended an unnamed rental and "Garage space" one named "A"); an unnamed rental or one of two letters or fewer is never matched.
    // (running.js rentEndedFor, shared with the month: left2 fix round 2, N-1)
    const endedMine = mine.length ? [] : rentEndedFor(plan, r, today);
    const until = mine.length && mine.every((x) => x.endDate) ? Math.max(...mine.map((x) => yearOf(x.endDate))) : endedMine.length ? Math.max(...endedMine.map((x) => yearOf(x.endDate))) : null;
    const base = { personId: who.id, startAge: retireYear - who.birthYear, type: "rental", source: "rental", afterCosts: true, rental: name };
    const sold = until !== null ? { untilYear: until } : {};
    if (until === null || until >= retireYear) {
      if (run.noi > 0.5) out.push({ ...base, ...sold, name: `${name}'s rent after its running costs`, yearly: run.noi, cola: true, taxable: true, part: "rent" });
      else if (run.noi < -0.5) out.push({ ...base, ...sold, name: `${name}'s running costs beyond its rent`, yearly: run.noi, cola: true, taxable: false, part: "short" });
    }
    const loan = loanOf(r, li.rows);
    if (!loan || !(loan.balance > 0) || !(loan.payment > 0)) return;
    // a loan on Debts ends when Debts says (its payment less the tax and insurance in it, loanMonths: 2026-11-07, the whole payment
    // ended it sooner than Debts did); one typed only on Rental analysis at its payment
    const row = loan.inDebts && loan.accountId ? li.rows.find((x) => x.id === loan.accountId) : null;
    const months = row && row.months !== null ? row.months : nper((Number(loan.rate) || 0) / 12, loan.payment, loan.balance);
    const endDate = Number.isFinite(months) && today ? addMonths(today, Math.ceil(months - 1e-9)) : null;
    const lastYear = endDate ? yearOf(endDate) : Infinity;
    const ends = Math.min(lastYear, until ?? Infinity);
    const carried = Math.max(0, Number(inSpending(loan)) || 0);
    const said = { monthly: loan.payment, ...(endDate ? { loanEnds: String(endDate).slice(0, 7) } : {}), ...(until !== null && until < lastYear ? { sold: until } : {}) };
    const bound = Number.isFinite(ends) ? { untilYear: ends } : {};
    // `fixed` (Will the money last?, fix round 1, 2026-11-11, money review D4): the caller spends a carried payment as a fixed
    // amount until the loan ends (spendingLoans, with `soldBy`: the year a sale ends it sooner), so nothing is given back here
    if (soldBy && loan.accountId && until !== null && until < lastYear) soldBy.set(loan.accountId, until);
    if (carried > 0.005) {
      const from = Math.max(retireYear, ends + 1);
      if (!fixed && Number.isFinite(from)) out.push({ ...base, ...said, monthly: carried, name: `${name}'s loan payment, back once the loan is paid off`, yearly: carried * 12, cola: true, taxable: false, fromYear: from, part: "loan back" });
      const rest = loan.payment - carried;
      if (rest > 0.5 && ends >= retireYear) out.push({ ...base, ...said, ...bound, monthly: rest, name: `${name}'s loan payments not in your spending`, yearly: -rest * 12, cola: false, taxable: false, part: "loan rest" });
    } else if (ends >= retireYear) {
      out.push({ ...base, ...said, ...bound, name: `${name}'s loan payments`, yearly: -loan.payment * 12, cola: false, taxable: false, part: "loan" });
    }
  });
  return out;
}

/** The engine incomes otherIncome() counts (round 5's name, kept for its callers). */
export const incomeOther = (plan, people, retireYear, today) => otherIncome(plan, people, retireYear, today).counted;

/** An adult whose Social Security is on the Income page (type "social", recurring, not ended). */
export const ssOnIncome = (plan, id, today) => (plan?.income ?? []).some((x) => x.type === "social" && x.personId === id && x.period !== "once" && Number(x.amount) > 0 && !(x.endDate && today && String(x.endDate) < String(today)));

/**
 * Each adult's share of the pre-tax bucket that has required withdrawals, with their own start age: their own
 * 401(k)s and IRAs (an account with no owner belongs to the first person). Life-insurance cash value sits in
 * the same bucket but belongs to no owner, so it has none.
 */
export function rmdOwners(plan, people, adults, deferredTotal) {
  return people.map((p, i) => {
    const own = (plan.accounts ?? []).filter((a) => RMD_ACCOUNT_TYPES.includes(a.type) && (a.ownerId === p.id || (i === 0 && !people.some((q) => q.id === a.ownerId))));
    const held = own.reduce((s, a) => s + countedBalance(a), 0);
    return { personIndex: i, share: deferredTotal > 0 ? held / deferredTotal : (i === 0 ? 1 : 0), startAge: rmdStartAge(adults.find((a) => a.id === p.id)?.birthDate ?? p.birthYear) };
  });
}

/** The most interest a person may type for the equal payments (the rule's own cap is the greater of 5% and 120% of the federal
 * mid-term rate, which has passed 5% in some months; a figure above this is a slip). */
export const SEPP_RATE_MAX = 0.1;
/**
 * The equal payments a person set up (`retirement.early.sepp`: { accountId, startYear, method, rate, yearly? }), read with its
 * defaults, or null when it cannot run: the account is gone or holds nothing, it is not a 401(k) or IRA, its owner has no
 * birth date, the first year is after the owner reaches 59½ or before the year they turn 25 (a slip), or the payments are
 * already over. A typed yearly amount larger than the account holds today is a slip too and is left out (`yearly: null`: the
 * plan works the amount out itself), so one zero too many never empties the account in a single year.
 * -> { accountId, account, owner (the adult), startYear, method, rate, yearly | null, half ({ year, share }), lastYear }
 */
export function seppOf(plan, { year } = {}) {
  const sp = plan?.retirement?.early?.sepp;
  if (!sp || typeof sp !== "object") return null;
  const adults = (plan.household?.people ?? []).filter((p) => p.role !== "dependent" && p.birthDate);
  const first = adults.find((p) => p.role === "self") ?? adults[0];
  const account = (plan.accounts ?? []).find((a) => a.id === sp.accountId && RMD_ACCOUNT_TYPES.includes(a.type));
  if (!account || !(countedBalance(account) > 0) || !first) return null;
  const owner = adults.find((p) => p.id === account.ownerId) ?? first;
  const half = halfYear(owner.birthDate), startYear = Math.round(Number(sp.startYear));
  if (!half || !Number.isFinite(startYear) || startYear > half.year || startYear < Number(String(owner.birthDate).slice(0, 4)) + SEPP_MIN_AGE) return null;
  const lastYear = seppLastYear(startYear, half);
  if (Number.isFinite(year) && lastYear < year) return null;
  const rate = Number(sp.rate);
  return { accountId: account.id, account, owner, startYear, method: SEPP_METHODS.includes(sp.method) ? sp.method : "amortization",
    rate: Number.isFinite(rate) && rate > 0 && rate <= SEPP_RATE_MAX ? rate : SEPP_RATE_FLOOR, yearly: Number(sp.yearly) > 0 && Number(sp.yearly) <= countedBalance(account) ? Number(sp.yearly) : null, half, lastYear };
}
/**
 * earlyInputs(plan, people, deferredTotal, year) -> the engine's `early` input (core/math/retirement.js), or null when it
 * could change nothing: nobody who owns a 401(k) or IRA, or puts money into one, is under 59½ this year or later, and no equal
 * payments are set. Each adult: the last year with days before 59½ (halfYear), and the part of their pre-tax money in a 401(k)
 * when the plan holds their own retirement age of 55 or more (leftAt55Year: the Federal estimate's leftWorkAt55 rule). An
 * account with no owner belongs to the first person, as for required withdrawals (rmdOwners). `retirement.early.free`
 * ({ owners?: [id], people?: [id] }) is set only inside a what-if's copy of the plan, never saved: the accounts of someone
 * the what-if says has died, and the people it says can never work again, owe no 10% (`freePart`).
 */
export function earlyInputs(plan, people, deferredTotal, year, contributions = []) {
  const freed = plan.retirement?.early?.free ?? {};
  const died = Array.isArray(freed.owners) ? freed.owners : [], unable = Array.isArray(freed.people) ? freed.people : [];
  const adults = (plan.household?.people ?? []).filter((p) => p.role !== "dependent" && p.birthDate);
  const owners = [];
  people.forEach((p, i) => {
    const adult = adults.find((a) => a.id === p.id);
    const half = halfYear(adult?.birthDate ?? p.birthYear);
    if (!half || half.year < year) return;
    const own = (plan.accounts ?? []).filter((a) => RMD_ACCOUNT_TYPES.includes(a.type) && (a.ownerId === p.id || (i === 0 && !people.some((q) => q.id === a.ownerId))));
    const held = own.reduce((s, a) => s + countedBalance(a), 0), in401 = own.filter((a) => a.type === "401k").reduce((s, a) => s + countedBalance(a), 0);
    const adds = contributions.some((c) => c.bucket === "deferred" && !c.rmdExempt && (c.personIndex ?? 0) === i);
    if (!(held > 0) && !adds) return;
    const leftYear = leftAt55Year(adult);
    // a what-if in which someone has died (`retirement.early.free.owners`: their ids; Stress tests' and Life insurance's
    // survivor): what they owned comes to the one left as money from someone who died, which owes no 10% at any age (IRC
    // 72(t)(2)(A)(ii)); the age-55 rule is for the survivor's own 401(k)s. One who can never work again
    // (`retirement.early.free.people`) owes none on their own (72(t)(2)(A)(iii))
    const mine = unable.includes(p.id) ? [] : died.length ? own.filter((a) => !died.includes(a.ownerId)) : own;
    const freeHeld = held - mine.reduce((s, a) => s + countedBalance(a), 0);
    const my401 = died.length || unable.length ? mine.filter((a) => a.type === "401k").reduce((s, a) => s + countedBalance(a), 0) : in401;
    // with nothing held yet, what they add is taken as a plan at work when it has a 401(k) account
    const at55Part = leftYear === null ? 0 : held > 0 ? my401 / held : own.some((a) => a.type === "401k") ? 1 : 0;
    owners.push({ personIndex: i, halfYear: half.year, halfShare: half.share, leftYear, at55Part, ...(freeHeld > 0 && held > 0 ? { freePart: freeHeld / held } : {}), share: deferredTotal > 0 ? held / deferredTotal : 0 });
  });
  const sp = seppOf(plan, { year });
  const k = sp ? people.findIndex((p) => p.id === sp.owner.id) : -1;
  const sepp = sp && k >= 0 && deferredTotal > 0 ? { personIndex: k, share: Math.min(1, countedBalance(sp.account) / deferredTotal), startYear: sp.startYear, method: sp.method, rate: sp.rate, halfYear: sp.half.year, ...(sp.yearly && sp.startYear < year && sp.method !== "rmd" ? { yearly: sp.yearly } : {}) } : null;
  return owners.length || sepp ? { owners, ...(sepp ? { sepp } : {}) } : null;
}

/**
 * earlyNote(d) -> null | { tax, before } for Will the money last? (gap design #38): `tax`, the extra 10% the run charges on
 * money taken out of a 401(k) or IRA before 59½, over all its years in today's dollars (0 when none); `before`: retirement
 * starts while someone who owns one is still under 59½. null when neither.
 */
export function earlyNote(d) {
  const owners = d?.inputs?.early?.owners ?? [];
  if (!d?.ready || !d.inputs.early) return null;
  const tax = (d.rows ?? []).reduce((t, r) => t + (r.earlyTax ?? 0) / r.priceLevel, 0);
  const before = owners.some((o) => d.inputs.retireYear <= o.halfYear);
  return tax > 0.5 || before ? { tax: tax > 0.5 ? tax : 0, before } : null;
}
/** The line under the answer when the run charges it: a hint worth money, never folded (docs/OPTIONAL.md R9 item 6). */
export const earlyTaxWords = (note, money = (n) => `$${Math.round(n).toLocaleString("en-US")}`) => (note?.tax > 0 ? `This plan takes money out of a 401(k) or IRA before 59½, which costs about ${money(note.tax)} of extra tax.` : null);

/** An Expenses line's name that pays for Medicare: Part B, a drug plan (Part D), a supplement (Medigap). */
export const MEDICARE_LINE = /medicare|medigap|part\s*b\b|part\s*d\b/i;
const NOT_COVER = /dental|vision|\beye|life|disabil|long[- ]?term|\bltc\b|\bpet|accident|indemnity|\bcar\b|\bauto|home|renter|umbrella/i;
/** A name that joins two things ("Insurance and health", "Health & medicine", "Premiums, medicine"). */
const JOINED = /\band\b|&|\+|,|\//i;
/**
 * What an Expenses line is for health cover: "medicare" (its name says Medicare, Medigap, Part B or Part D), "cover" (a premium
 * for cover bought before Medicare and nothing else: health or medical insurance, a health plan, the marketplace, COBRA; or an
 * insurance or premium line under "Health and medical"), "mixed" (cover held with other things: Get started's own
 * "Insurance and health" row, `setup-x-insurance`, "premiums you pay yourself, medicine", or a name that joins health cover
 * to something else), or null (care itself, dental, vision, life and other insurance, everything else).
 */
export function healthLine(x) {
  const name = String(x?.name ?? "");
  if (MEDICARE_LINE.test(name)) return "medicare";
  if (x?.id === "setup-x-insurance") return "mixed";
  if (NOT_COVER.test(name)) return null;
  const says = /\b(marketplace|cobra|obamacare|aca)\b/i.test(name) || (/\b(health|medical)\b/i.test(name) && /\b(insurance|cover|coverage|plan|premiums?)\b/i.test(name)) || (x?.category === "health" && /\b(insurance|premiums?)\b/i.test(name));
  if (!says) return null;
  return JOINED.test(name) ? "mixed" : "cover";
}

/**
 * Get started's own starting figure for retirement spending, a month, to $10: setup's `retireDefault` (overview/setup/
 * compute.js), worked out here from the same parts so the retirement pages do not load Get started's page graph (it reaches
 * back into this one through Next best action and Life cover, and a module in that loop reads another's constant at load).
 * module.test.mjs checks the two agree. Today's bills without loan payments and childcare (setup's `spendBase` core, every
 * line whatever its dates, plus the setup's own rows but childcare), plus each loan still being paid when the first adult
 * stops work (months to payoff at its payment, `nper`, past the months until then; none when a bill on Expenses is a loan
 * payment, or without birth dates).
 */
export function setupFigure(plan, today = null) {
  const L = (k) => (Array.isArray(plan?.[k]) ? plan[k] : []);
  const isSetup = (id) => typeof id === "string" && id.startsWith("setup-");
  const own = L("expenses").filter((x) => !isSetup(x.id));
  const ex = own.length ? computeExpenses({ ...plan, expenses: own, debts: [] }, {}) : null;
  const cat = (k) => ex?.byCategory.find((c) => c.category === k)?.monthly ?? 0;
  const core = (ex?.monthly ?? 0) - cat("debt") - cat("childcare");
  const rows = L("expenses").filter((x) => isSetup(x.id) && x.category !== "childcare").reduce((t, x) => t + perYear(x.amount, x.period) / 12, 0);
  const parts = setupLoanParts(plan, today);
  const loans = parts.running.reduce((t, d) => t + d.pay, 0);
  return Math.round((core + rows + loans + parts.afterEscrow) / 10) * 10;
}

/**
 * setupLoans(plan, today) -> [{ accountId, pay, toLoan, escrow, months }]: the loans Get started's starting figure carries into
 * retirement (setupFigure): each Debts row still being paid when the first adult to stop work stops (its payoff as Debts shows
 * it: liabilities loanMonths, the payment less the tax and insurance inside a mortgage's, past the months until then), none when
 * a bill on Expenses is a loan payment, or without birth dates. `toLoan` is the part that pays the loan (it ends at the payoff,
 * buildInputs `loans`), `escrow` the tax and insurance in it (they go on). Will the money last? reads it to tell whether a
 * rental's loan payment is already in the spending (round 8 batch 6).
 */
export const setupLoans = (plan, today = null) => setupLoanParts(plan, today).running;
/**
 * workStopYear(plan, today) -> the year the first adult to stop work stops: the earliest birth year + retirement age among the
 * adults with a birth date whom Get started does not call retired, never before this year; null without one. The gate for "still
 * being paid when work stops" (fix round 1, 2026-11-11, money review D10): a loan whose payoff falls in a LATER year is in the
 * figure (it is still being paid in the first full year after work stops), and one that ends in that year is not, but Will the
 * money last? still pays its last months that year on top of the figure (buildInputs `loans` with inBase 0). It was whole years
 * of age from today, all or nothing: a loan ending eight months after work stopped was left out altogether, one a month longer
 * was in for its whole payment. The figure still steps at the turn of a year; the money counted no longer does.
 */
export function workStopYear(plan, today = null) {
  if (!today) return null;
  const planAge = Number(plan?.assumptions?.retirementAge ?? 65), status = plan?.guide?.setup?.status ?? {};
  const people = Array.isArray(plan?.household?.people) ? plan.household.people : [];
  const years = people.filter((p) => p && p.role !== "dependent" && p.birthDate && status[p.id] !== "retired").map((p) => Number(String(p.birthDate).slice(0, 4)) + Number(p.retirementAge ?? planAge)).filter(Number.isFinite);
  return years.length ? Math.max(Number(String(today).slice(0, 4)), Math.min(...years)) : null;
}
/** A loan with `months` to its payoff (Debts' own, loanMonths) is still being paid the year after work stops (`stopYear`), or never ends. */
export const runsPastWork = (months, stopYear, today) => !Number.isFinite(months) || Number(String(addMonths(today, months)).slice(0, 4)) > stopYear;
/** The loans a rental on Rental analysis names: their tax and insurance are the rental's running costs, never assumed into a payment. */
const rentalLoanIdsOf = (plan) => new Map(rentalsOf(plan).filter((r) => r.loanAccountId).map((r) => [r.loanAccountId, String(r.name || "Rental").trim()]));
/** setupLoans' list, and `afterEscrow`: the tax and insurance a month that go on after mortgages paid off before work stops (setup's escrowAfterPayoff; home.js escrowAfterLoan). */
function setupLoanParts(plan, today = null) {
  const L = (k) => (Array.isArray(plan?.[k]) ? plan[k] : []);
  const stopYear = workStopYear(plan, today);
  const running = [], ended = [];
  let afterEscrow = 0;
  if (stopYear !== null && !L("expenses").some((x) => x.category === "debt")) {
    const billed = taxOrInsuranceBilled(plan), rental = rentalLoanIdsOf(plan);
    for (const d of L("debts")) {
      const acct = L("accounts").find((a) => a.id === d.accountId);
      const owed = Math.abs(Number(acct?.balance) || 0), pay = Number(d.minPayment) || 0;
      if (!(owed > 0) || !(pay > 0)) continue;
      const lm = loanMonths(plan, acct, d, today);
      if (runsPastWork(lm.months, stopYear, today)) { running.push({ accountId: d.accountId, pay, toLoan: Math.max(0, pay - lm.escrow), escrow: lm.escrow, months: lm.months }); continue; }
      const stays = rental.has(d.accountId) ? lm.escrow : escrowAfterLoan(plan, acct, d, today, { billed }).monthly;
      afterEscrow += stays;
      // paid off by the end of the year work stops: not in the figure; `ended` lets the engine pay what is left of it in its
      // retired years, on top of the figure (the tax and insurance that go on are in the figure already)
      if (lm.months > 0) ended.push({ accountId: d.accountId, pay, toLoan: Math.max(0, pay - stays), months: lm.months });
    }
  }
  return { running, afterEscrow, ended };
}
/**
 * spendingLoans(plan, carried, { today, retireYear, skip }) -> the engine's `loans` (core/math/retirement.js project): each loan
 * whose payment the retirement spending carries (`carried`: [{ accountId, monthly }], the monthly amount the figure holds for it),
 * as a fixed amount until Debts' payoff (2026-11-07, sr.verdict.loans-end: the figure carried a mortgage paid off in 2037 for
 * life, rising with prices). The part that pays the loan, the amount held less the tax and insurance inside a mortgage's payment,
 * leaves the spending (`inBase`, today's dollars) and comes back as `yearly` (a fixed amount, not raised for prices) in the years
 * up to the payoff, the payoff year for the months paid in it (`lastMonths`); the tax and insurance stay in the spending and rise
 * with prices. A loan that never pays off at its payment runs to the plan's end. `skip`: loans to leave out; `endBy`: Map of
 * accountId -> the year a rental's sale ends its loan sooner (rentalLines `soldBy`). A typed mortgage on the home whose payment is
 * read as all loan because the question was never answered keeps the usual tax and insurance in the spending (`assumed`).
 * -> [{ accountId, name, monthly, inBase, yearly, untilYear?, lastMonths?, ends? ("YYYY-MM"), escrow, assumed?, rental? (the rental's name), sold? }]
 * (buildInputs adds, with `onTop` and inBase 0, a loan Get started's figure leaves out because it ends in the year work stops)
 */
export function spendingLoans(plan, carried, { today = null, skip = new Set(), endBy = null } = {}) {
  const out = [];
  if (!today) return out;
  const billed = taxOrInsuranceBilled(plan), rental = rentalLoanIdsOf(plan);
  for (const c of carried ?? []) {
    if (!c?.accountId || skip.has(c.accountId)) continue;
    const acct = (plan.accounts ?? []).find((a) => a.id === c.accountId), d = (plan.debts ?? []).find((x) => x.accountId === c.accountId);
    if (!acct || !d) continue;
    const lm = loanMonths(plan, acct, d, today);
    if (lm.months === null || lm.months === 0) continue;
    // what goes on after the payoff: the tax and insurance inside the payment, or (a typed mortgage on the home that never said)
    // the usual ones, `assumed` (home.js escrowAfterLoan; fix round 1, 2026-11-11, money review D8). Debts' payoff is not touched.
    const after = rental.has(c.accountId) ? { monthly: lm.escrow, assumed: false } : escrowAfterLoan(plan, acct, d, today, { billed });
    const stays = Math.min(after.monthly, Number(c.monthly) || 0);
    const toLoan = Math.max(0, (Number(c.monthly) || 0) - stays);
    if (!(toLoan > 0.005)) continue;
    const ends = Number.isFinite(lm.months) ? String(addMonths(today, lm.months)).slice(0, 7) : null;
    let bound = ends ? { untilYear: Number(ends.slice(0, 4)), lastMonths: Number(ends.slice(5, 7)), ends } : {};
    // a rental sold before its loan is paid off: the payments stop with the sale (the whole of that year)
    const sold = endBy?.get?.(c.accountId);
    if (Number.isFinite(sold) && (!ends || sold < bound.untilYear)) bound = { untilYear: sold, lastMonths: 12, ...(ends ? { ends } : {}), sold };
    out.push({ accountId: c.accountId, name: acct.name || "Loan", type: acct.type, monthly: toLoan, escrow: stays, ...(after.assumed ? { assumed: true } : {}), ...(after.topped ? { topped: true } : {}), ...(after.taxOnly ? { taxOnly: true } : {}), ...(rental.has(c.accountId) ? { rental: rental.get(c.accountId) } : {}), inBase: toLoan * 12, yearly: toLoan * 12, ...bound });
  }
  return out;
}

/**
 * Who works in a year: one rule for the health line and Healthcare before 65 (review 2026-11-02, it was "under the retirement
 * age", so a partner with no job counted as working and the retired one's Medicare was left to a job nobody has), and since
 * review 2026-11-06 for the household's retirement year, Financial independence and Goal seek too (`workingNow`): the
 * pages had three rules, and Financial independence asked "when can Bo retire" about a partner the health line priced as not
 * working, whose age moves nothing in the plan. Someone works while they are alive and under their retirement age, and either:
 * - said "work" in Get started (`guide.setup.status`: working, even with no pay on Income yet), or
 * - said nothing there and have pay: a salary, bonus or business line on the Income page that is theirs (a line with no owner
 *   is the first adult's; a child's, or another household member's, never counts), or a retirement contribution of theirs on
 *   Contributions (one that names nobody in the plan is the first adult's, as the engine adds it), Financial independence's
 *   rule since recheck 2026-11-05 ("the retired couple's Sam has neither"; "a contribution alone also counts"): one to a plan
 *   at work (a 401(k) account, or any with an employer match) always, any other (an IRA, a Roth, an HSA, a brokerage) only
 *   when nobody else in the plan has pay, which could fund it (a spousal IRA), or
 * - is the first adult with nothing said and no pay: presumed at work until the household retires (with `retireYear`, the
 *   household's, householdRetireYear: `.presumed(person, year)`), as the engine counts those years as working years (no
 *   spending, no withdrawals) and Financial independence asks about them while that year is ahead (recheck 2026-11-05, second
 *   pass: someone between jobs). Fifth pass (2026-11-02): the family with Ana's salary taken out has Bo on Ana's plan 2050-2052
 *   and Bo's Medicare 2053-2054 left to it, the health line $174,161 as with her salary.
 * "retired" or "none" (not working now) in Get started: not working, whatever Income or Contributions hold (the latest word;
 * Financial independence let pay or a contribution win, review 2026-11-06). Rent, dividends, pensions, Social Security and
 * other income never make anyone work, nor does the projection's "<name>'s pay" (fourth pass). A partner with no pay, no
 * contribution and no answer does not work (fifth pass), also in a plan with nothing on Income or Contributions at all
 * (review 2026-11-06: Financial independence went by age alone there, and asked about such a partner, whose age moves nothing
 * in the plan; defect 2 of the fifth pass's verify); their cover is the first adult's plan until the household retires.
 * Without `retireYear` nobody is presumed (the household's own retirement year is worked out from that).
 * workRule(plan, people, { today, retireYear }) -> (person, year) => boolean (people as buildInputs makes them), with
 * `.presumed(person, year)`, `.holds(person, year)` (the rule without the age and end-of-plan tests: Financial independence
 * tests the age by exact age today), `.hasPay(person)` (pay of their own on Income, which the engine can count) and
 * `.status(person)`: "work" (an answer, pay or a contribution), "stopped" ("retired" or "none") or "unknown"
 */
export function workRule(plan, people, { today = null, retireYear = null } = {}) {
  const said = plan?.guide?.setup?.status ?? {};
  const household = plan?.household?.people ?? [];
  // each adult's pay lines and the years each is paid (payYears; review 2026-11-06, seventh pass: it was the lines paid today,
  // so a job ending 2027-06-30 counted to the retirement age and a job starting in 2027 counted as no work)
  const ranges = new Map();
  for (const x of Array.isArray(plan?.income) ? plan.income : []) {
    if (!PAY_TYPES.includes(x.type)) continue;
    const yrs = payYears(x, today);
    if (!yrs) continue;
    // theirs; someone else in the household (a child, an adult with no birth date) never makes another adult work; no owner (or one gone): the first adult
    const owner = people.some((p) => p.id === x.personId) ? x.personId : household.some((q) => q.id && q.id === x.personId) ? null : people[0]?.id;
    if (owner) ranges.set(owner, [...(ranges.get(owner) ?? []), { ...yrs, yearly: perYear(x.amount, x.period) }]);
  }
  const paid = new Set(ranges.keys());
  // paid in a year by one of their pay lines (a line paid today, or one that starts later: a job that starts next year)
  const payIn = (p, year) => (ranges.get(p.id) ?? []).some((r) => year >= r.from && year <= r.until);
  // a retirement contribution still going in, theirs (one that names nobody in the plan is the first adult's, as buildInputs adds
  // it): one to a plan at work (a 401(k) or 403(b) account, or any with an employer match) is that person's work; any other (an
  // IRA, a Roth, an HSA, a brokerage) only when nobody else in the plan has pay, since a husband's or wife's pay can fund it (a
  // spousal IRA: the fourth pass's Lee, salary taken out and IRA saving kept, does not work while Sam does)
  const payOwners = [...paid];
  // (paid this year: a job that starts later funds nothing yet; seventh pass)
  const nowYear = today ? yearOf(today) : null;
  const payNow = payOwners.filter((id) => nowYear === null || ranges.get(id).some((r) => nowYear >= r.from && nowYear <= r.until));
  for (const c of plan?.retirement?.contributions ?? []) {
    if (!(perYear(c.amount, c.period) + (Number(c.employerMatch) || 0) > 0)) continue;
    const owner = people.some((p) => p.id === c.personId) ? c.personId : people[0]?.id;
    if (!owner) continue;
    const atWork = (plan.accounts ?? []).find((x) => x.id === c.accountId)?.type === "401k" || Number(c.employerMatch) > 0;
    if (atWork || !payNow.some((id) => id !== owner)) paid.add(owner);
  }
  const status = (p) => (said[p.id] === "retired" || said[p.id] === "none" ? "stopped" : said[p.id] === "work" || paid.has(p.id) ? "work" : "unknown");
  // at work in a year by what the plan holds: someone with pay lines in the years a line is paid (seventh pass), anyone else by
  // a "work" answer or a contribution (no dates: until their retirement age)
  const own = (p, year) => status(p) !== "stopped" && (ranges.has(p.id) ? payIn(p, year) : status(p) === "work");
  // only the first adult: their retirement year is the household's, so the household is at work until then (with nothing said
  // and no pay; seventh pass: also a year between their pay lines, a job that ends or one that starts later); a partner with no
  // pay and no answer is covered by that plan in those years (no marketplace is priced while anyone works) without working
  const presumed = (p, year) => retireYear !== null && p.id === people[0]?.id && status(p) !== "stopped" && !own(p, year) && year < retireYear && year - p.birthYear <= p.endAge;
  const holds = (p, year) => own(p, year) || presumed(p, year);
  const rule = (p, year) => {
    const age = year - p.birthYear;
    if (age > p.endAge) return false;
    return holds(p, year) && age < p.retireAge;
  };
  rule.presumed = presumed;
  rule.holds = holds;
  rule.status = status;
  rule.hasPay = (p) => payOwners.includes(p.id);
  // pay lines on Income, with the years each is paid ([{ from, until, yearly }]; the page says a gap between them), and the pay
  // of a year (the lines paid that year)
  rule.said = (p) => said[p.id] ?? null;
  rule.payLines = (p) => ranges.get(p.id) ?? [];
  rule.payOf = (p, year) => (ranges.get(p.id) ?? []).filter((r) => year >= r.from && year <= r.until).reduce((s, r) => s + r.yearly, 0);
  return rule;
}

/**
 * The calendar years a pay line on Income is counted in (review 2026-11-06, seventh pass): this year when it is paid today, a
 * later year when it is paid for more than half of it (so a line split by a raise from a later date never counts one year
 * twice, and a job ending on 2027-06-30 counts to 2026), and for good with no end date. A one-off, a line with no amount and a
 * line that has ended are not counted. Without `today` every line is taken as paid now.
 * payYears(line, today) -> { from, until (Infinity: no end) } | null
 */
export function payYears(x, today = null) {
  if (!x || x.period === "once" || !(perYear(x.amount, x.period) > 0)) return null;
  const t = today ? String(today).slice(0, 10) : null;
  if (t && x.endDate && String(x.endDate) < t) return null;
  const days = (y) => (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 366 : 365);
  const dayOf = (iso) => { const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5) + 1; };
  const now = t ? yearOf(t) : null;
  const later = !!(x.startDate && (!t || String(x.startDate) > t) && /^\d{4}-\d{2}-\d{2}/.test(String(x.startDate)));
  let from = now ?? -Infinity;
  if (later) { const s = String(x.startDate), y = yearOf(s); from = days(y) - dayOf(s) + 1 > days(y) / 2 ? y : y + 1; }
  let until = Infinity;
  if (x.endDate && /^\d{4}-\d{2}-\d{2}/.test(String(x.endDate))) {
    const e = String(x.endDate), y = yearOf(e);
    // paid today and ending this year: this year counts (the plan's first year is this one)
    until = !later && y === now ? now : dayOf(e) > days(y) / 2 ? y : y - 1;
  }
  return from > until ? null : { from, until };
}

/**
 * The household's retirement year (fifth pass, 2026-11-02): the first year of spending and withdrawals in the engine. The first
 * adult's own retirement year, as before, while they work or nothing says otherwise (no pay and no Get started answer: presumed
 * to work to their retirement age). When Get started says the first adult is retired or not working now, they no longer hold
 * the household at work: it is the year the last adult who works today stops, or this year when nobody works (it was the
 * first adult's retirement age whatever they said, so Ana "not working now" with Bo stopping at 62 left 2050-2054 with no
 * spending and no income, the marketplace priced on an income of $0, "under the poverty line").
 * Review 2026-11-06 (defect 1 of the fifth pass's verify): never later than the first adult's own year (or this year, when that
 * has passed). A partner who works on after it brings their pay in as income ("<name>'s pay"), as with no answer; it let a
 * part-time partner's job hold the whole household at work: the 68/63 couple with Ana (68, past her 60) saying "retired" and
 * Bo working to 66 for $1,500 a month read 2026-2028 as working years (no spending, nothing drawn, Ana's Social Security
 * dropped) and "Runs out in 2054", where the same plan with no answer read "Runs out in 2041".
 * Review 2026-11-06, seventh pass (follow-up 3 of the sixth pass's verify): a partner who works with pay on Income no longer
 * holds the household at work either: retirement starts this year, and their pay comes in as income ("<name>'s pay") to
 * their own stop, as Financial independence already searched it (stopNow). Rae, 62, "not working now" with 67 on file and Jo
 * part-time ($26,400 to 66) read "on track" with nothing drawn until 2030; with Rae's age set to 62 it read "tight". Only a
 * partner who works by a Get started answer or a contribution alone, whose pay the plan cannot count, still holds it until
 * they stop (never later than the first adult's own year).
 * Review 2026-11-06, the seventh pass's verify (my choice, README "Not working now before 55"): that applies when the first
 * adult said "retired", is past their own retirement age, or said "not working now" at 55 or over (STOP_NOW_FROM_AGE). A parent
 * at home under 55 with a partner on pay is a one-earner family, not a retired one: the partner's work still holds the
 * household at work until the earlier of the first adult's own year and the partner's stop, as before the seventh pass. Starting
 * retirement now for Elena (35, "not working now", Marcus on $90,000) moved the savings to the retired mix for 28 years and drew
 * the tax on Marcus's pay from savings: short in 2062 instead of 2072.
 * householdRetireYear(plan, people, year, works = workRule(...)) -> year
 */
export const STOP_NOW_FROM_AGE = 55;
export function householdRetireYear(plan, people, year, works = null) {
  if (!people.length) return year;
  const first = people[0];
  const own = Math.max(year, first.birthYear + first.retireAge);
  const w = works ?? workRule(plan, people, { today: `${year}-01-01` });
  if (w.status(first) !== "stopped") return own;
  const stop = (p) => Math.min(p.birthYear + p.retireAge, p.birthYear + p.endAge + 1);
  const atHome = w.said?.(first) === "none" && year - first.birthYear < STOP_NOW_FROM_AGE && own > year;
  const holding = people.filter((p) => p !== first && w(p, year) && (atHome || !w.hasPay(p)));
  return holding.length ? Math.max(year, Math.min(own, Math.max(...holding.map(stop)))) : year;
}

/**
 * Who starts the household's retirement (fifth pass; review 2026-11-06): the first adult while they work or nothing says
 * otherwise, and also when the year is their own (it is capped there: householdRetireYear), else the adult who works today and
 * stops in that year, or nobody when nobody works (retirement starts this year).
 * retireStarter(people, year, retireYear, works) -> { id, name, age, first } | { id: null, name: null, age: null, first: false, nobody: true }
 */
export function retireStarter(people, year, retireYear, works) {
  const first = people[0];
  const stop = (p) => Math.min(p.birthYear + p.retireAge, p.birthYear + p.endAge + 1);
  const working = people.filter((p) => p !== first && works(p, year));
  // seventh pass: the first adult has stopped and retirement starts this year while partners with pay work on (their pay is
  // income): the first adult starts it, `stopped`, with those partners and the last year each is paid (`untilYear`)
  const paidOn = works.status(first) === "stopped" && retireYear === year ? working.filter((p) => works.hasPay(p)) : [];
  if (paidOn.length) return { id: first.id, name: first.name, age: year - first.birthYear, first: true, stopped: true, notWorking: works.said?.(first) === "none", working: paidOn.map((p) => ({ id: p.id, name: p.name, stopAge: stop(p) - p.birthYear, untilYear: Math.min(stop(p) - 1, Math.max(...works.payLines(p).map((r) => r.until))) })) };
  const by = works.status(first) !== "stopped" || (working.length && retireYear === Math.max(year, first.birthYear + first.retireAge)) ? first
    : working.find((p) => Math.max(year, stop(p)) === retireYear) ?? working.sort((x, y) => stop(y) - stop(x))[0] ?? null;
  return by ? { id: by.id, name: by.name, age: retireYear - by.birthYear, first: by === first } : { id: null, name: null, age: null, first: false, nobody: true };
}

/**
 * Who still works today, for the questions about an age to stop work (review 2026-11-06: Financial independence and Goal seek's
 * "When ... can retire" lever, on the one work rule above): an adult under their retirement age by exact age today
 * (`underAge`; someone turning that age later this year still works) whom the work rule has at work this year (`holds`).
 * The question is about the first adult while they still work, else the first other adult who does (`lead`), else nobody
 * (everyone has stopped: there is no age to find). When it is about a partner while the first adult has stopped before the
 * age on file, the partner's age is searched with the first adult stopping now (`stopNow`, withStops: Financial independence's
 * rule since recheck 2026-11-05, second pass; Goal seek searches the same plan, so both give one age), the partner's pay coming
 * in as "<name>'s pay"; only when that pay is on Income: a partner who works by a Get started answer or a contribution alone
 * has no pay the plan can count, so their age is searched on the plan as it is, where the household's retirement year moves
 * with their stop (householdRetireYear; review 2026-11-06: with the first adult stopping now it moved only their saving).
 * workingNow(plan, inputs, today) -> { ageNow(p), underAge(p), holds(p), stillWorks(p), status(p), lead (an engine person or null), stopNow: [{ personId, age }], payLines(p) (workRule's) }
 */
export function workingNow(plan, I, today) {
  const birth = Object.fromEntries((plan?.household?.people ?? []).map((p) => [p.id, p.birthDate]));
  const W = workRule(plan, I.people, { today, retireYear: I.retireYear });
  const ageNow = (q) => ageOn(birth[q.id], today) ?? I.startYear - q.birthYear;
  const underAge = (q) => ageNow(q) < q.retireAge;
  const holds = (q) => W.holds(q, I.startYear) && I.startYear - q.birthYear <= q.endAge;
  const stillWorks = (q) => underAge(q) && holds(q);
  const self = I.people[0];
  const working = I.people.filter(stillWorks);
  const lead = working.find((q) => q.id === self.id) ?? working[0] ?? null;
  const stopNow = lead && lead.id !== self.id && W.hasPay(lead) && underAge(self) && !holds(self) ? [{ personId: self.id, age: ageNow(self) }] : [];
  return { ageNow, underAge, holds, stillWorks, status: W.status, lead, stopNow, payLines: W.payLines };
}

/** withStops(plan, stopNow) -> the plan with each of those adults' retirement age set to the age given (their age today); the
 * plan itself when there are none (workingNow's and Financial independence's stopNow). */
export function withStops(plan, stopNow = []) {
  if (!stopNow?.length) return plan;
  const p2 = JSON.parse(JSON.stringify(plan));
  for (const s of stopNow) { const q = p2.household?.people?.find((x) => x.id === s.personId); if (q) q.retirementAge = s.age; }
  return p2;
}

/**
 * Who needs marketplace cover in a year, before 65 (fourth pass, 2026-11-02: the Healthcare page and the health line price the
 * same years): someone under 65 and alive in the plan who does not work (workRule, the household's presumption included) and
 * has stopped: Get started says retired or not working now (from today), or they are past their own retirement age, or the
 * household has retired (`retireYear`, the projection's). Someone who works is on a job's plan until their retirement year,
 * so with no Income lines and Get started saying both work there are no marketplace years before the household retires.
 * Whether a working partner's job covers them that year is the caller's (Healthcare's `onWorkPlan`), and so is the rule that
 * no year before the household's retirement is priced (the engine's working years). Fifth pass (2026-11-02): never after the
 * end of their plan (their `endAge`; Lee with a plan to 60 was priced cover at 63 and 64), and an adult with no pay and no
 * answer is presumed at work, so on a job's plan, until the household retires.
 * coverRule(plan, people, { today, retireYear }) -> (person, year) => boolean
 */
export function coverRule(plan, people, { today = null, retireYear = null } = {}) {
  const said = plan?.guide?.setup?.status ?? {};
  const works = workRule(plan, people, { today, retireYear });
  return (p, year) => {
    const age = year - p.birthYear;
    if (age >= 65 || age > p.endAge || works(p, year)) return false;
    return said[p.id] === "retired" || said[p.id] === "none" || age >= p.retireAge || (retireYear !== null && year >= retireYear);
  };
}

/**
 * The health lines among the bills carried into retirement, and whose Medicare they already pay (2026-11-02): `cover` lines
 * come out of the carried figure (the health line pays cover from retirement on); Medicare and mixed lines stay. A Medicare
 * line pays the Medicare of the adults 65 or over this year (a line for anyone else, a parent say, leaves the household's own
 * Medicare in, and it is never a younger adult's, who is not on Medicare yet); a mixed line pays it only for those 65 or over
 * who have also stopped work (a worker's cover comes through the job; `works`, workRule). With everyone 65 or over and
 * retired this year (review 2026-11-02), a cover line is their cover alongside Medicare (a supplement, an Advantage plan or a
 * retiree plan): it stays, and pays their Medicare as a mixed line does (`era`).
 * -> { cover: [{ name, monthly }], line (a Medicare line's name), mixed (a mixed line's name), paidBy: { line, ids, names, era } | null }
 */
function carriedHealth(active, people, year, works) {
  const covers = active.filter((x) => healthLine(x) === "cover");
  const on = people.filter((p) => year - p.birthYear >= 65);
  const era = covers.length && people.length && on.length === people.length && people.every((p) => !works(p, year)) ? covers[0] : null;
  const cover = era ? [] : covers.map((x) => ({ name: x.name, monthly: x.monthly }));
  const med = active.find((x) => healthLine(x) === "medicare") ?? null, mixed = active.find((x) => healthLine(x) === "mixed") ?? null;
  const line = med ?? mixed ?? era;
  const by = med ? on : line ? on.filter((p) => !works(p, year)) : [];
  return { cover, line: med?.name ?? null, mixed: mixed?.name ?? null, paidBy: by.length && line ? { line: line.name, ids: by.map((p) => p.id), names: by.map((p) => p.name), era: !med && !mixed && !!era } : null };
}

/**
 * The health lines among the bills the plan carries into retirement (carriedHealth), when it carries them: spending taken from
 * Expenses (no figure typed), or Get started's own figure built from them (`retireAuto`); null otherwise (a typed figure is
 * taken as it is). One rule for buildInputs and the Medicare page (verify 2026-11-06, seventh pass: that page asked about a
 * husband's or wife's Medicare that a line on Expenses already pays, and its tick said "left out" while the line stayed in).
 * expensesCarried(plan, people, today, works, ex?) -> { cover, line, mixed, paidBy } | null
 */
export function expensesCarried(plan, people, today, works, ex = undefined) {
  const rt = plan.retirement ?? {};
  const e = ex !== undefined ? ex : (plan.expenses ?? []).length ? computeExpenses(plan, { today }) : null;
  const typed = Number(rt.spendingMonthly) > 0;
  const fromSetup = typed && plan.guide?.setup?.retireAuto === true && !!e;
  const year = today ? Number(String(today).slice(0, 4)) : new Date().getFullYear();
  // our figure from 50 (overview/setup:retireSpend, spec 7.F) leaves Insurance and health out (health after work is this
  // page's own line), so that row pays nobody's Medicare: it is not among the lines carried (C3 review D2). Only a figure
  // the guesses' ledger keeps; the oldest adult's age is the setup's own test (50 or over today).
  const ages = (plan.household?.people ?? []).filter((p) => p?.role !== "dependent" && p?.birthDate && today).map((p) => ageOn(p.birthDate, today));
  const from50 = fromSetup && !!plan.guesses?.["retirement.spendingMonthly"] && isGuess(plan, "retirement.spendingMonthly") && ages.length > 0 && Math.max(...ages) >= 50;
  const active = from50 ? e.active.filter((x) => x.id !== "setup-x-insurance") : e?.active;
  // a figure typed over today's bills (`spendingFrom: "expenses"`, saveSpendingFigure; left2 fix round 1, B-3, 2026-11-12) was
  // those bills: their health lines are carried as when the page read them, so an "Insurance and health" line still pays the
  // Medicare it paid and a premium still gives way to the health line (retyping the Expenses total added Medicare on top)
  const overBills = typed && !fromSetup && rt.spendingFrom === "expenses" && plan.guide?.setup?.retireHeld !== true && e?.monthly > 0;
  return e && (fromSetup || overBills || (!typed && e.monthly > 0)) ? carriedHealth(active, people, year, works) : null;
}

/**
 * The plan's health line (2026-11-02): what cover costs, in today's dollars, as engine events marked `spending` (guaranteed
 * income pays them first), one a year, "Health cover". One rule for every person and year, whoever is listed first: while
 * anyone in the household still works (`works`, workRule: pay or a "work" answer, and under their retirement age), a plan
 * through that job covers the household (Healthcare before 65's own `onWorkPlan` rule, the same workRule), so no marketplace
 * and no Medicare is priced that year (`onJob` lists the Medicare years left to it, for those whose Medicare no line on
 * Expenses already pays: one reason a year). Any other year adds
 * - the marketplace: every year of retirement/healthcare (`years[].cost`, after any credit), the same years that page prices
 *   (fourth pass, 2026-11-02: it was only from the household's retirement year, so a year that page priced for someone Get
 *   started says is retired or not working, or past their own retirement age, was left out here; coverRule), and
 * - Medicare (retirement/medicare `years[].totalYearly`: Part B, the drug plan, any supplement and the income surcharge, the
 *   same for each person on it) for everyone 65 or over, less anyone whose Medicare a line on Expenses already pays
 *   (`paidIds`): totalYearly x those left / enrolled; in any year nobody works, before the household's retirement year too.
 * `workPremium` (a month): a premium taken out of the carried spending is put back in each year from the household's
 * retirement on while someone still works (the plan at work goes on, and so does what it costs; `jobPlan`).
 * Both pages share one run of the plan's income (planIncome, worked once here), which is the plan without this line: a
 * one-pass approximation (the premiums' own withdrawals do not raise the income they are priced on).
 * -> { events, total, bridge, medicare, onJob, jobPlan }
 */
function healthCover(plan, { today, retireYear, endYear, people, works, paidIds = [], workPremium = 0, nowYear = null }) {
  // health costs that rise faster than prices (Assumptions, gap design #10): the two pages grow their own years; the premium
  // put back while someone still works grows here. 0 unless the household chose it, and then nothing below changes
  const growth = healthGrowthOf(plan);
  const jobCoversSpouse = plan.retirement?.medicare?.jobCoversSpouse === true;
  const pi = planIncome(plan, { today });
  const hc = computeHealthcare(plan, { today, planIncome: pi });
  const md = computeMedicare(plan, { today, planIncome: pi });
  const age = (p, y) => y - p.birthYear;
  const workers = (y) => people.filter((p) => works(p, y));
  const paid = new Set(paidIds);
  const byYear = new Map();
  const add = (y, amt) => byYear.set(y, (byYear.get(y) ?? 0) + amt);
  // 1. the marketplace (healthcare's years: nobody works, someone who has stopped is under 65; the years that page prices)
  const bYears = hc.ready ? hc.years.filter((y) => y.year <= endYear && y.cost > 0) : [];
  for (const y of bYears) add(y.year, y.cost);
  // 2. Medicare, for those 65 or over whose Medicare no line on Expenses already pays: not for someone who still works (their
  // job's plan), and for a husband or wife who has stopped while the other still works only when the plan says that job's plan
  // covers them (`jobCoversSpouse`, retirement.medicare; review 2026-11-06, seventh pass: it was taken for granted, so a
  // part-time job "covered" a spouse of 68 and their Medicare was left out)
  const mYears = [], jobYears = [], spouseYears = [];
  for (const y of md.ready ? md.years : []) {
    if (y.year > endYear || !(y.totalYearly > 0)) continue;
    const on = people.filter((p) => age(p, y.year) >= 65 && age(p, y.year) <= p.endAge);
    // those whose Medicare no line on Expenses already pays: a year left to a job's plan names only them (one reason a year)
    const left = on.filter((p) => !paid.has(p.id));
    const each = y.totalYearly / Math.max(1, y.enrolled), eachSurcharge = y.surchargeYearly / Math.max(1, y.enrolled);
    const w = workers(y.year);
    // left to a job's plan: someone who still works, on their own job's plan (seventh pass: named as their own worker, it named
    // the first worker listed), and with the tick a husband or wife who has stopped, on the first worker's
    const own = left.filter((p) => w.includes(p));
    const byTick = w.length && jobCoversSpouse ? left.filter((p) => !w.includes(p)) : [];
    const priced = left.filter((p) => !own.includes(p) && !byTick.includes(p));
    const toJob = (worker, ps) => { if (!ps.length) return; const e = jobYears.find((j) => j.year === y.year && j.worker === worker.name); if (e) { for (const q of ps) if (!e.names.includes(q.name)) e.names.push(q.name); e.amount += each * ps.length; } else jobYears.push({ year: y.year, names: ps.map((q) => q.name), worker: worker.name, presumed: !!works.presumed?.(worker, y.year), amount: each * ps.length }); };
    for (const q of own) toJob(q, [q]);
    if (byTick.length) toJob(w[0], byTick);
    if (w.length && priced.length) spouseYears.push({ year: y.year, names: priced.map((q) => q.name), worker: w[0].name, presumed: !!works.presumed?.(w[0], y.year), amount: each * priced.length });
    if (!priced.length) continue;
    mYears.push({ year: y.year, enrolled: priced.length, names: priced.map((p) => p.name), totalYearly: each * priced.length, surchargeYearly: eachSurcharge * priced.length });
    add(y.year, each * priced.length);
  }
  // 3. a premium taken out of the carried spending, back in the retirement years while someone still works
  const premiumYears = [];
  let premiumTotal = 0;
  if (workPremium > 0) for (let y = retireYear; y <= endYear; y++) if (workers(y).length) { const amt = workPremium * 12 * healthFactor(growth, y, nowYear ?? y); premiumYears.push(y); premiumTotal += amt; add(y, amt); }
  const events = [...byYear].sort((a, b) => a[0] - b[0]).map(([year, amount]) => ({ year, amount, label: "Health insurance", kind: "health", spending: true }));
  const sum = (arr, k) => arr.reduce((t, y) => t + y[k], 0);
  const over = bYears.filter((y) => y.overCliff > 0);
  // underLine: the years the plan's income is under the poverty line (no credit; Medicaid may cover people with that income)
  const bridge = bYears.length ? {
    fromYear: bYears[0].year, untilYear: bYears.at(-1).year, years: bYears.length, total: sum(bYears, "cost"), credit: sum(bYears, "credit"), creditYears: bYears.filter((y) => y.credit > 0.5).length, underLine: bYears.filter((y) => y.underLine).map((y) => y.year),
    monthlyFirst: bYears[0].cost / 12, monthlyLow: Math.min(...bYears.map((y) => y.cost)) / 12, monthlyHigh: Math.max(...bYears.map((y) => y.cost)) / 12,
    cliff: over.length ? { income: over[0].cliff, year: over[0].year, lost: over[0].lostCredit, lostTotal: sum(over, "lostCredit"), years: over.length, yearsList: over.map((y) => y.year), overBy: Math.min(...over.map((y) => y.overCliff)) } : null,
    parts: bridgeParts(bYears).map((p) => (hc.separate ? { ...p, separate: true } : p)),
    separate: !!hc.separate,
  } : null;
  const most = mYears.length ? Math.max(...mYears.map((y) => y.enrolled)) : 0;
  const all = mYears.find((y) => y.enrolled === most);
  // the first year each person's Medicare is added; the months it costs once the most are on it (the surcharge moves it),
  // and before that for whoever is on it first ("about $240 a month for Bo from 2053, then about $480 for the two of you
  // from 2055"); the years after a death at the plan's end are left out of the words
  const joins = [];
  for (const y of mYears) for (const name of y.names) if (!joins.some((j) => j.name === name)) joins.push({ name, year: y.year });
  const full = mYears.filter((y) => y.enrolled === most), early = mYears.filter((y) => y.year < all?.year);
  const lowHigh = (ys) => ({ monthlyLow: Math.min(...ys.map((y) => y.totalYearly)) / 12, monthlyHigh: Math.max(...ys.map((y) => y.totalYearly)) / 12 });
  const medicare = mYears.length ? {
    fromYear: mYears[0].year, untilYear: mYears.at(-1).year, monthlyFirst: mYears[0].totalYearly / 12, monthlyAll: all.totalYearly / 12, allFromYear: all.year, enrolled: most, people: people.length, joins,
    ...lowHigh(full), allNames: all.names,
    early: early.length ? { fromYear: early[0].year, untilYear: early.at(-1).year, names: [...new Set(early.flatMap((y) => y.names))], ...lowHigh(early) } : null,
    total: sum(mYears, "totalYearly"), surcharge: sum(mYears, "surchargeYearly"), surchargeYears: mYears.filter((y) => y.surchargeYearly > 0.5).length,
    // what each person's Medicare holds beyond Part B and the drug plan (seventh pass): the supplement, the household's own figure
    // or the national average for Medigap Plan G (medicare/data: MEDIGAP_G)
    supplementMonthly: md.supplement, supplementDefault: !!md.supplementDefault,
  } : null;
  // in runs of the same worker (verify 2026-11-06, sixth pass: Ana working to 2030 and Bo to 2032 read "In 2028 to 2032 Bo is
  // 65 or over while Ana still works", one worker named for every year, also those after Ana stopped)
  // (seventh pass: a year can hold two workers, each with their own run; and a run is the same people, so a year is never said
  // for someone who is not 65 yet)
  const runs = (ys) => {
    const parts = [];
    for (const y of ys) {
      const last = parts.find((q) => q.worker === y.worker && q.untilYear === y.year - 1 && q.names.join("|") === y.names.join("|"));
      if (last) { last.untilYear = y.year; last.years++; }
      else parts.push({ fromYear: y.year, untilYear: y.year, years: 1, names: [...y.names], worker: y.worker, presumedUntil: y.presumed ? retireYear : null });
    }
    return parts.sort((a, b) => a.fromYear - b.fromYear);
  };
  const jobParts = runs(jobYears);
  // the plan's tick (jobCoversSpouse) is said with the years it leaves a husband's or wife's Medicare to the job (`byTick`)
  const onJob = jobYears.length ? { fromYear: jobYears[0].year, untilYear: jobYears.at(-1).year, years: new Set(jobYears.map((y) => y.year)).size, names: [...new Set(jobYears.flatMap((y) => y.names))], worker: jobYears[0].worker, presumedUntil: jobYears[0].presumed ? retireYear : null, total: sum(jobYears, "amount"), parts: jobParts.map((p) => ({ ...p, byTick: jobCoversSpouse && p.names.some((n) => n !== p.worker) })) } : null;
  // a husband's or wife's Medicare counted while the other still works (no tick): said, with how to leave it out (seventh pass)
  const spouseOnJob = spouseYears.length ? { fromYear: spouseYears[0].year, untilYear: spouseYears.at(-1).year, years: spouseYears.length, names: [...new Set(spouseYears.flatMap((y) => y.names))], total: sum(spouseYears, "amount"), parts: runs(spouseYears) } : null;
  const jobPlan = premiumYears.length ? { fromYear: premiumYears[0], untilYear: premiumYears.at(-1), years: premiumYears.length, monthly: workPremium, total: growth > 0 ? premiumTotal : workPremium * 12 * premiumYears.length, worker: workers(premiumYears[0])[0].name } : null;
  // said with the line when chosen (healthSummary's last sentence): only then, so a plan without it reads exactly as before
  if (growth > 0) { if (bridge) bridge.growth = growth; if (medicare) medicare.growth = growth; }
  return { events, total: events.reduce((t, e) => t + e.amount, 0), bridge, medicare, onJob, spouseOnJob, jobPlan, jobCoversSpouse };
}

/**
 * A spouse's top-up line's name (round 7): "Ana's spouse's benefit" as before for a typed name; "your benefit as a spouse" for
 * the first adult Get started left unnamed ("Me"), and "your spouse's benefit as a spouse" for "My spouse" (never "Me's
 * spouse's benefit", nor "your spouse's benefit" for your own top-up).
 */
export const spousalName = (name) => (nameIn(name) === String(name) ? `${name}'s spouse's benefit` : `${nameOf(name)} benefit as a spouse`);

/**
 * Why a plan has no retirement year (to tax, or at all), in plain words, and what to check on the People page (Review 2026-11-06: 17 qa
 * households, a plan that ends before retirement or a person already past the plan's end age, left the Tax report on
 * "Putting the tax report together..." and Tax, year by year on "This page failed to render"; round 7: with everyone past the
 * end age buildInputs returns no inputs with this as `noYears`, and fourteen pages that failed now wait and say it). `people`: buildInputs'
 * [{ name, birthYear, retireAge, endAge }]; `year`: this year. -> { why, check }:
 *   everyone already past the end age: "Maya is 126, past the age the plan runs to (95)", check "the birth date";
 *   everyone's plan ending at or before their retirement: "the plan runs to 60, and Maya retires at 70", check the ages;
 *   else "the plan has no years after work stops".
 */
export function noYearsWhy(people = [], year = null) {
  const ps = (people ?? []).filter((p) => p && Number.isFinite(p.birthYear));
  // "you" for the unnamed first adult, with the verb to match ("you are 126", "you retire at 70"; round 7)
  const named = (xs) => namesIn(xs.map((p) => p.name));
  const verb = (xs, one, many) => (xs.length === 1 && !isYou(xs[0].name) ? one : many);
  const ages = 'the retirement age and "Plan to age"';
  if (ps.length && Number.isFinite(year) && ps.every((p) => year - p.birthYear >= p.endAge)) {
    return ps.length === 1 ? { why: `${named(ps)} ${verb(ps, "is", "are")} ${year - ps[0].birthYear}, past the age the plan runs to (${ps[0].endAge})`, check: "the birth date" }
      : { why: `${named(ps)} are ${ps.length === 2 ? "both" : "all"} past the age the plan runs to`, check: "the birth dates" };
  }
  if (ps.length && ps.every((p) => p.endAge <= p.retireAge)) {
    const ends = [...new Set(ps.map((p) => p.endAge))], retires = [...new Set(ps.map((p) => p.retireAge))];
    return { why: ends.length === 1 && retires.length === 1 ? `the plan runs to ${ends[0]}, and ${named(ps)} ${verb(ps, "retires", "retire")} at ${retires[0]}` : `the plan ends before ${named(ps)} ${verb(ps, "retires", "retire")}`, check: ages };
  }
  return { why: "the plan has no years after work stops", check: ages };
}

/**
 * buildInputs(plan, { today, health = true }) -> { inputs, notes: [text], people, spendingSource, spendingYearly, setupMonthly, figureMonthly, health } or { inputs: null, missing: [text], setupMonthly, figureMonthly, noYears: { why, check } | null (everyone past the plan's end age: noYearsWhy) }
 * health: false leaves the health line out (healthcare and medicare price it from that run); `retirement.healthIncluded`
 * ("my spending figure already includes health cover") leaves it out too (`health.included`). Spending carried from today's
 * bills (today's expenses, or Get started's own starting figure, `guide.setup.retireAuto`: today's bills less childcare and
 * loans): lines that pay only for cover before Medicare (healthLine "cover": a work plan's premium, the marketplace, COBRA)
 * come out of the carried figure, since the health line pays for cover from retirement on (and puts the premium back while
 * someone still works); Medicare and mixed lines stay, and the Medicare they pay (`carriedHealth`) is not added again. A
 * figure typed on this page is taken as it is: the health line goes on top unless healthIncluded. Get started's own figure is
 * worked out live from today's bills while it is still the screen's (`setupMonthly`, setupFigure: setup's `retireDefault`; review
 * 2026-11-02: the saved figure kept the bills of the day it was saved, so a premium added or changed on Expenses later was
 * taken out of a figure that never had it); the figure saved in `retirement.spendingMonthly` is used only when that is 0.
 */
export function buildInputs(plan, params = {}) {
  const today = params.today ?? null;
  const year = today ? Number(String(today).slice(0, 4)) : new Date().getFullYear();
  const a = plan.assumptions ?? {}, rt = plan.retirement ?? {};
  const adults = (plan.household?.people ?? []).filter((p) => p.role !== "dependent" && p.birthDate);
  const missing = [];
  if (!adults.length) missing.push("a person with a birth date on the People page");
  const self = adults.find((p) => p.role === "self") ?? adults[0];
  const people = self ? [self, ...adults.filter((p) => p !== self)].map((p) => ({ id: p.id, name: p.name, birthYear: Number(String(p.birthDate).slice(0, 4)), retireAge: Number(p.retirementAge ?? a.retirementAge ?? 65), endAge: Number(p.lifeExpectancy ?? a.planEndAge ?? 95) })) : [];
  const balances = { cash: 0, taxable: 0, deferred: 0, free: 0 };
  for (const acct of plan.accounts ?? []) { const b = BUCKET_OF[acct.type]; if (b) balances[b] += countedBalance(acct); }
  const notes = [];
  if (!(plan.accounts ?? []).length) missing.push("your accounts on the Net worth page");
  const ex = (plan.expenses ?? []).length ? computeExpenses(plan, { today }) : null;
  const withHealth = params.health !== false && rt.healthIncluded !== true;
  const typed = Number(rt.spendingMonthly) > 0;
  // spending carried from today's bills: the Expenses page's, or Get started's own starting figure (built from them, less
  // childcare and loans, while `retireAuto`, and worked out from them now): cover paid today before Medicare gives way to the
  // health line; Medicare lines stay
  const fromSetup = typed && plan.guide?.setup?.retireAuto === true && !!ex;
  // a figure our guesses keep (core/estimate's ledger: overview/setup:retireSpend, which settle works out again whenever
  // what it reads changes, so it already follows the bills) is used as saved: from 50 it is not today's bills (spec 7.F)
  const ledgered = fromSetup && !!plan.guesses?.["retirement.spendingMonthly"] && isGuess(plan, "retirement.spendingMonthly");
  const live = fromSetup && !ledgered ? setupFigure(plan, today) : 0;
  const setupMonthly = fromSetup ? (live > 0 ? live : Number(rt.spendingMonthly)) : null;
  const baseMonthly = typed ? setupMonthly ?? Number(rt.spendingMonthly) : ex?.monthly ?? 0;
  let spendingSource;
  if (typed) spendingSource = "typed";
  else if (ex && ex.monthly > 0) {
    spendingSource = "expenses";
    notes.push("The plan assumes you will spend in retirement what you spend today; set your own figure on this page if it will differ.");
  }
  else { spendingSource = "none"; missing.push("what you will spend in retirement (a figure here, or your expenses on the Expenses page)"); }
  // who works when (pay or a "work" answer, and under their retirement age; the health line's and Healthcare before 65's one
  // rule), the household's retirement year (fifth pass: the first adult's, unless Get started says they do not work; then the
  // last working adult's stop year, or this year), and with it who is presumed at work until then (no pay and no answer); then
  // the health lines among the carried bills and what comes out of the figure
  const retireYear = householdRetireYear(plan, people, year, workRule(plan, people, { today }));
  const works = workRule(plan, people, { today, retireYear });
  const carried = params.health !== false ? expensesCarried(plan, people, today, works, ex) : null;
  const coverLines = withHealth && carried ? carried.cover : [];
  // a figure typed over today's bills (`spendingFrom: "expenses"`) stands for those bills scaled to it (left2 fix round 1, B-1 and
  // B-3, 2026-11-12): what the bills hold for health cover and for each loan is held in the same share of the typed figure, so
  // spending less is never read as "the loans and nothing else" (typing $1,138 under $1,139 of loan payments spent every loan for
  // life, $365,000 less at the end), and typing the bills' own total is the bills
  const overBills = typed && !fromSetup && rt.spendingFrom === "expenses" && plan.guide?.setup?.retireHeld !== true && ex?.monthly > 0;
  const billShare = overBills ? Math.min(1, baseMonthly / ex.monthly) : 1;
  const removedMonthly = Math.min(baseMonthly, coverLines.reduce((t, x) => t + x.monthly, 0) * billShare);
  // the figure Retirement settings' box shows (fourth pass, 2026-11-02): what the plan counts a month before health cover, to the
  // cent: a typed figure as it is, or Get started's own less the cover lines that give way to the health line (it showed Get
  // started's figure with a premium still in it, so typing a lower one raised spending); null with no figure (today's expenses)
  // (a figure typed over today's bills shows as typed: it was typed over the bills' total, cover in it)
  const figureMonthly = typed ? Math.round((baseMonthly - (overBills ? 0 : removedMonthly)) * 100) / 100 : null;
  // no year left to plan (round 7, 2026-11-06): everyone already past the age the plan runs to (a birth year typed 1926 for
  // 1962) left the run with no rows, and fourteen pages that read its last row failed ("This page failed to render"): Will the
  // money last?, the Timeline, the reports, Chance the money lasts and more. Now nothing runs and the page says what to check.
  const noYears = people.length && Math.max(...people.map((p) => p.birthYear + p.endAge)) < year ? noYearsWhy(people, year) : null;
  if (noYears) missing.push(`${noYears.why.charAt(0).toUpperCase()}${noYears.why.slice(1)}: check ${noYears.check} on the People page`);
  if (missing.length) return { inputs: null, missing, people, notes, setupMonthly, figureMonthly, noYears };
  const personIndex = (id) => Math.max(0, people.findIndex((p) => p.id === id));
  // a contribution to a plan at work (a 401(k) or 403(b) account, or one with an employer match: workRule's test) stops with its
  // owner's last pay line on Income when every one of them has an end date (verify 2026-11-06, seventh pass: the pay stopped
  // at the line's end date, the job's 401(k) saving and match went on to the retirement age)
  // L9 (2026-11-13, spec part C, D-C2): the employer's match on a Roth 401(k) row (a `roth` account with a match) is
  // pay-the-tax-later money, as the tax law has it unless the person's plan pays it as Roth and they chose that
  // (`matchRoth: true`; IRC 402A as amended by SECURE 2.0 section 604; IRS Notice 2024-2 Q&A L-1 to L-3): the row's own money
  // goes into the Roth bucket and the match into the pre-tax one, where it has required withdrawals like any pre-tax 401(k)
  // money. It went Roth with the row, so it grew tax-free. README "The match on a Roth 401(k) row". The person's choice is for the
  // match itself, whatever their own money is (402A(c)(1): "the employee designates"; critic-law 5, 2026-11-13): `matchRoth` on a
  // pre-tax 401(k) row puts its match in the Roth bucket, the row's own money staying pre-tax
  const sw = { ...SWITCHES, ...(params.switches ?? {}) };   // the owner's switches (SWITCHES), off unless a run turns one on
  const ownPartOf = new Map();   // each row's own money (not the match), for a partner whose pay pays it (below)
  const contributions = (rt.contributions ?? []).flatMap((c) => {
    const acct = (plan.accounts ?? []).find((x) => x.id === c.accountId);
    const bucket = BUCKET_OF[acct?.type] ?? "taxable";
    const owner = people[personIndex(c.personId)];
    const atWork = acct?.type === "401k" || Number(c.employerMatch) > 0;
    const lines = owner && atWork ? works.payLines(owner) : [];
    const lastPay = lines.length ? Math.max(...lines.map((r) => r.until)) : Infinity;
    const match = Number(c.employerMatch) || 0;
    // a plan at work (a `401k` or `roth` account) whose match goes in the other way from the row's own money
    if (match > 0 && (acct?.type === "roth" || acct?.type === "401k") && (acct.type === "roth") !== (c.matchRoth === true)) {
      const part = { personIndex: personIndex(c.personId), name: acct?.name ?? "contribution", ...(Number.isFinite(lastPay) ? { untilYear: lastPay } : {}) };
      const own = { bucket, yearly: perYear(c.amount, c.period), ...part };
      ownPartOf.set(own, own.yearly);
      return [own, { bucket: c.matchRoth === true ? "free" : "deferred", yearly: match, ...part, match: true }];
    }
    const row = { bucket, yearly: perYear(c.amount, c.period) + match, personIndex: personIndex(c.personId), name: acct?.name ?? "contribution", ...(bucket === "deferred" && !RMD_ACCOUNT_TYPES.includes(acct?.type) ? { rmdExempt: true } : {}), ...(Number.isFinite(lastPay) ? { untilYear: lastPay } : {}) };
    ownPartOf.set(row, perYear(c.amount, c.period));
    return [row];
  }).filter((c) => c.yearly > 0);
  const incomes = [];
  // what today's month holds (Next best action's money left over each month is built from the Income page's lines paid today):
  // a pension or Social Security that starts later, or that is on the Pensions or Social Security page only, is not in it, so the
  // run counts it as new money once it is paid before the household retires (`notInMonth`; core/math/retirement.js; critic-law 2,
  // 2026-11-13). A Pensions-page entry the Income page also holds today (the same person, and the same name or the same monthly
  // amount within a dollar: incomePensions' rule) and Social Security for someone with a Social Security line on Income paid today
  // are in the month already
  const todayIso = String(today ?? `${year}-01-01`);
  const paidToday = (x) => x.period !== "once" && (!x.startDate || String(x.startDate) <= todayIso) && (!x.endDate || String(x.endDate) >= todayIso) && perYear(x.amount, x.period) > 0;
  const ownerOf = (x) => people.find((p) => p.id === x.personId)?.id ?? people[0]?.id;
  const socialToday = (id) => (plan.income ?? []).some((x) => x.type === "social" && ownerOf(x) === id && paidToday(x));
  const pensionToday = (pn) => (plan.income ?? []).some((x) => x.type === "pension" && ownerOf(x) === (people.find((p) => p.id === pn.personId)?.id ?? people[0]?.id) && paidToday(x)
    && (String(x.name ?? "").trim().toLowerCase() === String(pn.name ?? "").trim().toLowerCase() || Math.abs(perYear(x.amount, x.period) - Number(pn.monthly) * 12) < 12));
  const notInMonth = sw.newIncomeSaved ? { notInMonth: true } : {};
  const ss = computeSocialSecurity(plan, { today });
  // someone already getting it before the claim age on file (disability or survivor benefits) gets it from now (fromAge)
  for (const p of ss.people) if (p.yearly > 0) incomes.push({ name: `${nameOf(p.name)} Social Security`, yearly: p.yearly, personIndex: personIndex(p.id), startAge: p.fromAge, cola: true, taxable: true, kind: "social", ...(socialToday(p.id) ? {} : notInMonth) });
  // a spouse's top-up on the partner's record, as the Social Security page counts it (couple.spousalCounted): from the
  // later of the two people's own start years, never before the partner has claimed (recheck 2026-11-05: never counted).
  // After each person's own line, so the stress tests' "first Social Security line of a person" stays their own
  for (const p of ss.people) { const t = ss.couple?.spousalCounted?.[p.id] ?? 0; if (t > 0) incomes.push({ name: spousalName(p.name), yearly: t * 12, personIndex: personIndex(p.id), startAge: ss.couple.spousalFromAge[p.id], cola: true, taxable: true, kind: "social", ...(socialToday(p.id) ? {} : notInMonth) }); }
  for (const pn of rt.pensions ?? []) if (Number(pn.monthly) > 0) incomes.push({ name: pn.name || "Pension", yearly: Number(pn.monthly) * 12, personIndex: personIndex(pn.personId), startAge: Number(pn.startAge) || 65, endAge: pn.endAge ? Number(pn.endAge) : undefined, cola: pn.cola !== false, taxable: true, type: "pension", ...(pensionToday(pn) ? {} : notInMonth) });
  for (const { startsOn, ...pn } of incomePensions(plan, people, rt.pensions ?? [], today ?? `${year}-01-01`)) incomes.push({ ...pn, personIndex: personIndex(pn.personId), ...(startsOn ? notInMonth : {}) });
  for (const sx of incomeSocial(plan, people, ss.people, today ?? `${year}-01-01`)) incomes.push({ ...sx, personIndex: personIndex(sx.personId), ...(sx.startsOn ? notInMonth : {}) });
  // a partner who keeps working after the household retires brings their pay in as income (pay only: salary, bonus, business),
  // in the years each pay line is paid (payYears; review 2026-11-06, seventh pass: it was the lines paid today, to the
  // retirement age, so a job ending 2027-06-30 was counted to 66 and one starting in 2027 not at all); lines paid in the same
  // years are one income, as before
  for (let i = 1; i < people.length; i++) {
    const p = people[i];
    // type "pay" (recheck 2026-11-05; the fifth pass called it kind "pay"): the pages tell it from rent and the like by type,
    // never by its name; a partner Get started says is retired or not working brings none in, whatever Income still holds (workRule)
    if (works.status(p) === "stopped" || !(p.birthYear + p.retireAge > retireYear)) continue;
    const groups = new Map();
    for (const x of plan.income ?? []) {
      if (x.personId !== p.id || !PAY_TYPES.includes(x.type)) continue;
      const r = payYears(x, today ?? `${year}-01-01`);
      if (!r) continue;
      const from = Math.max(year, r.from), until = Math.min(p.birthYear + p.retireAge - 1, r.until);
      if (until < from) continue;
      const key = `${from}-${until}`, amt = perYear(x.amount, x.period);
      groups.set(key, { from, until, yearly: (groups.get(key)?.yearly ?? 0) + amt, business: (groups.get(key)?.business ?? 0) + (x.type === "business" ? amt : 0) });
    }
    // pay that runs into the household's retired years pays its owner's own saving (their contribution rows, not the match:
    // `own`) and, in brackets mode, Social Security and Medicare tax: 7.65% of a job's pay (6.2% + 1.45%), 15.3% of 92.35% of a
    // business's (self-employment tax); critic-law 4, 2026-11-13: the saving went into savings while the whole pay was also
    // spent, and the pay was taxed whole, its pre-tax saving included, with no payroll tax (README "A partner at work after the
    // household retires")
    let paysSaving = false;
    for (const g of [...groups.values()].sort((a, b) => a.from - b.from || a.until - b.until)) {
      if (!(g.yearly > 0)) continue;
      const late = sw.partnerPayNet && g.until >= retireYear;
      if (late) paysSaving = true;
      incomes.push({ name: `${nameOf(p.name)} pay`, yearly: g.yearly, personIndex: i, startAge: g.from - p.birthYear, endAge: g.until - p.birthYear, cola: true, taxable: true, type: "pay",
        ...(late ? { ownSaving: true, payrollRate: ((g.yearly - g.business) * PAYROLL.wages + g.business * PAYROLL.business) / g.yearly } : {}) });
    }
    if (paysSaving) for (const c of contributions) if (c.personIndex === i && ownPartOf.has(c)) c.own = ownPartOf.get(c);
  }
  // rent after work stops; support and other to their end date (else while their owner works, by the work rule); never dividends (otherIncome)
  const other = otherIncome(plan, people, retireYear, today ?? `${year}-01-01`, works);
  for (const x of other.counted) incomes.push({ ...x, personIndex: personIndex(x.personId) });
  // the rentals on Rental analysis, after their running costs; a loan payment the spending already carries comes back once the
  // loan is paid off (rentalLines). The spending carries it when it is today's bills (Expenses holds every Debts payment) or
  // Get started's figure built from them (setupLoans: the loans still being paid when work stops)
  // (review 2026-11-06, money 1 and 2: only a loan the spending holds, at what it holds: Get started's figure carries a loan's
  // minimum, Expenses what its bills count for it, expenses debtsCounted, and no mortgage a housing bill stands for unless the
  // bills hold them all)
  // a figure the person typed over Get started's own, or kept (`guide.setup.retireHeld`), still holds the loans that figure held:
  // they end at their payoff all the same, while the figure is at least their payments (fix round 1, 2026-11-11, money review
  // D1: every loan was spent for life once the figure was typed, so $100 a month less gave a worse verdict in 53 of 252 households)
  // A figure under the payments holds none of them (taken as typed, for life: fix round 1, D1). Just above them the loans are held
  // only as far as the figure leaves at least their payments to live on once they end (`heldPart`: all of them from twice their
  // payments up, the rule before), so there is no cliff where they stop being held (critic-engine F6, 2026-11-13: $1,262 typed over
  // a $1,261 mortgage spent $1 a month after its payoff, and $1,260 spent $1,260 for life: $2 less typed, $2,020 MORE at the end)
  const heldLoans = typed && !fromSetup && plan.guide?.setup?.retireHeld === true ? setupLoans(plan, today) : [];
  const heldPay = heldLoans.reduce((t, d) => t + d.pay, 0);
  const heldPart = heldPay > 0 ? Math.min(1, Math.max(0, baseMonthly - heldPay) / heldPay) : 1;
  const held = heldLoans.length && heldPay <= baseMonthly + 0.005 && heldPart > 0 ? heldLoans.map((d) => (heldPart < 1 ? { ...d, pay: d.pay * heldPart } : d)) : null;
  // a figure typed here while the plan read today's bills (`retirement.spendingFrom: "expenses"`, saveSpendingFigure; left2
  // merge B1, 2026-11-11): it was those bills, so it still holds the loans they hold (expenses debtsCounted), at what they
  // count for each, while the figure is at least those payments; before, typing the very figure the page showed spent every
  // loan for life (familyPlan: 3 loans held, then none)
  // Each loan is held at its share of the typed figure (billShare: typed / the bills' total, at most 1; fix round 1, B-1).
  const exHeldList = overBills && !held
    ? (ex?.debtsCounted ?? []).filter((d) => Number(d.monthly) > 0).map((d) => ({ accountId: d.id, pay: Number(d.monthly) * billShare })) : [];
  const exHeld = exHeldList.length && exHeldList.reduce((t, d) => t + d.pay, 0) <= baseMonthly + 0.005 ? exHeldList : null;
  const carriedLoans = fromSetup || held || exHeld ? new Map((held ?? exHeld ?? setupLoans(plan, today)).map((d) => [d.accountId, d.pay]))
    : spendingSource === "expenses" ? new Map((ex?.debtsCounted ?? []).map((d) => [d.id, d.monthly])) : null;
  const inSpending = (loan) => (loan?.inDebts && loan.accountId ? carriedLoans?.get(loan.accountId) ?? 0 : 0);
  const soldBy = new Map();
  const rentalOwn = rentalLines(plan, people, retireYear, today ?? `${year}-01-01`, { inSpending, fixed: !!today, soldBy });
  for (const x of rentalOwn) incomes.push({ ...x, personIndex: personIndex(x.personId) });
  // pay held for later (career/equity's deferred pay plans, gap list next 60 #30): each plan's payouts as income in its years, in
  // today's dollars raised with prices, taxed like money out of a pre-tax account (`pretax`) and saved after its tax when paid
  // before the household retires (`notInMonth`); no plan, no line, so every other plan's inputs are as before
  for (const x of deferredIncomes(plan, { year })) incomes.push({ ...x, personIndex: personIndex(x.personId) });
  // every loan the spending carries, a rental's too (fix round 1, 2026-11-11, money review D4): its payment stays in it only until
  // Debts' payoff (or the rental's sale), as a fixed amount (spendingLoans)
  const loans = carriedLoans ? spendingLoans(plan, [...carriedLoans].map(([accountId, monthly]) => ({ accountId, monthly })), { today, endBy: soldBy }) : [];
  // Get started's figure leaves out a loan paid off by the end of the year work stops; the months of it paid in the retired years
  // are spent on top of the figure (inBase 0), so a loan ending in November of that year is not dropped (money review D10)
  if ((fromSetup || held) && today) for (const e of setupLoanParts(plan, today).ended) {
    const ends = String(addMonths(today, e.months)).slice(0, 7), y = Number(ends.slice(0, 4));
    if (y < retireYear || !(e.toLoan > 0.005) || loans.some((l) => l.accountId === e.accountId)) continue;
    const acct = (plan.accounts ?? []).find((a) => a.id === e.accountId);
    loans.push({ accountId: e.accountId, name: acct?.name || "Loan", type: acct?.type, monthly: e.toLoan, escrow: 0, inBase: 0, yearly: e.toLoan * 12, untilYear: y, lastMonths: Number(ends.slice(5, 7)), ends, onTop: true });
  }
  const spendingYearly = (baseMonthly - removedMonthly) * 12;
  const endYear = Math.max(...people.map((p) => p.birthYear + p.endAge));
  const inputs = {
    startYear: year, endYear, people, balances, contributions, incomes,
    spending: { yearly: spendingYearly }, retireYear, ...(loans.length ? { loans } : {}),
    rates: { inflation: Number(a.inflation ?? 0.03), cash: Number(a.returnCash ?? 0.02), salaryGrowth: Number(a.salaryGrowth ?? 0.03), taxRate: Number(rt.taxRate ?? 0.15), stocksNow: Number(rt.stocksNow ?? 0.7), stocksRetired: Number(rt.stocksRetired ?? 0.5) },
    returns: { stocks: Number(a.returnStocks ?? 0.07), bonds: Number(a.returnBonds ?? 0.04) },
    stdev: { stocks: Number(a.stdevStocks ?? 0.15), bonds: Number(a.stdevBonds ?? 0.05) },
    rmd: { birthYear: people[0].birthYear, startAge: rmdStartAge(adults.find((p) => p.id === people[0].id)?.birthDate ?? people[0].birthYear), owners: rmdOwners(plan, people, adults, balances.deferred) },
    // (the two named rules too, "endowment" and "ninety-five", chosen on How much to take out: gap list, next 60, item 21; own keys
    // only, so "toString" reads as fixed-real like any other word; a share that is not a number reads as the usual 4%: critic of
    // 2026-11-15, M3 and M4)
    strategy: isWayKey(rt.strategy) ? rt.strategy : "fixed-real", withdrawalRate: rateOr4(rt.withdrawalRate),
    withdrawalOrder: Array.isArray(rt.withdrawalOrder) && rt.withdrawalOrder.length ? rt.withdrawalOrder : ["taxable", "deferred", "free"],
    // a share from every account (`retirement.withdrawalSplit`): only when the plan says so, so every other plan's inputs are as before
    ...(sharesWithdrawals(rt) ? { withdrawalSplit: WITHDRAWAL_SHARE.key } : {}),
    tax: taxSettings(plan),
    rothConversion: rt.taxMode === "brackets" && rt.rothConversion?.on ? { fillRate: Number(rt.rothConversion.fillRate ?? 0.22), untilAge: rt.rothConversion.untilAge ? Number(rt.rothConversion.untilAge) : null } : null,
    ...(sw.incomePaysTaxFirst ? { incomePaysTaxFirst: true } : {}),
  };
  // spending in retirement, the optional parts (gap design #4, 2026-11-13; `spendingExtras`): with none set no key is added
  Object.assign(inputs, spendingExtras(rt, { people, retireYear, nowYear: year, endYear, strategy: inputs.strategy }));
  // Roth conversions that also stop under Medicare's income surcharge or the marketplace credit line (`retirement.conversionCeiling`,
  // gap design #26, 2026-11-14): only while conversions run and a line is chosen; with the choice absent no key is added
  // money before 59½ (gap design #38, 2026-11-14): who is under 59½ and what they own, and any equal payments; no key when no
  // one who owns or adds to a 401(k) or IRA is under 59½ in a year of the plan
  const early = earlyInputs(plan, people, balances.deferred, year, contributions);
  if (early) inputs.early = early;
  const ceiling = inputs.rothConversion ? conversionCeiling(plan, inputs, { today }) : null;
  if (ceiling) inputs.conversionCeiling = ceiling;
  // the health line, appended to whatever events the inputs carry (worked once here: every what-if and market path reuses it)
  // paidBy: whose Medicare a Medicare (or mixed) line on Expenses already pays; otherLine: a Medicare line that is nobody's here yet
  const paidBy = carried?.paidBy ?? null;
  const said = { coverLines, removedMonthly, fromSetup: fromSetup && !!carried, paidBy, medicareLine: paidBy?.line ?? null, otherLine: carried?.line && !paidBy ? carried.line : null };
  let health = params.health === false ? null : { included: true, total: 0, bridge: null, medicare: null, onJob: null, spouseOnJob: null, jobPlan: null, ...said };
  if (withHealth) {
    const h = healthCover(plan, { today, retireYear, endYear, people, works, paidIds: paidBy?.ids ?? [], workPremium: removedMonthly, nowYear: year });
    inputs.events = [...(inputs.events ?? []), ...h.events];
    health = { included: false, total: h.total, bridge: h.bridge, medicare: h.medicare, onJob: h.onJob, spouseOnJob: h.spouseOnJob, jobPlan: h.jobPlan, ...said };
  }
  if (!contributions.length && retireYear > year) notes.push("You have not entered any retirement saving (What you save for retirement), so the plan adds nothing to savings before you retire.");
  // a leftover the person TYPED (Get started question 6 or Expenses): said plainly that this plan does not add it to retirement savings
  // (follow-up 2026-11-07; README "A typed leftover"). It is cash in checking and savings, free to be spent, and counting it would
  // move every retirement answer for a figure that is not saved anywhere yet; only the contributions typed on What you save for retirement are.
  const typedLeft = leftMarker(plan);
  // not once the person said where it goes (`retirement.leftover.rowId`: the contribution row claude-b's L4 writes for it, an
  // ordinary row the run already counts; left2 merge B3, 2026-11-11)
  if (typedLeft && typedLeft.left > 0 && retireYear > year && !plan.retirement?.leftover?.rowId) notes.push(`You said about $${Math.round(typedLeft.left).toLocaleString("en-US")} a month is left over. That stays in checking and savings and is not added to your retirement savings here; only what you put into retirement accounts (What you save for retirement) is.`);
  const ssIncome = incomeSocial(plan, people, ss.people, today ?? `${year}-01-01`);
  if (ssIncome.length) notes.push(`Social Security already paid, from the Income page: ${ssIncome.map((x) => `${x.name} $${Math.round(x.yearly).toLocaleString("en-US")} a year`).join(", ")}.`);
  if (!ss.hasData && !ssIncome.length) notes.push("No Social Security estimate yet (Social Security page): the plan assumes none.");
  // who starts retirement (fifth pass; review 2026-11-06): the first adult, also when the year is their own; the adult who stops
  // in that year when Get started says the first does not work; nobody when no one works (retirement starts this year)
  const retireBy = retireStarter(people, year, retireYear, works);
  // things that will happen and goals with a date (`retirement.happenings`, `retirement.countGoals`): with none set this is the
  // very same inputs object and nothing is added to what is returned; `happenings: false` leaves them out (the page works out
  // each one's own effect from that run)
  const hap = params.happenings === false ? null : applyHappenings(plan, inputs, { nowYear: year, today });
  if (hap?.changed) return { inputs: hap.inputs, missing: [], people, notes, spendingSource, spendingYearly, setupMonthly, figureMonthly, health, retireBy, ssYearly: ss.householdYearly, otherLeft: other.left, orderLabel: orderLabelOf(inputs), happenings: { used: hap.used.length, skipped: hap.skipped.length, goals: hap.goals.length } };
  return { inputs, missing: [], people, notes, spendingSource, spendingYearly, setupMonthly, figureMonthly, health, retireBy, ssYearly: ss.householdYearly, otherLeft: other.left, orderLabel: orderLabelOf(inputs) };
}

/** The plan's starting share of savings: 4% when it is not set, or is not a number (hand-edited data; the box allows 1% to 15%). */
const rateOr4 = (v) => { const n = Number(v ?? 0.04); return Number.isFinite(n) ? n : 0.04; };
/** The plan's order in words: the fifth order's label, one of the four's, or "in a custom order". */
const orderLabelOf = (inputs) => (inputs.withdrawalSplit === WITHDRAWAL_SHARE.key ? WITHDRAWAL_SHARE.label : WITHDRAWAL_ORDERS[orderKey(inputs.withdrawalOrder)]?.label ?? "in a custom order");
/** The ways whose spending is the plan's own figure (the others take a share of savings, whatever the figure). */
export const SPEND_RULES = ["fixed-real", "guardrails"];
/** The most a month the lowest spending accepted may be (as the spending box: a slip of extra digits is refused). */
export const FLOOR_MONTHLY_CEILING = 100000;
/**
 * easeOf(rt, { people, retireYear, nowYear, endYear }) -> null | { rate, fromYear, fromAge }: spending that eases with age
 * (`retirement.spendingEase`, a fraction a year, at most EASE_MAX; `retirement.easeFromAge`, the first adult's age it starts
 * at). fromYear is the last year at the full figure: the later of the start of retirement (this year for a household
 * already retired: the figure is what they spend today) and the year the first adult reaches `easeFromAge`. Year
 * fromYear + k spends the figure x (1 - rate)^k in today's money. null with no rate, or no year left after fromYear.
 */
export function easeOf(rt, { people = [], retireYear, nowYear, endYear }) {
  const typed = Number(rt?.spendingEase);
  if (!(typed > 0) || !people.length) return null;
  const rate = Math.min(typed, EASE_MAX);
  const start = Math.max(retireYear, nowYear);
  const age = rt.easeFromAge === null || rt.easeFromAge === undefined || rt.easeFromAge === "" ? NaN : Number(rt.easeFromAge);
  const fromYear = Number.isFinite(age) && age > 0 ? Math.max(start, people[0].birthYear + Math.round(age)) : start;
  return fromYear < endYear ? { rate, fromYear, fromAge: fromYear - people[0].birthYear } : null;
}
/**
 * spendingExtras(rt, { people, retireYear, nowYear, endYear, strategy }) -> the engine keys for the optional parts of spending
 * in retirement (gap design #4), each only when the plan sets it:
 *   ease + spendingChanges: spending eases with age (easeOf, core/math easeChanges), for the ways that spend the plan's figure
 *     (SPEND_RULES); a share of savings sets its own spending, so the others get none;
 *   spendingFloor: { yearly }: `retirement.spendingFloor` (a month, today's dollars) x 12;
 *   guard: the guardrail rule's own numbers (`retirement.guard`), when any differs from the usual ones (core/math guardRule).
 */
export function spendingExtras(rt, { people, retireYear, nowYear, endYear, strategy }) {
  const out = {};
  const ease = SPEND_RULES.includes(strategy) ? easeOf(rt, { people, retireYear, nowYear, endYear }) : null;
  if (ease) { out.ease = ease; out.spendingChanges = easeChanges({ rate: ease.rate, fromYear: ease.fromYear, endYear }); }
  const floor = Number(rt?.spendingFloor);
  if (floor > 0 && Number.isFinite(floor)) out.spendingFloor = { yearly: Math.min(floor, FLOOR_MONTHLY_CEILING) * 12 };
  const g = guardRule(rt?.guard);
  if (g.custom) out.guard = { cut: g.cut, raise: g.raise, upper: g.upper, lower: g.lower };
  return out;
}

/** The chips of "Spending as you age" (Retirement settings): the same, or the two rates the sources give (README "Spending as you age"). */
export const EASE_CHIPS = Object.freeze([{ value: 0, label: "Stays the same" }, { value: 0.01, label: "1% less each year" }, { value: 0.02, label: "2% less each year" }]);
/** How far spending has eased by `year`: 1 - (1 - rate)^(year - fromYear), as a whole percentage (0 before fromYear). */
export const easedBy = (ease, year) => (ease && year > ease.fromYear ? Math.round((1 - Math.pow(1 - ease.rate, year - ease.fromYear)) * 100) : 0);
/**
 * The sentence of spending that eases with age (one per case; module.test.mjs reads each). ease: buildInputs' `inputs.ease`.
 *   none set                      -> ""
 *   it starts this year           -> "Your spending eases 1% a year from next year, in today's dollars: about 21% lower by 2054. The yearly figures here are where it starts."
 *   it starts in a later year     -> "Your spending eases 1% a year after 2055 (age 65), in today's dollars: about 26% lower by 2085. The yearly figures here are where it starts."
 *   short (the list of what goes in) -> "It eases 1% a year after 2055, in today's dollars (Retirement settings)."
 */
export function easeWords(ease, { endYear, nowYear, short = false } = {}) {
  if (!ease) return "";
  const when = ease.fromYear <= nowYear ? "from next year" : `after ${ease.fromYear}${short ? "" : ` (age ${ease.fromAge})`}`;
  if (short) return `It eases ${pctWords(ease.rate)} a year ${when}, in today's dollars (Retirement settings).`;
  return `Your spending eases ${pctWords(ease.rate)} a year ${when}, in today's dollars: about ${easedBy(ease, endYear)}% lower by ${endYear}. The yearly figures here are where it starts.`;
}
/**
 * easeAgeCheck(age, { startAge, maxAge, retires }) -> null | the words under the box "Start easing when ... is" (one per case;
 * module.test.mjs reads each). Easing cannot start before retirement does (easeOf takes the later of the two), so an earlier
 * age is refused with the age that would be used, not saved and then said as if it applied (critic of gap design #4, P2, F4).
 * age: what was typed, read as a number (null: not a number); startAge: the first adult's age when retirement starts (their
 * age now for a household already retired: `retires` false); maxAge: the last age with a year of the plan after it.
 *   not a whole number, or past the plan -> "Type an age from 65 to 94, or leave it blank."
 *   before retirement starts             -> "Easing starts when retirement does (age 65). Type 65 or later, or leave it blank."
 */
export function easeAgeCheck(age, { startAge, maxAge, retires = true }) {
  const range = `Type an age from ${startAge} to ${maxAge}, or leave it blank.`;
  if (age === null || age === undefined || !Number.isInteger(age) || age > maxAge) return range;
  if (age < startAge) return retires ? `Easing starts when retirement does (age ${startAge}). Type ${startAge} or later, or leave it blank.` : range;
  return null;
}
/**
 * What a save of "Spending as you age" changed, for the green line (one per case; "" when nothing did):
 *   turned on / rate changed -> "spending eases 1% a year as you age" (+ ", starting at age 75" with an age)
 *   turned off               -> "spending stays the same as you age"
 *   only the age changed     -> "spending eases from age 75" | "spending eases from the start of retirement"
 */
export function easeSaveWords(was, now) {
  const r0 = Number(was?.rate) || 0, r1 = Number(now?.rate) || 0, a0 = r0 > 0 ? was?.age ?? null : null, a1 = r1 > 0 ? now?.age ?? null : null;
  if (Math.abs(r0 - r1) > 1e-9) return r1 > 0 ? `spending eases ${pctWords(r1)} a year as you age${a1 !== null ? `, starting at age ${a1}` : ""}` : "spending stays the same as you age";
  if (r1 > 0 && a0 !== a1) return a1 !== null ? `spending eases from age ${a1}` : "spending eases from the start of retirement";
  return "";
}

/** What an engine income is, in the words the page names it by (Social Security, pensions, a partner's pay, rent, other income). */
// rent for a place on Rental analysis is counted after its running costs, and says so (round 8 batch 6 review, UX 7); a loan
// payment the spending gives back after the loan is paid off is not income of any kind (rentalLines "loan back")
export const INCOME_WORDS = { social: "Social Security", pension: "pensions", pay: "a partner's pay", rentAfter: "rent after its running costs", rental: "rent", other: "other income" };
const wordKey = (x) => (x.part === "loan back" ? null : x.kind === "social" ? "social" : x.type === "pay" ? "pay" : x.type === "rental" ? (x.afterCosts ? "rentAfter" : "rental") : x.type === "support" || x.type === "other" ? "other" : "pension");
/** The engine counts an income in `year` (core/math/retirement.js project: its owner's age within start and end, and the year bounds). */
export const incomeIn = (I, x, year) => {
  const age = year - (I.people[x.personIndex ?? 0]?.birthYear ?? 0);
  return !(age < x.startAge || (x.endAge !== undefined && x.endAge !== null && age > x.endAge) || (x.fromYear != null && year < x.fromYear) || (x.untilYear != null && year > x.untilYear));
};

/**
 * compute(plan, { today }) -> {
 *   ready, missing, notes, inputs, result (project with expected returns), rows,
 *   atRetirement: { year, age, totalReal }, atEnd: { year, age, totalReal }, yearsInRetirement,
 *   affordable (real yearly spending the plan can carry, on top of the health line), spendingYearly, setupMonthly (Get started's own figure, worked out from today's bills, or null),
 *   figureMonthly (what the plan counts a month before health cover when a figure is set: the one Retirement settings shows, or null),
 *   coverage (all the income that comes in / spending and health cover, in the first retirement year), coverageFrom (what that
 *   income is, in INCOME_WORDS order: ["Social Security", "pensions", "rent"]), otherLeft (buildInputs: income not counted after work stops),
 *   retireBy (buildInputs: { id, name, age, first, nobody? }: who starts retirement),
 *   health: buildInputs' health ({ included, total, bridge: { fromYear, untilYear, years, total, credit, creditYears (years with a credit), underLine (years under the poverty line), monthlyFirst, monthlyLow, monthlyHigh,
 *       cliff: { income, year, lost, lostTotal, years, yearsList, overBy (the least income over it) } | null } | null,
 *     medicare: { fromYear, untilYear, monthlyFirst, monthlyAll, allFromYear, allNames, monthlyLow, monthlyHigh (once the most are on it), enrolled, people,
 *       early: { fromYear, untilYear, names, monthlyLow, monthlyHigh } | null (before that), joins: [{ name, year }], total, surcharge, surchargeYears } | null,
 *     onJob: { fromYear, untilYear, years, names, worker, total } | null (Medicare years left to a job's plan, for those no line pays), jobPlan: { fromYear, untilYear, years, monthly, total, worker } | null (a premium put back),
 *     coverLines, removedMonthly, fromSetup, paidBy: { line, ids, names, era (a cover line counted as cover alongside Medicare) } | null, medicareLine, otherLine,
 *     shown (with `showHealth` and the box ticked: { total, bridge, medicare } worked out for the page only, never added) }),
 *   verdict: "on track" | "tight" | "short", shortYear, shortAge,
 *   range? (params.ranges, and a guess the answer rests on can move: retireRange, spec 8.2),
 *   estimates? (params.estimates, smart guesses C8, spec 8.4: [{ key: "spending", what, why }] while retirement spending is
 *     taken from today's expenses because no figure is set; absent otherwise)
 * }
 * showHealth (the page's own call): with the box ticked, still work the health line out so the page can say what it would be.
 */
export function compute(plan, params = {}) {
  const b = buildInputs(plan, params);
  if (!b.inputs) return { ready: false, missing: b.missing, notes: b.notes, people: b.people, rows: [], setupMonthly: b.setupMonthly ?? null, figureMonthly: b.figureMonthly ?? null, noYears: b.noYears ?? null };
  const result = project(b.inputs);
  const rows = result.rows;
  const rRow = rows.find((r) => r.year === b.inputs.retireYear) ?? rows[0];
  const last = rows[rows.length - 1];
  const affordable = affordableSpending(b.inputs);
  // all the income that comes in against the first retirement year's spending, health cover included (it is spending too)
  const spentFirst = rRow ? rRow.spending + (rRow.eventSpending ?? 0) : 0;
  const coverage = rRow && spentFirst > 0 ? rRow.income / spentFirst : null;
  const firstYear = new Set(rRow ? b.inputs.incomes.filter((x) => x.yearly > 0 && incomeIn(b.inputs, x, rRow.year)).map(wordKey) : []);
  const coverageFrom = Object.keys(INCOME_WORDS).filter((k) => firstYear.has(k)).map((k) => INCOME_WORDS[k]);
  const ratio = b.spendingYearly > 0 ? affordable / b.spendingYearly : 1;
  const verdict = !result.success ? "short" : ratio < 1.15 ? "tight" : "on track";
  return {
    ready: true, missing: [], notes: b.notes, inputs: b.inputs, result, rows,
    atRetirement: rRow ? { year: rRow.year, age: rRow.ages[0], totalReal: rRow.totalReal, total: rRow.total } : null,
    atEnd: { year: last.year, age: last.ages[0], totalReal: last.totalReal, total: last.total },
    yearsInRetirement: rows.filter((r) => r.retired).length,
    affordable, spendingYearly: b.spendingYearly, spendingSource: b.spendingSource, setupMonthly: b.setupMonthly, figureMonthly: b.figureMonthly, ssYearly: b.ssYearly, coverage, coverageFrom, otherLeft: b.otherLeft,
    verdict, shortYear: result.failYear, shortAge: result.failAge, people: b.people, retireBy: b.retireBy, strategy: result.strategy, orderLabel: b.orderLabel,
    health: params.showHealth && b.health?.included ? { ...b.health, shown: shownHealth(plan, params.today ?? null, b) } : b.health,
    // stage 2 (spec 8.2): only when a page asks and a guess can move; absent otherwise, so every other answer is as before
    ...(params.ranges && anyMoving(plan) ? (() => { const r = retireRange(plan, params); return r ? { range: r } : {}; })() : {}),
    // a figure worked out here, not typed (spec 8.4): only when a page asks, so every other answer is as before
    ...(params.estimates && b.spendingSource === "expenses" ? { estimates: [SPENDING_ESTIMATE] } : {}),
  };
}

/** Retirement spending taken from today's expenses (no figure set): a figure worked out at compute time (spec 8.4). */
export const SPENDING_ESTIMATE = Object.freeze({ key: "spending", what: "Spending in retirement", why: "taken from what you spend today" });
/** At most this many guesses move in the retirement range (the biggest first): each costs two runs of the plan. */
export const RETIRE_MOVES = 4;
/**
 * A guess the answer can rest on: a balance the plan draws on (not the home's or a car's value, not a debt), pay, what goes into a
 * plan at work, and a bill only while retirement spending is taken from today's expenses (`fromBills`). A loan's guessed balance or
 * payment changes when it ends, a second-order effect left out so the range stays four runs of the plan (README).
 */
export function retireKeep(e, plan, fromBills = false) {
  const m = /^accounts\[([^\]]+)\]\.balance$/.exec(e.path);
  if (m) { const t = (plan.accounts ?? []).find((a) => a.id === m[1])?.type; return !!t && !["property", "vehicle"].includes(t) && ACCOUNT_TYPES[t]?.side !== "liability"; }
  if (/^income\[/.test(e.path) || /^retirement\.contributions\[[^\]]+\]\.amount$/.test(e.path)) return true;
  return fromBills && /^expenses\[/.test(e.path);
}
export function retireRange(plan, params = {}) {
  const reg = params.ranges && typeof params.ranges === "object" ? params.ranges : null;
  const fromBills = !(Number(plan.retirement?.spendingMonthly) > 0);
  const moves = guessMoves(plan, { sections: ["accounts", "income", "retirement", "expenses"], keep: (e, p) => retireKeep(e, p, fromBills), registry: reg, today: params.today ?? null, max: RETIRE_MOVES });
  if (!moves.length) return null;
  const at = (p) => { const d = compute(p, { ...params, ranges: false, showHealth: false }); return d.ready ? { value: d.affordable, verdict: d.verdict } : null; };
  return measure(at, plan, moves, { kindOf: (r) => (r && typeof r === "object" ? r.verdict : null) });
}

/** The middle figure for how fast stocks grow (Assumptions' "Middle 7% (ours)", RETURN_PRESETS; spec L5). */
export const MIDDLE_RETURN = RETURN_PRESETS.find((x) => x.ours).value;
/** The middle figures for every return a person can type on Assumptions: stocks' "Middle 7% (ours)", and the plan's own defaults
 * for bonds (4%) and cash (2%), which have no presets (ASSUMPTIONS' `def`). */
export const MIDDLE_RETURNS = { stocks: MIDDLE_RETURN, bonds: ASSUMPTIONS.find((x) => x.key === "returnBonds").def, cash: ASSUMPTIONS.find((x) => x.key === "returnCash").def };
const returnsOf = (I) => ({ stocks: I.returns.stocks, bonds: I.returns.bonds, cash: I.rates.cash });
const MIDDLE_NAMES = { stocks: "stocks", bonds: "bonds", cash: "cash" };
/**
 * L10 (2026-11-13; spec section 5, risk 1): the answer on the middle returns, for a plan whose own stock, bond or cash return is
 * above its middle figure (critic-engine F2, the same day: a bond return of 7% beat a guard on stocks alone): the same inputs
 * with each return above its middle figure put back to it (one below it stays: the careful side is the person's to choose),
 * one run in average markets and the most it can pay for, judged by compute's own rule. Worked only when a page asks
 * (savingVerdict, the page's sentence), once per answer (critic-engine F8: inside every compute it doubled the cost above 7%).
 * middleOf(d) -> { returns: { stocks, bonds, cash }, raised: ["stocks" | "bonds" | "cash"], verdict, shortYear, shortAge, affordable } | null
 */
const middleKept = new WeakMap();
export function middleOf(d) {
  if (!d?.ready || !d.inputs?.returns || !d.inputs?.rates) return null;
  if (middleKept.has(d)) return middleKept.get(d);
  const own = returnsOf(d.inputs);
  const raised = Object.keys(MIDDLE_RETURNS).filter((k) => Number(own[k]) > MIDDLE_RETURNS[k] + 1e-9);
  let m = null;
  if (raised.length) {
    const returns = { ...own }; for (const k of raised) returns[k] = MIDDLE_RETURNS[k];
    const J = { ...d.inputs, returns: { ...d.inputs.returns, stocks: returns.stocks, bonds: returns.bonds }, rates: { ...d.inputs.rates, cash: returns.cash } };
    const r = project(J);
    const affordable = affordableSpending(J);
    const ratio = d.spendingYearly > 0 ? affordable / d.spendingYearly : 1;
    m = { returns, raised, verdict: !r.success ? "short" : ratio < 1.15 ? "tight" : "on track", shortYear: r.failYear, shortAge: r.failAge, affordable };
  }
  middleKept.set(d, m);
  return m;
}
const VERDICT_RANK = { short: 0, tight: 1, "on track": 2 };
/** The middle returns' answer is worse than the plan's own (compute's output): a lower verdict, or running out at an earlier age. */
export const middleWorse = (d) => { const m = middleOf(d); return !!m && (VERDICT_RANK[m.verdict] < VERDICT_RANK[d.verdict]
  || (m.verdict === "short" && d.verdict === "short" && (m.shortAge ?? Infinity) < (d.shortAge ?? Infinity))); };
const pctWords = (x) => `${Number((x * 100).toFixed(2))}%`;
const andList = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
/** What Will the money last? says under its answer when the middle returns' answer is worse (else null): "With stocks at our
 * middle figure, 7% a year, the money ...", or for more than one "With stocks and bonds at our middle figures (7% and 4% a year)". */
export function middleWords(d) {
  if (!middleWorse(d)) return null;
  const m = middleOf(d), ks = m.raised;
  const at = ks.length === 1 ? `With ${MIDDLE_NAMES[ks[0]]} at our middle figure, ${pctWords(m.returns[ks[0]])} a year, the money`
    : `With ${andList(ks.map((k) => MIDDLE_NAMES[k]))} at our middle figures (${andList(ks.map((k) => pctWords(m.returns[k])))} a year), the money`;
  const what = m.verdict === "short" ? `runs out at ${m.shortAge}${d.verdict === "short" && d.shortAge ? `, not ${d.shortAge}` : ""}` : "lasts, but only just";
  return `${at} ${what}. A higher return alone does not make a plan safe.`;
}

/** The plan adds health cover on top of its spending figure (buildInputs' or compute's `health`): pages then say "on top of health cover". */
export const healthAdded = (h) => !!(h && !h.included && (h.bridge || h.medicare || h.jobPlan));

/**
 * What the marketplace years' range is, in the page's words (fourth pass, 2026-11-02): "marketplace, after the credit" only
 * when every year in it has a credit, "marketplace, no credit" when none has, and "marketplace; with the credit in the years
 * it applies" when only some have (a year under the poverty line or over the cliff was labelled "after the credit").
 * creditWords(bridge: { years, creditYears }) -> text
 */
export function creditWords(b) {
  // married filing separately (seventh pass): no credit in any year, and why
  if (b?.separate) return "marketplace, no credit on separate returns";
  const n = Number(b?.creditYears) || 0;
  return n >= (Number(b?.years) || 0) && n > 0 ? "marketplace, after the credit" : n > 0 ? "marketplace; with the credit in the years it applies" : "marketplace, no credit";
}

/**
 * The plan's income in words, each line by its own name (fifth pass, 2026-11-02), in one unit (round 8 batch 6 review, UX 7: ages
 * and years were mixed in one list): the calendar year, with the age it is said for. A line named for a person says that
 * person's age: "Ana's Social Security: $32,647 a year from 2047 (age 67)"; any other line, rent, a pension or other income
 * under its own name, says whose age it starts at: "Rental condo: $18,000 a year from 2033 (Lee is 56)" (it read "from 63",
 * Lee's age, and before the FIRE answer the rent came in as "Lee's pay"), or "from now". Review 2026-11-06, with the base's
 * "Income counted" record (recheck 2026-11-05): an end is said too (" to 2034"), and rent for a place not on Rental analysis is
 * "(before its costs)". A rental's own lines (rentalLines) say what each is: its rent after its running costs; what it costs
 * beyond its rent; its loan payments coming off until the loan ends (or it is sold); the payment the spending holds, free again
 * after. incomeWords(inputs, money) -> [text]
 */
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const monthWords = (ym) => `${MONTH_NAMES[Number(String(ym).slice(5, 7)) - 1] ?? ""} ${String(ym).slice(0, 4)}`.trim();
export function incomeWords(I, money = (n) => `$${Math.round(n).toLocaleString("en-US")}`) {
  // a rental's loan the spending holds (I.loans, spendingLoans): said with the rental's other lines, in the words the "loan back"
  // line had (fix round 1, 2026-11-11: it is no longer an income that rises with prices; the payment simply ends)
  const held = (I?.loans ?? []).filter((l) => l && l.rental && Number.isFinite(l.untilYear)).map((l) => {
    const from = Math.max(I.retireYear ?? -Infinity, l.untilYear + 1);
    return `${l.sold ? `${l.rental} is sold in ${l.sold}` : `${l.rental}'s loan ends in ${monthWords(l.ends)}`}: the ${money(l.monthly)} a month for it in your spending is free again from ${from <= I.startYear ? "now" : from} (${money(l.yearly)} a year)`;
  });
  return [...(I?.incomes ?? []).map((x) => {
    const who = I.people[x.personIndex ?? 0] ?? I.people[0];
    // calendar bounds (a rental's lines, round 8 batch 6) move the first and last year said
    const start = Math.max(who.birthYear + x.startAge, x.fromYear ?? -Infinity);
    // a line named for a person: "Ana's ...", or "your ..." / "your spouse's ..." for the people Get started left unnamed (round 7)
    const named = I.people.some((p) => String(x.name).startsWith(`${p.name}'s `) || String(x.name).startsWith(`${nameOf(p.name)} `));
    const at = (year) => (named ? `age ${year - who.birthYear}` : `${nameIn(who.name)} ${verbFor(who.name, "is", "are")} ${year - who.birthYear}`);
    const from = start <= I.startYear ? "now" : `${start} (${at(start)})`;
    const endYear = x.endAge !== undefined && x.endAge !== null ? who.birthYear + x.endAge : x.untilYear !== undefined && x.untilYear !== null ? x.untilYear : null;
    const ends = endYear !== null ? ` to ${endYear}` : "";
    if (x.source === "rental") {
      const until = x.sold ? `it is sold in ${x.sold}` : x.loanEnds ? `the loan ends in ${monthWords(x.loanEnds)}` : "the end of the plan (the payment does not cover the interest)";
      if (x.part === "short") return `${x.rental} costs ${money(-x.yearly)} a year more to run than its rent brings in, paid from savings from ${from}${ends}`;
      if (x.part === "loan") return `${x.rental}'s loan payments, ${money(x.monthly)} a month, come off from ${from} until ${until}`;
      if (x.part === "loan rest") return `${x.rental}'s loan payments beyond what your spending holds, ${money(x.monthly)} a month, come off from ${from} until ${until}`;
      if (x.part === "loan back") return `${x.sold ? `${x.rental} is sold in ${x.sold}` : `${x.rental}'s loan ends in ${monthWords(x.loanEnds)}`}: the ${money(x.monthly)} a month for it in your spending is free again from ${start <= I.startYear ? "now" : start} (${money(x.yearly)} a year)`;
    }
    // pay held for later paid all in one year: "in 2060 (you are 70)", not "a year from 2060 to 2060"
    if (x.deferred && endYear === start) return `${x.name}: ${money(x.yearly)} in ${start <= I.startYear ? I.startYear : `${start} (${at(start)})`}`;
    return `${x.name}${x.type === "rental" && !x.afterCosts ? " (before its costs)" : ""}: ${money(x.yearly)} a year from ${from}${ends}`;
  }), ...held];
}

/**
 * spendingLoanWords(I, money, { planEnds }) -> [sentence]: each loan the retirement spending holds (I.loans, spendingLoans), in
 * plain sentences for "Spending in retirement" (fix round 1, 2026-11-11, layperson L-7: it was one sentence with brackets inside
 * brackets and a loan-only figure no other page shows). Each says the whole payment Debts shows, the part that pays the loan and
 * the year it stops at the payment made today (Debts' own date; `planEnds`: { [accountId]: year } when the payoff plan ends it
 * sooner, money review M-14), and what carries on: the tax and insurance inside the payment, or (`assumed`) the usual ones kept
 * for a mortgage that never said, with where to say. A loan the figure leaves out because it ends in the year work stops is said
 * as paid on top (`onTop`). A rental's loan is said with the rental's lines (incomeWords). Loans paid off before retirement starts
 * are one closing sentence.
 */
export function spendingLoanWords(I, money = (n) => `$${Math.round(n).toLocaleString("en-US")}`, { planEnds = {} } = {}) {
  const loans = (I?.loans ?? []).filter((l) => l && typeof l === "object" && !l.rental);
  const running = loans.filter((l) => !(l.untilYear < I.retireYear)), gone = loans.filter((l) => l.untilYear < I.retireYear);
  const out = running.map((l) => {
    const whole = l.monthly + (l.assumed ? 0 : l.escrow), split = l.escrow > 0.5;
    const sooner = Number.isFinite(planEnds?.[l.accountId]) && Number.isFinite(l.untilYear) && planEnds[l.accountId] < l.untilYear ? ` Your payoff plan ends it sooner, in ${planEnds[l.accountId]} (Pay off debts).` : "";
    // (a home sold on this page, "Things that will happen": its mortgage is paid off from the sale, modules/retirement/happenings.js)
    const stops = l.soldHome ? `stops when the home is sold in ${l.soldHome}` : Number.isFinite(l.untilYear) ? `stops in ${l.untilYear} at the payment you make today` : "runs for the whole plan, as the payment does not pay it off";
    if (l.onTop) return `On top of it come the last payments on ${l.name}, ${money(l.monthly)} a month until ${monthWords(l.ends)}.`;
    // what the kept amount is for, and (`taxOnly`) why home insurance is not in it
    const kept = l.taxOnly ? "property tax" : "property tax and home insurance";
    const left = l.taxOnly ? " Home insurance is not added: the insurance bill on your Expenses may already hold it." : "";
    if (l.topped) return `It includes ${l.name}'s ${money(whole)} a month: ${money(l.monthly)} of it ${stops} and does not rise with prices. We keep the other ${money(l.escrow)} for ${kept} after that: our guess of the usual amount for a home like yours, which is more than this payment has room for.${left}${sooner}`;
    if (l.assumed) return `It includes ${l.name}'s ${money(l.monthly + l.escrow)} a month: ${money(l.monthly)} of it ${stops} and does not rise with prices. We keep the other ${money(l.escrow)} for ${kept} after that: our guess of the usual amount, as your Expenses hold no ${l.taxOnly ? "property tax bill" : "such bill"}.${left} Say on Debts whether your payment includes them.${sooner}`;
    if (split) return `It includes ${l.name}'s ${money(whole)} a month: ${money(l.monthly)} pays the loan and ${stops} (it does not rise with prices); the ${money(l.escrow)} of property tax and home insurance carries on.${sooner}`;
    return `It includes ${l.name}'s ${money(whole)} a month, which ${stops} (it does not rise with prices).${sooner}`;
  });
  const before = gone.reduce((t, l) => t + l.monthly, 0);
  if (before > 0.5) out.push(`Loan payments of ${money(before)} a month that end before then are left out.`);
  return out;
}

/**
 * The marketplace years in runs of the same people covered (fifth pass, 2026-11-02), so the words can name who and when:
 * bridgeParts(years of retirement/healthcare) -> [{ names, fromYear, untilYear, years, monthlyLow, monthlyHigh, creditYears }]
 */
export function bridgeParts(years) {
  const parts = [];
  for (const y of years) {
    const last = parts.at(-1), key = y.covered.join("|");
    if (last && last.key === key && last.untilYear === y.year - 1) { last.ys.push(y); last.untilYear = y.year; } else parts.push({ key, ys: [y], fromYear: y.year, untilYear: y.year });
  }
  return parts.map(({ ys, fromYear, untilYear }) => ({ names: ys[0].covered, fromYear, untilYear, years: ys.length, monthlyLow: Math.min(...ys.map((y) => y.cost)) / 12, monthlyHigh: Math.max(...ys.map((y) => y.cost)) / 12, creditYears: ys.filter((y) => y.credit > 0.5).length }));
}

/**
 * The health line in words, a sentence for each part naming the people and the years (fifth pass, 2026-11-02: "About $210 to
 * $1,440 a month from 2026 until 65 (marketplace ...), then Medicare about $240 a month for Ana from 2026" never said Bo was
 * the one on the marketplace, and its "then" joined years that overlap). "Bo: about $210 to $1,440 a month, 2026 and 2027
 * (marketplace; with the credit in the years it applies). Ana: Medicare, about $240 a month from 2026. Bo: Medicare from 2028
 * (about $480 a month for the two of you)." Months are rounded to $10; a range when they differ by more than a quarter; the
 * Medicare months are over the years the most are on it (the surcharge moving them), with "including an income surcharge in
 * 21 of those years (Medicare page)" when there is one and `surcharge` is asked for.
 * healthSummary(bridge, medicare, { money, surcharge }) -> text ("" when neither)
 */
export function healthSummary(b, m, { money = (n) => `$${Math.round(n).toLocaleString("en-US")}`, surcharge = true } = {}) {
  const around = (n) => money(Math.round(n / 10) * 10);
  const range = (lo, hi) => (hi > lo * 1.25 ? `${around(lo)} to ${around(hi)}` : around(lo));
  // the people as a label, "You" and "your spouse" for those Get started left unnamed (round 7): "You and Bo: Medicare ..."
  const span = (from, until, n) => (from === until ? `${from}` : n === 2 ? `${from} and ${until}` : `${from} to ${until}`);
  const out = [];
  for (const p of b?.parts ?? (b ? [{ names: [], fromYear: b.fromYear, untilYear: b.untilYear, years: b.years, monthlyLow: b.monthlyLow, monthlyHigh: b.monthlyHigh, creditYears: b.creditYears }] : [])) {
    out.push(`${p.names.length ? `${NamesIn(p.names)}: about` : "About"} ${range(p.monthlyLow, p.monthlyHigh)} a month, ${span(p.fromYear, p.untilYear, p.years)} (${creditWords(p)})`);
  }
  if (m) {
    const whom = (names) => (names.length < 2 ? "" : names.length >= m.people ? (m.people === 2 ? " for the two of you" : " for all of you") : ` for ${namesIn(names)}`);
    const tail = surcharge && m.surchargeYears ? `, including an income surcharge in ${m.surchargeYears} of those years (Medicare page)` : "";
    if (m.early && m.people > 1) {
      const joiners = (m.allNames ?? []).filter((n) => !m.early.names.includes(n));
      out.push(`${NamesIn(m.early.names)}: Medicare, about ${range(m.early.monthlyLow, m.early.monthlyHigh)} a month from ${m.early.fromYear}`);
      out.push(`${NamesIn(joiners.length ? joiners : m.allNames)}: Medicare from ${m.allFromYear} (about ${range(m.monthlyLow, m.monthlyHigh)} a month${whom(m.allNames)})${tail}`);
    } else out.push(`${NamesIn(m.allNames ?? [])}: Medicare, about ${range(m.monthlyLow, m.monthlyHigh)} a month${whom(m.allNames ?? [])} from ${m.allFromYear}${tail}`);
  }
  // health costs set to rise faster than prices (Assumptions, gap design #10): said after the parts, since the months above then
  // climb year by year
  const growth = b?.growth ?? m?.growth ?? 0;
  return out.length ? `${out.join(". ")}.${growth > 0 ? ` ${healthGrowthWords(growth)}` : ""}` : "";
}

/**
 * The Medicare years left to a job's plan, in words (verify 2026-11-06, sixth pass): one sentence for each run of years with
 * the same worker (`onJob.parts`), so a worker is never named for a year they no longer work. "In 2028 to 2030 Bo is 65 or over
 * while Ana still works: a plan through Ana's job can cover Bo, so Medicare those years is not added (the Medicare page counts
 * them). In 2031 and 2032 Bo is 65 or over but still works: ..." With `presumedUntil`, the presumption is said after its run.
 * onJobWords(onJob, list?) -> [text]
 */
export function onJobWords(j, list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`)) {
  if (!j) return [];
  const span = (from, until, n) => (from === until ? `${from}` : n === 2 ? `${from} and ${until}` : `${from} to ${until}`);
  const out = [];
  // "you" and "your" for the first adult Get started left unnamed, with the verb to match (round 7): "while you still work"
  const who = (xs) => list(xs.map(nameIn)), are = (xs) => (xs.length > 1 || isYou(xs[0]) ? "are" : "is");
  for (const p of j.parts ?? [j]) {
    const yrs = span(p.fromYear, p.untilYear, p.years), others = p.names.filter((n) => n !== p.worker), those = p.years === 1 ? "that year" : "those years", it = p.years === 1 ? "it" : "them";
    const w = nameIn(p.worker), works = verbFor(p.worker, "works", "work"), job = `${nameOf(p.worker)} job`;
    out.push(others.length
      ? `In ${yrs} ${who(others)} ${are(others)} 65 or over while ${w} still ${works}: ${p.byTick ? `you said a plan through ${job} covers ${who(others)} (Medicare page)` : `a plan through ${job} can cover ${who(p.names)}`}, so Medicare ${those} is not added (the Medicare page counts ${it}).`
      : `In ${yrs} ${w} ${are([p.worker])} 65 or over but still ${works}: health insurance comes through the job, so Medicare ${those} is not added (the Medicare page counts ${it}).`);
    // the worker is presumed (no pay and no Get started answer; fifth pass): said, so "Ana's job" is not read as a fact
    if (p.presumedUntil) out.push(`No pay is listed for ${w} and Get started does not say ${w} ${verbFor(p.worker, "has", "have")} stopped work, so the plan takes ${w} as working until ${p.presumedUntil}.`);
  }
  return out;
}

/**
 * A husband's or wife's Medicare counted while the other still works (review 2026-11-06, seventh pass: a job's plan was taken
 * to cover them, a part-time job too), one sentence for each run of years with the same worker: "In 2026 to 2029 Rae is 65 or
 * over while Jo still works: Rae's Medicare is counted. If a plan through Jo's job covers Rae, tick the box on the Medicare
 * page." spouseWords(spouseOnJob, list?) -> [text]
 */
export function spouseWords(j, list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`)) {
  if (!j) return [];
  const span = (from, until, n) => (from === until ? `${from}` : n === 2 ? `${from} and ${until}` : `${from} to ${until}`);
  // "you" and "your" for the first adult Get started left unnamed (round 7): "your spouse's Medicare", "while you still work";
  // several people with you among them are "you" too ("you and Bo are 65 or over ... your Medicare")
  const many = (xs) => xs.length > 1, withYou = (xs) => xs.some(isYou);
  const whose = (xs) => (many(xs) ? (withYou(xs) ? "your" : "their") : nameOf(xs[0])), whom = (xs) => (many(xs) ? (withYou(xs) ? "you" : "them") : nameIn(xs[0]));
  return (j.parts ?? []).flatMap((p) => {
    const w = nameIn(p.worker);
    return [`In ${span(p.fromYear, p.untilYear, p.years)} ${list(p.names.map(nameIn))} ${many(p.names) || isYou(p.names[0]) ? "are" : "is"} 65 or over while ${w} still ${verbFor(p.worker, "works", "work")}: ${whose(p.names)} Medicare is counted. If a plan through ${nameOf(p.worker)} job covers ${whom(p.names)}, check the box on the Medicare page.`,
      // the worker is presumed (no pay and no Get started answer; fifth pass): said, as onJobWords does
      ...(p.presumedUntil ? [`No pay is listed for ${w} and Get started does not say ${w} ${verbFor(p.worker, "has", "have")} stopped work, so the plan takes ${w} as working until ${p.presumedUntil}.`] : [])];
  });
}

/**
 * Retirement settings' spending box, saved into the draft (fourth pass, 2026-11-02). `shown` is what the box showed
 * (compute's `figureMonthly`): while the figure is Get started's own (`guide.setup.retireAuto`), what the plan counts before
 * health cover. The same figure saved again keeps it Get started's (it goes on following today's bills; the saved figure stays
 * as it was); any other figure, or a blank, is the household's own: retireAuto off, and it is taken as typed, so a lower figure
 * lowers spending. -> nothing (changes the draft)
 */
export function saveSpendingFigure(draft, typed, shown) {
  // (fix round 1, 2026-11-11: a figure typed over Get started's own still holds the loans that figure held, `retireHeld`)
  const v = typed === "" || typed === undefined ? null : typed;
  draft.retirement = draft.retirement ?? {};
  const auto = draft.guide?.setup?.retireAuto === true;
  if (auto && v !== null && shown !== null && shown !== undefined && Math.abs(Number(v) - Number(shown)) < 0.005) return;
  if (auto) { draft.guide.setup.retireAuto = false; if (v !== null) draft.guide.setup.retireHeld = true; }
  if (v === null && draft.guide?.setup?.retireHeld) delete draft.guide.setup.retireHeld;
  // a figure typed while the page read today's bills (no figure, Expenses filled in) was those bills: it keeps the loans they
  // held (buildInputs, `spendingFrom`; left2 merge B1, 2026-11-11); cleared with the figure, or once a figure was already typed
  const wasExpenses = !auto && !(Number(draft.retirement.spendingMonthly) > 0) && (draft.expenses ?? []).length > 0;
  if (v === null) delete draft.retirement.spendingFrom;
  else if (wasExpenses) draft.retirement.spendingFrom = "expenses";
  draft.retirement.spendingMonthly = v;
  // typed here, it is the household's own figure even when it equals our guess: it stops being ours (spec S2; C3 review D8)
  clearGuess(draft, "retirement.spendingMonthly");
}

/** The health line the plan would add, for the page to say with the box ticked (the engine never sees it). */
function shownHealth(plan, today, b) {
  const I = b.inputs;
  const h = healthCover(plan, { today, retireYear: I.retireYear, endYear: I.endYear, people: I.people, works: workRule(plan, I.people, { today, retireYear: I.retireYear }), paidIds: b.health.paidBy?.ids ?? [], nowYear: I.startYear });
  return h.bridge || h.medicare ? { total: h.total, bridge: h.bridge, medicare: h.medicare } : null;
}

/** Is retirement checkable: every adult has a birth date and Social Security (a figure or a record on Social Security)
 * or said in Get started that they get none. Until then no page calls retirement short or on track. */
export function retirementKnown(plan, today = null) {
  const ss = plan?.retirement?.socialSecurity ?? {}, said = plan?.guide?.setup?.ss ?? {};
  const ad = (plan?.household?.people ?? []).filter((p) => p.role !== "dependent");
  return ad.length > 0 && ad.every((p) => p.birthDate && (Number(ss[p.id]?.monthlyAtFRA) > 0 || (ss[p.id]?.record ?? []).length > 0 || said[p.id] === "none" || ssOnIncome(plan, p.id, today)));
}

/** The plan's own answer to "are we saving enough?" for other pages: this page's verdict once retirement is checkable,
 * else null (Next best action, Benchmarks, the guide's "What would help" step and drawingAsPlanned read it, so they never
 * contradict it). With a stock, bond or cash return above its middle figure, the middle returns' answer when it is worse (L10;
 * README "A hopeful return never makes the answer better on its own"). -> { verdict, shortAge, affordable, spendingYearly,
 * onMiddle?: { returns, verdict, shortAge, affordable }, heldBack?: { returns, verdict, shortAge, affordable } } | null */
export function savingVerdict(plan, params = {}) {
  if (!retirementKnown(plan, params.today ?? null)) return null;
  let d = null;
  try { d = compute(plan, params); } catch { d = null; }
  if (!d?.ready) return null;
  const own = { verdict: d.verdict, shortAge: d.shortAge ?? null, affordable: d.affordable, spendingYearly: d.spendingYearly };
  const m = middleOf(d);
  if (!m) return own;
  // L10 (2026-11-13): a stock, bond or cash return above its middle figure never makes this answer better on its own: when the
  // middle returns' answer is worse, it is the one other pages get (`heldBack`: what the plan's own returns say); `onMiddle` always says it
  const onMiddle = { returns: m.returns, verdict: m.verdict, shortAge: m.shortAge ?? null, affordable: m.affordable };
  if (!middleWorse(d)) return { ...own, onMiddle };
  return { verdict: m.verdict, shortAge: m.shortAge ?? null, affordable: m.affordable, spendingYearly: d.spendingYearly, onMiddle,
    heldBack: { returns: returnsOf(d.inputs), verdict: d.verdict, shortAge: d.shortAge ?? null, affordable: d.affordable } };
}

/** Every adult has stopped working: the setup said "retired", or each is past their retirement age with no pay coming in
 * (salary, bonus or business on the Income page). The working-age rules (spend less than comes in, save 20%) do not apply. */
export function householdRetired(plan, params = {}) {
  const today = params.today ?? null;
  const adults = (plan?.household?.people ?? []).filter((p) => p.role !== "dependent");
  if (!adults.length || !today) return false;
  const said = plan?.guide?.setup?.status ?? {};
  let inc = null;
  try { inc = computeIncome(plan, { today }); } catch { inc = null; }
  const paid = (id) => (inc?.active ?? []).some((x) => x.personId === id && ["salary", "bonus", "business"].includes(x.type) && (Number(x.yearly) || 0) > 0);
  const ageNow = (p) => { if (!p.birthDate) return null; const [by, bm, bd] = p.birthDate.split("-").map(Number); const [ty, tm, td] = today.split("-").map(Number); return ty - by - (tm < bm || (tm === bm && td < (bd || 1)) ? 1 : 0); };
  // a retirement age left blank (the People page's default) is the plan's own, as the projection uses it (review 2026-11-02)
  const ra = (p) => (Number(p.retirementAge) > 0 ? Number(p.retirementAge) : Number(plan?.assumptions?.retirementAge ?? 65));
  return adults.every((p) => said[p.id] === "retired" || (!paid(p.id) && ageNow(p) !== null && ageNow(p) >= ra(p)));
}

/**
 * drawingAsPlanned(plan, { today }) -> { verdict, spendingMonthly, affordableMonthly } | null: a retired household living on
 * its savings as the plan intends (Will the money last? says it lasts: on track or tight). Then drawing from savings each
 * month is the plan working, not overspending: Next best action, Needs attention and Expenses say so instead of "cut".
 */
export function drawingAsPlanned(plan, params = {}) {
  if (!householdRetired(plan, params)) return null;
  const v = savingVerdict(plan, params);
  if (!v || v.verdict === "short") return null;
  return { verdict: v.verdict, spendingMonthly: v.spendingYearly / 12, affordableMonthly: v.affordable / 12 };
}

/**
 * Nothing saved for retirement is on file (no investments or retirement accounts, nothing being added, retirement still ahead) and the income alone does not
 * carry the spending: the plan cannot say the money runs out, only that it does not know yet (path part 3 review, UX 3: a
 * young renter who never mentioned retirement savings read "Runs out in 2065"). A plan whose income covers the spending
 * ("on track") is still a real answer, so it is not unknown.
 */
export function savingsUnknown(d) {
  if (!d || !d.ready || d.verdict === "on track") return false;
  const b = d.inputs?.balances ?? {};
  const invested = (b.taxable ?? 0) + (b.deferred ?? 0) + (b.free ?? 0);   // cash alone is not retirement savings
  const working = d.atRetirement && d.inputs && d.atRetirement.year > d.inputs.startYear;   // retirement is still ahead
  return !!working && !(invested > 0) && !(d.inputs?.contributions?.length);
}

/**
 * nothingSaved(plan) -> true when the person told us there is nothing saved and nothing going in, rather than told us nothing: a
 * 401(k), IRA or Roth on file (even at $0), or Get started's saving answer "None" (fix round 1, 2026-11-12, B4: with an empty 401(k)
 * on Net worth and "$0 every month" on Retirement contributions, the gated pages said "You haven't told us about retirement
 * savings"). The gate itself is savingsUnknown; this only picks its words. (Moved here from Goal seek, which re-exports it, so
 * every page that asks retirementUnknown gets the same words; whole-app sweep x3, 2026-11-16.)
 */
export function nothingSaved(plan) {
  return (plan?.accounts ?? []).some((a) => a && ["401k", "ira", "roth"].includes(a.type))
    || Object.values(plan?.guide?.setup?.saving ?? {}).some((x) => x && x.pct === 0);
}

/**
 * retirementUnknown(plan, { today }) -> { nothingSaved } | null: this page's own "We don't know yet" (savingsUnknown), for the pages
 * that run the plan their own way (Year by year, Chance the money lasts, If history repeated, Order of returns, How much to take
 * out, Financial independence, Stress tests, Tax year by year, Long-term care, How am I doing, the Timeline, the Retirement report).
 * Whole-app sweep x3 (2026-11-16): for a plan with nothing saved for retirement and nothing going in, Will the money last? said
 * "We don't know yet" while twelve pages said the money "runs out at 65". Worked out only when it can be true (nothing invested,
 * nothing going in, retirement still ahead): every other plan gets null without running the projection.
 */
export function retirementUnknown(plan, params = {}) {
  let b = null;
  try { b = buildInputs(plan, params); } catch { return null; }
  const I = b?.inputs;
  if (!I) return null;
  const bal = I.balances ?? {};
  if (((bal.taxable ?? 0) + (bal.deferred ?? 0) + (bal.free ?? 0)) > 0 || (I.contributions ?? []).length || !(I.retireYear > I.startYear)) return null;
  let d = null;
  try { d = compute(plan, params); } catch { return null; }
  return savingsUnknown(d) ? { nothingSaved: nothingSaved(plan) } : null;
}

/** The page's words for retirementUnknown, the same on every page that asks it (Goal seek and What matters most too); `what` is the
 * page's own question ("the chance the money lasts"). Two cases: told us nothing, or told us nothing is saved. Short, one "yet",
 * and the way on in a few words (fix round of the whole-app sweep x3, 2026-11-16: a 33-word sentence with two "yet"s, said word for
 * word on twelve pages). */
export function unknownWords(unknown, what) {
  const { sentence, next } = unknownParts(unknown, what);
  return `${sentence} ${next}`;
}
/** unknownWords in its two parts, for a page that says them apart (the Plan health score: the sentence as the part's words, the
 * way on as its fix): `sentence` (why we can't say) and `next` (what to do). */
export function unknownParts(unknown, what) {
  return unknown?.nothingSaved
    ? { sentence: `Nothing is saved for retirement, so we can't say ${what} yet.`, next: "Once you start saving, add it and we can answer." }
    : { sentence: `You haven't told us about retirement savings, so we can't say ${what} yet.`, next: "Add what you own and we can answer." };
}

// ---- the answer's words on Will the money last? (usability review 2026-11-26, uc/c1). Words only: no figure above moves -------

/**
 * roundShown(n) -> a projected figure as the page shows it: to the nearest $100 under $100,000, to the nearest $1,000 from
 * there (the rounding the bad-run figure already had; review j3-05: "$78,189" beside "$69,300" read as a different kind of
 * number). Screen only: compute and the spreadsheet keep the exact figure.
 */
export function roundShown(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return 0;
  const step = Math.abs(v) < 100000 ? 100 : 1000;
  return Math.round(v / step) * step || 0;
}

/** A month of spending as said in a sentence: to the nearest $10 ("about $2,550"). */
export const monthShown = (yearly) => Math.round((Number(yearly) || 0) / 120) * 10;

/**
 * Who stops work, and at what age, for the headline (review j3-01): the adults still working now (birth year + retire age after
 * this year), in the plan's order. -> { nobody, people: [{ id, name, age, year, guessed }], tail, guessed }
 * tail: " if you stop at 65" (one adult, or the first adult unnamed), " if Pat stops at 62 and Lee at 60", " if Pat and Lee
 * stop at 65" (the same age), "" when nobody works. guessed: an adult's age is the plan's own 65, not typed (`typed(id)`).
 */
export function stopWho(people = [], nowYear, typed = () => true) {
  const working = (people ?? []).filter((p) => Number.isFinite(p?.birthYear) && p.birthYear + p.retireAge > nowYear)
    .map((p) => ({ id: p.id, name: p.name, age: p.retireAge, year: p.birthYear + p.retireAge, guessed: !typed(p.id) }));
  if (!working.length) return { nobody: true, people: [], tail: "", guessed: false };
  const guessed = working.some((w) => w.guessed);
  if (working.length === 1) {
    const w = working[0];
    // one adult in the home is "you"; one of two still working is named
    const who = people.length === 1 || isYou(w.name) ? "you" : nameIn(w.name);
    return { nobody: false, people: working, tail: ` if ${who} ${verbFor(who === "you" ? undefined : w.name, "stops", "stop")} at ${w.age}`, guessed };
  }
  const [a, b] = working;
  const tail = a.age === b.age ? ` if ${nameIn(a.name)} and ${nameIn(b.name)} stop at ${a.age}`
    : ` if ${nameIn(a.name)} ${verbFor(a.name, "stops", "stop")} at ${a.age} and ${nameIn(b.name)} at ${b.age}`;
  return { nobody: false, people: working, tail, guessed };
}

/**
 * The headline with the age it is about (review j3-01, j4-02). `core` is the verdict as the page has always worked it out
 * ("The money lasts", "It lasts, just", "Runs out in 2051", "It lasts in most cases, not all", "Lasts in about 5 of 10
 * pretend futures", "Your spending moves with markets", "Nothing saved for retirement yet"); `stop` is stopWho(); d the answer.
 * Working: the core with " if you stop at 65", a run-out year said as an age ("Runs out at 88 if you stop at 65"; two people:
 * "Runs out when Pat is 88, if Pat stops at 62 and Lee at 60").
 * Nobody working: "Your money lasts past age 95" (two people: "Your money lasts until Ruth is 100"), "It lasts, just, to age 95",
 * "Runs short at 88" ("Runs short when Ruth is 88"); the chance verdicts as they are.
 */
export function headWords(core, d, stop) {
  const c = String(core ?? "");
  if (/^Nothing saved/.test(c) || /^Checking/.test(c)) return c;
  const first = d?.people?.[0] ?? null, two = (d?.people?.length ?? 0) > 1;
  const end = d?.atEnd?.age, short = d?.shortAge;
  const whose = (age, verb) => (two && first ? `${verb} ${nameIn(first.name) === "you" ? "you are" : `${nameIn(first.name)} is`} ${age}` : null);
  if (!stop || stop.nobody) {
    if (/^Runs out in \d{4}$/.test(c) && Number.isFinite(short)) return whose(short, "when") ? `Runs short ${whose(short, "when")}` : `Runs short at ${short}`;
    if (c === "The money lasts" && Number.isFinite(end)) return whose(end, "until") ? `Your money lasts ${whose(end, "until")}` : `Your money lasts past age ${end}`;
    if (c === "It lasts, just" && Number.isFinite(end)) return whose(end, "until") ? `It lasts, just, ${whose(end, "until")}` : `It lasts, just, to age ${end}`;
    return c;
  }
  const head = /^Runs out in \d{4}$/.test(c) && Number.isFinite(short) ? (whose(short, "when") ? `Runs out ${whose(short, "when")},` : `Runs out at ${short}`) : c;
  // ("It lasts in most cases, not all, if ...": a verdict with a comma of its own takes one before the age)
  return `${head}${/,/.test(head) && !/,$/.test(head) ? "," : ""}${stop.tail}`;
}

/**
 * The one sentence a person can repeat, its first half (review j3-04, j4-02 last part): what is spent a month, in the words of
 * where that figure comes from. retired: nobody works now; from: "typed" | "today" (taken from today's spending) | "list"
 * (the Expenses list said to be everything).
 *   "You plan to spend about $2,550 a month."              (a figure typed)
 *   "You plan to spend about $2,550 a month, what you spend today."
 *   "You spend about $2,550 a month today."                (retired, from today's spending)
 */
export function spendWords(monthly, { retired = false, from = "typed", money = (n) => `$${Math.round(n).toLocaleString("en-US")}` } = {}) {
  const m = money(monthly);
  if (retired && from !== "typed") return `You spend about ${m} a month today.`;
  if (from === "today") return `You plan to spend about ${m} a month, what you spend today.`;
  if (from === "list") return `You plan to spend about ${m} a month, from your Expenses list.`;
  return `You plan to spend about ${m} a month.`;
}
/**
 * Its second half: the most the money pays a month even in a bad run of years (monthly null: it does not last even then).
 * `planned`: the month the first half said; when the bad-run figure is below it the sentence warns instead of reassuring
 * (critic of uc/c1, P9: "Even ... could pay about $6,600" under a plan of $7,000 read as good news):
 *   "In a bad run of years your money could pay only about $6,600 a month, $400 less than you plan."
 * The shortfall is the difference of the two figures as shown, so a person who subtracts them gets the same number.
 */
export const badRunWords = (monthly, money = (n) => `$${Math.round(n).toLocaleString("en-US")}`, planned = null) => {
  if (!(Number(monthly) > 0)) return "Even in a bad run of years the money does not last to the end of the plan.";
  const gap = Number(planned) > 0 ? Math.round(Number(planned)) - Math.round(Number(monthly)) : 0;
  return gap > 0
    ? `In a bad run of years your money could pay only about ${money(monthly)} a month, ${money(gap)} less than you plan.`
    : `Even in a bad run of years your money could pay about ${money(monthly)} a month.`;
};
/** What that half says while its figure is being worked out (round 2 of uc/c1, N1: "could pay about  a month" stood with a
 * grey bar for the figure, which read as a hole): never a sentence with a figure missing. */
export const BAD_RUN_WAIT = "What your money could pay in a bad run of years is being worked out.";

/**
 * Health insurance said once, as its own line (review j3-06: "on top of health insurance" three times on one screen):
 * "Health insurance comes on top: about $480 a month before 65." / "...: Medicare, about $240 a month from 65." / "" when the
 * plan adds none (included in the spending, or nothing to add). Months rounded to $10, the first part's range. "Comes on top"
 * (usability review ut/t4, j3-28: "counted separately" did not say whether "could pay about $X a month" already took it off):
 * the bad-run figure is spending before health insurance; tests/ut-t4-money-lasts-words.test.mjs proves it on Pat and Lee.
 */
export function healthOnceWords(h, money = (n) => `$${Math.round(n).toLocaleString("en-US")}`) {
  if (!healthAdded(h)) return "";
  const around = (n) => money(Math.round(n / 10) * 10);
  // a wide range is said by its top ("up to about $2,730"): "about $90 to $2,730" told a person nothing (critic of uc/c1, P15a)
  const range = (lo, hi) => (hi > lo * 1.25 ? `up to about ${around(hi)}` : `about ${around(lo)}`);
  const b = h.bridge?.parts?.[0] ?? h.bridge ?? null, m = h.medicare ?? null;
  if (b && Number.isFinite(b.monthlyLow)) return `Health insurance comes on top: ${range(b.monthlyLow, b.monthlyHigh)} a month before 65.`;
  if (m && Number.isFinite(m.monthlyLow)) return `Health insurance comes on top: Medicare, ${range(m.monthlyLow, m.monthlyHigh)} a month from 65.`;
  return "Health insurance comes on top of these figures.";
}

/**
 * lowPoint(d) -> { year, real } or null (usability review ut/t4, j3-05: on Pat and Lee both at 62 the line dipped and climbed
 * again, and nothing said how low it went). Among the retired rows, the one with the least savings in today's dollars; said only
 * when it is a dip: after the retirement year, before the last year, above 0 and below the savings at retirement. A line that
 * only falls (its lowest is the last year), only rises (its lowest is the retirement year) or runs out (the headline says so)
 * says nothing new, so null.
 */
export function lowPoint(d) {
  const r = d?.atRetirement, end = d?.atEnd;
  if (!r || !end) return null;
  let low = null;
  for (const row of d.rows ?? []) if (row.retired && Number.isFinite(row.totalReal) && (!low || row.totalReal < low.totalReal)) low = row;
  if (!low || !(low.year > r.year) || !(low.year < end.year) || !(low.totalReal > 0) || !(low.totalReal < r.totalReal)) return null;
  return { year: low.year, real: low.totalReal };
}

/** How long the plan runs, in ages (review j4-02): "We plan to age 95 (the year 2049)."
 * (the year 2062)." / two people: "We plan until Pat is 97, Lee 95 (2062)." from the last row's ages. */
export function planToWords(d) {
  const last = d?.rows?.at?.(-1);
  if (!last) return "";
  const ages = last.ages ?? [], ppl = d.people ?? [];
  if (ppl.length < 2) return `We plan to age ${ages[0]} (the year ${last.year}).`;
  const a = nameIn(ppl[0].name), b = nameIn(ppl[1].name);
  return `We plan until ${a === "you" ? "you are" : `${a} is`} ${ages[0]}, ${b} ${ages[1]} (${last.year}).`;
}

/**
 * What starting to save would grow to (review j1-retire-nonanswer), in today's dollars: `monthly` set aside every month from now
 * until retirement, `years` from now, growing at the plan's own mix of stocks and bonds after prices rise.
 *   real rate r = (1 + s * stocks + (1 - s) * bonds) / (1 + inflation) - 1   (s: the plan's share in stocks now)
 *   value = 12 * monthly * ((1 + r)^years - 1) / r                       (a year's saving put in at each year's end)
 * The ordinary future value of an annuity (any finance text; e.g. Brealey, Myers and Allen, "Principles of Corporate Finance",
 * chapter 2). -> dollars, rounded as the page shows a projected figure (roundShown); 0 for no years.
 */
export function startSaving({ monthly = 100, years = 0, stocks = 0.07, bonds = 0.04, inflation = 0.03, share = 0.7 } = {}) {
  const n = Math.max(0, Math.floor(Number(years) || 0));
  const yearly = 12 * (Number(monthly) || 0);
  if (!n || !(yearly > 0)) return 0;
  const nominal = share * stocks + (1 - share) * bonds;
  const r = (1 + nominal) / (1 + inflation) - 1;
  const value = Math.abs(r) < 1e-12 ? yearly * n : yearly * (Math.pow(1 + r, n) - 1) / r;
  return roundShown(value);
}
/** The sentence for a plan with nothing saved for retirement: "At 24 that is common. $100 a month from now would be about
 * $X at 65 in today's dollars." (the first part only under 35). */
export function startWords({ age, stopAge, monthly, value, money = (n) => `$${Math.round(n).toLocaleString("en-US")}` }) {
  const common = Number.isFinite(age) && age < 35 ? `At ${age} that is common. ` : "";
  return `${common}${money(monthly)} a month from now would be about ${money(value)} at ${stopAge} in today's dollars.`;
}
/** The chips under that sentence: $50, $100 and $200 a month. */
export const START_CHIPS = Object.freeze([50, 100, 200]);
/** The ages "Stop work at" offers (review j3-02): 60, 62, 65 and 67 with the age the plan uses now, each after the person's age
 * now, low to high. -> [{ value, label }] ("65 (now)"). */
export function stopChips(now, ageNow) {
  let list = [...new Set([60, 62, 65, 67, now].filter((a) => Number.isFinite(a) && a > ageNow))].sort((x, y) => x - y);
  // past 67 the usual ages are gone: the years after the plan's own instead, so there is something to try (critic G3: "70 (now)"
  // stood alone beside "Type my own")
  if (list.length < 3 && Number.isFinite(now)) list = [...new Set([...list, now + 1, now + 2, now + 3])].filter((a) => a > ageNow && a <= 80).sort((x, y) => x - y).slice(0, 4);
  return list.map((a) => ({ value: a, label: a === now ? `${a} (now)` : String(a) }));
}

/**
 * The waiting headline while a plan (or a try) is checked against bad years (review j3-03, p8-proj-checking): it names the
 * question and the ages it is about, with no dots (Goal seek's rule, p12-01). `stop` is stopWho(). "Checking whether the money
 * lasts if Pat and Lee stop at 65"; nobody working: "Checking whether the money lasts to the end".
 */
export function checkingWords(stop) {
  if (!stop || stop.nobody || !stop.tail) return "Checking whether the money lasts to the end";
  return `Checking whether the money lasts${stop.tail}`;
}

/**
 * The spending part of a try's "Trying:" line (review j3-01): the total a month tried, and how far it is from now, on the two
 * figures as shown (Math.round of each). "spending $800 a month, $1,750 less than now"; "spending $3,050 a month, $500 more
 * than now"; "spending $2,550 a month, the same as now". The figure is before health insurance, as the box's own is.
 */
export function spendTryWords(tried, base, money) {
  const t = Math.round(Number(tried) || 0), b = Math.round(Number(base) || 0), diff = t - b;
  const tail = diff === 0 ? "the same as now" : `${money(Math.abs(diff))} ${diff > 0 ? "more" : "less"} than now`;
  return `spending ${money(t)} a month, ${tail}`;
}

/**
 * A total typed far under today's that may have been meant as an extra (review j3-01: "+$500" chips beside a box that takes the
 * total; Pat typed 800 meaning $800 more). base + tried when 0 < tried < base / 2 and base + tried is at most the ceiling, else
 * null. Only an offer: the figure typed is still the one tried.
 */
export function meantMore(tried, base, ceiling = 100000) {
  const t = Number(tried), b = Number(base);
  if (!Number.isFinite(t) || !Number.isFinite(b)) return null;
  if (!(t > 0 && t < b / 2)) return null;
  return b + t <= ceiling ? b + t : null;
}
