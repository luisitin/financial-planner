import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, directory, startSteps, stepsToShow, debtAccounts, NONE_WHY, FAQ, TRY_Q, tryAnswer } from "./compute.js";
import { GROUPS } from "../../../core/groups.js";
import MODULES from "../../registry.js";
import { familyPlan } from "../../../qa/fixtures/family-plan.mjs";
import { emptyPlan } from "../../../core/schema/migrate.js";

const TODAY = "2026-10-30";

test("an empty plan: none of the first steps done but the debts one (no debts to detail)", () => {
  const d = compute(emptyPlan());
  assert.equal(d.total, 7);
  assert.deepEqual(d.steps.filter((s) => s.done).map((s) => s.id), ["debts"]);
});

test("the family has every basic", () => {
  const d = compute(familyPlan(TODAY));
  assert.equal(d.done, d.total);
});

test("a debt without its rate or payment leaves that step open", () => {
  const p = familyPlan(TODAY);
  p.debts = p.debts.filter((x) => x.accountId !== "a-car");
  assert.equal(startSteps(p).find((s) => s.id === "debts").done, false);
});

test("a 0% loan with its rate and payment saved counts; a blank rate does not", () => {
  const p = familyPlan(TODAY);
  const car = p.debts.find((x) => x.accountId === "a-car");
  car.rate = 0;
  assert.equal(startSteps(p).find((s) => s.id === "debts").done, true);
  car.rate = null;
  assert.equal(startSteps(p).find((s) => s.id === "debts").done, false);
});

test("every step points at a page that exists", async () => {
  const keys = new Set(MODULES.map((m) => `${m.group}/${m.id}`));
  for (const s of startSteps(emptyPlan())) assert.ok(keys.has(s.go.join("/")), s.go.join("/"));
});

const manifests = [
  { group: "debt", id: "payoff", title: "Pay off debt", purpose: "Avalanche or snowball, and when each debt is gone.", status: "usable", order: 10 },
  { group: "debt", id: "consolidation", title: "Consolidation", purpose: "Roll cards into one cheaper loan.", status: "usable", order: 20 },
  { group: "career", id: "salary", title: "Salary", purpose: "What your job pays against the market.", status: "planned", placeholder: true, order: 10 },
  { group: "system", id: "secret", title: "Hidden page", purpose: "Turned off.", status: "usable", enabled: false },
];

test("directory: sections in sidebar order, pages in their order, ready counted, switched-off pages left out", () => {
  const d = directory(manifests, GROUPS);
  assert.deepEqual(d.sections.map((s) => s.id), ["debt", "career"]);
  assert.deepEqual(d.sections[0].pages.map((p) => p.id), ["payoff", "consolidation"]);
  assert.equal(d.sections[0].ready, 2); assert.equal(d.sections[1].ready, 0);
  assert.ok(d.sections[1].pages[0].planned);
});

test("directory with a query: matches only, best first", () => {
  const d = directory(manifests, GROUPS, "debt");
  assert.deepEqual(d.results.map((p) => p.id), ["payoff", "consolidation"], "the section's name matches both");
  assert.deepEqual(directory(manifests, GROUPS, "cards").results.map((p) => p.id), ["consolidation", "payoff"], "Pay off debts says \"pay off the card\" (core/search.js PLAIN, 2026-11-02)");
  assert.equal(directory(manifests, GROUPS, "zzz").results.length, 0);
  assert.equal(directory(manifests, GROUPS, "turned off").results.length, 0);
});

test("directory: one slip forgiven (vc-c1, j8-typo-search): the pages for the word meant, with what was typed and meant", async () => {
  const all = [];
  for (const r of MODULES) { const m = (await r.load()).default; if (m.status !== "planned" && !m.placeholder && !m.builderOnly) all.push(m); }
  const d = directory(all, GROUPS, "retirment");
  assert.ok(d.results.length > 0, "found pages");
  assert.equal(d.meant, "retirement"); assert.equal(d.typed, "retirment");
  assert.deepEqual(d.results, directory(all, GROUPS, "retirement").results, "the same ranking as the word meant");
  assert.ok(!("meant" in directory(all, GROUPS, "tax")) && !("typed" in directory(all, GROUPS, "tax")), "a word that finds pages has neither field");
  const z = directory(all, GROUPS, "zzz");
  assert.equal(z.results.length, 0); assert.ok(!("meant" in z), "three letters are never respelled");
});

test("questions are plain and answered", () => {
  assert.ok(FAQ.length >= 6);
  for (const f of FAQ) { assert.ok(f.q.length > 5 && f.a.length > 20); assert.ok(!/\b(PIA|RMD|MAGI|DTI|IRMAA)\b/.test(f.a), f.q); }
});

test("Can I see everything at once? Two plain sentences: a tap opens a row where it is; the two ticks are in Settings, and the plan stays the same", () => {
  const f = FAQ.find((x) => x.q === "Can I see everything at once?");
  assert.ok(f, "the question is there");
  assert.equal(f.a.split(/(?<=\.) (?=[A-Z])/).length, 2, f.a);
  assert.match(f.a, /^Yes: tap a row under an answer, like "How this is worked out", and it opens right where it is\./);
  assert.match(f.a, /System > Settings under How much to show/, "where the ticks are, by the names on the screen");
  assert.match(f.a, /most forms/, "as true as the card: two forms still draw their own fold (system/settings/show.js)");
  assert.match(f.a, /your plan stays the same\.$/);
  // the card names the same ticks
  assert.ok(FAQ.indexOf(f) === FAQ.findIndex((x) => x.q === "How are the numbers worked out?") + 1, "right after How are the numbers worked out?");
});

test("Can I try it without my numbers? One answer per case: the person's own plan on screen, or a pretend family", () => {
  const f = FAQ.find((x) => x.q === TRY_Q);
  assert.ok(f && f.demos, "the question is there, and the view draws the choices under it");
  assert.equal(TRY_Q, "Can I try it without my numbers?");
  assert.ok(!FAQ.some((x) => /sandbox=1/.test(x.a)), "no answer asks anyone to type into the address");
  const own = tryAnswer(null);
  assert.equal(f.a, own.a);
  assert.equal(own.a, "Yes. Pick a pretend family below and tap around; change anything you like. It is kept apart from your plan, so nothing you do there touches your numbers. To come back, scroll to the top and tap Leave; what you changed there is then forgotten. To try one change on your own numbers instead, the What-if scenarios pages copy your plan and change one thing.");
  assert.deepEqual(own.chips, [{ id: "family", label: "A family with children", current: false }, { id: "couple", label: "A couple near retirement", current: false }, { id: "starter", label: "Someone starting out", current: false }]);
  const inside = tryAnswer("couple");
  assert.equal(inside.a, "You are doing that now: this is a pretend couple, not your plan. Change anything you like; nothing here touches your numbers. Pick another below, or scroll to the top and tap Leave to go back to your plan. Changes here are forgotten when you leave.");
  for (const t of [own, inside]) { assert.doesNotMatch(t.a, /Leave at the top/, "the line with Leave scrolls away: the answer says to scroll up"); assert.match(t.a, /forgotten/, "leaving erases what was changed, and the answer says so"); }
  assert.deepEqual(inside.chips.map((c) => c.current), [false, true, false]);
  assert.match(tryAnswer("family").a, /this is a pretend family, not your plan/);
  assert.match(tryAnswer("starter").a, /this is a pretend person, not your plan/);
  assert.equal(tryAnswer("nobody").a, own.a, "a name that is not a family reads as the person's own plan");
});


test("stepsToShow: with no debts the debts step is neither ticked nor counted, and says so (p13-help-done-false)", () => {
  const d = stepsToShow(emptyPlan());
  const debts = d.steps.find((s) => s.id === "debts");
  assert.equal(debts.done, false); assert.equal(debts.none, true);
  assert.equal(debts.why, "No debts to fill in.");
  assert.equal(NONE_WHY.debts, debts.why);
  assert.equal(d.total, 6); assert.equal(d.done, 0); assert.equal(d.all, false);
  assert.equal(d.steps.length, 7, "the step stays in its place");
  // compute() and startSteps() keep their meaning (other code and stored digests read them)
  assert.equal(compute(emptyPlan()).done, 1); assert.equal(startSteps(emptyPlan()).find((s) => s.id === "debts").done, true);
});

test("stepsToShow: a plan with debts counts the debts step as before; the family has every basic", () => {
  const p = familyPlan(TODAY);
  assert.ok(debtAccounts(p).length > 0);
  const d = stepsToShow(p);
  assert.equal(d.total, 7); assert.equal(d.done, 7); assert.equal(d.all, true);
  p.debts = p.debts.filter((x) => x.accountId !== "a-car");
  const open = stepsToShow(p);
  assert.equal(open.steps.find((s) => s.id === "debts").none, undefined);
  assert.equal(open.done, 6); assert.equal(open.all, false);
});

test("debtAccounts: only debts with a balance", () => {
  assert.deepEqual(debtAccounts({ accounts: [{ id: "x", type: "credit", balance: 0 }, { id: "y", type: "loan", balance: -50 }, { id: "z", type: "checking", balance: 9 }] }).map((a) => a.id), ["y"]);
  assert.deepEqual(debtAccounts({}), []);
});

test("S11: Help has no save; drawing it, tapping a question and opening Every page, by topic write nothing to the plan", async () => {
  const lib = await import("../../../qa/first-view-lib.mjs");
  for (const who of ["family", "empty"]) {
    const d = await lib.draw("system/help", who);
    assert.equal(d.error, null, d.error);
    for (const b of d.root.all().filter((e) => e.tagName === "BUTTON" && e.classList.contains("hp-open"))) b.click();
    const topics = d.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "topics");
    topics.open = true; topics.dispatch("toggle");
    assert.ok(topics.all().some((e) => e.tagName === "A" && /^#\/system\//.test(e.getAttribute("href") ?? "")), `${who}: the topics are built when opened`);
    assert.equal(d.calls.update, 0, `${who}: nothing written`);
  }
});
