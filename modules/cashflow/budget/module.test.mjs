import { test } from "node:test";
import assert from "node:assert/strict";
import { compute } from "./compute.js";
import { emptyPlan } from "../../../core/schema/migrate.js";
import * as fmt from "../../../core/format.js";

const tx = (id, date, amount, category, payee = "x") => ({ id, date, amount, payee, accountId: "chk", category });
function plan() {
  const p = emptyPlan();
  p.transactions.push(
    tx("1", "2026-09-02", -120, "groceries"), tx("2", "2026-09-09", -95, "groceries"), tx("3", "2026-09-05", -60, "dining"), tx("4", "2026-09-01", -1500, "housing"), tx("5", "2026-09-03", 1950, "income-salary"),
    tx("6", "2026-08-10", -380, "groceries"), tx("7", "2026-08-12", -140, "dining"), tx("8", "2026-07-10", -420, "groceries"), tx("9", "2026-06-10", -400, "groceries"), tx("10", "2026-08-01", -1500, "housing"),
  );
  p.budgets.push({ id: "b1", category: "groceries", amount: 450, period: "monthly", rollover: true }, { id: "b2", category: "dining", amount: 100, period: "monthly", rollover: false });
  return p;
}
test("no month: nothing; a month with envelopes: spent, left, pace, rollover", () => {
  assert.equal(compute(emptyPlan()).hasData, false);
  const d = compute(plan(), { today: "2026-09-15" });
  assert.equal(d.month, "2026-09"); assert.equal(d.label, "Sep 2026"); assert.equal(d.dayOfMonth, 15); assert.equal(d.daysInMonth, 30); assert.equal(d.daysLeft, 15);
  const g = d.envelopes.find((e) => e.category === "groceries"), n = d.envelopes.find((e) => e.category === "dining");
  assert.equal(g.spent, 215); assert.equal(g.carried, 70, "August: 450 - 380 unspent rolled over"); assert.equal(g.available, 520); assert.equal(g.left, 305); assert.equal(g.pace, "on");
  assert.equal(n.spent, 60); assert.equal(n.carried, 0, "no rollover"); assert.equal(n.pace, "ahead", "60 of 100 by mid-month is faster than half");
  assert.equal(d.totals.spent, 275); assert.equal(d.totals.available, 620); assert.equal(d.totals.left, 345);
  assert.deepEqual(d.unbudgeted.map((u) => u.category), ["housing"]);
  // the lines start on Jun 10, so June is not a whole month: July and August are averaged, and "2 months" is what it was divided by
  assert.deepEqual(d.suggestFrom, ["2026-08", "2026-07"]);
  assert.equal(d.suggestions.find((s) => s.category === "housing").average, 750, "1500 once over the two whole months");
  assert.equal(d.suggestions.find((s) => s.category === "housing").months, 2);
  assert.equal(d.suggestions.find((s) => s.category === "groceries"), undefined, "already budgeted");
});
test("over budget and a past month", () => {
  const p = plan();
  p.transactions.push(tx("11", "2026-09-12", -90, "dining"));
  let d = compute(p, { today: "2026-09-15" });
  assert.equal(d.envelopes.find((e) => e.category === "dining").pace, "over");
  d = compute(p, { today: "2026-09-15", month: "2026-08" });
  assert.equal(d.dayOfMonth, 31); assert.equal(d.daysLeft, 0);
  assert.equal(d.envelopes.find((e) => e.category === "groceries").carried, 30, "July: 450 - 420");
});
test("a file with no whole month suggests nothing; a file that stops days before today is stale", () => {
  const p = emptyPlan();
  // a file downloaded on Sep 2 covering Aug 12 to Sep 2: no whole month, so no averages of a part of a month
  p.transactions.push(tx("a", "2026-08-12", -70, "groceries"), tx("b", "2026-08-20", -640, "debt"), tx("c", "2026-09-02", -40, "groceries"));
  let d = compute(p, { today: "2026-09-02" });
  assert.deepEqual(d.suggestFrom, []); assert.deepEqual(d.suggestions, []);
  assert.equal(d.stale, false, "the file reaches today");
  d = compute(p, { today: "2026-09-20" });
  assert.equal(d.stale, true, "18 days of September are not in the file yet");
  assert.equal(compute(p, { today: "2026-09-04" }).stale, false, "two days behind is normal (the bank posts late)");
  assert.equal(compute(p, { today: "2026-10-03" }).stale, true, "a new month the files do not reach yet");
  assert.equal(compute(p, { today: "2026-10-03", month: "2026-09" }).stale, false, "only this month's spent-so-far is affected");
});

test("a bill paid once a month reads paid, not spending fast; two payments or less than 90% still pace as before", () => {
  const p = plan();
  p.budgets.push({ id: "b3", category: "housing", amount: 1500, period: "monthly", rollover: false });
  let d = compute(p, { today: "2026-09-02" });
  assert.equal(d.envelopes.find((e) => e.category === "housing").pace, "paid", "the mortgage on the 1st, as in August");
  // one big grocery trip on the 2nd is not a bill: last month had several payments there
  p.transactions.push(tx("13", "2026-09-02", -400, "groceries"), tx("14", "2026-09-02", -50, "dining"));
  p.budgets.find((b) => b.id === "b1").amount = 200;
  const g = compute(p, { today: "2026-09-02" }).envelopes.find((e) => e.category === "groceries");
  assert.notEqual(g.pace, "paid");
  p.transactions = p.transactions.filter((t) => !["13", "14"].includes(t.id)); p.budgets.find((b) => b.id === "b1").amount = 450;
  p.budgets.find((b) => b.id === "b3").amount = 2000;   // 1,500 of 2,000 is 75%: still fast on the 2nd
  d = compute(p, { today: "2026-09-02" });
  assert.equal(d.envelopes.find((e) => e.category === "housing").pace, "ahead");
  p.budgets.find((b) => b.id === "b3").amount = 1500;
  p.transactions.push(tx("12", "2026-09-02", -100, "housing"));   // two payments, 1,600 of 1,500: over
  d = compute(p, { today: "2026-09-02" });
  assert.equal(d.envelopes.find((e) => e.category === "housing").pace, "over");
});

test("no envelopes and no whole bank month: start from Expenses' amounts, added in one go (round 4)", async () => {
  const { useExpenses } = await import("./compute.js");
  const { compute: expenses } = await import("../expenses/compute.js");
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const T = "2026-11-02";
  const p = familyPlan(T); p.transactions = []; p.budgets = [];
  const d = compute(p, { today: T });
  const ex = expenses(p, { today: T });
  assert.equal(d.fromExpenses.length, ex.byCategory.length);
  assert.deepEqual(d.fromExpenses[0], { category: "housing", label: "Rent or mortgage", icon: "🏠", amount: 1980 });
  assert.ok(d.fromExpenses.some((x) => x.category === "debt"), "debt payments count as spending to budget");
  assert.ok(Math.abs(d.fromExpensesTotal - ex.monthly) <= d.fromExpenses.length * 0.5, `${d.fromExpensesTotal} vs ${ex.monthly}`);
  // one tap: an envelope each, never twice
  let k = 0; const id = () => `b${++k}`;
  assert.equal(useExpenses(p, d.fromExpenses, id), d.fromExpenses.length);
  assert.equal(useExpenses(p, d.fromExpenses, id), 0);
  assert.equal(p.budgets.find((b) => b.category === "groceries").amount, d.fromExpenses.find((x) => x.category === "groceries").amount);
  // with envelopes, or with a whole bank month to average, it is not offered
  assert.deepEqual(compute(p, { today: T }).fromExpenses, []);
});

// The page drawn with a stand-in for the UI kit: every element keeps its children, so the words on screen can be read
// back as text without a browser (review 2026-11-02, round 5).
function drawText(render, plan, computeOf, today) {
  const node = (tag, kids = []) => {
    const n = { tag, kids: [], style: {}, append(...k) { for (const c of k.flat(Infinity)) if (c !== null && c !== undefined && c !== false) n.kids.push(c); },
      replaceChildren(...k) { n.kids = []; n.append(...k); }, remove() {}, scrollIntoView() {}, set innerHTML(v) { n.kids = []; void v; },
      get textContent() { return n.kids.map((c) => (typeof c === "object" ? c.textContent : String(c))).join(" "); } };
    n.append(...kids); return n;
  };
  const isAttrs = (a) => a && typeof a === "object" && !Array.isArray(a) && !("kids" in a);
  const ui = { h: (tag, a, ...k) => node(tag, isAttrs(a) ? k : [a, ...k]), card: (t, ...k) => node("card", [t, ...k]), button: (l) => node("button", [l]), notice: (lv, t) => node("notice", [t]),
    row: (...k) => node("row", k), stat: (l, v, s) => node("stat", [l, v, s]), form: () => node("form"), field: (l, c) => node("field", [l, c]), select: () => node("select"), uid: () => "u", confirm: () => false };
  const root = node("root");
  render(root, { ui, fmt: { ...fmt, today: () => today }, plan, store: { update() {} }, computeOf, route: { query: {} } });
  return root.textContent.replace(/\s+/g, " ");
}

test("Start from your expenses: short only in a lean month says so, with the full month to the nearest $10 (review 2026-11-02, round 5)", async () => {
  const { render } = await import("./view.js");
  const { compute: next } = await import("../../overview/next-best-action/compute.js");
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const D = "2026-11-02";
  // the family's $600 of photography counted at $0, no envelopes and no bank file; spending set so a full month leaves `left`
  const at = (left, countOn = 0) => {
    const p = familyPlan(D); p.budgets = []; p.transactions = [];
    const x = p.income.find((y) => y.id === "i-side"); if (countOn !== null) x.countOn = countOn;
    const s = next(p, { today: D }).spare;
    p.expenses.push({ id: "x-more", name: "More", category: "fun", amount: s.full - left, period: "monthly", essential: false });
    return p;
  };
  const text = (p) => drawText(render, p, (key, params) => (key === "overview/next-best-action" ? next(p, params) : null), D);
  const lean = at(297), s = next(lean, { today: D }).spare;
  assert.ok(s.monthly < 0 && s.held > 0.5);
  assert.match(text(lean), new RegExp(`In a lean month, these, tax and your saving come to about \\${fmt.money(-s.monthly)} more than comes in, counting uneven pay at what you can count on: the same gap as the Dashboard\\. A month that brings the Income page's amount leaves about \\$300\\.`));
  assert.match(text(at(-120)), /Even a month that brings the Income page's amount is about \$120 short\./);
  // nothing held back: the plain sentence
  const plain = at(-100, null);
  assert.match(text(plain), /These, tax and your saving come to about \$100 a month more than comes in: the same gap as the Dashboard\./);
  assert.doesNotMatch(text(plain), /lean month/);
});

test("Start from your expenses: a full month within $5 of $0 'only just about breaks even', never 'about $0' (review 2026-11-02, round 5)", async () => {
  const { render } = await import("./view.js");
  const { compute: next } = await import("../../overview/next-best-action/compute.js");
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const D = "2026-11-02";
  const at = (left) => {
    const p = familyPlan(D); p.budgets = []; p.transactions = [];
    p.income.find((y) => y.id === "i-side").countOn = 0;
    const s = next(p, { today: D }).spare;
    p.expenses.push({ id: "x-more", name: "More", category: "fun", amount: s.full - left, period: "monthly", essential: false });
    return p;
  };
  for (const left of [3, -2]) {
    const p = at(left);
    const text = drawText(render, p, (key, params) => (key === "overview/next-best-action" ? next(p, params) : null), D);
    assert.match(text, /Even a month that brings the Income page's amount only just about breaks even\./);
    assert.doesNotMatch(text, /about \$0\b/);
  }
});

// ---- a month with a hole in an account's files is not averaged; a card's missing file is in no category (2026-11-02)
test("suggestions skip a month with a hole between two files, and say which; the hand-worked averages", () => {
  const p = emptyPlan();
  p.accounts.push({ id: "chk", name: "Checking", type: "checking", balance: 1 });
  // groceries $10 every day from Jul 1 to Sep 30, rent $1,000 on the 1st; the second file starts Aug 20, 10 days after the first
  // stops: 9 days with nothing, more than a quiet spell (more than 7 and more than 2 x the daily spacing; re-check 4)
  for (let t = Date.UTC(2026, 6, 1), n = 0; t <= Date.UTC(2026, 8, 30); t += 864e5, n++) { const d = new Date(t).toISOString().slice(0, 10); if (d < "2026-08-11" || d > "2026-08-19") p.transactions.push(tx(`g${n}`, d, -10, "groceries")); }
  for (const ym of ["2026-07", "2026-08", "2026-09"]) p.transactions.push(tx(`r${ym}`, `${ym}-01`, -1000, "housing"));
  p.imports = [{ id: "a", accountId: "chk", from: "2026-07-01", to: "2026-08-10" }, { id: "b", accountId: "chk", from: "2026-08-20", to: "2026-09-30" }];
  const d = compute(p, { today: "2026-10-05" });
  assert.deepEqual(d.suggestFrom, ["2026-09", "2026-07"]);
  assert.deepEqual(d.suggestSkipped.map((s) => [s.ym, s.holes[0].from, s.holes[0].to, s.holes[0].days]), [["2026-08", "2026-08-11", "2026-08-19", 9]]);
  // groceries: (310 in July + 300 in September) / 2 = 305; rent: (1000 + 1000) / 2
  assert.equal(d.suggestions.find((s) => s.category === "groceries").average, 305);
  assert.equal(d.suggestions.find((s) => s.category === "housing").average, 1000);
  assert.equal(d.suggestions[0].months, 2);
  // the files joined up (the second from Aug 11): August counts again
  p.imports[1].from = "2026-08-11";
  assert.deepEqual(compute(p, { today: "2026-10-05" }).suggestFrom, ["2026-09", "2026-08", "2026-07"]);
  // a 4-day gap with nothing usual due in it (the second file from Aug 15) is a quiet spell at a file's edge, not a hole
  p.imports[1].from = "2026-08-15"; p.transactions = p.transactions.filter((t) => !(t.date >= "2026-08-11" && t.date <= "2026-08-14"));
  assert.deepEqual(compute(p, { today: "2026-10-05" }).suggestFrom, ["2026-09", "2026-08", "2026-07"]);
});
test("the sample family in November: August is left out (the 1st and 2nd are missing), the mortgage reads $1,980, the Visa is apart", async () => {
  const { cardGapPlan } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02";
  const p = cardGapPlan(T); p.budgets = [];
  const d = compute(p, { today: T });
  assert.deepEqual(d.suggestFrom, ["2026-10", "2026-09"]);
  assert.deepEqual(d.suggestSkipped.map((s) => [s.ym, s.holes[0].whole.from, s.holes[0].whole.to]), [["2026-08", "2026-07-31", "2026-08-02"]]);
  assert.equal(d.suggestions.find((s) => s.category === "housing").average, 1980, "two mortgages over two months, not two over three");
  assert.equal(d.suggestions.find((s) => s.category === "dining").average, 94, "$93.60 each month from checking");
  assert.ok(!d.suggestions.some((s) => s.category === "card-unimported" || /not imported/.test(s.label)), "the card's payments are in no category");
  // what went to the Visa in September and October, a month: (2,980.55 + 2,610.30) / 2 = 2,795.43
  assert.deepEqual(d.suggestCards.map((c) => [c.cardId, c.name, c.average, c.months]), [["a-visa", "Visa card", 2795, 2]]);
  // October's page: the payment is spending with no envelope, one line for the card, never an envelope to add
  const oct = compute(p, { today: T, month: "2026-10" });
  const card = oct.unbudgeted.find((u) => u.card);
  assert.deepEqual([card.label, card.category, card.cardId], ["Visa card, details not imported yet", "", "a-visa"]);
  assert.ok(Math.abs(card.spent - 2610.3) < 0.005);
});
// ---- round-5 review (2026-11-02): a card file that starts late is left out with its reason; a card file for some months only
test("the Visa's file from 8/20: August is left out for both reasons; the suggestions average September and October", async () => {
  const { cardGapPlan, withVisaFile } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02";
  const p = withVisaFile(cardGapPlan(T), "2026-08-20", "2026-10-31"); p.budgets = [];
  const d = compute(p, { today: T });
  assert.deepEqual(d.suggestFrom, ["2026-10", "2026-09"]);
  assert.deepEqual(d.suggestSkipped.map((s) => [s.ym, s.issues.map((x) => x.why)]), [["2026-08", ["Chase checking has no lines from 7/31 to 8/2", "Visa card's lines start on 8/20"]]]);
  // eating out: checking's $93.60 a month plus the Visa's 30 and 31 dinners of $30: (93.60 + 900 + 93.60 + 930) / 2 = 1,008.60
  assert.equal(d.suggestions.find((s) => s.category === "dining").average, 1009);
  assert.deepEqual(d.suggestCards, [], "the Visa's file covers both months");
});
test("the Visa's file for September only: what went to it in October is named as October's, not 'a month'", async () => {
  const { cardGapPlan, withVisaFile } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02";
  const p = withVisaFile(cardGapPlan(T), "2026-09-01", "2026-09-30"); p.budgets = [];
  const d = compute(p, { today: T });
  assert.deepEqual(d.suggestFrom, ["2026-10", "2026-09"]);
  assert.deepEqual(d.suggestCards.map((c) => [c.cardId, c.inMonths, c.total, c.average, c.months]), [["a-visa", ["2026-10"], 2610.3, 1305, 2]]);
});
// ---- re-check of the card patch (2026-11-02)
test("finding 4: a quiet savings account (interest on 7/31 and 10/31) and no card: suggestions from August to October, none skipped", () => {
  return import("../../../qa/fixtures/card-gap-plan.mjs").then(({ cardGapPlan }) => {
    const T = "2026-11-02";
    const p = cardGapPlan(T); p.accounts = p.accounts.filter((a) => a.type !== "credit"); p.budgets = [];
    p.transactions = p.transactions.filter((t) => t.date >= "2026-08-01" && !/CRD AUTOPAY/.test(t.rawPayee));
    for (const [i, d] of ["2026-07-31", "2026-10-31"].entries()) p.transactions.push({ id: `iq${i}`, date: d, amount: 12, payee: "INTEREST PAID", rawPayee: "INTEREST PAID", accountId: "a-sav", category: "income-interest", tags: [], note: "" });
    const d = compute(p, { today: T });
    assert.deepEqual([d.suggestFrom, d.suggestSkipped, d.suggestCards], [["2026-10", "2026-09", "2026-08"], [], []]);
  });
});
test("finding 2: the Visa file stopping on 10/10 leaves October out of the suggestions; the 10/14 payment is no stand-in", async () => {
  const { cardGapPlan, withVisaFile } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02";
  const p = withVisaFile(cardGapPlan(T), "2026-08-01", "2026-10-10"); p.budgets = [];
  const d = compute(p, { today: T });
  assert.deepEqual(d.suggestFrom, ["2026-09"]);
  assert.deepEqual(d.suggestSkipped.map((s) => [s.ym, s.issues.map((x) => x.why)]), [["2026-10", ["Visa card's lines stop on 10/10"]], ["2026-08", ["Chase checking has no lines from 7/31 to 8/2"]]]);
  assert.deepEqual(d.suggestCards, []);
  assert.equal(compute(p, { today: T, month: "2026-10" }).unbudgeted.find((u) => u.card), undefined);
});

// --- re-check 4: one rule for holes, and a payment counted for neither card ---
test("money 1 (re-check 4): one checking file a month, each from its first to its last line: suggestions from August to October (groceries $997)", async () => {
  const { cardGapPlan, noCardFromAug, oneFileAMonth } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02";
  const p = noCardFromAug(cardGapPlan(T)); p.budgets = [];
  p.transactions = p.transactions.filter((t) => t.date !== "2026-09-28" && t.date !== "2026-09-30");
  oneFileAMonth(p, "a-chk");
  const d = compute(p, { today: T, month: "2026-11" });
  assert.deepEqual([d.suggestFrom, d.suggestSkipped], [["2026-10", "2026-09", "2026-08"], []]);
  assert.equal(d.suggestions.find((s) => s.category === "groceries").average, 997);
});
test("money 4 (re-check 4): a payment for one of two Chase cards: no suggestions from those months, and October says why in one sentence", async () => {
  const { cardGapPlan, anAccount } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02";
  const p = cardGapPlan(T); p.budgets = []; p.accounts.find((a) => a.id === "a-visa").name = "Freedom";
  p.accounts.push(anAccount("a-sap", "Sapphire", "credit", "Chase"));
  const d = compute(p, { today: T, month: "2026-11" });
  assert.deepEqual(d.suggestFrom, []);
  assert.deepEqual(d.suggestSkipped.map((s) => [s.ym, s.issues[0].why]), [
    ["2026-10", "$2,610 went to one of your Chase cards in October; bring in the card files to see what it bought"],
    ["2026-09", "$2,981 went to one of your Chase cards in September; bring in the card files to see what it bought"],
    ["2026-08", "$2,450 went to one of your Chase cards in August; bring in the card files to see what it bought"]]);
  assert.equal(compute(p, { today: T, month: "2026-10" }).unsure, "$2,610 went to one of your Chase cards in October; bring in the card files to see what it bought.");
});

// --- re-check 5 (2026-11-05): two cards at one bank, no files: Budget's note is true and says why no month is suggested from
test("re-check 5, defect 4: two Chase cards with no files: 'start from Expenses', and August to October are left out for the cards", async () => {
  const { render } = await import("./view.js");
  const { compute: next } = await import("../../overview/next-best-action/compute.js");
  const { cardGapPlan, anAccount } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02";
  const p = cardGapPlan(T); p.budgets = []; p.accounts.find((a) => a.id === "a-visa").name = "Freedom";
  p.accounts.push(anAccount("a-sap", "Sapphire", "credit", "Chase"));
  const d = compute(p, { today: T });
  assert.deepEqual(d.suggestFrom, []);
  assert.ok(d.fromExpenses.length > 0);
  // one short reason for the months a payment counted for neither card keeps out (ledger gapIssues' `brief`)
  assert.deepEqual(d.suggestSkipped.map((s) => [s.ym, s.issues[0].kind, s.issues[0].brief]), ["2026-10", "2026-09", "2026-08"].map((ym) => [ym, "unsure", "money went to your Chase cards, whose files aren't in"]));
  const text = drawText(render, p, (key, params) => (key === "overview/next-best-action" ? next(p, params) : null), T);
  // (the checking file reaches November 1, so Safe to spend leads the page and the reason sits in the card it explains, gap #5)
  assert.match(text, /^About \$[\d,]+ is free to spend until Sunday\./);
  assert.match(text, /Start from your expenses Your bank files have no whole month to suggest amounts from yet\. August to October 2026 are left out: money went to your Chase cards, whose files aren't in\./);
  assert.doesNotMatch(text, /once a bank file is in/);
  // with no bank file at all the start from Expenses leads (ue-e2 item 8, p2-budget-first-view: words changed on purpose)
  const q = cardGapPlan(T, { withFile: false }); q.budgets = []; q.transactions = [];
  assert.match(drawText(render, q, (key, params) => (key === "overview/next-best-action" ? next(q, params) : null), T), /^Give each kind of spending a limit\. .*once a bank file shows what you spend\./);
});

// ================================================================ Safe to spend (gap #5, 2026-11-13)
// A household in June 2026 (the 1st is a Monday; 30 days). The month's after-tax money comes from Next best action's
// `spare`; here a stand-in with round figures so every sum can be done by hand:
//   take-home = spare.monthly + spending + retirement + goals + extra = 1,000 + 2,800 + 500 + 200 + 100 = 4,600
//   must-pay bills (kinds marked must-pay on the categories list) = rent 1,500 + groceries 600 + car insurance 1,200 / 12 = 2,200
//   set aside for yearly costs that are not must-pay (Irregular expenses) = summer trip 2,400 / 12 = 200
//   free for June = 4,600 - 2,200 - 200 - (500 + 200) - 100 = 1,400
const { safeToSpend, nextPayday, envelopeWords, SAFE_SPANS } = await import("./compute.js");
const SPARE = { monthly: 1000, spending: 2800, retirementSaving: 500, goalSaving: 200, debtExtra: 100 };
function june(lines = []) {
  const p = emptyPlan();
  p.accounts.push({ id: "chk", name: "Checking", type: "checking", balance: 5000 });
  p.expenses.push(
    { id: "e1", name: "Rent", category: "housing", amount: 1500, period: "monthly", essential: true },
    { id: "e2", name: "Food", category: "groceries", amount: 600, period: "monthly", essential: true },
    { id: "e3", name: "Eating out", category: "dining", amount: 400, period: "monthly", essential: false },
    { id: "e4", name: "Summer trip", category: "travel", amount: 2400, period: "annual", essential: false },
    { id: "e5", name: "Car insurance", category: "insurance", amount: 1200, period: "annual", essential: true });
  p.transactions.push(...lines);
  return p;
}
const J1 = [tx("r", "2026-06-01", -1500, "housing"), tx("d1", "2026-06-01", -50, "dining")];

test("gap #5, test 1: on the first day of a 30-day month, the week figure = left x 7 / 30 (the plan's month)", () => {
  const s = safeToSpend(june(J1), { today: "2026-06-01", spare: SPARE });
  assert.equal(s.drawn, true); assert.equal(s.mode, "plan");
  assert.deepEqual([s.plan.takeHome, s.plan.mustPay, s.plan.setAside, s.plan.retirement + s.plan.goals, s.plan.debtExtra], [4600, 2200, 200, 700, 100]);
  assert.equal(s.planned, 1400);
  assert.equal(s.spent, 50); assert.equal(s.left, 1350);
  assert.deepEqual([s.daysInMonth, s.daysLeft, s.span, s.rawDays, s.days, s.cut, s.until], [30, 30, "week", 7, 7, false, "2026-06-07"]);
  assert.equal(s.safe, 1350 * 7 / 30);
  assert.equal(s.about, 320, "$315, to the nearest $10 above $100");
  assert.deepEqual(s.plan.mustPayKinds, ["Rent or mortgage", "Groceries", "Insurance"]);
  // the spare can be handed over as a function (the page works Next best action out only when it is needed)
  assert.equal(safeToSpend(june(J1), { today: "2026-06-01", spare: () => SPARE }).safe, s.safe);
});

test("gap #5, test 2: a bill already paid in the ledger is not taken twice; a yearly cost paid comes from what was set aside", () => {
  const without = safeToSpend(june([tx("d1", "2026-06-01", -50, "dining")]), { today: "2026-06-01", spare: SPARE });
  const withRent = safeToSpend(june(J1), { today: "2026-06-01", spare: SPARE });
  assert.equal(withRent.spent, without.spent); assert.equal(withRent.planned, without.planned);
  assert.equal(withRent.billsPaid, 1500);
  // the summer trip paid on the 1st (within 10% of its $2,400) is the set-aside's, not this week's money; one more trip line is spending
  const trip = safeToSpend(june([...J1, tx("t1", "2026-06-01", -2350, "travel"), tx("t2", "2026-06-01", -100, "travel")]), { today: "2026-06-01", spare: SPARE });
  assert.deepEqual([trip.setAsidePaid, trip.spent, trip.left], [2350, 150, 1250]);
  // a yearly charge the bank lines show (no Expenses row): set aside a twelfth, and its own line is not this month's spending
  const p = june([...J1, tx("y1", "2025-06-03", -139, "subscriptions", "PRIME MEMBERSHIP"), tx("y2", "2026-06-03", -139, "subscriptions", "PRIME MEMBERSHIP")]);
  const y = safeToSpend(p, { today: "2026-06-03", spare: SPARE });
  assert.ok(Math.abs(y.plan.setAside - (200 + 139 / 12)) < 1e-9, String(y.plan.setAside));
  assert.deepEqual([y.setAsidePaid, y.spent], [139, 50]);
});

test("gap #5, test 3: transfers between your own accounts are ignored; money out not sorted yet counts as spent", () => {
  const base = safeToSpend(june(J1), { today: "2026-06-01", spare: SPARE });
  const moved = safeToSpend(june([...J1, tx("x", "2026-06-01", -400, "transfer"), { ...tx("x2", "2026-06-01", -300, ""), transferId: "x3" }]), { today: "2026-06-01", spare: SPARE });
  assert.equal(moved.spent, base.spent);
  const unsorted = safeToSpend(june([...J1, tx("u", "2026-06-01", -25, "")]), { today: "2026-06-01", spare: SPARE });
  assert.equal(unsorted.spent, base.spent + 25);
});

test("gap #5, test 4 and the cases: one written sentence per case (R5)", () => {
  const at = (lines, today, opts = {}) => safeToSpend(june(lines), { today, spare: SPARE, ...opts });
  // ok, by span
  let s = at(J1, "2026-06-01");
  assert.deepEqual([s.kind, s.words.headline, s.words.second], ["ok", "About $320 is free to spend until Sunday.", "That keeps your bills and saving covered to the end of June."]);
  assert.equal(at(J1, "2026-06-01", { span: "today" }).words.headline, "About $45 is free to spend today.", "1,350 / 30");
  // Sunday: this week is today
  s = at([...J1, tx("s", "2026-06-28", -1, "dining")], "2026-06-28");
  assert.deepEqual([s.rawDays, s.words.headline], [1, `About $${Math.round(s.left / 3)} is free to spend today.`]);
  // Monday the 29th: the week runs past the month's end, so it stops there
  s = at([...J1, tx("m", "2026-06-29", -1, "dining")], "2026-06-29");
  assert.deepEqual([s.rawDays, s.days, s.cut, s.words.headline], [7, 2, true, `About $${(Math.round(s.left / 10) * 10).toLocaleString("en-US")} is free to spend to the end of June.`]);
  assert.equal(s.safe, s.left, "the whole of what is left: the days left are the span");
  // under $100: to the dollar
  assert.equal(at([...J1, tx("big", "2026-06-01", -1300, "shopping")], "2026-06-01").words.headline, "About $12 is free to spend until Sunday.", "(1,400 - 1,350) x 7 / 30 = 11.67");
  // all spent, and past it (test 4): the alarm
  s = at([...J1, tx("big", "2026-06-01", -1350, "shopping")], "2026-06-01");
  assert.deepEqual([s.kind, s.words.headline, s.words.second, s.about], ["spent", "This month's free money is all spent.", "Anything more this month comes out of the money for bills and saving.", 0]);
  s = at([...J1, tx("big", "2026-06-01", -1490, "shopping")], "2026-06-01");
  assert.deepEqual([s.kind, s.left, s.words.headline, s.words.second, s.safe], ["over", -140, "Spending is $140 past this month's plan.", "Unless more comes in, that $140 comes out of the money for bills and saving.", 0]);
  // the plan's month has nothing free: said as that, not as spending past the plan
  s = safeToSpend(june(J1), { today: "2026-06-01", spare: { ...SPARE, monthly: -1500 } });
  assert.deepEqual([s.kind, s.planned, s.words.headline, s.words.second], ["short", -1100, "Nothing is free to spend this month.", "Your bills and saving need more than comes in after tax."]);
  // envelopes: their own second sentence
  const e = june(J1); e.budgets.push({ id: "b1", category: "dining", amount: 300, period: "monthly", rollover: false });
  s = safeToSpend(e, { today: "2026-06-01" });
  assert.deepEqual([s.mode, s.planned, s.spent, s.words.headline, s.words.second], ["envelopes", 300, 50, "About $58 is free to spend until Sunday.", "That keeps your spending within your envelopes to the end of June."]);
  // a reason to doubt the figure is said (R9): our guesses in the bills; a month mostly of guesses gives no figure at all
  assert.deepEqual(at(J1, "2026-06-01", { spare: { ...SPARE, guessedMonthly: 300 } }).words.doubt, ["Some of the bills it sets aside are our guesses."]);
  assert.deepEqual(at(J1, "2026-06-01", { spare: { ...SPARE, guessedMonthly: 2000, waits: true } }), { drawn: false, why: "guesses" });
});

test("gap #5: a card whose own file is missing is said, not guessed at", async () => {
  const { cardGapPlan } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const p = cardGapPlan("2026-11-02"); p.budgets = [];
  const s = safeToSpend(p, { today: "2026-10-15", spare: SPARE });
  assert.equal(s.drawn, true);
  assert.deepEqual(s.words.doubt, ["It leaves out the $2,610 that went to Visa card this month: its own file isn't in yet."]);
});

test("gap #5: the envelopes that are not bills are the planned money; bills, rollover and spending with no envelope", () => {
  const p = june([...J1, tx("m1", "2026-05-12", -100, "dining"), tx("m2", "2026-05-02", -1500, "housing"), tx("g", "2026-06-01", -200, "groceries"), tx("sh", "2026-06-01", -30, "shopping")]);
  p.budgets.push({ id: "b1", category: "dining", amount: 300, period: "monthly", rollover: true }, { id: "b2", category: "groceries", amount: 600, period: "monthly", rollover: false });
  const s = safeToSpend(p, { today: "2026-06-01" });
  // dining 300 + May's unspent 200 rolled over; groceries is a bill; shopping has no envelope but is not a bill: spent
  assert.deepEqual([s.mode, s.planned, s.spent, s.billsPaid, s.left], ["envelopes", 500, 80, 1700, 420]);
  assert.deepEqual(s.envelopes, [{ label: "Eating out", available: 500 }]);
  // only bill envelopes: the plan's month decides (an envelope list of bills says nothing about the rest)
  p.budgets = [{ id: "b2", category: "groceries", amount: 600, period: "monthly", rollover: false }];
  assert.equal(safeToSpend(p, { today: "2026-06-01", spare: SPARE }).mode, "plan");
  assert.deepEqual(safeToSpend(p, { today: "2026-06-01" }), { drawn: false, why: "plan" }, "no after-tax month to plan with");
});

test("gap #5, test 5: nothing to measure, nothing drawn", () => {
  assert.deepEqual(safeToSpend(emptyPlan(), { today: "2026-06-01", spare: SPARE }), { drawn: false, why: "no files" });
  const e = emptyPlan(); e.budgets.push({ id: "b1", category: "dining", amount: 300, period: "monthly", rollover: false });
  assert.equal(safeToSpend(e, { today: "2026-06-01" }).drawn, false, "envelopes alone: nothing spent is known");
  // files that stop more than 3 days ago, or start after the 4th, do not measure the month so far
  assert.deepEqual(safeToSpend(june(J1), { today: "2026-06-05", spare: SPARE }), { drawn: false, why: "files" });
  assert.equal(safeToSpend(june(J1), { today: "2026-06-04", spare: SPARE }).drawn, true, "3 days behind is the bank's usual delay");
  assert.equal(safeToSpend(june([tx("late", "2026-06-05", -10, "dining")]), { today: "2026-06-05", spare: SPARE }).drawn, false);
  assert.equal(safeToSpend(june([tx("may", "2026-05-31", -10, "dining")]), { today: "2026-06-02", spare: SPARE }).drawn, true, "May's file reaching the 31st covers June 1 and 2");
  // another month than today's, or no date
  assert.deepEqual(safeToSpend(june(J1), { today: "2026-06-01", month: "2026-05", spare: SPARE }), { drawn: false, why: "another month" });
  assert.deepEqual(safeToSpend(june(J1), { spare: SPARE }), { drawn: false, why: "no date" });
});

test("gap #5, test 6: until payday uses the next payday and stops at the month's end; no payday, no chip", () => {
  const p = june(J1);
  assert.deepEqual(safeToSpend(p, { today: "2026-06-01", spare: SPARE }).spans, ["today", "week"]);
  p.income.push({ id: "i1", name: "My pay", type: "salary", personId: "", amount: 2000, period: "biweekly", payday: "2026-05-29" });
  let s = safeToSpend(p, { today: "2026-06-01", spare: SPARE, span: "payday" });
  assert.deepEqual([s.spans, s.nextPayday, s.rawDays, s.days, s.cut], [SAFE_SPANS, "2026-06-12", 11, 11, false]);
  assert.equal(s.safe, 1350 * 11 / 30);
  assert.equal(s.words.headline, "About $500 is free to spend until payday on June 12.");
  // the span is read from the plan's choice (whatIfs.safeSpend) when the page does not pass one
  p.whatIfs = { safeSpend: { span: "payday" } };
  assert.equal(safeToSpend(p, { today: "2026-06-01", spare: SPARE }).span, "payday");
  // a payday after the month's end: the days left in the month
  const q = june([...J1, tx("l", "2026-06-25", -1, "dining")]);
  q.income.push({ id: "i2", type: "salary", personId: "", amount: 5000, period: "monthly", payday: "2026-05-05" });
  q.whatIfs = { safeSpend: { span: "payday" } };
  s = safeToSpend(q, { today: "2026-06-25", spare: SPARE });
  assert.deepEqual([s.nextPayday, s.rawDays, s.daysLeft, s.days, s.cut, s.safe], ["2026-07-05", 10, 6, 6, true, s.left]);
  assert.match(s.words.headline, /^About \$[\d,]+ is free to spend to the end of June\.$/);
  // a saved "payday" with no payday known any more: this week
  q.income = [];
  assert.equal(safeToSpend(q, { today: "2026-06-25", spare: SPARE }).span, "week");
});

test("gap #5: the next payday on each rhythm, never before the pay starts or after it ends", () => {
  const P = (...income) => ({ income });
  const inc = (period, payday, extra = {}) => ({ id: `i-${period}-${payday}`, type: "salary", personId: "", amount: 1000, period, payday, ...extra });
  assert.equal(nextPayday(P(inc("biweekly", "2026-05-29")), "2026-06-12"), "2026-06-26", "strictly after today");
  assert.equal(nextPayday(P(inc("weekly", "2026-06-03")), "2026-06-01"), "2026-06-03", "a payday typed ahead of today");
  assert.deepEqual(["2026-06-01", "2026-06-15", "2026-06-30"].map((t) => nextPayday(P(inc("semimonthly", "2026-05-15")), t)), ["2026-06-15", "2026-06-30", "2026-07-15"]);
  assert.deepEqual(["2026-02-10", "2026-03-01"].map((t) => nextPayday(P(inc("monthly", "2026-01-31")), t)), ["2026-02-28", "2026-03-31"]);
  assert.equal(nextPayday(P(inc("annual", "2026-05-29")), "2026-06-01"), "2026-06-12", "a year's salary is paid every two weeks (payRhythm)");
  assert.equal(nextPayday(P(inc("annual", "2026-05-29", { type: "pension" })), "2026-06-01"), "2026-06-29", "a pension typed as a year comes monthly");
  assert.equal(nextPayday(P(inc("biweekly", "2026-05-29", { endDate: "2026-06-10" })), "2026-06-01"), null, "ended before its next payday");
  assert.equal(nextPayday(P(inc("biweekly", "2026-05-29", { startDate: "2026-06-20" })), "2026-06-01"), "2026-06-26", "not before it starts");
  assert.equal(nextPayday(P(inc("monthly", "2026-05-20"), inc("biweekly", "2026-05-29")), "2026-06-01"), "2026-06-12", "the soonest of two");
  assert.equal(nextPayday(P(inc("once", "2026-05-29"), { ...inc("monthly", "x"), payday: "" }), "2026-06-01"), null);
});

test("opt C19: what the envelopes say, one written sentence per case", () => {
  const env = (envelopes, extra = {}) => ({ month: "2026-06", daysLeft: 18, envelopes, totals: { left: envelopes.reduce((t, e) => t + e.left, 0) }, ...extra });
  const E = (label, left) => ({ label, left });
  const T = { today: "2026-06-12" };
  assert.deepEqual(envelopeWords(env([E("Groceries", 300), E("Eating out", 40)]), T), { head: "$340 is left in your envelopes.", more: "Every envelope is within its amount, with 18 days to go." });
  assert.deepEqual(envelopeWords(env([E("Groceries", -40), E("Eating out", 100)]), T), { head: "$60 is left in your envelopes.", more: "Over on Groceries by $40, with 18 days to go." });
  assert.deepEqual(envelopeWords(env([E("Fun", -10), E("Groceries", -100), E("Eating out", -40), E("Gifts", -5)]), T), { head: "Your envelopes are $155 over.", more: "Over on Groceries by $100, Eating out by $40 and 2 more, with 18 days to go." });
  assert.deepEqual(envelopeWords(env([E("Groceries", -100), E("Eating out", -40)], { daysLeft: 1 }), T).more, "Over on Groceries by $100 and Eating out by $40, with 1 day to go.");
  assert.equal(envelopeWords(env([E("Groceries", 5)], { daysLeft: 0 }), T).more, "Every envelope is within its amount, with today left.");
  // a past month, in its own tense
  assert.deepEqual(envelopeWords(env([E("Groceries", 120)], { daysLeft: 0 }), { today: "2026-07-02" }), { head: "$120 was left in your envelopes in June.", more: "Every envelope stayed within its amount." });
  assert.deepEqual(envelopeWords(env([E("Groceries", -140)], { daysLeft: 0 }), { today: "2026-07-02" }), { head: "Your envelopes went $140 over in June.", more: "Over on Groceries by $140." });
});

// ---------------------------------------------------------------- invariance (gap spec 3.5)
test("gap #5 invariance: compute() is the same with or without the saved span, over every household and fixture plan", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { renterDebtPlan } = await import("../../../qa/fixtures/renter-debt-plan.mjs");
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  const { cardGapPlan } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const { ARCHETYPES } = await import("../../../qa/households/lib/catalog.mjs");
  const { migrate } = await import("../../../core/schema/migrate.js");
  const T = "2026-11-13";
  const plans = [["family", familyPlan(T)], ["renterDebt", renterDebtPlan()], ["retiredCouple", retiredCouplePlan()], ["empty", emptyPlan()], ["cardGap", cardGapPlan("2026-11-02")], ...ARCHETYPES.map((a) => [a.id, a.build()])];
  assert.ok(plans.length >= 19);
  const KEYS = ["month", "label", "dayOfMonth", "daysInMonth", "daysLeft", "envelopes", "totals", "unbudgeted", "suggestions", "hasBudget", "hasData", "suggestFrom", "suggestSkipped", "suggestCards", "unsure", "cover", "stale", "fromExpenses", "fromExpensesTotal"];
  for (const [name, p0] of plans) for (const today of [T, "2026-11-02"]) {
    const p = migrate(structuredClone(p0));
    const before = JSON.stringify(compute(p, { today }));
    assert.deepEqual(Object.keys(compute(p, { today })), KEYS, name);
    for (const span of SAFE_SPANS) {
      const q = structuredClone(p); q.whatIfs = { ...(q.whatIfs ?? {}), safeSpend: { span } };
      assert.equal(JSON.stringify(compute(q, { today })), before, `${name} ${today} ${span}: the saved span changes nothing else`);
    }
    // the saved span changes Safe to spend's span only; absent, it is this week
    const s0 = safeToSpend(p, { today, spare: SPARE });
    const w = structuredClone(p); w.whatIfs = { ...(w.whatIfs ?? {}), safeSpend: { span: "week" } };
    assert.equal(JSON.stringify(safeToSpend(w, { today, spare: SPARE })), JSON.stringify(s0), name);
  }
});

// ---------------------------------------------------------------- the page, drawn with the real kit on the fake DOM
const { FakeElement } = await import("../../../qa/fixtures/fake-dom.mjs");
const kit = await import("../../../core/ui/dom.js");
const { migrate: migrateFor } = await import("../../../core/schema/migrate.js");
const { render: renderBudget } = await import("./view.js");
/** Draw the page as the shell does: store.update records the draft and draws again; Next best action is a stand-in. */
function page(plan0, { today = "2026-06-01", query = {}, spare = SPARE } = {}) {
  let plan = migrateFor(structuredClone(plan0));
  const route = { group: "cashflow", id: "budget", rest: [], query };
  const s = { saved: [], root: null, redraws: 0 };
  const ctx = () => ({ ui: kit, fmt: { ...fmt, today: () => today }, plan, route,
    store: { get: () => plan, update: (fn) => { const dr = structuredClone(plan); fn(dr); s.saved.push(dr); plan = dr; draw(); } },
    computeOf: (key) => (key === "overview/next-best-action" ? (spare ? { ready: true, spare: { held: 0, ...spare } } : { ready: false }) : null),
    redraw: () => { s.redraws++; draw(); } });
  const draw = () => { s.root = new FakeElement("main"); renderBudget(s.root, ctx()); };
  draw();
  s.plan = () => plan;
  s.draw = draw;   // the shell's redraw a moment after a store.update (an Undo's words are set after its update)
  return s;
}
const everything = (el) => [el, ...el.all()];
const isOpen = (d) => d.hasAttribute("open");
const partsOf = (root) => everything(root).filter((e) => e.tagName === "DETAILS" && e.dataset.part);
const partNamed = (root, id) => partsOf(root).find((e) => e.dataset.part === id) ?? null;
/** The words a person sees without opening anything: a shut part shows only its summary. */
function seen(el) {
  const walk = (n) => (n.data !== undefined ? n.data : n.hidden ? "" : n.tagName === "DETAILS" && !isOpen(n) ? walk(n.childNodes.find((c) => c.tagName === "SUMMARY") ?? { data: "" }) : n.childNodes.map(walk).join(" "));
  return walk(el).replace(/\s+/g, " ").trim();
}
const words = (el) => { const walk = (n) => (n.data !== undefined ? n.data : n.childNodes.map(walk).join(" ")); return walk(el).replace(/\s+/g, " ").trim(); };
const chipsIn = (root, id) => everything(root).find((e) => e.dataset?.choice === id)?.all().filter((e) => e.tagName === "BUTTON") ?? [];
const h1Of = (root) => everything(root).find((e) => e.tagName === "H1")?.textContent;
const okLine = (root) => everything(root).find((e) => e.tagName === "DIV" && e.className === "notice ok")?.textContent ?? null;
/** Filled buttons outside shut parts (a link styled as a button counts; outlined, chips and small ones do not). */
const filled = (root) => everything(root).filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && !/secondary|chip|danger|small|ghost|link/.test(e.className) && !e.closest("details"));

test("gap #5 on the page: the headline, its sentence and the span chips; How this is worked out one tap away, each figure linked", () => {
  const s = page(june(J1));
  assert.equal(h1Of(s.root), "About $320 is free to spend until Sunday.");
  assert.match(seen(s.root), /^About \$320 is free to spend until Sunday\. That keeps your bills and saving covered to the end of June\. Today This week Month/);
  const chips = chipsIn(s.root, "safeSpan");
  assert.deepEqual(chips.map((b) => [b.textContent, b.className]), [["Today", "chip"], ["This week", "chip on"]], "no payday known: no Until payday");
  // one part, shut, saying where the figure comes from; the sum inside with each figure linked to its page
  const how = partNamed(s.root, "how");
  assert.deepEqual([partsOf(s.root).filter((p) => p.parentNode?.parentNode?.dataset?.parts !== undefined).length, how.querySelector(".fold-title").textContent, how.querySelector(".fold-status").textContent, isOpen(how)], [1, "How this is worked out", "from your plan", false]);
  assert.equal(words(how).replace(/^How this is worked out from your plan › /, ""),
    "Money in after tax The same month the Dashboard uses. $4,600 Must-pay bills Rent or mortgage, Groceries, Insurance - $2,200 Set aside for yearly and one-time costs - $200 Saving for retirement and goals $500 for retirement, $200 for goals - $700 Extra on debts - $100 Free for June $1,400 Spent so far on everything else June 1 to today, from your bank files - $50 Left for June $1,350 Of the 30 days left in June (today included), the 7 days through Sunday: $1,350 × 7 ÷ 30 = $315, about $320. Spending on must-pay kinds (rent, groceries, the car, insurance and the like) is not counted as spent here: it is set aside above. A yearly or one-time cost paid this month comes from what was set aside for it. Money out that is not sorted into a kind yet counts as spent, so the figure errs low.");
  assert.deepEqual(how.all().filter((e) => e.tagName === "A").map((a) => a.getAttribute("href")), ["#/cashflow/income", "#/cashflow/expenses", "#/cashflow/sinking-funds", "#/goals/goals", "#/debt/payoff", "#/transactions/ledger?month=2026-06"]);
  // R16: opening or shutting saves nothing
  how.setAttribute("open", ""); how.dispatch("toggle"); how.removeAttribute("open"); how.dispatch("toggle");
  assert.equal(s.saved.length, 0);
  assert.ok(filled(s.root).length <= 1, filled(s.root).map((b) => b.textContent).join(", "));
  // "More on this": the deeper pages as questions (each says the page it opens: kit j77, uu-u3 changed the words on purpose)
  assert.match(seen(s.root), /More on this Where did my money go this month\? Where the money goes › What do my once-a-year costs need each month\? Irregular expenses › Would one simple rule be easier\? Budget \(50\/30\/20\) ›$/);
});

test("gap #5 on the page, R7: a span chip saves only whatIfs.safeSpend, and the green line names the new answer", () => {
  const p = june(J1); p.income.push({ id: "i1", name: "My pay", type: "salary", personId: "", amount: 2000, period: "biweekly", payday: "2026-05-29" });
  const s = page(p);
  assert.deepEqual(chipsIn(s.root, "safeSpan").map((b) => b.textContent), ["Today", "This week", "Until payday"]);
  assert.equal(okLine(s.root), null, "no green line before a save");
  chipsIn(s.root, "safeSpan").find((b) => b.textContent === "Today").click();
  assert.equal(s.saved.length, 1);
  assert.deepEqual(s.plan().whatIfs.safeSpend, { span: "today" });
  const was = migrateFor(structuredClone(p)), now = structuredClone(s.plan());
  delete now.whatIfs.safeSpend; delete was.meta; delete now.meta;
  assert.deepEqual(now, { ...was, whatIfs: { ...(was.whatIfs ?? {}) } }, "nothing else in the plan changed");
  assert.equal(okLine(s.root), "Saved. About $45 is free to spend today.");
  assert.equal(h1Of(s.root), "About $45 is free to spend today.");
  assert.equal(chipsIn(s.root, "safeSpan").find((b) => b.className === "chip on").textContent, "Today");
  // the chip already on does nothing; the payday chip: the days until the day before payday
  chipsIn(s.root, "safeSpan").find((b) => b.textContent === "Today").click();
  assert.equal(s.saved.length, 1);
  chipsIn(s.root, "safeSpan").find((b) => b.textContent === "Until payday").click();
  assert.equal(okLine(s.root), "Saved. About $500 is free to spend until payday on June 12.");
  assert.ok(!isOpen(partNamed(s.root, "how")), "no part opened by the save (R17)");
});

test("gap #5 on the page: at or past zero the alarm leads, in amber, with no chips; a past month says its own envelopes", () => {
  const s = page(june([...J1, tx("big", "2026-06-01", -1490, "shopping")]));
  assert.equal(h1Of(s.root), "Spending is $140 past this month's plan.");
  assert.equal(everything(s.root).find((e) => e.className === "notice warn")?.textContent, "Unless more comes in, that $140 comes out of the money for bills and saving.");
  assert.deepEqual(chipsIn(s.root, "safeSpan"), []);
  assert.doesNotMatch(words(partNamed(s.root, "how")), /about \$/, "no span sum when nothing is free");
  // envelopes, a month looked back on from the Monthly review's link: no Safe to spend, the envelopes' own sentence
  const e = june([...J1, tx("m1", "2026-05-12", -340, "dining")]); e.budgets.push({ id: "b1", category: "dining", amount: 300, period: "monthly", rollover: false });
  const back = page(e, { query: { month: "2026-05" } });
  assert.equal(h1Of(back.root), "Your envelopes went $40 over in May.");
  assert.match(seen(back.root), /^Your envelopes went \$40 over in May\. Over on Eating out by \$40\. Month/);
  assert.equal(partNamed(back.root, "how"), null);
  // envelopes and no bank file yet: what they hold, and when spending shows
  const none = emptyPlan(); none.budgets.push({ id: "b1", category: "dining", amount: 300, period: "monthly", rollover: false }, { id: "b2", category: "groceries", amount: 600, period: "monthly", rollover: false });
  assert.match(seen(page(none).root), /^Your 2 envelopes hold \$900 a month\. Spending against them shows once a bank file is in\. Import a bank file Month/);
});

test("opt C19 on the page: envelopes over first, six, then N more envelopes (a fast one never hidden); a save names the new answer", () => {
  const p = june(J1);
  const kinds = ["dining", "fun", "shopping", "travel", "giving", "personal", "pets", "subscriptions", "other", "groceries"];
  kinds.forEach((c, i) => p.budgets.push({ id: `b${i}`, category: c, amount: 100 + i * 10, period: "monthly", rollover: false }));
  p.transactions.push(tx("o", "2026-06-01", -170, "pets"), tx("f", "2026-06-01", -90, "subscriptions"));
  // (the page keeps a month picked by an earlier arrival: this one asks for June, as the Monthly review's link does)
  const s = page(p, { query: { month: "2026-06" } });
  // flexible envelopes 1,260 (all but groceries); spent 50 + 170 + 90 = 310; left 950; this week 950 x 7 / 30 = 221.67
  assert.equal(h1Of(s.root), "About $220 is free to spend until Sunday.");
  const card = everything(s.root).find((e) => e.tagName === "SECTION" && e.querySelector("H2")?.textContent === "Envelopes");
  // which envelopes are over leads their card when Safe to spend is the headline (no second "left" total: critic 1)
  assert.match(seen(card), /^Envelopes Over on Pets by \$10, with 29 days to go\. 🐾 Pets \$170 of \$160 \$10 over/);   // (ue-e2 item 8: "$10 over", no pill)
  const shown = everything(card).filter((e) => e.tagName === "LI" && !e.closest("details")).map((li) => li.querySelector(".t").textContent.trim());
  assert.equal(shown[0], "Pets", "the envelope that is over comes first");
  assert.ok(shown.some((t) => t.startsWith("Subscriptions spending fast")), "spending fast is kept in sight");
  const more = partNamed(card, "envelopes");
  assert.equal(more.querySelector(".fold-title").textContent, `${10 - shown.length} more envelopes`);
  assert.ok(!isOpen(more));
  // add an envelope: a must-pay one leaves what is free as it was, so the green line says only that it was added
  const add = (category, amount) => {
    const c = everything(s.root).find((e) => e.tagName === "SECTION" && e.querySelector("H2")?.textContent === "Envelopes");
    c.all().find((e) => e.tagName === "BUTTON" && e.textContent === "+ Add another envelope").click();
    const form = everything(s.root).find((e) => e.tagName === "FORM");
    form.reset = () => {};   // (the stand-in DOM has no form reset)
    form.querySelector('[name="category"]').value = category;
    form.querySelector('[name="amount"]').value = amount;
    form.dispatch("submit");
  };
  add("health", "75");
  assert.equal(s.saved.length, 1);
  assert.equal(h1Of(s.root), "About $220 is free to spend until Sunday.");
  assert.equal(okLine(s.root), "Envelope added.");
  // a flexible one (Fun and hobbies from $110 to $410): 1,250 left, this week 291.67: the green line names the new answer (R7)
  add("fun", "410");
  assert.equal(s.saved.length, 2);
  assert.equal(okLine(s.root), "Envelope added. About $290 is free to spend until Sunday.");
});

test("S11: after a save no part opens or shuts (a span chip, an envelope added, an envelope changed: none is saved inside a part)", () => {
  const openOf = (root) => Object.fromEntries(partsOf(root).map((e) => [e.dataset.part, isOpen(e)]));
  const p = june(J1);
  ["dining", "fun", "shopping", "travel", "giving", "personal", "pets", "subscriptions", "other", "groceries"].forEach((c, i) => p.budgets.push({ id: `b${i}`, category: c, amount: 100 + i * 10, period: "monthly", rollover: false }));
  const s = page(p, { query: { month: "2026-06" } });
  const before = openOf(s.root);
  // ("way": Set my own numbers, gap #37, and "paycheck": By paycheck, item 40, are there once an envelope exists; nothing here
  // is saved inside them, so they stay shut)
  assert.deepEqual(Object.keys(before).sort(), ["envelopes", "how", "paycheck", "way"], "the parts this test watches are drawn");
  assert.ok(Object.values(before).every((o) => o === false));
  // a span chip (in the headline's card)
  chipsIn(s.root, "safeSpan").find((b) => b.textContent === "Today").click();
  assert.equal(s.saved.length, 1);
  assert.deepEqual(openOf(s.root), before);
  // an envelope added from "+ Add another envelope" (under the list, outside the parts)
  const card = () => everything(s.root).find((e) => e.tagName === "SECTION" && e.querySelector("H2")?.textContent === "Envelopes");
  card().all().find((e) => e.tagName === "BUTTON" && e.textContent === "+ Add another envelope").click();
  const form = everything(s.root).find((e) => e.tagName === "FORM");
  form.reset = () => {};
  form.querySelector('[name="category"]').value = "health";
  form.querySelector('[name="amount"]').value = "75";
  form.dispatch("submit");
  assert.equal(s.saved.length, 2);
  assert.deepEqual(openOf(s.root), before);
  // an envelope changed from its row (the form opens under the list, outside the parts)
  card().all().find((e) => e.tagName === "LI" && e.getAttribute("role") === "button").click();
  const edit = everything(s.root).find((e) => e.tagName === "FORM");
  edit.querySelector('[name="amount"]').value = "333";
  edit.dispatch("submit");
  assert.equal(s.saved.length, 3);
  assert.deepEqual(openOf(s.root), before);
});

// ---------------------------------------------------------------- the critic's findings on gap #5 (2026-11-13)
test("gap #5 critic 1: with Safe to spend as the headline, the Envelopes card says no second 'left' total", () => {
  // dining (not a bill) 300, groceries (a bill) 600 with 200 spent: all envelopes have 650 left, Safe to spend's month 250
  const p = june([...J1, tx("g", "2026-06-01", -200, "groceries")]);
  p.budgets.push({ id: "b1", category: "dining", amount: 300, period: "monthly", rollover: false }, { id: "b2", category: "groceries", amount: 600, period: "monthly", rollover: false });
  const s = page(p, { query: { month: "2026-06" } });
  assert.equal(h1Of(s.root), "About $58 is free to spend until Sunday.", "250 x 7 / 30");
  const card = everything(s.root).find((e) => e.tagName === "SECTION" && e.querySelector("H2")?.textContent === "Envelopes");
  assert.match(seen(card), /^Envelopes Every envelope is within its amount, with 29 days to go\. 🛒 Groceries/);
  assert.doesNotMatch(seen(s.root), /left in your envelopes/);
  // the alarm: the card names the envelope that is over, and no total "left" beside "past this month's plan"
  const a = june([...J1, tx("g", "2026-06-01", -200, "groceries"), tx("big", "2026-06-01", -400, "dining")]);
  a.budgets = p.budgets;
  const t = page(a, { query: { month: "2026-06" } });
  assert.equal(h1Of(t.root), "Spending is $150 past this month's plan.");
  const c2 = everything(t.root).find((e) => e.tagName === "SECTION" && e.querySelector("H2")?.textContent === "Envelopes");
  assert.match(seen(c2), /^Envelopes Over on Eating out by \$150, with 29 days to go\. 🍽️ Eating out \$450 of \$300 \$150 over/);
  assert.doesNotMatch(seen(t.root), /left in your envelopes/);
});

test("gap #5 critic 2: the alarm's second sentence is true in each mode, and never says 'what is left' when nothing is", () => {
  const at = (lines) => safeToSpend(june(lines), { today: "2026-06-01", spare: SPARE });
  assert.equal(at([...J1, tx("big", "2026-06-01", -1350, "shopping")]).words.second, "Anything more this month comes out of the money for bills and saving.");
  assert.equal(at([...J1, tx("big", "2026-06-01", -1490, "shopping")]).words.second, "Unless more comes in, that $140 comes out of the money for bills and saving.");
  const env = (lines) => { const p = june(lines); p.budgets.push({ id: "b1", category: "dining", amount: 300, period: "monthly", rollover: false }); return safeToSpend(p, { today: "2026-06-01" }); };
  let s = env([...J1, tx("big", "2026-06-01", -250, "dining")]);
  assert.deepEqual([s.mode, s.kind, s.words.second], ["envelopes", "spent", "Your envelopes for spending are used up: anything more comes out of money meant for bills or saving."]);
  s = env([...J1, tx("big", "2026-06-01", -390, "dining")]);
  assert.deepEqual([s.mode, s.kind, s.words.headline, s.words.second], ["envelopes", "over", "Spending is $140 past this month's plan.", "Your envelopes for spending don't cover that $140, so it comes out of money meant for bills or saving."]);
  for (const x of [at([...J1, tx("big", "2026-06-01", -1490, "shopping")]), s]) assert.doesNotMatch(x.words.second, /what is left/);
});

test("gap #5 critic 3: spending with no envelope is said when it comes off the envelopes' money", () => {
  const p = june([...J1, tx("sh", "2026-06-01", -30, "shopping"), tx("u", "2026-06-01", -12, "")]);
  p.budgets.push({ id: "b1", category: "dining", amount: 300, period: "monthly", rollover: false });
  const s = safeToSpend(p, { today: "2026-06-01" });
  // dining 50 from its envelope; shopping 30 and 12 not sorted yet have no envelope: 300 - 92 = 208
  assert.deepEqual([s.spent, s.noEnvelope, s.left], [92, 42, 208]);
  assert.equal(s.words.second, "That keeps your spending within your envelopes to the end of June, counting the $42 spent with no envelope.");
  // none with no envelope: the sentence as before; the plan's month has no envelopes to speak of
  p.transactions = p.transactions.filter((t) => !["sh", "u"].includes(t.id));
  assert.deepEqual([safeToSpend(p, { today: "2026-06-01" }).noEnvelope, safeToSpend(p, { today: "2026-06-01" }).words.second], [0, "That keeps your spending within your envelopes to the end of June."]);
  assert.equal(safeToSpend(june([...J1, tx("sh", "2026-06-01", -30, "shopping")]), { today: "2026-06-01", spare: SPARE }).words.second, "That keeps your bills and saving covered to the end of June.");
  // and in How this is worked out, the spent line says how much of it had no envelope
  p.transactions.push(tx("sh", "2026-06-01", -30, "shopping"));
  const how = partNamed(page(p, { query: { month: "2026-06" } }).root, "how");
  assert.match(words(how), /Spent so far on everything else June 1 to today, from your bank files; \$30 of it with no envelope - \$80/);
});

test("gap #5 critic 4: with Safe to spend leading and no envelope yet, what an envelope is moves to the first card that offers one", () => {
  // (uu-u3: the words say what an envelope is, p2-empty-intros-jargon; changed on purpose)
  const INTRO = "An envelope is the amount for one kind of spending each month; this page shows what is spent, what is left and whether you are on pace.";
  const s = page(june(J1));
  assert.equal(h1Of(s.root), "About $320 is free to spend until Sunday.");
  const text = seen(s.root);
  assert.equal(text.split(INTRO).length - 1, 1, "said once");
  assert.ok(text.indexOf(`Spent this month with no envelope ${INTRO}`) > 0, text.slice(0, 400));
  // with an envelope there is nothing to explain; without Safe to spend the hero says it, as before
  const e = june(J1); e.budgets.push({ id: "b1", category: "dining", amount: 300, period: "monthly", rollover: false });
  assert.doesNotMatch(seen(page(e, { query: { month: "2026-06" } }).root), /An envelope is the amount/);
  // without Safe to spend, the Expenses page is the start (uu-u3: expHero now also with a bank file that holds no whole month),
  // and the hero's last line says what an envelope becomes
  assert.match(seen(page(june(J1), { today: "2026-06-20" }).root), /^Give each kind of spending a limit\. Your Expenses page has 5 kinds of spending, .* Each becomes an envelope: a limit for the month/);
});

test("gap #5 critic 5: two chips never give the same answer (Sunday, the month's last day, payday the same as Sunday)", () => {
  const sun = (extra = []) => june([...J1, tx("s", "2026-06-28", -1, "dining"), ...extra]);
  // Sunday the 28th: this week is today, so only Today is offered, and a saved "This week" reads as today
  let s = safeToSpend(sun(), { today: "2026-06-28", spare: SPARE });
  assert.deepEqual([s.spans, s.span, s.days], [["today"], "today", 1]);
  assert.match(s.words.headline, /is free to spend today\.$/);
  // with a payday (biweekly from May 29: July 10, after the month's end): Today and Until payday, the 3 days left
  const pay = { id: "i1", name: "My pay", type: "salary", personId: "", amount: 2000, period: "biweekly", payday: "2026-05-29" };
  const p = sun(); p.income.push(pay);
  s = safeToSpend(p, { today: "2026-06-28", spare: SPARE });
  assert.deepEqual([s.spans, s.span], [["today", "payday"], "today"]);
  assert.equal(safeToSpend(p, { today: "2026-06-28", spare: SPARE, span: "payday" }).days, 3);
  // the month's last day: every span is today
  const last = june([...J1, tx("l", "2026-06-30", -1, "dining")]); last.income.push(pay);
  assert.deepEqual(safeToSpend(last, { today: "2026-06-30", spare: SPARE }).spans, ["today"]);
  // Thursday the 25th with a weekly payday on Monday the 29th: until payday is this week (4 days), so no third chip;
  // a saved "Until payday" reads as this week
  const thu = june([...J1, tx("t", "2026-06-25", -1, "dining")]);
  thu.income.push({ ...pay, period: "weekly", payday: "2026-06-22" });
  thu.whatIfs = { safeSpend: { span: "payday" } };
  s = safeToSpend(thu, { today: "2026-06-25", spare: SPARE });
  assert.deepEqual([s.nextPayday, s.spans, s.span, s.days], ["2026-06-29", ["today", "week"], "week", 4]);
  // on the page: one span left draws no chips; two draw two, the one in use on
  const q = { query: { month: "2026-06" } };
  assert.deepEqual(chipsIn(page(sun(), { today: "2026-06-28", ...q }).root, "safeSpan"), []);
  assert.deepEqual(chipsIn(page(p, { today: "2026-06-28", ...q }).root, "safeSpan").map((b) => [b.textContent, b.className]), [["Today", "chip on"], ["Until payday", "chip"]]);
});

// gap #24 (2026-11-14): a purchase split across categories comes off each envelope for its own part
test("gap #24: an envelope's spent counts the part of a split purchase in its category, and the month's spending counts the purchase once", async () => {
  const { samplePlan: sample24 } = await import("../../../qa/fixtures/sample-plan.mjs");
  const mk = (split) => {
    const p = sample24();
    p.budgets = [{ id: "b1", category: "shopping", amount: 400, period: "monthly", rollover: false }, { id: "b2", category: "groceries", amount: 900, period: "monthly", rollover: false }];
    p.transactions.push({ id: "s1", date: "2026-09-12", amount: -300, payee: "Big Box Store", accountId: "chk", category: "groceries", tags: [], note: "",
      ...(split ? { splits: [{ category: "shopping", amount: -100 }, { category: "groceries", amount: -200 }] } : {}) });
    return compute(p, { today: "2026-09-30", month: "2026-09" });
  };
  const whole = mk(false), split = mk(true);
  const spent = (d, cat) => d.envelopes.find((e) => e.category === cat).spent;
  // $100.00 of the $300.00 moves from the groceries envelope to the shopping one
  assert.ok(Math.abs(spent(split, "shopping") - (spent(whole, "shopping") + 100)) < 0.005);
  assert.ok(Math.abs(spent(split, "groceries") - (spent(whole, "groceries") - 100)) < 0.005);
  const all = (d) => d.envelopes.reduce((s, e) => s + e.spent, 0) + d.unbudgeted.reduce((s, u) => s + u.spent, 0);
  assert.ok(Math.abs(all(split) - all(whole)) < 0.005, "nothing counted twice");
});

// ---------------------------------------------------------------- Budget your way (gap #37, 2026-11-14)
const { wayOf, setWay, jobOf, threeOf, moveProblem, moneyNote, dropOrphanMoves, envelopeWords: wordsOfEnvelopes } = await import("./compute.js");
/** Groceries $450 (rolls over) and Eating out $100, as plan(): August spent 380 and 140, September so far 215 and 60. */
const withWay = (bp) => { const p = plan(); p.budgetPlan = bp; return p; };
const envOf = (d, c) => d.envelopes.find((e) => e.category === c);

test("gap #37, formula: an envelope's money this month = budget + rollover + moves in - moves out", () => {
  const d = compute(withWay({ moves: [{ id: "m1", month: "2026-09", from: "groceries", to: "dining", amount: 40 }] }), { today: "2026-09-15" });
  const g = envOf(d, "groceries"), n = envOf(d, "dining");
  assert.deepEqual([g.amount, g.carried, g.moved, g.owed, g.available, g.left], [450, 70, -40, 0, 480, 265], "450 + 70 rolled over - 40 moved out; 215 spent");
  assert.deepEqual([n.amount, n.carried, n.moved, n.owed, n.available, n.left], [100, 0, 40, 0, 140, 80], "100 + 40 moved in; 60 spent");
  assert.equal(n.pace, "on", "60 of 140 by mid-month is no longer fast");
  assert.deepEqual(d.way.moves, [{ id: "m1", month: "2026-09", from: "groceries", to: "dining", amount: 40, fromLabel: "Groceries", toLabel: "Eating out" }]);
});

test("gap #37: moves add to zero (the envelopes' total is what it was), and a move to an envelope that is gone moves nothing", () => {
  const base = compute(plan(), { today: "2026-09-15" });
  const moves = [{ id: "m1", month: "2026-09", from: "groceries", to: "dining", amount: 40 }, { id: "m2", month: "2026-09", from: "dining", to: "groceries", amount: 12.5 },
    { id: "m3", month: "2026-09", from: "groceries", to: "travel", amount: 99 },          // no Travel envelope: ignored, or $99 would vanish
    { id: "m4", month: "2026-09", from: "groceries", to: "groceries", amount: 5 }, { id: "m5", month: "2026-09", from: "groceries", to: "dining", amount: -5 }, { id: "m6", month: "2026-10", from: "groceries", to: "dining", amount: 50 }];
  const d = compute(withWay({ moves }), { today: "2026-09-15" });
  assert.equal(d.envelopes.reduce((t, e) => t + e.moved, 0), 0);
  assert.deepEqual([envOf(d, "groceries").moved, envOf(d, "dining").moved], [-27.5, 27.5]);
  assert.deepEqual(d.totals, base.totals, "available, spent and left in all are unchanged by moving money");
  assert.deepEqual(d.way.moves.map((m) => m.id), ["m1", "m2"], "only this month's moves between two envelopes");
});

test("gap #37, the carry: with 'Overspending comes out of next month', last month's overspending comes off this month; unticked, it does not", () => {
  // August: Eating out spent 140 of 100 (40 over); Groceries 380 of 450 (70 under, rolled over as before)
  const off = compute(withWay({}), { today: "2026-09-15" });
  assert.deepEqual([envOf(off, "dining").owed, envOf(off, "dining").available], [0, 100]);
  const on = compute(withWay({ carryOver: true }), { today: "2026-09-15" });
  assert.deepEqual([envOf(on, "dining").owed, envOf(on, "dining").available, envOf(on, "dining").left, envOf(on, "dining").pace], [40, 60, 0, "ahead"], "100 - 40 over last month; 60 spent");
  assert.deepEqual([envOf(on, "groceries").owed, envOf(on, "groceries").carried, envOf(on, "groceries").available], [0, 70, 520], "an envelope that stayed within its amount owes nothing");
  assert.equal(on.way.carryOver, true);
  // money moved in last month covered part of it: August's Eating out had 100 + 25, so 15 over; Groceries had 450 - 25, so 45 rolls over
  const moved = compute(withWay({ carryOver: true, moves: [{ id: "a", month: "2026-08", from: "groceries", to: "dining", amount: 25 }] }), { today: "2026-09-15" });
  assert.deepEqual([envOf(moved, "dining").owed, envOf(moved, "dining").available], [15, 85]);
  assert.deepEqual([envOf(moved, "groceries").carried, envOf(moved, "groceries").available], [45, 495]);
  // more owed than the envelope holds: nothing is available, the bar is full, never a negative width
  const p = withWay({ carryOver: true }); p.transactions.push(tx("big", "2026-08-20", -300, "dining"));
  const deep = envOf(compute(p, { today: "2026-09-15" }), "dining");
  assert.deepEqual([deep.owed, deep.available, deep.share, deep.pace], [340, -240, 1, "over"]);
});

test("gap #37: wayOf reads with defaults, and setWay keeps only what differs from them", () => {
  assert.deepEqual(wayOf(emptyPlan()), { method: "envelopes", carryOver: false, moves: [], hold: {} });
  assert.deepEqual(wayOf({ budgetPlan: { method: "something", carryOver: "yes", moves: [{ id: "x" }, null, { id: "m", month: "2026-09", from: "a", to: "b", amount: "12.345" }], hold: { "2026-09": 80, "2026-10": 0, soon: 5 } } }),
    { method: "envelopes", carryOver: false, moves: [{ id: "m", month: "2026-09", from: "a", to: "b", amount: 12.35 }], hold: { "2026-09": 80 } });
  const p = emptyPlan();
  setWay(p, { method: "zero" }); assert.deepEqual(p.budgetPlan, { method: "zero" });
  setWay(p, { carryOver: true, hold: { month: "2026-09", amount: 120 } }); assert.deepEqual(p.budgetPlan, { method: "zero", carryOver: true, hold: { "2026-09": 120 } });
  setWay(p, { addMove: { id: "m1", month: "2026-09", from: "groceries", to: "dining", amount: 40 } }); assert.deepEqual(p.budgetPlan.moves, [{ id: "m1", month: "2026-09", from: "groceries", to: "dining", amount: 40 }]);
  setWay(p, { removeMove: "m1", carryOver: false, hold: { month: "2026-09", amount: 0 } }); assert.deepEqual(p.budgetPlan, { method: "zero" });
  setWay(p, { method: "three" }); assert.deepEqual(p.budgetPlan, { method: "three" });
  setWay(p, { method: "envelopes" }); assert.equal("budgetPlan" in p, false, "Envelopes with no option set is a plan with no budgetPlan again");
});

test("gap #37: a move that cannot be made says what to change", () => {
  const d = compute(plan(), { today: "2026-09-15" });   // Groceries has $305 left, Eating out $40
  assert.equal(moveProblem(d, { from: "groceries", to: "dining", amount: 40 }), null);
  assert.equal(moveProblem(d, { from: "groceries", to: "groceries", amount: 40 }), "Pick two different envelopes: the money moves from one to the other.");
  assert.equal(moveProblem(d, { from: "groceries", to: "travel", amount: 40 }), "Pick the envelope the money comes from and the one it goes to.");
  assert.equal(moveProblem(d, { from: "groceries", to: "dining", amount: 0 }), "Type how much to move: an amount above 0.");
  assert.equal(moveProblem(d, { from: "groceries", to: "dining", amount: 400 }), "Groceries has $305 left this month. Move that much or less.");
  const p = plan(); p.transactions.push(tx("o", "2026-09-10", -90, "dining"));
  assert.equal(moveProblem(compute(p, { today: "2026-09-15" }), { from: "dining", to: "groceries", amount: 5 }), "Eating out has nothing left this month. Pick an envelope that still has money in it.");
});

test("gap #37, formula and the case sentences: to give a job = take-home + held from last month - envelopes - saving in the plan - held for next month", () => {
  // SPARE: 1,000 spare + 2,800 spending + 500 + 200 + 100 saving = 4,600 after tax; saving 800
  const at = (amounts, bp = { method: "zero" }) => { const p = emptyPlan(); amounts.forEach((a, i) => p.budgets.push({ id: `b${i}`, category: ["groceries", "dining", "housing"][i], amount: a, period: "monthly", rollover: false })); p.budgetPlan = bp; return jobOf(compute(p, { today: "2026-06-01" }), { spare: SPARE }); };
  const give = at([600, 300]);
  assert.deepEqual([give.drawn, give.kind, give.takeHome, give.heldIn, give.envelopes, give.saving, give.heldOut, give.toGive], [true, "give", 4600, 0, 900, 800, 0, 2900]);
  assert.deepEqual(give.words, { head: "$2,900 still to give a job this month.", more: "Put it in an envelope, or hold it for next month." });
  // held from May comes in; held for July goes out
  const held = at([600, 300], { method: "zero", hold: { "2026-05": 100, "2026-06": 500 } });
  assert.deepEqual([held.heldIn, held.heldOut, held.toGive], [100, 500, 2500]);
  assert.equal(held.words.head, "$2,500 still to give a job this month.");
  const done = at([600, 300, 2900]);
  assert.deepEqual([done.kind, done.toGive], ["done", 0]);
  assert.deepEqual(done.words, { head: "Every dollar has a job this month.", more: "What comes in after tax is all in an envelope, in saving or held for next month." });
  const over = at([600, 300, 3100]);
  assert.deepEqual([over.kind, over.toGive], ["over", -200]);
  assert.deepEqual(over.words, { head: "You have given out $200 more than you have this month.", more: "Take $200 out of your envelopes so the month adds up." });
  // a function is called only when needed; rollover and moves do not change it (they are last month's or net to zero)
  const p = plan(); p.budgetPlan = { method: "zero", moves: [{ id: "m", month: "2026-09", from: "groceries", to: "dining", amount: 40 }] };
  assert.equal(jobOf(compute(p, { today: "2026-09-15" }), { spare: () => SPARE }).toGive, 4600 - 550 - 800);
  // nothing to say yet: what it waits for
  const d = compute(p, { today: "2026-09-15" });
  assert.deepEqual(jobOf(compute(emptyPlan(), { today: "2026-09-15" }), { spare: SPARE }), { drawn: false, why: "no envelopes", words: { wait: "Every dollar a job starts with an envelope: add your first one below." } });
  assert.deepEqual(jobOf(d, { spare: null }), { drawn: false, why: "plan", words: { wait: "What is still to give a job shows once your pay is on the Income page." } });
  assert.deepEqual(jobOf(d, { spare: { ...SPARE, waits: true } }), { drawn: false, why: "guesses", words: { wait: "What is still to give a job shows once your pay and bills are your own figures: too much of the month is still our guess." } });
});

test("gap #37, formula and the case sentences: three numbers (fixed = must-pay kinds, once a year = Irregular expenses' month, flexible = the rest)", () => {
  // Expenses: rent 1,500 + food 600 + car insurance 1,200 a year (100) are must-pay: 2,200; eating out 400 is flexible; the
  // summer trip, 2,400 a year, is once a year: 200 a month (the same figures as "How this is worked out": 2,200 and 200)
  const t = threeOf(june(J1), { today: "2026-06-01" });
  assert.equal(t.source, "expenses");
  assert.deepEqual(t.tiles, [
    { key: "fixed", label: "Must-pay bills", plan: 2200, spent: 1500, left: 700 },
    { key: "flexible", label: "Flexible spending", plan: 400, spent: 50, left: 350 },
    { key: "yearly", label: "Once-a-year costs", plan: 200, spent: 0, left: 200 }]);
  assert.deepEqual(t.words, { head: "$350 of your flexible money is left this month.", more: "Must-pay bills are within their plan." });
  // the trip paid this month comes from what was set aside, never from flexible; flexible past its plan; bills past theirs
  const over = threeOf(june([...J1, tx("trip", "2026-06-01", -2400, "travel"), tx("d2", "2026-06-01", -420, "dining"), tx("g", "2026-06-01", -900, "groceries")]), { today: "2026-06-01" });
  assert.deepEqual(over.tiles.map((x) => [x.spent, x.left]), [[2400, -200], [470, -70], [2400, -2200]]);
  assert.deepEqual(over.words, { head: "Flexible spending is $70 past its plan this month.", more: "Must-pay bills are $200 past their plan." });
  // a month looked back on, in its own tense
  const back = threeOf(june([...J1, tx("m", "2026-05-12", -460, "dining")]), { today: "2026-06-01", month: "2026-05" });
  assert.deepEqual(back.words, { head: "Flexible spending went $60 past its plan in May.", more: "Must-pay bills stayed within their plan." });
  const fine = threeOf(june([...J1, tx("m", "2026-05-12", -100, "dining"), tx("r5", "2026-05-01", -2300, "housing")]), { today: "2026-06-01", month: "2026-05" });
  assert.deepEqual(fine.words, { head: "$300 of your flexible money was left in May.", more: "Must-pay bills went $100 past their plan." });
  // no bank file yet: the plan for a month
  // (critic P4: the headline names an answer, 2,200 + 400 + 200)
  assert.deepEqual(threeOf(june(), { today: "2026-06-01" }).words, { head: "Your plan is $2,800 a month, in three numbers.", more: "What you spend against each one shows once a bank file is in." });
  // nothing on Expenses: the envelopes stand in (those for must-pay kinds are fixed)
  const env = threeOf(plan(), { today: "2026-09-15" });
  assert.equal(env.source, "envelopes");
  assert.deepEqual(env.tiles.map((x) => [x.plan, x.spent]), [[520, 1715], [100, 60], [0, 0]], "groceries 450 + 70 rolled over; housing 1,500 has no envelope but is must-pay spending");
  // neither: say what to do first
  const none = threeOf(emptyPlan(), { today: "2026-09-15" });
  assert.equal(none.source, null);
  assert.deepEqual(none.words, { head: "Three numbers need your bills first.", more: "Add them on the Expenses page, or give each kind of spending an envelope below." });
  assert.deepEqual(none.tiles.map((x) => x.plan), [null, null, null]);
});

test("gap #37 invariance: with no budgetPlan every figure is what it was, and an empty or default one changes nothing but its own fields", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { renterDebtPlan } = await import("../../../qa/fixtures/renter-debt-plan.mjs");
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  const { cardGapPlan } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const { ARCHETYPES } = await import("../../../qa/households/lib/catalog.mjs");
  const T = "2026-11-13";
  const plans = [["family", familyPlan(T)], ["renterDebt", renterDebtPlan()], ["retiredCouple", retiredCouplePlan()], ["empty", emptyPlan()], ["cardGap", cardGapPlan("2026-11-02")], ...ARCHETYPES.map((a) => [a.id, a.build()])];
  assert.ok(plans.length >= 19);
  const strip = (d) => { const c = structuredClone(d); delete c.way; for (const e of c.envelopes) { delete e.moved; delete e.owed; } return c; };
  let withEnvelopes = 0;
  for (const [name, p0] of plans) for (const give of [false, true]) for (const today of [T, "2026-11-02"]) {
    const p = migrateFor(structuredClone(p0));
    assert.equal("budgetPlan" in p, false, `${name}: no invented household has a budgetPlan, and migrate adds none`);
    // envelopes for every household, so the envelope sums are compared too
    if (give) p.budgets = [{ id: "x1", category: "groceries", amount: 600, period: "monthly", rollover: true }, { id: "x2", category: "dining", amount: 150, period: "monthly", rollover: false }, { id: "x3", category: "fun", amount: 80, period: "monthly", rollover: true }];
    const d0 = compute(p, { today });
    if (d0.envelopes.length) withEnvelopes++;
    assert.equal("way" in d0, false, name);
    assert.ok(d0.envelopes.every((e) => !("moved" in e) && !("owed" in e)), name);
    const before = JSON.stringify(d0), s0 = JSON.stringify(safeToSpend(p, { today, spare: SPARE }));
    for (const bp of [{}, { method: "envelopes" }, { method: "envelopes", moves: [], hold: {} }, { carryOver: false }, { method: "zero" }, { method: "three" }, { moves: [{ id: "m", month: "2026-11", from: "groceries", to: "no-such-kind", amount: 50 }] }]) {
      const q = structuredClone(p); q.budgetPlan = bp;
      const d = compute(q, { today });
      assert.equal(JSON.stringify(strip(d)), before, `${name} ${today} ${JSON.stringify(bp)}: the envelopes' figures are unchanged`);
      assert.ok(d.envelopes.every((e) => e.moved === 0 && e.owed === 0), name);
      assert.equal(JSON.stringify(safeToSpend(q, { today, spare: SPARE })), s0, `${name}: Safe to spend is unchanged`);
      if (d.hasBudget && d.hasData) assert.deepEqual(wordsOfEnvelopes(d, { today }), wordsOfEnvelopes(d0, { today }), name);
    }
  }
  assert.ok(withEnvelopes >= 38);
});

test("gap #37: Safe to spend reads the envelopes after moves and the carry (money moved into a spending envelope is free to spend)", () => {
  // dining 300 (spending), groceries 600 (a bill); 50 spent on dining on June 1: left 250, the week 250 x 7 / 30 = 58.33
  const p = june(J1); p.budgets.push({ id: "b1", category: "dining", amount: 300, period: "monthly", rollover: false }, { id: "b2", category: "groceries", amount: 600, period: "monthly", rollover: false });
  assert.equal(safeToSpend(p, { today: "2026-06-01", spare: SPARE }).planned, 300);
  p.budgetPlan = { moves: [{ id: "m", month: "2026-06", from: "groceries", to: "dining", amount: 120 }] };
  const s = safeToSpend(p, { today: "2026-06-01", spare: SPARE });
  assert.deepEqual([s.planned, s.left, s.about], [420, 370, 86]);
});

test("gap #37 on the page: nothing new until there is an envelope; then one quiet row, shut, saying Envelopes", () => {
  assert.equal(partNamed(page(june(J1)).root, "way"), null, "no envelope yet: the page is as it was");
  assert.equal(partNamed(page(emptyPlan()).root, "way"), null);
  assert.doesNotMatch(words(page(emptyPlan()).root), /\bnull\b/, "with no part to offer nothing is drawn in its place");
  const p = june(J1); p.budgets.push({ id: "b1", category: "dining", amount: 300, period: "monthly", rollover: false }, { id: "b2", category: "groceries", amount: 600, period: "monthly", rollover: false });
  const s = page(p, { query: { month: "2026-06" } });
  const way = partNamed(s.root, "way");
  assert.deepEqual([way.querySelector(".fold-title").textContent, way.querySelector(".fold-status").textContent, isOpen(way)], ["How I budget", "Envelopes", false]);
  assert.equal(h1Of(s.root), "About $58 is free to spend until Sunday.", "the headline is Safe to spend, as before");
  assert.doesNotMatch(seen(s.root), /job|Three numbers|moved|Hold for/);
  assert.ok(filled(s.root).length <= 1);
  // inside: the three ways, Envelopes on, what overspending does, and Move money as an outlined button
  assert.deepEqual(chipsIn(way, "budgetWay").map((b) => [b.textContent, b.className]), [["Envelopes", "chip on"], ["Every dollar a job", "chip"], ["Three numbers", "chip"]]);
  assert.deepEqual(chipsIn(way, "carryOver").map((b) => [b.textContent, b.className]), [["It ends with the month", "chip on"], ["It comes out of next month", "chip"]]);
  assert.deepEqual(chipsIn(way, "hold"), [], "holding money is part of giving every dollar a job");
  assert.deepEqual(way.all().filter((e) => e.tagName === "BUTTON" && !/chip/.test(e.className)).map((b) => [b.textContent, b.className]), [["Move money between envelopes", "secondary"]]);
  // R16: opening or shutting saves nothing
  way.setAttribute("open", ""); way.dispatch("toggle"); way.removeAttribute("open"); way.dispatch("toggle");
  assert.equal(s.saved.length, 0);
});

test("gap #37 on the page: Every dollar a job leads with what is still to give; the save says so and its part stays open; Envelopes puts the page back", () => {
  const p = june(J1); p.budgets.push({ id: "b1", category: "dining", amount: 300, period: "monthly", rollover: false }, { id: "b2", category: "groceries", amount: 600, period: "monthly", rollover: false });
  const s = page(p, { query: { month: "2026-06" } });
  const first = seen(s.root);
  chipsIn(s.root, "budgetWay").find((b) => b.textContent === "Every dollar a job").click();
  assert.deepEqual(s.plan().budgetPlan, { method: "zero" });
  // 4,600 after tax - 900 in envelopes - 1,800 of bills on Expenses with no envelope (rent 1,500, the trip 200, car insurance 100) - 800 saving
  assert.equal(h1Of(s.root), "$1,100 still to give a job this month.");
  assert.equal(okLine(s.root), "Saved: Every dollar a job. $1,100 still to give a job this month.");
  assert.ok(isOpen(partNamed(s.root, "way")), "the part that was saved in stays open (R17)");
  assert.ok(!isOpen(partNamed(s.root, "how")));
  assert.equal(partNamed(s.root, "way").querySelector(".fold-status").textContent, "Every dollar a job");
  // Safe to spend is the line under it, with its chips; then the month's sum
  assert.match(seen(s.root), /^\$1,100 still to give a job this month\. Put it in an envelope, or hold it for next month\. About \$58 is free to spend until Sunday\. Today This week/);
  const card = everything(s.root).find((e) => e.tagName === "SECTION" && e.querySelector("H2")?.textContent === "This month's money");
  assert.equal(words(card), "This month's money Money in after tax The same month the Dashboard uses. $4,600 In your envelopes 2 envelopes, at their monthly amounts - $900 On your Expenses page, with no envelope Rent or mortgage, Travel, Insurance - $1,800 Saving and extra debt payments from your plan - $800 Still to give a job $1,100");
  assert.ok(filled(s.root).length <= 1);
  // hold all of it: nothing left to give, and the green line names the new answer
  const hold = chipsIn(s.root, "hold");
  assert.deepEqual(hold.map((b) => b.textContent), ["Nothing", "All $1,100", "Type my own"]);
  assert.match(words(partNamed(s.root, "way")), /You can hold up to \$1,100\./);
  // critic P1: the box takes no more than is left to give, and the kit says so at the box; nothing is saved
  hold[2].click();
  const box = partNamed(s.root, "way").all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "hold");
  const savedSoFar = s.saved.length;
  box.value = "99999"; box.dispatch("input"); box.dispatch("change");
  assert.equal(s.saved.length, savedSoFar, "more than is left: refused at the box");
  assert.ok(box.validity, "the box says why");
  assert.equal(h1Of(s.root), "$1,100 still to give a job this month.");
  chipsIn(s.root, "hold")[1].click();
  assert.deepEqual(s.plan().budgetPlan, { method: "zero", hold: { "2026-06": 1100 } });
  assert.equal(okLine(s.root), "Saved. $1,100 is held for next month. Every dollar has a job this month.");
  assert.match(words(everything(s.root).find((e) => e.tagName === "SECTION" && e.querySelector("H2")?.textContent === "This month's money")), /Held for next month - \$1,100 Still to give a job \$0$/);
  assert.equal(partNamed(s.root, "way").querySelector(".fold-status").textContent, "1 set by you");
  chipsIn(s.root, "hold").find((b) => b.textContent === "Nothing").click();
  assert.deepEqual(s.plan().budgetPlan, { method: "zero" });
  // back to Envelopes: no budgetPlan, and the page says what it said at first (the green line and the open part aside)
  chipsIn(s.root, "budgetWay").find((b) => b.textContent === "Envelopes").click();
  assert.equal("budgetPlan" in s.plan(), false);
  assert.equal(okLine(s.root), "Saved: Envelopes. About $58 is free to spend until Sunday.");
  const again = page(s.plan(), { query: { month: "2026-06" } });
  assert.equal(seen(again.root), first);
  // no pay yet: it says what it waits for, and the envelopes' own headline stays
  const waits = page({ ...p, budgetPlan: { method: "zero" } }, { query: { month: "2026-06" }, spare: null });
  assert.match(seen(waits.root), /What is still to give a job shows once your pay is on the Income page\. Add your pay/);
});

test("gap #37 on the page: Three numbers leads with the flexible money, three tiles each against its plan", () => {
  const p = june(J1); p.budgets.push({ id: "b1", category: "dining", amount: 300, period: "monthly", rollover: false }); p.budgetPlan = { method: "three" };
  const s = page(p, { query: { month: "2026-06" } });
  // critic P2: the Eating out envelope (300) is the plan for that kind, not the Expenses page's 400
  assert.equal(h1Of(s.root), "$250 of your flexible money is left this month.");
  const card = everything(s.root).find((e) => e.tagName === "SECTION" && e.querySelector("H2")?.textContent === "Three numbers");
  assert.equal(words(card).replace(/​/g, ""), "Three numbers $700 left Must-pay bills $1,500 spent of $2,200 $250 left Flexible spending $50 spent of $300 $200 a month Once-a-year costs set aside; $0 paid this month Each plan is your envelopes, plus what your Expenses page holds for kinds of spending with no envelope. What was spent comes from your bank files. Must-pay means rent, groceries, the car, insurance and the like.");
  const way = partNamed(s.root, "way");
  assert.equal(way.querySelector(".fold-status").textContent, "Three numbers");
  // critic P5: the envelope options change the envelopes whichever way leads, so they are here too (and what the row counts can be seen)
  assert.deepEqual(chipsIn(way, "carryOver").map((b) => b.textContent), ["It ends with the month", "It comes out of next month"]);
  assert.deepEqual(chipsIn(way, "hold"), [], "holding money is part of giving every dollar a job");
  assert.ok(filled(s.root).length <= 1);
  // the way back is there even with no envelope left
  const bare = june(J1); bare.budgetPlan = { method: "three" };
  assert.ok(partNamed(page(bare, { query: { month: "2026-06" } }).root, "way"));
});

test("gap #37 on the page: overspending comes out of next month, and Move money (refused with what to do, made, then undone)", () => {
  const p = plan();   // Groceries 450 (rolls over), Eating out 100; today is in September
  const s = page(p, { today: "2026-09-15", query: { month: "2026-09" }, spare: null });
  assert.equal(h1Of(s.root), "$345 is left in your envelopes.");
  chipsIn(s.root, "carryOver").find((b) => b.textContent === "It comes out of next month").click();
  assert.deepEqual(s.plan().budgetPlan, { carryOver: true });
  assert.equal(okLine(s.root), "Saved. Overspending now comes out of next month. $305 is left in your envelopes.");
  assert.match(seen(s.root), /\$60 of \$60 \(\$40 over last month\)/);
  assert.ok(isOpen(partNamed(s.root, "way")));
  assert.equal(partNamed(s.root, "way").querySelector(".fold-status").textContent, "1 set by you");
  chipsIn(s.root, "carryOver").find((b) => b.textContent === "It ends with the month").click();
  assert.equal("budgetPlan" in s.plan(), false);
  // move money: from the envelope with the most left to the one with the least, by default
  const open = () => partNamed(s.root, "way").all().find((e) => e.tagName === "BUTTON" && /Move (more )?money/.test(e.textContent) && /secondary/.test(e.className)).click();
  const form = () => partNamed(s.root, "way").all().find((e) => e.tagName === "FORM");
  open();
  assert.deepEqual([form().querySelector('[name="from"]').value, form().querySelector('[name="to"]').value], ["groceries", "dining"]);
  form().querySelector('[name="amount"]').value = "400";
  form().dispatch("submit");
  assert.equal(s.saved.length, 2, "refused: nothing saved");
  assert.equal(everything(s.root).find((e) => e.className === "notice error")?.textContent, "Groceries has $305 left this month. Move that much or less.");
  form().querySelector('[name="amount"]').value = "40";
  form().dispatch("submit");
  assert.equal(s.plan().budgetPlan.moves.length, 1);
  const { id, ...move } = s.plan().budgetPlan.moves[0];
  assert.deepEqual(move, { month: "2026-09", from: "groceries", to: "dining", amount: 40 });
  assert.equal(okLine(s.root), "Moved $40 from Groceries to Eating out.", "the total left is unchanged, so the green line says only what was done");
  assert.match(seen(s.root), /\$215 of \$480 \(after \$70 rolled over and \$40 moved out\) · rolls over/);
  assert.match(seen(s.root), /\$60 of \$140 \(\$40 moved in\)/);
  assert.match(seen(partNamed(s.root, "way")), /From Groceries to Eating out \$40 Moved in Sep 2026 Undo \+ Move more money$/);
  partNamed(s.root, "way").all().find((e) => e.tagName === "BUTTON" && e.textContent === "Undo").click();
  assert.equal("budgetPlan" in s.plan(), false);
  assert.equal(okLine(s.root), "Move undone: $40 is back in Groceries.");
});

// ---------------------------------------------------------------- gap #37, what the two critics found (2026-11-14)
test("gap #37 critic M1: overspending that last month's rolled-over money covered is not owed", () => {
  // Groceries 450 a month, rolls over. July 420 (30 rolls into August: 480). August 470: within 480, nothing owed.
  const at = (aug) => { const p = emptyPlan(); p.budgets.push({ id: "b1", category: "groceries", amount: 450, period: "monthly", rollover: true }, { id: "b2", category: "dining", amount: 100, period: "monthly", rollover: false });
    p.transactions.push(tx("j", "2026-07-10", -420, "groceries"), tx("a", "2026-08-10", -aug, "groceries"), tx("s", "2026-09-02", -10, "groceries"), tx("dj", "2026-07-11", -60, "dining"), tx("da", "2026-08-11", -130, "dining"));
    p.budgetPlan = { carryOver: true }; return compute(p, { today: "2026-09-15" }); };
  assert.deepEqual([envOf(at(470), "groceries").owed, envOf(at(470), "groceries").carried, envOf(at(470), "groceries").available], [0, 0, 450]);
  assert.deepEqual([envOf(at(500), "groceries").owed, envOf(at(500), "groceries").available], [20, 430], "500 of 480: 20 over");
  assert.deepEqual([envOf(at(450), "groceries").owed, envOf(at(450), "groceries").available], [0, 450]);
  // an envelope that does not roll over had only its amount last month, whatever July left: 130 of 100 is 30 over
  assert.deepEqual([envOf(at(470), "dining").owed, envOf(at(470), "dining").available], [30, 70]);
  // money moved out in July leaves less to roll: 450 - 20 - 420 = 10 rolled into August, so 470 of 460 is 10 over
  const p = emptyPlan(); p.budgets.push({ id: "b1", category: "groceries", amount: 450, period: "monthly", rollover: true }, { id: "b2", category: "dining", amount: 100, period: "monthly", rollover: false });
  p.transactions.push(tx("j", "2026-07-10", -420, "groceries"), tx("a", "2026-08-10", -470, "groceries"));
  p.budgetPlan = { carryOver: true, moves: [{ id: "m", month: "2026-07", from: "groceries", to: "dining", amount: 20 }] };
  assert.equal(envOf(compute(p, { today: "2026-09-15" }), "groceries").owed, 10);
});

test("gap #37 critic M2: a bill on the Expenses page with no envelope already has a job", () => {
  // june(): rent 1,500, food 600, eating out 400, a trip 200 a month, car insurance 100 a month: 2,800 on the Expenses page
  const at = (cats) => { const p = june(); cats.forEach(([category, amount], i) => p.budgets.push({ id: `b${i}`, category, amount, period: "monthly", rollover: false })); p.budgetPlan = { method: "zero" };
    return jobOf(compute(p, { today: "2026-06-01" }), { spare: SPARE, plan: p, today: "2026-06-01" }); };
  const two = at([["groceries", 600], ["dining", 300]]);
  assert.deepEqual([two.envelopes, two.outside, two.outsideKinds, two.toGive], [900, 1800, ["Rent or mortgage", "Travel", "Insurance"], 1100], "4,600 - 900 - 1,800 - 800 saving");
  // an envelope for every kind on the Expenses page: nothing outside, and the envelope's amount is the one that counts
  const all = at([["groceries", 600], ["dining", 300], ["housing", 1500], ["travel", 200], ["insurance", 100]]);
  assert.deepEqual([all.envelopes, all.outside, all.outsideKinds, all.toGive], [2700, 0, [], 1100]);
  // all of it given: the sentence counts the bills in
  const done = at([["groceries", 600], ["dining", 1400]]);
  assert.deepEqual([done.kind, done.words.more], ["done", "What comes in after tax is all spoken for: envelopes, bills on your Expenses page, saving and money held for next month."]);
  // with no plan handed in (or nothing on Expenses) nothing is taken off
  const p = june(); p.budgets.push({ id: "b", category: "dining", amount: 300, period: "monthly", rollover: false });
  assert.equal(jobOf(compute(p, { today: "2026-06-01" }), { spare: SPARE }).outside, 0);
});

test("gap #37 critics M3 and P1: the most that can be held is rounded down, and held money that tips the month over says to hold less", () => {
  const at = (spare, hold) => { const p = emptyPlan(); p.budgets.push({ id: "b1", category: "groceries", amount: 600, period: "monthly", rollover: false }); p.budgetPlan = { method: "zero", ...(hold ? { hold: { "2026-06": hold } } : {}) };
    return jobOf(compute(p, { today: "2026-06-01" }), { spare, plan: p, today: "2026-06-01" }); };
  const S = { monthly: 240.5, spending: 600, retirementSaving: 0, goalSaving: 0, debtExtra: 0 };   // 840.50 after tax, 600 in the envelope
  assert.deepEqual([at(S).toGive, at(S).canHold], [240.5, 240]);
  const held = at(S, at(S).canHold);
  assert.deepEqual([held.kind, held.toGive, held.canHold], ["give", 0.5, 240], "holding it all never reads as over; what can be held does not shrink once held");
  assert.equal(at({ ...S, monthly: 0.29 }).canHold, 0);
  assert.equal(at({ ...S, monthly: 2300 }).canHold, 2300, "a whole amount is not rounded a dollar down");
  // held more than there is (the envelopes grew after): the way out is to hold less
  const over = at(S, 300);
  assert.deepEqual([over.kind, over.words.head, over.words.more], ["over", "You have given out $60 more than you have this month.", "Hold $60 less for next month, or take it out of your envelopes."]);
  // over even with nothing held, and something is held: both ways out
  const both = at({ ...S, monthly: -100 }, 50);
  assert.equal(both.words.more, "Hold less for next month, or take $150 out of your envelopes, so the month adds up.");
  assert.equal(at({ ...S, monthly: -100 }).words.more, "Take $100 out of your envelopes so the month adds up.");
});

test("gap #37 critic M4: removing an envelope, or giving it another kind, takes the moves to and from it out of the plan", () => {
  const p = plan();
  p.budgetPlan = { carryOver: true, moves: [{ id: "m1", month: "2026-09", from: "groceries", to: "dining", amount: 40 }, { id: "m0", month: "2026-08", from: "dining", to: "groceries", amount: 5 }] };
  assert.equal(dropOrphanMoves(structuredClone(p)), 0, "both envelopes are there: nothing is dropped");
  const q = structuredClone(p); q.budgets = q.budgets.filter((b) => b.category !== "dining");
  assert.equal(dropOrphanMoves(q), 2);
  assert.deepEqual(q.budgetPlan, { carryOver: true });
  // the same envelope added again starts clean
  q.budgets.push({ id: "b9", category: "dining", amount: 100, period: "monthly", rollover: false });
  assert.deepEqual(compute(q, { today: "2026-09-15" }).envelopes.map((e) => e.moved), [0, 0]);
  // nothing else in the budgetPlan: it goes too
  const r = plan(); r.budgetPlan = { moves: [{ id: "m1", month: "2026-09", from: "groceries", to: "dining", amount: 40 }] }; r.budgets.pop();
  assert.equal(dropOrphanMoves(r), 1); assert.equal("budgetPlan" in r, false);
  assert.equal(dropOrphanMoves(emptyPlan()), 0);
  // on the page: the green line says so
  const s = page({ ...plan(), budgetPlan: { moves: [{ id: "m1", month: "2026-09", from: "groceries", to: "dining", amount: 40 }] } }, { today: "2026-09-15", query: { month: "2026-09" }, spare: null });
  everything(s.root).find((e) => e.tagName === "LI" && /Eating out/.test(e.textContent) && e.getAttribute("role") === "button").click();
  everything(s.root).find((e) => e.tagName === "BUTTON" && e.textContent === "Remove the Eating out envelope").click();
  assert.equal("budgetPlan" in s.plan(), false);
  assert.match(okLine(s.root), /^Envelope removed\. The money moved to or from it is back where it was\./);
  assert.match(seen(s.root), /\$215 of \$520 \(\$70 rolled over\) · rolls over/);
});

test("gap #37 critic M5: a hand-edited budgetPlan (a list, an amount no one could mean) never gives a figure that is not a number", () => {
  const p = plan(); p.budgetPlan = { moves: [{ id: "m", month: "2026-09", from: "groceries", to: "dining", amount: 1e308 }, { id: "n", month: "2026-09", from: "groceries", to: "dining", amount: 1e308 }], hold: { "2026-09": 1e300 } };
  const d = compute(p, { today: "2026-09-15" });
  assert.ok(d.envelopes.every((e) => Number.isFinite(e.available) && Number.isFinite(e.left)));
  assert.deepEqual([d.way.moves, d.way.heldOut], [[], 0]);
  const q = plan(); q.budgetPlan = [1, 2];
  assert.equal("way" in compute(q, { today: "2026-09-15" }), false, "a list is no budgetPlan");
  setWay(q, { method: "zero" });
  assert.deepEqual(q.budgetPlan, { method: "zero" });
});

test("gap #37 critics P2, M6 and P4: three numbers are built from the envelopes the person made, and the headline always names an answer", () => {
  // june(): Expenses hold rent 1,500, food 600, insurance 100 (must-pay), eating out 400, a trip 200 a month (once a year)
  const p = june([...J1, tx("d2", "2026-06-01", -80, "dining")]);
  p.budgets.push({ id: "b1", category: "dining", amount: 100, period: "monthly", rollover: false }, { id: "b2", category: "groceries", amount: 500, period: "monthly", rollover: false });
  const t = threeOf(p, { today: "2026-06-01" });
  assert.equal(t.source, "both");
  assert.deepEqual(t.tiles.map((x) => [x.plan, x.spent]), [[2100, 1500], [100, 130], [200, 0]], "must-pay 500 (envelope) + 1,500 + 100; flexible is the 100 envelope, not Expenses' 400");
  assert.equal(t.words.head, "Flexible spending is $30 past its plan this month.");
  // an envelope for a kind with a yearly bill on Expenses: the envelope is the plan for it, and the bill stays in once a year
  const q = june(J1); q.budgets.push({ id: "b1", category: "travel", amount: 50, period: "monthly", rollover: false });
  assert.deepEqual(threeOf(q, { today: "2026-06-01" }).tiles.map((x) => x.plan), [2200, 450, 200]);
  // only must-pay envelopes and nothing on Expenses: the headline is the must-pay money, never "$0 of your flexible money"
  const m = emptyPlan(); m.budgets.push({ id: "b1", category: "groceries", amount: 600, period: "monthly", rollover: false }, { id: "b2", category: "housing", amount: 1500, period: "monthly", rollover: false });
  m.transactions.push(tx("r", "2026-06-01", -1500, "housing"));
  assert.deepEqual(threeOf(m, { today: "2026-06-02" }).words, { head: "$600 of your must-pay money is left this month.", more: "Flexible spending has no plan yet: give it an envelope below." });
  m.transactions.push(tx("x", "2026-06-02", -45, "dining"), tx("g", "2026-06-02", -700, "groceries"));
  assert.deepEqual(threeOf(m, { today: "2026-06-02" }).words, { head: "Must-pay bills are $100 past their plan this month.", more: "$45 has gone on flexible spending, which has no plan yet: give it an envelope below." });
  assert.deepEqual(threeOf(m, { today: "2026-07-02", month: "2026-06" }).words, { head: "Must-pay bills went $100 past their plan in June.", more: "$45 went on flexible spending, which has no plan yet: give it an envelope below." });
  // a nearly empty plan: one envelope typed by hand, no bank file. The headline and the green line name the plan
  const e = emptyPlan(); e.budgets.push({ id: "b1", category: "groceries", amount: 300, period: "monthly", rollover: false });
  const s = page(e, { today: "2026-06-01", spare: null });
  chipsIn(s.root, "budgetWay").find((b) => b.textContent === "Three numbers").click();
  assert.equal(h1Of(s.root), "Your plan is $300 a month, in three numbers.");
  assert.equal(okLine(s.root), "Saved: Three numbers. Your plan is $300 a month, in three numbers.");
  const card = everything(s.root).find((x) => x.tagName === "SECTION" && x.querySelector("H2")?.textContent === "Three numbers");
  assert.match(words(card), /The plans come from your envelopes only: nothing is on your Expenses page yet\. Add what you spend \. Must-pay means rent, groceries, the car, insurance and the like\.$/);
  assert.equal(card.all().find((x) => x.tagName === "A")?.getAttribute("href"), "#/cashflow/expenses");
  assert.ok(filled(s.root).length <= 1);
});

test("gap #37 critic P3: an envelope that is over stays under the headline whichever way leads", () => {
  const p = plan(); p.transactions.push(tx("o", "2026-09-10", -70, "dining"));   // Eating out: 130 of 100
  const alarm = (root) => everything(root).filter((e) => e.tagName === "DIV" && e.className === "notice warn").map((e) => e.textContent);
  const env = page(p, { today: "2026-09-15", query: { month: "2026-09" } });
  assert.match(seen(env.root), /^\$275 is left in your envelopes\. Over on Eating out by \$30, with 15 days to go\./);
  for (const method of ["zero", "three"]) {
    const s = page({ ...p, budgetPlan: { method } }, { today: "2026-09-15", query: { month: "2026-09" } });
    assert.notEqual(h1Of(s.root), "$275 is left in your envelopes.", method);
    assert.deepEqual(alarm(s.root), ["Over on Eating out by $30, with 15 days to go."], method);
    assert.equal(seen(s.root).split("Over on Eating out by $30").length, 2, `${method}: said once`);
  }
  // nothing over: no alarm
  assert.deepEqual(alarm(page({ ...plan(), budgetPlan: { method: "three" } }, { today: "2026-09-15", query: { month: "2026-09" } }).root), []);
});

test("gap #37 critics P5, P6 and P7: the row counts only what its part shows; one pair of brackets; the stale-file line sits with the envelopes", () => {
  // P6: one pair of brackets, and a single reason reads as it always did
  const $ = (n) => `$${n}`;
  assert.equal(moneyNote({ carried: 0, moved: 0, owed: 0 }, $), "");
  assert.equal(moneyNote({ carried: 70 }, $), " ($70 rolled over)", "with no budgetPlan there is no moved or owed: as before");
  assert.equal(moneyNote({ carried: 0, moved: -20, owed: 0 }, $), " ($20 moved out)");
  assert.equal(moneyNote({ carried: 0, moved: -20, owed: 70 }, $), " (after $20 moved out and $70 over last month)");
  assert.equal(moneyNote({ carried: 70, moved: 40, owed: 15 }, $), " (after $70 rolled over, $40 moved in and $15 over last month)");
  // P5: carry-over on and a move made, then Three numbers: the row says 2, and both are in its part, the move with Undo
  const p = { ...plan(), budgetPlan: { method: "three", carryOver: true, hold: { "2026-09": 50 }, moves: [{ id: "m1", month: "2026-09", from: "groceries", to: "dining", amount: 20 }] } };
  const s = page(p, { today: "2026-09-15", query: { month: "2026-09" } });
  const way = partNamed(s.root, "way");
  assert.equal(way.querySelector(".fold-status").textContent, "2 set by you", "money held is not counted where it is not offered");
  assert.equal(chipsIn(way, "carryOver").find((b) => /on/.test(b.className)).textContent, "It comes out of next month");
  assert.match(words(way), /From Groceries to Eating out \$20 Moved in Sep 2026 Undo/);
  assert.match(seen(s.root), /\$60 of \$80 \(after \$20 moved in and \$40 over last month\)/);
  // P7: plan()'s file stops on 9/9, six days before today. With every dollar a job leading, the line is in the Envelopes card
  const z = page({ ...plan(), budgetPlan: { method: "zero" } }, { today: "2026-09-15", query: { month: "2026-09" } });
  const stale = /Spent so far comes from your bank files, which stop on/;
  assert.doesNotMatch(words(everything(z.root).find((e) => e.tagName === "SECTION" && /hero/.test(e.className))), stale);
  assert.match(words(everything(z.root).find((e) => e.tagName === "SECTION" && e.querySelector("H2")?.textContent === "Envelopes")), stale);
  assert.match(words(everything(page(plan(), { today: "2026-09-15", query: { month: "2026-09" } }).root).find((e) => e.tagName === "SECTION" && /hero/.test(e.className))), stale, "with envelopes leading it stays where it was");
});

// ---------------------------------------------------------------- By paycheck (gap list, next 60, item 40; 2026-11-15)
const { byPaycheck, USUAL_PAYCHECKS, PAYCHECK_THEN } = await import("./compute.js");
const { takeHome: takeHomeOf } = await import("../paycheck/compute.js");
/** One adult left unnamed by Get started ("Me"), in a state with no income tax; pays and envelopes as given. */
function payPlan({ pays = [], envelopes = [["groceries", 600], ["dining", 300]], lines = [], people = null } = {}) {
  const p = emptyPlan();
  p.household.people = people ?? [{ id: "me", name: "Me", role: "self", birthDate: "1990-01-01" }];
  p.household.state = "TX";
  p.accounts.push({ id: "chk", name: "Checking", type: "checking", balance: 5000 });
  p.income.push(...pays.map((x, i) => ({ id: `pay${i + 1}`, name: "", type: "salary", personId: "me", amount: 2000, period: "biweekly", ...x })));
  p.budgets.push(...envelopes.map(([category, amount], i) => ({ id: `e${i + 1}`, category, amount, period: "monthly", rollover: false })));
  p.transactions.push(...lines);
  return p;
}
/** Take-home a paycheck as the page works it out: the pay a paycheck x Paycheck's take-home share of that pay. */
const thOf = (p, id, perPay, today = "2026-11-15") => Math.round(perPay * takeHomeOf(p, { today }).ratio[id] * 100) / 100;
const PAGE_NOV = { today: "2026-11-15", query: { month: "2026-11" } };
const moneyOf = (n) => fmt.money(n);
/** A bill paid on the same day of each of the three months before November (the bank lines Bills and regular payments finds). */
const monthly = (key, day, amount, category, payee) => ["2026-08", "2026-09", "2026-10"].map((ym, i) => ({ id: `${key}${i}`, date: `${ym}-${String(day).padStart(2, "0")}`, amount: -amount, payee, accountId: "chk", category }));

test("by paycheck: the paydays of each rhythm, how many most months bring, and each paycheck's days to the next", () => {
  assert.deepEqual(USUAL_PAYCHECKS, { weekly: 4, biweekly: 2, semimonthly: 2, monthly: 1 });
  const dates = (pay, month) => byPaycheck(payPlan({ pays: [pay] }), { today: "2026-11-15", month }).paychecks.map((x) => [x.date, x.until, x.days]);
  // every week from Friday January 2, 2026: five in January (a fifth paycheck), four in February
  assert.deepEqual(dates({ period: "weekly", payday: "2026-01-02" }, "2026-01"), [["2026-01-02", "2026-01-09", 7], ["2026-01-09", "2026-01-16", 7], ["2026-01-16", "2026-01-23", 7], ["2026-01-23", "2026-01-30", 7], ["2026-01-30", "2026-02-06", 7]]);
  assert.equal(dates({ period: "weekly", payday: "2026-01-02" }, "2026-02").length, 4);
  // every two weeks: counted back and forth from the payday typed on the Calendar
  assert.deepEqual(dates({ period: "biweekly", payday: "2026-11-06" }, "2026-01"), [["2026-01-02", "2026-01-16", 14], ["2026-01-16", "2026-01-30", 14], ["2026-01-30", "2026-02-13", 14]]);
  assert.deepEqual(dates({ period: "biweekly", payday: "2026-11-06" }, "2026-11"), [["2026-11-06", "2026-11-20", 14], ["2026-11-20", "2026-12-04", 14]]);
  // twice a month: the 15th and the last day, whatever the anchor (as the Calendar counts it)
  assert.deepEqual(dates({ period: "semimonthly" }, "2026-02"), [["2026-02-15", "2026-02-28", 13], ["2026-02-28", "2026-03-15", 15]]);
  // monthly from the 31st: the last day of a shorter month
  assert.deepEqual(dates({ period: "monthly", payday: "2026-01-31" }, "2026-04"), [["2026-04-30", "2026-05-31", 31]]);
  assert.deepEqual(dates({ period: "monthly", payday: "2026-01-31" }, "2026-02"), [["2026-02-28", "2026-03-31", 31]]);
  // the start date counts when no payday was typed, and no paycheck comes before a pay starts or after it ends
  assert.deepEqual(dates({ period: "biweekly", startDate: "2026-11-13" }, "2026-11"), [["2026-11-13", "2026-11-27", 14], ["2026-11-27", "2026-12-11", 14]]);
  assert.deepEqual(dates({ period: "biweekly", payday: "2026-11-06", endDate: "2026-11-25" }, "2026-11").map((x) => x[0]), ["2026-11-06", "2026-11-20"]);
  assert.equal(dates({ period: "biweekly", payday: "2026-11-06", endDate: "2026-11-25" }, "2026-11")[1][1], "2026-12-01", "no paycheck after the last: its days run to the month's end");
  // a year's pay with "Paychecks a year" typed on the Paycheck page: that rhythm, a year's pay over that many paychecks
  const yr = payPlan({ pays: [{ period: "annual", amount: 52000 }] }); yr.whatIfs = { paycheck: { me: { paychecks: 24 } } };
  const r = byPaycheck(yr, { today: "2026-11-15" });
  assert.deepEqual([r.kind, r.paychecks.map((x) => x.date)], ["dated", ["2026-11-15", "2026-11-30"]]);
  assert.equal(r.paychecks[0].takeHome, thOf(yr, "pay1", 52000 / 24));
});

test("by paycheck: a month with three paychecks says so, in one sentence per case", () => {
  const p = payPlan({ pays: [{ period: "biweekly", payday: "2026-11-06" }] });
  const jan = byPaycheck(p, { today: "2026-11-15", month: "2027-01" });
  assert.equal(jan.words.head, "3 paychecks land in January: January 1, 15 and 29.");
  assert.equal(jan.words.extra, "January brings you a third paycheck; most months bring two.");
  assert.deepEqual(jan.extra, [{ incomeId: "pay1", whom: "you", count: 3, usual: 2 }]);
  assert.equal(jan.says, "3 paychecks");
  const nov = byPaycheck(p, { today: "2026-11-15" });
  assert.deepEqual([nov.words.head, nov.words.extra, nov.says], ["2 paychecks land in November: November 6 and 20.", null, "2 paychecks"]);
  // every week: a fifth; a named person; one paycheck
  const wk = payPlan({ pays: [{ period: "weekly", payday: "2026-01-02" }], people: [{ id: "me", name: "Ana", role: "self" }] });
  const w = byPaycheck(wk, { today: "2026-11-15", month: "2026-01" });
  assert.deepEqual([w.words.head, w.words.extra], ["5 paychecks land in January: January 2, 9, 16, 23 and 30.", "January brings Ana a fifth paycheck; most months bring four."]);
  const one = byPaycheck(payPlan({ pays: [{ period: "monthly", payday: "2026-10-30" }] }), { today: "2026-11-15" });
  assert.deepEqual([one.words.head, one.says], ["1 paycheck lands in November: November 30.", "1 paycheck"]);
  // a pay that ended before the month's first payday: none lands
  const none = byPaycheck(payPlan({ pays: [{ period: "biweekly", payday: "2026-11-06", endDate: "2026-11-03" }] }), { today: "2026-11-15" });
  assert.deepEqual([none.kind, none.words.head, none.words.more], ["dated", "No paycheck lands in November.", null]);
});

test("by paycheck: each bill on the paycheck before its due day, spending money by the day, and what is left", () => {
  const lines = [...monthly("r", 1, 1500, "housing", "Oak Street Apartments"), ...monthly("c", 10, 410, "debt", "Toyota Motor Credit"), ...monthly("ph", 18, 85, "phone", "Phone company"),
    ...monthly("x", 22, 40, "fun", "Club with no envelope")];
  const p = payPlan({ pays: [{ period: "biweekly", payday: "2026-11-06" }], envelopes: [["housing", 1500], ["debt", 410], ["phone", 85], ["groceries", 600], ["dining", 300]], lines });
  const r = byPaycheck(p, { today: "2026-11-15" });
  const th = thOf(p, "pay1", 2000);
  assert.deepEqual(r.bills.map((b) => [b.payee, b.day, b.amount]), [["Oak Street Apartments", 1, 1500], ["Toyota Motor Credit", 10, 410], ["Phone company", 18, 85]], "a bill in a kind with no envelope is not the budget's");
  assert.equal(r.flex, 900, "the envelopes' $2,895 less the bills placed: $900 of spending money a month");
  assert.equal(r.perDay, 900 * 12 / 365);
  const [a, b] = r.paychecks;
  assert.deepEqual(a.bills.map((x) => [x.payee, x.due, x.amount]), [["Toyota Motor Credit", "2026-11-10", 410], ["Phone company", "2026-11-18", 85]]);
  assert.deepEqual(b.bills.map((x) => [x.payee, x.due]), [["Oak Street Apartments", "2026-12-01"]], "rent on December 1 comes from the last November paycheck");
  assert.equal(a.spending, 900 * 12 / 365 * 14);
  assert.equal(a.left, th - 495 - 900 * 12 / 365 * 14);
  assert.equal(b.left, th - 1500 - 900 * 12 / 365 * 14);
  assert.deepEqual(a.words, { title: "Nov 6 · Your pay", value: `${moneyOf(a.left)} left`, sub: `Brings ${moneyOf(th)}. Pays Toyota Motor Credit $410 (Nov 10), Phone company $85 (Nov 18). Spending money for the 14 days until your pay on Nov 20: ${moneyOf(a.spending)}.` });
  // the month's last paycheck says how far its money has to go: to the first paycheck in December (critic P1)
  assert.equal(b.words.sub, `Brings ${moneyOf(th)}. Pays Oak Street Apartments $1,500 (Dec 1). Spending money for the 14 days until your pay on Dec 4: ${moneyOf(b.spending)}.`);
  assert.equal(r.words.caveat, null, "bills with a due day: no caveat; the notes say where they come from");
  assert.deepEqual([r.totals.takeHome, r.totals.bills, r.totals.spending], [2 * th, 1995, 2 * a.spending]);
  assert.ok(Math.abs(r.totals.left - (a.left + b.left)) < 1e-9);
  // November's own rent (the 1st) is before the first paycheck: said, so it is not read as forgotten
  assert.deepEqual(r.words.notes, ["Bills your bank files show every month go on the paycheck before they are due.",
    "Oak Street Apartments is due on November 1, before your first paycheck in November, so it comes from the last one in October.",
    "Spending money is $900 a month × 12 ÷ 365 = $29.59 a day."]);
  // in a six-week month a bill can come twice: January's three paychecks pay to February 12
  const jan = byPaycheck(p, { today: "2026-11-15", month: "2027-01" });
  assert.deepEqual(jan.paychecks.map((x) => x.bills.map((y) => `${y.payee.split(" ")[0]} ${y.due}`)),
    [["Oak 2027-01-01", "Toyota 2027-01-10"], ["Phone 2027-01-18"], ["Oak 2027-02-01", "Toyota 2027-02-10"]]);
  assert.equal(jan.words.notes.length, 2, "no bill is before January's first paycheck");
  // a bill bigger than its envelope takes only the envelope; a dismissed one (Bills and regular payments) is not counted
  const small = payPlan({ pays: [{ period: "biweekly", payday: "2026-11-06" }], envelopes: [["housing", 1200], ["debt", 410], ["groceries", 600]], lines });
  small.recurringIgnored = ["chk|toyota motor"];   // (the key Bills and regular payments dismisses it by)
  const s = byPaycheck(small, { today: "2026-11-15" });
  assert.deepEqual(s.bills.map((x) => [x.payee, x.amount]), [["Oak Street Apartments", 1200]]);
  assert.equal(s.flex, 1010);
});

test("by paycheck: the verdict, one written sentence per case", () => {
  const P = (amounts, pay = {}) => payPlan({ pays: [{ period: "biweekly", payday: "2026-11-06", ...pay }], envelopes: [["housing", amounts[0]], ["groceries", amounts[1]]],
    lines: amounts[0] ? monthly("r", 1, amounts[0], "housing", "Rent") : [] });
  const ok = byPaycheck(P([0, 600]), { today: "2026-11-15" });
  assert.equal(ok.words.more, `After the bills due before each next paycheck and spending money for those days, ${moneyOf(ok.totals.left)} is left.`);
  // one paycheck short: rent on Dec 1 is on the Nov 20 paycheck
  const one = byPaycheck(P([1500, 600], { amount: 1400 }), { today: "2026-11-15" });
  const short = one.paychecks[1];
  assert.ok(short.left < -0.5 && one.paychecks[0].left > 0 && one.totals.left > 0);
  assert.equal(one.words.more, `${moneyOf(one.totals.left)} is left in all, but the Nov 20 paycheck is ${moneyOf(-short.left)} short: keep that much back from the one before.`);
  assert.equal(short.words.value, `${moneyOf(-short.left)} short`);
  // more than the paychecks bring
  const over = byPaycheck(P([0, 5000], { amount: 1000 }), { today: "2026-11-15" });
  assert.equal(over.words.more, `Your budget needs ${moneyOf(-over.totals.left)} more than these paychecks bring.`);
  // two short, the month still ahead: two people, rent on the 1st and a big bill on the 16th
  const two = payPlan({ pays: [{ period: "biweekly", payday: "2026-11-06", amount: 900 }, { period: "monthly", payday: "2026-10-31", amount: 6000, personId: "bo" }],
    people: [{ id: "me", name: "Me", role: "self" }, { id: "bo", name: "Bo", role: "partner" }], envelopes: [["housing", 1500], ["childcare", 1200], ["groceries", 300]],
    lines: [...monthly("r", 25, 1500, "housing", "Rent"), ...monthly("k", 16, 1200, "childcare", "Daycare")] });
  const t = byPaycheck(two, { today: "2026-11-15" });
  assert.equal(t.words.head, "3 paychecks land in November: yours on November 6 and 20, Bo's on November 30.");
  assert.deepEqual(t.paychecks.map((x) => [x.date, x.bills.map((y) => y.payee), x.left <= -0.5]), [["2026-11-06", ["Daycare"], true], ["2026-11-20", ["Rent"], true], ["2026-11-30", [], false]]);
  assert.ok(t.totals.left > 0);
  assert.equal(t.words.more, `${moneyOf(t.totals.left)} is left in all, but 2 paychecks are short: keep back from the one before each.`);
});

test("by paycheck: two people, one payday shared, and the notes (other money in, twice a month, no bank file)", () => {
  const p = payPlan({ pays: [{ period: "biweekly", payday: "2026-11-06" }, { period: "semimonthly", amount: 2500, personId: "bo" }, { period: "monthly", payday: "2026-10-20", amount: 500, personId: "bo", name: "Weekend job" }],
    people: [{ id: "me", name: "Me", role: "self" }, { id: "bo", name: "Bo", role: "partner" }] });
  p.income.push({ id: "sup", type: "support", personId: "me", amount: 900, period: "monthly" }, { id: "gift", type: "other", personId: "me", amount: 5000, period: "once" });
  const r = byPaycheck(p, { today: "2026-11-15" });
  assert.equal(r.words.head, "5 paychecks land in November: yours on November 6 and 20, Bo's on November 15 and 30, Bo's (Weekend job) on November 20.");
  const shared = r.paychecks.find((x) => x.date === "2026-11-20");
  assert.equal(shared.words.title, "Nov 20 · Your pay and Bo's pay (Weekend job)");
  assert.equal(shared.takeHome, thOf(p, "pay1", 2000) + thOf(p, "pay3", 500));
  assert.deepEqual(r.paychecks.map((x) => x.date), ["2026-11-06", "2026-11-15", "2026-11-20", "2026-11-30"]);
  assert.equal(r.paychecks.at(-1).until, "2026-12-04", "the last paycheck's days run to the first one in December");
  assert.deepEqual(r.words.notes, ["Spending money is $900 a month × 12 ÷ 365 = $29.59 a day.",
    "$900 a month of other income (on the Income page) is left out: it is not a paycheck.",
    "Twice a month is counted on the 15th and the last day of the month."]);
  // no bank file: the whole budget is spread over the days, said under the verdict where it changes how "left" reads (critic P1)
  assert.equal(r.words.caveat, "Until a bank file is in, the days your bills are due aren't known, so your whole budget, bills too, is spread evenly over the days: a paycheck just before a big bill is due shows more left than it will have.");
  assert.equal(r.paychecks.at(-1).words.sub.replace(/\$[\d,]+/g, "$"), "Brings $. Spending money for the 4 days until your pay on Dec 4: $.");
  // bank files in, but no bill paid on a set day
  const q = payPlan({ pays: [{ period: "biweekly", payday: "2026-11-06" }], lines: [tx("g", "2026-11-03", -80, "groceries")] });
  assert.equal(byPaycheck(q, { today: "2026-11-15" }).words.caveat, "Your bank files show no bill paid on a set day each month, so your whole budget, bills too, is spread evenly over the days.");
});

test("by paycheck: with no payday to count from, the budget's share of every paycheck; and what to type, and where, when the plan cannot say", () => {
  const p = payPlan({ pays: [{ period: "biweekly" }] });
  const r = byPaycheck(p, { today: "2026-11-15" });
  const th = thOf(p, "pay1", 2000), share = 900 * 12 / (th * 26);
  assert.equal(r.kind, "share");
  assert.equal(r.share, share);
  assert.equal(r.words.head, `Your budget takes ${Math.round(share * 100)}% of each paycheck.`);
  assert.equal(r.words.more, "To see each paycheck on its day, type one recent payday on the Calendar page.", "critic P2: no 'months that bring a third'");
  assert.deepEqual(r.words.link, { href: "#/household/calendar", label: "Type a payday" });
  assert.equal(r.says, `${Math.round(share * 100)}% of each`);
  // "left" is what is left after the budget, said in the line under it (critic P7)
  assert.deepEqual(r.rows[0].words, { title: "Your pay · every two weeks", value: `${moneyOf(th * (1 - share))} left`, sub: `Brings ${moneyOf(th)} a paycheck; ${moneyOf(th * share)} of it goes to your budget and the rest is left.` });
  const over = byPaycheck(payPlan({ pays: [{ period: "biweekly", amount: 500 }], envelopes: [["groceries", 2000]] }), { today: "2026-11-15" });
  assert.equal(over.words.head, `Your budget is ${moneyOf(2000 - thOf(over.rows ? payPlan({ pays: [{ period: "biweekly", amount: 500 }] }) : p, "pay1", 500) * 26 / 12)} a month more than your paychecks bring.`);
  assert.equal(over.says, "more than pay");
  const oth = thOf(payPlan({ pays: [{ period: "biweekly", amount: 500 }] }), "pay1", 500), part = oth * 2000 * 12 / (oth * 26);
  assert.deepEqual(over.rows[0].words, { title: "Your pay · every two weeks", value: `${moneyOf(part - oth)} short`, sub: `Brings ${moneyOf(oth)} a paycheck, ${moneyOf(part - oth)} less than your budget's share of ${moneyOf(part)}.` });
  // no pay at all
  const none = byPaycheck(payPlan(), { today: "2026-11-15" });
  assert.deepEqual([none.kind, none.why, none.says, none.words.head, none.words.more, none.words.link],
    ["missing", "no pay", "", "To split your budget by paycheck, add your pay on the Income page: what each paycheck brings and how often it comes.", PAYCHECK_THEN, { href: "#/cashflow/income", label: "Add your pay" }]);
  // a year's pay and no "Paychecks a year": how often it comes is not in the plan (never our guess of every two weeks); asked
  // here with four chips, the Paycheck page's own answer (critic P4: no hunt through another page)
  const yr = byPaycheck(payPlan({ pays: [{ period: "annual", amount: 52000 }] }), { today: "2026-11-15" });
  assert.deepEqual([yr.why, yr.words.head, yr.words.ask, yr.words.link], ["how often", "Your pay is a year's amount on the Income page, so how often it comes isn't known yet.", "How often are you paid?", null]);
  assert.deepEqual(yr.words.pick.presets, [{ value: 52, label: "Every week" }, { value: 26, label: "Every two weeks" }, { value: 24, label: "Twice a month" }, { value: 12, label: "Every month" }]);
  assert.deepEqual([yr.words.pick.personId, yr.words.pick.done[26], yr.words.pick.done[12]], ["me", "Saved: you are paid every two weeks. The Paycheck page counts it too.", "Saved: you are paid every month. The Paycheck page counts it too."]);
  const ana = byPaycheck(payPlan({ pays: [{ period: "annual", amount: 52000 }], people: [{ id: "me", name: "Ana", role: "self" }] }), { today: "2026-11-15" });
  assert.deepEqual([ana.words.head, ana.words.ask, ana.words.pick.done[24]], ["Ana's pay is a year's amount on the Income page, so how often it comes isn't known yet.", "How often is Ana paid?", "Saved: Ana is paid twice a month. The Paycheck page counts it too."]);
  // a year's pay that is nobody's: whose it is comes first (there is no one to keep the answer under)
  const yrNobody = byPaycheck(payPlan({ pays: [{ period: "annual", amount: 52000, personId: "" }] }), { today: "2026-11-15" });
  assert.deepEqual([yrNobody.why, yrNobody.words.pick, yrNobody.words.link.href], ["whose", null, "#/cashflow/income"]);
  // pay that is nobody's, with no adult paid: what it brings home is not known
  const nobody = byPaycheck(payPlan({ pays: [{ period: "biweekly", personId: "" }] }), { today: "2026-11-15" });
  assert.deepEqual([nobody.why, nobody.words.head], ["whose", "What each paycheck brings home shows once the Income page says whose pay it is: open your pay there and pick the person it belongs to."]);
  // not drawn: no envelope; or no pay from a job and other money in (a retired household)
  assert.deepEqual(byPaycheck(payPlan({ pays: [{ period: "biweekly", payday: "2026-11-06" }], envelopes: [] }), { today: "2026-11-15" }), { drawn: false, why: "no envelopes" });
  const retired = payPlan(); retired.income.push({ id: "pen", type: "pension", personId: "me", amount: 2400, period: "monthly" });
  assert.deepEqual(byPaycheck(retired, { today: "2026-11-15" }), { drawn: false, why: "no paycheck" });
});

test("by paycheck on the page: one quiet row, shut, once there is an envelope; opening it saves nothing; S11: no other part opens", () => {
  assert.equal(partNamed(page(emptyPlan(), PAGE_NOV).root, "paycheck"), null, "no envelope: no row");
  const p = payPlan({ pays: [{ period: "biweekly", payday: "2026-11-06" }] });
  const s = page(p, PAGE_NOV);
  const row = partNamed(s.root, "paycheck");
  assert.deepEqual([row.querySelector(".fold-title").textContent, row.querySelector(".fold-status").textContent, isOpen(row), row.dataset.kind], ["By paycheck", "2 paychecks", false, "more"]);
  assert.doesNotMatch(seen(s.root), /paychecks land/, "the split is one tap away, never on the first view");
  // the caveat sits right under the verdict, before the paychecks (critic P1)
  assert.match(words(row), /2 paychecks land in November: November 6 and 20\. After the bills due before each next paycheck and spending money for those days, \$[\d,]+ is left\. Until a bank file is in, the days your bills are due aren't known, so your whole budget, bills too, is spread evenly over the days: a paycheck just before a big bill is due shows more left than it will have\. Nov 6 · Your pay \$[\d,]+ left Brings/);
  row.setAttribute("open", ""); row.dispatch("toggle"); row.removeAttribute("open"); row.dispatch("toggle");
  assert.equal(s.saved.length, 0, "R16");
  // the parts card: By paycheck first (a "more" part), then Set my own numbers
  assert.deepEqual(partsOf(s.root).filter((x) => x.parentNode?.parentNode?.dataset?.parts !== undefined).map((x) => x.dataset.part), ["paycheck", "way"]);
  // S11: a save elsewhere on the page (the way chips) keeps its own part open and opens no other
  chipsIn(partNamed(s.root, "way"), "carryOver").find((b) => b.textContent === "It comes out of next month").click();
  assert.equal(s.saved.length, 1);
  assert.deepEqual([isOpen(partNamed(s.root, "way")), isOpen(partNamed(s.root, "paycheck"))], [true, false]);
  // a year's pay: "not set yet", and the question answered in place with a chip (critic P4): one save, of the Paycheck page's
  // own "Paychecks a year"; the green line says so, the part stays open and now splits the budget
  const m = page(payPlan({ pays: [{ period: "annual", amount: 52000 }] }), PAGE_NOV);
  const mr = partNamed(m.root, "paycheck");
  assert.equal(mr.querySelector(".fold-status").textContent, "not set yet");
  assert.match(words(mr), /Your pay is a year's amount on the Income page, so how often it comes isn't known yet\. How often are you paid\? Every week Every two weeks Twice a month Every month Then this shows/);
  assert.deepEqual(mr.all().filter((e) => e.tagName === "A").length, 0, "no hunt through another page");
  chipsIn(mr, "paidEvery").find((b) => b.textContent === "Every two weeks").click();
  assert.equal(m.saved.length, 1);
  assert.deepEqual(m.plan().whatIfs.paycheck, { me: { paychecks: 26 } });
  assert.equal(okLine(m.root), "Saved: you are paid every two weeks. The Paycheck page counts it too.");
  const after = partNamed(m.root, "paycheck");
  assert.deepEqual([isOpen(after), after.querySelector(".fold-status").textContent], [true, `${Math.round(byPaycheck(m.plan(), { today: "2026-11-15" }).share * 100)}% of each`]);
  assert.ok(partsOf(m.root).filter((x) => x !== after && !partsOf(after).includes(x)).every((x) => !isOpen(x)), "S11: no other part opens");
  // what the Paycheck page keeps for that person stays: the chip adds only how often
  const k = payPlan({ pays: [{ period: "annual", amount: 52000 }] }); k.whatIfs = { paycheck: { me: { w4Status: "single", step2: false } } };
  const kp = page(k, PAGE_NOV); chipsIn(partNamed(kp.root, "paycheck"), "paidEvery").find((b) => b.textContent === "Every month").click();
  assert.deepEqual(kp.plan().whatIfs.paycheck.me, { w4Status: "single", step2: false, paychecks: 12 });
  // a short paycheck's value is in the page's red, a figure, never a notice in a shut part
  const short = page(payPlan({ pays: [{ period: "biweekly", payday: "2026-11-06", amount: 300 }] }), PAGE_NOV);
  const v = partNamed(short.root, "paycheck").all().filter((e) => e.className === "rec-value");
  assert.ok(v.every((e) => /short$/.test(e.textContent) && e.style.color === "var(--bad)"));
  assert.equal(partNamed(short.root, "paycheck").all().filter((e) => /\bnotice\b/.test(e.className)).length, 0);
});

test("by paycheck, critic M3: an income list holding null or a word reads as the entries that are pay; the page never breaks", () => {
  const p = payPlan({ pays: [{ period: "biweekly", payday: "2026-11-06" }] });
  const clean = byPaycheck(p, { today: "2026-11-15" });
  const q = structuredClone(p); q.income.push(null, "x", 5);
  const before = JSON.stringify(q);
  assert.deepEqual(byPaycheck(q, { today: "2026-11-15" }), clean);
  assert.equal(JSON.stringify(q), before, "nothing in the plan is changed to read it");
  const s = page(q, PAGE_NOV);
  assert.equal(partNamed(s.root, "paycheck").querySelector(".fold-status").textContent, "2 paychecks");
});

test("by paycheck, critic M5: a pay that ends this month is said, its last paycheck runs to the month's end; a bonus counts as other income", () => {
  const p = payPlan({ pays: [{ period: "biweekly", payday: "2026-11-06", endDate: "2026-11-10" }], people: [{ id: "me", name: "Ana", role: "self" }] });
  p.income.push({ id: "bon", type: "bonus", personId: "me", amount: 6000, period: "annual" }, { id: "gift", type: "bonus", personId: "me", amount: 900, period: "once" });
  const r = byPaycheck(p, { today: "2026-11-15" });
  assert.deepEqual(r.paychecks.map((x) => [x.date, x.until, x.days]), [["2026-11-06", "2026-12-01", 25]]);
  assert.equal(r.paychecks[0].words.sub.replace(/\$[\d,]+/g, "$"), "Brings $. Spending money for the 25 days to the end of November: $.");
  assert.equal(r.other, 500, "a $6,000 bonus a year is $500 a month; a one-time one is not counted");
  assert.deepEqual(r.words.notes.slice(1), ["$500 a month of other income (on the Income page) is left out: it is not a paycheck.", "Ana's pay ends on November 10: no paycheck from it is counted after that."]);
  // a pay that ended before the month says nothing; one that runs on says nothing
  assert.equal(byPaycheck(payPlan({ pays: [{ period: "biweekly", payday: "2026-11-06" }] }), { today: "2026-11-15" }).words.notes.some((x) => /ends on/.test(x)), false);
  // a single day: "the day"
  const two = payPlan({ pays: [{ period: "biweekly", payday: "2026-11-06" }, { period: "biweekly", payday: "2026-11-07", personId: "bo" }], people: [{ id: "me", name: "Me", role: "self" }, { id: "bo", name: "Bo", role: "partner" }] });
  assert.match(byPaycheck(two, { today: "2026-11-15" }).paychecks[0].words.sub, /Spending money for the day until Bo's pay on Nov 7: /);
});

test("by paycheck invariance: it reads only, over every invented household and fixture plan, and is drawn only with an envelope", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { renterDebtPlan } = await import("../../../qa/fixtures/renter-debt-plan.mjs");
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  const { cardGapPlan } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const { ARCHETYPES } = await import("../../../qa/households/lib/catalog.mjs");
  const T = "2026-11-13";
  const plans = [["family", familyPlan(T)], ["renterDebt", renterDebtPlan()], ["retiredCouple", retiredCouplePlan()], ["empty", emptyPlan()], ["cardGap", cardGapPlan("2026-11-02")], ...ARCHETYPES.map((a) => [a.id, a.build()])];
  const kinds = new Map();
  for (const [name, p0] of plans) for (const give of [false, true]) {
    const p = migrateFor(structuredClone(p0));
    if (give) p.budgets = [{ id: "x1", category: "groceries", amount: 600, period: "monthly", rollover: true }, { id: "x2", category: "housing", amount: 1500, period: "monthly", rollover: false }];
    const before = JSON.stringify(p), d = compute(p, { today: T });
    const r = byPaycheck(p, { today: T, budget: d });
    assert.equal(JSON.stringify(p), before, `${name}: nothing in the plan changes`);
    assert.equal(JSON.stringify(compute(p, { today: T })), JSON.stringify(d), `${name}: compute() is the same after`);
    if (!give) assert.deepEqual(r, { drawn: false, why: "no envelopes" }, name);
    else { kinds.set(r.drawn ? r.kind : r.why, (kinds.get(r.drawn ? r.kind : r.why) ?? 0) + 1); if (r.drawn) { const w = r.words, said = [w.head, w.extra, w.more, w.ask, w.caveat, ...Object.values(w.pick?.done ?? {}), ...w.notes, ...[...r.paychecks, ...r.rows].flatMap((x) => Object.values(x.words))].filter(Boolean).join(" "); assert.doesNotMatch(said, /undefined|NaN|null|\[object/, name); } }
  }
  // the invented households: most have pay with no payday yet (the share), a year's pay with no paychecks a year (missing),
  // and the retired ones have no row
  assert.ok(kinds.get("share") >= 10 && kinds.get("missing") >= 1 && kinds.get("no paycheck") >= 1, JSON.stringify([...kinds]));
});

// ---------------------------------------------------------------- Start the budget over, keep the history (item 40; 2026-11-15)
const { startOver, startOverPreview, startOverWords, historyOf, freshMonths, keptFor, keptWords, HISTORY_KEEP } = await import("./compute.js");
const SEP = "2026-09-15";

test("start over: the budget as it is now is kept as a dated copy, and a fresh one starts from it (amounts kept)", () => {
  const p = plan(); const was = structuredClone(p.budgets);
  const e = startOver(p, { today: SEP, mode: "kept", id: "h1" });
  assert.deepEqual(e, { id: "h1", month: "2026-09", on: SEP, lines: was });
  assert.deepEqual(p.budgetHistory, [e]);
  assert.deepEqual(p.budgets, was, "the same envelopes, ids, kinds, amounts and rollover");
  assert.notEqual(p.budgetHistory[0].lines, p.budgets, "a copy, not the same list");
  // nothing to keep: no envelope, or no day
  const q = emptyPlan();
  assert.equal(startOver(q, { today: SEP, id: "h" }), null); assert.equal("budgetHistory" in q, false);
  assert.equal(startOver(plan(), { today: "", id: "h" }), null);
  // at most 24 kept, the oldest first out
  const r = plan(); r.budgetHistory = Array.from({ length: HISTORY_KEEP }, (_, i) => ({ id: `o${i}`, month: "2025-01", on: "2025-01-02", lines: [] }));
  startOver(r, { today: SEP, id: "new" });
  assert.equal(r.budgetHistory.length, 24); assert.equal(r.budgetHistory[0].id, "o1"); assert.equal(r.budgetHistory.at(-1).id, "new");
});

test("start over: amounts set to what was spent last month (to the dollar), an envelope with nothing spent kept, only when last month is whole", () => {
  const p = plan(); p.budgets.push({ id: "b3", category: "fun", amount: 80, period: "monthly", rollover: false });
  p.transactions.push(tx("11", "2026-08-20", -55.4, "dining"));
  const pv = startOverPreview(p, null, { today: SEP, mode: "spent" });
  assert.deepEqual([pv.month, pv.last, pv.canSpent, pv.mode], ["2026-09", "2026-08", true, "spent"]);
  assert.deepEqual(pv.lines.map((x) => [x.category, x.from, x.to, x.kept]), [["groceries", 450, 380, false], ["dining", 100, 195, false], ["fun", 80, 80, true]]);
  assert.deepEqual([pv.from, pv.to, pv.n], [630, 655, 3]);
  startOver(p, { today: SEP, mode: "spent", id: "h1" });
  assert.deepEqual(p.budgets.map((b) => [b.id, b.amount, b.rollover]), [["b1", 380, true], ["b2", 195, false], ["b3", 80, false]]);
  assert.deepEqual(p.budgetHistory[0].lines.map((b) => b.amount), [450, 100, 80], "the copy holds the amounts as they were");
  // last month not whole in the bank files (the lines start on August 10): the amounts stay
  const q = plan(); q.transactions = q.transactions.filter((t) => t.date >= "2026-08-10");
  const pq = startOverPreview(q, null, { today: SEP, mode: "spent" });
  assert.deepEqual([pq.canSpent, pq.mode, pq.lines.every((x) => x.kept && x.to === x.from)], [false, "kept", true]);
  startOver(q, { today: SEP, mode: "spent", id: "h" });
  assert.deepEqual(q.budgets.map((b) => b.amount), [450, 100]);
});

test("start over: this month's moves between envelopes go with the old budget; other months' stay", () => {
  const p = plan();
  p.budgetPlan = { carryOver: true, moves: [{ id: "m1", month: "2026-09", from: "groceries", to: "dining", amount: 30 }, { id: "m0", month: "2026-08", from: "groceries", to: "dining", amount: 20 }] };
  assert.equal(startOverPreview(p, null, { today: SEP }).moves, 1);
  const e = startOver(p, { today: SEP, id: "h1" });
  assert.deepEqual(e.moves, [{ id: "m1", month: "2026-09", from: "groceries", to: "dining", amount: 30 }]);
  assert.deepEqual(p.budgetPlan, { carryOver: true, moves: [{ id: "m0", month: "2026-08", from: "groceries", to: "dining", amount: 20 }] });
  const q = plan(); q.budgetPlan = { moves: [{ id: "m1", month: "2026-09", from: "groceries", to: "dining", amount: 30 }] };
  startOver(q, { today: SEP, id: "h1" });
  assert.equal("budgetPlan" in q, false, "a budgetPlan with nothing left in it goes, as setWay leaves it");
});

test("start over: the month it starts in is fresh (nothing rolls over in, no overspending carries in); the month after reads as before", () => {
  const p = plan(); p.budgetPlan = { carryOver: true };
  const env = (q, month, c = "groceries") => compute(q, { today: SEP, month }).envelopes.find((e) => e.category === c);
  // before: August's 70 unspent rolls into September; dining went 40 over in August (140 of 100), which comes out of September
  assert.deepEqual([env(p, "2026-09").carried, env(p, "2026-09").available, env(p, "2026-09", "dining").owed], [70, 520, 40]);
  const octBefore = env(p, "2026-10");
  startOver(p, { today: SEP, id: "h1" });
  assert.deepEqual([...freshMonths(p)], ["2026-09"]);
  assert.deepEqual([env(p, "2026-09").carried, env(p, "2026-09").available, env(p, "2026-09", "dining").owed, env(p, "2026-09", "dining").available], [0, 450, 0, 100]);
  // October: September's own unspent rolls on as before (450 - 215 = 235), and nothing rolled into September
  assert.deepEqual([env(p, "2026-10").carried, octBefore.carried], [235, 235]);
  assert.equal(env(p, "2026-10", "dining").owed, 0, "dining spent 60 of its 100 in September");
  // August, before it, reads as it did
  const ref = plan(); ref.budgetPlan = { carryOver: true };
  assert.deepEqual(env(p, "2026-08"), env(ref, "2026-08"));
});

test("start over: the earlier budgets, newest first, each with its day and total; an entry that does not read as one is left out", () => {
  const p = plan();
  p.budgetHistory = [
    { id: "a", month: "2026-07", on: "2026-07-03", lines: [{ id: "x", category: "groceries", amount: 500, rollover: true }, { id: "y", category: "dining", amount: "120" }, { id: "z" }] },
    { id: "b", month: "2026-09", on: "2026-09-15", lines: [{ id: "x", category: "groceries", amount: 450 }] },
    { id: "c", month: "2026-09", on: "2026-09-15", lines: [{ id: "x", category: "groceries", amount: 380 }] },
    null, "x", { id: "d", month: "2026-13", on: "2026-09-15", lines: [] }, { id: "e", month: "2026-09", on: "2026-09-15" }, { month: "2026-09", on: "2026-09-15", lines: [] },
  ];
  const h = historyOf(p);
  // titled by the day it was kept (critic P5: "Until ..." read as a budget that ended that day)
  assert.deepEqual(h.map((x) => [x.id, x.title, x.total, x.n]), [["c", "Budget kept Sep 15, 2026 (2)", 380, 1], ["b", "Budget kept Sep 15, 2026", 450, 1], ["a", "Budget kept Jul 3, 2026", 620, 2]]);
  assert.equal(h[2].said, "2 envelopes, $620 a month, kept when you started over on July 3, 2026.");
  assert.equal(h[0].said, "1 envelope, $380 a month, kept when you started over on September 15, 2026.");
  assert.deepEqual(h[2].lines.map((b) => [b.label, b.amount, b.rollover]), [["Groceries", 500, true], ["Eating out", 120, false]]);
  assert.deepEqual([...freshMonths(p)].sort(), ["2026-07", "2026-09"]);
  assert.deepEqual(historyOf(emptyPlan()), []);
  assert.deepEqual(historyOf({ ...emptyPlan(), budgetHistory: { a: 1 } }), []);
});

test("start over: what it says, one written sentence per case", () => {
  const W = (x) => startOverWords({ month: "2026-11", last: "2026-10", day: 15, canSpent: true, mode: "kept", rollover: false, carryOver: false, moves: 0, carried: 0, owed: 0, spentNow: 0, n: 7, from: 4200, to: 4200, ...x });
  const w = W();
  assert.equal(w.intro, "Your budget as it is now is kept under Earlier budgets, and a fresh one starts for November with the same envelopes.");
  assert.deepEqual([w.fresh, w.spentNow, w.moves, w.later, w.noSpent], [null, null, null, null, null]);
  // what this month loses or gets back, with the amounts, and how to keep it as it is (critic M1)
  assert.equal(W({ carried: 160 }).fresh, "The $160 that rolled into November from October is dropped.");
  assert.equal(W({ owed: 80 }).fresh, "October's overspending ($80) no longer comes out of November.");
  assert.equal(W({ carried: 160, owed: 80 }).fresh, "The $160 that rolled into November from October is dropped, and October's overspending ($80) no longer comes out of November.");
  assert.equal(W({ carried: 160 }).later, "To keep November as it is, start over on December 1 instead.");
  assert.equal(W({ moves: 1 }).later, "To keep November as it is, start over on December 1 instead.");
  assert.equal(W({ carried: 160, day: 1 }).later, null, "on the 1st the month has only begun");
  assert.equal(W({ month: "2026-12", last: "2026-11", carried: 5 }).later, "To keep December as it is, start over on January 1 instead.");
  assert.equal(W({ mode: "spent", spentNow: 106 }).spentNow, "The $106 already spent in November counts against the new amounts.");
  assert.equal(W({ mode: "kept", spentNow: 106 }).spentNow, null, "kept amounts: this month reads as before");
  assert.equal(W({ moves: 1 }).moves, "The money moved between envelopes this month goes back.");
  assert.equal(W({ moves: 3 }).moves, "The 3 moves of money between envelopes this month go back.");
  // critic P5: plain words when last month is not whole in the bank files; and when only the amounts would change
  assert.equal(W({ canSpent: false }).noSpent, "Your spending for all of October isn't known yet, so your amounts stay the same.");
  assert.equal(w.onlySpent, "Your amounts become what you spent in October.");
  assert.equal(w.total, "7 envelopes, $4,200 a month.");
  assert.equal(W({ n: 1, to: 4210 }).total, "1 envelope, $4,210 a month (was $4,200).");
  assert.equal(W({ to: 4210 }).done, "Started over: a fresh budget for November, $4,210 a month. Your old one is kept under Earlier budgets.");
  assert.deepEqual([w.kept, w.spent], ["Keep the amounts", "What I spent in October"]);
  assert.deepEqual(w.line({ from: 600, to: 612, kept: false }), { value: "$612", sub: "was $600" });
  assert.deepEqual(w.line({ from: 100, to: 100, kept: true }), { value: "$100", sub: "nothing spent in October: kept" });
  assert.deepEqual(w.line({ from: 100, to: 100, kept: false }), { value: "$100", sub: "the same as before" });
  // a second envelope of one kind keeps its amount: the spending goes to the first (critic M4)
  assert.deepEqual(w.line({ from: 60, to: 60, kept: true, dup: true, label: "Groceries" }), { value: "$60", sub: "kept: October's spending is on the first Groceries envelope" });
  // January: last month is December of the year before
  assert.equal(startOverWords({ ...W(), month: "2027-01", last: "2026-12", canSpent: true, n: 1, from: 1, to: 1 }).spent, "What I spent in December");
});

test("start over on the page: an outlined button beside + Add another envelope; confirm with two chips; the green line carries Undo; Undo puts the plan back", () => {
  const p = plan();
  const s = page(p, { today: SEP, query: { month: "2026-09" } });
  const card = () => everything(s.root).find((e) => e.tagName === "SECTION" && e.querySelector("H2")?.textContent === "Envelopes");
  const btn = (text, root = card()) => root.all().find((e) => e.tagName === "BUTTON" && e.textContent === text);
  assert.deepEqual([btn("+ Add another envelope").className, btn("Start the budget over").className], ["secondary", "secondary"]);
  assert.equal(partNamed(s.root, "earlier"), null, "no earlier budget yet: no row");
  // the panel: what it does, two chips (amounts kept is on), the one filled button
  btn("Start the budget over").click();
  assert.equal(s.saved.length, 0, "opening it saves nothing");
  assert.equal(btn("+ Add another envelope"), undefined, "one thing at a time in the card");
  assert.match(words(card()), /Start the budget over Your budget as it is now is kept under Earlier budgets, and a fresh one starts for September with the same envelopes\. The \$70 that rolled into September from August is dropped\. To keep September as it is, start over on October 1 instead\. Keep the amounts What I spent in August 2 envelopes, \$550 a month\. Start over Cancel/);
  assert.deepEqual(chipsIn(card(), "startFrom").map((b) => [b.textContent, b.className]), [["Keep the amounts", "chip on"], ["What I spent in August", "chip"]]);
  assert.deepEqual(filled(s.root).map((b) => b.textContent), ["Start over"]);
  // the second chip shows last month's amounts, saving nothing
  chipsIn(card(), "startFrom")[1].click();
  assert.equal(s.saved.length, 0);
  assert.match(words(card()), /dropped\. The \$275 already spent in September counts against the new amounts\. To keep September as it is, start over on October 1 instead\. .*🛒 Groceries \$380 was \$450 .* Eating out \$140 was \$100 2 envelopes, \$520 a month \(was \$550\)\./);
  // Cancel: back to the two buttons, nothing saved
  btn("Cancel").click();
  assert.ok(btn("Start the budget over")); assert.equal(s.saved.length, 0);
  // start over with last month's amounts: one save; the green line names it and carries Undo; Earlier budgets, shut
  btn("Start the budget over").click(); chipsIn(card(), "startFrom")[1].click(); btn("Start over").click();
  assert.equal(s.saved.length, 1);
  assert.deepEqual(s.plan().budgets.map((b) => b.amount), [380, 140]);
  assert.deepEqual(s.plan().budgetHistory.map((e) => [e.month, e.on, e.lines.map((b) => b.amount)]), [["2026-09", SEP, [450, 100]]]);
  const ok = everything(s.root).find((e) => e.className === "notice ok");
  assert.match(ok.textContent, /^Started over: a fresh budget for September, \$520 a month\. Your old one is kept under Earlier budgets\./);
  const undoBtn = ok.all().find((e) => e.tagName === "BUTTON");
  assert.equal(undoBtn.textContent, "Undo");
  const earlier = partNamed(s.root, "earlier");
  assert.deepEqual([earlier.querySelector(".fold-title").textContent, earlier.querySelector(".fold-status").textContent, isOpen(earlier)], ["Earlier budgets", "1 kept", false]);
  // S11: no part opened or shut by the save
  assert.ok(partsOf(s.root).every((x) => !isOpen(x)));
  // each kept budget is a row of its own that opens to read
  const item = partsOf(earlier).find((x) => x.dataset.kind === "item");
  assert.deepEqual([item.querySelector(".fold-title").textContent, item.querySelector(".fold-status").textContent], ["Budget kept Sep 15, 2026", "$550"]);
  assert.match(words(item), /Groceries rolls over \$450 a month .*Eating out \$100 a month 2 envelopes, \$550 a month, kept when you started over on September 15, 2026\./);
  // Undo: the plan is back exactly as it was, and the next draw says so
  undoBtn.click();
  assert.equal(s.saved.length, 2);
  assert.deepEqual(s.plan(), migrateFor(structuredClone(p)));
  s.draw();
  assert.equal(okLine(s.root), "Undone: your budget is back as it was.");
  assert.equal(partNamed(s.root, "earlier"), null);
  // another month shown in the Month box: no button (a fresh budget starts this month)
  const past = page(plan(), { today: SEP, query: { month: "2026-08" } });
  assert.equal(everything(past.root).find((e) => e.tagName === "BUTTON" && e.textContent === "Start the budget over"), undefined);
});

test("start over, critic M2: the months before keep reading with the budget kept, never with the new amounts", () => {
  const p = plan(); p.budgetPlan = { carryOver: true };
  const ref = structuredClone(p);
  const month = (q, ym) => compute(q, { today: SEP, month: ym });
  startOver(p, { today: SEP, mode: "spent", id: "h1" });
  assert.deepEqual(p.budgets.map((b) => b.amount), [380, 140], "the amounts are last month's spending");
  // August and July read exactly as before (with the amounts set today, August's groceries would read 380 of 380 and July's
  // 420 would be 40 over, carried into August)
  for (const ym of ["2026-08", "2026-07"]) {
    const { kept, ...rest } = month(p, ym);
    assert.deepEqual(rest, month(ref, ym), ym);
    assert.deepEqual(kept, { month: "2026-09", on: SEP });
  }
  // September, the fresh month, reads with the new amounts; nothing kept
  assert.deepEqual(month(p, "2026-09").envelopes.map((e) => [e.category, e.amount, e.carried]), [["groceries", 380, 0], ["dining", 140, 0]]);
  assert.equal("kept" in month(p, "2026-09"), false);
  assert.equal("kept" in month(ref, "2026-08"), false, "no budgetHistory: no key");
  // two in a row: each month reads with the budget it had (kept in July, then again in September)
  const q = plan(); q.budgets[0].amount = 300;
  startOver(q, { today: "2026-07-05", id: "a" });
  q.budgets[0].amount = 500;
  startOver(q, { today: SEP, id: "b" });
  q.budgets[0].amount = 700;
  const g = (ym) => month(q, ym).envelopes.find((e) => e.category === "groceries").amount;
  assert.deepEqual([g("2026-06"), g("2026-07"), g("2026-08"), g("2026-09"), g("2026-10")], [300, 500, 500, 700, 700]);
  assert.deepEqual([keptFor(q, "2026-06").id, keptFor(q, "2026-08").id, keptFor(q, "2026-09"), keptFor(q, "2026-12")], ["a", "b", null, null]);
  // an entry with no envelope in it keeps nothing
  assert.equal(keptFor({ budgetHistory: [{ id: "x", month: "2026-09", on: SEP, lines: [null, { amount: 5 }] }] }, "2026-08"), null);
  // the words for a kept month, the year said when it differs
  assert.equal(keptWords(month(p, "2026-08")), "August reads with your budget as it was before you started over on September 15, so its envelopes can't be changed here.");
  assert.equal(keptWords({ month: "2026-12", kept: { month: "2027-01", on: "2027-01-03" } }), "December reads with your budget as it was before you started over on January 3, 2027, so its envelopes can't be changed here.");
  assert.equal(keptWords(month(p, "2026-09")), null);
});

test("start over, critic M2 on the page: a month before it reads with the kept budget, and its envelopes are not offered for change", () => {
  const p = plan(); startOver(p, { today: SEP, mode: "spent", id: "h1" });
  const s = page(p, { today: SEP, query: { month: "2026-08" } });
  const card = everything(s.root).find((e) => e.tagName === "SECTION" && e.querySelector("H2")?.textContent === "Envelopes");
  // August's own amounts (450 and 100), as before starting over; with today's (380 and 140) groceries would read "of $380"
  const ref = page(plan(), { today: SEP, query: { month: "2026-08" } });
  const refCard = everything(ref.root).find((e) => e.tagName === "SECTION" && e.querySelector("H2")?.textContent === "Envelopes");
  assert.match(words(card), /Eating out \$140 of \$100 \$40 over 🛒 Groceries on track \$380 of \$480 \(\$30 rolled over\) · rolls over \$100 left/);
  assert.equal(words(card).split(" Day ")[0], words(refCard).split(" Day ")[0].replace(/ Edit ›/g, ""));
  assert.match(words(card), /August reads with your budget as it was before you started over on September 15, so its envelopes can't be changed here\./);
  assert.doesNotMatch(words(card), /Edit ›|Tap an envelope|Add another envelope|Start the budget over/);
  assert.equal(card.all().filter((e) => e.getAttribute?.("role") === "button").length, 0);
  assert.equal(everything(s.root).filter((e) => e.tagName === "BUTTON" && e.textContent === "Add envelope").length, 0);
  // this month: the envelopes are offered for change as before
  const now = page(p, { today: SEP, query: { month: "2026-09" } });
  assert.match(words(everything(now.root).find((e) => e.tagName === "SECTION" && e.querySelector("H2")?.textContent === "Envelopes")), /Edit ›.*Tap an envelope to change it\./);
});

test("start over, critic M4: a second envelope of one kind keeps its amount; last month's spending goes to the first only", () => {
  const p = plan(); p.budgets.push({ id: "b9", category: "groceries", amount: 60, period: "monthly", rollover: false });
  const pv = startOverPreview(p, null, { today: SEP, mode: "spent" });
  assert.deepEqual(pv.lines.map((x) => [x.id, x.from, x.to, x.kept, x.dup]), [["b1", 450, 380, false, false], ["b2", 100, 140, false, false], ["b9", 60, 60, true, true]]);
  assert.equal(pv.to, 580, "380 + 140 + 60: August's 380 of groceries is counted once");
  startOver(p, { today: SEP, mode: "spent", id: "h1" });
  assert.deepEqual(p.budgets.map((b) => [b.id, b.amount]), [["b1", 380], ["b2", 140], ["b9", 60]]);
  // two envelopes with the same id (a hand-edited file): each keeps its own amount
  const q = plan(); q.budgets.push({ id: "b1", category: "groceries", amount: 60, period: "monthly", rollover: false });
  startOver(q, { today: SEP, mode: "spent", id: "h1" });
  assert.deepEqual(q.budgets.map((b) => b.amount), [380, 140, 60]);
});

test("start over, critics M1, P5 and P6 on the page: offered only when it changes something; the amounts said; the old bottom note goes", () => {
  // nothing rolls over, nothing carries, no moves, and last month is not whole in the bank files: starting over would only
  // keep a copy, so no button (as right after "Use these as my budget")
  const q = plan(); q.budgets[0].rollover = false; q.transactions = q.transactions.filter((t) => t.date >= "2026-08-10");
  assert.equal(startOverPreview(q, null, { today: SEP }).changes, false);
  const btnIn = (s, text) => everything(s.root).find((e) => e.tagName === "BUTTON" && e.textContent === text);
  const sq = page(q, { today: SEP, query: { month: "2026-09" } });
  assert.equal(btnIn(sq, "Start the budget over"), undefined);
  assert.ok(btnIn(sq, "+ Add another envelope"));
  // only the amounts would change (last month whole, nothing rolls over): the panel opens on last month's amounts, no chips
  const r = plan(); r.budgets[0].rollover = false;
  const pv = startOverPreview(r, null, { today: SEP });
  assert.deepEqual([pv.keptChanges, pv.spentChanges, pv.changes], [false, 2, true]);
  const sr = page(r, { today: SEP, query: { month: "2026-09" } });
  btnIn(sr, "Start the budget over").click();
  assert.equal(chipsIn(sr.root, "startFrom").length, 0);
  assert.match(words(sr.root), /a fresh one starts for September with the same envelopes\. The \$275 already spent in September counts against the new amounts\. Your amounts become what you spent in August\. .*Groceries \$380 was \$450/);
  btnIn(sr, "Start over").click();
  assert.deepEqual(sr.plan().budgets.map((b) => b.amount), [380, 140]);
  // right after, nothing would change again: no button
  assert.equal(btnIn(sr, "Start the budget over"), undefined);
  // the rollover dropped, said with its amount, and last month not whole: plain words, no chips
  const t = plan(); t.transactions = t.transactions.filter((x) => x.date >= "2026-08-10");
  const st = page(t, { today: SEP, query: { month: "2026-09" } });
  // a confirmation still at the foot of the screen goes when the panel opens (critic P6)
  let gone = 0;
  const doc = globalThis.document, own = Object.prototype.hasOwnProperty.call(doc, "querySelector"), was = doc.querySelector;
  doc.querySelector = (sel) => (sel === ".save-echo" ? { remove: () => { gone++; } } : was?.call(doc, sel) ?? null);
  try { btnIn(st, "Start the budget over").click(); } finally { if (own) doc.querySelector = was; else delete doc.querySelector; }
  assert.equal(gone, 1);
  assert.match(words(st.root), /The \$\d+ that rolled into September from August is dropped\. To keep September as it is, start over on October 1 instead\. Your spending for all of August isn't known yet, so your amounts stay the same\./);
  assert.equal(chipsIn(st.root, "startFrom").length, 0);
});

test("start over invariance: with no budgetHistory (and with an empty or broken one) every figure is what it was, over every household and fixture plan", async () => {
  const { familyPlan } = await import("../../../qa/fixtures/family-plan.mjs");
  const { renterDebtPlan } = await import("../../../qa/fixtures/renter-debt-plan.mjs");
  const { retiredCouplePlan } = await import("../../../qa/fixtures/retired-couple-plan.mjs");
  const { cardGapPlan } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const { ARCHETYPES } = await import("../../../qa/households/lib/catalog.mjs");
  const T = "2026-11-13";
  const plans = [["family", familyPlan(T)], ["renterDebt", renterDebtPlan()], ["retiredCouple", retiredCouplePlan()], ["empty", emptyPlan()], ["cardGap", cardGapPlan("2026-11-02")], ...ARCHETYPES.map((a) => [a.id, a.build()])];
  for (const [name, p0] of plans) for (const give of [false, true]) for (const today of [T, "2026-11-02"]) {
    const p = migrateFor(structuredClone(p0));
    assert.equal("budgetHistory" in p, false, `${name}: no invented household has one, and migrate adds none`);
    if (give) { p.budgets = [{ id: "x1", category: "groceries", amount: 600, period: "monthly", rollover: true }, { id: "x2", category: "dining", amount: 150, period: "monthly", rollover: false }]; p.budgetPlan = { carryOver: true }; }
    const out = (q) => JSON.stringify([compute(q, { today }), safeToSpend(q, { today, spare: SPARE }), threeOf(q, { today }), byPaycheck(q, { today }), (() => { const d = compute(q, { today }); return d.hasBudget ? [jobOf(d, { spare: SPARE, plan: q, today }), d.hasData ? wordsOfEnvelopes(d, { today }) : null] : null; })()]);
    const before = out(p);
    for (const h of [[], null, {}, "x", [null, { id: "a" }, { id: "b", month: "2026-11", on: "2026-11-40", lines: [] }]]) {
      const q = structuredClone(p); q.budgetHistory = h;
      assert.equal(out(q), before, `${name} ${today} ${JSON.stringify(h)}`);
    }
    // a budget kept in another month changes nothing in this one
    const r = structuredClone(p); r.budgetHistory = [{ id: "a", month: "2026-05", on: "2026-05-02", lines: [] }];
    assert.equal(out(r), before, `${name}: a fresh May leaves November as it was`);
    // the preview reads only
    const s0 = JSON.stringify(p); startOverPreview(p, null, { today, mode: "spent" }); historyOf(p);
    assert.equal(JSON.stringify(p), s0, name);
  }
});
