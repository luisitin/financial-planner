// modules/career/human-capital/view.js -- DOM only. The answer first: what the pay still to come is worth today and its share of
// everything you have (headline() in compute.js), per earner what it is worth; the pay still to come against your savings over
// the years (the two lines cross); what it means for insurance and investing; how steady each job is and how the figure is
// worked out one quiet tap away (parts drawn by core/ui/more.js).
import { compute, RISK, steadinessStatus, earnerNames, whyNotReady, headline, headlineShort, RATE_WORDS, STEADY_WORDS } from "./compute.js";
import { part, parts, links } from "../../../core/ui/more.js";
import { lineChart } from "../../retirement/charts.js";
import { nameIn, NameIn, verbFor } from "../../../core/words.js";

let pending = null;   // after a save: { part, words }: the part to keep open on the next draw and its green line (R17, R7)
/** For tests: forget what the last draw left. */
export const _reset = () => { pending = null; };

const STYLE = `
.hc-root .hc-key { display: flex; gap: 16px; flex-wrap: wrap; font-size: var(--fs-sm); color: var(--text-2); margin-top: 6px; }
.hc-root .hc-key span::before { content: ""; display: inline-block; width: 18px; height: 0; border-top: 2px solid var(--accent); vertical-align: middle; margin-right: 6px; }
.hc-root .hc-key span.hc-h::before { border-top: 2px dashed var(--text-2); }
.hc-root .hc-warn { color: var(--warn); }
.hc-root .hc-quiet { display: inline-flex; align-items: center; min-height: 44px; }
.hc-root .hero .row { margin-top: 12px; }
`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const pct = (x) => `${Math.round(x * 100)}%`;
  const d = compute(plan, { today: fmt.today() });
  const root = ui.h("div", { class: "hc-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  const saved = pending; pending = null;

  // Nothing to value yet: one filled step, the other a quiet link (un-n5); a retired household is told so, with no zeros.
  if (!d.ready) {
    const why = whyNotReady(plan, { today: fmt.today() });
    const quiet = (href, words) => ui.h("a", { class: "hc-quiet small", href }, words);
    if (why === "retired") {
      root.append(ui.h("section", { class: "card accent hero", dataset: { noFilled: "does-not-apply" } }, ui.h("h1", {}, "No pay from work is left to value"),
        ui.h("p", { class: "lede" }, "Your income now is a pension, Social Security or savings, not pay from a job, so there is no future pay to count."),
        quiet("#/cashflow/income", "Still working? Add your pay ›")));
      return;
    }
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "What your future pay is worth"),
      ui.h("p", { class: "lede" }, why === "birth" ? "Add each earner's birth date, so the page can count the years of pay to retirement." : "The pay you have not earned yet is often the biggest thing you have. Add your pay to see what it is worth today."),
      why === "birth" ? ui.h("a", { class: "btn", href: "#/household/people" }, "Add birth dates") : ui.h("a", { class: "btn", href: "#/cashflow/income" }, "Add your pay"),
      why === "both" ? ui.h("div", {}, quiet("#/household/people", "Birth dates go on People ›")) : null));
    return;
  }

  // The answer first (un-n5; short since uy-y6): what the pay is worth today, then its share and what life insurance does
  // about it, two tiles that each finish a thought, and the one step on: life insurance.
  const A = headlineShort(d, { money });
  if (A.case === "retired") {
    root.append(ui.h("section", { class: "card accent hero", dataset: { noFilled: "does-not-apply" } }, ui.h("h1", {}, A.title), ui.h("p", { class: "lede" }, A.line)));
    return;
  }
  root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, A.title), A.line ? ui.h("p", { class: "lede" }, A.line) : null,
    ui.row(ui.stat("After tax", money(d.totalAfterTax), "what the household would keep of it"),
      d.financial > 0 ? ui.stat("Saved now", money(d.financial), "in savings and investments today") : null),
    ui.row(ui.h("a", { class: "btn", href: "#/insurance/life-needs" }, "Check your life insurance ›"))));

  // Each earner: the result on the row ("is worth $X today"); the rate and its reason are in "How this is worked out".
  const kindOf = (p) => (p.risk === "average" ? "a job about as steady as most" : p.risk === "steady" ? "a steady job" : "a job with uneven pay");
  root.append(ui.card("Each earner", ui.h("ul", { class: "records" }, d.people.map((p) => ui.h("li", {},
    ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${p.name}, ${p.age}`), ui.h("span", { class: "rec-value" }, p.years > 0 ? money(p.value) : "none left")),
    ui.h("div", { class: "rec-sub" }, p.years > 0 ? `${money(p.pay)} a year for ${p.years} more year${p.years === 1 ? "" : "s"} (to ${p.retireAge}) is worth ${money(p.value)} today, for ${kindOf(p)}.`
      : `${NameIn(p.name)} ${verbFor(p.name, "has", "have")} reached the retirement age on People (${p.retireAge}), so no pay is still to come.`),
    p.years > 0 ? ui.h("div", { class: `rec-sub${p.coverShare !== null && p.coverShare < 0.5 ? " hc-warn" : ""}` }, p.cover > 0 ? `Life insurance on ${nameIn(p.name)}: ${money(p.cover)}, ${pct(p.coverShare)} of it.` : `No life insurance on ${nameIn(p.name)}: the household would lose this pay if ${nameIn(p.name)} died.`) : null)))));

  const marks = d.crossYear ? [{ year: d.crossYear, label: "savings pass it" }] : [];
  const years = d.path.map((x) => x.year);
  root.append(ui.card("Pay still to come against savings", lineChart({ years, series: [{ values: d.path.map((x) => x.financial ?? NaN) }, { values: d.path.map((x) => x.human), color: "var(--text-2)", dash: "5 4" }], marks, label: "the value of pay still to come falling and savings rising, in today's dollars" }),
    ui.h("div", { class: "hc-key" }, ui.h("span", {}, "Savings"), ui.h("span", { class: "hc-h" }, "Pay still to come")),
    ui.h("p", {}, d.crossYear ? `Each year of work turns some future pay into savings. Around ${d.crossYear} your savings become worth more than the pay you still have to earn.` : "Each year of work turns some future pay into savings; at today's pace, savings stay below the pay still to come until retirement."),
    ui.h("p", { class: "muted small" }, `In today's dollars: your pay ${Math.abs(d.real.growth) < 0.0005 ? "keeping up with prices" : `rising ${(d.real.growth * 100).toFixed(1)}% a year ${d.real.growth > 0 ? "above" : "below"} prices`}, and your savings growing as the retirement projection expects.`)));

  const steady = d.people.every((p) => p.risk !== "volatile");
  root.append(ui.card("What it means", ui.h("ul", {},
    ui.h("li", {}, ui.h("b", {}, "Protect it. "), "Life and disability insurance carry this value to your family if you cannot earn it: see More on this below.")),
    ui.h("div", { class: "folds" }, part(ctx, { id: "ideas", kind: "more", n: 2, noun: "ideas", body: [ui.h("ul", {},
      ui.h("li", {}, ui.h("b", {}, "Invest around it. "), steady ? "Steady pay behaves like a bond: it lets your savings take more stock risk while you work." : "Uneven pay behaves like a stock: keep more of your savings steady, and avoid piling into your own employer's shares."),
      ui.h("li", {}, ui.h("b", {}, "Grow it. "), `Raises one percentage point bigger every year would add about ${money(d.raiseGain)} of pay over your careers, in today's dollars: skills and job moves are often your best investment.`))] }))));

  // One quiet row: only picks from a list, no figure to type, so its title is its own question (pinned in the check's list).
  // After its Save it stays open and the green line names the new answer when the answer moved.
  const s = plan.whatIfs?.humanCapital ?? {};
  const put = (p, v) => { p.whatIfs = p.whatIfs ?? {}; p.whatIfs.humanCapital = { ...(p.whatIfs.humanCapital ?? {}), ...v }; };
  const names = earnerNames(d.people);
  // Salary and raises adds the same pay up without counting it down: say how the two figures differ (p5-pay-to-come)
  let sal = null;
  try { sal = ctx.computeOf?.("career/salary", { today: fmt.today() }) ?? null; } catch { sal = null; }
  const how = { id: "how", kind: "how", body: () => [
    sal?.ready ? ui.h("p", {}, `Added up, the pay still to come is about ${money(sal.total.lifetimeReal)} in today's dollars (Salary and raises shows it); counted down for time and job risk it is worth ${money(d.total)} today.`) : null,
    ui.h("p", {}, "Pay further away counts for less today: a dollar years from now buys less than one in hand, and a job may not last. So each year of pay is counted down by a rate that fits how steady the job is."),
    ui.h("ul", { class: "records" }, d.people.filter((p) => p.years > 0).map((p) => ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${names[d.people.indexOf(p)]}: ${STEADY_WORDS[p.risk]} job`), ui.h("span", { class: "rec-value" }, `${(p.rate * 100).toFixed(1)}% a year`)),
      ui.h("div", { class: "rec-sub" }, `${RATE_WORDS[p.risk]}; ${money(p.afterTax)} after tax.`)))),
    ui.h("p", { class: "muted small" }, `After tax keeps ${pct(d.takeHome)} of pay: the household's federal income tax, Social Security, Medicare and state tax as they are this year.`),
  ] };
  root.append(parts(ctx, { id: "steady", kind: "own", title: "How steady is each job?", says: steadinessStatus(d.people), open: saved?.part === "steady", holds: d.people.map((p) => p.id), body: [
    saved?.part === "steady" ? ui.notice("ok", saved.words) : null,
    ui.form(d.people.map((p, i) => ({ key: p.id, label: earnerNames(d.people)[i], type: "select", options: Object.entries(RISK).map(([value, r]) => ({ value, label: r.label })) })), Object.fromEntries(d.people.map((p) => [p.id, s[p.id] ?? "average"])), (v) => {
      const next = structuredClone(plan); put(next, v);
      const after = compute(next, { today: fmt.today() });
      pending = { part: "steady", words: after.ready && Math.round(after.total) !== Math.round(d.total) ? `Saved. Your future pay is now worth ${money(after.total)} in today's dollars.` : "Saved." };
      store.update((p) => put(p, v));
    }, { submitLabel: "Save" }),
    ui.h("p", { class: "muted small" }, "The steadier the pay, the more it is worth today: steady pay is reduced at the plan's bond return, average pay at 2 percentage points more, pay that swings a lot at the stock return."),
  ] }, how));
  root.append(links(ctx, [
    { href: "#/insurance/disability", ask: "Would disability insurance replace my pay?", says: "Disability" },
    { href: "#/investments/allocation", ask: "How much stock should we hold, given our pay?", says: "Allocation" },
  ]));
}
