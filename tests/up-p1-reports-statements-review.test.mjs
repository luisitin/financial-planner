// tests/up-p1-reports-statements-review.test.mjs -- usability review 2026-11-26 (p12-04, p12-08, p12-17, p12-18): Financial
// statements and Annual review pack open with the answer (one line, a short version, then printing, the one filled button), as
// Plan summary, Retirement report and Tax report do (tests/uj-j2-reports-answer.test.mjs, the model). The sheet keeps its
// opening paragraph, foot and every section with something in it; the statements say debts in words, not brackets; the year
// chips only redraw; empty review sections fold into one "Not in this review yet" line; the statements' gate has one verb button.
import { test } from "node:test";
import assert from "node:assert/strict";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { cardGapPlan } from "../qa/fixtures/card-gap-plan.mjs";
import { rivera, WALK_TODAY } from "../qa/fixtures/guess-walk.mjs";
import { compute as stCompute } from "../modules/reports/statements/compute.js";
import { compute as arCompute } from "../modules/reports/annual-review/compute.js";
import { statementsAnswer } from "../modules/reports/statements/view.js";
import { reviewAnswer, GATE } from "../modules/reports/annual-review/view.js";

const T = "2026-11-13";   // qa/first-view-lib's held TODAY
const PLANS = { family: () => migrate(familyPlan(T)), renterDebt: () => migrate(renterDebtPlan()), retiredCouple: () => migrate(retiredCouplePlan(T)) };
const textOf = (el) => (el.data !== undefined && !el.tagName ? el.data : el.tagName === "STYLE" ? "" : (el.childNodes ?? []).map(textOf).join(" ")).replace(/\s+/g, " ").trim();
const cls = (e) => String(e.getAttribute?.("class") ?? "").split(/\s+/);
let L = null;
async function drawn(key, plan) {
  L = L ?? await import("../qa/first-view-lib.mjs");
  const app = await L.loadApp();
  app.plans.p1 = migrate(structuredClone(plan));
  const before = JSON.stringify(app.plans.p1);
  const d = await L.draw(key, "p1");
  assert.ok(!d.error, `${key}: ${d.error}`);
  const all = d.root.all();
  return { d, before, root: d.root, all, text: textOf(d.root), filled: all.filter((n) => L.isFilled(n)).map((n) => textOf(n)) };
}
const words = (t) => t.split(/\s+/).filter(Boolean).length;
const money = (n) => `${n < 0 ? "-" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
const pct = (x) => `${Math.round(x * 100)}%`;
const longDate = (iso) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

// ---------------------------------------------------------------- Financial statements: the words
test("statementsAnswer: the net worth, what you own and owe, a year of money in and out, from the compute's own figures", () => {
  const f = stCompute(PLANS.family(), { today: T });
  const a = statementsAnswer(f, { money });
  assert.equal(a.head, `Your net worth is ${money(f.balance.netWorth)}`);
  assert.equal(a.head, "Your net worth is $287,100");
  assert.deepEqual(a.lines, [
    "You own $572,700 and owe $285,600.",
    `In a year from the plan, ${money(f.income.total)} comes in, ${money(f.cashflow.taxes)} goes to tax and ${money(f.income.expensesTotal)} is spent.`,
    `${money(f.cashflow.saving)} goes to retirement and goals; ${money(f.income.net)} is left over.`]);
  assert.equal(a.lines[1], "In a year from the plan, $171,000 comes in, $27,253 goes to tax and $69,916 is spent.");
  assert.equal(a.lines[2], "$27,220 goes to retirement and goals; $46,611 is left over.");
  // owes more than it owns: said in words, the amount positive
  const r = statementsAnswer(stCompute(PLANS.renterDebt(), { today: T }), { money });
  assert.equal(r.head, "You owe $10,800 more than you own");
  assert.deepEqual(r.lines, ["You own $13,000 and owe $23,800.", "In a year from the plan, $39,000 comes in, $5,840 goes to tax and $32,520 is spent.", "Nothing goes to retirement or goals; $40 is left over."]);
  const rc = statementsAnswer(stCompute(PLANS.retiredCouple(), { today: T }), { money });
  assert.equal(rc.head, "Your net worth is $1,063,000");
  assert.equal(rc.lines[0], "You own $1,063,000 and owe nothing.");
  assert.equal(rc.lines[2], "Nothing goes to retirement or goals; $36,041 is left over.");
  for (const x of [a, r, rc]) for (const l of x.lines) assert.ok(words(l) < 20, l);
});

test("statementsAnswer: accounts with no year of money; a year with no accounts; a short year; the bank files; the marks", () => {
  const noInc = PLANS.family(); noInc.income = []; noInc.expenses = [];
  const d1 = stCompute(noInc, { today: T });
  assert.equal(d1.income, null);
  const a1 = statementsAnswer(d1, { money });
  assert.equal(a1.head, "Your net worth is $287,100");
  assert.deepEqual(a1.lines, ["You own $572,700 and owe $285,600.", "Add what comes in and what you spend for a year of money in and out."]);
  const noAcc = PLANS.family(); noAcc.accounts = []; noAcc.debts = [];
  const d2 = stCompute(noAcc, { today: T });
  assert.equal(d2.balance.groups.length + d2.balance.short.accounts.length + d2.balance.long.accounts.length, 0);
  const a2 = statementsAnswer(d2, { money });
  assert.equal(a2.head, `A year from the plan leaves ${money(d2.income.net)} over`);
  assert.ok(!a2.lines.some((l) => /You own/.test(l)));
  // a short year (the compute's own figures, its net below zero)
  const short = { ...d2, income: { ...d2.income, net: -480 }, cashflow: { ...d2.cashflow, saving: 0, net: -480 } };
  assert.equal(statementsAnswer(short, { money }).head, "A year from the plan comes up $480 short");
  assert.equal(statementsAnswer(short, { money }).lines.at(-1), "Nothing goes to retirement or goals; the year comes up $480 short.");
  // the bank files
  const cg = stCompute(cardGapPlan("2026-11-02"), { today: "2026-11-02" });
  const a3 = statementsAnswer(cg, { money });
  assert.equal(a3.lines.at(-1), `Your bank files, the last ${cg.actual.months} full months: ${money(cg.actual.in)} came in and ${money(cg.actual.out)} went out.`);
  assert.equal(a3.lines.at(-1), "Your bank files, the last 4 full months: $39,692 came in and $26,085 went out.");
  // our guesses: the head and what you own when the balance rests on them; the year's lines when the income statement does
  const rv = stCompute(rivera(), { today: WALK_TODAY });
  assert.ok(rv.balance.ours && rv.income?.ours, "the walk household leaves both to us");
  const a4 = statementsAnswer(rv, { money });
  assert.match(a4.head, / \(partly our guesses\)$/);
  assert.match(a4.lines[0], /^You own .* \(partly our guesses\)\.$/);
  assert.match(a4.lines[1], /is spent \(partly our guesses\)\.$/);
  assert.match(a4.lines[2], / \(partly our guesses\)\.$/);
  assert.doesNotMatch(statementsAnswer(stCompute(PLANS.family(), { today: T }), { money }).head, /guess/);
});

// ---------------------------------------------------------------- Annual review pack: the words
test("reviewAnswer: the year's net worth, else what was kept, else the net worth, else nothing yet; the lines the sheet's own", () => {
  const f = arCompute(PLANS.family(), { today: T });
  const a = reviewAnswer(f, { money, pct, longDate });
  assert.equal(a.head, `Your net worth is up ${money(f.netWorth.change)} since ${longDate(f.netWorth.first.date)}, to ${money(f.netWorth.last.netWorth)}`);
  assert.equal(a.head, "Your net worth is up $30,100 since January 1, 2026, to $287,100");
  // (va/a9, p12-09: no month checked in on reads as the way on, not "0 of 11 ... yet")
  assert.deepEqual(a.lines, ["No month checked in on yet: the Monthly check-in takes ten minutes.", "4 goals still open, none reached yet.", "The plan's health today: 76 out of 100 (good)."]);
  const r = reviewAnswer(arCompute(PLANS.renterDebt(), { today: T }), { money, pct, longDate });
  assert.equal(r.head, "You owe $10,800 more than you own today");
  assert.deepEqual(r.lines, ["No month checked in on yet: the Monthly check-in takes ten minutes.", "1 goal still open, none reached yet.", "The plan's health score: not yet (two of its parts cannot be worked out yet).", "Save your totals each month on Net worth and next year's review shows the change."]);
  const rc = reviewAnswer(arCompute(PLANS.retiredCouple(), { today: T }), { money, pct, longDate });
  assert.equal(rc.head, "Your net worth today is $1,063,000");
  assert.ok(!rc.lines.some((l) => /goal/.test(l)), "no goals in the plan: no goal line");
  // the 2025 chip: nothing from that year
  const y = arCompute(PLANS.family(), { today: T, year: 2025 });
  assert.equal(y.netWorth, null); assert.equal(y.money, null);
  const ya = reviewAnswer(y, { money, pct, longDate });
  assert.equal(ya.head, "Nothing from 2025 is in the plan yet");
  assert.ok(ya.lines.includes("No month checked in on yet: the Monthly check-in takes ten minutes.") && ya.lines.length <= 4);
  // the bank files: the net worth heads, the money is a line
  const cg = arCompute(cardGapPlan("2026-11-02"), { today: "2026-11-02", year: 2026 });
  const ca = reviewAnswer(cg, { money, pct, longDate });
  assert.equal(ca.lines[0], "$44,234 came in and $26,132 went out; 41% of it was kept.");
  assert.ok(ca.lines.length <= 4);
  // no net-worth change: what was kept heads; nothing came in, or more went out: in and out said plainly
  const noNw = { ...cg, netWorth: null };
  assert.equal(reviewAnswer(noNw, { money, pct, longDate }).head, "In 2026 so far you kept 41% of the $44,234 that came in");
  assert.equal(reviewAnswer({ ...noNw, money: { ...cg.money, rate: null } }, { money, pct, longDate }).head, "In 2026 so far $44,234 came in and $26,132 went out");
  assert.equal(reviewAnswer({ ...noNw, money: { ...cg.money, rate: -0.2 } }, { money, pct, longDate }).head, "In 2026 so far $44,234 came in and $26,132 went out");
  assert.equal(reviewAnswer({ ...noNw, partial: false, year: 2025 }, { money, pct, longDate }).head, "In 2025 you kept 41% of the $44,234 that came in");
  for (const x of [a, r, rc, ya, ca]) for (const l of x.lines) assert.ok(words(l) < 20, l);
});

test("reviewAnswer: a finished year ends at its last saved total; the head carries the mark when net worth rests on our guesses", () => {
  const p = familyPlan("2026-11-02");
  p.netWorthHistory = [{ date: "2025-01-01", assets: 1, liabilities: 0, netWorth: 200000 }, { date: "2025-09-30", assets: 1, liabilities: 0, netWorth: 230000 }];
  const d = arCompute(p, { today: "2026-11-02", year: 2025 });
  assert.equal(d.netWorth.lastSaved, "2025-09-30");
  assert.equal(reviewAnswer(d, { money, pct, longDate }).head, "In 2025 your net worth went up $30,000, to $230,000");
  const down = { ...d, netWorth: { ...d.netWorth, change: -5000 } };
  assert.equal(reviewAnswer(down, { money, pct, longDate }).head, "In 2025 your net worth went down $5,000, to $230,000");
  const one = { ...d, netWorth: { ...d.netWorth, first: null, change: null } };
  assert.equal(reviewAnswer(one, { money, pct, longDate }).head, "Your net worth on September 30, 2025 was $230,000");
  const rv = arCompute(rivera(), { today: WALK_TODAY });
  assert.ok(rv.ours);
  assert.match(reviewAnswer(rv, { money, pct, longDate }).head, / \(partly our guesses\)$/);
});

// ---------------------------------------------------------------- the pages as drawn
const PAGES = [["reports/statements", "fs"], ["reports/annual-review", "ar"]];
test("each page opens with the answer card: before the sheet, not in it, a headline, a short version under 20 words a line, Print the one filled button", async () => {
  for (const [who, mk] of Object.entries(PLANS)) for (const [key, pre] of PAGES) {
    const r = await drawn(key, mk());
    const card = r.all.find((e) => e.tagName === "SECTION" && cls(e).includes(`${pre}-answer`));
    assert.ok(card, `${key} ${who}: the answer card`);
    const sheet = r.all.find((e) => e.tagName === "ARTICLE" && cls(e).includes("rp-sheet"));
    assert.ok(sheet && r.all.indexOf(card) < r.all.indexOf(sheet), `${key} ${who}: the answer comes first`);
    assert.ok(!sheet.all().includes(card));
    const head = card.all().find((e) => e.tagName === "H1");
    assert.ok(head && textOf(head).length > 10 && textOf(head).length < 110, `${key} ${who}: ${head && textOf(head)}`);
    const ul = card.all().find((e) => e.tagName === "UL" && cls(e).includes(`${pre}-short`));
    assert.equal(ul.getAttribute("aria-label"), "The short version");
    const lines = card.all().filter((e) => e.tagName === "LI").map(textOf);
    assert.ok(lines.length >= 1 && lines.length <= 4, `${key} ${who}: ${lines.join(" | ")}`);
    for (const l of lines) assert.ok(words(l) < 20, `${key} ${who}: "${l}"`);
    assert.deepEqual(card.all().filter((e) => e.tagName === "BUTTON").map(textOf), ["Print or save as PDF"], `${key} ${who}`);
    assert.deepEqual(r.filled, ["Print or save as PDF"], `${key} ${who}`);
    assert.equal(r.all.filter((e) => e.tagName === "BUTTON" && textOf(e) === "Print or save as PDF").length, 1, "the kit's own print row is gone");
    assert.ok(sheet.all().some((e) => cls(e).includes("rp-lead")), `${key} ${who}: the sheet's opening`);
    assert.ok(sheet.all().some((e) => cls(e).includes("rp-foot")), `${key} ${who}: the foot line`);
    // the card's style is the page's own: every selector under its prefix
    const css = textOf({ childNodes: card.all().filter((e) => e.tagName === "STYLE").flatMap((s) => s.childNodes ?? []) });
    assert.match(css, new RegExp(`\\.${pre}-host \\.rp-sheet > \\.rp-lead \\{ display: none; \\}`));
    assert.equal(JSON.stringify(r.d.ctx.plan), r.before, "drawing writes nothing");
  }
});

test("Financial statements: every section with its plain name, no amount in brackets, a short total in words, the owners' table in words", async () => {
  for (const [who, mk] of Object.entries(PLANS)) {
    const r = await drawn("reports/statements", mk());
    assert.doesNotMatch(r.text, /\(\$/, who);
    assert.match(r.text, /What you own and owe \(the balance sheet\), November 13, 2026/);
    assert.match(r.text, /A year of money in and out, from the plan \(the income statement\)/);
    assert.match(r.text, /Where a year's money goes \(the cash-flow statement\)/);
    assert.match(r.text, /Money owed and money going out are taken off the totals above them\./);
    assert.doesNotMatch(r.text, /parentheses|By owner|Balance sheet,|Cash-flow statement, a year/);
  }
  const fam = await drawn("reports/statements", PLANS.family());
  assert.match(fam.text, /Whose Owns Owes Net worth Ana/);
  const rd = await drawn("reports/statements", PLANS.renterDebt());
  assert.match(rd.text, /Net worth -\$10,800/, "a net worth below zero keeps its sign in the table");
  // the bank files' section stays; a year with no income: the outlined way to add it beside Print
  const cg = await drawn("reports/statements", cardGapPlan("2026-11-02"));
  assert.match(cg.text, /The bank files: July 2026 to October 2026/);
  assert.doesNotMatch(cg.text, /\(\$/);
  const noInc = PLANS.family(); noInc.income = []; noInc.expenses = [];
  const ni = await drawn("reports/statements", noInc);
  assert.deepEqual(ni.filled, ["Print or save as PDF"]);
  const add = ni.all.find((e) => e.tagName === "A" && textOf(e) === "Add what comes in ›");
  assert.equal(add.getAttribute("href"), "#/cashflow/income"); assert.ok(cls(add).includes("secondary"));
});

test("Financial statements gate: what it is, what to add first, one filled verb button and an outlined one, no list", async () => {
  const r = await drawn("reports/statements", emptyPlan());
  assert.equal(r.text, "Financial statements What you own and owe, and what a year of money in and out leaves, on one sheet to print. First add what you own on Net worth, or what comes in on Income. Add what you own › Add what comes in ›");
  assert.deepEqual(r.filled, ["Add what you own ›"]);
  assert.equal(r.all.find((e) => e.tagName === "A" && textOf(e) === "Add what you own ›").getAttribute("href"), "#/balance/net-worth");
  assert.equal(r.all.find((e) => e.tagName === "A" && textOf(e) === "Add what comes in ›").getAttribute("href"), "#/cashflow/income");
  assert.ok(!r.all.some((e) => e.tagName === "UL" || e.tagName === "OL"));
  assert.ok(words(r.text) < 100);
});

test("Annual review pack: empty sections are left out and named once; the caveats stay on screen; the gate as it was", async () => {
  const rc = await drawn("reports/annual-review", PLANS.retiredCouple());
  assert.doesNotMatch(rc.text, /No months were marked reviewed|No goal is marked reached|No dated moments|Monthly review page/);
  assert.ok(!rc.all.some((e) => e.tagName === "H2" && /^(The months reviewed|Goals)$/.test(textOf(e))));
  assert.equal(rc.text.split("Not in this review yet:").length - 1, 1);
  assert.match(rc.text, /Not in this review yet: months you checked in on \(the Monthly check-in page walks through one in ten minutes\) and goals\./);
  const fam = await drawn("reports/annual-review", PLANS.family());
  assert.match(fam.text, /Goals Still open: .*\. None reached yet\./);
  assert.ok(fam.all.some((e) => e.tagName === "H2" && textOf(e) === "What 2027 holds"));
  // a plan with nothing ahead: all three named in one line
  const bare = PLANS.retiredCouple(); bare.reviews = []; bare.goals = [];
  const d = arCompute(bare, { today: T });
  if (!d.ahead.moments.length && !d.ahead.steps.length) assert.match((await drawn("reports/annual-review", bare)).text, /next year's moments/);
  // the bank files' caveats: hidden in the sheet's paragraph on screen, so the card repeats them under its list
  const cg = await drawn("reports/annual-review", cardGapPlan("2026-11-02"));
  const card = cg.all.find((e) => cls(e).includes("ar-answer"));
  const note = card.all().find((e) => e.tagName === "P" && cls(e).includes("muted"));
  assert.match(textOf(note), /went to the Visa card; its files for those months aren't in/);
  assert.match(textOf(note), /Chase checking has no lines from 7\/31 to 8\/2/);
  // the gate: unchanged
  const e = await drawn("reports/annual-review", emptyPlan());
  assert.ok(e.text.startsWith(`Annual review pack ${GATE} Add what you own ›`));
  assert.deepEqual(e.filled, ["Add what you own ›"]);
});

test("Annual review pack: a year chip only redraws the page (ctx.redraw once), never writes the plan", async () => {
  const r = await drawn("reports/annual-review", PLANS.family());
  const chip = r.all.find((e) => e.tagName === "BUTTON" && textOf(e) === "2025");
  assert.ok(chip && cls(chip).includes("chip"));
  const card = r.all.find((e) => cls(e).includes("ar-answer"));
  assert.ok(r.all.indexOf(chip) < r.all.indexOf(card) && !card.all().includes(chip), "the chips sit above the card, not in it");
  chip.click();
  assert.equal(r.d.calls.redraw, 1);
  assert.equal(r.d.calls.update, 0);
  assert.equal(JSON.stringify(r.d.ctx.plan), r.before);
  // put the page's year back for the next drawing in this process
  r.all.find((e) => e.tagName === "BUTTON" && textOf(e) === "2026 so far").click();
});
