// tests/ul-l1-pensions.test.mjs -- usability batch ul, track l1 (review 2026-11-26: p8-pension-double-count,
// p8-add-feedback-position). Pensions says how the plan counts a pension typed here against one on the Income page, by the
// projection's own incomePensions (read, never repeated): one tap fills the form with the Income page's figures; the green
// line after an add says "counted once" or "now counts two", with the yearly sum, under the new pension's title, with Undo;
// an amber line by the total while one person has both counted. Cases: none on Income, a match by name, by amount, by
// neither, two people with one each.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { compute, incomeCount, projectionPeople, savedLine, twiceLine } from "../modules/retirement/pensions/compute.js";
import { incomePensions, buildInputs } from "../modules/retirement/projection/compute.js";

const T = "2026-11-26";
const money = (n) => fmt.money(Math.round(n), "USD");
// the retired couple: Sam's pension on the Income page, $750 twice a month ($1,500 a month, $18,000 a year)
const couple = (pensions = []) => { const p = migrate(retiredCouplePlan(T)); p.retirement = p.retirement ?? {}; p.retirement.pensions = pensions; return p; };
const noIncomePension = (pensions = []) => { const p = couple(pensions); p.income = p.income.filter((x) => x.type !== "pension"); return p; };
const pn = (o) => ({ id: "pn1", name: "County plan", personId: "p-sam", monthly: 1800, startAge: 65, cola: false, ...o });
/** What the projection itself counts from the Income page for this plan. */
const projCounts = (p) => incomePensions(p, projectionPeople(p), p.retirement.pensions ?? [], T);

test("the people handed to incomePensions are the projection's own (order, ids, birth years)", () => {
  const p = couple();
  assert.deepEqual(projectionPeople(p), buildInputs(p, { today: T }).people.map(({ id, name, birthYear }) => ({ id, name, birthYear })));
  assert.deepEqual(projectionPeople({ household: { people: [{ id: "a", name: "A", role: "self" }] } }), [], "no birth date: the projection reads nobody");
});

test("none on the Income page: no offer, nothing counted twice, the save says the figure only", () => {
  const p = noIncomePension([pn()]);
  const d = compute(p, { today: T });
  assert.deepEqual(d.offers, []); assert.deepEqual(d.twice, []); assert.deepEqual(d.items[0].standsFor, []);
  assert.equal(savedLine(d, "pn1", true, money), "County plan added: $1,800 a month from 65.");
  assert.equal(savedLine(d, "pn1", false, money), "County plan saved: $1,800 a month from 65.");
});

test("before any pension here: the Income page's is offered with its person, name, monthly amount and age", () => {
  const d = compute(couple(), { today: T });
  assert.deepEqual(d.offers, [{ name: "Sam's pension", personId: "p-sam", personName: "Sam", monthly: 1500, startAge: 69, cola: false }]);
  assert.deepEqual(d.twice, []);
  // the offer, added as it stands, is the same pension to the projection: counted once
  const o = d.offers[0];
  const p = couple([pn({ name: o.name, personId: o.personId, monthly: o.monthly, startAge: o.startAge, cola: o.cola })]);
  assert.deepEqual(projCounts(p), [], "the projection leaves the Income page's out");
  assert.deepEqual(compute(p, { today: T }).items[0].standsFor, [{ name: "Sam's pension", monthly: 1500 }]);
});

test("a match by name (another amount): counted once, and the save says so", () => {
  assert.deepEqual(projCounts(couple([pn({ name: "  sam's PENSION ", monthly: 1650 })])), [], "case and spaces aside");
  const p = couple([pn({ name: "sam's PENSION", monthly: 1650 })]);
  assert.deepEqual(projCounts(p), []);
  const d = compute(p, { today: T });
  assert.deepEqual(d.twice, []); assert.deepEqual(d.offers, []);
  assert.equal(savedLine(d, "pn1", true, money), "sam's PENSION added: $1,650 a month from 65. It stands in for Sam's pension on the Income page, so the plan counts this pension once.");
});

test("a match by amount (another name, within $12 a year): counted once", () => {
  for (const monthly of [1500, 1500.9]) {
    const p = couple([pn({ monthly })]);
    assert.deepEqual(projCounts(p), [], `${monthly}`);
    const d = compute(p, { today: T });
    assert.deepEqual(d.twice, []);
    assert.match(savedLine(d, "pn1", true, money), /It stands in for Sam's pension on the Income page, so the plan counts this pension once\.$/);
  }
});

test("neither name nor amount: both counted; the save and the amber line say two pensions, the yearly sum and what to do", () => {
  const p = couple([pn({ monthly: 1501.5 })]);   // $18,018 a year: $18 off, more than the projection's $12
  assert.equal(projCounts(p).length, 1, "the projection counts the Income page's too");
  const d = compute(p, { today: T });
  assert.deepEqual(d.items[0].standsFor, []);
  assert.equal(d.twice.length, 1);
  assert.equal(d.twice[0].yearly, 1501.5 * 12 + 18000);
  const q = couple([pn()]), e = compute(q, { today: T });
  assert.equal(savedLine(e, "pn1", true, money), "County plan added: $1,800 a month from 65. The plan now counts two pensions for Sam, this one and Sam's pension from the Income page: $39,600 a year together. If they are one pension, tap Edit and give this one the same name, Sam's pension.");
  assert.equal(twiceLine(e.twice[0], money), "The plan counts two pensions for Sam: County plan here ($1,800 a month) and Sam's pension from the Income page ($1,500 a month), $39,600 a year together. If they are one pension, tap Edit on County plan and give it the same name, Sam's pension.");
  // the fix it names works: the same name and the projection counts it once
  assert.deepEqual(projCounts(couple([pn({ name: "Sam's pension" })])), []);
});

test("two people with one each (Ruth here, Sam on the Income page): different pensions, nothing extra", () => {
  const p = couple([pn({ personId: "p-ruth", name: "Teachers plan", monthly: 1500 })]);
  assert.equal(projCounts(p).length, 1, "the projection counts both");
  const d = compute(p, { today: T });
  assert.deepEqual(d.twice, []); assert.deepEqual(d.items[0].standsFor, []);
  assert.equal(savedLine(d, "pn1", true, money), "Teachers plan added: $1,500 a month from 72.".replace("72", String(d.items[0].startAge)));
  assert.equal(incomeCount(p, T).offers.length, 1, "Sam's is still there to fill in");
});

// ---- the page, drawn in the stand-in document with a live store ----------------------------------------------------------
FakeElement.prototype.reset ??= function () {};
FakeElement.prototype.getBoundingClientRect ??= function () { return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }; };
function live(plan0) {
  const st = { plan: structuredClone(plan0), writes: 0 };
  const store = { get: () => st.plan, update: (fn) => { const c = structuredClone(st.plan); fn(c); st.plan = c; st.writes++; }, backend: () => "local", sandbox: () => true };
  let V = null;
  const draw = async () => {
    V ??= await import("../modules/retirement/pensions/view.js");
    const root = new FakeElement("main");
    await V.render(root, { ui, fmt: { ...fmt, today: () => T }, plan: st.plan, store, route: { group: "retirement", id: "pensions", rest: [], query: {} } });
    return root;
  };
  return { st, draw };
}
const btn = (root, words) => root.all().find((e) => e.tagName === "BUTTON" && textOf(e).trim() === words);
const box = (root, name) => root.all().find((e) => (e.tagName === "INPUT" || e.tagName === "SELECT") && e.getAttribute("name") === name);

test("page: 'Fill in Sam's pension' fills the four boxes and writes nothing; Add pension then counts it once, said under its title, with Undo", async () => {
  const L = live(couple());
  let root = await L.draw();
  // p8-pensions-income-note (uv-v5): one tap in the lede; "still counted once" waits under Add pension after the fill
  assert.match(textOf(root), /Sam's pension \(\$1,500 a month\) is already counted from Income\. To see its choices, tap Fill in Sam's pension\./);
  const fill = btn(root, "Fill in Sam's pension");
  assert.ok(fill && fill.classList.contains("secondary"), "one outlined button");
  assert.ok(btn(root, "Add pension"), "the guide's 'tap Add pension' still names a button");
  fill.click();
  assert.equal(L.st.writes, 0, "nothing written by the fill");
  assert.equal(box(root, "name").value, "Sam's pension");
  assert.equal(box(root, "personId").value, "p-sam");
  assert.equal(Number(box(root, "monthly").value.replace(/[^\d.]/g, "")), 1500);
  assert.equal(Number(box(root, "startAge").value), 69);
  const form = root.all().find((e) => e.tagName === "FORM");
  form.dispatch("submit");
  assert.equal(L.st.writes, 1);
  assert.equal(L.st.plan.retirement.pensions.length, 1);
  assert.deepEqual(projCounts(L.st.plan), [], "the projection counts it once");
  root = await L.draw();
  const card = root.all().find((e) => e.tagName === "SECTION" && e.querySelector?.("h2") && textOf(e.querySelector("h2")) === "Sam's pension");
  const note = card.all().find((e) => e.classList.contains("notice") && e.classList.contains("ok"));
  assert.ok(note, "the green line is in the new pension's card");
  assert.equal(card.childNodes[1], note, "right under its title");
  assert.match(textOf(note), /^Sam's pension added: \$1,500 a month from 69\. It stands in for Sam's pension on the Income page, so the plan counts this pension once\./);
  assert.ok(!root.all().some((e) => e.classList.contains("notice") && e.classList.contains("warn")), "no amber line: counted once");
  const undo = note.querySelectorAll("button").find((b) => textOf(b) === "Undo");
  undo.click();
  assert.deepEqual(L.st.plan.retirement.pensions, []);
  root = await L.draw();
  assert.match(textOf(root), /Sam's pension is off the list again\./);
});

test("page: a different pension for the same person is said back as two, and the amber line stays by the total", async () => {
  const L = live(couple());
  let root = await L.draw();
  box(root, "name").value = "County plan";
  box(root, "personId").value = "p-sam";
  box(root, "monthly").value = "1800";
  root.all().find((e) => e.tagName === "FORM").dispatch("submit");
  root = await L.draw();
  const warn = root.all().filter((e) => e.classList.contains("notice") && e.classList.contains("warn"));
  assert.equal(warn.length, 1);
  assert.match(textOf(warn[0]), /^The plan counts two pensions for Sam: County plan here \(\$1,800 a month\) and Sam's pension from the Income page \(\$1,500 a month\), \$39,600 a year together\./);
  assert.match(textOf(root), /County plan added: \$1,800 a month from \d+\. The plan now counts two pensions for Sam, this one and Sam's pension from the Income page: \$39,600 a year together\./);
  // a later visit: no green line, the amber one still there; with none on the Income page, no amber line
  root = await L.draw();
  assert.equal(root.all().filter((e) => e.classList.contains("notice") && e.classList.contains("warn")).length, 1);
  const none = live(noIncomePension([pn()]));
  assert.ok(!(await none.draw()).all().some((e) => e.classList.contains("notice") && e.classList.contains("warn")));
});
