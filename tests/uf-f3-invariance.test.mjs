// tests/uf-f3-invariance.test.mjs -- usability batch uf, track f3 (2026-11-30): pages that contradicted themselves say one
// true thing first. Only Forecast's figures move, and only where a bank charge sits inside a typed line it also counts
// (item 1); Order of returns, Longevity and Financial independence change words, never a figure (items 2 to 4). Over every
// invented household (tests/uf-f3-plans.mjs: the fixture plans, the 14 households, the phone-built ones, round 8, the
// personas and the empty plan; for Bills and Forecast each again with bank lines and with regular charges), each touched
// compute() is checked against a digest written down from the code before the track (commit b6bfb65):
//   - Bills (cashflow/recurring), Order of returns, Longevity, Financial independence: the same, for every household;
//   - Forecast: the same for every household where no bank charge is paired with a counted typed line (sources.paired
//     absent); where one is, the figures move, and with `pairing: false` (the old count) they are exactly the old ones, so
//     the pairing is the only thing that moved.
// To write the digests down again from another copy of the code (the commit before a deliberate change):
//   UF_F3_ROOT=<that checkout> PRINT=1 node --test tests/uf-f3-invariance.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { plans, bankPlans, T } from "./uf-f3-plans.mjs";

const HERE = fileURLToPath(new URL("..", import.meta.url));
const ROOT = process.env.PRINT && process.env.UF_F3_ROOT ? process.env.UF_F3_ROOT : HERE;
const FILE = new URL("./uf-f3-invariance.json", import.meta.url);
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
const digest = (v) => crypto.createHash("sha256").update(JSON.stringify(v) ?? "undefined").digest("base64url").slice(0, 22);
const run = (fn) => { try { return fn(); } catch (e) { return { threw: String(e.message) }; } };

const MONTH = ["cashflow/recurring", "cashflow/forecast"];
const RETIRE = ["retirement/sequence-risk", "retirement/longevity", "retirement/fire"];
const mods = {};
for (const key of [...MONTH, ...RETIRE]) mods[key] = await imp(`modules/${key}/compute.js`);
const BANK = await bankPlans(), BASE = await plans();
const figures = (plan, keys, extra = {}) => Object.fromEntries(keys.map((k) => [k, run(() => mods[k].compute(structuredClone(plan), { today: T, ...(extra[k] ?? {}) }))]));

if (process.env.PRINT) {
  const json = { note: "digests of the compute() of the pages usability batch uf, track f3 touches, before it (commit b6bfb65); tests/uf-f3-invariance.test.mjs says how to write them again", today: T, month: {}, retire: {} };
  for (const { name, plan } of BANK) json.month[name] = Object.fromEntries(Object.entries(figures(plan, MONTH)).map(([k, v]) => [k, digest(v)]));
  for (const { name, plan } of BASE) json.retire[name] = Object.fromEntries(Object.entries(figures(plan, RETIRE)).map(([k, v]) => [k, digest(v)]));
  fs.writeFileSync(FILE, JSON.stringify(json, null, 1) + "\n");
  test("digests written", () => {});
} else {
  const before = JSON.parse(fs.readFileSync(FILE, "utf8"));
  test("the plans are the ones the digests were written for", () => {
    assert.deepEqual(BANK.map((x) => x.name), Object.keys(before.month));
    assert.deepEqual(BASE.map((x) => x.name), Object.keys(before.retire));
    assert.ok(BASE.length >= 45 && BANK.length === BASE.length * 3, `${BASE.length} plans, ${BANK.length} with bank files`);
  });
  test("Bills says what it said before, and Forecast too unless a bank charge sits inside a typed line it counts; then only that moved", () => {
    let same = 0, moved = 0, answered = 0;
    const movedNames = [];
    for (const { name, plan } of BANK) {
      const now = figures(plan, MONTH), was = before.month[name];
      assert.equal(digest(now["cashflow/recurring"]), was["cashflow/recurring"], `${name}: Bills moved`);
      const f = now["cashflow/forecast"];
      assert.ok(!f?.threw, `${name}: Forecast threw ${f?.threw}`);
      if (f.hasData) answered++;
      if (!f.sources?.paired) { assert.equal(digest(f), was["cashflow/forecast"], `${name}: Forecast moved with nothing paired`); same++; continue; }
      assert.notEqual(digest(f), was["cashflow/forecast"], `${name}: paired, yet the same`);
      const old = mods["cashflow/forecast"].compute(structuredClone(plan), { today: T, pairing: false });
      assert.equal(digest(old), was["cashflow/forecast"], `${name}: with the old count, the old figures`);
      // track f4 (critic P4) narrows this on purpose: a typed bill a bank charge stood for by Forecast's own word or money test
      // ("water" in "Tidewater") is counted again when Bills does not pair them, so spending can go up; income never moves
      assert.ok(Math.abs(f.spending - old.spending) > 0.005 && f.income === old.income, `${name}: only spending moves (${old.spending} -> ${f.spending})`);
      moved++; movedNames.push(name);
    }
    // every household without a bank file is untouched; the ones that move all carry the batch ue re-check's charges, but
    // one fixture plan whose own bank lines held groceries, gas, dining and two streaming services beside its typed lines
    const own = new Set(BASE.map((x) => x.name));
    assert.deepEqual(movedNames.filter((n) => own.has(n)), ["fixture card-gap-plan.mjs:cardGapPlan"]);
    assert.ok(movedNames.every((n) => own.has(n) || / \+ (bank lines|regular charges)$/.test(n)));
    assert.ok(same >= BASE.length, `${same} the same`);
    assert.ok(moved >= 30 && answered >= 100, `${moved} moved, ${answered} with a forecast`);
  });
  test("Order of returns, Longevity and Financial independence: every figure the same, for every invented household", () => {
    let answered = 0;
    for (const { name, plan } of BASE) {
      const now = figures(plan, RETIRE), was = before.retire[name];
      for (const k of RETIRE) { assert.ok(!now[k]?.threw, `${name}: ${k} threw`); assert.equal(digest(now[k]), was[k], `${name}: ${k} moved`); if (now[k].ready || now[k].hasData) answered++; }
    }
    assert.ok(answered >= BASE.length, `${answered} answers`);
  });
  test("a household with no bank file has nothing paired", () => {
    for (const { name, plan } of BASE) if (!(plan.transactions ?? []).length) assert.equal(mods["cashflow/forecast"].compute(structuredClone(plan), { today: T }).sources?.paired, undefined, name);
  });
}
