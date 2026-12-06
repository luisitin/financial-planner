// un-n2 (p11-ledger-tiles, p11-cents-mixed, 2026-11-26): the Ledger's totals read as one sentence over the real span,
// moves between own accounts left out; the lines with no category are said once; rows keep their cents.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute as ledger, totalsWords, spanOf } from "../modules/transactions/ledger/compute.js";
import { samplePlan } from "../qa/fixtures/sample-plan.mjs";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";

const money = (x) => `$${Math.round(x).toLocaleString("en-US")}`;
const tx = (date, amount, category = "") => ({ id: `t${date}${amount}`, date, amount, payee: "Corner Market", accountId: "a1", category });
const planOf = (txs) => ({ accounts: [{ id: "a1", name: "Checking", type: "checking" }], transactions: txs, rules: [] });

test("spanOf: the first and last date of what matches; compute's own result keeps its keys", () => {
  const p = planOf([tx("2026-05-03", 100, "salary"), tx("2026-10-27", -40, "groceries"), tx("2026-07-01", -10, "groceries")]);
  const d = ledger(p);
  assert.deepEqual(spanOf(p), { from: "2026-05-03", to: "2026-10-27" });
  assert.deepEqual(spanOf(p, {}, d), { from: "2026-05-03", to: "2026-10-27" });
  assert.deepEqual(spanOf(p, { month: "2026-07" }), { from: "2026-07-01", to: "2026-07-01" });
  assert.deepEqual(spanOf(p, { category: "groceries" }), { from: "2026-07-01", to: "2026-10-27" });
  assert.deepEqual(spanOf(p, { month: "2026-01" }), { from: null, to: null });
  assert.equal("from" in d || "to" in d, false);
});

test("totalsWords: one sentence with the real span, in, out and kept; moves between own accounts left out", () => {
  const d = { matched: 132, from: "2026-05-03", to: "2026-10-27", in: 27426, out: 13948, cardsOut: 0 };
  assert.deepEqual(totalsWords(d, { money }), { text: "From May to Oct 2026 you took in $27,426, spent $13,948 and kept $13,478.", note: "Moves between your own accounts are left out." });
  // a month set: that month; across a year end both years; one month of lines
  assert.equal(totalsWords(d, { month: "2026-10", money }).text, "In Oct 2026 you took in $27,426, spent $13,948 and kept $13,478.");
  assert.match(totalsWords({ ...d, from: "2025-11-02" }, { money }).text, /^From Nov 2025 to Oct 2026 /);
  assert.match(totalsWords({ ...d, from: "2026-10-01" }, { money }).text, /^In Oct 2026 /);
  // more out than in; one side only (a category or "money out only" set); neither; nothing matches
  assert.equal(totalsWords({ ...d, in: 100, out: 250 }, { money }).text, "From May to Oct 2026 you took in $100, spent $250 and spent $150 more than came in.");
  assert.equal(totalsWords({ ...d, in: 0, out: 250 }, { money }).text, "From May to Oct 2026 you spent $250.");
  assert.equal(totalsWords({ ...d, in: 90, out: 0 }, { money }).text, "From May to Oct 2026 you took in $90.");
  assert.equal(totalsWords({ ...d, in: 0, out: 0 }, { money }).text, "From May to Oct 2026 nothing counts as money in or out.");
  assert.deepEqual(totalsWords({ ...d, matched: 0 }, { money }), { text: "No transactions match what is showing.", note: "" });
  // a card whose file is missing: said in the note, as the tile used to
  assert.equal(totalsWords({ ...d, cardsOut: 300, cardsOutNames: ["Visa card"] }, { money }).note, "Moves between your own accounts are left out. $300 of the spending went to the Visa card, whose file isn't in.");
  assert.match(totalsWords({ ...d, cardsOut: 300, cardsOutNames: ["A", "B"] }, { money }).note, /to cards whose files aren't in\.$/);
  // the default money is whole dollars
  assert.match(totalsWords({ ...d, in: 1234.56, out: 0.4 }).text, /took in \$1,235\.$/);
});

const ctxOf = (p, saved, extra = {}) => ({ ui, fmt: { ...fmt, today: () => "2026-11-14" }, plan: p, route: { rest: [], query: {} }, view: {}, live: {}, replace: () => {},
  ai: { status: async () => "off", health: async () => ({ st: "off" }) },
  store: { get: () => p, update: (fn) => { const d = structuredClone(p); fn(d); saved.push(d); } }, ...extra });
const cls = (e) => e.getAttribute("class") ?? "";
// a filled button: a <button> that is not outlined (secondary), plain or danger, or an <a class="btn"> that is not outlined
const filled = (root) => [...root.querySelectorAll("button").filter((b) => !/secondary|danger|link|chip/.test(cls(b))), ...root.querySelectorAll("a").filter((a) => /\bbtn\b/.test(cls(a)) && !/secondary/.test(cls(a)))];

test("Ledger on the page: the totals are one sentence with the real span, never 'all time'; no category is said once", async () => {
  const { render } = await import("../modules/transactions/ledger/view.js");
  const p = migrate(samplePlan()), root = new FakeElement("main");
  render(root, ctxOf(p, []));
  const text = textOf(root);
  assert.doesNotMatch(text, /all time/);
  const d = ledger(p);
  assert.ok(text.includes(totalsWords({ ...d, ...spanOf(p, {}, d) }, { money: (x) => fmt.money(x, p.meta.currency) }).text));
  assert.match(text, /Moves between your own accounts are left out\./);
  assert.equal((text.match(/uncategori[sz]ed/gi) ?? []).length, (text.match(/Uncategorized \(\d+\)/g) ?? []).length, "only the filter's own choice names it");
  if (d.uncategorisedAll) assert.equal((text.match(/have no category yet|has no category yet/g) ?? []).length, 1);
  // the rows are single transactions: cents
  assert.match(text, /[-+]\$\d[\d,]*\.\d\d/);
});
