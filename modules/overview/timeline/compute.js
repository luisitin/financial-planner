// modules/overview/timeline/compute.js -- PURE. Every moment between today and the end of the plan
// that changes the household's money, in date order: retirements, Social Security, Medicare, the
// ages the tax rules open or close something (catch-up saving, penalty-free withdrawals, required
// withdrawals), debts and the mortgage paid off, goals coming due, children growing up, financial
// independence, the savings milestones, and whether the money lasts. It reads the other pages'
// computes, so every date here is the date those pages show.
import { ageOn, dateAtAge, addMonths } from "../../../core/math/dates.js";
import { project } from "../../../core/math/retirement.js";
import { rmdStartAge, rmdStartYear, RMD_ACCOUNT_TYPES } from "../../../core/math/rmd.js";
import { money as fmtMoney } from "../../../core/format.js";
import { isYou, nameIn, NameIn, nameOf, NameOf, verbFor, needItem } from "../../../core/words.js";
import { compute as computePeople } from "../../household/people/compute.js";
import { buildInputs, retirementKnown, retirementUnknown, unknownWords } from "../../retirement/projection/compute.js";
import { compute as computeSocialSecurity, fullRetirementAge } from "../../retirement/social-security/compute.js";
import { compute as computePayoff, twoDates } from "../../debt/payoff/compute.js";
import { compute as computeGoals } from "../../goals/goals/compute.js";
import { retirementGap, lastsWithoutSs, ssLeftOutLine } from "../setup/compute.js";
import { compute as computeNext, monthWords } from "../next-best-action/compute.js";
const listWords = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
import { goalsBehind } from "../alerts/compute.js";
import { compute as computeFire } from "../../retirement/fire/compute.js";
import { limitsFor } from "../../retirement/contributions/compute.js";
// things that will happen, set on Will the money last? (a home sold, working less, money in or out once): each on its year
import { listOf as happeningsOf, check as checkHappening, lineWords as happeningWords } from "../../retirement/happenings.js";

/** What each kind of moment is about; the chips on the page filter by `topic`. */
export const KINDS = {
  now:        { icon: "📍", topic: "money" },
  retire:     { icon: "🏖️", topic: "work" },
  social:     { icon: "🇺🇸", topic: "money" },
  medicare:   { icon: "🩺", topic: "health" },
  catchup:    { icon: "📥", topic: "tax" },
  penalty:    { icon: "🔓", topic: "tax" },
  rmd:        { icon: "📤", topic: "tax" },
  debt:       { icon: "✂️", topic: "money" },
  mortgage:   { icon: "🔑", topic: "money" },
  debtfree:   { icon: "🎉", topic: "money" },
  goal:       { icon: "🎯", topic: "money" },
  happening:  { icon: "📌", topic: "money" },
  child:      { icon: "🧒", topic: "family" },
  fi:         { icon: "🌱", topic: "money" },
  milestone:  { icon: "⭐", topic: "money" },
  peak:       { icon: "⛰️", topic: "money" },
  short:      { icon: "⚠️", topic: "money" },
  end:        { icon: "🏁", topic: "money" },
};
export const TOPICS = [
  { id: "all", label: "Everything" },
  { id: "money", label: "Money" },
  { id: "work", label: "Work" },
  { id: "family", label: "Family" },
  { id: "health", label: "Health" },
  { id: "tax", label: "Tax rules" },
];
/** Savings milestones worth marking, in today's dollars. */
export const MILESTONES = [100000, 250000, 500000, 1000000, 2000000, 5000000, 10000000];

const yearOf = (iso) => Number(String(iso).slice(0, 4));
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/**
 * A goal's monthly need in words: "about $1,200" (to $100), "about $50" under $100 (to $10), "under $10" below $5, so a
 * goal that is behind never reads "about $0 a month is needed" (review 2026-11-02, round 5, third pass).
 */
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** Within the next twelve months a date needs no year ("June 30", "December"); further off, or past, it carries one. */
const near = (iso, today) => !!today && String(iso) >= String(today).slice(0, 10) && String(iso).slice(0, 10) < `${Number(String(today).slice(0, 4)) + 1}${String(today).slice(4, 10)}`;
export function dayWords(iso, today = null) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? ""));
  if (!m) return "";
  const d = `${MONTH_NAMES[Number(m[2]) - 1]} ${Number(m[3])}`;
  return near(iso, today) ? d : `${d}, ${m[1]}`;
}
export function monthOnly(iso, today = null) {
  const m = /^(\d{4})-(\d{2})/.exec(String(iso ?? ""));
  if (!m) return "";
  return near(`${m[1]}-${m[2]}-28`, today) || (today && String(iso).slice(0, 7) === String(today).slice(0, 7)) ? MONTH_NAMES[Number(m[2]) - 1] : `${MONTH_NAMES[Number(m[2]) - 1]} ${m[1]}`;
}
/** What has to happen before the goals get their money, by the Next best action step that finishes as their turn starts. */
const ONCE = { starter: "the emergency fund has one month in it", "high-debt": "the expensive debt is paid off", match: "the whole employer match is going in",
  tax: "this year's tax is kept apart", "mid-debt": "the middling debt is paid down", "full-fund": "the emergency fund is full", bills: "the month ends with money left" };
export function onceWords(nba, turn) {
  const steps = nba?.steps ?? [];
  const at = steps.findIndex((x) => x.id === "goals");
  const before = (at >= 0 ? steps.slice(0, at) : steps).filter((x) => x.doneDate && (!turn || String(x.doneDate).slice(0, 7) <= String(turn).slice(0, 7)) && x.status !== "done");
  const last = before.sort((a, b) => String(a.doneDate).localeCompare(String(b.doneDate))).pop();
  return ONCE[last?.id] ?? "the steps before it are done";
}
/**
 * The goal sentence the Timeline and the Monthly check-in share (ud/d3, p1-29):
 *   behind    "$20,000 by June 30. Behind: needs about $1,200 a month."
 *   waiting   "$8,000 by October 1. Saving starts in December, once the emergency fund has one month in it."
 *   on track  "$5,000 by May 1. On track at what goes in each month."
 */
export function goalLine(g, { wait = false, behind = false, turn = null, nba = null, today = null, cur = "USD" } = {}) {
  const amount = fmtMoney(Math.round((g.targetThen ?? g.target ?? 0) / 100) * 100, cur);   // to the $100, as the Timeline says amounts
  const by = g.targetDate ? `${amount} by ${dayWords(g.targetDate, today)}.` : `${amount}.`;
  if (wait) return `${by} Saving starts in ${monthOnly(turn, today)}, once ${onceWords(nba, turn)}.`;
  if (behind) return `${by} Behind: needs ${needWords(g.neededMonthly, cur)} a month.`;
  return `${by} On track at what goes in each month.`;
}
export function needWords(monthly, cur = "USD") {
  const n = Number(monthly) || 0;
  return n >= 95 ? `about ${fmtMoney(Math.round(n / 100) * 100, cur)}` : n >= 5 ? `about ${fmtMoney(Math.round(n / 10) * 10, cur)}` : `under ${fmtMoney(10, cur)}`;
}

/**
 * compute(plan, { today }) -> {
 *   ready, missing: [text], notes: [text], startYear, endYear,
 *   people: [{ id, name, role, birthDate, birthYear, age }],
 *   events: [{ id, date (ISO or null), year, kind, topic, icon, title, detail, tone: "ok"|"warn"|"bad"|null, personId, go: [group, id] | null }],
 *   years: [{ year, ages: [{ id, name, age }], events: [...], era: "work"|"retired", gapBefore (quiet years since the previous year shown) }],
 *   savings: [{ year, real }] (the projection's savings in today's dollars, or [] without one),
 *   headline: { retireYear, retireIn, debtFreeYear, lastsTo, shortYear, fiYear, endYear, unknown? ({ nothingSaved }: nothing saved for
 *     retirement and nothing going in, the projection's retirementUnknown; then shortYear is null) },
 *   counts: { [topic]: n }
 * }
 * Only moments from today on are listed; a moment without a known day is placed on January 1 of its year for ordering.
 */
export function compute(plan, params = {}) {
  const today = params.today ?? null;
  const ppl = computePeople(plan, { today });
  const dated = ppl.people.filter((p) => p.birthDate);
  const adults = dated.filter((p) => p.role !== "dependent");
  const missing = [], notes = [];
  if (!today) missing.push("today's date");
  if (!adults.length) missing.push("a person with a birth date on the People page");
  const empty = { ready: false, missing, notes, events: [], years: [], savings: [], people: [], headline: {}, counts: {} };
  if (missing.length) return empty;

  const cur = plan.meta?.currency ?? "USD";
  const money = (n) => fmtMoney(Math.round(n / 100) * 100, cur);
  const startYear = yearOf(today);
  const events = [];
  const add = (e) => {
    const date = e.date ?? null;
    const year = e.year ?? (date ? yearOf(date) : startYear);
    if (date ? date < today : year < startYear) return;
    events.push({ id: e.id, date, year, kind: e.kind, topic: KINDS[e.kind].topic, icon: e.icon || KINDS[e.kind].icon, title: e.title, detail: e.detail ?? "", tone: e.tone ?? null, personId: e.personId ?? null, go: e.go ?? null });
  };
  const self = adults.find((p) => p.role === "self") ?? adults[0];
  const ordered = [self, ...adults.filter((p) => p !== self)];
  const endYear = Math.max(...ordered.map((p) => yearOf(p.planEndDate)));
  const limits = limitsFor(startYear);
  const accounts = plan.accounts ?? [];
  const owns = (p, a) => a.ownerId === p.id || (p === self && !adults.some((q) => q.id === a.ownerId));
  const hasType = (p, types) => accounts.some((a) => types.includes(a.type) && owns(p, a));
  const contributes = (p) => (plan.retirement?.contributions ?? []).some((c) => c.personId === p.id);

  // the projection: savings by year, who withdraws what, whether the money lasts
  const b = buildInputs(plan, { today });
  const run = b.inputs ? project(b.inputs) : null;
  // Social Security and birth dates in: the money lasting can be said; or Social Security the only gap and the money lasts even
  // without it (overview/setup lastsWithoutSs, the one rule every overview page asks; z1): then it is said too, with whose
  // Social Security it leaves out
  const without = retirementKnown(plan, today) ? null : lastsWithoutSs(plan, { today });
  const known = retirementKnown(plan, today) || !!without;
  const unknown = run && known && !run.success ? retirementUnknown(plan, { today }) : null;   // nothing saved yet (projection's rule)
  const gap = known ? null : retirementGap(plan);
  const rows = run ? run.rows : [];
  if (!run) notes.push(`Add ${listWords(b.missing.map(needItem))} to see your savings and whether the money lasts.`);   // the words every page uses (l001)
  const savings = rows.map((r) => ({ year: r.year, real: r.totalReal }));
  const retireYear = b.inputs ? b.inputs.retireYear : yearOf(self.retirementDate);

  const savedNow = b.inputs ? Object.values(b.inputs.balances).reduce((s, v) => s + v, 0) : null;
  add({ id: "now", kind: "now", date: today, title: "Today", detail: savedNow !== null ? `${money(savedNow)} in savings, retirement and investment accounts: what the rest of this page grows from.` : "Where the plan starts.", go: ["balance", "net-worth"] });

  // each adult: retirement, the ages the rules care about, Social Security, Medicare, required withdrawals, the plan's end
  const ss = computeSocialSecurity(plan, { today });
  for (const p of ordered) {
    // the unnamed first adult ("Me" from Get started) reads "you" in every sentence (round 7, 2026-11-06)
    const name = p.name, Who = NameIn(name), Whose = NameOf(name);
    const by = yearOf(p.birthDate);
    if (!p.retired) {
      const gap = p.retirementAge < 65 ? ` Health insurance from work ends: until Medicare at 65 that means a marketplace plan or a former employer's (${65 - p.retirementAge} ${65 - p.retirementAge === 1 ? "year" : "years"}).` : "";
      add({ id: `retire-${p.id}`, kind: "retire", date: p.retirementDate, personId: p.id, title: `${Who} ${verbFor(name, "retires", "retire")}`, detail: `At ${p.retirementAge}. The paychecks stop; savings, Social Security and any pension take over.${gap}`, go: ["household", "people"] });
    }
    const working = (age) => !p.retired && age < p.retirementAge;
    if (working(50) && (contributes(p) || hasType(p, ["401k", "ira", "roth"]))) {
      const k = limits.kinds["401k"], ira = limits.kinds.ira;
      add({ id: `catchup-${p.id}`, kind: "catchup", date: dateAtAge(p.birthDate, 50), personId: p.id, title: `${Who} can save more for retirement`, detail: `From 50 the limits rise: ${fmtMoney(k.catchUp, cur)} more a year into a 401(k) and ${fmtMoney(ira.catchUp, cur)} more into an IRA (${limits.kindYear["401k"] === startYear && limits.kindYear.ira === startYear ? startYear : "latest"} figures).`, go: ["investments", "limits"] });
    }
    if (working(60) && hasType(p, ["401k"]) && limits.kinds["401k"].superCatchUp) {
      const sc = limits.kinds["401k"].superCatchUp;
      add({ id: `supercatchup-${p.id}`, kind: "catchup", date: dateAtAge(p.birthDate, sc.from), personId: p.id, title: `${Whose} four bigger catch-up years`, detail: `From ${sc.from} to ${sc.to} the 401(k) catch-up is ${fmtMoney(sc.amount, cur)} a year instead of ${fmtMoney(limits.kinds["401k"].catchUp, cur)}.`, go: ["investments", "limits"] });
    }
    if (working(55) && hasType(p, ["hsa"])) add({ id: `hsa-${p.id}`, kind: "catchup", date: dateAtAge(p.birthDate, 55), personId: p.id, title: `${Whose} HSA limit rises`, detail: `From 55 a health savings account takes ${fmtMoney(limits.kinds.hsa.catchUp, cur)} more a year.`, go: ["taxes", "hsa-fsa"] });
    if (hasType(p, ["401k", "ira", "roth"])) add({ id: `penalty-${p.id}`, kind: "penalty", date: addMonths(dateAtAge(p.birthDate, 59), 6), personId: p.id, title: `${Who} can draw on retirement accounts freely`, detail: "From 59½ money comes out of IRAs and 401(k)s without the 10% early-withdrawal penalty (income tax still applies to pre-tax money).", go: ["retirement", "withdrawal-order"] });
    const sp = ss.people.find((x) => x.id === p.id);
    // someone already getting it has no start ahead, so no event (review 2026-11-02, round 5: a disability benefit paid now
    // read "starts in 2038, at full retirement age", while the Social Security page and the projection count it from today)
    if (sp?.claimed) { /* already paid */ } else if (sp && sp.source !== "none" && sp.monthly > 0) {
      const claimDate = addMonths(p.birthDate, Math.round(sp.claimAge * 12));
      const fra = fullRetirementAge(by);
      const when = Math.round(sp.claimAge * 12) < Math.round(fra.asYears * 12) ? "early, so smaller for life" : Math.round(sp.claimAge * 12) > Math.round(fra.asYears * 12) ? "late, so bigger for life" : "at full retirement age";
      add({ id: `social-${p.id}`, kind: "social", date: claimDate, personId: p.id, title: `${Whose} Social Security starts`, detail: `About ${fmtMoney(sp.monthly, cur)} a month in today's dollars, claimed at ${fmtAge(sp.claimAge)}: ${when}. It rises with inflation every year after.`, tone: "ok", go: ["retirement", "social-security"] });
    } else add({ id: `social-${p.id}`, kind: "social", date: dateAtAge(p.birthDate, 62), personId: p.id, title: `${Who} can claim Social Security`, detail: "62 is the earliest age. There is no estimate in the plan yet: add one so the plan counts it.", tone: "warn", go: ["retirement", "social-security"] });
    // a spouse's benefit on the partner's record, when the plan counts it (Social Security's couple.spousalCounted, the
    // projection's "<name>'s spouse's benefit" line), from the month it starts (couple.spousalStartAge: the later of their own
    // claim and the partner's, never before 62). One already being paid has no start ahead, so no event (Review 2026-11-06)
    const top = ss.couple?.spousalCounted?.[p.id] ?? 0, startAge = ss.couple?.spousalStartAge?.[p.id];
    const other = top > 0.5 ? ss.people.find((x) => x.id !== p.id && x.birthYear) : null;
    // never dated before the partner's own claim day it waits for (verifier: Sam's on the 10th, Ruth's claim on the 15th of
    // the same month, so "once both have claimed" was listed before Ruth's claim); the month is the same either way
    const otherBorn = other ? adults.find((q) => q.id === other.id)?.birthDate : null;
    const otherClaim = other && !other.claimed && otherBorn ? addMonths(otherBorn, Math.round(other.claimAge * 12)) : null;
    const spousalDate = Number.isFinite(startAge) ? addMonths(p.birthDate, Math.round(startAge * 12)) : null;
    if (other && spousalDate) add({ id: `spousal-${p.id}`, kind: "social", date: otherClaim && otherClaim > spousalDate ? otherClaim : spousalDate, personId: p.id, title: isYou(name) ? "Your benefit as a spouse starts" : nameIn(name) === String(name) ? `${name}'s spouse's benefit starts` : `${Whose} benefit as a spouse starts`, detail: `About ${fmtMoney(Math.round(top), cur)} a month more in today's dollars, on ${other.name ? nameOf(other.name) : "your partner's"} record, once both have claimed. It is paid with ${nameOf(name)} own Social Security and rises with inflation every year after.`, tone: "ok", go: ["retirement", "social-security"] });
    add({ id: `medicare-${p.id}`, kind: "medicare", date: dateAtAge(p.birthDate, 65), personId: p.id, title: `${Who} ${verbFor(name, "joins", "join")} Medicare`, detail: "Sign up in the three months before the 65th birthday to avoid a lifelong late penalty on Part B.", go: ["retirement", "projection"] });
    if (hasType(p, RMD_ACCOUNT_TYPES)) {
      const startAge = rmdStartAge(p.birthDate), sy = rmdStartYear(p.birthDate);
      const k = b.inputs ? b.inputs.people.findIndex((q) => q.id === p.id) : -1;
      const row = rows.find((r) => r.year === sy);
      const first = row && k >= 0 ? row.rmdBy?.[k] / row.priceLevel : null;
      add({ id: `rmd-${p.id}`, kind: "rmd", year: sy, personId: p.id, title: `${Whose} required withdrawals begin`, detail: `The tax rules make pre-tax accounts pay out from ${fmtAge(startAge)}${first ? `: about ${money(first)} the first year in today's dollars, taxed as income` : ", taxed as income"}.`, go: ["retirement", "rmd"] });
    }
    add({ id: `end-${p.id}`, kind: "end", date: p.planEndDate, personId: p.id, title: isYou(name) ? `The plan runs until you are ${p.planEndAge}` : `The plan runs until ${nameIn(name)} ${verbFor(name, "is", "are")} ${p.planEndAge}`, detail: ordered.length > 1 ? "The money has to last until the last of you reaches the plan's end age." : "The money has to last until here.", go: ["retirement", "longevity"] });
  }

  // children: the tax credit ends at 17, adulthood at 18, a parent's health plan ends at 26
  for (const c of dated.filter((p) => p.role === "dependent")) {
    const name = c.name || "Your child";
    add({ id: `child17-${c.id}`, kind: "child", date: dateAtAge(c.birthDate, 17), personId: c.id, title: `${name} turns 17`, detail: "The child tax credit stops (it is for children under 17); a smaller credit for other dependents can take its place.", go: ["taxes", "federal"] });
    add({ id: `child18-${c.id}`, kind: "child", date: dateAtAge(c.birthDate, 18), personId: c.id, title: `${name} turns 18`, detail: "College or work years usually start here.", go: ["goals", "goals"] });
    add({ id: `child26-${c.id}`, kind: "child", date: dateAtAge(c.birthDate, 26), personId: c.id, title: `${name} turns 26`, detail: "The last year on a parent's health insurance.", go: null });
  }

  // debts, in the order the payoff plan clears them
  const pay = computePayoff(plan, { today });
  if (pay.hasData && pay.chosen) {
    const typeOf = (id) => accounts.find((a) => a.id === id)?.type;
    let rolledEnds = {};
    try { rolledEnds = twoDates(plan, { today }); } catch { rolledEnds = {}; }
    for (const d of pay.chosen.debts) {
      if (!d.endDate) continue;
      const isMortgage = typeOf(d.id) === "mortgage";
      // finished sooner than its own payment would (the Debts page's date): say both, and why
      const two = rolledEnds[d.id];
      const both = two ? ` This date has the ${listWords(two.from)} payment${two.from.length > 1 ? "s" : ""} moving to the mortgage once ${two.from.length > 1 ? "they are" : "it is"} paid off; with its own payment alone, it would run to ${monthWords(two.own)}.` : "";
      add({ id: `debt-${d.id}`, kind: isMortgage ? "mortgage" : "debt", date: d.endDate, title: `${d.name} paid off`, detail: isMortgage ? `The house is yours. That frees the monthly payment for everything else.${d.interest ? ` Interest from here on: about ${money(d.interest)}.` : ""}${both}` : `${d.interest ? `About ${money(d.interest)} of interest from here on. ` : ""}Its payment then rolls onto the next debt.`, tone: "ok", go: ["debt", isMortgage ? "mortgage" : "payoff"] });
    }
    if (pay.chosen.debts.length > 1 && pay.chosen.endDate) add({ id: "debtfree", kind: "debtfree", date: pay.chosen.endDate, title: "Debt-free", detail: `Every loan and card is paid off, ${money(pay.chosen.totalInterest)} of interest in all from today.`, tone: "ok", go: ["debt", "payoff"] });
  }
  if (pay.missing?.length) notes.push(`${plural(pay.missing.length, "debt has", "debts have")} no rate or payment, so ${pay.missing.length === 1 ? "its" : "their"} payoff date is not on the timeline: ${pay.missing.join(", ")}.`);

  // goals that are still open
  const gl = computeGoals(plan, { today });
  // a goal waiting its turn on Next best action (nothing going in yet, dated after the goals step starts) says so, as
  // Goals and the Dashboard do (alerts' goalsBehind), not "Behind" (review 2026-11-02)
  let nba = null;
  try { nba = gl.goals.some((g) => g.status === "behind") ? computeNext(plan, { today }) : null; } catch { nba = null; }
  const gb = goalsBehind(gl, { nba, today });
  const waiting = new Set(gb.queued.map((g) => g.id));
  for (const g of gl.goals) {
    if (!g.targetDate || g.status === "done" || g.status === "no amount") continue;
    const wait = waiting.has(g.id);
    const behind = !wait && (g.status === "behind" || g.status === "past due");
    // the shared goal sentence (ud/d3 p1-29: "due" is a bill's word; "its turn on Next best action" named a page, not a reason)
    add({ id: `goal-${g.id}`, kind: "goal", date: g.targetDate, icon: g.icon, title: g.name, detail: goalLine(g, { wait, behind, turn: gb.turn, nba, today, cur }), tone: behind ? "warn" : wait ? null : "ok", go: ["goals", "goals"] });
  }

  // money: independence, the savings milestones, the peak, whether it lasts
  // independence on the path the chart draws: the first year the projected savings reach the independence number (yearly
  // spending / withdrawal rate, the FIRE page's), before retirement; none when they never do. It used to take the FIRE page's
  // own year, a path that invests every spare dollar, and put "$2.1 million at 50" beside a chart that peaks at $1.4 million.
  const fi = run ? computeFire(plan, { today, withIncome: false }) : null;
  // already past the number today: no moment to come. The event opens Will the money last?, the projection it is read from (the
  // FIRE page's own year assumes every spare dollar is invested, so it is sooner)
  const already = fi?.ready && fi.fiNumber > 0 && (rows[0]?.totalReal ?? 0) >= fi.fiNumber;
  const fiRow = fi?.ready && fi.fiNumber > 0 && !already ? rows.find((r) => r.year > startYear && r.year < retireYear && r.totalReal >= fi.fiNumber) : null;
  if (fiRow) {
    const age = self?.birthDate ? fiRow.year - yearOf(self.birthDate) : null;
    add({ id: "fi", kind: "fi", year: fiRow.year, title: "Financially independent", detail: `On this plan's path (what goes into savings now), savings pass about ${money(fi.fiNumber)}, enough to pay for your spending for good${age !== null ? (isYou(self.name) ? ` (at ${age})` : ` (${self.name} ${age})`) : ""}. Work becomes a choice.`, tone: "ok", go: ["retirement", "projection"] });
  }
  if (rows.length) {
    let best = MILESTONES.filter((m) => m <= (rows[0]?.totalReal ?? 0)).pop() ?? 0;
    for (const r of rows) {
      const m = MILESTONES.filter((x) => x > best && r.totalReal >= x).pop();
      if (m && r.year > startYear) { add({ id: `milestone-${m}`, kind: "milestone", year: r.year, title: `Savings pass ${fmtMoney(m, cur)}`, detail: "In today's dollars, after inflation.", go: ["retirement", "projection"] }); best = m; }
    }
    const peak = rows.reduce((a, r) => (r.totalReal > a.totalReal ? r : a), rows[0]);
    if (peak.year > startYear && peak.year < rows[rows.length - 1].year) add({ id: "peak", kind: "peak", year: peak.year, title: "Savings peak", detail: `About ${money(peak.totalReal)} in today's dollars. From here the plan spends more than it earns, as it should in retirement.`, go: ["retirement", "cash-flow"] });
    // the money running out or lasting is said only once Social Security is known (projection's retirementKnown, the
    // Dashboard's rule): without it the path leaves Social Security out and ran short (round 4, 2026-11-02)
    if (!known) { add({ id: "needs-ss", kind: "end", year: rows[rows.length - 1].year, title: "Whether the money lasts", detail: `Not worked out yet. ${gap?.fix ?? "Add Social Security on the Social Security page."}`, go: gap?.go ?? ["retirement", "social-security"] }); }
    // nothing saved for retirement and nothing going in: Will the money last? says "We don't know yet", so no "The savings run
    // out" here either (whole-app sweep x3, 2026-11-16); the plan's last year says it is not known yet, with the way on
    else if (!run.success && unknown) add({ id: "unknown", kind: "end", year: rows[rows.length - 1].year, title: "Whether the money lasts", detail: unknownWords(unknown, "whether the money lasts"), go: ["balance", "net-worth"] });
    else if (!run.success) add({ id: "short", kind: "short", year: run.failYear, title: "The savings run out", detail: `In ${run.failYear}${run.failAge ? `, when ${nameIn(self.name)} would be ${run.failAge}` : ""}. Spending less, working longer or saving more moves this date; the stress tests and goal seek show by how much.`, tone: "bad", go: ["retirement", "projection"] });
    else add({ id: "lasts", kind: "end", date: ordered.map((p) => p.planEndDate).sort().pop(), title: "The money lasts", detail: `About ${money(run.endBalanceReal)} is left at the end, in today's dollars.${without ? ` ${ssLeftOutLine(without.words)}` : ""}`, tone: "ok", go: ["retirement", "projection"] });
  }

  // things that will happen (retirement.happenings, set on Will the money last?): each on its first year, in the words that page
  // says it in, and a tap opens that part there (?show=happenings); one that page does not count (its year has passed, a year after the plan ends) is not listed. Working less and
  // work after retiring are about work; the rest about money. The projection above already counts them (buildInputs).
  if (b.inputs) {
    const env = { nowYear: b.inputs.startYear, endYear: b.inputs.endYear, people: b.inputs.people, hasHome: (plan.accounts ?? []).some((x) => x.type === "property"), accounts: plan.accounts ?? [] };
    const HAP_ICON = { home: "🏡", less: "⏸️", after: "🧰", in: "💵", out: "🧾", spend: "🛒", move: "🔁" };
    for (const h of happeningsOf(plan)) {
      if (checkHappening(h, env)) continue;
      add({ id: `happening-${h.id}`, kind: "happening", year: h.year, icon: HAP_ICON[h.kind], title: `${happeningWords(h, { people: b.inputs.people, money: (n) => fmtMoney(n, cur), accounts: plan.accounts ?? [] })}`,
        detail: "Counted in whether the money lasts. Tap to see or change it.", personId: h.personId ?? null, go: ["retirement", "projection?show=happenings"] });
      if (h.kind === "less" || h.kind === "after") events.at(-1).topic = "work";
    }
  }

  // order: by date, then a fixed order of kinds inside a day; a spouse's benefit after the claims it waits for on the same day
  const rank = Object.keys(KINDS), spousal = (e) => (String(e.id).startsWith("spousal-") ? 1 : 0);
  events.sort((a, b) => (a.date ?? `${a.year}-01-01`).localeCompare(b.date ?? `${b.year}-01-01`) || rank.indexOf(a.kind) - rank.indexOf(b.kind) || spousal(a) - spousal(b));

  // years that have something in them, each with everyone's age that year and the quiet years before it
  const byYear = new Map();
  for (const e of events) { if (!byYear.has(e.year)) byYear.set(e.year, []); byYear.get(e.year).push(e); }
  let prev = null;
  const years = [...byYear.keys()].sort((a, b) => a - b).map((year) => {
    const ages = dated.filter((p) => year >= yearOf(p.birthDate) && year <= yearOf(p.planEndDate)).map((p) => ({ id: p.id, name: p.name, age: year - yearOf(p.birthDate) }));
    const out = { year, ages, events: byYear.get(year), era: year >= retireYear ? "retired" : "work", gapBefore: prev === null ? 0 : Math.max(0, year - prev - 1) };
    prev = year;
    return out;
  });

  const counts = {};
  for (const e of events) { counts[e.topic] = (counts[e.topic] ?? 0) + 1; counts.all = (counts.all ?? 0) + 1; }
  const debtFree = events.find((e) => e.kind === "debtfree") ?? (pay.chosen?.debts.length === 1 ? events.find((e) => e.kind === "debt" || e.kind === "mortgage") : null);
  const headline = {
    retireYear, retireIn: Math.max(0, retireYear - startYear), debtFreeYear: debtFree ? debtFree.year : null,
    // no "runs out" or "lasts" in the top box either until Social Security and birth dates are in (review 2026-11-02)
    lastsTo: run && known ? (run.success ? rows[rows.length - 1].year : null) : null, shortYear: run && known && !run.success && !unknown ? run.failYear : null, needsSS: !!run && !known, needs: run && !known ? gap?.what ?? null : null,
    fiYear: events.find((e) => e.kind === "fi")?.year ?? null, endYear,
    ...(unknown ? { unknown } : {}),
    // (only for an answer that stands without the Social Security not in yet: whose it leaves out, "Sam's Social Security")
    ...(without && run ? { withoutSs: without.words } : {}),
  };
  return {
    ready: true, missing: [], notes, startYear, endYear,
    people: dated.map((p) => ({ id: p.id, name: p.name, role: p.role, birthDate: p.birthDate, birthYear: yearOf(p.birthDate), age: ageOn(p.birthDate, today) })),
    events, years, savings, headline, counts,
  };
}

/** 66.5 -> "66 and 6 months", 70 -> "70". */
export function fmtAge(age) {
  const y = Math.floor(age + 1e-9), m = Math.round((age - y) * 12);
  return m ? `${y} and ${m} month${m === 1 ? "" : "s"}` : String(y);
}
