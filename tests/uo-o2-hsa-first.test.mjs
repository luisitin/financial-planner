// tests/uo-o2-hsa-first.test.mjs -- HSA and FSA (uo-o2, p9-hsa-form-first): one question first by chips, one box with the
// limit as its help, Save in the same short form; the limits come from compute.js (coverLimits), never typed in the view;
// a chip is not a save; after Save the answer leads, the saved part stays open (docs/OPTIONAL.md R17) with "Saved." and Undo.
// Invented households only (qa/fixtures).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { render } from "../modules/taxes/hsa-fsa/view.js";
import { compute, coverLimits } from "../modules/taxes/hsa-fsa/compute.js";

const DAY = "2026-11-13";
const money = (n) => fmt.money(n, "USD");
function page(plan0) {
  let plan = migrate(structuredClone(plan0));
  const s = { saved: [], root: null };
  const ctx = () => ({ ui, fmt: { ...fmt, today: () => DAY }, plan, route: { group: "taxes", id: "hsa-fsa", rest: [], query: {} },
    store: { get: () => plan, update: (fn) => { const dr = structuredClone(plan); fn(dr); s.saved.push(dr); plan = dr; draw(); } },
    redraw: () => draw() });
  const draw = () => { s.root = new FakeElement("main"); render(s.root, ctx()); };
  draw();
  s.plan = () => plan;
  return s;
}
const all = (el) => [el, ...el.all()];
const partOf = (root, id) => all(root).find((e) => e.tagName === "DETAILS" && e.dataset.part === id) ?? null;
const chip = (root, words) => all(root).find((e) => e.tagName === "BUTTON" && e.dataset?.cover !== undefined && e.textContent === words);
const chipsOn = (root) => all(root).filter((e) => e.tagName === "BUTTON" && e.dataset?.cover !== undefined && e.getAttribute("aria-pressed") === "true").map((e) => e.textContent);
const formOf = (root) => all(root).find((e) => e.tagName === "FORM" && e.querySelector('[name="contribution"]'));
const helpOf = (root) => formOf(root).querySelector('[name="contribution"]').closest(".field").querySelector(".help").textContent;
const said1 = (root) => all(root).find((e) => e.className === "small hsa-said");
const typeIn = (root, k, v) => { const b = formOf(root).querySelector(`[name="${k}"]`); b.value = v; b.dispatch("input"); };
const save = (root) => formOf(root).dispatch("submit");
const single = (birthDate) => { const p = emptyPlan(); p.household.filingStatus = "single"; p.household.people = [{ id: "a", name: "Ada", role: "self", birthDate }]; return p; };

test("coverLimits: the limit for each answer comes from the law's yearly figures, with the catch-up from 55", () => {
  const year = compute(migrate(emptyPlan()), { today: DAY }).year;
  const e = coverLimits(migrate(emptyPlan()), year);
  assert.deepEqual([e.self.limit, e.family.limit, e.self.catchUp], [4400, 8750, 0]);
  const old = coverLimits(migrate(single("1968-03-03")), year);
  assert.equal(old.self.limit, 4400 + old.catchUpAmount);
  assert.equal(old.self.catchUp, old.catchUpAmount);
  assert.equal(old.catchUpAge, 55);
  // the plan is not changed
  const p = migrate(emptyPlan()); const before = JSON.stringify(p); coverLimits(p, year); assert.equal(JSON.stringify(p), before);
});

test("first view: the question by chips, none on for a new plan, one box with the limit as help, Save in the same form", () => {
  const s = page(emptyPlan());
  assert.ok(partOf(s.root, "figures").hasAttribute("open"));
  assert.deepEqual(chipsOn(s.root), []);
  const boxes = all(formOf(s.root)).filter((e) => ["INPUT", "SELECT"].includes(e.tagName) && !e.closest(".form-more"));
  assert.deepEqual(boxes.map((b) => b.getAttribute("name")), ["contribution"]);
  assert.match(helpOf(s.root), /depends on your answer above/);
  assert.ok(all(formOf(s.root)).some((e) => e.getAttribute?.("type") === "submit" && e.textContent === "Save"));
});

test("a chip is a choice, not a save: it tints, changes the help, and writes nothing until Save", () => {
  const s = page(emptyPlan());
  const year = compute(s.plan(), { today: DAY }).limitsYear;
  const L = coverLimits(s.plan(), compute(s.plan(), { today: DAY }).year);
  chip(s.root, "Yes, just me").click();
  assert.equal(s.saved.length, 0, "no store.update on a chip");
  assert.deepEqual(chipsOn(s.root), ["Yes, just me"]);
  assert.equal(chip(s.root, "Yes, just me").className, "chip on");
  assert.equal(helpOf(s.root), `The most for ${year} is ${money(L.self.limit)} for one person, with the employer's money.`);
  chip(s.root, "Yes, a family").click();
  assert.equal(helpOf(s.root), `The most for ${year} is ${money(L.family.limit)} for a family, with the employer's money.`);
  assert.equal(s.saved.length, 0);
  // the headline is still the one for no answer (uu-u5: HSA spelled out, p9-hsa-title)
  assert.match(s.root.textContent, /^A health savings account \(HSA\) can cut your tax three ways/);
});

test("55 or over: the extra amount said in plain words; at the limit and over it the help says so", () => {
  const s = page(single("1968-03-03"));
  const L = coverLimits(s.plan(), compute(s.plan(), { today: DAY }).year);
  chip(s.root, "Yes, just me").click();
  assert.match(helpOf(s.root), new RegExp(`is ${money(L.self.limit).replace("$", "\\$")} for one person, with ${money(L.catchUpAmount).replace("$", "\\$")} extra for being 55 or over`));
  typeIn(s.root, "contribution", String(L.self.limit));
  assert.match(helpOf(s.root), /That is the most allowed\.$/);
  typeIn(s.root, "contribution", String(L.self.limit + 300));
  assert.match(helpOf(s.root), /That is \$300 over the limit: type less, or the extra is taxed\.$/);
  // saved over the limit: the headline and a warning say it
  save(s.root);
  assert.match(s.root.textContent, /^You are putting \$300 more in your HSA than the \d{4} limit allows/);
  assert.ok(all(s.root).some((e) => e.className === "notice warn" && /over the \d{4} limit by \$300/.test(e.textContent)));
});

test("No and Not sure each get a sentence; Not sure saves no cover; Save with no answer is held with words", () => {
  const s = page(emptyPlan());
  save(s.root);
  assert.equal(s.saved.length, 0, "nothing picked: nothing saved");
  assert.ok(all(s.root).some((e) => e.className === "notice error" && /Pick one of the four answers/.test(e.textContent)));
  chip(s.root, "No").click();
  assert.match(said1(s.root).textContent, /^Then no new money can go into an HSA\./);
  assert.equal(formOf(s.root).querySelector('[name="contribution"]').closest(".field").style.display, "none", "an empty box is not asked for with No");
  chip(s.root, "Not sure").click();
  assert.match(said1(s.root).textContent, /^Look for "HSA-eligible" on your health plan's papers/);
  assert.match(said1(s.root).textContent, /counts it as a plan for one person\.$/);
  typeIn(s.root, "contribution", "2000");
  save(s.root);
  assert.equal(s.saved.length, 1);
  assert.equal(s.plan().taxes.hsa.coverage, undefined, "Not sure leaves the cover out (read as one person, as before)");
  assert.equal(s.plan().taxes.hsa.contribution, 2000);
  assert.deepEqual(chipsOn(s.root), ["Not sure"], "drawn again, the saved answer is the chip on");
});

test("after Save: the answer leads, the saved part stays open with its status, the green line names the answer and has Undo", () => {
  const s = page(familyPlan(DAY));
  chip(s.root, "Yes, a family").click();
  typeIn(s.root, "contribution", "3000");
  save(s.root);
  assert.equal(s.plan().taxes.hsa.coverage, "family");
  const fig = partOf(s.root, "figures");
  assert.ok(fig.hasAttribute("open"), "the part just saved stays open (R17)");
  assert.match(fig.querySelector(".fold-status").textContent, /^set by you/);
  const green = all(s.root).find((e) => e.className === "notice ok");
  const hero = all(s.root).find((e) => e.tagName === "H1").textContent;
  assert.equal(green.childNodes[0].data ?? green.childNodes[0].textContent, `Saved. ${hero}.`);
  const undo = all(green).find((e) => e.tagName === "BUTTON" && e.textContent === "Undo");
  assert.ok(undo, "the green line carries Undo");
  undo.click();
  assert.equal(s.plan().taxes.hsa.coverage, "self", "Undo puts the plan back");
  assert.equal(Number(s.plan().taxes.hsa.contribution) || 0, 0);
});

test("a household with an FSA and no high-deductible plan reads about its FSA", () => {
  const p = familyPlan(DAY);
  p.taxes = { ...(p.taxes ?? {}), hsa: { coverage: "none", contribution: 0, employer: 0, fsa: 1500, fsaSpent: 0 } };
  const s = page(p);
  const h1 = all(s.root).find((e) => e.tagName === "H1").textContent;
  assert.match(h1, /^Your FSA (saves you about \$[\d,]+ of tax this year|holds \$1,500 for \d{4})$/);
  assert.match(s.root.textContent, /flexible spending account \(FSA\) through work is the one that cuts your tax/);
  assert.deepEqual(chipsOn(s.root), ["No"]);
});
