// modules/investments/employer-stock/view.js -- DOM only. Your employer's stock: how much of your invested
// wealth rides on it (owned and still to vest), what a halving would take while your pay depends on the same
// company, the next year's vests and the tax they add against what is withheld, how to get under 10% and what it costs; the company
// and the grants in folds.
import { compute, LIMIT, SUPPLEMENTAL, DEFAULT_GRANT } from "./compute.js";
import { nameOf, withA } from "../../../core/words.js";
import { taxAnswer } from "../../taxes/withholding/compute.js";
import { compute as holdingsOf } from "../holdings/compute.js";
import { links, part } from "../../../core/ui/more.js";

/** The holdings on Holdings that are not in the common-fund list (not cash, not a target-date fund): one may be the
 * employer's stock, or a bond fund the list does not know, so the words never say it is (p6-employer-prefill). */
export function outsideList(plan, today) {
  try { return holdingsOf(plan, { today }).items.filter((x) => !x.known && x.cls !== "cash" && x.cls !== "balanced"); } catch { return []; }
}
/** The line above the company's boxes: one such holding filled in, or several named; null with none. */
export function prefillLine(list) {
  const syms = [...new Set(list.map((x) => x.symbol).filter(Boolean))];
  if (!syms.length) return null;
  if (syms.length === 1) return `${syms[0]} is the only holding that is not a common fund, so it is filled in: tap Save if it is your employer's stock.`;
  return `One of these in Holdings may be your company's stock: ${syms.join(", ")}.`;
}
/** Where the grants are added, said under the company's form while the company is not saved (the grants card waits till then). */
export const GRANTS_LATER = "Grants (restricted stock units or options, from your company's stock plan site) are added once the company is saved.";

let pending = null;   // the confirmation shown on the next render
let editGrant = null;
let companyOpen = false; // "The company" stays open on the redraw after its Save (R17: the part just saved stays open)
let grantsOpen = false; // "Your grants" stays open on the redraw after a Cancel there // the grant open in the form for changes (a typo in a grant could only be fixed by removing it)

const STYLE = `
.es-root .es-flag { color: var(--warn); font-weight: 650; }
.es-root .es-bad { color: var(--bad); font-weight: 650; }
.es-root .es-bar { height: 12px; border-radius: 6px; background: var(--panel-2); border: 1px solid var(--line); overflow: hidden; margin: 10px 0 4px; position: relative; }
.es-root .es-bar span { display: block; height: 100%; background: var(--accent); }
.es-root .es-bar i { position: absolute; top: -3px; bottom: -3px; width: 2px; background: var(--text); }
.es-root .es-d { color: var(--text-2); font-size: var(--fs-sm); }
`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const pct = (x) => `${Math.round(x * 100)}%`;
  const today = fmt.today();
  const d = compute(plan, { today });
  const root = ui.h("div", { class: "es-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  // a removal carries its Undo and stays until the next change (ue-e1); other lines go after a few seconds
  // a grant just removed (or put back) has its line where its row stood, in Your grants (e1-P6); other lines here
  let rowLine = null;
  if (pending) {
    const said = pending; pending = null;
    if (said.at !== undefined && (said.notice || said.back)) { rowLine = { at: said.at, n: said.notice ? said.notice((t, at) => { pending = { back: t, at }; grantsOpen = true; }) : ui.notice("ok", said.back) }; grantsOpen = true; }
    else { const n = said.notice ? said.notice((t) => { pending = t; }) : ui.notice("ok", said); root.append(n); if (!said.notice) setTimeout(() => n.remove(), 4000); }
  }
  const shortDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const eq = plan.equity ?? {};
  const redraw = () => { page.replaceChildren(); render(page, ctx); };

  if (!d.ready) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Your employer's stock"),
      ui.h("p", { class: "lede" }, "Stock in the company you work for puts your pay and your savings on the same bet; this page shows how big it is and how to shrink it."),
      ui.h("p", { class: "muted small" }, "Start with the stock's symbol and today's price.")));
    root.append(companyForm(true));
    return;
  }

  // the headline
  const barShare = Math.min(1, d.share ?? 1);
  root.append(ui.card(null, ui.row(
    ui.stat(`${d.symbol || "Company"} stock, yours and promised`, money(d.exposure), `${money(d.owned)} yours now, ${money(d.unvested)} still to vest`),
    ui.stat("Of your invested wealth", d.share === null ? "—" : pct(d.share), `the usual ceiling for one company is ${pct(LIMIT.ok)}`),
  ), d.level === null || d.exposure <= 0 ? ui.h("p", { class: "es-d" }, "None of your money rides on this company's stock right now. Add the shares you hold on Holdings, or a grant below, to see how big the bet is.") : [
    ui.h("div", { class: "es-bar", role: "img", "aria-label": `${d.share === null ? "" : pct(d.share)} of invested wealth, against a ${pct(LIMIT.ok)} ceiling` }, ui.h("span", { style: { width: `${barShare * 100}%` } }), ui.h("i", { style: { left: `${LIMIT.ok * 100}%` } })),
    d.level !== "ok" ? ui.h("p", { class: d.level === "large" ? "es-bad" : "es-flag" }, d.level === "large" ? "A large bet on one company: if it struggles, your savings fall just when your job is at risk." : "Above the usual ceiling for a single company.") : ui.h("p", { class: "es-d" }, "Within the usual ceiling.")]));

  // the double risk
  if (d.exposure > 0) root.append(ui.card("If the company had a bad year", ui.h("p", {}, ui.h("b", {}, `If the price halved, you would lose about ${money(d.stress.loss)}`), d.pay > 0 ? `, at the same time as ${d.person ? nameOf(d.person) : "your"} ${money(d.pay)} a year of pay depends on the same company.` : "."),
    ui.h("p", { class: "es-d" }, "Companies that fail often take their staff's savings with them: Enron's employees in 2001 lost their jobs and much of their 401(k)s, which held mostly Enron stock.")));

  // what is held and granted
  const recs = [
    ...d.held.map((h) => ({ title: `${h.shares} shares in ${h.account}`, value: h.value, sub: `${h.bucket === "taxable" ? `paid ${money(h.cost)}; ${h.gain >= 0 ? "gain" : "loss"} ${money(Math.abs(h.gain))} (taxed if sold)` : "inside a retirement plan: no tax to sell and switch funds"}` })),
    ...d.grants.map((g) => ({ title: g.name, value: g.vestedValue + g.unvestedValue, sub: `${g.kind === "option" ? `${g.shares} options at ${money(g.strike)}` : `${g.shares} units`}: ${g.vested} vested, ${g.unvested} to come${g.next ? `; next ${g.next.shares} on ${shortDate(g.next.date)}` : ""}${g.kind === "option" ? `; worth the price above ${money(g.strike)}${g.expires ? `, until ${shortDate(g.expires)}` : ""}` : "; vested units are counted once they are listed on Holdings"}` })),
  ];
  if (recs.length) root.append(ui.card(`What you hold at ${money(d.price)} a share`, ui.h("ul", { class: "records" }, recs.map((r) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, r.title), ui.h("span", { class: "rec-value" }, money(r.value))), ui.h("div", { class: "rec-sub" }, r.sub)))),
    d.priceAsOf ? ui.h("p", { class: "muted small" }, `Price from ${shortDate(d.priceAsOf)}.`) : null,
    d.expiringSoon.length ? ui.h("p", { class: "es-flag" }, `${d.expiringSoon.map((g) => `${g.name} (${shortDate(g.expires)})`).join(", ")}: these options run out within a year, and any not exercised by then are lost.`) : null));

  // the next year's vests
  if (d.vests.length) {
    const tot = d.vests.reduce((s, v) => s + v.value, 0), stateOwed = d.vests.reduce((s, v) => s + v.stateOwed, 0);
    const withheld = d.vests.reduce((s, v) => s + v.withheld, 0), owed = d.vests.reduce((s, v) => s + v.owed, 0);
    const earlier = d.vestYears.find((y) => y.earlier > 0.5);
    const two = d.vestYears.length > 1;
    // one sentence per tax year: withholding in one year cannot pay another year's tax
    // today's tax year is said for all its vests, the ones already paid too (compute `wholeYear`; round 8, equity-2: "$300"
    // here against Equity compensation's $1,398 for the same return)
    // each year's set-aside covers every vest dated in it (compute `wholeYears`), the way Equity compensation counts it
    const wholeFor = (year) => (d.wholeYears ?? []).find((x) => x.year === year) ?? (d.wholeYear && d.wholeYear.year === year ? d.wholeYear : null);
    // the stock's own gap is not the April bill: with the paychecks counted too, the Federal estimate's answer (round 8
    // review: "set aside $1,398" while the whole return owes $6,338 in April)
    let ans = null;
    try { ans = taxAnswer(plan, { today: fmt.today() }); } catch { ans = null; }
    const wholeReturn = (y) => (!ans || ans.year !== y.year || ans.from === "none" ? ""
      : ans.verdict === "owe" ? ` With your pay counted too, the whole ${y.year} return comes to about ${money(ans.balance)} to pay in April (the Federal estimate).`
      : ans.verdict === "refund" ? ` With your pay counted too, the whole ${y.year} return comes out about ${money(-ans.balance)} back (the Federal estimate).`
      : ` With your pay counted too, the whole ${y.year} return comes out about right (the Federal estimate).`);
    const yearLine = (y0) => {
      const w = wholeFor(y0.year);
      const y = w ? { ...y0, gap: w.gap } : y0;
      const lead = two ? `For ${y.year}: ` : "";
      if (w && w.earlier > 0.5 && y.gap > 1) return ui.h("p", { class: "es-flag" }, `${lead}${two ? "the" : "The"} stock adds about ${money(y.gap)} more than is held back for the ${y.year} return, due April 15, ${y.year + 1}: all ${money(w.value)} of shares vesting in ${y.year}, those already vested included, add about ${money(w.owed)} of federal tax and about ${money(w.withheld)} is held back.${wholeReturn(y)}`);
      if (y.gap > 1) return ui.h("p", { class: "es-flag" }, two ? `${lead}set aside about ${money(y.gap)} more by April 15, ${y.year + 1}, when that return is due.${wholeReturn(y)}` : `Set aside about ${money(y.gap)} more for the ${y.year} return, due April 15, ${y.year + 1}.${wholeReturn(y)}`);
      if (y.gap < -1) return ui.h("p", { class: "es-d" }, `${lead}${two ? "the" : "The"} withholding is about ${money(-y.gap)} more than the federal tax they add: it comes back when you file in ${y.year + 1}, unless other income uses it.`);
      return ui.h("p", { class: "es-d" }, `${lead}${two ? "the" : "The"} withholding about covers the federal tax they add.`);
    };
    root.append(ui.card("Vesting in the next year", ui.h("ul", { class: "records" }, d.vests.map((v) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${shortDate(v.date)} · ${v.shares} units`), ui.h("span", { class: "rec-value" }, money(v.value))), ui.h("div", { class: "rec-sub" }, `${v.grant}; ${money(v.withheld)} federal tax withheld`)))),
      ui.h("p", {}, `${money(tot)} of pay in all: vesting units are taxed like wages on their value that day. Your employer withholds ${pct(SUPPLEMENTAL.rate)} for federal tax${d.vestYears.some((y) => y.over1m) ? ` (${pct(SUPPLEMENTAL.high)} on bonus-type pay past $1 million in a year)` : ""}${d.vestYears.some((y) => y.medicare > 0.5) ? ", plus 0.9% for Medicare on pay past $200,000" : ""}: ${money(withheld)} in all. Added to your other income they raise your federal tax by about ${money(owed)}${two ? `, worked in ${d.vestYears.map((y) => y.year).join(" and ")} each on its own` : ""}.`),
      d.payOnFile ? null : ui.h("p", { class: "es-d" }, `The ${pct(SUPPLEMENTAL.rate)} assumes your employer already holds back tax from your salary. There is no pay from this employer on Income: if it holds back nothing from your pay, it uses its regular tables on the vests instead, often more than ${pct(SUPPLEMENTAL.rate)}.`),
      earlier ? ui.h("p", { class: "es-d" }, `Counted on top of the ${money(earlier.earlier)} of units that already vested in ${earlier.year} (at today's price), which are wages in the same year.`) : null,
      ...(two && d.vestYears.every((y) => Math.abs(wholeFor(y.year)?.gap ?? y.gap) <= 1) ? [ui.h("p", { class: "es-d" }, "In both years the withholding about covers the federal tax they add.")] : d.vestYears.map(yearLine)),
      ...d.vestYears.filter((y) => y.estimated).map((y) => ui.h("p", { class: "es-d" }, `The IRS has not published ${y.year}'s tax tables yet, so ${y.year}'s figures use the latest ones raised for inflation.`)),
      stateOwed > 0.5 ? ui.h("p", { class: "es-d" }, `State income tax on them comes to about ${money(stateOwed)} more; check your pay stub for how much your employer holds back for it.`) : null,
      ui.h("p", { class: "es-d" }, "Selling units the day they vest costs no more tax: their cost is the value they were taxed at.")));
  }

  // getting under the ceiling
  if (d.diversify) {
    const x = d.diversify;
    root.append(ui.card(`Getting under ${pct(LIMIT.ok)}`, ui.h("p", {}, `Selling about ${money(x.sell)} of the shares you hold and spreading it over a broad fund brings the stake to ${x.after === null ? "—" : pct(x.after)}.`),
      ui.h("ul", {},
        x.fromPlans > 0 ? ui.h("li", {}, `${money(x.fromPlans)} inside your retirement plan: no tax at all; switch funds on the plan's site.`) : null,
        x.fromTaxable > 0 ? ui.h("li", {}, x.gain >= 0
          ? `${money(x.fromTaxable)} in the brokerage: about ${money(Math.max(0, x.tax))} of federal tax on its ${money(x.gain)} gain, as a gain on shares owned over a year (taxed at 0%, 15% or 20% by your income, plus 3.8% on high incomes).`
          : `${money(x.fromTaxable)} in the brokerage, sold at ${withA(money(-x.gain))} loss: ${-x.tax >= 0.5 ? `it lowers this year's federal tax by about ${money(-x.tax)}` : "it does not lower this year's federal tax"}${x.carry > 0.5 ? `, and ${money(x.carry)} of the loss carries to later years` : ""}. A loss first cancels the year's gains, then comes off other income up to $3,000 a year ($1,500 each filing separately).`) : null,
        x.stillOver ? ui.h("li", {}, "Even then it stays above the ceiling because of grants still to vest or options not yet exercised: sell new units as they vest, and plan when to exercise options.") : null),
      ui.h("p", { class: "es-d" }, "Company stock with a large gain inside a 401(k): before selling it, ask about the special rule for company stock in a 401(k) (on your papers: net unrealized appreciation, NUA), which can tax that gain at the lower rate when you leave the job. Selling a little every quarter on a fixed plan avoids guessing the best day.")));
  }

  root.append(companyForm(false));
  root.append(grantsFold());
  root.append(links(ctx, [
    { href: "#/investments/holdings", ask: "Where is the rest of my money?", says: "Holdings" },
    { href: "#/investments/allocation", ask: "Is my mix still right?", says: "Allocation" },
  ]));

  function companyForm(open) {
    // not saved yet: one holding outside the common-fund list fills the boxes (nothing is saved until Save); several are named
    const cands = !d.ready && !eq.symbol ? outsideList(plan, today) : [];
    const one = cands.length === 1 && new Set(cands.map((x) => x.symbol)).size === 1 ? cands[0] : null;
    const line = prefillLine(cands);
    const form = ui.form([
      { key: "symbol", label: "Company stock symbol", type: "text", placeholder: "e.g. ACME", help: "the letters the stock trades under, like ACME" },
      { key: "price", label: "Price of one share today", type: "money", min: 0, max: 1e6 },
      { key: "personId", label: "Who works there", type: "select", options: [{ value: "", label: "Whoever has a salary" }, ...(plan.household?.people ?? []).filter((p) => p.role !== "dependent").map((p) => ({ value: p.id, label: p.name }))] },
    ], { symbol: eq.symbol || one?.symbol || "", price: eq.price ?? one?.price ?? "", personId: eq.personId ?? "" }, (v) => {
      if (!String(v.symbol ?? "").trim() && !(eq.grants ?? []).length) { form.prepend(ui.notice("error", "Type the company's stock symbol first.")); return; }
      pending = "Saved.";
      companyOpen = true;
      store.update((p) => { p.equity = { ...(p.equity ?? {}), symbol: String(v.symbol ?? "").trim().toUpperCase(), price: v.price ?? null, priceAsOf: v.price ? today : (p.equity?.priceAsOf ?? null), personId: v.personId || "" }; });
    }, { submitLabel: "Save" });
    // a symbol is letters (a dot or a dash for a class of shares): "acme!!" was saved as "ACME!! stock" with a green Saved.
    const sym = form.elements.symbol;
    const symRule = () => sym.setCustomValidity(sym.value.trim() && !/^[A-Za-z][A-Za-z.\-]{0,9}$/.test(sym.value.trim()) ? "A symbol is letters, like ACME." : "");
    sym.addEventListener("input", symRule); symRule();
    const shown = open || companyOpen; companyOpen = false;
    // drawn by core/ui/more.js (a part of its own, S10): its title, its status, open while the company is not saved or just saved
    return part(ctx, { id: "company", kind: "item", title: "The company", says: d.ready && d.symbol ? `${d.symbol} at ${money(d.price)}` : "symbol and price", open: shown, card: true, holds: ["symbol", "price", "personId"], body: [
      line ? ui.h("p", { class: "small", dataset: { prefill: one ? "one" : "several" } }, line) : null, form,
      d.ready ? null : ui.h("p", { class: "muted small" }, GRANTS_LATER)] });
  }
  function grantsFold() {
    const list = eq.grants ?? [];
    if (editGrant && !list.some((g) => g.id === editGrant)) editGrant = null;
    const editing = editGrant ? list.find((g) => g.id === editGrant) : null;
    const label = (g) => g.name || (g.kind === "option" ? "Stock options" : "Restricted stock units");
    const form = ui.form([
      { key: "kind", label: "Kind", type: "select", options: [{ value: "rsu", label: "Restricted stock units (shares given as they vest)" }, { value: "option", label: "Stock options (the right to buy at a set price)" }] },
      { key: "name", label: "Name", type: "text", placeholder: "e.g. 2025 new-hire grant" },
      { key: "shares", label: "Units or options granted", type: "number", required: true, min: 1, max: 1e8, step: "1" },
      { key: "strike", label: "Options: the price you pay per share", type: "money", min: 0, max: 1e6 },
      { key: "vestStart", label: "Vesting starts", type: "date", required: true, help: "usually the grant or start date" },
      { key: "vestMonths", label: "Months until fully vested", type: "number", min: 1, max: 120, step: "1" },
      { key: "cliffMonths", label: "Months before the first vest (the cliff)", type: "number", min: 0, max: 60, step: "1" },
      { key: "every", label: "Then vests every ... months", type: "number", min: 1, max: 12, step: "1" },
    ], editing ? { ...DEFAULT_GRANT, ...editing } : { kind: "rsu", ...DEFAULT_GRANT }, (v) => {
      if (!(v.shares > 0) || !v.vestStart) { form.prepend(ui.notice("error", "Type how many units or options and when vesting starts.")); return; }
      const clean = { kind: v.kind, name: String(v.name ?? "").trim(), vestStart: v.vestStart, shares: Math.floor(v.shares), strike: v.kind === "option" ? v.strike ?? 0 : null, vestMonths: v.vestMonths ?? DEFAULT_GRANT.vestMonths, cliffMonths: v.cliffMonths ?? DEFAULT_GRANT.cliffMonths, every: v.every ?? DEFAULT_GRANT.every };
      const id = editing?.id;
      pending = id ? `${clean.name || label(editing)} saved.` : `${clean.name || "Grant"} added.`;
      editGrant = null;
      grantsOpen = true;   // the part just saved stays open (R17)
      store.update((p) => {
        p.equity = p.equity ?? {}; p.equity.grants = p.equity.grants ?? [];
        if (id) { const i = p.equity.grants.findIndex((x) => x.id === id); if (i >= 0) p.equity.grants[i] = { ...p.equity.grants[i], ...clean, granted: p.equity.grants[i].granted === p.equity.grants[i].vestStart ? clean.vestStart : p.equity.grants[i].granted }; }
        else p.equity.grants.push({ id: ui.uid(), granted: clean.vestStart, ...clean });
      });
    }, { submitLabel: editing ? "Save changes" : "Add grant", onCancel: editing ? () => { const was = editing.id; editGrant = null; grantsOpen = true; redraw(); page.querySelector(`[data-grant="${was}"]`)?.scrollIntoView({ block: "center" }); } : null });
    // each grant can be changed (its row fills the form) or removed at once, with an Undo
    const rows = list.map((g, gi) => ui.h("li", { "data-grant": g.id }, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, label(g))),
      ui.h("div", { class: "rec-sub" }, `${g.shares} ${g.kind === "option" ? `options at ${money(g.strike)}` : "units"}, from ${shortDate(g.vestStart)} over ${g.vestMonths ?? DEFAULT_GRANT.vestMonths} months`),
      ui.h("div", { class: "rec-foot" },
        ui.button(editGrant === g.id ? "Changing it below" : "Change", () => { editGrant = g.id; redraw(); const f = page.querySelector(".es-grant-form"); f?.scrollIntoView({ block: "start" }); f?.querySelector("input")?.focus({ preventScroll: true }); }, { class: "secondary small" }),
        ui.button("Remove", () => {
          // at once, with an Undo (p6-native-confirm): no browser pop-up
          if (editGrant === g.id) editGrant = null;
          pending = ui.removeWithUndo(store, (p) => { p.equity.grants = (p.equity.grants ?? []).filter((x) => x.id !== g.id); }, label(g),
            { text: `${label(g)} removed (${g.shares} ${g.kind === "option" ? "options" : "units"}).`, at: gi });
          grantsOpen = true;   // the fold stays open: the green line is in it
        }, { class: "secondary small" }))));
    const open = !list.length || editing || grantsOpen; grantsOpen = false;
    return part(ctx, { id: "grants", kind: "item", title: list.length ? "Your grants" : "Grants from your company", says: list.length ? `${list.length} grant${list.length === 1 ? "" : "s"}` : "none yet", open: !!open, card: true, body: [
      list.length ? ui.h("ul", { class: "records" }, ui.atRow(rows, rowLine?.n, rowLine?.at)) : rowLine?.n ?? null,
      ui.h("div", { class: "es-grant-form" }, list.length ? ui.h("h3", {}, editing ? `Change ${label(editing)}` : "Add another grant") : null, form)] });
  }
}
