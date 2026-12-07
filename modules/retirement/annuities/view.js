// modules/retirement/annuities/view.js -- DOM only. Each annuity quote: what it pays, the return it pays
// like over your likely lifetime, what bonds paying the same would cost, and what buying it does to your
// plan; one form to add or change a quote. Runs on the PC when connected.
// "you" and "your" for the first adult Get started left unnamed ("Me"), with the verb to match (round 7)
import { nameIn, nameOf, verbFor, withA, needsWords } from "../../../core/words.js";
import { chanceShown } from "../../scenarios/compare/compute.js";
import { knownChance } from "../careful.js";
import { needsFirst } from "../needs.js";
import { parts, links } from "../../../core/ui/more.js";
import { PATHS } from "./compute.js";

let pending = null;   // the confirmation shown on the next render

const STYLE = `
.an-root .an-figs { list-style: none; margin: 0; padding: 0; }
.an-root .an-figs li { display: grid; grid-template-columns: 1fr auto auto; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--line); font-size: var(--fs-sm); align-items: baseline; }
.an-root .an-figs li:last-child { border-bottom: 0; }
.an-root .an-figs .an-h { color: var(--muted); font-size: var(--fs-xs); text-transform: uppercase; letter-spacing: .04em; }
.an-root .an-figs b { white-space: nowrap; text-align: right; min-width: 76px; }
.an-root .an-d { color: var(--text-2); font-size: var(--fs-sm); }
.an-root .an-w { margin: 4px 0 6px; }
`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n / 10) * 10, cur);
  const pct = (x) => `${(Math.round(x * 1000) / 10).toFixed(1)}%`;
  // a share of the spending in whole percent, rounded as Will the money last?'s "Paid by income" tile rounds it (p7-ann-result)
  const whole = (x) => (x === null || x === undefined ? "-" : fmt.pct(x, 0));
  const listOf = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
  const people = (plan.household?.people ?? []).filter((p) => p.role !== "dependent");
  const root = ui.h("div", { class: "an-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  // the green line stands at the top of the page, where the eye lands after the redraw (p7-ann-result: "Quote 1 added." landed
  // under every quote card)
  const out = ui.h("div");
  let saidLine = false;
  // a removal carries its Undo and stays until the next change (ue-e1); other lines go after 4 seconds
  if (pending) { const said = pending; pending = null; const n = said.notice ? said.notice((t) => { pending = t; }) : ui.notice("ok", said); out.append(n); saidLine = true; if (!said.notice) setTimeout(() => n.remove(), 4000); }
  const host = ui.h("div");
  root.append(host);
  host.append(ui.notice("info", "Running your plan with each quote..."));
  ctx.computeRemote("retirement/annuities", { today: fmt.today() }).then(draw, (e) => host.replaceChildren(ui.notice("error", `The quotes could not be checked: ${e}. Reload the page; if it keeps happening, check Will the money last? first.`)));

  /** The headline and its one sentence when no quote is on file yet: [h1, lede] from compute's floorNow, floorYear, floorFrom. */
  function heroWords(d) {
    const isNow = d.floorYear <= Number(String(fmt.today()).slice(0, 4));
    const when = isNow ? "this year" : `in ${d.floorYear}`;
    const share = fmt.pct(d.floorNow, 0);
    // the names as Will the money last? writes them ("Social Security", "pensions", "a partner's pay"): they follow "paid by",
    // so none takes a capital it does not have
    const From = listOf(d.floorFrom ?? []) || "income";
    const ask = "Got a quote? Type its two numbers below.";
    if (d.floorNow >= 1) return [`All your spending ${when} is paid by ${From}`, `${d.floorNow >= 1.005 ? `They bring in more than you spend (${share} of it)` : `That is ${share} of it`}${isNow ? "" : ", in your first year retired"}. Got a quote anyway? Type its two numbers below.`];   // (over 100%: "That is 201% of it" read as a mistake)
    if (d.floorNow > 0) {
      const lead = share === "100%" ? "Almost all of your spending" : d.floorNow < 0.005 ? "Less than 1% of your spending" : `${share} of your spending`;
      return [`${lead} ${when} is paid by ${From}`, `${isNow ? "" : "That is your first year retired. "}An annuity turns savings into a monthly payment for life, so more is paid whatever markets do. ${ask}`];
    }
    return [`Only savings pay for ${isNow ? "this year" : `${d.floorYear}, your first year retired`}`, "An annuity turns savings into a monthly payment for life. Got a quote? Type its two numbers below; Social Security that starts later is counted too."];
  }

  function draw(d) {
    host.replaceChildren();
    if (saidLine) host.append(out);
    let editing = null;
    if (!d.quotes.length) {
      // the plan's own answer first (p7-ann-hero): how much of the first retirement year income already pays, the share and the
      // names Will the money last? shows (compute's floorNow, floorYear, floorFrom); it states the share and names its year, and
      // never says whether to buy. No spending that year, or the plan not ready: one plain line (p7-annuities-form-first)
      const [h1, lede] = d.ready && d.floorNow !== null && d.floorNow !== undefined ? heroWords(d) : ["An income for life", d.ready ? "Got a quote from an insurer? Type two numbers and see." : "An income annuity turns savings into a monthly payment for life, like a pension you buy."];
      host.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, h1), ui.h("p", { class: "lede" }, lede)));
    }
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
    const how = [];   // the body of "How this is worked out": each quote's bond comparison and return
    let aboutChance = false, knownSeen = false;
    for (const q of d.quotes) {
      const card = ui.card(q.name);
      const b = d.base, w = q.withIt;
      // the chance: Chance the money lasts' own figure for the plan when it ran on this visit, "with it" moved from it by the
      // difference on the same pretend futures; else "about", to the nearest 5 (as Compare; stress test 2026-11-11, review-w7 2)
      const known = knownChance(ctx);
      const bs = w ? chanceShown(b.chance, null, known) : null, ws = w ? chanceShown(b.chance, w.chance, known) : null;
      if (w) { if (bs.about || ws.about) aboutChance = true; else knownSeen = true; }
      // what the quote does, first, in the page's own colour (p7-ann-result: an amber line that read backwards led the card)
      if (w) card.append(ui.h("p", { class: "an-w" }, `With it, about ${money(w.endReal)} is left at the end instead of ${money(b.endReal)}, in today's dollars; the chance the money lasts ${bs.text === ws.text ? `stays ${bs.text}` : `goes from ${bs.text} to ${ws.text}`}.`));
      card.append(ui.h("p", { class: "an-d" }, `${money(q.premium)} now for ${money(q.monthly)} a month from ${nameOf(q.personName)} ${q.startAge}${q.joint && q.partnerName ? `, for as long as ${nameIn(q.personName)} or ${nameIn(q.partnerName)} ${verbFor(q.partnerName, "lives", "live")}` : ", for life"}, ${q.cola ? "rising with prices" : "the same dollars every year"}${q.insurer ? ` (${q.insurer})` : ""}.`));
      // the bond comparison and the return it pays like: one tap away, in neutral words ("How this is worked out", below)
      if (q.rate !== null && Number.isFinite(q.rate)) how.push(ui.h("p", {}, ui.h("b", {}, q.name)),
        ui.h("p", { class: "an-d" }, q.ladderSaving < 0 ? `Bonds paying the same until ${q.endAge} would cost ${money(q.ladderCost)}, ${money(-q.ladderSaving)} less than this quote; the quote's extra buys payments after ${q.endAge}, for life.` : `Bonds paying the same until ${q.endAge} would cost ${money(q.ladderCost)}, ${money(q.ladderSaving)} more than this quote.`),
        ui.h("p", { class: "an-d" }, `It pays ${pct(q.payoutRate)} of the sum a year; over the lifetime ${q.joint ? "the two of you are" : `${nameIn(q.personName)} ${verbFor(q.personName, "is", "are")}`} likely to have, that is like ${withA(pct(q.rate))} return.`));
      if (q.tooBig) card.append(ui.notice("warn", `This quote costs ${money(q.premium)} and your savings are about ${money(q.savings)}, so the plan cannot pay for it today. Try a smaller sum.`));
      if (w) {
        const row = (label, x, y) => ui.h("li", {}, ui.h("span", {}, label), ui.h("b", {}, x), ui.h("b", {}, y));
        card.append(ui.h("ul", { class: "an-figs", style: { marginTop: "10px" } },
          ui.h("li", {}, ui.h("span", {}), ui.h("span", { class: "an-h" }, "Plan now"), ui.h("span", { class: "an-h" }, "With it")),
          row("Chance the money lasts", bs.text, ws.text),
          row("Could spend a month", money(b.affordableMonthly), money(w.affordableMonthly)),
          // the name and the rounding Will the money last? gives the same figure (p7-ann-result: one figure, two names)
          row("Paid by income", whole(q.floorBefore), whole(q.floorAfter)),
          row("Left at the end", money(b.endReal), money(w.endReal))),
          ui.h("p", { class: "muted small" }, "Paid by income: what comes in that year (Social Security, pensions, annuities, any pay) against its spending and health insurance, as Will the money last? counts it. Today's dollars."));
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
        // the save says the figures back (design log "A save says the figure back"), as typed
        const said = `${fmt.money(clean.premium, cur)} for ${fmt.money(clean.monthly, cur)} a month.`;
        pending = editing ? `${clean.name} saved: ${said}` : `${clean.name} added: ${said}`;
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
    host.append(ui.card(null, formHost));
    const tax = "Bought with savings outside retirement accounts, part of each payment is your own money back and is not taxed; inside an IRA it is all taxed. The plan taxes all of it, to be safe.";
    const n = d.quotes.length;
    // the 'what-if' bullet stays in sight: a quote is not in the plan, a reason to read the figures with care (R9 row 5)
    host.append(ui.card("Good to know", ui.h("ul", {},
      ui.h("li", {}, "An income annuity turns a sum of savings into a monthly payment for as long as you live, like a pension you buy. It cannot run out, but the money is gone once paid. Quotes come free from insurers or comparison sites: give your age, the sum and when you want the payments to start."),
      ui.h("li", {}, "A quote here is a what-if: the plan only counts an annuity you have bought (add it as a pension)."),
      n ? null : ui.h("li", {}, tax),
      ui.h("li", {}, "Each state guarantees annuities up to a limit (often $250,000 per insurer) if an insurer fails, so spread larger amounts across several insurers."))));
    // with a quote: the bond comparison, the futures the chances are tried on and the tax note, one tap away (p7-ann-result)
    if (n) host.append(parts(ctx, { id: "how", kind: "how", says: `${n} quote${n === 1 ? "" : "s"}`, body: () => [...how,
      aboutChance ? ui.h("p", { class: "an-d" }, `Both chances are tried on the same ${PATHS} pretend futures and rounded to the nearest 5; open Chance the money lasts for your plan's exact figure, and this page then uses it.`)
        : knownSeen ? ui.h("p", { class: "an-d" }, "The plan's chance is the one from Chance the money lasts; \"with it\" moves it by how the quote did on the same pretend futures.") : null,
      ui.h("p", { class: "an-d" }, tax)].filter(Boolean) }));
    host.append(links(ctx, [{ href: "#/retirement/pensions", ask: "Where do I add one I bought?", says: "Pensions" }, { href: "#/retirement/monte-carlo", ask: "What is the chance the money lasts?", says: "Chance the money lasts" }]));
  }
}
