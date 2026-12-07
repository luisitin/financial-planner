// tests/uv-v4-ss-answer.test.mjs -- usability review 2026-11-26, j3-10, j3-11 and p8-ss-first-view (kit j59, j65, j79):
// Social Security answers every household on its first view. The best ages to start sit in the first card under the hero,
// in claiming's own words, with data-worth, and leave "More on this"; the yearly figure is rounded as the projection shows
// money ("About" when that changed it); a household paid only through Income opens on what arrives, with one filled
// button that opens the adult not set yet at the amount box and writes nothing; the ladder marks the age the plan values
// "(in your plan)" or "(our guess)" and holds a saved age the list did not (65). Invented households from qa/ only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { patLee } from "../qa/fixtures/setup-personas.mjs";
import { compute, claimAgeGuessed, ladderOf } from "../modules/retirement/social-security/compute.js";
import { compute as claimingCompute, words as claimingWords } from "../modules/retirement/claiming/compute.js";
import { migrate } from "../core/schema/migrate.js";
import * as fmt from "../core/format.js";

const VIEW = new URL("../modules/retirement/social-security/view.js", import.meta.url).href;
const T = "2026-11-13";
const opts = { computeOf: { "retirement/claiming": claimingCompute }, route: { group: "retirement", id: "social-security", rest: [], query: {} } };
const t = (e) => textOf(e).replace(/\s+/g, " ").trim();
const hero = (root) => root.all().find((e) => e.classList.contains("hero"));
const partOf = (root, id) => root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === id);
const shut = (el, root) => { for (let p = el.parentNode; p && p !== root; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open")) return true; return false; };
// a filled button: a button or a .btn link that is not outlined (secondary), not a chip, and not inside a shut part (S18)
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && e.classList.contains("btn")))
  && !e.classList.contains("secondary") && !e.classList.contains("chip") && !shut(e, root));
const cards = (root) => root.childNodes.filter((e) => e.classList?.contains("card"));
const words = (s) => s.split(" ").filter((x) => /[A-Za-z0-9]/.test(x)).length;
const money = (n) => fmt.money(n, "USD");

test("family: the best ages are the first card after the hero, in claiming's own words, with data-worth; none at the foot", async () => {
  const p = familyPlan(T);
  const r = await renderPage(VIEW, p, T, opts);
  const [h, best] = cards(r.root);
  assert.ok(h.classList.contains("hero"));
  assert.equal(best.dataset.bestAges, "");
  const link = claimingWords(claimingCompute(migrate(structuredClone(p)), { today: T }), money).link;
  assert.match(link, /^Ana at 62, Bo at 70: about \$[\d,]+ more over your lives$/);
  assert.equal(t(best.querySelector("p")), `Best ages to start: ${link}.`);
  assert.equal(best.dataset.worth, "claiming", "a hint worth money (R9 item 6), in no shut part");
  const a = best.querySelector("a");
  assert.equal(a.getAttribute("href"), "#/retirement/claiming");
  assert.ok(a.classList.contains("secondary"), "outlined: the open part's Save stays the one filled button");
  assert.equal(t(a), "When to start Social Security ›");
  // "More on this": two rows, none to When to start Social Security (the card above has it: never twice)
  const foot = r.root.all().find((e) => e.dataset?.links !== undefined);
  assert.deepEqual(foot.all().filter((e) => e.tagName === "A").map((e) => e.getAttribute("href")), ["#/retirement/projection", "#/retirement/pensions"]);
  assert.equal(r.root.all().filter((e) => e.tagName === "A" && e.getAttribute("href") === "#/retirement/claiming").length, 1);
  assert.equal(t(hero(r.root).querySelector("h1")), "$66,600 a year from Social Security", "a round figure: no 'About'");
});

test("the 'best' state: the colon's next word lower-cased", async () => {
  const p = familyPlan(T);
  const d = claimingCompute(migrate(structuredClone(p)), { today: T });
  // a plan already at the best ages
  for (const x of d.people) p.retirement.socialSecurity[x.id].claimAge = d.best.ages[x.id];
  const r = await renderPage(VIEW, p, T, opts);
  const best = r.root.all().find((e) => e.dataset?.bestAges !== undefined);
  assert.equal(t(best.querySelector("p")), "Best ages to start: the ages in your plan already pay the most.");
  assert.equal(best.dataset.worth, undefined, "no money named: no data-worth");
});

test("retired couple: Ruth's Income line is the answer; one filled button opens Sam's part at the amount box and writes nothing", async () => {
  const r = await renderPage(VIEW, retiredCouplePlan(), T, opts);
  const h = hero(r.root);
  assert.equal(t(h.querySelector("h1")), "Ruth gets $2,100 a month from Social Security");
  assert.equal(t(h.querySelector(".lede")), "Sam's is not set yet: type the amount from Sam's statement, or say Sam won't get it.");
  assert.equal(h.querySelector(".small"), null, "no typing instructions for a household already paid");
  const f = filled(r.root);
  assert.deepEqual(f.map(t), ["Add Sam's Social Security"]);
  const sam = partOf(r.root, "person-p-sam");
  assert.equal(sam.hasAttribute("open"), false);
  const box = sam.all().find((e) => e.tagName === "INPUT" && e.getAttribute("aria-label") === "Monthly benefit at full retirement age");
  let focused = false; box.focus = () => { focused = true; };
  f[0].click();
  assert.equal(sam.hasAttribute("open"), true, "Sam's part opened, as a tap would");
  assert.equal(focused, true, "the cursor in the amount box");
  assert.equal(r.saved.length, 0, "opening writes nothing (S8)");
  assert.equal(partOf(r.root, "person-p-ruth").hasAttribute("open"), true, "the first part stays open (owner, pass 4)");
  // once Sam's part is open its own Save is in sight: the hero's button leaves, so two filled buttons never stand together
  assert.equal(hero(r.root).querySelector("button"), null);
});

test("retired couple with Sam first: his open part's Save is the one filled button; the hero draws none", async () => {
  const p = retiredCouplePlan(); p.household.people.reverse();
  const r = await renderPage(VIEW, p, T, opts);
  assert.equal(t(hero(r.root).querySelector("h1")), "Ruth gets $2,100 a month from Social Security");
  assert.equal(hero(r.root).querySelector("button"), null);
  assert.deepEqual(filled(r.root).map(t), ["Save Sam's Social Security"]);
});

test("paid only through Income, nobody else to set: nothing to decide, no button, marked does-not-apply", async () => {
  const p = retiredCouplePlan(); p.guide = { setup: { ss: { "p-sam": "none" } } };
  const r = await renderPage(VIEW, p, T, opts);
  const h = hero(r.root);
  assert.equal(t(h.querySelector(".lede")), "Nothing to decide here: the plan counts it.");
  assert.equal(h.dataset.noFilled, "does-not-apply");
  assert.equal(filled(r.root).length, 0);
  // two paid: both named
  const two = retiredCouplePlan(); two.income.push({ id: "i-ss2", name: "Sam's Social Security", type: "social", personId: "p-sam", amount: 1500, period: "monthly", growth: 0, taxable: true });
  assert.equal(t(hero((await renderPage(VIEW, two, T, opts)).root).querySelector("h1")), "Ruth and Sam already get Social Security");
});

test("Pat and Lee: the rounded headline with 'About'; the ladder marks 67 '(our guess)' and a saved 65 '(in your plan)'", async () => {
  const p = patLee();
  const r = await renderPage(VIEW, p, T, opts);
  assert.equal(compute(migrate(structuredClone(p)), { today: T }).householdYearly, 58656, "compute's own figure is unchanged");
  assert.equal(t(hero(r.root).querySelector("h1")), "About $58,700 a year from Social Security");
  const titles = (root) => partOf(root, "person-setup-self").all().filter((e) => e.classList.contains("rec-title")).map(t);
  assert.deepEqual(titles(r.root), ["Claim at 62", "Claim at 64", "Claim at 67 (our guess)", "Claim at 68", "Claim at 70"]);
  p.retirement.socialSecurity["setup-self"].claimAge = 65;
  const s = await renderPage(VIEW, p, T, opts);
  assert.deepEqual(titles(s.root), ["Claim at 62", "Claim at 64", "Claim at 65 (in your plan)", "Claim at 67", "Claim at 68", "Claim at 70"]);
});

test("claimAgeGuessed: none saved, or the age Get started wrote, is our guess; a saved age is the plan's", () => {
  const plan = (ss, wrote) => ({ retirement: { socialSecurity: ss }, guide: wrote ? { setup: { ssClaimWrote: wrote } } : {} });
  assert.equal(claimAgeGuessed(plan({}), "a"), true);
  assert.equal(claimAgeGuessed(plan({ a: { monthlyAtFRA: 2000 } }), "a"), true);
  assert.equal(claimAgeGuessed(plan({ a: { claimAge: 0 } }), "a"), true);
  assert.equal(claimAgeGuessed(plan({ a: { claimAge: 65 } }), "a"), false);
  assert.equal(claimAgeGuessed(plan({ a: { claimAge: 63 } }, { a: 63 }), "a"), true, "written by Get started");
  assert.equal(claimAgeGuessed(plan({ a: { claimAge: 64 } }, { a: 63 }), "a"), false, "changed since");
  assert.equal(claimAgeGuessed({}, "a"), true);
});

test("ladderOf: compute's options, plus the age valued when it is not among them, in age order", () => {
  const options = [62, 64, 67, 68, 70].map((a) => ({ claimAge: a, monthly: a * 10, factor: a / 67 }));
  const p = { options, claimAge: 67, monthly: 2000, pia: 2000, claimed: false };
  assert.equal(ladderOf(p), options, "among them: the same list");
  const s = ladderOf({ ...p, claimAge: 65, monthly: 1733.3 });
  assert.deepEqual(s.map((o) => o.claimAge), [62, 64, 65, 67, 68, 70]);
  assert.deepEqual(s[2], { claimAge: 65, monthly: 1733.3, factor: 1733.3 / 2000 });
  assert.equal(ladderOf({ ...p, claimAge: 65, claimed: true }), options, "already paid: no row added");
  assert.equal(ladderOf({ ...p, claimAge: 63, pastClaimAge: true }), options, "an age gone by is not a choice");
  assert.equal(ladderOf({ ...p, claimAge: 66, pia: 0 }).find((o) => o.claimAge === 66).factor, 0, "no full-age amount: no division by zero");
  // with compute's own figures: a saved 66 for Pat
  const plan = patLee(); plan.retirement.socialSecurity["setup-self"].claimAge = 66;
  const pat = compute(migrate(plan), { today: T }).people[0];
  const row = ladderOf(pat).find((o) => o.claimAge === 66);
  assert.equal(row.monthly, pat.monthly);
});

test("the no-figure state keeps its headline and lede; the muted line is one short sentence (j59)", async () => {
  const p = familyPlan(T); p.retirement.socialSecurity = {};
  const h = hero((await renderPage(VIEW, p, T, opts)).root);
  assert.equal(t(h.querySelector("h1")), "Social Security");
  assert.equal(t(h.querySelector(".small")), "No statement? Sign in at ssa.gov to see it, or paste your earnings under More details (optional).");
});

test("every household: the first card says at most 40 words, and at most one filled button", async () => {
  for (const [who, p] of [["family", familyPlan(T)], ["retiredCouple", retiredCouplePlan()], ["renterDebt", renterDebtPlan()], ["patLee", patLee()]]) {
    const r = await renderPage(VIEW, p, T, opts);
    const h = hero(r.root);
    const under = h.childNodes.filter((e) => e.tagName !== "H1").map(t).join(" ");
    assert.ok(words(under) <= 40, `${who}: ${words(under)} words`);
    assert.ok(filled(r.root).length <= 1, `${who}: ${filled(r.root).map(t).join(", ")}`);
  }
});
