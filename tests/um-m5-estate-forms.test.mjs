// tests/um-m5-estate-forms.test.mjs -- usability batch um, track m5 (p10-05, p10-10, p10-15): Gifting, Digital assets and
// Expected inheritance open on a short first card and their add form, not on paragraphs. Each page is drawn on the fake DOM
// with the invented family (qa/fixtures) and the empty plan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { render as giftingView } from "../modules/estate/gifting/view.js";
import { compute as gifting } from "../modules/estate/gifting/compute.js";
import { render as digitalView } from "../modules/estate/digital/view.js";
import { KINDS as DIGITAL } from "../modules/estate/digital/compute.js";
import { render as inheritanceView } from "../modules/estate/inheritance/view.js";
import { compute as inheritance } from "../modules/estate/inheritance/compute.js";

FakeElement.prototype.reset ??= function () {};
const TODAY = "2026-11-26";
const all = (el) => [el, ...el.all()];
/** The words a person sees without opening anything (a shut part or line shows only its summary). */
function seen(el) {
  const walk = (n) => (n.data !== undefined ? n.data : n.hidden ? "" : n.tagName === "DETAILS" && !n.hasAttribute("open") ? walk(n.childNodes.find((c) => c.tagName === "SUMMARY") ?? { data: "" }) : n.tagName === "STYLE" || n.tagName === "OPTION" ? "" : n.childNodes.map(walk).join(" "));
  return walk(el).replace(/\s+/g, " ").trim();
}
const words = (t) => t.split(" ").filter((w) => /[A-Za-z0-9]/.test(w)).length;
/** The boxes of the first form that sit outside every shut section. */
const openBoxes = (root) => { const form = all(root).find((e) => e.tagName === "FORM"); return all(form).filter((e) => ["INPUT", "SELECT", "TEXTAREA"].includes(e.tagName) && !e.closest("details")).map((e) => e.getAttribute("name")); };
const moreBoxes = (root) => { const form = all(root).find((e) => e.tagName === "FORM"); return all(form).filter((e) => ["INPUT", "SELECT", "TEXTAREA"].includes(e.tagName) && e.closest("details")).map((e) => e.getAttribute("name")); };
function draw(view, plan0, id) {
  let p = migrate(structuredClone(plan0));
  const saved = [];
  let root;
  const go = () => { root = new FakeElement("main"); view(root, { ui, fmt: { ...fmt, today: () => TODAY }, plan: p, route: { group: "estate", id, rest: [], query: {} }, module: { group: "estate", id },
    computeRemote: (key, prm) => ({ then: (ok) => ok(inheritance(p, prm)) }),   // Expected inheritance's answer, at once
    store: { get: () => p, update: (fn) => { const d = structuredClone(p); fn(d); saved.push(d); p = d; go(); } }, redraw: go }); };
  go();
  return { root: () => root, saved, plan: () => p };
}
const money = (n) => fmt.money(n, "USD");

// ---------------------------------------------------------------- Gifting
test("Gifting, nothing on file: a heading, one sentence with the yearly amounts from compute.js, the rules one tap away", () => {
  const plan = familyPlan(TODAY); plan.estate.gifts = [];
  const pg = draw(giftingView, plan, "gifting");
  const d = gifting(migrate(structuredClone(plan)), { today: TODAY });
  const t = seen(pg.root());
  assert.ok(t.startsWith(`Giving while you are alive In ${d.year} each of you can give ${money(d.annualExclusion)} to as many people as you like (${money(d.annualExclusion * 2)} together), with no tax and no paperwork.`), t.slice(0, 200));
  assert.ok(!t.includes("Form 709") && !t.includes("tuition") && !t.includes("529 college plan can"), "the rules wait in their part");
  const rules = all(pg.root()).find((e) => e.tagName === "DETAILS" && e.dataset.part === "rules");
  assert.ok(rules && !rules.hasAttribute("open"));
  assert.equal(textOf(rules.querySelector(".fold-title")), "Bigger gifts and school bills");
  assert.equal(textOf(rules.querySelector(".fold-status")), "3 rules");
  const inside = textOf(rules);
  // no advice lost: the gift tax return, the lifetime exemption, school and medical bills and the 529 front-load, word for word
  assert.ok(inside.includes(`Above that you file a gift tax return (Form 709), but you owe no tax: the extra only uses up part of your ${money(d.lifetimeExclusion)} lifetime exemption.`));
  assert.match(inside, /School tuition and medical bills paid straight to the school or the hospital do not count at all\./);
  assert.ok(inside.includes(`A 529 college plan can take 5 years of gifts at once: up to ${money(d.superfund.perGiver)} from one giver, ${money(d.superfund.couple)} from a couple, per child, counted as one-fifth each year.`));
  // the form open at its first four boxes, the filled Add under them; what it is, the 529 tick and the notes under More details (optional)
  assert.deepEqual(openBoxes(pg.root()), ["to", "amount", "year", "from"]);
  assert.deepEqual(moreBoxes(pg.root()), ["kind", "superfund", "notes"]);
  const more = all(pg.root()).find((e) => e.tagName === "DETAILS" && /form-more/.test(e.className));
  assert.ok(!more.hasAttribute("open"), "a new gift's Money does not open the line by itself");
  assert.ok(all(pg.root()).some((e) => e.tagName === "BUTTON" && textOf(e) === "Add gift"));
  assert.ok(words(t) < 130, `${words(t)} words on the first view (130 before)`);
});

test("Gifting, one person on the plan: the sentence says the amount for one giver", () => {
  const pg = draw(giftingView, emptyPlan(), "gifting");
  const d = gifting(migrate(emptyPlan()), { today: TODAY });
  assert.ok(seen(pg.root()).includes(`In ${d.year} you can give ${money(d.annualExclusion)} to as many people as you like, with no tax and no paperwork.`));
});

test("Gifting, with gifts: the list leads, the form waits behind + Add another gift, the rules card comes after it", () => {
  const plan = familyPlan(TODAY); plan.estate.gifts = [{ id: "gf1", to: "Cy", amount: 5000, year: 2026, from: plan.household.people[0].id, kind: "cash" }];
  const pg = draw(giftingView, plan, "gifting");
  const t = seen(pg.root());
  assert.ok(t.indexOf("Your gifts") < t.indexOf("+ Add another gift") && t.indexOf("+ Add another gift") < t.indexOf("with no tax and no paperwork"), t);
  assert.ok(!all(pg.root()).some((e) => e.tagName === "FORM"));
  // a 529 gift spread over five years opens its form with the tick in sight
  const sf = familyPlan(TODAY); sf.estate.gifts = [{ id: "gf2", to: "Cy", amount: 60000, year: 2026, from: sf.household.people[0].id, kind: "529", superfund: true }];
  const p2 = draw(giftingView, sf, "gifting");
  all(p2.root()).find((e) => e.tagName === "LI" && /Cy/.test(textOf(e))).dispatch("click");
  const more = all(p2.root()).find((e) => e.tagName === "DETAILS" && /form-more/.test(e.className));
  assert.ok(more && more.hasAttribute("open"), "the 529 tick is not hidden on a gift that has it");
});

// ---------------------------------------------------------------- Digital assets
test("Digital assets, nothing on file: the hero, then What kind and Which one with the filled Add; the steps one tap away under the form", () => {
  const plan = familyPlan(TODAY); plan.estate.digital = [];
  const pg = draw(digitalView, plan, "digital");
  const t = seen(pg.root());
  assert.ok(!/Start here/.test(t) && !t.includes("Put every login"), "no steps between the heading and What kind");
  assert.ok(t.indexOf("Your digital life") < t.indexOf("What kind") && t.indexOf("What kind") < t.indexOf("Three things to do first"), t);
  assert.deepEqual(openBoxes(pg.root()), ["kind", "name"]);
  assert.deepEqual(moreBoxes(pg.root()), ["access", "contact", "notes"]);
  const notes = all(pg.root()).find((e) => e.tagName === "TEXTAREA" && e.getAttribute("name") === "notes");
  assert.equal(textOf(notes.closest("label").querySelector(".field-label")), "Notes (never a password)");
  const more = all(pg.root()).find((e) => e.tagName === "DETAILS" && /form-more/.test(e.className));
  assert.ok(!more.hasAttribute("open"), "a new account's No plan yet does not open the line by itself");
  assert.ok(all(pg.root()).some((e) => e.tagName === "BUTTON" && textOf(e) === "Add"));
  assert.ok(words(t) < 130, `${words(t)} words on the first view (170 before)`);
});

test("Digital assets: the tip under What kind is the chosen kind's, and follows the choice", () => {
  const pg = draw(digitalView, emptyPlan(), "digital");
  const kind = all(pg.root()).find((e) => e.tagName === "SELECT" && e.getAttribute("name") === "kind");
  const tip = kind.closest("label").querySelector(".help");
  assert.equal(textOf(tip), DIGITAL.email.tip);
  kind.value = "crypto"; kind.dispatch("change");
  assert.equal(textOf(tip), DIGITAL.crypto.tip); assert.ok(!tip.hidden);
  kind.value = "other"; kind.dispatch("change");
  assert.ok(tip.hidden, "Other has no tip: no empty line");
});

test("Digital assets: an account added with the line shut is saved with No plan yet and confirmed; with accounts the list leads", () => {
  const pg = draw(digitalView, emptyPlan(), "digital");
  const form = all(pg.root()).find((e) => e.tagName === "FORM");
  form.querySelector('[name="name"]').value = "Example mail";
  form.dispatch("submit");
  assert.equal(pg.plan().estate.digital[0].access, "none");
  const t = seen(pg.root());
  assert.match(t, /Example mail added\./);
  assert.ok(t.indexOf("Your accounts") < t.indexOf("+ Add another account"), t);
  assert.ok(!all(pg.root()).some((e) => e.tagName === "FORM"));
});

// ---------------------------------------------------------------- Expected inheritance
test("Expected inheritance, nothing on file: two short sentences, From, how much and when with the filled Add; no advice lost", () => {
  const plan = familyPlan(TODAY); plan.estate.inheritance = { items: [] };
  const pg = draw(inheritanceView, plan, "inheritance");
  const t = seen(pg.root());
  assert.ok(t.startsWith("An inheritance you might receive Many people expect something from parents or relatives. Here you can see what it would change if it came, without putting it in your plan. Why not count on it plan leaves it out"), t.slice(0, 260));
  const why = all(pg.root()).find((e) => e.tagName === "DETAILS" && e.dataset.part === "why");
  assert.ok(!why.hasAttribute("open"));
  assert.match(textOf(why), /It is wise not to count on it: care in later life can use most of it up, and plans change\./);
  assert.match(textOf(why), /Enter what you might receive and when, in today's dollars\./);
  assert.deepEqual(openBoxes(pg.root()), ["from", "amount", "year"]);
  assert.deepEqual(moreBoxes(pg.root()), ["kind", "notes"]);
  assert.ok(all(pg.root()).some((e) => e.tagName === "BUTTON" && textOf(e) === "Add"));
  assert.ok(words(t) < 110, `${words(t)} words on the first view (130 before)`);
  // opening the part writes nothing
  why.setAttribute("open", ""); why.dispatch("toggle"); why.removeAttribute("open"); why.dispatch("toggle");
  assert.equal(pg.saved.length, 0);
});

test("Expected inheritance: one added with the line shut is money or investments, said with the new answer; then the form waits behind + Add another", () => {
  const plan = familyPlan(TODAY); plan.estate.inheritance = { items: [] };
  const pg = draw(inheritanceView, plan, "inheritance");
  const form = all(pg.root()).find((e) => e.tagName === "FORM");
  form.querySelector('[name="from"]').value = "Grandma";
  form.querySelector('[name="amount"]').value = "50,000";
  form.querySelector('[name="year"]').value = "2035";
  form.dispatch("submit");
  assert.equal(pg.saved.length, 1);
  assert.equal(pg.plan().estate.inheritance.items[0].kind, "cash");
  const t = seen(pg.root());
  assert.match(t, /^Added\./);
  assert.ok(t.includes("+ Add another inheritance"));
  assert.ok(!all(pg.root()).some((e) => e.tagName === "FORM"));
});
