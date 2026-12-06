// modules/retirement/longevity/view.js -- DOM only. Chances of reaching each age, per adult and
// for at least one of a couple, and the age the plan should run to; sex and health per person.
import { compute } from "./compute.js";
// "you" and "your" for the first adult Get started left unnamed ("Me"; round 7)
import { nameIn, nameOf, NameIn } from "../../../core/words.js";
// each of a couple in a shut part (usability batch um, m6)
import { part } from "../../../core/ui/more.js";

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

/** The choices a person's sex and health offer, in the words the page shows (the value is what the plan keeps). */
export const SEX_CHOICES = Object.freeze([{ value: "", label: "not given" }, { value: "f", label: "female" }, { value: "m", label: "male" }]);
export const HEALTH_CHOICES = Object.freeze([{ value: "better", label: "better than most (fit, non-smoker, long-lived family)" }, { value: "average", label: "about average" }, { value: "worse", label: "worse than most" }]);

/**
 * savedWords(before, after, id, what, label) -> the green line after a sex or health choice (usability batch um, m6,
 * p7-longevity-jargon-length: "saved: the chances above use it" named no answer). `before` and `after` are compute() of the
 * plan without and with the choice; it names the choice and the page's suggestion as it now stands, and what it said before
 * when that moved. A couple: the year the plan should run to; one adult: the age.
 */
export function savedWords(before, after, id, what, label) {
  const p = after.people.find((x) => x.id === id) ?? before.people.find((x) => x.id === id);
  const head = `Saved: ${nameOf(p?.name)} ${what} is ${String(label).replace(/ \(.*\)$/, "")}.`;
  if (after.either && before.either) {
    const a = after.either.planToYear ?? after.either.planTo, b = before.either.planToYear ?? before.either.planTo;
    return `${head} ${a === b ? `The page still suggests planning to ${a}.` : `The page now suggests planning to ${a} (it said ${b}).`}`;
  }
  const a = after.people.find((x) => x.id === id)?.planTo, b = before.people.find((x) => x.id === id)?.planTo;
  if (a === undefined || a === null) return head;
  return `${head} ${a === b ? `The page still suggests planning to age ${a}.` : `The page now suggests planning to age ${a} (it said ${b}).`}`;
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
    // (um-m6: "pick your health below" moved to the choice itself, with why it matters)
    ui.h("p", { class: "muted small" }, "From the Social Security Administration's life tables for the whole US. Not a prediction about you."),
  ));
  // a choice's green line stands beside the choice it confirms (the person's card or part); anything else at the top
  const note = pending; pending = null;
  const noticeOf = (text) => { const n = ui.notice("ok", text); setTimeout(() => n.remove(), 4000); return n; };
  if (note && !note.id) root.append(noticeOf(note.text));
  if (!d.hasData) { root.append(ui.row(ui.h("a", { class: "btn", href: "#/household/people" }, "Add birth dates on People"))); return; }
  // a couple: the figure the plan uses comes first, then each of them, shut (usability batch um, m6, p7-longevity-jargon-length:
  // a card per person, five bars and two choices each stood before it)
  if (d.either) root.append(ui.card("At least one of you",
    ui.h("ul", { class: "records" }, d.either.ages.map((a) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `Someone still here when ${nameIn(d.either.first)} would be ${a.age}`), ui.h("span", { class: "rec-value" }, fmt.pct(a.p, 0))), ui.h("div", { class: "progress", style: { margin: "6px 0 0" } }, ui.h("span", { style: { width: `${Math.round(a.p * 100)}%` } }))))),
    ui.h("p", { class: "muted small" }, "For a couple the plan must last as long as the longer life."),
    // the advice is the hero's button; the ages themselves stay on People (stress test 2026-11-11, RC-6; uf-f3 fix P8)
    // filled when the hero has no button: one filled way on in every first view (um-m6)
    ui.row(ui.h("a", { class: d.apply ? "btn secondary" : "btn", href: "#/household/people" }, "Change ages on People ›")),
  ));
  const alive = d.people.filter((x) => x.age !== null);
  const rows = [];
  for (const p of alive) {
    const sexSel = ui.select(SEX_CHOICES.map((c) => ({ ...c })), p.sex, { "aria-label": "Sex" });
    const healthSel = ui.select(HEALTH_CHOICES.map((c) => ({ ...c })), p.health, { "aria-label": "Health" });
    const mine = note?.id === p.id ? noticeOf(note.text) : null;
    const body = [
      mine,
      // "Life expectancy" said in plain words (p7-longevity-jargon-length); the caption says what an average means
      ui.row(ui.stat("Average lifespan", `${Math.round(p.expectancy)}`, "half live longer than this"), ui.stat("1 in 10 reach", `${p.planTo}`)),
      ui.h("ul", { class: "records" }, p.ages.map((a) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `Reaching ${a.age}`), ui.h("span", { class: "rec-value" }, fmt.pct(a.p, 0))), ui.h("div", { class: "progress", style: { margin: "6px 0 0" } }, ui.h("span", { style: { width: `${Math.round(a.p * 100)}%` } }))))),
      // a quiet choice, with why it matters; used the moment it is made (stress test 2026-11-11, RC-5)
      ui.h("p", { class: "muted small" }, "Women tend to live a few years longer than men, and fit non-smokers from long-lived families a few years longer again. Both change the chances above."),
      ui.h("div", { class: "form" }, ui.field("Sex", sexSel, "not given: the average of everyone"), ui.field("Health", healthSel)),
      // a single adult: the advice is the hero's button (stress test 2026-11-11, RC-6; uf-f3 fix P8); the age itself stays on People
      !d.either ? ui.h("div", { style: { marginTop: "16px" } }, ui.row(ui.h("a", { class: d.apply ? "btn secondary" : "btn", href: "#/household/people" }, "Change the age on People ›"))) : null,
    ];
    // saved, the figures follow, and the green line names the page's answer as it now stands (savedWords)
    const choose = (what, sel, list) => () => {
      const set = (pl) => { pl.retirement = pl.retirement ?? {}; pl.retirement.longevity = pl.retirement.longevity ?? {}; pl.retirement.longevity[p.id] = { sex: sexSel.value, health: healthSel.value }; };
      const next = structuredClone(plan); set(next);
      const label = list.find((c) => c.value === sel.value)?.label ?? sel.value;
      pending = { id: p.id, text: savedWords(d, compute(next, { today: fmt.today() }), p.id, what, label) };
      store.update(set);
    };
    sexSel.addEventListener("change", choose("sex", sexSel, SEX_CHOICES));
    healthSel.addEventListener("change", choose("health", healthSel, HEALTH_CHOICES));
    rows.push({ p, body, open: !!mine });
  }
  // one adult sees theirs at once; a couple opens each of them in place (a shut part each, core/ui/more.js; opening writes nothing)
  if (!d.either) for (const { p, body } of rows) root.append(ui.card(`${NameIn(p.name)}, ${p.age}`, ...body));
  else root.append(ui.card("Each of you", ui.h("div", { class: "folds" }, rows.map(({ p, body, open }) =>
    part(ctx, { id: `person-${p.id}`, kind: "item", title: `${NameIn(p.name)}, ${p.age}`, says: `1 in 10 reach ${p.planTo}`, open: open || null, body })))));
  // write the suggested "Plan to age" for each adult it names (household.people[].lifeExpectancy, the People page's box)
  function setAges(message) {
    pending = { id: null, text: message };
    store.update((pl) => { for (const x of pl.household?.people ?? []) if (d.apply.ages[x.id] !== undefined) x.lifeExpectancy = d.apply.ages[x.id]; });
  }
}
