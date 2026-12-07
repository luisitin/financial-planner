// tests/uv-v6-checkin-agree.test.mjs -- usability track uv/v6 (2026-12-07, walk j7, the monthly check-in): the month's net worth is
// not saved from balances step 1 calls old (j7-nw-before-balances), finishing with steps open says so (j7-finish-unchecked), the
// bar says what it counts (p1-monthly-month-and-bar), and Update my balances says the balances' age, so the two pages agree.
import { test } from "node:test";
import assert from "node:assert/strict";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { renderPage, FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { firstCard } from "../qa/first-view-lib.mjs";
import { compute as checkIn, saveTotals } from "../modules/overview/monthly-review/compute.js";
import { compute as update, saveAll } from "../modules/balance/update/compute.js";

const STALE = "2026-12-07", FRESH = "2026-11-13";
const MR = new URL("../modules/overview/monthly-review/view.js", import.meta.url).href;
const BU = new URL("../modules/balance/update/view.js", import.meta.url).href;
const CO = { "balance/update": update };
const said = (r) => r.text().replace(/ /g, " ");
// the page keeps the month picked on this device between drawings: each drawing here names its month, as a step's back link does
const at = (month) => ({ route: { rest: [], query: { month } } });
const rowOf = (r, title) => r.root.all().find((e) => e.tagName === "LI" && /\bmr-step\b/.test(e.className) && textOf(e).includes(title));

test("(a) balances old: step 2 is to do but no button; it opens Update my balances, whose save finishes steps 1 and 2", async () => {
  const plan = familyPlan(FRESH);
  const d = checkIn(plan, { today: STALE });
  assert.equal(d.month, "2026-11");
  assert.deepEqual(d.steps.filter((s) => s.id === "balances" || s.id === "net-worth").map((s) => s.status), ["todo", "todo"]);
  const r = await renderPage(MR, plan, STALE, at("2026-11"));
  assert.equal(r.root.querySelectorAll("button").filter((b) => b.classList.contains("mr-row")).length, 0, "no row saves in place");
  const li = rowOf(r, "Save the month's net worth");
  assert.match(textOf(li), /Save the month's net worth Saved along with the balances in the step above\./);
  assert.doesNotMatch(textOf(li), /Tap to save them/);
  assert.equal(li.querySelector("a").getAttribute("href"), "#/balance/update?from=review&review=2026-11");
  // the hero is as it was: two things, the filled way on is the balances
  assert.match(said(r), /2 things left to do\./);
  assert.ok(r.root.all().some((e) => e.tagName === "A" && e.className === "btn" && textOf(e) === "Next: Update the balances ›"));
  // Save all balances with every box as it is
  const draft = structuredClone(plan);
  const typed = Object.fromEntries(update(draft, { today: STALE }).rows.map((x) => [x.id, x.balance]));
  assert.ok(saveAll(draft, typed, STALE).saved > 0);
  const after = checkIn(draft, { today: STALE });
  assert.deepEqual(after.steps.filter((s) => s.id === "balances" || s.id === "net-worth").map((s) => s.status), ["done", "done"]);
});

test("(b) balances fresh: the row still saves in place, its green line and Undo unchanged", async () => {
  const r = await renderPage(MR, familyPlan(FRESH), FRESH, at("2026-10"));
  const btn = r.root.querySelectorAll("button").filter((b) => b.classList.contains("mr-row"));
  assert.equal(btn.length, 1);
  assert.match(textOf(btn[0]), /Today's totals: \$287,100\. Tap to save them\./);
  btn[0].click();
  assert.equal(r.saved.length, 1);
  const r2 = await renderPage(MR, r.saved[0], FRESH, at("2026-10"));
  const n = r2.root.all().find((e) => /\bnotice\b/.test(e.className));
  assert.match(textOf(n), /^Saved: \$287,100 on 11\/13\/2026\. Undo$/);
});

test("(c) finishing November with steps 1 and 2 open says so on the button and in the green line; with none open, the old words", async () => {
  const plan = familyPlan(FRESH);
  const r = await renderPage(MR, plan, STALE, at("2026-11"));
  const fin = r.root.all().find((e) => e.tagName === "BUTTON" && /^Finish/.test(textOf(e)));
  assert.equal(textOf(fin), "Finish with 2 steps left");
  assert.match(fin.className, /secondary/);
  fin.click();
  assert.equal(r.saved.length, 1);
  const r2 = await renderPage(MR, r.saved[0], STALE, at("2026-11"));
  assert.match(said(r2), /November check-in finished, with 2 steps not done: update the balances, save the month's net worth\. Undo/);
  // October with the totals saved: nothing to do is open
  const done = familyPlan(FRESH); saveTotals(done, FRESH);
  assert.equal(checkIn(done, { today: FRESH }).todo - checkIn(done, { today: FRESH }).done, 0);
  const r3 = await renderPage(MR, done, FRESH, at("2026-10"));
  const fin3 = r3.root.all().find((e) => e.tagName === "BUTTON" && /^Finish/.test(textOf(e)));
  assert.equal(textOf(fin3), "Finish the October check-in");
  fin3.click();
  const r4 = await renderPage(MR, r3.saved[0], FRESH, at("2026-10"));
  assert.match(said(r4), /October check-in finished\. Undo/);
  assert.doesNotMatch(said(r4), /not done/);
});

test("(d) the bar says what it counts, in the same counts it draws", async () => {
  const plan = familyPlan(FRESH);
  const d = checkIn(plan, { today: STALE });
  const r = await renderPage(MR, plan, STALE, at("2026-11"));
  const all = d.todo + d.lookTotal, done = d.done + (d.lookTotal - d.lookLeft);
  assert.equal(done, 0);
  const line = r.root.all().find((e) => /\bmr-count\b/.test(e.className));
  assert.equal(textOf(line), `0 of ${all} done`);
  // under the bar, in the hero
  assert.ok(line.closest(".hero"));
  const hero = firstCard(r.root);
  assert.ok(hero.words <= 40, `${hero.words} words in the first card`);
});

test("(e) the two pages agree: old balances are never 'from the last month' beside a check-in that calls them old", async () => {
  const plan = familyPlan(FRESH);
  const step = checkIn(plan, { today: STALE }).steps.find((s) => s.id === "balances");
  assert.match(step.detail, /^10 of 10 are more than three weeks old/);
  const r = await renderPage(BU, plan, STALE, { computeOf: CO });
  assert.equal(textOf(r.root.querySelector("h1")), "All 10 balances were last updated 24 days ago.");
  assert.doesNotMatch(said(r), /from the last month/);
  // each household, from the same r.days its rows' "updated ..." words use
  const cases = [[familyPlan(FRESH), "All 10 balances were updated today.", "updated today"],
    [renterDebtPlan(), "All 8 balances were last updated 7 days ago.", "updated 7 days ago"],
    [retiredCouplePlan(), "All 6 balances were last updated about 2 months ago.", "updated about 2 months ago"]];
  for (const [p, h1, row] of cases) {
    const x = await renderPage(BU, p, FRESH, { computeOf: CO });
    assert.equal(textOf(x.root.querySelector("h1")), h1);
    const n = update(migrate(structuredClone(p)), { today: FRESH }).count;
    const rows = x.root.all().filter((e) => /\bbu-row\b/.test(e.className));
    assert.equal(rows.length, n);
    for (const el of rows) assert.ok(textOf(el).includes(row), `${h1}: ${textOf(el)}`);
  }
  // a small plan: mixed ages, one account, some and all undated
  const acct = (id, asOf) => ({ id, name: `Account ${id}`, type: "checking", balance: 100, ...(asOf ? { asOf } : {}), history: [] });
  const of = (accounts) => ({ ...emptyPlan(), accounts });
  const h1Of = async (p) => textOf((await renderPage(BU, p, FRESH, { computeOf: CO })).root.querySelector("h1"));
  assert.equal(await h1Of(of([acct("a", "2026-11-13"), acct("b", "2026-10-20")])), "Your balances were last updated between today and 24 days ago.");
  assert.equal(await h1Of(of([acct("a", "2026-10-20")])), "Your balance was last updated 24 days ago.");
  assert.equal(await h1Of(of([acct("a", "2026-11-13")])), "Your balance was updated today.");
  assert.equal(await h1Of(of([acct("a", "2026-11-13"), acct("b"), acct("c")])), "2 of your balances have no date yet.");
  assert.equal(await h1Of(of([acct("b"), acct("c")])), "Your balances have no date yet.");
});

test("(f) Update my balances: a short first card, one filled button, a notice that counts every box, and the empty plan", async () => {
  const ui = await import("../core/ui/dom.js");
  const fmt = await import("../core/format.js");
  const { render } = await import(BU);
  const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && !/\b(secondary|chip)\b/.test(e.className) && !e.closest("details:not([open])") && e.style?.display !== "none");
  for (const p of [familyPlan(FRESH), renterDebtPlan(), retiredCouplePlan()]) {
    const r = await renderPage(BU, p, FRESH, { computeOf: CO });
    const fc = firstCard(r.root);
    assert.ok(fc.words <= 40, `${fc.words} words under ${fc.heading}`);
    assert.deepEqual(filled(r.root).map((e) => textOf(e)), ["Save all balances"]);
  }
  // one box emptied, Save: the notice's parts add up to the 10 balances
  const x = { plan: migrate(familyPlan(FRESH)) };
  x.draw = () => { x.root = new FakeElement("main"); render(x.root, { ui, fmt: { ...fmt, today: () => STALE }, plan: x.plan, route: { rest: [] },
    computeOf: (k, pr = {}) => (k === "balance/update" ? update(x.plan, { today: STALE, ...pr }) : null),
    store: { get: () => x.plan, update: (fn) => { const d = structuredClone(x.plan); fn(d); x.plan = d; } } }); };
  x.draw();
  const boxes = x.root.all().filter((e) => e.tagName === "INPUT");
  assert.equal(boxes.length, 10);
  boxes[0].value = "";
  x.root.all().find((e) => e.tagName === "FORM").dispatch("submit");
  x.draw();
  const note = textOf(x.root.all().find((e) => /\bnotice\b/.test(e.className))).replace(/ /g, " ");
  const m = /^Balances saved for today: (.*?)\. Net worth is/.exec(note);
  assert.ok(m, note);
  assert.match(m[1], /1 left empty and kept as it was$/);
  const sum = [...m[1].matchAll(/(\d+) (changed|still right|left empty|typing mistakes? fixed)/g)].reduce((t, y) => t + Number(y[1]), 0);
  assert.equal(sum, 10, m[1]);
  // no account yet
  const e = await renderPage(BU, emptyPlan(), FRESH, { computeOf: CO });
  assert.equal(textOf(e.root.querySelector("h1")), "No accounts to update yet.");
  assert.match(said(e), /Add your accounts first: checking, savings, retirement, the mortgage and cards; then this page updates every balance in one go\./);
  assert.deepEqual(filled(e.root).map((y) => textOf(y)), ["Set up my plan"]);
});
