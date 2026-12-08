// modules/insurance/ltc/view.js -- DOM only. The answer first (usability review 2026-11-26, p10-04): a headline that is
// the household's verdict (compute's answerOf), one line with the figures behind it (one per adult for a couple) and one
// filled button for the next step. Below it, shut parts: each adult's care dropped into the plan (does the money still
// last, how many years of care it could carry, what a policy on file changes, its terms), what care costs with the odds,
// and the care to plan for as a small form. Runs on the PC when connected.
import { CARE, COST_YEAR, CHANCE_AFTER_65, AVERAGE_YEARS, DEFAULTS, DEFAULT_WAIT_DAYS, DEFAULT_BENEFIT_YEARS, MAX_YEARS, answerOf } from "./compute.js";
import { nameIn, verbFor, needItem } from "../../../core/words.js";
import { unknownWords } from "../../retirement/projection/compute.js";
import { part, parts, links } from "../../../core/ui/more.js";

/** The page's own question inside the "we can't say yet" sentence (projection unknownWords). */
export const UNKNOWN_WHAT = "whether your savings could pay for care";
/** The headline while there is no verdict (working it out, could not, the basics first, we can't say yet). */
export const QUESTION = "Could your savings pay for care?";

let pending = null;   // the confirmation shown on the next render

const STYLE = `
.ltc-root .ltc-costs { list-style: none; margin: 4px 0 0; padding: 0; }
.ltc-root .ltc-costs li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--line); }
.ltc-root .ltc-costs li:last-child { border-bottom: 0; }
.ltc-root .ltc-costs li.on { font-weight: 650; }
.ltc-root .ltc-costs .ltc-v { white-space: nowrap; }
.ltc-root .ltc-verdict { font-weight: 650; margin: 8px 0 4px; }
.ltc-root .ltc-verdict.ok { color: var(--ok); } .ltc-root .ltc-verdict.bad { color: var(--bad); }
.ltc-root .ltc-d { color: var(--text-2); }
.ltc-root .ltc-line { margin: 0 0 6px; }
.ltc-root .ltc-recs { margin: 4px 0 8px; }
.ltc-root .ltc-short { color: var(--warn); }
.ltc-root .ltc-body h3 { margin: 10px 0 4px; }
`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n / 10) * 10, cur);
  // the first card's "about" figures, to the nearest $1,000 (the parts keep money(), to $10)
  const thou = (n) => fmt.money(Math.round(n / 1000) * 1000, cur);
  const yrs = (n) => { const r = Math.round(n * 2) / 2; return `${r % 1 ? `${Math.floor(r)}½` : r} year${r === 1 ? "" : "s"}`; };
  const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a.at(-1)}` : a[0] ?? "");
  const root = ui.h("div", { class: "ltc-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  if (pending) { const n = ui.notice("ok", pending); root.append(n); setTimeout(() => n.remove(), 4000); pending = null; }
  const host = ui.h("div");
  root.append(host);
  const hero = (title, ...body) => ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, title), ...body);
  // while the answer is worked out, and when it could not be: the question, never a verdict
  host.append(hero(QUESTION, ui.notice("info", "Running your plan with years of care in it...")));
  ctx.computeRemote("insurance/ltc", { today: fmt.today() }).then(draw, (e) => host.replaceChildren(hero(QUESTION, ui.notice("error", `Long-term care could not be worked out: ${e}. Reload the page; if it keeps happening, check Will the money last? first.`))));

  function draw(d) {
    host.replaceChildren();
    const a = answerOf(d);
    if (a.state === "missing") {
      host.append(hero(QUESTION, ui.h("p", { class: "lede" }, "It needs these first:"), ui.h("ul", {}, (d?.missing ?? []).map((m) => ui.h("li", {}, needItem(m)))), ui.row(ui.h("a", { class: "btn", href: "#/retirement/projection" }, "Will the money last?"))));
      return;
    }
    // the age the money runs out, said of the first adult: "you are 83", "Ana is 83"
    const whenAge = (age) => `${nameIn(d.primary)} ${verbFor(d.primary, "is", "are")} ${age}`;
    const carry = (p) => (p.maxYears >= MAX_YEARS ? `${MAX_YEARS} years or more` : `up to about ${yrs(p.maxYears ?? 0)}`);
    const couple = d.people.length > 1;
    const careParts = parts(ctx, ...d.people.map((p, i) => ({ id: `care-${p.id}`, kind: "item", title: `If ${nameIn(p.name)} needed care`, says: statusFor(p, a.people[i]), body: () => personBody(p, d, whenAge) })),
      { id: "costs", kind: "item", title: "What care costs", says: `${fmt.money(Math.round(d.care.yearly), cur)} a year`, body: () => costsBody(d) });
    const own = settingsPart(d, a);
    const ownCard = ui.h("section", { class: "card", dataset: { parts: "" } }, ui.h("div", { class: "folds" }, own));
    // the next step: a filled button (one on every first view)
    const openOwn = ui.button("Change the care to plan for", () => { own.open = true; try { own.scrollIntoView?.({ behavior: "smooth", block: "start" }); } catch { /* no scroll */ } });
    const go = (href, label) => ui.h("a", { class: "btn", href }, label);

    if (a.state === "unknown") {
      // nothing saved for retirement and nothing going in: the same "we can't say yet" as Will the money last? (whole-app sweep
      // x3, 2026-11-16); the one filled link
      host.append(hero(QUESTION, ui.h("p", { class: "lede" }, unknownWords(d.unknown, UNKNOWN_WHAT)), ui.row(go("#/balance/net-worth", "Add what you own ›"))));
    } else if (a.state === "short-anyway") {
      host.append(hero("Your plan runs short even without care",
        ui.h("p", { class: "lede" }, `${d.base.failAge ? `As it stands the money would run out when ${whenAge(d.base.failAge)}; care` : "Care"} would only make it run out sooner. Fix that first: Will the money last? shows how.`),
        ui.row(go("#/retirement/projection", "Will the money last?"))));
    } else {
      const ok = a.state === "pays";
      const shortOnes = d.people.filter((p, i) => !a.people[i].pays);
      const sameYears = d.people.every((p) => p.years === d.people[0].years);
      // a couple with the same care counted for both: said once under the lines, never twice in them
      const same = sameYears && d.people.every((p) => p.startAge === d.people[0].startAge);
      // what the savings could carry (compute's maxYears, the capacity), when no policy pays for anyone; with a policy paying
      // for someone, the years counted, as before
      const carryWords = (p) => (p.maxYears >= MAX_YEARS ? `${MAX_YEARS} years or more` : `about ${yrs(p.maxYears ?? 0)}`);
      const bySavings = a.people.every((x) => !x.byPolicy);
      const sameCarry = d.people.every((p) => carryWords(p) === carryWords(d.people[0]));
      const title = ok && bySavings
        ? (sameCarry ? `Your savings could pay for ${carryWords(d.people[0])} of care${couple ? " for either of you" : ""}`
          : `Your savings could pay for ${carry(d.people[0])} of care for ${nameIn(d.people[0].name)}, ${d.people.slice(1).map((p) => `${carry(p)} for ${nameIn(p.name)}`).join(", ")}`)
        : ok
        ? (sameYears ? `Your plan could pay for ${yrs(d.people[0].years)} of care${couple ? " for either of you" : ""}` : "Your plan could pay for care for either of you")
        : couple ? (shortOnes.length === d.people.length ? "Care for either of you would make the money run out" : `Care for ${nameIn(shortOnes[0].name)} would make the money run out`)
        : `${cap(yrs(d.people[0].years))} of care would make the money run out`;
      // one line per adult: what the care would cost and what the plan does with it (compute's figures)
      const lineOf = (p, i) => {
        const what = `${yrs(p.years)} of ${d.care.short} from ${p.startAge}`;
        const cost = `${couple ? `If ${nameIn(p.name)} needed ${same ? "it" : what}: about ${thou(p.costTotal)}` : `${cap(what)} would cost about ${thou(p.costTotal)} at today's prices`}`;
        // a policy with no name on file is "your care policy" (never "even with  paying")
        const names = (p.policy?.names ?? []).filter(Boolean);
        const pol = p.policy ? `${names.length ? list(names) : "your care policy"} paying about ${thou(p.policy.paysTotal)} of it` : "";
        if (a.people[i].pays) return `${cost}; ${pol ? `with ${pol}, the plan still lasts` : `${couple ? "the savings" : "your savings"} could carry ${carry(p)} of it and still last`}.`;
        if (pol) return `${cost}; even with ${pol}, the money would run out${p.withPolicy?.failAge ? ` when ${whenAge(p.withPolicy.failAge)}` : ""}.`;
        return `${cost}; about ${thou(p.shortToday)} more saved today would pay for it, or a long-term care policy.`;
      };
      // a couple (kit j50): the adults whose care the plan carries as a records list (the name, the cost, what was counted);
      // an adult who is short keeps the whole sentence, under the list, so what would pay for it is never lost
      const payers = couple ? d.people.filter((p, i) => a.people[i].pays) : [];
      const lines = couple ? [
        payers.length ? ui.h("ul", { class: "records ltc-recs" }, payers.map((p) => ui.h("li", {},
          ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, p.name), ui.h("span", { class: "rec-value" }, `about ${thou(p.costTotal)}`)),
          ui.h("div", { class: "rec-sub" }, `${yrs(p.years)} of ${d.care.short} from ${p.startAge} · ${p.policy ? "the policy and the plan still last" : "the plan still lasts"}`)))) : null,
        ...d.people.map((p, i) => (a.people[i].pays ? null : ui.h("p", { class: "lede ltc-line ltc-short" }, lineOf(p, i)))),
      ].filter(Boolean) : [ui.h("p", { class: "lede" }, lineOf(d.people[0], 0))];
      const noPolicy = shortOnes.some((p) => !p.policy);
      host.append(hero(title, ...lines,
        ui.row(ok ? openOwn : noPolicy ? go("#/insurance/policies", "Add a care policy you have") : go("#/retirement/projection", "Will the money last?"))));
    }
    host.append(careParts, ownCard);
    const more = links(ctx, [{ href: "#/insurance/policies", ask: "What policies do you have?", says: "Policies" }, { href: "#/retirement/longevity", ask: "How long might we live?", says: "How long to plan for" }]);
    if (more) host.append(more);
  }

  // a part's status: what the plan does with this adult's care, in a few words (never a figure the line does not say)
  function statusFor(p, ans) {
    if (!ans) return "";
    return ans.pays ? (ans.byPolicy ? "the policy pays" : "the plan pays") : "money runs out";
  }

  function personBody(p, d, whenAge) {
    const out = [];
    const what = `${yrs(p.years)} of ${d.care.short} from ${p.startAge}`;
    out.push(ui.row(
      ui.stat("Care would cost", money(p.costTotal), `${what}, today's prices`),
      ui.stat("Chance of reaching " + p.startAge, `${Math.round(p.reachChance * 100)}%`, "from How long to plan for"),
    ));
    if (d.unknown) {
      // we can't say yet: the hero says why; nothing here says "runs short"
    } else if (!d.base.success) {
      out.push(ui.h("p", { class: "ltc-verdict bad" }, "The plan runs short even without care."), ui.h("p", { class: "ltc-d" }, `Fix that first on the Will the money last? page. Care would only make the money run out sooner${p.self.failAge ? ` (the money would run out when ${whenAge(p.self.failAge)})` : ""}.`));
    } else if (p.self.success) {
      out.push(ui.h("p", { class: "ltc-verdict ok" }, `Your plan can pay for it and still last.`),
        ui.h("p", { class: "ltc-d" }, `The savings could carry ${p.maxYears >= MAX_YEARS ? `${MAX_YEARS} years or more` : `up to about ${yrs(p.maxYears)}`} of ${d.care.short} from ${p.startAge}; after ${what} about ${money(p.self.endReal)} is still left at the end. Paying for care from savings like this is called self-insuring.`));
    } else {
      out.push(ui.h("p", { class: "ltc-verdict bad" }, p.self.failAge ? `The money would run out when ${whenAge(p.self.failAge)}.` : "The money would run out before the end of the plan."),
        ui.h("p", { class: "ltc-d" }, `The savings could carry about ${yrs(p.maxYears ?? 0)} of ${d.care.short}. About ${money(p.shortToday)} more saved today would pay for ${what}; a long-term care policy is the other way to cover it. When savings run out, Medicaid pays for nursing-home care, in most states once savings are down to about $2,000.`));
    }
    if (p.policy) {
      const pol = p.policy;
      const lost = !pol.inflationProtected;
      out.push(ui.h("h3", {}, `With ${pol.names.join(" and ")}`),
        ui.h("p", {}, `It pays up to ${money(pol.monthly)} a month for ${pol.years} years after ${pol.waitDays} days. ${lost ? `It has no inflation protection, so by ${p.fromYear} that ${money(pol.monthly)} would buy what about ${money(pol.monthlyThenReal)} buys today.` : "Its benefit rises with prices."} For ${what} it would pay about ${money(pol.paysTotal)} in today's dollars; the premiums until then come to about ${money(pol.premiumsToStart)} in today's dollars${pol.premiumsToStart > pol.paysTotal ? ", more than it would pay out" : ""}.`),
        p.withPolicy ? ui.h("p", { class: "ltc-d" }, p.withPolicy.success ? `Paying the premiums from savings and counting what it pays, the plan ends with about ${money(p.withPolicy.endReal)}${p.self.success ? ` instead of ${money(p.self.endReal)} without the policy: ${p.withPolicy.endReal >= p.self.endReal ? "the policy comes out ahead" : "the policy costs the plan more than it pays back"}` : ""}.` : `Even with the policy the money would run out when ${whenAge(p.withPolicy.failAge)}.`) : null);
      out.push(...policyTerms(p));
    }
    return ui.h("div", { class: "ltc-body" }, ...out.filter(Boolean));
  }

  // the policy terms the Policies form does not ask (inside the adult's part: a heading, never a fold inside a fold)
  function policyTerms(p) {
    const out = [ui.h("h3", {}, "Policy terms"), ui.h("p", { class: "muted small" }, `Now: ${p.policy.waitDays} days' wait, ${p.policy.years} years of benefits.`)];
    for (const x of plan.insurance.policies.filter((y) => y.kind === "ltc" && y.personId === p.id)) {
      out.push(ui.h("h3", {}, x.name), ui.form([
        { key: "waitDays", label: "Waiting period (days)", type: "number", min: 0, step: "1", help: `leave blank for ${DEFAULT_WAIT_DAYS}` },
        { key: "benefitYears", label: "Years of benefits", type: "number", min: 0.5, step: "0.5", help: `leave blank for ${DEFAULT_BENEFIT_YEARS}` },
        { key: "inflationProtected", label: "The benefit rises with prices (an inflation rider)", type: "checkbox" },
      ], { waitDays: x.waitDays ?? "", benefitYears: x.benefitYears ?? "", inflationProtected: !!x.inflationProtected }, (v) => {
        pending = `${x.name} saved.`;
        store.update((pl) => { const t = pl.insurance.policies.find((y) => y.id === x.id); if (t) Object.assign(t, { waitDays: v.waitDays ?? null, benefitYears: v.benefitYears ?? null, inflationProtected: !!v.inflationProtected }); });
      }, { submitLabel: "Save" }));
    }
    return out;
  }

  // what care costs, with the odds behind it (the statistics live here, below the answer)
  function costsBody(d) {
    const costs = ui.h("ul", { class: "ltc-costs" }, Object.entries(CARE).map(([key, c]) => ui.h("li", { class: key === d.care.key ? "on" : null }, ui.h("span", {}, c.label), ui.h("span", { class: "ltc-v" }, `${fmt.money(Math.round(c.yearly * d.settings.costFactor), cur)} a year`))));
    return [
      ui.h("p", {}, `Almost ${Math.round(CHANCE_AFTER_65 * 10)} in 10 people turning 65 will need help with daily life at some point: at home, in assisted living or in a nursing home. Women need it for ${AVERAGE_YEARS.f} years on average, men for ${AVERAGE_YEARS.m}. Medicare pays for very little of it.`),
      ui.h("p", { class: "muted small" }, `The middle price across the country in ${COST_YEAR}${d.settings.costFactor !== 1 ? `, times ${Math.round(d.settings.costFactor * 100)}% for where you live` : ""}. Prices differ a lot by state: the survey's site has yours.`),
      costs,
      ui.h("p", { class: "muted small" }, "Figures: US Administration for Community Living; care costs from the CareScout (Genworth) Cost of Care Survey."),
    ];
  }

  // the care to plan for: a part with boxes ("Set my own numbers"), shut until tapped or the hero's button opens it
  function settingsPart(d, a) {
    const s = plan.insurance?.ltc ?? {};
    const set = ["startAge", "years"].filter((k) => s[k] !== null && s[k] !== undefined && s[k] !== "").length + (s.care && s.care !== DEFAULTS.care ? 1 : 0) + (Number(s.costFactor) > 0 && Number(s.costFactor) !== 1 ? 1 : 0);
    // a couple's "what was counted" line, moved here from the first card word for word (it says what these boxes set)
    const ppl = d.people ?? [];
    const same = ppl.length > 1 && ppl.every((p) => p.years === ppl[0].years && p.startAge === ppl[0].startAge);
    const counted = ppl.length > 1 && (a?.state === "pays" || a?.state === "short") ? ui.h("p", { class: "muted small" }, `${same ? `Counted: ${yrs(ppl[0].years)} of ${d.care.short} from ${ppl[0].startAge}, ` : "Counted "}at today's prices, for one of you at a time.`) : null;
    return part(ctx, { id: "care", kind: "own", set, says: `from age ${d.settings.startAge}`, holds: ["care", "startAge", "years", "costFactor"], body: () => [counted, ui.form([
      { key: "care", label: "Kind of care", type: "select", options: Object.entries(CARE).map(([value, c]) => ({ value, label: c.label })) },
      { key: "startAge", label: "From age", type: "number", min: 50, max: 110, step: "1", help: `leave blank for ${DEFAULTS.startAge}` },
      { key: "years", label: "For how many years", type: "number", min: 0.5, max: MAX_YEARS, step: "0.5", help: `leave blank to use the average, ${AVERAGE_YEARS.f} for women and ${AVERAGE_YEARS.m} for men (set on How long to plan for), 3 otherwise` },
      { key: "costFactor", label: "Costs where you live", type: "percent", min: 10, max: 400, help: "100% = the national middle price; 130% if your state costs 30% more" },
    ], { care: d.settings.care, startAge: s.startAge ?? "", years: s.years ?? "", costFactor: s.costFactor ?? 1 }, (v) => {
      pending = "Care settings saved.";
      store.update((pl) => { pl.insurance = pl.insurance ?? { policies: [] }; pl.insurance.ltc = { care: v.care, startAge: v.startAge ?? null, years: v.years ?? null, costFactor: v.costFactor ?? 1 }; });
    }, { submitLabel: "Save" })].filter(Boolean) });
  }
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
