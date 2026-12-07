// tests/uz-z1-first-ten.test.mjs -- the owner's usability review, batch uz, track z1 (2026-11-26): the first ten minutes.
// The first answer says the verdict (the Dashboard's own sentence) and the first move (standing().moves[0]); Retirement with
// nothing saved says what starting would do (Will the money last?'s own words); What you own names a car or a home that is
// most of it; Set up my plan on a plan that already holds data says so; one time promise; "our guess" inside a money box;
// the pay and card words. Every household is invented (qa/); the pages are drawn with the real UI kit on qa/fixtures/fake-dom.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { estimate, mergeEstimators } from "../core/estimate/index.js";
import registry from "../modules/registry.js";
import * as S from "../modules/overview/setup/compute.js";
import { render, doneHead, DONE_ROUGH } from "../modules/overview/setup/view.js";
import { calmHeadline } from "../modules/overview/dashboard/compute.js";
import { pathSummary } from "../modules/overview/guide/compute.js";
import { compute as computeProjection, startSaving, startWords } from "../modules/retirement/projection/compute.js";
import { estimators, TABLES } from "../modules/overview/guesses/compute.js";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import * as personas from "../qa/fixtures/setup-personas.mjs";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";

const ALL = new Map();
for (const r of registry) { const m = (await r.load()).default; ALL.set(`${m.group}/${m.id}`, m); }
const OFF = [...ALL.entries()].filter(([, m]) => m.status === "planned").map(([k]) => k);
const D = "2026-11-16";
const VIEW = fs.readFileSync(new URL("../modules/overview/setup/view.js", import.meta.url), "utf8");
const START = fs.readFileSync(new URL("../modules/overview/start/view.js", import.meta.url), "utf8");
const REG = mergeEstimators([{ from: "overview/guesses", estimators, tables: TABLES }, { from: "overview/setup", estimators: S.estimators }]);
const words = (t) => String(t ?? "").split(/\s+/).filter(Boolean).length;
globalThis.requestAnimationFrame ??= (fn) => setTimeout(fn, 0);

/** The households of setup module.test.mjs's hbPlans(): every qa/fixtures *-plan.mjs, the 14 archetypes, the four personas. */
async function households() {
  const out = [];
  const dir = fileURLToPath(new URL("../qa/fixtures/", import.meta.url));
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name, plan: fn(D) });
  }
  for (const a of ARCHETYPES) out.push({ name: a.id, plan: a.build() });
  for (const n of ["sam", "jordan", "patLee", "ruth"]) out.push({ name: n, plan: personas.finishSetup(n, personas[n](D), D) });
  return out.map((x) => ({ ...x, plan: migrate(structuredClone(x.plan)) }));
}

/** draw(plan, screen) -> the setup page drawn on `screen`, after the saves its first draw makes (as the shell redraws). */
function draw(plan0, screen, { guess = false } = {}) {
  let p = migrate(structuredClone(plan0)), root = null, moved = null;
  const ctx = () => ({ ui, fmt: { ...fmt, today: () => D }, plan: p, route: { group: "overview", id: "setup", rest: [screen], query: {} }, modules: ALL,
    isReady: (m) => m.status !== "planned", features: { enabled: () => true }, computeOf: () => null, go() {}, replace(h) { moved = h; }, view: { build: false },
    guess: guess ? (key, opts = {}) => estimate(p, key, { estimators: REG.estimators, tables: REG.tables, today: D, ...opts }) : undefined,
    store: { get: () => p, update(fn) { const d = structuredClone(p); fn(d); p = d; changed = true; }, backend: () => "local", sandbox: () => true } });
  let changed = true;
  for (let i = 0; i < 4 && changed; i++) { changed = false; root = new FakeElement("main"); render(root, ctx()); }
  const redraw = () => { root = new FakeElement("main"); render(root, ctx()); return root; };
  return { root, moved, plan: () => p, redraw };
}
const filledOf = (root) => [...root.querySelectorAll("a").filter((a) => /\bbtn\b/.test(a.className) && !/secondary/.test(a.className)),
  ...root.querySelectorAll("button").filter((b) => !/secondary|chip/.test(b.className) && b.getAttribute("role") !== "radio" && !b.closest?.(".su-seg"))];
const underWayOf = (plan) => { const ps = pathSummary(plan, { off: OFF, today: D }); return !!ps && ps.started && !ps.complete && !!ps.next; };
const KEPT = ["A few more answers will fill this in. Each row says what it needs.", "Your month works. Add your savings to see your emergency fund.", "Add your savings to see your emergency fund."];

test("doneHead: the verdict is the heading when short, the line when long; the first move is standing().moves[0]", () => {
  const mv = [{ title: "Spend less than you bring in", href: "#/cashflow/expenses" }];
  let h = doneHead({ headline: "More goes out than comes in each month.", moves: mv }, { underWay: true, who: ", Ana", known: 3 });
  assert.deepEqual(h, { head: "More goes out than comes in each month.", line: null, move: { title: mv[0].title, href: mv[0].href, words: "First move: Spend less than you bring in" } });
  // 13 words: the heading stays, the verdict is the line
  h = doneHead({ headline: "Life insurance for the people who count on you comes first.", moves: [{ title: "Get life insurance on Marcus", href: "#/insurance/life-needs" }] }, { underWay: true, who: ", Marcus", known: 4 });
  assert.equal(h.head, "Here is where you stand, Marcus.");
  assert.equal(h.line, "The people who count on you would be short if an earner died.");
  assert.equal(h.move.words, "First move: Get life insurance on Marcus");
  // fewer than two rows known: the heading as it was, the verdict under it
  h = doneHead({ headline: "You have costly debt to pay off.", moves: [] }, { underWay: true, who: ", Bo", known: 1 });
  assert.deepEqual(h, { head: "You're set up, Bo. A few more answers fill this in.", line: "You have costly debt to pay off.", move: null });
  // no move: "Rough is fine" under a short verdict; the filler is no verdict
  assert.deepEqual(doneHead({ headline: "You're in good shape.", moves: [] }, { known: 4 }), { head: "You're in good shape.", line: DONE_ROUGH, move: null });
  assert.deepEqual(doneHead({ headline: "A few more answers will fill this in.", moves: [] }, { known: 2, who: ", Sam" }), { head: "Here is where you stand, Sam.", line: DONE_ROUGH, move: null });
  // spending skipped: its long sentence stays the line
  const skip = "Your real spending decides whether your month works, so it's the best figure to type next.";
  assert.deepEqual(doneHead({ headline: skip, moves: [] }, { known: 3, who: ", Sam" }), { head: "Here is where you stand, Sam.", line: skip, move: null });
  // the three lines that are not verdicts stay as they were
  assert.equal(doneHead({ headline: "x", moves: [] }, { any: false, spendTyped: true }).line, KEPT[0]);
  assert.equal(doneHead({ headline: "x", moves: [] }, { any: false }).head, "You're set up. The numbers come next.");
  assert.equal(doneHead({ headline: "Your month works. Building your emergency fund is next.", spare: 100, moves: [] }, { cushionOpen: true, known: 2 }).line, KEPT[1]);
  assert.equal(doneHead({ headline: "An emergency fund is the thing to build first.", spare: -5, moves: [] }, { cushionOpen: true, known: 2 }).line, KEPT[2]);
  // the source keeps the pinned headings, inside doneHead
  assert.ok(VIEW.includes("`Here is where you stand${who}.`") && VIEW.includes("`You're set up${who}. A few more answers fill this in.`"));
});

test("the first answer over every household: the Dashboard's sentence word for word, the first move, 40 words or fewer, one filled button", async () => {
  const hs = await households();
  let drawn = 0, verdicts = 0, movesShown = 0;
  for (const { name, plan } of hs) {
    const d = draw(plan, "done");
    if (d.moved) continue;   // the questions stopped part way: done opens the question reached instead
    drawn++;
    const p = d.plan(), st = S.standing(p, { today: D }), root = d.root;
    const h1 = textOf(root.querySelector("h1")), line = root.querySelectorAll("p").filter((x) => x.closest?.(".su-done-head")).map(textOf)[0] ?? null;
    const link = root.querySelectorAll("a").find((a) => /su-move/.test(a.className));
    const verdict = calmHeadline(st.headline, { underWay: underWayOf(p) });
    const stand = /^(Here is where you stand|You're set up)/.test(h1);
    if (!stand) { assert.equal(h1, verdict, `${name}: a heading that is not "where you stand" is the verdict`); verdicts++; }
    if (line && !KEPT.includes(line) && line !== DONE_ROUGH) { assert.equal(line, verdict, `${name}: the line is the verdict`); verdicts++; }
    if (st.headline && st.headline !== "A few more answers will fill this in." && !KEPT.includes(line) && !/numbers come next/.test(h1)) assert.ok(h1 === verdict || line === verdict, `${name}: the verdict is said (${verdict})`);
    if (st.moves?.[0]) { assert.ok(link, `${name}: the first move is drawn`); assert.equal(textOf(link).replace(/ /g, " "), `First move: ${st.moves[0].title} ›`); assert.equal(link.getAttribute("href"), st.moves[0].href); movesShown++; }
    else assert.ok(!link, `${name}: no move, no link`);
    assert.ok(words(line) + words(link ? textOf(link) : "") <= 40, `${name}: ${words(line)} words under the heading`);
    assert.equal(filledOf(root).length, 1, `${name}: one filled button`);
  }
  assert.ok(drawn >= 30 && verdicts >= 20 && movesShown >= 20, `${drawn} drawn, ${verdicts} verdicts, ${movesShown} moves`);
});

test("the model screens", () => {
  const one = (plan) => { const d = draw(plan, "done"), r = d.root; const link = r.querySelectorAll("a").find((a) => /su-move/.test(a.className));
    return { h1: textOf(r.querySelector("h1")), line: r.querySelectorAll("p").filter((x) => x.closest?.(".su-done-head")).map(textOf)[0] ?? null, move: link ? textOf(link).replace(/ /g, " ") : null, text: textOf(r) }; };
  for (const plan of [renterDebtPlan(), familyPlan(D)]) {
    const s = one(plan);
    assert.equal(s.h1, "Your month works. Your emergency fund is thin.");
    assert.equal(s.move, "First move: Keep one month of bills in cash ›");
  }
  const A = Object.fromEntries(ARCHETYPES.map((a) => [a.id.slice(0, 2), a]));
  let s = one(A["05"].build());
  assert.match(s.h1, /^Here is where you stand, /);
  assert.equal(s.line, "The people who count on you would be short if an earner died.");
  assert.equal(s.move, "First move: Get life insurance on Marcus ›");
  s = one(A["08"].build());
  assert.equal(s.h1, "You have costly debt to pay off.");
  assert.equal(s.move, "First move: Pay off the cards from your savings ›");
  s = one(A["13"].build());
  assert.equal(s.h1, "More goes out than comes in each month.");
  assert.equal(s.move, "First move: Spend less than you bring in ›");
  s = one(retiredCouplePlan(D));
  assert.equal(s.h1, "You're in good shape.");
  assert.equal(s.line, DONE_ROUGH);
  assert.equal(s.move, null);
  // the filled Next is the path's, and "Change an answer" stays
  s = one(renterDebtPlan());
  assert.match(s.text, /Next: Your month ›/);
  assert.match(s.text, /Change an answer/);
});

test("Retirement with nothing saved: Will the money last?'s own sentence, a grey dot, still open for the heading", () => {
  const inputsLine = (plan) => {
    const d = computeProjection(plan, { today: D }), I = d.inputs;
    const first = d.retireBy && !d.retireBy.nobody ? d.people.find((p) => p.id === d.retireBy.id) ?? d.people[0] : d.people[0];
    const years = first.birthYear + (first.retireAge ?? 65) - I.startYear;
    return startWords({ age: I.startYear - first.birthYear, stopAge: first.retireAge ?? 65, monthly: 100,
      value: startSaving({ monthly: 100, years, stocks: I.returns?.stocks, bonds: I.returns?.bonds, inflation: I.rates?.inflation, share: I.rates?.stocksNow }) });
  };
  const riley = migrate(renterDebtPlan());
  assert.equal(S.retireStartLine(riley, { today: D }), inputsLine(riley));
  assert.equal(S.retireStartLine(riley, { today: D }), "At 24 that is common. $100 a month from now would be about $94,600 at 65 in today's dollars.");
  for (const n of ["sam", "jordan"]) { const p = migrate(personas.finishSetup(n, personas[n](D), D)); assert.equal(S.retireStartLine(p, { today: D }), inputsLine(p), n); }
  assert.match(S.retireStartLine(migrate(personas.finishSetup("jordan", personas.jordan(D), D)), { today: D }), /about \$41,400 at/);
  assert.equal(S.retireStartLine(migrate(familyPlan(D)), { today: D }), null);
  assert.equal(S.retireStartLine(migrate(retiredCouplePlan(D)), { today: D }), null);
  // drawn: the row, a grey filled dot (not hollow), and the heading as it was (the row counts as open)
  const r = draw(renterDebtPlan(), "done").root;
  const row = r.querySelectorAll("li").find((li) => /^Retirement/.test(textOf(li)));
  assert.match(textOf(row), /Nothing saved for retirement yet\. At 24 that is common\. \$100 a month from now would be about \$94,600 at 65 in today's dollars\. ?Add savings ›$/);
  assert.equal(row.querySelector("span").className, "su-dot calm");
  assert.ok(VIEW.includes('"Add them ›", setupHref("have"))'), "with no sentence, the row as it was");
  assert.ok(VIEW.includes("const known = figs.filter((f) => !f.open && !f.stillOpen).length;"));
});

test("ownMostly, welcomeKind, restMinutes", () => {
  const p = emptyPlan();
  p.accounts.push({ id: "c", type: "checking", balance: 2300 }, { id: "car", type: "vehicle", balance: 6000 });
  assert.deepEqual(S.ownMostly(p, 8300), { words: "your car", amount: 6000 });
  assert.equal(S.ownMostly(p, 12000), null, "half or less: nothing said");
  p.accounts.push({ id: "h", type: "property", balance: 300000 });
  assert.deepEqual(S.ownMostly(p, 308300), { words: "your home", amount: 300000 });
  assert.equal(S.ownMostly(emptyPlan(), 0), null);
  assert.equal(S.welcomeKind(migrate(familyPlan(D))), "has-data");
  assert.equal(S.welcomeKind(emptyPlan()), "new");
  assert.equal(S.welcomeKind(migrate(renterDebtPlan())), "finished");
  const r = emptyPlan(); r.guide = { setup: { startedAt: D, at: "money" } };
  assert.equal(S.welcomeKind(r), "resume");
  const pp = emptyPlan(); pp.household.people = [{ id: "a", name: "Ana", role: "self" }];
  assert.equal(S.welcomeKind(pp), "new", "people alone are not data");
  assert.deepEqual([0, 1, 2, 3, 4, 6, 8, 11].map(S.restMinutes), [5, 5, 5, 5, 5, 10, 15, 20]);
  assert.ok(VIEW.includes("const minutes = restMinutes(ps.total);"));
});

test("What you own names a car that is most of it; the dot and figure stay", () => {
  const p = emptyPlan();
  p.household.people = [{ id: "setup-self", name: "Ana", role: "self", birthDate: "2002-03-15" }];
  p.accounts.push({ id: "setup-have-checking", name: "Checking", type: "checking", balance: 2300 }, { id: "setup-have-car", name: "Car", type: "vehicle", balance: 6000 }, { id: "setup-owe-credit", name: "Card", type: "credit", balance: 2500 });
  p.guide = { setup: { at: "done", startedAt: D, finishedAt: D, who: "me" } };
  const r = draw(p, "done").root;
  const row = r.querySelectorAll("li").find((li) => /^What you own/.test(textOf(li)));
  assert.match(textOf(row), /You own \$8,300 and owe \$2,500\. Your car is \$6,000 of it\./);
  assert.match(textOf(row), /\$5,800$/);
  assert.equal(row.querySelector("span").className, "su-dot ok");
});

test("Set up my plan on a plan that already holds data says so; one filled button; the PC notice stays", () => {
  const r = draw(familyPlan(D), "welcome").root;
  assert.match(textOf(r.querySelector("h1")), /^Your plan already has a start/);
  assert.match(textOf(r), /The questions begin from what is in it, so you only fill the gaps\. Nothing is added twice\./);
  assert.ok(!/See what you own and owe/.test(textOf(r)), "no list of promises");
  assert.match(textOf(r), /About 5 minutes/);
  const f = filledOf(r);
  assert.equal(f.length, 1);
  assert.equal(textOf(f[0]), "Go through the questions");
  const n = draw(emptyPlan(), "welcome").root;
  assert.match(textOf(n.querySelector("h1")), /^Let's build your plan/);
  assert.equal(textOf(filledOf(n)[0]), "Let's go");
  assert.ok(VIEW.includes("This device is not connected to your PC, so what you save stays on this device only."));
});

test("one time promise: Get started no longer says 'about 10 minutes more'", () => {
  assert.ok(START.includes("Then, if you want it, a short look at each part of your plan. Stop any time.`"));
  assert.ok(!START.includes("about 10 minutes more"));
  assert.ok(VIEW.includes('ui.h("li", {}, "About 5 minutes")'));
});

test("question 4b: 'our guess' in the empty boxes, a why-line said once, and the Got it words count what reflect() counts", () => {
  // the tag is in moneyIn only, and its CSS is scoped under .su-root, shown only while the box is empty and holds our figure
  assert.ok(VIEW.includes('ui.h("span", { class: "su-tag", "aria-hidden": "true" }, "our guess")'));
  assert.ok(VIEW.includes('.su-root .su-money > input:placeholder-shown:not([placeholder=""]):not([data-own]) + .su-tag { display: block; }'));
  assert.ok(VIEW.includes(".su-root .su-money > .su-tag { display: none;"));
  assert.ok(VIEW.includes('.su-root .su-row .su-money > input:placeholder-shown:not([placeholder=""]) + .su-tag { display: none; }'));
  assert.ok(!/^\.su-tag/m.test(VIEW), "no unscoped rule");
  const p = migrate(renterDebtPlan());
  p.guide.setup = { at: "have-amounts", startedAt: D, who: "me", status: { "setup-self": "work" }, picks: { have: ["checking", "savings", "car"] } };
  S.applyHavePicks(p, ["checking", "savings", "car"]);
  for (const a of p.accounts) if (["setup-have-checking", "setup-have-savings"].includes(a.id)) a.balance = "";
  const d = draw(p, "have-amounts", { guess: true });
  const root = d.root;
  const tags = root.querySelectorAll("span").filter((s) => s.className === "su-tag");
  assert.ok(tags.length >= 2, "every money box carries the tag");
  const subs = root.querySelectorAll("span").filter((s) => /su-sub/.test(s.className)).map(textOf).filter((t) => /^Our guess:/.test(t));
  assert.equal(new Set(subs).size, subs.length, `no why-line twice: ${JSON.stringify(subs)}`);
  // the Got it line: the car is not money saved
  const saved = migrate(renterDebtPlan());
  assert.equal(S.reflect(saved, "have-amounts").total, 1000);
  assert.ok(VIEW.includes('"in the bank" : "saved and invested in all"'));
  assert.ok(VIEW.includes('counted in what you own.'));
});

test("the pay and card words (j1-chips): our guess said as a year's pay; an untapped card says what Continue counts", () => {
  assert.ok(VIEW.includes("`Our guess is a year's pay: about ${money(gv / 12)} a month.`"));
  assert.ok(VIEW.includes('"Tap one, or leave it: we count a typical balance, our guess."'));
  // what Continue saves for an untapped card is unchanged: our guess for the balance, marked (applyOweGuessed)
  const p = migrate(personas.jordan(D));
  S.applyOwePicks(p, ["credit"]);
  const v = S.valuesFor(p, "owe-amounts", { today: D });
  const before = JSON.stringify(v);
  const g = (key, opts = {}) => estimate(structuredClone(p), key, { estimators: REG.estimators, tables: REG.tables, today: D, ...opts });
  S.applyOweAmounts(p, v, D, { guess: g });
  const card = (p.accounts ?? []).find((a) => a.id === "setup-owe-credit");
  assert.ok(card && Number(card.balance) > 0, `a typical balance is counted (${before})`);
  assert.ok(p.guesses && Object.keys(p.guesses).some((k) => k.startsWith("accounts[setup-owe-credit]")), "and marked as our guess");
  // drawn: the line shows while neither chip is on and nothing is typed, and goes once a figure is typed
  const q = migrate(personas.jordan(D));
  S.applyOwePicks(q, ["credit"]);
  q.guide.setup = { ...(q.guide.setup ?? {}), at: "owe-amounts", startedAt: D };
  delete q.guide.setup.finishedAt;
  const root = draw(q, "owe-amounts", { guess: true }).root;
  const line = root.querySelectorAll("p").find((x) => textOf(x) === "Tap one, or leave it: we count a typical balance, our guess.");
  assert.ok(line, "the card's line is drawn");
  assert.equal(line.hidden, false, "shown while nothing is tapped or typed");
  const owed = root.querySelectorAll("input").find((i) => /still owed/.test(i.getAttribute("aria-label") ?? ""));
  assert.ok(owed, `the Still owed box: ${root.querySelectorAll("input").map((i) => i.getAttribute("aria-label")).join(" / ")}`);
  owed.value = "2500"; owed.dispatch("input");
  assert.equal(line.hidden, true, "a figure typed: the line goes");
});
