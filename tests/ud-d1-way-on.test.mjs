// tests/ud-d1-way-on.test.mjs -- usability batch ud, track d1 (2026-11-26 review): the one quiet row at the foot of a page
// that is not shown as a step leads to the next page of its topic, then back to the plan by name; and the shell's leftovers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { barFor, topicNext, topicFor, topicWords, importNext, pathSummary, passStep, startGuide, PATH_ID, RESTING, WAY_NAMES, wayName } from "../modules/overview/guide/compute.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { sam, patLee, finishSetup } from "../qa/fixtures/setup-personas.mjs";
import * as S from "../modules/overview/setup/compute.js";
import registry from "../modules/registry.js";
import { GROUPS } from "../core/groups.js";

const TD = "2026-11-11";
const empty = () => migrate(emptyPlan());
const MODS = [];
for (const e of registry) MODS.push((await e.load()).default);
/** The topic a page is walked in, as the frame builds it (frame.js topicOf -> topicFor). `g`: a page's key, or a folder (then
 * any of its pages that no other topic lists through `also`). */
const isAlso = (m) => GROUPS.some((x) => (x.also ?? []).includes(`${m.group}/${m.id}`));
const topic = (g) => topicFor(g.includes("/") ? g : `${g}/${MODS.find((m) => m.group === g && !isAlso(m)).id}`, MODS, GROUPS);
const planned = MODS.filter((m) => m.status === "planned").map((m) => `${m.group}/${m.id}`);

test("topicNext: the next page in the manifests' order, the menu's own sort; never itself; skips off, planned and resting pages", () => {
  const inv = topic("investments");
  assert.deepEqual(topicNext("investments/holdings", inv), { key: "investments/allocation", title: "Allocation", name: "How your money is split" });
  assert.deepEqual(topicNext("investments/allocation", inv), { key: "investments/rebalance", title: "Rebalance", name: "Getting back to your mix" });
  assert.equal(topicNext("investments/crypto", inv), null, "the last page of the topic");
  // turned off on this phone: skipped
  assert.deepEqual(topicNext("investments/holdings", inv, { off: ["investments/allocation"] }).key, "investments/rebalance");
  // ties in order keep the menu's order (the folder order of the registry), never itself
  const tx = topic("transactions");
  assert.equal(topicNext("transactions/import", tx, { off: ["transactions/statements", ...planned] }).key, "transactions/categorize");
  const after = topicNext("transactions/reconcile", tx, { off: planned });
  assert.notEqual(after?.key, "transactions/reconcile");
  // the resting pages never are a next page (Your plan, Get started, Set up my plan...)
  const ov = topic("overview");
  for (const k of ov.pages.map((p) => p.key)) { const n = topicNext(k, ov); if (n) assert.ok(!RESTING.includes(n.key), `${k} -> ${n.key}`); }
  // a page of no topic, or no topic at all
  assert.equal(topicNext("investments/holdings", null), null);
  assert.equal(topicNext("nowhere/page", inv), null);
});

test("the row on a page that is not a step: Next in the topic, then back to the plan by the step's name", () => {
  const f = familyPlan(TD);
  const ps = pathSummary(f, { today: TD });
  let c = barFor(f, { page: "investments/holdings", today: TD, topic: topic("investments") });
  assert.deepEqual([c.mode, c.text, c.href, c.startPath], ["continue", "Next in Investments: How your money is split ›", "#/investments/allocation", false]);
  assert.doesNotMatch(c.text, /step \d+ of \d+/, "never 'step 2 of 8' on a page that is not a step (p13-continue-wording)");
  c = barFor(f, { page: "retirement/annuities", today: TD, topic: topic("retirement") });
  assert.equal(c.text, "Next in Retirement: How much to take out ›");
  // the last page of a topic: back to the plan, named by the step's own name, to the step's own address
  c = barFor(f, { page: "investments/crypto", today: TD, topic: topic("investments") });
  assert.deepEqual([c.text, c.href, c.startPath], [`Back to your plan: ${ps.next.name} ›`, ps.next.href, true]);
  assert.equal(c.text, "Back to your plan: Your month ›");
  c = barFor(f, { page: "system/methods", today: TD, topic: topic("system") });
  assert.equal(c.text, "Back to your plan: Your month ›");
  // the path's next step, reached another way: still said as the step it is
  c = barFor(f, { page: "cashflow/expenses", today: TD, topic: topic("cashflow") });
  assert.match(c.text, /^This is step \d of \d of your plan ›$/);
  // the first step (the basics) under way: back to the plan by the step's name too, one wording for the row (d1-P6, d1-G5);
  // the Dashboard's own button keeps "Continue your plan: Set your first goal"
  const pat = finishSetup("patLee", patLee(TD), TD);
  c = barFor(pat, { page: "investments/crypto", today: TD, topic: topic("investments") });
  assert.equal(c.text, "Back to your plan: Set your first goal ›");
  assert.equal(c.href, "#/goals/goals");
  // ... and on the page that step names, still the line that says so (never a link to itself)
  c = barFor(pat, { page: "goals/goals", today: TD, topic: topic("goals") });
  assert.equal(c.href, "#/goals/goals");
});

test("the path complete: Next in the topic, and the last page says Back to your plan ›", () => {
  const p = sam(TD); S.markAt(p, "done", TD); startGuide(p, PATH_ID, TD);
  for (const k of pathSummary(p, { today: TD }).parts.slice(1).map((x) => x.key)) passStep(p, k, TD);
  assert.ok(pathSummary(p, { today: TD }).complete);
  let c = barFor(p, { page: "investments/crypto", today: TD, topic: topic("investments") });
  assert.deepEqual([c.text, c.href], ["Back to your plan ›", "#/overview/plan"]);
  c = barFor(p, { page: "property/rent-vs-buy", today: TD, topic: topic("property") });
  assert.equal(c.text, "Next: Rental analysis ›", "a topic of several words is left out of the row (d1-P1)");
});

test("an empty plan: the one start on every page, Settings and Help too (d1-P9); the start hides the row beside the page's own", () => {
  const e = empty();
  for (const [page, g] of [["system/settings", "system"], ["system/help", "system"], ["system/assumptions", "system"], ["investments/holdings", "investments"], ["taxes/brackets", "taxes"], ["ai/reader", "ai"]]) {
    const c = barFor(e, { page, today: TD, topic: topic(g), off: ["system/docs"] });
    assert.deepEqual([c.text, c.href], ["Set up my plan ›", "#/overview/setup"], page);
  }
});

test("Import leads to the lines that wait to be sorted, when some wait (p11-path-next-wrong)", () => {
  const f = familyPlan(TD);
  f.transactions = [
    { id: "t1", date: "2026-11-01", payee: "Corner shop", amount: -12, accountId: f.accounts[0].id },
    { id: "t2", date: "2026-11-02", payee: "Corner shop", amount: -8, accountId: f.accounts[0].id },
    { id: "t3", date: "2026-11-03", payee: "Pay", amount: 900, category: "income", accountId: f.accounts[0].id },
  ];
  assert.deepEqual(importNext(f), { text: "Next: file the 2 transactions waiting ›", href: "#/transactions/categorize" });
  const c = barFor(f, { page: "transactions/import", today: TD, topic: topic("transactions") });
  assert.deepEqual([c.text, c.href], ["Next: file the 2 transactions waiting ›", "#/transactions/categorize"]);
  f.transactions[1].category = "groceries";
  assert.equal(importNext(f).text, "Next: file the 1 transaction waiting ›");
  assert.equal(importNext(f, { off: ["transactions/categorize"] }), null);
  for (const t of f.transactions) t.category = "groceries";
  assert.equal(importNext(f), null);
  // the Statement reader needs the PC: off on a phone
  assert.equal(barFor(f, { page: "transactions/import", today: TD, topic: topic("transactions"), off: ["transactions/statements"] }).text, "Next in Transactions: Categorize ›");
});

test("every usable page of every topic, four households: one row at most, never a link to the page itself, never 'step N of M' off the path", () => {
  const plans = { empty: empty(), sam: sam(TD), family: familyPlan(TD), pat: finishSetup("patLee", patLee(TD), TD) };
  for (const [name, plan] of Object.entries(plans)) {
    for (const m of MODS) {
      const key = `${m.group}/${m.id}`;
      if (m.status === "planned") continue;
      const b = barFor(plan, { page: key, today: TD, topic: topic(m.group), off: planned });
      if (!b || b.mode !== "continue" || !b.text) continue;
      const self = String(b.href).replace(/^#\//, "").split("?")[0] === key && !/[?&]guide=/.test(b.href);
      if (b.kind === "topic") assert.ok(!self, `${name} ${key}: a link to itself`);
      if (!/^This is step/.test(b.text)) assert.doesNotMatch(b.text, /step \d+ of \d+/, `${name} ${key}: ${b.text}`);
    }
  }
});

test("fix round: the row's words are plain, short where the topic is long, and wrap inside the row (d1-P1, d1-P5)", async () => {
  const live = new Set(MODS.filter((m) => m.status !== "planned").map((m) => `${m.group}/${m.id}`));
  for (const [k, v] of Object.entries(WAY_NAMES)) {
    assert.ok(live.has(k), `${k} is a page in use`);
    assert.notEqual(v, MODS.find((m) => `${m.group}/${m.id}` === k).title, `${k}: plain words, not its title again`);
    assert.ok(v.length <= 38, `${k}: "${v}" is short`);
  }
  assert.equal(wayName("investments/holdings", "Holdings"), "Holdings");
  assert.equal(topicWords({ title: "Investments" }, { name: "How your money is split" }), "Next in Investments: How your money is split ›");
  assert.equal(topicWords({ title: "Cash flow and budget" }, { name: "Bills and regular payments" }), "Next: Bills and regular payments ›");
  // every row a topic draws, four households: no letters-only abbreviation (IRMAA, HSA, FSA), at most 52 characters (two lines at 320 px Largest)
  const plans = { sam: sam(TD), family: familyPlan(TD), pat: finishSetup("patLee", patLee(TD), TD) };
  for (const [name, plan] of Object.entries(plans)) for (const m of MODS) {
    if (m.status === "planned") continue;
    const key = `${m.group}/${m.id}`;
    const b = barFor(plan, { page: key, today: TD, topic: topic(key), off: planned });
    if (!b || b.kind !== "topic") continue;
    assert.doesNotMatch(b.text, /\b[A-Z]{2,}\b/, `${name} ${key}: ${b.text}`);
    assert.ok(b.text.length <= 52, `${name} ${key}: ${b.text} (${b.text.length})`);
  }
  // the row's link shrinks and wraps inside its row, as the "You are on..." line does (never past the border at 320 px Largest)
  const fs = await import("node:fs");
  const frame = fs.readFileSync(new URL("../modules/overview/guide/frame.js", import.meta.url), "utf8");
  const rule = /\.gb-cont a \{([^}]*)\}/.exec(frame)?.[1] ?? "";
  for (const d of ["flex: 0 1 auto", "min-width: 0", "white-space: normal"]) assert.ok(rule.includes(d), `.gb-cont a has ${d}`);
});

test("fix round: Debts walks in Debt, first there (d1-P4); All pages is a directory, not a step of Overview (d1-P13)", () => {
  const f = familyPlan(TD);
  const t = topic("balance/liabilities");
  assert.equal(t.id, "debt");
  assert.equal(t.pages[0].key, "balance/liabilities");
  let c = barFor(f, { page: "balance/liabilities", today: TD, topic: t });
  assert.deepEqual([c.text, c.href], ["Next in Debt: Pay off debts ›", "#/debt/payoff"]);
  // inside Debt, Debts is never a next page (it is first)
  for (const p of t.pages) assert.notEqual(topicNext(p.key, t)?.key, "balance/liabilities", p.key);
  // All pages leads back to the plan, and is never the next page of Overview
  c = barFor(f, { page: "overview/pages", today: TD, topic: topic("overview/pages") });
  assert.equal(c.text, "Back to your plan: Your month ›");
  const ov = topic("overview");
  for (const p of ov.pages) assert.notEqual(topicNext(p.key, ov)?.key, "overview/pages", p.key);
});

// ---------------------------------------------------------------- b2-N1: a guess the page itself moved is said
import { ledgerMoves, mergeMoves, movedWords } from "../core/shell-words.js";
test("ledgerMoves: a guess the page wrote again in the same save is a move; new, dropped or re-keyed ones are not", () => {
  const before = { "debts[a].minPayment": { k: "debt.credit.payment", v: 70, u: "month" }, "expenses[g].amount": { k: "spend.groceries", v: 620, u: "month" }, "debts[b].rate": { k: "debt.credit.rate", v: 0.22 } };
  const after = { "debts[a].minPayment": { k: "debt.credit.payment", v: 40, u: "month" }, "expenses[g].amount": { k: "spend.groceries", v: 620, u: "month" }, "debts[b].rate": { k: "debt.other.rate", v: 0.1 }, "debts[c].minPayment": { k: "debt.credit.payment", v: 25 } };
  assert.deepEqual(ledgerMoves(before, after), [{ path: "debts[a].minPayment", k: "debt.credit.payment", from: 70, to: 40 }]);
  assert.deepEqual(ledgerMoves(null, after), []);
  assert.deepEqual(ledgerMoves(before, undefined), []);
  assert.deepEqual(ledgerMoves({ x: "bad" }, { x: { k: "a", v: 1 } }), []);
});
test("mergeMoves: settle's move and the ledger's are one; two saves of one guess say its first and last figure", () => {
  const m = { path: "p", k: "debt.credit.payment", from: 70, to: 40 };
  assert.deepEqual(mergeMoves([m], [{ ...m }]), [m]);
  assert.deepEqual(mergeMoves([m], [{ path: "p", k: "debt.credit.payment", from: 40, to: 60 }]), [{ path: "p", k: "debt.credit.payment", from: 70, to: 60 }]);
  // and the sentence the green line adds on the page that shows it
  const est = { "debt.credit.payment": { label: "Credit card payment a month", unit: "month", page: () => "#/balance/liabilities" } };
  assert.equal(movedWords(ledgerMoves({ p: { k: "debt.credit.payment", v: 70 } }, { p: { k: "debt.credit.payment", v: 40 } }), { estimators: est, page: "balance/liabilities" }),
    "Our guess for credit card payment went from $70 to $40 a month.");
  // fix round d1-P7: one "a month" for both figures; a rate keeps its own; a move the page's green line already says is not
  // said again (Debts says it in one sentence itself)
  const ra = { "debt.mortgage.rate": { label: "Mortgage interest rate", unit: "rate", page: "balance/liabilities" } };
  assert.equal(movedWords([{ k: "debt.mortgage.rate", from: 0.065, to: 0.0625 }], { estimators: ra, page: "balance/liabilities" }), "Our guess for mortgage interest rate went from 6.5% to 6.25%.");
  const page = "Saved Store card. Our guess for its payment went from $70 to $40 a month: type the real one when you have it.";
  assert.equal(movedWords([m], { estimators: est, page: "balance/liabilities", said: page }), "");
  assert.equal(movedWords([m], { estimators: est, page: "balance/liabilities", said: "Saved Store card." }), "Our guess for credit card payment went from $70 to $40 a month.");
});

test("d1-P7: Debts says a moved payment guess in one sentence; the shell says nothing while amounts are hidden (source check)", async () => {
  const { movedPayWords } = await import("../modules/balance/liabilities/view.js");
  assert.equal(movedPayWords("Store card", "$70", "$40"), "Saved Store card. Our guess for its payment went from $70 to $40 a month: type the real one when you have it.");
  const fs = await import("node:fs");
  const app = fs.readFileSync(new URL("../core/app.js", import.meta.url), "utf8");
  assert.ok(app.includes('const said = fmt.hidden() ? "" : movedWords(moved, {') && app.includes('said: okLine?.textContent ?? "" });'), "core/app.js");
  const view = fs.readFileSync(new URL("../modules/balance/liabilities/view.js", import.meta.url), "utf8");
  assert.match(view, /payMoved = [^;]*!fmt\.hidden\?\.\(\)/);
});

// ---------------------------------------------------------------- b2-P14: Debts under Debt on All pages and in Help too
import { directory } from "../modules/system/help/compute.js";
import fs from "node:fs";
test("Help's list of pages: Debt lists Debts first, as the menu does; Own and owe keeps it; a search lists it once", () => {
  const manifests = MODS.filter((m) => !m.builderOnly).map((m) => ({ group: m.group, id: m.id, title: m.title, purpose: m.purpose, status: m.status, placeholder: m.placeholder, order: m.order, enabled: true }));
  const d = directory(manifests, GROUPS);
  const debt = d.sections.find((s) => s.id === "debt"), own = d.sections.find((s) => s.id === "balance");
  assert.equal(debt.pages[0].key, "balance/liabilities");
  assert.equal(debt.pages[0].title, "Debts");
  assert.ok(own.pages.some((p) => p.key === "balance/liabilities"));
  const q = directory(manifests, GROUPS, "debts");
  assert.equal(q.results.filter((p) => p.key === "balance/liabilities").length, 1);
  // the section's count is its own pages (d1-P8: "Debt 9 pages" added up to 159 against All pages' 158)
  assert.equal(debt.pages.length - (debt.also ?? 0), MODS.filter((m) => m.group === "debt" && !m.builderOnly).length);
  assert.equal(directory(manifests, GROUPS.map(({ also, ...g }) => g)).sections.find((s) => s.id === "debt").also, undefined, "no field without `also`");
});
test("All pages: the Debt card lists Debts first by name, only while no word is typed (source check)", () => {
  const src = fs.readFileSync(new URL("../modules/overview/pages/view.js", import.meta.url), "utf8");
  assert.match(src, /g\.also \?\? \[\]/);
  assert.match(src, /const also = qq \|\|/);
  // its row says what the page is for, as every other row does (d1-P8)
  assert.match(src, /ui\.h\("div", \{ class: "t" \}, m\.title\), ui\.h\("div", \{ class: "d" \}, ALSO_LINE\[`\$\{m\.group\}\/\$\{m\.id\}`\] \?\? ""\)/);
  assert.match(src, /`\$\{shown\} pages\.`/, "the head line lost its words so the first view's count does not rise (fix round: two more for Debts' line)");
});

// ---------------------------------------------------------------- b2-G3 and b2-P15
import { twinWords, TWINS, PLAIN, bestMatches } from "../core/search.js";
import { JOURNEYS } from "../modules/overview/guide/journeys.js";
import { RESULT_ROWS } from "../modules/overview/guide/compute.js";
test("two pages titled Emergency fund say what each is in the menu; a title of its own says nothing more", () => {
  const offered = MODS.filter((m) => m.status !== "planned");
  const liq = offered.find((m) => m.group === "balance" && m.id === "liquidity"), goal = offered.find((m) => m.group === "goals" && m.id === "emergency-fund");
  assert.equal(liq.title, goal.title);
  const topicOf = (m) => GROUPS.find((g) => g.id === m.group).title;
  assert.equal(twinWords(liq, offered, topicOf), "how long it lasts");
  assert.equal(twinWords(goal, offered, topicOf), "your goal");
  assert.equal(twinWords(liq, offered.filter((m) => m !== goal), topicOf), "", "the goal page off: no words needed");
  assert.equal(twinWords(offered.find((m) => m.id === "holdings"), offered, topicOf), "");
  // every pair of offered pages with one title is told apart
  const seen = new Map();
  for (const m of offered) { const w = twinWords(m, offered, topicOf); const k = `${m.title} ${w}`; assert.ok(!seen.has(k), `${k} twice`); seen.set(k, m); }
  assert.ok(Object.keys(TWINS).every((k) => offered.some((m) => `${m.group}/${m.id}` === k)));
});
test("the yearly required withdrawal step has one short name everywhere it is written", () => {
  const step = JOURNEYS.find((j) => j.id === PATH_ID).steps.find((s) => s.key === "rmd");
  assert.equal(step.name, "Required withdrawals");
  assert.equal(RESULT_ROWS.find((r) => r.key === "rmd").name, "Required withdrawals");
  assert.ok(PLAIN["retirement/rmd"].includes("required withdrawals"));
  const offered = MODS.filter((m) => m.status !== "planned");
  const best = bestMatches(offered, "required withdrawals", { groupTitle: (m) => GROUPS.find((g) => g.id === m.group).title, groupAt: (m) => GROUPS.findIndex((g) => g.id === m.group) });
  assert.equal(`${best[0].group}/${best[0].id}`, "retirement/rmd");
});

// ---------------------------------------------------------------- p4-notsaved-no-save
import { KEPT, SAVES } from "../core/shell-words.js";
test("typing put back where nothing can be saved says 'Still here from last time.' and 'Clear it'; a saving form keeps its words", () => {
  assert.deepEqual({ ...KEPT }, { cue: "Not saved yet", undo: "Undo my typing", here: "Still here from last time.", clear: "Clear it" });
  // the buttons that decide it: a what-if's own buttons save nothing, a form's Add or Save does
  for (const b of ["See the answer", "Compare", "Work it out", "Open my payoff plan"]) assert.ok(!SAVES.test(b), b);
  for (const b of ["Add income", "Save changes", "Save these offers", "Update"]) assert.ok(SAVES.test(b), b);
  const src = fs.readFileSync(new URL("../core/place.js", import.meta.url), "utf8");
  assert.match(src, /keeps \? KEPT\.undo : KEPT\.clear/);
  assert.match(src, /const formSaves = \(f\) =>/);
  assert.doesNotMatch(src, /"Not saved yet\. "/, "the words live in core/shell-words.js KEPT");
});
