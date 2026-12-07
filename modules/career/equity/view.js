// modules/career/equity/view.js -- DOM only. Stock from work: the stake, units vesting this year and next with the tax
// to set aside, each option grant (exercising now; for incentive options the amount that adds no alternative minimum
// tax, shared across grants, and when a sale qualifies), purchase-plan shares sold now or later; then the grants (the
// page's list: rows, or the add form while there are none) and one card of quiet rows, "The company", "Purchase-plan
// shares" and "Pay held for later" (deferred pay plans: the years each pays out and the federal tax on each payout, with
// Undo), drawn by core/ui/more.js (no hand-written <details>; opt spec 6.1, career/equity, class B; gap list next 60 #30).
import { compute, DEFAULT_GRANT, ESPP_DISCOUNT, ISO_AFTER_LEAVING, ISO_LIMIT, deferredPay, deferredLines, deferredStatus, deferredSaid, deferredFrom, DEFERRED } from "./compute.js";
import { adultsOf, holdsMoney, DEFERRED_MAX_YEARS } from "./deferred.js";
import { nameIn, nameOf, verbFor } from "../../../core/words.js";
import { taxAnswer } from "../../taxes/withholding/compute.js";
import { parts, links } from "../../../core/ui/more.js";

// the confirmation shown on the next render, and where: { text, at: "company" | "grants" | "espp" | "deferred", undo?, back? }.
// The section saved in shows it (with Undo when it has one), and a part saved in stays open (docs/OPTIONAL.md R17); no
// other part opens or shuts
let pending = null;
let editing = null;   // the grant or lot whose form is open
let editingPlan = null;   // the deferred pay plan whose form is open

const STYLE = `
.eq-root .eq-lines { list-style: none; margin: 0; padding: 0; }
.eq-root .eq-lines li { display: flex; justify-content: space-between; gap: 12px; padding: 7px 0; border-bottom: 1px solid var(--line); font-size: var(--fs-sm); }
.eq-root .eq-lines li:last-child { border-bottom: 0; }
.eq-root .eq-lines li span:last-child { white-space: nowrap; font-variant-numeric: tabular-nums; font-weight: 600; }
.eq-root .eq-say { margin: 8px 0; }
.eq-root .eq-past { color: var(--muted); }
.eq-root .field[hidden] { display: none; }
.eq-root .records li > form { margin-top: 12px; }
`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const price2 = (n) => fmt.money(n, cur, "en-US", 2);
  const pct = (x, dp = 0) => `${(x * 100).toFixed(dp)}%`;
  const today = fmt.today();
  const d = compute(plan, { today });
  const eq = plan.equity ?? {};
  const root = ui.h("div", { class: "eq-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  const said = pending; pending = null;
  const noteAt = (at) => (said && said.at === at ? ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: (r) => { pending = { text: ui.undoneWords(r, said.back), at }; } } : {}) : null);
  const shortDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const n0 = (x) => Math.round(x).toLocaleString("en-US");
  const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
  const saveEq = (msg, at, fn) => { pending = { text: msg, at }; store.update((p) => { p.equity = p.equity ?? {}; fn(p.equity); }); };
  // a removal: at once, with an Undo in the green line where it was (no browser pop-up: p5-remove-native-confirm)
  const removeEq = (msg, at, back, fn) => { const next = { text: msg, at, back }; pending = next; next.undo = ui.undoable(store, (p) => { p.equity = p.equity ?? {}; fn(p.equity); }); if (!next.undo) pending = null; };
  // an error shown next to its form, replacing any earlier one
  const formError = (form, text) => { form.querySelector(".notice.error")?.remove(); form.prepend(ui.notice("error", text)); form.scrollIntoView({ block: "start" }); };

  // Nothing added yet: the page asks first, says what adding a grant shows, and a person with no stock can skip it (uy-y6)
  if (!d.ready) root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Do you get stock from your employer?"),
    ui.h("p", { class: "lede" }, "If you do, add each grant from your stock plan's website to see when the shares become yours and their tax."),
    ui.h("a", { class: "small", href: "#/career/side-income", style: { display: "inline-flex", alignItems: "center", flexWrap: "wrap", columnGap: "0.3em", minHeight: "44px" } }, "No stock from work? ", ui.h("span", { style: { whiteSpace: "nowrap" } }, "Skip to Side income ›"))));
  for (const n of d.notes ?? []) root.append(ui.notice("info", n));
  if (d.ready && d.needsPrice) root.append(ui.notice("warn", "Type today's share price under \"The company\" below to see what your grants and shares are worth and the tax they bring."));
  if (d.esppSkipped) root.append(ui.notice("warn", `${d.esppSkipped} purchase${d.esppSkipped === 1 ? " is" : "s are"} missing a price (paid, at the offering's start or on the day bought) and ${d.esppSkipped === 1 ? "is" : "are"} left out: add ${d.esppSkipped === 1 ? "it" : "them"} under "Purchase-plan shares".`));

  if (d.ready && !d.needsPrice) {
    // the stake
    if (d.stake) {
      const ok = d.stake.level === "ok";
      root.append(ui.card(`${d.symbol || "Your company"} at ${price2(d.price)}`, ui.row(
        ui.stat("Yours now", money(d.stake.owned), "shares listed on Holdings and vested options' value"),
        ui.stat("Still to vest", money(d.stake.unvested), "if you stay"),
      ), d.stake.share !== null ? ui.h("p", { class: "eq-say" }, `${pct(d.stake.share)} of everything you have invested rides on the company${d.person ? ` that pays ${nameIn(d.person.name)}` : ""}${ok ? ": within the usual 10% for one company." : "; up to 10% is the usual limit for one company."}`) : null,
      d.stake.vestedUnits > 0 ? ui.h("p", { class: "muted small" }, "Units that have vested count here once you add their shares on Holdings (or sell them).") : null,
      ui.row(ui.h("a", { class: ok ? "btn secondary" : "btn", href: "#/investments/employer-stock" }, ok ? "Employer stock" : "How to bring it down"))));
    }

    // the stock's own set-aside is not the April bill: with the paychecks counted too, the Federal estimate's answer for this
    // year's return (round 8 review: "set aside $1,398" here while the whole return owes $6,338 in April)
    let ans = null;
    try { ans = taxAnswer(plan, { today: fmt.today() }); } catch { ans = null; }
    const wholeReturn = (year) => (!ans || ans.year !== year || ans.from === "none" ? ""
      : ans.verdict === "owe" ? ` With your pay counted too, the whole ${year} return comes to about ${money(ans.balance)} to pay in April (the Federal estimate).`
      : ans.verdict === "refund" ? ` With your pay counted too, the whole ${year} return comes out about ${money(-ans.balance)} back (the Federal estimate).`
      : ` With your pay counted too, the whole ${year} return comes out about right (the Federal estimate).`);
    // units, by the year they vest in
    for (const y of d.rsuYears) if (y.vests.length) {
      const t = y.tax;
      root.append(ui.card(`Units vesting in ${y.year}`, ui.h("ul", { class: "records" }, y.vests.map((v) => ui.h("li", { class: v.past ? "eq-past" : null },
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${shortDate(v.date)}${v.past ? " (vested)" : ""}`), ui.h("span", { class: "rec-value" }, money(v.value))),
        ui.h("div", { class: "rec-sub" }, `${n0(v.shares)} units from "${v.grant}"`)))),
      ui.h("ul", { class: "eq-lines" },
        ui.h("li", {}, ui.h("span", {}, "Taxed as pay"), ui.h("span", {}, money(t.value))),
        ui.h("li", {}, ui.h("span", {}, "Federal tax on it"), ui.h("span", {}, money(t.federal))),
        ui.h("li", {}, ui.h("span", {}, "Held back for federal tax"), ui.h("span", {}, money(t.withheldFederal))),
        // the 0.9% Medicare tax is owed on the household's pay past the line and held back on this person's pay past $200,000, so the two
        // differ (round 8 follow-up: the rows did not add up to "set aside"); shown so that tax less held back, plus this, is the figure below
        Math.abs(t.extraMedicare - t.extraWithheld) >= 1 ? ui.h("li", {}, ui.h("span", {}, `Extra 0.9% Medicare tax: ${money(t.extraMedicare)} owed, ${money(t.extraWithheld)} held back`), ui.h("span", {}, `${t.extraMedicare < t.extraWithheld ? "\u2212" : ""}${money(Math.abs(t.extraMedicare - t.extraWithheld))}`)) : null,
        ui.h("li", {}, ui.h("span", {}, `Social Security and Medicare${t.extraMedicare >= 1 ? " (0.9% included)" : ""}`), ui.h("span", {}, money(t.payroll - (t.selfEmployment || 0)))),
        // with a business, these units fill the Social Security limit its owner pays on, so the business's own tax changes (usually falls)
        Math.abs(t.selfEmployment || 0) >= 1 ? ui.h("li", {}, ui.h("span", {}, "Your business's self-employment and Medicare tax changes by"), ui.h("span", {}, `${t.selfEmployment < 0 ? "\u2212" : ""}${money(Math.abs(t.selfEmployment))}`)) : null,
        t.state > 0 ? ui.h("li", {}, ui.h("span", {}, "State tax"), ui.h("span", {}, money(t.state))) : null),
      ui.h("p", { class: "eq-say" }, `${t.gap > 50 ? `Set aside about ${money(t.gap)} more for the tax return: what is held back falls short of your rate.` : t.gap < -50 ? `What is held back is about ${money(-t.gap)} more than the tax: a refund, or less to set aside elsewhere.` : "What is held back about covers the tax."}${wholeReturn(y.year)}`),
      ui.h("p", { class: "muted small" }, `At today's price; the real value is the price on each vest day. For federal tax the employer holds back 22% of the value (37% above ${money(1000000)} in a year), whatever your own rate.${y.estimated ? ` The IRS has not published ${y.year}'s tax tables yet, so ${y.year}'s figures use the latest ones raised for inflation.` : ""}`)));
    }

    // the room before the alternative minimum tax, once for all incentive options
    const isos = d.options.filter((o) => o.iso && o.iso.shares > 0 && o.spreadEach > 0);
    if (isos.length) root.append(ui.card("Incentive options this year", ui.h("p", { class: "eq-say" }, ui.h("b", {}, isos[0].iso.unlimited ? "You can exercise all of them this year without the alternative minimum tax." : `You can exercise options worth up to ${money(d.isoRoom)} over their cost this year without the alternative minimum tax.`)),
      isos.length > 1 ? ui.h("ul", { class: "eq-lines" }, isos.map((o) => ui.h("li", {}, ui.h("span", {}, o.name), ui.h("span", {}, `${n0(o.iso.roomShares)} of ${n0(o.iso.shares)}`)))) : null,
      ui.h("p", { class: "muted small" }, "The room is counted with this year's pay and the units vesting this year, grant by grant from the oldest.")));
    if (d.isoOver.length) root.append(ui.notice("info", `More than ${money(ISO_LIMIT)} of incentive options (counted at the price you pay) ${d.isoOver.every((x) => x.year < d.year) ? "vested" : "vest"} in ${list(d.isoOver.map((x) => String(x.year)))}; the part over ${money(ISO_LIMIT)} in each year is taxed like nonqualified options.`));

    // options
    for (const o of d.options) {
      const card = ui.card(o.name);
      if (o.vested === 0) {
        card.append(ui.h("p", {}, o.next ? `None can be bought yet: the first ${n0(o.next.shares)} vest on ${shortDate(o.next.date)}, at ${price2(o.strike)} each.` : `None can be bought yet.`));
        if (o.expires) card.append(ui.h("p", { class: "muted small" }, `They end on ${shortDate(o.expires)}.`));
        root.append(card); continue;
      }
      card.append(ui.h("ul", { class: "eq-lines" },
        ui.h("li", {}, ui.h("span", {}, `Vested: ${n0(o.vested)} options at ${price2(o.strike)}`), ui.h("span", {}, `${money(o.spread)} over cost`)),
        o.unvested ? ui.h("li", {}, ui.h("span", {}, "Still to vest"), ui.h("span", {}, n0(o.unvested))) : null,
        ui.h("li", {}, ui.h("span", {}, "Buying the vested ones costs"), ui.h("span", {}, money(o.cost)))));
      if (o.spreadEach <= 0) card.append(ui.h("p", { class: "eq-say" }, `The share price is at or under the ${price2(o.strike)} you would pay: nothing to gain by exercising now.`));
      else {
        if (o.iso && o.iso.shares > 0) {
          const s = o.iso;
          card.append(ui.h("p", {}, s.amtAll > 0.5 ? `All ${n0(s.shares)} incentive options would add about ${money(s.amtAll)} of the alternative minimum tax; most of that comes back as a credit in later years.` : `All ${n0(s.shares)} incentive options add none of it this year.`),
            ui.h("p", {}, `If you buy them today, keep the shares past ${shortDate(s.holdUntil)} (more than a year after buying and two after the grant) and the whole gain is taxed at the lower long-term rates. Sold sooner, the ${money(s.spread)} is taxed as wages: about ${money(s.sameYearTax.total)}.`));
        }
        if (o.nso) card.append(ui.h("p", { class: "eq-say" }, `${o.type === "iso" ? `${n0(o.nsoShares)} of them are over the ${money(ISO_LIMIT)}-a-year rule and count as nonqualified: buying` : "Buying all of them"} now makes ${money(o.nso.value)} of pay: about ${money(o.nso.owed)} in tax, ${money(o.nso.withheld)} of it held back.`));
        card.append(ui.h("p", { class: "muted small" }, o.type === "iso"
          ? `Incentive options pay no Social Security or Medicare. They must be bought within ${ISO_AFTER_LEAVING} months of leaving the job to stay incentive options${o.expires ? `, and they end on ${shortDate(o.expires)}` : ""}.`
          : `The gain after buying is taxed when the shares are sold (long-term after more than a year).${o.expires ? ` They end on ${shortDate(o.expires)}.` : ""}`));
      }
      root.append(card);
    }

    // purchase-plan shares
    if (d.espp.length) root.append(ui.card("Shares from the purchase plan", ui.h("ul", { class: "records" }, d.espp.map((e) => ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${n0(e.shares)} shares bought ${shortDate(e.purchaseDate)}`), ui.h("span", { class: "rec-value" }, money(e.now.proceeds))),
      ui.h("div", { class: "rec-sub" }, `Worth ${money(e.now.proceeds)} today. ${e.now.qualifying ? `A qualifying sale now: about ${money(e.taxNow.total)} in tax.` : `Sold now: about ${money(e.taxNow.total)} in tax. From ${shortDate(e.now.qualifiesOn)}: about ${money(e.taxAtQualifying.total)}${e.wait > 0.5 ? `, ${money(e.wait)} less if the price holds` : ""}.`}`),
      ui.h("div", { class: "rec-foot" }, ui.button("Edit", () => { editing = e.id; drawLots(); openPart("espp"); }, { class: "secondary small" }), ui.button("Remove", () => { removeEq(`${Number(e.shares) > 0 ? `${n0(e.shares)} shares bought ${shortDate(e.purchaseDate)}` : "The shares"} removed.`, "espp", `The ${Number(e.shares) > 0 ? `${n0(e.shares)} shares bought ${shortDate(e.purchaseDate)}` : "shares"} are back.`, (q) => { q.espp = (q.espp ?? []).filter((x) => x.id !== e.id); }); }, { class: "secondary small" }))))),
      ui.h("p", { class: "muted small" }, "Waiting for a qualifying sale (more than two years after the offering began, and more than one after buying) taxes less of the gain as pay, but leaves the money on one company for longer.")));
  }

  // the grants: the page's list. While there are none the add form is open (R20) and its button is the page's one filled
  // button; with grants, each row's Edit opens its form in place and "+ Add another grant" folds the add form
  const grants = eq.grants ?? [];
  const kindOf = (g) => (g.kind === "option" ? (g.optionType === "iso" ? "iso" : "nso") : "rsu");
  // a grant with no name of its own is titled by its kind, short (the list's long words are for choosing)
  const ROW_TITLE = { rsu: "Restricted stock units", nso: "Nonqualified options", iso: "Incentive options" };
  const KIND = [{ value: "rsu", label: "Shares you get over time (restricted stock units, RSUs)" }, { value: "nso", label: "The right to buy shares at a set price (nonqualified options)" }, { value: "iso", label: "The right to buy shares at a set price, with special tax rules (incentive options)" }];
  // the boxes most grants need first; the name and the vesting pattern (usually the plan's usual one, prefilled) under
  // "More details (optional)" (R21)
  const grantFields = [
    { key: "kind", label: "Kind", type: "select", options: KIND, help: "Units become your shares on set dates (they vest); options are the right to buy at a set price." },
    { key: "shares", label: "Units or options granted", type: "number", min: 1, step: "1", required: true, placeholder: "e.g. 400" },
    { key: "strike", label: "Options: the price you pay per share", type: "money", min: 0 },
    { key: "granted", label: "Grant date", type: "date", required: true, help: "A lower-tax sale counts its two years from this date." },
    { key: "name", label: "Name", type: "text", placeholder: "e.g. 2026 new-hire grant", more: true },
    { key: "vestStart", label: "Vesting starts", type: "date", help: "If blank: the grant date", more: true },
    { key: "vestMonths", label: "Vests over (months)", type: "number", min: 1, max: 120, step: "1", help: `If blank: ${DEFAULT_GRANT.vestMonths}, the usual`, more: true },
    { key: "cliffMonths", label: "First part vests after (months)", type: "number", min: 0, max: 60, step: "1", help: `months before the first shares vest (the "cliff"); 0 if none. If blank: ${DEFAULT_GRANT.cliffMonths}`, more: true },
    { key: "every", label: "Then every (months)", type: "number", min: 1, max: 12, step: "1", help: `If blank: ${DEFAULT_GRANT.every}`, more: true },
  ];
  const grantForm = (g) => {
    // a new grant starts with nothing in its optional boxes, so "More details (optional)" opens short; blank vesting
    // boxes save the usual pattern (DEFAULT_GRANT), as their help says
    const form = ui.form(grantFields, g ? { ...g, kind: kindOf(g) } : { kind: "rsu" }, (v) => {
      if (!(v.shares > 0) || !v.granted) return formError(form, "Type how many units or options, and the grant date.");
      if (v.kind !== "rsu" && !(v.strike > 0)) return formError(form, "Type the price you pay per share for these options.");
      const item = { kind: v.kind === "rsu" ? "rsu" : "option", optionType: v.kind === "rsu" ? null : v.kind, name: String(v.name ?? "").trim(), granted: v.granted, vestStart: v.vestStart || v.granted, shares: Math.floor(v.shares), strike: v.kind === "rsu" ? null : v.strike, vestMonths: v.vestMonths ?? DEFAULT_GRANT.vestMonths, cliffMonths: v.cliffMonths ?? DEFAULT_GRANT.cliffMonths, every: v.every ?? DEFAULT_GRANT.every };
      editing = null;
      saveEq(g ? "Grant saved." : "Grant added.", "grants", (q) => { q.grants = q.grants ?? []; if (g) Object.assign(q.grants.find((x) => x.id === g.id) ?? {}, item); else q.grants.push({ id: ui.uid(), ...item }); });
    }, { submitLabel: g ? "Save the grant" : "Add the grant", onCancel: g ? () => { editing = null; drawGrants(); } : null });
    // the price paid per share is asked only for options (it showed under the default kind, units, which have none)
    const kindBox = form.querySelector('[name="kind"]'), strikeAt = form.querySelector('[name="strike"]')?.closest(".field");
    const showStrike = () => { if (!strikeAt) return; if (kindBox?.value === "rsu") strikeAt.setAttribute("hidden", ""); else strikeAt.removeAttribute("hidden"); };
    kindBox?.addEventListener("change", showStrike);
    showStrike();
    return form;
  };
  const grantBody = ui.h("div", {});
  const addGrant = () => {
    if (!grants.length) return grantForm(null);
    const box = ui.h("div", {});
    const b = ui.button("+ Add another grant", () => { b.remove(); box.append(grantForm(null)); }, { class: "secondary" });
    box.append(ui.row(b));
    return box;
  };
  const drawGrants = () => grantBody.replaceChildren(...[noteAt("grants"), grants.length ? ui.h("ul", { class: "records" }, grants.map((g) => ui.h("li", {},
    ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, g.name || ROW_TITLE[kindOf(g)]), ui.h("span", { class: "rec-value" }, n0(g.shares))),
    ui.h("div", { class: "rec-sub" }, `${kindOf(g) === "rsu" ? "Units" : `${kindOf(g) === "iso" ? "Incentive" : "Nonqualified"} options at ${price2(g.strike ?? 0)}`}, vesting from ${g.vestStart ? shortDate(g.vestStart) : "?"} over ${g.vestMonths ?? DEFAULT_GRANT.vestMonths} months`),
    editing === g.id ? grantForm(g) : ui.h("div", { class: "rec-foot" }, ui.button("Edit", () => { editing = g.id; drawGrants(); }, { class: "secondary small" }), ui.button("Remove", () => { removeEq(`${g.name ? `The grant “${g.name}”` : "The grant"} removed.`, "grants", `${g.name ? `The grant “${g.name}”` : "The grant"} is back.`, (q) => { q.grants = (q.grants ?? []).filter((x) => x.id !== g.id); }); }, { class: "secondary small" }))))) : null, addGrant()].filter(Boolean));
  drawGrants();
  root.append(ui.card("Grants", grantBody));

  // the company: one quiet row, open while something on the page needs its price (R9: the box the answer needs is in sight)
  const adults = (plan.household?.people ?? []).filter((p) => p.role !== "dependent");
  let coForm = null;
  const coFields = [
    { key: "symbol", label: "Company stock symbol", type: "text", placeholder: "e.g. ACME", help: "The letters its shares trade under, as your stock plan's website shows them." },
    { key: "price", label: "Price of one share today", type: "money", min: 0, help: "Every figure on this page is worked at this price: update it now and then. A newer price on Holdings is used instead." },
    adults.length > 1 ? { key: "personId", label: "Who works there", type: "select", options: [{ value: "", label: "Whoever has a salary" }, ...adults.map((p) => ({ value: p.id, label: p.name || "Someone" }))] } : null,
  ].filter(Boolean);
  coForm = ui.form(coFields, { symbol: eq.symbol ?? "", price: eq.price ?? null, personId: eq.personId ?? "" }, (v) => {
    // Save with nothing typed on a first visit said "Saved." and saved nothing (stress test F5, 2026-11-11)
    if (!String(v.symbol ?? "").trim() && !(v.price > 0) && !eq.symbol && !(eq.price > 0)) { formError(coForm, v.price === null ? "Type the stock symbol or today's share price first." : "The share price must be more than $0. Type today's price, or the stock symbol."); coForm.querySelector("input")?.focus(); return false; }
    saveEq("Saved.", "company", (q) => { q.symbol = String(v.symbol ?? "").trim().toUpperCase(); if (v.price !== null && v.price !== q.price) q.priceAsOf = today; q.price = v.price; if (v.personId !== undefined) q.personId = v.personId; });
  }, { submitLabel: "Save" });
  // while the grant form is open (no grants yet) its button is the page's one filled button: this Save is outlined
  if (!grants.length) coForm.querySelector?.('[type="submit"]')?.classList?.add("secondary");
  // the forms in the other rows are outlined while the grant form or the company's price is the page's one filled button
  // (opening "Purchase-plan shares" beside the grant form showed two)
  const outlineRows = !grants.length || (d.ready && d.needsPrice);
  const outlined = (form) => { if (outlineRows) form.querySelector?.('[type="submit"]')?.classList?.add("secondary"); return form; };
  const priced = d.ready && d.price > 0;

  // purchase-plan shares: the add form while there are none, else "+ Add more shares"; Edit on a row above opens this row
  const lots = eq.espp ?? [];
  const lotFields = [
    { key: "offeringDate", label: "Offering period began", type: "date" },
    { key: "purchaseDate", label: "Bought on", type: "date" },
    { key: "shares", label: "Shares bought", type: "number", min: 0, step: "any" },
    { key: "price", label: "Price paid per share", type: "money", min: 0 },
    { key: "fmvOffering", label: "Share price when the offering began", type: "money", min: 0 },
    { key: "fmvPurchase", label: "Share price on the day you bought", type: "money", min: 0 },
    { key: "discount", label: "The plan's discount", type: "percent", min: 0, max: 15, help: "usually 15", more: true },
  ];
  const lotForm = (l) => {
    const form = ui.form(lotFields, l ?? { discount: ESPP_DISCOUNT }, (v) => {
      if (!(v.shares > 0) || !v.offeringDate || !v.purchaseDate || v.price === null || v.fmvOffering === null || v.fmvPurchase === null) return formError(form, "Type the shares, the dates and the three prices: they are on the plan's statement.");
      editing = null;
      saveEq(l ? "Shares saved." : "Shares added.", "espp", (q) => { q.espp = q.espp ?? []; if (l) Object.assign(q.espp.find((x) => x.id === l.id) ?? {}, v); else q.espp.push({ id: ui.uid(), ...v }); });
    }, { submitLabel: l ? "Save" : "Add the shares", onCancel: l ? () => { editing = null; drawLots(); } : null });
    return outlined(form);
  };
  const lotBody = ui.h("div", {});
  function drawLots() {
    const lotEdit = lots.find((l) => l.id === editing);
    if (lotEdit) return lotBody.replaceChildren(lotForm(lotEdit));
    if (!lots.length) return lotBody.replaceChildren(lotForm(null));
    const b = ui.button("+ Add more shares", () => { b.remove(); lotBody.append(lotForm(null)); }, { class: "secondary" });
    lotBody.replaceChildren(ui.row(b));
  }
  drawLots();

  // pay held for later: deferred pay plans from work, a list kept in its own quiet row (gap list, next 60, item 30)
  const year = Number(today.slice(0, 4));
  const planList = (Array.isArray(eq.deferred) ? eq.deferred : []).filter(holdsMoney);
  const dd = d.deferred ?? null;
  const people = adultsOf(plan);
  const ownerFor = (entry) => people.find((x) => x.id === (entry?.personId || eq.personId)) ?? people.find((x) => x.role === "self") ?? people[0] ?? null;
  // "from leaving work" names whose plan it is, with the year when known; with two adults it follows "Whose plan"
  const atWords = (who) => `The year ${nameIn(who?.name)} ${verbFor(who?.name, "stops", "stop")} work${who?.stopYear ? ` (${who.stopYear})` : ""}`;
  const deferredFields = (entry) => {
    const at = atWords(ownerFor(entry));
    // a last year saved before this year saves again as it is (the box's own floor would refuse it)
    const kept = Number(entry?.untilYear);
    const floor = entry?.untilYear !== null && entry?.untilYear !== undefined && Number.isInteger(kept) && kept < year ? kept : year;
    const ys = Array.from({ length: 46 }, (_, i) => year + i);
    if (Number.isFinite(Number(entry?.startYear)) && entry.startYear !== null && !ys.includes(Number(entry.startYear))) ys.unshift(Number(entry.startYear));
    return [
      { key: "name", label: "Name", type: "text", placeholder: "e.g. 2026 deferral" },
      { key: "balance", label: "What is in it now", type: "money", min: 0, help: "On the plan's latest statement." },
      { key: "yearly", label: "What you put in each year", type: "money", min: 0, help: "From next year on. Leave it empty if nothing more goes in." },
      { key: "years", label: "Paid out over (years)", type: "number", min: 1, max: DEFERRED_MAX_YEARS, step: "1", help: "Empty or 1: all of it in one year. 5: five yearly parts." },
      { key: "startYear", label: "Starts paying", type: "select", options: [{ value: "leave", label: at }, ...ys.map((y) => ({ value: String(y), label: String(y) }))] },
      { key: "untilYear", label: "Last year you put pay in", type: "number", min: floor, max: year + 60, step: "1", help: "Empty: every year until it starts paying.", more: true },
      { key: "growth", label: "Grows each year, after prices rise", type: "percent", min: -10, max: 15, help: "Empty: 0%, it only keeps up with prices.", more: true },
      people.length > 1 ? { key: "personId", label: "Whose plan", type: "select", options: people.map((x) => ({ value: x.id, label: x.name || "Someone" })), more: true } : null,
    ].filter(Boolean);
  };
  const planForm = (entry) => {
    const values = entry ? { ...entry, startYear: entry.startYear === null || entry.startYear === undefined ? "leave" : String(entry.startYear), personId: entry.personId || ownerFor(entry)?.id || "" } : { startYear: "leave", personId: ownerFor(null)?.id ?? "" };
    const form = ui.form(deferredFields(entry), values, (v) => {
      const r = deferredFrom(v, { year, kept: entry?.untilYear ?? null });
      if (r.error) return ui.fieldError(form.querySelector(`[name="${r.error}"]`), r.words);
      const id = entry?.id ?? ui.uid();
      const item = { id, ...r.entry };
      const list = Array.isArray(eq.deferred) ? eq.deferred : [];
      const nextList = entry ? list.map((x) => (x.id === id ? item : x)) : [...list, item];
      // the green line names the new answer (R7): the plan's payouts and their tax, worked on the plan as saved
      const pd = deferredPay({ ...plan, equity: { ...eq, deferred: nextList } }, { today })?.plans.find((x) => x.id === id);
      editingPlan = null;
      const next = { text: pd ? (entry ? deferredSaid.saved(pd, money) : deferredSaid.added(pd, money)) : entry ? "Saved." : "Added.", at: "deferred", back: entry ? deferredSaid.saveUndone(item.name) : deferredSaid.addUndone(item.name) };
      pending = next;
      next.undo = ui.undoable(store, (q) => { q.equity = q.equity ?? {}; const cur = Array.isArray(q.equity.deferred) ? q.equity.deferred : []; q.equity.deferred = entry ? cur.map((x) => (x.id === id ? item : x)) : [...cur, item]; });
    }, { submitLabel: entry ? "Save the plan" : "Add the plan", onCancel: entry ? () => { editingPlan = null; drawPlans(); } : null });
    const whose = form.querySelector('[name="personId"]'), leave = form.querySelector('[name="startYear"]')?.querySelector("option");
    whose?.addEventListener("change", () => { if (leave) leave.textContent = atWords(people.find((x) => x.id === whose.value)); });
    return outlined(form);
  };
  // at once (no pop-up: p5-remove-native-confirm); one change Undo takes back
  const removePlan = (entry) => {
    const next = { text: deferredSaid.removed(entry.name), at: "deferred", back: deferredSaid.removeUndone(entry.name) };
    pending = next;
    next.undo = ui.undoable(store, (q) => { if (!Array.isArray(q.equity?.deferred)) return; q.equity.deferred = q.equity.deferred.filter((x) => x.id !== entry.id); });
  };
  const planBody = ui.h("div", { style: { display: "grid", gap: "12px" } });
  // the green line goes once a plan's form opens for editing: its Undo would take back the add or save of the plan being edited
  let planNote = true;
  function drawPlans() {
    const h = ui.h;
    const note = planNote ? noteAt("deferred") : null;
    if (!planList.length) return planBody.replaceChildren(...[note, h("p", {}, DEFERRED.intro), planForm(null), h("p", { class: "muted small" }, DEFERRED.risk)].filter(Boolean));
    const rows = (dd?.plans ?? []).map((pd) => {
      const entry = planList.find((x) => x.id === pd.id) ?? pd;
      return h("li", {},
        h("div", { class: "rec-head" }, h("span", { class: "rec-title" }, pd.name || DEFERRED.title), h("span", { class: "rec-value" }, money(pd.placed ? pd.total : Number(entry.balance) || 0))),
        ...deferredLines(pd, money, year).map((t) => h("div", { class: "rec-sub" }, t)),
        editingPlan === pd.id ? planForm(entry) : h("div", { class: "rec-foot" },
          // not counted until its owner's birth date says when it pays: the way there
          pd.placed ? null : h("a", { class: "btn secondary small", href: "#/household/people" }, `Add ${nameOf(pd.owner?.name)} birth date`),
          ui.button("Edit", () => { editingPlan = pd.id; planNote = false; drawPlans(); }, { class: "secondary small", "aria-label": `Edit ${pd.name || "the plan"}` }),
          ui.button("Remove", () => removePlan(entry), { class: "secondary small", "aria-label": `Remove ${pd.name || "the plan"}` })));
    });
    const box = h("div", {});
    const add = ui.button("+ Add another plan", () => { add.remove(); box.append(planForm(null)); }, { class: "secondary" });
    box.append(ui.row(add));
    // what Will the money last? does with them, once a plan has a year to pay in
    const placed = (dd?.plans ?? []).some((x) => x.placed);
    planBody.replaceChildren(...[note, h("ul", { class: "records" }, rows), h("p", { class: "muted small" }, DEFERRED.how), h("p", { class: "muted small" }, DEFERRED.risk), placed ? h("p", { class: "muted small" }, DEFERRED.retirement) : null, box].filter(Boolean));
  }
  drawPlans();

  const partsCard = parts(ctx,
    { id: "company", kind: "own", title: "The company", says: priced ? `${d.symbol || "a share"} at ${price2(d.price)}` : "", missing: !priced,
      open: (d.ready && d.needsPrice) || said?.at === "company" || undefined, holds: coFields.map((f) => f.key), body: [noteAt("company"), coForm] },
    { id: "espp", kind: "own", title: "Purchase-plan shares", says: lots.length ? `${lots.length} purchase${lots.length === 1 ? "" : "s"}` : "none",
      open: said?.at === "espp" || undefined, holds: lotFields.map((f) => f.key),
      body: [noteAt("espp"), ui.h("p", { class: "muted small" }, "Each purchase is on the plan's statement (Form 3922 after the year ends)."), lotBody] },
    { id: "deferred", kind: "own", title: DEFERRED.title, says: deferredStatus(dd), open: said?.at === "deferred" || undefined,
      holds: ["balance", "yearly", "years", "startYear", "untilYear", "growth"], body: planBody });
  root.append(partsCard);
  // Edit on a purchase above: its row opens with the form, under the top bar (nothing else opens or shuts)
  function openPart(id) {
    const el = partsCard?.querySelector?.(`details[data-part="${id}"]`);
    if (!el) return;
    el.open = true;
    (ui.reveal ?? ((x) => x.scrollIntoView?.({ block: "start" })))(el, { block: "start" });
  }
  root.append(links(ctx, [
    { href: "#/investments/employer-stock", ask: "How much rides on one company?", says: "Employer stock" },
    { href: "#/career/benefits", ask: "What else does work give you?", says: "Work benefits" },
    { href: "#/taxes/capital-gains", ask: "What is the tax on a sale?", says: "Capital gains" },
  ]));
}
