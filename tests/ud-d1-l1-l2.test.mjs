// tests/ud-d1-l1-l2.test.mjs -- usability batch ud, track d1, items the lead added on 2026-11-29 (fix round 2026-11-30): L1, the
// debt guide's first step on Debts with its own short form; L2, no page outside What to do with spare money names it by its old
// title "Next best action".
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import registry from "../modules/registry.js";

const TD = "2026-11-11";
const empty = () => migrate(emptyPlan());
const MODS = [];
for (const e of registry) MODS.push((await e.load()).default);

test("L1: the debt guide's first step opens Debts with its own short form, and turns done when a debt is added there", async () => {
  const { JOURNEYS, debtAccounts } = await import("../modules/overview/guide/journeys.js");
  const fs = await import("node:fs");
  const step = JOURNEYS.find((j) => j.id === "debt").steps.find((s) => s.key === "add");
  assert.equal(step.page, "balance/liabilities");
  assert.equal(step.ask, "Pick the kind, type what you owe, what you pay a month and the rate, then tap Add it (if debts are listed already, tap + Add another debt first).");
  const view = fs.readFileSync(new URL("../modules/balance/liabilities/view.js", import.meta.url), "utf8");
  for (const w of ['submitLabel: "Add it"', '"+ Add another debt"', '"What kind"']) assert.ok(view.includes(w), `Debts draws ${w}`);
  assert.equal(step.target, "What kind");
  // a debt added on Debts is a liability account: the step's own check sees it
  const { addDebt } = await import("../modules/balance/liabilities/add-debt.js");
  const p = empty();
  assert.equal(step.check(p), false);
  addDebt(p, { accountId: "a1", debtId: "d1", type: "credit", name: "Card", owed: 2000, rate: 22.9, minPayment: 60, guess: {} }, TD);
  assert.equal(debtAccounts(p).length, 1);
  assert.equal(step.check(p), true);
});

test("L2: no compute or view outside What to do with spare money names it 'Next best action' on screen (comments aside)", async () => {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const root = new URL("../", import.meta.url).pathname;
  const files = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (/(^|\/)(compute|view)\.js$/.test(f)) files.push(f); } };
  walk(path.join(root, "modules")); walk(path.join(root, "core"));
  // a line's code without its comments: whole comment lines, block comments and a trailing "// ..." after code
  const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((l) => !/^\s*(\/\/|\*)/.test(l)).map((l) => l.replace(/\s\/\/\s.*$/, "")).join("\n");
  const hits = files.filter((f) => !f.includes(`${path.sep}next-best-action${path.sep}`)).filter((f) => /Next best action/.test(code(fs.readFileSync(f, "utf8"))));
  assert.deepEqual(hits.map((f) => path.relative(root, f)), []);
  const nba = MODS.find((m) => m.group === "overview" && m.id === "next-best-action");
  const { SPARE_PAGE } = await import("../modules/overview/health-score/compute.js");
  assert.equal(SPARE_PAGE, nba.title, "the health score names the page by its own title");
});
