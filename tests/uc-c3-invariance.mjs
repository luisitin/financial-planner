// tests/uc-c3-invariance.mjs -- the plans and digests for tests/uc-c3-empty-pages.test.mjs's invariance block: compute() of
// every compute.js track uc/c3 touched (Plan health score, Year in review, Plan summary), over the fixture plans, the qa/households
// archetypes and the four personas (finished and half way), with the fields the track added left out.
// `node tests/uc-c3-invariance.mjs <root>` prints the digests worked out with the code under <root> (the lead ran it on
// 0ab3d75, the commit before the track, to write tests/uc-c3-invariance.json).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL, fileURLToPath } from "node:url";

export const T = "2026-11-16";
export async function digests(root) {
  const imp = (p) => import(pathToFileURL(path.join(root, p)).href);
  const { migrate, emptyPlan } = await imp("core/schema/migrate.js");
  const { compute: health } = await imp("modules/overview/health-score/compute.js");
  const { compute: annual } = await imp("modules/reports/annual-review/compute.js");
  const { compute: summary } = await imp("modules/reports/plan-summary/compute.js");
  const { ARCHETYPES } = await imp("qa/households/lib/catalog.mjs");
  const P = await imp("qa/fixtures/setup-personas.mjs");
  const plans = [];
  const dir = path.join(root, "qa/fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [n, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(n)) plans.push([`fixture ${f}:${n}`, () => fn(T)]);
  }
  for (const a of ARCHETYPES) plans.push([`${a.id}/base`, () => a.build()]);
  for (const n of ["sam", "jordan", "patLee", "ruth"]) { plans.push([`persona ${n}`, () => P.finishSetup(n, P[n](T), T)]); plans.push([`persona ${n} half way`, () => P[n](T)]); }
  plans.push(["empty plan", () => emptyPlan()]);
  // (ud/d1, 2026-11-26 and its fix round: the renamed required withdrawal step, the debt guide's first step on Debts and the health
  // score's name for What to do with spare money read in new words; tests/ud-d1-words-back.mjs puts them back before the digest)
  const { d1WordsBack } = await import("./ud-d1-words-back.mjs");
  const { a9Back } = await import("./va-a9-words-back.mjs");   // (va/a9: the steps' `wait` added on purpose; taken back out)
  const dig = (v) => crypto.createHash("sha256").update(JSON.stringify(d1WordsBack(v)) ?? "undefined").digest("base64url").slice(0, 22);
  const run = (f) => { try { return f(); } catch (e) { return { threw: String(e.message) }; } };
  const out = {};
  for (const [name, mk] of plans) {
    const h = run(() => { const d = health(migrate(mk()), { today: T }); if (d && typeof d === "object") delete d.notYet; return d; });
    const a = run(() => { const d = a9Back("reports/annual-review", annual(migrate(mk()), { today: T, year: 2026 })); if (d?.health) delete d.health.notYet; return d; });
    const s = run(() => { const d = summary(migrate(mk()), { today: T }); if (d?.health) delete d.health.notYet; return d; });
    out[name] = { health: dig(h), annual: dig(a), summary: dig(s) };
  }
  return out;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) console.log(JSON.stringify(await digests(process.argv[2] ?? "."), null, 1));
