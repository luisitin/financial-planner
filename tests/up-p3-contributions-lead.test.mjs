// tests/up-p3-contributions-lead.test.mjs -- usability batch up, track p3, finding p7-contributions-ask: Retirement contributions'
// first card says what the plan has (modules/retirement/contributions/lead.js), the "does the job add money?" answers stand in
// it when nothing goes in, one filled button per first view, and Remove and the one-tap answers carry the kit's Undo.
// Households: the invented ones in qa/ (family, renterDebt's Riley, retiredCouple, the empty plan, the setup persona Pat).
import { test } from "node:test";
import assert from "node:assert/strict";
import { leadOf, askKind } from "../modules/retirement/contributions/lead.js";
import { FakeElement, textOf, renderPage } from "../qa/fixtures/fake-dom.mjs";
import { draw, count, loadApp } from "../qa/first-view-lib.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { compute as nba } from "../modules/overview/next-best-action/compute.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { patLee, finishSetup, PERSONA_TODAY } from "../qa/fixtures/setup-personas.mjs";

const T = "2026-11-13";
const VIEW = new URL("../modules/retirement/contributions/view.js", import.meta.url).href;
const K = { id: "k1", name: "Work 401(k)", type: "401k" }, K2 = { id: "k2", name: "Old 401(k)", type: "401k" };
const generic = (name = "Riley", extra = {}) => ({ personId: "p", name, accounts: ["k1"], ...extra });

// ---- the helper, one state at a time -------------------------------------------------------------------------------------
test("leadOf: saving (money goes in) leaves the words to the view", () => {
  assert.deepEqual(leadOf({ hasRows: true, totalYearly: 18870, hasAccounts: true, ask: generic("Bo"), accounts: [K] }), { state: "saving", headline: null, sentence: null });
});
test("leadOf: ask (a 401(k), nothing going in): says what the plan has, then the match", () => {
  const l = leadOf({ hasRows: false, totalYearly: 0, hasAccounts: true, ask: generic(), accounts: [K] });
  assert.deepEqual(l, { state: "ask", headline: "Nothing goes into Riley's 401(k) in this plan", sentence: "Many employers add money when you put some in, called a match: free money worth getting in full." });
});
test("leadOf: ask for an unnamed first adult reads 'your', never 'Me's'", () => {
  const l = leadOf({ totalYearly: 0, hasAccounts: true, ask: generic("Me", { saidPlan: true }), accounts: [K] });
  assert.equal(l.headline, "Nothing goes into your 401(k) in this plan");
  assert.match(l.sentence, /^You said your job has a retirement plan\. Many employers/);
});
test("leadOf: several 401(k)s are named, as the question card names them", () => {
  const l = leadOf({ totalYearly: 0, hasAccounts: true, ask: generic("Riley", { accounts: ["k1", "k2"] }), accounts: [K, K2] });
  assert.equal(l.headline, "Nothing goes into Riley's 401(k)s in this plan");
  assert.match(l.sentence, /^Riley has 2 401\(k\)s \(Work 401\(k\), Old 401\(k\)\)\. Many employers/);
});
test("leadOf: saidPlan opens with what was said in Set up my plan", () => {
  assert.match(leadOf({ totalYearly: 0, hasAccounts: true, ask: generic("Riley", { saidPlan: true }), accounts: [K] }).sentence, /^You said Riley's job has a retirement plan\. Many employers add money/);
});
test("leadOf: noAccount and no account at all; a noAccount ask with an IRA on file is 'answer', never 'No retirement account'", () => {
  const ask = { personId: "p", name: "Jasmine", accounts: [], noAccount: true, kind: "ask" };
  assert.deepEqual(leadOf({ totalYearly: 0, hasAccounts: false, ask }), { state: "noAccount", headline: "No retirement account in the plan yet", sentence: "One tap below adds your 401(k) to the plan. An IRA, Roth or HSA goes on Net worth." });
  const ira = leadOf({ totalYearly: 0, hasAccounts: true, ask, accounts: [{ id: "i", name: "Jasmine's IRA", type: "ira" }] });
  assert.equal(ira.state, "answer");
  assert.equal(ira.headline, "Nothing goes into retirement accounts in this plan");
  assert.equal(ira.sentence, "What you put in each paycheck, and what an employer adds, grows your savings until you retire.");
  assert.doesNotMatch(`${ira.headline} ${ira.sentence}`, /No retirement account/);
});
test("leadOf: the other answer cards (known match, new job, guessed row) are 'answer'", () => {
  assert.equal(leadOf({ totalYearly: 0, hasAccounts: true, ask: { ...generic(), kind: "known", match: { pct: 0.03 } }, accounts: [K] }).state, "answer");
  assert.equal(leadOf({ totalYearly: 0, hasAccounts: true, ask: { personId: "p", name: "Riley", accounts: [], newJob: true, old: ["k2"] }, accounts: [K2] }).state, "answer");
  assert.equal(leadOf({ totalYearly: 0, hasAccounts: true, ask: { ...generic(), kind: "guessed", rowId: "r" }, accounts: [K], rows: [{ id: "r" }] }).state, "answer");
  // a known match whose 401(k) is not on file, or a guessed row that is gone, falls to the question, as the view draws it
  assert.equal(askKind({ ...generic(), kind: "guessed", rowId: "gone" }, { accounts: [K], rows: [] }), "generic");
});
test("leadOf: none (accounts, no ask), empty (nothing on file), bank (only rows that stay in the bank)", () => {
  assert.deepEqual(leadOf({ hasRows: false, totalYearly: 0, hasAccounts: true, ask: null }), { state: "none", headline: "Nothing goes into retirement accounts in this plan", sentence: "Still putting money into an IRA, a Roth or another account? Add it below. If not, nothing is needed here." });
  assert.deepEqual(leadOf({ hasRows: false, totalYearly: 0, hasAccounts: false, ask: null }), { state: "empty", headline: "No retirement accounts in the plan yet", sentence: "First add your 401(k), IRA, Roth or HSA on Net worth, then say here what goes into each one." });
  const line = "$200 a month stays in Joint savings, counted for later.";
  assert.deepEqual(leadOf({ hasRows: true, totalYearly: 0, bankRows: 1, hasAccounts: true, ask: generic(), accounts: [K], bankLine: line }), { state: "bank", headline: "Nothing goes into retirement accounts in this plan", sentence: line });
});
test("leadOf: a $0 row is state 'ask' with an ask, 'none' without one", () => {
  assert.equal(leadOf({ hasRows: true, totalYearly: 0, hasAccounts: true, ask: generic(), accounts: [K] }).state, "ask");
  assert.equal(leadOf({ hasRows: true, totalYearly: 0, hasAccounts: true, ask: null, accounts: [K] }).state, "none");
});

// ---- the page, drawn for the invented households -------------------------------------------------------------------------
const page = async (plan, today = T, route) => {
  const r = await renderPage(VIEW, plan, today, { computeOf: { "overview/next-best-action": nba }, ...(route ? { route } : {}) });
  return { ...r, button: (re) => r.root.querySelectorAll("button").find((b) => re.test(b.textContent)) };
};
const heroOf = (root) => root.querySelector(".hero");
const filled = (root) => root.querySelectorAll("button, a.btn").filter((b) => !/secondary|chip|danger/.test(b.className ?? "") && !b.closest(".notice") && !b.hidden);
const riley = () => { const p = renterDebtPlan(); delete p.whatIfs?.benefits; return p; };   // Riley's 401(k), no match typed: the question
// Set up my plan's "None" answer: a $0 row of its own (overview/setup writes it with the share it was told, 0)
const zeroRow = (p, pid, acct) => {
  p.retirement.contributions = [{ id: `setup-contrib-${pid}`, accountId: acct, personId: pid, amount: 0, period: "monthly", employerMatch: 0 }];
  p.guide = { ...(p.guide ?? {}), setup: { ...(p.guide?.setup ?? {}), saving: { [pid]: { pct: 0 } } } };
  return p;
};

test("state A (family): the hero stays as it was, and Bo's question card keeps its words, its filled button no longer claiming a match", async () => {
  const r = await page(familyPlan(T));
  const hero = textOf(heroOf(r.root));
  assert.match(hero, /^\$18,870 a year into retirement accounts \$15,820 of your own money and \$3,050 from employers\. The plan adds these every year until each person retires\./);
  assert.match(hero, /See if the money lasts ›/);
  assert.match(r.text(), /Does Bo's job add money when Bo saves for retirement\?/);
  assert.ok(r.button(/^Add what Bo puts in$/));
  assert.doesNotMatch(r.text(), /Yes, it matches/);
});

test("state B (Riley, Pat, a $0 row): the answers stand in the first card; no question card of its own; the form waits", async () => {
  for (const [who, plan, day] of [["Riley", riley(), T], ["Pat", finishSetup("patLee", patLee()), PERSONA_TODAY], ["Riley", zeroRow(riley(), "setup-self", "k401"), T]]) {
    const r = await page(plan, day);
    const hero = heroOf(r.root), t = textOf(hero);
    assert.match(t, new RegExp(`^Nothing goes into ${who}'s 401\\(k\\) in this plan Many employers add money when you put some in, called a match: free money worth getting in full\\.`), who);
    const yes = hero.querySelectorAll("button").find((b) => b.textContent === `Add what ${who} puts in`);
    assert.ok(yes && !/secondary/.test(yes.className), `${who}: the filled answer is in the first card`);
    assert.ok(hero.querySelectorAll("button").some((b) => b.textContent === `No match at ${who}'s job` && /secondary/.test(b.className)));
    assert.match(t, /Not sure\? Your pay stub or your job's benefits site shows what goes in each paycheck and what the employer adds\./);
    assert.doesNotMatch(r.text(), /Does \w+'s job add money|Yes, it matches/);
    assert.equal(r.root.querySelectorAll("form").length, 0, "the add form waits behind its button");
    assert.ok(r.button(/^\+ Add (a|another) contribution$/));
    assert.equal(filled(r.root).length, 1, `${who}: one filled button`);
  }
});

test("state B: 'Add what Riley puts in' opens the form on Riley's 401(k) and saves nothing", async () => {
  const r = await page(riley());
  r.button(/^Add what Riley puts in$/).click();
  const f = r.root.querySelector("form");
  assert.ok(f, "the form is open");
  assert.equal(f.querySelector('[name="accountId"]').value, "k401");
  assert.equal(r.saved.length, 0, "no match is claimed, nothing is written");
  // (Cancel lets the next drawing start without the prefill this tap left, as leaving the page does)
  f.querySelectorAll("button").find((b) => b.textContent === "Cancel").click();
});

test("state B: a landing ?add= lands on the first card, which holds the question now", async () => {
  const p = riley();
  const pid = p.household.people[0].id;
  const r = await page(p, T, { rest: [], query: { add: pid } });
  assert.match(textOf(heroOf(r.root)), /Add what Riley puts in/);
  // nothing for the form to start from (no row, no change tried): the landing is the question, now in the first card
  assert.equal(r.root.querySelectorAll("form").length, 0, "no form opened in its place");
  await new Promise((ok) => setTimeout(ok, 5));
  assert.equal(heroOf(r.root).querySelector("h1").getAttribute("tabindex"), "-1", "the first card's headline takes the focus");
});

test("states C, D, E: Riley with a typed match; the retired couple; the empty plan", async () => {
  const c = textOf(heroOf((await page(renterDebtPlan())).root));
  assert.match(c, /^Nothing goes into retirement accounts in this plan What you put in each paycheck, and what an employer adds, grows your savings until you retire\./);
  const d = await page(retiredCouplePlan());
  assert.match(textOf(heroOf(d.root)), /^Nothing goes into retirement accounts in this plan Still putting money into an IRA, a Roth or another account\? Add it below\. If not, nothing is needed here\./);
  assert.ok(d.root.querySelector("form"), "an empty list keeps its add form open (R20)");
  const e = await page(emptyPlan());
  assert.match(textOf(heroOf(e.root)), /^No retirement accounts in the plan yet First add your 401\(k\), IRA, Roth or HSA on Net worth, then say here what goes into each one\. Add your accounts ›/);
  assert.doesNotMatch(e.text(), /Retirement contributions Money you put/);
});

test("state D with a $0 row: the form waits behind '+ Add another contribution'", async () => {
  const p = retiredCouplePlan();
  const acct = p.accounts.find((a) => /IRA/.test(a.name));
  const r = await page(zeroRow(p, acct.ownerId, acct.id));
  assert.match(textOf(heroOf(r.root)), /^Nothing goes into retirement accounts in this plan Still putting money/);
  assert.ok(r.button(/^\+ Add another contribution$/));
});

test("first view: one filled button in every household, and no count over the list budget", async () => {
  await loadApp();
  for (const who of ["family", "renterDebt", "retiredCouple", "empty"]) {
    const r = await draw("retirement/contributions", who);
    assert.equal(r.error, null);
    const c = count(r.root);
    assert.equal(c.filled, 1, `${who}: one filled button`);
    assert.ok(c.words <= 240 && c.figs <= 16, `${who}: ${c.words} words, ${c.figs} figures`);
  }
});

// ---- Undo: Remove and the one-tap answers, with a live store ---------------------------------------------------------------
async function live(plan, today = T) {
  const { render } = await import(VIEW);
  let p = migrate(structuredClone(plan));
  const store = { get: () => p, update(fn) { const d = structuredClone(p); fn(d); p = d; } };
  let root = null;
  const redraw = () => { root = new FakeElement("main"); render(root, { ui, fmt: { ...fmt, today: () => today }, plan: p, store, route: { rest: [], query: {} }, computeOf: (k, o = {}) => (k === "overview/next-best-action" ? nba(p, { today, ...o }) : null) }); return root; };
  const button = (re) => root.querySelectorAll("button").find((b) => re.test(b.textContent));
  return { redraw, store, button, root: () => root, plan: () => p };
}

test("Remove this contribution: at once, the line where the row stood, and Undo puts back the row and the leftover answer", async () => {
  const start = familyPlan(T);
  start.retirement.leftover = { answer: "invest", on: "2026-11-01", monthly: 200, rowId: "c-bo" };
  const s = await live(start);
  const before = structuredClone(s.plan().retirement);
  s.redraw();
  // open Bo's row (the second in the list), then Remove in its More options
  s.root().querySelectorAll(".page-list > li")[1].click();
  s.button(/^Remove this contribution$/).click();
  assert.deepEqual(s.plan().retirement.contributions.map((c) => c.id), ["c-ana"]);
  assert.equal(s.plan().retirement.leftover, undefined, "the leftover answer on that row went with it");
  s.redraw();
  const items = s.root().querySelectorAll(".page-list > li");
  assert.ok(items[1].classList.contains("row-line"), "the line stands where Bo's row stood");
  assert.match(textOf(items[1]), /^Removed: \$300 a month into Bo's Roth IRA\./);
  assert.equal(s.root().querySelectorAll(".notice").filter((n) => /Removed:/.test(textOf(n))).length, 1, "said once, not also at the top");
  items[1].querySelectorAll("button").find((b) => b.textContent === "Undo").click();
  assert.deepEqual(s.plan().retirement.contributions, before.contributions);
  assert.deepEqual(s.plan().retirement.leftover, before.leftover, "the leftover answer is back");
  s.redraw();
  assert.match(textOf(s.root()), /\$300 a month into Bo's Roth IRA is back\./);
});

test("the one-tap answers carry the kit's Undo: 'No match at Riley's job' and the old-job answer", async () => {
  for (const [re, said] of [[/^No match at Riley's job$/, /^Noted: no match at Riley's job\./], [/^That 401\(k\) is from a job Riley left$/, /^Noted: Work 401\(k\) is from a job Riley left, so no money goes in\./]]) {
    const s = await live(riley());
    const before = structuredClone(s.plan());
    s.redraw();
    s.button(re).click();
    assert.notEqual(JSON.stringify(s.plan()), JSON.stringify(before), "written at once");
    s.redraw();
    const n = s.root().querySelectorAll(".notice").find((x) => said.test(textOf(x)));
    assert.ok(n, "today's words");
    n.querySelectorAll("button").find((b) => b.textContent === "Undo").click();
    const { meta: _a, ...now } = s.plan(), { meta: _b, ...was } = before;
    assert.deepEqual(now, was, "Undo puts the plan back");
    s.redraw();
    assert.match(textOf(s.root()), /The question about Riley's job is back\./);
    assert.match(textOf(heroOf(s.root())), /Add what Riley puts in/);
  }
});
