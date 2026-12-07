// tests/uz-z8-longevity.test.mjs -- usability batch uz, track z8 (job j142): How long to plan for says once what the couple's
// percents are and reads each row "At 80" (p7-long-repeat); the hero's button says the answer back with Undo (p7-long-notice);
// the source line left the hero (short in the card after it, in full in each adult's card or part); the page ends with a way on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute } from "../modules/retirement/longevity/compute.js";
import { appliedWords, eitherLead, SOURCE_SHORT, SOURCE_FULL } from "../modules/retirement/longevity/view.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import * as personas from "../qa/fixtures/setup-personas.mjs";
import { renderPage, textOf, FakeElement } from "../qa/fixtures/fake-dom.mjs";
import { firstCard } from "../qa/first-view-lib.mjs";

const T = "2026-11-13";
const VIEW = new URL("../modules/retirement/longevity/view.js", import.meta.url).href;
const persona = (n) => personas.finishSetup(n, personas[n](T), T);
const draw = (plan) => renderPage(VIEW, plan, T, { route: { rest: [], query: {} } });
const cards = (root) => root.childNodes.filter((e) => e instanceof FakeElement && /\bcard\b/.test(e.className));
const rowsOf = (root) => { const c = root.all().find((e) => e.dataset?.links !== undefined); return c ? c.all().filter((e) => e.tagName === "A").map((a) => ({ href: a.getAttribute("href"), ask: textOf(a.querySelector(".t")), says: a.querySelector(".d") ? textOf(a.querySelector(".d")) : "" })) : []; };

/** The page with a store that keeps what it saved, so Undo works on what the tap wrote (renderPage's store does not). */
async function live(plan) {
  const ui = await import("../core/ui/dom.js");
  const fmt = await import("../core/format.js");
  const { render } = await import(VIEW);
  let cur = migrate(structuredClone(plan));
  const store = { get: () => cur, update: (fn) => { const d = structuredClone(cur); fn(d); cur = d; } };
  const draw = () => { const root = new FakeElement("main"); render(root, { ui, fmt: { ...fmt, today: () => T }, plan: cur, store, route: { rest: [], query: {} } }); return root; };
  return { draw, now: () => cur };
}

test("a couple: one line says what the percents are, then rows 'At 80' ... 'At 100'; one adult keeps 'Reaching 80'", async () => {
  const r = await draw(familyPlan());
  const d = compute(migrate(familyPlan()), { today: T });
  const card = cards(r.root).find((c) => /^At least one of you/.test(textOf(c)));
  assert.ok(card);
  const lead = card.all().find((e) => e.tagName === "P");
  assert.equal(textOf(lead), `${eitherLead(d.either.first)} ${SOURCE_SHORT}`);
  assert.equal(textOf(lead), "The chance that at least one of you is still alive, by Ana's age. From US life tables, not a prediction about you.");
  const titles = card.all().filter((e) => /\brec-title\b/.test(e.className)).map(textOf);
  assert.deepEqual(titles, ["At 80", "At 85", "At 90", "At 95", "At 100"]);
  assert.doesNotMatch(textOf(r.root), /Someone still here/);
  assert.match(textOf(card), /as long as the longer life\. Change ages on People ›$/);
  const one = await draw(renterDebtPlan());
  assert.match(textOf(one.root), /Reaching 80 \d+%/);
});

test("the source: out of the hero; short first in the card after it; in full inside each adult's card or part, after the bars", async () => {
  for (const plan of [familyPlan(), retiredCouplePlan(), renterDebtPlan(), persona("patLee")]) {
    const r = await draw(plan);
    const [hero, next] = cards(r.root);
    assert.doesNotMatch(textOf(hero), /life tables/);
    const firstP = next.all().find((e) => e.tagName === "P");
    assert.ok(textOf(firstP).endsWith(SOURCE_SHORT), textOf(firstP));
    const d = compute(migrate(structuredClone(plan)), { today: T });
    const where = d.either ? r.root.all().filter((e) => e.tagName === "DETAILS" && e.dataset.part?.startsWith("person-")) : [next];
    assert.equal(where.length, d.people.filter((p) => p.age !== null).length);
    for (const w of where) {
      const ps = w.all().filter((e) => e.tagName === "P").map(textOf);
      assert.ok(ps.includes(SOURCE_FULL));
      const els = w.all();
      assert.ok(els.indexOf(els.find((e) => textOf(e) === SOURCE_FULL)) > els.indexOf(els.find((e) => /\bprogress\b/.test(e.className))), "after the bars");
    }
  }
  const e = await draw(emptyPlan());
  assert.equal(textOf(e.root.all().find((x) => /\blede\b/.test(x.className))), "Plans usually run to 95; this page shows the chance of reaching each age once the adults have birth dates on People.");
  assert.match(textOf(e.root), /Add birth dates on People From US life tables, not a prediction about you\.$/);
});

test("the first card: family 42 words (the pinned lede and end line), the others at or under 40", async () => {
  const want = { family: [familyPlan(), 42], renterDebt: [renterDebtPlan(), 40], retiredCouple: [retiredCouplePlan(), 40], empty: [emptyPlan(), 40] };
  for (const [k, [plan, most]] of Object.entries(want)) {
    const fc = firstCard((await draw(plan)).root);
    assert.ok(fc.words <= most, `${k}: ${fc.words}: ${fc.text}`);
  }
});

test("the green line after 'Plan to ... instead of ...' says the answer, and Undo puts each Plan to age back (absent stays absent)", async () => {
  // patLee: a couple
  const pl = persona("patLee");
  const d = compute(migrate(structuredClone(pl)), { today: T });
  assert.ok(d.either && d.apply);
  assert.equal(appliedWords(d), `Saved: your plan now runs to ${d.apply.year}, when Pat would be ${d.either.planTo}. Will the money last? now checks to that year.`);
  const was = Object.fromEntries(migrate(structuredClone(pl)).household.people.map((p) => [p.id, Object.hasOwn(p, "lifeExpectancy") ? p.lifeExpectancy : "absent"]));
  const L = await live(pl);
  const b = L.draw().all().find((e) => e.tagName === "BUTTON" && /^Plan to \d{4} instead of \d{4}$/.test(textOf(e)));
  b.click();
  for (const [id, age] of Object.entries(d.apply.ages)) assert.equal(L.now().household.people.find((p) => p.id === id).lifeExpectancy, age);
  const again = L.draw();
  const ok = again.all().find((e) => /\bnotice\b/.test(e.className) && /\bok\b/.test(e.className));
  assert.equal(textOf(ok), `${appliedWords(d)} Undo`);
  assert.doesNotMatch(textOf(ok), /Plan to age on People/);
  ok.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Undo").click();
  for (const p of L.now().household.people) assert.equal(Object.hasOwn(p, "lifeExpectancy") ? p.lifeExpectancy : "absent", was[p.id], p.id);
  assert.match(textOf(L.draw()), new RegExp(`Back to ${d.apply.fromYear}, as your plan had it\\.`));
  // one adult, with no Plan to age of their own (the plan's 95): Undo leaves it absent again
  const one = emptyPlan();
  one.household.people.push({ id: "a", name: "Riley", role: "self", birthDate: "1980-05-01" });
  one.retirement.longevity = { a: { sex: "f", health: "better" } };   // 1 in 10 reach past 95
  const d1 = compute(migrate(structuredClone(one)), { today: T });
  assert.ok(d1.apply && !d1.either);
  const id = Object.keys(d1.apply.ages)[0];
  assert.equal(appliedWords(d1), `Saved: your plan now runs to age ${d1.apply.ages[id]}, in ${d1.apply.year}. Will the money last? now checks to that age.`);
  assert.equal(appliedWords({ ...d1, apply: { ...d1.apply, year: null } }), `Saved: your plan now runs to age ${d1.apply.ages[id]}. Will the money last? now checks to that age.`);
  const before1 = migrate(structuredClone(one)).household.people.find((p) => p.id === id);
  const L1 = await live(one);
  L1.draw().all().find((e) => e.tagName === "BUTTON" && /^Plan to \d+ instead of \d+$/.test(textOf(e))).click();
  const n1 = L1.draw().all().find((e) => /\bnotice\b/.test(e.className));
  assert.equal(textOf(n1), `${appliedWords(d1)} Undo`);
  n1.all().find((e) => e.tagName === "BUTTON").click();
  const after1 = L1.now().household.people.find((p) => p.id === id);
  assert.equal(Object.hasOwn(after1, "lifeExpectancy"), Object.hasOwn(before1, "lifeExpectancy"));
  assert.equal(after1.lifeExpectancy, before1.lifeExpectancy);
});

test("More on this: When to start Social Security and Will the money last?, each named", async () => {
  const two = await draw(familyPlan());
  assert.deepEqual(rowsOf(two.root), [
    { href: "#/retirement/claiming", ask: "When should we start Social Security?", says: "When to start Social Security" },
    { href: "#/retirement/projection", ask: "Will the money last?", says: "" },
  ]);
  const one = await draw(renterDebtPlan());
  assert.equal(rowsOf(one.root)[0].ask, "When should I start Social Security?");
  assert.equal(cards(two.root).at(-1).dataset.links, "", "last on the page");
});
