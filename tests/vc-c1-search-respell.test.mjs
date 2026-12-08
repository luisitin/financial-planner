// tests/vc-c1-search-respell.test.mjs -- one slip forgiven (batch vc, track c1; the owner's usability review, j8-typo-search
// and j8-help-findable): on a phone keyboard one wrong letter ("retirment") found nothing. core/search.js respell() swaps a
// mistyped word for the nearest word the pages use, only while no page matches; the menu (core/app.js buildNav) and Help
// say so in one sentence; "Page not found" offers the page a near-miss address meant (core/address.js nearPage).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { editDistance, respell, respellLine, spellWords, STOPWORDS } from "../core/search.js";
import { nearPage } from "../core/address.js";
import { GROUPS } from "../core/groups.js";
import registry from "../modules/registry.js";

const read = (p) => fs.readFileSync(fileURLToPath(new URL(p, import.meta.url)), "utf8");
const APP = read("../core/app.js");
// the pages as buildNav offers them in the household's view: built, not a builder's page (as tests/ub-b2-shell.test.mjs)
const offered = [], modules = new Map();
for (const r of registry) { const m = (await r.load()).default; modules.set(`${m.group}/${m.id}`, m); if (m.status !== "planned" && !m.placeholder && !m.builderOnly) offered.push(m); }
const groupTitle = (m) => GROUPS.find((g) => g.id === m.group)?.title ?? "";
const fix = (q, ignore = []) => respell(offered, q, { groupTitle, ignore });

test("editDistance: a swap, an insert, a delete and a change each cost one", () => {
  assert.equal(editDistance("budget", "budget"), 0);
  assert.equal(editDistance("budgte", "budget"), 1, "two neighbouring letters swapped");
  assert.equal(editDistance("socal", "social"), 1, "a letter left out");
  assert.equal(editDistance("mortgagge", "mortgage"), 1, "a letter too many");
  assert.equal(editDistance("insurence", "insurance"), 1, "a letter changed");
  assert.equal(editDistance("retirment", "retirement"), 1);
  assert.equal(editDistance("kitten", "sitting"), 3);
  assert.equal(editDistance("", "abc"), 3);
});
test("editDistance: stops early at max + 1 (lengths too far apart, or every cell of a row over it)", () => {
  assert.equal(editDistance("tax", "retirement", 2), 3, "lengths differ by more than max");
  assert.equal(editDistance("abcdef", "uvwxyz", 1), 2, "every cell of a row is over max");
  assert.equal(editDistance("abcdef", "uvwxyz"), 6, "without a limit, the full distance");
});
test("spellWords: words of four letters or more from titles, aliases, PLAIN and topics, counted by page; never a STOPWORD or a purpose", () => {
  const w = spellWords(offered, groupTitle);
  assert.ok(w.get("retirement") >= 2 && w.has("mortgage") && w.has("budget") && w.has("social"));
  assert.ok(![...w.keys()].some((x) => x.length < 4 || STOPWORDS.has(x)));
  const one = spellWords([{ group: "zz", id: "yy", title: "Quiet page", purpose: "Wonderfully unusual sentence" }], () => "Topic name");
  assert.deepEqual([...one.keys()].sort(), ["name", "quiet", "topic"]);
});
test("respell: one slip on a phone keyboard finds the page meant", () => {
  const cases = { retirment: "retirement", mortage: "mortgage", insurence: "insurance", budgte: "budget", "socal security": "social security" };
  for (const [typed, meant] of Object.entries(cases)) {
    const f = fix(typed);
    assert.ok(f, typed);
    assert.equal(f.typed, typed);
    assert.equal(f.query, meant, typed);
    assert.ok(offered.some((m) => respell([m], f.query, { groupTitle }) === null), "the corrected words match a page");
  }
  assert.deepEqual(fix("socal security").fixed, [["socal", "social"]]);
});
test("respell: nothing to fix gives null (a match already, too short, too far, or a first name)", () => {
  for (const q of ["zzqx", "roth", "retirement", "rental", "taxs", "zzz", "", "   "]) assert.equal(fix(q), null, q);
  assert.equal(fix("Retirmen", ["Retirmen"]), null, "a first name passed in ignore is never touched");
  assert.equal(fix("retirment for Cy", ["Cy"]).query, "retirement for cy", "the name stays as typed, and is left out of the match");
});
test("respellLine: the one sentence the menu, Help and All pages show", () => {
  assert.equal(respellLine({ typed: "retirment", query: "retirement" }), "No page matches “retirment”. Showing pages for “retirement”.");
});

const o = { modules, offered: (m) => !m.builderOnly, ready: (m) => m.status !== "planned" && !m.placeholder };
const near = (k) => { const [group, id] = k.split("/"); return nearPage({ group, id }, o); };
test("nearPage: the one page a near-miss address meant, else null", () => {
  assert.equal(near("system/export"), "reports/export", "the same id in one other topic");
  assert.equal(near("cashflow/incom"), "cashflow/income", "a page of the same topic within two edits");
  assert.equal(near("system/documents"), null, "three topics have a 'documents': no guess");
  assert.equal(near("zzz/qqq"), null);
  assert.equal(nearPage({ group: "system", id: "export" }, { ...o, enabled: (m) => m.id !== "export" }), null, "a page switched off is never offered");
});

test("buildNav respells before Best matches and keeps the no-match words; missingCard reads nearPage", () => {
  const nav = APP.slice(APP.indexOf("function buildNav("), APP.indexOf("function hideRow("));
  assert.match(nav, /const fix = typed \? respell\(offeredNow, typed, \{ ignore,/);
  assert.match(nav, /const q = fix \? fix\.query : typed;/);
  assert.ok(nav.indexOf("respellLine(fix)") > 0 && nav.indexOf("respellLine(fix)") < nav.indexOf('"Best matches"'), "the line comes first");
  assert.ok(nav.includes("`No page matches “${filter.trim()}”.`") && nav.includes('"browse All pages"'), "the 2026-09-15 words stand");
  const card = APP.slice(APP.indexOf("function missingCard("), APP.indexOf("// ---------------------------------------------------------------- pages"));
  assert.match(card, /nearPage\(route, \{ modules,/);
  assert.match(card, /"Did you mean this page\?"/);
  assert.match(card, /"Page not found"[\s\S]*"Find a page"[\s\S]*"Go to the Dashboard"/);
  assert.match(APP, /root\.append\(missingCard\(miss, route\)\)/);
});
