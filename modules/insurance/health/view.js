// modules/insurance/health/view.js -- DOM only. The answer first (which plan costs you least, and by how much), then the
// plans you can choose between, each with what it costs in a quiet year, your usual year and a bad year; one form to add
// or change a plan (four boxes and a tick open, the share and the employer's HSA money folded: p10-10) (behind "+ Add another plan" once there is one); the coverage and a usual year's bills in a shut part
// (core/ui/more.js) whose boxes save as they are left (p10-03).
import { compute, QUIET, BAD } from "./compute.js";
import { parts, links } from "../../../core/ui/more.js";

let pending = null;       // the confirmation shown on the next render
let figuresSaid = null;   // the coverage part's own green line: the part opens on the redraw after its save and says it there

const STYLE = `
.hp-root .hp-list { list-style: none; margin: 0; padding: 0; }
.hp-root .hp-list li { padding: 12px 0; border-bottom: 1px solid var(--line); cursor: pointer; }
.hp-root .hp-list li:last-child { border-bottom: 0; }
.hp-root .hp-head { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; font-weight: 650; }
.hp-root .hp-head .hp-v { white-space: nowrap; }
.hp-root .hp-list li.hp-best .hp-v { color: var(--ok); }
.hp-root .hp-d { color: var(--text-2); font-size: var(--fs-sm); margin-top: 2px; }
.hp-root .hp-three { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 8px; }
.hp-root .hp-three div { background: var(--panel-2); border-radius: 8px; padding: 6px 8px; font-size: var(--fs-sm); }
.hp-root .hp-three b { display: block; font-size: var(--fs-md, 15px); }
.hp-root .hp-three span { color: var(--muted); font-size: var(--fs-xs); }
`;

// Simple first (p10-10): the four boxes compute() needs and the HSA tick open; the share after the deductible and the
// employer's HSA money wait under "More details (optional)" (a required box never folds; Save writes the same either way)
const FIELDS = [
  { key: "name", label: "Plan name", type: "text", required: true, placeholder: "e.g. Gold PPO" },
  { key: "premium", label: "Your premium a month", type: "money", required: true, min: 0, max: 100000, help: "what comes out of your pay, not the employer's share; type 0 if you pay none" },
  { key: "deductible", label: "Deductible a year", type: "money", required: true, min: 0, max: 1000000, help: "the family deductible if the plan covers your family; type 0 if there is none" },
  { key: "oopMax", label: "Out-of-pocket maximum a year", type: "money", required: true, min: 1, max: 1000000, help: "the most you could pay for care in a year" },
  { key: "hsa", label: "Can have a health savings account (HSA)", type: "checkbox" },
  { key: "coinsurance", label: "Your share after the deductible", type: "percent", min: 0, max: 100, more: true, help: "e.g. 20 for 20%; 0 if it pays everything after the deductible" },
  { key: "employerHsa", label: "Employer's HSA money a year", type: "money", min: 0, more: true, help: "HSA plans only" },
];

// The out-of-pocket maximum caps the year's bills, deductible included, so it cannot be below the deductible: the form
// holds with these words at the box (a plan with a 9,000 deductible and a 1,000 maximum was taken without a word).
function oopRule(f, moneyValue) {
  const ded = f.elements.deductible, oop = f.elements.oopMax;
  if (!ded || !oop) return;
  const rule = () => {
    if (oop.validationMessage && !oop.dataset.oopRule) return;   // the box's own message (not an amount, too big) comes first
    const a = moneyValue(ded), b = moneyValue(oop), bad = a !== null && b !== null && b < a;
    oop.setCustomValidity(bad ? "The out-of-pocket maximum cannot be lower than the deductible: check the two figures." : "");
    if (bad) oop.dataset.oopRule = "1"; else delete oop.dataset.oopRule;
  };
  oop.addEventListener("input", () => { delete oop.dataset.oopRule; rule(); });
  oop.addEventListener("blur", () => { delete oop.dataset.oopRule; rule(); });   // the box's own blur check clears it
  ded.addEventListener("input", () => { oop.dispatchEvent(new Event("input")); });
  rule();
  return () => { delete oop.dataset.oopRule; rule(); if (oop.validationMessage) { oop.reportValidity(); return false; } return true; };
}

/**
 * The page's headline and one sentence, from compute()'s own figures (p10-03): the question while there are no plans;
 * one plan's usual year; with two or more, the cheapest and by how much against the next (in whole dollars, as shown);
 * "about the same" when the two cheapest round to the same dollar. Pure. money(n) formats a whole-dollar amount.
 */
export function answerOf(d, money) {
  if (!d.count) return ["Which health plan costs you least?", "Type the numbers from each plan's summary of benefits; we add up a quiet, a usual and a bad year."];
  const order = [...d.plans].sort((a, b) => a.usual.total - b.usual.total);
  const best = d.plans.find((x) => x.best) ?? order[0];
  if (d.count === 1) return [`${best.name}: about ${money(best.usual.total)} in a usual year`, `Premiums plus your share of ${money(d.expected)} of bills. Add the other plans you can choose from to see which costs least.`];
  const next = order.find((x) => x.id !== best.id);
  const gap = Math.round(next.usual.total) - Math.round(best.usual.total);
  if (gap <= 0) return [`${best.name} and ${next.name} cost about the same`, `Both come to about ${money(best.usual.total)} in a usual year, with ${money(d.expected)} of bills; the bad year below may tip it.`];
  return [`${best.name} costs you least`, `About ${money(gap)} a year less than ${next.name} in a usual year, with ${money(d.expected)} of bills.`];
}

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const d = compute(plan, { today: fmt.today() });
  const root = ui.h("div", { class: "hp-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  let editing = null;
  const out = ui.h("div");
  // a removal carries its Undo and stays until the next change (ue-e1); other lines go after 4 seconds
  if (pending) { const said = pending; pending = null; const n = said.notice ? said.notice((t) => { pending = t; }) : ui.notice("ok", said); out.append(n); if (!said.notice) setTimeout(() => n.remove(), 4000); }

  // the answer first (p10-03): the question while there are no plans, then which plan costs least and by how much
  const [headline, sentence] = answerOf(d, money);
  const best = d.plans.find((x) => x.best);
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, headline),
    ui.h("p", { class: "lede" }, sentence),
    best ? ui.row(
      d.count > 1 ? ui.stat("Its usual year", money(best.usual.total), "premiums plus your share of the bills, less HSA savings") : null,
      ui.stat("Its worst year", money(best.worst), "premiums plus the out-of-pocket maximum, less HSA savings"),
    ) : null));
  for (const w of d.warnings) root.append(ui.notice("warn", w));

  if (d.count) {
    const list = ui.h("ul", { class: "hp-list" }, [...d.plans].sort((a, b) => a.usual.total - b.usual.total).map((x) => ui.h("li", { class: x.best ? "hp-best" : null, role: "button", tabindex: "0",
      onClick: () => { editing = (plan.insurance.health.plans ?? []).find((y) => y.id === x.id); drawForm(true); formHost.scrollIntoView?.({ behavior: "smooth", block: "start" }); },
      onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } } },
      ui.h("div", { class: "hp-head" }, ui.h("span", {}, x.name, x.hsa ? ui.h("span", { class: "pill", style: { marginLeft: "6px" } }, "HSA") : null), ui.h("span", { class: "hp-v" }, `${money(x.usual.total)} a year`)),
      ui.h("div", { class: "hp-d" }, `${money(x.premiumsYearly)} premiums + ${money(x.usual.oop)} of care${x.hsa ? ` − ${money(x.usual.employer + x.usual.taxSaved)} HSA money and tax saved` : ""}`),
      ui.h("div", { class: "hp-three" },
        ui.h("div", {}, ui.h("span", {}, "Quiet year"), ui.h("b", {}, money(x.quiet.total))),
        ui.h("div", {}, ui.h("span", {}, "Usual year"), ui.h("b", {}, money(x.usual.total))),
        ui.h("div", {}, ui.h("span", {}, "Bad year"), ui.h("b", {}, money(x.bad.total)))))));
    const cross = d.crossovers.map((c) => c.ranges.length ? `${c.name} would be cheaper with bills ${c.ranges.map((r) => r.to === null ? `over ${money(r.from)}` : r.from === 0 ? `under ${money(r.to + 250)}` : `between ${money(r.from)} and ${money(r.to)}`).join(" or ")} a year.` : `${c.name} costs more at any level of bills.`);
    root.append(ui.card("All in, a year", ui.h("p", { class: "muted small" }, `A quiet year is ${money(QUIET)} of bills, a bad year ${money(BAD)} (a hospital stay). Tap a plan to change it.`), list,
      cross.length ? ui.h("p", { class: "hp-d", style: { marginTop: "10px" } }, cross.join(" ")) : null,
      d.plans.some((x) => x.hsa) ? ui.h("p", { class: "hp-d" }, d.hsaLimit <= 0 ? "No HSA tax savings are counted: once you're on Medicare you can't add to an HSA. Money already in the account can still pay for care, tax-free." : `HSA tax savings count your care paid through the account, up to the ${money(d.hsaLimit)} ${d.tier === "family" ? "family" : "self-only"} limit, at ${Math.round(d.taxRate * 1000) / 10}% (income tax${d.payrollRate > 0 ? " plus payroll tax" : ""}). Money left in the account keeps growing tax-free.`) : null));
  }

  // add or edit a plan: open while the list is empty, behind "+ Add another plan" once there is one
  const formHost = ui.h("div");
  const drawForm = (open = !d.count) => {
    formHost.innerHTML = "";
    if (!open && !editing) { formHost.append(ui.button("+ Add another plan", () => drawForm(true), { class: "secondary" })); return; }
    const values = editing ? { ...editing } : { coinsurance: 0.2, hsa: false };
    // append() writes a null as the text "null": only real elements go in
    let oopOk = () => true;
    const f = ui.form(FIELDS, values, (v) => {
      if (!oopOk()) return false;
      const clean = { name: v.name.trim(), premium: v.premium, deductible: v.deductible, coinsurance: v.coinsurance ?? 0, oopMax: v.oopMax, hsa: !!v.hsa, employerHsa: v.hsa ? (v.employerHsa ?? 0) : 0 };
      if (!clean.name || clean.premium === null || clean.deductible === null || !(clean.oopMax > 0) || clean.oopMax < clean.deductible) return false;
      pending = editing ? "Changes saved." : `${clean.name} added.`;
      const id = editing?.id;
      store.update((p) => {
        p.insurance = p.insurance ?? { policies: [] }; p.insurance.health = p.insurance.health ?? {}; p.insurance.health.plans = p.insurance.health.plans ?? [];
        if (id) { const i = p.insurance.health.plans.findIndex((x) => x.id === id); if (i >= 0) p.insurance.health.plans[i] = { ...p.insurance.health.plans[i], ...clean }; }
        else p.insurance.health.plans.push({ id: ui.uid(), ...clean });
      });
      editing = null;
    }, { submitLabel: editing ? "Save changes" : "Add plan", resetAfter: !editing, moreHeld: editing ? undefined : false, onCancel: (editing || d.count) ? () => { editing = null; drawForm(false); } : null });
    oopOk = oopRule(f, ui.moneyValue) ?? oopOk;
    formHost.append(...[ui.h("h2", {}, editing ? `Change ${editing.name}` : "Add a plan"), f,
    editing ? ui.h("p", { style: { marginTop: "12px" } }, ui.button(`Remove ${editing.name}`, () => {
      // at once, with an Undo in the green line (p10-02): no browser pop-up
      const id = editing.id, name = editing.name; editing = null;
      pending = ui.removeWithUndo(store, (p) => { p.insurance.health.plans = (p.insurance.health.plans ?? []).filter((x) => x.id !== id); }, name);
    }, { class: "danger" })) : null].filter(Boolean));
  };
  drawForm();
  root.append(ui.card(null, out, formHost));

  // the coverage and a usual year's bills (p10-03): a shut part whose status says what it holds; the choice saves at once
  // and the bills when their box is left (never per keystroke), and the green line inside says what was saved
  const h = plan.insurance?.health ?? {};
  const whoOf = (t) => (t === "family" ? "you and your family" : "just you");
  const saveFigures = (patch) => {
    const tier = patch.tier ?? d.tier, expected = "expected" in patch ? patch.expected : (h.expected ?? null);
    figuresSaid = `Saved: ${whoOf(tier)}, about ${money(expected ?? 5000)} of bills a year${expected === null ? " (our guess)" : ""}.`;
    store.update((p) => { p.insurance = p.insurance ?? { policies: [] }; p.insurance.health = { ...(p.insurance.health ?? {}), tier, expected }; });
  };
  const tierBox = ui.select([{ value: "self", label: "Just me" }, { value: "family", label: "Me and family" }], d.tier,
    { name: "tier", onChange: (e) => saveFigures({ tier: e.target.value === "family" ? "family" : "self" }) });
  const bills = ui.moneyBox({ name: "expected", value: h.expected ?? "", min: 0, max: 10000000, placeholder: "5,000", label: "Medical bills in a usual year" });
  let sent = false;   // one save per visit of the box: Return then leaving it says "Saved" once
  const saveBills = () => {
    if (sent) return;
    if (bills.input.checkValidity && !bills.input.checkValidity()) { bills.input.reportValidity?.(); return; }   // the kit's words at the box
    const v = String(bills.input.value ?? "").trim() === "" ? null : ui.moneyValue(bills.input);
    if (v !== null && !(v >= 0)) return;
    if (v === (h.expected ?? null)) return;   // left as it was: nothing to save
    sent = true;
    saveFigures({ expected: v });
  };
  bills.input.addEventListener("change", saveBills);
  const said = figuresSaid; figuresSaid = null;
  const says = `${d.tier === "family" ? "family" : "just you"} · ${money(d.expected)}`;
  root.append(parts(ctx, { id: "figures", kind: "figures", says: says.length <= 20 ? says : money(d.expected), holds: ["tier", "expected"], open: said ? true : undefined,
    body: [
      said ? ui.notice("ok", said) : null,
      ui.h("p", { class: "muted small" }, `Counted now: ${whoOf(d.tier)}, with about ${money(d.expected)} of medical bills in a usual year. A change here is saved as you leave the box.`),
      // a form with no Save of its own: each box saves as it is left; Return in the bills box saves too
      ui.h("form", { class: "form", onSubmit: (e) => { e.preventDefault?.(); saveBills(); } },
        ui.field("Coverage for", tierBox),
        ui.field("Medical bills in a usual year", bills.box, "what the plan would be charged for your visits, prescriptions and tests (not what you paid). Last year's explanation of benefits shows it; $5,000 if unsure")),
      ui.h("p", { class: "muted small" }, `An HSA needs a deductible of at least ${money(d.hdhp.minDeductible)} and an out-of-pocket maximum of at most ${money(d.hdhp.maxOop)} (${d.tier === "family" ? "family" : "self-only"} coverage, ${d.year}).`),
    ] }));
  root.append(links(ctx, [
    { href: "#/taxes/hsa-fsa", ask: "What does a health savings account save?", says: "HSA and FSA" },
    { href: "#/insurance/policies", ask: "What insurance do you have?", says: "Policies" },
  ]));
}
