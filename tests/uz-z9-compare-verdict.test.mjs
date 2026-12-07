// tests/uz-z9-compare-verdict.test.mjs -- usability review 2026-11-26, findings p12-01, p12-02, p12-03, p12-18, j3-19 (and the
// first-view checks S17, S18): Scenario compare and Advisor's plan say what a version means in one sentence (verdictWords),
// the differences are neutral ink, money is in full dollars to the nearest $1,000, a what-if with nothing the plan can take
// says it is a test and where its figure is set, the results come before the "Side by side" card on a phone, and the
// Advisor's chance note is two sentences with the rest in "How this is worked out". Invented households of qa/ only.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as Personas from "../qa/fixtures/setup-personas.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";
import { compute, verdictWords, chanceShown } from "../modules/scenarios/compare/compute.js";
import { compute as advisorCompute } from "../modules/scenarios/advisor-plan/compute.js";
import { render, CAPTION, MORE_ROWS } from "../modules/scenarios/compare/view.js";
import { render as renderAdvisor } from "../modules/scenarios/advisor-plan/view.js";

const T = "2026-11-26";
const tick = () => new Promise((r) => setTimeout(r, 0));
const has = (e, c) => new RegExp(`\\b${c}\\b`).test(e.className ?? "");
const k = (n) => `$${n.toLocaleString("en-US")}`;

// ---- the rule, one test each -------------------------------------------------------------------------------------------------
const L = (endReal) => ({ success: true, failYear: null, endReal });
const R = (failYear) => ({ success: false, failYear, endReal: 0 });
const C = (value) => ({ value, text: `about ${Math.round(value * 100)}%` });

test("verdictWords: both last, about the same (under $500 apart)", () => {
  assert.deepEqual(verdictWords("V", L(1000000), L(1000400), { money: k }), { text: "V: if markets do as well as average the money lasts, as in your plan, and leaves about the same.", tone: "" });
});
test("verdictWords: both last, less or more at the end, to the nearest $1,000", () => {
  assert.deepEqual(verdictWords("V", L(1127656), L(836251), { money: k }), { text: "V: if markets do as well as average the money still lasts, and leaves about $291,000 less at the end.", tone: "" });
  assert.equal(verdictWords("V", L(1127656), L(1186012), { money: k }).text, "V: if markets do as well as average the money still lasts, and leaves about $58,000 more at the end.");
});
test("verdictWords: the plan lasts, the version runs out (bad)", () => {
  assert.deepEqual(verdictWords("V", L(5), R(2051), { money: k }), { text: "V: if markets do as well as average the money runs out in 2051.", tone: "bad" });
});
test("verdictWords: the plan runs out, the version lasts (ok)", () => {
  assert.deepEqual(verdictWords("V", R(2051), L(5), { money: k }), { text: "V: if markets do as well as average the money lasts to the end, which your plan does not.", tone: "ok" });
});
test("verdictWords: both run out (bad); the same year says so", () => {
  assert.deepEqual(verdictWords("V", R(2051), R(2048), { money: k }), { text: "V: the money still runs out, in 2048 instead of 2051.", tone: "bad" });
  assert.deepEqual(verdictWords("V", R(2051), R(2051), { money: k }), { text: "V: the money still runs out in 2051, as in your plan.", tone: "bad" });
});
test("verdictWords: the chance clause from 5 points; a fall of 15 or more is bad even though the money lasts", () => {
  assert.equal(verdictWords("V", L(1e6), L(9e5), { money: k, planChance: C(0.8), chance: C(0.85) }).text, "V: if markets do as well as average the money still lasts, and leaves about $100,000 less at the end; the chance it lasts goes from about 80% to about 85%.");
  assert.equal(verdictWords("V", L(1e6), L(9e5), { money: k, planChance: C(0.8), chance: C(0.84) }).text.includes("chance"), false, "under 5 points: no clause");
  assert.equal(verdictWords("V", L(1e6), L(9e5), { money: k, planChance: C(0.8), chance: C(0.7) }).tone, "", "a 10-point fall: plain ink, with its clause");
  assert.equal(verdictWords("V", L(1e6), L(9e5), { money: k, planChance: C(0.8), chance: C(0.65) }).tone, "bad", "a 15-point fall: a warning");
  assert.equal(verdictWords("V", L(1e6), L(9e5), { money: k, planChance: { value: null, text: "-" }, chance: C(0.3) }).text.includes("chance"), false, "no number: no clause");
});

// ---- the page ---------------------------------------------------------------------------------------------------------------
async function page(plan0, { draw = render, key = "scenarios/compare" } = {}) {
  const s = { p: plan0, saved: [] };
  const [group, id] = key.split("/");
  s.draw = () => {
    s.root = new FakeElement("main");
    draw(s.root, { ui, fmt: { ...fmt, today: () => T }, plan: s.p, route: { group, id, rest: [], query: {} }, module: { group, id },
      store: { get: () => s.p, update: (fn) => { const d = structuredClone(s.p); fn(d); s.saved.push(d); s.p = d; setTimeout(s.draw, 0); } }, redraw: s.draw,
      computeRemote: async (_k, params) => (key === "scenarios/compare" ? compute : advisorCompute)(s.p, params) });
  };
  s.draw();
  await tick(); await tick();
  s.narrow = () => s.root.all().find((e) => has(e, "only-narrow"));
  return s;
}
const HOUSES = {
  patLee: () => Personas.finishSetup("patLee", Personas.patLee(T), T),
  family: () => migrate(structuredClone(familyPlan(T))),
  retiredCouple: () => migrate(retiredCouplePlan()),
};
function withStarters(p) {
  const d = compute(p, { today: T, paths: 0 });
  const ret = Object.fromEntries(d.adults.map((a) => [`retireAge:${a.id}`, Math.max(40, Number(d.current[`retireAge:${a.id}`]) - 3)]));
  p.scenarios = [{ id: "r", name: "Retire 3 years earlier", changes: ret }, { id: "s", name: "Save $500 more a month", changes: { extraSavingMonthly: 500 } }];
  return p;
}
const EXPECT = {
  patLee: ["Retire 3 years earlier: if markets do as well as average the money still lasts, and leaves about $291,000 less at the end.",
    "Save $500 more a month: if markets do as well as average the money still lasts, and leaves about $58,000 more at the end."],
  family: ["Retire 3 years earlier: if markets do as well as average the money still lasts, and leaves about $839,000 less at the end; the chance it lasts goes from about 80% to about 35%.",
    "Save $500 more a month: if markets do as well as average the money still lasts, and leaves about $594,000 more at the end; the chance it lasts goes from about 80% to about 95%."],
  retiredCouple: [null, null],
};

for (const who of Object.keys(HOUSES)) test(`Compare, ${who} with the two starters: a verdict under each name, neutral differences, the test-only row, results first`, async () => {
  const s = await page(withStarters(HOUSES[who]()));
  const cards = s.narrow().all().filter((e) => has(e, "sc-card"));
  assert.equal(cards.length, 3);
  assert.ok(!cards[0].all().some((e) => has(e, "sc-verdict")), "not on the plan's own card");
  for (const [i, want] of EXPECT[who].entries()) {
    const card = cards[i + 1];
    const v = card.all().find((e) => has(e, "sc-verdict"));
    if (want === null) { assert.equal(v, undefined); assert.match(textOf(card), /The same answers as your plan\./); continue; }
    assert.equal(v.textContent, want);
    const h3 = card.all().find((e) => e.tagName === "H3");
    assert.equal(card.children[card.children.indexOf(h3) + 1], v, "right under the name");
    assert.equal(has(v, "notice") && has(v, "warn"), who === "family" && i === 0, "a warning only where the chance falls 15 points or more");
  }
  assert.ok(!s.root.all().some((e) => has(e, "sc-up") || has(e, "sc-down")), "no green or red differences");
  const text = textOf(s.root);
  assert.doesNotMatch(text, /\$\d+(\.\d+)?M\b/, "no '$1.13M'");
  assert.match(text, /Left at the end \(average markets\)/);
  // the saving-only what-if: a row saying it is a test, with the way to where saving is set
  const row = cards[2].all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "use-s");
  assert.ok(row && !row.hasAttribute("open"));
  assert.deepEqual([row.querySelector(".fold-title").textContent, row.querySelector(".fold-status").textContent], ["Make this my plan", "a test only"]);
  const go = row.all().find((e) => e.tagName === "A" && e.getAttribute("href") === "#/retirement/contributions");
  assert.equal(go?.textContent, "Retirement contributions ›");
  assert.ok(has(go, "secondary"), "outlined");
  // on a phone the results come before the "Side by side" card
  const tops = s.root.all().find((e) => e.children?.includes(s.narrow())).children;
  const side = tops.findIndex((e) => textOf(e).includes(CAPTION));
  assert.ok(side > tops.indexOf(s.narrow()), "results first");
  // opening a part writes nothing
  row.open = true; row.dispatch?.("toggle");
  assert.equal(s.saved.length, 0);
});

test("Compare: patLee's 'Save $500 more a month' at 320 px: the figure and its difference in full dollars, no '$1.2M'", async () => {
  const s = await page(withStarters(HOUSES.patLee()));
  const card = s.narrow().all().filter((e) => has(e, "sc-card"))[2];
  const li = card.all().filter((e) => e.tagName === "LI").find((e) => /Left at the end/.test(textOf(e)));
  assert.equal(textOf(li.children[0]), "Left at the end (average markets)");
  assert.match(textOf(li.children[1]), /^\$1,186,000\s*\+\$58,000$/);
  assert.ok(li.children[1].all().some((e) => has(e, "sc-d")));
});

test("Compare, no what-if: the hero's chips are its actions (data-no-filled 'chips'); More on this names its pages", async () => {
  for (const who of Object.keys(HOUSES)) {
    const s = await page(HOUSES[who]());
    const hero = s.root.all().find((e) => e.tagName === "SECTION" && has(e, "hero"));
    assert.equal(hero.dataset.noFilled, "chips", who);
  }
  assert.deepEqual(MORE_ROWS(true).map((r) => r.says), ["Advisor's plan", "Goal seek", "Chance the money lasts works it out"]);
});

test("Advisor's plan, patLee with a 6% stock return: the verdict above the figures, the how part shut, two sentences under them", async () => {
  const p = HOUSES.patLee();
  p.advisor = { firm: "", date: "", fee: null, quotedChance: null, notes: "", changes: { returnStocks: 0.06 } };
  const d = advisorCompute(p, { today: T });
  const want = verdictWords("The advisor's plan", d.yours, d.theirs, { money: (n) => fmt.money(n, p.meta.currency), planChance: chanceShown(d.yours.chance), chance: chanceShown(d.yours.chance, d.theirs.chance) });
  assert.equal(want.text, "The advisor's plan: if markets do as well as average the money still lasts, and leaves about $184,000 less at the end.");
  const s = await page(p, { draw: renderAdvisor, key: "scenarios/advisor-plan" });
  const figs = s.root.all().find((e) => has(e, "ap-figs"));
  const card = s.root.all().find((e) => e.children?.includes(figs));
  const v = card.children.find((e) => textOf(e) === want.text);
  assert.ok(v, `the verdict: ${want.text}`);
  assert.ok(card.children.indexOf(v) < card.children.indexOf(figs), "above the list");
  const how = card.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how");
  assert.ok(how && !how.hasAttribute("open"), "shut");
  assert.match(textOf(how), /pretend futures/);
  const note = card.children.find((e) => /^The advisor's version: /.test(textOf(e)));
  assert.match(textOf(note), /^The advisor's version: stocks earn 6% a year\. Today's dollars\.$/);
  assert.match(textOf(figs), /Left at the end \(average markets\)/);
  assert.ok(!s.root.all().some((e) => has(e, "ap-up") || has(e, "ap-down")), "the differences in neutral ink");
  how.open = true; how.dispatch?.("toggle");
  assert.equal(s.saved.length, 0, "opening the part writes nothing");
});
