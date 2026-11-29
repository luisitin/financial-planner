// tests/uc-c1-invariance.test.mjs -- the usability redraw of Will the money last? (track uc/c1, 2026-11-26) changes no figure.
// Over every qa/fixtures/*-plan.mjs plan, the 14 households' base plans, the phone-built ones, the round 8 households and the
// empty plan (the pattern of tests/c11-invariance.test.mjs), these give, byte for byte, what they gave before the change
// (commit 0ab3d75):
//   - the projection's compute() as the page asks it ({ today, showHealth, estimates }) and as other pages ask it ({ today });
//   - levers.js leverList: every row's key, value, short, tag and the sayings of its alternatives (only the words of a row's
//     link and the growth row's note changed, on purpose: j4-03).
// The new exports of compute.js (roundShown, stopWho, headWords, ...) are words and screen rounding, not part of compute().
//
// To write the digests down again after a deliberate change to these figures: PRINT=1 node --test tests/uc-c1-invariance.test.mjs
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
import { compute } from "../modules/retirement/projection/compute.js";
import { leverList } from "../modules/retirement/levers.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const T = "2026-11-26";
const FILE = new URL("./uc-c1-invariance.json", import.meta.url);
async function plans() {
  const out = [];
  const dir = path.join(ROOT, "qa", "fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `fixture ${f}:${name}`, plan: fn(T) });
  }
  for (const a of ARCHETYPES) out.push({ name: `${a.id}/base`, plan: a.build() });
  for (const [name, fn] of Object.entries(phone)) if (typeof fn === "function") out.push({ name: `phone ${name}`, plan: fn() });
  for (const [name, fn] of Object.entries(round8)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `round8 ${name}`, plan: fn() });
  out.push({ name: "empty plan", plan: emptyPlan() });
  return out;
}
const digest = (x) => crypto.createHash("sha256").update(typeof x === "string" ? x : JSON.stringify(x) ?? "undefined").digest("base64url").slice(0, 22);
const safe = (fn) => { try { return fn(); } catch (e) { return `throws ${e.message}`; } };
const leverFigures = (l) => (l?.ready ? l.rows.map((r) => [r.key, r.value, r.short, r.tag, (r.alts ?? []).map((a) => a.say)]) : l ?? null);
export function digestsOf(list) {
  const outp = {};
  for (const { name, plan } of list) {
    const p = migrate(structuredClone(plan));
    outp[name] = {
      page: digest(safe(() => compute(structuredClone(p), { today: T, showHealth: true, estimates: true }))),
      plain: digest(safe(() => compute(structuredClone(p), { today: T }))),
      levers: digest(safe(() => leverFigures(leverList(structuredClone(p), { today: T })))),
    };
  }
  return outp;
}

const ALL = await plans();
test(`Will the money last?'s figures and the lever rows are those of 0ab3d75 for ${ALL.length} plans`, () => {
  const now = digestsOf(ALL);
  if (process.env.PRINT) { fs.writeFileSync(FILE, `${JSON.stringify({ note: "digests of the projection's compute() (as the page and as other pages ask it) and of levers.js leverList's figures before the uc/c1 usability redraw (commit 0ab3d75); tests/uc-c1-invariance.test.mjs says how to write them again", plans: now }, null, 1)}\n`); return; }
  const was = JSON.parse(fs.readFileSync(FILE, "utf8")).plans;
  assert.ok(ALL.length >= 30, `${ALL.length} plans`);
  assert.deepEqual(Object.keys(now).sort(), Object.keys(was).sort(), "the same plans");
  for (const k of Object.keys(was)) assert.deepEqual(now[k], was[k], k);
});
