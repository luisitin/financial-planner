// modules/transactions/categorize/view.js -- DOM only. One row per payee that still has no
// category: pick a category in the row and every transaction from that payee gets it, plus
// a rule so next month's import files itself. An optional "ask the AI" button fills in
// suggestions (payee names only leave the device) that you still confirm one by one.
import { compute, groupWords, buildPrompt, parseSuggestions, flaggedSays, unflagSaid, flaggedHref } from "./compute.js";
import { part } from "../../../core/ui/more.js";
import { categoriesOf, categoryLabel } from "../categories/compute.js";
import { ruleFor, normalizePayee, renamedTo } from "../rules/compute.js";   // renamedTo: a merged name is kept when filing (gap #42)
import { aiHealth } from "../../ai/health.js";

let aiSuggestions = {};   // normalized payee -> { category, confidence }; kept across re-renders in this session

let pending = null;   // confirmation kept across the shell re-render: words, or { text, undo, back, at } (a filing with its Undo)
let flagsOpen = false;   // a flag was just taken off: the part it was in stays open on the next draw
/** A line for the next draw of this page, from a page that sends the person here ("Added 10 transactions from x.csv."). */
export const say = (text) => { pending = text; };
/** The green line after filing one payee: the count, and the rule it wrote for next time ("Every Corner Market from now on
 * goes there too."), so a wrong tap is seen while its Undo is still on screen (p11-categorize-no-undo). */
// in the owner's words ("Kroger Dayton filed under Groceries (2 transactions).", design log 2026-09-16, Pass 3 round 3)
export const filedWords = (g, label, rule) => `${g.payee} filed under ${label} (${g.count} transaction${g.count === 1 ? "" : "s"}).${rule ? ` Every ${g.payee} from now on goes there too.` : ""}`;
/** The line after its Undo. */
export const filedBackWords = (g, rule) => `${g.payee} is back on the list to file${rule ? ", and the rule is gone" : ""}.`;
/** The green line after "File all N suggested". */
export const filedAllWords = (n, payees) => `Filed ${n} transaction${n === 1 ? "" : "s"} from ${payees} payee${payees === 1 ? "" : "s"}. From now on, new ones from ${payees === 1 ? "it go" : "them go"} to the same place${payees === 1 ? "" : "s"}. Change any on the Transactions page.`;

export function render(root, ctx) {
  const { ui, fmt, store, plan, ai } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan);
  // the confirmation shows on the next render whatever that render is ("All filed" included), and only once
  const out = ui.h("div");
  // a filing carries its Undo (p11-categorize-no-undo); it is drawn where the payee's row stood when there is a list, else here
  const said = typeof pending === "string" ? { text: pending } : pending;
  pending = null;
  // after its Undo the words that the payee is back stand where its row came back, and bring it into view (e1-P9)
  const okLine = said ? ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: (r) => { pending = { text: ui.undoneWords(r, said.back), ...(said.at !== undefined ? { at: said.at } : {}) }; } } : {}) : null;
  if (okLine && !said.undo && said.at !== undefined && typeof document !== "undefined") ui.reveal?.(okLine, { block: "nearest" });
  let inList = false;
  if (okLine && !said.undo) setTimeout(() => okLine.remove(), 5000);
  root.append(out);

  // the lines flagged to look at later on the Transactions page (gap #32), one quiet tap away under the page's first card
  const flagsPart = () => {
    if (!d.flagged?.length) { flagsOpen = false; return null; }
    const open = flagsOpen; flagsOpen = false;
    return part(ctx, { id: "flagged", kind: "item", card: true, title: "Flagged to look at later", says: flaggedSays(d.flagged.length), open: open ? true : undefined,
      body: () => [ui.h("ul", { class: "records" }, d.flagged.map((f) => ui.h("li", {},
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, f.payee), ui.h("span", { class: "rec-value" }, (f.amount > 0 ? "+" : "-") + fmt.money(Math.abs(f.amount), cur, undefined, 2))),
        ui.h("div", { class: "muted small" }, [fmt.date(f.date), f.categoryLabel || "no category", f.mark, f.note || null].filter(Boolean).join(" · ")),
        ui.h("div", { class: "rec-foot" }, ui.h("a", { class: "btn secondary small", href: flaggedHref(f) }, "Open it"),
          ui.button("Take the flag off", () => { pending = unflagSaid(f); flagsOpen = true; store.update((p) => { for (const t of p.transactions ?? []) if (t.id === f.id) delete t.flag; }); }, { class: "secondary small" }))))),
      ui.h("p", { class: "muted small" }, "You flagged these on the Transactions page. A flag changes no figure.")] });
  };
  if (okLine && (d.total === 0 || d.uncategorised === 0 || said.at === undefined)) out.append(okLine);
  else if (okLine) inList = true;
  if (d.total === 0) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Categorize"), ui.h("p", { class: "lede" }, "Once transactions are on file, this page lists the ones with no category, grouped by payee, so you can file dozens in a few taps."),
      ui.row(ui.h("a", { class: "btn", href: "#/transactions/import" }, "Import a bank file"))));
    return;
  }
  if (d.uncategorised === 0) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "All filed"), ui.h("p", { class: "lede" }, `Every one of your ${d.total} transactions has a category. New imports that match a rule file themselves; the rest show up here.`),
      // nothing to file: the way on is the one filled button (p11-categorize-filled-ok)
      ui.row(ui.h("a", { class: "btn", href: "#/cashflow/spending" }, "See where the money went"))));
    const fp = flagsPart(); if (fp) root.append(fp);
    return;
  }

  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, `${d.uncategorised} to file`),
    ui.h("p", { class: "lede" }, `${d.groups.length} payee${d.groups.length === 1 ? "" : "s"}. Pick a category on a row and every transaction from that payee gets it, now and in future imports.`),
    ui.h("div", { class: "progress" }, ui.h("span", { style: { width: `${Math.round(d.share * 100)}%` } })),
    ui.h("p", { class: "muted small" }, `${d.done} of ${d.total} filed so far.`),
  ));
  const fp = flagsPart(); if (fp) root.append(fp);

  const cats = categoriesOf(plan);
  const opt = (c) => ({ value: c.id, label: `${c.icon} ${c.label}` });
  const optionsFor = (g) => [{ value: "", label: "Pick a category..." }, ...(g.in ? [...cats.filter((c) => c.kind === "income"), ...cats.filter((c) => c.kind !== "income")] : cats).map(opt)];
  // filing a payee is one tap with an Undo, and the green line says the rule it writes for next time (p11-categorize-no-undo)
  const apply = (g, category, makeRule = true) => {
    if (!category) return;
    const label = cats.find((c) => c.id === category)?.label ?? category;
    const at = d.groups.indexOf(g);
    const undo = ui.undoable(store, (p) => {
      const ids = new Set(g.ids);
      const pretty = ruleFor(g.rawPayee, category);
      for (const t of p.transactions ?? []) if (ids.has(t.id)) { t.category = category; t.rawPayee = t.rawPayee ?? t.payee; const kept = renamedTo(p.rules, t); if (kept || pretty.payee) t.payee = kept || pretty.payee; }
      if (makeRule && pretty.contains) {
        p.rules = p.rules ?? [];
        const dup = p.rules.find((r) => r.contains === pretty.contains && r.category === category);
        if (dup) dup.hits = (dup.hits ?? 0) + g.count;
        else p.rules.push({ id: ui.uid(), ...pretty, hits: g.count, createdAt: fmt.today() });
      }
    });
    if (undo) pending = { text: filedWords(g, label, makeRule && !!ruleFor(g.rawPayee, category).contains), undo, back: filedBackWords(g, makeRule && !!ruleFor(g.rawPayee, category).contains), at };
  };
  const applyAll = () => {
    const ready = d.groups.filter((g) => g.suggestion || aiSuggestions[g.key]);
    if (!ready.length) return;
    const n = ready.reduce((s, g) => s + g.count, 0);
    // at once, with an Undo (p11-native-confirm): the green line says the count and the rules it wrote
    const undo = ui.undoable(store, (p) => {
      p.rules = p.rules ?? [];
      for (const g of ready) {
        const category = g.suggestion?.category ?? aiSuggestions[g.key].category;
        const ids = new Set(g.ids), pretty = ruleFor(g.rawPayee, category);
        for (const t of p.transactions ?? []) if (ids.has(t.id)) { t.category = category; t.rawPayee = t.rawPayee ?? t.payee; const kept = renamedTo(p.rules, t); if (kept || pretty.payee) t.payee = kept || pretty.payee; }
        if (pretty.contains && !p.rules.some((r) => r.contains === pretty.contains && r.category === category)) p.rules.push({ id: ui.uid(), ...pretty, hits: g.count, createdAt: fmt.today() });
      }
    });
    if (undo) pending = { text: filedAllWords(n, ready.length), undo, back: "Back as before: those payees are on the list to file again." };
  };

  // one filled button on the screen (p11-categorize-filled-ok): "File all N suggested" while suggestions exist; with none,
  // "Ask the AI to suggest" (shown only when the helper answers); each row's own button is outlined and says "File"
  const suggested = d.groups.filter((g) => g.suggestion || aiSuggestions[g.key]).length;
  const allHost = ui.h("span");
  const allBtn = (n) => ui.button(`File all ${n} suggested`, applyAll);
  if (suggested) allHost.append(allBtn(suggested));
  const aiBtn = ui.button("Ask the AI to suggest", async () => {
    aiBtn.disabled = true; aiBtn.textContent = "Asking...";
    try {
      const st = await ai.status();
      if (st === "off") throw new Error("AI is turned off in Settings.");
      const prompt = buildPrompt(plan, d.groups.filter((g) => !g.suggestion));
      const r = await ai.chat([{ role: "system", content: prompt.system }, { role: "user", content: prompt.user }]);
      const got = parseSuggestions(plan, r.content);
      aiSuggestions = { ...aiSuggestions, ...got };
      aiBtn.textContent = `${Object.keys(got).length} suggestion${Object.keys(got).length === 1 ? "" : "s"} from the AI`;
      // the AI's suggestions can now be filed all at once: that is the one filled button, the AI's turns outlined
      const now = d.groups.filter((g) => g.suggestion || aiSuggestions[g.key]).length;
      if (now) { allHost.replaceChildren(allBtn(now)); aiBtn.setAttribute("class", "secondary"); }
      drawList();
    } catch (e) { aiBtn.textContent = "Ask the AI to suggest"; aiBtn.disabled = false; root.insertBefore(ui.notice("warn", `The AI could not help: ${e.message}`), listHost); }
  }, suggested ? { class: "secondary" } : {});
  root.append(ui.card(null, ui.row(
    allHost.firstChild ? allHost : null,
    aiBtn,
  ), ui.h("p", { class: "muted small" }, `Suggestions come from your rules, from what the same payee got before, from what kind of business it is${ctx.view.build || ctx.live.ai ? ", or from the AI on your computer (it only sees the payee names)" : ""}. Nothing is filed until you pick or confirm.`)));
  // the AI button only when the AI helper answers (it failed with a technical message when it did not)
  aiHealth(ai).then((h) => { if (h.st !== "on") aiBtn.remove(); });

  const listHost = ui.h("div");
  const drawList = () => {
    listHost.innerHTML = "";
    const items = d.groups.map((g) => {
      const sug = g.suggestion ?? (aiSuggestions[g.key] ? { category: aiSuggestions[g.key].category, label: categoryLabel(plan, aiSuggestions[g.key].category), why: `the AI thinks so (${Math.round(aiSuggestions[g.key].confidence * 100)}%)` } : null);
      const sel = ui.select(optionsFor(g), sug?.category ?? "", { "aria-label": `Category for ${g.payee}`, onChange: (e) => apply(g, e.target.value) });
      return ui.h("li", { style: { alignItems: "flex-start", flexWrap: "wrap" } },
        ui.h("span", { class: "ic" }, g.in ? "💵" : "🧾"),
        ui.h("span", { class: "body", style: { flex: "1 1 180px" } },
          ui.h("div", { class: "t" }, g.payee, " ", ui.h("span", { class: "pill" }, `${g.count} transaction${g.count === 1 ? "" : "s"}`), sug ? ui.h("span", { class: "pill accent" }, `suggested: ${sug.label}`) : null),
          ui.h("div", { class: "d" }, `${groupWords(g, { money: (x, dp) => fmt.money(x, cur, undefined, dp), date: fmt.date })}${sug ? ` · ${sug.why}` : ""}`),
          g.rawPayee && normalizePayee(g.rawPayee) !== normalizePayee(g.payee) ? ui.h("div", { class: "d" }, `bank wrote: ${g.rawPayee}`) : null),
        ui.h("span", { class: "st", style: { flex: "1 1 100%", marginTop: "6px", display: "flex", gap: "8px", alignItems: "center" } }, sel, sug ? ui.button("File", () => apply(g, sug.category), { class: "secondary", "aria-label": `File ${g.payee} under ${sug.label}` }) : null),
      );
    });
    // the green line of the last filing stands where that payee's row was (the rows under it move up one, not the page)
    if (inList) { items.splice(Math.min(Math.max(0, said.at), items.length), 0, ui.h("li", { class: "cz-note", style: { display: "block" } }, okLine)); inList = false; }
    listHost.append(ui.card(null, ui.h("ul", { class: "page-list" }, items)));
  };
  drawList();
  root.append(listHost);
}
