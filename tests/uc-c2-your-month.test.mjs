// tests/uc-c2-your-month.test.mjs -- usability batch uc, track c2 "Your month" (Income and Expenses), 2026-11-26.
// Every changed behaviour and sentence of the ten items, on the invented households in qa/fixtures. No compute.js changed in
// this track: the figures are compute's own (git diff 0ab3d75 -- '*compute.js' is empty).
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute } from "../modules/cashflow/expenses/compute.js";
import { debtLines, linesTotal, totalWords, notNowWords, rowWords } from "../modules/cashflow/expenses/view.js";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import * as P from "../qa/fixtures/setup-personas.mjs";
import { migrate } from "../core/schema/migrate.js";
import * as fmt from "../core/format.js";

const T = "2026-11-29";
const money = (v) => fmt.money(v, "USD");
const persona = (n) => (P.finishSetup ? P.finishSetup(n, P[n](T), T) : P[n](T));
export const HOUSEHOLDS = () => ({ family: familyPlan(T), renterDebt: renterDebtPlan(), sam: persona("sam"), patLee: persona("patLee"), samMid: P.sam(T), jordan: persona("jordan"), ruth: persona("ruth") });

// ---- item 1 (j2-F18, p2-expenses-total-not-list): the list adds up to the headline -----------------------------------------
test("item 1: the rows counted this month and the Debts rows add up to the headline, for every invented household", () => {
  for (const [who, p0] of Object.entries(HOUSEHOLDS())) {
    const p = migrate(structuredClone(p0)), d = compute(p, { today: T });
    const debts = debtLines(p, d);
    const listed = d.items.filter((x) => x.active && x.period !== "once").reduce((t, x) => t + x.monthly, 0) + debts.reduce((t, x) => t + x.monthly, 0);
    assert.ok(Math.abs(listed - d.monthly) < 0.01, `${who}: rows ${listed} vs headline ${d.monthly}`);
    assert.equal(linesTotal(d, debts).monthly, d.monthly, who);
  }
});
test("item 1: renterDebt's card and car payments are rows 'from your Debts page'; the total line says the headline", () => {
  const p = migrate(renterDebtPlan()), d = compute(p, { today: T });
  const rows = debtLines(p, d);
  assert.ok(rows.length >= 1, "the payments kept only on Debts are rows");
  assert.ok(rows.every((x) => x.monthly > 0 && x.name));
  const t = linesTotal(d, rows);
  assert.equal(totalWords(t, money), `${t.lines} lines add up to ${money(d.monthly)} a month`);
  // (c2-P12: one short sentence; the rows not counted on their own quiet line)
  assert.equal(totalWords({ lines: 13, monthly: 5826, notNow: [{}] }, money), "13 lines add up to $5,826 a month");
  assert.equal(totalWords({ lines: 1, monthly: 400, notNow: [] }, money), "1 line adds up to $400 a month");
  assert.equal(notNowWords([{ name: "Daycare", ended: true }]), "Daycare has ended and is not counted.");
  assert.equal(notNowWords([{ name: "Daycare", ended: true }, { name: "School trip", period: "once" }, { name: "Gym", upcoming: true }]),
    "Not counted in the month: Daycare (ended), School trip (one time) and Gym (not started yet).");
  assert.equal(notNowWords([]), "");
});
test("item 1: a Debts amount counted without a name (a filed loan line covers part) is one row 'Other loan payments'", () => {
  const rows = debtLines({ accounts: [], debts: [] }, { fromDebts: [], debtFromDebts: 120 });
  assert.deepEqual(rows.map((x) => [x.name, x.monthly]), [["Other loan payments", 120]]);
  assert.deepEqual(debtLines({}, { fromDebts: [], debtFromDebts: 0 }), []);
});

// a page drawn with the real kit on the fake DOM (as the module tests do)
export function drawPage(viewMod, plan0, { today = T, update = null, route = { query: {}, rest: [] } } = {}) {
  FakeElement.prototype.reset ??= function () {};
  // (ui.openUnder asks for the row's parentElement, which the stand-in DOM spells parentNode)
  if (!("parentElement" in FakeElement.prototype)) Object.defineProperty(FakeElement.prototype, "parentElement", { get() { return this.parentNode instanceof FakeElement ? this.parentNode : null; } });
  const p = migrate(structuredClone(plan0)), root = new FakeElement("main");
  let next = null;
  const store = { get: () => p, update: (fn) => { next = structuredClone(p); fn(next); update?.(next); } };
  viewMod.render(root, { ui, fmt: { ...fmt, today: () => today }, plan: p, modules: new Map(), route, go() {}, announce() {}, computeOf: () => null, store });
  return { root, plan: p, text: () => textOf(root).replace(/\s+/g, " "), next: () => next };
}

// ---- item 7 (j1-expenses-step): a row says its name, the amount on the right, and only what is new ---------------------------
test("item 7: the line under a bill says only what is new", () => {
  const m = (v) => money(v), dt = (x) => x;
  assert.equal(rowWords({ period: "monthly", amount: 400 }, { money: m }), "", "a typed monthly bill: nothing under its name");
  assert.equal(rowWords({ period: "monthly", amount: 400 }, { ours: true, anyOurs: true, money: m }), "our guess: tap to type yours");
  assert.equal(rowWords({ period: "monthly", amount: 400 }, { ours: true, bank: true, money: m }), "from your bank files: tap to type yours");
  assert.equal(rowWords({ period: "monthly", amount: 400 }, { anyOurs: true, money: m }), "you typed this");
  assert.equal(rowWords({ period: "weekly", periodLabel: "Every week", amount: 220 }, { money: m }), "$220 a week", "c2-P10: how often said one way");
  assert.equal(rowWords({ period: "monthly", amount: 350, essential: false, active: true }, { money: m }), "could be cut", "c2-P7: the rows the tile adds up");
  assert.equal(rowWords({ period: "monthly", amount: 350, essential: false, active: false, ended: true, endDate: "x" }, { money: m, date: (v) => v }), "ended x");
  assert.equal(rowWords({ period: "once", periodLabel: "One time only", amount: 8000 }, { money: m }), "", "a one-time amount is on the right already");
  assert.equal(rowWords({ period: "monthly", amount: 1150, ended: true, endDate: "2026-08-31" }, { money: m, date: dt }), "ended 2026-08-31");
});
test("item 7: on the family's page no row repeats its kind or amount, and 'Next year about' is inside How this is worked out", async () => {
  const V = await import("../modules/cashflow/expenses/view.js");
  const S = drawPage(V, familyPlan(T));
  const list = S.root.querySelector(".ex-list");
  assert.doesNotMatch(textOf(list), /Rent or mortgage|a bill you have to pay|Edit ›|every week/);
  assert.match(textOf(list), /Groceries ?\$220 a week/);
  // c2-P7: "could be cut" on exactly the rows the tile adds up, a ">" on every row that opens a form here
  const billRows = list.all().filter((e) => e.tagName === "LI" && e.getAttribute("role") === "button");
  const cut = billRows.filter((e) => /could be cut/.test(textOf(e))).map((e) => e.querySelector(".t") ? textOf(e.querySelector(".t")) : "");
  const d = compute(S.plan, { today: T });
  assert.deepEqual(cut.sort(), d.items.filter((x) => x.active && x.essential === false).map((x) => x.name).sort());
  assert.ok(billRows.every((e) => e.querySelector(".ex-chev")), "every bill row has its >");
  // c2-P12: an ended row says it once, by its date, and the total line says it is not counted
  const daycare = billRows.find((e) => /Daycare/.test(textOf(e)));
  assert.equal((textOf(daycare).match(/ended/g) ?? []).length, 1);
  assert.match(textOf(list), /13 lines add up to \$5,826 a month ?Daycare has ended and is not counted\./);
  const how = S.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how");
  assert.ok(how && !how.open, "a shut 'How this is worked out'");
  assert.match(textOf(how), /How this is worked out/);
  assert.match(textOf(how), /Next year about \$[\d,]+ once prices rise\./);
  const outside = S.root.all().filter((e) => e.tagName === "P" && /once prices rise/.test(textOf(e)) && !how.all().includes(e));
  assert.equal(outside.length, 0, "not on the first view any more");
});

// ---- item 10 (p2-three-meanings-of-bills, j2-F02): one vocabulary on Expenses ------------------------------------------------
test("item 10: the tiles say 'Going out each month', 'Must-pay bills' and 'Could be cut', each 'a month'; the one-number row gives one total", async () => {
  const V = await import("../modules/cashflow/expenses/view.js");
  const S = drawPage(V, renterDebtPlan());
  const t = S.text();
  // (uw-w6, 2026-12-07: the top tile became the answer "$X goes out each month."; the two tiles in the list's part stay)
  assert.match(t, /\$[\d,]+ goes out each month\./);
  for (const w of ["Must-pay bills", "a month, the ones that cannot wait", "a month, nice to have but not needed", "Just one number"]) assert.ok(t.includes(w), w);
  for (const w of ["Per month", "per month", "Bills you have to pay", "Set your month in one number"]) assert.ok(!t.includes(w), w);
  const month = S.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "month");
  assert.match(textOf(month), /Give one total instead of bill by bill/);
});

// ---- item 5 (p2-edit-form-far-and-long, j2-F15): the form opens under the tapped row, short, the rest folded ----------------
import { expenseMoreWords, incomeMoreWords, guessCategory, PERIOD_CHIPS } from "../modules/cashflow/expenses/short-form.js";
const shown = (f) => f.all().filter((e) => /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && !e.closest(".form-more") && e.style.display !== "none");
test("item 5: tapping Eating out opens its short form right under its row; the rest waits under More details (optional)", async () => {
  const V = await import("../modules/cashflow/expenses/view.js");
  const S = drawPage(V, familyPlan(T));
  const li = S.root.querySelector(".ex-list").all().find((e) => e.tagName === "LI" && /^.?.?Eating out/.test(textOf(e).trim().replace(/^\S+\s*/, "")));
  assert.ok(li, "the Eating out row");
  li.click();
  const holder = li.parentNode.childNodes[li.parentNode.childNodes.indexOf(li) + 1];
  assert.ok(holder.classList.contains("rec-form"), "the form is the next thing after the row");
  const f = holder.querySelector("form");
  assert.deepEqual(shown(f).map((e) => e.getAttribute("name")), ["name", "amount", "category", "essential"], "four boxes, How often as chips");
  assert.deepEqual(f.querySelector(".chips").all().filter((e) => e.tagName === "BUTTON").map((b) => textOf(b)), [...PERIOD_CHIPS.map(([, l]) => l), "Other"]);
  const more = f.querySelector(".form-more");
  assert.match(textOf(more), /More details \(optional\)/);
  assert.deepEqual(more.all().filter((e) => e.tagName === "INPUT").map((e) => e.getAttribute("name")), ["inflates", "startDate", "endDate"]);
  assert.equal(S.root.querySelector(".ex-list").all().filter((e) => e.tagName === "FORM").length, 1, "one form open in the list");
});
test("item 5: the folded part's line says what it holds when it is not the usual; a bill's kind is guessed from its name", () => {
  assert.equal(expenseMoreWords({ inflates: true }), "");
  assert.equal(expenseMoreWords({ inflates: false, endDate: "8/31/2027" }), "stays the same, ends 8/31/2027");
  const people = [{ id: "a", name: "Ana" }, { id: "b", name: "Bo" }];
  // (whose it is is in the first view now: c2-P3)
  assert.equal(incomeMoreWords({ personId: "b", growth: 0.03 }, { people }), "raise 3% a year");
  assert.equal(incomeMoreWords({ personId: "a", taxable: false }), "not taxed");
  for (const [n, k] of [["Netflix", "subscriptions"], ["Swim lessons", "childcare"], ["Car insurance", "insurance"], ["Gas and tolls", "transport"], ["Rent", "housing"], ["Something", null]]) assert.equal(guessCategory(n), k, n);
});
test("item 5: Income opens Ana's salary under its row with name, kind, amount and How often first", async () => {
  const V = await import("../modules/cashflow/income/view.js");
  const S = drawPage(V, familyPlan(T));
  const li = S.root.all().find((e) => e.tagName === "LI" && e.getAttribute("role") === "button" && /Ana's salary/.test(textOf(e)));
  li.click();
  const f = li.parentNode.querySelector(".rec-form").querySelector("form");
  assert.deepEqual(shown(f).map((e) => e.getAttribute("name")), ["name", "type", "amount"]);
  // whose, as chips in the first view for a household of two (c2-P3)
  const whose = f.all().find((e) => e.getAttribute?.("aria-label") === "Whose");
  assert.deepEqual(whose.all().filter((e) => e.tagName === "BUTTON").map((b) => textOf(b)), ["Ana", "Bo", "Both of us"]);
  assert.match(textOf(f.querySelector(".form-more")), /More details \(optional\).*raise 3(\.0)?% a year/);
  assert.equal(f.querySelector(".form-more").open, true, "a raise typed: the fold is open with it");
});
test("c2-P3: Income's add form is short for a household of one and of two: More details stays shut, no Whose for one", async () => {
  const V = await import("../modules/cashflow/income/view.js");
  for (const [who, plan, whose] of [["sam", persona("sam"), false], ["family", familyPlan(T), true], ["patLee", persona("patLee"), true]]) {
    const L = live(V, plan);
    const root = L.draw();
    button(root, "+ Add another income").click();
    const f = root.all().filter((e) => e.tagName === "FORM").at(-1);
    assert.ok(f.querySelector(".form-more") && !f.querySelector(".form-more").open, `${who}: More details shut`);
    assert.equal(!!f.all().find((e) => e.getAttribute?.("name") === "personId"), whose, `${who}: Whose asked only for two or more`);
    // a plain row of a household of one: its form opens short too
    const row = root.all().find((e) => e.tagName === "LI" && e.getAttribute("role") === "button" && !/raise|\+\d/.test(textOf(e)));
    if (row) { row.click(); const g = row.parentNode.querySelector(".rec-form")?.querySelector("form"); if (g && !/starts|until|not taxed|%/.test(textOf(row))) assert.ok(!g.querySelector(".form-more")?.open, `${who}: ${textOf(row).slice(0, 30)} short`); }
  }
});
test("c2-P3: a household of one saves its income as the person's own without asking whose", async () => {
  const V = await import("../modules/cashflow/income/view.js");
  const p0 = persona("sam"), self = (p0.household?.people ?? []).find((p) => p.role === "self")?.id ?? (p0.household?.people ?? [])[0]?.id ?? "";
  const L = live(V, p0);
  const root = L.draw();
  button(root, "+ Add another income").click();
  const f = root.all().filter((e) => e.tagName === "FORM").at(-1);
  f.all().find((e) => e.getAttribute("name") === "name").value = "Tutoring";
  f.all().find((e) => e.getAttribute("name") === "amount").value = "350";
  f.dispatch("submit");
  const added = L.st.plan.income.find((x) => x.name === "Tutoring");
  assert.ok(added);
  assert.equal(added.personId, self);
});

// ---- items 3 and 8 (p2-remove-browser-dialog-no-undo, j2-F14, j2-F44): Remove at once with an Undo; the figure said back ------
import { savedWords } from "../modules/cashflow/expenses/short-form.js";
/** A page over a live store: every update replaces the plan, and draw() draws the page as the shell would after it. */
function live(viewMod, plan0) {
  const st = { plan: migrate(structuredClone(plan0)) };
  const store = { get: () => st.plan, update: (fn) => { const c = structuredClone(st.plan); fn(c); st.plan = c; } };
  let root = null;
  const draw = () => { root = new FakeElement("main"); viewMod.render(root, { ui, fmt: { ...fmt, today: () => T }, plan: st.plan, modules: new Map(), route: { query: {}, rest: [] }, go() {}, announce() {}, computeOf: () => null, store }); return root; };
  return { st, draw, root: () => root };
}
const button = (root, text) => root.all().find((e) => e.tagName === "BUTTON" && textOf(e).trim() === text);
test("item 8: the green line says the figure back", () => {
  assert.equal(savedWords("Eating out", "added", 150, "monthly", money), "Eating out added: $150 a month.");
  assert.equal(savedWords("Rent", "saved", 1200, "monthly", money), "Rent saved: $1,200 a month.");
  assert.equal(savedWords("Car insurance", "saved", 540, "quarterly", money), "Car insurance saved: $540 every three months.");
  assert.equal(savedWords("Swim lessons", "added", 500, "once", money), "Swim lessons added: $500 one time.");
});
for (const [page, list, name] of [["expenses", "expenses", "Eating out"], ["income", "income", "Weekend photography"]]) {
  test(`item 3: on ${page}, Remove ${name} takes it off at once (no pop-up); the green line where it stood has an Undo that puts it back exactly`, async () => {
    FakeElement.prototype.reset ??= function () {};
    if (!("parentElement" in FakeElement.prototype)) Object.defineProperty(FakeElement.prototype, "parentElement", { get() { return this.parentNode instanceof FakeElement ? this.parentNode : null; } });
    const V = await import(`../modules/cashflow/${page}/view.js`);
    const L = live(V, familyPlan(T));
    const before = structuredClone(L.st.plan[list]);
    const at = before.findIndex((x) => x.name === name);
    let root = L.draw();
    const row = root.all().find((e) => e.tagName === "LI" && e.getAttribute("role") === "button" && textOf(e).includes(name));
    row.click();
    const asked = []; globalThis.confirm = (q) => { asked.push(q); return true; };
    button(root, `Remove ${name}`).click();
    assert.equal(asked.length, 0, "no browser pop-up");
    assert.ok(!L.st.plan[list].some((x) => x.name === name), "removed at once");
    root = L.draw();
    const note = root.all().find((e) => e.classList.contains("notice") && textOf(e).startsWith(`${name} removed.`));
    assert.ok(note, "the green line");
    assert.ok(note.closest(".ex-note"), "drawn in the list, where the row stood");
    button(note, "Undo").click();
    assert.deepEqual(L.st.plan[list], before, "the row is back: same id, same place, same fields");
    assert.equal(L.st.plan[list][at].name, name);
    root = L.draw();
    assert.ok(textOf(root).includes(`${name} is back.`));
  });
}
test("item 8: saving Eating out at $300 says 'Eating out saved: $300 a month.' right under its row", async () => {
  const V = await import("../modules/cashflow/expenses/view.js");
  const L = live(V, familyPlan(T));
  let root = L.draw();
  root.all().find((e) => e.tagName === "LI" && e.getAttribute("role") === "button" && textOf(e).includes("Eating out")).click();
  const f = root.querySelector(".rec-form").querySelector("form");
  f.all().find((e) => e.getAttribute("name") === "amount").value = "300";
  f.dispatch("submit");
  root = L.draw();
  const note = root.all().find((e) => e.classList.contains("notice") && /Eating out saved: \$300 a month\./.test(textOf(e)));
  assert.ok(note && note.closest(".ex-note"));
  const li = note.closest(".ex-note"), ul = li.parentNode;
  assert.match(textOf(ul.childNodes[ul.childNodes.indexOf(li) - 1]), /Eating out/);
});

// ---- item 2 (p2-expenses-one-number-trap): "Just one number" says what it will do to typed bills before it writes ------------
import { oneNumberWords } from "../modules/cashflow/expenses/view.js";
test("item 2: one sentence with the real figures before anything is written", () => {
  const before = [{ id: "a", name: "Rent", amount: 1980, period: "monthly" }];
  const add = [...before, { id: "setup-x-shopping", name: "Shopping and everything else", amount: 3834, period: "monthly" }];
  assert.deepEqual(oneNumberWords(before, add, { mode: "left", amount: 1000, month: 9660, now: 5826, goals: 950, after: 50 }, money),
    { text: "Your spending adds up to $5,826 a month. To leave $1,000 a month, we add one line, Shopping and everything else, of $3,834 a month. Your goals take $950 of it, so the top of the page will say $50 left over.", button: "Add that line" });
  assert.equal(oneNumberWords(before, add, { mode: "spend", amount: 9660, month: 9660, now: 5826, goals: 0 }, money).text,
    "Your spending adds up to $5,826 a month. To make your month $9,660 in all, we add one line, Shopping and everything else, of $3,834 a month.");
  const changed = [{ id: "a", name: "Rent", amount: 1980, period: "monthly" }, { id: "b", name: "Groceries", amount: 500, period: "monthly" }, { id: "c", name: "Fun", amount: 90, period: "monthly" }];
  const after = [changed[0], { ...changed[1], amount: 420 }, { ...changed[2], amount: 70 }];
  assert.deepEqual(oneNumberWords(changed, after, { mode: "left", amount: -200, month: 2470, now: 2570, goals: 0 }, money),
    { text: "Your spending adds up to $2,570 a month. To have your checking go down $200 a month, we change 2 lines (Groceries and Fun), and you spend $2,470 a month in all.", button: "Change them" });
  assert.equal(oneNumberWords(before, before, { mode: "left", amount: 1000, month: 1980, now: 1980 }, money), null, "nothing changes: nothing to ask");
});
test("item 2: on the family's page Save asks first and writes nothing; Add that line writes it with an Undo", async () => {
  const V = await import("../modules/cashflow/expenses/view.js");
  const L = live(V, familyPlan(T));
  const was = structuredClone(L.st.plan.expenses);
  let root = L.draw();
  const part = root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "month");
  assert.equal(textOf(part.querySelector(".fold-status")), "a shortcut");
  const f = part.querySelector("form");
  f.all().find((e) => e.getAttribute("name") === "amount").value = "1000";
  f.dispatch("submit");
  assert.deepEqual(L.st.plan.expenses, was, "nothing written before the tap");
  assert.match(textOf(part), /Your spending adds up to \$5,826 a month\. To leave \$1,000 a month, we add one line, [^,]+, of \$3,834 a month\./);
  button(part, "Add that line").click();
  assert.equal(L.st.plan.expenses.length, was.length + 1, "the one line, written");
  root = L.draw();
  // one left-over figure: the one the top of the page says, once the goals take theirs (c2-P6, c2-G1)
  const note = root.all().find((e) => e.classList.contains("notice") && /^Done\. \$50 is left over each month once your goals take their \$950\. You now spend \$9,660 a month\./.test(textOf(e)));
  assert.ok(note, "the green line");
  assert.doesNotMatch(textOf(note), /\$1,000/, "never the $1,000 beside the $50");
  // (the shell's Next best action is not drawn here, so the row reads as before a save; in the app it reads "set from left over")
  assert.doesNotMatch(textOf(root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "month").querySelector(".fold-status")), /\$/, "no second left-over figure on the row");
  button(note, "Undo").click();
  assert.deepEqual(L.st.plan.expenses, was, "Undo puts the bills back as they were");
});

// ---- item 4 (p2-expenses-empty-four-starts): an empty Expenses page has one start ---------------------------------------------
import { emptyWords } from "../modules/cashflow/expenses/view.js";
test("item 4: one sentence with the typical figure; on a plan without our estimator the hero says what to do and the form is open", async () => {
  assert.equal(emptyWords({ who: "one adult renting in Texas on about $48,000 a year", total: 2910 }, money), "People like you (one adult renting in Texas on about $48,000 a year) spend about $2,910 a month.");
  assert.equal(emptyWords({ who: "a couple who own their home", total: 4100, mortgage: true }, money), "People like you (a couple who own their home) spend about $4,100 a month, besides the mortgage.");
  const V = await import("../modules/cashflow/expenses/view.js");
  const blank = migrate((await import("../core/schema/migrate.js")).emptyPlan());
  const S = drawPage(V, blank);
  const t = S.text();
  assert.match(t, /What goes out each month\? Add what you pay: rent, bills, groceries, the car\. Rough numbers are fine to start\./);
  assert.doesNotMatch(t, /What goes out\?|\+ Add an expense|Not sure what you spend/);
  assert.equal(S.root.all().filter((e) => e.tagName === "FORM").length, 1, "the add form, open");
});

// ---- item 6 (p2-income-first-view) and item 10 on Income -----------------------------------------------------------------
import { incomeHeadWords } from "../modules/cashflow/income/view.js";
test("item 6: Income leads with one sentence; next year is one quiet line only when a raise is typed", async () => {
  assert.deepEqual(incomeHeadWords({ monthly: 14250, net: 11398, yearly: 171000, nextYear: 175914 }, money),
    { head: "$14,250 a month comes in before tax.", bank: "About $11,398 reaches your bank.", next: "Next year: $175,914 for the year, after the raises you typed." });
  assert.deepEqual(incomeHeadWords({ monthly: 4550, net: null, yearly: 54600, nextYear: 54600 }, money), { head: "$4,550 a month comes in before tax.", bank: null, next: null });
  const V = await import("../modules/cashflow/income/view.js");
  const S = drawPage(V, familyPlan(T));
  const h1 = S.root.querySelector("h1");
  assert.equal(textOf(h1), "$14,250 a month comes in before tax.");
  const t = S.text();
  assert.doesNotMatch(t, /A month, before tax|Next year after the raises you entered|no raises entered/);
  const how = S.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how");
  assert.ok(how && !how.open);
  assert.match(textOf(how), /\$171,000 a year before tax\./);
  assert.match(t, /\$5,200 a month · Bo/, "item 10: the month is always 'a month'");
});

// ---- the critics' round (c2-P1, c2-P2): every write of "Just one number" carries an Undo that puts the plan back whole ------------
/** live(), with a stand-in for the guesses' refresh inside every update: spending once work stops follows the bills while it is
 * our guess (what core/estimate's settle does in the app), so a field-by-field Undo would leave it changed. */
function liveSettled(viewMod, plan0) {
  const L = live(viewMod, plan0);
  const upd = (fn) => {
    const c = structuredClone(L.st.plan); fn(c);
    // (in the app: Get started's note that the month was set from a figure makes spending once work stops our guess, which then
    // follows the bills on every save, as the critic's diff showed: null -> 2500 on the write, 2500 -> 2250 on the Undo)
    if (c.guide?.setup?.spendSum && !(Number(c.retirement?.spendingMonthly) > 0 && !c.guesses?.["retirement.spendingMonthly"])) {
      const v = Math.round(compute(c, { today: T }).monthly * 0.9);
      c.retirement = { ...(c.retirement ?? {}), spendingMonthly: v };
      c.guide.setup.retireAuto = true;
      c.guesses = { ...(c.guesses ?? {}), "retirement.spendingMonthly": { k: "overview/setup:retireSpend", v, u: "month", s: null, at: T, d: T } };
    }
    L.st.plan = c;
  };
  const store = { get: () => L.st.plan, update: upd, preview: (fn) => { const keep = L.st.plan; upd(fn); const out = L.st.plan; L.st.plan = keep; return out; } };
  const draw = () => { const root = new FakeElement("main"); viewMod.render(root, { ui, fmt: { ...fmt, today: () => T }, plan: L.st.plan, modules: new Map(), route: { query: {}, rest: [] }, go() {}, announce() {}, computeOf: () => null, store }); return root; };
  return { st: L.st, draw };
}
const sansMeta = (p) => { const { meta, ...rest } = p; void meta; return rest; };
const monthForm = (root) => root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "month").querySelector("form");
test("c2-P2: Undo after 'Add that line' puts back the bills, spending once work stops and our guesses, for Sam and for Pat and Lee", async () => {
  const V = await import("../modules/cashflow/expenses/view.js");
  for (const [who, p0, n] of [["sam", persona("sam"), "500"], ["patLee", persona("patLee"), "3000"], ["family", familyPlan(T), "1000"]]) {
    const L = liveSettled(V, p0);
    const was = structuredClone(L.st.plan);
    let root = L.draw();
    const f = monthForm(root);
    f.all().find((e) => e.getAttribute("name") === "amount").value = n;
    f.dispatch("submit");
    const part = root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "month");
    if (was.guide?.setup?.retireAuto !== undefined || who !== "family") {
      const after = structuredClone(L.st.plan);
      assert.deepEqual(sansMeta(after), sansMeta(was), `${who}: nothing written while it asks`);
    }
    const yes = button(part, "Add that line") ?? button(part, "Change them");
    assert.ok(yes, `${who}: the question`);
    yes.click();
    assert.notDeepEqual(sansMeta(L.st.plan), sansMeta(was), `${who}: written`);
    root = L.draw();
    const note = root.all().find((e) => e.classList.contains("notice") && /^Done/.test(textOf(e)));
    button(note, "Undo").click();
    assert.deepEqual(sansMeta(L.st.plan), sansMeta(was), `${who}: the whole plan is back, spending once work stops too`);
    root = L.draw();
    const back = root.all().find((e) => e.classList.contains("notice") && /^Undone/.test(textOf(e)));
    assert.ok(back, `${who}: said`);
    assert.doesNotMatch(textOf(back), /What you changed after that/, `${who}: nothing was changed after`);
  }
});
test("c2-P2: the question before saving says what happens to spending once work stops when it moves", async () => {
  const V = await import("../modules/cashflow/expenses/view.js");
  const L = liveSettled(V, persona("patLee"));
  const root = L.draw();
  const f = monthForm(root);
  f.all().find((e) => e.getAttribute("name") === "amount").value = "3000";
  f.dispatch("submit");
  const ask = root.all().find((e) => e.classList.contains("notice") && e.classList.contains("info") && /Your spending adds up to/.test(textOf(e)));
  assert.match(textOf(ask), /Your spending once work stops becomes \$[\d,]+ a month too\./);
});
test("c2-P1: 'What's left over is right' names each row it changes with its new figure, and its write carries an Undo", async () => {
  const V = await import("../modules/cashflow/expenses/view.js");
  const L = liveSettled(V, persona("sam"));
  const was = structuredClone(L.st.plan);
  let root = L.draw();
  const f = monthForm(root);
  f.all().find((e) => e.getAttribute("name") === "amount").value = "1000";
  f.dispatch("submit");
  const part = root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "month");
  const warn = part.all().find((e) => e.classList.contains("notice") && e.classList.contains("warn"));
  // (here with no guesses to split by: the rows typed become one line; in the app with our guesses: "Rent $900 to $643, ...")
  assert.match(textOf(warn), /If what's left over is right, we change 7 lines: Rent \$900, Utilities and phone \$200, Groceries \$400 and 4 more become one line, [^,]+, of \$1,996 a month\./);
  assert.deepEqual(sansMeta(L.st.plan), sansMeta(was), "nothing written while it asks");
  button(part, "What's left over is right").click();
  assert.notEqual(L.st.plan.expenses.find((x) => x.name === "Rent")?.amount, 900, "the typed rows are rewritten");
  root = L.draw();
  const note = root.all().find((e) => e.classList.contains("notice") && /^Done/.test(textOf(e)));
  assert.match(textOf(note), /7 lines you typed changed: Rent \$900, /);
  button(note, "Undo").click();
  assert.deepEqual(sansMeta(L.st.plan), sansMeta(was), "Undo puts every typed row back, and the rest of the plan");
});

// ---- the critics' round: order, rows, landing, small things (c2-P4, P5, P8, P9, P11, P15) ------------------------------------
const partIds = (root) => root.all().filter((e) => e.tagName === "DETAILS" && e.dataset.part).map((e) => e.dataset.part);
test("c2-P9: the list comes first, then Just one number, then How this is worked out; the empty page: the shortcut, then the figure", async () => {
  const V = await import("../modules/cashflow/expenses/view.js");
  assert.deepEqual(partIds(drawPage(V, familyPlan(T)).root), ["bills", "month", "how"]);
  const empty = partIds(drawPage(V, P.sam(T)).root);
  assert.equal(empty[0], "month");
  assert.ok(!empty.includes("how"), "the empty page's explanation has its own id (c2-P15)");
});
test("c2-P11, P8: the Debts rows come after the bills typed here; 'Change on Debts' is under the tag, only the amount on the right", async () => {
  const V = await import("../modules/cashflow/expenses/view.js");
  const S = drawPage(V, renterDebtPlan());
  const lis = S.root.querySelector(".ex-list").querySelector("ul").childNodes.filter((e) => e.tagName === "LI");
  const firstDebt = lis.findIndex((e) => e.classList.contains("ex-debt"));
  const lastBill = lis.map((e) => e.getAttribute("role") === "button" && e.style.opacity === 1).lastIndexOf(true);
  assert.ok(firstDebt > lastBill, "every counted bill above the first Debts row");
  const debt = lis[firstDebt];
  assert.match(textOf(debt.querySelector(".body")), /from your Debts page.*Change on Debts ›/);
  assert.doesNotMatch(textOf(debt.querySelector(".st")), /Change/);
});
test("c2-P5: a row of 'Close the gap' opens its form under that row, titled with the bill's name", async () => {
  const V = await import("../modules/cashflow/expenses/view.js");
  const p = renterDebtPlan();
  // the month short: Close the gap is drawn when Next best action says so; a stand-in for its answer
  const S = (() => {
    FakeElement.prototype.reset ??= function () {};
    const plan = migrate(structuredClone(p)), root = new FakeElement("main");
    const store = { get: () => plan, update() {} };
    const nba = { ready: true, spare: { monthly: -300, goalSaving: 0, held: 0, debtExtra: 0, waits: false } };
    V.render(root, { ui, fmt: { ...fmt, today: () => T }, plan, modules: new Map(), route: { query: {}, rest: [] }, go() {}, announce() {}, computeOf: () => nba, store });
    return { root };
  })();
  const gap = S.root.querySelector(".gap-card");
  assert.ok(gap, "Close the gap");
  const row = gap.all().find((e) => e.tagName === "LI" && e.getAttribute("role") === "button");
  row.click();
  const next = row.parentNode.childNodes[row.parentNode.childNodes.indexOf(row) + 1];
  assert.ok(next?.classList.contains("rec-form"), "the form is right under the tapped gap row");
  assert.match(textOf(next.querySelector("h2")), /^Change /);
});
test("c2-P5: opened from Bills (?edit=&back=) the form says which bill with the way back beside it", async () => {
  const V = await import("../modules/cashflow/expenses/view.js");
  const plan = familyPlan(T), id = plan.expenses.find((x) => x.name === "Streaming").id;
  const S = (() => {
    const p = migrate(structuredClone(plan)), root = new FakeElement("main");
    const mods = new Map([["cashflow/recurring", { title: "Bills and regular payments" }]]);
    V.render(root, { ui, fmt: { ...fmt, today: () => T }, plan: p, modules: mods, route: { query: { edit: id, back: "cashflow/recurring" }, rest: [] }, go() {}, announce() {}, computeOf: () => null, store: { get: () => p, update() {} } });
    return { root };
  })();
  await new Promise((r) => setTimeout(r, 5));   // (the page opens it once drawn)
  const form = S.root.querySelector(".rec-form");
  assert.ok(form, "opened");
  assert.match(textOf(form), /^Change Streaming ?Back to Bills and regular payments ›/);
});
test("c2-P15: a bill's own form has no 'for example, rent' under a name box that holds its name; the add form keeps it", async () => {
  const V = await import("../modules/cashflow/expenses/view.js");
  const L = live(V, familyPlan(T));
  const root = L.draw();
  root.all().find((e) => e.tagName === "LI" && e.getAttribute("role") === "button" && textOf(e).includes("Eating out")).click();
  assert.doesNotMatch(textOf(root.querySelector(".rec-form")), /for example, rent/);
  button(root, "+ Add another line").click();
  assert.match(textOf(root.all().filter((e) => e.tagName === "FORM").find((f) => /Add expense/.test(textOf(f)))), /for example, rent/);
});
test("c2-P4: a green line in the list is never taken away by a timer (the list would move under the thumb)", async () => {
  const fs = await import("node:fs");
  for (const f of ["modules/cashflow/expenses/view.js", "modules/cashflow/income/view.js"]) {
    const src = fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    assert.doesNotMatch(src, /rowNote[^\n]*setTimeout/, f);
  }
});
