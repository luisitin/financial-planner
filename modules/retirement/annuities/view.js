// modules/retirement/annuities/view.js -- DOM only. Each annuity quote: what it pays, the return it pays
// like over your likely lifetime, what bonds paying the same would cost, and what buying it does to your
// plan; one form to add or change a quote. Runs on the PC when connected.
// "you" and "your" for the first adult Get started left unnamed ("Me"), with the verb to match (round 7)
import { nameIn, nameOf, verbFor, withA, needsWords } from "../../../core/words.js";
import { chanceShown } from "../../scenarios/compare/compute.js";
import { knownChance } from "../careful.js";
import { needsFirst } from "../needs.js";
import { PATHS } from "./compute.js";

let pending = null;   // the confirmation shown on the next render

const STYLE = `
.an-root .an-figs { list-style: none; margin: 0; padding: 0; }
.an-root .an-figs li { display: grid; grid-template-columns: 1fr auto auto; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--line); font-size: var(--fs-sm); align-items: baseline; }
.an-root .an-figs li:last-child { border-bottom: 0; }
.an-root .an-figs .an-h { color: var(--muted); font-size: var(--fs-xs); text-transform: uppercase; letter-spacing: .04em; }
.an-root .an-figs b { white-space: nowrap; text-align: right; min-width: 76px; }
.an-root .an-d { color: var(--text-2); font-size: var(--fs-sm); }
.an-root .an-v { font-weight: 650; margin: 8px 0 2px; }
.an-root .an-v.ok { color: var(--ok); } .an-root .an-v.warn { color: var(--warn); }
`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n / 10) * 10, cur);
  const pct = (x) => `${(Math.round(x * 1000) / 10).toFixed(1)}%`;
  const people = (plan.household?.people ?? []).filter((p) => p.role !== "dependent");
  const root = ui.h("div", { class: "an-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  const out = ui.h("div");
  // a removal carries its Undo and stays until the next change (ue-e1); other lines go after 4 seconds
  if (pending) { const said = pending; pending = null; const n = said.notice ? said.notice((t) => { pending = t; }) : ui.notice("ok", said); out.append(n); if (!said.notice) setTimeout(() => n.remove(), 4000); }
  const host = ui.h("div");
  root.append(host);
  host.append(ui.notice("info", "Running your plan with each quote..."));
  ctx.computeRemote("retirement/annuities", { today: fmt.today() }).then(draw, (e) => host.replaceChildren(ui.notice("error", `The quotes could not be checked: ${e}. Reload the page; if it keeps happening, check Will the money last? first.`)));

  function draw(d) {
    host.replaceChildren();
    let editing = null;
    if (!d.quotes.length) host.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "An income for life"),
      // one plain line (review 2026-11-26, p7-annuities-form-first: an eight-box form and a promise the page never showed first)
      ui.h("p", { class: "lede" }, d.ready ? "Got a quote from an insurer? Type two numbers and see." : "An income annuity turns savings into a monthly payment for life, like a pension you buy.")));
    // the plan cannot check a quote yet: what is missing, as buttons, and no form (stress test 2026-11-11: a quote added here was
    // "added" and then shown nowhere until the plan had its basics, so it was added twice)
    if (!d.ready) {
      const saved = (plan.retirement?.annuities ?? []).length;
      // the shared block of every retirement page that cannot answer yet (modules/retirement/needs.js): one button for the first
      // thing missing and the three-line checklist (review 2026-11-26, p7-empty-prereq-wall)
      host.append(ui.card(null, ...needsFirst(ui, d.missing, "To check a quote against your plan, the plan needs its basics first.", () => [ui.h("p", {}, needsWords("To check a quote against your plan, it needs", d.missing)), ui.row(ui.h("a", { class: "btn", href: "#/retirement/projection" }, "Will the money last? ›"))]),
        saved ? ui.h("p", { class: "muted small" }, `${saved === 1 ? "Your saved quote waits" : `Your ${saved} saved quotes wait`} here until then.`) : null));
      return;
    }
    for (const q of d.quotes) {
      const card = ui.card(q.name);
      card.append(ui.h("p", { class: "an-d" }, `${money(q.premium)} now for ${money(q.monthly)} a month from ${nameOf(q.personName)} ${q.startAge}${q.joint && q.partnerName ? `, for as long as ${nameIn(q.personName)} or ${nameIn(q.partnerName)} ${verbFor(q.partnerName, "lives", "live")}` : ", for life"}, ${q.cola ? "rising with prices" : "the same dollars every year"}${q.insurer ? ` (${q.insurer})` : ""}.`));
      const ladderBetter = q.ladderSaving < 0;
      if (q.rate !== null && Number.isFinite(q.rate)) card.append(
        ui.h("p", { class: `an-v ${ladderBetter ? "warn" : "ok"}` }, ladderBetter ? `Bonds paying the same until ${q.endAge} would cost ${money(q.ladderCost)}: less than the annuity.` : `Bonds paying the same until ${q.endAge} would cost ${money(q.ladderCost)}: the annuity is ${money(q.ladderSaving)} cheaper.`),
        ui.h("p", { class: "an-d" }, `It pays ${pct(q.payoutRate)} of the sum a year; over the lifetime ${q.joint ? "the two of you are" : `${nameIn(q.personName)} ${verbFor(q.personName, "is", "are")}`} likely to have, that is like ${withA(pct(q.rate))} return. The bonds stop at ${q.endAge}; the annuity keeps paying after, which is what it is for.`));
      if (q.tooBig) card.append(ui.notice("warn", `This quote costs ${money(q.premium)} and your savings are about ${money(q.savings)}, so the plan cannot pay for it today. Try a smaller sum.`));
      if (q.withIt) {
        const b = d.base, w = q.withIt;
        // the chance: Chance the money lasts' own figure for the plan when it ran on this visit, "with it" moved from it by the
        // difference on the same pretend futures; else "about", to the nearest 5 (as Compare; stress test 2026-11-11, review-w7 2)
        const known = knownChance(ctx);
        const bs = chanceShown(b.chance, null, known), ws = chanceShown(b.chance, w.chance, known);
        const row = (label, x, y) => ui.h("li", {}, ui.h("span", {}, label), ui.h("b", {}, x), ui.h("b", {}, y));
        card.append(ui.h("ul", { class: "an-figs", style: { marginTop: "10px" } },
          ui.h("li", {}, ui.h("span", {}), ui.h("span", { class: "an-h" }, "Plan now"), ui.h("span", { class: "an-h" }, "With it")),
          row("Chance the money lasts", bs.text, ws.text),
          row("Could spend a month", money(b.affordableMonthly), money(w.affordableMonthly)),
          row("Guaranteed income covers", q.floorBefore === null ? "-" : pct(q.floorBefore), q.floorAfter === null ? "-" : pct(q.floorAfter)),
          row("Left at the end", money(b.endReal), money(w.endReal))),
          ui.h("p", { class: "muted small" }, `Guaranteed income covers: Social Security, pensions and annuities as a share of the first retirement year's spending. Today's dollars. ${bs.about || ws.about ? `Both chances are tried on the same ${PATHS} pretend futures and rounded to the nearest 5; open Chance the money lasts for your plan's exact figure, and this page then uses it.` : "The plan's chance is the one from Chance the money lasts; \"with it\" moves it by how the quote did on the same pretend futures."}`));
      }
      card.append(ui.row(ui.button("Edit", () => { editing = (plan.retirement.annuities ?? []).find((y) => y.id === q.id); drawForm(true); formHost.scrollIntoView({ behavior: "smooth", block: "start" }); }, { class: "secondary" })));
      host.append(card);
    }
    const formHost = ui.h("div");
    // the two figures of a quote first; the rest is optional, behind "More details (optional)" (p7-annuities-form-first)
    const nextName = () => `Quote ${(plan.retirement?.annuities ?? []).length + 1}`;
    const fields = [
      // both amounts are needed (stress test 2026-11-11, RC-2: a quote with a name and no amounts was saved as $0)
      { key: "premium", label: "You pay", type: "money", min: 1, required: true, help: "the sum the insurer asks for" },
      { key: "monthly", label: "It pays a month", type: "money", min: 1, required: true },
      { key: "name", label: "Name of this quote", type: "text", more: true, help: `left empty, it is called ${editing ? "what it was" : nextName()}` },
      { key: "insurer", label: "Insurer", type: "text", more: true },
      { key: "personId", label: "On whose life", type: "select", options: people.map((p) => ({ value: p.id, label: p.name })), more: true },
      { key: "startAge", label: "From age", type: "number", min: 40, max: 90, step: "1", help: "now, or later (a deferred annuity)", more: true },
      // (a couple only: one adult has no "either of us")
      ...(people.length > 1 ? [{ key: "joint", label: "Keeps paying while either of us lives (joint life)", type: "checkbox", more: true }] : []),
      { key: "cola", label: "Rises with prices each year", type: "checkbox", more: true },
    ];
    const drawForm = (open = !d.quotes.length) => {
      formHost.innerHTML = "";
      if (!open && !editing) { formHost.append(ui.button("+ Add another quote", () => drawForm(true), { class: "secondary" })); return; }
      formHost.append(...[ui.h("h2", {}, editing ? `Change ${editing.name}` : "Add a quote"), ui.form(fields, editing ? { ...editing } : { personId: people.find((p) => p.role === "self")?.id ?? "", startAge: 65 }, (v) => {
        // the two figures make a quote; without them nothing is saved (the kit holds the form at the empty box)
        if (!(v.premium > 0) || !(v.monthly > 0)) return false;
        const clean = { name: String(v.name ?? "").trim() || (editing ? editing.name : nextName()), insurer: (v.insurer ?? "").trim(), personId: v.personId, premium: v.premium ?? 0, monthly: v.monthly ?? 0, startAge: v.startAge ?? 65, joint: !!v.joint, cola: !!v.cola };
        if (!clean.name) return;
        pending = editing ? "Changes saved." : `${clean.name} added.`;
        const id = editing?.id;
        store.update((p) => {
          p.retirement = p.retirement ?? {}; p.retirement.annuities = p.retirement.annuities ?? [];
          if (id) { const i = p.retirement.annuities.findIndex((y) => y.id === id); if (i >= 0) p.retirement.annuities[i] = { ...p.retirement.annuities[i], ...clean }; }
          else p.retirement.annuities.push({ id: ui.uid(), ...clean });
        });
      }, { moreHeld: editing ? undefined : false, submitLabel: editing ? "Save changes" : "See what it does", resetAfter: !editing, onCancel: (editing || d.quotes.length) ? () => { editing = null; drawForm(false); } : null }),
      editing ? ui.h("p", { style: { marginTop: "12px" } }, ui.button(`Remove ${editing.name}`, () => {
        // at once, with an Undo (no browser pop-up: ue-e1)
        const id = editing.id, name = editing.name; editing = null;
        pending = ui.removeWithUndo(store, (p) => { p.retirement.annuities = (p.retirement.annuities ?? []).filter((y) => y.id !== id); }, name);
      }, { class: "danger" })) : null].filter(Boolean));
    };
    drawForm();
    host.append(ui.card(null, out, formHost));
    host.append(ui.card("Good to know", ui.h("ul", {},
      ui.h("li", {}, "An income annuity turns a sum of savings into a monthly payment for as long as you live, like a pension you buy. It cannot run out, but the money is gone once paid. Quotes come free from insurers or comparison sites: give your age, the sum and when you want the payments to start."),
      ui.h("li", {}, "A quote here is a what-if: the plan only counts an annuity you have bought (add it as a pension)."),
      ui.h("li", {}, "Bought with savings outside retirement accounts, part of each payment is your own money back and is not taxed; inside an IRA it is all taxed. The plan taxes all of it, to be safe."),
      ui.h("li", {}, "Each state guarantees annuities up to a limit (often $250,000 per insurer) if an insurer fails, so spread larger amounts across several insurers.")),
      ui.row(ui.h("a", { class: "btn secondary", href: "#/retirement/pensions" }, "Pensions"), ui.h("a", { class: "btn secondary", href: "#/retirement/monte-carlo" }, "Chance the money lasts"))));
  }
}
