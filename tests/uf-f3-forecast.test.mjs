// tests/uf-f3-forecast.test.mjs -- usability batch uf, track f3, item 1 (2026-11-30): Forecast counts a regular payment once,
// by the pairing Bills uses. The invented family with the batch ue re-check's bank file typed "Streaming" ($48 a month) on
// Expenses, and the bank shows Streamwell ($15.99 on the 7th) and Ironworks Gym ($39 on the 12th): Bills leaves both out
// ('Maybe part of "Streaming" on Expenses'), and Forecast counted all three. Now Forecast leaves the two out as well, from the
// same function (recurring/compute.js mayHoldOf and billsOf), and says so under "How this is worked out". Track f4 (critic P4)
// moves the power bill on purpose: Tidewater Power no longer stands for "Electric, water, gas" by Forecast's own word test
// ("water" inside "tidewater"); as on Bills, the $260 line is counted and Tidewater Power is left out beside it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyBank, T } from "./uf-f3-plans.mjs";
import { compute } from "../modules/cashflow/forecast/compute.js";
import * as R from "../modules/cashflow/recurring/compute.js";
import { compute as expensesOf } from "../modules/cashflow/expenses/compute.js";
import { howWords } from "../modules/cashflow/forecast/view.js";

const events = (f) => f.days.flatMap((d) => d.events.map((e) => ({ date: d.date, ...e })));
const cents = (n) => Math.round(n * 100) / 100;

test("the family with its bank file: the days and totals that move, and by how much", () => {
  const now = compute(familyBank(), { today: T }), was = compute(familyBank(), { today: T, pairing: false });
  const gone = events(was).filter((e) => !events(now).some((x) => x.date === e.date && x.name === e.name && x.amount === e.amount));
  // (track f4 moves this on purpose: Tidewater Power leaves too, and the typed $260 comes back on the 1st)
  assert.deepEqual(gone.map((e) => `${e.date} ${e.name} ${e.amount}`), [
    "2026-12-07 Streamwell -15.99", "2026-12-12 Ironworks Gym -39", "2026-12-18 Tidewater Power -62",
    "2027-01-07 Streamwell -15.99", "2027-01-12 Ironworks Gym -39", "2027-01-18 Tidewater Power -62",
    "2027-02-07 Streamwell -15.99", "2027-02-12 Ironworks Gym -39", "2027-02-18 Tidewater Power -62",
  ]);
  const came = events(now).filter((e) => !events(was).some((x) => x.date === e.date && x.name === e.name && x.amount === e.amount));
  assert.deepEqual(came.map((e) => `${e.date} ${e.name} ${e.amount}`), ["2026-12-01 Electric, water, gas -260", "2027-01-01 Electric, water, gas -260", "2027-02-01 Electric, water, gas -260"]);
  assert.equal(events(now).length, events(was).length - 6, "nothing else leaves or comes in");
  // Streaming and "Electric, water, gas" are on the 1st of each month, as Bills counts them
  for (const day of ["2026-12-01", "2027-01-01", "2027-02-01"]) assert.ok(events(now).some((e) => e.date === day && e.name === "Streaming" && e.amount === -48), day);
  for (const day of ["2026-12-01", "2027-01-01", "2027-02-01"]) assert.ok(events(now).some((e) => e.date === day && e.name === "Electric, water, gas" && e.amount === -260), day);
  assert.ok(!events(now).some((e) => e.name === "Tidewater Power"), "the bank's power bill is left out beside the typed line");
  // the figures: spending over the 90 days $16,299.97 (the old count) -> $16,729.00; the end $32,458.47 -> $32,029.44; the
  // lowest day Saturday, December 12 at $11,242.01 -> Sunday, December 6 at $11,037.00 (track f3 alone said $16,135.00 and
  // $11,297.00 on December 6: it still counted Tidewater Power $62 for the $260 line)
  assert.equal(cents(was.spending), 16299.97); assert.equal(cents(now.spending), 16729);
  assert.equal(cents(was.end), 32458.47); assert.equal(cents(now.end), 32029.44);
  assert.deepEqual(was.lowest, { date: "2026-12-12", balance: 11242.01 });
  assert.deepEqual(now.lowest, { date: "2026-12-06", balance: 11037 });
  assert.equal(now.income, was.income, "what comes in is the same");
  assert.equal(now.sources.paired, 3);
  assert.equal(was.sources.paired, undefined);
});

test("Bills and Forecast count the same bank charges: the ones Bills leaves out are the ones Forecast leaves out", () => {
  const plan = familyBank();
  const d = R.compute(plan, { today: T }), mayHold = R.mayHoldOf(plan, d);
  const b = R.billsOf(d, expensesOf(plan, { today: T }), { maybe: (r) => mayHold(r).length > 0 });
  assert.deepEqual(b.maybe.map((r) => r.payee).sort(), ["Ironworks Gym", "Streamwell", "Tidewater Power"]);
  assert.deepEqual(mayHold(b.maybe.find((r) => r.payee === "Streamwell")).map((x) => x.name), ["Streaming"]);
  const f = compute(plan, { today: T });
  const found = new Set(events(f).filter((e) => e.source === "found" && e.amount < 0).map((e) => e.name));
  // each charge Bills leaves out is out of the forecast (track f4: Tidewater Power too; it no longer stands for the $260 line)
  for (const r of b.maybe) assert.equal(found.has(r.payee), false, r.payee);
  assert.deepEqual(f.leftOut.map((x) => x.name).sort(), b.maybe.map((r) => r.payee).sort());
});

test("the shared test: kindRowsOf is what Bills said before (its view's own test, moved to compute.js)", () => {
  const plan = familyBank();
  const d = R.compute(plan, { today: T });
  const rows = R.kindRowsOf(plan, d);
  assert.deepEqual(rows("subscriptions").map((x) => x.name), ["Streaming"]);
  assert.deepEqual(rows("utilities").map((x) => x.name), ["Electric, water, gas"]);
  assert.deepEqual(rows("pets"), []);
});

test("the page: Streamwell and Ironworks Gym are not in the day list, and How this is worked out says why", async () => {
  const r = await renderPage(new URL("../modules/cashflow/forecast/view.js", import.meta.url).href, familyBank(), T);
  const text = textOf(r.root);
  // (uf-f3 fix P5: not in the day list, and named in one quiet line under it, with the line said to hold them)
  const [days, after] = text.split("Left out:");
  assert.doesNotMatch(days, /Streamwell|Ironworks Gym|Tidewater Power/);
  assert.match(days, /Streaming/);
  // (track f4: Tidewater Power is named too, beside "Electric, water, gas"; three charges, as Bills says "3 more charges")
  assert.match(`Left out:${after}`, /^Left out: Streamwell \$15\.99 and Ironworks Gym \$39 a month, which may already be in "Streaming"; Tidewater Power \$62 a month, which may already be in "Electric, water, gas"\. Settle them on Bills › More on this /);   // (usability batch uy, track y3: "More on this" follows, on purpose)
  assert.match(text, /3 charges your bank shows may already be in lines on Expenses, so they are counted once, in those lines, as on Bills\./);
  assert.match(text, /lowest day is Sunday, December 6, with \$11,037/);
});

test("left-out words: grouped by the line said to hold them; one name per charge compute left out", async () => {
  const { leftOutWords } = await import("../modules/cashflow/forecast/view.js");
  const m = (n) => `$${n}`;
  assert.equal(leftOutWords({ leftOut: [{ name: "A", monthly: 5, in: "X" }, { name: "B", monthly: 6, in: "Y" }, { name: "C", monthly: 7, in: "X" }] }, m), 'Left out: A $5 and C $7 a month, which may already be in "X"; B $6 a month, which may already be in "Y".');
  assert.equal(leftOutWords({}, m), "");
  const d = compute(familyBank(), { today: T });
  // (track f4: Tidewater Power is left out beside "Electric, water, gas" too)
  assert.deepEqual(d.leftOut.map((x) => [x.name, x.monthly, x.in]), [["Streamwell", 15.99, "Streaming"], ["Ironworks Gym", 39, "Streaming"], ["Tidewater Power", 62, "Electric, water, gas"]]);
  assert.equal(d.leftOut.length, d.sources.paired);
});

test("Bills names as next due only a bill it counts (uf-f3 fix P5)", async () => {
  const r = await renderPage(new URL("../modules/cashflow/recurring/view.js", import.meta.url).href, familyBank(), T);
  const hero = textOf(r.root.all().find((e) => /\bhero\b/.test(e.className || "")));
  assert.doesNotMatch(hero, /Next due: (Streamwell|Ironworks Gym|Tidewater Power)/);
});

test("how words: one and several paired charges, and none", () => {
  // (usability batch uy, track y3: How starts with what was typed, on purpose)
  assert.match(howWords({ sources: { found: 4, planned: 12, paired: 1 } }), /^Built from 12 bills and pay items you typed and 4 regular payments found in your bank files\. One charge your bank shows may already be in a line on Expenses, so it is counted once, in that line, as on Bills\. Typed items/);
  assert.doesNotMatch(howWords({ sources: { found: 4, planned: 12 } }), /may already be/);
});

test("Bills draws what it drew before: the same maybe lines for the family", async () => {
  const r = await renderPage(new URL("../modules/cashflow/recurring/view.js", import.meta.url).href, familyBank(), T);
  const text = textOf(r.root);
  assert.match(text, /3 more charges your bank shows \(\$117 a month\) may already be in these, so they are not counted/);
});
