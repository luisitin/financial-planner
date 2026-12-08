// modules/transactions/transfers/view.js -- DOM only. Suggested pairs with a "Link" button
// (and "Link all"), then the transfers already linked with "Unlink".
import { compute } from "./compute.js";
import { unsplitWords } from "../ledger/compute.js";

let pending = null;   // the confirmation shown on the next render (stress test T4)

export function render(root, ctx) {
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan);

  // the first card is the answer (va/a7, 2026-11-26): what waits to be linked, one line on why, and one filled next step (Link
  // for one pair, sits on its row; Link all for several; else where to go next)
  const s = (n) => (n === 1 ? "" : "s");
  const headline = !d.total ? "Nothing to link yet" : d.suggested ? `${d.suggested} likely transfer${s(d.suggested)} to link`
    : d.count ? `${d.count} transfer${s(d.count)} linked, none waiting` : "No transfers found";
  const go = !d.total ? ["Import a bank file", "#/transactions/import"] : !d.suggested ? ["See where the money went", "#/cashflow/spending"] : null;
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, headline),
    ui.h("p", { class: "lede" }, "Money moved between your own accounts shows twice; linking the two sides keeps it out of income and spending."),
    go ? ui.row(ui.h("a", { class: "btn", href: go[1] }, go[0])) : null,
  ));
  // a link carries its Undo (no pop-up for "Link all": p11-native-confirm)
  if (pending) { const said = typeof pending === "string" ? { text: pending } : pending; pending = null; root.append(ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: (r) => { pending = ui.undoneWords(r, said.back); } } : {})); }

  const says = (pr) => `${fmt.money(Math.abs(Number(pr.out.amount)), cur, undefined, 2)} from ${pr.out.accountName} to ${pr.in.accountName}`;
  const link = (pairs) => {
    // a line that was split across categories is whole again once it is a transfer: the green line says so (gap #24)
    const ids = new Set(pairs.flatMap((pr) => [pr.out.id, pr.in.id])), wasSplit = (plan.transactions ?? []).filter((t) => ids.has(t.id) && Array.isArray(t.splits) && t.splits.length).length;
    const text = (pairs.length === 1 ? `Linked: ${says(pairs[0])}. It no longer counts as income or spending.` : `Linked ${pairs.length} transfers. They no longer count as income or spending.`) + unsplitWords(wasSplit);
    const undo = ui.undoable(store, (p) => {
      for (const pr of pairs) {
        const id = ui.uid();
        for (const t of p.transactions ?? []) if (t.id === pr.out.id || t.id === pr.in.id) { t.transferId = id; t.category = "transfer"; delete t.splits; }   // a transfer is never split (gap #24)
      }
    });
    if (undo) pending = { text, undo, back: pairs.length === 1 ? "Not linked, as before." : `Not linked, as before: the ${pairs.length} pairs are waiting again.` };
  };
  const row = (pr, action) => ui.h("li", { style: { alignItems: "flex-start" } },
    ui.h("span", { class: "ic" }, "🔁"),
    ui.h("span", { class: "body" },
      ui.h("div", { class: "t" }, `${fmt.money(Math.abs(Number(pr.out.amount)), cur, undefined, 2)} from ${pr.out.accountName} to ${pr.in.accountName}`),
      ui.h("div", { class: "d" }, `${fmt.date(pr.out.date)}${pr.gap ? ` and ${fmt.date(pr.in.date)}` : ""} · out: ${pr.out.payee} · in: ${pr.in.payee}`)),
    ui.h("span", { class: "st" }, action));

  if (d.pairs.length) root.append(ui.card("Likely transfers",
    ui.h("p", { class: "muted small" }, "Same amount, opposite direction, different accounts, within a few days. Link the ones that are really you moving money."),
    // one filled button: a lone pair's Link; with several, Link all (filled, above the list) and each row's Link outlined
    d.pairs.length > 1 ? ui.row(ui.button(`Link all ${d.pairs.length}`, () => link(d.pairs))) : null,
    ui.h("ul", { class: "page-list" }, d.pairs.map((pr) => row(pr, ui.button("Link", () => link([pr]), { class: d.pairs.length > 1 ? "secondary small" : "small" })))),
  ));
  if (d.linked.length) root.append(ui.card("Linked transfers",
    ui.h("ul", { class: "page-list" }, d.linked.map((pr) => row(pr, ui.button("Unlink", () => {
      // at once, with an Undo like Link's (e1-P5): Undo links the two lines again, with their category as it was
      const undo = ui.undoable(store, (p) => { for (const t of p.transactions ?? []) if (t.transferId === pr.transferId) { delete t.transferId; if (t.category === "transfer") t.category = ""; } });
      if (undo) pending = { text: `Unlinked: ${says(pr)}. Both lines count again; give them a category on the Ledger.`, undo, back: `Linked again: ${says(pr)}, as before.` };
    }, { class: "secondary small" })))),
  ));
  if (d.total && !d.pairs.length && !d.linked.length) root.append(ui.card(null, ui.muted("If a transfer is missing, open the transaction in the Ledger and set its category to \"Transfer between my accounts\".")));
}
