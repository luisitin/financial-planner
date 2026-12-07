// tests/uu-u3-budget-arrival.test.mjs -- usability batch uu, track u3: Budget from the monthly check-in (j7-budget-compare,
// j7-month-mismatch, p2-budget-empty-heading, p2-empty-intros-jargon, kit j77 item 1).
// One heading for the page in every state; the start from Expenses also leads with a bank file that holds no whole month;
// the month the check-in carries (review=YYYY-MM) is the month drawn; a new envelope starts on a blank kind of spending;
// "More on this" says the page each row opens.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { withBankLines } from "../qa/fixtures/bank-lines.mjs";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import * as kit from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { compute as nba } from "../modules/overview/next-best-action/compute.js";
import { compute } from "../modules/cashflow/budget/compute.js";
import { EXP_HEAD } from "../modules/cashflow/budget/view.js";
import { firstCard } from "../qa/first-view-lib.mjs";

const T = "2026-12-07";
let fresh = 0;
/** The page drawn as the shell draws it: a redraw after a save or a pick keeps the same route. Each call loads its own copy
 * of view.js, so a month picked in one test never reaches another (the page keeps it in module state). */
async function page(plan0, { today = T, query = {}, said = null } = {}) {
  const { render } = await import(`../modules/cashflow/budget/view.js?u3=${++fresh}`);
  let plan = migrate(structuredClone(plan0));
  const route = { group: "cashflow", id: "budget", rest: [], query };
  const s = { saved: [], root: null };
  const ui = said ? { ...kit, fieldError: (box, text) => { said.push([box, text]); return false; } } : kit;
  const ctx = () => ({ ui, fmt: { ...fmt, today: () => today }, plan, route,
    store: { get: () => plan, update: (fn) => { const d = structuredClone(plan); fn(d); s.saved.push(d); plan = d; draw(); } },
    computeOf: (key, params = {}) => (key === "overview/next-best-action" ? nba(plan, { today, ...params }) : null),
    redraw: () => draw() });
  const draw = () => { s.root = new FakeElement("main"); render(s.root, ctx()); };
  draw();
  return s;
}
const all = (el) => [el, ...el.all()];
const h1Of = (root) => textOf(all(root).find((e) => e.tagName === "H1"));
const heroOf = (root) => all(root).find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className));
const monthBox = (root) => all(root).find((e) => e.tagName === "SELECT" && !e.getAttribute("name"));
const filled = (root) => all(root).filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && !/secondary|chip|danger|small|ghost|link/.test(e.className) && !e.closest("details"));
const cardTitled = (root, title) => all(root).find((e) => e.tagName === "SECTION" && textOf(e.querySelector("h2") ?? { childNodes: [] }) === title);
/** The walk's household: the Expenses page typed, a bank file from 2026-08-12 to 2026-09-02 (no whole month), no envelope. */
const walkPlan = () => { const p = withBankLines(familyPlan(T)); p.transactions = p.transactions.filter((t) => t.date >= "2026-08-12" && t.date <= "2026-09-02"); p.budgets = []; return p; };

test("E0, nothing yet: one heading, what an envelope is, two outlined ways in, the open form's Add envelope the one filled button", async () => {
  const said = [];
  const s = await page(emptyPlan(), { said });
  assert.equal(h1Of(s.root), "Give each kind of spending a limit.");
  const hero = heroOf(s.root);
  // the first-view check's count: the words under the headline before the first button (S19, at most 40)
  const fc = firstCard(s.root);
  assert.ok(fc.words <= 40, `${fc.words} words: ${fc.text}`);
  assert.match(textOf(hero), /An envelope is the amount for one kind of spending each month/);
  assert.deepEqual(hero.all().filter((e) => e.tagName === "A").map((a) => [textOf(a), a.getAttribute("href"), a.className]),
    [["Type what you spend", "#/cashflow/expenses", "btn secondary"], ["Import a bank file", "#/transactions/import", "btn secondary"]]);
  assert.deepEqual(filled(s.root).map(textOf), ["Add envelope"]);
  // the kind of spending starts blank; Add with it blank saves nothing and says so at the box
  const box = s.root.querySelector('[name="category"]');
  assert.equal(box.value, "");
  assert.equal(textOf(box.all().find((o) => o.tagName === "OPTION")), "Pick a kind of spending");
  s.root.querySelector('[name="amount"]').value = "200";
  const form = box.closest("form");
  form.reset = () => {};   // (the stand-in DOM has no form reset)
  form.dispatch("submit");
  assert.equal(s.saved.length, 0);
  assert.deepEqual(said.map(([b, t]) => [b === box, t]), [[true, "Pick a kind of spending first."]]);
  // picked, it saves
  box.value = "groceries";
  form.dispatch("submit");
  assert.equal(s.saved.length, 1);
  assert.equal(s.saved[0].budgets[0].category, "groceries");
});

test("the blank start never reaches the edit form or a row's Add envelope", async () => {
  const p = emptyPlan(); p.budgets.push({ id: "b1", category: "dining", amount: 300, period: "monthly", rollover: false });
  const s = await page(p);
  all(s.root).find((e) => e.tagName === "LI" && e.getAttribute("role") === "button").click();
  const box = s.root.querySelector('[name="category"]');
  assert.equal(box.value, "dining");
  assert.ok(!box.all().some((o) => textOf(o) === "Pick a kind of spending"));
  // a row of spending with no envelope prefills its kind
  const q = await page(withBankLines(familyPlan("2026-10-20")), { today: "2026-10-20", query: { month: "2026-10" } });
  const add = all(q.root).find((e) => e.tagName === "BUTTON" && textOf(e) === "Add envelope" && /small/.test(e.className));
  assert.ok(add);
  add.click();
  assert.notEqual(q.root.querySelector('[name="category"]').value, "");
});

test("E1, the walk's household from the check-in: the start from Expenses leads, November drawn, why nothing is suggested in its card", async () => {
  const p = walkPlan();
  const d = compute(p, { today: T });
  assert.deepEqual([d.hasData, d.suggestions.length, d.suggestFrom.length, d.fromExpenses.length], [true, 0, 0, 12]);
  const s = await page(p, { query: { month: "2026-11", from: "review", review: "2026-11" } });
  assert.equal(h1Of(s.root), EXP_HEAD);
  assert.deepEqual(filled(s.root).map(textOf), ["Use these as my budget"]);
  assert.equal(monthBox(s.root).value, "2026-11");
  const card = cardTitled(s.root, "What becomes your budget");
  assert.match(textOf(card), /^What becomes your budget Your bank files have no whole month to suggest amounts from yet; they cover 8\/12\/2026 to 9\/2\/2026\./);
  assert.doesNotMatch(textOf(heroOf(s.root)), /no whole month/);
  // today's month, where the file stops days ago: nothing to have spent against, so no "Spent so far" line in the hero
  assert.equal(compute(p, { today: T }).stale, true);
  const now = await page(p);
  assert.equal(monthBox(now.root).value, "2026-12");
  assert.doesNotMatch(textOf(heroOf(now.root)), /Spent so far comes from your bank files/);
});

test("one whole month and one suggestion: the Expenses page is not offered, so no 'no whole month' line anywhere", async () => {
  const p = walkPlan();
  // one whole month of one kind of spending, so suggestFrom is not empty
  const t0 = p.transactions.find((t) => t.amount < 0 && t.category && t.category !== "transfer");
  for (let day = 1; day <= 30; day += 3) p.transactions.push({ ...t0, id: `u3-${day}`, date: `2026-11-${String(day).padStart(2, "0")}` });
  const d = compute(p, { today: T });
  assert.deepEqual([d.suggestions.length, d.suggestFrom, d.fromExpenses.length], [1, ["2026-11"], 0]);
  const s = await page(p);
  assert.equal(h1Of(s.root), EXP_HEAD);
  assert.equal(cardTitled(s.root, "What becomes your budget"), undefined);
  assert.doesNotMatch(textOf(s.root), /no whole month/);
  assert.match(textOf(heroOf(s.root)), /Suggestions below are the average of your last whole month of real spending\./);
});

test("E2, a bank file and nothing typed: the heading, why nothing is suggested, what an envelope is by the form", async () => {
  const p = walkPlan(); p.expenses = []; p.debts = [];
  const s = await page(p);
  assert.equal(h1Of(s.root), EXP_HEAD);
  assert.match(textOf(heroOf(s.root)), /^Give each kind of spending a limit\. Suggestions need at least one whole month in your bank files; yours cover 8\/12\/2026 to 9\/2\/2026\./);
  assert.doesNotMatch(textOf(heroOf(s.root)), /Spent so far comes from your bank files|An envelope is/);
  assert.match(textOf(s.root), /An envelope is the amount for one kind of spending each month; this page shows what is spent, what is left and whether you are on pace\. Add an envelope/);
  assert.deepEqual(filled(s.root).map(textOf), ["Add envelope"]);
});

test("the month on arrival: review= alone opens on that month; one older than six months back is offered in the box", async () => {
  const p = walkPlan();
  const s = await page(p, { query: { review: "2026-11" } });
  assert.equal(monthBox(s.root).value, "2026-11");
  const old = await page(p, { query: { review: "2026-03" } });
  const box = monthBox(old.root);
  assert.equal(box.value, "2026-03");
  assert.deepEqual(box.all().filter((o) => o.tagName === "OPTION").map((o) => o.getAttribute("value")), ["2026-12", "2026-11", "2026-10", "2026-09", "2026-08", "2026-07", "2026-03"]);
  // ?month= wins over review=
  assert.equal(monthBox((await page(p, { query: { month: "2026-10", review: "2026-11" } })).root).value, "2026-10");
});

test("E4, envelopes and a bank file, from the check-in's October: the answer for October leads", async () => {
  const today = "2026-11-13";
  const p = withBankLines(familyPlan(today));
  p.budgets = [];
  for (const sg of compute(p, { today }).suggestions) p.budgets.push({ id: `b-${sg.category}`, category: sg.category, amount: sg.average, period: "monthly", rollover: false });
  assert.ok(p.budgets.length > 1);
  const s = await page(p, { today, query: { review: "2026-10" } });
  assert.match(h1Of(s.root), /^Your envelopes went \$[\d,]+ over in October\.$|^\$[\d,]+ was left in your envelopes in October\.$/);
  assert.equal(monthBox(s.root).value, "2026-10");
});

test("More on this: each row says its page; the money's page opens on the month drawn and keeps the check-in's month", async () => {
  const links = (root) => all(all(root).find((e) => e.dataset?.links !== undefined)).filter((e) => e.tagName === "A").map((a) => [textOf(a), a.getAttribute("href")]);
  const s = await page(walkPlan(), { query: { month: "2026-11", from: "review", review: "2026-11" } });
  assert.deepEqual(links(s.root), [
    ["Where did my money go this month? Where the money goes ›", "#/cashflow/spending?month=2026-11&from=review&review=2026-11"],
    ["What do my once-a-year costs need each month? Irregular expenses ›", "#/cashflow/sinking-funds"],
    ["Would one simple rule be easier? Budget (50/30/20) ›", "#/cashflow/budget-percent"]]);
  assert.equal(links((await page(walkPlan())).root)[0][1], "#/cashflow/spending?month=2026-12");
});

test("a month picked here stays picked after a redraw and a save, though the route carried review=", async () => {
  const s = await page(walkPlan(), { query: { from: "review", review: "2026-11" } });
  assert.equal(monthBox(s.root).value, "2026-11");
  const box = monthBox(s.root);
  box.value = "2026-09";
  box.dispatch("change");
  assert.equal(monthBox(s.root).value, "2026-09");
  all(s.root).find((e) => e.tagName === "BUTTON" && textOf(e) === "Use these as my budget").click();
  assert.equal(s.saved.length, 1);
  assert.equal(monthBox(s.root).value, "2026-09", "the save's redraw keeps the month picked");
});
