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

// ---- Cash-value model (p10-09, p10-11, p10-15) ------------------------------------------------------------------------------
import { compute as cashValue } from "../modules/insurance/cash-value/compute.js";
const WHOLE = { id: "w1", kind: "whole", name: "Bo's whole life", benefit: 100000, premium: 1200, period: "annual", cashValue: 20000 };

test("cash-value compute: missingKeys names the field of each missing figure, in the order of missing", () => {
  const x = cashValue(fam([WHOLE])).items[0];
  assert.deepEqual(x.missingKeys, ["yearsPaid", "cashValueLater", "termQuote"]);
  assert.equal(x.missingKeys.length, x.missing.length);
  assert.deepEqual(cashValue(fam([{ ...WHOLE, yearsPaid: 8, cashValueLater: 30000, termQuote: 200 }])).items[0].missingKeys, []);
});

test("Cash-value model, years paid missing: no '?' tile; one box asks for them and says what it will show; the figures shut", async () => {
  const r = await renderPage(url("cash-value"), fam([WHOLE]), T);
  const t = textOf(r.root);
  assert.doesNotMatch(t, /Earned so far|\?\s*Earned|enter the years paid below|From the statement and the illustration/);
  // ux x2 (p10-04): the headline in words replaces the "Cash in today" tile; "before any tax" stays while the tax is unknown
  assert.match(t, /Bo's whole life: cashing in today would pay about \$20,000, before any tax Tell us how many years you have paid premiums, and this shows what the policy has earned a year on them\. How many years have you paid premiums\? See what it has earned The figures not set yet ›/);
  assert.deepEqual(filled(r.root), ["See what it has earned"]);
  const part = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "figures-w1");
  assert.ok(part && !part.hasAttribute("open"));
  assert.match(textOf(part), /What the insurer would pay if you canceled today \$ the "surrender value" on your yearly statement/);
  assert.match(textOf(part), /ask the insurer for an "in-force illustration", a projection of this policy's values from today/);
  assert.match(t, /More on this Is the coverage still needed\? Life insurance needs › Would term or permanent suit you better\? Term vs permanent ›$/);
  const box = r.root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "yearsPaid");
  box.value = "12"; box.closest("form").dispatch("submit");
  assert.equal(r.saved.length, 1); assert.equal(r.saved[0].insurance.policies[0].yearsPaid, 12);
});

test("Cash-value model, years given: what it has earned as the headline, the one filled button opens the figures", async () => {
  const r = await renderPage(url("cash-value"), fam([{ ...WHOLE, yearsPaid: 12 }]), T);
  const t = textOf(r.root);
  // ux x2 (p10-04, p10-09): the tile became the headline; the step counts the figures and no longer names "The figures"
  assert.match(t, /Bo's whole life has earned about 5\.0% a year Cashing it in today would give you \$[\d,]+ after about \$[\d,]+ of tax, for \$14,400 paid over 12 years\./);
  assert.match(t, /To compare it with cashing in, add 2 figures from the insurer\. Compare keeping it with cashing in/);
  assert.match(textOf(r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "figures-w1")), /the cash value in 10 years|Cash value then, from the insurer's projection/);
  assert.ok(r.root.all().some((e) => e.tagName === "BUTTON" && textOf(e) === "Compare keeping it with cashing in"));
});

test("Cash-value model, no permanent policy: one filled button, and 'More on this' at the end", async () => {
  const r = await renderPage(url("cash-value"), fam([]), T);
  const t = textOf(r.root);
  assert.deepEqual(filled(r.root), ["Add the policy"]);
  assert.doesNotMatch(t, /Thinking of buying one\?/);
  assert.match(t, /More on this Is the coverage still needed\? Life insurance needs › Would term or permanent suit you better\? Term vs permanent ›$/);
});
