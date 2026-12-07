// modules/household/contacts/view.js -- DOM only. The people and firms to call, grouped by what they do, each with a
// phone and email you can tap and the accounts and policies they handle (last four digits only). Banks and insurers
// named on your accounts and policies are offered as one-tap contacts.
import { compute, saveContact, removeContact, lastFour, ROLES, NO_FIRM } from "./compute.js";
import { part, links } from "../../../core/ui/more.js";

let pending = null;   // { text, part?, at?, undo? }: the confirmation shown on the next render, the part that stays open (R17), the
                      // contact whose open form it is drawn over (uz-z6), and its Undo
let editing = null;   // the id of the contact whose form is open
let adding = false;   // the add form is open on a page that already has contacts

const STYLE = `
.ct-root .rec-foot { flex-wrap: wrap; gap: 8px; }
.ct-root .ct-checks { list-style: none; padding: 0; margin: 0; }
.ct-root .ct-checks li { padding: 10px 0; border-top: 1px solid var(--line); }
.ct-root .ct-checks li:first-child { border-top: 0; }
.ct-root .ct-reach a { display: inline-flex; align-items: center; min-height: 44px; margin-right: 16px; }
.ct-root .ct-links { margin: 12px 0 4px; }
.ct-root .ct-link { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; min-height: 44px; border-top: 1px solid var(--line); padding: 6px 0; }
.ct-root .ct-link label { display: flex; align-items: center; gap: 10px; flex: 1 1 200px; min-height: 44px; }
.ct-root .ct-link input[type="checkbox"] { width: 22px; height: 22px; }
.ct-root .ct-link input[type="text"] { width: 96px; min-height: 44px; }
.ct-root .card h3 { margin-top: 18px; }
`;

export function render(page, ctx) {
  const { ui, plan, store } = ctx;
  const d = compute(plan);
  const root = ui.h("div", { class: "ct-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  const just = pending; pending = null;
  // an add from the suggestions: its line with an Undo, drawn over that contact's open form (uz-z6, p4-contacts-add-notice-lies)
  // an add from the suggestions (one, or all): its line carries an Undo that takes back exactly that save; one added is drawn
  // over that contact's open form (uz-z6, p4-contacts-add-notice-lies). The words after are set before the Undo's own redraw
  const added = just?.undo ? ui.notice("ok", just.text, {
    undo: () => { editing = null; adding = false; pending = { text: just.back, part: "suggestions" }; return just.undo(); },
    undone: (r) => { if (pending) pending.text = ui.undoneWords(r, just.back); },
  }) : null;
  const atForm = added && just.at && just.at === editing ? added : null;
  // a removal carries its Undo and stays until the next change (ue-e1); other lines go after 5 seconds
  if (just && !atForm) { const n = just.gone ? just.gone.notice((t) => { pending = { text: t }; }) : added ?? ui.notice("ok", just.text); root.append(n); if (!just.gone && !added) setTimeout(() => n.remove(), 5000); }
  const rerender = () => { page.replaceChildren(); render(page, ctx); };
  const accounts = (plan.accounts ?? []).filter((a) => a?.id && !NO_FIRM.includes(a.type));
  const policies = (plan.insurance?.policies ?? []).filter((p) => p?.id);

  if (d.empty) root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Who to call"),
    ui.h("p", { class: "lede" }, "Your advisor, accountant, lawyer, bank and insurers, and the person to call in an emergency, in one place, with the accounts each one handles. Only the last four digits of an account or policy number go here."),
    adding ? null : ui.row(ui.button("Add someone", () => { adding = true; rerender(); }))));

  if (d.checks.length && !d.empty) root.append(ui.card("Worth a look", ui.h("ul", { class: "ct-checks" }, d.checks.map((c) => ui.h("li", {}, c.text)))));

  // the contacts, grouped by role
  if (!d.empty) {
    const card = ui.card("Your contacts");
    for (const g of d.byRole) {
      card.append(ui.h("h3", {}, g.label), ui.h("ul", { class: "records" }, g.contacts.map((c) => (c.id === editing ? formRow(c) : record(c)))));
    }
    if (adding) card.append(ui.h("h3", {}, "Add someone"), contactForm(null));
    else if (!editing) card.append(ui.row(ui.button("+ Add someone else", () => { adding = true; rerender(); }, { class: "secondary" })));
    root.append(card);
  } else if (adding) root.append(ui.card("Add someone", contactForm(null)));

  // suggestions from the plan: one part (simple first, docs/OPTIONAL.md), open while no one is listed or while it is short;
  // one or two are simply shown (a part is worth a tap only with three rows or more)
  const suggest = () => [
    ui.h("p", { class: "muted small" }, "These banks, lenders and insurers come from the accounts and policies you already have. Add one, then fill in the phone number."),
    // all of them in one tap, said back with the total and an Undo (design log 2026-11-26 Budget)
    d.suggestions.length >= 2 ? ui.row(ui.button(`Add all ${d.suggestions.length}`, () => {
      const list = d.suggestions, total = list.length;
      let undo = null;
      pending = { part: "suggestions", text: `${total} contacts added from your accounts and policies. Type a phone number for each.`, back: `Those ${total} contacts are off your list again.`, undo: () => undo?.() };
      editing = null; adding = false;
      undo = ui.undoable(store, (q) => { for (const s of list) saveContact(q, { id: ui.uid(), role: s.role, firm: s.firm, accountIds: s.accountIds, policyIds: s.policyIds }); });
    }, { class: "secondary" })) : null,
    ui.h("ul", { class: "records" }, d.suggestions.map((s) => ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, s.firm)),
      ui.h("div", { class: "rec-sub" }, `${s.role === "bank" ? "Bank or lender" : "Insurer"} · ${s.what}`),
      ui.h("div", { class: "rec-foot" }, ui.button(`Add ${s.firm}`, () => {
        // saved at once; the form opens for its phone number, with the line and an Undo right above it (uz-z6)
        const id = ui.uid();
        let undo = null;
        pending = { part: "suggestions", at: id, text: `Added ${s.firm}. Type its phone number below, then tap Save.`, back: `${s.firm} is off your contacts again.`, undo: () => undo?.() };
        editing = id; adding = false;
        undo = ui.undoable(store, (q) => { saveContact(q, { id, role: s.role, firm: s.firm, accountIds: s.accountIds, policyIds: s.policyIds }); });
      }, { class: "secondary small" })))))];
  if (d.suggestions.length >= 3) root.append(part(ctx, { id: "suggestions", kind: "item", card: true, title: "From your accounts and policies", says: `${d.suggestions.length} to add`,
    open: d.empty || d.suggestions.length <= 3 || just?.part === "suggestions" ? true : undefined, body: suggest }));
  else if (d.suggestions.length) root.append(ui.h("section", { class: "card" }, ui.h("h2", {}, "From your accounts and policies"), ...suggest()));

  root.append(ui.h("p", { class: "muted small" }, "Never put passwords, full account numbers or Social Security numbers here."));
  // "More on this" once someone is listed: while the page is empty it keeps to its one way to start (no busier, critic F3)
  const more = d.contacts.length ? links(ctx, [{ href: "#/reports/if-something-happens", ask: "What would your family need if something happened to you?", says: "If something happens to us" }]) : null;
  if (more) root.append(more);

  // the open form of a contact; a contact just added from the suggestions has its line and Undo right above, and the two are
  // brought into view together
  function formRow(c) {
    const li = ui.h("li", {}, atForm && c.id === just.at ? atForm : null, contactForm(c));
    if (atForm && c.id === just.at) ui.reveal?.(li, { block: "center" });
    return li;
  }

  function record(c) {
    return ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, c.name || c.firm || "Someone")),
      c.name && c.firm ? ui.h("div", { class: "rec-sub" }, c.firm) : null,
      c.phone || c.email ? ui.h("div", { class: "rec-sub ct-reach" },
        c.phone ? ui.h("a", { href: `tel:${c.phone.replace(/[^\d+]/g, "")}` }, c.phone) : null,
        c.email ? ui.h("a", { href: `mailto:${c.email}` }, c.email) : null) : ui.h("div", { class: "rec-sub" }, ui.h("span", { class: "pill warn" }, "No phone or email")),
      c.links.length ? ui.h("div", { class: "rec-sub" }, `Handles: ${c.links.map((l) => `${l.name}${l.last4 ? ` (ending ${l.last4})` : ""}`).join(", ")}`) : null,
      c.notes ? ui.h("div", { class: "rec-sub" }, c.notes) : null,
      ui.h("div", { class: "rec-foot" }, ui.h("span", { class: "rec-actions" },
        ui.button("Edit", () => { editing = c.id; adding = false; rerender(); }, { class: "secondary small" }),
        ui.button("Remove", () => {
          // at once, with an Undo (no browser pop-up: ue-e1)
          if (editing === c.id) editing = null;
          const gone = ui.removeWithUndo(store, (q) => { removeContact(q, c.id); }, c.name || c.firm || "The contact");
          if (gone) pending = { text: gone.text, gone };
        }, { class: "secondary small" }))));
  }

  function contactForm(c) {
    const form = ui.form([
      { key: "role", label: "What they do", type: "select", options: Object.entries(ROLES).map(([value, r]) => ({ value, label: r.label })) },
      { key: "name", label: "Name", placeholder: "A person's name (optional for a firm)" },
      { key: "firm", label: "Firm or company", placeholder: "optional" },
      { key: "phone", label: "Phone" },
      { key: "email", label: "Email" },
      { key: "notes", label: "Notes", type: "textarea", rows: 2, help: "for example: the claims line, office hours, what they helped with" },
    ], c ?? { role: d.empty ? "emergency" : "advisor" }, (v) => {
      if (!String(v.name ?? "").trim() && !String(v.firm ?? "").trim()) { form.append(ui.notice("error", "Add a name or a firm.")); return; }
      const picked = { accountIds: [], policyIds: [], last4: {} };
      let bad = false;
      for (const row of links.querySelectorAll(".ct-link")) {
        const on = row.querySelector('input[type="checkbox"]').checked, typed = row.querySelector('input[type="text"]').value.trim();
        if (!on) continue;
        (row.dataset.kind === "account" ? picked.accountIds : picked.policyIds).push(row.dataset.id);
        if (typed && !lastFour(typed)) bad = true; else if (typed) picked.last4[row.dataset.id] = lastFour(typed);
      }
      if (bad) { form.append(ui.notice("error", "Type only the last four digits of a number, like 1234.")); return; }
      const id = c?.id ?? ui.uid();
      const who = String(v.name ?? "").trim() || String(v.firm ?? "").trim();
      pending = { text: c ? `${who} saved.` : `${who} added.` };
      editing = null; adding = false;
      store.update((q) => { saveContact(q, { ...v, id, ...picked }); });
    }, { submitLabel: c ? "Save" : "Add", onCancel: () => { editing = null; adding = false; rerender(); } });
    // the phone's number pad for Phone, the @ keyboard with no capital first letter for Email (F7)
    const tel = form.querySelector('input[name="phone"]'), mail = form.querySelector('input[name="email"]');
    if (tel) { tel.type = "tel"; tel.setAttribute("inputmode", "tel"); tel.setAttribute("autocomplete", "tel"); }
    if (mail) { mail.setAttribute("inputmode", "email"); mail.setAttribute("autocomplete", "email"); mail.setAttribute("autocapitalize", "off"); mail.setAttribute("spellcheck", "false"); }
    // the accounts and policies this contact handles
    const has = (kind, id) => (kind === "account" ? c?.accountIds : c?.policyIds)?.includes(id);
    const row = (kind, id, label) => ui.h("div", { class: "ct-link", "data-kind": kind, "data-id": id },
      ui.h("label", {}, ui.h("input", { type: "checkbox", checked: has(kind, id) ? true : null }), label),
      ui.h("input", { type: "text", inputmode: "numeric", maxlength: 4, placeholder: "last 4", "aria-label": `Last four digits for ${label}`, value: lastFour(c?.last4?.[id]) }));
    const links = ui.h("div", { class: "ct-links" },
      accounts.length || policies.length ? ui.h("p", { class: "muted small" }, "What they handle (check each one; the last four digits are optional):") : null,
      ...accounts.map((a) => row("account", a.id, a.name || "Account")),
      ...policies.map((p) => row("policy", p.id, p.name || "Policy")));
    form.insertBefore(links, form.querySelector(".form-actions"));
    return form;
  }
}
