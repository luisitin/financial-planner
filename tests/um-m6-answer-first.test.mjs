// tests/um-m6-answer-first.test.mjs -- usability batch um, m6 (2026-12-06; p7-longevity-jargon-length, p7-healthcare-intro,
// p7-hero-longtext): How long to plan for and Healthcare before 65 say this household's answer first, for every invented
// household (tests/uf-f3-plans.mjs). Only words and their order change: compute() is untouched (tests/uf-f3-invariance.test.mjs).
//   How long to plan for: a couple reads "At least one of you" before any one person; each person is a shut part; one adult
//     sees theirs at once; "Average lifespan", never "Life expectancy"; a sex or health choice names the page's new answer.
//   Healthcare before 65: the first sentence is who needs cover before 65, for how long and about what a year, or that no one
//     does and why, or the shared block of what to add first; the marketplace and its cliff come after, the cliff word for word.
//   Both: one filled button in each first view.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { plans, T } from "./uf-f3-plans.mjs";
import * as fmt from "../core/format.js";
import { compute as lifeOf } from "../modules/retirement/longevity/compute.js";
import { savedWords, SEX_CHOICES, HEALTH_CHOICES } from "../modules/retirement/longevity/view.js";
import { compute as coverOf } from "../modules/retirement/healthcare/compute.js";
import { coverWords, LEAD, MARKET } from "../modules/retirement/healthcare/view.js";

const ALL = await plans();
const url = (k) => new URL(`../modules/${k}/view.js`, import.meta.url).href;
const cls = (e) => e.className || "";
const lede = (root) => textOf(root.all().find((e) => /\blede\b/.test(cls(e))));
const shut = (el, root) => { for (let p = el.parentNode; p && p !== root; p = p.parentNode) if (p.tagName === "DETAILS" && !p.open && !(el.closest?.("summary"))) return true; return false; };
/** Filled buttons a person sees without opening anything: a plain button, or a link drawn as a button, not outlined. */
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(cls(e)))) && !/\b(secondary|chip|link|ghost)\b/.test(cls(e)) && !shut(e, root));
const money = (n) => fmt.money(Math.round(n), "USD");

test("How long to plan for: a couple reads 'At least one of you' first, each person shut; one adult sees theirs at once", async () => {
  let couples = 0, singles = 0;
  for (const { name, plan } of ALL) {
    const d = lifeOf(structuredClone(plan), { today: T });
    const r = await renderPage(url("retirement/longevity"), plan, T);
    const text = textOf(r.root);
    assert.equal(filled(r.root).length, 1, `${name}: one filled button (${filled(r.root).map(textOf).join(" | ")})`);
    assert.doesNotMatch(text, /Life expectancy|not said/, name);
    if (!d.hasData) continue;
    const people = r.root.all().filter((e) => e.tagName === "DETAILS" && e.dataset.part?.startsWith("person-"));
    if (d.either) {
      const at = text.indexOf("At least one of you"), each = text.indexOf("Each of you");
      assert.ok(at > 0 && each > at, `${name}: the couple's figure before any one person`);
      assert.equal(people.length, d.people.filter((p) => p.age !== null).length, name);
      for (const p of people) assert.equal(p.open, false, `${name}: shut on arrival`);
      assert.ok(people.every((p) => p.dataset.kind === "item"), name);
      couples++;
    } else {
      assert.equal(people.length, 0, `${name}: one adult sees theirs at once`);
      assert.match(text, /Average lifespan half live longer than this/, name);
      singles++;
    }
  }
  assert.ok(couples >= 10 && singles >= 5, `${couples} couples, ${singles} single adults`);
});

test("savedWords: names the choice and the page's suggestion now, and what it said when that moved", () => {
  const before = { people: [{ id: "a", name: "Pat", planTo: 95 }, { id: "b", name: "Lee", planTo: 97 }], either: { planTo: 99, planToYear: 2064 } };
  const moved = { people: [{ id: "a", name: "Pat", planTo: 95 }, { id: "b", name: "Lee", planTo: 100 }], either: { planTo: 100, planToYear: 2065 } };
  assert.equal(savedWords(before, moved, "b", "health", HEALTH_CHOICES[0].label), "Saved: Lee's health is better than most. The page now suggests planning to 2065 (it said 2064).");
  assert.equal(savedWords(before, before, "a", "sex", SEX_CHOICES[0].label), "Saved: Pat's sex is not given. The page still suggests planning to 2064.");
  const one = { people: [{ id: "m", name: "Me", planTo: 94 }], either: null }, oneAfter = { people: [{ id: "m", name: "Me", planTo: 97 }], either: null };
  assert.equal(savedWords(one, oneAfter, "m", "sex", "female"), "Saved: your sex is female. The page now suggests planning to age 97 (it said 94).");
  assert.equal(savedWords(one, one, "m", "health", "about average"), "Saved: your health is about average. The page still suggests planning to age 94.");
});

test("How long to plan for: a choice saves and the green line names the answer worked from the plan as saved", async () => {
  for (const { name, plan } of ALL.filter((x) => /persona (patLee|sam)/.test(x.name))) {
    const r = await renderPage(url("retirement/longevity"), plan, T);
    const sel = r.root.all().find((e) => e.tagName === "SELECT" && e.getAttribute("aria-label") === "Sex");
    sel.value = "f"; sel.dispatch("change");
    assert.equal(r.saved.length, 1, name);
    const after = lifeOf(structuredClone(r.saved[0]), { today: T });
    const again = await renderPage(url("retirement/longevity"), r.saved[0], T);
    const ok = again.root.all().find((e) => /\bnotice\b/.test(cls(e)) && /\bok\b/.test(cls(e)));
    const said = after.either ? String(after.either.planToYear) : `age ${after.people[0].planTo}`;
    assert.match(textOf(ok), new RegExp(`^Saved: \\S+ sex is female\\. The page (now|still) suggests planning to ${said}[ .]`), name);
  }
});

test("coverWords: who needs cover before 65, for how long, and about what a year", () => {
  const d = { ready: true, separate: false, total: 30000, years: [2027, 2028, 2029].map((year) => ({ year, covered: year < 2029 ? ["Pat", "Lee"] : ["Lee"], credit: 4000 })) };
  assert.equal(coverWords(d, money), "Pat needs health insurance for 2 years before Medicare (2027 to 2028), and Lee for 3 (2027 to 2029): about $10,000 a year after the tax credit.");
  assert.equal(coverWords({ ...d, separate: true, years: [{ year: 2030, covered: ["Me"] }], total: 9000 }, money), "You need health insurance for 1 year before Medicare (2030): about $9,000 a year, with no tax credit on separate returns.");
  // the words after the figure are true of the years priced: a credit in only some years makes the figure an average; in none, it says so
  const some = { ...d, years: d.years.map((y, i) => ({ ...y, credit: i === 0 ? 4000 : 0 })) };
  assert.match(coverWords(some, money), /: about \$10,000 a year on average, after the tax credit in 1 of the 3 years\.$/);
  assert.match(coverWords({ ...d, years: d.years.map((y) => ({ ...y, credit: 0 })) }, money), /: about \$10,000 a year, with no tax credit\.$/);
  assert.equal(coverWords({ ready: true, years: [] }, money), null);
  assert.equal(coverWords({ ready: false, years: [] }, money), null);
});

test("Healthcare before 65: the household's answer first, the marketplace and its cliff after; one filled button", async () => {
  const seen = { bridge: 0, none: 0, empty: 0 };
  for (const { name, plan } of ALL) {
    const d = coverOf(structuredClone(plan), { today: T });
    const r = await renderPage(url("retirement/healthcare"), plan, T);
    const text = textOf(r.root), first = lede(r.root);
    assert.equal(filled(r.root).length, 1, `${name}: one filled button (${filled(r.root).map(textOf).join(" | ")})`);
    const cliff = text.match(/Under the law as it stands, a household of \d+ with income over \$[\d,]+ \(four times the poverty line\) gets no credit at all: a dollar over can cost thousands\./g) ?? [];
    assert.ok(cliff.length <= 1, name);
    if (cliff.length) assert.ok(text.indexOf(cliff[0]) > text.indexOf(first), `${name}: the cliff after the answer`);
    if (text.includes(MARKET)) assert.ok(text.indexOf(MARKET) > text.indexOf(first), `${name}: the marketplace after the answer`);
    if (!d.ready) { assert.equal(first, LEAD, name); assert.ok(r.root.all().some((e) => e.getAttribute?.("data-needs") !== null && e.getAttribute?.("data-needs") !== undefined) || /Will the money last\?/.test(text), name); seen.empty++; continue; }
    if (d.noBridge) { assert.match(first, /^(In your plan no one needs marketplace coverage: |.+ 65 or over, so Medicare is the health insurance)/, name); seen.none++; continue; }
    assert.equal(first, coverWords(d, money), name);
    seen.bridge++;
  }
  assert.ok(seen.bridge >= 3 && seen.none >= 10 && seen.empty >= 1, JSON.stringify(seen));
});
