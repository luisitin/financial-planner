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
