// tests/uz-z7-annuities-floor.test.mjs -- usability batch uz, track z7 (2026-11-26, p7-ann-hero): Annuities opens on the plan's own
// answer, the share of the first retirement year paid by income. The figure is Will the money last?'s (projection coverage): the same
// number, the same names, the same year, over every invented plan; the hero says it in one of four sentences built from it.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { compute as annuities } from "../modules/retirement/annuities/compute.js";
import { compute as projection } from "../modules/retirement/projection/compute.js";
import { pct } from "../core/format.js";
import { textOf } from "../qa/fixtures/fake-dom.mjs";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import * as P from "../qa/fixtures/setup-personas.mjs";

const T = "2026-11-13";

async function allPlans() {
  const out = [];
  const dir = new URL("../qa/fixtures/", import.meta.url);
  for (const f of readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(new URL(f, dir));
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `${f} ${name}`, plan: migrate(fn(T)) });
  }
  for (const a of ARCHETYPES) out.push({ name: a.id, plan: migrate(a.build()) });
  for (const who of ["jordan", "patLee", "ruth", "sam"]) out.push({ name: who, plan: migrate(P.finishSetup(who, P[who](T), T)) });
  out.push({ name: "empty", plan: migrate(emptyPlan()) });
  return out;
}

test("floorNow, floorYear, floorFrom are Will the money last?'s coverage, its first retirement year and coverageFrom, for every invented plan", async () => {
  const plans = await allPlans();
  assert.ok(plans.length >= 31, `${plans.length} plans`);
  let ready = 0;
  for (const { name, plan } of plans) {
    const a = annuities(structuredClone(plan), { today: T, paths: 0 }), pr = projection(structuredClone(plan), { today: T });
    assert.equal(a.ready, pr.ready, name);
    if (!a.ready) { assert.equal(a.floorNow, undefined, name); continue; }
    ready++;
    if (pr.coverage === null) assert.equal(a.floorNow, null, name);
    else assert.ok(Math.abs(a.floorNow - pr.coverage) <= 1e-9, `${name}: ${a.floorNow} vs ${pr.coverage}`);
    assert.deepEqual(a.floorFrom, pr.coverageFrom, name);
    assert.equal(a.floorYear, pr.inputs.retireYear, name);
  }
  assert.ok(ready >= 25, `${ready} ready`);
});

// ---- the hero, drawn as the first-view check draws it ------------------------------------------------------------------------
let L = null;
async function drawn(who) {
  L = L ?? await import("../qa/first-view-lib.mjs");
  await L.loadApp();
  const d = await L.draw("retirement/annuities", who);
  assert.ok(!d.error, d.error);
  const filled = [];
  const walk = (n, shut) => {
    if (!n.tagName || L.unseen(n)) return;
    if (!shut && L.isFilled(n)) filled.push(textOf(n).trim());
    const closed = n.tagName === "DETAILS" && !n.hasAttribute("open");
    for (const c of n.childNodes ?? []) walk(c, shut || (closed && c.tagName !== "SUMMARY"));
  };
  for (const c of d.root.childNodes ?? []) walk(c, false);
  const hero = d.root.all().find((e) => e.tagName === "SECTION" && e.classList.contains("hero"));
  return { root: d.root, h1: textOf(hero.all().find((e) => e.tagName === "H1")), lede: textOf(hero.all().find((e) => e.tagName === "P")), filled, data: annuities(L.planOf(who), { today: L.TODAY, paths: 0 }), hero };
}
const listOf = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const yearNow = () => Number(L.TODAY.slice(0, 4));

test("hero, between none and all: the family reads its share, its year and what pays it; one sentence, no button", async () => {
  const r = await drawn("family"), d = r.data;
  assert.ok(d.floorNow > 0 && d.floorNow < 1);
  const isNow = d.floorYear <= yearNow();
  assert.equal(r.h1, `${pct(d.floorNow, 0)} of your spending ${isNow ? "this year" : `in ${d.floorYear}`} is paid by ${listOf(d.floorFrom)}`);
  assert.equal(r.h1, "37% of your spending in 2055 is paid by Social Security");
  assert.equal(r.lede, `${isNow ? "" : "That is your first year retired. "}An annuity turns savings into a monthly payment for life, so more is paid whatever markets do. Got a quote? Type its two numbers below.`);
  assert.equal(r.hero.all().filter((e) => e.tagName === "BUTTON" || e.tagName === "A").length, 0, "no button in the hero");
});

test("hero, all of it: the retired couple's spending this year is paid by Social Security, pensions and rent", async () => {
  const r = await drawn("retiredCouple"), d = r.data;
  assert.ok(d.floorNow >= 1);
  const isNow = d.floorYear <= yearNow();
  assert.ok(isNow);
  assert.equal(r.h1, `All your spending this year is paid by ${listOf(d.floorFrom)}`);
  assert.equal(r.h1, "All your spending this year is paid by Social Security, pensions and rent");
  // income well over the spending is said in words first, the percent after: "That is 201% of it" read as a mistake
  assert.ok(d.floorNow >= 1.005);
  assert.equal(r.lede, `That comes to more than you spend (${pct(d.floorNow, 0)} of it). Got a quote anyway? Type its two numbers below.`);
});

test("hero, none of it: the renter's first retired year is paid by savings only, and the year is named", async () => {
  const r = await drawn("renterDebt"), d = r.data;
  assert.equal(d.floorNow, 0);
  assert.ok(d.floorYear > yearNow());
  assert.equal(r.h1, `Only savings pay for ${d.floorYear}, your first year retired`);
  assert.equal(r.lede, "An annuity turns savings into a monthly payment for life. Got a quote? Type its two numbers below; Social Security that starts later is counted too.");
});

test("hero, the empty plan: today's headline and the needs block, unchanged", async () => {
  const r = await drawn("empty");
  assert.equal(r.h1, "An income for life");
  assert.equal(r.lede, "An income annuity turns savings into a monthly payment for life, like a pension you buy.");
});

test("the first card has at most 40 words and the one filled button is 'See what it does', for family, renterDebt and retiredCouple", async () => {
  for (const who of ["family", "renterDebt", "retiredCouple"]) {
    const r = await drawn(who);
    const fc = L.firstCard(r.root);
    assert.ok(fc && fc.words <= 40, `${who}: ${fc?.words} words`);
    assert.deepEqual(r.filled, ["See what it does"], who);
    assert.ok(!/in retirement/.test(r.h1 + " " + r.lede), `${who}: the share is of the first year only`);
  }
});
