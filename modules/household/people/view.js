// modules/household/people/view.js -- DOM only. A list of people you tap to edit, one form,
// and the household's tax filing status and state.
import { compute, ROLES, FILING_STATUSES, US_STATES, tiedTo, removePerson } from "./compute.js";
import { isYou, nameIn, NameIn, nameOf, verbFor, selfOf } from "../../../core/words.js";
import { part } from "../../../core/ui/more.js";

const FIELDS = (assumptions) => [
  { key: "name", label: "Name", type: "text", required: true, placeholder: "e.g. Ana" },
  { key: "role", label: "Who is this", type: "select", options: Object.entries(ROLES).map(([value, r]) => ({ value, label: r.label })) },
  { key: "birthDate", label: "Birth date", type: "date", help: "sets the ages the plan uses for retirement, insurance and how long the money needs to last" },
  { key: "retirementAge", label: "Retirement age", type: "number", min: 18, max: 100, step: "1", help: `leave blank to use the plan's assumption (${assumptions.retirementAge ?? 65})` },
  { key: "lifeExpectancy", label: "Plan to age", type: "number", min: 18, max: 120, step: "1", help: `how long the money must last; leave blank for ${assumptions.planEndAge ?? 95}` },
];

// The shell re-renders after store.update, so a confirmation waits here for the next render
// (design log 2026-09-15). { card: "people" | "taxes", text, undo? (the plan as it was: an Undo button puts it back) }
let pending = null;
// the open form outlives a save elsewhere on the page (the Taxes choices save at once): it used to shut, losing what was typed
// in it (p-career-household-system x-1); a new address starts closed
let kept = { route: null, editingId: null, showForm: false, draft: null };

export function render(root, ctx) {
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta?.currency;
  const d = compute(plan, { today: fmt.today() });
  if (kept.route !== ctx.route) kept = { route: ctx.route, editingId: null, showForm: false, draft: null };
  let editing = kept.editingId ? (plan.household?.people ?? []).find((x) => x.id === kept.editingId) ?? null : null;
  let removing = null;   // the person whose Remove was tapped: the form shows what goes with them instead
  // a change that can be taken back: the kit's green line with its Undo on its own row, as on every page (e1-P7); a save with
  // a retirement age already passed brings the form back as typed after the Undo, the cursor in Retirement age (e1-P3)
  let focusAge = false;
  const flash = (host) => {
    if (!pending) return;
    const said = pending; pending = null;
    const n = said.undoable
      ? ui.notice("ok", said.text, { undo: () => said.undo?.() ?? { done: 0, kept: 0 }, undone: (r) => {
        if (said.reopen && r?.done && !r.kept) { kept.editingId = said.reopen.id; kept.showForm = !said.reopen.id; kept.draft = said.reopen.draft; }
        pending = { card: "people", text: ui.undoneWords(r, said.back), focus: !!said.reopen };
      } })
      : ui.notice("ok", said.text);
    if (!said.undoable) setTimeout(() => n.remove(), 4000);
    focusAge = !!said.focus;
    host.append(n);
  };

  let numbers = null;   // the three tiles, one shut part under the Household card (va-a4, p4-people-stat-tiles)
  if (d.count === 0) {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "Who is in this plan?"),
      ui.h("p", { class: "lede" }, "Add yourself first, then a partner and anyone who depends on you; birth dates set the ages the plan uses."),
      ui.h("p", { class: "muted small" }, "Only a name and a role are required. You can fill in the rest later."),
    ));
  } else {
    // the answer first (va-a4, p4-people-stat-tiles): who is in the plan, who retires when, how long the plan lasts; every
    // figure from compute. The adult whose plan ends last is the one the plan must last for.
    const adults = d.people.filter((p) => p.role !== "dependent");
    const last = adults.filter((p) => p.planEndDate).sort((a, b) => String(b.planEndDate).localeCompare(String(a.planEndDate)))[0] ?? null;
    const me = d.self ?? d.people.find((p) => p.role !== "dependent") ?? d.people[0];
    const lede = [retiringSentence(adults), planSentence(d.horizonYears, last)].filter(Boolean).join(" ");
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, joined(d.people.map((p, i) => (i === 0 ? NameIn(p.name) : nameIn(p.name))))),
      lede ? ui.h("p", { class: "lede" }, lede) : null,
      ui.row(ui.h("a", { class: "btn", href: "#/cashflow/income" }, (plan.income ?? []).length ? "Check what comes in ›" : "Add what comes in ›"))));
    // retired by their own word (Get started) with a later age on file: no future "at 71, in 2027" under "Ruth is retired" (verify 2026-11-07)
    numbers = part(ctx, { id: "numbers", kind: "more", n: 3, noun: "numbers", card: true, body: [ui.row(
      ui.stat("People", String(d.count), [d.adults ? `${d.adults} adult${d.adults === 1 ? "" : "s"}` : null, d.dependents ? `${d.dependents} dependent${d.dependents === 1 ? "" : "s"}` : null].filter(Boolean).join(", ") || " "),
      me && me.yearsToRetirement !== null ? ui.stat(me.retired ? `${NameIn(me.name)} ${verbFor(me.name, "is", "are")} retired` : `Years until ${nameIn(me.name)} ${verbFor(me.name, "retires", "retire")}`, me.retired ? "now" : String(me.yearsToRetirement), me.retirementDate && !(me.retired && me.age !== null && me.age < me.retirementAge) ? `at ${me.retirementAge}, in ${me.retirementDate.slice(0, 4)}` : null) : null,
      d.horizonYears !== null ? ui.stat("The plan must last", `${d.horizonYears} years`, last && last.planEndAge !== null ? `until ${nameIn(last.name)} ${verbFor(last.name, "is", "are")} ${last.planEndAge}` : " ") : null,
    )] });
  }
  for (const w of d.warnings) {
    if (w.includes("Change it")) {
      const [before, after] = w.split("Change it");
      root.append(ui.h("div", { class: "notice warn" }, before, ui.h("a", { href: "#taxes", onClick: (e) => { e.preventDefault(); taxCard.scrollIntoView({ behavior: "smooth", block: "start" }); taxCard.querySelector("select")?.focus(); } }, "Change it"), after));
    } else root.append(ui.notice("warn", w));
  }

  const formHost = ui.h("div");
  const formCard = ui.card(null);
  let showForm = d.count === 0 || kept.showForm;
  const drawForm = () => {
    // a different form than the one typed in: its typing does not carry over
    if ((editing?.id ?? null) !== kept.editingId) kept.draft = null;
    kept.editingId = editing?.id ?? null; kept.showForm = showForm && d.count > 0;
    formHost.innerHTML = "";
    if (removing) { formHost.append(removePanel(removing)); return; }
    if (!showForm && !editing) {
      formHost.append(ui.button("+ Add another person", () => { showForm = true; drawForm(); }, { class: "secondary" }));
      return;
    }
    const values = editing ? { ...editing } : { role: d.count === 0 ? "self" : (d.self ? "partner" : "self") };
    formHost.append(ui.h("div", {},
      ui.h("h2", {}, editing ? `Edit ${isYou(editing.name) ? "your details" : nameIn(editing.name)}` : "Add a person"),
      ui.form(FIELDS(plan.assumptions ?? {}), values, (v) => {
        const clean = { name: v.name.trim(), role: v.role, birthDate: v.birthDate || "", retirementAge: v.retirementAge ?? null, lifeExpectancy: v.lifeExpectancy ?? null };
        if (!clean.name) return;
        // ages that cannot be: said at the box, nothing saved (F4: "Plan to age 30" for someone 38 was saved, and they read "retired")
        const age = ageOn(clean.birthDate, fmt.today());
        const retireAt = clean.retirementAge ?? Number(plan.assumptions?.retirementAge ?? 65);
        const who = clean.name;
        const refuse = (key, text) => { const box = formHost.querySelector(`input[name="${key}"]`); if (!box) return false; box.setCustomValidity(text); box.reportValidity(); (box.form ?? box).addEventListener("input", () => box.setCustomValidity(""), { once: true }); return false; };
        if (clean.lifeExpectancy !== null && age !== null && clean.lifeExpectancy <= age) return refuse("lifeExpectancy", `${who} is ${age} now. Plan to age is the age the money should last to, like 95.`);
        if (clean.lifeExpectancy !== null && clean.lifeExpectancy <= retireAt) return refuse("lifeExpectancy", `Plan to age is the age the money should last to, like 95: it has to be more than the retirement age (${retireAt}).`);
        // a retirement age already passed is saved at once and said plainly, with an Undo (no pop-up question: ue-e1)
        const retired = clean.retirementAge !== null && age !== null && clean.retirementAge < age && !(editing && Number(editing.retirementAge) === clean.retirementAge);
        const base = editing ? "Changes saved." : `${clean.name} added.`;
        // what was typed, so an Undo can bring the form back as it was (e1-P3)
        const typedForm = formHost.querySelector("form");
        const typed = typedForm ? Object.fromEntries(Array.from(typedForm.elements).map((el) => [el.name || el.getAttribute?.("name"), el.value]).filter(([k, x]) => k && typeof x === "string")) : null;
        const said = retired
          ? { card: "people", undoable: true, undo: null, text: `${base} ${who} is ${age} now and the retirement age is ${clean.retirementAge}, so the plan counts ${who} as already retired. If that is not so, tap Undo: the form comes back as you typed it.`,
            back: `Not saved: ${editing ? `the changes to ${who} are` : `${who} is`} back in the form as you typed ${editing ? "them" : "it"}. Change the retirement age and save.`, reopen: { id: editing?.id ?? null, draft: typed } }
          : { card: "people", text: base };
        pending = said;
        const target = editing;
        const write = (p) => {
          p.household = p.household ?? { people: [], filingStatus: "single", state: "" };
          p.household.people = p.household.people ?? [];
          if (target) { const i = p.household.people.findIndex((x) => x.id === target.id); if (i >= 0) p.household.people[i] = { ...p.household.people[i], ...clean }; }
          else p.household.people.push({ id: ui.uid(), ...clean });
        };
        editing = null; kept.editingId = null; kept.showForm = false; kept.draft = null;
        if (retired) said.undo = ui.undoable(store, write); else store.update(write);
      }, { submitLabel: editing ? "Save changes" : "Add person", resetAfter: !editing, onCancel: (editing || d.count > 0) ? () => { editing = null; showForm = false; kept.draft = null; drawForm(); } : null }),
      editing ? ui.h("p", { style: { marginTop: "12px" } }, ui.button(`Remove ${selfOf(editing.name, nameIn(editing.name))}`, () => { removing = editing; editing = null; drawForm(); formHost.scrollIntoView({ behavior: "smooth", block: "start" }); }, { class: "danger" })) : null,
    ));
    // what was typed in the open form outlives a save elsewhere on the page (the Taxes choices save at once; tester 2026-11-11:
    // the form stayed open but empty, so the next Save changes dropped the typing)
    const f = formHost.querySelector("form");
    if (f) {
      for (const [k, x] of Object.entries(kept.draft ?? {})) { const el = f.elements.namedItem?.(k) ?? f.elements[k]; if (el && "value" in el) el.value = x; }
      f.addEventListener("input", () => { kept.draft = Object.fromEntries([...f.elements].filter((el) => el.name && "value" in el).map((el) => [el.name, el.value])); });
    }
  };
  // Remove used to drop only the person, so their pay and accounts went on counting as the household's without a word.
  // Now it lists what is theirs and asks once: take it out too, or keep it as the household's.
  const removePanel = (person) => {
    const t = tiedTo(plan, person.id);
    const name = person.name;
    // the person as a sentence says them: "you" / "yourself" / "yours" for the unnamed first adult, "your spouse", or the name
    const who = nameIn(name), Who = NameIn(name), whom = selfOf(name, who), whose = isYou(name) ? "yours" : nameOf(name);
    const gone = isYou(name) ? "You are out of the plan" : `${Who} removed`;
    // their Social Security and their own papers go either way (`always`): only the rest can be kept, and the message
    // counts only what was kept (review 2026-11-02)
    const keepable = t.items.filter((i) => !i.always), always = t.items.filter((i) => i.always);
    const listed = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
    const finish = (keep) => {
      const n = t.items.length, k = keepable.length;
      const what = n === 1 ? t.items[0].name : `${n} things that were ${whose}`;
      const text = !n ? `${gone}.` : keep ? `${gone}. ${k === 1 ? `${keepable[0].name} now counts` : `${k} things that were ${whose} now count`} as the household's.${always.length ? ` ${listed(always.map((i) => i.name))} went with ${who}.` : ""}` : `${gone}, with ${what}.`;
      const said = { card: "people", undoable: true, undo: null, text: text + (t.leavesOneAdult && t.married ? " Taxes are now Single." : ""), back: isYou(name) ? "You are back in the plan, as before." : `${Who} is back, as before.` };
      pending = said;
      removing = null;
      said.undo = ui.undoable(store, (p) => { removePerson(p, person.id, { keep }); });
    };
    const amount = (i) => i.amount === null ? null : i.every === "a month" ? `${fmt.money(i.amount, cur)} a month` : i.every === "one time" ? `${fmt.money(i.amount, cur)} one time` : i.every === "owed" ? `${fmt.money(i.amount, cur)} owed` : i.every === "cover" ? `${fmt.money(i.amount, cur)} of coverage` : fmt.money(i.amount, cur);
    const kids = t.dependents ? (plan.household?.people ?? []).filter((x) => x.id !== person.id && x.role === "dependent").map((x) => x.name) : [];
    return ui.h("div", { class: "remove-person", style: { marginTop: "20px" } },
      ui.h("h2", {}, `Remove ${whom} from the plan?`),
      t.items.length ? [
        keepable.length ? [ui.h("p", {}, `These are ${whose} in the plan:`),
          ui.h("ul", { class: "page-list" }, keepable.map((i) => ui.h("li", {},
            ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, i.name), ui.h("div", { class: "d" }, i.where)),
            amount(i) ? ui.h("span", { class: "st amount" }, amount(i)) : null))),
          ui.h("p", { class: "muted small" }, `If ${who} ${verbFor(name, "has", "have")} left the household, take these out too. If they stay with you (a joint account, an inherited one), keep them as the household's.`)] : null,
        always.length ? [ui.h("p", {}, `These go with ${who} either way:`),
          ui.h("ul", { class: "page-list" }, always.map((i) => ui.h("li", {},
            ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, i.name), ui.h("div", { class: "d" }, i.where)),
            amount(i) ? ui.h("span", { class: "st amount" }, amount(i)) : null)))] : null,
      ] : ui.h("p", { class: "muted" }, `Nothing else in the plan is tied to ${who}.`),
      t.leavesOneAdult && t.married ? ui.notice("warn", `Taxes are set to ${FILING_STATUSES[plan.household.filingStatus]}. With one adult left the plan will use Single.${kids.length ? ` With ${kids.join(" and ")} at home you may file as head of household, which costs less tax: pick it under Taxes below.` : " Change it under Taxes below if you still file together this year."}`) : null,
      t.named.length ? ui.h("div", { class: "notice warn" }, `${Who} ${verbFor(name, "is", "are")} still named as a beneficiary on ${t.named.map((x) => x.name).join(" and ")}. Removing ${whom} here does not change that: only the bank or insurer can. `, ui.h("a", { href: t.named[0].href }, "Beneficiary audit")) : null,
      ui.h("div", { class: "row", style: { marginTop: "12px" } },
        keepable.length
          ? [ui.button(`Remove ${whom} and ${t.items.length === 1 ? "it" : `these ${t.items.length}`}`, () => finish(false), { class: "danger" }),
             ui.button(`Remove ${whom}, keep ${keepable.length === 1 ? "it" : always.length ? `the ${keepable.length} above` : "these"} as the household's`, () => finish(true), { class: "secondary" })]
          : ui.button(`Remove ${whom}${t.items.length ? ` and ${t.items.length === 1 ? "it" : `these ${t.items.length}`}` : ""}`, () => finish(false), { class: "danger" }),
        ui.button("Cancel", () => { removing = null; drawForm(); }, { class: "secondary" })),
    );
  };
  drawForm();

  if (d.count > 0) {
    const sub = (p) => {
      const bits = [];
      if (p.age === null) bits.push("no birth date yet"); else if (p.age < 0) bits.push("not born yet"); else bits.push(`age ${p.age}`);
      if (p.role !== "dependent" && p.retirementDate) bits.push(p.retired ? "retired" : `retires at ${p.retirementAge} (${p.retirementDate.slice(0, 4)})`);
      return bits.join(" · ");
    };
    root.append(ui.card("Household",
      ui.h("ul", { class: "page-list" }, d.people.map((p) => ui.h("li", { role: "button", tabindex: "0", style: { cursor: "pointer" },
        onClick: () => { editing = plan.household.people.find((x) => x.id === p.id); showForm = true; drawForm(); formHost.scrollIntoView({ behavior: "smooth", block: "start" }); },
        onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } } },
        ui.h("span", { class: "ic" }, (ROLES[p.role] ?? ROLES.dependent).icon),
        ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, p.name, " ", ui.h("span", { class: "pill" }, (ROLES[p.role] ?? ROLES.dependent).label)), ui.h("div", { class: "d" }, sub(p))),
        ui.h("span", { class: "st muted" }, "Edit ›"),
      ))),
      ui.h("p", { class: "muted small" }, "Tap a person to change their details."),
    ));
  }

  // With people on file the add form (folded or open) lives inside the Household card.
  const peopleOut = ui.h("div");
  if (pending?.card === "people") flash(peopleOut);
  const host = d.count > 0 ? root.lastElementChild : formCard;
  host.append(peopleOut, formHost);
  if (focusAge) { const box = formHost.querySelector('input[name="retirementAge"]'); if (box) { try { box.focus({ preventScroll: true }); } catch { } ui.reveal?.(box, { block: "nearest" }); } }
  if (host === formCard) root.append(formCard);
  if (numbers) root.append(numbers);

  const filing = ui.select(Object.entries(FILING_STATUSES).map(([value, label]) => ({ value, label })), d.filingStatus, { onChange: (e) => { pending = { card: "taxes", text: "Saved." }; store.update((p) => { p.household = p.household ?? { people: [], filingStatus: "single", state: "" }; p.household.filingStatus = e.target.value; }); } });
  const state = ui.select([{ value: "", label: "Choose a state" }, ...US_STATES.map((s) => ({ value: s, label: s }))], d.state, { onChange: (e) => { pending = { card: "taxes", text: "Saved." }; store.update((p) => { p.household = p.household ?? { people: [], filingStatus: "single", state: "" }; p.household.state = e.target.value; }); } });
  const taxOut = ui.h("div");
  const taxCard = ui.card("Taxes",
    ui.h("p", { class: "muted small" }, "Used by the tax pages later. Pick what you put on your federal return."),
    ui.h("div", { class: "form" }, ui.field("How you file your taxes", filing), ui.field("State you live in", state, "for state income tax")),
    taxOut,
  );
  taxCard.id = "taxes";
  if (pending?.card === "taxes") flash(taxOut);
  root.append(taxCard);
}

/** "A", "A and B", "A, B and C". */
const joined = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
/** Who retires when, soonest first, from compute's own fields; the adults with no birth date are left out; null when every
 * adult is retired or none has a birth date. "Bo retires in 2050 and Ana in 2055." / "Ruth is retired; Sam retires in 2027, at 70." */
export function retiringSentence(adults) {
  const dated = (adults ?? []).filter((p) => p.retirementDate);
  const done = dated.filter((p) => p.retired), ahead = dated.filter((p) => !p.retired).sort((a, b) => String(a.retirementDate).localeCompare(String(b.retirementDate)));
  if (!ahead.length) return null;
  const yr = (p) => String(p.retirementDate).slice(0, 4);
  const said = (p, start) => `${start ? NameIn(p.name) : nameIn(p.name)} ${verbFor(p.name, "retires", "retire")} in ${yr(p)}`;
  const rest = ahead.length === 1 ? `${said(ahead[0], !done.length)}, at ${ahead[0].retirementAge}.`
    : `${joined([said(ahead[0], !done.length), ...ahead.slice(1).map((p) => `${nameIn(p.name)} in ${yr(p)}`)])}.`;
  if (!done.length) return rest;
  return `${NameIn(done[0].name)}${done.slice(1).map((p) => ` and ${nameIn(p.name)}`).join("")} ${done.length > 1 || isYou(done[0].name) ? "are" : "is"} retired; ${rest}`;
}
/** "The plan lasts 59 years, until Ana is 95 in 2085." for the adult whose plan ends last; null without a horizon. */
export function planSentence(years, last) {
  if (years === null || years === undefined || !last || last.planEndAge === null || last.planEndAge === undefined || !last.planEndDate) return null;
  return `The plan lasts ${years} years, until ${nameIn(last.name)} ${verbFor(last.name, "is", "are")} ${last.planEndAge} in ${String(last.planEndDate).slice(0, 4)}.`;
}

/** Whole years from an ISO birth date to today; null without a date. */
function ageOn(birth, today) {
  const b = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(birth ?? "")), t = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(today ?? ""));
  if (!b || !t) return null;
  const a = Number(t[1]) - Number(b[1]) - ((Number(t[2]) * 100 + Number(t[3])) < (Number(b[2]) * 100 + Number(b[3])) ? 1 : 0);
  return a >= 0 ? a : null;
}
