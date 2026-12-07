// modules/investments/limits/view.js -- DOM only. The room left this year first, then each
// person's limits with a bar, what each adult may put in a Roth IRA directly, and the deadlines.
import { compute, afterTaxRoom, afterTaxWords, setAfterTaxAnswer } from "./compute.js";
import { nameIn, NameIn, nameOf, verbFor } from "../../../core/words.js";
import { part, parts, choice, links } from "../../../core/ui/more.js";

/** The after-tax part's id and its title (pinned in qa/first-view-lib.mjs PINNED_TITLES, with its reason). */
export const AFTER_TAX_PART = "aftertax";
export const AFTER_TAX_TITLE = "After-tax money into Roth";
const YES_NO = [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }, { value: "unsure", label: "Not sure" }];
/**
 * The room as the shut row and each adult's heading say it (review o1 P1): "of room" only once both answers are yes; while
 * either is "Not sure", "if allowed" (most plans do not take after-tax money); a closed way shows no figure. At most 19
 * characters for two or three adults ($216,000 if allowed), under the status's 20.
 */
export const roomSays = (money, room, verdicts) => (verdicts.every((v) => v === "ok") ? `${money(room)} of room` : `${money(room)} if allowed`);
const headOf = (money, x) => (x.verdict === "full" ? "No room left" : x.verdict === "no" || x.verdict === "stuck" ? "Closed" : roomSays(money, x.room, [x.verdict]));
// after a tap on an answer: { part, pid }, so the shell's redraw keeps the part open and its green line names the new answer (R7, R17)
let pending = null;
/** For tests: forget a tap's pending green line. */
export const _reset = () => { pending = null; };

const RETURN = {
  married_joint: "Filing jointly",
  qualifying_surviving: "As a qualifying surviving spouse",
  single: "Filing single",
  head_of_household: "Filing as head of household",
};

export function render(root, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan, { today: fmt.today() });
  const money = (n) => fmt.money(n, cur);
  const room = d.totals.limit - d.totals.used;
  const hsaYear = d.kindYear.hsa;
  const yearNote = hsaYear > d.limitsYear
    ? `IRS limits for ${d.limitsYear}, and the HSA limits already published for ${hsaYear}; the others stay at ${d.limitsYear}'s until the IRS publishes ${d.year}'s.`
    : `IRS limits for ${d.limitsYear}.`;
  // the limits this year, the FSA, 529 and gift figures: one quiet row under the answer (review 2026-11-26, p6-limits-blank:
  // two seven-line paragraphs stood above everything)
  const generalLimits = () => [
    ui.h("p", { class: "small" }, `This year each person may put ${money(d.base["401k"])} into a 401(k), ${money(d.base.ira)} into IRAs (traditional and Roth together) and ${money(d.base.hsa)} into an HSA (health savings account: ${money(d.base.hsaFamily)} with family coverage). From age 50 you can put in more (from 55 for the HSA).`),
    ui.h("p", { class: "small" }, `${yearNote} Employer matches do not count against the 401(k) limit; employer HSA money does count against the HSA limit.`),
    ui.h("p", { class: "small" }, `A health FSA (pay set aside for this year's medical bills; unused money is mostly lost) takes up to ${money(d.fsa.limit)}. 529 college savings plans have no yearly limit, but one giver's gift of more than ${money(d.gift.exclusion)} a year to one child is reported on a gift tax return (Form 709), or up to ${money(d.gift.superfund)} at once, counted over five years.`),
    // the "cheapest place for the next dollar" idea, out of the hero (p6-hero-walls), drawn whatever the room
    ui.h("p", { class: "small" }, "Room in these accounts is usually the best place for the next dollar you save: the tax break comes on top of the growth.")];
  const LIMITS_PART = { id: "limits", kind: "more", n: 3, noun: "limits", body: generalLimits };
  // with no limit shown above it the row is "This year's limits", not "3 more limits" (c3 fix P18)
  const otherLimits = () => ui.h("div", {}, parts(ctx, { id: "limits", kind: "item", title: "This year's limits", body: generalLimits }));
  // no adult, or no pay on file (j38: a pension, Social Security or rent is income but not pay, and an IRA or 401(k) takes only
  // pay, IRC 219(b)(1)(B), 219(f)(1), 408A(c)(2)): the room cannot be said yet, so no verdict and no limits per person (p6-limits-blank: "You
  // can put up to $7,500 in a Roth IRA directly" for a plan with nobody in it)
  // (money already going in is an answer of its own: the room is worked from the dollar limits)
  const noAdults = !d.people.length, noIncome = !noAdults && !d.hasContributions && !d.payKnown;
  if (noAdults || noIncome) {
    root.append(ui.h("section", { class: "card accent hero" },
      // the heading says what its one button does (c3 fix P18: "Add who earns the money" over "Add your pay")
      ui.h("h1", {}, noAdults ? "Add who earns the money to see your room" : "Add your pay to see your room"),
      ui.h("p", { class: "lede" }, noAdults ? "Limits are per person, and the Roth one depends on income."
        : "A 401(k) or IRA takes only pay from work or business profit, not a pension, Social Security or withdrawals. An HSA needs a high-deductible health plan, not pay."),
      ui.row(noAdults ? ui.h("a", { class: "btn", href: "#/household/people" }, "Add the people in your home ›") : ui.h("a", { class: "btn", href: "#/cashflow/income" }, "Add your pay ›"))));
    root.append(otherLimits());
    return;
  }
  const many = d.people.length > 1;
  const head = d.totals.limit <= 0
    ? `${many ? "Each of you can" : "You can"} put up to ${money(d.base.ira)} in an IRA this year`
    : room > 0 ? `You have ${money(room)} of room left this year` : "Every account is filled to its limit";
  const lede = d.totals.limit <= 0
    ? "There is no 401(k), IRA or HSA on file yet. Add one on Net worth, or type what goes in on Retirement contributions."
    : d.hasContributions
      ? `${money(d.totals.used)} a year goes into your 401(k)s, IRAs and HSAs (retirement and health accounts with a tax break), out of ${money(d.totals.limit)} allowed for the accounts you have.${room > 0 ? "" : " Anything more goes to an ordinary investment account, taxed as it earns."}`
      : "Nothing is going in yet, so all of it is open. Type what goes in on Retirement contributions to see what is left.";
  root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, head), ui.h("p", { class: "lede" }, lede)));
  for (const w of d.warnings) root.append(ui.notice("warn", w));
  // (the "nothing on Retirement contributions yet" note is the hero's own line now)
  for (const n of d.notes) if (d.hasContributions || !/^Nothing on the Retirement contributions page/.test(n)) root.append(ui.notice("info", n));

  const others = (p) => d.people.filter((q) => q !== p).map((q) => nameIn(q.name)).join(" and ");
  const noHsaWhy = (p) => d.hsa.coverage === "none"
    ? "The HSA and FSA page says no one is on a high-deductible health plan (you pay more of each bill before the insurer pays), and only that kind of plan allows HSA money."
    : `Only ${d.hsa.coveredName ? `${nameIn(d.hsa.coveredName)} ${verbFor(d.hsa.coveredName, "is", "are")}` : "the person on the plan is"} on the health plan that allows an HSA (a high-deductible plan, here covering ${d.hsa.coveredName ? nameIn(d.hsa.coveredName) : "that person"} alone). If ${nameIn(p.name)} ${verbFor(p.name, "is", "are")} covered too, set family coverage on the HSA and FSA page.`;
  const sub = (p, r) => {
    if (r.kind === "hsa" && !r.eligible) return r.over > 0 ? `${money(r.over)} over: ${noHsaWhy(p)} Money put in anyway is taxed as wages.` : noHsaWhy(p);
    const parts = [r.over > 0 ? `${money(r.over)} over the limit` : `${money(r.room)} of room`];
    // the extra allowed with age, in plain words (j38: "catch-up" left the first view); under the age the row says nothing of it,
    // the shut "This year's limits" row does
    if (r.catchUp) parts[0] += r.catchUpCapped ? ` (includes ${money(r.catchUp)} extra, the most the pay allows)`
      : r.kind === "401k" && p.age >= 60 && p.age <= 63 ? ` (includes ${money(r.catchUp)} extra allowed at 60 to 63)`
      : ` (includes ${money(r.catchUp)} extra allowed from age ${r.catchUpAge})`;
    else if (r.catchUpCapped) parts[0] += " (no extra from age 50: it cannot be more than the pay left after the other 401(k) money)";
    if (r.shared) parts.push(`shares the family limit with ${others(p)}`);
    if (r.year !== d.limitsYear) parts.push(`${r.year} limit`);
    parts.push(r.accounts.length ? r.accounts.join(", ") : r.hasAccount ? null : "no such account on file");
    return parts.filter(Boolean).join(" · ");
  };
  const limitRow = (p, r) => {
    const none = r.kind === "hsa" && !r.eligible && !r.used;
    return ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, r.label, r.over > 0 ? ui.h("span", { class: "pill warn" }, "over") : null), ui.h("span", { class: "rec-value" }, none ? "None this year" : `${money(r.used)} of ${money(r.limit)}`)),
      none ? null : ui.h("div", { class: "progress", style: { margin: "6px 0 2px" } }, ui.h("span", { style: { width: `${r.limit > 0 ? Math.min(100, Math.round((r.used / r.limit) * 100)) : 100}%`, background: r.over ? "var(--bad)" : "var(--ok)" } })),
      ui.h("div", { class: "rec-sub" }, sub(p, r)),
      r.kind === "ira" && r.deduct && r.deduct.traditional > 0 ? ui.h("div", { class: "rec-sub" }, deductSay(p, r.deduct)) : null);
  };
  // how much of the traditional IRA money comes off this year's taxable income (IRC 219(g)), as the Federal estimate counts it
  // (round 8, equity-3: "a traditional IRA cuts this year's tax" for a household far over the limit)
  const deductSay = (p, x) => {
    const whose = nameOf(p.name);
    if (x.rule === "none") return `All ${money(x.traditional)} of the traditional IRA money comes off this year's taxable income, because you have no retirement plan at work.`;
    const why = x.rule === "spouse" ? "with a spouse who has a plan at work" : "with a plan at work";
    // the limit is tested on the return's income: a couple's joint income on a joint return (round 8 review: "Sam's is about
    // 154,400" was the couple's)
    const incomeIs = d.roth?.filingStatus === "married_joint" ? "your joint income is" : `${whose} income is`;
    const band = x.range ? ` (the deduction fades out between ${money(x.range[0])} and ${money(x.range[1])} of income; ${incomeIs} about ${money(x.magi)})` : "";
    const after = Math.max(0, x.traditional - x.deductible);
    // only what goes in after tax comes out tax-free; what it earns is taxed (Pub. 590-B): not as good as a Roth IRA
    const basis = `The ${money(after)} put in after tax comes out tax-free later; what it earns is taxed. Keep a record of it on your tax return (Form 8606).`;
    // this year's contribution can still be moved to a Roth IRA before the return is filed (a recharacterization, IRC
    // 408A(d)(6); Pub. 590-A), when this adult is under the Roth IRA's income limit
    const rp = (d.roth?.people ?? []).find((y) => y.id === p.id);
    const move = rp && rp.status !== "over" ? " You can still ask the IRA firm to move this year's contribution to a Roth IRA before you file." : "";
    return x.deductible >= x.traditional - 0.5 ? `All ${money(x.traditional)} of the traditional IRA money comes off this year's taxable income${band}.`
      : x.deductible > 0.5 ? `Only ${money(x.deductible)} of the ${money(x.traditional)} in a traditional IRA comes off this year's taxable income, ${why}${band}. ${basis}${move}`
      // what does better: a Roth IRA directly when this adult is under its income limit, else the backdoor route (the Roth card)
      : `None of the ${money(x.traditional)} in a traditional IRA comes off this year's taxable income, ${why}${band}. ${basis} ${rp?.status === "over" ? "The backdoor route below (into a traditional IRA, then converted to a Roth) usually does better." : `A Roth IRA usually does better, as its growth comes out tax-free.${move}`}`;
  };
  for (const p of d.people) root.append(ui.card(`${p.name}${p.age !== null ? `, ${p.age}` : ""}`, ui.h("ul", { class: "records" }, p.rows.map((r) => limitRow(p, r)))));

  if (d.roth) {
    const r = d.roth, [lo, hi] = r.phaseOut;
    const range = `${money(lo)} and ${money(hi)}`;
    const rangeYear = r.year !== d.year ? ` (the ${r.year} range; ${d.year}'s is not out yet)` : "";
    const how = r.filingStatus === "married_separate"
      ? (r.livedApart
        ? `Filing separately after living apart all year, each spouse counts as single: the amount shrinks between ${range} of their own income${rangeYear}.`
        : `Filing separately while living together, the amount shrinks between ${range} of each spouse's own income${rangeYear}, so above ${money(hi)} nothing can go in directly.`)
      : `${RETURN[r.filingStatus] ?? "On your return"}, the amount shrinks between ${range} of income${rangeYear}. The plan puts yours at about ${money(r.magi)}.`;
    const line = (x) => {
      const nm = x.name === "You" ? null : x.name;   // "You" is the compute's stand-in when no adult is on People
      const who = NameIn(nm);
      const title = x.allowed > 0 ? `${who} can put up to ${money(x.allowed)} in a Roth IRA directly this year` : x.status === "over" ? `${who} cannot put money in a Roth IRA directly this year` : `${who} ${verbFor(nm, "has", "have")} no Roth IRA room left this year`;
      const why = [];
      if (r.separate) why.push(`Own income about ${money(x.magi)}.`);
      why.push(x.status === "ok" ? "Under the income limit, so the full amount." : x.status === "partial" ? `Income is inside the band, so the ${money(x.full)} is cut to ${money(x.reduced)}.` : "Over the income limit. The backdoor route still works: put money in a traditional IRA without a deduction, then convert it to a Roth.");
      if (x.traditional > 0 && x.status !== "over") why.push(`The ${money(x.traditional)} going into a traditional IRA uses the same yearly limit${x.allowed < x.reduced ? `, which leaves ${money(x.allowed)}` : ""}.`);
      if (x.over > 0) why.push(`${money(x.roth)} is going in, ${money(x.over)} too much.`);
      else if (x.roth > 0) why.push(`${money(x.roth)} is going in now${x.allowed > x.roth ? `, so ${money(x.allowed - x.roth)} more fits` : ""}.`);
      return ui.h("li", {},
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, title, x.over > 0 ? ui.h("span", { class: "pill warn" }, "over") : null)),
        ui.h("div", { class: "rec-sub" }, why.join(" ")));
    };
    // the answer for each adult first; the income-limit rules one quiet row under it (p6-limits-blank)
    root.append(ui.card("Roth IRA: how much can go in directly",
      ui.h("ul", { class: "records" }, r.people.map(line)),
      ui.h("div", { class: "folds" }, part(ctx, { id: "roth-how", kind: "how", body: () => [
        ui.h("p", { class: "small" }, "A Roth IRA is taxed now: what goes in has already been taxed, and what it grows comes out tax-free later. A traditional IRA is the other way round. A Roth IRA has an income limit. Under it, each adult can put in the full IRA amount; across a band of income the amount shrinks; above it nothing can go in directly. The income that counts is the total on the tax return before the standard deduction (the fixed amount everyone may take off), with any traditional IRA deduction added back."),
        ui.h("p", { class: "small" }, how)] })),
    ));
  }
  // after-tax money into Roth, the "mega backdoor" (gap list, next 60, item 28): one quiet row, only for a household with
  // a 401(k) or 403(b) at work; nothing in it is counted in the plan
  const at = afterTaxRoom(plan, { today: fmt.today() }, d);
  const saved = pending?.part === AFTER_TAX_PART ? pending : null;
  pending = null;
  // the quiet rows of the page, one card: the other limits, then after-tax money into Roth (only with a 401(k) or 403(b) at work)
  let afterTax = null;
  if (at.people.length) {
    const open = at.people.filter((x) => x.verdict === "ok" || x.verdict === "ask");
    const says = at.total > 0 ? roomSays(money, at.total, open.map((x) => x.verdict)) : at.people.every((x) => x.verdict === "full") ? "no room left" : "not possible";
    afterTax = { id: AFTER_TAX_PART, kind: "own", title: AFTER_TAX_TITLE, set: at.set, says, open: !!saved, body: () => afterTaxBody(ctx, at, { money, saved }) };
  }
  root.append(ui.h("div", {}, parts(ctx, LIMITS_PART, afterTax)));
  root.append(ui.card("Deadlines",
    ui.h("ul", { class: "records" }, d.deadlines.map((x) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, x.label), ui.h("span", { class: "rec-value" }, fmt.date(x.date))), ui.h("div", { class: "rec-sub" }, x.note)))),
  ));
  // the way on, last (j38): through the topic, the Roth row only when the Roth card is drawn; no "says", to keep the first view small
  root.append(links(ctx, [
    { href: "#/retirement/contributions", ask: "What goes in from pay?" },
    { href: "#/taxes/hsa-fsa", ask: "Who gets a health savings account?" },
    d.roth ? { href: "#/retirement/roth-conversions", ask: "Convert to a Roth?" } : null,
  ]));
}

/**
 * The after-tax part's body: what it is in two sentences, then each adult with a 401(k) or 403(b) at work (the room, the
 * answer, how the room is worked out, and the two questions as chips), then the tax line and the way to Retirement
 * contributions. A chip writes its answer at once (store.update); the part stays open and its green line names the answer.
 */
function afterTaxBody(ctx, at, { money, saved }) {
  const { ui } = ctx;
  const words = (x) => afterTaxWords(x, { money, year: at.year, limit: at.limit, limitYear: at.limitYear });
  const who = saved ? at.people.find((x) => x.id === saved.pid) : null;
  const ask = (x, key, label, value) => ui.h("div", { dataset: { ask: key } },
    ui.h("p", { class: "small", style: { margin: "10px 0 6px" } }, label),
    choice(ctx, { id: `${key}-${x.id}`, label, presets: YES_NO, value: value === true ? "yes" : value === false ? "no" : "unsure",
      onPick: (v) => { pending = { part: AFTER_TAX_PART, pid: x.id }; ctx.store.update((draft) => { setAfterTaxAnswer(draft, x.id, key, v); }); } }));
  const person = (x) => {
    const w = words(x);
    return ui.h("li", { dataset: { person: x.id ?? "" } },
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, NameIn(x.name)), ui.h("span", { class: "rec-value" }, headOf(money, x))),
      // the answer in the text's own color; when no pay is on file, that the full limit is used and the way to the Income
      // page (review o1 F4); how the room is worked out under it, quieter
      ui.h("p", { class: "small", style: { margin: "4px 0 6px" } }, [w.line, w.next].filter(Boolean).join(" ")),
      w.pay ? ui.h("p", { class: "small", style: { margin: "0" } }, w.pay) : null,
      w.pay ? ui.h("a",{ href: "#/cashflow/income", class: "small", dataset: { pay: x.id ?? "" }, style: { display: "inline-flex", alignItems: "center", minHeight: "44px" } }, "Add pay on the Income page ›") : null,
      ui.h("div", { class: "rec-sub" }, [w.sum, w.regular, w.catchUp].filter(Boolean).join(" ")),
      x.verdict === "full" ? null : ask(x, "afterTax", w.q1, x.afterTax),
      x.verdict === "full" || x.afterTax === false ? null : ask(x, "afterTaxToRoth", w.q2, x.toRoth));
  };
  return [
    who ? ui.notice("ok", `Saved. ${words(who).line}`) : null,
    ui.h("p", { class: "small" }, "Some work plans take money after tax on top of the usual 401(k) limit, and let you move it to Roth, where it grows tax-free. It works only if the plan allows it."),
    ui.h("ul", { class: "records" }, at.people.map(person)),
    ui.h("p", { class: "small" }, "Only what the money earns before the move is taxed, so moving it soon after it goes in keeps the tax small. This is information, not advice."),
    ui.h("p", { class: "small", style: { marginBottom: "0" } }, "Nothing here changes your plan. The room uses what goes in from pay and from the employer, which you can change here:"),
    ui.h("a", { href: "#/retirement/contributions", class: "small", style: { display: "inline-flex", alignItems: "center", minHeight: "44px", justifySelf: "start" } }, "What you save for retirement ›"),
  ];
}
