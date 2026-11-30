// modules/retirement/longevity/view.js -- DOM only. Chances of reaching each age, per adult and
// for at least one of a couple, and the age the plan should run to; sex and health per person.
import { compute } from "./compute.js";
// "you" and "your" for the first adult Get started left unnamed ("Me"; round 7)
import { namesIn, nameIn, nameOf, NameOf } from "../../../core/words.js";

let pending = null;

/**
 * planWords(d, plan, today) -> { lede, end, endYear } | null: the page's first sentence, true to compute's own figures
 * (usability batch uf, track f3, p7-longevity-contradict: "about 100 (Ruth's age)" read as Ruth's own 1 in 10 age, 96,
 * beside cards saying "the plan runs to 100" and "the plan runs to 90"). A couple: until the first adult would be
 * either.planTo, in either.planToYear, when the chance that either is still alive is 1 in 10 or less. One adult: their
 * own 1 in 10 age. `end` says once where the plan runs to now: the latest year an adult's Plan to age ends it.
 */
export function planWords(d, plan, today) {
  if (!d?.hasData) return null;
  const alive = d.people.filter((p) => p.age !== null);
  const thisYear = Number(String(today ?? "").slice(0, 4)) || null;
  const born = (id) => { const b = (plan.household?.people ?? []).find((x) => x.id === id)?.birthDate; return b ? Number(String(b).slice(0, 4)) : null; };
  const ends = alive.map((p) => (born(p.id) === null ? null : born(p.id) + p.currentPlanEnd)).filter((y) => y !== null);
  const endYear = ends.length ? Math.max(...ends) : null;
  let lede;
  if (d.either) {
    lede = `Plan for the money to last until ${nameIn(d.either.first)} would be about ${d.either.planTo}${d.either.planToYear ? `, in ${d.either.planToYear}` : ""}: by then the chance that either of you is still alive is 1 in 10 or less.`;
  } else {
    const p = alive[0];
    const year = thisYear !== null ? thisYear + (p.planTo - p.age) : null;
    lede = `Plan to about ${p.planTo}${year ? `, in ${year}` : ""}: by then the chance of still being alive is 1 in 10 or less.`;
  }
  // how far the plan's end is from the suggestion, in the same words as the button under it (uf-f3 fix P8)
  const gap = (n, unit) => (n > 0 ? `, ${n} ${unit}${n === 1 ? "" : "s"} short of that` : n < 0 ? `, ${-n} ${unit}${n === -1 ? "" : "s"} past that` : "");
  const toYear = d.either ? d.either.planToYear : null;
  const end = endYear === null ? "" : d.either ? `Your plan runs to ${endYear} now${toYear ? gap(toYear - endYear, "year") : ""}.` : `Your plan runs to ${alive[0].currentPlanEnd} now${endYear ? ` (${endYear})` : ""}${gap(alive[0].planTo - alive[0].currentPlanEnd, "year")}.`;
  return { lede, end, endYear };
}

export function render(root, ctx) {
  const { ui, fmt, store, plan } = ctx;
  const d = compute(plan, { today: fmt.today() });
  const said = planWords(d, plan, fmt.today());
  function applyButton() {
    if (!d.apply) return null;
    if (d.either) return ui.row(ui.button(`Plan to ${d.apply.year} instead of ${d.apply.fromYear}`, () => setAges(`Your plan now runs to ${d.apply.year} (${d.people.filter((p) => d.apply.ages[p.id] !== undefined).map((p) => `${nameOf(p.name)} age ${d.apply.ages[p.id]}`).join(" and ")}: Plan to age on People). Will the money last? uses it.`)));
    const p = d.people.find((x) => d.apply.ages[x.id] !== undefined);
    return p ? ui.row(ui.button(`Plan to ${d.apply.ages[p.id]} instead of ${d.apply.from[p.id]}`, () => setAges(`Your plan now runs to ${nameOf(p.name)} age ${d.apply.ages[p.id]}${d.apply.year ? ` (${d.apply.year})` : ""}. Will the money last? uses it; Plan to age on People changes it back.`))) : null;
  }
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, "How long might the money need to last?"),
    ui.h("p", { class: "lede" }, said ? said.lede : "Plans usually run to 95; whether that is cautious or optimistic depends on you. This page shows the chance of reaching each age, once the adults have birth dates on the People page."),
    said?.end ? ui.h("p", {}, said.end) : null,
    // the one tap that follows the advice stands right under the plan's end (uf-f3 fix P8: it was three screens down, outlined)
    applyButton(),
    ui.h("p", { class: "muted small" }, `From the Social Security Administration's life tables for the whole US.${d.hasData ? " Healthy non-smokers with long-lived parents tend to live longer: pick your health below." : ""} Not a prediction about you.`),
  ));
  const out = ui.h("div");
  if (pending) { const n = ui.notice("ok", pending); out.append(n); setTimeout(() => n.remove(), 4000); pending = null; }
  root.append(out);
  if (!d.hasData) { root.append(ui.row(ui.h("a", { class: "btn", href: "#/household/people" }, "Add birth dates on People"))); return; }
  for (const p of d.people.filter((x) => x.age !== null)) {
    const sexSel = ui.select([{ value: "", label: "not said" }, { value: "f", label: "female" }, { value: "m", label: "male" }], p.sex, { "aria-label": "Sex" });
    const healthSel = ui.select([{ value: "better", label: "better than most (fit, non-smoker, long-lived family)" }, { value: "average", label: "about average" }, { value: "worse", label: "worse than most" }], p.health, { "aria-label": "Health" });
    root.append(ui.card(`${p.name}, ${p.age}`,
      ui.row(ui.stat("Life expectancy", `${Math.round(p.expectancy)}`, "the average; half live longer"), ui.stat("1 in 10 reach", `${p.planTo}`)),
      ui.h("ul", { class: "records" }, p.ages.map((a) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `Reaching ${a.age}`), ui.h("span", { class: "rec-value" }, fmt.pct(a.p, 0))), ui.h("div", { class: "progress", style: { margin: "6px 0 0" } }, ui.h("span", { style: { width: `${Math.round(a.p * 100)}%` } }))))),
      ui.h("div", { class: "form" }, ui.field("Sex", sexSel, "the tables differ; leave it blank for the average"), ui.field("Health", healthSel)),
      // a single adult: the advice is the hero's button (stress test 2026-11-11, RC-6; uf-f3 fix P8); the age itself stays on People
      !d.either ? ui.row(ui.h("a", { class: "btn secondary", href: "#/household/people" }, "Change the age on People ›")) : null,
    ));
    // a choice from a list is used the moment it is made (stress test 2026-11-11, RC-5: nothing changed until a separate Save, and
    // leaving dropped it): saved, the figures follow, and the green line says so
    const choose = (what) => () => {
      pending = `${NameOf(p.name)} ${what} saved: the chances above use it.`;
      store.update((pl) => { pl.retirement = pl.retirement ?? {}; pl.retirement.longevity = pl.retirement.longevity ?? {}; pl.retirement.longevity[p.id] = { sex: sexSel.value, health: healthSel.value }; });
    };
    sexSel.addEventListener("change", choose("sex"));
    healthSel.addEventListener("change", choose("health"));
  }
  if (d.either) root.append(ui.card(`At least one of ${namesIn([d.either.first, d.either.second])}`,
    ui.h("ul", { class: "records" }, d.either.ages.map((a) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `Someone still here when ${nameIn(d.either.first)} would be ${a.age}`), ui.h("span", { class: "rec-value" }, fmt.pct(a.p, 0))), ui.h("div", { class: "progress", style: { margin: "6px 0 0" } }, ui.h("span", { style: { width: `${Math.round(a.p * 100)}%` } }))))),
    ui.h("p", { class: "muted small" }, "For a couple the plan must last as long as the longer life."),
    // the advice is the hero's button; the ages themselves stay on People (stress test 2026-11-11, RC-6; uf-f3 fix P8)
    ui.row(ui.h("a", { class: "btn secondary", href: "#/household/people" }, "Change ages on People ›")),
  ));
  // write the suggested "Plan to age" for each adult it names (household.people[].lifeExpectancy, the People page's box)
  function setAges(message) {
    pending = message;
    store.update((pl) => { for (const x of pl.household?.people ?? []) if (d.apply.ages[x.id] !== undefined) x.lifeExpectancy = d.apply.ages[x.id]; });
  }
}
