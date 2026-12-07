// modules/overview/plan/compute.js -- PURE. "Your plan": the end of the path (overview/guide's "plan" journey). Every row quotes
// the function the result page uses for its own top answer, so B and the page never disagree; this file works out no money of
// its own. No heavy simulation runs here: the Monte Carlo, the stress tests, goal seek and the health score stay on their own
// pages (test: this file imports none of them). Life-needs is the one heavy-marked compute used: Next best action already
// pays for it.
import { standing, retirementGap, retireGuessAsk } from "../setup/compute.js";
import { answerFor } from "../quick/compute.js";
import { protectionGaps, sayName, twoFigures } from "../../insurance/life-needs/compute.js";
import { firstYear } from "../../retirement/withdrawal-strategy/compute.js";
import { thisYear as rmdThisYear } from "../../retirement/rmd/compute.js";
import { rmdStartYear } from "../../../core/math/rmd.js";
import { compute as goalsOf } from "../../goals/goals/compute.js";
import { compute as nextBest, spareRange } from "../next-best-action/compute.js";
import { goalsBehind } from "../alerts/compute.js";
import { compute as houseOf } from "../../goals/house/compute.js";
import { compute as educationOf } from "../../goals/education/compute.js";
import { checkInDue, nextMonth, monthLabel } from "../monthly-review/compute.js";
import { guessesInUse } from "../../../core/estimate/index.js";
import { money as fmtMoney } from "../../../core/format.js";
import { pathSummary, resultOrder, PATH_ID } from "../guide/compute.js";
import { overTarget, monthsNear } from "../../../core/words.js";
import { ACCOUNT_TYPES } from "../../balance/net-worth/compute.js";
import { goalsWords, guessedGoals, guessList, notCounted, monthYear, smallChangesHelp, notStartedGoal, taxFromPay } from "./words.js";
import { compute as payoffOf, offer as payoffOffer } from "../../debt/payoff/compute.js";
import { calmHeadline } from "../dashboard/compute.js";
const setupFocus = (plan) => (Array.isArray(plan?.guide?.setup?.focus) ? plan.guide.setup.focus : []);
import { savingVerdict } from "../../retirement/projection/compute.js";
import { compute as federalOf, partnersAnswer } from "../../taxes/federal/compute.js";
import { fullSteps } from "../../taxes/withholding/compute.js";

export const GROUP_TITLES = ["Right now", "Family and retirement", "Goals and this year's tax"];
/**
 * A group's heading follows the rows under it (p1-30, j1-words 5): "Family and retirement" for one adult with no life
 * insurance row is "Retirement"; "Goals and this year's tax" with no goal is "This year's tax", with no tax row "Goals".
 */
export function groupTitle(title, rows) {
  const has = (keys) => rows.some((r) => keys.includes(r.key));
  if (title === GROUP_TITLES[1]) return has(["protect"]) ? (rows.some((r) => r.key !== "protect") ? title : "Family") : "Retirement";
  if (title === GROUP_TITLES[2]) return has(["goals", "home", "college"]) ? (has(["taxes"]) ? title : "Goals") : "This year's tax";
  return title;
}
/** How many of our guesses Your plan lists before pointing at the page with all of them. */
export const GUESSES_SHOWN = 3;
/** A value longer than this goes into the sentence, and the right side of the row shows only the chevron. */
export const VALUE_MAX = 14;

const lower = (t) => (t ? t.charAt(0).toLowerCase() + t.slice(1) : t);
// a phrase that starts with a person's name keeps its capital ("Bo owes about $1,785", never "bo owes"; filing separately)
const startsWithName = (t, plan) => (plan?.household?.people ?? []).some((p) => p.name && String(t).startsWith(`${p.name} `));
const cap = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
const num = (n) => String(Math.round(n * 10) / 10);
/** Months as the cushion page says them: whole months, one decimal only under 2 (design log 2026-09-15). */
const join = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const guessed = (line) => (/guess/i.test(line) ? line : `${line} Partly our guesses.`);

/** The sources a row may quote, each worked out once and only when a row asks. */
function sources(plan, today, passedKeys = []) {
  const memo = {};
  const once = (k, fn) => () => (k in memo ? memo[k] : (memo[k] = (() => { try { return fn(); } catch { return null; } })()));
  const cur = plan?.meta?.currency ?? "USD";
  return {
    today, cur, plan, passed: (k) => passedKeys.includes(k), money: (n) => fmtMoney(Math.round(Number(n) || 0), cur),
    st: once("st", () => standing(plan, { today })),
    debt: once("debt", () => answerFor("debt", plan, { today })),
    retire: once("retire", () => answerFor("retire", plan, { today })),
    fit: once("fit", () => savingVerdict(plan, { today })),
    taxes: once("taxes", () => answerFor("taxes", plan, { today })),
    gaps: once("gaps", () => protectionGaps(plan, { today })),
    first: once("first", () => firstYear(plan, { today })),
    rmd: once("rmd", () => rmdThisYear(plan, { today })),
    goals: once("goals", () => goalsOf(plan, { today })),
    nba: once("nba", () => nextBest(plan, { today })),
    house: once("house", () => houseOf(plan, { today })),
    college: once("college", () => educationOf(plan, { today })),
    gap: once("gap", () => retirementGap(plan)),
    // two unmarried partners (taxes/federal taxInputs `partners`): each one's own return, never one April figure (j2-F35)
    partners: once("partners", () => {
      const f = federalOf(plan, { today });
      if (!f.partners) return null;
      const rets = f.partners.separate ? fullSteps(plan, f, { today }).returns : null;
      return { year: f.year, each: Array.isArray(rets) && rets.length > 1 ? rets.map((x) => ({ name: x.name, tax: Number(x.total) || 0 })) : null };
    }),
  };
}

/**
 * What a row is waiting for, named from what is on file (review 2026-11-11 N1: "needs your pay and spending" with the pay on
 * file, "needs your ages and savings" beside a birth date and $429k). Each asks for the things in `want` that are missing, in
 * that order, and links to the first; with none missing it falls back to `fallback`. PURE.
 */
const SETUP = (screen) => `#/overview/setup/${screen}?back=done&from=plan`;
export function missingFor(plan, want, fallback) {
  const L = (k) => (Array.isArray(plan?.[k]) ? plan[k] : []);
  const adults = (plan?.household?.people ?? []).filter((p) => p.role !== "dependent");
  const have = {
    pay: L("income").length > 0,
    spending: L("expenses").length > 0,
    cash: L("accounts").some((a) => ["checking", "savings", "cash"].includes(a.type)),
    savings: L("accounts").some((a) => { const t = ACCOUNT_TYPES[a.type]; return t && t.side === "asset" && (t.liquid || t.invested) && (Number(a.balance) || 0) > 0; }),
    ages: adults.length > 0 && adults.every((p) => p.birthDate),
  };
  const WORDS = { pay: ["your pay", SETUP("money")], spending: ["your spending", SETUP("spend")], cash: ["your savings", SETUP("have")], savings: ["your savings", SETUP("have")], ages: ["your ages", "#/household/people"] };
  const gone = want.filter((k) => !have[k]);
  if (!gone.length) return fallback;
  // "your pay and spending": one "your" for the list
  const words = [...new Set(gone.map((k) => WORDS[k][0]))].map((w, i) => (i ? w.replace(/^your /, "") : w));
  return { what: words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}` : words[0], href: WORDS[gone[0]][1] };
}

/**
 * When work stops, for the retirement verdict (j3-01): -> { words: "if you stop at 65" | "if you both stop at 65" | "if Pat
 * stops at 62 and Lee at 60" | "if Sam stops at 70", age, guessed (no age on file for anyone still to stop: the plan's usual
 * age) } | null when nobody is still to stop. Someone is still to stop when they have a birth date, are not marked retired,
 * have pay on the Income page (a salary, bonus or business in their name; an unnamed one is the adult marked "Me"), and are
 * younger than their stop age on `today` (critic b3-P5: "if Ruth stops at 62" was said of a 72-year-old). With two adults
 * and only one still to stop, that one is named.
 */
export function stopWords(plan, today = null) {
  const planAge = Number(plan?.assumptions?.retirementAge ?? 65), status = plan?.guide?.setup?.status ?? {};
  const adults = (plan?.household?.people ?? []).filter((p) => p && p.role !== "dependent");
  const ageOf = (p) => (Number(p.retirementAge) > 0 ? Number(p.retirementAge) : planAge);
  const pay = (Array.isArray(plan?.income) ? plan.income : []).filter((x) => ["salary", "bonus", "business"].includes(x?.type) && Number(x.amount) > 0 && (!today || !x.endDate || String(x.endDate) >= today));
  const hasPay = (p) => pay.some((x) => x.personId === p.id || (x.personId == null && p.role === "self"));
  const yearsOn = (p) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(p.birthDate ?? "")), t = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(today ?? "")); if (!m || !t) return null; return Number(t[1]) - Number(m[1]) - (t[2] + t[3] < m[2] + m[3] ? 1 : 0); };
  const working = adults.filter((p) => p.birthDate && status[p.id] !== "retired" && !p.retired && hasPay(p) && !((yearsOn(p) ?? -1) >= ageOf(p)));
  if (!working.length) return null;
  const guessed = working.every((p) => !(Number(p.retirementAge) > 0));
  const ages = working.map(ageOf), same = ages.every((x) => x === ages[0]);
  const nm = (p) => (p.name && p.name !== "Me" ? p.name : null);
  const words = working.length === 1 ? (adults.length > 1 && nm(working[0]) ? `if ${nm(working[0])} stops at ${ages[0]}` : `if you stop at ${ages[0]}`) : same ? `if you both stop at ${ages[0]}`
    : working.every(nm) ? `if ${nm(working[0])} stops at ${ages[0]} and ${nm(working[1])} at ${ages[1]}` : `if you stop at ${ages[0]} and ${ages[1]}`;
  return { words, age: same ? ages[0] : null, guessed };
}

/**
 * One short line under a move on Your plan, written for it (critic b3-P7: the first sentence cut off Bea's withdrawal and Jo's
 * life insurance, and repeated the match title). -> string | null. A required withdrawal for two people: both amounts; life
 * insurance on two people: both shortfalls; the employer match: what to do if there is one; the left-over that holds across our
 * guesses (`holds`): that it does; else the first sentence of Get started's own words.
 */
export function moveHelp(m, { holds = false } = {}) {
  const t = String(m?.detail ?? "").trim();
  if (!t) return null;
  const sentences = t.split(/(?<=[.!?])\s+(?=[A-Z])/);
  if (/employers? adds? money when/.test(m.title ?? "")) return "If they do, put in enough to get every dollar of it.";
  if (/^Get all of your employer's match/.test(m.title ?? "")) return "Put in at least enough to get every dollar of it.";
  if (/^Type what you really spend/.test(m.title ?? "") && holds && /our guesses/.test(t)) {
    const amt = /about (\$[\d,]+) spare/.exec(t)?.[1];
    return `${amt ? `About ${amt} is left by our guesses, and` : "By our guesses"} some is still left even if you spend a good deal more. Type yours to make it exact.`;
  }
  // two people's required withdrawals: "Al: at least $16,260. Bea: at least $16,260. Both by December 31."
  const rmd = sentences.map((s) => /^([A-Z][\w' -]*?): take at least (\$[\d,]+)[^.]* by ([A-Z][a-z]+ \d+)\.$/.exec(s)).filter(Boolean);
  if (rmd.length > 1) return `${rmd.map((x) => `${x[1]}: at least ${x[2]}`).join(". ")}. ${rmd.every((x) => x[3] === rmd[0][3]) ? `Both by ${rmd[0][3]}.` : ""}`.trim();
  // life insurance: each person's shortfall ("If Sam died this year, ... about $140,000 short"), said short
  const life = sentences.map((s) => /^If ([A-Z][\w' -]*?) died (this year|today|in \d{4}), (.+?) would (?:be|need) about (\$\d[\d,]*\d)/.exec(s)).filter(Boolean);
  if (life.length > 1) return `About ${life[0][4]} short if ${life[0][1]} died this year, about ${life[1][4]} if ${life[1][1]} did.`;
  if (life.length === 1 && /would need about/.test(sentences[0]) && /most in any year/.test(sentences[0])) return `If ${life[0][1]} died, ${life[0][3]} could be up to about ${life[0][4]} short.`;
  return sentences[0];
}

const open = (what, href) => ({ status: "open", value: "Not yet", line: `Not worked out yet: needs ${what}.`, needs: what, fixHref: href ?? null, figure: null });

/** One builder per row key: -> { value, line, short?, status, guessed?, mostlyGuessed?, figure, note?, needs?, fixHref?, href? }. */
const ROW = {
  net(S, plan) {
    const st = S.st();
    if (!st || st.netWorth === null) return open("what you have and what you owe", "#/overview/setup/have?back=done&from=plan");
    const g = !!st.netWorthGuessed;
    const line = `You own ${S.money(st.assets)} and owe ${S.money(st.liabilities)}.`;
    return { value: S.money(st.netWorth), line: g ? guessed(line) : line, status: g || st.netWorth < 0 ? "calm" : "ok", guessed: g, mostlyGuessed: g, figure: st.netWorth };
  },
  month(S) {
    const st = S.st();
    if (st && st.spare === null && st.spendGuessed?.rows > 0) {
      // the Expenses step just showed the guessed spending: say it, and say what is missing, so the row never seems to lose that page
      const r = { ...open("your pay", "#/overview/setup/money?back=done&from=plan"), value: null };
      return { ...r, line: `Spending is our guess (about ${S.money(Math.round(st.spendGuessed.rows / 10) * 10)} a month). Add your pay to see what is left.` };
    }
    if (!st || st.spare === null) { const m = missingFor(S.plan, ["pay", "spending"], { what: "your pay and spending", href: SETUP("money") }); return open(m.what, m.href); }
    const amt = Math.abs(Math.round(st.spare));
    const word = st.spare < 0 ? "short" : "spare";
    // one rounding for this figure on Your plan: whole dollars, as the Dashboard shows it (j1-leftover-figures: "$345" on one
    // page and "about $350" on the next); what the person chose that the figure already takes off is named once, in the sentence
    const after = st.debtExtra > 0 ? `tax, bills, saving and the ${S.money(st.debtExtra)} a month extra on ${st.debtOn ?? "your debts"}` : "tax, bills and saving";
    // what it waits for, by setup's standing().spareWaitsOn (critic M1; hand-off C2): the spending, the pay, or both; with the
    // pay ours, the row opens the pay question
    if (st.spareWaits) {
      // resting on our guesses, the figure is to the nearest $10, as the Dashboard, Get started's done page and Next best action
      // say it ("about $600 spare"; critic b3-P4: $604 here and $600 on the next page)
      const amt10 = Math.round(amt / 10) * 10;
      const on = st.spareWaitsOn ?? "spending", about = `about ${S.money(amt10)} ${word}`;
      const line = on === "pay" ? `Your pay is our guess for now, so this waits for yours. With our guess, ${about}.`
        : on === "both" ? `Your pay and most of your spending are our guesses for now, so this waits for yours. With our guesses, ${about}.`
        : `Most of your spending is our guesses, so this waits for yours. With our guesses, ${about}.`;
      // the answer is the same at both ends of our guesses' usual range (spec 8.2's measure, Next best action's spareRange): say it
      // as an "about" figure resting on our guesses, never held back (j1-verdict-gate; docs/OPTIONAL.md: a range that does not
      // cross the line gives the verdict)
      let holds = false;
      if (on === "spending" && st.spare > 5) { try { const r = spareRange(S.plan, S.today, true); holds = !!r && !r.crosses && r.low > 5; } catch { holds = false; } }
      if (holds) return { value: `${S.money(amt10)} a month`, line: `About ${S.money(amt10)} is left each month after ${after}, by our guesses of your spending. Even if you spend a good deal more than we guessed, some is still left.`, status: "ok", short: `about ${S.money(amt10)} left each month`, guessed: true, holds: true, figure: st.spare };
      return { value: null, line, status: "calm", guessed: true, mostlyGuessed: true, figure: st.spare, ...(on === "spending" ? {} : { href: SETUP("money") }) };
    }
    if (st.drawing) return { value: `${S.money(-st.spare)} a month`, line: `About ${S.money(-st.spare)} a month comes from your savings, as planned.`, status: "calm", guessed: !!st.spendGuessed, figure: st.spare };
    if (st.bank) return { value: null, line: `By your plan, about ${S.money(amt)} is left each month. Your bank shows about ${S.money(Math.round(st.bank.gap / 10) * 10)} a month more going out.`, status: "warn", short: "your bank shows more going out than your plan lists", guessed: !!st.spendGuessed, figure: st.spare };
    if (st.spare >= 0) return { value: `${S.money(amt)} a month`, line: `About ${S.money(amt)} is left each month after ${after}.`, status: "ok", short: `about ${S.money(amt)} left each month`, guessed: !!st.spendGuessed, figure: st.spare };
    return { value: `${S.money(amt)} short`, line: `About ${S.money(amt)} more goes out than comes in each month.`, status: "warn", short: `about ${S.money(amt)} short each month`, guessed: !!st.spendGuessed, figure: st.spare };
  },
  debts(S) {
    const a = S.debt();
    if (!a) return open("your loans and cards", "#/balance/net-worth");
    const st = S.st();
    const g = (st?.guessed ?? []).some((x) => x.rate !== null);
    const words = a.status === "warn" ? `${a.headline}. ${a.line}` : `${a.headline}: ${a.line}`;
    // the date says what it counts (j1-order): Pay off debts' plain case, at today's payments; the better date, with the
    // spare money on it, sits on the debt move below. Payments under the interest: said as that, never "this plan never ends"
    // inside "In short", which read as if the whole plan never ends
    const short = a.status === "warn" && /never ends/i.test(a.headline) ? "your debt payments don't cover the interest" : `${lower(a.headline)} at what you pay now`;
    return { value: null, line: g ? `${words} Some rates are our guesses.` : words, status: a.status === "warn" ? "warn" : "ok", short, guessed: g, figure: a.headline };
  },
  cushion(S) {
    const st = S.st();
    const note = "Cash set aside for a lost job or a big repair.";
    if (!st || st.runway === null) { const m = missingFor(S.plan, ["spending", "cash"], { what: "your spending and savings", href: SETUP("spend") }); return { ...open(m.what, m.href), note }; }
    const target = st.runwayTarget ?? 6, months = monthsNear(st.runway, target);   // 5.7 of 6 is "5.7 months", never "6 months" (review N3)
    // the bills are mostly our guesses: the page says how many months is not known yet, so this row gives no bare figure
    if (st.runwayWaits) return { value: null, line: st.runway < 0.05 ? "Not known yet: it needs your own bills and the cash you have. Type them to find out." : `By our guesses of your bills, about ${months}. How many it really is isn't known yet: type your bills to find out.`, status: "calm", guessed: true, mostlyGuessed: true, figure: st.runway, note };
    // above the months aimed for (checked before "ok": it is always ok then): "17.9 months, well over the 6 you want", never "18 of 6 months" (follow-up B4)
    const over = overTarget(st.runway, target);
    if (over) return { value: months, line: `Cash for ${months} of the bills you have to pay, ${over}.`, status: "ok", short: `cash for ${months}, ${over}`, figure: st.runway, note };
    if (st.runwayStatus === "ok") return { value: months, line: `Cash for ${months} of the bills you have to pay. You're covered.`, status: "ok", short: `cash for ${months}`, figure: st.runway, note };
    if (st.cushionLater) return { value: months, line: `Enough for now; build it to ${target} months once the costly debt is paid.`, status: "calm", figure: st.runway, note };
    // no cash at all is said in words, never "about 0 months" (wording follow-up, verify)
    if (st.runway < 0.05) return { value: months, line: `No cash set aside yet for the bills you have to pay. Aim for ${target} months.`, status: st.runwayStatus === "bad" ? "bad" : "warn", short: `no cash set aside for bills yet (the aim is ${target} months)`, figure: st.runway, note };
    return { value: months, line: `Cash for about ${months} of the bills you have to pay. Aim for ${target}.`, status: st.runwayStatus === "bad" ? "bad" : "warn", short: `about ${months} of bills in cash (the aim is ${target} months)`, figure: st.runway, note };
  },
  protect(S, plan) {
    if (plan?.guide?.journeys?.[PATH_ID]?.none?.protect) return { value: null, line: "You said no one depends on your pay.", status: "ok", figure: 0 };
    const gaps = S.gaps();
    // before the cover step is passed, a clean result rests on what we assumed: grey and "not checked yet", never a green verdict
    if (!gaps || !gaps.length) return S.passed("protect") ? { value: null, line: "If an earner died, your family would be all right.", status: "ok", figure: 0 }
      : { value: null, line: "Not checked yet: the life insurance step looks at this with you.", status: "calm", figure: 0 };
    const rough = gaps.some((g) => g.rough);
    const amt = (g) => S.money(g.rough ? twoFigures(g.gap) : g.gap);
    const parts = gaps.map((g, i) => (i === 0 ? `${cap(sayName(g.name))} would need about ${amt(g)} more life insurance` : `${sayName(g.name)} about ${amt(g)}`));
    const total = gaps.reduce((t, g) => t + g.gap, 0);
    return { value: null, line: `${join(parts)}.`, status: rough ? "calm" : "warn", short: `life insurance about ${S.money(rough ? twoFigures(total) : total)} short`, guessed: rough, mostlyGuessed: rough, figure: total };
  },
  retire(S) {
    const a = S.retire(), st = S.st();
    if (!a) { const g = S.gap(); if (g) return open(g.what, `#/${g.go.join("/")}`); const m = missingFor(S.plan, ["spending", "savings"], { what: "your Social Security", href: "#/retirement/social-security" }); return open(m.what, m.href); }
    // no retirement savings on file: calm and "not known yet", never "runs out"; it is not a gap that holds the plan unfinished
    if (a.verdict === "unknown") return { value: "Not known yet", line: a.line, status: "calm", figure: a.headline, fixHref: "#/balance/net-worth" };
    const g = !!st?.retireGuessed;
    // the age the verdict is about (j3-01): "The money lasts if you stop at 65", "(our guess)" while no age is on file (Get
    // started stores the plan's usual age as no age, so 65 picked there reads as ours too: said in the README)
    const stop = stopWords(S.plan, S.today);
    // one wording for the row and "In short" (critic b3-P6, b3-G3): "The money only just lasts if you both stop at 65", never
    // "It lasts, just if"; running out: "Runs out at 67 (you stop at 65)", and when the ages are the same, "Runs out the year you
    // stop, at 65", never "Runs out at 65 if you stop at 65"
    const stopAt = stop?.age ?? null;
    // an age nobody typed is the plan's usual one, said in the words (critic b3-P10: "(our guess)" on an age Get started showed)
    if (stop?.guessed) stop.words = `${stop.words}, the usual age`;
    const runs = !stop ? `runs out at ${a.shortAge}` : stopAt !== null && Number(a.shortAge) === stopAt ? `runs out the year ${stop.words.replace(/^if /, "").replace(/ stops? at \d+(, the usual age)?$/, (m) => (/stops/.test(m) ? " stops" : " stop"))}, at ${stopAt}`
      : `runs out at ${a.shortAge} (${stop.words.replace(/^if /, "")})`;
    const verdict = a.verdict === "on track" ? `the money lasts${stop ? ` ${stop.words}` : ""}` : a.verdict === "tight" ? `the money only just lasts${stop ? ` ${stop.words}` : ""}` : runs;
    const value = verdict.charAt(0).toUpperCase() + verdict.slice(1);
    // "the money only just lasts", never "the money lasts, just and you owe ..." inside the In short list (final check, 2026-11-07)
    const short = verdict;
    // the page's sentence, without its "(Will the money last? shows how much less)" pointer: that is a page title, not plain words
    const base = String(a.line).replace(/\s*\([^()]*(?:shows how much less|see the Will the money last\? page)\)/, "");
    const line = g ? `${base} ${retireGuessAsk(st).line}` : base;
    // (an answer that stands without the Social Security not in yet, whose line ends "Sam's Social Security is not counted yet.":
    // a way to add it beside the row, which opens Will the money last?; z1 fix round, critic P2)
    // an age nobody typed is the plan's usual one: said as that, not as a guess of ours (critic b3-P10)
    return { value, line, status: g ? "calm" : a.verdict === "on track" ? "ok" : a.verdict === "tight" ? "warn" : "bad", short, guessed: g, mostlyGuessed: g, figure: a.headline, ...(a.withoutSs ? { add: { words: "Add it", href: "#/retirement/social-security" } } : {}) };
  },
  "fix-retire"(S) {
    // no retirement savings on file: there is nothing to improve yet, so the way forward is to add them (path review UX 2)
    if (S.retire?.()?.verdict === "unknown") return { value: null, line: "Add your retirement savings first, then we can show what would help.", status: "calm", figure: null, fixHref: "#/balance/net-worth" };
    // check before fix (retirement spec D1, L12): the row opens Will the money last? at "What this answer rests on" (?check=1);
    // "a few changes" only when they would do it (the plan carries 85% or more of the spending: smallChangesHelp), else the gap
    // is big enough that a number may be off
    const small = smallChangesHelp(S.fit());
    return { value: null, line: small ? "A few changes would make it last, like working a little longer or spending a little less. Check the numbers it rests on first, then see them." : "The gap is big, so check the numbers the answer rests on first: one may be off. Then see what would help.", status: "calm", figure: null, href: "#/retirement/projection?check=1&from=plan" };
  },
  "take-out"(S) {
    const f = S.first();
    if (!f) { const m = missingFor(S.plan, ["ages", "savings", "spending"], { what: "your ages and savings", href: "#/household/people" }); return open(m.what, m.href); }
    if (f.fromSavings < 1) return { value: null, line: `This year, nothing needs to come out of savings: ${join(f.sources.length ? f.sources.map((x) => (x === "pension" ? "the pension" : x)) : ["your income"])} ${f.sources.length > 1 ? "cover" : "covers"} it.`, status: "calm", figure: f.fromSavings };
    const names = f.buckets.map((b) => b.accounts[0] ?? { cash: "your cash", taxable: "your savings", deferred: "your retirement accounts", free: "your tax-free accounts" }[b.bucket] ?? "your savings");
    const from = names.length > 1 ? `${names[0]}, then ${names.slice(1).map((n) => (/^your /.test(n) ? n : `the ${n}`)).join(", then ")}` : names[0] ?? "your savings";
    return { value: null, line: `This year, take about ${S.money(Math.round(f.fromSavings / 100) * 100)} from ${from}.`, status: "calm", figure: f.fromSavings };
  },
  rmd(S, plan, today) {
    const r = S.rmd();
    if (!r) { const m = missingFor(S.plan, ["ages", "savings"], { what: "your ages and accounts", href: "#/household/people" }); return open(m.what, m.href); }
    if (r.due?.length) {
      const total = Math.round(r.total);
      const acct = r.due.length === 1 ? r.due[0].accounts[0]?.name : null;
      return { value: null, line: `The law says you must take out at least ${S.money(total)}${acct ? ` from the ${acct}` : ""} by ${monthDay(r.deadline)}.`, status: "warn", figure: r.total };
    }
    if (r.people?.length) return { value: null, line: "You've taken this year's required amount.", status: "ok", figure: 0 };
    const y = Math.min(...(plan?.household?.people ?? []).filter((p) => p.role !== "dependent" && p.birthDate).map((p) => rmdStartYear(p.birthDate)));
    return { value: null, line: Number.isFinite(y) ? `Required withdrawals start in ${y}.` : "Required withdrawals have not started.", status: "calm", figure: 0 };
  },
  goals(S, plan) {
    const gl = S.goals();
    if (!gl?.count) return { value: null, line: "No goals set yet.", status: "calm", figure: 0 };
    const gb = goalsBehind(gl, { nba: S.nba(), today: S.today });
    const guessed = guessedGoals(plan);
    // the left-over covers what the goals behind need: say the move, not "behind" (j2-F38)
    const st = S.st(), left = st && st.spare !== null && !st.spareWaits && st.spare > 0 ? Math.round(st.spare) : null;
    const covered = left !== null && gb.behind.length > 0 && (gb.need ?? 0) >= 1 && Math.ceil(gb.need / 10) * 10 <= left;
    const words = goalsWords(gl, gb, S.money, { guessed, ...(covered ? { cover: { left } } : {}) });
    // amber only for a goal behind on an amount the person gave, or past its date; behind on our guess of the amount, or a goal
    // with no amount yet, is calm (P7: our own blank never turns anything amber; C5 hand-off H1, N1); green only when every
    // goal is counted
    const typedBehind = gb.behind.some((g) => !guessed.has(g.id));
    const blank = (gl.goals ?? []).some((g) => g.status === "no amount");
    const notStarted = (gl.goals ?? []).some(notStartedGoal);
    // one goal is named with its figures ("Emergency fund: $1,000 of $14,500; not started: no monthly amount yet"); the saved
    // debt plan, when paying off debt is one of the things worked toward, is a row of its own (j1-goals-on-track)
    const one = gl.count === 1 ? gl.goals[0] : null;
    const head = one ? `${one.name}: ${S.money(one.funded ?? one.saved ?? 0)} of ${S.money(one.targetThen ?? one.target ?? 0)}` : `${gl.count} goals`;
    const dp = (() => { try { return S.nba()?.debtPlan ?? null; } catch { return null; } })();
    const debtLine = dp?.until && (setupFocus(plan).includes("debt")) ? ` Paying off debt: done by ${monthYear(dp.until)}.` : "";
    return { value: null, line: `${head}${one && words === "all on track" ? ", on track" : `${one ? "; " : ": "}${words}`}.${debtLine}`, status: (typedBehind && !covered) || gb.pastDue.length ? "warn" : gb.behind.length || blank || notStarted ? "calm" : "ok", guessed: guessed.size > 0, figure: gl.count };
  },
  home(S, plan) {
    const h = S.house();
    if (!h || h.maxPrice === null) return open("your pay", "#/cashflow/income");
    const price = S.money(Math.round(h.maxPrice / 1000) * 1000);
    const saved = !!plan?.whatIfs?.house;
    return saved
      ? { value: null, line: `You could afford a home of about ${price}.`, status: "ok", figure: h.maxPrice }
      : { value: null, line: `Your pay supports a home of up to about ${price}, at a typical rate and down payment.`, status: "calm", guessed: true, mostlyGuessed: true, figure: h.maxPrice };
  },
  college(S) {
    const c = S.college();
    const kids = (c?.children ?? []);
    if (!kids.length) return open("your children's birth dates", "#/household/people");
    const total = kids.reduce((t, k) => t + (k.total || 0), 0);
    const monthly = kids.filter((k) => k.neededMonthly > 0).reduce((t, k) => t + k.neededMonthly, 0);
    const who = kids.length === 1 ? (kids[0].name ? `${kids[0].name}'s` : "a child's") : `${kids.length} children's`;
    return { value: null, line: `Four years of ${who} college would cost about ${S.money(Math.round(total / 100) * 100)}${monthly > 0 ? `; about ${S.money(Math.round(monthly / 10) * 10)} a month would cover it` : ""}.`, status: "calm", figure: total };
  },
  taxes(S, plan) {
    const a = S.taxes();
    if (!a) return open("your pay", "#/cashflow/income");
    // unmarried partners: each files their own return (j2-F35). Each pay named: each one's own April, person by person, the
    // same words as Quick answers and the Withholding check (withholding byReturn on two Single returns), never a sum; a pay
    // that names neither of them: no April answer, and the row opens Income to say whose pay is whose. No tax clause in
    // "In short" either way
    const pt = S.partners();
    if (pt) return pt.each
      ? { value: null, line: `${a.headline}. ${a.line}`, status: a.status === "warn" ? "warn" : "ok", short: null, ...fromPay(S, plan), figure: null }
      : { value: null, line: `${a.headline}. ${partnersAnswer(null, { year: pt.year, money: S.money }).lede}`, status: "calm", short: null, guessed: false, figure: null, href: "#/cashflow/income?from=plan" };
    // "about $5,253 of tax to pay in April", the words Needs attention uses for a bill, never "you owe about ..." beside debts
    // (p1-plan-long); a headline that starts with a person's name keeps its words ("Bo owes about")
    const owe = (h) => h.replace(/^Owe (about )?(\$[\d,]+)/, "$1$2 of tax to pay");
    return { value: a.headline.length <= VALUE_MAX ? a.headline : null, line: a.headline.length <= VALUE_MAX ? a.line : `${a.headline}. ${a.line}`, status: a.status === "warn" ? "warn" : "ok", short: /^About right/.test(a.headline) ? "no big tax bill or refund" : /^Owe /.test(a.headline) ? owe(a.headline) : startsWithName(a.headline, plan) ? a.headline : lower(a.headline), ...fromPay(S, plan), figure: a.headline };
  },
};
/**
 * The tax row's guess flag (p1-guesses-contradict): the tax the paychecks take out is worked out from the pay until it is typed
 * (words.js taxFromPay); a retiree with no paycheck has nothing worked out, so nothing is tagged. `fromPay` says which it is.
 */
function fromPay(S, plan) {
  const on = taxFromPay(plan, { today: S.today });
  return on ? { guessed: true, fromPay: true } : { guessed: false };
}
function monthDay(iso) { const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(String(iso ?? "")); return m ? `${monthYear(`2000-${m[1]}`).split(" ")[0]} ${Number(m[2])}` : "the deadline"; }

/**
 * compute(plan, { today, off }) -> {
 *   head: { state: "empty" | "going" | "complete", step, total, doneCount, next, name, inShort, gaps, firstGap, answer (the headline: the Dashboard's sentence) },
 *   groups: [{ title, at, rows: [{ key, label, value, line, short, status: ok | warn | bad | calm | open, guessed, href (the row's page, or
 *     where its builder says: `href`), figure, note }] }],
 *   moves: [{ title, detail, href }], guesses: [{ label, href }], guessCount, notCounted: [{ label, href }],
 *   assumptions: { inflation, returnStocks, returnBonds, planEndAge, emergencyMonths, looked },
 *   checkIn: { due: { month, name } | null, next: "YYYY-MM", nextName }, madeOn, someGuessed }
 */
export function compute(plan, params = {}) {
  const today = params.today ?? null, off = params.off ?? [];
  const ps = pathSummary(plan, { off, today });
  const order = resultOrder(plan, { off, today });
  const S = sources(plan, today, ps.parts.filter((x) => x.passed || x.done).map((x) => x.key));
  const rows = order.map((r) => {
    let b;
    try { b = ROW[r.key](S, plan, today); } catch { b = open("a few more answers", null); }
    // a row that rests mostly on guesses is never red or amber
    if (b.mostlyGuessed && (b.status === "warn" || b.status === "bad")) b = { ...b, status: "calm" };
    // (a row may open somewhere else than its page: the left-over waiting on our pay guess opens the pay question)
    return { key: r.key, label: r.name, group: r.group, value: b.value ?? null, line: b.line, short: b.short ?? null, status: b.status, guessed: !!b.guessed, href: b.href ?? `#/${r.page}?from=plan`, figure: b.figure ?? null, note: b.note ?? null, needs: b.needs ?? null, fixHref: b.fixHref ?? null, ...(b.add ? { add: b.add } : {}), ...(b.holds ? { holds: true } : {}), ...(b.fromPay ? { fromPay: true } : {}) };
  });
  // `at`: the group's place in GROUP_TITLES (0 is "Right now"), a stable name for the view's folds
  const groups = GROUP_TITLES.map((title, gi) => ({ title, at: gi, rows: rows.filter((r) => r.group === gi) })).filter((g) => g.rows.length).map((g) => ({ ...g, title: groupTitle(g.title, g.rows) }));
  // "In short": the worst answers first (red, then amber, then green), at most three, each in its own words
  const used = ["bad", "warn", "ok"].flatMap((s) => rows.filter((r) => r.status === s && r.short)).slice(0, 3);
  const shorts = used.map((r) => r.short);
  const gl = (() => { try { return guessList(plan, { today, st: S.st() }); } catch { return []; } })();
  const count = (() => { try { return guessesInUse(plan).length; } catch { return 0; } })();
  const someGuessed = count > 0 || gl.length > 0;
  // a phrase that rests on a figure we filled in says so; when the only one is the tax worked out from the pay and nothing is
  // on Our guesses for you, it says that instead (p1-guesses-contradict: "rests on our guesses" over "Nothing to look over")
  const usedGuessed = used.filter((r) => r.guessed);
  const taxOnly = usedGuessed.length > 0 && usedGuessed.every((r) => r.key === "taxes" && r.fromPay) && !someGuessed;
  const inShort = shorts.length ? `In short: ${join(shorts)}.${taxOnly ? " The tax is estimated from your pay." : usedGuessed.length ? " Some of this rests on our guesses." : ""}` : "";
  const gapRows = rows.filter((r) => r.status === "open");
  const self = (plan?.household?.people ?? []).find((p) => p.role === "self");
  const name = self?.name && self.name !== "Me" ? self.name : null;
  const state = ps.complete ? "complete" : ps.started ? "going" : "empty";
  const gapN = gapRows.length, ready = state === "complete" && gapN === 0;
  // the words of the head: "ready" and a check mark only when no answer is still missing
  const title = state === "empty" ? "Your plan" : state === "going" ? "Your plan so far" : gapN ? "Your plan is not finished yet" : name ? `Your plan is ready, ${name}` : "Your plan is ready";
  const lede = gapN ? `${gapN} answer${gapN === 1 ? " still needs" : "s still need"} something from you; ${gapN === 1 ? "it says" : "they say"} Not worked out yet.` : null;
  // while the month waits on our pay guess (standing().spareWaitsOn "pay" or "both"), typing the pay comes first, as the Dashboard,
  // Get started's tile and Needs attention ask it, and opens that question (critic F3); Get started's own moves follow
  const moves = (() => {
    try {
      const st = S.st();
      // (Get started's own moves start with it now, as id "pay"; its link is given Your plan's way back here)
      const holds = rows.some((x) => x.key === "month" && x.holds);
      const all = (st?.moves ?? []).map((m) => ({ id: m.id, guide: /^guide-/.test(String(m.id ?? "")), title: m.title, detail: m.detail ?? null, help: moveHelp(m, { holds, money: S.money }), href: m.id === "pay" ? SETUP("money") : m.href }));
      // the debt move carries the better date, in Pay off debts' own words (its "Put $X a month on it" card, the same offer):
      // the spare money on the costly debt until it is gone (j1-order). Only while no extra is saved there
      const better = debtOffer(S, plan, today);
      for (const m of all) if (better && m.id === better.id) m.help = `${m.help ? `${m.help} ` : ""}${better.words}`;
      // real-life acts first, in What to do with spare money's order as Get started's standing() gives it (typing our pay guess
      // is one of them and comes first there: critic F3), then the guides to go through (critic b3-P16). Two acts are never
      // reordered: the order of the acts is the advice (j1-order: a dollar test lifted the emergency fund over a 22% card)
      return [...all.filter((m) => !m.guide), ...all.filter((m) => m.guide)].slice(0, 3).map(({ id, guide, ...m }) => m);
    } catch { return []; }
  })();
  // nothing to do and nothing waiting, but an answer is amber or red: name the worst and open it, never "Nothing urgent" above a
  // past-due tax payment (critic b3-P8)
  const worst = rows.find((r) => r.status === "bad") ?? rows.find((r) => r.status === "warn") ?? null;
  const pastDue = worst ? /(\$[\d,]+) of it is past due/.exec(String(worst.line))?.[1] ?? null : null;
  const attention = !moves.length && !gapRows.length && worst ? { title: worst.label, help: `${worst.short ? `${worst.short.charAt(0).toUpperCase()}${worst.short.slice(1)}` : String(worst.line).split(/(?<=\.)\s/)[0].replace(/\.$/, "")}${pastDue ? `: ${pastDue} of it is past due` : ""}.`, href: worst.href } : null;
  // nothing to do yet while answers wait for a figure: never "Nothing urgent" over "Not worked out yet" (p1-01). What they
  // wait for: one figure when they all need the same ("3 answers below are waiting for your spending."), else the first
  const waiting = !moves.length && gapRows.length ? (() => {
    // (with a filled button above that already takes the next step, the card says so instead of a second button: b3-P13)
    const needs = [...new Set(gapRows.map((r) => r.needs).filter(Boolean))], first = gapRows.find((r) => r.needs) ?? gapRows[0];
    const n = gapRows.length, are = n === 1 ? "One answer below is" : `${n} answers below are`;
    return { n, line: needs.length === 1 ? `${are} waiting for ${needs[0]}.` : `${are} waiting for a few figures. The first is ${first.needs ?? "one more answer"}.`, link: `Add ${first.needs ?? "it"} ›`, href: first.fixHref ?? first.href };
  })() : null;
  const nc = (() => { try { return notCounted(plan, { today, st: S.st() }); } catch { return []; } })();
  const a = plan?.assumptions ?? {};
  const due = (() => { try { return today ? checkInDue(plan, today) : null; } catch { return null; } })();
  const nextYm = today ? nextMonth(today.slice(0, 7)) : null;
  return {
    head: { state, ready, title, lede, answer: headAnswer(S, rows), step: ps.step, attention, total: ps.total, doneCount: ps.doneCount, next: ps.next, name, inShort, gaps: gapN, waiting, firstGap: gapRows[0] ? { what: gapRows[0].needs, href: gapRows[0].fixHref } : null },
    groups, moves, guesses: gl, guessCount: count, notCounted: nc,
    assumptions: { inflation: a.inflation ?? 0.03, returnStocks: a.returnStocks ?? 0.07, returnBonds: a.returnBonds ?? 0.04, planEndAge: a.planEndAge ?? 95, emergencyMonths: a.emergencyMonths ?? 6, looked: !!a.reviewedAt },
    checkIn: { due, next: nextYm, nextName: nextYm ? monthLabel(nextYm).split(" ")[0] : null },
    madeOn: today, someGuessed,
  };
}

/**
 * debtOffer(S, plan, today) -> { id, words } | null: the better debt-free date for the debt move (j1-order), from Pay off debts'
 * own offer() with What to do with spare money's left-over, as Pay off debts' view makes it: only while that step is next
 * (high-debt or mid-debt), not paid from savings, and no extra is saved on Pay off debts. "Put $840 a month on it and it is
 * gone by about February 2027."
 */
function debtOffer(S, plan, today) {
  try {
    const nba = S.nba();
    const next = nba?.ready ? nba.next : null;
    if (!next || (next.id !== "high-debt" && next.id !== "mid-debt") || Number(next.fromSavings) > 0) return null;
    if (payoffOf(plan, { today }).extraSaved) return null;
    const of = payoffOffer(plan, { today, amount: nba.spare?.monthly, stepId: next.id });
    if (!of || !monthYear(of.soon)) return null;
    const one = of.targets.length === 1;
    return { id: next.id, words: `Put ${S.money(of.amount)} a month on ${one ? "it" : "them"} and ${one ? "it is" : "they are"} gone by about ${monthYear(of.soon)}.` };
  } catch { return null; }
}

/**
 * The answer the head says (j1-order 7): the Dashboard's own sentence while the path is under way (calmHeadline of setup's
 * standing().headline), except the calm one ("You're in good shape.", "Your month and your emergency fund look good ...")
 * while a row is red, amber or not worked out: then that row, "This year's tax needs a look first." -> string | null.
 */
export const CALM_HEAD = /^(You're in good shape\.|Your month and your emergency fund look good)/;
function headAnswer(S, rows) {
  let said = null;
  try { const st = S.st(); said = st?.headline ? calmHeadline(st.headline, { underWay: true }) : null; } catch { said = null; }
  if (!said) return null;
  const worst = rows.find((r) => r.status === "bad") ?? rows.find((r) => r.status === "warn") ?? rows.find((r) => r.status === "open") ?? null;
  return CALM_HEAD.test(said) && worst ? `${worst.label} needs a look first.` : said;
}
export { ROW as ROWS };
