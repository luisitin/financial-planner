// tests/ub-b4-dashboard.test.mjs -- the Dashboard after the owner's usability review (2026-11-26, track ub-b4): one start on a
// new phone, one decision when a figure is missing, rows that read on a phone, words instead of zeros. The page is drawn with
// the real UI kit on qa/fixtures/fake-dom.mjs, as modules/overview/dashboard/module.test.mjs draws it; every household is
// invented (qa/fixtures). No figure changes here: tests/ub-b4-dashboard-invariance.test.mjs proves that.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import registry from "../modules/registry.js";
import { render, PRIVACY, privacyWords } from "../modules/overview/dashboard/view.js";

const ALL = new Map();
for (const r of registry) { const m = (await r.load()).default; ALL.set(`${m.group}/${m.id}`, m); }
const VIEW_SRC = fs.readFileSync(new URL("../modules/overview/dashboard/view.js", import.meta.url), "utf8");

/** drawDashboard(plan, today) -> { root, text, rows, row(k), links, buttons, saved, store } */
export async function drawDashboard(plan, today, { view = { build: false }, backend = "local" } = {}) {
  let p = migrate(structuredClone(plan ?? emptyPlan()));
  const computeOf = (key, params = {}) => ALL.get(key)?.compute?.(p, params ?? {}) ?? null;
  const root = new FakeElement("main"), saved = [];
  const store = { get: () => p, update(fn) { const d = structuredClone(p); fn(d); saved.push(d); p = d; }, backend: () => backend };
  render(root, { ui, fmt: { ...fmt, today: () => today }, plan: p, modules: ALL, isReady: (m) => m.status !== "planned", features: { enabled: () => true }, ai: {}, go() {}, announce() {},
    derived: ALL.get("overview/dashboard").compute(p), computeOf, store, view, live: { ai: false, pc: false } });
  await new Promise((r) => setTimeout(r, 0));
  const rows = root.querySelectorAll("a").filter((a) => a.closest(".db-rows")).map((a) => {
    const spans = a.children; const k = spans.find((s) => s.className === "db-k");
    return { k: k ? textOf({ childNodes: [k.childNodes[0]], hidden: false }) : "", s: textOf(k?.querySelector(".db-s")), v: textOf(spans.find((s) => /db-v/.test(s.className))), href: a.getAttribute("href"), label: a.getAttribute("aria-label") };
  });
  const links = root.querySelectorAll("a").map((a) => ({ text: textOf(a), href: a.getAttribute("href"), cls: a.className ?? "" }));
  const buttons = root.querySelectorAll("button").map((b) => ({ text: textOf(b), cls: b.className ?? "", el: b }));
  return { root, text: textOf(root), rows, row: (k) => rows.find((r) => r.k === k) ?? null, links, buttons, saved, plan: () => p };
}
export const filled = (d) => [...d.links.filter((l) => /\bbtn\b/.test(l.cls) && !/secondary/.test(l.cls)), ...d.buttons.filter((b) => !/secondary/.test(b.cls) && !/chip/.test(b.cls))];

const D = "2026-11-26";

test("item 2 (p1-21, j2-F04): a new phone is told the plan stays on this device, never 'on your own computer'", async () => {
  assert.equal(PRIVACY, "It stays on this device; nothing goes to the cloud.");
  const d = await drawDashboard(null, D);
  assert.match(d.text, /Everything about your money in one place\. It stays on this device; nothing goes to the cloud\./);
  assert.doesNotMatch(d.text, /your own computer/);
  assert.doesNotMatch(VIEW_SRC, /on your own computer\. Nothing here/);
  // connected to the PC (the pill says "Saved on your computer"): the PC keeps it (fix P4)
  assert.equal(privacyWords("server"), "It is kept on your own computer; nothing goes to the cloud.");
  assert.equal(privacyWords("local"), PRIVACY);
  const pc = await drawDashboard(null, D, { backend: "server" });
  assert.match(pc.text, /Everything about your money in one place\. It is kept on your own computer; nothing goes to the cloud\./);
  assert.doesNotMatch(pc.text, /this device/);
});

test("item 1 (j2-F05, p1-04): a new phone sees a plain preview and one 'Set up my plan' that opens the first question; no six-row list in any state", async () => {
  const { WILL_SHOW, WILL_NOTE } = await import("../modules/overview/dashboard/view.js");
  const d = await drawDashboard(null, D);
  // the preview: words only, nothing to tap inside it, no numbers
  const will = d.root.querySelector(".db-will");
  assert.ok(will, "the preview is drawn");
  assert.equal(textOf(will), ["Your plan will show", ...WILL_SHOW, WILL_NOTE].join(" "));
  assert.equal(WILL_NOTE, "Rough numbers are fine. Stop any time.");
  assert.equal(will.querySelectorAll("a").length + will.querySelectorAll("button").length, 0);
  assert.doesNotMatch(textOf(will), /\d/);
  // one filled button, straight to the first question (not the setup's own welcome)
  const f = filled(d);
  // ("?from=home": question 1's Back returns to the Dashboard; fix P13)
  assert.deepEqual(f.map((x) => [x.text, x.href]), [["Set up my plan ›", "#/overview/setup/you?from=home"]]);
  // the filled button's label never leaves its chevron alone on a line (fix P14)
  assert.match(VIEW_SRC, /\.db-hero \.db-go, \.db-now \.db-go \{ text-wrap: balance; \}/);
  assert.equal(d.root.querySelectorAll("ol").filter((o) => /\bsteps\b/.test(o.className)).length, 0, "no numbered basics");
  assert.doesNotMatch(d.text, /What your plan will hold/);
  // half-way, a plan built by hand and a full plan: no six-row list, no "N of 6 basics", no "all 6 steps done"
  const P = await import("../qa/fixtures/setup-personas.mjs");
  const { familyPlan } = await import("../qa/fixtures/family-plan.mjs");
  for (const [name, plan] of [["Sam half-way", P.sam(D)], ["Pat and Lee", P.finishSetup("patLee", P.patLee(D), D)], ["Ana and Bo", familyPlan(D)]]) {
    const e = await drawDashboard(plan, D);
    assert.equal(e.root.querySelectorAll("ol").filter((o) => /\bsteps\b/.test(o.className)).length, 0, name);
    assert.doesNotMatch(e.text, /of 6 basics|steps done/, name);
    assert.equal(filled(e).length, 1, `${name}: one filled button`);
  }
  // the questions turned off on this device: the checklist and its own "Do step N" stay (design log 2026-09-15, round 1)
  const { render } = await import("../modules/overview/dashboard/view.js");
  const p = migrate(emptyPlan());
  const root = new FakeElement("main");
  const mods = new Map([...ALL].filter(([k]) => k !== "overview/setup"));
  render(root, { ui, fmt: { ...fmt, today: () => D }, plan: p, modules: mods, isReady: (m) => m.status !== "planned", features: { enabled: () => true }, ai: {}, go() {}, announce() {},
    derived: ALL.get("overview/dashboard").compute(p), computeOf: (k, q) => ALL.get(k)?.compute?.(p, q ?? {}) ?? null, store: { get: () => p, update() {} }, view: { build: false }, live: { ai: false, pc: false } });
  assert.match(textOf(root), /Do step 1: Add your accounts/);
  assert.equal(root.querySelectorAll(".db-will").length, 0);
});

test("fix P13: question 1 opened from the Dashboard's 'Set up my plan' goes Back to the Dashboard, not to a second welcome", async () => {
  const { render: renderSetup } = await import("../modules/overview/setup/view.js");
  const had = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame ??= (fn) => setTimeout(fn, 0);   // the setup view focuses its heading on the next frame
  const back = async (query) => {
    const p = migrate(emptyPlan()), went = [];
    const root = new FakeElement("main");
    renderSetup(root, { ui, fmt: { ...fmt, today: () => D }, plan: p, route: { group: "overview", id: "setup", rest: ["you"], query }, modules: ALL, isReady: () => true, features: { enabled: () => true },
      store: { get: () => p, update() {}, backend: () => "local", sandbox: () => true }, computeOf: () => null, go: (...a) => went.push(a.slice(0, 2).join("/")), view: { build: false } });
    await new Promise((r) => setTimeout(r, 0));
    const b = root.querySelectorAll("button").find((x) => textOf(x) === "‹ Back" || x.getAttribute("aria-label") === "Back");
    assert.ok(b, "question 1 has a Back");
    b.click();
    return went;
  };
  assert.deepEqual(await back({ from: "home" }), ["overview/dashboard"]);
  assert.deepEqual(await back({}), ["overview/start"], "opened any other way: Get started, as before");
  if (!had) delete globalThis.requestAnimationFrame;
});
