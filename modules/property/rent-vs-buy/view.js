// modules/property/rent-vs-buy/view.js -- DOM only. Who comes out ahead after the years you choose, the
// year buying pulls ahead, the rent at which they are even, both households' money year by year as a
// chart, the first year's monthly costs side by side, and every figure in one form ("The figures": five boxes, the rest
// under "More details (optional)"). An empty price, rent, rate, property tax or insurance box shows our guess in gray (smart
// guesses C9, K3): counted in the answer while it stays empty, never saved; opening the page writes nothing. Inside "The
// figures", "Share these figures" builds a link that carries only the home's and the rent's own figures
// (core/share-link.js); opened on any phone it fills this page for that visit, and only "Keep these" (asked first, with
// Undo) puts them in the plan.
import { compute, simulate, DEFAULTS, PREVIEWED, PREVIEW_KEYS } from "./compute.js";
import { guessedWords, previewText, placeOf } from "../../goals/house/compute.js";
import { lineChart } from "../../retirement/charts.js";
import { parts, links } from "../../../core/ui/more.js";
import { roundShown } from "../../retirement/projection/compute.js";
import { defineShare, visitOf, sharedTop, shareBlock, visitGo, NO_LINK } from "../../../core/share-link.js";

let pending = null;   // the confirmation shown on the next render
let compared = false; // "Compare" was tapped while a shared link shows: "The figures" stays open for the next try (R17)

/**
 * What a link may carry from this page (core/share-link.js): the home, the rent, the loan and the growth figures, never
 * the household's own tax choices (itemize and marginalRate stay on the phone they were typed on: `stays`, so the banner
 * says they are the visitor's own: critic F2). Ranges are the form's. Each figure's plain name is said after a share and
 * before Keep.
 */
export const SHARE_SPEC = defineShare({ page: "property/rent-vs-buy", path: ["whatIfs", "rentVsBuy"], stays: ["itemize", "marginalRate"], fields: [
  { key: "price", as: "price", unit: "money", min: 0, max: 1e8, name: "the price" },
  { key: "rentMonthly", as: "rent", unit: "money", min: 0, max: 1e6, name: "the rent" },
  { key: "downShare", as: "down", unit: "percent", min: 0, max: 1, name: "the down payment" },
  { key: "rate", as: "rate", unit: "percent", min: 0, max: 1, name: "the mortgage rate" },
  { key: "years", as: "stay", unit: "whole", min: 1, max: 40, name: "the years you would stay" },
  { key: "termYears", as: "term", unit: "whole", min: 5, max: 40, name: "the mortgage length" },
  { key: "taxRate", as: "tax", unit: "percent", min: 0, max: 1, name: "the property tax" },
  { key: "insuranceRate", as: "insurance", unit: "percent", min: 0, max: 1, name: "the home insurance" },
  { key: "maintenanceRate", as: "upkeep", unit: "percent", min: 0, max: 1, name: "the upkeep" },
  { key: "hoaMonthly", as: "hoa", unit: "money", min: 0, max: 1e6, name: "the HOA fee" },
  { key: "buyCosts", as: "buying", unit: "percent", min: 0, max: 1, name: "the costs to buy" },
  { key: "sellCosts", as: "selling", unit: "percent", min: 0, max: 1, name: "the costs to sell" },
  { key: "appreciation", as: "growth", unit: "percent", min: 0, max: 1, name: "the home value growth" },
  { key: "rentGrowth", as: "rentup", unit: "percent", min: 0, max: 1, name: "the rent growth" },
  { key: "rentersInsurance", as: "renters", unit: "money", min: 0, max: 1e6, name: "the renters insurance" },
  { key: "investReturn", as: "invest", unit: "percent", min: 0, max: 1, name: "the return on invested money" },
] });
const SHARED_KEYS = new Set(SHARE_SPEC.fields.map((f) => f.key));
/**
 * The green lines of a shared link (R7: each names the answer), one per case:
 *   kept   "Kept. After 10 years, buying comes out ahead by $41,230." / "... renting comes out ahead by $12,300."
 *   worked "Compared for this visit: after 10 years, buying comes out ahead by $41,230." (core/share-link.js adds
 *          "Nothing in your plan has changed.")
 */
export function shareWords(d, money) {
  const e = d.atEnd, who = e.winner === "buy" ? "buying" : "renting";
  const what = `after ${e.year} year${e.year === 1 ? "" : "s"}, ${who} comes out ahead by ${money(Math.abs(e.ahead))}.`;
  return { kept: `Kept. ${what[0].toUpperCase()}${what.slice(1)}`, worked: `Compared for this visit: ${what}` };
}

const STYLE = `
.rb-root .rb-list { list-style: none; margin: 0; padding: 0; }
.rb-root .rb-list li { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--line); font-size: var(--fs-sm); }
.rb-root .rb-list li:last-child { border-bottom: 0; }
.rb-root .rb-list b { white-space: nowrap; }
.rb-root .rb-key { display: flex; gap: 14px; flex-wrap: wrap; font-size: var(--fs-xs); color: var(--muted); margin: 6px 0; }
.rb-root .rb-key i { display: inline-block; width: 18px; height: 0; border-top: 3px solid; vertical-align: middle; margin-right: 6px; }
.rb-root .rb-verdict { font-weight: 650; margin: 8px 0; }
`;

export function render(page, ctx) {
  const { ui, fmt, store } = ctx;
  // a shared link in the address (core/share-link.js): the page is drawn from the link's figures for this visit only;
  // the plan itself is untouched (sv.plan is a copy with them in whatIfs.rentVsBuy)
  const sv = visitOf(ctx, SHARE_SPEC);
  const plan = sv.plan;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n / 10) * 10, cur);
  // our guesses for the empty boxes (ctx.guess), passed to compute as previews; a saved figure is the person's
  const s = plan.whatIfs?.rentVsBuy ?? {};
  const blank = (k) => s[k] === null || s[k] === undefined || s[k] === "" || !Number.isFinite(Number(s[k]));
  const ask = (key, opts) => { if (typeof ctx.guess !== "function") return null; try { const e = ctx.guess(key, opts); return e && typeof e.value === "number" && Number.isFinite(e.value) ? e : null; } catch { return null; } };
  const g = {};
  for (const k of PREVIEWED) if (k !== "insuranceRate" && blank(k)) g[k] = ask(PREVIEW_KEYS[k]);
  if (blank("insuranceRate")) g.insuranceRate = ask(PREVIEW_KEYS.insuranceRate, { args: { price: blank("price") ? g.price?.value ?? null : Number(s.price) } });
  const d = compute(plan, { previews: Object.fromEntries(PREVIEWED.map((k) => [k, g[k]?.value ?? null])) });
  const x = d.inputs;
  const shown = new Set(d.previewed ?? []);
  const where = placeOf(plan);
  const root = ui.h("div", { class: "rb-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  const keepOpen = !!pending || compared;   // after "Compare" the figures stay open for the next try (R17)
  compared = false;
  if (pending) { const n = ui.notice("ok", pending); root.append(n); setTimeout(() => n.remove(), 4000); pending = null; }
  root.append(...sharedTop(ctx, SHARE_SPEC, sv, shareWords(d, money)));
  const saved = !!plan.whatIfs?.rentVsBuy;
  // nothing saved and our typical home counted: the whole answer is an example until the person puts in theirs, and the page
  // says so first (critic e9 P1: an empty plan read "Renting ahead by $101,610" as if it were about them)
  const example = !saved && shown.has("price");
  // a rent from a shared link is the sender's: "this rent", never "your rent" (a rent the link leaves out is this phone's own)
  const theirRent = !(sv.live && sv.read.figures.rentMonthly != null) && (!shown.has("rentMonthly") || g.rentMonthly?.basis === "yours");
  const down = Math.round(x.downShare * 100);
  // the home in one sentence (usability review 2026-12, p3-rvb-hero): what is being weighed; how the renter invests is said
  // under the two figures, not here
  const home = example ? `A typical ${where === "the U.S." ? "U.S." : where} home of ${money(x.price)} with ${down}% down, against renting a similar one for ${money(x.rentMonthly)} a month.`
    : `A ${money(x.price)} home with ${down}% down, against ${money(x.rentMonthly)} rent a month.`;
  const e = d.atEnd;
  // figures years out are rounded by the projection's rule (p3-proj-precision): "$104,290" read as a promise; the lead is the
  // difference of the two rounded parts, so the three figures shown add up (e3-P7: $292,000 less $187,000 read "$104,000"),
  // and who leads is the sign of that same difference, so the headline never disagrees with the two figures under it
  const buyerShown = roundShown(e.buyerWealth), renterShown = roundShown(e.renterWealth);
  const lead = Math.abs(buyerShown - renterShown);
  const yearsWords = `${e.year} year${e.year === 1 ? "" : "s"}`;
  const who = buyerShown > renterShown ? "buying" : "renting";
  const answer = Math.round(lead / 10) === 0 ? `renting and buying come out about even after ${yearsWords}` : `${who} comes out ahead by about ${money(lead)} after ${yearsWords}`;
  // nothing saved: the whole answer is an example until the person puts in theirs, and the headline says so first (critic e9 P1:
  // an empty plan read "Renting ahead by $101,610" as if it were about them; the muted line below says "example figures" too)
  const headline = saved ? `${answer[0].toUpperCase()}${answer.slice(1)}` : `In this example, ${answer}`;

  // The figures: the five boxes most people change, then "More details (optional)". A box with our guess is empty with the
  // gray figure; a folded box with no guess is empty and its help says what an empty box counts (no example sits in a box)
  const ours = (k, own) => (shown.has(k) ? [`Our guess: ${g[k].why}${/[.!?]$/.test(g[k].why) ? "" : "."}`, own].filter(Boolean).join(" ") : own);
  const gray = (k, type) => (shown.has(k) ? previewText(g[k].value, type) : type === "percent" ? "" : undefined);
  const pctField = (key, label, help, more) => ({ key, label, type: "percent", min: 0, max: 100, help, placeholder: gray(key, "percent"), more: more || undefined });
  const pct1 = (r) => `${Number((r * 100).toFixed(2))}%`;
  const empty = (k, words) => (shown.has(k) ? "" : `Left empty, we count ${words}.`);
  const fields = [
    { key: "price", label: "Home price", type: "money", min: 0, help: ours("price"), placeholder: gray("price", "money") },
    { key: "rentMonthly", label: "Rent for a similar home, a month", type: "money", min: 0, help: ours("rentMonthly"), placeholder: gray("rentMonthly", "money") },
    // a figure in a box nobody typed says where it comes from (critic e9 P2): black is what Compare saves, gray is our guess
    pctField("downShare", "Down payment", blank("downShare") ? `We start at ${Math.round(DEFAULTS.downShare * 100)}%, which avoids mortgage insurance.` : "20% avoids mortgage insurance."),
    pctField("rate", "Mortgage rate a year", ours("rate")),
    { key: "years", label: "Years you would stay", type: "number", min: 1, max: 40, step: "1", help: blank("years") ? `We start at ${DEFAULTS.years} years.` : undefined },
    { key: "termYears", label: "Mortgage length (years)", type: "number", min: 5, max: 40, step: "1", help: `Left empty, we count ${DEFAULTS.termYears} years.`, more: true },
    pctField("taxRate", "Property tax a year, share of value", ours("taxRate", empty("taxRate", `${pct1(DEFAULTS.taxRate)} of the value; your county lists it`)), true),
    pctField("insuranceRate", "Home insurance a year, share of value", ours("insuranceRate", empty("insuranceRate", `${pct1(DEFAULTS.insuranceRate)} of the value`)), true),
    pctField("maintenanceRate", "Upkeep a year, share of value", `Left empty, we count ${pct1(DEFAULTS.maintenanceRate)} of the value, the usual rule.`, true),
    { key: "hoaMonthly", label: "HOA a month", type: "money", min: 0, help: "Leave it empty if there is none.", more: true },
    pctField("buyCosts", "Closing costs to buy, share of price", `Left empty, we count ${pct1(DEFAULTS.buyCosts)} of the price.`, true),
    pctField("sellCosts", "Costs to sell, share of value", `Left empty, we count ${pct1(DEFAULTS.sellCosts)}: agent and fees.`, true),
    pctField("appreciation", "Home value growth a year", `Left empty, we count ${pct1(DEFAULTS.appreciation)} a year.`, true),
    pctField("rentGrowth", "Rent growth a year", `Left empty, we count ${pct1(DEFAULTS.rentGrowth)} a year.`, true),
    { key: "rentersInsurance", label: "Renters insurance a year", type: "money", min: 0, help: `Left empty, we count ${money(DEFAULTS.rentersInsurance)} a year.`, more: true },
    pctField("investReturn", "Return on invested money a year", "Left empty, we use your plan's own mix, less tax along the way.", true),
    { key: "itemize", label: "We itemize deductions (mortgage interest lowers our tax)", type: "checkbox", help: "Most households take the standard deduction instead.", more: true },
    pctField("marginalRate", "Our top tax rate", `For the itemized saving. Left empty, we count ${pct1(DEFAULTS.marginalRate)}.`, true),
  ];
  // the five boxes show the figures the page works with (an empty one with our guess stays empty, gray); a folded box shows
  // what was saved, else nothing (its help says what an empty box counts)
  const SHOWN_FIRST = ["price", "rentMonthly", "downShare", "rate", "years"];
  // while a shared link shows, the boxes are the link's: the household's own tax choices are not drawn (a link never
  // carries them, and this visit writes nothing)
  const boxes = sv.live ? fields.filter((f) => SHARED_KEYS.has(f.key)) : fields;
  const values = Object.fromEntries(boxes.map((f) => [f.key, f.type === "checkbox" ? !!s[f.key]
    : shown.has(f.key) ? null
    : SHOWN_FIRST.includes(f.key) ? x[f.key]
    : blank(f.key) ? null : Number(s[f.key])]));
  const form = ui.form(boxes, values, (v) => {
    // a shared link: compared for this visit (the figures go into the address), never saved
    if (sv.live) { compared = true; const r = visitGo(ctx, SHARE_SPEC, v); if (r !== true) { compared = false; return ui.fieldError(form.querySelector?.(`[name="${r || "price"}"]`), r ? NO_LINK : "Type a figure first."); } return; }
    pending = "Saved.";
    store.update((p) => { p.whatIfs = p.whatIfs ?? {}; p.whatIfs.rentVsBuy = Object.fromEntries(fields.map((f) => [f.key, f.type === "checkbox" ? !!v[f.key] : v[f.key] ?? null])); });
  }, { submitLabel: "Compare" });
  // asks first (open until the page has an answer of the person's own; a link's figures are not, so the part is open while
  // one shows and the visitor sees where to change them: critic P5), then folds under the answer (docs/OPTIONAL.md R8)
  // under the form, "Share these figures" (only when a figure is typed): a link with this page's own figures and nothing else
  const figures = ui.h("div", {}, parts(ctx, { id: "figures", kind: "figures", says: `${money(x.price)}, ${money(x.rentMonthly)} rent`, guess: shown.size, open: !saved || keepOpen || sv.live, holds: boxes.map((f) => f.key), body: [form, ...shareBlock(ctx, SHARE_SPEC, s)] }));
  // while nothing is saved (or a link shows) the boxes and the one filled button sit right under the answer, on the first
  // screen (docs/OPTIONAL.md R8: a what-if page asks first); once saved they fold where they were, under the details
  const asksFirst = !saved || sv.live;

  // the first card is the answer (usability review 2026-12, p3-rvb-hero): who comes out ahead and by how much, then the home
  root.append(ui.h("section", { class: saved ? "card" : "card accent hero" },
    ui.h("h1", {}, headline),
    ui.h("p", { class: saved ? "" : "lede" }, home),
    saved ? null : ui.h("p", { class: "muted small" }, shown.size ? "Put in yours below: an empty box counts the gray figure." : "These are example figures: change them below to the home and the rent you are weighing."),
    // which figures are our guesses: said beside the answer, never folded away (docs/OPTIONAL.md R9 #5); while nothing is saved
    // the sentence above says the gray figures count, so the line waits for the save
    shown.size && saved ? ui.h("p", { class: "muted small" }, guessedWords([...shown])) : null));
  if (asksFirst) root.append(figures);

  // the two figures the lead is the difference of; the year buying pulls ahead said once, as a line (a tile "not in 40 years"
  // beside them read as a third answer: usability review 2026-11-26, then p3-rvb-hero)
  root.append(ui.card(`After ${yearsWords}`, ui.row(
    ui.stat("If you buy", money(buyerShown), "the home sold, less the loan, plus investments"),
    ui.stat("If you rent", money(renterShown), "and invest the difference"),
  ), ui.h("p", {}, d.breakevenYear ? `Buying pulls ahead after ${d.breakevenYear} year${d.breakevenYear === 1 ? "" : "s"}, if you stay that long.` : "Buying does not catch up within 40 years."),
  ui.h("p", { class: "rb-verdict" }, d.rentEven !== null ? `Over ${e.year} years the two come out even at a rent of about ${money(d.rentEven)} a month: ${theirRent ? "your" : "this"} rent is ${x.rentMonthly > d.rentEven ? "higher, so buying wins" : "lower, so renting wins"}.` : ""),
  // (the old "If the home were sold that year: the buyer has ..." is the two tiles' own lines now)
  ui.h("p", { class: "muted small" }, `The renter invests what buying costs up front (${money(d.upfront)}) and each year, at ${(x.investReturn * 100).toFixed(1)}% a year. Not adjusted for rising prices. Rounded.`)));

  // both households' money, 40 years
  const long = simulate(x, 40).rows;
  root.append(ui.card("Year by year", ui.h("div", { class: "rb-key" }, ui.h("span", {}, ui.h("i", { style: { borderColor: "var(--accent)" } }), "buy"), ui.h("span", {}, ui.h("i", { style: { borderColor: "var(--muted)" } }), "rent and invest")),
    lineChart({ years: long.map((r) => r.year), series: [{ values: long.map((r) => r.renterWealth), color: "var(--muted)", width: 2 }, { values: long.map((r) => r.buyerWealth), color: "var(--accent)" }], marks: d.breakevenYear ? [{ year: d.breakevenYear, label: "even" }] : [], height: 180, label: "Money if sold, buying against renting, by year" })));

  // the first year, a month
  const r1 = d.rows[0];
  root.append(ui.card("The first year, a month", ui.h("ul", { class: "rb-list" },
    ui.h("li", {}, ui.h("span", {}, "Mortgage (interest and principal)"), ui.h("b", {}, money(d.monthlyPI))),
    ui.h("li", {}, ui.h("span", {}, "Property tax, insurance, upkeep" + (x.hoaMonthly ? ", HOA" : "")), ui.h("b", {}, money((r1.propertyTax + r1.insurance + r1.upkeep + r1.hoa) / 12))),
    x.itemize ? ui.h("li", {}, ui.h("span", {}, "Less the tax saved by itemizing"), ui.h("b", {}, `−${money(r1.taxSaving / 12)}`)) : null,
    ui.h("li", {}, ui.h("span", {}, ui.h("b", {}, "Buying")), ui.h("b", {}, money(d.firstYear.buyMonthly))),
    ui.h("li", {}, ui.h("span", {}, ui.h("b", {}, "Renting")), ui.h("b", {}, money(d.firstYear.rentMonthly)))),
    ui.h("p", { class: "muted small" }, `Of the mortgage, about ${money(r1.principal / 12)} a month is principal: it is not a cost, it builds the share of the home you own.`)));

  if (!asksFirst) root.append(figures);
  root.append(ui.h("div", {}, links(ctx, [
    { href: "#/goals/house", ask: "How much home can we afford?", says: "House down payment" },
    { href: "#/debt/mortgage", ask: "What is left on our mortgage?", says: "Mortgage" },
  ])));
}
