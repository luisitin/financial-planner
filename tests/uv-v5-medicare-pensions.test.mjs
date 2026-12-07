// tests/uv-v5-medicare-pensions.test.mjs -- usability batch uv, track v5 (review 2026-11-26: p8-medicare-first,
// p8-gate-two-voices, p8-pensions-income-note, p8-pension-add-ok). Medicare answers first: the cost a month for each person
// (compute's eachMonthly) as the headline, one sentence of its parts and the surcharge, one filled button for the next step,
// the lesson on Parts A, B, D and the income surcharge (IRMAA) moved word for word into "How this is worked out"; with
// nobody on file one sentence and "Add your birth dates"; not ready, the shared block of needs.js. Pensions: the Income
// page's pension in one sentence and one tap; "still counted once" under Add pension once the form is filled in; the worth
// line in plain words; "More on this" as questions.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf, renderPage } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { compute, eachMonthly } from "../modules/retirement/medicare/compute.js";
import { lede, nextStep, NEEDS_LEAD } from "../modules/retirement/medicare/view.js";
import { firstCard, wayOn, loadApp } from "../qa/first-view-lib.mjs";

await loadApp();   // wayOn reads the menu's titles

const T = "2026-11-13";
const MC = new URL("../modules/retirement/medicare/view.js", import.meta.url);
const PN = new URL("../modules/retirement/pensions/view.js", import.meta.url);
const cents = (n) => fmt.money(n, "USD");
const route = (id) => ({ group: "retirement", id, rest: [], query: {} });
const HOUSES = { family: () => familyPlan(T), renterDebt: () => renterDebtPlan(), retiredCouple: () => retiredCouplePlan() };
const all = (root) => root.all();
const filled = (root) => all(root).filter((e) => (e.tagName === "A" && /\bbtn\b/.test(e.className || "") && !/\bsecondary\b/.test(e.className || "")) && !inShut(e, root));
const inShut = (e, root) => { for (let p = e.parentNode; p && p !== root; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open")) return true; return false; };
const h1 = (root) => textOf(all(root).find((e) => e.tagName === "H1"));
const ledeOf = (root) => textOf(all(root).find((e) => e.tagName === "P" && e.classList.contains("lede")));
const linesPart = (root) => all(root).find((e) => e.tagName === "DETAILS" && e.dataset.part === "lines");
const LESSON = /Medicare starts at 65 for nearly everyone\. Hospital insurance \(Part A\) is free for most people; .*the income surcharge, called IRMAA\./;
const moreRows = (root) => { const c = all(root).find((e) => e.dataset?.links !== undefined); return c ? c.querySelectorAll("a").map((a) => ({ href: a.getAttribute("href"), text: textOf(a) })) : []; };
const draw = (plan, id = "medicare") => renderPage(id === "medicare" ? MC : PN, plan, T, { route: route(id) });
// a household with a surcharge: the family converting to Roth up to the 32% bracket (as the module's own test builds it)
const surcharged = () => { const p = familyPlan(T); p.retirement.taxMode = "brackets"; p.retirement.rothConversion = { on: true, fillRate: 0.32, untilAge: 72 }; return p; };
// one adult with a birth date and nothing else: the page cannot answer yet
const onlyMe = () => { const p = emptyPlan(); p.household.people = [{ id: "a", name: "Me", role: "self", birthDate: "1980-05-10" }]; return p; };

test("eachMonthly is Part B + the drug plan + the supplement, from compute's own fields", () => {
  assert.equal(eachMonthly({ partB: 202.9, partD: 38.99, supplement: 194 }), 202.9 + 38.99 + 194);
  assert.equal(eachMonthly({ partB: 202.9, partD: 0, supplement: 0 }), 202.9);
  assert.equal(eachMonthly({ partB: 202.9, partD: 38.99 }), 202.9 + 38.99, "no supplement field: none");
  const d = compute(familyPlan(T), { today: T });
  assert.equal(eachMonthly(d), d.partB + d.partD + d.supplement);
});

test("p8-medicare-first: every household with people reads its cost a month first, compute's figure, and it moves with typed premiums", async () => {
  for (const [name, make] of Object.entries(HOUSES)) {
    const d = compute(migrate(make()), { today: T });
    const r = await draw(make());
    const want = `Medicare from 65 costs ${d.people.length === 1 ? "you" : "each of you"} about ${cents(eachMonthly(d))} a month`;
    assert.equal(h1(r.root), want, name);
    assert.equal(cents(eachMonthly(d)), "$436", name);
    const l = ledeOf(r.root);
    assert.ok(l.includes(`Part B ${cents(d.partB)}`) && l.includes(`a drug plan about ${cents(d.partD)}`), `${name}: ${l}`);
    assert.ok(d.supplementDefault && l.includes("(our guess)"), `${name}: the supplement marked as our guess`);
    const fc = firstCard(r.root);
    assert.ok(fc.words <= 40, `${name}: ${fc.words} words under the headline`);
    assert.match(textOf(linesPart(r.root)), LESSON, `${name}: the lesson is inside How this is worked out`);
    assert.doesNotMatch(textOf(r.root).split("How this is worked out")[0], /Medicare starts at 65 for nearly everyone/, `${name}: not in sight`);
    // the sign-up list stays in sight (R9)
    assert.ok(all(r.root).find((e) => e.classList.contains("hero")).querySelector("ul"), name);
  }
  const p = familyPlan(T); p.retirement.medicare = { partDPremium: 50, supplementPremium: 120 };
  const r = await draw(p);
  assert.equal(h1(r.root), `Medicare from 65 costs each of you about ${cents(202.9 + 50 + 120)} a month`);
  assert.doesNotMatch(ledeOf(r.root), /our guess/, "a typed supplement is not a guess");
  p.retirement.medicare = { supplementPremium: 0 };
  assert.equal(h1((await draw(p)).root), `Medicare from 65 costs each of you about ${cents(compute(migrate(p), { today: T }).partB + compute(migrate(p), { today: T }).partD)} a month`);
});

test("the lede, sentence by sentence: ready with no surcharge, ready with one, not ready", async () => {
  const plain = compute(migrate(familyPlan(T)), { today: T });
  assert.equal(lede(plain, cents), "Part B $203, a drug plan about $39 and a supplement about $194 (our guess), in 2026; your income adds no surcharge.");
  const hit = compute(migrate(surcharged()), { today: T });
  assert.ok(hit.surchargeYears > 1);
  assert.equal(lede(hit, cents), `Part B $203, a drug plan about $39 and a supplement about $194 (our guess), in 2026; a higher income adds a surcharge in ${hit.surchargeYears} years.`);
  assert.match(lede({ ...hit, surchargeYears: 1 }, cents), /a surcharge in 1 year\.$/);
  const not = compute(migrate(onlyMe()), { today: T });
  assert.equal(not.ready, false);
  assert.equal(lede(not, cents), "Part B $203, a drug plan about $39 and a supplement about $194 (our guess), in 2026; a higher income costs more.");
  assert.equal(lede({ ...plain, supplement: 0, supplementDefault: false }, cents), "Part B $203, a drug plan about $39, in 2026; your income adds no surcharge.");
});

test("j64: one filled button in the first view, the next step; More on this never repeats it and never leads here", async () => {
  const cases = [["family", familyPlan(T), "#/retirement/healthcare", "Health costs before 65 ›"], ["renterDebt", renterDebtPlan(), "#/retirement/healthcare", "Health costs before 65 ›"],
    ["retiredCouple", retiredCouplePlan(), "#/retirement/projection", "Will the money last? ›"], ["surcharge", surcharged(), "#/retirement/roth-conversions", "Lower the income surcharge ›"]];
  for (const [name, plan, href, words] of cases) {
    const r = await draw(plan);
    const f = filled(r.root);
    assert.equal(f.length, 1, `${name}: ${f.map(textOf)}`);
    assert.equal(f[0].getAttribute("href"), href, name); assert.equal(textOf(f[0]), words, name);
    assert.ok(f[0].closest(".hero"), `${name}: in the hero`);
    const rows = moreRows(r.root);
    assert.equal(rows.length, 2, name);
    assert.ok(!rows.some((x) => x.href === href || x.href === "#/retirement/medicare"), name);
    assert.deepEqual(wayOn(r.root, { key: "retirement/medicare" }), [], name);
    assert.ok(!all(r.root).some((e) => e.tagName === "A" && /\bsecondary\b/.test(e.className || "") && /^(Roth conversions|Before 65)$/.test(textOf(e))), `${name}: no hand-drawn row`);
  }
  assert.deepEqual(nextStep({ surchargeYears: 0, people: [{ age: null }] }).href, "#/retirement/healthcare", "an unknown age is under 65");
});

test("p8-gate-two-voices: nobody on file, one sentence and Add your birth dates; not ready, the shared block and the lesson in a how part", async () => {
  const e = await draw(emptyPlan());
  assert.equal(h1(e.root), "Medicare at 65");
  assert.equal(ledeOf(e.root), "Medicare starts at 65. Part B costs $203 a month in 2026 and a drug plan about $39; a higher income costs more.");
  const f = filled(e.root);
  assert.equal(f.length, 1); assert.equal(textOf(f[0]), "Add your birth dates ›"); assert.equal(f[0].getAttribute("href"), "#/household/people");
  assert.doesNotMatch(e.text(), /Add birth dates on People/);
  const n = await draw(onlyMe());
  assert.equal(h1(n.root), "Medicare from 65 costs you about $436 a month");
  const block = all(n.root).find((e) => e.classList.contains("needs-block"));
  assert.ok(block, "the shared block");
  assert.ok(n.text().includes(NEEDS_LEAD));
  assert.doesNotMatch(n.text(), /To work out the costs year by year, the plan needs/);
  assert.equal(filled(n.root).length, 1, "the block's one button");
  const how = linesPart(n.root);
  assert.ok(how && !how.hasAttribute("open"), "shut");
  assert.match(textOf(how), LESSON);
  assert.equal(n.saved.length, 0, "drawing writes nothing");
});

// ---- Pensions ---------------------------------------------------------------------------------------------------------------
FakeElement.prototype.reset ??= function () {};
FakeElement.prototype.getBoundingClientRect ??= function () { return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }; };
async function livePensions(plan0) {
  const st = { plan: migrate(structuredClone(plan0)), writes: 0 };
  const store = { get: () => st.plan, update: (fn) => { const c = structuredClone(st.plan); fn(c); st.plan = c; st.writes++; }, backend: () => "local", sandbox: () => true };
  const V = await import(PN);
  return { st, draw: () => { const root = new FakeElement("main"); V.render(root, { ui, fmt: { ...fmt, today: () => T }, plan: st.plan, store, route: route("pensions") }); return root; } };
}
const HELP = "Added as filled in, it is still counted once.";

test("p8-pensions-income-note: the retired couple's lede says one tap; 'still counted once' shows under Add pension only after the fill", async () => {
  const L = await livePensions(retiredCouplePlan());
  const root = L.draw();
  assert.equal(ledeOf(root), "Sam's pension ($1,500 a month) is already counted from Income. To see its choices, tap Fill in Sam's pension.");
  assert.ok(firstCard(root).words <= 40);
  assert.ok(!textOf(root).includes(HELP), "not before the fill");
  const fill = all(root).find((e) => e.tagName === "BUTTON" && textOf(e) === "Fill in Sam's pension");
  assert.ok(fill.classList.contains("secondary"));
  fill.click();
  assert.equal(L.st.writes, 0);
  const form = all(root).find((e) => e.tagName === "FORM");
  const help = all(root).find((e) => e.tagName === "P" && textOf(e) === HELP);
  assert.ok(help, "the help line after the fill");
  const sib = form.parentNode.childNodes;
  assert.equal(sib[sib.indexOf(form) + 1], help, "directly under the form and its Add pension");
  assert.ok(form.querySelectorAll("button").some((b) => textOf(b) === "Add pension"));
  // the family: no pension on Income, today's one line, no help line
  const F = await livePensions(familyPlan(T));
  const f = F.draw();
  assert.equal(ledeOf(f), "Type the monthly amount from the pension's yearly statement; the plan counts it from the age it starts.");
  assert.ok(!textOf(f).includes(HELP));
});

test("p8-pension-add-ok: the worth line in plain words; More on this as questions, never this page", async () => {
  const p = familyPlan(T);
  p.retirement.pensions = [{ id: "pn", name: "County pension", personId: "p-bo", monthly: 1800, startAge: 62, cola: false }];
  const r = await draw(p, "pensions");
  assert.match(r.text(), /The payments over the years Bo is likely to live, in today's dollars: what a lump sum would need to be to pay the same\./);
  assert.doesNotMatch(r.text(), /discounted at what safe bonds earn above inflation/);
  for (const [plan, ask] of [[p, "How long might we live?"], [renterDebtPlan(), "How long might I live?"], [retiredCouplePlan(), "How long might we live?"]]) {
    const q = await draw(plan, "pensions");
    const rows = moreRows(q.root);
    assert.deepEqual(rows.map((x) => x.href), ["#/retirement/projection", "#/retirement/longevity"]);
    assert.ok(rows[1].text.startsWith(ask) && rows[1].text.includes("How long to plan for"), rows[1].text);
    assert.ok(!rows.some((x) => x.href === "#/retirement/pensions"));
    assert.deepEqual(wayOn(q.root, { key: "retirement/pensions" }), []);
  }
});
