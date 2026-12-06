// tests/um-m2-insurance.test.mjs -- usability review 2026-11-26, batch um track m2 (p10-07, p10-08, p10-09, p10-11, p10-15):
// Policies leads with who has which insurance, Auto, home, umbrella marks gaps and suggestions apart, and the cash-value page asks
// for the years paid first. One block per page, each pinning the words it puts on screen. Invented household only (qa/).
import test from "node:test";
import assert from "node:assert/strict";
import { migrate } from "../core/schema/migrate.js";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { coverSummary, COVER_KINDS } from "../modules/insurance/policies/compute.js";

const T = "2026-11-26";
const fam = (policies, oneAdult = false) => {
  const p = migrate(familyPlan(T));
  if (oneAdult) p.household.people = p.household.people.filter((x, i) => i === 0 || x.role === "dependent");
  p.insurance = { policies };
  return p;
};
const ids = () => migrate(familyPlan(T)).household.people.map((x) => x.id);
const url = (id) => new URL(`../modules/insurance/${id}/view.js`, import.meta.url).href;
const shut = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open")) return true; return false; };
/** The filled buttons a person sees before any tap (a filled link or a form's submit, not inside a shut section). */
const filled = (root) => root.all().filter((e) => ((e.tagName === "A" && e.classList.contains("btn") && !e.classList.contains("secondary"))
  || (e.tagName === "BUTTON" && e.getAttribute("type") === "submit")) && !shut(e)).map((e) => textOf(e).trim());

// ---- Policies (p10-07, p10-11, p10-15) ----------------------------------------------------------------------------------
test("coverSummary: one clause per adult, 'none' kept as a zero, care only when someone has it", () => {
  const two = [{ personId: "a", name: "Ana", life: 250000, disabilityMonthly: 0, ltcMonthly: 0 }, { personId: "b", name: "Bo", life: 0, disabilityMonthly: 3000, ltcMonthly: 0 }];
  const c = coverSummary(two);
  assert.equal(c.sentence, "Ana has life insurance but no disability insurance; Bo has disability insurance but no life insurance.");
  assert.deepEqual(c.kinds.map((k) => k.key), ["life", "income"]);
  assert.deepEqual(c.kinds[0].rows.map((r) => r.amount), [250000, 0]);
  assert.equal(coverSummary([{ name: "Me", life: 1, disabilityMonthly: 1, ltcMonthly: 0 }]).sentence, "You have life and disability insurance.");
  assert.equal(coverSummary([{ name: "Ana", life: 0, disabilityMonthly: 0, ltcMonthly: 900 }]).sentence, "Ana has no life or disability insurance on file.");
  assert.deepEqual(coverSummary([{ name: "Ana", life: 0, disabilityMonthly: 0, ltcMonthly: 900 }]).kinds.map((k) => k.key), ["life", "income", "care"]);
  assert.deepEqual(coverSummary([]), { kinds: COVER_KINDS.filter((k) => !k.onlyIfAny).map((k) => ({ key: k.key, label: k.label, monthly: k.monthly, rows: [] })), sentence: null });
});

test("Policies, a couple: the sentence, a line per kind with 'none' in words, premiums quiet, one filled button, 'More on this' as questions", async () => {
  const [a, b] = ids();
  const r = await renderPage(url("policies"), fam([
    { id: "p1", kind: "term", name: "Ana's term life", personId: a, benefit: 250000, premium: 40, period: "monthly" },
    { id: "p2", kind: "disability", name: "Bo's disability", personId: b, benefit: 3000, premium: 900, period: "annual" }]), T);
  const t = textOf(r.root);
  assert.match(t, /Ana has life insurance but no disability insurance; Bo has disability insurance but no life insurance\. Life insurance Ana \$250,000 · Bo none Disability insurance Ana none · Bo \$3,000 a month They cost \$1,380 a year \(\$115 a month\)\. See how much coverage you need/);
  assert.doesNotMatch(t, /Premiums a year|no disability insurance on file|What the policies are for|\$0\b/);
  assert.deepEqual(filled(r.root), ["See how much coverage you need"]);
  assert.match(t, /More on this What if you could not work for months\? Disability › Would the home and car policies cover a lawsuit\? Auto, home, umbrella › What would a death or an illness do to the plan\? Stress tests ›/);
});

test("Policies, one adult with only a car policy: 'no life or disability insurance', no names on the lines", async () => {
  const r = await renderPage(url("policies"), fam([{ id: "c", kind: "auto", name: "Car", benefit: 100000, premium: 600, period: "annual" }], true), T);
  const t = textOf(r.root);
  assert.match(t, /Ana has no life or disability insurance on file\. Life insurance none Disability insurance none They cost \$600 a year/);
});

test("Policies, none yet: the hero and the add form as before (design log 'Policies: three boxes, then Add')", async () => {
  const r = await renderPage(url("policies"), fam([]), T);
  assert.match(textOf(r.root), /^What protects you\?/);
  assert.deepEqual(filled(r.root), ["Add this policy"]);
  assert.doesNotMatch(textOf(r.root), /More on this|See how much cover/);
});

// ---- Auto, home, umbrella (p10-08, p10-11, p10-15) --------------------------------------------------------------------------
import { compute as propertyCover } from "../modules/insurance/property/compute.js";
const dots = (root) => root.all().filter((e) => e.tagName === "SPAN" && e.classList.contains("pr-ic")).map((e) => e.getAttribute("class").replace("pr-ic", "").trim() || "quiet");

test("Auto, home, umbrella, nothing on file: one filled button, gaps amber, the umbrella a suggestion in grey, links that say what they do, no emoji", async () => {
  const r = await renderPage(url("property"), fam([]), T);
  const t = textOf(r.root);
  assert.deepEqual(filled(r.root), ["Add your policies"]);
  assert.match(t, /Your home, your car, a lawsuit Home and car insurance matter most for liability: what they pay if someone is hurt and sues\. This page checks your coverage against what you own\. Add your policies The checks/);
  assert.match(t, /House has no home insurance on file .*? Add the home policy › No car insurance on file .*? Add the car policy › Worth adding: an umbrella policy of \$1,000,000 It adds/);
  assert.doesNotMatch(t, /Go there|⚠️|✅/);
  const checks = propertyCover(fam([]), { today: T }).checks;
  assert.deepEqual(dots(r.root), checks.map((c) => (c.id === "umbrella" ? "quiet" : c.ok === null ? "quiet" : c.ok ? "ok" : "warn")));
  assert.deepEqual(dots(r.root).slice(-1), ["quiet"], "the suggestion is not drawn as a gap");
  assert.match(t, /More on this What policies do you have\? Policies › What could a lawsuit reach\? Net worth ›$/);
});

test("Auto, home, umbrella with a car policy: the first gap's step is the one filled button, not drawn twice", async () => {
  const r = await renderPage(url("property"), fam([{ id: "car", name: "Car", kind: "auto", benefit: 100000, premium: 600, period: "annual" }]), T);
  const t = textOf(r.root);
  assert.deepEqual(filled(r.root), ["Add the home policy"]);
  assert.equal((t.match(/Add the home policy/g) ?? []).length, 1);
  assert.match(t, /Car liability is low: \$100,000 per accident/);
});
