// modules/debt/ratios/view.js -- DOM only. Simple first (docs/OPTIONAL.md): the answer is the share of income a lender
// would see going to debts, with one sentence per case; the card-use line and its way on stay in sight (a hint worth
// money). One tap away (core/ui/more.js): "3 more numbers" (income, debt payments, everything owed) and "How this is worked
// out" (the four ratios, each with the line lenders draw). "More on this": Your credit score.
import { compute } from "./compute.js";
import { parts, links } from "../../../core/ui/more.js";

/** The headline, per case: "Lenders would see 20% of your income going to debts: usually fine". Exported for the test. */
export function headlineOf(d, pct) {
  if (!d.hasIncome) return "What lenders see";
  if (!d.hasDebts) return "Lenders would see no debts on your income";
  // the worst verdict leads, as the list under it does, in the same words as its row (d2-P16: the headline called 21% "on the
  // high side" while its row said "over the guideline for renters", and led with 21% while the list led with 85%)
  const worst = worstFirst(d);
  if (worst?.key === "utilisation") return `Lenders would see ${pct(worst.value, 0)} of your card limits in use: ${worst.grade.label}`;
  if (worst?.key === "housing") return `Lenders would see ${pct(worst.value, 0)} of your income going to housing: ${worst.grade.label}`;
  return `Lenders would see ${pct(d.renter ? d.dtiRequired : d.dti, 0)} of your income going to debts: ${dtiLabel(d)}`;
}
/** The debt payments' grade in the words of its row ("over the guideline for renters"); "usually fine" / "on the high side" /
 * "high" when a grade carries no words. */
const dtiLabel = (d) => d.grades?.dti?.label ?? (d.grades?.dti?.level === "ok" ? "usually fine" : d.grades?.dti?.level === "warn" ? "on the high side" : "high");
/** The row that leads the headline when it is worse than the debt payments' own grade (card limits in use, housing); else null. */
function worstFirst(d) {
  const worst = verdictOrder(d.rows ?? [])[0];
  const rank = (g) => (g?.level === "bad" ? 0 : g?.level === "warn" ? 1 : 2);
  return worst && worst.key !== "dti" && rank(worst.grade) < rank(d.grades?.dti) ? worst : null;
}
/** The one sentence under it, written out for every case (R5). Exported for the test. */
export function sentenceOf(d, pct = null) {
  // a headline led by another figure: the debt payments said in full, so "That is ..." never points at the wrong figure
  if (pct && d.hasIncome && d.hasDebts && worstFirst(d)) return `Your debt payments${d.renter ? ", not counting rent," : ""} are ${pct(d.renter ? d.dtiRequired : d.dti, 0)} of your income: ${dtiLabel(d)}.`;
  if (!d.hasIncome) return d.hasDebts ? "Most of these need your income." : "Most of these need your income first, then your debts.";
  if (!d.hasDebts) return "You have no debts here. Nothing for a lender to worry about.";
  const level = d.grades.dti?.level ?? "ok";
  if (d.renter) return level === "ok" ? "Your debt payments, not counting rent, are within the 15 to 20% guideline for renters."
    : level === "warn" ? "Your debt payments, not counting rent, are over the 15 to 20% guideline for renters."
    : "Your debt payments alone, not counting rent, are more than the 36% lenders like for everything, a home payment included.";
  return level === "ok" ? "That is under the 36% most lenders like to see."
    : level === "warn" ? "That is over the 36% most lenders like; many still approve up to 43%, but the payments get tight."
    : "That is more than most lenders accept: some go to 45 or 50%, and only with a strong credit score and savings.";
}

/** The verdicts, worst first (d2 item 5, p4-ratios-verdicts-hidden): bad, then attention, then fine; the order given is kept
 * inside a level; a ratio with no line lenders draw (months of income owed) stays in "3 more numbers". Exported for the test. */
export function verdictOrder(rows) {
  const rank = (r) => (!r.grade ? 3 : r.grade.level === "bad" ? 0 : r.grade.level === "warn" ? 1 : 2);
  return rows.filter((r) => r.value !== null && r.grade).map((r, i) => [r, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([r]) => r);
}
/** The card-use line: "30%" says of what (p4-ratios-30pct). */
export const cardsWords = (less, money, when) => `${money(less)} less on the cards gets you under 30% of your card limits${when ? `: about ${when} at what you pay now` : ""}.`;

export function render(root, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  const monthYear = (iso) => { const t = new Date(`${String(iso).slice(0, 10)}T12:00:00`); return Number.isNaN(t.getTime()) ? String(iso) : t.toLocaleDateString(ctx.plan.meta.locale, { month: "long", year: "numeric" }); };
  const d = compute(plan, { today: fmt.today() });

  // card use over 30%: how much less, and about when at what you pay now (Credit cards' own answer; round 4, 2026-11-02)
  const cardsLine = d.hasIncome && d.under && d.under.less30 > 0.5 ? cardsWords(d.under.less30, (n) => fmt.money(n, cur), d.under.date30 ? monthYear(d.under.date30) : null) : null;
  // housing over the line lenders call high: an alarm, never folded
  const housing = d.rows.find((r) => r.key === "housing");
  const housingLine = d.hasIncome && housing?.grade?.level === "bad" ? `Housing takes ${fmt.pct(housing.value, 0)} of your income before tax: more than the 35% lenders call high.` : null;
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, headlineOf(d, fmt.pct)),
    ui.h("p", { class: d.hasIncome && d.hasDebts ? "lede" : null }, sentenceOf(d, fmt.pct)),
    // with no income there is nothing to work out yet: what to do first, as buttons, and no $0 tiles or dashes (DP-7)
    !d.hasIncome ? ui.row(ui.h("a", { class: "btn", href: "#/cashflow/income" }, "Add your income"), !d.hasDebts ? ui.h("a", { class: "btn secondary", href: "#/balance/liabilities?add=credit&back=debt/ratios" }, "Add your debts") : null) : null,
    // filled: the page's one next step once there is income (ux x5, j66: it was outlined, so the page had none)
    d.hasIncome && !d.hasDebts ? ui.row(ui.h("a", { class: "btn", href: "#/balance/liabilities?add=credit&back=debt/ratios" }, "Add your debts")) : null,
    housingLine ? ui.h("p", {}, housingLine) : null,
    cardsLine ? ui.h("p", {}, cardsLine) : null,
    // its own 44 px button under the sentence (FF8: a 16 px link), filled: the page's one step (ux x5, j66)
    cardsLine ? ui.row(ui.h("a", { class: "btn", href: "#/debt/payoff" }, "Open my payoff plan")) : null,
  ));
  if (!d.hasIncome) return;

  const tiles = [
    ui.stat("Income a month", fmt.money(d.incomeMonthly, cur), "before tax, from the Income page"),
    ui.stat("Debt payments a month", fmt.money(d.payments, cur), d.minimums !== null && d.payments > d.minimums + 0.5 ? `what you pay, from the Debts page; ${fmt.money(d.minimums, cur)} of it is required` : "required payments, from the Debts page"),
    ui.stat("You owe in total", fmt.money(d.owed, cur), d.monthsOfIncomeOwed !== null ? `${fmt.monthsWords(d.monthsOfIncomeOwed)} of income` : null),
  ];
  const shown = (r) => (r.kind === "pct" ? fmt.pct(r.value, 0) : fmt.monthsWords(r.value));
  // the four verdicts are the first view, worst first: title and figure on one line, its plain meaning and its grade under it
  // (they sat in "How this is worked out"); how each is worked out stays one tap away
  if (d.hasDebts) root.append(ui.card("What a lender would see", ui.h("ul", { class: "records" }, verdictOrder(d.rows).map((r) => ui.h("li", { dataset: { ratio: r.key } },
    ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, r.label), ui.h("span", { class: "rec-value" }, shown(r))),
    // its verdict in plain words, amber unless fine (a figure and a word: the first view keeps to eight figures, R4)
    ui.h("div", { class: "rec-sub" }, ui.h("span", { class: `pill ${r.grade.level === "ok" ? "ok" : "warn"}` }, r.grade.label)))))));
  const ratios = ui.h("ul", { class: "page-list" }, d.rows.map((r) => ui.h("li", { style: { alignItems: "flex-start" } },
    ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, r.label), ui.h("div", { class: "d" }, r.why),
      // a renter's figure with a housing payment like the rent added, as a home lender counts it (round 8, 2026-11-06)
      r.note ? ui.h("div", { class: "d", style: { color: "var(--text)" } }, r.note) : null))));
  const more = parts(ctx,
    { id: "numbers", kind: "more", n: tiles.length, noun: "numbers", body: () => ui.row(...tiles) },
    { id: "how", kind: "how", says: "what each one means", body: () => [ratios,
      ui.h("p", { class: "muted small" }, "These are rules of thumb from US lending, not a decision. A lender also looks at your credit history and what you have saved.")] });
  if (more) root.append(more);
  const deeper = links(ctx, [{ href: "#/debt/credit-score", ask: "What is my credit score?", says: "Your credit score" }]);
  if (deeper) root.append(deeper);
}
