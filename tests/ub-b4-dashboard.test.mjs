// tests/ub-b4-dashboard.test.mjs -- the Dashboard after the owner's usability review (2026-11-26, track ub-b4): one start on a
// new phone, one decision when a figure is missing, rows that read on a phone, words instead of zeros. The page is drawn with
// the real UI kit on qa/fixtures/fake-dom.mjs, as modules/overview/dashboard/module.test.mjs draws it; every household is
// invented (qa/fixtures). No figure changes here: tests/ub-b4-dashboard-invariance.test.mjs proves that.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import registry from "../modules/registry.js";
import { render, PRIVACY, privacyWords } from "../modules/overview/dashboard/view.js";

const ALL = new Map();
for (const r of registry) { const m = (await r.load()).default; ALL.set(`${m.group}/${m.id}`, m); }
const VIEW_SRC = fs.readFileSync(new URL("../modules/overview/dashboard/view.js", import.meta.url), "utf8");

/** drawDashboard(plan, today) -> { root, text, rows, row(k), links, buttons, saved, store } */
export async function drawDashboard(plan, today, { view = { build: false }, backend = "local" } = {}) {
  let p = migrate(structuredClone(plan ?? emptyPlan()));
  const computeOf = (key, params = {}) => ALL.get(key)?.compute?.(p, params ?? {}) ?? null;
  const root = new FakeElement("main"), saved = [];
  const store = { get: () => p, update(fn) { const d = structuredClone(p); fn(d); saved.push(d); p = d; }, backend: () => backend };
  render(root, { ui, fmt: { ...fmt, today: () => today }, plan: p, modules: ALL, isReady: (m) => m.status !== "planned", features: { enabled: () => true }, ai: {}, go() {}, announce() {},
    derived: ALL.get("overview/dashboard").compute(p), computeOf, store, view, live: { ai: false, pc: false } });
  await new Promise((r) => setTimeout(r, 0));
  const rows = root.querySelectorAll("a").filter((a) => a.closest(".db-rows")).map((a) => {
    const spans = a.children; const k = spans.find((s) => s.className === "db-k");
    return { k: k ? textOf({ childNodes: [k.childNodes[0]], hidden: false }) : "", s: textOf(k?.querySelector(".db-s")), v: textOf(spans.find((s) => /db-v/.test(s.className))), href: a.getAttribute("href"), label: a.getAttribute("aria-label") };
  });
  const links = root.querySelectorAll("a").map((a) => ({ text: textOf(a), href: a.getAttribute("href"), cls: a.className ?? "" }));
  const buttons = root.querySelectorAll("button").map((b) => ({ text: textOf(b), cls: b.className ?? "", el: b }));
  return { root, text: textOf(root), rows, row: (k) => rows.find((r) => r.k === k) ?? null, links, buttons, saved, plan: () => p };
}
export const filled = (d) => [...d.links.filter((l) => /\bbtn\b/.test(l.cls) && !/secondary/.test(l.cls)), ...d.buttons.filter((b) => !/secondary/.test(b.cls) && !/chip/.test(b.cls))];

const D = "2026-11-26";

test("item 2 (p1-21, j2-F04): a new phone is told the plan stays on this device, never 'on your own computer'", async () => {
  assert.equal(PRIVACY, "It stays on this device; nothing goes to the cloud.");
  const d = await drawDashboard(null, D);
  assert.match(d.text, /Everything about your money in one place\. It stays on this device; nothing goes to the cloud\./);
  assert.doesNotMatch(d.text, /your own computer/);
  assert.doesNotMatch(VIEW_SRC, /on your own computer\. Nothing here/);
  // connected to the PC (the pill says "Saved on your computer"): the PC keeps it (fix P4)
  assert.equal(privacyWords("server"), "It is kept on your own computer; nothing goes to the cloud.");
  assert.equal(privacyWords("local"), PRIVACY);
  const pc = await drawDashboard(null, D, { backend: "server" });
  assert.match(pc.text, /Everything about your money in one place\. It is kept on your own computer; nothing goes to the cloud\./);
  assert.doesNotMatch(pc.text, /this device/);
});

test("item 1 (j2-F05, p1-04): a new phone sees a plain preview and one 'Set up my plan' that opens the first question; no six-row list in any state", async () => {
  const { WILL_SHOW, WILL_NOTE } = await import("../modules/overview/dashboard/view.js");
  const d = await drawDashboard(null, D);
  // the preview: words only, nothing to tap inside it, no numbers
  const will = d.root.querySelector(".db-will");
  assert.ok(will, "the preview is drawn");
  assert.equal(textOf(will), ["Your plan will show", ...WILL_SHOW, WILL_NOTE].join(" "));
  assert.equal(WILL_NOTE, "Rough numbers are fine. Stop any time.");
  assert.equal(will.querySelectorAll("a").length + will.querySelectorAll("button").length, 0);
  assert.doesNotMatch(textOf(will), /\d/);
  // one filled button, straight to the first question (not the setup's own welcome)
  const f = filled(d);
  // ("?from=home": question 1's Back returns to the Dashboard; fix P13)
  assert.deepEqual(f.map((x) => [x.text, x.href]), [["Set up my plan ›", "#/overview/setup/you?from=home"]]);
  // the filled button's label never leaves its chevron alone on a line (fix P14)
  assert.match(VIEW_SRC, /\.db-hero \.db-go, \.db-now \.db-go \{ text-wrap: balance; \}/);
  assert.equal(d.root.querySelectorAll("ol").filter((o) => /\bsteps\b/.test(o.className)).length, 0, "no numbered basics");
  assert.doesNotMatch(d.text, /What your plan will hold/);
  // half-way, a plan built by hand and a full plan: no six-row list, no "N of 6 basics", no "all 6 steps done"
  const P = await import("../qa/fixtures/setup-personas.mjs");
  const { familyPlan } = await import("../qa/fixtures/family-plan.mjs");
  for (const [name, plan] of [["Sam half-way", P.sam(D)], ["Pat and Lee", P.finishSetup("patLee", P.patLee(D), D)], ["Ana and Bo", familyPlan(D)]]) {
    const e = await drawDashboard(plan, D);
    assert.equal(e.root.querySelectorAll("ol").filter((o) => /\bsteps\b/.test(o.className)).length, 0, name);
    assert.doesNotMatch(e.text, /of 6 basics|steps done/, name);
    assert.equal(filled(e).length, 1, `${name}: one filled button`);
  }
  // the questions turned off on this device: the checklist and its own "Do step N" stay (design log 2026-09-15, round 1)
  const { render } = await import("../modules/overview/dashboard/view.js");
  const p = migrate(emptyPlan());
  const root = new FakeElement("main");
  const mods = new Map([...ALL].filter(([k]) => k !== "overview/setup"));
  render(root, { ui, fmt: { ...fmt, today: () => D }, plan: p, modules: mods, isReady: (m) => m.status !== "planned", features: { enabled: () => true }, ai: {}, go() {}, announce() {},
    derived: ALL.get("overview/dashboard").compute(p), computeOf: (k, q) => ALL.get(k)?.compute?.(p, q ?? {}) ?? null, store: { get: () => p, update() {} }, view: { build: false }, live: { ai: false, pc: false } });
  assert.match(textOf(root), /Do step 1: Add your accounts/);
  assert.equal(root.querySelectorAll(".db-will").length, 0);
});

test("item 4 (p1-03): on every phone (under 520 px) a row is title and figure on one line with its sentence full width beneath", async () => {
  const src = fs.readFileSync(new URL("../modules/overview/dashboard/view.js", import.meta.url), "utf8");
  const rule = /@media \(max-width: 519px\) \{([^\n]*)\}\n/.exec(src)?.[1] ?? "";
  for (const bit of [".db-now .db-rows a { flex-wrap: wrap;", ".db-now .db-k { display: contents; }", ".db-now .db-rows .db-s { order: 5; flex-basis: 100%;", ".db-now .db-v { margin-left: auto; }"]) assert.ok(rule.includes(bit), bit);
  // the title is its own box that wraps, so the figure stays on the first line at the largest text (fix P15)
  assert.ok(rule.includes(".db-now .db-t { flex: 1 1 0; min-width: 0; }"));
  const { familyPlan } = await import("../qa/fixtures/family-plan.mjs");
  const d = await drawDashboard(familyPlan(D), D);
  const a = d.root.querySelectorAll("a").filter((x) => x.closest(".db-rows"))[0];
  assert.equal(textOf(a.querySelector(".db-t")), d.rows[0].k);
  // the narrow column beside the figure is gone below 520 px: no row rule is left under 360 px only
  for (const m of src.matchAll(/@media \(max-width: 359px\) \{([^\n]*)\}/g)) assert.doesNotMatch(m[1], /db-rows a|db-k \{ display: contents/);
});

test("item 6 (p1-06): the left-over row says only what the figure is after, never a year's sum beside it that cannot be added up", async () => {
  const { familyPlan } = await import("../qa/fixtures/family-plan.mjs");
  const P = await import("../qa/fixtures/setup-personas.mjs");
  const d = await drawDashboard(familyPlan(D), D);
  const r = d.row("Left over each month");
  assert.deepEqual([r.v, r.s], ["$3,884", "After tax, bills and saving"]);
  assert.equal(r.label, "Left over each month: $3,884. After tax, bills and saving.");
  assert.doesNotMatch(d.text, /a year builds up|more goes into retirement/);
  const pl = await drawDashboard(P.finishSetup("patLee", P.patLee(D), D), D);
  assert.equal(pl.row("Left over each month").s, "After tax, bills and saving");
});

/** The four tiles as drawn: [label, value, small line] */
const tilesOf = (d) => d.root.querySelectorAll(".stat").map((t) => [textOf(t.querySelector(".stat-label")), textOf(t.querySelector(".stat-value")).replace(/​/g, ""), textOf(t.querySelector(".stat-sub"))]);

test("item 5 (p1-34): an empty figure is a word, and every tile keeps to one short small line", async () => {
  const { goalsTileLine } = await import("../modules/overview/dashboard/compute.js");
  // the Goals tile's line: the clause that matters most of Your plan's line, shortened
  assert.equal(goalsTileLine("3 goals behind (they need about $1,664 more a month); 1 starts in December 2026"), "3 behind");
  assert.equal(goalsTileLine("1 goal behind by our guess of its amount; 1 needs an amount"), "1 behind (our guess)");
  assert.equal(goalsTileLine("2 reached; 1 past its date"), "1 past its date");
  assert.equal(goalsTileLine("2 need amounts"), "2 need amounts");
  assert.equal(goalsTileLine("they start in March 2027, after your earlier steps"), "Starts in March 2027");
  assert.equal(goalsTileLine("1 starts in March 2027"), "1 starts in March 2027");
  assert.equal(goalsTileLine("1 reached"), "1 reached");
  assert.equal(goalsTileLine("all on track"), "All on track");
  // Sam half-way: nothing owed and no goal are words
  const P = await import("../qa/fixtures/setup-personas.mjs");
  const sam = tilesOf(await drawDashboard(P.sam(D), D));
  assert.deepEqual(sam.find((t) => t[0] === "You owe"), ["You owe", "Nothing", ""]);
  assert.deepEqual(sam.find((t) => t[0] === "Goals"), ["Goals", "None yet", "Set one"]);
  assert.deepEqual(sam.find((t) => t[0] === "Net worth"), ["Net worth", "$2,000", "Owned minus owed"]);
  assert.deepEqual(sam.find((t) => t[0] === "You own"), ["You own", "$2,000", "$2,000 in cash or easy to sell"]);
  assert.ok(!sam.some((t) => /^\$?0$/.test(t[1])), "no zero figure");
  // Ana and Bo: four goals, one short line; no small line over 40 characters
  const { familyPlan } = await import("../qa/fixtures/family-plan.mjs");
  const fam = tilesOf(await drawDashboard(familyPlan(D), D));
  assert.deepEqual(fam.find((t) => t[0] === "Goals"), ["Goals", "4", "3 behind"]);
  assert.deepEqual(fam.find((t) => t[0] === "You owe"), ["You owe", "$285,600", "Loans, cards, mortgage"]);
  for (const t of [...fam, ...sam]) assert.ok(t[2].length <= 40, t.join(" / "));
  // a word in place of a figure is drawn one size down, as a six-figure amount is: never the loudest tile (fix P7)
  const samD = await drawDashboard(P.sam(D), D);
  const val = (label) => samD.root.querySelectorAll(".stat").find((t) => textOf(t.querySelector(".stat-label")) === label).querySelector(".stat-value");
  for (const l of ["You owe", "Goals"]) assert.ok(/\blong\b/.test(val(l).className), `${l}: ${val(l).className}`);
  assert.doesNotMatch(val("Net worth").className, /long/, "a short figure keeps its size");
  // no cash at all: the emergency fund row says "None yet", never "0 months" (fix P9)
  const { jordan, finishSetup } = P;
  const j = await drawDashboard(finishSetup("jordan", jordan(D), D), D);
  const ef = j.row("Emergency fund");
  assert.ok(ef && ef.v !== "0 months", JSON.stringify(ef));
});

test("item 3 (p1-05): half-way through setup, one decision about the missing spending inside the card; the outlined button uses the card's own figure, with Undo", async () => {
  const { spendWords } = await import("../modules/overview/dashboard/view.js");
  const { sam } = await import("../qa/fixtures/setup-personas.mjs");
  const d = await drawDashboard(sam(D), D);
  const now = d.root.querySelector(".db-now");
  assert.match(textOf(now), /^Hi Sam\. What you spend is missing\. Typical for a household like yours: about \$2,910 a month\./);
  // no row asks for the spending a second or third way, and no separate card asks it again
  assert.doesNotMatch(d.text, /See below|Fill in what you skipped|How do you get health insurance/);
  assert.equal(d.rows.length, 0, d.rows.map((r) => r.k).join(", "));
  // the filled button: Get started's own spending question, one box (fix P1: Expenses offered the same guess again); the
  // outlined one: the figure
  assert.deepEqual(filled(d).map((x) => [x.text, x.href]), [["Type what you spend ›", "#/overview/setup/spend?back=done"]]);
  const use = d.buttons.find((b) => b.text === "Use $2,910 for now");
  assert.ok(use && /secondary/.test(use.cls), "one outlined 'Use $2,910 for now'");
  // the tap writes the spending alone through the guesses page's writer: about $2,910 a month, no account or debt
  use.el.click();
  const after = d.saved.at(-1);
  assert.ok(after, "the tap wrote the plan");
  const monthly = (after.expenses ?? []).reduce((t, x) => t + (x.period === "yearly" ? x.amount / 12 : x.amount), 0);
  assert.ok(Math.abs(monthly - 2910) < 10, `${monthly}`);
  // what "Use these guesses" wrote, the answer included (fix G2)
  assert.deepEqual(after.guide.fillSkipped, { at: D, choice: "used" });
  assert.deepEqual((after.accounts ?? []).map((a) => a.id), (migrate(sam(D)).accounts ?? []).map((a) => a.id), "no debt or account written");
  // the next render: the green line, with Undo, and the month row is back
  const e = await drawDashboard(after, D);
  assert.match(e.text, /Saved: about \$2,910 a month of spending is counted now\. Type the real figures on Expenses when you have them\./);
  assert.ok(e.buttons.some((b) => b.text === "Undo"));
  assert.ok(e.row("Left over each month"), "the month row is back");
  // the words: one figure, or more than one missing; a mortgage's payment counted apart
  const m = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  // (never "One figure is missing": a row that waits on the spending is not drawn, so the count is not known; fix P6)
  assert.deepEqual(spendWords({ total: 2910 }, { money: m }), { head: "What you spend is missing.", line: "Typical for a household like yours: about $2,910 a month.", use: "Use $2,910 for now" });
  assert.equal(spendWords({ total: 1800, mortgage: true }, { money: m }).line, "Typical for a household like yours, besides the mortgage: about $1,800 a month.");
  // amounts hidden on this device: the button never asks to accept "$•••" (fix P12)
  assert.equal(spendWords({ total: 1800 }, { money: m, hidden: true }).use, "Use the typical figure for now");
  assert.doesNotMatch(VIEW_SRC, /One figure is missing/);
});

test("fix P5: the decision's two buttons sit right under its line; rows about other things follow them", async () => {
  const { freelancerPlan } = await import("../qa/fixtures/round8-households.mjs");
  const d = await drawDashboard(freelancerPlan(), D);
  const now = d.root.querySelector(".db-now");
  const kids = now.children.map((c) => c.className || c.tagName);
  const at = (cls) => kids.findIndex((k) => String(k).split(" ").includes(cls));
  assert.ok(at("db-line") >= 0, kids.join(", "));
  assert.equal(at("db-go"), at("db-line") + 1, kids.join(", "));
  assert.equal(at("db-use"), at("db-go") + 1, kids.join(", "));
  assert.ok(at("db-rows") > at("db-use"), "the other rows come after the buttons");
  assert.ok(d.row("Retirement"), "the row that does not wait on the spending is still there");
  assert.equal(filled(d).length, 1);
});

test("item 7 (j3-01): the retirement row says the age its answer is about, and '(our guess)' while nobody chose one", async () => {
  const { retireAgeWords, withRetireAge } = await import("../modules/overview/dashboard/compute.js");
  const P = await import("../qa/fixtures/setup-personas.mjs");
  const { familyPlan } = await import("../qa/fixtures/family-plan.mjs");
  // Pat and Lee answered the ages question with 65 each (stored as no age of their own): their choice, not our guess (fix P2)
  const pl = await drawDashboard(P.finishSetup("patLee", P.patLee(D), D), D);
  assert.equal(pl.row("Retirement")?.s, "The money lasts if you both stop at 65");
  // the same plan with the question never answered: our guess, kept on one line (fix P11)
  const un = migrate(P.finishSetup("patLee", P.patLee(D), D)); delete un.guide.setup.ss;
  assert.equal(retireAgeWords(un, D), " if you both stop at 65 (our guess)");
  // Ana and Bo: Bo typed 62
  const fam = await drawDashboard(familyPlan(D), D);
  assert.equal(fam.row("Retirement")?.s, "The money lasts if you stop at 65 and Bo at 62");
  // nobody still working (Ruth): no age
  const ruth = migrate(P.finishSetup("ruth", P.ruth(D), D));
  assert.equal(retireAgeWords(ruth, D), "");
  // one adult; an age of one's own; the plan's own age chosen on Assumptions; only the partner still working
  const one = migrate(emptyPlan());
  one.household.people = [{ id: "a", role: "self", name: "Sam", birthDate: "1990-05-01" }];
  assert.equal(retireAgeWords(one, D), " if you stop at 65 (our guess)");
  // answered on Get started (65 there is stored as no age of one's own): no "(our guess)"
  one.guide = { setup: { ss: { a: "estimate" } } };
  assert.equal(retireAgeWords(one, D), " if you stop at 65");
  delete one.guide;
  one.household.people[0].retirementAge = 60;
  assert.equal(retireAgeWords(one, D), " if you stop at 60");
  one.household.people[0].retirementAge = null; one.assumptions.retirementAge = 67;
  assert.equal(retireAgeWords(one, D), " if you stop at 67");
  const two = migrate(emptyPlan());
  two.household.people = [{ id: "a", role: "self", name: "Ann", birthDate: "1950-01-01" }, { id: "b", role: "partner", name: "Bo", birthDate: "1975-01-01", retirementAge: 62 }];
  assert.equal(retireAgeWords(two, D), " if Bo stops at 62");
  // only "The money lasts..." takes the age; other sentences are left as they were
  assert.equal(withRetireAge("The money lasts, even without Sam's Social Security", one, D), "The money lasts if you stop at 67, even without Sam's Social Security");
  assert.equal(withRetireAge("The money lasts on what you listed", one, D), "The money lasts on what you listed");
  // a verdict that is not good says the age too (fix P3); with nobody still working it is left as it was
  assert.equal(withRetireAge("Small changes help", one, D), "If you stop at 67: small changes help");
  assert.equal(withRetireAge("Check the numbers first", one, D), "If you stop at 67: check the numbers first");
  assert.equal(withRetireAge("Check the numbers first", ruth, D), "Check the numbers first");
  assert.equal(withRetireAge("Add your retirement savings to see", one, D), "Add your retirement savings to see");
  const phone = await import("../qa/fixtures/phone-households.mjs");
  const morgan = await drawDashboard(phone.morgan(), D);
  assert.deepEqual([morgan.row("Retirement")?.s, morgan.row("Retirement")?.v], ["If you stop at 65: check the numbers first", "Short at 65"]);
  const robin = await drawDashboard(phone.robin(), D);
  assert.equal(robin.row("Retirement")?.s, "If you stop at 67: small changes help");
});

test("item 8 (j1-reveal-headline-guess): when our guesses are more than half of what you own, the You own tile names it", async () => {
  const { ownGuessLine } = await import("../modules/overview/dashboard/compute.js");
  const S = await import("../modules/overview/setup/compute.js");
  const G = await import("../modules/overview/guesses/compute.js");
  const { estimate, mergeEstimators } = await import("../core/estimate/index.js");
  const REG = mergeEstimators([{ from: "overview/guesses", estimators: G.estimators, tables: G.TABLES }, { from: "overview/setup", estimators: S.estimators }]);
  const gx = (plan) => { const b = structuredClone(plan); return (k, o = {}) => estimate(b, k, { estimators: REG.estimators, tables: REG.tables, today: D, ...o }); };
  // Riley (invented): $900 checking, $1,500 savings, a car left blank (our guess), $1,400 on cards
  const p = migrate(emptyPlan());
  S.applyYou(p, { name: "Riley", who: "me", kids: 0, state: "OH" });
  S.applyMoney(p, { people: { "setup-self": { status: "work", amount: "42000", period: "annual" } } });
  S.applyAges(p, { people: { "setup-self": { month: 4, year: 2002, stopAge: 65, ss: { mode: "estimate" } } } }, D);
  S.applyHavePicks(p, ["checking", "savings", "car"]);
  S.applyHaveAmounts(p, { checking: 900, savings: 1500 }, D, { guess: gx(p) });
  S.applyOwePicks(p, ["credit"]);
  S.applyOweAmounts(p, { credit: 1400 }, D, { guess: gx(p) });
  const car = p.accounts.find((a) => a.type === "vehicle")?.balance;
  assert.ok(car > (900 + 1500 + car) / 2, `the car (${car}) is more than half`);
  const m = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  const d = await drawDashboard(p, D);
  const own = tilesOf(d).find((t) => t[0] === "You own");
  // short enough for two small lines on a 390 px phone; Net worth beside it says "Mostly" too (fix P8)
  assert.deepEqual(own, ["You own", m(900 + 1500 + car), `Mostly your car: our guess, ${m(car)}`]);
  assert.ok(own[2].length <= 36, own[2]);
  assert.equal(tilesOf(d).find((t) => t[0] === "Net worth")[2], "Mostly our guesses");
  // half or less: the line it had
  assert.equal(ownGuessLine(p, { assets: 20000, guessedAssets: 10000 }), null);
  // more than half, but no one guess alone over half
  assert.equal(ownGuessLine(p, { assets: car * 3, guessedAssets: car * 2 }), "Mostly our guesses");
  // a plan with nothing guessed keeps "in cash or easy to sell"
  const P = await import("../qa/fixtures/setup-personas.mjs");
  assert.match(tilesOf(await drawDashboard(P.sam(D), D)).find((t) => t[0] === "You own")[2], /in cash or easy to sell$/);
  // none of it in cash: words, never "$0 in cash or easy to sell" (fix P9)
  const { debtPlan } = await import("../qa/fixtures/debt-plan.mjs");
  assert.equal(tilesOf(await drawDashboard(debtPlan(D), D)).find((t) => t[0] === "You own")[2], "None of it in cash or easy to sell");
});

test("fix P13: question 1 opened from the Dashboard's 'Set up my plan' goes Back to the Dashboard, not to a second welcome", async () => {
  const { render: renderSetup } = await import("../modules/overview/setup/view.js");
  const had = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame ??= (fn) => setTimeout(fn, 0);   // the setup view focuses its heading on the next frame
  const back = async (query) => {
    const p = migrate(emptyPlan()), went = [];
    const root = new FakeElement("main");
    renderSetup(root, { ui, fmt: { ...fmt, today: () => D }, plan: p, route: { group: "overview", id: "setup", rest: ["you"], query }, modules: ALL, isReady: () => true, features: { enabled: () => true },
      store: { get: () => p, update() {}, backend: () => "local", sandbox: () => true }, computeOf: () => null, go: (...a) => went.push(a.slice(0, 2).join("/")), view: { build: false } });
    await new Promise((r) => setTimeout(r, 0));
    const b = root.querySelectorAll("button").find((x) => textOf(x) === "‹ Back" || x.getAttribute("aria-label") === "Back");
    assert.ok(b, "question 1 has a Back");
    b.click();
    return went;
  };
  assert.deepEqual(await back({ from: "home" }), ["overview/dashboard"]);
  assert.deepEqual(await back({}), ["overview/start"], "opened any other way: Get started, as before");
  if (!had) delete globalThis.requestAnimationFrame;
});
