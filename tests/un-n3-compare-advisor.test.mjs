// tests/un-n3-compare-advisor.test.mjs -- usability review 2026-11-26, findings p12-06, p12-08, p12-11, p12-14, p12-19:
// Compare what-ifs starts with two short sentences and one row of choices (making your own is the last chip); a new
// what-if's green line sits on its own card; the caption under the figures is one sentence, the rest in "How this is
// worked out"; the gate is the retirement pages' block; "More on this" asks questions. Advisor's plan opens with one
// plain sentence and four figures (stock return, inflation, retirement age, spending), the rest under
// "More details (optional)". The invented family of qa/fixtures only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { compute } from "../modules/scenarios/compare/compute.js";
import { compute as advisorCompute, ADVISOR_FIRST, ADVISOR_LEVERS } from "../modules/scenarios/advisor-plan/compute.js";
import { render, CAPTION, HOW_SAYS, howWords, MORE_ROWS } from "../modules/scenarios/compare/view.js";
import { render as renderAdvisor } from "../modules/scenarios/advisor-plan/view.js";
import { structure, handWritten } from "../qa/first-view-lib.mjs";

const T = "2026-11-26";
const tick = () => new Promise((r) => setTimeout(r, 0));
const words = (t) => String(t).trim().split(/\s+/).filter(Boolean).length;

async function page(plan0, { draw = render, key = "scenarios/compare", remote } = {}) {
  const s = { p: plan0, saved: [] };
  const [group, id] = key.split("/");
  s.draw = () => {
    s.root = new FakeElement("main");
    draw(s.root, { ui, fmt: { ...fmt, today: () => T }, plan: s.p, route: { group, id, rest: [], query: {} }, module: { group, id },
      store: { get: () => s.p, update: (fn) => { const d = structuredClone(s.p); fn(d); s.saved.push(d); s.p = d; setTimeout(s.draw, 0); } }, redraw: s.draw,
      computeRemote: async (k, params) => (remote ? remote(s.p, params) : (key === "scenarios/compare" ? compute : advisorCompute)(s.p, { ...params, paths: 0 })) });
  };
  s.draw();
  s.settle = async () => { await tick(); await tick(); };
  await s.settle();
  s.narrow = () => s.root.all().find((e) => /\bonly-narrow\b/.test(e.className));
  s.button = (text, within = s.root) => within.all().find((e) => e.tagName === "BUTTON" && e.textContent === text);
  s.greens = (within = s.root) => within.all().filter((e) => /\bnotice\b/.test(e.className) && /\bok\b/.test(e.className));
  return s;
}
const family = () => migrate(structuredClone(familyPlan(T)));

test("Compare, no what-if yet: two short sentences, the chips and '+ Make your own' in one row, no card of its own", async () => {
  const s = await page(family());
  const hero = s.root.all().find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className));
  const lede = hero.all().find((e) => /\blede\b/.test(e.className)).textContent;
  assert.ok(words(lede) <= 30, lede);
  assert.match(lede, /Make this my plan/);
  const chips = hero.all().find((e) => /\bchips\b/.test(e.className));
  const labels = chips.all().filter((e) => e.tagName === "BUTTON").map((e) => e.textContent);
  assert.equal(labels.at(-1), "+ Make your own");
  assert.ok(labels.length >= 4 && labels.slice(0, -1).every((l) => l.startsWith("+ ")));
  assert.equal(s.root.all().filter((e) => e.tagName === "BUTTON" && e.textContent === "+ Make your own").length, 1, "no second card holding only '+ Make your own'");
  s.button("+ Make your own").click();
  assert.ok(s.root.querySelector("form"), "the chip opens the form");
  assert.equal(s.saved.length, 0, "opening the form writes nothing");
});

test("Compare: a new what-if's green line sits on its own card, with its result; one what-if, then several", async () => {
  const s = await page(family());
  s.button("+ Save $500 more a month").click();
  await s.settle();
  assert.equal(s.saved.length, 1);
  const cards = s.narrow().all().filter((e) => /\bsc-card\b/.test(e.className));
  assert.equal(cards.length, 2);
  const g = s.greens(cards[1]);
  assert.deepEqual(g.map((e) => e.textContent), ["Save $500 more a month added."]);
  assert.equal(cards[1].children[0], g[0], "first on its card, over its figures");
  assert.equal(s.greens(cards[0]).length, 0, "not on the plan's card");
  assert.ok(!s.root.children.some((e) => /\bnotice\b/.test(e.className)), "not at the top of the page");
  await new Promise((r) => setTimeout(r, 1000));
  s.button("+ Spend 10% less").click();
  await s.settle();
  const after = s.narrow().all().filter((e) => /\bsc-card\b/.test(e.className));
  assert.equal(after.length, 3);
  assert.deepEqual(s.greens(after[1]).map((e) => e.textContent), [], "the first one's line was said once");
  assert.deepEqual(s.greens(after[2]).map((e) => e.textContent), ["Spend 10% less added."]);
  // Remove keeps its Undo, at the top as before
  s.button("Remove", after[2]).click();
  await s.settle();
  assert.match(textOf(s.root), /Spend 10% less removed\./);
  assert.ok(s.button("Undo"), "Undo stands");
});

test("Compare: the caption is one sentence; the rest is in a shut 'How this is worked out' with a status the first-view check allows", async () => {
  const p = family();
  p.scenarios = [{ id: "a", name: "Retire at 60", changes: { "retireAge:p-ana": 60, "retireAge:p-bo": 60 } }];
  const s = await page(p, { remote: (pl, prm) => compute(pl, { ...prm, paths: 40 }) });
  assert.equal(CAPTION.split(/[.;]\s/).length <= 2 && (CAPTION.match(/\./g) ?? []).length, 1, CAPTION);
  assert.ok(words(CAPTION) <= 16, CAPTION);
  const how = s.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how");
  assert.ok(how && !how.hasAttribute("open"), "shut");
  assert.equal(how.querySelector(".fold-title").textContent, "How this is worked out");
  assert.equal(how.querySelector(".fold-status").textContent, HOW_SAYS);
  assert.ok(HOW_SAYS.length <= 20);
  for (const t of howWords(true)) assert.ok(textOf(how).includes(t));
  assert.match(textOf(how), /rounded to the nearest 5/);
  assert.deepEqual([...structure(s.root, { key: "scenarios/compare" }), ...handWritten(s.root)], []);
  how.open = true; how.dispatch?.("toggle");
  assert.equal(s.saved.length, 0, "opening the part writes nothing");
});

test("Compare: a what-if that ties with the plan says so; one that cannot be worked out keeps its card, Edit and Remove", async () => {
  const p = family();
  const age = p.household.people.find((x) => x.id === "p-ana").retirementAge ?? 65;
  p.scenarios = [{ id: "t", name: "As it is", changes: { "retireAge:p-ana": age } }, { id: "n", name: "Broken", changes: {} }];
  const s = await page(p, { remote: (pl, prm) => { const d = compute(pl, { ...prm, paths: 0 }); d.scenarios[1] = { ...d.scenarios[1], results: null, missing: ["what you plan to spend in retirement"] }; return d; } });
  const cards = s.narrow().all().filter((e) => /\bsc-card\b/.test(e.className));
  assert.equal(cards.length, 3);
  assert.match(textOf(cards[1]), /The same answers as your plan\./);
  assert.ok(!/The same answers/.test(textOf(cards[0])));
  assert.match(textOf(cards[2]), /This version cannot be worked out yet\. It needs /);
  assert.ok(s.button("Edit", cards[2]) && s.button("Remove", cards[2]));
});

test("Compare, a plan that cannot run: the retirement pages' block, one verb button", async () => {
  const s = await page(migrate(emptyPlan()));
  const block = s.root.all().find((e) => /\bneeds-block\b/.test(e.className));
  assert.ok(block, "modules/retirement/needs.js's block");
  const filled = s.root.all().filter((e) => e.tagName === "A" && e.className === "btn");
  assert.equal(filled.length, 1);
  assert.match(filled[0].textContent, /^Add /);
  assert.ok(!/Will the money last\?/.test(filled[0].textContent));
});

test("'More on this' rows ask a question, on both pages", async () => {
  for (const about of [true, false]) for (const r of MORE_ROWS(about)) assert.match(r.ask, /\?$/);
  assert.equal(MORE_ROWS(false).length, 2); assert.equal(MORE_ROWS(true).length, 3);
  const s = await page(family(), { draw: renderAdvisor, key: "scenarios/advisor-plan" });
  const card = s.root.all().find((e) => e.dataset?.links !== undefined);
  const asks = card.all().filter((e) => e.className === "t").map((e) => e.textContent);
  assert.equal(asks.length, 2);
  for (const a of asks) assert.match(a, /\?$/);
});

test("Advisor's plan: one plain sentence, the four first figures and the filled Compare, the rest under More details (optional)", async () => {
  assert.deepEqual([...ADVISOR_FIRST], ["returnStocks", "inflation", "retireAge", "spendingMonthly"]);
  assert.ok(ADVISOR_FIRST.every((k) => ADVISOR_LEVERS.includes(k)));
  const s = await page(family(), { draw: renderAdvisor, key: "scenarios/advisor-plan" });
  const text = textOf(s.root);
  assert.ok(!/engine/i.test(text));
  const lede = s.root.all().find((e) => /\blede\b/.test(e.className)).textContent;
  assert.ok(words(lede) <= 25, lede);
  const form = s.root.querySelector("form");
  const fold = form.all().find((e) => e.tagName === "DETAILS" && /form-more/.test(e.className));
  assert.equal(fold.querySelector(".fold-title").textContent, "More details (optional)");
  assert.ok(!fold.hasAttribute("open"), "nothing typed yet: shut");
  const names = (el) => el.all().filter((e) => /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)).map((e) => e.getAttribute("name"));
  const folded = names(fold);
  assert.deepEqual(names(form).filter((n) => !folded.includes(n)), ["returnStocks", "inflation", "retireAge:p-ana", "retireAge:p-bo", "spendingMonthly"]);
  for (const k of ["returnBonds", "stocksNow", "stocksRetired", "claimAge:p-ana", "extraSavingMonthly", "fee", "quotedChance", "firm", "date", "notes"]) assert.ok(folded.includes(k), k);
  assert.match(form.elements["retireAge:p-ana"].getAttribute("placeholder"), /^yours: \d+$/, "the person's own figure stays as a hint");
  assert.match(form.elements.returnStocks.getAttribute("placeholder"), /^yours: [\d.]+$/, "the box's own % says the unit");
  const submit = form.all().find((e) => e.tagName === "BUTTON" && e.getAttribute("type") === "submit");
  assert.equal(submit.textContent, "Compare"); assert.ok(!/secondary/.test(submit.className));
  fold.open = true; fold.dispatch?.("toggle");
  assert.equal(s.saved.length, 0, "opening it writes nothing");
});

test("Advisor's plan: a figure kept under More details opens it by itself, so nothing typed is hidden", async () => {
  const p = family();
  p.advisor = { firm: "Northgate", fee: 0.01, changes: { returnStocks: 0.08 } };
  const s = await page(p, { draw: renderAdvisor, key: "scenarios/advisor-plan" });
  const form = s.root.querySelector("form");
  const fold = form.all().find((e) => e.tagName === "DETAILS" && /form-more/.test(e.className));
  assert.ok(fold.hasAttribute("open"));
});
