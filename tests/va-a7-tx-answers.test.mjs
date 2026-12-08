// tests/va-a7-tx-answers.test.mjs -- usability batch va, track a7 (2026-11-26 review: p11-answer-lines, p11-rules-notice,
// j7-rule-invisible, p11-transfers-list, j60, j71): Rules, Categories and Transfers open on the answer, with one filled next
// step; one count of lines with no category (Categorize's, which leaves out lines left out of the totals); after a rule is added
// its green line sits at the top of "Your rules" and the new row says "new"; rows say how many lines they match and how many of
// those still wait. The invented households of qa/ only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, filingCounts } from "../modules/transactions/rules/compute.js";
import { compute as computeCategorize } from "../modules/transactions/categorize/compute.js";
import { emptyPlan } from "../core/schema/migrate.js";
import { HOUSEHOLDS, draw, firstCard, isFilled, unseen, loadApp } from "../qa/first-view-lib.mjs";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";

const TODAY = "2026-11-26";
const PAGES = { "transactions/rules": "Rules", "transactions/categories": "Categories", "transactions/transfers": "Transfers" };
const view = (id) => new URL(`../modules/transactions/${id}/view.js`, import.meta.url).href;
/** What a person sees before a tap: nothing inside a shut <details> but its summary, nothing hidden on a phone. */
const seen = (root) => root.all().filter((e) => {
  for (let p = e; p && p !== root; p = p.parentNode) {
    if (unseen(p)) return false;
    const up = p.parentNode;
    if (up && up.tagName === "DETAILS" && !up.hasAttribute("open") && p.tagName !== "SUMMARY") return false;
  }
  return true;
});
const filled = (root) => seen(root).filter(isFilled).map((e) => textOf(e));
const h1 = (root) => textOf(root.all().find((e) => e.tagName === "H1"));

let n = 0;
const line = (payee, amount, category = "", extra = {}) => ({ id: `t${++n}`, date: `2026-10-${String(1 + (n % 27)).padStart(2, "0")}`, amount, payee, rawPayee: payee.toUpperCase(), accountId: "chk", category, tags: [], note: "", ...extra });
const base = () => { const p = emptyPlan(); p.accounts = [{ id: "chk", name: "Test checking", type: "checking", balance: 0 }, { id: "sav", name: "Test savings", type: "savings", balance: 0 }]; return p; };
/** 12 lines at Green Cart Grocery (11 filed, 1 not), one at Blue Kettle Cafe with no category, one left out of the totals with none. */
function withLines() {
  const p = base();
  p.transactions = [
    ...Array.from({ length: 11 }, () => line("Green Cart Grocery", -40, "groceries")),
    line("Green Cart Grocery", -41),
    line("Blue Kettle Cafe", -6),
    line("Green Cart Grocery", -50, "", { exclude: true }),
  ];
  p.rules = [
    { id: "g", contains: "green cart", category: "groceries", payee: "Green Cart", direction: "any", hits: 0, createdAt: "2026-09-01" },
    { id: "p", contains: "pine street", category: "dining", direction: "any", hits: 0, createdAt: "2026-09-01" },
  ];
  return p;
}

test("(a) the four households: one filled button, a first card of at most 40 words, and a headline that is the answer", async () => {
  await loadApp();
  for (const key of Object.keys(PAGES)) for (const who of HOUSEHOLDS) {
    const { root, error } = await draw(key, who);
    assert.equal(error, null, `${key} ${who}`);
    assert.equal(filled(root).length, 1, `${key} ${who}: ${filled(root).join(" | ")}`);
    const fc = firstCard(root);
    assert.ok(fc && fc.words <= 40, `${key} ${who}: ${fc?.words} words`);
    assert.notEqual(h1(root), PAGES[key], `${key} ${who}: the headline is the answer, not the page's name`);
  }
});

test("(b) one count: filingCounts, the Categories headline and Categorize agree; Rules' compute is as it was", async () => {
  const p = withLines();
  const fc = filingCounts(p), cat = computeCategorize(p).uncategorised;
  assert.equal(fc.toFile, 2, "the grocery line and the cafe line; the line left out waits for no category");
  assert.equal(fc.toFile, cat);
  assert.deepEqual(fc.waiting, { g: 1 }, "the rule that files nothing waiting has no key");
  const r = await renderPage(view("categories"), p, TODAY);
  assert.equal(h1(r.root), `${cat} of your 14 transactions have no category yet`);
  assert.deepEqual(filled(r.root), ["File what is not sorted ›"]);
  // compute() as before: the same keys, every line with no category counted (the left-out one too)
  const d = compute(p);
  assert.deepEqual(Object.keys(d), ["rules", "count", "uncategorised", "wouldFix", "total"]);
  assert.deepEqual([d.count, d.uncategorised, d.wouldFix, d.total], [2, 3, 2, 14]);
  assert.ok(Object.values(fc.waiting).reduce((a, b) => a + b, 0) <= d.wouldFix);
  assert.deepEqual(d.rules.map((x) => Object.keys(x)), p.rules.map((x) => [...Object.keys(x), "categoryLabel", "matches"]));
  // the same on Categories with everything filed, and with no lines
  const all = withLines(); for (const t of all.transactions) t.category = t.category || "groceries";
  assert.equal(h1((await renderPage(view("categories"), all, TODAY)).root), "All 14 transactions have a category");
  const none = await renderPage(view("categories"), emptyPlan(), TODAY);
  assert.match(h1(none.root), /^\d+ categories, ready for your first bank file$/);
  assert.deepEqual(filled(none.root), ["Import a bank file"]);
});

test("(c) after Add rule the green line is the first thing in Your rules and the new row says new", async () => {
  const r = await renderPage(view("rules"), base(), TODAY);
  assert.equal(h1(r.root), "No rules yet");
  assert.deepEqual(filled(r.root), ["Add rule"], "with no rules the form's Add is the one filled button (R20)");
  const f = r.root.querySelector("form"); f.reset = () => {};
  f.querySelector('[name="contains"]').value = "corner market";
  f.querySelector('[name="category"]').value = "groceries";
  f.dispatch("submit");
  assert.equal(r.saved.length, 1);
  assert.equal(r.saved[0].rules[0].createdAt, TODAY);
  const after = await renderPage(view("rules"), r.saved[0], TODAY);
  const card = after.root.all().find((e) => e.tagName === "SECTION" && textOf(e.childNodes[0]) === "Your rules");
  const first = card.childNodes[1];
  assert.ok(first.all().some((e) => String(e.className ?? "").includes("notice")) || String(first.className ?? "").includes("notice"), "the green line comes first");
  assert.match(textOf(first), /^Rule added\./);
  const row = card.all().find((e) => e.tagName === "LI");
  assert.ok(row.all().some((e) => e.tagName === "SPAN" && String(e.className) === "pill" && textOf(e) === "new"));
  // a rule made another day has no pill
  const old = await renderPage(view("rules"), r.saved[0], "2026-11-27");
  assert.equal(old.root.all().some((e) => String(e.className) === "pill" && textOf(e) === "new"), false);
});

test("(d) a row says how many lines it matches and how many still wait; the headline says what the button files", async () => {
  const p = withLines();
  p.transactions = p.transactions.filter((t) => !t.exclude);   // nothing left out: the hero and the rows count alike
  const r = await renderPage(view("rules"), p, TODAY);
  assert.equal(h1(r.root), "1 transaction can be filed by your rules now");
  assert.deepEqual(filled(r.root), ["File it now"]);
  const rows = r.root.all().filter((e) => e.tagName === "LI").map((e) => textOf(e));
  assert.match(rows[0], /^1 Green Cart → Groceries when the bank writes "green cart" · 12 transactions match; 1 still without a category Edit ›$/);
  assert.match(rows[1], /^2 "pine street" → Eating out 0 transactions match Edit ›$/);
  // with a rule that fits nothing waiting: the next step is Categorize
  const q = withLines(); q.transactions = q.transactions.filter((t) => t.payee !== "Green Cart Grocery" || t.category);
  const s = await renderPage(view("rules"), q, TODAY);
  assert.equal(h1(s.root), "1 transaction has no category yet, and no rule fits them");
  assert.deepEqual(filled(s.root), ["File what is not sorted ›"]);
});

test("(e) Transfers: three pairs, one filled button (Link all 3); one pair, its Link; none, where to go next", async () => {
  const p = base();
  p.transactions = [1, 2, 3].flatMap((k) => [
    line(`Transfer to savings ${k}`, -100 * k, "", { date: `2026-10-0${k}` }),
    line(`Transfer from checking ${k}`, 100 * k, "", { accountId: "sav", date: `2026-10-0${k}` })]);
  const r = await renderPage(view("transfers"), p, TODAY);
  assert.equal(h1(r.root), "3 likely transfers to link");
  assert.deepEqual(filled(r.root), ["Link all 3"]);
  assert.equal(r.root.all().filter((e) => e.tagName === "BUTTON" && textOf(e) === "Link").length, 3);
  const one = base(); one.transactions = p.transactions.slice(0, 2);
  const o = await renderPage(view("transfers"), one, TODAY);
  assert.equal(h1(o.root), "1 likely transfer to link");
  assert.deepEqual(filled(o.root), ["Link"]);
  const linked = base(); linked.transactions = p.transactions.map((t, i) => ({ ...t, transferId: `x${Math.floor(i / 2)}`, category: "transfer" }));
  const l = await renderPage(view("transfers"), linked, TODAY);
  assert.equal(h1(l.root), "3 transfers linked, none waiting");
  assert.deepEqual(filled(l.root), ["See where the money went"]);
  assert.equal(l.root.all().filter((e) => e.tagName === "BUTTON" && textOf(e) === "Unlink").length, 3, "Linked transfers as before");
  const none = await renderPage(view("transfers"), withLines(), TODAY);
  assert.equal(h1(none.root), "No transfers found");
  assert.deepEqual(filled(none.root), ["See where the money went"]);
  const empty = await renderPage(view("transfers"), emptyPlan(), TODAY);
  assert.equal(h1(empty.root), "Nothing to link yet");
  assert.deepEqual(filled(empty.root), ["Import a bank file"]);
});
