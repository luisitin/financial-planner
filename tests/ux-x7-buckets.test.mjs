// tests/ux-x7-buckets.test.mjs -- usability review 2026-11-26, batch ux track x7 (p7-buckets-title): Three buckets' heading is
// the answer, the hero has one filled step (Which account pays first?), "Set my own numbers" says its years in words, "Keeping
// them full" sits in How this is worked out, and More on this is two questions with their pages' names.
import test from "node:test";
import assert from "node:assert/strict";
import { migrate } from "../core/schema/migrate.js";
import { textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { compute, answerOf } from "../modules/retirement/buckets/compute.js";
import { headWords, yearsSetWords, KEEP_FULL, TITLE } from "../modules/retirement/buckets/view.js";

const KEY = "retirement/buckets";
const T = "2026-11-13";
const money = (n) => `$${(Math.round(n / 100) * 100).toLocaleString("en-US")}`;
let L = null;
async function drawn(who) {
  L = L ?? await import("../qa/first-view-lib.mjs");
  const d = await L.draw(KEY, who);
  assert.ok(!d.error, d.error);
  const hero = d.root.all().find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className));
  const filledIn = (el) => el.all().filter((e) => e.tagName === "A" && /(^| )btn( |$)/.test(e.className) && !/secondary/.test(e.className));
  const linksCard = d.root.all().find((e) => e.dataset?.links !== undefined);
  return { ...d, hero, head: textOf(hero.querySelector("h1")).trim(), filled: filledIn(d.root).filter((a) => !a.closest?.("details")), heroFilled: filledIn(hero),
    rows: linksCard.all().filter((e) => e.tagName === "A").map((a) => [a.getAttribute("href"), textOf(a.querySelector(".t")).trim(), textOf(a.querySelector(".d")).trim()]),
    parts: d.root.all().filter((e) => e.tagName === "DETAILS"), text: textOf(d.root) };
}

test("the headline per kind, from answerOf and the page's money", () => {
  const fam = compute(migrate(familyPlan(T)), { today: T });
  const a = answerOf(fam);
  assert.equal(a.kind, "buckets");
  assert.equal(headWords(fam, money), `Keep about ${money(a.need)} in cash and bonds`);
  const rc = compute(migrate(retiredCouplePlan()), { today: T });
  assert.equal(answerOf(rc).kind, "nothing");
  assert.equal(headWords(rc, money), "You need nothing in cash or bonds for now");
  const short = { ...fam, short: true };
  assert.equal(answerOf(short).kind, "short");
  assert.equal(headWords(short, money), `Your savings fall short of ${answerOf(short).years} years of withdrawals`);
  const none = { ...fam, draws: [] };
  assert.equal(answerOf(none).kind, "none");
  assert.equal(headWords(none, money), "No retirement years to plan for yet");
  assert.equal(headWords({ ready: false }, money), TITLE);
});

test("the years status in words, within 20 characters at the boxes' maxima", () => {
  assert.equal(yearsSetWords({ cashYears: 2, bondYears: 8 }), "10 years put aside");
  assert.equal(yearsSetWords({ cashYears: 1, bondYears: 0 }), "1 year put aside");
  assert.ok(yearsSetWords({ cashYears: 5, bondYears: 20 }).length <= 20);
});

test("the family: the answer heads the page, one filled step, Keeping them full one tap away, two questions under More on this", async () => {
  const r = await drawn("family");
  assert.match(r.head, /^Keep about \$[\d,]+ in cash and bonds$/);
  assert.equal(r.head, "Keep about $381,900 in cash and bonds");
  assert.equal(r.heroFilled.length, 1);
  assert.equal(textOf(r.heroFilled[0]).trim(), "Which account pays first? ›");
  assert.equal(r.heroFilled[0].getAttribute("href"), "#/retirement/withdrawal-order");
  assert.equal(r.filled.length, 1, "one filled button in sight");
  assert.equal(textOf(r.parts.find((p) => p.dataset.part === "years").querySelector(".fold-status")), "10 years put aside");
  const cards = r.root.all().filter((e) => e.tagName === "SECTION").map((e) => textOf(e.querySelector("h2") ?? e).trim());
  assert.ok(!cards.includes("Keeping them full"), "no card of its own");
  const how = r.parts.find((p) => p.dataset.part === "how");
  how.setAttribute("open", ""); how.open = true; how.dispatch("toggle");
  const t = textOf(how);
  assert.ok(t.includes("Keeping them full:"));
  for (const k of KEEP_FULL) assert.ok(t.includes(k), k);
  assert.deepEqual(r.rows, [["#/retirement/sequence-risk", "What if bad years come first?", "Order of returns"], ["#/retirement/historical", "What if markets repeat history?", "If history repeated"]]);
  assert.ok(!r.rows.some((x) => x[0] === "#/retirement/withdrawal-order"), "Withdrawal order never twice");
  assert.equal(r.calls.update, 0, "opening a part writes nothing");
});

test("the retired couple: nothing needed, said in the headline, the same one step", async () => {
  const r = await drawn("retiredCouple");
  assert.equal(r.head, "You need nothing in cash or bonds for now");
  assert.equal(r.heroFilled.length, 1);
  assert.equal(textOf(r.heroFilled[0]).trim(), "Which account pays first? ›");
  assert.equal(r.rows.length, 2);
});
