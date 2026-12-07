// modules/insurance/cash-value/view.js -- DOM only. Each permanent policy on file as an investment, its card opening on
// the answer in words (usability review 2026-11-26, p10-01, p10-04): what it has earned, what cashing in leaves after
// tax, and keep or cash in; the figures from the statement and the illustration, and how the answer is worked out, in
// two shut parts under it.
import { compute } from "./compute.js";
import { part, links } from "../../../core/ui/more.js";

let pending = null;   // the confirmation shown on the next render
let savedId = null;   // the policy whose figures were just saved: its part is drawn open once, saying so (S11)

const STYLE = `
.cv-root .cv-d { color: var(--text-2); }
.cv-root .card > p, .cv-root .card > form, .cv-root .card > .notice { margin-top: 12px; }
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

const LOSS = -0.0005;   // below this the return so far is a loss (rate() writes it "(a loss)")
const yearsWord = (n) => `${n} ${n === 1 ? "year" : "years"}`;
/** The figures still missing for the comparison, in plain words (the years paid are asked on their own). */
const stillOf = (x) => { const words = MISSING_WORDS(x.laterYears); return (x.missingKeys ?? []).filter((k) => k !== "yearsPaid").map((k) => words[k]); };

/**
 * headlineOf(x, money, pct) -> the policy card's headline in words (p10-04): the verdict when there is one, else what it
 * has earned, else what cashing in would pay ("before any tax" while the premiums paid are unknown: then compute's
 * netCash is the surrender value before tax). x is one of compute()'s items; money and pct format a figure; several:
 * more than one policy on the page (the verdict then starts with the policy's name).
 */
export function headlineOf(x, money, pct, several = false) {
  // with several policies the verdict says whose it is ("Ana's whole life: keeping it looks better, ...")
  if (x.verdict && several) { const v = headlineOf(x, money, pct); return `${x.name}: ${v[0].toLowerCase()}${v.slice(1)}`; }
  if (x.verdict) return x.verdict === "keep" ? `Keeping it looks better, by about ${money(x.cashValueLater - x.altValue)} in ${x.laterYears} years`
    : x.verdict === "cash-in" ? `Cashing in and buying term looks better, by about ${money(x.altValue - x.cashValueLater)} in ${x.laterYears} years` : "The two come out about even";
  if (x.pastReturn !== null) return x.pastReturn >= LOSS ? `${x.name} has earned about ${pct(x.pastReturn)} a year` : `${x.name}: cashing in would pay less than the premiums paid`;
  if (!(x.surrender > 0)) return `${x.name}: no cash value on file yet`;
  return x.gain === null ? `${x.name}: cashing in today would pay about ${money(x.surrender)}, before any tax` : `${x.name}: about ${money(x.netCash)} if you cashed it in today, after tax`;
}

/** ledeOf(x, money, pct) -> the sentence or two under the headline: the figures behind it, and the next step in words. */
export function ledeOf(x, money, pct) {
  const cash = `${money(x.netCash)}${x.gain === null ? ", before any tax" : ""}`;
  if (x.verdict) {
    if (x.pastReturn === null) return `Cashing it in today would give you ${cash}.`;
    const earned = x.pastReturn < LOSS ? `It has made a loss of about ${pct(-x.pastReturn)} a year so far` : `It has earned about ${pct(x.pastReturn)} a year so far`;
    return `${earned}; cashing in today would give you ${cash}.`;
  }
  if (x.pastReturn !== null) {
    const n = stillOf(x).length;
    const paid = x.basis !== null ? `, for ${money(x.basis)} paid over ${yearsWord(x.yearsPaid)}` : "";
    const first = `Cashing it in today would give you ${money(x.netCash)}${x.tax > 0 ? ` after about ${money(x.tax)} of tax` : ""}${paid}.`;
    return n ? `${first} To compare it with cashing in, add ${n === 1 ? "one figure" : `${n} figures`} from the insurer.` : first;
  }
  if (x.yearsPaid === null) return "Tell us how many years you have paid premiums, and this shows what the policy has earned a year on them.";
  return "To see what it has earned, it needs what it costs (on Policies) and its cash value.";
}

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const pct = (x) => `${(Math.round(x * 1000) / 10).toFixed(1)}%`;
  const rate = (x) => (x < LOSS ? `−${pct(-x)} (a loss)` : pct(x));
  const d = compute(plan);
  const root = ui.h("div", { class: "cv-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  if (pending) { const n = ui.notice("ok", pending); root.append(n); setTimeout(() => n.remove(), 4000); pending = null; }

  if (!d.count) {
    // one question, one sentence, one button (p10-04); "Add the policy" opens Policies' add form on whole life
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "Is your whole-life policy worth keeping?"),
      ui.h("p", { class: "lede" }, "Add it on Policies with the cash value from its latest statement, and this page shows what it has earned and whether to keep it."),
      ui.row(ui.h("a", { class: "btn", href: "#/insurance/policies?add=whole" }, "Add the policy"))));
    // (whether term or permanent suits you better is Term vs permanent's row of "More on this", p10-11)
    root.append(links(ctx, MORE));
    return;
  }

  let filledUsed = false;   // one filled button on the first view (p10-15): the first policy that needs a step; later ones outlined
  const several = d.items.length > 1;
  d.items.forEach((x, i) => {
    const p0 = plan.insurance.policies.find((y) => y.id === x.id) ?? {};
    const askYears = x.yearsPaid === null;
    // the card opens on the answer in words, no tiles (p10-01, p10-04): the first policy's card is the page's hero
    const card = ui.h("section", { class: i === 0 ? "card accent hero" : "card" },
      ui.h(i === 0 ? "h1" : "h2", {}, headlineOf(x, money, pct, several)),
      ui.h("p", { class: i === 0 ? "lede" : "cv-d" }, ledeOf(x, money, pct)));
    // never folded (S5): before cashing in, the warning stays in sight under the verdict
    if (x.verdict && x.verdict !== "keep") card.append(ui.notice("warn", "Never cancel a policy before the new policy is in force: a medical exam can change the term price, or rule it out. A \"1035 exchange\" can move the cash value into another policy or an annuity without tax."));
    if (askYears) {
      // no "?" tile (p10-09): while the years paid are missing, the page asks for that one figure in one box
      const f = ui.form([{ key: "yearsPaid", label: "How many years have you paid premiums?", type: "number", min: 0, step: "1", required: true }], { yearsPaid: "" }, (v) => {
        if (v.yearsPaid === null || v.yearsPaid === undefined || v.yearsPaid === "") return false;
        pending = `${x.name}: ${v.yearsPaid} year${Number(v.yearsPaid) === 1 ? "" : "s"} of premiums saved.`;
        store.update((p) => { const t = p.insurance.policies.find((y) => y.id === x.id); if (t) t.yearsPaid = v.yearsPaid; });
      }, { submitLabel: "See what it has earned" });
      if (filledUsed) f.querySelector?.("button[type=submit]")?.classList?.add("secondary");
      filledUsed = true;
      card.append(f);
    }

    // the comparison's boxes, shut, drawn by core/ui/more.js (p10-09: the hand-written fold opened itself with eight boxes)
    const fields = FIELDS(x.laterYears, !askYears);
    const entered = fields.filter((f) => f.key !== "laterYears" && p0[f.key] !== null && p0[f.key] !== undefined && p0[f.key] !== "").length;
    const el = part(ctx, { id: `figures-${x.id}`, kind: "figures", card: false, set: entered, missing: entered === 0, open: savedId === x.id, holds: fields.map((f) => f.key),
      body: () => ui.form(fields, { yearsPaid: p0.yearsPaid ?? "", surrenderValue: p0.surrenderValue ?? "", basis: p0.basis ?? "", laterYears: x.laterYears, cashValueLater: p0.cashValueLater ?? "", termQuote: p0.termQuote ?? "" }, (v) => {
        pending = `${x.name} saved.`; savedId = x.id;
        store.update((p) => { const t = p.insurance.policies.find((y) => y.id === x.id); if (t) for (const f of fields) t[f.key] = v[f.key] ?? null; });
      }, { submitLabel: "Save" }) });
    // the step that opens the figures (opening writes nothing): "Compare keeping it with cashing in" while the comparison
    // waits (the years paid asked first), "Change the figures" once there is a verdict; filled on the first that needs one
    const step = x.verdict ? "Change the figures" : askYears ? null : "Compare keeping it with cashing in";
    if (step) {
      card.append(ui.row(ui.button(step, () => { el.open = true; ui.reveal?.(el, { block: "start" }); }, filledUsed ? { class: "secondary" } : undefined)));
      filledUsed = true;
    }
    // how the answer is worked out, word for word as the card said it before (p10-04): one item part per policy
    const how = [];
    if (x.keepReturn !== null) how.push(ui.h("p", { class: "cv-d" }, `If you keep paying ${money(x.premiumYearly)} a year, the illustration's ${money(x.cashValueLater)} in ${x.laterYears} years is a return of ${rate(x.keepReturn)} a year on what you leave in (the ${money(x.surrender)} you could take out today) and the premiums still to come. The death benefit of ${money(x.benefit)} stays in force meanwhile.`));
    if (x.verdict) {
      const alt = x.termQuote > 0 ? `cash in (${money(x.netCash)} after tax), buy term for ${money(x.termQuote)} a year and invest the other ${money(Math.max(0, x.premiumYearly - x.termQuote))} a year` : `cash in (${money(x.netCash)} after tax) and invest it with the ${money(x.premiumYearly)} a year`;
      how.push(ui.h("p", { class: "cv-d" }, `The other way, ${alt}, comes to about ${money(x.altValue)} in ${x.laterYears} years at ${pct(d.returnRate)} a year, against ${money(x.cashValueLater)} of cash value. ${x.breakeven !== null ? `Keeping wins when investments would earn less than ${rate(x.breakeven)} a year.` : ""}`));
    }
    const hw = how.length ? part(ctx, { id: `how-${x.id}`, kind: "item", card: false, title: several ? `${x.name}: how it is worked out` : "How this is worked out", body: how }) : null;
    card.append(ui.h("div", { style: { marginTop: "10px" } }, el, hw));
    root.append(card);
  });
  savedId = null;
  // the way on, as the questions the pages answer, each naming its page (p10-11)
  root.append(links(ctx, MORE));
}
