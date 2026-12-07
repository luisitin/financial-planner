// modules/property/purchase/view.js -- DOM only. A big purchase three ways: save up by the date you want it,
// finance it now, or pay cash now; each against the money left each month, and the goals that would give way;
// the purchase in "The figures" (five boxes, the rest under "More details (optional)"). An empty payment-plan rate box shows
// our guess in gray (smart guesses C9, K3): counted in the answer while it stays empty, never saved; opening writes nothing.
import { compute, DEFAULTS } from "./compute.js";
import { previewText } from "../../goals/house/compute.js";
import { monthOf } from "../../overview/next-best-action/compute.js";
import { TIERS } from "../../balance/liquidity/compute.js";
import { parts, links } from "../../../core/ui/more.js";

let pending = null;   // the confirmation shown on the next render
let worked = false;
const WORKED = Symbol("worked");   // "Compare" was tapped: the green line says the new answer, and "The figures" stays open (R7, R17)

const STYLE = `
.pu-root .pu-list { list-style: none; margin: 0; padding: 0; }
.pu-root .pu-list li { padding: 11px 0; border-bottom: 1px solid var(--line); }
.pu-root .pu-list li:last-child { border-bottom: 0; }
.pu-root .pu-head { display: flex; justify-content: space-between; gap: 12px; font-weight: 650; }
.pu-root .pu-head span:last-child { white-space: nowrap; }
.pu-root .pu-d { color: var(--text-2); font-size: var(--fs-sm); }
.pu-root .pu-warn { color: var(--warn); font-size: var(--fs-sm); }
.pu-root .pu-ok { color: var(--ok); font-size: var(--fs-sm); }
.pu-root .pu-miss { margin-bottom: 0; }
.pu-root .pu-way { display: flex; align-items: center; min-height: 44px; font-weight: 600; }
`;

/**
 * What the plan still lacks before the page can say whether a purchase fits (p3-purchase-empty-wrong): the money left each
 * month needs income and spending (next-best-action's own `needs`), paying cash needs an account of cash you can use now
 * (checking, savings, cash: Cash on hand's own first tier; a home, a card or a retirement account is no cash to pay with,
 * e3-P4). Pure: { spare, cash, words, href, link } -- `spare` / `cash` say whether that answer is known; `words` names what
 * is missing ("your income, spending and accounts"; "bank accounts" when the plan holds other accounts), `href` the page
 * that fills the first of it, `link` its words; null when nothing is missing.
 */
export function missingFor(plan, today) {
  let needs = [];
  try { needs = monthOf(plan, today).needs ?? []; } catch { needs = []; }
  const accounts = plan.accounts ?? [];
  const owned = accounts.some((a) => TIERS.now.types.includes(a.type));
  const names = [...needs.map((n) => (n.key === "income" ? "income" : "spending")), ...(owned ? [] : [accounts.length ? "bank accounts" : "accounts"])];
  const words = !names.length ? null : `your ${names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`}`;
  const href = needs.length ? `#/${needs[0].go.join("/")}` : owned ? null : accounts.length ? "#/balance/net-worth?add=checking" : "#/balance/net-worth";
  const link = names.length === 1 && !/accounts$/.test(names[0]) ? "Add it \u203a" : "Add them \u203a";
  return { spare: !needs.length, cash: owned, words, href, link };
}

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const today = fmt.today();
  // our guess for the empty rate box (ctx.guess: the guesses module's card rate), passed to compute as a preview; a saved
  // figure is the person's and is never asked about
  const s = plan.whatIfs?.purchase ?? {};
  const blank = (k) => s[k] === null || s[k] === undefined || s[k] === "";
  const ask = (key, opts) => { if (typeof ctx.guess !== "function") return null; try { const e = ctx.guess(key, opts); return e && typeof e.value === "number" && Number.isFinite(e.value) ? e : null; } catch { return null; } };
  const g = { apr: blank("apr") ? ask("debt.credit.rate") : null };
  const d = compute(plan, { today, previews: { apr: g.apr?.value ?? null } });
  // an answer the plan cannot give yet is not drawn as a fact: no "$0 left over", no green "Fits" (p3-purchase-empty-wrong)
  const miss = missingFor(plan, today);
  const shown = new Set(d.previewed ?? []);
  const root = ui.h("div", { class: "pu-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  const name = d.inputs.name || "the purchase";
  if (pending === WORKED) pending = `Saved. ${name[0].toUpperCase()}${name.slice(1)}: ${money(d.total)}, or ${money(d.finance.payment)} a month on the payment plan.`;
  if (pending) { const n = ui.notice("ok", pending); root.append(n); setTimeout(() => n.remove(), 4000); pending = null; }
  const keepOpen = worked; worked = false;
  const monthYear = (iso) => new Date(`${iso.slice(0, 7)}-15T12:00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  if (!s.price) root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "A big purchase"),
    ui.h("p", { class: "lede" }, "Save up, pay over time or pay now: here is what each costs and does to your other goals."),
    ui.h("p", { class: "muted small" }, "Until you say what you want to buy, it shows a $3,000 example.")));

  // The figures: the five boxes most purchases need, then "More details (optional)". The rate box with our guess is empty
  // with the gray figure; a box with no guess is empty and its help says what an empty box counts (no example sits in a box)
  const ours = (k, own) => [`Our guess: ${g[k].why}${/[.!?]$/.test(g[k].why) ? "" : "."}`, own].filter(Boolean).join(" ");
  const fields = [
    { key: "name", label: "What it is", type: "text", placeholder: "e.g. a sofa, a laptop, a ring" },
    // needed: an empty box made Compare do nothing at all (x-2)
    { key: "price", label: "Price", type: "money", min: 1, required: true },
    { key: "when", label: "When you want it", type: "date" },
    { key: "saved", label: "Already set aside for it", type: "money", min: 0 },
    { key: "apr", label: "The payment plan's rate", type: "percent", min: 0, max: 40, placeholder: shown.has("apr") ? previewText(g.apr.value, "percent") : "",
      // a card's rate is not a store's offer: many start with months at no interest (critic e9 P4), which the folded box takes
      help: shown.has("apr") ? ours("apr", "Many store plans charge no interest at first.") : `Left empty, we count ${Math.round(DEFAULTS.apr * 100)}% a year.` },
    { key: "termMonths", label: "Payment plan length (months)", type: "number", min: 1, max: 120, step: "1", help: `Left empty, we count ${DEFAULTS.termMonths} months.`, more: true },
    { key: "salesTax", label: "Sales tax", type: "percent", min: 0, max: 15, placeholder: "", help: "Leave it empty if there is none.", more: true },
    { key: "promoMonths", label: "Months at 0%, if offered", type: "number", min: 0, max: 60, step: "1", help: "Leave it empty if there is none.", more: true },
  ];
  // the boxes show what was saved, else nothing: the rate box with our guess opens empty (gray)
  const values = { name: s.name ?? "", price: s.price ?? "", when: s.when ?? "", ...Object.fromEntries(["saved", "apr", "termMonths", "salesTax", "promoMonths"].map((k) => [k, blank(k) ? null : Number(s[k])])) };
  const form = ui.form(fields, values, (v) => {
    if (!(v.price > 0)) return;
    pending = WORKED; worked = true;
    // an empty box saves nothing (null): the page counts its gray figure or its stated default, and never writes ours
    store.update((p) => { p.whatIfs = p.whatIfs ?? {}; p.whatIfs.purchase = { name: String(v.name ?? "").trim(), price: v.price, salesTax: v.salesTax ?? null, when: v.when || "", saved: v.saved ?? null, apr: v.apr ?? null, termMonths: v.termMonths ?? null, promoMonths: v.promoMonths ?? null }; });
  }, { submitLabel: "Compare" });
  // asks first (open until the page has a purchase of the person's own, and drawn right under the first card, so the boxes and
  // the one filled button are on the first screen), then folds under the answer (docs/OPTIONAL.md R8)
  const figures = ui.h("div", {}, parts(ctx, { id: "figures", kind: "figures", says: s.price ? money(d.total) : "", guess: shown.size, open: !s.price || keepOpen, holds: fields.map((x) => x.key), body: form }));
  if (!s.price) root.append(figures);

  const priceTile = ui.stat(d.inputs.name || "Price", money(d.total), d.saved ? `${money(d.saved)} already set aside` : d.inputs.salesTax ? "with sales tax" : "nothing set aside yet");
  // (with the money left each month not known, the price has no tile beside it: it heads the card of the ways, not a card alone; e3-P13)
  if (miss.spare) root.append(ui.card(null, ui.row(priceTile,
    ui.stat("Left over each month", money(Math.max(0, d.spare)), d.spare < 0 ? `already ${money(-d.spare)} short` : "after spending and saving"),
  )));

  const effect = (e, amount) => {
    if (!e || !miss.spare) return null;
    // no goal to take from and the month short: it does not fit, and the line never says so in green
    if (!e.list.length && e.uncovered > 0.5) return ui.h("div", { class: "pu-warn" }, `Needs ${money(e.uncovered)} a month more than you have left.`);
    if (!e.list.length) return ui.h("div", { class: "pu-ok" }, `Fits in the money left each month: ${money(Math.max(0, d.spare - amount))} still spare.`);
    return ui.h("div", { class: "pu-warn" }, `Needs ${money(e.list.reduce((t, g) => t + g.from, 0))} a month from your goals: ${e.list.map((g) => `${g.name} ${g.paused ? "paused" : g.monthsLater > 0 ? `${g.monthsLater} month${g.monthsLater === 1 ? "" : "s"} later` : "slower"}`).join(", ")}${e.uncovered > 0.5 ? `, and ${money(e.uncovered)} a month more than you have` : ""}.`);
  };
  const ways = [];
  if (d.save) ways.push(ui.h("li", {}, ui.h("div", { class: "pu-head" }, ui.h("span", {}, `Save up by ${monthYear(d.inputs.when)}`), ui.h("span", {}, `${money(d.save.monthly)} a month`)),
    ui.h("div", { class: "pu-d" }, `${d.save.months} month${d.save.months === 1 ? "" : "s"} of saving; the savings earn about ${money(d.save.earned)} on the way. No interest to pay.`), effect(d.effect.save, d.save.monthly)));
  else ways.push(ui.h("li", {}, ui.h("div", { class: "pu-head" }, ui.h("span", {}, "Save up"), ui.h("span", {}, "pick a date")), ui.h("div", { class: "pu-d" }, "Choose when you want it, below, to see the monthly saving.")));
  const f = d.finance;
  const rateText = `${(d.inputs.apr * 100).toFixed(1).replace(/\.0$/, "")}%${shown.has("apr") ? " (our guess)" : ""}`;
  ways.push(ui.h("li", {}, ui.h("div", { class: "pu-head" }, ui.h("span", {}, "Finance it now"), ui.h("span", {}, `${money(f.payment)} a month`)),
    // the rate is our guess while its box is empty: said here, beside the answer, never folded away (docs/OPTIONAL.md R9 #5)
    ui.h("div", { class: "pu-d" }, `${f.months} months${f.promo ? `, ${f.promo === f.months ? "all at 0%" : `0% for the first ${f.promo}, then ${rateText}`}` : ` at ${rateText}`}: ${f.interest > 0.5 ? `${money(f.interest)} of interest, so it costs ${money(d.total + f.interest)}` : "no interest if every payment is on time"}.`),
    f.promo && f.promo < f.months ? ui.h("div", { class: "pu-warn" }, "Many 0% offers charge all the interest from day one if anything is left when the free months end: read the terms.") : null,
    effect(d.effect.finance, f.payment)));
  ways.push(ui.h("li", {}, ui.h("div", { class: "pu-head" }, ui.h("span", {}, "Pay cash now"), ui.h("span", {}, money(d.total - d.saved))),
    miss.cash ? ui.h("div", { class: d.cash.fits && (!d.cash.target || d.cash.after >= d.cash.target) ? "pu-d" : "pu-warn" }, !d.cash.fits ? "There is not this much usable cash: the rest is set aside for goals or is your emergency fund." : d.cash.target && d.cash.after < d.cash.target ? `Leaves ${money(d.cash.after)} of usable cash, under your emergency fund target of ${money(d.cash.target)}.` : `Leaves ${money(d.cash.after)} of usable cash.`) : null));
  // while no price is typed the ways are the example's, and the card's title says so in sight (docs/OPTIONAL.md R9)
  root.append(ui.card(s.price ? "Three ways to buy it" : "Three ways to buy the example", miss.spare ? null : priceTile, ui.h("ul", { class: "pu-list" }, ways),
    // what is missing, once, and its one first step as a 44 px row of its own (e3-P5: it was a 16 px link in the sentence)
    miss.words ? ui.h("p", { class: "muted small pu-miss" }, `Add ${miss.words} to see whether it fits.`) : null,
    miss.words ? ui.h("a", { class: "pu-way", href: miss.href }, miss.link) : null,
    miss.spare ? ui.h("p", { class: "muted small" }, "Goals give way least important first, then the one due latest.") : null));

  if (s.price) root.append(figures);
  root.append(ui.h("div", {}, links(ctx, [
    { href: "#/goals/goals", ask: "Which goals would wait?", says: "Goals" },
    { href: "#/goals/prioritizer", ask: "Which goal comes first?", says: "Goal prioritizer" },
  ])));
}
