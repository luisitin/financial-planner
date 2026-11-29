// tests/ud-d2-invariance.test.mjs -- batch ud, track d2 (2026-11-29): the debt pages' changes move no figure. Every compute()
// of the pages this track touched, over every invented household, digested and compared with the digests written from the app
// at c4e226f (the commit before the track): UD_D2_FROM=<a checkout of c4e226f> UD_D2_WRITE=1 node --test this file wrote them.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SRC = process.env.UD_D2_FROM ?? ROOT;
const FILE = new URL("./ud-d2-invariance.json", import.meta.url);
const T = "2026-11-29";
const imp = (p) => import(pathToFileURL(path.join(SRC, p)).href);
const PAGES = ["balance/liabilities", "debt/payoff", "debt/credit-cards", "debt/mortgage", "debt/refinance", "debt/ratios", "debt/credit-score"];

async function plans() {
  const { emptyPlan, migrate } = await imp("core/schema/migrate.js");
  const { ARCHETYPES } = await imp("qa/households/lib/catalog.mjs");
  const phone = await imp("qa/fixtures/phone-households.mjs"), round8 = await imp("qa/fixtures/round8-households.mjs"), personas = await imp("qa/fixtures/setup-personas.mjs");
  const out = [];
  const dir = path.join(SRC, "qa", "fixtures");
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
const digest = (v) => crypto.createHash("sha256").update(JSON.stringify(v, (k, x) => (x instanceof Map ? [...x] : x)) ?? "undefined").digest("base64url").slice(0, 22);

test("d2: no compute() output of the debt pages moved, over every invented household (against c4e226f)", async () => {
  const computes = {};
  for (const p of PAGES) computes[p] = (await imp(`modules/${p}/compute.js`)).compute;
  const now = {};
  for (const { name, plan } of await plans()) for (const p of PAGES) {
    let v; try { v = computes[p](structuredClone(plan), { today: T }); } catch (e) { v = { threw: e.message }; }
    now[`${name} | ${p}`] = digest(v);
  }
  if (process.env.UD_D2_WRITE) { fs.writeFileSync(FILE, `${JSON.stringify(now, null, 1)}\n`); return; }
  const was = JSON.parse(fs.readFileSync(FILE, "utf8"));
  assert.ok(Object.keys(was).length > 100, "the stored digests cover the households");
  const moved = Object.keys(was).filter((k) => was[k] !== now[k]);
  assert.deepEqual(moved, [], "these figures moved");
});
