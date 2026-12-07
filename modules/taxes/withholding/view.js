// modules/taxes/withholding/view.js -- DOM only. Simple first (docs/OPTIONAL.md; opt C12, gap #30; usability review
// 2026-11-26, p9-withholding-hero-wall): the change to ask for as the headline ("Ask Ana's work to take out $2,627 more per
// paycheck"), at most two short lines, the form button and "Print what to write" (a sheet of what to write on the form, line
// by line), then the year's tax, what is taken out by December and what is left in April as figures. The form's name and
// steps, how the estimate is worked out and the pay stub boxes are quiet rows one tap away.
import { compute, step3Words, addJanuaryWords, firstMove, w4Changes, w4Sheet, formFor, paycheckShare, CATCH_UP_SHARE } from "./compute.js";
import { compute as computeEstimated, asksFirst } from "../estimated/compute.js";
import { ASK } from "../estimated/view.js";
import { ASK_LEDE } from "../federal/view.js";
import { ratePct } from "../federal/compute.js";
import { PERIOD_OPTIONS } from "../../../core/math/periods.js";
import { isYou, nameIn, NameIn, nameOf, NameOf, verbFor } from "../../../core/words.js";
import { parts, links } from "../../../core/ui/more.js";
import { reportFrame, printSheet } from "../../reports/report-kit.js";

// what the last save was, kept for the redraw the shell makes after it: { part, said, before (the headline then) }
let pending = null;
// the visit (its route object) on which "Print what to write" drew the sheet: the redraw after a save keeps it on the page,
// a new visit starts without it
let sheetFor = null;

/** The headline after a save, said as the new answer (docs/OPTIONAL.md R7): "You would now owe about $1,730 in April". */
export const nowHead = (head) => String(head)
  .replace(/ would (likely )?(owe|get) /g, (m, l, v) => ` would now ${l ?? ""}${v} `)
  .replace(/^Your withholding (is|looks) about right( \(our estimate\))?$/, (m, v, o) => `Your withholding ${v === "is" ? "is now" : "now looks"} about right${o ?? ""}`);

/**
 * sheetRows(f, { money, year, later }) -> [{ step, write, note }]: one form of w4Sheet in words, line by line, as the 2026 Form
 * W-4 or W-4P has its steps. `write` is what goes on the line ("Leave blank", "As on your W-4 now", a figure, a ticked box);
 * `note` says why in plain words. Never a line for Step 1(b): the plan holds no such number and the person writes it in.
 * `later` (the page's too-big case: the catch-up is over half a paycheck's take-home): Step 4(c) carries January's figure, as
 * the headline asks, and says this year's bill waits for filing; without it the sheet is as before.
 */
export function sheetRows(f, { money, year, later = false }) {
  const W = f.form, pen = W === "W-4P", pay = pen ? "payment" : "paycheck";
  const k = f.known, asNow = `As on your ${W} now`;
  const next = Number(year) + 1;
  const left = f.left === 1 ? `the one ${pay} left` : `the ${f.left} ${pay}s left`;
  const blankOr = (v) => (v >= 0.5 ? money(v) : "Leave blank");
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const p = f.step3.plan;
  const planWords = p.over ? `Your plan's income is over ${money(p.limit)}, where the form leaves Step 3 blank.`
    : p.amount >= 0.5 ? `Your plan: ${[p.kids ? `${plural(p.kids, "child", "children")} under 17 × ${money(p.perChild)}` : null, p.others ? `${plural(p.others, "other dependent", "other dependents")} × ${money(p.perOther)}` : null].filter(Boolean).join(" and ")} = ${money(p.amount)}.`
    : "Your plan has no children or other dependents.";
  const rows = [];
  rows.push({ step: "Step 1(a)", write: "Your name and address", note: "Fill these in yourself." });
  rows.push({ step: "Step 1(c)", write: `☒ ${f.status.box}`, note: k ? "" : "How your plan files." });
  // Step 2: a job's W-4 has the two-jobs box; a W-4P asks for the yearly amounts from jobs and smaller pensions
  if (!pen) {
    const s = f.step2;
    const why = s.jobs <= 1 ? "One job." : s.jobs === 2 ? null : "With three or more jobs the box does not fit: the IRS estimator (Step 2(a)) works it out.";
    if (k && s.tick) rows.push({ step: "Step 2", write: "☒ The box in 2(c)", note: "There are only two jobs between you: check it on the other job's W-4 too." });
    else if (k) rows.push({ step: "Step 2", write: "Leave blank", note: why ?? "Step 4(c) below is worked out with this box empty. With only two jobs between you, checking 2(c) on both W-4s is the other way to fix it: then Step 4(c) needs less, so check this page after the next pay stubs." });
    else rows.push({ step: "Step 2", write: asNow, note: why ?? "The box in 2(c) is for when there are only two jobs between you." });
  } else {
    const s = f.step2;
    rows.push({ step: "Step 2(b)", write: asNow, note: s.total >= 0.5 ? `Your plan: ${[s.job >= 0.5 ? `${money(s.job)} a year from jobs in (i)` : null, s.lower >= 0.5 ? `${money(s.lower)} a year from smaller pensions in (ii)` : null].filter(Boolean).join(", ")}, ${money(s.total)} in (iii).` : "Your plan has no job and no smaller pension, so it is blank." });
  }
  // Steps 3 to 4(b): on one form only (the highest-paying job, or the pension that pays the most when there is no job)
  if (pen && !f.carries) {
    const where = f.step2.job >= 0.5 ? "on the W-4 for the job" : "on the W-4P of the pension that pays the most";
    for (const step of ["Step 3", "Step 4(a)", "Step 4(b)"]) rows.push({ step, write: "Leave blank", note: step === "Step 3" ? `Steps 3 to 4(b) go ${where}.` : "" });
  } else {
    const s3 = f.step3, cut = f.change === "cut";
    const jan = s3.january === null || s3.january === undefined ? ""
      : s3.january >= 1 ? ` In January ${next}, make it ${k ? money(k.credits + s3.january) : `${money(s3.january)} more than before this change`}, or next year's ${pay}s would take out too little (a ${W} stays until you change it).`
      : ` In January ${next}, set it back${k ? ` to ${k.credits >= 0.5 ? money(k.credits) : "blank"}` : " to what it said before"}: a ${W} stays until you change it.`;
    const one = !pen && !f.carries ? " Steps 3 to 4(b) go on the higher-paying job's W-4 only." : "";
    if (cut) rows.push({ step: "Step 3", write: k ? blankOr(s3.write) : `${money(s3.add)} more than now`, note: `That is ${money(s3.add)} more than now: each ${pay} takes out less and the refund shrinks.${jan}` });
    else if (k) rows.push({ step: "Step 3", write: blankOr(s3.write), note: s3.alt ? `${planWords.replace(/\.$/, "")} could go here. That takes about ${money(s3.alt)} less from each ${pay}, so add ${money(s3.alt)} to Step 4(c) as well if you claim it.` : `${planWords}${one}` });
    else rows.push({ step: "Step 3", write: asNow, note: `${planWords}${one}` });
    rows.push({ step: "Step 4(a)", write: k ? blankOr(f.step4a) : asNow, note: "" });
    const dd = f.deductions ?? { itemized: 0, senior: 0 };
    const counted = [dd.itemized >= 1 ? `the ${money(dd.itemized)} your plan itemizes above the standard deduction` : null, dd.senior >= 1 ? `the ${money(dd.senior)} deduction at 65 or older` : null].filter(Boolean);
    rows.push({ step: "Step 4(b)", write: k ? blankOr(f.step4b) : asNow,
      note: `${k ? "Blank means the standard deduction. " : ""}${counted.length ? `This page's figure already counts ${counted.join(" and ")}, so leave ${counted.length > 1 ? "them" : "it"} out here. ` : ""}If you have tips, overtime pay or interest on a car loan, the worksheet on page 4 of the form turns them into an amount for this line; this page does not count them yet.` });
  }
  // Step 4(c): the page's own figure (the extra for the paychecks left), and the whole year's for January
  const c = f.step4c;
  if (f.change === "add" && later) {
    // usability review 2026-12-07 (p9-wh-headline): the sheet asks what the headline asks, never the whole catch-up
    const j = c.january ?? c.more;
    const each = f.left === 1 ? left : `each of ${left}`;
    if (j >= 1) rows.push({ step: "Step 4(c)", write: k ? money(c.now + j) : `${money(j)} more than now`, note: `${k && c.now >= 0.5 ? `${money(j)} more than the ${money(c.now)} there now. ` : ""}This covers ${next}'s tax as the year goes. Clearing this year's bill would take ${money(c.more)} more from ${each}, over half of ${f.left === 1 ? "it" : "each"}, so that bill is paid when you file.` });
    else rows.push({ step: "Step 4(c)", write: k ? blankOr(c.now) : asNow, note: `No change here: ${next} needs no extra, and this year's bill is paid when you file.` });
  } else if (f.change === "add") {
    const jan = c.january === null || c.january === undefined ? ""
      : c.january >= 1 ? ` In January ${next}, change it to ${k ? money(c.now + c.january) : `${money(c.january)} more than before this change`}: a ${W} stays until you change it.`
      : ` In January ${next}, take the extra off again${k && c.now >= 0.5 ? ` (back to ${money(c.now)})` : ""}: a ${W} stays until you change it.`;
    rows.push({ step: "Step 4(c)", write: k ? money(c.write) : `${money(c.more)} more than now`, note: `${k && c.now >= 0.5 ? `${money(c.more)} more than the ${money(c.now)} there now, for` : "For"} ${left} this year: that clears the bill.${jan}` });
  } else rows.push({ step: "Step 4(c)", write: k ? blankOr(c.write ?? 0) : asNow, note: f.change ? "No change here." : "" });
  if (pen) rows.push(f.noWithholding?.tick
    ? { step: "No withholding", write: "☒ Check it", note: "Your plan's tax is covered without any tax from this pension, this year and next (about: next year's tax is taken as this year's)." }
    : { step: "No withholding", write: "Leave it empty", note: "Checking it stops all federal tax from this pension; the tax would then be due in April, or in quarterly payments." });
  rows.push({ step: "Step 5", write: "Sign and date it", note: pen ? "Then send it to whoever pays the pension." : "Then give it to whoever runs payroll at work." });
  return rows;
}

/** The sheet of what to write, as nodes: one form per earner (per pension for a W-4P), in the report kit's sheet. */
export function sheetNode(ctx, sheet, { today, later = false } = {}) {
  const { ui, fmt } = ctx;
  const money = (n) => fmt.money(n, ctx.plan?.meta?.currency);
  const kinds = [...new Set(sheet.forms.map((f) => f.form))];
  const title = `What to write on your ${kinds.join(" and ")}`;
  const { wrap, sheet: el } = reportFrame(ui, { title });
  // the page keeps its one filled button: the frame's print button is outlined here (scoped to this sheet's own row)
  try { wrap.querySelector?.(".row > button")?.classList?.add("secondary"); } catch { /* a stand-in without classList */ }
  wrap.append(ui.h("style", {}, ".wh-form + .wh-form { break-before: page; } .wh-form .rp-rh > span:first-child { white-space: nowrap; } .wh-form .rp-rh > span:last-child { text-align: right; } .wh-nb { white-space: nowrap; }"));
  const nm = (n) => (n === "You" ? null : n);
  // a form's name never breaks at its hyphen ("W-" at the end of a line, "4" on the next)
  const nb = (t) => ui.h("span", { class: "wh-nb" }, t);
  el.append(ui.h("h1", {}, "What to write on your ", kinds.flatMap((k, i) => (i ? [" and ", nb(k)] : [nb(k)]))),
    ui.h("p", { class: "rp-sub" }, `For ${sheet.year}, from your plan on ${fmt.date(today ?? fmt.today())}. A new form replaces the old one, and the change starts with the next ${kinds.includes("W-4") ? "paycheck" : "payment"}.`));
  for (const f of sheet.forms) {
    const pen = f.form === "W-4P";
    const lead = !f.change ? `No change on this one. Each pension has its own ${f.form}: if you fill in a new one, this is what goes on it.`
      : f.known ? `Steps 1 to 4(b) are the W-4 this page works out ${nameOf(nm(f.name))} withholding with (the one on the Paycheck page); the change is in Step ${f.change === "cut" ? "3" : "4(c)"}.`
      : `${pen ? "This pension's" : `${NameOf(nm(f.name))} paycheck's`} tax was typed from ${pen ? "a statement" : "a pay stub"}, so copy Steps 1 to 4(b) from the ${f.form} you have now (${pen ? "the payer" : "payroll"} can give you a copy); the change is in Step ${f.change === "cut" ? "3" : "4(c)"}.`;
    el.append(ui.h("section", { class: "wh-form" },
      ui.h("h2", {}, "Form ", nb(f.form), ` for ${f.payer ?? `${nameOf(nm(f.name))} ${pen ? "pension" : "job"}`}`),
      ui.h("p", {}, lead),
      ui.h("ul", { class: "rp-recs" }, sheetRows(f, { money, year: sheet.year, later }).map((r) => ui.h("li", {},
        ui.h("div", { class: "rp-rh" }, ui.h("span", {}, r.step), ui.h("span", {}, r.write)),
        r.note ? ui.h("div", { class: "rp-rs" }, r.note) : null)))));
  }
  if (sheet.rest.length) el.append(ui.h("p", {}, sheet.rest.map((r) => `${NameOf(nm(r.name))} ${r.form}: no change needed.`).join(" ")));
  el.append(ui.h("p", { class: "rp-foot" }, `The steps are those of the 2026 ${kinds.map((k) => `Form ${k}`).join(" and ")} (IRS, read 2026-11-13); the amounts are this page's for ${sheet.year}. After the first new ${kinds.includes("W-4") ? "pay stub" : "payment"}, type its federal tax under What a paycheck withholds to check it.`));
  return { wrap, sheet: el, title };
}

export function render(root, ctx) {
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta.currency;
  const today = fmt.today();
  // estimates: the figures worked out here where nothing was typed (spec 8.4), which the headline marks "(our estimate)"
  const d = compute(plan, { today, estimates: true });
  const money = (n) => fmt.money(n, cur);
  const just = pending; pending = null;
  // whenever any earner's withholding comes from pay (no pay stub figure typed for them), the answer is the estimate: the
  // withholding payroll would work out (the Paycheck page) for them and the typed figures for the rest, the same figure
  // Estimated payments, the Federal estimate and Quick answers use; it never counts an earner as $0 withheld
  const est = d.estimate, guessed = est.from === "paycheck" || est.from === "mixed";
  const v = guessed ? est.verdict : d.verdict, bal = guessed ? est.balance : d.balance;
  const sg = guessed ? est.suggestion : d.suggestion;
  const paidElse = d.estimatedPaid + (est.otherPaid || 0);
  const estNames = est.people.filter((p) => p.estimated);
  // with business income the year's tax includes self-employment tax (yearTax), which the Federal estimate's total leaves out
  // (its own figure, seOwn, as the Federal estimate's walk says it; seTax is the business's whole effect, deductions off)
  const seBit = d.seOwn >= 1 ? `, ${money(d.seOwn)} of it self-employment tax on business income` : "";
  // credits worth more than the tax (the refundable child tax credit): no tax, and the rest comes back with the refund
  const back = d.creditsBack > 0.5;
  const taxWords = back ? `no federal tax, and about ${money(d.creditsBack)} of credits come back on top of what is withheld` : `about ${money(d.totalTax)} of federal tax${seBit}`;
  // the first adult Get started left unnamed ("Me", or the compute's "You" when no adult is on People) reads "you" and "your",
  // the partner it named "My spouse" reads "your spouse"; a typed name as before (Review 2026-11-06 round 7)
  const nm = (n) => (n === "You" ? null : n);
  const whose = (x) => nameOf(nm(x.name));
  const said = (n) => nameIn(nm(n)) !== String(n ?? "");   // Get started's own name, said as "you" or "your spouse"
  const andList = (names) => names.map((n, i) => (i ? nameIn(nm(n)) : NameIn(nm(n)))).join(" and ");
  // the W-4 change and the earner it is on (w4Changes: the page's own choice); a pension's is the W-4P, paid in payments (gap #30)
  const changes = w4Changes(d);
  const penFor = (ret) => { const c = changes.find((x) => x.ret === ret); return !!c && formFor(plan, c.who.personId, { today }) === "W-4P"; };
  // a cut gives the Step 3 figure for the paychecks left and, when it differs, the whole year's for January (step3Words:
  // a W-4 stays until it is changed; Review 2026-11-06)
  const w4 = (x, back = d.creditsBack, pen = false) => {
    const W = pen ? "W-4P" : "W-4", pay = pen ? "payment" : "paycheck";
    return x.kind === "add" ? ` Ask for ${money(x.perPaycheck)} more ${x.paychecks === 1 ? `on the one ${pay} left on ${whose(x)} ${W} (Step 4(c), "extra withholding"); that clears it.` : `per ${pay} on ${whose(x)} ${W} (Step 4(c), "extra withholding") for the ${x.paychecks} ${pay}s left this year; that clears it.`}${x.january === null || x.january === undefined ? "" : ` ${addJanuaryWords(x.january, d.year, money, pen)}`}`
      : x.kind === "cut" && (x.takeHome ?? x.perPaycheck) >= 1 ? ` That is about ${money(x.takeHome ?? x.perPaycheck)} a ${pay} lent to the IRS${x.all ? `, all of what each ${pay} takes out` : ""}${back > 0.5 ? ` (the ${money(back)} of credits comes back whatever the ${W} says)` : ""}. ${x.step3 ? step3Words(x, x.paychecks, { year: d.year, whose: x.name && !isYou(nm(x.name)) ? nameOf(x.name) : null, pension: pen }) : `A new ${W} with an amount in Step 3 or 4(b) brings ${pen ? "each payment" : "take-home"} up and the refund down.`}`
      : x.kind === "estimates" ? (x.noPay ? " No tax comes out of pay for this return: the Estimated payments page works out the payments." : " No paycheck is left this year to change: the Estimated payments page works out a payment instead.") : "";
  };
  // filing separately, each return settles on its own: one return's refund cannot pay the other's bill (byReturn; Review
  // 2026-11-06: "You would likely get about $540 back" while Bo's own return owed 1,660)
  const rets = est.from !== "none" && Array.isArray(est.returns) && est.returns.length > 1 ? est.returns : null;
  // the answer rests on tax worked out from pay (compute's `estimates`, spec 8.4; critic F3: the list was worked out and never
  // shown): the headline says so once, at its end, "You would owe about $5,253 in April (our estimate)", in place of "likely"
  const ours = (d.estimates ?? []).some((x) => x.key === "withheld") ? " (our estimate)" : "";
  const owing = rets ? rets.filter((x) => x.verdict === "owe") : [], getting = rets ? rets.filter((x) => x.verdict === "refund") : [];
  const sum = (xs) => xs.reduce((t, x) => t + x.balance, 0);
  const retHead = !rets ? null
    : owing.length && getting.length ? `${NameIn(nm(owing[0].name))} would owe about ${money(owing[0].balance)} in April; ${nameIn(nm(getting[0].name))} would get about ${money(-getting[0].balance)} back`
    : owing.length ? `${owing.length > 1 ? "You" : NameIn(nm(owing[0].name))} would owe about ${money(sum(owing))} in April`
    : getting.length ? `${getting.length > 1 ? "You" : NameIn(nm(getting[0].name))} would get about ${money(-sum(getting))} back`
    : `Your withholding ${guessed ? "looks" : "is"} about right`;
  // two unmarried partners (taxes/federal `partners`, j2-F35): each files their own return, so their returns settle apart
  // (`rets`, the words "you each file your own return", never "filing separately", the married term); when the plan cannot tell
  // whose pay is whose, no April answer and no W-4 change for the two of them together
  const pt = d.partners ?? null, unsplit = !!pt && !pt.separate;
  const verdictHead = !d.hasIncome ? null : unsplit ? "You each file your own tax return" : retHead ?? (v === "owe" ? `You would owe about ${money(bal)} in April` : v === "refund" ? `You would get about ${money(-bal)} back` : v === "about right" ? `Your withholding ${guessed ? "looks" : "is"} about right` : null);
  // the answer as the April verdict: what the green line after a save compares and names (R7)
  const answerHead = !d.hasIncome ? "Is enough tax taken out of your pay?" : verdictHead ? `${verdictHead}${unsplit ? "" : ours}` : "Is enough tax coming out of your pay?";
  // each return's own line: its tax, its own withholding, what is left, the W-4 change on it, and its own penalty test
  const retLine = (x) => ui.h("li", {},
    ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${NameOf(nm(x.name))} return`), ui.h("span", { class: "rec-value" }, x.verdict === "owe" ? `owes ${money(x.balance)}` : x.verdict === "refund" ? `${money(-x.balance)} back` : "about right")),
    ui.h("div", { class: "rec-sub" }, `${x.back > 0.5 ? `no federal tax, and ${money(x.back)} of credits come back` : `about ${money(x.owed)} of federal tax`}; ${x.people.length && x.withheld >= 0.5 ? `${money(x.withheld)} withheld from ${whose(x)} pay` : `nothing withheld from ${whose(x)} pay${x.people.length ? " yet" : ""}`}${x.paid >= 0.5 ? `, ${money(x.paid)} paid otherwise` : ""}.${x.verdict === "about right" ? " Within a few hundred dollars: nothing to change." : w4(x.suggestion, x.back, penFor(x))}`),
    x.penaltyRisk ? ui.h("div", { class: "rec-sub" }, `${NameOf(nm(x.name))} pay takes out less than the safe amount for this return (${money(x.harbour.required)}, ${x.harbour.label === "90% of this year's" ? "90% of its tax" : x.harbour.label}), so an underpayment penalty is possible. More withheld before December counts as paid through the year.`) : null);
  // the one thing to do first, as the hero's filled button (stress test MR-7); "Type your pay stub figure" opens the paycheck
  // part below in place, scrolls it into view and puts the cursor in it. A change on a pension gets the W-4P (gap #30).
  const firstRet = rets ? (rets.find((x) => x.verdict === "owe") ?? rets.find((x) => x.verdict === "refund")) : null;
  const pen = rets ? (firstRet ? penFor(firstRet) : false) : penFor(null);
  const mv = unsplit ? null : firstMove({ hasIncome: d.hasIncome, guessed, verdict: v, suggestion: sg, returns: rets, noPay: est.from === "none", tax: d.totalTax, pension: pen });
  let partsEl = null;
  const toStub = (box = null) => {
    const fold = partsEl?.querySelector?.('[data-part="paycheck"]');
    if (!fold) return;
    fold.open = true; fold.scrollIntoView({ block: "start", behavior: "smooth" });
    ((box ? fold.querySelector(`[name="${box}"]`) : null) ?? fold.querySelector("input"))?.focus({ preventScroll: true });
  };
  const stubBtn = (cls) => ui.h("button", { type: "button", class: cls, onClick: () => toStub() }, "Type your pay stub figure");
  // usability review 2026-12-07 (p9-wh-wrong-audience): nothing known about tax taken out of a pension, an IRA withdrawal or
  // pay, and nothing said: the page asks the Federal estimate's and Estimated payments' one question first, as chips, on
  // the same condition (asksFirst; design log 2026-11-26 "Ask before saying behind")
  let asking = false;
  if (d.hasIncome) { try { asking = asksFirst(plan, computeEstimated(plan, { today })); } catch { asking = false; } }
  const ty = plan.taxes?.thisYear ?? {};
  const noPayTax = d.hasIncome && !asking && est.from === "none" && !(d.wages >= 1);
  // the person said none ("No, none" here or on Estimated payments, or 0 typed as withheld so far)
  const saidNone = noPayTax && ty.withheldTyped === true && !(Number(ty.withheld) > 0);
  const selfOnly = noPayTax && !saidNone && d.seOwn >= 1;
  // the paycheck boxes are the page's one task: pay on file, nothing typed, nothing worked out from it (design log
  // 2026-11-26 "Estimated payments says where to pay": the hero's step yields the filled look to the form open for it)
  const stubTask = d.hasIncome && !asking && est.from === "none" && d.wages >= 1 && !d.withholding.hasSetup && ty.withheldTyped !== true && !(Number(ty.withheld) > 0);
  // gap #30: what to write on the form, line by line, drawn under the answer and printed in place ("Print what to write")
  const sheetHost = ui.h("div");
  const drawSheet = (print) => {
    const sheet = w4Sheet(plan, d, { today });
    if (!sheet) return;
    // the too-big case (worked out below, before the first draw): the sheet carries January's ask, as the headline does
    const { wrap, sheet: el, title } = sheetNode(ctx, sheet, { today, later: tooBig });
    sheetHost.replaceChildren?.(wrap);
    if (!print) return;
    ui.reveal?.(sheetHost, { block: "start" });
    if (typeof window !== "undefined" && typeof window.print === "function") printSheet(title, el);
  };
  const printBtn = changes.length ? ui.h("button", { type: "button", class: "btn secondary", onClick: () => { sheetFor = ctx.route ?? true; drawSheet(true); } }, "Print what to write") : null;
  const moveRow = !mv ? (printBtn ? ui.row(printBtn) : null)
    : mv.kind === "stub" ? ui.row(stubBtn(stubTask ? "btn secondary" : "btn"), printBtn)
    : ui.row(ui.h("a", { class: stubTask ? "btn secondary" : "btn", href: mv.href, ...(mv.kind === "w4" ? { target: "_blank", rel: "noopener" } : {}) }, `${mv.label} ›`), printBtn);
  const moveNote = mv?.kind === "w4" ? ui.h("p", { class: "muted small" }, pen
    ? `The W-4P button opens the form on the IRS site: fill in the amount ${rets ? "for that return, under Each return below" : "above"}, send it to whoever pays the pension, and the change starts with the next payment.`
    : `The W-4 button opens the form on the IRS site: fill in the amount ${rets ? "for that return, under Each return below" : "above"}, hand it to whoever runs payroll at work, and the change starts with the next paycheck.`) : null;
  // the typed figures' own sentence (compute's), unless the change is on a pension: then the W-4P words, on that earner
  const typedChange = !rets && !guessed && pen ? w4({ ...d.suggestion, name: changes[0]?.who?.name }, d.creditsBack, true).trim() : d.suggestion.text;
  // ---- the first card (usability review 2026-11-26, p9-withholding-hero-wall): the answer as one short thing to do ("Ask
  // Ana's work to take out $2,627 more per paycheck"), at most two short lines, the year's figures as figures, one filled
  // button and Print what to write. The form's name and steps, how the estimate is worked out and the pay stub box wait one
  // tap away under "Make this exact". One return only: two returns keep their April line and the Each return card.
  const one = d.hasIncome && !unsplit && !rets ? (guessed ? sg : d.suggestion) : null;
  const oneName = one?.name ?? changes[0]?.who?.name;
  const pay = pen ? "payment" : "paycheck";
  const isAdd = !!one && v === "owe" && one.kind === "add";
  const isCut = !!one && v === "refund" && one.kind === "cut" && (one.takeHome ?? one.perPaycheck) >= 1;
  // usability review 2026-12-07 (p9-wh-headline): an extra over CATCH_UP_SHARE of the paycheck's take-home is too much to
  // ask of the paychecks left; the page then says the April bill and moves the extra to January (tooBig)
  const earner = (guessed && sg?.name ? est.people.find((x) => x.name === sg.name) : null) ?? changes[0]?.who ?? null;
  const shareOf = isAdd && !pen && earner ? paycheckShare(plan, earner, one.perPaycheck, { today }) : null;
  const tooBig = !!shareOf && shareOf.share > CATCH_UP_SHARE;
  // a year-round extra close to this year's (addJanuary null) is the same figure for January
  const janBig = tooBig ? (one.january ?? one.perPaycheck) : null;
  const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
  const leftLine = (n) => (n === 1 ? `One ${pay} is left this year.` : `${COUNT[n] ?? n} ${pay}s are left this year.`);
  const count = (n) => String(COUNT[n] ?? n).toLowerCase();
  const head = asking ? ASK
    : tooBig ? `You would owe about ${money(bal)} in April${ours}`
    : saidNone ? "No tax is taken out of your income, so you pay it yourself"
    : selfOnly ? "Tax on self-employment income is paid by you, not by an employer"
    : isAdd ? `Ask ${nameOf(nm(oneName))} ${pen ? "pension payer" : "work"} to take out ${money(one.perPaycheck)} more per ${pay}`
    : isCut ? `${NameIn(nm(oneName))} could ${pen ? "get" : "take home"} about ${money(one.takeHome ?? one.perPaycheck)} more per ${pay}`
    : answerHead;
  // January: a form stays until it is changed (addJanuary, step3Words); the exact figure and the form's step are under Make this exact
  const janLine = isAdd ? (one.january === null || one.january === undefined ? null
      : one.january >= 1 ? `In January, ${one.january < one.perPaycheck ? "lower" : "raise"} it to about ${money(one.january)} a ${pay}.` : "In January, take the extra off again.")
    : isCut ? (one.one ? "The same change does for next year too." : "In January, change the form again: it stays until you change it.") : null;
  const tooBigLines = !tooBig ? null : [
    one.paychecks === 1 ? `That would take all ${money(bal)} from ${nameOf(nm(oneName))} one paycheck left, more than half of it.`
      : `That would be ${money(one.perPaycheck)} more from each of ${nameOf(nm(oneName))} ${count(one.paychecks)} paychecks left, over half of each.`,
    janBig >= 1 ? `From January, ask for about ${money(janBig)} more a paycheck; pay this year's bill when you file.` : "Pay this year's bill when you file."];
  const lines = asking ? [ASK_LEDE]
    : tooBig ? tooBigLines
    : saidNone || selfOnly ? [`About ${money(est.balance)} of federal tax for ${d.year} is still to pay if nothing else is taken out: Estimated payments says how much is due now and when.`]
    : !d.hasIncome ? ["Add what you earn first, then this page checks whether your paychecks take out enough tax for the year."]
    : unsplit ? ["We can't yet say what each of you owes or gets back in April: some pay on the Income page names neither of you, so whose paychecks pay whose tax is not known."]
    : rets && pt ? [`${d.year}: you each file your own return, and each one's tax is paid from their own paychecks, so one's refund cannot pay the other's bill.${owing.length && getting.length ? " Each return's change is below." : ""}`]
    : rets ? [`${d.year}: filing separately, each of you pays the tax on your own return from your own withholding, and one return's refund cannot pay the other's bill.${owing.length && getting.length ? " Each return's change is below." : ""}`]
    : isAdd || isCut ? [leftLine(one.paychecks), janLine]
    : v === "about right" ? ["Within a few hundred dollars either way: nothing to change."]
    : !guessed && d.verdict === "unknown" ? ["Type what one paycheck takes out for federal tax, and this page tells you whether a year of paychecks covers your tax."]
    : [guessed ? w4(sg, d.creditsBack, pen).trim() : typedChange];
  // the figures the old sentence carried: the year's tax, what is taken out by December, and what is left in April
  const known = guessed || d.verdict !== "unknown";
  const taken = guessed ? est.projected : d.withholding.projected, paidX = guessed ? paidElse : d.estimatedPaid;
  const takenSub = [guessed ? (est.from === "mixed" ? (ours && !head.endsWith(ours) ? "partly our estimate from pay" : "partly estimated from pay") : (ours && !head.endsWith(ours) ? "our estimate from your pay" : "estimated from your pay"))
    : d.withholding.soFar > 0 ? `${money(d.withholding.soFar)} so far, ${money(d.withholding.rest)} from the ${pay}s left`
    : d.withholding.people.map((p) => `${p.name}: ${money(p.perPaycheck)} × ${p.left} left`).join(" · "),
  paidX >= 0.5 ? `and ${money(paidX)} paid otherwise` : null].filter(Boolean).join(", ");
  // nothing typed and no tax: no "$0" figure (the line says what to do)
  const heroStats = one && (known || back || d.totalTax >= 0.5) ? [
    back ? ui.stat("Credits back", money(d.creditsBack), "more than the year's tax: they come back with the refund")
      : ui.stat("Tax for the year", money(d.totalTax), d.seOwn >= 1 ? `with ${money(d.seOwn)} of self-employment tax` : `${ratePct(d.effectiveRate)} of income`),
    known ? ui.stat("Taken out by December", taken >= 0.5 ? money(taken) : "Nothing yet", takenSub) : null,
    known && v !== "about right" ? ui.stat(bal >= 0 ? "Still to pay in April" : "Back in April", money(Math.abs(bal)), isAdd || isCut ? "if nothing changes" : "at filing time") : null,
  ].filter(Boolean) : [];
  // "Make this exact": how the estimate is worked out (compute-time estimates, smart guesses C8, spec 8.4), the form's name in
  // plain words with its step, what the form button does, and the pay stub box's way in while the answer is an estimate
  const formWords = !(isAdd || isCut) ? null
    : tooBig ? `The form your work uses to set this is called a W-4. ${janBig >= 1 ? `To cover ${d.year + 1}, put about ${money(janBig)} in Step 4(c), "extra withholding", from January.` : `For ${d.year + 1}, leave Step 4(c), "extra withholding", without the extra.`}`
    : `The form ${pen ? "a pension payer" : "your work"} uses to set this is called a ${pen ? "W-4P" : "W-4"}. ${isAdd
      ? `On a new one, the extra goes in Step 4(c), "extra withholding": ${money(one.perPaycheck)} for ${one.paychecks === 1 ? `the one ${pay} left` : `the ${one.paychecks} ${pay}s left`} this year.${one.january === null || one.january === undefined ? "" : ` ${addJanuaryWords(one.january, d.year, money, pen)}`}`
      : guessed ? w4({ ...one, name: oneName }, d.creditsBack, pen).trim() : typedChange}`;
  // the worked-out line: in the first card (nothing to change, j47 item 4) as one short sentence; under Make this exact as before
  const perPay = estNames.map((p) => `${nameIn(nm(p.name))} about ${money(p.perPaycheck)} a paycheck`).join(", ");
  const inCard = !(formWords || rets);
  const guessedLine = est.from === "mixed" && estNames.length === 1
    ? `${NameOf(nm(estNames[0].name))} withholding is our estimate, worked out from pay the way payroll does (${perPay}). Type the "Federal income tax" figure from a pay stub under What a paycheck withholds to make it exact.`
    : inCard ? `Our estimate from your pay (${perPay}): type the "Federal income tax" figure from a pay stub under What a paycheck withholds to make it exact.`
    : `Worked out from pay the way payroll does (${perPay}). Type the "Federal income tax" figure from a pay stub under What a paycheck withholds to make it exact.`;
  const exactBody = [
    guessed ? ui.h("p", { class: "muted small", dataset: { estimate: "withheld" } }, guessedLine) : null,
    formWords ? ui.h("p", { class: "small" }, formWords) : null,
    moveNote,
    mv?.also === "stub" ? ui.row(stubBtn("btn secondary")) : null,
  ].filter(Boolean);
  // with no change to make (about right, nothing typed) the few words stay in the first card, as before: a part is worth a tap
  const exactPart = !!(formWords || rets) && exactBody.length > 0;
  // the question's chips (estimated/view.js): "Yes" opens the paycheck boxes in place and writes nothing; "No, none" saves
  // withheld 0 as typed, with Undo in the green line
  const none = () => {
    const was = plan.taxes?.thisYear ? structuredClone(plan.taxes.thisYear) : null;
    pending = { part: "withheld", plain: true, said: "Saved: nothing withheld this year.", before: ASK, undo: { was } };
    store.update((p) => { p.taxes = p.taxes ?? {}; p.taxes.thisYear = { ...(p.taxes.thisYear ?? {}), withheld: 0, withheldTyped: true }; });
  };
  const changeNone = () => {
    pending = { part: "withheld", plain: true, said: "Taken back: the page asks again whether tax was taken out.", before: answerHead };
    store.update((p) => { const t = p.taxes?.thisYear; if (t) { delete t.withheld; delete t.withheldTyped; } });
  };
  const chips = asking ? ui.h("div", { class: "chips", role: "group", "aria-label": ASK },
    ui.h("button", { type: "button", class: "chip", onClick: () => toStub(d.wages >= 1 ? null : "withheld") }, "Yes, I'll type it"),
    ui.h("button", { type: "button", class: "chip", onClick: none }, "No, none")) : null;
  // paying in April instead of from pay can bring a small charge: the way to Estimated payments stays beside those words
  const aprilLink = tooBig ? ui.h("a", { class: "small", href: "#/taxes/estimated", style: { display: "inline-flex", alignItems: "center", minHeight: "44px" } }, "Paying in April can bring a small charge: see Estimated payments ›") : null;
  root.append(ui.h("section", { class: "card accent hero", ...(asking ? { dataset: { noFilled: "asking" } } : {}) },
    ui.h("h1", {}, head),
    lines.filter(Boolean).map((t) => ui.h("p", { class: "lede" }, t)),
    saidNone ? ui.h("p", { class: "muted small" }, "You said no tax was taken out. ", ui.button("Change", changeNone, { class: "secondary small" })) : null,
    chips,
    exactPart || asking ? null : exactBody,
    // nothing earned on file: one button, instead of "$0 Tax for the year" (stress test T3, A8)
    !d.hasIncome ? ui.row(ui.h("a", { class: "btn", href: "#/cashflow/income" }, "Add your income")) : null,
    d.penaltyRisk && !guessed && !rets ? ui.h("p", { class: "muted small" }, `Underpayment penalty risk: the safe amount is ${money(d.harbour.required)} (${d.harbour.label}) and the ${pen ? "payments" : "paychecks"} reach ${money(d.withholding.projected + d.estimatedPaid)}.`) : null,
    unsplit && d.hasIncome ? ui.row(ui.h("a", { class: "btn", href: "#/cashflow/income?from=withholding" }, "Say whose pay is whose ›")) : d.hasIncome && !asking ? moveRow : null,
    aprilLink,
    // the figures under the way to do it, so the button stays on a 320 px screen
    heroStats.length ? ui.h("div", { class: "row", style: { marginTop: "12px" } }, heroStats) : null,
  ));
  // filing separately each return's change stays in sight: it is the amount to write (docs/OPTIONAL.md R9, the action)
  if (rets) root.append(ui.card("Each return", ui.h("ul", { class: "records" }, rets.map(retLine)),
    ui.h("p", { class: "muted small" }, `${pt ? "" : `Your tax for the year in all: ${taxWords}.`}${rets.some((x) => x.paid >= 0.5) ? " Payments made for the year go to the return that owes first: you choose how to split them between your returns (IRS Publication 505)." : ""}${est.detail?.soFarTyped && est.detail.soFar > 0 && est.from !== "paycheck" ? " The withholding so far is one figure for the two of you, so each return's share of it goes by what each paycheck takes out: about." : ""}`)));
  root.append(sheetHost);
  if (changes.length && sheetFor !== null && sheetFor === (ctx.route ?? true)) drawSheet(false);
  // the paycheck note is for pay: not while the page asks, nor for income no employer takes tax from
  const quietNote = guessed || asking || saidNone || selfOnly;
  for (const n of d.notes) if ((!quietNote || !/^Type the federal tax/.test(n)) && (d.hasIncome || !/^No income on file/.test(n))) root.append(ui.notice("info", n));

  // ---- the optional parts: the four figures, the paycheck boxes (a guide step opens them by their title), how the W-4 works
  // partners: no tile adds the two returns' tax up (j2-F35); unsplit, no April tiles at all
  // two returns: the figures stay one tap away (one return shows them in the first card)
  const tiles = d.hasIncome && !unsplit && rets ? [
    pt ? null : back ? ui.stat("Credits back", money(d.creditsBack), "more than the year's tax: they come back with the refund")
      : ui.stat("Tax for the year", money(d.totalTax), d.seOwn >= 1 ? `with ${money(d.seOwn)} of self-employment tax` : `${ratePct(d.effectiveRate)} of income`),
    guessed ? ui.stat("Withheld by December", money(est.projected), est.from === "mixed" ? "partly estimated from pay" : "estimated from your pay")
      : ui.stat("Withheld by December", money(d.withholding.projected), d.withholding.people.length ? d.withholding.people.map((p) => `${p.name}: ${money(p.perPaycheck)} × ${p.left} left`).join(" · ") : "type a paycheck below"),
    ...(rets ? rets.map((x) => ui.stat(x.verdict === "owe" ? `${x.name}: still to pay` : x.verdict === "refund" ? `${x.name}: refund` : `${x.name}: about right`, money(Math.abs(x.balance)), "on their own return, at filing time"))
      : [d.verdict === "unknown" && !guessed ? null : ui.stat(bal >= 0 ? "Still to pay" : "Refund", money(Math.abs(bal)), guessed ? "at filing time, estimated" : "at filing time")]),
    rets ? null : sg.kind === "add" ? ui.stat(pen ? "Add per payment" : "Add per paycheck", money(sg.perPaycheck), `for ${sg.paychecks} ${pen ? "payments" : "paychecks"}${sg.name ? ` on ${whose(sg)} ${pen ? "W-4P" : "W-4"}` : ""}: Step 4(c)`) : sg.kind === "cut" && (sg.takeHome ?? sg.perPaycheck) >= 1 ? ui.stat("Could take home", money(sg.takeHome ?? sg.perPaycheck), `more per ${pen ? "payment" : "paycheck"}`) : null,
  ].filter(Boolean) : [];
  const w = plan.taxes?.withholding ?? {};
  const adults = (plan.household?.people ?? []).filter((p) => p.role !== "dependent");
  const selfName = (adults.find((p) => p.role === "self") ?? adults[0])?.name ?? "You";
  const partner = adults.find((p) => p.role !== "self");
  // "Your federal tax taken per paycheck", "How often you are paid"; a typed name keeps "Ana: paid how often"
  const perLabel = (n) => (said(n) ? `${NameOf(nm(n))} federal tax taken per paycheck` : `${n}: federal tax taken per paycheck`);
  const periodLabel = (n) => (said(n) ? `How often ${nameIn(nm(n))} ${verbFor(nm(n), "is", "are")} paid` : `${n}: paid how often`);
  const FIELDS = [
    { key: "selfPer", label: perLabel(selfName), type: "money", min: 0, help: 'the "Federal income tax" line on the stub, not Social Security or Medicare' },
    { key: "selfPeriod", label: periodLabel(selfName), type: "select", options: PERIOD_OPTIONS.filter((o) => ["weekly", "biweekly", "semimonthly", "monthly"].includes(o.value)) },
    ...(partner ? [
      { key: "partnerPer", label: perLabel(partner.name), type: "money", min: 0 },
      { key: "partnerPeriod", label: periodLabel(partner.name), type: "select", options: PERIOD_OPTIONS.filter((o) => ["weekly", "biweekly", "semimonthly", "monthly"].includes(o.value)) },
    ] : []),
    // the Federal estimate's own box (federal/view.js figuresPart), saved the same way: a save here changes that page's answer
    { key: "withheld", label: "Federal tax withheld so far this year", type: "money", min: 0, help: "from pay stubs, and from a pension or IRA (Form 1099-R box 4)" },
  ];
  // how often each is paid starts on the pay period of their salary on Income (it was always "every two weeks")
  const PAYS = ["weekly", "biweekly", "semimonthly", "monthly"];
  const payOf = (person) => (plan.income ?? []).find((x) => x.personId === person?.id && x.type === "salary" && PAYS.includes(x.period))?.period ?? "biweekly";
  const values = { selfPer: w.self?.perPaycheck || null, selfPeriod: w.self?.period ?? payOf(adults.find((p) => p.role === "self") ?? adults[0]), partnerPer: w.partner?.perPaycheck || null, partnerPeriod: w.partner?.period ?? payOf(partner),
    withheld: ty.withheldTyped === true ? (ty.withheld ?? 0) : ty.withheld || null };
  const form = ui.form(FIELDS, values, (vv) => {
    pending = { part: "paycheck", said: "Paycheck figures saved.", before: answerHead };
    store.update((p) => {
      p.taxes.withholding = { ...(p.taxes.withholding ?? {}), self: { perPaycheck: vv.selfPer ?? 0, period: vv.selfPeriod }, partner: partner ? { perPaycheck: vv.partnerPer ?? 0, period: vv.partnerPeriod } : undefined };
      p.taxes.thisYear = { ...(p.taxes.thisYear ?? {}), withheld: vv.withheld ?? 0, withheldTyped: vv.withheld !== null && vv.withheld !== undefined };
    });
  }, { submitLabel: "Save" });
  const typedN = d.withholding.people.length;
  root.append(partsEl = parts(ctx,
    tiles.length >= 2 && { id: "numbers", kind: "more", n: tiles.length, noun: "numbers", one: "number", body: () => ui.row(tiles) },
    // an "own" part with its own title (the page has two): the pay stub figure is how a person makes the answer theirs
    exactPart && { id: "exact", kind: "own", title: "Make this exact", body: exactBody },
    { id: "paycheck", kind: "own", title: "What a paycheck withholds", set: typedN, missing: !d.withholding.hasSetup, holds: FIELDS.map((f) => f.key), open: just?.part === "paycheck" || stubTask,
      body: [ui.h("p", { class: "muted small" }, "From the latest pay stub. Leave \"withheld so far\" blank and the page counts the whole year at this rate."), form] },
    { id: "how", kind: "how", says: "3 points", body: () => ui.h("ul", { class: "records" }, [
      ["No more allowances", "Since 2020 the form asks for dollar amounts, not allowances. Step 3 credits and Step 4(b) deductions lower withholding; Step 4(c) adds a fixed extra amount per paycheck. A pension's form, the W-4P, works the same way and can also stop withholding altogether."],
      ["Two earners", "Each job withholds as if it were the only income, which under-withholds a couple. Checking the Step 2(c) box on both W-4s, or putting the extra on the higher earner's 4(c), fixes it."],
      ["A refund is not a win", "It is money you overpaid through the year. Aiming for a small bill or a small refund keeps the cash in your own account; the safe-harbor rule means no penalty as long as the paychecks cover 90% of this year's tax or all of last year's."],
    ].map(([t, s]) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, t)), ui.h("div", { class: "rec-sub" }, s)))) }));
  // the green line names the new answer when the save changed it (R7); at the foot, as Estimated payments does (stress test T4)
  if (just) {
    const n = ui.notice("ok", !just.plain && answerHead !== just.before ? `${just.said} ${nowHead(answerHead)}.` : just.said);
    // "No, none" can be taken back from the green line (as on Estimated payments): the year's figures go back as they were
    if (just.undo) n.append(" ", ui.button("Undo", () => {
      pending = { part: "withheld", plain: true, said: "Undone: the page asks again whether tax was taken out.", before: answerHead };
      store.update((p) => { p.taxes = p.taxes ?? {}; if (just.undo.was) p.taxes.thisYear = structuredClone(just.undo.was); else delete p.taxes.thisYear; });
    }, { class: "secondary small" }));
    root.append(n);
    setTimeout(() => n.remove(), just.undo ? 10000 : 4000);
  }
  // the deeper pages, as the questions they answer: the Paycheck page only when someone is paid a salary
  if (d.hasIncome) root.append(links(ctx, [
    (plan.income ?? []).some((x) => x.type === "salary") && { href: "#/cashflow/paycheck", ask: "What does one paycheck take out?", says: "Paycheck" },
    { href: "#/taxes/estimated", ask: "What if no tax comes out of my pay?", says: "Estimated payments" },
  ]));
}
