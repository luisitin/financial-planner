// tests/uw-w6-expenses-answer.test.mjs -- usability batch uw, track w6: Expenses opens on its answer (p2-expenses-no-answer-first-view,
// p2-leftover-words, j1-month, kit j61). With bills, the first card says what goes out and what is left over in a sentence each
// (heroWords: the old left-over tile's cases and words), with one filled link to the next step only while no card below has the
// page's filled button (heroAction). Every figure is compute's: this page's month and Next best action's spare.monthly, the
// one left-over figure the Dashboard shows.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute } from "../modules/cashflow/expenses/compute.js";
import { heroWords, heroAction } from "../modules/cashflow/expenses/view.js";
import { compute as nba } from "../modules/overview/next-best-action/compute.js";
import { markGuess } from "../core/estimate/index.js";
import { migrate } from "../core/schema/migrate.js";
import * as fmt from "../core/format.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import { loadApp, draw, count, firstCard, FIG } from "../qa/first-view-lib.mjs";
import { textOf } from "../qa/fixtures/fake-dom.mjs";

const T = "2026-11-13";
const money = (v) => fmt.money(v, "USD");
const of = (p0) => { const p = migrate(structuredClone(p0)), d = compute(p, { today: T }), n = nba(p, { today: T }); return { p, d, spare: n.ready ? n.spare : null, n }; };
const words = (x, o = {}) => heroWords(x.d, x.spare, { money, ...o });
const NBA = "#/overview/next-best-action";

test("ready, left over: one sentence with the tile's words 'after tax, spending and saving' (family)", () => {
  const x = of(familyPlan(T));
  assert.deepEqual(words(x), { head: "$5,826 goes out each month.", lede: "After tax, spending and saving, $3,884 a month is left over.", guess: "" });
  assert.deepEqual(heroAction(x.d, x.spare), { label: "Choose where it goes ›", href: NBA });
  assert.equal(heroAction(x.d, x.spare, { other: true }), null, "a card below with its own filled button: none here");
});

test("ready with an extra on debts: the tile's own order, and under $100 spare the step is spending limits (renterDebt)", () => {
  const x = of(renterDebtPlan());
  assert.ok(x.spare.debtExtra > 0 && x.spare.monthly >= 0 && x.spare.monthly < 100);
  assert.equal(words(x).lede, `After tax, spending and saving, and ${money(x.spare.debtExtra)} extra on debts, ${money(x.spare.monthly)} a month is left over.`);
  assert.equal(words(x).lede, "After tax, spending and saving, and $50 extra on debts, $3 a month is left over.");
  assert.deepEqual(heroAction(x.d, x.spare), { label: "Set spending limits ›", href: "#/cashflow/budget" });
});

test("uneven pay held back: counted at what you can count on; short only in a lean month says the full month too", () => {
  const p = familyPlan(T); p.income.find((y) => y.id === "i-side").countOn = 0;
  const x = of(p);
  assert.ok(x.spare.held > 0.5 && x.spare.monthly >= 0);
  assert.equal(words(x).lede, `After tax, spending and saving, ${money(x.spare.monthly)} a month, counting uneven pay at what you can count on, is left over.`);
  const lean = structuredClone(p);
  lean.expenses.push({ id: "x-more", name: "More", category: "fun", amount: x.spare.full - 297, period: "monthly", essential: false });
  const y = of(lean);
  assert.ok(y.spare.monthly < 0 && y.spare.fullKind === "ahead");
  assert.equal(words(y).lede, `In a lean month, ${money(-y.spare.monthly)} more goes out than comes in; when all your uneven pay comes in, about $300 is left.`);
  assert.deepEqual(heroAction(y.d, y.spare), { label: "Set spending limits ›", href: "#/cashflow/budget" });
});

test("short: more goes out than comes in; retired and drawing as planned: from savings", () => {
  const p = renterDebtPlan(); p.expenses.push({ id: "x-big", name: "Trip", category: "travel", amount: 500, period: "monthly", essential: false });
  const x = of(p);
  assert.ok(x.spare.monthly < 0);
  assert.equal(words(x).lede, `After tax and saving, ${money(-x.spare.monthly)} a month more goes out than comes in.`);
  assert.equal(words(x, { drawing: true }).lede, `About ${money(-x.spare.monthly)} a month comes from your savings, as your retirement plan intends.`);
  assert.deepEqual(heroAction(x.d, x.spare, { drawing: true }), { label: "See how it is worked out ›", href: NBA });
  assert.deepEqual(heroAction(x.d, x.spare), { label: "Set spending limits ›", href: "#/cashflow/budget" });
});

test("most of the month our guesses: what is left over waits, and the guess line says how much is ours", () => {
  const p = migrate(renterDebtPlan());
  for (const e of p.expenses) markGuess(p, `expenses[${e.id}].amount`, { key: `spend.${e.category}`, value: e.amount, unit: "month", sigma: 0.25, dataAsOf: T }, T);
  const x = of(p);
  assert.equal(x.spare.waits, true);
  const w = words(x);
  assert.equal(w.lede, x.spare.monthly < 0 ? "Most of this is our guess, and it is more than comes in, so it is probably too high. Type your real bills below." : "Most of this is our guess, so what is left over waits for your real bills.");
  assert.equal(w.guess, x.d.monthly - x.d.guessedMonthly < 5 ? "All of it is our guess for now." : `About ${money(Math.round(x.d.guessedMonthly / 10) * 10)} of it is our guess for now.`);
  assert.deepEqual(heroAction(x.d, x.spare), { label: "See how it is worked out ›", href: NBA });
  // the too-high case, said plainly (part 3 review)
  assert.equal(heroWords(x.d, { ...x.spare, monthly: -40 }, { money }).lede, "Most of this is our guess, and it is more than comes in, so it is probably too high. Type your real bills below.");
  assert.equal(heroWords({ ...x.d, guessedMonthly: x.d.monthly }, x.spare, { money }).guess, "All of it is our guess for now.");
});

test("a list far short of what households like this spend: the figure waits on 'Is something missing?'", () => {
  const x = of(familyPlan(T));
  assert.equal(words(x, { miss: { rest: 744 } }).lede, 'Your list may be missing about $740 a month: see "Is something missing?" just below.');
});

test("no income: where to add it; the after-tax figure not ready: before tax, said so", () => {
  const p = familyPlan(T); p.income = [];
  const x = of(p);
  assert.ok(!x.d.income);
  assert.equal(words(x).lede, "Add what comes in on Income to see what is left over.");
  assert.deepEqual(heroAction(x.d, x.spare), { label: "Add what comes in ›", href: "#/cashflow/income" });
  const y = of(familyPlan(T));
  assert.equal(heroWords(y.d, null, { money }).lede, `Before tax, ${money(y.d.leftOver)} a month of your pay is not spent; tax and saving are not taken out yet.`);
  assert.equal(heroWords({ ...y.d, leftOver: -120 }, null, { money }).lede, "Before tax, $120 a month more goes out than your pay brings in; tax and saving are not taken out yet.");
  assert.deepEqual(heroAction(y.d, null), { label: "See how it is worked out ›", href: NBA });
});

// ---- the page drawn as the shell draws it (qa/first-view-lib.mjs), for the three first-view households and every archetype
const app = await loadApp();
for (const a of ARCHETYPES) app.plans[`w6-${a.id}`] = migrate(structuredClone(a.build()));
const WHO = ["family", "renterDebt", "retiredCouple", ...ARCHETYPES.map((a) => `w6-${a.id}`)];
const heroOf = (root) => root.all().find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className));
const figs = (el) => textOf(el).match(FIG) ?? [];

test("drawn: the answer names this page's month and Next best action's left-over figure; one filled button; at most 40 words", async () => {
  for (const who of WHO) {
    const r = await draw("cashflow/expenses", who);
    assert.equal(r.error, null, who);
    const today = r.ctx.fmt.today();
    const d = r.ctx.computeOf("cashflow/expenses", { today }), n = r.ctx.computeOf("overview/next-best-action", { today });
    const hero = heroOf(r.root);
    assert.ok(hero, `${who}: an answer card`);
    assert.equal(textOf(hero.querySelector("h1")), `${money(d.monthly)} goes out each month.`, who);
    const f = figs(hero);
    assert.equal(f[0], money(d.monthly), who);
    const lede = textOf(hero.querySelector("p"));
    if (/is left over\.$|more goes out than comes in\.$|comes from your savings/.test(lede) && !/^In a lean month/.test(lede)) assert.ok(f.includes(money(Math.abs(n.spare.monthly))), `${who}: ${lede}`);
    // the list still ends with the headline's figure (log 'Your month: the list adds up to the headline')
    assert.match(textOf(r.root), new RegExp(`add(s)? up to \\${money(d.monthly)} a month`), who);
    const c = count(r.root);
    assert.equal(c.filled, 1, `${who}: one filled button on the first view`);
    const fc = firstCard(r.root);
    assert.ok(fc && fc.words <= 40, `${who}: ${fc?.words} words: ${fc?.text}`);
    assert.equal(r.calls.update, 0, `${who}: drawing writes nothing`);
  }
});

test("drawn: family says $5,826 and $3,884 with 'Choose where it goes'; retiredCouple's question keeps the one filled button", async () => {
  const fam = await draw("cashflow/expenses", "family");
  const h = heroOf(fam.root);
  assert.equal(textOf(h).replace(/\s+/g, " ").trim(), "$5,826 goes out each month. After tax, spending and saving, $3,884 a month is left over. Choose where it goes ›");
  assert.equal(h.querySelector("a").getAttribute("href"), NBA);
  // "More on this" leaves out the row the answer's button already goes to
  const links = fam.root.all().find((e) => e.dataset?.links !== undefined);
  assert.deepEqual(links.all().filter((e) => e.tagName === "A").map((a) => a.getAttribute("href")), ["#/cashflow/recurring"]);
  const rc = await draw("cashflow/expenses", "retiredCouple");
  const hr = heroOf(rc.root);
  assert.equal(hr.all().filter((e) => e.tagName === "A").length, 0, "the guesses card has the filled button");
  assert.match(textOf(hr), /Your list may be missing about \$[\d,]+ a month: see "Is something missing\?" just below\./);
  const l2 = rc.root.all().find((e) => e.dataset?.links !== undefined);
  assert.deepEqual(l2.all().filter((e) => e.tagName === "A").map((a) => a.getAttribute("href")), [NBA, "#/cashflow/recurring"]);
  // j1-month: the explanation's status no longer reads like "coming next year"
  const how = fam.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how");
  assert.match(textOf(how.querySelector("summary")), /year and next year/);
  // the split stays in the list's part (log F-024)
  const bills = fam.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "bills");
  const flat = textOf(bills).replace(/\u200b/g, "");
  assert.match(flat, /\$4,768 Must-pay bills/);
  assert.match(flat, /\$1,058 Could be cut/);
});
