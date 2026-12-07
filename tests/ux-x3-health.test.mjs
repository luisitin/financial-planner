// tests/ux-x3-health.test.mjs -- usability fixes p10-10 and p10-09 (2026-11-26 review) on Health plan compare: the add
// form starts small (plan name, premium, deductible, out-of-pocket maximum and the HSA tick open; the share after the
// deductible and the employer's HSA money under a shut "More details (optional)"), Save writes the same with that line
// open or shut (R22), a saved plan with its own share opens the line, the Deductible help no longer points at "The
// figures", and both "More on this" rows say their page's menu name (S17).
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadApp, draw, count, firstCard, wayOn, oneAction, HOUSEHOLDS } from "../qa/first-view-lib.mjs";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { render } from "../modules/insurance/health/view.js";

const KEY = "insurance/health", T = "2026-10-30";
await loadApp();

test("every household's first view: 4 boxes outside shut sections, one filled button 'Add plan', first card at most 40 words, no 'under The figures'", async () => {
  for (const who of HOUSEHOLDS) {
    const r = await draw(KEY, who);
    assert.equal(r.error, null, who);
    const c = count(r.root);
    const form = r.root.all().find((e) => e.tagName === "FORM" && e.classList.contains("form"));
    assert.ok(form, `${who}: no household has a health plan, so the add form is open`);
    {
      assert.equal(c.boxes, 4, `${who}: four boxes to type in`);
      const more = form.all().find((e) => e.tagName === "DETAILS" && e.classList.contains("form-more"));
      assert.ok(more && !more.hasAttribute("open"), `${who}: the optional line is shut`);
      assert.deepEqual(more.all().filter((e) => e.getAttribute?.("name")).map((e) => e.getAttribute("name")), ["coinsurance", "employerHsa"], `${who}: what waits behind it`);
    }
    assert.equal(c.filled, 1, `${who}: one filled button`);
    assert.ok(r.root.all().some((e) => e.tagName === "BUTTON" && textOf(e) === "Add plan"), `${who}: Add plan`);
    assert.deepEqual(oneAction(c, r.root), [], `${who}: S18`);
    const fc = firstCard(r.root);
    assert.ok(fc && fc.words <= 40, `${who}: first card ${fc?.words} words`);
    assert.doesNotMatch(textOf(r.root), /under The figures/, who);
    assert.deepEqual(wayOn(r.root, { key: KEY }), [], `${who}: S17`);
  }
});

function live(plan0) {
  const st = { plan: migrate(structuredClone(plan0)), saves: 0 };
  const store = { get: () => st.plan, update: (fn) => { const c = structuredClone(st.plan); fn(c); st.plan = c; st.saves++; } };
  const drawIt = async () => {
    const root = new FakeElement("main");
    render(root, { ui, fmt: { ...fmt, today: () => T }, plan: st.plan, store, route: { group: "insurance", id: "health", rest: [], query: {} }, module: { group: "insurance", id: "health" } });
    await new Promise((r) => setTimeout(r, 0));
    return root;
  };
  return { st, draw: drawIt };
}
const box = (root, name) => root.all().find((e) => e.getAttribute?.("name") === name);
const moreOf = (root) => root.all().find((e) => e.tagName === "DETAILS" && e.classList.contains("form-more"));
// the deductible box's input listener re-sends input to the maximum with dispatchEvent, which the stand-in lacks: its value is set plainly
const type = (root, name, v) => { const b = box(root, name); b.value = v; if (name !== "deductible") b.dispatch("input"); };

async function addPlan({ open, hsa = false, employer = null }) {
  const L = live(emptyPlan());
  const root = await L.draw();
  const more = moreOf(root);
  assert.equal(more.hasAttribute("open"), false, "a new plan's line starts shut: the 20% default does not hold it open");
  if (open) { more.open = true; more.dispatch("toggle"); }
  type(root, "name", "Bronze HSA plan"); type(root, "premium", "390"); type(root, "deductible", "3,400"); type(root, "oopMax", "8,000");
  if (hsa) { const t = box(root, "hsa"); t.checked = true; t.dispatch("change"); }
  if (employer !== null) type(root, "employerHsa", employer);
  const f = box(root, "name").closest("form"); f.reset = () => {};   // the stand-in form has no reset (resetAfter)
  f.dispatch("submit");
  assert.equal(L.st.saves, 1, "saved");
  const { id, ...saved } = L.st.plan.insurance.health.plans[0];
  return saved;
}

test("R22: adding a plan with the line shut saves the same as with it open (the 20% share and no employer money)", async () => {
  const shut = await addPlan({ open: false }), opened = await addPlan({ open: true });
  assert.deepEqual(shut, opened);
  assert.deepEqual(shut, { name: "Bronze HSA plan", premium: 390, deductible: 3400, coinsurance: 0.2, oopMax: 8000, hsa: false, employerHsa: 0 });
  const shutHsa = await addPlan({ open: false, hsa: true, employer: "1,000" }), openHsa = await addPlan({ open: true, hsa: true, employer: "1,000" });
  assert.deepEqual(shutHsa, openHsa);
  assert.equal(shutHsa.employerHsa, 1000); assert.equal(shutHsa.coinsurance, 0.2); assert.equal(shutHsa.hsa, true);
});

test("the maximum below the deductible is still held with the line shut", async () => {
  const L = live(emptyPlan());
  const root = await L.draw();
  type(root, "name", "Odd plan"); type(root, "premium", "100"); type(root, "deductible", "9,000"); type(root, "oopMax", "1,000");
  box(root, "oopMax").dispatch("blur");
  assert.match(box(root, "oopMax").validity ?? "", /cannot be lower than the deductible/);
  box(root, "name").closest("form").dispatch("submit");
  assert.equal(L.st.saves, 0, "nothing saved");
});

test("changing a saved plan with its own share opens the line; one with the default share keeps it shut until tapped", async () => {
  const p = familyPlan(T);
  p.insurance.health = { tier: "self", plans: [{ id: "ppo", name: "Gold PPO", premium: 640, deductible: 1000, oopMax: 6000, coinsurance: 0.3, hsa: false, employerHsa: 0 }] };
  const L = live(p);
  const root = await L.draw();
  root.all().find((e) => e.tagName === "LI" && e.getAttribute("role") === "button").click();
  assert.equal(moreOf(root).hasAttribute("open"), true, "a box there holds 30%");
  assert.equal(box(root, "coinsurance").value, "30");
  assert.equal(L.st.saves, 0, "opening the form wrote nothing");
});

test("the Deductible help and the two 'More on this' rows", async () => {
  const L = live(emptyPlan());
  const root = await L.draw();
  assert.match(textOf(root), /the family deductible if the plan covers your family; type 0 if there is none/);
  const rows = root.all().filter((e) => e.tagName === "A" && e.closest?.("[data-links]"));
  assert.deepEqual(rows.map((a) => [textOf(a.querySelector(".t")), textOf(a.querySelector(".d"))]),
    [["What does a health savings account save?", "HSA and FSA"], ["What insurance do you have?", "Policies"]]);
});
