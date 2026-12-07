// modules/insurance/policies/view.js -- DOM only. What the policies cost and cover up top, then one
// tappable list grouped by what each protects, one form to add or edit.
import { compute, KINDS, GROUPS, HOME_KINDS, namesHome, coverSummary, addKindOf } from "./compute.js";
import { links } from "../../../core/ui/more.js";
import { PERIOD_OPTIONS } from "../../../core/math/periods.js";
import { isYou } from "../../../core/words.js";

// the summary's lines, scoped to this page (p10-07)
const STYLE = `
.pol-sum .pol-lines { display: grid; gap: 8px; margin: 12px 0 4px; }
.pol-sum .pol-line { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 12px; }
.pol-sum .pol-k { font-weight: 600; }
.pol-sum .pol-none { color: var(--muted); }
`;

let pending = null;   // the confirmation shown on the next render (the shell re-renders after store.update)
let opened = null;    // the policy a link opened for editing (#/insurance/policies?edit=<id>), opened once (review 2026-11-06, UX 11)
let addOpened = null; // the arrival (ctx.route: one object per arrival, kept across redraws) whose link opened the add form (#/insurance/policies?add=auto): once per arrival, so a redraw after Save or Cancel does not open it again and a second tap on the link does (ur r2 and its check)

// three boxes first, in the order a person thinks of a policy: what kind, who, what it pays if the worst happens; everything
// else under "More details (optional)", the name too (left empty it is "<kind> for <person>"; review 2026-11-26, p10-01:
// a twenty-box form with a required made-up name first and the one button 1,700 px down)
const FIELDS = (people, homes) => [
  // the kind is picked with the chips drawn above the form (KIND_CHIPS); this list shows only after "Other" (c3 fix P10)
  { key: "kind", label: "Other kinds", type: "select", options: Object.entries(KINDS).map(([value, k]) => ({ value, label: k.label })) },
  { key: "personId", label: "Who is covered?", type: "select", options: [{ value: "", label: "Household / everyone" }, ...people.map((p) => ({ value: p.id, label: p.name }))] },
  // worded per kind once drawn (BENEFIT_ASK), and needed only where it is the figure every page reads (PAYS_NEEDED; c3 fix P3)
  { key: "benefit", label: "What does it pay if you die?", type: "money", min: 0, missing: "Type what it pays; the policy's papers say it." },
  { key: "name", label: "Name", type: "text", placeholder: "e.g. Ana's 20-year term", help: "left empty, it is called by its kind and who it covers", more: true },
  // which home a home or landlord policy insures (round 8 batch 6, landlord-2 and landlord-7: the pages paired them by list order)
  homes.length ? { key: "accountId", label: "Which home", type: "select", options: [{ value: "", label: "Not tied to one home" }, ...homes.map((a) => ({ value: a.id, label: a.name || "Home" }))], help: "the home on Net worth this policy insures", more: true } : null,
  { key: "insurer", label: "Insurer", type: "text", placeholder: "the company", more: true },
  { key: "premium", label: "Premium", type: "money", min: 0, help: "what you pay each time", more: true },
  { key: "period", label: "How often", type: "select", options: PERIOD_OPTIONS.filter((o) => o.value !== "once"), more: true },
  { key: "endDate", label: "Ends", type: "date", help: "term life: the last day of the term", more: true },
  { key: "renewalDate", label: "Renews", type: "date", help: "the next renewal, for policies that renew each year", more: true },
  { key: "cashValue", label: "Cash value", type: "money", min: 0, help: "whole or universal life only: from the latest statement", more: true },
  { key: "throughWork", label: "Through an employer (ends with the job)", type: "checkbox", more: true },
  { key: "notes", label: "Notes", type: "textarea", rows: 2, more: true },
].filter(Boolean);

/** The kinds as chips, the common ones first; "Other" opens the full list (c3 fix P10: a list showing "Term life" hid car and
 * health insurance). */
export const KIND_CHIPS = [["term", "Life"], ["disability", "Disability"], ["health", "Health"], ["home", "Home or renters"], ["auto", "Car"]];
/** The third box, in the words of each kind (c3 fix P3: "What does it pay if the worst happens?" asked a health policy for
 * its out-of-pocket maximum, which is what the person pays). */
export const BENEFIT_ASK = {
  term: "What does it pay if you die?", whole: "What does it pay if you die?", disability: "What does it pay a month if you cannot work?",
  ltc: "What does it pay a month for care?", health: "Most you would pay in a year (out-of-pocket maximum)", home: "How much it covers",
  landlord: "How much the building is covered for", auto: "Liability limit, per accident", umbrella: "Liability limit", other: "What it pays",
};
/** The kinds whose pay-out is needed to add them: the figure Life insurance needs and Disability read. Every other kind saves
 * with a premium alone, or with nothing but its kind, as before (c3 fix P3). */
export const PAYS_NEEDED = ["term", "whole", "disability", "ltc"];
export const benefitAsk = (kind) => `${BENEFIT_ASK[kind] ?? BENEFIT_ASK.other}${PAYS_NEEDED.includes(kind) ? "" : " (optional)"}`;

export function render(root, ctx) {
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(n, cur);
  const d = compute(plan, { today: fmt.today() });
  const people = plan.household?.people ?? [];
  const homes = (plan.accounts ?? []).filter((a) => a.type === "property");
  let editing = null;
  let startKind = null;   // the kind the add form starts on when a link asked for one (?add=<kind>); else Life

  if (d.count === 0) {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "What protects you?"),
      ui.h("p", { class: "lede" }, "Add each policy, and the plan can tell whether a death, an illness or a lawsuit would sink it."),
    ));
  } else {
    // who has which insurance and who has none, one sentence; a line per kind of protection with "none" in words; premiums quiet
    // (usability review 2026-11-26, p10-07: tiles mixed life with disability and showed a bare "$0"); one filled way on (p10-15)
    const cov = coverSummary(d.byPerson);
    const one = cov.kinds[0]?.rows.length === 1;
    const said = (r, monthly) => (r.amount > 0 ? `${money(r.amount)}${monthly ? " a month" : ""}` : null);
    const line = (k) => ui.h("div", { class: "pol-line" }, ui.h("span", { class: "pol-k" }, k.label),
      ui.h("span", {}, ...k.rows.flatMap((r, i) => {
        const v = said(r, k.monthly);
        const who = one ? null : `${isYou(r.name) ? "You" : r.name} `;
        return [i ? " · " : null, who, v ?? ui.h("span", { class: "pol-none" }, "none")];
      })));
    root.append(ui.h("section", { class: "card accent hero pol-sum" },
      ui.h("p", { class: "lede", style: { margin: 0 } }, cov.sentence ?? `${d.count} ${d.count === 1 ? "policy" : "policies"} on file.`),
      cov.kinds[0]?.rows.length ? ui.h("div", { class: "pol-lines" }, cov.kinds.map(line)) : null,
      d.premiumYearly > 0 ? ui.h("p", { class: "muted small", style: { margin: "8px 0 0" } }, `They cost ${money(d.premiumYearly)} a year (${money(d.premiumMonthly)} a month).`) : null,
      ui.row(ui.h("a", { class: "btn", href: "#/insurance/life-needs" }, "See how much coverage you need"))));
  }
  for (const w of d.warnings) root.append(ui.notice("warn", w));

  const formHost = ui.h("div");
  let showForm = d.count === 0;
  const drawForm = () => {
    formHost.innerHTML = "";
    if (!showForm && !editing) { formHost.append(ui.button("+ Add another policy", () => { showForm = true; drawForm(); }, { class: "secondary" })); return; }
    const values = editing ? { ...editing } : { kind: startKind ?? "term", period: "monthly", personId: people.find((p) => p.role === "self")?.id ?? "" };
    // "Which home" starts on the one home a home or landlord policy's name names ("Condo landlord policy": Condo), until one is picked (UX 11)
    if (editing && HOME_KINDS.includes(editing.kind) && !editing.accountId) { const named = homes.filter((a) => namesHome(editing, a.name)); if (named.length === 1) values.accountId = named[0].id; }
    formHost.append(ui.h("div", {},
      ui.h("h2", {}, editing ? `Edit ${editing.name}` : "Add a policy"),
      (() => { const f = ui.form(FIELDS(people, homes), { accountId: "", ...values }, (v) => {
        // a new life, disability or care policy needs what it pays (the figure Life insurance needs reads); any other kind
        // saves without it; a policy already on file keeps what it has (c3 fix P3)
        if (!editing && PAYS_NEEDED.includes(v.kind) && !(v.benefit > 0)) return ui.fieldError?.(f.querySelector('[name="benefit"]'), "Type what it pays; the policy's papers say it.") ?? false;
        const who = people.find((p) => p.id === v.personId)?.name;
        const autoName = `${KINDS[v.kind]?.label ?? "Policy"}${who ? ` for ${who}` : ""}`;
        const clean = { name: String(v.name ?? "").trim() || (editing?.name ?? autoName), kind: v.kind, personId: v.personId || "", insurer: (v.insurer ?? "").trim(), benefit: v.benefit ?? 0, premium: v.premium ?? 0, period: v.period || "monthly", endDate: v.endDate || "", renewalDate: v.renewalDate || "", cashValue: v.kind === "whole" ? (v.cashValue ?? 0) : null, throughWork: !!v.throughWork, notes: v.notes ?? "" };
        if (!clean.name) return;
        // "Which home": kept on a home or landlord policy only, and only when one is picked
        const home = HOME_KINDS.includes(v.kind) && v.accountId ? v.accountId : null;
        const named = home ? homes.find((a) => a.id === home)?.name : null;
        pending = editing ? `Changes saved${named ? `: it insures ${named}` : ""}.` : `${clean.name} added${named ? ` for ${named}` : ""}.`;
        store.update((p) => {
          p.insurance = p.insurance ?? { policies: [] }; p.insurance.policies = p.insurance.policies ?? [];
          const put = (x) => { const y = { ...x, ...clean }; if (home) y.accountId = home; else delete y.accountId; return y; };
          if (editing) { const i = p.insurance.policies.findIndex((x) => x.id === editing.id); if (i >= 0) p.insurance.policies[i] = put(p.insurance.policies[i]); }
          else p.insurance.policies.push(put({ id: ui.uid() }));
        });
        editing = null; startKind = null;
      }, { moreHeld: editing ? undefined : false, submitLabel: editing ? "Save changes" : "Add this policy", resetAfter: !editing, onCancel: (editing || d.count > 0) ? () => { editing = null; startKind = null; showForm = false; drawForm(); } : null });
        // "Which home" shows only for a home or landlord policy; the third box is worded for the kind and needed only for
        // life, disability and care; the kind is picked with chips, the full list only after "Other" (c3 fixes P3, P10)
        const kind = f.querySelector('[name="kind"]'), which = f.querySelector('[name="accountId"]')?.closest("label");
        const kindLab = kind?.closest("label"), pays = f.querySelector('[name="benefit"]'), paysLab = pays?.closest("label")?.querySelector(".field-label");
        const landlordLine = ui.h("p", { class: "muted small", style: { margin: "4px 0 0" } }, "A home you rent to others needs a landlord policy, not a homeowners one.");
        // a kind with no chip (an old policy's, or one a link asked for: landlord, umbrella) starts with the full list shown
        let showList = !KIND_CHIPS.some(([k]) => k === values.kind);
        const chipFor = ([k, label]) => ui.h("button", { type: "button", class: "chip", "data-kind": k, onClick: () => { if (kind) kind.value = k; showList = false; show(); } }, label);
        const chips = ui.h("div", { class: "chips", role: "group", "aria-label": "What kind of insurance?" }, ...KIND_CHIPS.map(chipFor),
          ui.h("button", { type: "button", class: "chip", "data-kind": "other", onClick: () => { showList = true; show(); kind?.focus?.(); } }, "Other"));
        const show = () => {
          const k = kind?.value ?? "term";
          if (which) which.style.display = HOME_KINDS.includes(k) ? "" : "none";
          if (kindLab) kindLab.style.display = showList ? "" : "none";
          landlordLine.style.display = k === "home" ? "" : "none";
          if (paysLab) paysLab.textContent = benefitAsk(k);
          if (pays) { if (PAYS_NEEDED.includes(k)) pays.setAttribute("required", ""); else pays.removeAttribute("required"); }
          const picked = showList ? "other" : KIND_CHIPS.some(([c]) => c === k) ? k : "other";
          for (const c of chips.childNodes ?? []) { const on = c.dataset?.kind === picked; c.classList?.toggle("on", on); c.setAttribute?.("aria-pressed", on ? "true" : "false"); }
        };
        kind?.addEventListener("change", show);
        f.prepend?.(ui.h("div", { class: "field" }, ui.h("span", { class: "field-label" }, "What kind of insurance?"), chips, landlordLine));
        show();
        return f; })(),
      editing ? ui.h("p", { style: { marginTop: "12px" } }, ui.button(`Remove ${editing.name}`, () => {
        // at once, with an Undo in the green line (p10-02): no browser pop-up
        const id = editing.id, name = editing.name; editing = null;
        pending = ui.removeWithUndo(store, (p) => { p.insurance.policies = (p.insurance?.policies ?? []).filter((x) => x.id !== id); }, name);
      }, { class: "danger" })) : null));
  };
  // a link to one policy (Auto, home, umbrella's "Go there": #/insurance/policies?edit=<id>) opens its form, once (review
  // 2026-11-06, UX 11: it landed at the top of the list)
  const want = ctx.route?.query?.edit ?? null;
  let jump = false;
  if (!want) opened = null;
  else if (want !== opened) { const x = (plan.insurance?.policies ?? []).find((y) => y.id === want); if (x) { editing = x; showForm = true; jump = true; } opened = want; }
  // a link to add one kind (Auto, home, umbrella's "Add the car policy": ?add=auto) opens the add form on that kind, once per
  // arrival (as ?type=spending on Will the money last? and the Document reader's ?kind= do: the shell keeps one route object
  // for a visit), writing nothing; ?edit wins when both are there; an unknown kind is ignored (ur r2)
  const wantKind = addKindOf(ctx.route?.query);
  if (wantKind && addOpened !== ctx.route) { addOpened = ctx.route; if (!editing) { startKind = wantKind; showForm = true; jump = true; } }
  drawForm();
  if (jump) setTimeout(() => formHost.scrollIntoView({ block: "start" }), 0);

  const out = ui.h("div");
  // a removal carries its Undo and stays until the next change (ue-e1); other lines go after 4 seconds
  if (pending) { const said = pending; pending = null; const n = said.notice ? said.notice((t) => { pending = t; }) : ui.notice("ok", said); out.append(n); if (!said.notice) setTimeout(() => n.remove(), 4000); }
  if (d.count > 0) {
    const card = ui.card("Your policies");
    for (const [group, label] of Object.entries(GROUPS)) {
      const list = d.items.filter((x) => x.group === group);
      if (!list.length) continue;
      card.append(ui.h("h3", { style: { margin: "14px 0 2px" } }, label), ui.h("ul", { class: "page-list" }, list.map((x) => ui.h("li", { role: "button", tabindex: "0", style: { cursor: "pointer", opacity: x.ended ? 0.6 : 1 },
        onClick: () => { editing = plan.insurance.policies.find((y) => y.id === x.id); showForm = true; drawForm(); formHost.scrollIntoView({ behavior: "smooth", block: "start" }); },
        onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } } },
        ui.h("span", { class: "ic" }, x.icon),
        ui.h("span", { class: "body" },
          ui.h("div", { class: "t" }, x.name, x.ended ? ui.h("span", { class: "pill" }, "ended") : x.renewsSoon ? ui.h("span", { class: "pill warn" }, "renews soon") : null),
          ui.h("div", { class: "d" }, [x.kindLabel, x.accountId && homes.some((a) => a.id === x.accountId) ? `insures ${homes.find((a) => a.id === x.accountId).name}` : x.personName, x.insurer, Number(x.benefit) > 0 ? `${x.benefitLabel.toLowerCase()} ${money(x.benefit)}` : null, x.cashValue ? `cash value ${money(x.cashValue)}` : null].filter(Boolean).join(" · ")),
          x.flags.length ? ui.h("div", { class: "d", style: { color: "var(--warn)" } }, x.flags.join("; ")) : null),
        ui.h("span", { class: "st amount" }, ...(x.premiumYearly > 0 ? [ui.h("div", {}, money(x.premiumYearly)), ui.h("div", { class: "muted small" }, "a year")] : [ui.h("div", { class: "muted small" }, x.throughWork ? "paid by work" : "Add what it costs")]), ui.h("div", { class: "muted small" }, "Edit ›"))))));
    }
    card.append(ui.h("p", { class: "muted small" }, "Tap a policy to change it."), out, formHost);
    root.append(card);
    // the way on, as the questions the pages answer, each naming its page (p10-11: "What the policies are for" and bare names)
    root.append(links(ctx, [
      { href: "#/insurance/disability", ask: "What if you could not work for months?", says: "Disability" },
      { href: "#/insurance/property", ask: "Would the home and car policies cover a lawsuit?", says: "Auto, home, umbrella" },
      { href: "#/scenarios/stress-tests", ask: "What would a death or an illness do to the plan?", says: "Stress tests" },
    ]));
  } else root.append(ui.card(null, out, formHost));
  root.append(ui.h("style", {}, `.st.amount { text-align: right; }${STYLE}`));
}
