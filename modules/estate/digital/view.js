// modules/estate/digital/view.js -- DOM only. The online accounts that matter and who could get into each,
// the key ones first (email, the password manager, crypto), one form to add or change one. Never a password.
import { compute, KINDS, ACCESS } from "./compute.js";
import { part, parts, links } from "../../../core/ui/more.js";

let pending = null;   // the confirmation shown on the next render

const STYLE = `
.dg-root .dg-list { list-style: none; margin: 0; padding: 0; }
.dg-root .dg-list li { display: flex; gap: 12px; padding: 11px 0; border-bottom: 1px solid var(--line); cursor: pointer; min-height: 52px; }
.dg-root .dg-list li:last-child { border-bottom: 0; }
.dg-root .dg-ic { flex: none; width: 28px; text-align: center; font-size: 18px; }
.dg-root .dg-body { flex: 1; min-width: 0; }
.dg-root .dg-t { font-weight: 600; }
.dg-root .dg-d { color: var(--text-2); font-size: var(--fs-sm); }
.dg-root .dg-st { flex: none; font-size: var(--fs-sm); }
.dg-root .dg-st.ok { color: var(--ok); } .dg-root .dg-st.no { color: var(--warn); }
.dg-root .dg-steps { margin: 4px 0 0; padding-left: 20px; }
.dg-root .dg-steps li { margin: 6px 0; }
`;

export function render(page, ctx) {
  const { ui, plan, store } = ctx;
  const d = compute(plan);
  const root = ui.h("div", { class: "dg-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  let editing = null;
  const out = ui.h("div");
  // a removal carries its Undo and stays until the next change (p10-02); other lines go after 4 seconds
  if (pending) { const said = pending; pending = null; const n = said.notice ? said.notice((t) => { pending = t; }) : ui.notice("ok", said); out.append(n); if (!said.notice) setTimeout(() => n.remove(), 4000); }

  if (!d.count) root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, "Your digital life"),
    ui.h("p", { class: "lede" }, "If something happened to you, could someone you trust get into your email, photos, password manager or crypto?"),
    ui.h("p", { class: "muted small" }, "Never type a password here: only where it is kept and who can get to it.")));
  else root.append(ui.card(null, ui.row(ui.stat("Accounts with a plan", `${d.planned} of ${d.count}`, "someone could get in"), ui.stat("Still to plan", String(d.missing.length), d.missing.length ? d.missing.map((k) => KINDS[k].label.toLowerCase()).join(", ") : "the key accounts are covered"))));
  for (const w of d.warnings) root.append(ui.notice("warn", w));

  if (d.count) root.append(ui.card("Your accounts", ui.h("p", { class: "muted small" }, "Tap one to change it."), ui.h("ul", { class: "dg-list" }, [...d.items].sort((a, b) => Number(a.planned) - Number(b.planned)).map((x) => ui.h("li", { role: "button", tabindex: "0", onClick: () => { editing = (plan.estate.digital ?? []).find((y) => y.id === x.id); drawForm(true); formHost.scrollIntoView({ behavior: "smooth", block: "start" }); }, onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } } },
    ui.h("span", { class: "dg-ic" }, x.icon),
    ui.h("span", { class: "dg-body" }, ui.h("div", { class: "dg-t" }, x.name || x.kindLabel), ui.h("div", { class: "dg-d" }, `${x.accessLabel}${x.contact ? ` · ${x.contact}` : ""}`)),
    ui.h("span", { class: `dg-st ${x.planned ? "ok" : "no"}` }, x.planned ? "✓" : "to do"))))));

  const formHost = ui.h("div");
  const drawForm = (open = !d.count) => {
    formHost.innerHTML = "";
    if (!open && !editing) { formHost.append(ui.button("+ Add another account", () => drawForm(true), { class: "secondary" })); return; }
    const values = editing ? { ...editing } : { kind: d.missing[0] ?? "email", access: "none" };
    // the form first (um m5, p10-10): what kind and which one, then the filled Add; how someone could get in, who and the
    // notes wait under "More details (optional)". The chosen kind's tip is the help under What kind, and follows the choice.
    const form = ui.form([
      { key: "kind", label: "What kind", type: "select", options: Object.entries(KINDS).map(([value, k]) => ({ value, label: k.label })), help: KINDS[values.kind]?.tip || null },
      { key: "name", label: "Which one", type: "text", required: true, placeholder: "e.g. Ana's main email" },
      { key: "access", label: "How someone could get in", type: "select", options: Object.entries(ACCESS).map(([value, label]) => ({ value, label })), more: true },
      { key: "contact", label: "Who", type: "text", placeholder: "e.g. Bo; my sister", more: true },
      { key: "notes", label: "Notes (never a password)", type: "textarea", rows: 2, help: "where the recovery codes are kept, what to do with it", more: true },
    ], values, (v) => {
      const clean = { kind: v.kind, name: v.name.trim(), access: v.access, contact: (v.contact ?? "").trim(), notes: v.notes ?? "" };
      if (!clean.name) return;
      pending = editing ? "Changes saved." : `${clean.name} added.`;
      const id = editing?.id;
      store.update((p) => {
        p.estate = p.estate ?? { documents: [], beneficiaries: [] }; p.estate.digital = p.estate.digital ?? [];
        if (id) { const i = p.estate.digital.findIndex((x) => x.id === id); if (i >= 0) p.estate.digital[i] = { ...p.estate.digital[i], ...clean }; }
        else p.estate.digital.push({ id: ui.uid(), ...clean });
      });
    }, { submitLabel: editing ? "Save changes" : "Add", resetAfter: !editing, moreHeld: editing ? undefined : false, onCancel: (editing || d.count) ? () => { editing = null; drawForm(false); } : null });
    const kindBox = form.querySelector('[name="kind"]');
    const kindLabel = kindBox?.closest?.("label");
    let tip = kindLabel?.querySelector?.(".help") ?? null;
    if (!tip && kindLabel) { tip = ui.h("small", { class: "help" }); kindLabel.append(tip); }
    if (tip) tip.hidden = !KINDS[values.kind]?.tip;
    kindBox?.addEventListener("change", () => { const t = KINDS[kindBox.value]?.tip ?? ""; tip.textContent = t; tip.hidden = !t; });
    formHost.append(...[ui.h("h2", {}, editing ? `Change ${editing.name}` : "Add an account"), form,
      editing ? ui.h("p", { style: { marginTop: "12px" } }, ui.button(`Remove ${editing.name}`, () => {
        // at once, with an Undo (p10-02): no browser pop-up
        const id = editing.id, name = editing.name; editing = null;
        pending = ui.removeWithUndo(store, (p) => { p.estate.digital = (p.estate.digital ?? []).filter((x) => x.id !== id); }, name);
      }, { class: "danger" })) : null].filter(Boolean));
  };
  drawForm();
  // the three steps that cover most of it stay, one tap away under the form (um m5, p10-10)
  root.append(ui.card(null, out, formHost, ui.h("div", { class: "folds", style: { marginTop: "12px" } }, part(ctx, { id: "start", kind: "item", title: "Three things to do first", body: [ui.h("ol", { class: "dg-steps" },
    ui.h("li", {}, "Put every login in a password manager and turn on its emergency access."),
    ui.h("li", {}, "Name a legacy contact on your main email and phone accounts."),
    ui.h("li", {}, "Write the phone passcode and where the crypto recovery phrase is kept in your letter of instruction."))] }))));
  root.append(parts(ctx, { id: "how", kind: "how", says: "rules and tips", body: () => [
    ui.h("p", {}, "List the accounts here so the executor knows they exist."),
    ui.h("p", {}, "An account counts as planned when someone could get in: it is in a password manager with emergency access, a legacy contact is named on the account, or the way in is written down in a safe place and you name who knows where."),
    ui.h("p", {}, "The key ones are your email (it resets every other password) and the password manager; crypto too when Net worth holds any, because without the recovery phrase it is lost for good."),
    ui.h("ul", { class: "dg-steps" }, Object.values(KINDS).filter((k) => k.tip).map((k) => ui.h("li", {}, ui.h("b", {}, `${k.label}: `), k.tip))),
  ] }));
  root.append(links(ctx, [
    { href: "#/estate/documents", ask: "Are the will and the letter of instruction written?", says: "Estate documents" },
    { href: "#/estate/beneficiaries", ask: "Who gets each account?", says: "Beneficiary audit" },
    { href: "#/reports/if-something-happens", ask: "What would your family need if something happened to you?", says: "One packet to print" },
  ]));
}
