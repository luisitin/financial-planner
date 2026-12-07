// tests/ut-t6-spending-month.test.mjs -- usability batch ut, track t6 (j7-month-mismatch, j7-spending-percent, the plain part
// of p2-redesign-spending-income-statement): Where the money goes says what to do first with nothing typed, says when the
// check-in's month has nothing in the bank files, offers the fuller month in one tap, names a row's share "of spending" and
// opens Budget on the same month.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { freelancerPlan } from "../qa/fixtures/round8-households.mjs";
import { withBankLines } from "../qa/fixtures/bank-lines.mjs";
import { emptyPlan } from "../core/schema/migrate.js";

const T = "2026-12-07";
const URL_ = new URL("../modules/cashflow/spending/view.js", import.meta.url).href;
const heroOf = (root) => root.all().find((e) => e.tagName === "SECTION" && e.className.includes("hero"));
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className || ""))) && !/secondary|chip|link|ghost|danger/.test(e.className || "") && e.getAttribute("type") !== "submit");
const route = (query) => ({ group: "cashflow", id: "spending", rest: [], query });
/** The walk's file: the family's bank lines from Aug 12 to Sep 2 only (j7). */
const walkPlan = () => { const p = withBankLines(familyPlan(T), 3); p.transactions = p.transactions.filter((t) => t.date >= "2026-08-12" && t.date <= "2026-09-02"); return p; };
const NOTHING = "Nothing dated in November is in your bank files yet, so this shows September.";
const ONLY = "Only 2 days of September are in your file; August has 20.";
const seeBtn = (root, name) => root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === name);

test("(a) nothing typed, no bank file: what to do first in one sentence, one filled button to Expenses", async () => {
  for (const plan of [emptyPlan(), freelancerPlan(T)]) {
    const r = await renderPage(URL_, plan, T);
    const hero = heroOf(r.root);
    assert.equal(textOf(hero.children.find((c) => c.tagName === "H1")), "Add what you spend to see where it goes.");
    assert.equal(textOf(hero.children.find((c) => c.tagName === "P")), "Type it on Expenses, or bring in a file from your bank to see each shop.");
    const f = filled(r.root);
    assert.deepEqual(f.map((e) => [textOf(e), e.getAttribute("href")]), [["Type what you spend", "#/cashflow/expenses"]]);
    assert.ok(textOf(hero).split(/\s+/).length <= 40, textOf(hero));
  }
});

for (const [name, query] of [["(b) month, from and review", { month: "2026-11", from: "review", review: "2026-11" }], ["(c) review only", { review: "2026-11" }]]) {
  test(`${name}: the check-in's month has nothing in the files: said; the fuller month one tap away, nothing saved`, async () => {
    const r = await renderPage(URL_, walkPlan(), T, { route: route(query) });
    assert.ok(textOf(heroOf(r.root)).startsWith("You spent $"), textOf(heroOf(r.root)));
    assert.match(textOf(heroOf(r.root)), /in September \(days 1 to 2 only\)/);
    assert.ok(r.text().includes(NOTHING), r.text());
    assert.ok(r.text().includes(ONLY), r.text());
    const b = seeBtn(r.root, "See August");
    assert.ok(b && /secondary/.test(b.className), "an outlined See August");
    b.click();
    assert.equal(r.saved.length, 0, "nothing in the plan changes");
    assert.match(textOf(heroOf(r.root)), /in August/);
    assert.ok(!r.text().includes(NOTHING), "the page now shows the month picked, not the address's");
    assert.ok(!r.text().includes("Only 2 days"));
  });
}

test("(d) a row reads \"% of spending\", never \"of the month\"", async () => {
  const r = await renderPage(URL_, walkPlan(), T, { route: route({ month: "2026-09" }) });
  assert.match(r.text(), /\d+% of spending/);
  assert.doesNotMatch(r.text(), /of the month/);
});

test("(e) More on this: each row names its page; Budget opens on the check-in's month", async () => {
  const rowsOf = (r) => r.root.all().filter((e) => e.tagName === "A" && e.className === "row-link").map((a) => [textOf(a).replace(/\s*›$/, ""), a.getAttribute("href")]);
  const a = await renderPage(URL_, walkPlan(), T, { route: route({ month: "2026-11", from: "review", review: "2026-11" }) });
  assert.deepEqual(rowsOf(a), [
    ["Am I inside my budget this month? Budget", "#/cashflow/budget?month=2026-11&from=review&review=2026-11"],
    ["Which bills come back every month? Bills and regular payments", "#/cashflow/recurring"],
  ]);
  const b = await renderPage(URL_, walkPlan(), T, { route: route({}) });
  assert.equal(rowsOf(b)[0][1], "#/cashflow/budget?month=2026-09", "no check-in: the month shown");
});

test("(f) a whole month in the file and a matching address: neither new line", async () => {
  const r = await renderPage(URL_, withBankLines(familyPlan(T), 3), T, { route: route({ month: "2026-10", review: "2026-10" }) });
  assert.match(textOf(heroOf(r.root)), /in October/);
  assert.ok(!/Nothing dated in/.test(r.text()));
  assert.ok(!/ in your file; /.test(r.text()));
  assert.ok(!r.root.all().some((e) => e.tagName === "BUTTON" && /^See /.test(textOf(e))));
});

test("fullerMonth: never for the month in progress, a whole month first, a short month only", async () => {
  const { fullerMonth } = await import("../modules/cashflow/spending/view.js");
  const months = [{ ym: "2026-09", full: false, firstDay: 1, lastDay: 2 }, { ym: "2026-08", full: false, firstDay: 12, lastDay: 31 }, { ym: "2026-07", full: true, firstDay: 1, lastDay: 31 }];
  const d = { month: "2026-09", cover: { full: false, to: "2026-09-02", days: 2 }, months };
  assert.deepEqual(fullerMonth(d, T), { ym: "2026-07", full: true, days: 31 });
  assert.deepEqual(fullerMonth({ ...d, months: months.slice(0, 2) }, T), { ym: "2026-08", full: false, days: 20 });
  assert.equal(fullerMonth({ ...d, cover: { ...d.cover, days: 7 } }, T), null, "a week or more is an answer");
  assert.equal(fullerMonth({ ...d, cover: { ...d.cover, to: T } }, T), null, "so far");
  assert.equal(fullerMonth({ ...d, month: "2026-12", cover: { full: false, to: "2026-12-03", days: 3 } }, T), null, "today's month");
  assert.equal(fullerMonth({ ...d, cover: { full: true, days: 30 } }, T), null);
});
