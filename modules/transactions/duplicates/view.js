// modules/transactions/duplicates/view.js -- DOM only. Each likely duplicate pair with
// "Remove the copy" and "Keep both".
import { compute, dropCopies, commentsKept } from "./compute.js";

const dismissed = new Set();   // pairs the person said are not duplicates (this session)
let pending = null;   // the confirmation shown on the next render (stress test T4, x-duplicates)

export function render(root, ctx) {
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan);
  const pairs = d.pairs.filter((p) => !dismissed.has(p.keep.id + "|" + p.drop.id));

  root.append(ui.h("section", { class: "card accent hero" },
    // with nothing on file there is nothing to judge: no verdict, the one step forward (va/a8, p11-duplicates-empty)
    ui.h("h1", {}, pairs.length ? `${pairs.length} likely duplicate${pairs.length === 1 ? "" : "s"}` : d.total ? "No duplicates" : "Nothing to check yet"),
    ui.h("p", { class: "lede" }, pairs.length ? "Same account, same amount, same description, within a day. Usually a pending line that posted again. Remove the copy or keep both." : d.total ? "Exact repeats are already refused when you import; nothing near-identical was found either." : "Import a bank file first; this page then looks for lines that came in twice."),
    pairs.length ? null : ui.row(d.total ? ui.h("a", { class: "btn", href: "#/cashflow/spending" }, "See where the money went") : ui.h("a", { class: "btn", href: "#/transactions/import" }, "Import a bank file")),
  ));
  // said under the heading, also when the list is now empty ("No duplicates" alone read as if nothing had been there)
  // a removal carries its Undo (p11-native-confirm): the copies come back as they were, comments and all
  if (pending) { const said = typeof pending === "string" ? { text: pending } : pending; pending = null; root.append(ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: (r) => { pending = ui.undoneWords(r, said.back); } } : {})); }
  if (!pairs.length) return;
  const line = (t) => `${fmt.date(t.date)} · ${t.payee}${t.rawPayee && t.rawPayee !== t.payee ? ` (bank wrote: ${t.rawPayee})` : ""}${t.category ? ` · ${t.category}` : ""}`;
  root.append(ui.card(null, ui.h("ul", { class: "page-list" }, pairs.map((p) => ui.h("li", { style: { alignItems: "flex-start", flexWrap: "wrap" } },
    ui.h("span", { class: "ic" }, "👯"),
    ui.h("span", { class: "body", style: { flex: "1 1 200px" } },
      ui.h("div", { class: "t" }, `${(Number(p.keep.amount) > 0 ? "+" : "-") + fmt.money(Math.abs(Number(p.keep.amount)), cur, undefined, 2)} · ${p.accountName}`),
      ui.h("div", { class: "d" }, `keep: ${line(p.keep)}`),
      ui.h("div", { class: "d" }, `copy: ${line(p.drop)}`),
      ui.h("div", { class: "muted small" }, p.why)),
    ui.h("span", { class: "st", style: { display: "flex", gap: "8px", flex: "1 1 100%", marginTop: "6px" } },
      // a comment on the copy moves to the line that stays (or is said, when that line has its own): dropCopies
      ui.button("Remove the copy", () => { let text = `Removed the copy: ${p.drop.payee}, ${fmt.date(p.drop.date)}, ${fmt.money(Math.abs(Number(p.drop.amount)), cur, undefined, 2)}. The one from ${fmt.date(p.keep.date)} stays.`; const undo = ui.undoable(store, (pl) => { const r = dropCopies(pl.transactions, [p]); pl.transactions = r.transactions; const more = commentsKept(r, true); if (more) text += ` ${more}`; }); if (undo) pending = { text, undo, back: "The copy is back, as before." }; }, { class: pairs.length > 1 ? "secondary small" : "small" }),
      ui.button("Keep both", () => { dismissed.add(p.keep.id + "|" + p.drop.id); pending = `Kept both ${p.keep.payee} lines.`; root.innerHTML = ""; render(root, ctx); }, { class: "secondary small" })),
  )))));
  if (pairs.length > 1) root.append(ui.card(null, ui.row(ui.button(`Remove all ${pairs.length} copies`, () => { let text = `Removed ${pairs.length} copies. The line each was a copy of stays.`; const undo = ui.undoable(store, (pl) => { const r = dropCopies(pl.transactions, pairs); pl.transactions = r.transactions; const more = commentsKept(r, false); if (more) text += ` ${more}`; }); if (undo) pending = { text, undo, back: `The ${pairs.length} copies are back, as before.` }; }))));   // the one filled button, not red: it has its Undo (2026-11-26)
}
