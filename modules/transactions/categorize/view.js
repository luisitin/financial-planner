// modules/transactions/categorize/view.js -- DOM only. One row per payee that still has no
// category: pick a category in the row and every transaction from that payee gets it, plus
// a rule so next month's import files itself. An optional "ask the AI" button fills in
// suggestions (payee names only leave the device) that you still confirm one by one.
import { compute, groupWords, buildPrompt, parseSuggestions, flaggedSays, unflagSaid, flaggedHref } from "./compute.js";
import { part } from "../../../core/ui/more.js";
import { categoriesOf, categoryLabel } from "../categories/compute.js";
import { ruleFor, normalizePayee, renamedTo } from "../rules/compute.js";   // renamedTo: a merged name is kept when filing (gap #42)
import { aiHealth } from "../../ai/health.js";
import { removeImport } from "../import/compute.js";

let aiSuggestions = {};   // normalized payee -> { category, confidence }; kept across re-renders in this session

let pending = null;   // confirmation kept across the shell re-render: words, or { text, undo, back, at } (a filing with its Undo)
let flagsOpen = false;   // a flag was just taken off: the part it was in stays open on the next draw
/** A line for the next draw of this page, from a page that sends the person here ("Added 10 transactions from x.csv.").
 * With { importId, fileName, added } (Import, va-a3) the line carries an Undo that takes that file's lines out again. */
export const say = (text, extra) => { pending = extra?.importId ? { text, imported: { importId: extra.importId, fileName: extra.fileName, added: extra.added } } : text; };
/** The line after that Undo: "The 10 transactions from chase-checking.csv are out again; you can import the file again." */
export const takenBackWords = (added, fileName) => `The ${added} transaction${added === 1 ? " " : "s "}from ${fileName || "that file"} ${added === 1 ? "is" : "are"} out again; you can import the file again.`;
/** The green line after filing one payee: the count, and the rule it wrote for next time ("Every Corner Market from now on
 * goes there too."), so a wrong tap is seen while its Undo is still on screen (p11-categorize-no-undo). */
// in the owner's words ("Kroger Dayton filed under Groceries (2 transactions).", design log 2026-09-16, Pass 3 round 3)
export const filedWords = (g, label, rule) => `${g.payee} filed under ${label} (${g.count} transaction${g.count === 1 ? "" : "s"}).${rule ? ` Every ${g.payee} from now on goes there too.` : ""}`;
/** The line after its Undo. */
export const filedBackWords = (g, rule) => `${g.payee} is back on the list to file${rule ? ", and the rule is gone" : ""}.`;
/** The green line after "File all N suggested". */
// (kept as it was for any reader; the page says filedAllSaid since va-a3)
export const filedAllWords = (n, payees) => `Filed ${n} transaction${n === 1 ? "" : "s"} from ${payees} payee${payees === 1 ? "" : "s"}. From now on, new ones from ${payees === 1 ? "it go" : "them go"} to the same place${payees === 1 ? "" : "s"}. Change any on the Transactions page.`;
/** The green line after the bulk filing (va-a3): the same words, ending at the page's own name in the menu, the Ledger. */
export const filedAllSaid = (n, payees) => `Filed ${n} transaction${n === 1 ? "" : "s"} from ${payees} payee${payees === 1 ? "" : "s"}. From now on, new ones from ${payees === 1 ? "it go" : "them go"} to the same place${payees === 1 ? "" : "s"}. Change any on the Ledger.`;
/** The one filled bulk button (va-a3, p11-categorize-bulk, j7-file-all-count): the sure payees when there are any ("File the 2 sure
 * ones (7 transactions)"), else the guesses ("File the 3 guesses (5 transactions)"); it counts both payees and lines. */
export const bulkWords = (sure, n, lines) => `File the ${n} ${sure ? (n === 1 ? "sure one" : "sure ones") : (n === 1 ? "guess" : "guesses")} (${lines} transaction${lines === 1 ? "" : "s"})`;
/** The words on a row's suggestion: sure (a rule, earlier filings) "suggested: Groceries"; read from the line or the AI "a guess: Groceries". */
export const pillWords = (sug) => `${sug?.sure ? "suggested" : "a guess"}: ${sug?.label ?? ""}`;

export function render(root, ctx) {
  const { ui, fmt, store, plan, ai } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan);
  // the confirmation shows on the next render whatever that render is ("All filed" included), and only once
  const out = ui.h("div");
  // a filing carries its Undo (p11-categorize-no-undo); it is drawn where the payee's row stood when there is a list, else here
  const said = typeof pending === "string" ? { text: pending } : pending;
  pending = null;
  // opened from a step of the check-in (from=review&review=YYYY-MM): this page's links keep that way back (va-a3)
  const q = ctx.route?.query ?? {};
  const back = q.from === "review" ? `from=review${q.review ? `&review=${encodeURIComponent(q.review)}` : ""}` : "";
  const hrefOf = (h) => (back ? `${h}${h.includes("?") ? "&" : "?"}${back}` : h);
  // a file just added (Import, va-a3): its line carries an Undo that takes the file's lines out again, on this page; the Undo
  // goes with the next change (trade-off e1-G2), and Past imports' Remove stays the lasting way
  if (said?.imported) {
    const { importId, fileName, added } = said.imported;
    let used = false;
    said.undo = () => { if (used) return { done: 0, kept: 0 }; used = true; return ui.undoable(store, (p) => { removeImport(p, importId); }) ? { done: 1, kept: 0 } : { done: 0, kept: 1 }; };
    said.back = takenBackWords(added, fileName);
  }
  // after its Undo the words that the payee is back stand where its row came back, and bring it into view (e1-P9)
  // a filing (ui.removeWithUndo) draws its own line, its Undo taking along any filing before it that was not undone
  const after = (w, at) => { pending = { text: w, ...(at !== undefined ? { at } : {}) }; };
  const okLine = !said ? null : said.notice ? said.notice(after) : ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: (r) => after(ui.undoneWords(r, said.back), said.at) } : {});
  // a filing that wrote a rule: a quiet way to see it (j7-rule-invisible)
  if (okLine && said.rule) okLine.insertBefore(ui.h("div", { class: "small", style: { marginTop: "4px" } }, ui.h("a", { href: hrefOf("#/transactions/rules") }, "See your rules ›")), okLine.querySelector?.(".notice-actions") ?? null);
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
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "No transactions to file yet"), ui.h("p", { class: "lede" }, "Once a bank file is in, this page lists the transactions with no category, grouped by payee, so you can file dozens in a few taps."),
      ui.row(ui.h("a", { class: "btn", href: hrefOf("#/transactions/import") }, "Import a bank file"))));
    return;
  }
  if (d.uncategorised === 0) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "All filed"), ui.h("p", { class: "lede" }, `Every one of your ${d.total} transactions has a category. New imports that match a rule file themselves; the rest show up here.`),
      // nothing to file: the way on is the one filled button (p11-categorize-filled-ok)
      ui.row(ui.h("a", { class: "btn", href: hrefOf("#/cashflow/spending") }, "See where the money went"))));
    const fp = flagsPart(); if (fp) root.append(fp);
    return;
  }

  // the one filled bulk button stands in this card, under the progress line (va-a3, p11-categorize-bulk)
  const bulkRow = ui.h("div", { class: "row" });
  const hero = ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, `${d.uncategorised} to file`),
    ui.h("p", { class: "lede" }, `${d.groups.length} payee${d.groups.length === 1 ? "" : "s"}. Pick a category on a row and every transaction from that payee gets it, now and in future imports.`),
    ui.h("div", { class: "progress" }, ui.h("span", { style: { width: `${Math.round(d.share * 100)}%` } })),
    ui.h("p", { class: "muted small" }, `${d.done} of ${d.total} filed so far.`),
  );
  root.append(hero);
  const fp = flagsPart(); if (fp) root.append(fp);

  const cats = categoriesOf(plan);
  const opt = (c) => ({ value: c.id, label: `${c.icon} ${c.label}` });
  const optionsFor = (g) => [{ value: "", label: "Pick a category..." }, ...(g.in ? [...cats.filter((c) => c.kind === "income"), ...cats.filter((c) => c.kind !== "income")] : cats).map(opt)];
  // filing a payee is one tap with an Undo, and the green line says the rule it writes for next time (p11-categorize-no-undo)
  const apply = (g, category, makeRule = true) => {
    if (!category) return;
    const label = cats.find((c) => c.id === category)?.label ?? category;
    const at = d.groups.indexOf(g);
    const rule = makeRule && !!ruleFor(g.rawPayee, category).contains;
    // ui.removeWithUndo: the Undo stays while the person is on the page; a second filing takes the first one's along (va-a3)
    const said = ui.removeWithUndo(store, (p) => {
      const ids = new Set(g.ids);
      const pretty = ruleFor(g.rawPayee, category);
      for (const t of p.transactions ?? []) if (ids.has(t.id)) { t.category = category; t.rawPayee = t.rawPayee ?? t.payee; const kept = renamedTo(p.rules, t); if (kept || pretty.payee) t.payee = kept || pretty.payee; }
      if (makeRule && pretty.contains) {
        p.rules = p.rules ?? [];
        const dup = p.rules.find((r) => r.contains === pretty.contains && r.category === category);
        if (dup) dup.hits = (dup.hits ?? 0) + g.count;
        else p.rules.push({ id: ui.uid(), ...pretty, hits: g.count, createdAt: fmt.today() });
      }
    }, g.payee, { text: filedWords(g, label, rule), back: filedBackWords(g, rule), at });
    if (said) { said.rule = rule; pending = said; }
  };
  // the bulk: the sure payees (a rule, earlier filings) when there are any, else every guess (the line's own, the AI's)
  const aiOf = (g) => (aiSuggestions[g.key] ? { category: aiSuggestions[g.key].category, label: categoryLabel(plan, aiSuggestions[g.key].category), why: `the AI thinks so (${Math.round(aiSuggestions[g.key].confidence * 100)}%)` } : null);
  const bulkOf = () => { const sure = d.groups.filter((g) => g.suggestion?.sure); return sure.length ? { sure: true, ready: sure } : { sure: false, ready: d.groups.filter((g) => g.suggestion || aiSuggestions[g.key]) }; };
  const applyAll = () => {
    const { ready } = bulkOf();
    if (!ready.length) return;
    const n = ready.reduce((s, g) => s + g.count, 0);
    const wrote = ready.some((g) => !!ruleFor(g.rawPayee, g.suggestion?.category ?? aiSuggestions[g.key].category).contains);
    // at once, with an Undo (p11-native-confirm) kept while on the page: the green line says the count and the rules it wrote
    const said = ui.removeWithUndo(store, (p) => {
      p.rules = p.rules ?? [];
      for (const g of ready) {
        const category = g.suggestion?.category ?? aiSuggestions[g.key].category;
        const ids = new Set(g.ids), pretty = ruleFor(g.rawPayee, category);
        for (const t of p.transactions ?? []) if (ids.has(t.id)) { t.category = category; t.rawPayee = t.rawPayee ?? t.payee; const kept = renamedTo(p.rules, t); if (kept || pretty.payee) t.payee = kept || pretty.payee; }
        if (pretty.contains && !p.rules.some((r) => r.contains === pretty.contains && r.category === category)) p.rules.push({ id: ui.uid(), ...pretty, hits: g.count, createdAt: fmt.today() });
      }
    }, `${ready.length} payee${ready.length === 1 ? "" : "s"}`, { text: filedAllSaid(n, ready.length), back: "Back as before: those payees are on the list to file again." });
    if (said) { said.rule = wrote; pending = said; }
  };

  // one filled button on the screen (p11-categorize-filled-ok): "File the N sure ones (M transactions)", or with no sure one
  // "File the N guesses (M transactions)", in the first card; with no suggestion at all, "Ask the AI to suggest" (shown only
  // when the helper answers); each row's own button is outlined and says "File"
  const suggested = d.groups.filter((g) => g.suggestion || aiSuggestions[g.key]).length;
  const allBtn = () => { const b = bulkOf(); return ui.button(bulkWords(b.sure, b.ready.length, b.ready.reduce((s, g) => s + g.count, 0)), applyAll); };
  if (suggested) { bulkRow.append(allBtn()); hero.append(bulkRow); }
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
      if (now) { bulkRow.replaceChildren(allBtn()); if (!bulkRow.parentNode) hero.append(bulkRow); aiBtn.setAttribute("class", "secondary"); }
      drawList();
    } catch (e) { aiBtn.textContent = "Ask the AI to suggest"; aiBtn.disabled = false; root.insertBefore(ui.notice("warn", `The AI could not help: ${e.message}`), listHost); }
  }, suggested ? { class: "secondary" } : {});
  root.append(ui.card(null, ui.row(aiBtn), ui.h("p", { class: "muted small" }, `Suggestions come from your rules, from what the same payee got before, from what kind of business it is${ctx.view.build || ctx.live.ai ? ", or from the AI on your computer (it only sees the payee names)" : ""}. Nothing is filed until you pick or confirm.`)));
  // the AI button only when the AI helper answers (it failed with a technical message when it did not)
  aiHealth(ai).then((h) => { if (h.st !== "on") aiBtn.remove(); });

  const listHost = ui.h("div");
  const drawList = () => {
    listHost.innerHTML = "";
    const items = d.groups.map((g) => {
      const sug = g.suggestion ?? aiOf(g);
      const sel = ui.select(optionsFor(g), sug?.category ?? "", { "aria-label": `Category for ${g.payee}`, onChange: (e) => apply(g, e.target.value) });
      return ui.h("li", { style: { alignItems: "flex-start", flexWrap: "wrap" } },
        ui.h("span", { class: "ic" }, g.in ? "💵" : "🧾"),
        ui.h("span", { class: "body", style: { flex: "1 1 180px" } },
          ui.h("div", { class: "t" }, g.payee, " ", ui.h("span", { class: "pill" }, `${g.count} transaction${g.count === 1 ? "" : "s"}`), sug ? ui.h("span", { class: sug.sure ? "pill accent" : "pill" }, pillWords(sug)) : null),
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
