// modules/taxes/capital-gains/view.js -- DOM only. The tax your sales add this year and the
// room left at 0% first, then the sales themselves (tap a row to edit, one folded form to add),
// then what one more sale would cost.
import { compute } from "./compute.js";
import { withA } from "../../../core/words.js";
import { part, links } from "../../../core/ui/more.js";
import { rentalsOf } from "../../property/rental/running.js";

// the green line for the next draw (pure words from the plan as saved, so its tax is the headline's): { kind: "add" | "save",
// id, first, undo, back } | { kind: "remove", said, at } | { kind: "back", words, id } (review 2026-11-26, p9-cg-after-add)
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

/** What the year's sales do to the tax, in the headline's own figure (taxOnGains, lossSaves): the second half of a save's
 * green line (docs/OPTIONAL.md R7; usability review 2026-11-26, p9-cg-after-add). */
export function taxWords(d, money) {
  const n = d.rows.length;
  if (!n) return `With no sale on file for ${d.year}, your sales add no tax.`;
  const yours = n === 1 ? `Your ${d.year} sale` : `Your ${n} sales in ${d.year}`;
  if (d.taxOnGains > 0) return `${yours} now ${n === 1 ? "adds" : "add"} about ${money(d.taxOnGains)} of tax.`;
  if (d.gains.netLoss < 0) return `${yours} now ${n === 1 ? "takes" : "take"} about ${money(d.lossSaves)} off your tax${d.gains.carryForward < 0 ? `, and ${money(-d.gains.carryForward)} of the loss carries to next year` : ""}.`;
  return `${yours} now ${n === 1 ? "adds" : "add"} no tax.`;
}
/** A sale said back: its name and its gain or loss (design log 2026-11-26 "A save says the figure back"). */
export function saleWords(row, money) {
  const term = row.held === "short" ? "short-term" : "long-term";
  return row.gain > 0 ? `${row.name}, a ${money(row.gain)} ${term} gain.` : row.gain < 0 ? `${row.name}, a ${money(-row.gain)} ${term} loss.` : `${row.name}, sold for what it cost: no gain or loss.`;
}
/** The green line after Add sale or Save changes, worked from the plan as saved: "Sale added. 100 VTI, a $10,000 long-term
 * gain. Your 2026 sale now adds about $1,500 of tax." The year's first sale says so ("Your first this year: ..."). */
export function savedLine(d, { kind, id, first }, money) {
  const row = d.rows.find((r) => r.id === id);
  const head = kind === "save" ? "Sale saved." : "Sale added.";
  if (!row) return `${head} ${taxWords(d, money)}`;
  return `${head} ${first ? "Your first this year: " : ""}${saleWords(row, money)} ${taxWords(d, money)}`;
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
    { key: "basis", label: "Cost (what you paid)", type: "money", required: true, min: 0, max: 1e10, help: `fees included; the broker's statement calls it "cost basis".${rentalsOf(plan).length ? " Selling a home you rented out? Its cost is what you paid plus improvements, minus the depreciation you took or could have taken (Rental analysis shows it so far). The part of the gain that comes from depreciation is taxed at up to 25%." : ""}` },
    { key: "held", label: "How long you held it", type: "select", options: [{ value: "long", label: "more than a year (long-term)" }, { value: "short", label: "a year or less (short-term)" }] },
  ];
  // no sale yet: a question, the one figure the page already works out, and the sale form open under it; the four tiles and
  // the what-if wait for a sale (review 2026-11-26, p9-cg-zeros: four $0 tiles and a what-if before any sale)
  const asking = !d.hasSales && d.hasIncome;
  const rates = ui.h("p", { class: "muted small" }, `Your ${d.year} rates: 0% while taxable income stays under ${money(d.thresholds.zero)}, 15% up to ${money(d.thresholds.fifteen)}, and 20% above that. Above ${money(d.thresholds.surtax)} of income (the amount for your filing status), investment income pays an extra 3.8%. Losses come off gains the way Schedule D, the form that lists sales, does it.`);
  if (asking) root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, "Selling something this year?"),
    ui.h("p", { class: "lede" }, d.zeroRoom > 0 ? `You could sell up to ${money(d.zeroRoom)} of gain on things held over a year and pay no tax on it.` : "Your income already fills the tax-free room, so a gain this year pays 15% or more.")));
  else root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, d.hasSales ? d.taxOnGains > 0 ? `Your sales add about ${money(d.taxOnGains)} of tax in ${d.year}` : d.gains.netLoss < 0 ? `Your sales take about ${money(d.lossSaves)} off your ${d.year} tax` : `Your sales add no tax in ${d.year}` : "Tax on what you sell"),
    // one idea of about 25 words; the rates wait in "How this is worked out" (review 2026-11-26, p9-hero-density-everywhere)
    ui.h("p", { class: "lede" }, d.hasSales
      ? `${leadOf(d, money)}. ${d.zeroRoom > 0 ? `${money(d.zeroRoom)} more gain on things held over a year would still be tax-free.` : "More long-term gain pays 15% or more."}`
      : "Add what you earn first, then this page works out the tax on what you sell."),
    // nothing earned on file and no sale: one way on instead of $0 tiles (stress test T3)
    !d.hasIncome && !d.hasSales ? ui.row(ui.h("a", { class: "btn", href: "#/cashflow/income" }, "Add your income")) : null,
  ));
  const out = ui.h("div");
  // the green line, worked from the plan as saved (its tax is the headline's), with one Undo; it stands under the row it is about
  // (an add or a save: under that row; a remove: where the row stood), so the shell brings the row and its line under the top
  // bar (design log 2026-11-26 "After Add or Remove, the changed row"); with no row left, under the headline
  // (review 2026-11-26, p9-cg-after-add)
  let line = null, lineAt = null;   // lineAt: where in the list of sales the line stands (null: under the headline)
  if (pending) {
    const said = pending; pending = null;
    const after = (id) => { const i = d.rows.findIndex((r) => r.id === id); return i >= 0 ? i + 1 : null; };
    if (said.kind === "remove") {
      line = ui.notice("ok", `${said.said.text} ${taxWords(d, money)}`, said.said.opts((w) => { pending = { kind: "back", words: w, at: said.at }; }));
      lineAt = d.rows.length ? Math.min(said.at ?? 0, d.rows.length) : null;
    } else if (said.kind === "back") {
      line = ui.notice("ok", said.words);
      lineAt = said.id ? after(said.id) : Number.isInteger(said.at) && said.at < d.rows.length ? said.at + 1 : null;
    } else {
      line = ui.notice("ok", savedLine(d, said, money), said.undo ? { undo: said.undo, undone: (r) => { pending = { kind: "back", words: ui.undoneWords(r, said.back), id: said.kind === "save" ? said.id : null }; } } : {});
      lineAt = after(said.id);
    }
    if (lineAt === null) out.append(line);
  }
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
    ui.stat("Tax on the sales", money(Math.max(0, d.taxOnGains)), d.rateOnGains > 0 ? `${fmt.pct(d.rateOnGains, 1)} of the gains${d.niit > 0 ? `, the extra 3.8% included` : ""}` : "none"),
    ui.stat("Room at 0%", money(d.zeroRoom), "more long-term gain this year"),
  )));
  // what one more sale would cost: a change redraws only the answer, so the tap that leaves the Gain box still lands on the
  // chip or the list it was aimed at (a whole-page redraw on change swallowed it, stress test x-3)
  // a gap under the boxes so the tiles do not touch the select (p9-cg-whatif-layout), on this page only
  const answer = ui.h("div", { "aria-live": "polite", style: { marginTop: "12px" } });
  const drawAnswer = () => {
    const e = compute(plan, { today: fmt.today(), extra: what }).extra;
    const kids = e ? [ui.row(ui.stat("Extra tax", money(Math.max(0, e.tax)), `on ${withA(money(e.amount))} ${e.held}-term gain`), ui.stat("Rate on it", fmt.pct(Math.max(0, e.rate), 1), e.held === "long" ? "0, 15, 20% and the extra 3.8%, as it stacks" : "your regular rates"), ui.stat("You keep", money(e.amount - Math.max(0, e.tax)), "of the gain, before state tax"))] : [];
    if (answer.replaceChildren) answer.replaceChildren(...kids); else answer.append(...kids);
  };
  const mark = () => chips.querySelectorAll(".chip").forEach((c) => { const on = Number(c.dataset.amount) === what.amount; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on ? "true" : "false"); });
  const chips = ui.h("div", { class: "chips" }, [5000, 10000, 25000, 50000].map((a) => ui.h("button", { type: "button", class: `chip${a === what.amount ? " on" : ""}`, dataset: { amount: String(a) }, "aria-pressed": a === what.amount ? "true" : "false", onClick: () => { what = { ...what, amount: a }; amt.value = Number(a).toLocaleString("en-US"); mark(); drawAnswer(); } }, `+${money(a)}`)));
  const heldSel = ui.select([{ value: "long", label: "held more than a year" }, { value: "short", label: "held a year or less" }], what.held, { "aria-label": "Holding period", onChange: (e) => { what = { ...what, held: e.target.value }; drawAnswer(); } });
  // a money box ("$10,000", p9-cg-whatif-layout); blank counts as 0. A change redraws only the answer (stress test x-3)
  const { box: amtBox, input: amt } = ui.moneyBox({ name: "gain", value: what.amount, min: 0, max: 100000000, label: "Gain" });
  amt.addEventListener("change", () => { what = { ...what, amount: Math.min(1e8, Math.max(0, ui.moneyValue(amt) ?? 0)) }; mark(); drawAnswer(); });
  drawAnswer();
  if (d.hasSales) root.append(ui.card("If you sold one more thing",
    ui.h("p", { class: "muted small" }, "The gain on it (sale price less cost), on top of everything else this year."),
    chips, ui.h("div", { class: "form" }, ui.field("Gain", amtBox), ui.field("Holding period", heldSel)), answer,
  ));
  // no sale yet: the same calculator one quiet tap away, so a sale can be tried without adding it to the plan (c3 fix P8:
  // "Add sale" was the only way to see what selling would cost, and it changes the Federal estimate)
  else if (asking) root.append(ui.h("div", { class: "card" }, part(ctx, { id: "try", kind: "item", title: "Try a sale first", body: () => [
    ui.h("p", { class: "muted small" }, "The gain on it (sale price less cost), on top of everything else this year. Nothing is saved."),
    chips, ui.h("div", { class: "form" }, ui.field("Gain", amtBox), ui.field("Holding period", heldSel)), answer] })));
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
        // one Undo takes the add or the change back; the line's words are worked on the next draw, from the plan as saved
        const id = editing ? editing.id : ui.uid(), kind = editing ? "save" : "add";
        const said = { kind, id, first: !editing && !d.hasSales, back: editing ? `${editing.name} is back as it was.` : `${clean.name} is off the list again.` };
        pending = said;
        said.undo = ui.undoable(store, (p) => { p.taxes.gains = p.taxes.gains ?? []; if (editing) { const i = p.taxes.gains.findIndex((g) => g?.id === editing.id); if (i >= 0) p.taxes.gains[i] = { ...p.taxes.gains[i], ...clean }; } else p.taxes.gains.push({ id, ...clean }); });
        editing = null;
      }, { submitLabel: editing ? "Save changes" : "Add sale", resetAfter: !editing, onCancel: (editing || d.hasSales || !d.hasIncome) ? () => { editing = null; showForm = false; drawForm(); } : null }),
      editing ? ui.h("p", { style: { marginTop: "12px" } }, ui.button("Remove this sale", () => { const id = editing.id, name = editing.name, at = Math.max(0, d.rows.findIndex((r) => r.id === id)); editing = null; const gone = ui.removeWithUndo(store, (p) => { p.taxes.gains = (p.taxes.gains ?? []).filter((g) => g?.id !== id); }, name, { text: `${name} removed from this year's sales.`, at }); pending = gone ? { kind: "remove", said: gone, at } : null; }, { class: "danger" })) : null,
    ));
  };
  drawForm();
  // the green line stands between two runs of the list, not in a row of its own, so the row it names is the changed row the
  // shell brings under the top bar, with the line in sight under it
  const saleRows = d.rows.map((g) => ui.h("li", { role: "button", tabindex: "0", style: { cursor: "pointer" },
      onClick: () => { editing = { ...plan.taxes.gains.find((x) => x?.id === g.id) }; showForm = true; drawForm(); formCard.scrollIntoView({ behavior: "smooth", block: "start" }); },
      onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } } },
      ui.h("span", { class: "ic" }, g.held === "long" ? "📈" : "⚡"),
      ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, g.name), ui.h("div", { class: "d" }, `sold for ${money(g.proceeds)}, cost ${money(g.basis)} · ${g.held === "long" ? "long-term" : "short-term"}`)),
      ui.h("span", { class: "st amount" }, ui.h("div", { style: g.gain < 0 ? { color: "var(--bad)" } : null }, g.gain < 0 ? `−${money(-g.gain)}` : money(g.gain)), ui.h("div", { class: "muted small" }, g.gain < 0 ? "loss" : "gain"))));
  const runs = lineAt === null ? [saleRows] : [saleRows.slice(0, lineAt), saleRows.slice(lineAt)];
  if (d.rows.length) root.append(ui.card(`Sales in ${d.year}`, ...runs.flatMap((r, i) => [i ? line : null, r.length ? ui.h("ul", { class: "page-list" }, r) : null])));
  // the row it names and the line, together, under the top bar when they are not on screen already (at 320 px the line alone
  // was brought there, its row just above the top edge)
  if (line && lineAt !== null && typeof document !== "undefined") { const named = lineAt > 0 && saleRows[lineAt - 1]; ui.reveal?.(named && ui.spanOf ? ui.spanOf(named, line) : line, { block: "start" }); }
  formCard.append(formHost);
  if (!asking) root.append(formCard);
  // how the rates work: one quiet tap away, shut until opened (review 2026-11-26, p9-hero-density-everywhere)
  root.append(part(ctx, { id: "rates", kind: "how", says: "0, 15 or 20%", card: true, body: () => [rates,
    ui.h("ul", { class: "records" }, [
      ["Long-term gains stack on top", "Your other income fills the brackets first; the gains sit above it and pay 0% for the part under the first threshold, 15% up to the second, 20% beyond. A low-income year (early retirement, a gap year) is the time to realize gains for free."],
      ["Short-term is just income", "Anything held a year or less is taxed like wages, so waiting for the anniversary can cut the rate by half or more."],
      ["Losses offset gains, then $3,000 of income", "Short and long losses first cancel gains of their own kind, then each other; a net loss takes up to $3,000 a year off your other income and the rest carries forward for as long as it takes."],
      ["An extra 3.8% tax on investment income", "Once income passes $200,000 ($250,000 filing jointly), investment income pays an extra 3.8%. That threshold is not indexed."],
    ].map(([t, s]) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, t)), ui.h("div", { class: "rec-sub" }, s))))] }));
  // "More on this", last (j76: the page had no way on)
  if (d.hasIncome || d.hasSales) {
    const more = links(ctx, [
      { href: "#/investments/tax-lots", ask: "Which shares should I sell first?", says: "Tax lots and harvesting" },
      { href: "#/taxes/federal", ask: "What will I owe in April?", says: "Federal estimate" },
    ]);
    if (more) root.append(more);
  }
}
