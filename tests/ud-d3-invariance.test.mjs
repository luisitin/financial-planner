// tests/ud-d3-invariance.test.mjs -- usability batch ud, track d3 (2026-11-26): no figure moved. Every compute() this track
// touched (and the overview computes that read them) is run over every invented household, here and in the code before the
// track (commit c4e226f, a checkout named by UD_D3_BASE; skipped when it is not there), and compared as JSON once the words
// the track changed on purpose are taken out on both sides:
//   monthly-review   step titles and details (p1-12, p1-13, p1-29)
//   timeline         a goal event's detail (p1-29)
//   alerts           the two setup rows' details ("Your plan needs", "forecast": p1-22)
//   quick            whatIfs.quickLast's words (p1-15; no household holds one, so nothing is taken out)
// Everything else, every figure, date, status and count, must be byte for byte what it was.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { d1WordsBack } from "./ud-d1-words-back.mjs";

const HERE = fileURLToPath(new URL("..", import.meta.url));
const BASE = process.env.UD_D3_BASE ?? path.resolve(HERE, "../../base");
const T = "2026-11-26";
const have = fs.existsSync(path.join(BASE, "modules/overview/monthly-review/compute.js")) && path.resolve(BASE) !== path.resolve(HERE);

const KEYS = ["overview/monthly-review", "overview/timeline", "overview/alerts", "overview/quick", "overview/next-best-action", "overview/benchmarks",
  "overview/dashboard", "overview/plan", "overview/health-score", "goals/goals"];
const WORDS = {
  "overview/monthly-review": (d) => ({ ...d, steps: (d?.steps ?? []).map((s) => ({ ...s, title: "", detail: "" })), firstTodo: d?.firstTodo ? { ...d.firstTodo, title: "" } : d?.firstTodo }),
  "overview/timeline": (d) => {
    const g = (e) => (e?.kind === "goal" ? { ...e, detail: "" } : e);
    return { ...d, events: (d?.events ?? []).map(g), years: (d?.years ?? []).map((y) => ({ ...y, events: (y.events ?? []).map(g) })) };
  },
  "overview/alerts": (d) => ({ ...d, alerts: (d?.alerts ?? []).map((a) => (a.id === "no-accounts" || a.id === "no-income" ? { ...a, detail: "" } : a)) }),
  "overview/quick": (d) => (d?.last ? { ...d, last: { ...d.last, words: null } } : d),
};

async function households() {
  const { emptyPlan, migrate } = await import(pathToFileURL(path.join(HERE, "core/schema/migrate.js")).href);
  const out = [];
  const dir = path.join(HERE, "qa/fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push([`${f}:${name}`, fn(T)]);
  }
  const P = await import(pathToFileURL(path.join(HERE, "qa/fixtures/setup-personas.mjs")).href);
  for (const n of ["sam", "jordan", "patLee", "ruth"]) { out.push([`${n}`, P.finishSetup(n, P[n](T), T)]); out.push([`${n} mid-setup`, P[n](T)]); }
  const { ARCHETYPES } = await import(pathToFileURL(path.join(HERE, "qa/households/lib/catalog.mjs")).href);
  for (const a of ARCHETYPES) out.push([`${a.id}/base`, a.build()]);
  const { demoHousehold } = await import(pathToFileURL(path.join(HERE, "qa/fixtures/demo-household.mjs")).href);
  out.push(["demo", demoHousehold(T)], ["empty", emptyPlan()]);
  return out.map(([n, p]) => [n, migrate(structuredClone(p))]);
}

test("ud/d3: every touched compute gives what it gave before the track, words taken out, over every invented household", { skip: !have && "the base checkout is not here" }, async () => {
  const mods = async (root) => Object.fromEntries(await Promise.all(KEYS.map(async (k) => [k, (await import(pathToFileURL(path.join(root, "modules", k, "compute.js")).href)).compute])));
  const now = await mods(HERE), was = await mods(BASE);
  const run = (fn, plan) => { try { return fn(structuredClone(plan), { today: T }); } catch (e) { return { threw: String(e.message) }; } };
  const list = await households();
  assert.ok(list.length > 30, `${list.length} households`);
  let words = 0;
  for (const [name, plan] of list) for (const k of KEYS) {
    // (ud/d1: its words read back on both sides, tests/ud-d1-words-back.mjs)
    const a = d1WordsBack(run(now[k], plan)), b = d1WordsBack(run(was[k], plan));
    const strip = WORDS[k] ?? ((x) => x);
    if (JSON.stringify(a) !== JSON.stringify(b)) words++;
    assert.equal(JSON.stringify(strip(a)), JSON.stringify(strip(b)), `${name}: ${k} moved outside the words changed on purpose`);
  }
  assert.ok(words > 0, "the words did change somewhere");
});
