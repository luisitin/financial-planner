// tests/ub-b4-dashboard-invariance.test.mjs -- the Dashboard's usability round (ub-b4, 2026-11-26) changed words and layout
// only: over every qa/fixtures/*-plan.mjs plan, the 14 households' base plans, the phone-built ones, the round 8 households,
// the four Get started personas (finished and stopped half-way) and the empty plan, the Dashboard's compute() (with and
// without a day and the guesses registry), homeNext(), firstStep() and the retirement row's dot, figure and link give, byte
// for byte, what they gave before the round (commit 43cb4f0). The retirement row's sentence changed on purpose (j3-01: the
// age it is about) and is left out of its digest.
//
// To write the digests down again after a deliberate change: PRINT=1 node --test tests/ub-b4-dashboard-invariance.test.mjs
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
import { compute, homeNext, firstStep, retireRow } from "../modules/overview/dashboard/compute.js";
import { pathSummary } from "../modules/overview/guide/compute.js";
import { setupCard } from "../modules/overview/start/compute.js";
import { standing, estimators as SETUP_EST } from "../modules/overview/setup/compute.js";
import { estimators as GUESS_EST, TABLES } from "../modules/overview/guesses/compute.js";
import { mergeEstimators } from "../core/estimate/index.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const T = "2026-11-16";
const FILE = new URL("./ub-b4-dashboard-invariance.json", import.meta.url);
const REG = mergeEstimators([{ from: "overview/guesses", estimators: GUESS_EST, tables: TABLES }, { from: "overview/setup", estimators: SETUP_EST }]);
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
  for (const n of ["sam", "jordan", "patLee", "ruth"]) {
    out.push({ name: `persona ${n}`, plan: personas.finishSetup(n, personas[n](T), T) });
    out.push({ name: `persona ${n} half-way`, plan: personas[n](T) });
  }
  out.push({ name: "empty plan", plan: emptyPlan() });
  return out;
}
const ALL = (await plans()).map((x) => ({ ...x, plan: migrate(structuredClone(x.plan)) }));
const digest = (v) => crypto.createHash("sha256").update(JSON.stringify(v) ?? "undefined").digest("base64url").slice(0, 22);
const run = (fn) => { try { return fn(); } catch (e) { return { threw: e.message }; } };

function outputs(plan) {
  const d = run(() => compute(plan));
  const dt = run(() => compute(plan, { today: T, estimators: REG.estimators, tables: REG.tables }));
  const way = run(() => pathSummary(plan, { today: T }));
  const sc = run(() => setupCard(plan, { today: T }));
  const st = run(() => standing(plan, { today: T }));
  const nx = run(() => homeNext({ setupOn: true, hasMoney: d.hasMoney, path: way, setup: sc, steps: d, move: st?.moves?.[0] ?? null }));
  const off = run(() => homeNext({ setupOn: false, hasMoney: d.hasMoney, steps: d }));
  const fs1 = run(() => firstStep(plan));
  const rr = run(() => { const r = retireRow(st, { plan, today: T }); const { s, ...rest } = r ?? {}; return rest; });
  return { d: digest(d), dt: digest(dt), nx: digest(nx), off: digest(off), first: digest(fs1), retire: digest(rr) };
}

test("ub-b4: the Dashboard's compute, its next step and the retirement row's figures are what they were before the round", () => {
  const now = Object.fromEntries(ALL.map((x) => [x.name, outputs(x.plan)]));
  if (process.env.PRINT) { fs.writeFileSync(FILE, `${JSON.stringify({ note: "digests of the Dashboard's compute() (plain and with a day and the guesses registry), homeNext() with the questions on and off, firstStep() and retireRow() without its sentence, at commit 43cb4f0, before the ub-b4 round; tests/ub-b4-dashboard-invariance.test.mjs says how to write them again", today: T, digests: now }, null, 1)}\n`); return; }
  const was = JSON.parse(fs.readFileSync(FILE, "utf8")).digests;
  assert.ok(Object.keys(was).length >= 40, `${Object.keys(was).length} plans`);
  assert.deepEqual(Object.keys(now).sort(), Object.keys(was).sort(), "the same households");
  for (const [name, d] of Object.entries(was)) assert.deepEqual(now[name], d, name);
});
