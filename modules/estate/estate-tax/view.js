// modules/estate/estate-tax/view.js -- DOM only. The answer first (usability review 2026-11-26, p10-04, p10-14): a headline
// that is the verdict (compute's answerOf), two tiles a person can use (the estate today; where the tax starts, or what
// would be owed today), one sentence and one filled button for the next step. Below it, shut parts: the couple's two
// deaths (with and without portability) and the end of the plan; then the state, and how the tax is worked out.
import { compute, answerOf } from "./compute.js";
import { RATE_SCHEDULE } from "../gifting/data/transfer-tax.js";
import { nameIn, verbFor } from "../../../core/words.js";
import { STATE_NAMES } from "../../taxes/state/compute.js";
import { part, parts } from "../../../core/ui/more.js";

let pending = null;   // the confirmation shown on the next render

// the two tiles side by side only where both figures fit on one line each (a phone stacks them: "$30,000,000" never wraps)
const STYLE = `.et-root .et-tiles > .stat { flex-basis: 230px; }`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const d = compute(plan, { today: fmt.today() });
  const root = ui.h("div", { class: "et-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  if (pending) { const n = ui.notice("ok", pending); root.append(n); setTimeout(() => n.remove(), 4000); pending = null; }
  // nothing owned on file: a $0 estate with a verdict read as a real answer (stress test x-4); say what to do first
  const a = answerOf(d, { owned: (plan.accounts ?? []).length > 0 });
  const { exemption } = a;
  const empty = a.state === "empty";
  if (empty) root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, "Estate tax"),
    ui.h("p", { class: "lede" }, `Estate tax only matters for very large estates: in ${d.year} the federal tax starts above ${money(d.exclusion)} a person. Add what you own and this page checks yours.`),
    ui.row(ui.h("a", { class: "btn", href: "#/balance/net-worth" }, "Add what you own"))));
  else root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, a.state === "owes" ? "Your estate could owe federal estate tax" : a.state === "close" ? "Under the federal estate tax limit, but close" : "Federal estate tax is very unlikely to touch your estate"),
    ui.h("div", { class: "row et-tiles" },
      ui.stat("Your estate today", money(a.estate), d.lifeCover ? `what you own, plus ${money(d.lifeCover)} of life insurance` : d.estateToday < 0 ? "you owe more than you own today" : "what you own, less what you owe"),
      a.state === "owes" ? ui.stat("Tax owed today", money(a.tax), "federal, at today's values") : ui.stat("Tax starts at", money(exemption), d.couple ? "for a couple who keep both exemptions" : `for one person, in ${d.year}`),
    ),
    ui.h("p", { class: "lede" }, a.state === "owes" ? "An estate lawyer can lower it: gifts while you are alive, a trust that holds the life insurance, gifts to charity." : a.state === "close" ? "Under the exemption today, but close enough to keep an eye on as it grows." : "Above that, the tax is 40%. Life insurance counts when you own the policy."),
    ui.row(a.state === "owes" ? ui.h("a", { class: "btn", href: "#/estate/gifting" }, "Gifts while you are alive ›") : ui.h("a", { class: "btn", href: "#/estate/beneficiaries" }, "Check my beneficiaries ›"))));
  for (const w of d.warnings) root.append(ui.notice("warn", w));

  // the two deaths and the end of the plan: below the answer, shut
  const s = d.pair?.secondDeath;
  const later = parts(ctx,
    d.couple && !empty && { id: "two-deaths", kind: "item", title: "For a couple: the two deaths", says: s.tax > 0 ? "tax at the second" : s.taxWithout > 0 ? "portability matters" : "no tax either way", body: () => [
      ui.h("p", {}, "When the first spouse dies: no federal estate tax when everything goes to the spouse (the marital deduction, for a spouse who is a US citizen)."),
      ui.h("p", {}, `When the second spouse dies: the whole estate, about ${money(s.estate)} today, is measured against the survivor's own ${money(s.exemptionWithout)} plus whatever the first spouse did not use (this carry-over is called "portability"): up to ${money(s.exemption)} in all. ${s.tax > 0 ? `The tax would be about ${money(s.tax)}.` : s.taxWithout > 0 ? `No tax with portability; without it, about ${money(s.taxWithout)}. That is why the return at the first death matters.` : "No tax either way."}`)] },
    d.end && !empty && { id: "plan-end", kind: "item", title: `At the end of the plan (${d.end.year})`, says: d.end.tax > 0 ? "tax owed" : "no tax", body: () => ui.h("p", {}, `If the plan runs as expected, it leaves about ${money(Math.round(d.end.estate / 1000) * 1000)} in today's dollars (the investments it projects, the home and other things it keeps, whole life insurance). ${d.end.tax > 0 ? `Against ${money(exemption)} of exemption that would owe about ${money(d.end.tax)}.` : `That is under the ${money(exemption)} exemption, which rises with prices.`}`) });
  if (later) root.append(later);
  if (d.people.some((p) => p.gifts > 0)) root.append(ui.card("Gifts already count", ui.h("p", {}, `Gifts over the yearly limit use the same exemption: ${d.people.map((p) => `${nameIn(p.name)} ${verbFor(p.name, "has", "have")} ${money(p.exemptionLeft)} left`).join(", ")}.`), ui.row(ui.h("a", { class: "btn secondary", href: "#/estate/gifting" }, "Gifting"))));

  // the state
  const st = d.state;
  const stateName = STATE_NAMES[st.code] ?? st.code;   // "Texas has no estate or inheritance tax", not "TX" (wording follow-up w020)
  const stateCard = ui.card("Your state");
  if (!st.code) stateCard.append(ui.h("p", { class: "muted" }, "Set your state on ", ui.h("a", { href: "#/household/people" }, "People"), " to check for a state estate or inheritance tax."));
  else if (!st.estateTax && !st.inheritanceTax) stateCard.append(ui.h("p", {}, `${stateName} has no estate or inheritance tax of its own.`));
  else {
    if (st.inheritanceTax) stateCard.append(ui.h("p", {}, `${stateName} taxes what some heirs receive (an inheritance tax). Spouses are exempt, and usually children too; more distant heirs pay. Ask a local lawyer.`));
    if (st.estateTax) {
      stateCard.append(ui.h("p", {}, `${stateName} has its own estate tax with a much lower exemption than the federal one, and usually no portability between spouses. Enter your state's exemption and top rate for a rough figure (the state's revenue department lists them).`),
        st.tax !== null ? ui.h("p", { class: "muted" }, `At most about ${money(st.tax)}: ${Math.round(st.rate * 1000) / 10}% on everything over ${money(st.exemption)}. The real tax is lower: most states start at lower rates.`) : null,
        ui.form([
          { key: "exemption", label: "State exemption", type: "money", min: 0 },
          { key: "rate", label: "State top rate", type: "percent", min: 0, max: 30 },
        ], { exemption: st.exemption ?? "", rate: st.rate ?? null }, (v) => {
          pending = "Saved.";
          store.update((p) => { p.estate = p.estate ?? { documents: [], beneficiaries: [] }; p.estate.stateTax = { exemption: v.exemption ?? null, rate: v.rate ?? null }; });
        }, { submitLabel: "Save" }));
    }
  }
  root.append(stateCard);
  root.append(part(ctx, { id: "how", kind: "how", card: true, body: () => [
    ui.h("p", {}, `In ${d.year} the federal estate tax only reaches estates over ${money(d.exclusion)} a person${d.couple ? ` (${money(d.exclusion * 2)} for a couple who keep both exemptions)` : ""}. Above that, the tax is 40%. Life insurance counts when you own the policy.`),
    ui.h("p", { class: "muted small" }, `The tax on the estate plus lifetime taxable gifts, from the rate table (18% on the first $10,000 up to 40% over $1,000,000), less any gift tax already due on those gifts, less a credit equal to the tax on the exemption: in practice 40% of whatever is over the exemption. The table has ${RATE_SCHEDULE.length} steps (Internal Revenue Code section 2001). For a couple the page works out both orders (either of you dying first) and shows the costlier one. Values are today's; the exemption rises with prices from 2027.`)] }));
  root.append(ui.card("More on this", ui.row(ui.h("a", { class: "btn secondary", href: "#/estate/beneficiaries" }, "Beneficiaries"), ui.h("a", { class: "btn secondary", href: "#/estate/legacy" }, "Legacy goals"))));
}
