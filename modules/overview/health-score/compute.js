// modules/overview/health-score/compute.js -- PURE and heavy. One number from 0 to 100 for the whole
// plan, built from seven parts, each scored from the page that works it out: the cash cushion, how
// much of each month's money is saved, debt, whether retirement is on track, protection (the stress
// tests' life shocks), goals, and whether the plan knows enough and is up to date. Every part says
// what it would take to earn the points it is missing.
import { yearSaving } from "../../../core/math/leftover.js";
import { compute as computeLiquidity } from "../../balance/liquidity/compute.js";
import { compute as computeLiabilities, rentsHome, DTI_LINES, shownShare } from "../../balance/liabilities/compute.js";
import { compute as computeProjection, householdRetired, ssOnIncome, retirementKnown, savingsUnknown, nothingSaved, unknownParts } from "../../retirement/projection/compute.js";
import { retirementGap, lastsWithoutSs, ssLeftOutLine } from "../setup/compute.js";
import { compute as computeStress } from "../../scenarios/stress-tests/compute.js";
import { compute as computeGoalSeek, roundUp } from "../../scenarios/goal-seek/compute.js";
import { compute as computeGoals } from "../../goals/goals/compute.js";
import { compute as computeNext, monthWords } from "../next-best-action/compute.js";
import { goalsBehind } from "../alerts/compute.js";
import { daysBetween } from "../../../core/math/dates.js";
import { money as fmtMoney, monthsWords } from "../../../core/format.js";
import { monthsNear } from "../../../core/words.js";
import { needItem } from "../../../core/words.js";
// "a, b and c": what the retirement plan still needs, in the words every page uses (core/words.js needItem; wording follow-up l001)
const andList = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** The parts and their weights (they add to 100). */
/** The page that gives each goal its turn, by its own title (ud/d1 L2: it said "Next best action", the page's old name). */
export const SPARE_PAGE = "What to do with spare money";
export const PARTS = { cushion: 15, saving: 15, debt: 15, retirement: 25, protection: 15, goals: 5, knows: 10 };
/** A healthy share of after-tax income saved (retirement, goals and what is left over): 20%, the "20" of the 50/30/20 rule. */
export const SAVING_TARGET = 0.2;
/** Lenders' line for total debt payments against gross income (the qualified-mortgage rule's 43%); 36% is the comfortable one. */
export const DTI = { good: 0.36, max: 0.43 };
/** The retirement part's full marks: the plan can carry 115% of the spending it plans (room for bad luck). */
export const FULL_RETIREMENT = 1.15;
export const BANDS = [{ min: 85, label: "Strong" }, { min: 70, label: "Good" }, { min: 50, label: "Fair" }, { min: 0, label: "Needs work" }];

const clamp01 = (x) => Math.min(1, Math.max(0, x));

/**
 * compute(plan, { today }) -> {
 *   ready, missing, score (0-100, whole), band, parts: [{ id, title, points, max, share, status: "ok"|"warn"|"bad"|"unknown", detail, fix, go,
 *            hint?, query? (retirement only: the ways without the score's words; Goal seek's target for the link),
 *            ratio? (a scored retirement part: what the plan can carry / what it plans, the share's measure),
 *            askedIn? (the id of the part whose fix asks for the one thing this part's points wait on: never a second row for it),
 *            unlock? (on the part that asks for a missing Social Security figure or birth date: what adding it does to the score,
 *            unlockWords; the page says it under "How this is worked out"), query? also { show: "person-<id>" } on that part, so
 *            its link opens that person's row on the Social Security page, where "won't get it" is }],
 *   gains: parts sorted by points missing (largest first),
 *   scored: false until the plan holds people, accounts and income or spending (the view then says "No score yet")
 *   notYet?: { spending (true: no spending in the plan), parts: [ids of parts not measured yet, goals left out] }, only on a
 *           scored plan with no spending or two or more parts not measured: the score is not shown yet (p1-02, 2026-11-26)
 * }
 * A part the plan cannot judge yet scores 0 with status "unknown" and a fix that says what to add.
 */
export function compute(plan, params = {}) {
  const today = params.today ?? null;
  if (!today) return { ready: false, missing: ["today's date"] };
  const cur = plan.meta?.currency ?? "USD";
  // the month's own figures and the cash gap: to the dollar as the Dashboard says them, also with uneven pay held back (wording follow-up n01, D1);
  // what the plan can carry a month is an estimate and keeps the $10 Goal seek shows (D2)
  const money = (n) => fmtMoney(Math.round(n), cur);
  const est = (n) => fmtMoney(Math.round(n / 10) * 10, cur);
  const parts = [];
  const add = (id, title, share, detail, fix, go, status) => {
    const max = PARTS[id];
    const s = share === null ? 0 : clamp01(share);
    parts.push({ id, title, max, points: Math.round(s * max * 10) / 10, share: share === null ? null : s, status: status ?? (share === null ? "unknown" : s >= 0.9 ? "ok" : s >= 0.5 ? "warn" : "bad"), detail, fix: s >= 0.999 ? null : fix, go });
  };

  // 1. the cash cushion: months of the bills you have to pay in usable cash against the plan's target
  const liq = computeLiquidity(plan, { today });
  if (liq.runwayMonths === null) add("cushion", "Emergency fund", null, "No bills you have to pay yet, so the emergency fund cannot be measured.", "Add your expenses and mark the ones you cannot skip.", ["cashflow", "expenses"]);
  else add("cushion", "Emergency fund", liq.runwayMonths / liq.targetMonths, `Usable cash covers ${monthsNear(liq.runwayMonths, liq.targetMonths)} of the bills you have to pay; the plan aims for ${liq.targetMonths}.`, `${money(liq.gap)} more in cash you can reach in a day fills it.`, ["balance", "liquidity"]);

  // 2. saving: retirement, goals and what is left over, as a share of income after tax
  const nb = computeNext(plan, { today });
  if (!nb.ready) add("saving", "Saving each month", null, "Income and expenses are needed to see how much of each month is saved.", "Fill in the Income and Expenses pages.", ["cashflow", "income"]);
  // retired and drawing from savings as the plan intends: the saving rule is for working years, so full marks
  else if (nb.drawing) add("saving", "Saving each month", 1, `Retired: about ${money(-nb.spare.monthly)} a month comes from savings, inside what the plan can pay for (${est(nb.drawing.affordableMonthly)} a month).`, null, ["retirement", "projection"]);
  else {
    // on the careful month, as the spare is: side income above what you count on (after its tax) is off both sides (review 2026-11-02)
    const s = nb.spare, afterTax = s.gross - (s.businessCosts ?? 0) - s.federalTax - s.payrollTax - (s.stateTax ?? 0) - (s.held ?? 0);
    // the saved debt plan's extra pays down what is owed: it adds to what you are worth as surely as saving does
    const saved = yearSaving(s).total / 12;   // the one yearly saving (core/math/leftover.js): retirement, goals, debt extra and what is left over
    const rate = afterTax > 0 ? saved / afterTax : 0;
    // short on the careful month: said so, with what a month that brings the Income page's amount leaves (review 2026-11-02;
    // Next best action's spare.full, said as its fullAbout, the one figure every page shows, round 5)
    // within $5 of $0 it "only just about breaks even" (fullKind), never "about $0" (round 5)
    const full = s.full ?? s.monthly + (s.held ?? 0), about = s.fullAbout ?? full, kind = s.fullKind ?? (full >= 0 ? "ahead" : "short");
    const shortWords = `About ${money(-s.monthly)} a month more goes out than comes in after tax${(s.held ?? 0) > 0.5 ? `, counting uneven pay at what you can count on (Side income); a month that brings the Income page's amount ${kind === "ahead" ? `leaves about ${money(about)}` : kind === "even" ? "only just about breaks even" : `is still about ${money(-about)} short`}` : ""}.`;
    add("saving", "Saving each month", rate / SAVING_TARGET, rate >= 0 ? `About ${Math.round(rate * 100)}% of income after tax is saved or left over (retirement ${money(s.retirementSaving)}, goals ${money(s.goalSaving)}${s.debtExtra ? `, extra on debts ${money(s.debtExtra)}` : ""}, left over ${money(Math.max(0, s.monthly))} a month).` : shortWords, `Saving ${Math.round(SAVING_TARGET * 100)}% of income after tax earns full marks: about ${money(roundUp(Math.max(0, SAVING_TARGET * afterTax - saved)))} a month more.`, ["overview", "next-best-action"]);
  }

  // 3. debt: expensive balances against a year's income, and the share of income that goes to payments
  const li = computeLiabilities(plan, { today });
  const yearly = nb.ready ? nb.spare.gross * 12 : (li.income ?? 0) * 12;
  const expensive = li.rows.filter((r) => r.owed > 0 && r.rate !== null && r.rate >= 0.1 && r.type !== "mortgage");
  const expensiveOwed = expensive.reduce((s, r) => s + r.owed, 0);
  const highShare = yearly > 0 ? 1 - Math.min(1, expensiveOwed / (yearly * 0.25)) : expensiveOwed > 0 ? 0 : 1;
  // a renter's required payments against the renters' line, rent not counted (round 8, 2026-11-06; CFPB: 15 to 20% or less):
  // full to 20%, half to 36%; a homeowner's payments against 36% (half to 43%) as before. Review (2026-11-06): a renter's share
  // is of the required payments, as a lender counts them (an extra chosen on top cost points), and every share is graded at
  // the whole percent the words show (liabilities shownShare: 20.3% read "20% ... 20% or less" with half marks)
  const renter = li.dti !== null && rentsHome(plan, li.rows);
  const line = renter ? { good: DTI_LINES.renter.good, max: DTI_LINES.renter.high } : DTI;
  const dtiShown = shownShare(renter ? li.dtiRequired : li.dti);
  const dtiShare = dtiShown === null ? 1 : dtiShown <= line.good + 1e-9 ? 1 : dtiShown <= line.max + 1e-9 ? 0.5 : 0;
  const dtiWords = dtiShown === null ? "" : renter ? `Required payments take ${Math.round(dtiShown * 100)}% of income before tax; for renters the guideline is ${Math.round(line.good * 100)}% or less (rent not counted).` : `Payments take ${Math.round(dtiShown * 100)}% of income before tax${dtiShown > DTI.good + 1e-9 ? `; lenders like ${Math.round(DTI.good * 100)}% or less` : ""}.`;
  // nothing to judge (no debt and no income on file): the debt part is not known yet, never full marks for a plan that holds
  // nothing (stress test 2026-11-11, OV-4: an empty plan showed a full green Debt bar)
  if (!li.rows.length && !yearly) add("debt", "Debt", null, "No debts and no income on file yet, so debt cannot be judged.", "Add what comes in on Income, and any loans or cards on Debts.", ["cashflow", "income"]);
  else add("debt", "Debt", (highShare * 2 + dtiShare) / 3, [expensiveOwed > 0 ? `${money(expensiveOwed)} of debt at 10% or more (${expensive.map((r) => r.name).join(", ")}).` : "No debt at 10% or more.", dtiWords].join(" "), expensiveOwed > 0 ? `Paying off ${theList(expensive.map((r) => r.name))} earns these points back fastest.` : `Bring debt payments under ${Math.round(line.good * 100)}% of income before tax.`, ["debt", "payoff"]);

  // the adults, and whose Social Security the plan knows (used by the retirement ask and by "The plan knows enough" below):
  // a figure, an earnings record, Social Security on the Income page that has not ended by today, or the Social Security
  // page's "won't get it" (ha2: that answer was never counted there, so a person who gave it, as the ask offers, was asked again
  // for "a Social Security figure for every adult"; every retirement page counts it, projection retirementKnown)
  const people = (plan.household?.people ?? []).filter((p) => p.role !== "dependent");
  const ss = plan.retirement?.socialSecurity ?? {}, said = plan.guide?.setup?.ss ?? {};
  const ssKnownHere = (p) => (ss[p.id] && (Number(ss[p.id].monthlyAtFRA) > 0 || (ss[p.id].record ?? []).length)) || said[p.id] === "none" || ssOnIncome(plan, p.id, today);

  // 4. retirement: the spending the plan can carry against the spending it plans
  const pr = computeProjection(plan, { today });
  // whether the money lasts is judged only once Social Security is known for each adult (an estimate, typed on Income, or
  // "none") with birth dates, as the Dashboard does (projection's retirementKnown): without it the plan runs short and the
  // score said "runs out in 2067" and asked for $3,040 a month less spending (round 4, 2026-11-02)
  const known = retirementKnown(plan, today);
  // Social Security the only gap and the money lasts even without it (overview/setup lastsWithoutSs, the one rule every overview
  // page asks; z1): this same run's answer stands, so the part is scored as for a checked plan and says whose it leaves out
  const without = known || !pr.ready ? null : lastsWithoutSs(plan, { today, proj: pr });
  const answered = known || !!without;
  // what is missing, named: a birth date goes to People, Social Security to its page (setup's retirementGap, review 2026-11-02).
  // With today, as `known` and "The plan knows enough" count it (ha2 fix F1: a Social Security line on Income that ended in the
  // past counted as known here and not there, so the ask was the bare "Add Social Security ...", named one adult of two, or none)
  const gap = known ? null : retirementGap(plan, { today });
  // nothing saved for retirement and nothing going in: Will the money last? says "We don't know yet" (savingsUnknown on this same
  // run), so the score does not say "The money runs out in 2067" either (whole-app sweep x3, fix round, critic F2)
  const unknown = pr.ready && answered && savingsUnknown(pr) ? unknownParts({ nothingSaved: nothingSaved(plan) }, "whether the money lasts") : null;
  // one missing figure is ONE ask (ha2, 2026-11-17): the first part that asks for what the retirement check is missing (Social
  // Security, a birth date) says what filling it unlocks; the parts that wait on it say so in their own words and never ask again
  // (`askedIn`), and "The plan knows enough" leaves it out of its list (it said "add Sam's Social Security (as above)")
  let ask = null;
  if (!pr.ready) {
    add("retirement", "Retirement on track", null, "We can't tell yet whether your money lasts.", `Add ${andList(pr.missing.map(needItem))}.`, ["retirement", "projection"]);
    // no adult with a birth date: this part asks for one, so "The plan knows enough" does not ask again (ha2 fix F3); no sentence
    // on what it unlocks, as more may be missing and one date of two fills nothing there yet
    if (pr.missing.some((m) => /^a person with a birth date/.test(m))) ask = { id: "retirement", waits: [], fills: ["birth"], quiet: true };
  } else if (!answered) {
    add("retirement", "Retirement on track", null, `Not scored yet: whether the money lasts needs ${gap?.what ?? "Social Security and birth dates"}.`, gap ? askWords(gap, people.length === 1) : "Add Social Security on the Social Security page.", gap?.go ?? ["retirement", "social-security"]);
    if (gap) ask = { id: "retirement", waits: ["retirement", "protection"] };
  } else if (unknown) add("retirement", "Retirement on track", null, `Not scored yet. ${unknown.sentence}`, unknown.next, ["balance", "net-worth"]);
  else {
    const ratio = pr.spendingYearly > 0 ? pr.affordable / pr.spendingYearly : 1;
    const ways = ratio < FULL_RETIREMENT ? retirementWays(plan, { today, ratio, money }) : null;
    // the pair in plain words (ha2): what the plan can carry beside what you plan; the share (256%) is the score's own measure,
    // said in "How this is worked out" beside "nothing at 60%, full marks at 115%" (`ratio`)
    add("retirement", "Retirement on track", (ratio - 0.6) / 0.55, `${pr.result.success ? `The plan can carry about ${est(pr.affordable / 12)} a month; you plan to spend ${money(pr.spendingYearly / 12)}.` : `The money runs out in ${pr.shortYear}: it can carry about ${est(pr.affordable / 12)} a month against the ${money(pr.spendingYearly / 12)} planned.`}${without ? ` ${ssLeftOutLine(without.words)}` : ""}`, ways ? hintText(ways) : null, ["scenarios", "goal-seek"]);
    parts[parts.length - 1].ratio = ratio;
    // the link opens Goal seek on the target the hint was worked out for ("Just last"), and the hint without the score's own
    // words for reports that say how to make the money last (Plan summary)
    if (ways) Object.assign(parts[parts.length - 1], { hint: ways.text, ...(ways.query ? { query: ways.query } : {}) });
  }

  // 5. protection: the stress tests' life shocks (job loss, never working again, a death, a care home, a long life)
  const st = pr.ready && known && !unknown ? computeStress(plan, { today }) : null;
  const life = st?.ready ? st.scenarios.filter((s) => s.group === "life") : [];
  // (the retirement part scored on the answer that stands without the Social Security not in yet: a shock the plan fails without
  // it might pass with it, so the stress tests still wait for it, and say so in their own words; z1)
  if (pr.ready && !known) {
    // the one ask on the first view says what the stress tests are in plain words (ha2 fix P3: "the stress tests" read as jargon there)
    add("protection", "Protection", null, without ? `Not scored yet: checking life's shocks, like a death or a long life, needs ${gap?.what ?? "Social Security"}.` : `Not scored yet: the stress tests need ${gap?.what ?? "Social Security"} first, like the retirement part.`, without ? (gap ? askWords(gap, people.length === 1) : "Add Social Security on the Social Security page.") : "Scored as soon as the retirement part above is.", gap?.go ?? ["retirement", "social-security"]);
    // the retirement part above asks for it; with that part scored without the figure, this part is the one that asks
    if (ask) parts[parts.length - 1].askedIn = ask.id;
    else if (without && gap) ask = { id: "protection", waits: ["protection"] };
  }
  // the stress tests say "we can't say which shocks your plan would survive yet" for the same plan: not scored either
  else if (unknown) add("protection", "Protection", null, "Not scored yet: the stress tests need what you own first, like the retirement part.", "Scored as soon as the retirement part above is.", ["balance", "net-worth"]);
  else if (!life.length) add("protection", "Protection", null, "The stress tests need the plan basics first.", "Fill in the basics on Will the money last?", ["scenarios", "stress-tests"]);
  else {
    const passed = life.filter((s) => s.success);
    const failed = life.filter((s) => !s.success);
    add("protection", "Protection", passed.length / life.length, failed.length ? `The money lasts through ${passed.length} of ${life.length} of life's shocks; not "${failed.map((s) => s.title).join('" or "')}".` : `The money lasts through all ${life.length} of life's shocks in the stress tests.`, failed.some((s) => s.id.startsWith("death-") || s.id === "disability") ? "Life and disability insurance are what close these gaps; the Stress tests page shows how much each shock is short." : "The Stress tests page shows what each shock is short.", ["scenarios", "stress-tests"]);
  }

  // 6. goals: dated goals on track or done
  const gl = computeGoals(plan, { today });
  const dated = gl.goals.filter((g) => g.targetDate && g.status !== "no amount");
  if (!dated.length) add("goals", "Goals", null, "No goals with a date yet.", "Add what you are saving for, with a date, on the Goals page.", ["goals", "goals"]);
  else {
    // a goal waiting its turn on Next best action (nothing in yet, still reachable from then) is not behind: Goals, Timeline,
    // Needs attention and the Dashboard say "starts later", so it counts as on track here too (review 2026-11-02)
    let nba = null;
    try { nba = dated.some((g) => g.status === "behind") ? computeNext(plan, { today }) : null; } catch { nba = null; }
    const gb = goalsBehind(gl, { nba, today });
    const waiting = dated.filter((g) => gb.queued.some((q) => q.id === g.id));
    const good = dated.filter((g) => g.status === "done" || g.status === "on track" || waiting.includes(g));
    const short = dated.filter((g) => !good.includes(g));
    const later = waiting.length ? `${waiting.map((g) => g.name).join(", ")}: saving for ${waiting.length === 1 ? "it" : "them"} starts in ${monthWords(gb.turn)}, when ${waiting.length === 1 ? "its" : "their"} turn comes on ${SPARE_PAGE}.` : "";
    add("goals", "Goals", good.length / dated.length, `${good.length} of ${dated.length} goals with a date are done or on track${waiting.length ? `, counting ${waiting.length === 1 ? "one" : waiting.length} waiting ${waiting.length === 1 ? "its" : "their"} turn` : ""}.`,
      short.length ? `${short.map((g) => g.name).join(", ")} ${short.length === 1 ? "needs" : "need"} more each month (Goals).${later ? ` ${later}` : ""}` : later, ["goals", "goals"]);
  }

  // 7. the plan knows enough, and it is current (who the adults are and whose Social Security is known: above, part 4)
  const checks = [
    ["birth", "add a birth date for every adult", people.length > 0 && people.every((p) => p.birthDate)],
    ["accounts", "add your accounts", (plan.accounts ?? []).length > 0],
    ["balances", "update your balances (at least every 90 days)", (plan.accounts ?? []).length > 0 && (plan.accounts ?? []).every((a) => a.asOf && daysBetween(a.asOf, today) <= 90)],
    ["flows", "enter your income and expenses", (plan.income ?? []).length > 0 && (plan.expenses ?? []).length > 0],
    ["ss", "add a Social Security figure for every adult", people.length > 0 && people.every(ssKnownHere)],
    // retired: what they spend now is what they spend in retirement (the setup does not ask it)
    ["spend", "say what you will spend in retirement", Number(plan.retirement?.spendingMonthly) > 0 || householdRetired(plan, { today })],
    ["assumptions", "look over your assumptions (once a year)", !!plan.assumptions?.reviewedAt && daysBetween(plan.assumptions.reviewedAt, today) <= 365],
  ];
  // what the one ask above fills is not asked here again (it said "add Sam's Social Security (as above)", a second row for one
  // figure): Social Security when the ask names it (retirementGap with today names every adult not known here: the same rule,
  // ha2 fix F1); birth dates when the ask names them (all of them), or the plan cannot run without one (ha2 fix F3)
  const asked = new Set(!ask ? [] : [
    ...((gap?.ss ?? []).length ? ["ss"] : []),
    ...((gap?.dates ?? []).length ? ["birth"] : []),
    ...(ask.fills ?? []),
  ]);
  const have = checks.filter((c) => c[2]);
  const todo = checks.filter((c) => !c[2] && !asked.has(c[0]));
  const filled = checks.filter((c) => !c[2] && asked.has(c[0])).length;
  add("knows", "The plan knows enough", have.length / checks.length, have.length === checks.length ? "Everything the score depends on is filled in and current." : `${have.length} of ${checks.length} things the score depends on are filled in and up to date.`, todo.length ? `Still to do: ${todo.map((c) => c[1]).join("; ")}.` : null, ["overview", "alerts"]);
  // nothing else to do here: its points wait on the ask, which names them
  if (!todo.length && filled) parts[parts.length - 1].askedIn = ask.id;
  // what the ask does to the score, for "How this is worked out" (ha2 fix F2, P2: the first view said "This unlocks up to 25 points
  // in ..., 15 in ... and 1.4 in ...", read as the prize while the figure often earns far less; the sure gain and the parts it
  // lets be scored, behind the fold), and its link opens the first adult it names on the Social Security page, where "won't get
  // it" is (ha2 fix P4: that row was shut on arrival)
  if (ask && !ask.quiet && gap) {
    const of = (id) => parts.find((p) => p.id === id);
    // the gain as the part's own points show it, rounded the same way (ha2 fix F4: 10 / 7 = 1.43 said "1.4", while 7.1 -> 8.6 shows 1.5)
    const shown = (n) => Math.round((n / checks.length) * PARTS.knows * 10) / 10;
    const gain = Math.round((shown(have.length + filled) - shown(have.length)) * 10) / 10;
    const p = of(ask.id);
    p.unlock = unlockWords({ what: gap.what, sure: filled ? [{ title: of("knows").title, points: gain }] : [], scored: ask.waits.map((id) => ({ title: of(id).title, max: PARTS[id] })) });
    const first = people.find((x) => !ssKnownHere(x));
    if (gap.ss.length && first && p.go.join("/") === "retirement/social-security") p.query = { show: `person-${first.id}` };
  }

  const score = Math.round(parts.reduce((s, p) => s + p.points, 0));
  const band = BANDS.find((b) => score >= b.min).label;
  const gains = [...parts].filter((p) => p.max - p.points >= 0.5).sort((a, b) => (b.max - b.points) - (a.max - a.points));
  // scored: the plan knows who you are, what you own and what you spend (or earn). Before that the page says "No score yet"
  // instead of a failing grade for a plan not started (OV-4); the parts are still worked out, for the fold below.
  const P = (k) => (Array.isArray(plan?.[k]) ? plan[k].length : 0);
  const scored = (plan?.household?.people ?? []).length > 0 && P("accounts") > 0 && (P("expenses") > 0 || P("income") > 0 || P("transactions") > 0);
  // notYet: a scored plan whose score would still rest on too little (review 2026-11-26, p1-02: "Needs work: 21 out of 100"
  // beside "We can't tell yet whether your money lasts" for a plan with no spending). No spending in the plan (pay alone is
  // not enough), or two or more parts that cannot be measured yet, each cause counted once (goals left out: a plan may have none on purpose). The
  // score and every part are worked out as before; the page and the yearly review say "No score yet" while it is set.
  // The parts are counted as the person reads them: every row that says "Not scored yet" counts, Protection waiting on
  // Retirement too (c3 fix P2: "Needs work: 43 out of 100" above two "Not scored yet" rows worth 40 points). A part whose
  // points wait on another part's ask (`askedIn`) is not a row of its own (ha2), so it is not counted twice.
  const unmeasured = parts.filter((p) => p.status === "unknown" && p.id !== "goals" && !p.askedIn).map((p) => p.id);
  const noSpending = !(P("expenses") > 0 || P("transactions") > 0);
  const notYet = scored && (noSpending || unmeasured.length >= 2) ? { spending: noSpending, parts: unmeasured } : null;
  return { ready: true, missing: [], score, band, parts, gains, scored, ...(notYet ? { notYet } : {}) };
}

/**
 * retirementWays(plan, { today, ratio, money }) -> { text, query | null, scale }: what earns the retirement part's missing
 * points, in Goal seek's own answers for the target it names (round 8, 2026-11-06). It said "(1.15 x planned yearly - affordable)
 * / 12 a month less spending, or the same in more saving or later retirement": a yearly gap in retirement spending put as a
 * monthly cut (and as a saving), $2,350 for a renter whose page of levers says $240 a month more saving and whose planned
 * spending is $2,040. Short of lasting (ratio < 1) the target is the money lasting, as Goal seek's "Just last"; lasting but
 * under 115% it is 115% of the planned spending (Goal seek's `spendingScale`). A lever is named only when Goal seek gets there
 * with it: more saving a month (its saving lever's value less what goes in now), a later retirement age, or less spending
 * (planned - what the plan can carry / the target, never as much as the planned spending; dropped when spending alone cannot
 * get there).
 * Review (2026-11-06):
 *  - Goal seek runs on steady spending (strategy "fixed-real"), the score's own measure (projection affordableSpending): under a
 *    rule that never runs out (a share of what is left, guardrails, years left) its saving lever said "Nothing more" and the
 *    hint dropped it; the lead then says "To carry the planned spending every year".
 *  - Where the figures can be seen, in a sentence of its own: 'Open the Goal seek page to see the amount that just makes it last.' with
 *    `query` { target: "last" } (the score's link opens Goal seek there, whatever Legacy goals holds), or at 115% 'Open the Goal seek
 *    page to see it with "Room for bad luck" on.' with { target: "badluck" }, when the page works them the same way (steady
 *    spending); otherwise "Worked out as Goal seek does, spending the same every year.", since the page works saving on the plan's own rule.
 *  - A spending cut of more than half the planned spending is left out when another way gets there (a couple short only in the
 *    two years before Social Security read "save about $70 ... or spend about $2,040 a month less"); Goal seek still shows it.
 */
/**
 * unlockWords({ what, sure: [{ title, points }], scored: [{ title, max }] }) -> what one ask does to the score, for "How this is
 * worked out" (ha2): 'Not in the score yet: Social Security for Sam. Once added, "The plan knows enough" gains 1.4 points, and
 * "Protection" (out of 15) is scored on what you add.' Only the sure gain is a figure (ha2 fix F2: "This unlocks up to 25 points
 * in ..., 15 in ... and 1.4 in ..." read as the prize, while filling Social Security earned 1 to 5 points in four of the invented
 * households); a part that waits is scored on what is added, from nothing to its whole weight. Points to one decimal, as the
 * parts show them.
 */
export function unlockWords({ what, sure = [], scored = [] }) {
  const pts = (n) => { const r = Math.round(n * 10) / 10; return Number.isInteger(r) ? String(r) : r.toFixed(1); };
  const gains = sure.map((x) => `"${x.title}" gains ${pts(x.points)} point${pts(x.points) === "1" ? "" : "s"}`);
  const waits = scored.length ? `${andList(scored.map((x) => `"${x.title}" (out of ${x.max})`))} ${scored.length === 1 ? "is" : "are"} scored on what you add` : null;
  const then = [...gains, waits].filter(Boolean);
  return `Not in the score yet: ${what}.${then.length ? ` Once added, ${then.join(", and ")}.` : ""}`;
}

/**
 * askWords(gap, one) -> the one ask for what the retirement check is missing, short (ha2 fix P2: setup's retirementGap fix plus
 * the unlock sentence ran nine lines on a phone): 'Add Sam's Social Security estimate from ssa.gov/myaccount, or say Sam won't get
 * it.' (one adult of several), 'Add your Social Security estimate ...' (one adult), 'Add a Social Security estimate for Ana and Bo
 * from ssa.gov/myaccount, or say who won't get it.' (several), then 'Add Bo's birth date on People.' as retirementGap says it. The
 * row's link opens the Social Security page, on the first adult it names (`query.show`). `gap`: retirementGap's { ss, dates }.
 */
export function askWords(gap, one) {
  const own = (n) => (n === "you" ? "your" : `${n}'s`);
  const ss = gap?.ss ?? [], dates = gap?.dates ?? [];
  const ssAsk = !ss.length ? null : one ? "Add your Social Security estimate from ssa.gov/myaccount, or say you won't get it."
    : ss.length === 1 ? `Add ${own(ss[0])} Social Security estimate from ssa.gov/myaccount, or say ${ss[0]} won't get it.`
      : `Add a Social Security estimate for ${andList(ss)} from ssa.gov/myaccount, or say who won't get it.`;
  const dateAsk = !dates.length ? null : `Add ${one ? "your birth date" : dates.length === 1 ? `${own(dates[0])} birth date` : `the birth dates of ${andList(dates)}`} on People.`;
  return [ssAsk, dateAsk].filter(Boolean).join(" ");
}

/** Debt names in a sentence: "the Visa card, the Store card and the Mastercard"; a name that already says whose ("Pat's car loan") has no "the". */
export function theList(names) {
  const xs = names.map((n) => { const t = String(n ?? "").trim(); return /['\u2019]s\b/i.test(t) ? t : `the ${t}`; });
  return xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}

export function retirementWays(plan, { today, ratio, money }) {
  const scale = ratio < 1 ? 1 : FULL_RETIREMENT;
  const steady = (plan.retirement?.strategy ?? "fixed-real") === "fixed-real";
  const lead = scale !== 1 ? `Full marks at ${Math.round(FULL_RETIREMENT * 100)}% (room for bad luck)` : steady ? "To make the money last" : "To carry the planned spending every year";
  // Goal seek can show the figures when the plan spends steadily: on "Just last", or with "Room for bad luck" on for the 115% line
  const onPage = steady;
  // where the figures come from, in a sentence of its own (a way can end in a name in brackets: "retire at 68 (Ana)")
  // one sentence from two follow-ups (2026-11-07): "Open ... to see" because the whole row opens Goal seek (lane B round 2), "the Goal seek page"
  // and no chip name for the money lasting (words58 UX8: 'on "Just last"' was jargon); the 115% line names the chip the link switches on
  const where = (n) => onPage
    ? (scale === 1
      ? (n === 1 ? "Open the Goal seek page to see the amount that just makes it last." : "Open the Goal seek page to see the amounts that just make each last.")
      : `Open the Goal seek page to see ${n === 1 ? "it" : "each"} with "Room for bad luck" on.`)
    : `Worked out as Goal seek does${steady ? "" : ", spending the same every year"}${scale !== 1 ? `, for ${Math.round((FULL_RETIREMENT - 1) * 100)}% more spending than you plan` : ""}.`;
  const query = onPage ? { target: scale === 1 ? "last" : "badluck" } : null;
  const asked = steady ? plan : { ...plan, retirement: { ...(plan.retirement ?? {}), strategy: "fixed-real" } };
  let gs = null;
  try { gs = computeGoalSeek(asked, { today, only: ["spending", "retire", "saving"], retireSearch: "bisect", ...(scale !== 1 ? { spendingScale: scale } : {}) }); } catch { gs = null; }
  if (!gs?.ready) return { text: `${lead}: Goal seek shows what each change would take.`, query, scale };
  const lever = (id) => gs.levers.find((l) => l.id === id) ?? null;
  const ways = [];
  const save = lever("saving");
  if (save?.status === "needs" && save.value !== null && save.value - save.current >= 5) ways.push(`save about ${money(roundUp(save.value - save.current))} a month more`);   // a need rounds up (2026-11-07: "$240" left $243.53 short)
  const ret = lever("retire");
  // one adult: "retire at 67"; with two, whose age it is
  const adults = (plan.household?.people ?? []).filter((p) => p.role !== "dependent").length;
  if (ret?.status === "needs" && ret.value !== null) { const who = /^When (.+) can retire$/.exec(ret.title)?.[1]; ways.push(`retire at ${ret.value}${adults > 1 && who ? ` (${who})` : ""}`); }
  const spend = lever("spending");
  if (spend && spend.status !== "cannot" && spend.value !== null) {
    const planned = gs.spendingMonthly / scale, cut = planned - spend.value / scale;
    if (cut >= 5 && cut < planned && (cut <= planned / 2 || !ways.length)) ways.push(`spend about ${money(roundUp(cut))} a month less`);   // a cut rounds up: spending that much less always works
  }
  if (!ways.length) return { text: `${lead}: no one change gets there on its own; Goal seek shows what each would take.`, query, scale };
  return { text: `${lead}: ${ways.length === 1 ? ways[0] : `${ways.slice(0, -1).join(", ")} or ${ways[ways.length - 1]}`}. ${where(ways.length)}`, query, scale };
}
/** hintText(ways) -> the score's hint: the ways, and short of lasting, that full marks need room for bad luck on top. */
const hintText = (w) => `${w.text}${w.scale === 1 ? " Full marks need some room for bad luck on top of that." : ""}`;
/** retirementHint(plan, { today, ratio, money }) -> the score's hint text (retirementWays, with the score's own words). */
export function retirementHint(plan, opts) { return hintText(retirementWays(plan, opts)); }
