// tests/ue-e2-month.test.mjs -- usability batch ue, track e2 (2026-11-26): Your month's other pages lead with one sentence
// that answers, then the figures. One block per item; the words each page now says are pinned here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { withBankLines } from "../qa/fixtures/bank-lines.mjs";
import { emptyPlan } from "../core/schema/migrate.js";

const T = "2026-11-16";
const url = (id) => new URL(`../modules/cashflow/${id}/view.js`, import.meta.url).href;
const heroOf = (root) => root.all().find((e) => e.tagName === "SECTION" && e.className.includes("hero"));
const shutParts = (root) => root.all().filter((e) => e.tagName === "DETAILS" && !e.open);

// ---------------------------------------------------------------- 1. Bills: one headline with or without a bank file
test("Bills (1, 9): one headline with or without a bank file: the must-pay bills on Expenses plus the bank's regular charges not on Expenses yet, each once", async () => {
  const { billsOf, compute } = await import("../modules/cashflow/recurring/compute.js");
  const { compute: expenses } = await import("../modules/cashflow/expenses/compute.js");
  const { migrate } = await import("../core/schema/migrate.js");
  const fam = migrate(familyPlan(T)), bank = migrate(withBankLines(familyPlan(T), 3));
  const a = billsOf(compute(fam, { today: T }), expenses(fam, { today: T }));
  const b = billsOf(compute(bank, { today: T }), expenses(bank, { today: T }));
  assert.equal(Math.round(a.total), Math.round(expenses(fam, { today: T }).essentialMonthly), "no bank file: Expenses' own must-pay figure ($4,768)");
  assert.equal(Math.round(a.total), 4768);
  assert.ok(b.total >= a.total, `a bank file never makes the bills smaller: ${a.total} then ${b.total}`);
  for (const x of [a, b]) assert.ok(Math.abs(x.rows.reduce((s, r) => s + r.monthly, 0) - x.total) < 0.01, "the list adds up to the headline");
  const before = await renderPage(url("recurring"), familyPlan(T), T);
  const after = await renderPage(url("recurring"), withBankLines(familyPlan(T), 3), T);
  const h1 = (r) => textOf(heroOf(r.root).children.find((c) => c.tagName === "H1"));
  assert.equal(h1(before), "$4,768 a month in regular bills");
  assert.ok(/^\$4,[78]\d\d a month in regular bills$/.test(h1(after)), h1(after));
  assert.ok(textOf(heroOf(before.root)).includes("The bills you must pay, from your Expenses page."), textOf(heroOf(before.root)));
  // what is left out is said under the list, beside its total (e2-P10)
  assert.ok(before.text().includes("Not counted: \"Eating out\" and 3 more lines on Expenses, spending you can change."), before.text());
  assert.ok(before.text().includes("Mortgage payment"), "the mortgage is in the list");
  assert.ok(after.text().includes("Mortgage payment"), "and still with a bank file");
  const empty = await renderPage(url("recurring"), emptyPlan(), T);
  const btns = empty.root.all().filter((e) => e.tagName === "A" && /\bbtn\b/.test(e.className));
  assert.deepEqual(btns.map((e) => [textOf(e), /secondary/.test(e.className)]), [["Type your bills", false], ["Import a bank file", true]], "typing first, the bank file the outlined second way (item 10)");
});

// ---------------------------------------------------------------- 2. Budget: one tap takes every suggestion, with Undo
test("Budget (2): \"Use all N as my budget\" adds every suggestion in one change, says what it holds, and carries an Undo; each Use it takes every quick tap", async () => {
  const { compute } = await import("../modules/cashflow/budget/compute.js");
  const { migrate } = await import("../core/schema/migrate.js");
  const plan = withBankLines(familyPlan(T), 3);
  const d = compute(migrate(structuredClone(plan)), { today: T });
  assert.ok(d.suggestions.length > 1, "the bank file gives suggestions");
  const r = await renderPage(url("budget"), plan, T);
  const all = r.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === `Use all ${d.suggestions.length} as my budget`);
  assert.ok(all, "the button is there");
  assert.ok(!/secondary/.test(all.className), "it is the page's one filled button");
  const filled = r.root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && !/secondary|chip|link|ghost|danger/.test(e.className) && e.getAttribute("type") !== "submit");
  assert.equal(filled.length, 1, filled.map(textOf).join(" | "));
  all.click();
  assert.equal(r.saved.length, 1, "one change");
  const added = r.saved[0].budgets ?? [];
  assert.deepEqual(added.map((b) => [b.category, b.amount]).sort(), d.suggestions.map((s) => [s.category, s.average]).sort(), "every suggestion at its average");
  const total = d.suggestions.reduce((t, x) => t + x.average, 0);
  const { useWords } = await import("../modules/cashflow/budget/view.js");
  const fmt = await import("../core/format.js");
  assert.equal(useWords(d.suggestions, (n) => fmt.money(n)), `${d.suggestions.length} envelopes added, ${fmt.money(total)} a month in all. Tap one to change it.`);
  assert.equal(useWords([{ label: "Utilities", average: 138 }], (n) => fmt.money(n)), "Envelope added for Utilities: $138 a month.");
  const uses = r.root.all().filter((e) => e.tagName === "BUTTON" && textOf(e) === "Use it");
  assert.ok(uses.length > 0 && uses.every((b) => b.dataset?.taps === "repeat"), "every Use it takes a quick second tap");
});

// ---------------------------------------------------------------- 3. Paycheck: the answer first, whole dollars
test("Paycheck (3): the headline is what lands in the bank, one line per earner in whole dollars; the W-4 warning is one amber line; the stub and the form are one tap away", async () => {
  const { headWords, earnerWords, takenWords } = await import("../modules/cashflow/paycheck/view.js");
  const fmt = await import("../core/format.js");
  const money = (n) => fmt.money(Math.round(n));
  const ana = { name: "Ana", net: 2887.74, gross: 3900, monthly: 6257.1, paychecks: 26, paychecksFrom: "period" };
  const me = { name: "Me", net: 4541.53, gross: 5200, monthly: 4541.53, paychecks: 12, paychecksFrom: "period" };
  assert.equal(headWords({ people: [me] }, money), "About $4,542 lands in your account each payday.");
  assert.equal(headWords({ people: [ana, me] }, money), "About $10,799 lands in your account each month.");
  assert.equal(earnerWords(ana, money, 2), "Ana takes home $2,888 every two weeks (pay $3,900), about $6,257 a month.");
  assert.equal(earnerWords(me, money, 2), "You take home $4,542 every month (pay $5,200).");
  assert.equal(earnerWords(ana, money, 1), "Take-home $2,888 every two weeks from pay of $3,900, about $6,257 a month.");
  assert.equal(takenWords(542, 470, money), "tax $542, savings and benefits $470");
  const r = await renderPage(url("paycheck"), familyPlan(T), T);
  const t = r.text();
  assert.ok(t.indexOf("lands in your account each month") < t.indexOf("Two jobs: your employers may take too little tax."), "the answer before the warning");
  assert.ok(shutParts(r.root).some((d) => textOf(d).includes("W-4 Step 4(b)")), "the W-4 boxes are inside a shut part");
  const shut = shutParts(r.root).map((d) => textOf(d)).join(" ");
  assert.ok(shut.includes("$3,900.00") && shut.includes("These paychecks assume both W-4s"), "the stub with cents and the long W-4 note wait one tap away");
  // (the form's own "More options" line is the kit's, ui.form's `more: true`: e2-P14)
  assert.equal(r.root.all().filter((e) => e.tagName === "DETAILS" && !e.dataset?.part && !/\bform-more\b/.test(e.className || "")).length, 0, "no fold drawn by hand");
});

// ---------------------------------------------------------------- 4. Where the money goes: one sentence first
test("Where the money goes (4): one written sentence per case, the biggest kind under it, changes in dollars when a percent would be silly", async () => {
  const { spendHead, spendLede, rowChange } = await import("../modules/cashflow/spending/view.js");
  const fmt = await import("../core/format.js");
  const money = (n) => fmt.money(n);
  const base = { month: "2026-10", total: 2577, count: 21, perDay: 83.1, cover: { full: true }, previous: { ym: "2026-09", total: 2128 }, change: 0.21, cmpGap: null, sameDays: null,
    byCategory: [{ category: "transport", label: "Car, gas, transit", total: 1312 }] };
  assert.equal(spendHead(base, money, T), "You spent $2,577 in October, $449 more than September.");
  assert.equal(spendHead({ ...base, previous: { ym: "2026-09", total: 3000 }, change: -0.14 }, money, T), "You spent $2,577 in October, $423 less than September.");
  assert.equal(spendHead({ ...base, previous: { ym: "2026-09", total: 2577 }, change: 0 }, money, T), "You spent $2,577 in October, the same as September.");
  assert.equal(spendHead({ ...base, month: "2026-11", cover: { full: false, to: T, firstDay: 1, lastDay: 16 }, sameDays: { lo: 1, hi: 16 }, previous: { ym: "2026-10", total: 1200 }, change: 0.12 }, money, T), "You spent $2,577 in November so far, 12% more than the same days of October.");
  assert.equal(spendHead({ ...base, cmpGap: { ym: "2026-10" } }, money, T), "You spent $2,577 in October.");
  assert.equal(spendHead({ ...base, previous: null, change: null }, money, T), "You spent $2,577 in October.");
  assert.equal(spendHead({ ...base, month: "2025-12", previous: null }, money, T), "You spent $2,577 in December 2025.");
  assert.equal(spendLede(base, money), "The most went to Car, gas, transit ($1,312). 21 purchases, about $83 a day.");
  const d = { previous: { ym: "2026-09" }, cmpGap: null, sameDays: null };
  assert.equal(rowChange({ share: 0.04, change: 26.76, total: 280, previous: 10 }, d, money, "Sep"), "4% of the month · $270 more than Sep");
  assert.equal(rowChange({ share: 0.51, change: 0.1, total: 1312, previous: 1193 }, d, money, "Sep"), "51% of the month · up 10% from Sep");
  assert.equal(rowChange({ share: 0.02, change: null, total: 50, previous: 0 }, d, money, "Sep"), "2% of the month · new this month");
  const r = await renderPage(url("spending"), withBankLines(familyPlan(T), 3), T);
  assert.ok(textOf(heroOf(r.root)).startsWith("You spent $"), textOf(heroOf(r.root)));
  assert.ok(r.text().includes("More on this"), "a way on");
});
