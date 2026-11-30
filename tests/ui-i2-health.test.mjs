// tests/ui-i2-health.test.mjs -- usability fix p10-03 (2026-11-26 review): Health plan compare answers first. The first card
// says what the page answers, then (with plans) which plan costs least and by how much, from compute()'s own figures, in
// each state (no plan, one, two or more, a tie); the coverage and the usual year's bills are a shut part of core/ui/more.js
// whose boxes save as they are left (never per keystroke) and say so; the add form folds behind "+ Add another plan" once
// there is a plan; Remove still takes a plan off at once with its Undo. Drawn in the stand-in document with a live store.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { compute } from "../modules/insurance/health/compute.js";
import { render, answerOf } from "../modules/insurance/health/view.js";

const T = "2026-10-30";
const PPO = { id: "ppo", name: "Gold PPO", premium: 640, deductible: 1000, oopMax: 6000, coinsurance: 0.2, hsa: false };
const HSA = { id: "hsa", name: "Bronze HSA plan", premium: 390, deductible: 3400, oopMax: 8000, coinsurance: 0.2, hsa: true, employerHsa: 1000 };
const HMO = { id: "hmo", name: "Silver HMO", premium: 520, deductible: 500, oopMax: 7000, coinsurance: 0.1, hsa: false };
const planWith = (health) => { const p = familyPlan(T); p.insurance.health = health; return p; };
const money = (n) => fmt.money(Math.round(n), "USD");

function live(plan0) {
  const st = { plan: migrate(structuredClone(plan0)), saves: 0 };
  const store = { get: () => st.plan, update: (fn) => { const c = structuredClone(st.plan); fn(c); st.plan = c; st.saves++; } };
  const route = { group: "insurance", id: "health", rest: [], query: {} };
  const draw = async () => {
    const root = new FakeElement("main");
    render(root, { ui, fmt: { ...fmt, today: () => T }, plan: st.plan, store, route, module: { group: "insurance", id: "health" } });
    await new Promise((r) => setTimeout(r, 0));
    return root;
  };
  return { st, draw };
}
const buttons = (root) => root.all().filter((e) => e.tagName === "BUTTON");
const byText = (root, words) => buttons(root).find((b) => textOf(b) === words);
const h1Of = (root) => textOf(root.all().find((e) => e.tagName === "H1"));
const ledeOf = (root) => textOf(root.all().find((e) => e.classList?.contains("lede")));
const part = (root) => root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "figures");
const box = (root, name) => root.all().find((e) => e.getAttribute?.("name") === name);
const filled = (root) => buttons(root).filter((b) => !b.classList.contains("secondary") && !b.classList.contains("danger") && !b.classList.contains("chip") && !b.classList.contains("link"));

test("the headline in every state, from compute()'s own figures", () => {
  const none = compute(emptyPlan(), { today: T });
  assert.deepEqual(answerOf(none, money), ["Which health plan costs you least?", "Type the numbers from each plan's summary of benefits; we add up a quiet, a usual and a bad year."]);
  const one = compute(planWith({ tier: "self", expected: 5000, plans: [PPO] }), { today: T });
  const [h1, s1] = answerOf(one, money);
  assert.equal(h1, `Gold PPO: about ${money(one.plans[0].usual.total)} in a usual year`);
  assert.match(s1, /Add the other plans you can choose from/);
  const three = compute(planWith({ tier: "family", expected: 6000, plans: [PPO, HSA, HMO] }), { today: T });
  const order = [...three.plans].sort((a, b) => a.usual.total - b.usual.total);
  const [h3, s3] = answerOf(three, money);
  assert.equal(h3, `${order[0].name} costs you least`);
  assert.equal(order[0].id, three.best, "the headline names compute()'s best");
  assert.equal(s3, `About ${money(Math.round(order[1].usual.total) - Math.round(order[0].usual.total))} a year less than ${order[1].name} in a usual year, with ${money(6000)} of bills.`);
  const tie = compute(planWith({ tier: "self", expected: 5000, plans: [PPO, { ...PPO, id: "twin", name: "Gold PPO twin" }] }), { today: T });
  const [ht, st] = answerOf(tie, money);
  assert.equal(ht, "Gold PPO and Gold PPO twin cost about the same");
  assert.match(st, /^Both come to about \$[\d,]+ in a usual year/);
});

test("no plans yet: the question first, the add form open with the one filled button, the coverage part shut saying what it holds", async () => {
  const L = live(emptyPlan());
  const root = await L.draw();
  assert.equal(h1Of(root), "Which health plan costs you least?");
  assert.equal(part(root).open, false, "shut on the empty page");
  assert.equal(textOf(part(root).querySelector(".fold-title")), "The figures");
  assert.equal(textOf(part(root).querySelector(".fold-status")), "just you · $5,000");
  assert.equal(byText(root, "Save coverage and bills"), undefined, "the part has no Save of its own");
  assert.deepEqual(filled(root).map(textOf), ["Add plan"], "one filled button");
  assert.equal(byText(root, "+ Add another plan"), undefined, "the form stays open while the list is empty");
  assert.ok(root.all().indexOf(part(root)) > root.all().indexOf(byText(root, "Add plan")), "the add form comes before the part");
});

test("with plans: the answer first, the add form behind an outlined \"+ Add another plan\"", async () => {
  const L = live(planWith({ tier: "family", expected: 6000, plans: [PPO, HSA, HMO] }));
  let root = await L.draw();
  const d = compute(L.st.plan, { today: T });
  assert.deepEqual([h1Of(root), ledeOf(root)], answerOf(d, money));
  const more = byText(root, "+ Add another plan");
  assert.ok(more && more.classList.contains("secondary"), "outlined");
  assert.equal(byText(root, "Add plan"), undefined, "no form open");
  assert.equal(textOf(part(root).querySelector(".fold-status")), "family · $6,000");
  more.click();
  assert.ok(byText(root, "Add plan"), "the tap opens the form");
  root = await L.draw();
  assert.equal(L.st.saves, 0, "opening the form wrote nothing");
});

test("the coverage saves on its choice, the bills on leaving the box or on Return, once; a wrong amount saves nothing", async () => {
  const L = live(planWith({ tier: "self", plans: [PPO, HMO] }));
  let root = await L.draw();
  const sel = box(root, "tier");
  sel.value = "family"; sel.dispatch("change");
  assert.equal(L.st.saves, 1); assert.equal(L.st.plan.insurance.health.tier, "family");
  root = await L.draw();
  assert.match(textOf(part(root)), /Saved: you and your family, about \$5,000 of bills a year \(our guess\)\./);
  const bills = box(root, "expected");
  bills.value = "abc"; bills.dispatch("input"); bills.dispatch("change");
  assert.equal(L.st.saves, 1, "not an amount: held at the box, nothing saved");
  bills.value = "7,500"; bills.dispatch("input");
  bills.closest("form").dispatch("submit");
  bills.dispatch("change");
  assert.equal(L.st.saves, 2, "Return then leaving the box saves once");
  assert.equal(L.st.plan.insurance.health.expected, 7500);
  root = await L.draw();
  box(root, "expected").dispatch("change");
  assert.equal(L.st.saves, 2, "left as it was: nothing to save");
});

test("Remove still takes a plan off at once, with its Undo (p10-02)", async () => {
  const L = live(planWith({ tier: "self", plans: [PPO, HMO] }));
  let root = await L.draw();
  root.all().find((e) => e.tagName === "LI" && e.getAttribute("role") === "button" && textOf(e).startsWith("Gold PPO")).click();
  byText(root, "Remove Gold PPO").click();
  assert.deepEqual(L.st.plan.insurance.health.plans.map((x) => x.id), ["hmo"]);
  root = await L.draw();
  assert.match(textOf(root), /Gold PPO removed\./);
  byText(root, "Undo").click();
  assert.deepEqual(L.st.plan.insurance.health.plans.map((x) => x.id), ["ppo", "hmo"]);
});
