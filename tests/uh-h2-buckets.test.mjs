// tests/uh-h2-buckets.test.mjs -- usability review 2026-11-26, batch uh track h2 (p7-buckets-zeros): Three buckets says its answer
// first in every state, never shows a bucket or a year of "$0", and folds the withdrawals behind "10 years of withdrawals". The
// figures are compute()'s, unchanged: the last block proves it. The withdrawals sit in "How this is worked out": the title
// "10 years of withdrawals" is not in the first-view check's vocabulary (qa/first-view-lib.mjs S4), so its status says what it holds.
import test from "node:test";
import assert from "node:assert/strict";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import * as P from "../qa/fixtures/setup-personas.mjs";
import { compute, answerOf, SMALL_NEED } from "../modules/retirement/buckets/compute.js";
import { answerWords, shareWords, zeroYearsWords, yearsWords, LEAD } from "../modules/retirement/buckets/view.js";

const T = "2026-11-26";
const KEY = "retirement/buckets";
const money = (n) => `$${(Math.round(n / 100) * 100).toLocaleString("en-US")}`;
const pct = (x) => `${Math.round(x * 100)}%`;
const patLee = () => P.finishSetup("patLee", P.patLee(T), T);
const sam = () => P.finishSetup("sam", P.sam(T), T);

let L = null, n = 0;
async function drawn(plan) {
  L = L ?? await import("../qa/first-view-lib.mjs");
  const app = await L.loadApp();
  const who = `h2_${++n}`;
  app.plans[who] = plan ? migrate(structuredClone(plan)) : migrate(emptyPlan());
  const d = await L.draw(KEY, who);
  assert.ok(!d.error, d.error);
  const lede = d.root.all().find((e) => e.tagName === "P" && e.className === "lede");
  return { ...d, text: textOf(d.root), lede: lede ? textOf(lede).trim() : "", parts: d.root.all().filter((e) => e.tagName === "DETAILS") };
}

test("one written sentence per case (R5), from the page's own figures", () => {
  const base = { ready: true, retireYear: 2030, savings: 600000, cashYears: 2, bondYears: 8, impliedStocks: 0.7, planStocks: 0.5, short: false, warnings: [] };
  const draws = (xs) => xs.map((draw, i) => ({ year: 2030 + i, age: 65 + i, draw }));
  const buckets = (c, b, s) => [{ key: "cash", from: 2030, to: 2031, amount: c }, { key: "bonds", from: 2032, to: 2039, amount: b }, { key: "stocks", from: 2040, to: null, amount: s }];
  const ten = (v) => Array.from({ length: 10 }, () => v);
  // every year needs nothing
  const nothing = { ...base, draws: draws(ten(0)), buckets: buckets(0, 0, 600000) };
  assert.equal(answerOf(nothing).kind, "nothing");
  assert.equal(answerWords(nothing, money), "What comes in each year (Social Security, pensions, any pay) covers all your spending from 2030 to 2039, so you need nothing in cash or bonds for now: your savings can stay invested.");
  // a little
  const small = { ...base, draws: draws([0, 0, 3000, 2700, 0, 0, 0, 0, 0, 0]), buckets: buckets(0, 5482, 594518) };
  assert.equal(answerOf(small).kind, "small");
  assert.equal(answerWords(small, money), "What comes in each year (Social Security, pensions, any pay) covers almost all your spending from 2030 to 2039, so you need almost nothing in cash or bonds: about $5,500 in all.");
  // real buckets
  const full = { ...base, draws: draws(ten(30000)), buckets: buckets(60000, 220000, 320000) };
  assert.equal(answerOf(full).kind, "buckets");
  assert.equal(answerWords(full, money), "Keep about $60,000 in cash for 2030 and 2031 and $220,000 in bonds for 2032 to 2039, so a fall in stocks never makes you sell low; the other $320,000 can stay in stocks.");
  const noCash = { ...full, buckets: buckets(0, 220000, 320000) };
  assert.equal(answerWords(noCash, money), "Keep about $220,000 in bonds for 2032 to 2039, so a fall in stocks never makes you sell low; the other $320,000 can stay in stocks.");
  // savings too small for the safe buckets
  const short = { ...base, savings: 50000, short: true, draws: draws(ten(30000)), buckets: buckets(60000, 220000, 0) };
  assert.equal(answerOf(short).kind, "short");
  assert.equal(answerWords(short, money), "By 2030 your plan has about $50,000 saved, less than the $280,000 the next 10 years of withdrawals need in cash and bonds: keep fewer years in each, or retire later.");
  assert.equal(answerWords({ ...short, savings: 20 }, money), "By 2030 your plan has almost nothing saved, and the next 10 years of withdrawals need about $280,000 in cash and bonds: save more, or retire later.");
  // no retirement years
  const none = { ...base, draws: [], buckets: buckets(0, 0, 600000) };
  assert.equal(answerOf(none).kind, "none");
  assert.equal(answerWords(none, money), "Your plan has no years of retirement, so there is nothing to put in cash or bonds yet. Set when you retire on Will the money last?");
  assert.equal(answerOf({ ready: false }).kind, "not-ready");
  // the small line is a plain threshold
  assert.equal(SMALL_NEED, 10000);
  assert.equal(answerOf({ ...small, buckets: buckets(0, SMALL_NEED, 500000) }).kind, "buckets");
  // the share line and the years line
  assert.equal(shareWords(full, pct), "Your plan assumes 50% of your savings in stocks in retirement; these buckets would leave 70% there. With the next years' withdrawals set aside, the rest can ride out a fall in stocks. Money in today's dollars.");
  assert.match(shareWords({ ...small, impliedStocks: 0.99 }, pct), /these buckets would leave 99% there\. What comes in covers most of the next years, so the buckets set little aside; your plan's own mix keeps more in bonds than they need\./);
  assert.equal(zeroYearsWords(answerOf(small)), "The other 8 years need nothing from savings: what comes in covers the spending.");
  assert.equal(zeroYearsWords(answerOf(nothing)), "None of these 10 years needs money from savings: what comes in covers the spending.");
  assert.equal(zeroYearsWords(answerOf(full)), null);
  assert.deepEqual([yearsWords(2030, 2030), yearsWords(2030, 2031), yearsWords(2030, 2039)], ["2030", "2030 and 2031", "2030 to 2039"]);
});

test("the family: how much in cash and in bonds is the first line; the ten withdrawals sit shut in How this is worked out", async () => {
  const d = compute(migrate(familyPlan(T)), { today: T });
  const r = await drawn(familyPlan(T));
  assert.match(r.lede, /^Keep about \$[\d,]+ in cash for \d{4} and \d{4} and \$[\d,]+ in bonds for \d{4} to \d{4}, so a fall in stocks never makes you sell low; the other \$[\d,]+ can stay in stocks\.$/);
  for (const b of d.buckets) assert.ok(r.text.includes(money(b.amount)), `${b.key} still shown`);
  const draws = r.parts.find((e) => e.dataset.part === "how");
  assert.ok(draws && !draws.hasAttribute("open"), "the withdrawals start shut");
  assert.equal(textOf(draws.querySelector(".fold-title")), "How this is worked out");
  assert.equal(textOf(draws.querySelector(".fold-status")), "10 years need money");
  // the part also holds three "Keeping them full" lines now (p7-buckets-title, ux-x7): the withdrawal rows are .bk-list's
  assert.equal(draws.querySelectorAll(".bk-list li").length, 10, "ten years, each with money");
  assert.ok(!r.text.includes("The withdrawals it covers"));
  assert.equal(r.calls.update, 0, "drawing writes nothing");
});

test("Pat and Lee: income covers the first years, so the page says so; no '$0' anywhere, two years listed and one line for the eight", async () => {
  const r = await drawn(patLee());
  assert.match(r.lede, /^What comes in each year \(Social Security, pensions, any pay\) covers almost all your spending from \d{4} to \d{4}, so you need almost nothing in cash or bonds: about \$[\d,]+ in all\.$/);
  assert.ok(!/\$0\b/.test(r.text), "no $0 on the page");
  assert.match(r.text, /none needed/, "a zero bucket said in words");
  const draws = r.parts.find((e) => e.dataset.part === "how");
  assert.equal(textOf(draws.querySelector(".fold-status")), "2 years need money");
  // the part also holds three "Keeping them full" lines now (p7-buckets-title, ux-x7): the withdrawal rows are .bk-list's
  assert.equal(draws.querySelectorAll(".bk-list li").length, 2);
  assert.match(textOf(draws), /The other 8 years need nothing from savings: what comes in covers the spending\./);
  assert.ok(!r.text.includes("When you retire (2030): $0"));
});

test("the retired couple: nothing needed in cash or bonds, in words; Sam (nothing saved yet) gets what to do first; the empty plan its checklist", async () => {
  const rc = await drawn(retiredCouplePlan());
  assert.match(rc.lede, /covers all your spending from \d{4} to \d{4}, so you need nothing in cash or bonds for now: your savings can stay invested\.$/);
  assert.ok(!/\$0\b/.test(rc.text), "no $0 on the page");
  assert.equal(textOf(rc.parts.find((e) => e.dataset.part === "how").querySelector(".fold-status")), "none needed");
  const s = await drawn(sam());
  assert.equal(s.lede, "You haven't told us about retirement savings, so we can't say how much to keep in cash and in bonds yet. Add what you own and we can answer.");
  assert.ok(!/\$0\b/.test(s.text) && !s.text.includes("When you retire"), "no buckets of $0");
  const e = await drawn(null);
  assert.equal(e.lede, LEAD);
  assert.match(e.text, /This page needs 3 things first/);
});

test("opening and shutting the parts writes nothing to the plan; the years part says the two figures", async () => {
  const r = await drawn(familyPlan(T));
  for (const p of r.parts) { p.setAttribute("open", ""); p.open = true; p.dispatch("toggle"); p.open = false; p.removeAttribute("open"); p.dispatch("toggle"); }
  assert.equal(r.calls.update, 0);
  const years = r.parts.find((e) => e.dataset.part === "years");
  assert.equal(textOf(years.querySelector(".fold-title")), "Set my own numbers");
  // p7-buckets-title (ux-x7): the status says the years put aside in all, in words; the split stays inside the part
  assert.equal(textOf(years.querySelector(".fold-status")), "10 years put aside");
});

test("no figure moved: compute() is what it was, answerOf only reads it", () => {
  for (const plan of [familyPlan(T), patLee(), retiredCouplePlan(), sam()]) {
    const p = migrate(structuredClone(plan));
    const d = compute(p, { today: T });
    const before = JSON.stringify(d);
    answerOf(d);
    answerWords(d, money);
    assert.equal(JSON.stringify(d), before);
    assert.deepEqual(Object.keys(d).sort(), ["bondRealRate", "bondYears", "buckets", "cashYears", "draws", "impliedStocks", "missing", "planStocks", "ready", "retireYear", "savings", "short", "warnings"]);
  }
});
