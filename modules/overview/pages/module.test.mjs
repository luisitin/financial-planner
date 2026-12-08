import { test } from "node:test";
import assert from "node:assert/strict";
import { compute } from "./compute.js";
import { emptyPlan } from "../../../core/schema/migrate.js";

test("all-pages flags noted pages", () => {
  const p = emptyPlan();
  p.pageNotes["retirement/monte-carlo"] = "show me the fan chart";
  assert.ok(compute(p).noted.has("retirement/monte-carlo"));
  assert.equal(compute(emptyPlan()).noted.size, 0);
});

// vc-c2: the topics first (topicRows), with the real manifests and topics, as the household's view offers them
import { topicRows, andList } from "./compute.js";
import { GROUPS } from "../../../core/groups.js";
import registry from "../../registry.js";

test("topicRows: own pages counted once, `also` first in `like`, All pages left out; andList joins plainly", async () => {
  const pages = [];
  for (const r of registry) { const m = (await r.load()).default; if (m.status !== "planned" && !m.placeholder && !m.builderOnly && m.enabledByDefault !== false) pages.push(m); }
  const rows = topicRows(pages, GROUPS, "overview/pages", (m) => m.status !== "planned");
  const debt = rows.find((r) => r.id === "debt");
  assert.deepEqual(debt.like, ["Debts", "Pay off debts", "Mortgage"]);
  assert.equal(debt.count, pages.filter((m) => m.group === "debt").length, "Debts is counted under Own and owe only");
  assert.equal(debt.ready, debt.count);
  const ov = rows.find((r) => r.id === "overview");
  assert.deepEqual(ov.like.slice(0, 2), ["Dashboard", "Your plan"]);
  assert.ok(!ov.like.includes("All pages"));
  assert.equal(rows.reduce((n, r) => n + r.count, 0), pages.length, "every page in exactly one topic");
  assert.deepEqual(rows.map((r) => r.id), GROUPS.map((g) => g.id).filter((id) => pages.some((m) => m.group === id)), "GROUPS order");
  assert.equal(topicRows(pages, GROUPS, "overview/pages", () => false).find((r) => r.id === "debt").like[0], "Pay off debts", "an `also` page that is not ready is not listed first");
  assert.deepEqual(topicRows([], GROUPS), []);
  assert.equal(andList(["A"]), "A");
  assert.equal(andList(["A", "B"]), "A and B");
  assert.equal(andList(["A", "B", "C"]), "A, B and C");
  // a title that ends in a question mark goes last: no comma after the mark (it read "Will the money last?, Retirement contributions and ...")
  assert.equal(andList(["Will the money last?", "Retirement contributions", "Social Security"]), "Retirement contributions, Social Security and Will the money last?");
  const ret = rows.find((r) => r.id === "retirement");
  assert.ok(!/[?!],/.test(andList(ret.like)), andList(ret.like));
});
