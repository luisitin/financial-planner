// modules/estate/gifting/view.js -- DOM only. The yearly tax-free amount, the gifts you plan or have
// made against it (what needs a gift tax return), the five-year 529 front-load, and one form to add or
// change a gift.
import { compute, KINDS } from "./compute.js";
import { SUPERFUND_YEARS, FIRST_YEAR } from "./data/transfer-tax.js";
import { isYou, nameIn, NamesIn } from "../../../core/words.js";
import { part, links } from "../../../core/ui/more.js";

let pending = null;   // the confirmation shown on the next render

const STYLE = `
.gf-root .gf-list { list-style: none; margin: 0; padding: 0; }
.gf-root .gf-list li { display: flex; gap: 12px; padding: 11px 0; border-bottom: 1px solid var(--line); cursor: pointer; }
.gf-root .gf-list li:last-child { border-bottom: 0; }
.gf-root .gf-body { flex: 1; min-width: 0; }
.gf-root .gf-t { font-weight: 600; }
.gf-root .gf-d { color: var(--text-2); font-size: var(--fs-sm); }
.gf-root .gf-v { flex: none; white-space: nowrap; text-align: right; }
.gf-root .gf-over { color: var(--warn); }
`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const d = compute(plan, { today: fmt.today() });
  const root = ui.h("div", { class: "gf-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  let editing = null;
  const out = ui.h("div");
  // a removal carries its Undo and stays until the next change (p10-02); other lines go after 4 seconds
  if (pending) { const said = pending; pending = null; const n = said.notice ? said.notice((t) => { pending = t; }) : ui.notice("ok", said); out.append(n); if (!said.notice) setTimeout(() => n.remove(), 4000); }

  // simple first (um m5, p10-05): the yearly amount in one sentence a person can act on; the bigger-gift rules (the gift tax
  // return, the lifetime exemption, school and medical bills, the 529 front-load) one quiet tap away, the words unchanged
  const each = d.couple ? `each of you can give ${money(d.annualExclusion)} to as many people as you like (${money(d.annualExclusion * 2)} together)` : `you can give ${money(d.annualExclusion)} to as many people as you like`;
  const intro = ui.h("section", { class: d.count ? "card" : "card accent hero" },
    d.count ? null : ui.h("h1", {}, "Giving while you are alive"),
    ui.h("p", { class: d.count ? "" : "lede" }, `In ${d.year} ${each}, with no tax and no paperwork.`),
    ui.h("div", { class: "folds" }, part(ctx, { id: "rules", kind: "item", title: "Bigger gifts and school bills", says: "3 rules", body: [
      ui.h("p", {}, `Above that you file a gift tax return (Form 709), but you owe no tax: the extra only uses up part of your ${money(d.lifetimeExclusion)} lifetime exemption.`),
      ui.h("p", {}, "School tuition and medical bills paid straight to the school or the hospital do not count at all."),
      ui.h("p", {}, `A 529 college plan can take ${SUPERFUND_YEARS} years of gifts at once: up to ${money(d.superfund.perGiver)} from one giver${d.couple ? `, ${money(d.superfund.couple)} from a couple` : ""}, per child, counted as one-fifth each year.`),
      // uz z5 (p10-05): with gifts the lifetime exemption left moves here, out of the first view (it is not a rule: the status stays "3 rules")
      d.count && d.givers.length ? ui.h("p", {}, `Lifetime exemption left: ${money(Math.min(...Object.values(d.lifetimeLeft)))}${d.couple ? ", the lower of yours" : ""}.`) : null,
    ].filter(Boolean) })));
  // nothing on file: the rules card leads, the form under it; with gifts the answer leads (heroOf), then the list, and the rules card goes last
  const hero = d.count ? heroOf(d, money, () => ui.reveal(returnsCard), ui) : null;
  root.append(d.count ? hero.el : intro);
  for (const w of d.warnings) root.append(ui.notice("warn", w));
  for (const n of d.notes) root.append(ui.notice("info", n));

  let returnsCard = null;
  if (d.count) {
    const list = ui.h("ul", { class: "gf-list" }, [...d.gifts].sort((a, b) => a.year - b.year).map((g) => {
      const overRows = d.byYear.filter((b) => g.years.includes(b.year)).flatMap((b) => b.rows.filter((r) => r.over > 0 && r.to.toLowerCase() === String(g.to ?? "").trim().toLowerCase() && g.givers.some((f) => f.id === r.giverId)).map((r) => `${isYou(r.giverName) ? "you are" : nameIn(r.giverName)} ${money(r.over)} over in ${b.year}`));
      return ui.h("li", { role: "button", tabindex: "0", onClick: () => { editing = (plan.estate.gifts ?? []).find((y) => y.id === g.id); drawForm(true); formHost.scrollIntoView({ behavior: "smooth", block: "start" }); }, onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } } },
        ui.h("div", { class: "gf-body" }, ui.h("div", { class: "gf-t" }, `${g.to || "Someone"}: ${KINDS[g.kind] ?? KINDS.cash}`),
          ui.h("div", { class: "gf-d" }, [NamesIn(g.givers.map((f) => f.name)) + (g.splitByElection ? " (split, as every gift that year)" : ""), g.spread > 1 ? `${g.year} to ${g.year + g.spread - 1}, spread over ${g.spread} years` : String(g.year)].join(" · ")),
          overRows.length ? ui.h("div", { class: "gf-d gf-over" }, `Gift tax return: ${overRows.join("; ")}`) : null),
        ui.h("div", { class: "gf-v" }, money(g.amount)));
    }));
    root.append(ui.card("Your gifts", ui.h("p", { class: "muted small" }, "Tap a gift to change it."), list));
    const returns = d.byYear.filter((b) => b.needs709);
    // the gifts entered "from both" in a year, by whom they go to: the ones to change for a year that needs no return
    const bothTo = (year, short = false) => { const to = [...new Set((plan.estate?.gifts ?? []).filter((g) => g.from === "both" && Number(g.year) === year).map((g) => g.to || "someone"))]; const names = to.length > 1 ? `${to.slice(0, -1).join(", ")} and ${to[to.length - 1]}` : to[0]; return short ? `the gift${to.length > 1 ? "s" : ""} to ${names}` : `the gift${to.length > 1 ? "s" : ""} to ${names} ${to.length > 1 ? "are" : "is"}`; };
    // uz z5 (p10-05): the lifetime exemption line names only the givers whose gifts use some of it, and is left out when none does
    const using = d.givers.filter((g) => d.lifetimeUsed[g.id] > 0);
    if (returns.length) root.append(returnsCard = ui.card("Gift tax returns to file", ui.h("ul", {}, returns.map((b) => ui.h("li", {}, `${b.year}: Form 709 by April 15, ${b.year + 1}${b.overTotal ? ` (${money(b.overTotal)} over the yearly limit, from the lifetime exemption)` : b.splitOnly ? `, only because ${bothTo(b.year)} entered as from both of you. Entered as from one of you, no form is needed: tap ${bothTo(b.year, true)} and change From.` : " (to split gifts or spread a 529; no tax)"}`))),
      using.length ? ui.h("p", { class: "muted small" }, `Lifetime exemption these gifts use: ${using.map((g) => `${nameIn(g.name)} ${money(d.lifetimeUsed[g.id])}`).join(", ")}.`) : null));
  }

  // add or change a gift
  const formHost = ui.h("div");
  const fields = [
    { key: "to", label: "To whom", type: "text", required: true, placeholder: "e.g. Cy" },
    { key: "amount", label: "Amount", type: "money", required: true, min: 1, max: 1e9 },
    { key: "year", label: "Year", type: "number", min: FIRST_YEAR, max: 2100, step: "1", help: `${FIRST_YEAR} or later` },
    // ur r3: no From box while the plan has no people (a list with nothing to pick); one adult or more, it is there
    d.givers.length ? { key: "from", label: "From", type: "select", options: [...d.givers.map((g) => ({ value: g.id, label: g.name })), ...(d.couple ? [{ value: "both", label: "Both of us, split half each (needs a gift tax return)" }] : [])], help: d.couple ? "Pick who gives it. Splitting a gift between you matters only above one person's yearly limit." : null } : null,
    // to whom, how much, when and from whom open, with Add on the first screen at 390 px (docs/OPTIONAL.md R20: at most five);
    // what it is (money unless picked), the 529 tick and the notes wait under "More details (optional)"
    { key: "kind", label: "What", type: "select", options: Object.entries(KINDS).map(([value, label]) => ({ value, label })), more: true },
    { key: "superfund", label: `529 only: spread it over ${SUPERFUND_YEARS} years (front-load)`, type: "checkbox", more: true },
    { key: "notes", label: "Notes", type: "textarea", rows: 2, more: true },
  ].filter(Boolean);
  const drawForm = (open = !d.count) => {
    formHost.innerHTML = "";
    if (!open && !editing) { formHost.append(ui.button("+ Add another gift", () => drawForm(true), { class: "secondary" })); return; }
    const values = editing ? { ...editing } : { year: d.year, from: d.givers[0]?.id ?? "", kind: "cash", superfund: false };
    // append() writes a null as the text "null": only real elements go in. A new gift opens with "More details (optional)" shut
    // (its Money is the page's default, not a choice: moreHeld); a gift being changed opens it when a box there holds something
    // (the kit; Money is not the list's first, as "529" sorts first), and a 529 spread over five years always (moreOpen)
    formHost.append(...[ui.h("h2", {}, editing ? `Change the gift to ${editing.to}` : "Add a gift"), ui.form(fields, values, (v) => {
      const clean = { to: v.to.trim(), amount: v.amount, year: v.year ?? d.year, from: d.givers.length ? (v.from ?? "") : (editing?.from ?? ""), kind: v.kind, superfund: v.kind === "529" && !!v.superfund, notes: v.notes ?? "" };
      if (!clean.to || !(clean.amount > 0)) return false;
      pending = editing ? "Changes saved." : `Gift to ${clean.to} added.`;
      const id = editing?.id;
      store.update((p) => {
        p.estate = p.estate ?? { documents: [], beneficiaries: [] }; p.estate.gifts = p.estate.gifts ?? [];
        if (id) { const i = p.estate.gifts.findIndex((x) => x.id === id); if (i >= 0) p.estate.gifts[i] = { ...p.estate.gifts[i], ...clean }; }
        else p.estate.gifts.push({ id: ui.uid(), ...clean });
      });
      editing = null;
    }, { submitLabel: editing ? "Save changes" : "Add gift", resetAfter: !editing, moreOpen: editing?.superfund || undefined, moreHeld: editing ? undefined : false, onCancel: (editing || d.count) ? () => { editing = null; drawForm(false); } : null }),
    editing ? ui.h("p", { style: { marginTop: "12px" } }, ui.button("Remove this gift", () => {
      // at once, with an Undo (p10-02): the green line names the gift
      const id = editing.id, to = editing.to; editing = null;
      pending = ui.removeWithUndo(store, (p) => { p.estate.gifts = (p.estate.gifts ?? []).filter((x) => x.id !== id); }, `The gift to ${to}`, { text: `The gift to ${to} removed.` });
    }, { class: "danger" })) : null].filter(Boolean));
  };
  drawForm();
  root.append(ui.card(null, out, formHost));
  if (d.count) root.append(intro);
  // ur r3 (p10-11): "More on this" in the one shape, a question and the page's name, still the last card
  root.append(ui.h("div", {}, links(ctx, [
    // uz z5: the hero's own filled button is never repeated here (with gifts and no return the Estate tax row is the hero's)
    hero?.estateTax ? null : { href: "#/estate/estate-tax", ask: "Could your estate owe estate tax?", says: "Estate tax" },
    { href: "#/goals/education", ask: "What will college cost?", says: "Education (529)" },
  ])));
}

/** With gifts on file (uz z5, p10-05, p10-01): the answer in words and one filled button. Read from compute()'s fields only:
 * no year needs a return, a year needs a gift tax return (Form 709) but no tax, a return only because the gifts are split,
 * or a lifetime exemption used up. The yearly limit is per person given to, per giver: never a household total.
 * -> { state, title, lede, estateTax (true when the button is Estate tax's), el }. */
export function giftingHero(d, money) {
  const b = d.byYear.find((x) => x.needs709);
  const spent = Object.values(d.lifetimeLeft).some((v) => v <= 0) && d.givers.length > 0;
  if (spent) return { state: "spent", title: "Your gifts go past the lifetime exemption: gift tax may be due", lede: `Above the ${money(d.lifetimeExclusion)} lifetime exemption a giver owes gift tax; it is worked out on the gift tax return (Form 709), due April 15${b ? `, ${b.year + 1}` : ""}.` };
  if (!b) {
    const total = d.thisYear ? d.thisYear.rows.reduce((s, r) => s + r.counted, 0) : 0;
    return { state: "none", title: "Your gifts need no tax and no forms", lede: d.thisYear && total > 0 ? `In ${d.year} you give ${money(total)} in all, each within the ${money(d.annualExclusion)} a giver can give one person.` : `Each is within the yearly ${money(d.annualExclusion)} a giver can give one person.`, estateTax: true };
  }
  if (b.splitOnly) return { state: "split", title: `Your ${b.year} gifts need a gift tax return only because they are split`, lede: "Entered as from one of you, no form is needed: tap the gift and change From." };
  const title = `Your ${b.year} gifts need a gift tax return (Form 709), but no tax`;
  if (b.overTotal > 0) return { state: "over", title, lede: `${money(b.overTotal)} is over the yearly limit and uses part of your lifetime exemption; the form is due April 15, ${b.year + 1}.` };
  const spread = d.elections.some((el) => el.year === b.year);
  return { state: spread ? "spread" : "splitAll", title, lede: spread ? `Spreading a 529 gift over five years is chosen on that form, due April 15, ${b.year + 1}.` : `Splitting the gifts between you is chosen on that form, due April 15, ${b.year + 1}.` };
}

function heroOf(d, money, toReturns, ui) {
  const h = giftingHero(d, money);
  const action = h.estateTax ? ui.h("a", { class: "btn", href: "#/estate/estate-tax" }, "Could the estate owe estate tax? ›") : ui.button("See the gift tax returns", toReturns);
  return { ...h, el: ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, h.title), ui.h("p", { class: "lede" }, h.lede), ui.row(action)) };
}
