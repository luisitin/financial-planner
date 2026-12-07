// modules/insurance/term-vs-permanent/view.js -- DOM only. Asks first, then answers (usability review 2026-11-26, p10-05,
// p10-11, p10-15, p10-18): with nothing entered, the question in one sentence, the five figures from the illustration and
// "Compare"; once compared, the verdict as the headline, the return that decides it in one sentence, one filled button that
// opens the figures, and two tiles. The figures, how it is worked out (with what it leaves out) and what the family gets
// along the way are shut parts of one card (core/ui/more.js); "More on this" asks the two questions the next pages answer.
import { compute, planReturn, TAX_DRAG } from "./compute.js";
import { parts, links } from "../../../core/ui/more.js";

let pending = null;   // { text, part }: the green line shown on the next render; part "figures" when the save was made inside that part
let showAnswer = false;   // after the first Compare that worked, the next render brings the answer to the top of the screen
/** For tests: forget a save's pending line. */
export const _reset = () => { pending = null; showAnswer = false; };

const STYLE = `
.tp-root .tp-d { color: var(--text-2); }
.tp-root .tp-steps { list-style: none; margin: 4px 0 0; padding: 0; }
.tp-root .tp-steps li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--line); }
.tp-root .tp-steps li:last-child { border-bottom: 0; }
.tp-root .tp-steps .tp-v { text-align: right; white-space: nowrap; }
.tp-root .tp-steps .tp-s { display: block; color: var(--muted); font-size: var(--fs-xs); }
.tp-root .tp-answer .row { margin-top: 12px; }
`;

/** The pages "More on this" links to, as the questions they answer; the name under each is the page's own menu name. */
export const MORE = [
  { href: "#/insurance/life-needs", key: "insurance/life-needs", ask: "How much coverage does your family need?", says: "Life insurance needs" },
  { href: "#/insurance/cash-value", key: "insurance/cash-value", ask: "Already have a whole-life policy? Is it worth keeping?", says: "Cash-value model" },
];
/** The figures part's status: the headline inputs, or only the years when both would not fit in 20 characters. */
export const figuresStatus = (benefitText, years) => { const both = `${benefitText}, ${years} years`; return both.length <= 20 ? both : `${years} years`; };

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const pct = (x) => `${(Math.round(x * 1000) / 10).toFixed(1)}%`;
  const rate = (x) => (x < -0.0005 ? `−${pct(-x)} (a loss)` : pct(x));
  const d = compute(plan);
  const s = d.scenario;
  const root = ui.h("div", { class: "tp-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  const said = pending;
  pending = null;
  const line = said ? ui.notice("ok", said.text) : null;
  if (line && !showAnswer && said.part !== "figures") setTimeout(() => line.remove(), 4000);   // a line over the answer or the open form stays: removing it slid them up under the thumb
  if (line && said.part !== "figures") root.append(line);

  // the inputs: the four figures compute needs and the term's length first (the length decides which year's cash value to
  // type, so it never folds); the three that only refine the answer under the kit's "More details (optional)"
  const c = plan.insurance?.compare ?? {};
  const has = (x) => x !== null && x !== undefined && x !== "";
  const req = !d.ready;   // once compared the boxes sit in a shut part: compute's own "still needed" line holds a blank one back
  const fields = [
    { key: "deathBenefit", label: "Death benefit (what it pays your family)", type: "money", required: req, min: 1, max: 1e9, help: s.fromPolicy && s.deathBenefit ? "from your whole-life policy on Policies" : null },
    { key: "wholePremium", label: "Whole-life premium a year (what you pay)", type: "money", required: req, min: 1, max: 1e8 },
    { key: "termPremium", label: "Term premium a year, same coverage and length", type: "money", required: req, min: 1, max: 1e8 },
    { key: "termYears", label: "Length of the term (years)", type: "number", min: 1, max: 40, step: "1" },
    { key: "cashValue", label: "Cash value at the end of the term", type: "money", required: req, min: 1, max: 1e9, help: "the projected (non-guaranteed) column, that year" },
    { key: "cashValueGuaranteed", label: "Guaranteed cash value then", type: "money", min: 0, max: 1e9, more: true },
    { key: "taxed", label: "The money saved goes into an ordinary investment account, taxed each year", type: "checkbox", more: true, help: "uncheck if it would go into a retirement account such as a Roth IRA or a 401(k), where it grows without yearly tax" },
    { key: "returnRate", label: "Return on the invested difference", type: "percent", more: true, help: s.taxed ? `leave blank to use ${pct(planReturn(plan) - TAX_DRAG)}: your plan's ${pct(planReturn(plan))} a year less ${pct(TAX_DRAG)} for tax each year` : `leave blank to use your plan's ${pct(planReturn(plan))} a year` },
  ];
  const own = c.taxed === false || has(c.returnRate) || has(c.cashValueGuaranteed);
  const fromFigures = d.ready;   // a save made inside The figures (once compared) keeps that part open on the next draw
  const stillNeeded = ui.h("div", { "aria-live": "polite", style: { display: "none" } });   // no empty gap above the button until it speaks
  const form = ui.form(fields, { deathBenefit: s.deathBenefit || "", wholePremium: s.wholePremium || "", termPremium: c.termPremium ?? "", termYears: s.termYears, cashValue: c.cashValue ?? "", cashValueGuaranteed: c.cashValueGuaranteed ?? "", taxed: s.taxed, returnRate: c.returnRate ?? null }, (v) => {
    // say what is still needed (never "saved" with nothing to compare); when the figures are complete, the green line says the answer
    const after = compute({ ...plan, insurance: { ...(plan.insurance ?? {}), compare: { ...v, taxed: !!v.taxed } } });
    if (!after.ready) { pending = null; stillNeeded.style.display = ""; stillNeeded.replaceChildren(ui.notice("warn", `To compare, still needed: ${after.missing.join("; ")}.`)); return false; }
    const answer = `After ${after.scenario.termYears} years: term and invest ${money(after.atEnd.sideFund)}, whole life ${money(after.atEnd.cashValue)}.`;
    if (fromFigures) pending = { text: `Saved. ${answer}`, part: "figures" };
    else { pending = { text: `Compared. ${answer}`, part: null }; showAnswer = true; }
    store.update((p) => { p.insurance = p.insurance ?? { policies: [] }; p.insurance.compare = { deathBenefit: v.deathBenefit ?? null, wholePremium: v.wholePremium ?? null, termPremium: v.termPremium ?? null, termYears: v.termYears ?? null, cashValue: v.cashValue ?? null, cashValueGuaranteed: v.cashValueGuaranteed ?? null, taxed: !!v.taxed, returnRate: v.returnRate ?? null }; });
  }, { submitLabel: d.ready ? "Save changes" : "Compare", ...(own ? { moreOpen: true } : {}) });
  form.querySelector(".form-actions")?.before(stillNeeded);   // just above the buttons, in sight wherever the form is

  if (!d.ready) {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "Whole life, or term and invest the rest?"),
      ui.h("p", { class: "lede" }, "Type five figures from the agent's illustration to see which leaves more.")));
    root.append(ui.card("From the illustration", form));
  } else {
    const e = d.atEnd, N = s.termYears;
    // one written sentence per case (R5), quiet: neither way is good or bad news
    const headline = d.verdict === "whole" ? `Whole life comes out about ${money(-e.ahead)} ahead after ${N} years.`
      : d.verdict === "close" ? `After ${N} years the two come out about even.`
      : `Term and investing the rest comes out about ${money(e.ahead)} ahead after ${N} years.`;
    const why = d.breakeven === null ? "The illustrated cash value is so low that any return on the invested difference beats it."
      : `Whole life only comes out ahead if the ${money(d.difference)} a year invested earns less than ${rate(d.breakeven)} a year; you are assuming ${pct(s.returnRate)}.`;
    const answer = ui.h("section", { class: "card tp-answer" },
      ui.h("h1", {}, headline),
      ui.h("p", { class: "tp-d" }, why),
      ui.row(ui.button("Change the figures", () => {
        const el = form.closest?.("details");
        if (!el) return;
        el.open = true;   // opening writes nothing (R16)
        ui.reveal?.(el, { block: "start" });
        try { form.querySelector?.("input")?.focus?.({ preventScroll: true }); } catch { /* not focusable here */ }
      })),
      ui.row(
        ui.stat("Term and invest", money(e.sideFund), `${money(d.difference)} a year invested at ${pct(s.returnRate)}`),
        ui.stat("Whole life cash value", money(e.cashValue), e.cashValueGuaranteed ? `${money(e.cashValueGuaranteed)} guaranteed` : "as illustrated")));
    root.append(answer);
    if (showAnswer) { showAnswer = false; (line ?? answer).scrollIntoView?.({ block: "start" }); }   // the green line, then the answer under it

    // what the family gets along the way
    const marks = d.rows.filter((r) => r.year === 1 || r.year % 5 === 0 || r.year === N);
    const along = () => [ui.h("p", { class: "muted small" }, "What the family would get each way, for the years of the term."),
      ui.h("ul", { class: "tp-steps" }, marks.map((r) => ui.h("li", {}, ui.h("span", {}, `Year ${r.year}`), ui.h("span", { class: "tp-v" }, `${money(r.deathTerm)}`, ui.h("span", { class: "tp-s" }, `term and invest; whole life ${money(r.deathWhole)}`))))),
      ui.h("p", { class: "tp-d" }, `After year ${N} the term ends: the family would have the investments (${money(e.sideFund)}, still growing) instead of a death benefit, while whole life keeps paying ${money(s.deathBenefit)} for as long as its premiums are paid. If coverage is still needed then, a new term costs much more at an older age.`)];
    const how = () => [
      d.breakevenGuaranteed !== null ? ui.h("p", { class: "tp-d" }, `That is against the illustrated cash value; against the guaranteed cash value, less than ${rate(d.breakevenGuaranteed)} a year.`) : null,
      d.wholeReturn !== null ? ui.h("p", { class: "tp-d" }, `Counted as an investment, every premium paid in becomes the cash value at ${rate(d.wholeReturn)} a year${d.wholeReturnGuaranteed !== null ? `, or ${rate(d.wholeReturnGuaranteed)} on the guaranteed figures` : ""}; part of each premium pays for the insurance itself.`) : null,
      ui.h("p", { class: "tp-d" }, "Whole life insurance costs many times what term costs for the same coverage, because part of each premium builds a cash value."),
      ui.h("h3", {}, "What this leaves out"),
      ui.h("ul", {},
        ui.h("li", {}, "Whole life can suit a lifelong need: an estate tax bill, a dependent who will always need support."),
        ui.h("li", {}, "Taxes on the way out: cash value taken above the premiums paid is taxed as income; investments pay tax on their gains when sold."),
        ui.h("li", {}, "The discipline: the comparison only holds if the difference really is invested every year."),
        ui.h("li", {}, "Dividends on whole life are not guaranteed; the illustrated (non-guaranteed) cash value depends on them.")),
    ];
    const figuresOpen = said?.part === "figures";
    root.append(parts(ctx,
      { id: "figures", kind: "figures", says: figuresStatus(money(s.deathBenefit), N), open: figuresOpen, holds: fields.map((f) => f.key), body: () => [figuresOpen ? line : null, form] },
      { id: "how", kind: "how", says: "4 things left out", body: how },
      { id: "along", kind: "item", title: "If you died along the way", body: along }));
  }
  // the way on: the questions the next pages answer, each naming its page as the menu does (p10-11)
  root.append(links(ctx, MORE.map(({ key, ...r }) => ({ ...r, says: ctx.modules?.get?.(key)?.title ?? r.says }))));
}
