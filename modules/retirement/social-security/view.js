// modules/retirement/social-security/view.js -- DOM only. Per adult: paste the ssa.gov earnings
// record (or type the statement's figure), pick a claiming age, see the monthly benefit at
// each age. Saved with a green line; the projection picks it up.
import { compute, readRecord, saveFigures, survivorWords, spousalWords, heroTopUpWords, ageWords as ageSaid, claimAgeGuessed, ladderOf } from "./compute.js";
import { roundShown } from "../projection/compute.js";
import { perMonth } from "../../../core/math/periods.js";
import { ssMissingFor, possessive } from "../../overview/setup/compute.js";
import { nameIn, NameIn, nameOf, NameOf, verbFor } from "../../../core/words.js";
import { links, part, parts } from "../../../core/ui/more.js";
import { words as claimingWords } from "../claiming/compute.js";
import { linesFor, saveCases, marriedNow, NOT_COUNTED, SS_MONTHLY_CEILING } from "./cases.js";
import { EARNINGS_TEST_BY_YEAR, EARNINGS_TEST_HIGHER_BY_YEAR } from "../../insurance/life-needs/compute.js";

let pending = null;
// SS_MONTHLY_CEILING (cases.js): about twice the largest monthly Social Security payment; a figure over it is a slip of extra
// digits, not a benefit (README)
/** "$24,480 in 2026 and $25,560 in 2027": a table of yearly limits, said with their years */
const limitsWords = (table, money) => Object.keys(table).sort().map((y) => `${money(table[y])} in ${y}`).join(" and ");
/** 2055 / 2055 and 2056 / 2055, 2056 and 2057 */
/** Save with nothing to save (a2-P5). */
export const EMPTY_SAVE = "Type the monthly amount first, or paste your earnings record under \"More details (optional)\".";
/** The line under the amount box while an earnings record is on file (a2-P1): the plan uses the record, not the box. */
export const recordWords = (amount, age) => `Not counted now: the plan works it out from your earnings record (${amount} a month at ${age}). To use this amount instead, clear the record under "More details (optional)" and tap Save.`;
const listYears = (ys) => (ys.length < 2 ? String(ys[0]) : `${ys.slice(0, -1).join(", ")} and ${ys.at(-1)}`);
/**
 * The hero's one line under the yearly figure (usability review 2026-11-26, p8-ss-editor-first-view): each person with a
 * figure, their monthly amount and the age it starts ("Pat's $3,044 a month from 67, Lee's $1,844 a month from 67."); one
 * adult alone is not named. Someone with no figure is left out: their row says "not set yet".
 */
export function heroLine(d, money) {
  const shown = (d?.people ?? []).filter((p) => p.source !== "none" && p.monthly > 0);
  const one = (p) => `${money(p.monthly)} a month ${p.claimed ? "now" : p.ageNow !== null && p.ageNow >= 70 && p.claimAge >= 70 ? "if claimed now" : `from ${ageSaid(p.claimAge)}`}`;
  if (shown.length === 1 && d.people.length === 1) return `${one(shown[0])}.`;
  return `${shown.map((p, i) => `${i ? nameOf(p.name) : NameOf(p.name)} ${one(p)}`).join(", ")}.`;
}
/** "Future earnings" choices, short enough to show whole in the select at 320 px (p8-ss-editor-first-view). */
export const FUTURE_LABELS = Object.freeze({ same: "Same pay until I retire", none: "No more pay from now" });
let openFor = null;   // the person whose part stays open after a save (the first person's is open anyway)
let saidFor = null;    // the person whose "More details (optional)" boxes a Save changed: the green line names their new answers (R7)
let fixedFor = null;  // the person whose "Correct these figures" was saved in: open on the next draw only (R17)

export function render(root, ctx) {
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan, { today: fmt.today() });
  // a couple: what is left after the first death, the question a widow(er) faces (F-033). The larger benefit stays and
  // the smaller one stops; both figures in today's dollars, the survivor at full retirement age or later
  const withFigure = d.people.filter((p) => p.source !== "none");
  const partnerOf = (p) => d.people.find((x) => x.id !== p.id && x.birthYear) ?? null;
  const left = d.couple && withFigure.length === 2 ? d.people.map((p) => d.couple.survivorMonthly[p.id]).filter((x) => x > 0) : [];
  const lo = left.length ? Math.min(...left) : 0, hi = left.length ? Math.max(...left) : 0;
  const together = left.length === 2 && d.couple.bothMonthly > hi + 0.5
    ? `If one of you dies, the one left keeps about ${hi - lo < 1 ? fmt.money(hi, cur) : `${fmt.money(lo, cur)} to ${fmt.money(hi, cur)}`} a month of the ${fmt.money(d.couple.bothMonthly, cur)} you get together: the larger benefit stays, the smaller one stops.` : "";
  // the yearly figure and "you get together" are the same money, a spouse's top-up in both; the hero says so (recheck 2026-11-05)
  const topUpWords = d.hasData ? heroTopUpWords(d, (n) => fmt.money(n, cur)) : "";
  const out = ui.h("div");
  const fixOpen = fixedFor; fixedFor = null;
  const money = (n) => fmt.money(n, cur);
  if (pending) {
    // a Save that changed the divorced or still-working boxes names what they now come to (R7); that longer line stays until the next draw
    const sp = saidFor ? d.people.find((x) => x.id === saidFor) : null;
    const said = sp ? linesFor(sp, plan, { today: fmt.today(), money, people: d.people }).filter((l) => l.id !== "children").map((l) => l.text).join(" ") : "";
    const n = ui.notice("ok", said ? `${pending} ${said}` : pending); out.append(n);
    if (!said) setTimeout(() => n.remove(), 4000);
    pending = null;
  }
  saidFor = null;

  // with a figure on file: the headline and one line, each person's monthly amount and starting age (usability review
  // 2026-11-26, p8-ss-editor-first-view: a seven-line paragraph); "in today's dollars" and "nothing is sent" moved to "How
  // this is worked out", the top-up and the survivor sentences to a shut row under the people. The yearly figure is
  // rounded as the projection shows money (to $100 under $100,000), "About" when that changed it (j3-10: to the dollar)
  const shownYear = roundShown(d.householdYearly);
  // no figure on this page, but someone paid by a Social Security line on Income (p8-ss-first-view: the retired couple
  // opened on "Social Security" and how to type a statement): the headline is what arrives, and the step left is the
  // adult not set yet, with a filled button that opens their part at the amount box (it writes nothing)
  const isNone = (p) => plan.guide?.setup?.ss?.[p.id] === "none";
  const paid = d.hasData ? [] : d.people.filter((p) => p.claimed && p.paidLine);
  const toSet = paid.length ? d.people.find((p) => p.source === "none" && !p.claimed && !isNone(p)) ?? null : null;
  const toSetOpen = !!toSet && (d.people[0]?.id === toSet.id || openFor === toSet.id);   // its own Save is then in sight
  const paidSays = (p) => (p.paidLine.period === "annual" ? `${money(p.paidLine.amount)} a year` : `${money(p.paidLine.period === "monthly" ? p.paidLine.amount : perMonth(p.paidLine.amount, p.paidLine.period))} a month`);
  const partsBy = {}, amountBy = {};   // filled in as the people's parts are drawn: the hero's button opens one
  let addRow = null;   // the hero's button row: it leaves once the part is open, so the part's own Save is the one filled button
  const openToSet = () => {
    const el = partsBy[toSet.id]; if (!el) return;
    el.open = true; el.setAttribute?.("open", "");
    addRow?.remove?.();
    el.scrollIntoView?.({ behavior: "smooth", block: "start" });
    amountBy[toSet.id]?.focus?.({ preventScroll: true });
  };
  const toSetLine = toSet ? (() => {
    const whose = nameOf(toSet.name);
    return `${whose === "your" ? "Yours" : NameOf(toSet.name)} is not set yet: type the amount from ${whose} statement, or say ${nameIn(toSet.name)} won't get it.`;
  })() : "Nothing to decide here: the plan counts it.";
  const heroH1 = d.hasData ? `${shownYear !== Math.round(d.householdYearly) ? "About " : ""}${money(shownYear)} a year from Social Security`
    : paid.length === 1 ? `${NameIn(paid[0].name)} ${verbFor(paid[0].name, "gets", "get")} ${paidSays(paid[0])} from Social Security`
    : paid.length >= 2 ? `${NameIn(paid[0].name)} and ${nameIn(paid[1].name)} already get Social Security`
    : "Social Security";
  root.append(ui.h("section", { class: "card accent hero", ...(paid.length && !toSet ? { dataset: { noFilled: "does-not-apply" } } : {}) },
    ui.h("h1", {}, heroH1),
    ui.h("p", { class: "lede" }, d.hasData ? heroLine(d, money)
      : paid.length ? toSetLine
      // nobody on file yet: what the page is for, and the card under it says the one step (a2-P10: the hero told the person to
      // type into a box the page does not show until the adults are added)
      : !d.people.length ? "What Social Security will pay each adult in your home, and from what age."
      : "Type the monthly amount your Social Security statement shows at full retirement age, and pick the age you plan to start."),
    // the simplest way first (usability review 2026-11-26: the hero led with pasting the ssa.gov earnings table); the record
    // is one tap away under the form's "More details (optional)"; "Nothing is sent anywhere" is under How this is worked out (j59)
    !d.people.length || d.hasData || paid.length ? null : ui.h("p", { class: "muted small" }, "No statement? Sign in at ssa.gov to see it, or paste your earnings under More details (optional)."),
    toSet && !toSetOpen ? (addRow = ui.row(ui.button(`Add ${nameOf(toSet.name)} Social Security`, openToSet, { dataset: { addSs: toSet.id } }))) : null,
  ));
  root.append(out);
  // the best ages to start, worked out on When to start Social Security (gap design #7), in sight right under the hero
  // (j3-10: the answer the couple came for was the page's last row); claiming's own words, never re-worked here. It names
  // money the household gets by choosing the ages, a hint worth money (R9 item 6): data-worth, never in a shut part
  const cl = d.people.length ? ctx.computeOf?.("retirement/claiming", { today: fmt.today() }) : null;
  const cw = cl ? claimingWords(cl, money) : null;
  if (cw?.link) {
    const said = `${d.people.length === 1 ? "Best age to start" : "Best ages to start"}: ${/^(The|At) /.test(cw.link) ? cw.link[0].toLowerCase() + cw.link.slice(1) : cw.link}.`;
    root.append(ui.h("section", { class: "card", dataset: { bestAges: "", ...(/\$\d/.test(cw.link) ? { worth: "claiming" } : {}) } },
      ui.h("p", {}, said),
      ui.row(ui.h("a", { class: "btn secondary", href: "#/retirement/claiming" }, "When to start Social Security ›"))));
  }
  // the way on is a 44 px button, not a word inside a sentence (stress test 2026-11-11, R-A9)
  if (!d.people.length) { root.append(ui.card(null, ui.h("p", {}, "First add the adults in your home, with their birth dates."), ui.row(ui.h("a", { class: "btn", href: "#/household/people" }, "Add the people in your home ›")))); return; }

  const missing = new Set(ssMissingFor(plan).map((m) => m.id));   // no figure, no record, not on Income, not "won't get it"
  // One fold per person; the first opens by default, the one just saved stays open
  // (design log 2026-09-16, pass 4).
  d.people.forEach((p, idx) => {
    const s = plan.retirement?.socialSecurity?.[p.id] ?? {};
    // in a sentence the unnamed first adult ("Me") is "you" (review 2026-11-06, round 7); the fold's title keeps the name
    const who = nameIn(p.name), Who = NameIn(p.name), whose = nameOf(p.name), gets = verbFor(p.name, "gets", "get");
    // "won't get it" (the setup's own "none", the answer the retirement pages' notice saves): said here too, where Plan
    // health score and Timeline send the person (review 2026-11-02: the page they were sent to had no such answer)
    const none = p.source === "none" && plan.guide?.setup?.ss?.[p.id] === "none";
    // an age in years and months, for a claim age that is not whole ("69 and 5 months")
    const ageWords = (a) => { const y = Math.floor(a + 1e-9), m = Math.round((a - y) * 12); return m ? `${y} and ${m} month${m === 1 ? "" : "s"}` : String(y); };
    const paidMonthly = p.paidLine ? (p.paidLine.period === "monthly" ? p.paidLine.amount : null) : null;
    // 70 or over and not claimed: at 70 (compute's default from 70 on) that is what claiming now pays
    const old70 = !p.claimed && p.ageNow !== null && p.ageNow >= 70;
    const status = p.claimed && p.source !== "none" ? `${fmt.money(p.monthly, cur)} a month ${p.startedEarly ? "now" : `since ${ageWords(p.claimAge)}`}` : p.claimed && paidMonthly ? `${fmt.money(paidMonthly, cur)} a month now` : p.source === "record" || p.source === "typed" ? `${fmt.money(p.monthly, cur)} a month ${old70 && p.claimAge >= 70 ? "if claimed now" : `at ${ageWords(p.claimAge)}`}` : p.claimed ? "already getting it" : none ? "won't get it" : "";
    // no figure: the shut row says so in the helper's own spelling, "not set yet" (p8-ss-editor-first-view)
    const unset = status === "";
    const setNone = (on) => {
      pending = on ? `Saved: no Social Security for ${who}. The retirement pages plan without it.` : `${NameOf(p.name)} Social Security is open again: add a figure below.`; openFor = p.id;
      if (p.claimed) fixedFor = p.id;   // the buttons sit in the form, inside "Correct these figures" for someone already paid
      store.update((pl) => { pl.guide = pl.guide ?? {}; pl.guide.setup = pl.guide.setup ?? {}; pl.guide.setup.ss = pl.guide.setup.ss ?? {}; if (on) pl.guide.setup.ss[p.id] = "none"; else delete pl.guide.setup.ss[p.id]; });
    };
    // the ages still possible: past 62 and not yet claimed, from today's age to 70 (compute's options); a claimed age stays as it is
    const ages = p.claimed ? [p.claimAge] : p.ageNow !== null && p.ageNow > 62 ? p.options.map((o) => o.claimAge) : [62, 63, 64, 65, 66, 67, 68, 69, 70];
    const nearest = ages.reduce((a, b) => (Math.abs(b - p.claimAge) < Math.abs(a - p.claimAge) ? b : a), ages[0]);
    const claimSel = ui.select(ages.map((a, i) => ({ value: String(a), label: !p.claimed && p.ageNow > 62 && i === 0 && !Number.isInteger(a) ? `now (${ageWords(a)})` : a === (p.fra?.years ?? 67) && !(p.fra?.months) ? `${a} (full retirement age)` : ageWords(a) })), String(nearest), { "aria-label": "Claiming age" });
    const recordBox = ui.h("textarea", { rows: 5, placeholder: "2024\t$69,000\n2023\t$66,500\n...", "aria-label": "Earnings record from ssa.gov" }, (p.record ?? []).map((r) => `${r.year}\t${r.earnings}`).join("\n"));
    const typedIn = ui.input({ type: "number", value: p.claimed && p.source !== "none" ? Math.round(p.monthly * 100) / 100 : p.monthlyAtFRA ?? "", min: 0, step: "10", inputmode: "decimal", placeholder: "e.g. 2800", "aria-label": p.claimed ? `What ${who} ${gets} a month now` : "Monthly benefit at full retirement age" });
    const futureSel = ui.select([{ value: "same", label: FUTURE_LABELS.same }, { value: "none", label: FUTURE_LABELS.none }], p.futureEarnings, { "aria-label": "Future earnings" });
    const saidHere = ui.h("div");   // a word under the Save button when there was nothing to save
    // divorced, still working (gap design #27): optional boxes under the kit's own line (ui.moreFold), shut until one holds
    // something: "More details (optional)" in the form of someone not yet paid. Someone already paid has no form in sight (it
    // is inside the part for corrections), so there both names say what is asked: the part is "Correct these, or add a
    // divorce or a job" and the line "Divorced, or still working?". A part of their own would be too small to be worth a tap
    // (R14). What the boxes come to is said in the person's part, on this page only. Each box's own name is its visible label, word for word
    // (voice control and a screen reader say what the eye reads).
    const were = verbFor(p.name, "was", "were"), starts = verbFor(p.name, "starts", "start");
    const EX = ["exPia", "exMarriedYears", "exBirthYear", "exDivorcedOn"];
    const holds = (k) => s[k] !== undefined && s[k] !== null && s[k] !== "";
    // a husband or wife in People: the divorce boxes do not apply and are not drawn, unless one already holds something
    const askEx = !marriedNow(p, plan) || EX.some(holds);
    const L = {
      exPia: `Divorced after 10+ years? ${NameOf(p.name)} ex's monthly benefit`,
      exYears: `Years ${who} ${were} married`,
      exBorn: `The year ${whose} ex was born`,
      exDivorced: "Date of the divorce",
      workPay: p.claimed ? `Still working? ${NameOf(p.name)} pay a year` : `Still working after ${who} ${starts}? Pay a year`,
    };
    const exPia = ui.moneyBox({ name: `exPia-${p.id}`, value: s.exPia ?? "", placeholder: "e.g. 2,200", label: L.exPia });
    const exYears = ui.numberBox({ name: `exMarriedYears-${p.id}`, value: s.exMarriedYears ?? "", whole: true, min: 0, max: 80, placeholder: "e.g. 12", label: L.exYears });
    const exBorn = ui.numberBox({ name: `exBirthYear-${p.id}`, value: s.exBirthYear ?? "", whole: true, min: 1900, placeholder: "e.g. 1962", label: L.exBorn });
    const exDivorced = ui.input({ type: "date", name: `exDivorcedOn-${p.id}`, value: s.exDivorcedOn ?? "", max: fmt.today(), "aria-label": L.exDivorced });
    const workPay = ui.moneyBox({ name: `workingEarnings-${p.id}`, value: s.workingEarnings ?? "", placeholder: "e.g. 30,000", label: L.workPay });
    const caseFields = [
      ...(askEx ? [
        ui.field(L.exPia, exPia.box, "What they get at full retirement age. Their statement is private, so a best guess is fine: Social Security works out the real amount when asked. Leave empty if it does not apply."),
        ui.field(L.exYears, exYears.box),
        ui.field(L.exBorn, exBorn.box, "optional: they have to be 62 first"),
        ui.field(L.exDivorced, exDivorced, "optional: under two years ago, there can be a wait"),
      ] : []),
      ui.field(L.workPay, workPay.box, "from a job or a business, before tax; leave empty if not"),
    ];
    const casesHeld = [...EX, "workingEarnings"].some(holds);
    // someone not yet paid: the amount from the statement and the age first; the earnings record and future earnings wait
    // in "More details (optional)", open by itself when a record is on file (usability review 2026-11-26). Someone already
    // paid: the boxes as before, inside "Correct these, ..."
    const simple = !p.claimed;
    const recordField = ui.field("Earnings record from ssa.gov", recordBox, simple ? "sign in at ssa.gov, open Earnings Record, copy the year and earnings columns and paste them here: one year per line" : "one year per line: year and earnings");
    const futureField = p.claimed || (p.ageNow !== null && p.ageNow >= 70) ? null : ui.field("Future earnings", futureSel);
    const recordHeld = (p.record ?? []).length > 0 || p.futureEarnings === "none";
    const moreLine = ui.moreFold(simple ? [recordField, futureField, ...caseFields].filter(Boolean) : caseFields, { label: p.claimed ? (askEx ? "Divorced, or still working?" : "Still working?") : undefined, submitLabel: `Save ${whose} Social Security`, held: casesHeld || (simple && recordHeld) });
    const save = () => {
      // what to store is decided in compute.js (saveFigures, tested there): for someone already paid, an unchanged amount
      // changes nothing and the claim age on file stays; a different amount goes on the Income line that pays it when it
      // started before the claim age on file, or becomes the full-age amount (setting an earnings record aside) when not
      // (review 2026-11-02, round 5: Save with nothing changed turned an early claim into one made today)
      const own = `setup-ss-${p.id}`;
      // a refusal stays under the button until the next Save (stress test 2026-11-11, R-A3): what could not be read, and how to fix it
      // (no focus on the box: on a phone that opens the keyboard over the sentence; a screen reader hears it instead)
      const refuse = (box, text) => { box.setAttribute("aria-invalid", "true"); saidHere.replaceChildren(ui.notice("error", text)); ctx.announce?.(text); };
      recordBox.removeAttribute("aria-invalid"); typedIn.removeAttribute("aria-invalid");
      const read = readRecord(recordBox.value, { thisYear: Number(String(fmt.today()).slice(0, 4)) });
      // a space or a dot between the thousands ("69 000", "69.000") is not read (review round 1 N1): said how to write it
      const grouped = read.unread.some((l) => /\d[ .\u00a0'\u2019]\d{3}(?!\d)|\d\s+,\s*\d/.test(l));
      if (!read.empty && !read.read) return refuse(recordBox, read.later.length
        ? `${listYears(read.later)} ${read.later.length === 1 ? "has" : "have"} not happened yet, so there is nothing to save from the earnings record. Paste the years up to this one, one on each line, like 2024 69,000.`
        : `I could not find a year and an amount in what you pasted.${grouped ? " Write the thousands with a comma, not a space, a dot or an apostrophe." : ""} Put one year on each line, like 2024 69,000, and tap Save again.`);
      // a number box that holds what is not a number ("2,650" on a computer keyboard) reads as empty: refused, never "Removed"
      if (typedIn.validity?.badInput) return refuse(typedIn, "Type the monthly amount in numbers only, with no comma, like 2650.");
      const typedRaw = String(typedIn.value).trim();
      const typedNum = typedRaw === "" ? null : Number(typedRaw);
      if (typedRaw !== "" && !(Number.isFinite(typedNum) && typedNum >= 0)) return refuse(typedIn, "Type the monthly amount as a number of dollars, like 2,650. Leave it empty if there is none.");
      // nothing typed, nothing pasted and nothing on file: there is nothing to save, and "saved" over "nothing yet" read as a
      // mistake (a2-P5). Said under the button; the plan is not touched
      if (!p.claimed && typedNum === null && read.empty && !(p.record ?? []).length && p.source !== "typed" && p.source !== "record"
        && [exPia.input, exYears.input, exBorn.input, exDivorced, workPay.input].every((b) => String(b.value ?? "").trim() === "")) return refuse(typedIn, EMPTY_SAVE);
      // a slip of extra digits (R-A10): nobody is paid this much a month by Social Security
      if (typedNum !== null && typedNum > SS_MONTHLY_CEILING) return refuse(typedIn, `${fmt.money(typedNum, cur)} a month is more than Social Security pays anyone. Check the figure on the statement (it is a monthly amount, usually between $1,000 and $4,000) and tap Save again.`);
      // the optional boxes: empty is fine; what is typed has to read as what the box asks for. A box held back opens its line (R9)
      for (const c of [exPia.input, exYears.input, exBorn.input, exDivorced, workPay.input]) c.removeAttribute("aria-invalid");
      const hold = (box, text) => { moreLine.open = true; moreLine.setAttribute("open", ""); return refuse(box, text); };
      const amountIn = (box) => (String(box.value).trim() === "" ? null : ui.moneyValue(box) ?? NaN);
      const wholeIn = (box) => (String(box.value).trim() === "" ? null : ui.readNumber(box.value) ?? NaN);
      const cases = { exPia: amountIn(exPia.input), exMarriedYears: wholeIn(exYears.input), exBirthYear: wholeIn(exBorn.input), exDivorcedOn: String(exDivorced.value || ""), workingEarnings: amountIn(workPay.input) };
      const thisYear = Number(String(fmt.today()).slice(0, 4));
      if (cases.exPia !== null && !(cases.exPia >= 0)) return hold(exPia.input, "Type what the ex gets a month as a number of dollars, like 2,200. Leave it empty if it does not apply.");
      if (cases.exPia > SS_MONTHLY_CEILING) return hold(exPia.input, `${fmt.money(cases.exPia, cur)} a month is more than Social Security pays anyone. Check the figure (it is a monthly amount, usually between $1,000 and $4,000) and tap Save again.`);
      if (cases.exMarriedYears !== null && !(Number.isInteger(cases.exMarriedYears) && cases.exMarriedYears >= 0 && cases.exMarriedYears <= 80)) return hold(exYears.input, "Type the years married as a whole number, like 12.");
      if (cases.exBirthYear !== null && !(Number.isInteger(cases.exBirthYear) && cases.exBirthYear >= 1900 && cases.exBirthYear <= thisYear)) return hold(exBorn.input, "Type the year the ex was born with four digits, like 1962.");
      if (cases.exDivorcedOn && cases.exDivorcedOn > fmt.today()) return hold(exDivorced, "The date of the divorce is in the future. Pick the day it became final, or leave it empty.");
      if (cases.workingEarnings !== null && !(cases.workingEarnings >= 0)) return hold(workPay.input, "Type the pay for a year as a number of dollars, like 30,000. Leave it empty if there is none.");
      const r0 = saveFigures(p, s, { claimAge: Number(claimSel.value), record: read.record, typed: typedNum || null, futureEarnings: futureSel.value });
      const extra = saveCases(r0.entry, cases);
      const r = { ...r0, entry: extra.entry, changed: r0.changed || extra.changed };
      if (extra.changed) saidFor = p.id;
      openFor = p.id;
      // what was pasted but not used, said with the result (never dropped without a word)
      const notUsed = [
        read.unread.length ? `I could not read ${read.unread.length === 1 ? "1 line" : `${read.unread.length} lines`}: "${read.unread[0].replace(/\s+/g, " ").slice(0, 40)}"${read.unread.length > 1 ? " and more" : ""}. ${grouped ? "Write the thousands with a comma, like 69,000, and paste again." : `Check ${read.unread.length === 1 ? "it" : "them"} and paste again.`}` : "",
        read.later.length ? `${listYears(read.later)} ${read.later.length === 1 ? "was" : "were"} left out: ${read.later.length === 1 ? "it has" : "they have"} not happened yet.` : "",
      ].filter(Boolean).join(" ");
      // nothing changed: nothing is written, so the page does not redraw; the word goes under the button that was tapped
      if (!r.changed) { const n = ui.notice(notUsed ? "warn" : "ok", `Nothing to save: these are the figures already in the plan for ${who}.${notUsed ? ` ${notUsed}` : ""}`); saidHere.replaceChildren(n); if (!notUsed) setTimeout(() => n.remove(), 4000); return; }
      const amount = fmt.money(Number(typedIn.value) || 0, cur);
      // a corrected amount says where it went, and a record set aside says so and how to bring it back
      const onIncome = r.addLine !== null ? `, added to the Income page as "${possessive(p)} Social Security"` : r.line ? ", on the Income page too" : "";
      pending = r.recordRemoved || r.recordPasted || r.line || r.addLine !== null
        ? `Saved: ${who} ${gets} ${amount} a month${onIncome}.${r.recordRemoved ? ` The earnings record was removed, so this amount is the one the plan counts. To use the record again, paste it back under "Earnings record from ssa.gov" (in "More details (optional)") and tap Save.`
          : r.recordPasted ? ` The earnings record you pasted was not kept, so this amount is the one the plan counts. To use the record instead, paste it again, leave the amount as it is, and tap Save.` : ""}`
        : r.removed ? `Removed: the plan now counts no Social Security for ${who}. To put it back, paste the earnings record or type the monthly figure and tap Save.`
        : read.read ? `${NameOf(p.name)} Social Security saved, from ${read.read} ${read.read === 1 ? "year" : "years"} of earnings.`
        : `${NameOf(p.name)} Social Security saved.`;
      if (notUsed) pending = `${pending} ${notUsed}`;
      if (p.claimed) fixedFor = p.id;   // saved inside the part for corrections: it stays open on the redraw
      store.update((pl) => {
        pl.retirement.socialSecurity = pl.retirement.socialSecurity ?? {}; pl.retirement.socialSecurity[p.id] = r.entry;
        // a figure replaces an earlier "won't get it"
        if (((r.entry.record ?? []).length || Number(r.entry.monthlyAtFRA) > 0) && pl.guide?.setup?.ss?.[p.id] === "none") delete pl.guide.setup.ss[p.id];
        // the Income line that pays it follows the corrected amount
        const line = r.line ? (pl.income ?? []).find((x) => x.id === r.line.id) : null;
        if (line) { line.amount = r.line.amount; line.period = "monthly"; }
        // paid now with no Income line: setup's own one, as setup's "I already get it" writes it
        if (r.addLine !== null) {
          pl.income = pl.income ?? [];
          const mine = pl.income.find((x) => x.id === own);
          if (mine) Object.assign(mine, { amount: r.addLine, period: "monthly", startDate: "", endDate: "" });
          else pl.income.push({ id: own, name: `${possessive(p)} Social Security`, type: "social", personId: p.id, amount: r.addLine, period: "monthly", growth: 0, startDate: "", endDate: "", taxable: true });
        }
      });
    };
    const est = p.estimate;
    // a part per person (core/ui/more.js, kind "item": named for the person), a card of its own as before. The first is open
    // by default and stays open; the one just saved opens too and no other part moves (design log 2026-09-16, pass 4; R17)
    amountBy[p.id] = typedIn;
    root.append(part(ctx, { id: `person-${p.id}`, kind: "item", card: true, title: `${p.name}${p.age !== null ? `, ${p.age}` : ""}`, says: status, missing: unset,
      open: idx === 0 || openFor === p.id ? true : undefined,
      body: (() => {
        // one form, so the keyboard's Go (Enter in a box) saves like the button (R-A3); a line break in the record box stays a line break
        const submit = ui.h("button", { type: "submit" }, `Save ${whose} Social Security`);
        const form = [
          ui.h("form", { class: "form", noValidate: true, onSubmit: (e) => { e.preventDefault(); save(); } },
            // while an earnings record is on file the plan works the amount out from it, and a typed one is not counted: said at
            // the box (a2-P1: 3000 typed here was ignored without a word, the row still reading the record's figure)
            simple ? ui.field("Monthly benefit at full retirement age", typedIn, (p.record ?? []).length ? recordWords(fmt.money(p.monthly, cur), ageWords(p.claimAge)) : "the figure on your Social Security statement") : null,
            // with the list of ages in sight above, what waiting adds is not said again (j3-10: the first view's words)
            p.claimed || old70 ? null : ui.field("Claim at age", claimSel, p.ageNow !== null && p.ageNow > 62 ? `From now to 70; each year of waiting adds about 8%` : p.options.length && p.source !== "none" ? "62 is the earliest, 70 the latest" : "62 is the earliest, 70 the latest; each year of waiting adds about 6-8%"),
            simple ? null : recordField,
            simple ? null : ui.field(`What ${who} ${gets} a month now`, typedIn, "before Medicare is taken out, as on the yearly benefit letter"),
            simple ? null : futureField,
            moreLine,
            ui.row(submit,
              none ? ui.button(`Undo: ${who} may get it`, () => setNone(false), { class: "secondary" }) : missing.has(p.id) ? ui.button(`${Who} won't get Social Security`, () => setNone(true), { class: "secondary" }) : null),
            saidHere),
        ];
        // a couple: what this person keeps if the other dies first, and any top-up on the other's record (F-033)
        const partner = partnerOf(p);
        const keeps = d.couple && partner && partner.source !== "none" ? d.couple.survivorMonthly[p.id] : null;
        // a spouse's top-up: counted (and from when), already in the Income line, or what could come (recheck 2026-11-05)
        const topUp = d.couple && partner ? spousalWords(p, partner, d, (n) => fmt.money(n, cur), { none }) : "";
        // divorced, still working, a child under 18 (gap design #27): one written sentence each, only the ones that apply; a line
        // naming money to claim is a hint worth money (R9 item 6: data-worth); under them, that the plan's totals leave them out
        const caseLines = linesFor(p, plan, { today: fmt.today(), money, people: d.people });
        const couplePart = [
          ...(keeps === null ? [] : [ui.h("p", {}, survivorWords(p, partner, keeps, (n) => fmt.money(n, cur))), topUp ? ui.h("p", {}, topUp) : null]),
          ...caseLines.map((l) => ui.h("p", l.worth ? { dataset: { worth: "social-security", line: l.id } } : { dataset: { line: l.id } }, l.text)),
          caseLines.length ? ui.h("p", { class: "muted small" }, NOT_COUNTED) : null,
        ];
        // already getting it: a fact, not a choice of claiming ages (round 4, 2026-11-02); the figures fold away for corrections
        if (p.claimed) return [
          // our guess (Get started left the amount blank): said as a guess, with where to make it exact (fixer round 1, ssg-L-6)
          p.guessed ? ui.h("p", {}, `Our guess for now: about ${fmt.money(p.monthly, cur)} a month, what retired workers ${nameOf(p.name)} age get on average${p.claimedYear ? `, as if started at ${ageWords(p.claimAge)}` : ""}. Type what arrives each month on the `, ui.h("a", { href: "#/cashflow/income" }, "Income page"), " to make it exact. The plan counts it, rising with the cost of living.")
          : ui.h("p", {}, p.source !== "none" ? `${Who} ${gets} about ${fmt.money(p.monthly, cur)} a month${p.claimedYear ? `, since ${p.claimedYear} (at ${ageWords(p.claimAge)})` : ""}. Nothing to decide here: the plan counts it, rising with the cost of living.`
            : p.paidLine ? `${Who} ${gets} about ${fmt.money(p.paidLine.amount, cur)} ${p.paidLine.period === "monthly" ? "a month" : "each time"} (${p.paidLine.name || "on the Income page"}). Nothing to decide here: the plan counts it.`
            : `${Who} already ${gets} Social Security. Add the amount below, or on the Income page, so the plan counts it.`),
          ...couplePart,
          // the part's name says what else is in it (a divorce, a job): the boxes for those were two taps deep under a name that
          // gave no hint of them (review 2026-11-13)
          part(ctx, { id: `fix-${p.id}`, kind: "item", title: askEx ? "Correct these, or add a divorce or a job" : "Correct these, or add a job", open: fixOpen === p.id ? true : undefined, body: form }),
        ];
        // "won't get it", saved here or on another page (Get started, the projection): said, with the way to change it
        const noneLine = none ? ui.h("p", {}, `Saved: ${who} won't get Social Security, so the plan counts none. If that changes, tap "Undo: ${who} may get it" below.`) : null;
        const w = p.wait;
        if (old70 && p.options.length && p.source !== "none") return [
          ui.h("p", {}, `${Who} can claim now: about ${fmt.money(p.options[0].monthly, cur)} a month. Waiting adds nothing after 70.`),
          // a saved claim age gone by: said here too, with the two ways to settle it (review 2026-11-02, round 5: the warning was
          // hidden here, so the page showed the amount at 66 and "can claim now" side by side with no word why)
          p.pastClaimAge ? ui.notice("warn", ui.h("span", {}, `The plan has ${who} claiming at ${ageWords(p.claimAge)}, which has passed, so it counts ${fmt.money(p.monthly, cur)} a month. Tap Save below to plan on claiming now instead, or if ${who} already ${gets} it, add what arrives each month on the `, ui.h("a", { href: "#/cashflow/income" }, "Income page"), ".")) : null,
          ...couplePart,
          ...form,
        ];
        // no figure yet: the form first, so one tap on the row opens it at the amount box (p8-ss-editor-first-view)
        if (unset) return [...form, ...couplePart];
        return [
          noneLine,
          ui.h("p", { class: "muted small" }, `Full retirement age ${p.fra ? `${p.fra.years}${p.fra.months ? ` and ${p.fra.months} months` : ""}` : "unknown"}.`),
          // past 62, not yet claimed: the question that is left, answered (claim now or at 70)
          w ? ui.h("p", { class: "si-say" }, `Claim now (${ageWords(w.nowAge)}): about ${fmt.money(w.nowMonthly, cur)} a month. Wait until 70 (${new Date(`${w.at70}-15T12:00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" })}): about ${fmt.money(w.at70Monthly, cur)} a month. Waiting pays back if ${who} ${verbFor(p.name, "lives", "live")} past about ${Math.round(w.breakEven)}.`) : null,
          p.pastClaimAge ? ui.notice("warn", `The plan has ${who} claiming at ${ageWords(p.claimAge)}, which has passed. Pick an age from now to 70, or say ${who} already ${gets} it on the Income page.`) : null,
          // the age the page values is marked as what it is: one in the plan, or our guess with none saved (j3-11: "(chosen)"
          // though nobody chose it); an age the box offers that is not on the list (65, 66) is added in its place (ladderOf)
          p.options.length && (p.source !== "none") ? ui.h("ul", { class: "records" }, ladderOf(p).map((o) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `Claim at ${ageWords(o.claimAge)}${Math.abs(o.claimAge - p.claimAge) < 0.01 ? (claimAgeGuessed(plan, p.id) ? " (our guess)" : " (in your plan)") : ""}`), ui.h("span", { class: "rec-value" }, `${fmt.money(o.monthly, cur)} a month`)), ui.h("div", { class: "rec-sub" }, `${Math.round(o.factor * 100)}% of the full-age amount`)))) : null,
          ...couplePart,
          est ? ui.h("p", { class: "muted small" }, `From the record: ${est.yearsInRecord} years${est.projectedYears ? ` (${est.projectedYears} assumed)` : ""}, ${est.credits} of 40 credits${est.eligible ? "" : ": not yet eligible"}; average indexed monthly earnings ${fmt.money(est.aime, cur)}; full-age benefit ${fmt.money(est.pia, cur)} a month.`) : null,
          ...form,
        ];
      })(),
    }));
    partsBy[p.id] = root.lastElementChild ?? root.childNodes?.at?.(-1) ?? null;   // the part just drawn: the hero's button opens it
  });
  // a couple: what is left if one dies, and a spouse's top-up inside the yearly figure: a shut row under the people, no
  // longer sentences in the hero (p8-ss-editor-first-view). The status names no state, only what it holds
  if (together || topUpWords) root.append(part(ctx, { id: "together", kind: "item", card: true,
    title: together ? "If one of you dies" : "A spouse's benefit", says: together ? "the smaller stops" : "",
    body: [together ? ui.h("p", {}, together) : null, topUpWords ? ui.h("p", {}, topUpWords) : null] }));
  // how the benefit is worked out: one quiet row (kind `how`, R12), no longer a paragraph in sight; the working switch opens it
  root.append(ui.h("div", {}, parts(ctx, { id: "how", kind: "how", body: [
    ui.h("p", { class: "small" }, `Your past earnings are raised in line with wage growth up to the year you turn 60; your best 35 years are averaged; that average goes through the benefit formula for the year you turn 62; cost-of-living raises are added from 62; and the result goes down or up with the age you claim.${d.couple ? " A survivor's amount is for a widow or widower at full retirement age or later (less before); when the one who died claimed early, it is still at least 82.5% of their full-age amount." : ""}`),
    // moved here from the hero (p8-ss-editor-first-view)
    d.hasData ? ui.h("p", { class: "small" }, "The amounts are in today's dollars, at the claiming ages chosen above. The projection counts them from those ages, rising with inflation. Nothing is sent anywhere: this device does the math with the Social Security Administration's own formula.") : null,
    // divorced, still working, children (gap design #27): the rules in plain words, with the limits used and their years
    ui.h("p", { class: "small" }, `Three things are worked out on this page only, and the plan's totals leave them out. Divorced: after a marriage of 10 years or more, someone who has not married again can get up to half of what their ex gets at full retirement age, less their own full amount, once both are 62; it is cut for starting before your own full retirement age, and if the ex has not started theirs it waits until two years after the divorce. Still working: before full retirement age, Social Security holds back $1 for every $2 of pay over ${limitsWords(EARNINGS_TEST_BY_YEAR, money)}; in the year you reach it, $1 for every $3 over ${limitsWords(EARNINGS_TEST_HIGHER_BY_YEAR, money)}, counting only the months before; later years use the newest limit, and your pay is taken as even through the year. What is held back raises the monthly amount from full retirement age. Children: each child under 18 (19 if still in high school) can get up to half your full amount, and all of them together no more than the family limit less your own full amount; a parent caring for them may share that limit.`),
    ui.h("p", { class: "muted small" }, "Tables from the Social Security Administration via ssa.tools."),
  ] })));
  // "More on this": the questions that follow (gap design #7); the best ages to start moved to the card under the hero (j3-10)
  root.append(links(ctx, [
    { href: "#/retirement/projection", ask: "Will the money last?" },
    { href: "#/retirement/pensions", ask: "Is there a pension too?", says: "Pensions" },
  ]));
}
