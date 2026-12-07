// tests/uy-y3-irregular.test.mjs -- usability batch uy, track y3 (2026-12-07): Irregular expenses, Cash-flow forecast and
// Bills and regular payments (p2-sinking-row-action-label, p2-forecast-lowest-day-trivial, p2-empty-intros-jargon,
// p2-next-names-drift, p2-recurring-generic-icons-no-dates). Plain row actions, a biggest day out in place of a lowest day
// that is today, "More on this" rows that name their pages, and each typed bill with its Expenses icon. Invented households
// only (qa/fixtures, through qa/first-view-lib.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadApp, draw, planOf, count, firstCard, wayOn, TODAY } from "../qa/first-view-lib.mjs";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { compute as forecastOf, biggestDayOut } from "../modules/cashflow/forecast/compute.js";
import { forecastWords, lowIsToday, howWords } from "../modules/cashflow/forecast/view.js";
import { compute as sinkingOf } from "../modules/cashflow/sinking-funds/compute.js";
import { ledeWords, asideLine } from "../modules/cashflow/sinking-funds/view.js";
import { CATEGORIES } from "../modules/cashflow/expenses/compute.js";

await loadApp();
const HOMES = ["family", "renterDebt", "retiredCouple"];
const PAGES = ["cashflow/sinking-funds", "cashflow/forecast", "cashflow/recurring"];
const money = (n) => `${n < 0 ? "-" : ""}$${Math.round(Math.abs(n)).toLocaleString("en-US")}`;
const view = (id) => new URL(`../modules/cashflow/${id}/view.js`, import.meta.url).href;
const rootOf = (r) => r.root ?? r;
const heroOf = (root) => root.all().find((e) => e.tagName === "SECTION" && e.className.includes("hero"));

test("biggestDayOut: the family's biggest day out is February 1, 2027, $4,983; ties keep the earliest; nothing out -> null", () => {
  const d = forecastOf(planOf("family"), { today: TODAY, days: 90 });
  assert.deepEqual(biggestDayOut(d), { date: "2027-02-01", out: 4983 });
  const day = (date, ...amounts) => ({ date, events: amounts.map((amount) => ({ amount })) });
  assert.deepEqual(biggestDayOut({ days: [day("2027-01-01", -100, -50, 900), day("2027-01-02", -150), day("2027-01-03", -149.99)] }), { date: "2027-01-01", out: 150 });
  assert.equal(biggestDayOut({ days: [day("2027-01-01", 900), day("2027-01-02")] }), null);
  assert.equal(biggestDayOut(null), null);
});

test("Forecast: a lowest day that is today says the biggest day out (family, retired couple); the renter's real low stays", () => {
  const f = forecastOf(planOf("family"), { today: TODAY, days: 90 });
  assert.ok(lowIsToday(f, TODAY));
  assert.deepEqual(forecastWords(f, { days: 90, today: TODAY, money, big: biggestDayOut(f) }),
    { head: "No shortfall in the next 90 days.", lede: "Your cash barely dips. The biggest day out is Monday, February 1, 2027: $4,983 goes out." });
  // without `big` the lede is the lowest day, as before
  assert.match(forecastWords(f, { days: 90, today: TODAY, money }).lede, /^Your lowest day is Friday, November 13, with \$15,700\.$/);
  const rc = forecastOf(planOf("retiredCouple"), { today: TODAY, days: 90 });
  assert.ok(lowIsToday(rc, TODAY));
  assert.match(forecastWords(rc, { days: 90, today: TODAY, money, big: biggestDayOut(rc) }).lede, /^Your cash barely dips\. The biggest day out is \w+day, /);
  const rd = forecastOf(planOf("renterDebt"), { today: TODAY, days: 90 });
  assert.ok(!lowIsToday(rd, TODAY));
  assert.equal(forecastWords(rd, { days: 90, today: TODAY, money, big: biggestDayOut(rd) }).lede, "Your lowest day is Monday, February 1, 2027, with $372.");
  // a low a week out but deep is not "barely dips"
  assert.ok(!lowIsToday({ start: 1000, lowest: { date: "2026-11-15", balance: 900 } }, TODAY));
  assert.ok(lowIsToday({ start: 1000, lowest: { date: "2026-11-20", balance: 950 } }, TODAY));
  assert.ok(!lowIsToday({ start: 1000, lowest: { date: "2026-11-21", balance: 990 } }, TODAY));
});

test("Forecast: the tile reads Biggest day out for the family, Lowest point for the renter; How starts with what was typed", async () => {
  const fam = rootOf(await draw("cashflow/forecast", "family"));
  const tiles = fam.all().filter((e) => /\bstat\b/.test(e.className)).map((e) => textOf(e));
  assert.ok(tiles.some((t) => /Biggest day out/.test(t) && /\$4,​?983/.test(t) && /Mon, Feb 1, 2027/.test(t)), tiles.join(" | "));
  assert.ok(!tiles.some((t) => /Lowest point/.test(t)));
  const rd = rootOf(await draw("cashflow/forecast", "renterDebt"));
  assert.ok(rd.all().filter((e) => /\bstat\b/.test(e.className)).some((e) => /Lowest point/.test(textOf(e))));
  assert.equal(howWords({ sources: { found: 0, planned: 14, fromDebts: 1 } }).split(". ")[0], "Built from 14 bills and pay items you typed and 1 debt payment");
  assert.match(howWords({ sources: { found: 4, planned: 1 } }), /^Built from 1 bill and pay item you typed and 4 regular payments found in your bank files\. /);
});

test("Irregular expenses: the lede names the one-time costs only when one is listed; the row action reads Track it", async () => {
  const fam = planOf("family");
  const d = sinkingOf(fam, { today: TODAY });
  assert.ok(!d.funds.some((f) => f.period === "once"));
  assert.match(ledeWords(d, money), /^That covers \d+ irregular costs?, \$[\d,]+ a year, without a scramble when they land\.$/);
  const once = structuredClone(fam);
  once.expenses = [...(once.expenses ?? []), { id: "uy-trip", name: "Summer trip", category: "other", amount: 3000, period: "once", startDate: "2027-06-01", inflates: true, essential: false }];
  assert.match(ledeWords(sinkingOf(once, { today: TODAY }), money), /, plus the one-time ones, without a scramble when they land\.$/);
  const r = rootOf(await draw("cashflow/sinking-funds", "family"));
  const text = textOf(r);
  assert.ok(text.includes("Track it ›") && !text.includes("Set aside ›") && !text.includes("tap to add one"));
  const track = r.all().find((e) => textOf(e) === "Track it ›");
  assert.match(track.getAttribute("aria-label"), /^Note what is set aside for .+ and when it is due$/);
  assert.equal(asideLine({ amount: 1200, aside: { state: "no-date", amount: 300 } }, TODAY, money).text, "$300 of $1,200 set aside · no date yet");
});

test("one filled button on Irregular expenses for every household; the empty heroes as pinned", async () => {
  for (const who of HOMES) {
    const root = rootOf(await draw("cashflow/sinking-funds", who));
    assert.equal(count(root).filled, 1, who);
  }
  const empty = rootOf(await draw("cashflow/sinking-funds", "empty"));
  assert.equal(textOf(heroOf(empty)), "Irregular expenses Costs that do not come every month, like yearly insurance, quarterly taxes, gifts or the summer trip, become a monthly amount to set aside. Yearly payments your bank shows come in here on their own.");
  const fe = rootOf(await draw("cashflow/forecast", "empty"));
  assert.equal(textOf(heroOf(fe)), "Cash-flow forecast Where your everyday cash is heading over the next three months, day by day. It needs a checking, savings or cash account with a balance, and bills on Expenses or a bank file. Add an account Import a bank file");
  const be = rootOf(await draw("cashflow/recurring", "empty"));
  const btns = heroOf(be).all().filter((e) => e.tagName === "A");
  assert.deepEqual(btns.map((a) => [textOf(a), a.className]), [["Type your bills", "btn"], ["Import a bank file", "btn secondary"]]);
});

test("'More on this' on the three pages: questions with the menu's names; each first card at most 40 words", async () => {
  const says = {};
  for (const key of PAGES) for (const who of HOMES) {
    const root = rootOf(await draw(key, who));
    assert.deepEqual(wayOn(root, { key }), [], `${key} ${who}`);
    const fc = firstCard(root);
    assert.ok(fc && fc.words <= 40, `${key} ${who}: ${fc?.words}`);
    const card = root.all().find((e) => e.dataset?.links !== undefined);
    if (who === "family") says[key] = card.all().filter((e) => e.tagName === "A").map((a) => textOf(a).replace(/\s*›$/, ""));
  }
  assert.deepEqual(says["cashflow/sinking-funds"], ["Which bills come back every month? Bills and regular payments", "What renews by itself? Subscriptions"]);
  assert.deepEqual(says["cashflow/forecast"], ["Which bills come next? Bills and regular payments", "How long would my cash last? Emergency fund"]);
  assert.equal(says["cashflow/recurring"].length, 3);
  assert.match(says["cashflow/recurring"][0], /^What renews by itself, and what does it cost a year\? (\$[\d,​]+ a year · )?Subscriptions$/);
  assert.deepEqual(says["cashflow/recurring"].slice(1), ["Will my checking account run low before payday? Cash-flow forecast", "What do I spend each month? Expenses"]);
});

test("Bills: a bill typed on Expenses shows its Expenses category's icon", async () => {
  const plan = planOf("family");
  const r = await renderPage(view("recurring"), plan, TODAY);
  const byName = new Map((plan.expenses ?? []).map((e) => [e.name, e]));
  const rows = r.root.all().filter((e) => e.tagName === "LI" && e.getAttribute("role") === "link" && byName.has(textOf(e.querySelector(".t"))));
  assert.ok(rows.length >= 3, `typed rows: ${rows.length}`);
  for (const li of rows) {
    const e = byName.get(textOf(li.querySelector(".t")));
    assert.equal(textOf(li.querySelector(".ic")), CATEGORIES[e.category]?.icon ?? "🧾", e.name);
  }
  assert.ok(new Set(rows.map((li) => textOf(li.querySelector(".ic")))).size > 1, "not one icon for every bill");
});
