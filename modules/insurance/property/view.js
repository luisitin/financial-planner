// modules/insurance/property/view.js -- DOM only. The headline: how much more than the insurance covers a lawsuit could
// reach; then the checks one by one (the home's rebuild cost, the car limits, an umbrella, the deductibles), and two shut
// parts: how the headline is worked out, and the policy terms the Policies form does not ask.
import { compute, HOME_LIABILITY_DEFAULT } from "./compute.js";
import { compute as computePolicies, HOME_KINDS } from "../policies/compute.js";
import { links, parts } from "../../../core/ui/more.js";

let pending = null;   // the confirmation shown on the next render

const STYLE = `
.pr-root .pr-checks { list-style: none; margin: 0; padding: 0; }
.pr-root .pr-checks li { display: flex; gap: 10px; padding: 12px 0; border-bottom: 1px solid var(--line); }
.pr-root .pr-checks li:last-child { border-bottom: 0; }
.pr-root .pr-checks .pr-ic { flex: none; width: 10px; height: 10px; margin: 6px 6px 0; border-radius: 50%; background: var(--line-2); }
.pr-root .pr-checks .pr-ic.ok { background: var(--ok); } .pr-root .pr-checks .pr-ic.warn { background: var(--warn); }
.pr-root .pr-checks .pr-t { font-weight: 600; }
.pr-root .pr-checks .pr-d { color: var(--text-2); font-size: var(--fs-sm); margin-top: 2px; }
.pr-root .pr-checks a { display: inline-block; margin-top: 4px; min-height: 44px; line-height: 44px; }
`;

const TERMS = {
  landlord: null,
  home: [
    { key: "rebuildCost", label: "Cost to rebuild", type: "money", min: 0, help: "the insurer's replacement-cost estimate, on the declarations page or in its app" },
    { key: "liability", label: "Liability limit", type: "money", min: 0, help: "personal liability (coverage E), often $100,000 to $500,000" },
    { key: "deductible", label: "Deductible", type: "money", min: 0, help: "what you pay first on a claim" },
  ],
  auto: [{ key: "deductible", label: "Deductible", type: "money", min: 0, help: "collision deductible, per car" }],
};
// a landlord policy has the same terms: cost to rebuild, liability limit, deductible; its help in plain words (review 2026-11-06,
// UX 8: "personal liability (coverage E)" is homeowners jargon)
TERMS.landlord = TERMS.home.map((f) => (f.key === "liability" ? { ...f, help: "liability: if someone is hurt there and sues, often $300,000 to $1,000,000" } : f));

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const d = compute(plan, { today: fmt.today() });
  const root = ui.h("div", { class: "pr-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  if (pending) { const n = ui.notice("ok", pending); root.append(n); setTimeout(() => n.remove(), 4000); pending = null; }

  // the checks (usability review 2026-11-26, p10-08): a real gap is an amber dot, a good one green, a suggestion or a note
  // a quiet grey dot (no emoji carries meaning); the suggested umbrella reads as one ("Worth adding: ..."); each link says
  // what it does instead of "Go there"
  const suggestion = (c) => c.id === "umbrella" && d.suggestedUmbrella > 0;
  const linkFor = (c) => (c.id.startsWith("home-") ? "Add the home policy" : c.id.startsWith("rental-") ? (c.query?.edit ? "Change its kind on Policies" : "Add the landlord policy")
    : c.id === "renters" ? "Add the renters policy" : c.id === "auto" ? (d.auto ? "Add the car's liability limit" : "Add the car policy")
    : c.id === "deductibles" ? "See your cash" : "Open Policies");
  // each "Add the ... policy" opens Policies' add form on that kind (?add=home, landlord, auto), and the car's limit opens the
  // one car policy's form (?edit=<id>; with two or more cars on file it stays plain); a check's own query wins (ur r2)
  const cars = computePolicies(plan, { today: fmt.today() }).items.filter((x) => !x.ended && x.kind === "auto");
  const queryOf = (c) => (c.query ? c.query : c.id.startsWith("home-") || c.id === "renters" ? { add: "home" } : c.id.startsWith("rental-") ? { add: "landlord" }
    : c.id === "auto" ? (!d.auto ? { add: "auto" } : cars.length === 1 ? { edit: cars[0].id } : null) : null);
  const hrefOf = (c) => { const q = c.go.join("/") === "insurance/policies" ? queryOf(c) : c.query; return `#/${c.go.join("/")}${q ? `?${new URLSearchParams(q)}` : ""}`; };
  const titleOf = (c) => (suggestion(c) ? `Worth adding: ${c.title.charAt(0).toLowerCase()}${c.title.slice(1)}` : c.title);
  const dot = (c) => {
    const tone = suggestion(c) || c.ok === null ? "" : c.ok ? "ok" : "warn";
    return ui.h("span", { class: `pr-ic${tone ? ` ${tone}` : ""}`, role: "img", "aria-label": tone === "ok" ? "fine" : tone === "warn" ? "needs a look" : "worth knowing" });
  };
  // with policies on file, one filled button: the first gap's own step (its link in the list is then not drawn twice), else
  // Policies, where the limits are changed (p10-15: no filled button on the first view)
  // (a check the list below leaves out, the renters check of a plan with no account and no person, is never the button either)
  const blankPlan = (plan.accounts ?? []).length === 0 && (plan.household?.people ?? []).length === 0;
  const lead = d.hasAny ? d.checks.find((c) => c.go && c.ok === false && !suggestion(c) && !(c.id === "renters" && blankPlan)) ?? null : null;

  if (!d.hasAny) root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, "Your home, your car, a lawsuit"),
    // (two sentences: the words the checks' links now say came out of the hero, p10-05 and the page's word count)
    ui.h("p", { class: "lede" }, "Home and car insurance matter most for liability: what they pay if someone is hurt and sues. This page checks your coverage against what you own."),
    ui.row(ui.h("a", { class: "btn", href: "#/insurance/policies" }, "Add your policies"))));
  else {
    // the headline is the answer (usability review 2026-11-26, p10-01, p10-02): what a lawsuit could reach (compute's
    // exposed: net worth less retirement accounts) less the weaker liability coverage (liabilityCover) is `uncovered`; the
    // tiles said the same figure three times and are gone, every figure they held is in the headline and the line under it
    const reachOf = `${money(d.exposed)}, ${d.shielded > 0 ? "your net worth outside retirement accounts" : "your net worth"}`;
    const homePol = (plan.insurance?.policies ?? []).some((x) => HOME_KINDS.includes(x.kind)) && d.homeLiability > 0;
    const assumed = homePol && !d.homeLiabilityKnown ? ` The home policy's limit is taken as ${money(HOME_LIABILITY_DEFAULT)} until you enter it under Policy terms.` : "";
    let h1, lede;
    if (!d.auto && !d.homeLiability) {
      // only an umbrella (or an umbrella and a renters policy): compute counts no liability coverage under it
      if (d.exposed > 0.5) { h1 = `A lawsuit could reach ${money(d.exposed)}; no car or home policy is on file`; lede = "Add the car or home policy, so this page can check what stands in the way."; }
      else { h1 = "Your liability coverage is enough for what a lawsuit could reach"; lede = `It could reach ${reachOf}.`; }
    } else {
      h1 = d.uncovered > 0.5 ? `A lawsuit could reach ${money(d.uncovered)} more than your insurance covers` : "Your liability coverage is enough for what a lawsuit could reach";
      const say = (both) => `It could reach ${reachOf}; your liability coverage is ${money(d.liabilityCover)}${both && d.auto && d.homeLiability ? ", the lower of car and home" : ""}.${assumed}`;
      lede = say(true);
      if (lede.split(/\s+/).length > 40) lede = say(false);   // the first card stays at 40 words or fewer
    }
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, h1), ui.h("p", { class: "lede" }, lede),
      ui.row(lead ? ui.h("a", { class: "btn", href: hrefOf(lead) }, linkFor(lead)) : ui.h("a", { class: "btn", href: "#/insurance/policies" }, "Change your policies"))));
  }

  // the checks from what the plan knows (p10-03): with no account and no person, nothing says where anyone lives, so no
  // renters check; the liability check is the headline, its arithmetic in "How this is worked out" below
  const shown = d.checks.filter((c) => !(c.id === "renters" && blankPlan) && !(c.id === "liability" && d.hasAny));
  if (shown.length) {
    const list = ui.h("ul", { class: "pr-checks" }, shown.map((c) => ui.h("li", {}, dot(c), ui.h("div", {},
      ui.h("div", { class: "pr-t" }, titleOf(c)), ui.h("div", { class: "pr-d" }, c.text), c.go && c !== lead ? ui.h("a", { href: hrefOf(c) }, `${linkFor(c)} ›`) : null))));
    root.append(ui.card("The checks", list));
  }
  const liability = d.hasAny ? d.checks.find((c) => c.id === "liability") ?? null : null;

  // the terms the Policies form does not ask, as an item part (it stays shut after a Save: the green line confirms it)
  const editable = (plan.insurance?.policies ?? []).filter((x) => TERMS[x.kind]);
  let terms = null;
  if (editable.length) {
    const missing = editable.filter((x) => (x.kind === "home" || x.kind === "landlord") && !(Number(x.rebuildCost) > 0 && Number(x.liability) > 0)).length;
    // "all entered" only when every box below holds a figure (a deductible of 0 is a figure); a blank deductible says so (ur r2)
    const blankDeductible = editable.some((x) => x.deductible == null || x.deductible === "" || !Number.isFinite(Number(x.deductible)));
    const termsStatus = missing ? "home figures blank" : blankDeductible ? "deductible blank" : "all entered";
    const body = [];
    for (const x of editable) {
      body.push(ui.h("h3", { style: { margin: "12px 0 4px" } }, x.name), ui.form(TERMS[x.kind], Object.fromEntries(TERMS[x.kind].map((f) => [f.key, x[f.key] ?? null])), (v) => {
        pending = `${x.name} saved.`;
        store.update((p) => { const t = p.insurance.policies.find((y) => y.id === x.id); if (t) for (const f of TERMS[x.kind]) t[f.key] = v[f.key] ?? null; });
      }, { submitLabel: "Save" }));
    }
    terms = { id: "terms", kind: "item", title: "Policy terms", says: termsStatus, body };
  }
  const folds = parts(ctx, liability && { id: "how", kind: "how", says: "net worth and limits", body: ui.h("p", {}, liability.text) }, terms);
  if (folds) root.append(folds);
  // the way on, as the questions the pages answer, each naming its page (p10-11)
  root.append(links(ctx, [
    { href: "#/insurance/policies", ask: "What policies do you have?", says: "Policies" },
    { href: "#/balance/net-worth", ask: "What could a lawsuit reach?", says: "Net worth" },
  ]));
}
