import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, presentValue, RISK } from "./compute.js";
import { compute as computeNext } from "../../overview/next-best-action/compute.js";
import { compute as computeRetirement } from "../../retirement/projection/compute.js";
import { familyPlan } from "../../../qa/fixtures/family-plan.mjs";
import { emptyPlan } from "../../../core/schema/migrate.js";

const TODAY = "2026-10-30";
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("presentValue: level pay at no growth and no discount is pay × years; discounting and growth by hand", () => {
  near(presentValue(1000, 10, 0, 0), 10000);
  near(presentValue(1000, 2, 0, 0.1), 1000 / 1.1 + 1000 / 1.21);
  near(presentValue(1000, 2, 0.05, 0.05), 2000);
  assert.equal(presentValue(1000, 0, 0.02, 0.05), 0);
});

test("no earners: not ready", () => {
  assert.equal(compute(emptyPlan(), { today: TODAY }).ready, false);
});

test("the family: each earner's pay to retirement, an average job at the bond return plus two points", () => {
  const p = familyPlan(TODAY);
  const d = compute(p, { today: TODAY });
  const ana = d.people.find((x) => x.name === "Ana"), bo = d.people.find((x) => x.name === "Bo");
  assert.equal(ana.years, 65 - 36); assert.equal(bo.years, 62 - 38);
  assert.equal(ana.risk, "average"); near(ana.rate, Number(p.assumptions.returnBonds ?? 0.04) + RISK.average.add, 1e-12);
  const infl = Number(p.assumptions.inflation ?? 0.03), g = (1 + Number(p.assumptions.salaryGrowth ?? 0.03)) / (1 + infl) - 1;
  near(ana.value, presentValue(ana.pay, 29, g, (1 + ana.rate) / (1 + infl) - 1));
  assert.equal(bo.pay, 62400 + 7200, "the photography business counts as Bo's pay");
  near(d.total, ana.value + bo.value);
  const s = computeNext(p, { today: TODAY }).spare;
  near(d.takeHome, 1 - (s.federalTax + s.payrollTax) / s.gross, 1e-9); near(d.totalAfterTax, d.total * d.takeHome);
  near(d.share, d.total / (d.total + d.financial));
});

test("a steadier job is worth more today; a volatile one less", () => {
  const steady = familyPlan(TODAY); steady.whatIfs = { humanCapital: { "p-ana": "steady" } };
  const volatile = familyPlan(TODAY); volatile.whatIfs = { humanCapital: { "p-ana": "volatile" } };
  const v = (p) => compute(p, { today: TODAY }).people.find((x) => x.name === "Ana").value;
  assert.ok(v(steady) > v(familyPlan(TODAY))); assert.ok(v(volatile) < v(familyPlan(TODAY)));
});

test("the path: pay still to come falls to nothing by the last retirement; savings follow the projection; they cross", () => {
  const p = familyPlan(TODAY);
  const d = compute(p, { today: TODAY });
  assert.equal(d.path[0].year, 2026); near(d.path[0].human, d.total); near(d.path[0].financial, d.financial);
  assert.equal(d.path[d.path.length - 1].human, 0);
  for (let i = 1; i < d.path.length; i++) assert.ok(d.path[i].human <= d.path[i - 1].human + 1e-6);
  const rows = computeRetirement(p, { today: TODAY }).rows;
  near(d.path[5].financial, rows.find((r) => r.year === 2030).totalReal);
  assert.ok(d.crossYear > 2026); const c = d.path.find((x) => x.year === d.crossYear); assert.ok(c.financial >= c.human);
});

test("life cover against each earner's after-tax pay; the raise worth having", () => {
  const p = familyPlan(TODAY);
  p.insurance = { ...(p.insurance ?? {}), policies: [{ id: "t1", kind: "term", personId: "p-ana", benefit: 800000 }] };
  const d = compute(p, { today: TODAY });
  const ana = d.people.find((x) => x.name === "Ana");
  assert.equal(ana.cover, 800000); near(ana.coverShare, 800000 / ana.afterTax);
  assert.equal(d.people.find((x) => x.name === "Bo").cover, 0);
  assert.ok(d.raiseGain > 0);
});

// hb1 (whole-app phone smoke, 2026-11-17): the "How steady is each job?" fold's status read "average, average" (the stored keys).
test("hb1: the steadiness status in plain words, one sentence per case", async () => {
  const { steadinessWords } = await import("./compute.js");
  const fs = await import("node:fs");
  const { fileURLToPath } = await import("node:url");
  const P = (name, risk) => ({ name, risk });
  assert.equal(steadinessWords([]), "");
  assert.equal(steadinessWords([P("Ana", "average")]), "average");
  assert.equal(steadinessWords([P("Ana", "average"), P("Bo", "average")]), "both average");
  assert.equal(steadinessWords([P("Ana", "steady"), P("Bo", "steady"), P("Cy", "steady")]), "all steady");
  assert.equal(steadinessWords([P("Ana", "steady"), P("Bo", "average")]), "Ana: steady, Bo: average");
  assert.equal(steadinessWords([P("Me", "volatile"), P("Bo", "average")]), "You: uneven, Bo: average");
  assert.equal(steadinessWords([P("Ana", "volatile"), P("Bo", "volatile")]), "both uneven");
  assert.equal(steadinessWords([P("Ana", "nonsense")]), "average", "an unknown choice reads as compute() counts it");
  // the family (Ana and Bo, nothing chosen yet): both average, as the page now says
  const d = compute(familyPlan(TODAY), { today: TODAY });
  assert.deepEqual(d.people.map((p) => p.risk), ["average", "average"]);
  assert.equal(steadinessWords(d.people), "both average");
  // a choice saved for Bo shows by name
  const p = familyPlan(TODAY); const bo = d.people.find((x) => x.name === "Bo");
  p.whatIfs = { ...(p.whatIfs ?? {}), humanCapital: { [bo.id]: "volatile" } };
  assert.equal(steadinessWords(compute(p, { today: TODAY }).people), "Ana: average, Bo: uneven");
  const view = fs.readFileSync(fileURLToPath(new URL("./view.js", import.meta.url)), "utf8");
  assert.ok(view.includes("says: steadinessStatus(d.people)"), "the view draws it (the line that fits beside the title, from the same words)");
  assert.ok(!view.includes('d.people.map((p) => p.risk).join(", ")'), "never the stored keys");
});

// hb1 fix M1: a couple whose second adult has no name read "You: average, You: steady"
test("hb1 fix: only one person is 'You'; a later unnamed adult is 'Person N'; a partner is 'Your spouse'", async () => {
  const { steadinessWords } = await import("./compute.js");
  const P = (name, risk) => ({ name, risk });
  assert.equal(steadinessWords([{ risk: "average" }, { risk: "steady" }]), "You: average, Person 2: steady");
  assert.equal(steadinessWords([P("Me", "steady"), P("", "average")]), "You: steady, Person 2: average");
  assert.equal(steadinessWords([P("Me", "steady"), P("Me", "average"), P("  ", "volatile")]), "You: steady, Person 2: average, Person 3: uneven");
  assert.equal(steadinessWords([P("Ana", "steady"), P("Me", "average")]), "Ana: steady, You: average", "the unnamed one is you wherever it stands");
  assert.equal(steadinessWords([P("Me", "steady"), P("My spouse", "volatile")]), "You: steady, Your spouse: uneven", "as the page's sentences say it");
  assert.equal(steadinessWords([P("Ana", "steady"), P("Bo", "average")]), "Ana: steady, Bo: average", "typed names as before");
  // never two "You"
  for (const names of [["", ""], ["Me", "Me"], [undefined, null], ["you", "Me", ""]]) {
    const line = steadinessWords(names.map((n, i) => P(n, i ? "steady" : "average")));
    assert.equal((line.match(/\bYou\b/g) ?? []).length, 1, line);
  }
});

// hb1 fix F3: the shut row's status said "uneven" while the choice inside read "Volatile (commission, a start-up, ...)"
test("hb1 fix: the status, the choices and the page's sentences use the same word for each kind of job", async () => {
  const { RISK, STEADY_WORDS, steadinessWords } = await import("./compute.js");
  const fs = await import("node:fs");
  const { fileURLToPath } = await import("node:url");
  assert.deepEqual(Object.keys(STEADY_WORDS), Object.keys(RISK));
  for (const [k, r] of Object.entries(RISK)) {
    const w = STEADY_WORDS[k];
    assert.ok(r.label.startsWith(w.charAt(0).toUpperCase() + w.slice(1)), `${k}: "${r.label}" starts with the status word "${w}"`);
    assert.equal(steadinessWords([{ name: "Ana", risk: k }]), w);
  }
  assert.equal(RISK.volatile.label, "Uneven (commission, a start-up, your own business)");
  const view = fs.readFileSync(fileURLToPath(new URL("./view.js", import.meta.url)), "utf8");
  assert.ok(view.includes('"a job with uneven pay"'), "each earner's line: a job with uneven pay");   // uy-y6: the row's words, plainer
  assert.ok(view.includes('"Uneven pay behaves like a stock:'), "What it means: uneven pay");
  // "volatile" is left only as the stored key the code reads, never in words on screen
  assert.ok(!/volatile/i.test(view.replace('p.risk !== "volatile"', "")), "no other word for it on screen");
  // the choice saved is still the stored key, and still counts as before
  const p = familyPlan(TODAY); const d0 = compute(p, { today: TODAY }); const bo = d0.people.find((x) => x.name === "Bo");
  p.whatIfs = { humanCapital: { [bo.id]: "volatile" } };
  const d1 = compute(p, { today: TODAY });
  assert.equal(d1.people.find((x) => x.id === bo.id).risk, "volatile");
  assert.ok(d1.people.find((x) => x.id === bo.id).value < bo.value);
});

// ---------------------------------------------------------------- the usability review of 2026-11-26 (track a2, item 7)
async function livePage(plan0, today = TODAY) {
  const { FakeElement, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const ui = await import("../../../core/ui/dom.js");
  const fmt = await import("../../../core/format.js");
  const { migrate } = await import("../../../core/schema/migrate.js");
  const view = await import("./view.js");
  view._reset();
  let cur = migrate(structuredClone(plan0));
  const page = { saves: 0, root: null };
  const store = { get: () => cur, update: (fn) => { const d = structuredClone(cur); fn(d); cur = d; page.saves++; } };
  page.draw = () => { page.root = new FakeElement("main"); view.render(page.root, { ui, fmt: { ...fmt, today: () => today }, plan: cur, route: { group: "career", id: "human-capital", rest: [], query: {} }, module: { group: "career", id: "human-capital" }, store }); return page; };
  page.plan = () => cur;
  page.part = (id) => page.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === id);
  page.text = (el = page.root) => textOf(el).replace(/\s+/g, " ").trim();
  page.open = () => Object.fromEntries(page.root.all().filter((e) => e.tagName === "DETAILS").map((e) => [e.dataset.part ?? "by hand", e.hasAttribute("open")]));
  return page.draw();
}
const pick = (page, name, value) => { const box = page.root.querySelector(`[name="${name}"]`); box.value = value; box.dispatch("change"); return box; };
const save = (page, name) => page.root.querySelector(`[name="${name}"]`).closest("form").dispatch("submit");

test("ua a2: a typed name is said as typed; a partner is still 'Your spouse'; the unnamed one is still 'You'", async () => {
  const { steadinessWords } = await import("./compute.js");
  const P = (name, risk) => ({ name, risk });
  assert.equal(steadinessWords([P("ana", "steady"), P("bo", "average")]), "ana: steady, bo: average", "it read 'Ana: steady, Bo: average' while the list above said 'ana, 36'");
  assert.equal(steadinessWords([P("de la Cruz", "steady"), P("Bo", "average")]), "de la Cruz: steady, Bo: average");
  assert.equal(steadinessWords([P("  Ana ", "steady"), P("Bo", "average")]), "Ana: steady, Bo: average", "without the spaces around it");
  assert.equal(steadinessWords([P("Me", "steady"), P("My spouse", "volatile")]), "You: steady, Your spouse: uneven");
  assert.equal(steadinessWords([P("me", "steady"), P("my partner", "volatile")]).startsWith("You: steady, "), true);
});

test("ua a2: the line beside the shut row is never over 20 characters: the words when they fit, else how many of each", async () => {
  const { steadinessWords, steadinessStatus, STEADY_WORDS } = await import("./compute.js");
  const P = (name, risk) => ({ name, risk });
  assert.equal(steadinessStatus([]), "");
  assert.equal(steadinessStatus([P("Ana", "average")]), "average");
  assert.equal(steadinessStatus([P("Ana", "average"), P("Bo", "average")]), "both average");
  assert.equal(steadinessStatus([P("Ana", "steady"), P("Bo", "steady"), P("Cy", "steady")]), "all steady");
  // "Ana: steady, Bo: average" is 24 characters: it pushed the title onto two lines of a 320 px phone. The ones that are not
  // average, by name, say whose job is which (a2-P9: "1 average, 1 uneven" did not)
  assert.equal(steadinessStatus([P("Ana", "steady"), P("Bo", "average")]), "Ana: steady");
  assert.equal(steadinessStatus([P("Ana", "average"), P("Bo", "volatile")]), "Bo: uneven");
  assert.equal(steadinessStatus([P("Ana", "average"), P("", "volatile")]), "Person 2: uneven", "an unnamed second adult");
  assert.equal(steadinessStatus([P("Ana", "average"), P("Bo", "average"), P("Cy", "steady")]), "Cy: steady");
  // two that are not average and too long by name: how many of each
  assert.equal(steadinessStatus([P("Ana", "volatile"), P("Bo", "steady")]), "1 steady, 1 uneven", "in the order of the choices, not of the people");
  assert.equal(steadinessStatus([P("Ana", "volatile"), P("Bo", "steady"), P("Cy", "volatile")]), "1 steady, 2 uneven");
  assert.equal(steadinessStatus([P("Ana", "volatile"), P("Bo", "steady"), P("Cy", "average")]), "they differ", "three kinds do not fit");
  const kinds = Object.keys(STEADY_WORDS);
  for (const a of kinds) for (const b of kinds) for (const c of [null, ...kinds]) for (const names of [["Ana", "Bo", "Cy"], ["Me", "My spouse", ""], ["Alexandria-Margarethe", "Bartholomew", "Constantine"]]) {
    const people = [P(names[0], a), P(names[1], b), ...(c ? [P(names[2], c)] : [])];
    const line = steadinessStatus(people);
    assert.ok(line.length > 0 && line.length <= 20, `"${line}" for ${a}, ${b}, ${c}`);
    if (steadinessWords(people).length <= 20) assert.equal(line, steadinessWords(people));
  }
});

test("S11: after a save only the saved part changes: 'How steady is each job?' stays open with the new answer in its green line; nothing else moves", async () => {
  const page = await livePage(familyPlan(TODAY));
  // one quiet row, drawn by the helper: shut, its line beside the title, and no fold written by hand on the page
  // (un-n5: "How this is worked out", the discount rate and its reason, shares one parts card with it)
  assert.deepEqual(page.open(), { ideas: false, steady: false, how: false });   // uy-y6: the two ideas under "2 more ideas"
  const row = page.part("steady");
  assert.equal(row.className, "fold"); assert.ok(page.root.all().some((e) => e.dataset?.parts !== undefined && e.all().includes(row))); assert.equal(row.dataset.kind, "own");
  assert.equal(page.text(row.querySelector("summary")), "How steady is each job? both average ›");
  // R24's pin: the part holds picks from a list and its Save, no figure to type
  const boxes = row.all().filter((e) => ["INPUT", "SELECT", "TEXTAREA"].includes(e.tagName));
  assert.deepEqual(boxes.map((e) => e.tagName), ["SELECT", "SELECT"]);
  assert.ok(!page.text().includes("Saved."), "nothing saved yet, nothing said");
  const before = compute(page.plan(), { today: TODAY });
  const bo = before.people.find((x) => x.name === "Bo");
  // Bo's job is uneven: saved under plan.whatIfs.humanCapital as before, by one update
  pick(page, bo.id, "volatile"); save(page, bo.id);
  assert.equal(page.saves, 1);
  assert.equal(page.plan().whatIfs.humanCapital[bo.id], "volatile");
  page.draw();
  const after = compute(page.plan(), { today: TODAY });
  assert.ok(after.total < before.total, "uneven pay is worth less today");
  const fmt = await import("../../../core/format.js");
  assert.deepEqual(page.open(), { ideas: false, steady: true, how: false }, "the saved part stays open (R17)");   // uy-y6: ideas part   // (un-n5: the how part beside it)
  assert.equal(page.text(page.part("steady").querySelector(".notice.ok")), `Saved. Your future pay is now worth ${fmt.money(Math.round(after.total), "USD")} in today's dollars.`, "the green line names the new answer (R7)");
  assert.equal(page.text(page.part("steady").querySelector("summary")), "How steady is each job? Bo: uneven ›");
  assert.ok(page.text().includes(`${fmt.money(Math.round(after.total), "USD")}`), "and the tile above says the same figure");
  // the next draw without a save: shut again, the line gone
  page.draw();
  assert.deepEqual(page.open(), { ideas: false, steady: false, how: false });   // uy-y6: the two ideas under "2 more ideas"   // (un-n5: the how part beside it)
  assert.ok(!page.text().includes("Saved."));
  // a Save that changes nothing says only "Saved."
  save(page, bo.id); page.draw();
  assert.equal(page.text(page.part("steady").querySelector(".notice.ok")), "Saved.");
  assert.deepEqual(page.open(), { ideas: false, steady: true, how: false });   // uy-y6: ideas part; (un-n5: the how part beside it)
  // a plan with nothing to value: the hero, no part, and a line left over from another draw is not shown
  const empty = await livePage(emptyPlan());
  assert.deepEqual(empty.open(), {});
  assert.ok(empty.text().includes("What your future pay is worth"));
});

test("a2-P9: an unnamed second earner's pick is labelled \"Person 2\", and the row says whose job is not average", async () => {
  const plan = familyPlan(TODAY);
  const bo = plan.household.people.find((p) => p.name === "Bo");
  bo.name = "";
  plan.whatIfs = { ...(plan.whatIfs ?? {}), humanCapital: { [bo.id]: "volatile" } };
  const page = await livePage(plan);
  const labels = page.part("steady").all().filter((e) => (e.className ?? "").split(" ").includes("field-label")).map((e) => page.text(e));
  assert.deepEqual(labels, ["Ana", "Person 2"]);
  assert.equal(page.text(page.part("steady").querySelector("summary")), "How steady is each job? Person 2: uneven ›");
});
