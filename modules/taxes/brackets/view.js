// modules/taxes/brackets/view.js -- DOM only. Your bracket, why the next dollar costs what it does and the room left in
// it first, then the whole ladder with your part of each rung filled, then what more income would cost (the slices above
// yours one tap away), then "More on this".
import { compute, nextLine } from "./compute.js";
import { parts, part, links } from "../../../core/ui/more.js";
import { ratePct } from "../federal/compute.js";
import { statusLabel } from "../../../core/math/tax.js";

let extra = 10000;

export function render(root, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan, { today: fmt.today(), extra });
  const money = (n) => fmt.money(n, cur);
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, d.hasIncome ? `${d.whose ? `${d.whose} is` : "You are"} in the ${fmt.pct(d.bracketRate, 0)} bracket` : "Which bracket are you in?"),
    // one sentence on what the next dollars cost (nextLine); the rest one tap away under "3 more numbers" (p9-brackets-length)
    // the reason beside the cents when they are not the bracket rate (p9-bracket-23)
    ui.h("p", { class: "lede" }, d.hasIncome ? nextLine(d, money, { why: true })
      : "Brackets are steps: each slice of income pays its own rate, so moving up a bracket never costs you money on the dollars below it. Add what you earn first, then this page shows where you stand."),
    // nothing earned on file: one way on, not a "$0 extra tax" answer (stress test T3)
    // with income, the one filled step is the year's whole tax (kit j67); the what-if chips below stay a tint
    d.hasIncome ? ui.row(ui.h("a", { class: "btn", href: "#/taxes/federal" }, "See my tax for the year ›")) : ui.row(ui.h("a", { class: "btn", href: "#/cashflow/income" }, "Add your income")),
  ));
  const pays = d.whose ? "the two of you pay" : "you pay";
  const overall = d.totalTax < -0.5 ? `the credits are more than the tax, so ${pays} no federal income tax and about ${money(-d.totalTax)} of credits come back`
    : d.totalTax < 0.5 ? `the credits cover the tax, so ${pays} no federal income tax` : `overall ${pays} ${ratePct(d.effectiveRate)}`;
  if (d.hasIncome) root.append(ui.card(null, ui.row(
    ui.stat("Room left", Number.isFinite(d.roomInBracket) ? money(d.roomInBracket) : "no limit", Number.isFinite(d.roomInBracket) ? `before ${fmt.pct(d.nextRate, 0)}` : "the top rate"),
    ui.stat("Overall rate", d.totalTax < 0.5 ? "0%" : ratePct(d.effectiveRate), d.totalTax < -0.5 ? `and about ${money(-d.totalTax)} of credits back` : d.totalTax < 0.5 ? "the credits cover the tax" : d.whose ? "both returns together" : "of all your income"),
  )));
  // the other three tiles and the longer words, shut: the bracket's own line, the true next dollar, the deductions
  if (d.hasIncome) root.append(ui.h("div", {}, parts(ctx, { id: "numbers", kind: "more", n: 3, noun: "numbers", one: "number", says: `${money(d.deduction + (d.businessDeduction || 0))} deducted`, body: () => [
    ui.row(
      ui.stat("Bracket", fmt.pct(d.bracketRate, 0), `${statusLabel(d.filingStatus).toLowerCase()}, ${d.year}`),
      ui.stat("Next dollar", fmt.pct(d.marginal, 0), d.marginal > d.bracketRate + 0.005 ? (d.careMoves ? "more than the bracket rate, because the child care credit also shrinks" : "more than the bracket: benefits or gains get pulled along")
        : d.marginal < d.bracketRate - 0.005 && d.careMoves ? (Math.round(d.marginal * 100) === 0 ? (d.careCoversTax ? "less than the bracket: the child care credit covers the tax on more pay" : "less than the bracket: with the child care credit, the credits cover the tax on more pay") : "less than the bracket: the child care credit covers part of the tax on more pay") : d.marginal < d.bracketRate - 0.005 && d.businessDeduction > 0.5 ? "less than the bracket rate, because the 20% business deduction also grows" : "what it really costs"),
      ui.stat("Deductions", money(d.deduction + (d.businessDeduction || 0)), d.businessDeduction > 0.5 ? `the usual ${money(d.deduction)} and the business ${money(d.businessDeduction)}, before the brackets` : "come off before the brackets"),
    ),
    ui.h("p", { class: "small" }, `${d.whose ? `${d.partners ? "You each file your own return, so each of you has your own brackets" : "Filing separately, each of you has your own brackets"}; this is ${d.whose}'s return. ` : ""}Each rate applies only to the dollars inside its bracket: ${overall}.${d.qualifiedNote ? ` ${d.qualifiedNote}` : ""}`),
  ] })));
  if (d.hasIncome && d.separate) root.append(ui.card("Two returns",
    ui.h("ul", { class: "records" }, d.separate.map((x) => ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${x.name ?? "Spouse"}'s return`, x.shown ? ui.h("span", { class: "pill accent" }, "shown here") : null), ui.h("span", { class: "rec-value" }, fmt.pct(x.bracketRate, 0))),
      ui.h("div", { class: "rec-sub" }, `${money(x.taxableIncome)} taxable${Number.isFinite(x.roomInBracket) ? `, ${money(x.roomInBracket)} of room in the bracket` : ""}; ${money(x.totalTax)} of tax`)))),
    ui.h("p", { class: "muted small" }, `More income below is added to ${d.whose}'s return. The overall rate above is for both returns together.`),
  ));
  root.append(ui.card(`The ${d.year} brackets`,
    ui.h("p", { class: "muted small" }, "Taxable income only, after deductions and not counting long-term gains. The bar shows how much of each bracket you fill."),
    ui.h("ul", { class: "records" }, d.ladder.map((l) => ui.h("li", { style: l.current && d.hasIncome ? { background: "var(--accent-soft)", borderRadius: "8px" } : null },
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${fmt.pct(l.rate, 0)}`, l.current && d.hasIncome ? ui.h("span", { class: "pill accent" }, "you are here") : null), ui.h("span", { class: "rec-value" }, Number.isFinite(l.to) ? `${money(l.from)} to ${money(l.to)}` : `over ${money(l.from)}`)),
      ui.h("div", { class: "rec-sub" }, l.filled > 0 ? `${money(l.filled)} of yours: ${money(l.tax)} of tax` : "none of yours"),
      l.width ? ui.h("div", { class: "progress", style: { margin: "6px 0 0" } }, ui.h("span", { style: { width: `${Math.round(Math.min(1, l.filled / l.width) * 100)}%` } })) : null))),
    d.isIndexed ? ui.h("p", { class: "muted small" }, `No official ${d.year} table yet: the last one, inflated.`) : null,
  ));
  // what more income would cost: a change redraws only the answer under the chips and the box, so the tap that left the
  // box still lands (a whole-page redraw on change swallowed it, stress test x-3) and the focus stays where it was
  const amounts = [5000, 10000, 25000, 50000, 100000];
  const answer = ui.h("div", { "aria-live": "polite" });
  const drawAnswer = () => {
    const e = compute(plan, { today: fmt.today(), extra });
    const kids = [e.extra ? ui.row(
      ui.stat("Extra tax", money(e.extra.tax), `on ${money(e.extra.amount)} more`),
      ui.stat("Rate on it", fmt.pct(e.extra.rate, 1), e.extra.bracketRate !== e.bracketRate ? `ends in the ${fmt.pct(e.extra.bracketRate, 0)} bracket` : `stays in the ${fmt.pct(e.bracketRate, 0)} bracket`),
      ui.stat("You keep", money(e.extra.keep), "before state tax"),
    ) : null].filter(Boolean);
    if (answer.replaceChildren) answer.replaceChildren(...kids); else answer.append(...kids);
  };
  // the box shows the amount with commas ("10,000"), as the chips write it; blank reads as nothing extra
  // (a text-only stand-in in the module tests hands back one node: it is both)
  const made = ui.moneyBox({ name: "extra", value: extra, min: 0, max: 1e8, label: "Extra income" });
  const box = made?.box ?? made, custom = made?.input ?? made;
  const chips = ui.h("div", { class: "chips" }, amounts.map((a) => ui.h("button", { type: "button", class: `chip${a === extra ? " on" : ""}`, "data-amount": a, "aria-pressed": a === extra ? "true" : "false", onClick: () => { extra = a; custom.value = Number(a).toLocaleString("en-US"); mark(); drawAnswer(); } }, `+${fmt.money(a, cur)}`)));
  const mark = () => chips.querySelectorAll(".chip").forEach((c) => { const on = Number(c.dataset.amount) === extra; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on ? "true" : "false"); });
  custom.addEventListener?.("change", () => { extra = Math.min(1e8, Math.max(0, ui.moneyValue?.(custom) ?? 0)); mark(); drawAnswer(); });
  drawAnswer();
  // the slices above yours, one quiet part built once from d.above (it does not depend on the amount), so a chip tap never
  // shuts it; the ladder above already shows the same rates (p9-bracket-longpage)
  const slices = d.above.length ? part(ctx, { id: "slices", kind: "more", n: d.above.length, noun: "rates above yours", one: "rate above yours", body: () =>
    ui.h("ul", { class: "records" }, d.above.map((s) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, Number.isFinite(s.amount) ? `The next ${money(s.amount)}` : "Everything above that"), ui.h("span", { class: "rec-value" }, `at ${fmt.pct(s.rate, 0)}`)), Number.isFinite(s.tax) ? ui.h("div", { class: "rec-sub" }, `${money(s.tax)} of tax on that slice`) : null))) }) : null;
  if (d.hasIncome) root.append(ui.card("What more income would cost",
    ui.h("p", { class: "muted small" }, "A raise, a bonus, moving money into a Roth account, an IRA withdrawal: the tax on just the extra, bracket by bracket (plus any Social Security or gains it makes taxable)."),
    chips, ui.h("div", { class: "form" }, ui.field("Or an amount", box)), answer, slices,
  ));
  if (d.hasIncome) root.append(ui.h("div", {}, links(ctx, [
    { href: "#/taxes/withholding", ask: "Is enough tax taken from my pay?", says: "Withholding check" },
    { href: "#/taxes/capital-gains", ask: "What would selling shares cost?", says: "Capital gains" },
  ])));
}
