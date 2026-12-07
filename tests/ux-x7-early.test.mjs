// tests/ux-x7-early.test.mjs -- usability review 2026-11-26, batch ux track x7: Money before 59½.
// p7-early-empty: a 401(k) on file at $0 is said to be there and empty, never denied. p7-early-ways: when nothing comes out
// early the three ways sit in "How this is worked out", not in a card under "Nothing comes out before 59½". p7-early-end: every
// state with an answer ends on "More on this". The states that do not apply draw no filled button and say so (does-not-apply).
import test from "node:test";
import assert from "node:assert/strict";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import * as P from "../qa/fixtures/setup-personas.mjs";
import { compute, emptyPretax } from "../modules/retirement/early-access/compute.js";
import { emptyWords } from "../modules/retirement/early-access/view.js";

const KEY = "retirement/early-access";
let L = null, n = 0;
async function drawn(who, plan) {
  L = L ?? await import("../qa/first-view-lib.mjs");
  const app = await L.loadApp();
  if (plan !== undefined) { who = `x7e_${++n}`; app.plans[who] = plan ? migrate(structuredClone(plan)) : migrate(emptyPlan()); }
  const d = await L.draw(KEY, who);
  assert.ok(!d.error, d.error);
  const hero = d.root.all().find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className));
  const filled = hero.all().filter((e) => e.tagName === "A" && /(^| )btn( |$)/.test(e.className) && !/secondary/.test(e.className));
  const linksCard = d.root.all().find((e) => e.dataset?.links !== undefined);
  const rows = linksCard ? linksCard.all().filter((e) => e.tagName === "A").map((a) => [a.getAttribute("href"), textOf(a.querySelector(".t")).trim(), a.querySelector(".d") ? textOf(a.querySelector(".d")).trim() : null]) : [];
  return { ...d, L, text: textOf(d.root), hero, head: textOf(hero.all().find((e) => e.tagName === "H1")).trim(), lede: textOf(hero.all().find((e) => e.className === "lede")).trim(), filled, rows,
    parts: d.root.all().filter((e) => e.tagName === "DETAILS") };
}
const ROTH = ["#/retirement/roth-conversions", "What would moving money to a Roth do?", "Roth conversions"];
const TWO = [["#/retirement/projection", "Will the money last?", null], ["#/retirement/withdrawal-order", "Which account should pay first?", "Withdrawal order"]];

test("emptyPretax: the renter's Work 401(k) at $0; none for the family (money in them) or for Jordan (no such account)", () => {
  const r = emptyPretax(migrate(renterDebtPlan()));
  assert.deepEqual(r.map((a) => [a.id, a.name, a.type, a.ownerFirst]), [["k401", "Work 401(k)", "401k", true]]);
  assert.deepEqual(emptyPretax(migrate(familyPlan("2026-11-13"))), []);
  const j = migrate(P.finishSetup("jordan", P.jordan()));
  assert.deepEqual(emptyPretax(j), []);
  assert.deepEqual(emptyPretax({}), []);
  // compute() itself does not see it: the page's "none" is what it was
  assert.equal(compute(migrate(renterDebtPlan()), { today: "2026-11-13" }).kind, "none");
  // several, and one owned by someone else
  assert.deepEqual(emptyWords([{ name: "Work 401(k)", ownerFirst: true }, { name: "Old IRA", ownerFirst: false, ownerName: "Kim" }]),
    { head: "Nothing in your 401(k) or IRA yet", lede: "Work 401(k) and Old IRA are on file with nothing in them, so nothing would owe the extra 10% tax before 59½ yet." });
  assert.equal(emptyWords([{ name: "IRA", ownerFirst: false, ownerName: "Kim" }]).head, "Nothing in Kim's IRA yet");
  assert.equal(emptyWords([]), null);
});

test("the renter: the 401(k) is on file and empty, said so, one quiet way to Net worth, no filled button, More on this without Roth", async () => {
  const r = await drawn("renterDebt");
  assert.equal(r.head, "Nothing in your Work 401(k) yet");
  assert.equal(r.lede, "Work 401(k) is on file with nothing in it, so nothing would owe the extra 10% tax before 59½ yet.");
  assert.ok(!r.text.includes("No 401(k) or traditional IRA is on file"));
  assert.ok(r.text.includes("Update it on Net worth ›") && !r.text.includes("Add it on Net worth"));
  assert.equal(r.filled.length, 0);
  assert.equal(r.L.noFilledReason(r.root), "does-not-apply");
  assert.deepEqual(r.rows, TWO);
  assert.equal(r.calls.update, 0);
});

test("Jordan (no 401(k) or IRA at all): the 'none' words stay, they are true there", async () => {
  const r = await drawn(null, P.finishSetup("jordan", P.jordan()));
  assert.equal(r.head, "Nothing to take out early");
  assert.match(r.lede, /^No 401\(k\) or traditional IRA is on file/);
  assert.ok(r.text.includes("Add it on Net worth ›"));
  assert.equal(r.L.noFilledReason(r.root), "does-not-apply");
  assert.deepEqual(r.rows, TWO);
});

test("the family: nothing comes out early, so no filled button and no card of three ways; they open in How this is worked out", async () => {
  const r = await drawn("family");
  assert.equal(r.head, "Nothing comes out before 59½");
  assert.equal(r.filled.length, 0);
  assert.equal(r.L.noFilledReason(r.root), "does-not-apply");
  const cards = r.root.all().filter((e) => e.tagName === "SECTION" && !r.hero.all().includes(e)).map((e) => textOf(e.querySelector("h2") ?? e).trim());
  assert.ok(!cards.some((t) => /^Three ways/.test(t)), "no card of three ways in sight");
  assert.ok(!r.parts.some((p) => p.dataset.part === "equal"), "no 'Set my own numbers' with nothing that can pay");
  const how = r.parts.find((p) => p.dataset.part === "how");
  how.setAttribute("open", ""); how.open = true; how.dispatch("toggle");
  const t = textOf(how);
  assert.ok(t.includes("If you ever stop work before 59½, three ways avoid the extra 10%:"));
  for (const w of ["Leave your job in or after the year you turn 55", "Move some to a Roth account each year", "Equal yearly payments from one account"]) assert.ok(t.includes(w), w);
  assert.match(t, /not offered: by the plan .* until past 59½/);
  assert.ok(t.indexOf("three ways avoid") < t.indexOf("Money taken out of a 401(k)"), "the ways come first");
  assert.deepEqual(r.rows, [...TWO, ROTH]);
  assert.equal(r.calls.update, 0, "opening a part writes nothing");
});

test("the retired couple: past 59½, no filled button, ends on More on this", async () => {
  const r = await drawn("retiredCouple");
  assert.equal(r.head, "No extra tax: past 59½");
  assert.equal(r.filled.length, 0);
  assert.equal(r.L.noFilledReason(r.root), "does-not-apply");
  assert.deepEqual(r.rows, [...TWO, ROTH]);
});

test("the empty plan: the first card is short, and no More on this before the plan can run", async () => {
  const r = await drawn(null, null);
  assert.equal(r.head, "Money before 59½");
  assert.equal(r.lede, "Taking money out of a 401(k) or IRA before 59½ usually costs an extra 10% in tax; this page shows what that would cost you and how to avoid it.");
  const fc = r.L.firstCard(r.root);
  assert.equal(fc.heading, "Money before 59½");
  assert.ok(fc.words <= 40, `${fc.words} words under the headline`);
  assert.deepEqual(r.rows, []);
  assert.equal(r.L.noFilledReason(r.root), null);
});
