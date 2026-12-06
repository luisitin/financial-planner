// modules/retirement/withdrawal-strategy/view.js -- DOM only. The answer first (how much to take out this year, or in the first
// year of retirement, and what it pays for), then each way of deciding as one line with what it lets you spend and one button,
// and everything technical folded under "How this is worked out" (round 8, Batch 5b: the owner, 2026-11-06, "Just make sure a
// layman can easily understand and use the page").
import { needsFirst, unknownHero } from "../needs.js";
import { needItem } from "../../../core/words.js";
import { compute, firstYear, DESCRIPTIONS, wayName, ownNumbers, saveOwnNumbers, ownChanges, floorRisk, TRIM_CHIPS, guardNudgeWords, guardHowWords, guardDoneWords, guardUndoneWords, applyGuardStep } from "./compute.js";
import { ssLine } from "../ss-notice.js";
import { whenCareful, monthlyOf, accountName as acct, chanceWords, BAD_RUN, BAD_RUN_NOTE } from "../careful.js";
// a figure typed for the plan is saved the way Retirement settings saves it (Get started's own figure stops being ours)
import { saveSpendingFigure, FLOOR_MONTHLY_CEILING, unknownWords } from "../projection/compute.js";
import { shareWords } from "../../../core/math/retirement.js";
// "How this is worked out" is drawn by the one helper (docs/OPTIONAL.md), so Settings' "Show how answers are worked out"
// opens it and a person's own tap on it is kept on this phone; its title is unchanged
import { parts, part, choice } from "../../../core/ui/more.js";
/** The page's own question inside the "we can't say yet" sentence (projection unknownWords). */
export const UNKNOWN_WHAT = "how much you could take out each year";

let pending = null;
// "Set my own numbers" just saved (gap design #4): what changed, said on the next drawing with the page's new answer, inside
// the part, which stays open (docs/OPTIONAL.md R7, R17)
let ownPending = null;

/** ssToneFor(fy) -> the tone of the Social Security row (ss-notice.js ssLine): "plain" when nothing needs to come out of savings
 * this year (the answer cannot get better: a calm line), else "worse". `fy` is compute.js firstYear's answer. */
export const ssToneFor = (fy) => (fy && fy.need < 0.5 && fy.fromSavings < 0.5 ? "plain" : "worse");
/** What follows the plan's own figure when a larger one is shown: the most, not a target (ul-l2, p8-strategy-big-number-trap). */
export const CEILING = "the most, not a target.";
/** titleWords(name, pill, h) -> the parts of a way's title: its words, the last one held together with "yours" (pill) in a span
 * that does not wrap, so the pill never drops to a line of its own (ul-l2, p8-strategy-rows-crowd-320). The same text as before:
 * the name, then the pill. `h`: the kit's ui.h. */
export function titleWords(name, pill = null, h = null) {
  if (!pill) return [name];
  if (!h) return [name, pill];
  const t = String(name), at = t.lastIndexOf(" ");
  return [...(at < 0 ? [] : [t.slice(0, at + 1)]), h("span", { class: "ws-keep" }, at < 0 ? t : t.slice(at + 1), pill)];
}
/** "a", "a and b", "a, b and c" */
const list = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/**
 * Where the year's money comes from on a plan that takes a share from every account (one phrase per case; module.test.mjs reads
 * each), or null when fewer than two kinds of account after cash pay (the plain order's words say it then). namesOf(bucket): the
 * names of its accounts (or the kind's words), one list for all of them.
 *   cash and two or more  -> "your cash savings first, then a share from each of Brokerage, Ana's 401(k), Bo's 401(k) and Bo's Roth IRA"
 *   two or more           -> "a share from each of Brokerage and IRA"
 */
export function eachWords(buckets, namesOf) {
  const cash = buckets.find((b) => b.bucket === "cash"), shared = buckets.filter((b) => b.bucket !== "cash");
  if (shared.length < 2) return null;
  return `${cash ? `${list(namesOf(cash))} first, then ` : ""}a share from each of ${list(shared.flatMap(namesOf))}`;
}
/** "One. Two." -> ["One.", "Two."] */
const sentences = (t) => String(t).split(/(?<=\.) (?=[A-Z])/);

// "a bad stretch like the 1970s", not a single year (money review UX 9: 1973 read as a date to look up)
const decade = (yr) => `the ${Math.floor(Number(yr) / 10) * 10}s`;
export function render(root, ctx) {
  const { ui, fmt, store, plan } = ctx;
  // no Social Security in the plan: one row under the answer (ss-notice.js ssLine; ul-l2, p8-projection-top-notice-above-answer:
  // the card above sat over the title with its own filled button). The row has none, so the page's own buttons stay filled
  const quiet = false;
  const cur = plan.meta.currency;
  const today = fmt.today();
  const d = compute(plan, { today });
  const money = (n) => fmt.money(n, cur);
  // "Use this one" tapped inside "2 more ways": that part stays open on this drawing (docs/OPTIONAL.md R17)
  const waysOpen = !!pending && typeof pending === "object" && pending.part === "ways";
  if (!d.ready) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "How much to take out each year"), ...needsFirst(ui, d.missing, "How much to take from savings each year in retirement, and what that lets you spend.", () => [ui.h("p", { class: "lede" }, "How much to take from savings each year in retirement, and what that lets you spend. It needs the answers from Will the money last? first:"), ui.h("ul", {}, (d.missing ?? []).map((m) => ui.h("li", {}, needItem(m)))), ui.row(ui.h("a", { class: quiet ? "btn secondary" : "btn", href: "#/retirement/projection" }, "Open Will the money last?"))], { quiet }), ssLine(ctx, { tone: "plain" })));
    return;
  }
  // nothing saved for retirement and nothing going in: the same "we can't say yet" as Will the money last?, and nothing under it
  // (whole-app sweep x3, 2026-11-16: "At this spending the money runs out at 65" beside its "We don't know yet")
  if (d.unknown) { const hero = unknownHero(ui, unknownWords(d.unknown, UNKNOWN_WHAT), { title: "How much to take out each year", quiet }); const ss = ssLine(ctx, { tone: "plain" }); if (ss) hero.append(ss); root.append(hero); return; }
  // the plan's end age, for wording only: a run that fails in the last year has lasted to the end
  const adults = (plan.household?.people ?? []).filter((p) => p.role !== "dependent");
  const endAge = Math.max(...adults.map((p) => Number(p.lifeExpectancy ?? plan.assumptions?.planEndAge ?? 95)), 0) || Number(plan.assumptions?.planEndAge ?? 95);
  const lasts = (x) => (x.success || x.failAge >= endAge ? `lasts to ${endAge}` : `runs out at ${x.failAge}`);
  const thisYear = Number(String(today).slice(0, 4));
  const yearOf = (r) => (r.first?.year === thisYear ? "this year" : `in ${r.first?.year}`);
  // the answer is worked on the plan's own way; a way the safety net holds is answered on the same spending every year
  const fy = firstYear(d.chosenHeld ? { ...plan, retirement: { ...(plan.retirement ?? {}), strategy: "fixed-real" } } : plan, { today });
  const KIND = { cash: "your cash savings", taxable: "your investment account", deferred: "your 401(k) or IRA", free: "your Roth" };
  const from = (b) => (b.accounts.length ? list(b.accounts.map(acct)) : KIND[b.bucket]);
  const onTop = fy?.healthAdded ? " on top of health insurance" : "";

  // ---- the answer: one or two plain sentences with the real figures ----------------------------------------------------------
  const answer = (() => {
    if (!fy) return null;
    const when = fy.thisYear ? "This year" : `In ${fy.year}, your first year of retirement`;
    const dollars = fy.thisYear ? "" : " Amounts are in today's dollars.";
    const src = list(fy.sources.map((x) => (x === "other income" ? "other income" : x)));
    const yourIncome = `your ${money(fy.income)} of ${src}`;
    const spendParts = (withTax) => list([`the ${money(fy.spending)} you ${fy.thisYear ? "spend" : "plan to spend"}`, ...(fy.health >= 0.5 ? [`${money(fy.health)} of health insurance`] : []), ...(fy.other >= 0.5 ? [`${money(fy.other)} of one-time costs`] : []), ...(withTax && fy.taxes >= 0.5 ? [`about ${money(fy.taxes)} of tax`] : [])]);
    const out = [];
    if (fy.need < 0.5 && fy.fromSavings < 0.5) {
      out.push(`${when}, nothing needs to come out of savings.`);
      out.push(`${cap(yourIncome)} pays for ${spendParts(true)}.`);
    } else if (fy.need < 0.5) {
      // only the law's minimum comes out: say which account, and that income already pays for the year
      const dfr = fy.buckets.find((b) => b.bucket === "deferred");
      out.push(`${when}, take about ${money(fy.required)} from ${dfr ? from(dfr) : KIND.deferred}: the law requires it.`);
      out.push(`${cap(yourIncome)} already pays for ${spendParts(false)}.`);
      const back = (plan.accounts ?? []).filter((a) => a.type === "brokerage" && (Number(a.balance) || 0) > 0).map((a) => a.name);
      const into = back.length ? list(back) : "a savings or investment account";
      out.push({ small: fy.requiredTax >= 0.5 ? `About ${money(fy.required - fy.requiredTax)} of it is left after tax: it can go into ${into}.` : `You do not need it to live on: it can go into ${into}.` });
    } else if (fy.short >= 0.5) {
      // savings run out that year: how much of the year's need they cover (round 8 review UX 1)
      const [a, b2] = fy.buckets;
      out.push(a ? `${when}, savings have only about ${money(fy.fromSavings)} left to take, from ${from(a)}${b2 ? ` and ${from(b2)}` : ""}.` : `${when}, savings are already used up.`);
      out.push(`${fy.income >= 0.5 ? `With ${yourIncome}, that` : "That"} covers about ${money(fy.fromSavings + fy.income)} of the ${money(fy.spending + fy.health + fy.other + fy.taxes)} the year needs: ${spendParts(true)}.`);
      if (dollars) out.push({ small: dollars.trim() });
    } else {
      // the amount first, in a short sentence; where it comes from on a small line under what it pays for
      const [a, b2, c3] = fy.buckets;
      out.push(a ? `${when}, take about ${money(fy.fromSavings)} from savings.` : `${when}, about ${money(fy.fromSavings)} would have to come from savings, and there is none left to take it from.`);
      out.push(`${fy.income >= 0.5 ? `With ${yourIncome}, that` : "That"} pays for ${spendParts(true)}.`);
      // a required withdrawal comes out of the pre-tax account first, by law: say so, and where the rest comes from (verify R2:
      // the widow on "A share of what is left" read "Take it from Checking first", which would leave her $16,078 short of the law)
      const dfr = fy.required >= 0.5 ? fy.buckets.find((b) => b.bucket === "deferred") : null;
      // the rest in the engine's order (the required amount first, then cash, investments, more pre-tax money, the Roth)
      const rest = dfr ? fy.buckets.filter((b) => b.bucket !== "deferred" || b.amount > fy.required + 0.5) : [];
      // a share from every account (Withdrawal order's fifth): after cash, the accounts each pay their share, said as such
      const each = fy.split ? eachWords(fy.buckets, (b) => (b.accounts.length ? b.accounts.map(acct) : [KIND[b.bucket]])) : null;
      const restWords = each ? ` The rest from ${each}.` : rest.length === 1 && rest[0] === dfr ? " The rest comes from there too." : rest.length ? ` The rest from ${rest.map((b, i) => (b === dfr && i > 0 ? `more from ${from(b)}` : from(b))).join(", then ")}.` : "";
      if (dfr) out.push({ small: `About ${money(fy.required)} of it must come from ${from(dfr)}: the law requires it.${restWords}${dollars}` });
      else if (each) out.push({ small: `Take it from ${each}.${dollars}` });
      else if (a) out.push({ small: `Take it from ${from(a)} first${b2 ? `, then ${from(b2)}` : ""}${c3 ? `, then ${from(c3)}` : ""}.${dollars}` });
    }
    return out;
  })();

  // the spending that lasts even in a bad run of years (Monte Carlo's careful figure), filled in after the first paint; the average-market
  // figure until then, and when it cannot be worked out (not with a held way: it is worked on the plan's own way)
  // the plan's own figure first, then the larger one said in the same breath as the most the money could bear, not a target (ul-l2,
  // p8-strategy-big-number-trap: "You could spend up to about $6,500 a month" read as leave to spend it, on a $2,780 plan)
  const yoursFirst = d.spendingYearly > 0 ? `You plan ${money(d.spendingYearly / 12)} a month. ` : "";
  const averageWords = fy ? `${yoursFirst}If markets do as well as average, the money could bear up to about ${money(Math.round(fy.affordable / 100) * 100)} a year${onTop}: ${CEILING}` : "";
  const carefulWords = (mo) => [`${yoursFirst}The money could bear up to about `, mo, ` a month${onTop} ${BAD_RUN} ${BAD_RUN_NOTE}: ${CEILING}`];
  // under what the plan spends: say so, with how often the plan's own figure lasts, in the words Will the money last? uses (UX 7)
  // two short lines, not one of four on a phone: the figure that lasts, then how often the plan's own figure does
  const underWords = (mo) => [`To last ${BAD_RUN}, spend up to about `, mo, ` a month${onTop}.`];
  const underChance = (share) => `At your ${money(d.spendingYearly / 12)}, the money lasts ${chanceWords(share)}.`;
  const careLine2 = ui.h("p");
  const slot = (like) => ui.h("span", { "aria-hidden": "true", style: { display: "inline-block", width: `${String(like).length * 0.55}em`, height: "0.8em", borderRadius: "4px", background: "var(--line-2)", verticalAlign: "-0.05em" } });
  // the four ways and the two named rules beside them (compute's `more`; gap list, next 60, item 21)
  const more = d.more ?? [];
  const chosenRow = [...d.rows, ...more].find((r) => r.key === d.chosen);
  // the person's own numbers for the ways that move with markets (none set: no lowest figure, the usual trim)
  const own = d.own ?? ownNumbers(plan.retirement);
  const endAt = (x) => (x && !(x.success || x.failAge >= endAge) ? x.failAge : null);
  // the plan's own way, when it moves with markets: what it spends this year and how low it goes in a bad stretch (UX 5: the page
  // said "the same every year" and "lasts in 9 of 10" about a way that is neither)
  const movingWords = (r) => {
    const f = r.first, w = r.worst, e = r.expected;
    if (!f) return null;
    const now = `This way spends about ${money(f.spend / 12)} a month ${yearOf(r)}`;
    if (endAt(e)) return `${now}, and runs out at ${endAt(e)} even if markets do as well as average.`;
    if (w && endAt(w)) return `${now}; in a bad stretch like ${decade(d.worstStartYear)} it runs out at ${endAt(w)}.`;
    if (w && w.lowest < e.lowest) return `${now}; in a bad stretch like ${decade(d.worstStartYear)} it falls to about ${money(w.lowest / 12)}.`;
    return `${now}; at the lowest, about ${money(e.lowest / 12)} if markets do as well as average.`;
  };
  // the advice has its button (UX 6): "Plan on $4,600 a month" writes Retirement settings' spending figure
  const planOn = ui.h("div");
  let careLine = null;
  if (fy) {
    if (fy.verdict === "short") careLine = ui.h("p", {}, `At this spending the money runs out${fy.shortAge ? ` at ${fy.shortAge}` : ""}. Will the money last? shows what would fix it.`);
    else if (d.chosenHeld) careLine = ui.h("p", {}, averageWords);
    else if (d.chosen !== "fixed-real" && chosenRow) careLine = ui.h("p", {}, movingWords(chosenRow));
    else {
      careLine = ui.h("p", { style: { color: "var(--muted)" } }, ...carefulWords(slot(money((fy.affordable * 0.8) / 12))));
      whenCareful(ctx, careLine, (c) => {
        careLine.style.color = "";
        if (!c || !(c.yearly > 0)) { careLine.replaceChildren(averageWords); return; }
        const monthly = Math.round(monthlyOf(c.yearly) / 10) * 10, mo = money(monthly);
        const under = c.yearly < d.spendingYearly - 0.5 && Number.isFinite(c.planned);
        // held at the placeholder's height only when nothing comes below it: under the plan a line and a button follow, the hero
        // grows anyway, and the held height left a blank line on the first screen (the couple, Kim: 27 px at 390 px)
        if (!under) careLine.style.minHeight = `${careLine.offsetHeight}px`;
        careLine.replaceChildren(...(under ? underWords(mo) : carefulWords(mo)));
        if (under) careLine2.replaceChildren(underChance(c.planned));
        if (Number.isFinite(c.planned)) which.replaceChildren(c.planned >= 0.9 ? `Yours already lasts ${BAD_RUN}. The others move what you spend up and down with the stock market.` : `To make yours safer, spend a little less${under && monthly >= 100 ? " (the button above)" : ""}, or let spending trim after bad years.`);
        if (under && monthly >= 100) planOn.replaceChildren(ui.row(ui.button(`Plan on ${mo} a month`, () => {
          pending = `Your plan now spends ${mo} a month${onTop} (it was ${money(d.spendingYearly / 12)}). It lasts ${BAD_RUN}.`;
          store.update((p) => saveSpendingFigure(p, monthly, d.figureMonthly));
        }, { class: "secondary" })));
      });
    }
  }
  if (fy?.verdict === "short") planOn.replaceChildren(ui.row(ui.h("a", { class: "btn secondary", href: "#/retirement/projection" }, "Will the money last?")));
  // the line before the ways that answers "which one?" (UX 6): filled with the careful figure on the same spending every year
  const which = ui.h("p", { class: "small" }, d.chosen !== "fixed-real" && !d.chosenHeld ? `Yours moves with markets; "${DESCRIPTIONS["fixed-real"].name}" keeps it steady.` : "");

  // ---- the safety net: a way the guard holds, already chosen ------------------------------------------------------------------
  if (d.chosenHeld && chosenRow) root.append(ui.notice("warn", `Your plan uses "${chosenRow.name}", which on your plan would leave some of your income unspent in ${chosenRow.under?.year ?? "some years"}. The answer below is for the ${money(d.spendingYearly)} you plan to spend; to plan on it, choose "${DESCRIPTIONS["fixed-real"].name}".`));

  const [s1, ...rest] = answer ?? [];
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, "How much to take out each year"),
    s1 ? ui.h("p", { class: "lede" }, s1) : ui.h("p", { class: "lede" }, "How much to take from savings each year in retirement, and what that lets you spend."),
    // small lines in the normal text colour: grey on the hero's tint was under 4.5:1 (UX 17)
    ...rest.map((t) => (typeof t === "string" ? ui.h("p", {}, t) : ui.h("p", { class: "small" }, t.small))),
    // the Social Security not counted yet: one row under the answer, above the line that fills in later, so it never moves;
    // amber while something comes out of savings (that figure of income would make it smaller); a calm line when nothing does
    ssLine(ctx, { tone: ssToneFor(fy) }),
    careLine,
    careLine2,
    planOn,
    answer && fy.required >= 0.5 ? ui.row(ui.h("a", { class: "btn secondary", href: "#/retirement/rmd" }, "This year's required withdrawal")) : null,
  ));
  // ---- the rule, this year (gap design #31): only for a household already retired whose plan trims after bad years, and only
  // when the rule says to act. One calm line and one outlined button; never folded, never a red line. The button writes the
  // spending figure and rests the rule until next year; its green line names the new figure and the way back.
  const nudge = guardNudgeWords(d.guardNow, money);
  if (nudge) {
    const g = d.guardNow;
    // (a raise is good news, in green; not the class of a save's line, which the shell keeps and repeats as one)
    const line = ui.h("div", { class: nudge.tone === "good" ? "notice" : "notice warn", dataset: { guardNudge: g.act }, ...(nudge.tone === "good" ? { style: { borderColor: "var(--ok)", background: "var(--ok-soft)" } } : {}) }, nudge.text);
    if (nudge.button) line.append(ui.h("div", { class: "notice-actions" }, ui.button(nudge.button, () => {
      const pend = { text: guardDoneWords(g, money), undoText: guardUndoneWords(g, money), undo: null };
      pending = pend;
      const change = (p) => applyGuardStep(p, g, { year: g.year, shown: d.figureMonthly });
      if (ui.undoable) pend.undo = ui.undoable(store, change); else store.update(change);
    }, { class: "secondary notice-action" })));
    root.append(line);
  }
  const out = ui.h("div");
  // a way chosen with one tap names the way back on its green line, which stays until the next change (stress test 2026-11-11, R4)
  if (pending) {
    const pend = pending;
    const { text, back = null } = typeof pending === "string" ? { text: pending } : pending;
    const n = ui.notice("ok", text);
    // the rule's step has its way back too: the kit's own undo, which puts back only what that tap changed
    const takeBack = typeof pend === "object" && "undo" in pend;
    if (takeBack) n.append(ui.row(ui.button("Put it back", () => {
      if (!pend.undo) return;
      pending = pend.undoText;
      const r = pend.undo();
      if (!r?.done) pending = null; else if (r.kept) pending = ui.undoneWords(r, pend.undoText);
    }, { class: "secondary" })));
    if (back) n.append(ui.row(ui.button(`Put it back: ${wayName(back.key ?? "fixed-real") ?? "as it was"}`, () => {
      pending = `Back to "${wayName(back.key ?? "fixed-real") ?? "as it was"}", as before.`;
      store.update((p) => { p.retirement = { ...(p.retirement ?? {}) }; if (back.key === undefined) delete p.retirement.strategy; else p.retirement.strategy = back.key; });
    }, { class: "secondary" })));
    else if (!takeBack) setTimeout(() => n.remove(), 4000);
    out.append(n); pending = null;
    // the line and its way back are brought into view: the tapped button is a screen below them (review of R4)
    if ((back || takeBack) && typeof requestAnimationFrame === "function") requestAnimationFrame(() => { try { if (n.getBoundingClientRect().top < 64) n.scrollIntoView({ block: "center", behavior: "auto" }); } catch { /* a nicety */ } });
  }
  root.append(out);

  // ---- the ways: one line each, what it lets you spend a month in the first year, one button --------------------------------
  const perMonth = (r) => `about ${money(r.first ? r.first.spend / 12 : r.expected.firstYear / 12)} a month`;
  const planned = d.spendingYearly;
  // each way's risk on the worse of the two runs, the bad stretch of history named (UX 1: "Lasts to 95" sat under "lasts in about 4
  // of 10", from average markets only)
  const lineOf = (r) => {
    const f = r.first;
    // guardrails spend all of an income that pays for more than the plan (nothing is drawn, nothing is cut); with no income there
    // is nothing for a way to come "on top of"
    let short = r.key === "guardrails" && f && f.spend > planned + 0.5 && f.need < 0.5 ? "all your income after tax, which is more than you plan to spend; it is cut back only if savings have to help" : r.short;
    if (f && f.income < 0.5) short = short.replace(", on top of your income", "").replace(" on top of your income", "");
    const w = r.worst, e = r.expected, y = d.worstStartYear;
    let risk;
    if (endAt(e)) risk = `Runs out at ${endAt(e)} even if markets do as well as average.`;
    else if (w && endAt(w)) risk = `In a bad stretch like ${decade(y)} it runs out at ${endAt(w)}.`;
    else if (r.key !== "fixed-real" && f && Math.min(e.lowest, w?.lowest ?? Infinity) < f.spend * 0.9) risk = w && w.lowest <= e.lowest ? `In a bad stretch like ${decade(y)} it falls to about ${money(w.lowest / 12)} a month.` : `It can fall to about ${money(e.lowest / 12)} a month.`;
    else risk = w ? `Lasts to ${endAge}, even in a bad stretch like ${decade(y)}.` : `${cap(lasts(e))}.`;
    return `${cap(short)}. ${risk}`;
  };
  // the confirmation says what the plan now spends, and how it moves (UX 5: "Your plan now uses ..." hid that spending doubled)
  const wasMo = chosenRow?.first ? money(chosenRow.first.spend / 12) : null;
  const useWords = (r) => {
    const f = r.first, mo = money((f ? f.spend : r.expected.firstYear) / 12), when = f ? yearOf(r) : "in the first year";
    // "(it was $3,300)" only when the figure moved: a way that starts at the same figure says so
    const was = !wasMo ? "" : wasMo === mo ? ", as before" : ` (it was ${wasMo})`;
    if (r.key === "fixed-real") return `Your plan now spends the same every year: about ${mo} a month ${when}, raised with prices.`;
    if (r.key === "guardrails") return `Your plan now trims spending by ${shareWords(own.cut)} after bad years: about ${mo} a month ${when}${was}, about ${money(r.expected.lowest / 12)} at the lowest if markets do as well as average.`;
    // the two named rules (gap list, next 60, item 21)
    if (r.key === "endowment") return `Your plan now spends a share of a three-year average of savings: about ${mo} a month ${when}${was}, moving more slowly with markets.`;
    if (r.key === "ninety-five") return `Your plan now spends a share of savings, never under 95% of last year's: about ${mo} a month ${when}${was}, rising with markets and falling slowly.`;
    const base = `Your plan now spends ${r.key === "vpw" ? "what the years left can afford" : "a share of what is left"}: about ${mo} a month ${when}${was}, rising and falling with markets.`;
    return r.key === "vpw" && r.expected.success && r.expected.endReal < 1 ? `${base} Savings are spent down to $0 by ${d.endYear} on purpose.` : base;
  };
  const range = (x) => (Math.abs(x.highest - x.lowest) < 1 ? `spending stays at ${money(x.lowest)} a year` : `spending between ${money(x.lowest)} and ${money(x.highest)} a year`);
  const end = (x) => (x.success ? `${money(Math.max(0, x.endReal))} left at the end` : lasts(x));
  const shown = d.rows.filter((r) => !r.held || r.key === d.chosen);
  // a named rule the plan uses is one of the ways in sight, "yours"; the others (not held) are one quiet tap away
  const mineNamed = more.find((r) => r.key === d.chosen) ?? null;
  const named = more.filter((r) => r.key !== d.chosen && !r.held);
  const wayRow = (r) => ui.h("li", {},
    ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, ...titleWords(r.name, r.key === d.chosen ? ui.h("span", { class: "pill accent" }, "yours") : null, ui.h)), ui.h("span", { class: "rec-value" }, perMonth(r))),
    ui.h("div", { class: "rec-sub" }, lineOf(r)),
    // a named rule under "2 more ways": its plain line, then its two runs (they are not in "How this is worked out", which holds its
    // rule in full and its source: critic of 2026-11-15, P3, the rows were a wall with builder detail; all six records there were
    // 2,347 px at 390, docs/OPTIONAL.md R15)
    ...(named.includes(r) ? [ui.h("div", { class: "rec-sub" }, `With your assumptions: ${range(r.expected)}; ${end(r.expected)}.`),
      r.worst ? ui.h("div", { class: "rec-sub" }, `From ${d.worstStartYear}, the worst stretch: ${range(r.worst)}; ${end(r.worst)}.`) : null] : []),
    !r.offer ? null : ui.h("div", { class: "rec-foot" }, ui.button("Use this one", () => { pending = { text: useWords(r), back: { key: plan.retirement?.strategy }, part: named.includes(r) ? "ways" : null }; store.update((p) => { p.retirement = { ...(p.retirement ?? {}), strategy: r.key }; }); }, { class: "secondary" })));
  // on a phone each way reads name (with "yours" on its line), amount, words, one under the other (ul-l2, p8-strategy-rows-
  // crowd-320: at 320 px the name wrapped to three lines beside the amount and "yours" dropped under it). Scoped to the page
  root.append(ui.h("style", {}, "@media (max-width: 480px) { .ws-ways .rec-head { flex-direction: column; align-items: flex-start; gap: 2px; } .ws-ways .rec-value { white-space: normal; } } .ws-ways .ws-keep { white-space: nowrap; }"));
  root.append(ui.card(mineNamed ? "How much you could spend: five ways" : "How much you could spend: four ways",
    // (the card's title says what the figures are; this line says for when and with what. Six words shorter since "Set my own
    // numbers" took a row of the first view: the page's word count may only go down, tests/first-view.known.json)
    ui.h("p", { class: "muted small" }, `A month ${shown[0]?.first ? yearOf(shown[0]) : "in the first year"}${(shown[0]?.first?.income ?? 0) >= 0.5 ? ", with your income" : ""}${onTop}${shown[0]?.first?.year === thisYear ? "" : ", in today's dollars"}.`),
    which,
    ui.h("ul", { class: "records ws-ways" }, [...shown, ...(mineNamed ? [mineNamed] : [])].map(wayRow)),
    // two more named rules, beside the four (gap list, next 60, item 21): "2 more ways", shut unless just used
    named.length ? ui.h("div", { class: "folds" }, part(ctx, { id: "ways", kind: "more", n: named.length, noun: "ways", one: "way", open: waysOpen, body: () => ui.h("ul", { class: "records ws-ways" }, named.map(wayRow)) })) : null,
  ));

  // ---- How this is worked out: the rules, each way's first year in full, the ranges and the worst stretch of history -------
  const firstWords = (r) => {
    const f = r.first;
    if (!f) return null;
    const G = f.income >= 0.5;
    const lead = f.year === thisYear ? "This year" : `In ${f.year}`;
    const parts = (withTax) => list([`the ${money(f.spend)} you spend`, ...(f.health >= 0.5 ? [`${money(f.health)} of health insurance`] : []), ...(f.other >= 0.5 ? [`${money(f.other)} of one-time costs`] : []), ...(withTax && f.tax >= 0.5 ? [`about ${money(f.tax)} of tax`] : [])]);
    if (f.short >= 0.5) return `${lead}: savings have only about ${money(f.take)} left; ${G ? `with your ${money(f.income)} of income ` : ""}that covers about ${money(f.take + f.income)} of the ${money(f.spend + f.health + f.other + f.tax)} the year needs.`;
    if (f.take < 0.5) return G ? `${lead}: nothing from savings; your ${money(f.income)} of income pays for ${parts(true)}.` : `${lead}: nothing comes out of savings.`;
    const with_ = G ? `with your ${money(f.income)} of income, ` : "";
    const law = f.required >= 0.5 && f.take <= f.required + 0.5 ? " (the least the law allows)" : "";
    if (f.back >= 0.5 && f.need < 0.5 && G) return r.key === "fixed-real"
      ? `${lead}: take about ${money(f.take)} from savings${law}; your ${money(f.income)} of income already pays for ${parts(false)}, so the withdrawal, less its tax, goes back into savings.`
      : `${lead}: take about ${money(f.take)} from savings${law}; your ${money(f.income)} of income pays for ${parts(true)}, so all of the withdrawal goes back into savings.`;
    if (f.back >= 0.5) return `${lead}: take about ${money(f.take)} from savings${law}; ${with_}that pays for ${parts(true)}, and what is left of it goes back into savings.`;
    return `${lead}: take about ${money(f.take)} from savings; ${with_}that pays for ${parts(true)}.`;
  };
  // the ways are worked on the plan's own tax setting; on the quick flat rate its tax on a required withdrawal is not the real one,
  // so it is named as such beside the real figure the hero gives (UX 9: $3,429 above, $2,412 here, with no word why)
  const flatRate = Number(plan.retirement?.taxRate ?? 0.15);
  const flatTax = (plan.retirement?.taxMode ?? "flat") !== "brackets" && fy?.requiredTax >= 0.5 && Math.abs(fy.requiredTax - fy.taxes) >= 1
    ? [`The tax in each way is the plan's flat ${fmt.pct(flatRate, 0)} on money from pre-tax accounts (Retirement settings).`, `This year's required withdrawal really adds about ${money(fy.requiredTax)}: Required withdrawals works it out.`] : null;
  const heldWords = (r) => (r.held ? `Not offered: on your plan it would leave some of your ${money(r.under?.income ?? 0)} of income unspent in ${r.under?.year}.` : null);
  // ---- Set my own numbers (gap design #4, 2026-11-13): the lowest spending accepted, and how hard "Trim after bad years" trims.
  // Shut by default and nothing set; one form, one Save; the green line names what changed and the page's answer now
  // (plain labels, no way named in quotes inside the form: critic of gap design #4, P4)
  const MOVING = "The ways that move with markets";
  let cut = own.cut;
  // a raise the plan holds apart from its trim (put there by hand: the page asks one step) is kept, and said, while the trim
  // is left as it is (F5)
  const ownRaise = Math.abs(own.raise - own.cut) > 1e-9;
  const trimBox = ui.h("div", { class: "field", dataset: { trim: "" } });
  // (replaceChildren writes a null as the text "null": only the parts there are)
  const drawTrim = () => trimBox.replaceChildren?.(
    ui.h("span", { class: "field-label" }, "After bad years, trim spending"),
    choice(ctx, { id: "trim", label: "After bad years, trim spending", presets: TRIM_CHIPS, value: cut, own: { type: "percent", label: "Trim by", min: 1, max: 50 }, onPick: (x) => { cut = x; drawTrim(); } }),
    ui.h("small", { class: "help" }, ownRaise && Math.abs(cut - own.cut) < 1e-9 ? `and raise it back by ${shareWords(own.raise)} after good years (the step your plan holds), never past your plan`
      : "and raise it back by the same step after good years, never past your plan"));
  drawTrim();
  const ownNotice = (() => {
    if (!ownPending) return null;
    const { changes } = ownPending;
    ownPending = null;
    return ui.notice("ok", ownSavedWords({ changes, moving: d.chosen !== "fixed-real" && !d.chosenHeld && chosenRow ? movingWords(chosenRow) : null }));
  })();
  const ownForm = ui.form([
    { key: "floor", label: "Lowest spending you'd accept, a month", type: "money", min: 0, max: FLOOR_MONTHLY_CEILING, placeholder: `e.g. ${Math.max(500, Math.round((planned / 12) * 0.75 / 100) * 100).toLocaleString("en-US")}`, help: `today's dollars; leave blank for none. ${MOVING} never spend less while savings last` },
    { key: "upperBy", label: "Trim when the share of savings you take is this far above where it started", type: "percent", min: 0, max: 200, more: true, help: "the usual figure is 20 (a fifth above)" },
    { key: "lowerBy", label: "Raise it back when it is this far below", type: "percent", min: 0, max: 100, more: true, help: "the usual figure is 20 (a fifth below)" },
  ], { floor: own.floor > 0 ? own.floor : null, upperBy: own.upperBy, lowerBy: own.lowerBy }, (v) => {
    const next = { floor: v.floor ?? 0, cut, upperBy: v.upperBy ?? 0.2, lowerBy: v.lowerBy ?? 0.2 };
    const draft = { retirement: { ...(plan.retirement ?? {}) } };
    saveOwnNumbers(draft, next);
    ownPending = { changes: ownChanges(own, ownNumbers(draft.retirement), money) };
    store.update((p) => saveOwnNumbers(p, next));
  }, { submitLabel: "Save my numbers", moreOpen: Math.abs(own.upperBy - 0.2) > 1e-9 || Math.abs(own.lowerBy - 0.2) > 1e-9 });
  { const at = ownForm.querySelector?.(".form-more") ?? ownForm.querySelector?.(".form-actions"); if (at?.before) at.before(trimBox); else ownForm.append(trimBox); }
  // a save the form refuses (letters in the box): the green line of the save before goes, so the screen does not say both
  // "Saved" and what to fix (P5). The kit's own check speaks through the browser's "invalid", which does not bubble: caught
  // on its way down; a save that goes through redraws the page, with its own line
  // (the shell's copy of the same words at the foot of the screen goes with it)
  if (ownNotice) ownForm.addEventListener?.("invalid", () => { ownNotice.remove?.(); if (typeof document !== "undefined") document.querySelector?.(".save-echo.ok")?.remove(); }, true);
  // a lowest figure over what the plan spends, or one that empties savings: said in amber, under the green line of a save and
  // on every later visit (P1: $15,000 a month on a $7,000 plan was a plain "Saved")
  const overPlan = !!d.floorWarn && d.floorWarn.floor > d.floorWarn.planMonthly + 0.5;
  const floorSay = d.floorWarn ? floorRisk(d.floorWarn, money) : "";
  const floorNote = floorSay ? ui.notice("warn", floorSay) : null;
  if (floorNote?.dataset) floorNote.dataset.floorWarn = "";
  // a stored figure the sums refuse (put in the plan by hand): shown as the usual one, and said (F5)
  const replacedLine = own.replaced?.length ? ui.h("p", { class: "small", dataset: { replaced: "" } }, `${own.replaced.length === 1 ? "A figure" : "Some figures"} stored in your plan ${own.replaced.length === 1 ? "is" : "are"} outside what the sums can use, so the usual ${own.replaced.length === 1 ? "one is" : "ones are"} used and shown here. Save my numbers keeps what you see.`) : null;
  const floorLine = own.floor > 0 ? ui.h("p", { class: "small" }, `${MOVING} never spend under ${money(own.floor)} a month while savings last: the lowest you set. A year savings cannot pay it counts as running out.${overPlan ? ` "${DESCRIPTIONS.guardrails.name}" still never spends more than your plan.` : ""}`) : null;
  // one way's row inside "How this is worked out", shut until tapped: its rule, this year in full, the two runs, each a short
  // block with a little space after it (a person critic of r2, P6: eight or nine muted lines ran together), one line per
  // sentence or clause; then where it comes from, the one muted line
  const wayHow = (r, groups) => part(ctx, { id: `how-${r.key}`, kind: "item", title: r.name, body: () => ui.h("div", { dataset: { wayHow: r.key } },
    ...groups.map((g) => g.filter(Boolean)).filter((g) => g.length).map((g) => ui.h("div", { class: "small", dataset: { wayBlock: "" }, style: { margin: "0 0 10px" } },
      ...g.map((t) => ui.h("div", {}, t)))),
    ui.h("p", { class: "small muted", style: { margin: "0" } }, `Where it comes from: ${r.from}`)) });
  const wasOwnOpen = !!ownNotice;
  root.append(parts(ctx,
    { id: "own", kind: "own", open: wasOwnOpen, set: own.set, holds: ["floor", "trim", "upperBy", "lowerBy", "spendingFloor", "guard"], body: [
      ownNotice,
      floorNote,
      ui.h("p", { class: "muted small" }, "For the ways that move with markets. Leave them as they are and nothing changes."),
      replacedLine,
      ownForm,
    ] },
    { id: "how", kind: "how", body: [
    ui.h("p", { class: "small" }, `Each way runs on your plan with the returns you assume, and through the worst stretch of history for a plan like yours. Yearly amounts, in today's dollars. Tap a way to see its rule, this year in full and where it comes from.`),
    // each way is a row of its own that opens (kind "item": docs/OPTIONAL.md R11's rows that open; fix round r2: all of it at
    // once was 1,972 px at 390 for the family, over R15's 1,300). The ways in sight in full: the four, and a named rule the
    // plan uses; then the other named rules' rule and source (their runs are in their rows under "2 more ways")
    ui.h("div", { class: "folds", dataset: { ways: "" } },
      ...[...d.rows, ...(mineNamed ? [mineNamed] : [])].map((r) => wayHow(r, [
        // one short line per sentence or clause: no block over three lines on a phone
        sentences(r.how),
        firstWords(r) ? firstWords(r).split("; ").map((t, i, a) => `${cap(t)}${i < a.length - 1 ? "." : ""}`) : [],
        [`With your assumptions: ${range(r.expected)}; ${end(r.expected)}.`,
          r.worst ? `From ${d.worstStartYear}, the worst stretch: ${range(r.worst)}; ${end(r.worst)}.` : null,
          heldWords(r)],
      ])),
      ...named.map((r) => wayHow(r, [sentences(r.how)]))),
    ...(flatTax ?? []).map((t) => ui.h("p", { class: "small" }, t)),
    floorLine,
    d.guardNow ? ui.h("p", { class: "small", dataset: { guardNow: "" } }, guardHowWords(d.guardNow, d.guardNow.year)) : null,
    ui.h("p", { class: "small" }, `"${DESCRIPTIONS.percent.name}" and "${DESCRIPTIONS.guardrails.name}" start from ${fmt.pct(d.withdrawalRate, 1)} of savings (set on the Will the money last? page, under Retirement settings).`),
  ] }));
}

/**
 * The green line after "Save my numbers" (one sentence per case; module.test.mjs reads each). changes: ownChanges' clauses;
 * moving: the answer of a plan whose own way moves with markets (the hero's sentence), or null when the plan spends the same
 * every year.
 *   nothing changed                -> "Saved. Nothing changed."
 *   the plan's way moves           -> "Saved: never under $3,000 a month. This way spends about $5,900 a month in 2055; in a bad stretch like the 1970s it falls to about $3,000."
 *   the plan spends the same       -> "Saved: trims by 5% after bad years. Your own plan is unchanged; the ways above that move with markets now use these numbers."
 */
export function ownSavedWords({ changes = [], moving = null }) {
  if (!changes.length) return "Saved. Nothing changed.";
  const what = `Saved: ${changes.join("; ")}.`;
  return moving ? `${what} ${moving}` : `${what} Your own plan is unchanged; the ways above that move with markets now use these numbers.`;
}

