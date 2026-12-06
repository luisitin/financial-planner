// modules/insurance/cash-value/view.js -- DOM only. Each permanent policy on file as an investment: what
// it has earned, what cashing in leaves after tax, and keep or cash in, with the figures from the
// statement and an in-force illustration in a fold under it.
import { compute } from "./compute.js";
import { part, links } from "../../../core/ui/more.js";

let pending = null;   // the confirmation shown on the next render
let savedId = null;   // the policy whose figures were just saved: its part is drawn open once, saying so (S11)

const STYLE = `
.cv-root .cv-verdict { font-weight: 650; margin: 8px 0 4px; }
.cv-root .cv-verdict.ok { color: var(--ok); } .cv-root .cv-verdict.warn { color: var(--warn); }
.cv-root .cv-d { color: var(--text-2); }
.cv-root .card > p, .cv-root .card > form { margin-top: 12px; }
`;

// the comparison's figures, in plain words with where to find them (usability review 2026-11-26, p10-09: "surrender value"
// and "in-force illustration" were not explained); the years paid are asked on their own first, and join these once given
const FIELDS = (laterYears, withYears = true) => [
  withYears ? { key: "yearsPaid", label: "Years of premiums paid so far", type: "number", min: 0, step: "1" } : null,
  { key: "surrenderValue", label: "What the insurer would pay if you canceled today", type: "money", min: 0, help: "the \"surrender value\" on your yearly statement: the cash value less any charge for canceling and any loans" },
  { key: "basis", label: "Premiums paid in total (optional)", type: "money", min: 0, help: "leave blank to use the premium a year times the years paid" },
  { key: "laterYears", label: "Years ahead to compare", type: "number", min: 1, max: 40, step: "1" },
  { key: "cashValueLater", label: "Cash value then, from the insurer's projection", type: "money", min: 0, help: `ask the insurer for an "in-force illustration", a projection of this policy's values from today; use its cash value ${laterYears} years ahead` },
  { key: "termQuote", label: "Term premium a year for the same coverage", type: "money", min: 0, help: "0 if the family no longer needs the coverage" },
].filter(Boolean);
/** The figures still missing for the comparison, in the same plain words (compute's missingKeys). */
const MISSING_WORDS = (laterYears) => ({ yearsPaid: "the years you have paid premiums", surrenderValue: "what the insurer would pay if you canceled today", cashValueLater: `the cash value in ${laterYears} years from the insurer's projection`, termQuote: "a term quote for the same coverage" });
const MORE = [
  { href: "#/insurance/life-needs", ask: "Is the coverage still needed?", says: "Life insurance needs" },
  { href: "#/insurance/term-vs-permanent", ask: "Would term or permanent suit you better?", says: "Term vs permanent" },
];

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const pct = (x) => `${(Math.round(x * 1000) / 10).toFixed(1)}%`;
  const rate = (x) => (x < -0.0005 ? `−${pct(-x)} (a loss)` : pct(x));
  const d = compute(plan);
  const root = ui.h("div", { class: "cv-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  if (pending) { const n = ui.notice("ok", pending); root.append(n); setTimeout(() => n.remove(), 4000); pending = null; }

  if (!d.count) {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "A policy with a cash value"),
      ui.h("p", { class: "lede" }, "Whole and universal life policies build a cash value. This page works out what that value has really earned on your premiums, and whether keeping the policy beats cashing it in and buying term."),
      ui.h("p", { class: "muted small" }, "Add the policy on Policies as \"Whole or universal life\" with its cash value from the latest statement."),
      ui.row(ui.h("a", { class: "btn", href: "#/insurance/policies" }, "Add the policy"))));
    // (the hero's outlined "Thinking of buying one?" is Term vs permanent's row of "More on this" now, p10-11)
    root.append(links(ctx, MORE));
    return;
  }

  let filledUsed = false;   // one filled button on the first view (p10-15): the first policy's next step
  for (const x of d.items) {
    const card = ui.card(x.name);
    const p0 = plan.insurance.policies.find((y) => y.id === x.id) ?? {};
    const askYears = x.yearsPaid === null;
    // no "?" tile (p10-09): while the years paid are missing, the page asks for that one figure and says what it will show
    card.append(ui.row(
      ui.stat("Cash in today", money(x.netCash), x.tax > 0 ? `${money(x.surrender)} less about ${money(x.tax)} tax on the gain` : x.gain !== null ? "no tax: less than the premiums paid" : "before any tax"),
      x.pastReturn !== null ? ui.stat("Earned so far", rate(x.pastReturn), `a year on ${money(x.basis ?? x.premiumYearly * x.yearsPaid)} of premiums`) : null,
    ));
    if (askYears) {
      filledUsed = true;
      card.append(ui.h("p", { class: "cv-d" }, "Tell us how many years you have paid premiums, and this shows what the policy has earned a year on them."),
        ui.form([{ key: "yearsPaid", label: "How many years have you paid premiums?", type: "number", min: 0, step: "1", required: true }], { yearsPaid: "" }, (v) => {
          if (v.yearsPaid === null || v.yearsPaid === undefined || v.yearsPaid === "") return false;
          pending = `${x.name}: ${v.yearsPaid} year${Number(v.yearsPaid) === 1 ? "" : "s"} of premiums saved.`;
          store.update((p) => { const t = p.insurance.policies.find((y) => y.id === x.id); if (t) t.yearsPaid = v.yearsPaid; });
        }, { submitLabel: "See what it has earned" }));
    } else if (x.pastReturn === null) card.append(ui.h("p", { class: "muted small" }, "To see what it has earned, it needs what it costs (on Policies) and its cash value."));
    if (x.keepReturn !== null) card.append(ui.h("p", { class: "cv-d" }, `If you keep paying ${money(x.premiumYearly)} a year, the illustration's ${money(x.cashValueLater)} in ${x.laterYears} years is a return of ${rate(x.keepReturn)} a year on what you leave in (the ${money(x.surrender)} you could take out today) and the premiums still to come. The death benefit of ${money(x.benefit)} stays in force meanwhile.`));
    if (x.verdict) {
      const alt = x.termQuote > 0 ? `cash in (${money(x.netCash)} after tax), buy term for ${money(x.termQuote)} a year and invest the other ${money(Math.max(0, x.premiumYearly - x.termQuote))} a year` : `cash in (${money(x.netCash)} after tax) and invest it with the ${money(x.premiumYearly)} a year`;
      card.append(ui.h("p", { class: `cv-verdict ${x.verdict === "keep" ? "ok" : "warn"}` }, x.verdict === "keep" ? `Keeping it looks better, by about ${money(x.cashValueLater - x.altValue)} in ${x.laterYears} years.` : x.verdict === "cash-in" ? `Cashing in and buying term looks better, by about ${money(x.altValue - x.cashValueLater)} in ${x.laterYears} years.` : "The two come out about even."),
        ui.h("p", { class: "cv-d" }, `The other way, ${alt}, comes to about ${money(x.altValue)} in ${x.laterYears} years at ${pct(d.returnRate)} a year, against ${money(x.cashValueLater)} of cash value. ${x.breakeven !== null ? `Keeping wins when investments would earn less than ${rate(x.breakeven)} a year.` : ""}`),
        x.verdict !== "keep" ? ui.notice("warn", "Never cancel a policy before the new policy is in force: a medical exam can change the term price, or rule it out. A \"1035 exchange\" can move the cash value into another policy or an annuity without tax.") : null);
    }
    const words = MISSING_WORDS(x.laterYears), still = (x.missingKeys ?? []).filter((k) => k !== "yearsPaid").map((k) => words[k]);
    if (!askYears && !x.verdict && still.length) card.append(ui.h("p", { class: "muted small" }, `To compare keeping it with cashing in, add under The figures: ${still.join("; ")}.`));

    // the comparison's boxes, shut, drawn by core/ui/more.js (p10-09: the hand-written fold opened itself with eight boxes)
    const fields = FIELDS(x.laterYears, !askYears);
    const entered = fields.filter((f) => f.key !== "laterYears" && p0[f.key] !== null && p0[f.key] !== undefined && p0[f.key] !== "").length;
    const el = part(ctx, { id: `figures-${x.id}`, kind: "figures", card: false, set: entered, missing: entered === 0, open: savedId === x.id, holds: fields.map((f) => f.key),
      body: () => ui.form(fields, { yearsPaid: p0.yearsPaid ?? "", surrenderValue: p0.surrenderValue ?? "", basis: p0.basis ?? "", laterYears: x.laterYears, cashValueLater: p0.cashValueLater ?? "", termQuote: p0.termQuote ?? "" }, (v) => {
        pending = `${x.name} saved.`; savedId = x.id;
        store.update((p) => { const t = p.insurance.policies.find((y) => y.id === x.id); if (t) for (const f of fields) t[f.key] = v[f.key] ?? null; });
      }, { submitLabel: "Save" }) });
    // while the comparison waits, the first policy's one filled button opens its figures (opening writes nothing)
    if (!filledUsed && !x.verdict) {
      filledUsed = true;
      card.append(ui.row(ui.button("Compare keeping it with cashing in", () => { el.open = true; ui.reveal?.(el, { block: "start" }); })));
    }
    card.append(ui.h("div", { style: { marginTop: "10px" } }, el));
    root.append(card);
  }
  savedId = null;
  // the way on, as the questions the pages answer, each naming its page (p10-11)
  root.append(links(ctx, MORE));
}
