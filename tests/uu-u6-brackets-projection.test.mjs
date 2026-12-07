// tests/uu-u6-brackets-projection.test.mjs -- usability batch uu, track u6 (2026-11-26 review: p9-bracket-23,
// p9-bracket-longpage, p9-proj-dup, p9-cg-whatif-layout; kit j47, j67, j76, j97). Bracket explorer says why the next dollar
// is not the bracket rate beside the cents, has one filled step, the ladder before the what-if, the slices above yours one
// tap away, a money box with commas and "More on this". Tax, year by year: a headline that says a zero in words, one
// sentence with the start ages, no tile that repeats the headline, one filled step, and rows that name their pages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadApp, draw, firstCard, count, wayOn } from "../qa/first-view-lib.mjs";
import { openAll } from "../core/ui/more.js";
import { textOf } from "../qa/fixtures/fake-dom.mjs";
import * as B from "../modules/taxes/brackets/compute.js";
import * as P from "../modules/taxes/projection/compute.js";

await loadApp();
const usd = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
const WHO = ["family", "renterDebt", "retiredCouple"];
const squeeze = (s) => String(s).replace(/[\s​]+/g, " ").trim();
const hero = (root) => root.all().find((e) => /\bhero\b/.test(e.className ?? ""));
const filled = (root) => count(root).filled;
const tiles = (root) => root.all().filter((e) => /\bstat\b/.test(e.className ?? "") && !/stat-/.test(e.className ?? ""));

// ---------------------------------------------------------------- nextLine with its reason
const base = { hasIncome: true, ordinaryTaxable: 124733, year: 2026, roomInBracket: 86667, nextRate: 0.24, bracketRate: 0.22, marginal: 0.22, careMoves: false, careCoversTax: false, businessDeduction: 0, whose: null };

test("nextLine { why }: each case of the 3 more numbers tile, beside the cents", () => {
  const at = (o) => B.nextLine({ ...base, ...o }, usd, { why: true });
  assert.equal(at({ marginal: 0.2296, careMoves: true }), "$124,733 of taxable income in 2026. The next dollar costs about 23 cents in federal tax (22% plus a smaller child care credit); the 24% rate starts $86,667 further up.");
  assert.equal(at({ bracketRate: 0.1, nextRate: 0.12, marginal: 0.185 }), "$124,733 of taxable income in 2026. The next dollar costs about 19 cents in federal tax (10% plus the Social Security or gains it pulls into tax); the 12% rate starts $86,667 further up.");
  assert.match(at({ marginal: 0.12, careMoves: true }), /about 12 cents in federal tax \(less than 22%: the child care credit covers part\);/);
  assert.match(at({ bracketRate: 0.12, marginal: 0.096, businessDeduction: 10678 }), /about 10 cents in federal tax \(less than 12%: the business deduction grows too\);/);
  assert.match(at({ marginal: 0, careMoves: true, careCoversTax: true }), /costs no federal tax \(the child care credit covers it\);/);
  assert.match(at({ marginal: 0, careMoves: true }), /costs no federal tax \(the credits cover it\);/);
  // the same whole percent, or no case that says why: no reason
  assert.equal(at({ marginal: 0.2204 }), B.nextLine({ ...base, marginal: 0.2204 }, usd));
  assert.equal(at({ marginal: 0.15 }), B.nextLine({ ...base, marginal: 0.15 }, usd));
  assert.match(at({ roomInBracket: Infinity, marginal: 0.40 }), /You are in the top bracket: the next dollar costs about 40 cents in federal tax \(22% plus the Social Security or gains it pulls into tax\)\.$/);
});

test("nextLine without the option is today's sentence, byte for byte, and the page draws it with the reason", async () => {
  const d = { ...base, marginal: 0.2296, careMoves: true };
  assert.equal(B.nextLine(d, usd), "$124,733 of taxable income in 2026. The next dollar costs about 23 cents in federal tax; the 24% rate starts $86,667 further up.");
  assert.equal(B.whyWords({ ...base }), "");
  const { root } = await draw("taxes/brackets", "family");
  const lede = hero(root).all().find((e) => /\blede\b/.test(e.className ?? ""));
  assert.match(squeeze(textOf(lede)), /costs about \d+ cents in federal tax \(22% plus a smaller child care credit\); the 24% rate starts/);
});

// ---------------------------------------------------------------- Bracket explorer
test("Bracket explorer: one filled step, the ladder before the what-if, the slices one tap away, More on this, nothing written", async () => {
  for (const who of WHO) {
    const { root, calls } = await draw("taxes/brackets", who);
    assert.equal(filled(root), 1, `${who}: one filled button on the first view`);
    assert.ok(hero(root).all().some((e) => e.tagName === "A" && e.getAttribute("href") === "#/taxes/federal" && /See my tax for the year/.test(textOf(e))), who);
    const heads = root.all().filter((e) => e.tagName === "H2").map((e) => textOf(e));
    const ladder = heads.findIndex((t) => /^The \d{4} brackets$/.test(t)), whatIf = heads.indexOf("What more income would cost");
    assert.ok(ladder >= 0 && whatIf > ladder, `${who}: ${heads.join(" | ")}`);
    const t = textOf(root);
    assert.ok(t.includes("moving money into a Roth account") && !t.includes("a Roth conversion"), who);
    assert.deepEqual(wayOn(root, { key: "taxes/brackets" }), [], `${who}: each row of More on this names its page`);
    assert.ok(root.all().some((e) => e.getAttribute?.("href") === "#/taxes/withholding") && root.all().some((e) => e.getAttribute?.("href") === "#/taxes/capital-gains"));
    assert.equal(calls.update, 0, `${who}: drawing writes nothing`);
  }
  const { root, calls } = await draw("taxes/brackets", "empty");
  assert.equal(filled(root), 1, "the empty plan: Add your income");
  assert.ok(!root.all().some((e) => e.dataset?.links !== undefined), "no More on this on the empty plan");
  assert.equal(calls.update, 0);
});

test("Bracket explorer: the box shows $10,000 with its comma, a chip writes 25,000, and the slices part stays open", async () => {
  const { root, calls } = await draw("taxes/brackets", "family");
  const box = root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "extra");
  assert.equal(box.value, "10,000");
  assert.ok(textOf(box.parentNode).includes("$"), "the sign in front");
  const slices = root.all().find((e) => e.dataset?.part === "slices");
  assert.match(textOf(slices.querySelector(".fold-title")), /^\d more rates? above yours$/);
  assert.ok(!slices.hasAttribute("open"), "shut at first");
  assert.match(textOf(slices), /The next \$[\d,]+.*of tax on that slice/);
  slices.setAttribute("open", "");
  const chip = root.all().find((e) => e.tagName === "BUTTON" && (e.getAttribute("data-amount") ?? e.dataset?.amount) === "25000");
  chip.click();
  assert.equal(box.value, "25,000");
  assert.ok(root.all().includes(slices) && slices.hasAttribute("open"), "a chip tap never shuts it");
  assert.match(textOf(root), /on \$25,000 more/);
  assert.equal(calls.update, 0);
});

// ---------------------------------------------------------------- Tax, year by year
test("headWords: a zero is said in words", () => {
  assert.equal(P.headWords({ totals: { taxes: 0 } }, usd), "No federal tax over retirement");
  assert.equal(P.headWords({ totals: { taxes: 0.4 } }, usd), "No federal tax over retirement");
  assert.equal(P.headWords({ totals: { taxes: 174664.2 } }, usd), "About $174,664 of federal tax over retirement");
  assert.equal(P.headWords(null, usd), "No federal tax over retirement");
});

test("Tax, year by year: at most 40 words in the first card, one filled step, no tile repeats the headline, rows name their pages", async () => {
  for (const who of WHO) {
    const { root, calls } = await draw("taxes/projection", who);
    const fc = firstCard(root);
    assert.ok(fc.words <= 40, `${who}: ${fc.words} words: ${fc.text}`);
    const h1 = textOf(root.all().find((e) => e.tagName === "H1"));
    assert.equal(filled(root), 1, `${who}: one filled button`);
    const fig = (h1.match(/\$[\d,]+/) ?? [null])[0];
    if (fig) assert.ok(!tiles(root).some((e) => textOf(e).includes(fig)), `${who}: a tile repeats ${fig}`);
    assert.ok(!tiles(root).some((e) => /A year|Over the plan/.test(textOf(e))), who);
    assert.deepEqual(wayOn(root, { key: "taxes/projection" }), [], `${who}: each row names its page`);
    const rows = root.all().filter((e) => e.dataset?.links !== undefined).flatMap((s) => s.all().filter((e) => e.tagName === "A"));
    assert.equal(rows.length, 2, `${who}: two rows remain`);
    const step = hero(root).all().find((e) => e.tagName === "A" && /\bbtn\b/.test(e.className ?? ""));
    assert.ok(!rows.some((a) => a.getAttribute("href") === step.getAttribute("href")), `${who}: the filled step's page leaves More on this`);
    assert.equal(calls.update, 0, `${who}: nothing written`);
  }
});

test("Tax, year by year: the family's one sentence with the start ages; the moved clauses are in How this is worked out", async () => {
  const { root } = await draw("taxes/projection", "family");
  const h = hero(root);
  assert.match(textOf(h.all().find((e) => e.tagName === "H1")), /^About \$[\d,]+ of federal tax over retirement$/);
  const lede = squeeze(textOf(h.all().find((e) => /\blede\b/.test(e.className ?? ""))));
  assert.match(lede, /^\d+ years from \d{4} \(ages \d+ and \d+\), in today's dollars: about \$[\d,]+ a year; the most is \$[\d,]+ in \d{4}\.$/);
  assert.ok(!/filing|driven by|ends up taxed/.test(textOf(h)), "those moved");
  const step = h.all().find((e) => e.tagName === "A" && /\bbtn\b/.test(e.className ?? ""));
  assert.equal(step.getAttribute("href"), "#/retirement/roth-conversions");
  assert.equal(squeeze(textOf(step)), "See if a Roth move lowers it ›");
  openAll(root);
  const how = squeeze(textOf(root.all().find((e) => e.dataset?.part === "how")));
  assert.match(how, /These years are worked out filing married filing jointly; the biggest year, \d{4}, is driven by [a-z -]+\./);
  assert.match(how, /\d+% of Social Security ends up taxed\./);
  // the flat note keeps its outlined button
  assert.ok(root.all().some((e) => e.tagName === "A" && /\bsecondary\b/.test(e.className ?? "") && textOf(e) === "Open Withdrawal order"));
});

test("Tax, year by year: with no tax and nothing saved, the headline says so, the step opens Will the money last?, and not counted yet stays in sight", async () => {
  const { root } = await draw("taxes/projection", "renterDebt");
  const h = hero(root);
  const words = squeeze(textOf(h));
  const d = P.compute(root.ctx?.plan ?? (await loadApp()).plans.renterDebt, { today: "2026-11-13", real: true, gains: true });
  if (d.totals.taxes < 0.5) assert.match(words, /^No federal tax over retirement/);
  if (d.unknown) {
    const step = h.all().find((e) => e.tagName === "A" && /\bbtn\b/.test(e.className ?? ""));
    assert.equal(step.getAttribute("href"), "#/retirement/projection");
    assert.match(words, /These years count only your income\./);
  }
  assert.match(words, /not counted yet|no state income tax|adds about/);
});
