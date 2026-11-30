// tests/ue-e2-fix-bills.test.mjs -- usability batch ue, track e2, critics' round: Bills' headline and first view.
// e2-P5: a charge the bank shows that may already be inside a line typed on Expenses ('Maybe part of "Electric, water, gas"')
// is kept out of the headline until the person says, and said under the list. e2-P10: the sentence under the headline is
// short; what is not counted sits beside the list's total; with a bank file the next bill due is one line under the headline.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { withBankLines } from "../qa/fixtures/bank-lines.mjs";

const T = "2026-11-16";
const url = new URL("../modules/cashflow/recurring/view.js", import.meta.url).href;
const heroOf = (root) => root.all().find((e) => e.tagName === "SECTION" && e.className.includes("hero"));
// the family with a power bill the bank shows every month, beside "Electric, water, gas" typed on Expenses
const withPower = () => {
  const p = withBankLines(familyPlan(T), 3);
  const chk = p.accounts.find((a) => a.type === "checking");
  for (let m = 5; m <= 11; m++) p.transactions.push({ id: `pw-${m}`, date: `2026-${String(m).padStart(2, "0")}-10`, amount: -62, payee: "Tidewater Power", rawPayee: "TIDEWATER POWER CO", accountId: chk.id, category: "utilities", tags: [], note: "" });
  return p;
};

test("billsOf (e2-P5): a found charge that may be inside a typed line is out of the total, listed as maybe", async () => {
  const { billsOf } = await import("../modules/cashflow/recurring/compute.js");
  const d = { inPlan: [], detected: [{ key: "a", payee: "Tidewater Power", amount: -62, monthly: 62 }, { key: "b", payee: "Gym", amount: -39, monthly: 39 }] };
  const exp = { essentialMonthly: 1000, active: [{ id: "e", name: "Electric", essential: true, monthly: 1000, amount: 1000 }], fromDebts: [] };
  const all = billsOf(d, exp);
  assert.equal(all.total, 1101);
  const b = billsOf(d, exp, { maybe: (r) => r.payee === "Tidewater Power" });
  assert.equal(b.total, 1039);
  assert.deepEqual(b.maybe.map((r) => r.payee), ["Tidewater Power"]);
  assert.equal(b.maybeTotal, 62);
  assert.equal(b.found, 1);
  assert.ok(Math.abs(b.rows.reduce((s, r) => s + r.monthly, 0) - b.total) < 0.01, "the list still adds up to the headline");
});

test("Bills (e2-P5, e2-P10): the power bill that may be in 'Electric, water, gas' is not counted twice; short sentence; next due", async () => {
  const { maybeWords, nextWords } = await import("../modules/cashflow/recurring/view.js");
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  assert.equal(maybeWords({ maybe: [{}], maybeTotal: 62 }, money), "1 more charge your bank shows ($62 a month) may already be in these, so it is not counted: see \"Found in your bank files\".");
  assert.equal(nextWords({ payee: "Gym", amount: -39, next: "2026-11-19" }, { amount: (n) => money(Math.abs(n)), when: () => "in 3 days" }), "Next due: Gym, $39, in 3 days.");
  const plain = await renderPage(url, familyPlan(T), T);
  const r = await renderPage(url, withPower(), T);
  const h1 = (x) => textOf(heroOf(x.root).children.find((c) => c.tagName === "H1"));
  assert.equal(h1(r), h1(plain), "the same headline: Tidewater Power is not added on top of Electric, water, gas");
  const hero = textOf(heroOf(r.root));
  assert.ok(hero.split(/\s+/).length <= 30, `a short first view: ${hero}`);
  // (uf-f3 fix P5: "Next due" names only a bill this page counts; the power bill is "maybe part of" a typed line, so it is not named)
  assert.doesNotMatch(hero, /Next due: Tidewater/);
  assert.ok(!hero.includes("spending you can change"), "said under the list instead");
  const t = r.text();
  assert.match(t, /\d+ bills come to \$[\d,]+ a month\. Not counted: "Eating out" and \d+ more lines on Expenses, spending you can change\. \d+ more charges? your bank shows/);
  const list = t.slice(t.indexOf("Biggest first"), t.indexOf("bills come to"));
  assert.ok(!list.includes("Tidewater Power"), "not a row of the headline's list");
});
