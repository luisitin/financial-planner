// tests/vc-c1-search-phrases.test.mjs -- everyday phrases find the page that answers them (batch vc, track c1; the owner's
// usability review, j8-search-intent and j8-save-copy): new PLAIN phrases (rule 2026-11-26: a plain question goes in PLAIN,
// never in a manifest) and Best matches' fourth tier, a longer question holding a page's phrase of two or more words, used
// only while the three tiers before it found no page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bestMatches, PLAIN } from "../core/search.js";
import { GROUPS } from "../core/groups.js";
import registry from "../modules/registry.js";

const offered = [];
for (const r of registry) { const m = (await r.load()).default; if (m.status !== "planned" && !m.placeholder && !m.builderOnly) offered.push(m); }
const opts = { groupTitle: (m) => GROUPS.find((g) => g.id === m.group)?.title ?? "", groupAt: (m) => GROUPS.findIndex((g) => g.id === m.group) };
const keys = (q) => bestMatches(offered, q, opts).map((m) => `${m.group}/${m.id}`);

test("the new tier: a question holding a page's phrase of two or more words", () => {
  assert.deepEqual(keys("what if I lose my job").slice(0, 2), ["balance/liquidity", "scenarios/stress-tests"], "Emergency fund (a path page, its twin listed once), then Stress tests");
  assert.ok(!keys("what if I lose my job").includes("goals/emergency-fund"), "one title listed once (b2-G3)");
  assert.ok(!keys("what if I lose my job").includes("scenarios/compare"), "'what if' has one meaningful word");
  assert.equal(keys("can we afford a house")[0], "goals/house", "the phrase 'afford a house'");
});
test("the new tier only fills an empty list: a word the three tiers find keeps its list", () => {
  assert.deepEqual(keys("debt").slice(0, 2), ["debt/payoff", "balance/liabilities"]);
  const lose = keys("lose my job");   // a phrase as typed: tier 1, as before
  assert.ok(lose.includes("balance/liquidity") && lose.includes("scenarios/stress-tests"), lose.join(", "));
});
test("a copy of the plan: Settings and Export", () => {
  for (const q of ["save a copy", "keep a copy"]) assert.deepEqual(keys(q).slice(0, 2).sort(), ["reports/export", "system/settings"], q);
  assert.equal(keys("back up")[0], "system/settings");
  assert.equal(keys("back up my plan")[0], "system/settings");
  assert.equal(keys("download my plan")[0], "reports/export");
  assert.equal(keys("spreadsheet")[0], "reports/export");
});
test("college, help, and the screen's words", () => {
  for (const q of ["college savings", "saving for college", "tuition"]) assert.equal(keys(q)[0], "goals/education", q);
  for (const q of ["how do I use this", "how does this work", "instructions", "I'm lost"]) assert.equal(keys(q)[0], "system/help", q);
  for (const q of ["dark", "dark mode", "bigger text", "night", "brightness"]) assert.equal(keys(q)[0], "system/settings", q);
});
test("no new phrase says tax, debt, home or emergency (Help's digest of those words stands: tests/ud-d1-invariance.test.mjs)", () => {
  const added = { "system/settings": ["save a copy", "keep a copy", "back up", "back up my plan", "copy of my plan", "dark", "night", "brightness"], "reports/export": ["save a copy", "keep a copy", "download my plan", "spreadsheet"], "goals/education": ["college savings", "saving for college", "tuition"], "system/help": ["how do I use this", "how does this work", "how does this app work", "instructions", "I'm lost"] };
  for (const [k, list] of Object.entries(added)) for (const p of list) { assert.ok(PLAIN[k].includes(p), `${k}: ${p}`); assert.ok(!/\b(tax|debt|home|emergency)/i.test(p), p); }
});
