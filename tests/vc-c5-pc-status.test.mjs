// tests/vc-c5-pc-status.test.mjs -- the owner's usability review, vc-c5 (p13-diag-duplicates, p13-settings-connection-vs-
// diagnostics, kit j73 item 5): Diagnostics says each result once, its headline is the verdict, one filled button; an AI
// helper nobody set up is grey; Settings' "PC connection" says what Diagnostics' "The PC" says, read the same way.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as lib from "../qa/first-view-lib.mjs";
import { FakeElement } from "../qa/fixtures/fake-dom.mjs";
import { diagnosisHead, compute } from "../modules/system/diagnostics/compute.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { migrate } from "../core/schema/migrate.js";

const flat = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const AI = (source, status = "unreachable") => ({ settings: async () => ({ provider: "ollama", host: "127.0.0.1", port: 11434, model: "", baseUrl: "", apiKey: "", source }),
  status: async () => status, models: async () => [], chat: async () => { throw new Error("none"); }, set() { }, planSummary: () => "" });

/** A page drawn as lib.draw draws it, with the PC, the store and the AI helper chosen here. */
async function drawWith(key, plan, { ready = false, sandbox = true, backend = "local", ai = AI("defaults") } = {}) {
  const app = await lib.loadApp();
  const m = app.modules.get(key);
  const calls = { update: 0 };
  const store = { get: () => plan, update: () => { calls.update++; }, backend: () => backend, sandbox: () => sandbox, replace() { }, syncState: () => ({ state: backend }), eraseDevice() { } };
  let asked = 0;
  const ctx = {
    route: { group: m.group, id: m.id, rest: [], query: {} }, plan, store, ui: app.ui, fmt: app.fmt, GROUPS: app.GROUPS, modules: app.modules,
    api: { base: () => "", health: null, ready: () => { asked++; return Promise.resolve(ready); }, headers: () => ({}) }, ai,
    features: { key: (x) => `${x.group}/${x.id}`, enabled: (x) => x.enabledByDefault !== false, set() { }, sourceOf: () => "default", overrides: {} }, isReady: (x) => x.status !== "planned",
    view: app.viewMod.view, live: app.viewMod.reach, shown: (x) => app.viewMod.shown(x, (y) => y.status !== "planned"),
    computeOf: (k, p) => app.modules.get(k)?.compute?.(plan, p ?? {}) ?? null, computeRemote: async (k, p) => app.modules.get(k)?.compute?.(plan, p ?? {}) ?? null,
    go() { }, layer: () => () => { }, back: () => false, redraw() { }, guess: () => null, openSearch() { }, cameFrom: () => null, replace() { }, announce() { }, module: m,
    derived: m.compute ? m.compute(plan, {}) : null,
  };
  const root = new FakeElement("div");
  const done = await m.render(root, ctx);
  await wait(120);
  if (typeof done === "function") done();
  return { root, calls, asked: () => asked };
}
const diagLine = (root, title) => root.all().find((e) => e.tagName === "LI" && flat(e.querySelector(".rec-title")?.textContent) === title);
const pillOf = (li) => li.querySelector(".pill");
const settingsPc = (root) => root.all().find((e) => e.tagName === "DETAILS" && flat(e.querySelector("h2")?.textContent) === "PC connection").querySelector(".fold-status");
const filled = (root) => root.all().filter((e) => lib.isFilled(e));
const h2s = (root) => root.all().filter((e) => e.tagName === "H2").map((e) => flat(e.textContent));

test("diagnosisHead: the verdict of what the plan check and the page check know", () => {
  assert.equal(diagnosisHead({ empty: true, issues: 0, failed: null }), "Your plan is empty");
  assert.equal(diagnosisHead({ empty: false, issues: 0, failed: null }), "No problems in your plan");
  assert.equal(diagnosisHead({ empty: false, issues: 0, failed: 0 }), "No problems in your plan");
  assert.equal(diagnosisHead({ issues: 1, failed: null }), "1 thing in your plan to look at");
  assert.equal(diagnosisHead({ issues: 3, failed: 0 }), "3 things in your plan to look at");
  assert.equal(diagnosisHead({ empty: true, issues: 0, failed: 2 }), "2 pages could not work out their numbers");
  assert.equal(diagnosisHead({ issues: 0, failed: 1 }), "1 page could not work out its numbers");
  assert.equal(diagnosisHead({ issues: 2, failed: 4 }), "2 things to look at; 4 pages could not work out their numbers");
});

test("Settings' PC connection says what Diagnostics' The PC says, in every case, with one ask of the PC", async () => {
  await lib.loadApp();
  for (const ready of [true, false]) for (const sandbox of [true, false]) for (const backend of ["server", "local"]) {
    const p = lib.planOf("family");
    const s = await drawWith("system/settings", p, { ready, sandbox, backend });
    const dg = await drawWith("system/diagnostics", lib.planOf("family"), { ready, sandbox, backend });
    const said = flat(settingsPc(s.root).textContent);
    assert.equal(said, flat(pillOf(diagLine(dg.root, "The PC")).textContent), `ready ${ready}, sandbox ${sandbox}, ${backend}`);
    assert.equal(said, ready ? "Connected" : "Not connected");
    assert.equal(s.asked(), 1, "one ask of the PC feeds the token help and the status");
    assert.equal(s.calls.update + dg.calls.update, 0, "drawing writes nothing");
    assert.equal(settingsPc(s.root).closest("details").hasAttribute("open"), false, "the fold stays shut");
  }
});

test("Settings: while the PC has not answered the fold says Checking…; a PC that already answered is not asked again", async () => {
  const src = fs.readFileSync(new URL("../modules/system/settings/view.js", import.meta.url), "utf8");
  assert.match(src, /ui\.h\("span", \{ class: "fold-status" \}, "Checking…"\)/);
  assert.match(src, /else pcSays\(!!api\.health\.ok\)/);
});

test("Diagnostics: each household and the empty plan, the headline, one filled button, no card that says nothing", async () => {
  for (const who of lib.HOUSEHOLDS) {
    const d = await lib.draw("system/diagnostics", who);
    assert.equal(d.error, null, d.error);
    const heads = h2s(d.root);
    assert.equal(heads[0], who === "empty" ? "Your plan is empty" : "No problems in your plan", who);
    const f = filled(d.root);
    assert.equal(f.length, 1, `${who}: one filled button (${f.map((e) => flat(e.textContent)).join(" | ")})`);
    assert.equal(flat(f[0].textContent), who === "empty" ? "Add the people" : "See your plan ›", who);
    if (who !== "empty") assert.equal(f[0].getAttribute("href"), "#/overview/plan");
    assert.deepEqual(lib.oneAction(lib.count(d.root), d.root), [], who);
    assert.ok(!heads.includes("Problems in your plan"), who);
    assert.ok(!heads.includes("Every page's sums") && !heads.includes("Every page's answers"), who);
    assert.equal(flat(pillOf(diagLine(d.root, "Every page's answers")).textContent).startsWith("All "), true, who);
    const words = flat(d.root.textContent);
    assert.doesNotMatch(words, /confirm/i, who);
    assert.doesNotMatch(words, /Is everything working\?|No problems found in your plan|Every page's sums/, who);
    assert.match(words, /Pages that run long simulations check themselves when you open them\./, who);
    const fold = d.root.all().find((e) => e.tagName === "DETAILS" && flat(e.querySelector("h2")?.textContent) === "Versions and connection");
    assert.ok(fold && !fold.hasAttribute("open"), "the technical fold stays shut");
    assert.equal(d.root.all().filter((e) => e.tagName === "DETAILS").at(-1), fold, "and last");
    assert.ok(diagLine(fold, "Pages in the app"), "the count of pages lives in the fold");
    assert.equal(d.calls.update, 0, "drawing writes nothing");
  }
});

const TODAY = "2026-10-30";
const plan = (fn) => { const p = familyPlan(TODAY); fn(p); return migrate(p); };

test("Diagnostics: two things to fix, one filled fix and one outlined; an only problem with no fix, its page is the filled one", async () => {
  const two = plan((q) => { q.income[0].personId = "p-gone"; q.goals[0].fundedBy = ["a-sav", "a-gone"]; });
  assert.equal(compute(two, { today: lib.TODAY }).issues.filter((x) => x.fix).length, 2);
  const d = await drawWith("system/diagnostics", two);
  assert.equal(h2s(d.root)[0], "2 things in your plan to look at");
  assert.ok(h2s(d.root).includes("Problems in your plan"));
  const f = filled(d.root);
  assert.equal(f.length, 1, f.map((e) => flat(e.textContent)).join(" | "));
  assert.equal(f[0].tagName, "BUTTON");
  const fixes = d.root.all().filter((e) => e.tagName === "BUTTON" && e.closest(".rec-actions"));
  assert.equal(fixes.length, 2); assert.ok(fixes[1].classList.contains("secondary"), "the second fix is outlined");
  assert.equal(d.calls.update, 0);

  const nofix = plan((q) => { q.retirement.contributions[0].accountId = "a-gone"; });
  const is = compute(nofix, { today: lib.TODAY }).issues;
  assert.equal(is.length, 1); assert.equal(is[0].fix, null); assert.ok(is[0].page);
  const e = await drawWith("system/diagnostics", nofix);
  assert.equal(h2s(e.root)[0], "1 thing in your plan to look at");
  const g = filled(e.root);
  assert.equal(g.length, 1); assert.equal(g[0].tagName, "A"); assert.equal(g[0].getAttribute("href"), `#/${is[0].page}`);
  assert.match(flat(g[0].textContent), /^Open /);
});

test("Diagnostics: an AI helper nobody set up is grey when it does not answer; one that was named is amber", async () => {
  for (const [source, kind] of [["defaults", ""], ["device", "warn"], ["properties", "warn"]]) {
    const d = await drawWith("system/diagnostics", lib.planOf("family"), { ai: AI(source) });
    const pill = pillOf(diagLine(d.root, "The AI helper"));
    assert.equal(flat(pill.textContent), "Not answering", source);
    assert.equal(pill.classList.contains("warn"), kind === "warn", source);
  }
  const on = await drawWith("system/diagnostics", lib.planOf("family"), { ai: AI("defaults", "on (a model)") });
  assert.ok(pillOf(diagLine(on.root, "The AI helper")).classList.contains("ok"));
});
