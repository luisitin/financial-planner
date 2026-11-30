// modules/taxes/capital-gains/view.js -- DOM only. The tax your sales add this year and the
// room left at 0% first, then the sales themselves (tap a row to edit, one folded form to add),
// then what one more sale would cost.
import { compute } from "./compute.js";
import { withA } from "../../../core/words.js";
import { part } from "../../../core/ui/more.js";
import { rentalsOf } from "../../property/rental/running.js";

let pending = null;
let what = { amount: 10000, held: "long" };

/** The hero's first sentence with sales on file: the net gains, or the net loss, or (sales that come out even) that there is
 * neither, never an empty lead before the full stop (C11 r1). */
export function leadOf(d, money) {
  const g = d.gains;
  const parts = [g.netLong > 0 ? `${money(g.netLong)} of long-term gain at the 0/15/20% rates` : "", g.netShort > 0 ? `${money(g.netShort)} of short-term gain at regular rates` : ""].filter(Boolean);
  const loss = g.netLoss < 0 ? `A net loss of ${money(-g.netLoss)}: ${money(-g.lossAllowed)} comes off your other income this year${g.carryForward < 0 ? `, ${money(-g.carryForward)} carries forward` : ""}` : "";
  const lead = `${parts.join(" and ")}${loss}`;
  return lead || "Your sales come out even: no gain or loss overall";
}

export function render(root, ctx) {
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan, { today: fmt.today(), extra: what });
  const money = (n) => fmt.money(n, cur);
  let editing = null;
  const FIELDS = [
    { key: "name", label: "What you sold", type: "text", required: true, placeholder: "e.g. 100 shares of VTI" },
    { key: "proceeds", label: "Sold for", type: "money", required: true, min: 0, max: 1e10 },
    { key: "basis", label: "Cost (what you paid)", type: "money", required: true, min: 0, max: 1e10, help: `what you paid, fees included (the broker's statement calls it "cost basis").${rentalsOf(plan).length ? " Selling a home you rented out? Its cost is what you paid plus improvements, minus the depreciation you took or could have taken (Rental analysis shows it so far). The part of the gain that comes from depreciation is taxed at up to 25%." : ""}` },
    { key: "held", label: "How long you held it", type: "select", options: [{ value: "long", label: "more than a year (long-term)" }, { value: "short", label: "a year or less (short-term)" }] },
  ];
  // no sale yet: a question, the one figure the page already works out, and the sale form open under it; the four tiles and
  // the what-if wait for a sale (review 2026-11-26, p9-cg-zeros: four $0 tiles and a what-if before any sale)
  const asking = !d.hasSales && d.hasIncome;
  const rates = ui.h("p", { class: "muted small" }, `Your ${d.year} rates: 0% while taxable income stays under ${money(d.thresholds.zero)}, 15% up to ${money(d.thresholds.fifteen)}, and 20% above that. Above ${money(d.thresholds.surtax)} of income (the amount for your filing status), investment income pays an extra 3.8%. Losses are subtracted from gains the way the IRS form (Schedule D) does it.`);
  if (asking) root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, "Selling something this year?"),
    ui.h("p", { class: "lede" }, d.zeroRoom > 0 ? `You could sell up to ${money(d.zeroRoom)} of gain at 0% tax this year.` : "Your income already uses up the 0% rate, so a gain this year pays 15% or more.")));
  else root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, d.hasSales ? d.taxOnGains > 0 ? `Your sales add about ${money(d.taxOnGains)} of tax in ${d.year}` : d.gains.netLoss < 0 ? `Your sales take about ${money(d.lossSaves)} off your ${d.year} tax` : `Your sales add no tax in ${d.year}` : "Tax on what you sell"),
    ui.h("p", { class: "lede" }, d.hasSales
      ? `${leadOf(d, money)}. ${d.zeroRoom > 0 ? `You could still realize ${money(d.zeroRoom)} of long-term gain this year at 0%.` : "The 0% band is used up; further long-term gains pay 15%."}`
      : `Gains on things you held more than a year are taxed at 0%, 15% or 20%, depending on your taxable income; things held a year or less are taxed like wages. ${!d.hasIncome ? "Add what you earn first, then this page works out the tax on what you sell." : d.zeroRoom > 0 ? `With your income, ${money(d.zeroRoom)} of long-term gain would be taxed at 0% this year.` : "Your income already uses up the 0% rate."}${d.hasIncome ? " Add this year's sales below." : ""}`),
    // nothing earned on file and no sale: one way on instead of $0 tiles (stress test T3)
    !d.hasIncome && !d.hasSales ? ui.row(ui.h("a", { class: "btn", href: "#/cashflow/income" }, "Add your income")) : null,
    rates,
  ));
  const out = ui.h("div");
  // a removed sale carries its Undo and stays until the next change (no pop-up: ue-e1); other lines go after 4 seconds
  if (pending) { const said = pending; pending = null; const n = said.notice ? said.notice((t) => { pending = t; }) : ui.notice("ok", said); out.append(n); if (!said.notice) setTimeout(() => n.remove(), 4000); }
  root.append(out);
  // a sale named for a rental (round 8 batch 6 review, item 26's next step): the part of its gain from depreciation is taxed at
  // up to 25%, which the figures here do not split yet
  for (const x of d.rentalSales ?? []) root.append(ui.notice("warn", `If “${x.sale}” is the sale of ${x.rental}, your rental: about ${money(x.fromDepreciation)} of its gain is depreciation taken back (Rental analysis), taxed at up to 25%, not at the long-term rates, so the tax will be more than shown.`));
  // the sale form comes right after the question while there is no sale (it is built below; placed here)
  const formCard = ui.card(null);
  if (asking) root.append(formCard);
  if (d.hasSales) root.append(ui.card(null, ui.row(
    ui.stat("Long-term", money(d.gains.netLong), "after netting"),
    ui.stat("Short-term", money(d.gains.netShort), d.shortTax > 0 ? `${money(d.shortTax)} of tax, at regular rates` : "taxed like wages"),
    ui.stat("Tax on the sales", money(Math.max(0, d.taxOnGains)), d.rateOnGains > 0 ? `${fmt.pct(d.rateOnGains, 1)} of the gains${d.niit > 0 ? `, surtax included` : ""}` : "none"),
    ui.stat("Room at 0%", money(d.zeroRoom), "more long-term gain this year"),
  )));
  // what one more sale would cost: a change redraws only the answer, so the tap that leaves the Gain box still lands on the
  // chip or the list it was aimed at (a whole-page redraw on change swallowed it, stress test x-3)
  const answer = ui.h("div", { "aria-live": "polite" });
  const drawAnswer = () => {
    const e = compute(plan, { today: fmt.today(), extra: what }).extra;
    const kids = e ? [ui.row(ui.stat("Extra tax", money(Math.max(0, e.tax)), `on ${withA(money(e.amount))} ${e.held}-term gain`), ui.stat("Rate on it", fmt.pct(Math.max(0, e.rate), 1), e.held === "long" ? "0, 15, 20% and the surtax, as it stacks" : "your regular rates"), ui.stat("You keep", money(e.amount - Math.max(0, e.tax)), "of the gain, before state tax"))] : [];
    if (answer.replaceChildren) answer.replaceChildren(...kids); else answer.append(...kids);
  };
  const mark = () => chips.querySelectorAll(".chip").forEach((c) => { const on = Number(c.dataset.amount) === what.amount; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on ? "true" : "false"); });
  const chips = ui.h("div", { class: "chips" }, [5000, 10000, 25000, 50000].map((a) => ui.h("button", { type: "button", class: `chip${a === what.amount ? " on" : ""}`, "data-amount": a, "aria-pressed": a === what.amount ? "true" : "false", onClick: () => { what = { ...what, amount: a }; amt.value = a; mark(); drawAnswer(); } }, `+${money(a)}`)));
  const heldSel = ui.select([{ value: "long", label: "held more than a year" }, { value: "short", label: "held a year or less" }], what.held, { "aria-label": "Holding period", onChange: (e) => { what = { ...what, held: e.target.value }; drawAnswer(); } });
  const amt = ui.input({ type: "number", value: what.amount, min: 0, max: 100000000, step: "1000", inputmode: "numeric", "aria-label": "Gain", onChange: (e) => { what = { ...what, amount: Math.min(1e8, Math.max(0, Number(e.target.value) || 0)) }; mark(); drawAnswer(); } });
  drawAnswer();
  if (d.hasSales) root.append(ui.card("If you sold one more thing",
    ui.h("p", { class: "muted small" }, "The gain on it (sale price less cost), on top of everything else this year."),
    chips, ui.h("div", { class: "form" }, ui.field("Gain", amt), ui.field("Holding period", heldSel)), answer,
  ));
  // no sale yet: the same calculator one quiet tap away, so a sale can be tried without adding it to the plan (c3 fix P8:
  // "Add sale" was the only way to see what selling would cost, and it changes the Federal estimate)
  else if (asking) root.append(ui.h("div", { class: "card" }, part(ctx, { id: "try", kind: "item", title: "Try a sale first", body: () => [
    ui.h("p", { class: "muted small" }, "The gain on it (sale price less cost), on top of everything else this year. Nothing is saved."),
    chips, ui.h("div", { class: "form" }, ui.field("Gain", amt), ui.field("Holding period", heldSel)), answer] })));
  // the sales
  const formHost = ui.h("div");
  // nothing earned on file and no sale: the hero's "Add your income" is the page's one filled button, and the empty sale form waits
  // behind an outlined "+ Add a sale" (whole-app sweep x3, 2026-11-16: "Add your income" and "Add sale" both filled)
  let showForm = !d.hasSales && d.hasIncome;
  const drawForm = () => {
    formHost.innerHTML = "";
    if (!showForm && !editing) { formHost.append(ui.button("+ Add a sale", () => { showForm = true; drawForm(); }, { class: "secondary" })); return; }
    const values = editing ? { ...editing } : { held: "long" };
    formHost.append(ui.h("div", {},
      ui.h("h2", {}, editing ? `Edit: ${editing.name}` : `A sale in ${d.year}`),
      ui.form(FIELDS, values, (v) => {
        if (!v.name.trim()) return false;
        const clean = { name: v.name.trim(), proceeds: v.proceeds ?? 0, basis: v.basis ?? 0, held: v.held === "short" ? "short" : "long" };
        pending = editing ? "Sale saved." : "Sale added.";
        store.update((p) => { p.taxes.gains = p.taxes.gains ?? []; if (editing) { const i = p.taxes.gains.findIndex((g) => g?.id === editing.id); if (i >= 0) p.taxes.gains[i] = { ...p.taxes.gains[i], ...clean }; } else p.taxes.gains.push({ id: ui.uid(), ...clean }); });
        editing = null;
      }, { submitLabel: editing ? "Save changes" : "Add sale", resetAfter: !editing, onCancel: (editing || d.hasSales || !d.hasIncome) ? () => { editing = null; showForm = false; drawForm(); } : null }),
      editing ? ui.h("p", { style: { marginTop: "12px" } }, ui.button("Remove this sale", () => { const id = editing.id, name = editing.name; editing = null; pending = ui.removeWithUndo(store, (p) => { p.taxes.gains = (p.taxes.gains ?? []).filter((g) => g?.id !== id); }, name, { text: `${name} removed from this year's sales.` }); }, { class: "danger" })) : null,
    ));
  };
  drawForm();
  if (d.rows.length) root.append(ui.card(`Sales in ${d.year}`,
    ui.h("ul", { class: "page-list" }, d.rows.map((g) => ui.h("li", { role: "button", tabindex: "0", style: { cursor: "pointer" },
      onClick: () => { editing = { ...plan.taxes.gains.find((x) => x?.id === g.id) }; showForm = true; drawForm(); formCard.scrollIntoView({ behavior: "smooth", block: "start" }); },
      onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } } },
      ui.h("span", { class: "ic" }, g.held === "long" ? "📈" : "⚡"),
      ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, g.name), ui.h("div", { class: "d" }, `sold for ${money(g.proceeds)}, cost ${money(g.basis)} · ${g.held === "long" ? "long-term" : "short-term"}`)),
      ui.h("span", { class: "st amount" }, ui.h("div", { style: g.gain < 0 ? { color: "var(--bad)" } : null }, g.gain < 0 ? `−${money(-g.gain)}` : money(g.gain)), ui.h("div", { class: "muted small" }, g.gain < 0 ? "loss" : "gain"))))),
  ));
  formCard.append(formHost);
  if (!asking) root.append(formCard);
  root.append(ui.card("How the rates work", asking ? rates : null,
    ui.h("ul", { class: "records" }, [
      ["Long-term gains stack on top", "Your other income fills the brackets first; the gains sit above it and pay 0% for the part under the first threshold, 15% up to the second, 20% beyond. A low-income year (early retirement, a gap year) is the time to realize gains for free."],
      ["Short-term is just income", "Anything held a year or less is taxed like wages, so waiting for the anniversary can cut the rate by half or more."],
      ["Losses offset gains, then $3,000 of income", "Short and long losses first cancel gains of their own kind, then each other; a net loss takes up to $3,000 a year off your other income and the rest carries forward for as long as it takes."],
      ["The 3.8% surtax", "Once income passes $200,000 ($250,000 filing jointly), investment income pays an extra 3.8%. That threshold is not indexed."],
    ].map(([t, s]) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, t)), ui.h("div", { class: "rec-sub" }, s)))),
  ));
}
