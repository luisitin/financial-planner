// tests/ue-e2-invariance.mjs -- the plans and digests for tests/ue-e2-invariance.test.mjs: compute() of every page usability
// track ue/e2 changed (Your month's other pages: Bills, Budget, Paycheck, Where the money goes, Budget (50/30/20), Forecast,
// Income statement, Subscriptions, Irregular expenses, Sharing costs), over the fixture plans, the qa/households archetypes,
// the four personas and the invented family with bank lines (qa/fixtures/bank-lines.mjs). The track changed words and
// layout only: every figure these pages work out is what it was.
// `node tests/ue-e2-invariance.mjs <root>` prints the digests worked out with the code under <root> (run on 521adb8, the
// commit before the track, to write tests/ue-e2-invariance.json).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL, fileURLToPath } from "node:url";

export const T = "2026-11-16";
export const PAGES = ["recurring", "budget", "paycheck", "spending", "budget-percent", "forecast", "income-statement", "subscriptions", "sinking-funds", "shared-costs"];
export async function digests(root) {
  const imp = (p) => import(pathToFileURL(path.join(root, p)).href);
  const { migrate, emptyPlan } = await imp("core/schema/migrate.js");
  const computes = {};
  for (const id of PAGES) computes[id] = (await imp(`modules/cashflow/${id}/compute.js`)).compute;
  const { ARCHETYPES } = await imp("qa/households/lib/catalog.mjs");
  const P = await imp("qa/fixtures/setup-personas.mjs");
  const { withBankLines } = await imp("qa/fixtures/bank-lines.mjs");
  const { familyPlan } = await imp("qa/fixtures/family-plan.mjs");
  const plans = [];
  const dir = path.join(root, "qa/fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [n, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(n)) plans.push([`fixture ${f}:${n}`, () => fn(T)]);
  }
  for (const a of ARCHETYPES) plans.push([`${a.id}/base`, () => a.build()]);
  for (const n of ["sam", "jordan", "patLee", "ruth"]) { plans.push([`persona ${n}`, () => P.finishSetup(n, P[n](T), T)]); plans.push([`persona ${n} half way`, () => P[n](T)]); }
  plans.push(["family with bank lines", () => withBankLines(familyPlan(T), 3)]);
  plans.push(["empty plan", () => emptyPlan()]);
  const dig = (v) => crypto.createHash("sha256").update(JSON.stringify(v) ?? "undefined").digest("base64url").slice(0, 22);
  const run = (f) => { try { return f(); } catch (e) { return { threw: String(e.message) }; } };
  const out = {};
  for (const [name, mk] of plans) {
    out[name] = {};
    // (usability batch uf, track f3: Forecast counts a bank charge a typed line holds once, as Bills does; `pairing: false` keeps
    // the count these digests were written with, and tests/uf-f3-forecast.test.mjs pins the new one)
    for (const id of PAGES) out[name][id] = dig(run(() => computes[id](migrate(mk()), { today: T, ...(id === "forecast" ? { pairing: false } : {}) })));
  }
  return out;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) console.log(JSON.stringify(await digests(process.argv[2] ?? "."), null, 1));
