// tests/ua-a2-invariance.test.mjs -- the usability review's twelve small things (track a2, 2026-11-26) move no figure. Over every
// qa/fixtures/*-plan.mjs plan, the 14 households' base plans, the phone-built ones, the round 8 households, the Get started
// personas and the empty plan, the whole compute() output of each page the track touched is checked against a digest written
// down from the code before it (commit 43cb4f0). The track changes views, words and one words helper (career/human-capital
// steadinessWords, which compute() does not call), so nothing here is allowed to move.
// To write the digests down again from another copy of the code (the commit before a deliberate change):
//   UA_A2_ROOT=<that checkout> PRINT=1 node --test tests/ua-a2-invariance.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import * as phone from "../qa/fixtures/phone-households.mjs";
import * as round8 from "../qa/fixtures/round8-households.mjs";
import * as personas from "../qa/fixtures/setup-personas.mjs";

const HERE = fileURLToPath(new URL("..", import.meta.url));
const ROOT = process.env.PRINT && process.env.UA_A2_ROOT ? process.env.UA_A2_ROOT : HERE;
const T = "2026-11-26";
const FILE = new URL("./ua-a2-invariance.json", import.meta.url);
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

async function plans() {
  const out = [];
  const dir = path.join(HERE, "qa", "fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `fixture ${f}:${name}`, plan: fn(T) });
  }
  for (const a of ARCHETYPES) out.push({ name: `${a.id}/base`, plan: a.build() });
  for (const [name, fn] of Object.entries(phone)) if (typeof fn === "function") out.push({ name: `phone ${name}`, plan: fn() });
  for (const [name, fn] of Object.entries(round8)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `round8 ${name}`, plan: fn() });
  for (const n of ["sam", "jordan", "patLee", "ruth"]) out.push({ name: `persona ${n}`, plan: personas.finishSetup(n, personas[n](T), T) });
  out.push({ name: "empty plan", plan: emptyPlan() });
  return out.map((x) => ({ ...x, plan: migrate(structuredClone(x.plan)) }));
}

// every page whose folder the track changed, and the pages that draw the shared chart with figures of their own
const PAGES = ["career/human-capital", "career/side-income", "property/rent-vs-buy", "retirement/social-security", "retirement/projection",
  "system/assumptions", "insurance/life-needs", "career/salary", "overview/timeline", "investments/glide-path"];

const digest = (v) => crypto.createHash("sha256").update(JSON.stringify(v) ?? "undefined").digest("base64url").slice(0, 22);
// (usability batch ud, track d3, 2026-11-29: a goal on the Timeline reads "by <date>", never "due"; tests/ud-d3-words-back.mjs
// puts those words back before the digest, so the stored digests stand and every figure is still compared)
const { udWordsBack } = await import("./ud-d3-words-back.mjs");
// (usability batch uy, track y4, 2026-12-07: Side income's state part is the rate on the profit less half the self-employment tax, as on Small business; tests/uy-y4-fields-back.mjs puts the old state part back)
const { y4FieldsBack } = await import("./uy-y4-fields-back.mjs");
const run = (fn) => { try { return fn(); } catch (e) { return { threw: String(e.message) }; } };
const mods = {};
for (const key of PAGES) mods[key] = await imp(`modules/${key}/compute.js`);
const figures = (plan) => Object.fromEntries(PAGES.map((key) => [key, run(() => mods[key].compute(structuredClone(plan), { today: T }))]));
const ALL = await plans();

if (process.env.PRINT) {
  const json = { note: "digests of the touched pages' compute() before the usability review's track a2 (commit 43cb4f0); tests/ua-a2-invariance.test.mjs says how to write them again", today: T, plans: {} };
  for (const { name, plan } of ALL) json.plans[name] = Object.fromEntries(Object.entries(figures(plan)).map(([k, v]) => [k, digest(v)]));
  fs.writeFileSync(FILE, JSON.stringify(json, null, 1) + "\n");
  test("digests written", () => {});
} else {
  const before = JSON.parse(fs.readFileSync(FILE, "utf8"));
  test("the plans are the ones the digests were written for", () => {
    assert.deepEqual(ALL.map((x) => x.name), Object.keys(before.plans));
    assert.ok(ALL.length >= 40, `${ALL.length} plans`);
  });
  test("every touched page's compute() says what it said before, for every invented household", () => {
    let checked = 0, answered = 0;
    for (const { name, plan } of ALL) {
      const now = figures(plan);
      for (const key of PAGES) {
        assert.equal(digest(y4FieldsBack(key, udWordsBack(key, now[key], T), plan, T)), before.plans[name][key], `${name}: ${key} moved`);
        checked++;
        if (now[key] && !now[key].threw && (now[key].ready ?? now[key].hasData ?? true)) answered++;
      }
    }
    assert.equal(checked, ALL.length * PAGES.length);
    assert.ok(answered >= ALL.length * 3, `${answered} outputs with an answer in them`);
  });
  test("no page throws for any household (a digest of an error would hide a broken page)", () => {
    for (const { name, plan } of ALL) for (const [key, v] of Object.entries(figures(plan))) assert.ok(!v?.threw, `${name}: ${key} threw ${v?.threw}`);
  });
}
