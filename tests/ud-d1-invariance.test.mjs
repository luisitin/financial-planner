// tests/ud-d1-invariance.test.mjs -- usability batch ud, track d1 (2026-11-26): the way on, and the shell's leftovers, changed
// words and where one quiet row leads, never a figure. Over every qa/fixtures/*-plan.mjs plan, the qa/households base plans, the
// phone-built and round 8 households, the four Get started personas (finished and stopped half-way) and the empty plan, these
// give, byte for byte, what they gave at 521adb8 (before the track; the digests are written from a checkout of it):
//   - the step guide's compute(), pathSummary(), nextAfter() for every step, resultOrder()
//   - barFor() on every step page opened as a step (?guide=plan&step=), and on every row of Your plan opened from it (?from=plan)
//   - Help's compute() and its directory() of pages (with the topics as they were, without `also`)
// The words changed on purpose (the step "The yearly amount the law requires" now "Required withdrawals", b2-P15; the debt
// guide's first step now on Debts with its own ask, L1) are read back before the digest. The quiet row on a page that is not a step (continueFor) changed on purpose and is
// tested in tests/ud-d1-way-on.test.mjs.
//
// To write the digests from another checkout (the base): UD_ROOT=<that checkout> PRINT=1 node --test tests/ud-d1-invariance.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = process.env.UD_ROOT || fileURLToPath(new URL("..", import.meta.url));
const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
const T = "2026-11-16";
const FILE = new URL("./ud-d1-invariance.json", import.meta.url);
const { emptyPlan, migrate } = await imp("core/schema/migrate.js");
const { ARCHETYPES } = await imp("qa/households/lib/catalog.mjs");
const phone = await imp("qa/fixtures/phone-households.mjs");
const round8 = await imp("qa/fixtures/round8-households.mjs");
const personas = await imp("qa/fixtures/setup-personas.mjs");
const G = await imp("modules/overview/guide/compute.js");
const H = await imp("modules/system/help/compute.js");
const { GROUPS } = await imp("core/groups.js");
const registry = (await imp("modules/registry.js")).default;
const MODS = [];
for (const e of registry) MODS.push((await e.load()).default);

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
// the words the track changed on purpose read back (tests/ud-d1-words-back.mjs: the renamed step, b2-P15; the debt guide's first
// step on Debts, L1), so only figures and the rest of the words are compared
const { d1WordsBack } = await import("./ud-d1-words-back.mjs");
// (ue/e2: the page title "Sharing costs" read back too, tests/ue-e2-words-back.mjs)
const { e2WordsBack } = await import("./ue-e2-words-back.mjs");
// (ui/i1: Help's "Where is my plan kept?" answer read back too, tests/ui-i1-words-back.mjs)
const { i1WordsBack } = await import("./ui-i1-words-back.mjs");
const same = (v) => JSON.stringify(i1WordsBack(e2WordsBack(d1WordsBack(v ?? null))));
const digest = (v) => crypto.createHash("sha256").update(same(v)).digest("base64url").slice(0, 22);
const run = (fn) => { try { return fn(); } catch (e) { return { threw: e.message }; } };
const MANIFESTS = MODS.map((m) => ({ group: m.group, id: m.id, title: m.title, purpose: m.purpose, status: m.status, placeholder: m.placeholder, order: m.order, aliases: m.aliases, enabled: true }));
const OLD_GROUPS = GROUPS.map(({ also, ...g }) => g);

function outputs(plan) {
  const sum = run(() => G.pathSummary(plan, { today: T }));
  const steps = (sum?.parts ?? []).map((p) => p.key);
  const nexts = steps.map((k) => run(() => G.nextAfter(plan, k, { today: T })));
  const bars = (sum?.parts ?? []).map((p) => run(() => G.barFor(plan, { page: p.page, query: { guide: G.PATH_ID, step: p.key }, today: T })));
  const rows = run(() => G.resultOrder(plan, { today: T }));
  const fromPlan = (Array.isArray(rows) ? rows : []).map((r) => run(() => G.barFor(plan, { page: r.page, query: { from: "plan" }, today: T })));
  return {
    guide: digest(run(() => G.compute(plan, { today: T }))), sum: digest(sum), nexts: digest(nexts), bars: digest(bars), rows: digest(rows), fromPlan: digest(fromPlan),
    help: digest(run(() => H.compute(plan))),
  };
}

test("ud-d1: the guide's figures and steps, the step bars, Your plan's rows and Help are what they were at 521adb8", () => {
  const now = Object.fromEntries(ALL.map((x) => [x.name, outputs(x.plan)]));
  now["help directory"] = { all: digest(H.directory(MANIFESTS, OLD_GROUPS)), q: digest(["tax", "debt", "home", "emergency"].map((q) => H.directory(MANIFESTS, OLD_GROUPS, q))) };
  if (process.env.PRINT) { fs.writeFileSync(FILE, `${JSON.stringify({ note: "digests of the guide's compute, pathSummary, nextAfter, barFor on steps and from Your plan, resultOrder, Help's compute and directory, at 521adb8 (before track ud-d1); tests/ud-d1-invariance.test.mjs says how to write them again", today: T, digests: now }, null, 1)}\n`); return; }
  const was = JSON.parse(fs.readFileSync(FILE, "utf8")).digests;
  assert.ok(Object.keys(was).length >= 40, `${Object.keys(was).length} plans`);
  assert.deepEqual(Object.keys(now).sort(), Object.keys(was).sort(), "the same households");
  for (const [name, d] of Object.entries(was)) assert.deepEqual(now[name], d, name);
});
