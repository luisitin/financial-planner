// tests/ur-r2-insurance.test.mjs -- batch ur track r2 (the landing notes of batch um, from p10-08 and p10-11):
// Auto, home, umbrella's "Add the ... policy" links open Policies' add form on that kind (?add=<kind>), the car's limit opens the
// one car policy, and "Policy terms" says "deductible blank". Invented households only (qa/).
import test from "node:test";
import assert from "node:assert/strict";
import { migrate } from "../core/schema/migrate.js";
import { renderPage, textOf, FakeElement } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { addKindOf, KINDS } from "../modules/insurance/policies/compute.js";

FakeElement.prototype.getBoundingClientRect ??= () => ({ top: 100, bottom: 200 });
FakeElement.prototype.scrollIntoView ??= () => {};
globalThis.window ??= { innerHeight: 844 };

const T = "2026-11-26";
const url = (id) => new URL(`../modules/insurance/${id}/view.js`, import.meta.url).href;
const fam = (policies) => { const p = migrate(familyPlan(T)); p.insurance = { policies }; return p; };
const shut = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open")) return true; return false; };
const filled = (root) => root.all().filter((e) => ((e.tagName === "A" && e.classList.contains("btn") && !e.classList.contains("secondary"))
  || (e.tagName === "BUTTON" && e.getAttribute("type") === "submit")) && !shut(e)).map((e) => textOf(e).trim());
const hrefs = (root) => Object.fromEntries(root.all().filter((e) => e.tagName === "A").map((e) => [textOf(e).replace(/ ›$/, "").trim(), e.getAttribute("href")]));
// (the chips' tint reads dataset, which the fake DOM's h() leaves empty: the chosen kind is read from the kind box; the tint is
// seen on the phone screenshots)
const listShown = (root) => { const s = root.querySelector('[name="kind"]'); return s.closest("label").style.display !== "none"; };

// ---- Policies: ?add=<kind> ----------------------------------------------------------------------------------------------------
test("addKindOf: a KINDS key, else null (unknown, missing, a prototype name)", () => {
  for (const k of Object.keys(KINDS)) assert.equal(addKindOf({ add: k }), k);
  assert.equal(addKindOf({ add: "boat" }), null);
  assert.equal(addKindOf({}), null);
  assert.equal(addKindOf(undefined), null);
  assert.equal(addKindOf({ add: "constructor" }), null);
  assert.equal(addKindOf({ add: "__proto__" }), null);
  assert.equal(addKindOf({ add: ["auto"] }), null);
});

test("Policies ?add=auto with policies on file: the add form opens on the car kind, nothing written", async () => {
  const r = await renderPage(url("policies"), fam([{ id: "t1", kind: "term", name: "Life", benefit: 100000 }]), T, { route: { rest: [], query: { add: "auto" } } });
  assert.match(textOf(r.root), /Add a policy/);
  assert.equal(r.root.querySelector('[name="kind"]').value, "auto");
  assert.equal(listShown(r.root), false);
  assert.equal(r.saved.length, 0, "opening a form from a link writes nothing");
});

test("Policies ?add=landlord: no chip, so the 'Other kinds' list shows with Landlord picked", async () => {
  const r = await renderPage(url("policies"), fam([]), T, { route: { rest: [], query: { add: "landlord" } } });
  assert.match(textOf(r.root), /^What protects you\?/);
  assert.equal(r.root.querySelector('[name="kind"]').value, "landlord");
  assert.equal(listShown(r.root), true);
  assert.deepEqual(filled(r.root), ["Add this policy"]);
  assert.equal(r.saved.length, 0);
});

test("Policies: an unknown ?add is ignored; ?edit wins over ?add; no ?add starts on Life as before", async () => {
  const pol = [{ id: "c1", kind: "auto", name: "Car", benefit: 100000 }];
  const none = await renderPage(url("policies"), fam(pol), T, { route: { rest: [], query: { add: "boat" } } });
  assert.doesNotMatch(textOf(none.root), /Add a policy/);
  assert.ok(none.root.querySelectorAll("button").some((b) => textOf(b) === "+ Add another policy"));
  const both = await renderPage(url("policies"), fam(pol), T, { route: { rest: [], query: { edit: "c1", add: "home" } } });
  assert.match(textOf(both.root), /Edit Car/);
  assert.doesNotMatch(textOf(both.root), /Add a policy/);
  const empty = await renderPage(url("policies"), fam([]), T, { route: { rest: [], query: {} } });
  assert.equal(empty.root.querySelector('[name="kind"]').value, "term");
  assert.equal(listShown(empty.root), false);
});

test("Policies ?add opens once per arrival: a redraw at the same address keeps the form shut, a second tap on the link opens it again", async () => {
  const pol = [{ id: "t1", kind: "term", name: "Life", benefit: 100000 }];
  const route = { rest: [], query: { add: "umbrella" } };
  await renderPage(url("policies"), fam([]), T, { route: { rest: [], query: {} } });   // (a draw with no ?add clears the module's memory)
  const first = await renderPage(url("policies"), fam(pol), T, { route });
  assert.match(textOf(first.root), /Add a policy/);
  const again = await renderPage(url("policies"), fam(pol), T, { route });   // the shell's re-render after the save
  assert.doesNotMatch(textOf(again.root), /Add a policy/);
  // (check of ur/r2) a second tap on the same link is a new arrival at the same address: the form opens again
  const back = await renderPage(url("policies"), fam(pol), T, { route: { rest: [], query: { add: "umbrella" } } });
  assert.match(textOf(back.root), /Add a policy/);
});

// ---- Auto, home, umbrella: the links carry the kind --------------------------------------------------------------------------
test("Auto, home, umbrella, a family with nothing on file: the links (words as before) open Policies on the home and car kinds", async () => {
  const r = await renderPage(url("property"), fam([]), T);
  const h = hrefs(r.root);
  assert.equal(h["Add the home policy"], "#/insurance/policies?add=home");
  assert.equal(h["Add the car policy"], "#/insurance/policies?add=auto");
  assert.equal(h["Add your policies"], "#/insurance/policies", "the hero's button stays plain");
  assert.deepEqual(filled(r.root), ["Add your policies"]);
});

test("Auto, home, umbrella, one car policy with no limit: the filled button is 'Add the home policy' with ?add=home; the car's limit opens that car", async () => {
  const r = await renderPage(url("property"), fam([{ id: "car", kind: "auto", name: "Car", benefit: 0 }]), T);
  assert.deepEqual(filled(r.root), ["Add the home policy"]);
  const h = hrefs(r.root);
  assert.equal(h["Add the home policy"], "#/insurance/policies?add=home");
  assert.equal(h["Add the car's liability limit"], "#/insurance/policies?edit=car");
  const two = await renderPage(url("property"), fam([{ id: "c1", kind: "auto", name: "Car one" }, { id: "c2", kind: "auto", name: "Car two" }]), T);
  assert.equal(hrefs(two.root)["Add the car's liability limit"], "#/insurance/policies", "two cars: plain");
});

test("Auto, home, umbrella, a renter with a car (renter-debt plan): 'Add the renters policy' opens the home kind", async () => {
  const p = migrate(renterDebtPlan()); p.insurance = { policies: [{ id: "car", kind: "auto", name: "Car", benefit: 300000 }] };
  const r = await renderPage(url("property"), p, T);
  assert.equal(hrefs(r.root)["Add the renters policy"], "#/insurance/policies?add=home");
  assert.deepEqual(filled(r.root), ["Add the renters policy"]);
});

test("Auto, home, umbrella, a retired couple: draws, one filled button", async () => {
  const r = await renderPage(url("property"), migrate(retiredCouplePlan()), T);
  assert.equal(filled(r.root).length, 1);
});

// ---- Policy terms status ----------------------------------------------------------------------------------------------------
const status = async (policies) => { const r = await renderPage(url("property"), fam(policies), T); return textOf(r.root.all().find((e) => e.classList?.contains("fold-status") && /entered|missing|blank/.test(textOf(e)))); };
// (ux x1, p10-03: the part's status is at most 20 characters, so the home's two blank boxes say "home figures blank")
test("Policy terms: 'home figures blank', else 'deductible blank', else 'all entered'", async () => {
  assert.equal(await status([{ id: "h", kind: "home", name: "Home", benefit: 400000, deductible: 1000 }]), "home figures blank");
  assert.equal(await status([{ id: "h", kind: "home", name: "Home", benefit: 400000, rebuildCost: 400000, liability: 300000 }]), "deductible blank");
  assert.equal(await status([{ id: "h", kind: "home", name: "Home", benefit: 400000, rebuildCost: 400000, liability: 300000, deductible: 1000 }, { id: "c", kind: "auto", name: "Car", benefit: 300000 }]), "deductible blank");
  assert.equal(await status([{ id: "h", kind: "home", name: "Home", benefit: 400000, rebuildCost: 400000, liability: 300000, deductible: 1000 }, { id: "c", kind: "auto", name: "Car", benefit: 300000, deductible: 0 }]), "all entered");
  assert.ok("deductible blank".length <= 20);
});

