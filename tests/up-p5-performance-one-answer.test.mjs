// tests/up-p5-performance-one-answer.test.mjs -- Performance (usability batch up, p5; findings p6-perf-headline, p6-jargon,
// p6-empty-hops, p6-hero-walls): the answer and one sentence, at most four tiles, each account once, the stretches in a
// quiet row, plain return words in "How this is worked out", one sentence and one filled button before any figure, and the
// way on through the topic. Invented households only (qa/).
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { compute } from "../modules/investments/performance/compute.js";
import * as W from "../modules/investments/performance/words.js";
import { firstAct } from "../modules/investments/holdings/first.js";

const T = "2026-11-13";
const VIEW = new URL("../modules/investments/performance/view.js", import.meta.url).href;
const draw = async (plan, today = T) => { (await import(VIEW))._test.reset(); return renderPage(VIEW, migrate(structuredClone(plan)), today); };
const hero = (r) => r.root.all().find((e) => /\bhero\b/.test(e.className || ""));
const lede = (r) => textOf(r.root.all().find((e) => /\blede\b/.test(e.className || "")));
const filled = (r) => r.root.all().filter((e) => e.tagName === "A" && /(^| )btn( |$)/.test(e.className || "") && !/secondary/.test(e.className)).map((e) => [textOf(e), e.getAttribute("href")]);
const statLabels = (r) => r.root.all().filter((e) => /(^| )stat-label( |$)/.test(e.className || "")).map((e) => textOf(e));
const cardTitles = (r) => r.root.all().filter((e) => e.tagName === "H2").map((e) => textOf(e));
const partsOf = (r) => r.root.all().filter((e) => e.tagName === "DETAILS").map((e) => [e.dataset.part, textOf(e.querySelector(".fold-title")), e.hasAttribute("open")]);

function pointsPlan(accounts) {
  const p = migrate(emptyPlan());
  for (const [id, name, pts] of accounts) p.accounts.push({ id, name, type: "brokerage", balance: pts.at(-1)[1], history: pts.map(([date, balance]) => ({ date, balance })) });
  return p;
}

test("the words, one per case", () => {
  const o = { from: "2025-09-16", to: "2026-09-16", start: 120000, end: 151000, deposits: 11992, gain: 19008 };
  assert.equal(W.growthSentence(o, "USD"), "From 9/16/2025 to 9/16/2026: $120,000 grew to $151,000 with $11,992 added.");
  assert.equal(W.growthSentence({ ...o, deposits: 0.3, gain: 30999.7 }, "USD"), "From 9/16/2025 to 9/16/2026: $120,000 grew to $151,000, with nothing added.");
  assert.equal(W.growthSentence({ ...o, deposits: -5000, gain: 36000 }, "USD"), "From 9/16/2025 to 9/16/2026: $120,000 grew to $151,000 with $5,000 taken out.");
  assert.equal(W.growthSentence({ ...o, end: 110000, deposits: 0, gain: -10000 }, "USD"), "From 9/16/2025 to 9/16/2026: $120,000 fell to $110,000, with nothing added.");
  assert.equal(W.growthSentence({ ...o, end: 110000, deposits: 5000, gain: -15000 }, "USD"), "From 9/16/2025 to 9/16/2026: $120,000 fell to $110,000 with $5,000 added.");
  // the money added covered a loss: the lede says what the investments did, so it never says "grew" beside a falling title
  assert.equal(W.growthSentence({ ...o, end: 125000, deposits: 12000, gain: -7000 }, "USD"), "From 9/16/2025 to 9/16/2026: $120,000 grew to $125,000 with $12,000 added, so the investments themselves made −$7,000.");
  // money taken out hid a gain: the same, the other way
  assert.equal(W.growthSentence({ ...o, end: 110000, deposits: -15000, gain: 5000 }, "USD"), "From 9/16/2025 to 9/16/2026: $120,000 fell to $110,000 with $15,000 taken out, so the investments themselves made +$5,000.");
  assert.equal(W.flowWords(11992, "USD"), " with $11,992 added");
  // the first step, one per case; the address and label of holdings/first.js for no account
  assert.deepEqual(W.firstStep({ hasAccounts: false }), { text: "Add the account you invest in, then save its balance now and again later: this page shows how it grew.", label: "Add an investment account ›", href: "#/balance/net-worth?add=investment" });
  assert.deepEqual(W.firstStep({ hasAccounts: true }), { text: "This page needs at least two saved balances of an account. Save today's totals on Net worth now, and again next month.", label: "Save today's totals on Net worth ›", href: "#/balance/net-worth" });
  assert.deepEqual({ label: W.NO_ACCOUNT_ACT.label, href: W.NO_ACCOUNT_ACT.href }, firstAct(migrate(emptyPlan())));
  // the tiles
  assert.deepEqual(W.PLAN_TILE, { label: "Plan counts on", sub: "a year, for a mix of stocks and bonds" });
  const b = { years: 4, from: 2022, to: 2025, annual: 0.0712 };
  assert.equal(W.benchTile({ stocks: 0.7, bonds: 0.3, bills: 0, source: "plan" }, null), null);
  assert.deepEqual(W.benchTile({ stocks: 0.7, bonds: 0.3, bills: 0, source: "plan" }, b), { label: "A plain mix made", value: "+7.1%", sub: "a year over 2022-2025: 70% stocks and 30% bonds in index funds" });
  assert.deepEqual(W.benchTile({ stocks: 0.8, bonds: 0.2, bills: 0, source: "own" }, b), { label: "Your own mix made", value: "+7.1%", sub: "a year over 2022-2025: 80% stocks and 20% bonds" });
  // each account once
  const a = { start: 100000, end: 121000, deposits: 0, from: "2021-10-31", to: "2024-04-30", twrAnnual: 0.08, mwr: 0.081 };
  assert.equal(W.accountSub(a, "USD"), "$100,000 to $121,000, nothing added, 10/31/2021 to 4/30/2024");
  assert.equal(W.accountSub({ ...a, deposits: 6000, mwr: 0.1 }, "USD"), "$100,000 to $121,000, $6,000 added, 10/31/2021 to 4/30/2024; you earned +10.0%");
  assert.equal(W.accountSub({ ...a, deposits: -6000 }, "USD"), "$100,000 to $121,000, $6,000 taken out, 10/31/2021 to 4/30/2024");
  assert.equal(W.EACH_TITLE, "Each account");
  assert.equal(W.STRETCHES_INTRO, "Each stretch runs from one saved balance to the next.");
  assert.equal(W.stretchSub({ start: 120000, end: 132000, flow: 5947 }, "USD"), "$120,000 to $132,000 with +$5,947 added");
  assert.equal(W.stretchSub({ start: 120000, end: 132000, flow: 0 }, "USD"), "$120,000 to $132,000");
  // the short stretch, in plain words; compute's note is the one the page leaves out
  assert.equal(W.SHORT_STRETCH, "Less than half a year between saved balances: the yearly figures are worked out from a short time and jump around. They settle with time.");
  assert.ok(W.SHORT_NOTE.test("Less than half a year of points: the yearly figures are extrapolated and jumpy. They settle down with time."));
  // How this is worked out: plain first, the term after, with the labels the page shows
  const both = W.howWords("Investments earned", true), one = W.howWords("Brokerage earned", false);
  assert.match(both, /^"Investments earned" is what the funds themselves did, leaving out when you added money: the figure to set beside an index fund \(a fund that holds a whole market list, such as the S&P 500\)\. This is called the time-weighted return;/);
  assert.match(both, /"You earned" counts when your money went in: .*\(the money-weighted return, or internal rate of return\)\./);
  assert.match(both, /Modified Dietz/); assert.match(both, /makes both better\.$/);
  assert.match(one, /^"Brokerage earned" is what/);
  assert.doesNotMatch(one, /"You earned"/, "no label the page does not show");
  assert.match(one, /internal rate of return/); assert.match(one, /makes it better\.$/);
  for (const s of [both, one]) assert.match(s, /Deposits come from the account's own records when it has them, else from the Retirement contributions page\./);
  assert.deepEqual(W.WAY_ON.map((x) => [x.href, x.ask, x.says]), [
    ["#/investments/fees", "What do your funds cost each year?", "Fees"],
    ["#/investments/allocation", "Is your mix of stocks and bonds right?", "Allocation"],
    ["#/investments/backtest", "What would your mix have done in past markets?", "Backtest"]]);
});

test("the invented investor household: the answer and one sentence, three tiles, the stretches in a shut row, no account card", async () => {
  const r = await draw(investmentsPlan());
  assert.equal(textOf(r.root.querySelector("h1")), "Brokerage: +15.0% a year");
  assert.equal(lede(r), "Only Brokerage is measured: it holds 16% of your investments; your other 3 accounts need one more saved balance. From 9/16/2025 to 9/16/2026: $120,000 grew to $151,000 with $11,992 added.");
  assert.deepEqual(statLabels(r), ["Brokerage earned", "Plan counts on"], "'You earned' is a tenth of a point away; no figure to compare with yet");
  const text = r.text();
  assert.doesNotMatch(text, /Reading the two numbers|Plan assumes|Growth/);
  assert.ok(!cardTitles(r).includes("Brokerage"), "the account is said once");
  assert.ok(!cardTitles(r).includes("Each account"));
  assert.deepEqual(partsOf(r).map((x) => x.slice(0, 2)), [["drivers", W.DRIVERS_TITLE], ["stretches", "2 more stretches"], ["period", "Pick the period"], ["compare", "Compare with"], ["how", "How this is worked out"]]);
  assert.ok(partsOf(r).every((x) => !x[2]), "all shut on the first view");
  const st = r.root.all().find((e) => e.dataset?.part === "stretches");
  assert.match(textOf(st), /Each stretch runs from one saved balance to the next\. 9\/16\/2025 to 3\/16\/2026\s*\+4\.9%\s*\$120,000 to \$132,000 with \+\$5,947 added/);
  // the way on, at the foot
  assert.deepEqual(cardTitles(r).at(-1), "More on this");
  assert.match(text, /What do your funds cost each year\?.*Is your mix of stocks and bonds right\?.*What would your mix have done in past markets\?/);
  assert.equal(filled(r).length, 0, "the hero's button is outlined, as the design log has it");
});

test("opening the stretches row writes nothing to the plan", async () => {
  const p = migrate(investmentsPlan()), was = JSON.stringify(p);
  const r = await draw(p);
  const st = r.root.all().find((e) => e.dataset?.part === "stretches");
  st.setAttribute("open", ""); st.dispatch?.("toggle");
  assert.equal(JSON.stringify(p), was);
});

test("five years of one account with a figure to compare: the tile says it, the lede does not; one stretch is no row", async () => {
  const FIVE = [["2021-10-31", 100000], ["2022-04-30", 90000], ["2022-10-31", 95000], ["2023-04-30", 104000], ["2023-10-31", 110000], ["2024-04-30", 121000],
    ["2024-10-31", 130000], ["2025-04-30", 126000], ["2025-10-31", 140000], ["2026-04-30", 150000], ["2026-10-31", 160000]];
  const r = await draw(pointsPlan([["b", "Brokerage", FIVE]]));
  assert.equal(lede(r), "From 10/31/2021 to 10/31/2026: $100,000 grew to $160,000, with nothing added.");
  assert.deepEqual(statLabels(r), ["Investments earned", "Plan counts on", "A plain mix made"]);
  const d = compute(pointsPlan([["b", "Brokerage", FIVE]]), { today: T, parts: true });
  const tile = r.root.all().find((e) => /(^| )stat( |$)/.test(e.className || "") && textOf(e).includes("A plain mix made"));
  assert.equal(textOf(tile.querySelector(".stat-value")), W.pc(d.benchmark.annual));
  assert.equal(textOf(tile.querySelector(".stat-sub")), "a year over 2022-2025: 70% stocks and 30% bonds in index funds");
  assert.equal(partsOf(r).find((x) => x[0] === "stretches")[1], "10 more stretches");
  const one = await draw(pointsPlan([["b", "Brokerage", [["2025-10-31", 100000], ["2026-10-31", 110000]]]]));
  assert.ok(!partsOf(one).some((x) => x[0] === "stretches"), "one stretch is the span the hero says");
});

test("two measured accounts: one 'Each account' card, one record each; the stretches grouped by account", async () => {
  const r = await draw(pointsPlan([
    ["b", "Brokerage", [["2025-04-30", 100000], ["2025-10-31", 104000], ["2026-04-30", 110000]]],
    ["r", "Roth IRA", [["2025-04-30", 20000], ["2026-04-30", 22000]]]]));
  assert.equal(cardTitles(r).filter((t) => t === "Each account").length, 1);
  const card = r.root.all().find((e) => e.tagName === "H2" && textOf(e) === "Each account").parentNode;
  const recs = card.querySelectorAll("li").map((li) => textOf(li));
  assert.equal(recs.length, 2);
  assert.match(recs[0], /^Brokerage\s*\+10\.0% a year\s*\$100,000 to \$110,000, nothing added, 4\/30\/2025 to 4\/30\/2026$/);
  assert.match(recs[1], /^Roth IRA\s*\+10\.0% a year\s*\$20,000 to \$22,000, nothing added, 4\/30\/2025 to 4\/30\/2026$/);
  const st = r.root.all().find((e) => e.dataset?.part === "stretches");
  assert.equal(textOf(st.querySelector(".fold-title")), "2 more stretches");
  assert.deepEqual(st.querySelectorAll("h3").map((e) => textOf(e)), ["Brokerage"], "Roth IRA's one stretch is its whole span, said in its record");
});

test("money added covered a loss: the lede keeps what the investments themselves made", async () => {
  const p = pointsPlan([["b", "Brokerage", [["2025-04-30", 100000], ["2026-04-30", 105000]]]]);
  p.retirement.contributions = [{ id: "c", accountId: "b", amount: 12000, period: "annual" }];
  const d = compute(p, { today: T });
  assert.ok(d.overall.gain < 0 && d.overall.end > d.overall.start, JSON.stringify(d.overall));
  const r = await draw(p);
  assert.match(textOf(r.root.querySelector("h1")), /^−/);
  assert.match(lede(r), /^From 4\/30\/2025 to 4\/30\/2026: \$100,000 grew to \$105,000 with \$11,992 added, so the investments themselves made −\$6,992\.$/);   // the yearly $12,000 prorated by days
});

test("a short stretch: the plain notice, once, and not compute's own words", async () => {
  const r = await draw(pointsPlan([["b", "Brokerage", [["2026-06-30", 100000], ["2026-09-30", 103000]]]]));
  const notes = r.root.all().filter((e) => /(^| )notice( |$)/.test(e.className || "")).map((e) => textOf(e));
  assert.deepEqual(notes.filter((n) => /half a year/.test(n)), [W.SHORT_STRETCH]);
});

test("not ready: one sentence and one filled button, no list, no way on", async () => {
  for (const [name, plan] of [["family", familyPlan(T)], ["renter-debt", renterDebtPlan()], ["retired couple", retiredCouplePlan(T)]]) {
    const r = await draw(plan);
    assert.equal(compute(migrate(structuredClone(plan)), { today: T }).ready, false, name);
    assert.equal(textOf(r.root.querySelector("h1")), "How your investments have done", name);
    assert.equal(lede(r), W.ONE_POINT, name);
    assert.deepEqual(filled(r), [["Save today's totals on Net worth ›", "#/balance/net-worth"]], name);
    assert.equal(hero(r).querySelectorAll("ul").length, 0, `${name}: no bullet list`);
    assert.ok(!cardTitles(r).includes("More on this"), name);
  }
  const e = await draw(emptyPlan());
  assert.equal(lede(e), W.NO_ACCOUNT);
  assert.deepEqual(filled(e), [["Add an investment account ›", "#/balance/net-worth?add=investment"]]);
});
