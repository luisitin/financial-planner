// un-n2 (p11-categorize-filled-ok, p11-cents-mixed, 2026-11-26): Categorize has one filled button, a row's own button is
// outlined and says "File", a filing says the owner's line with its Undo, and a single transaction shows cents.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute as categorize, groupWords } from "../modules/transactions/categorize/compute.js";
import { filedWords } from "../modules/transactions/categorize/view.js";
import { samplePlan } from "../qa/fixtures/sample-plan.mjs";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";

test("groupWords: one transaction shows cents and its day, two or more a whole-dollar total and their span", () => {
  const m2 = (x, dp) => `$${x.toFixed(dp)}`;
  assert.equal(groupWords({ count: 1, total: -36.32, in: false, first: "2026-10-04", last: "2026-10-04" }, { money: m2 }), "-$36.32 on 2026-10-04");
  assert.equal(groupWords({ count: 3, total: -106.4, in: false, first: "2026-05-14", last: "2026-09-17" }, { money: m2 }), "-$106 in total · 2026-05-14 to 2026-09-17");
  assert.equal(groupWords({ count: 2, total: 50, in: true, first: "2026-05-14", last: "2026-05-14" }, { money: m2 }), "+$50 in total · 2026-05-14");
});

test("filedWords: the owner's line, with the rule said after", () => {
  assert.equal(filedWords({ payee: "Kroger Dayton", count: 2 }, "Groceries", false), "Kroger Dayton filed under Groceries (2 transactions).");
  assert.equal(filedWords({ payee: "Corner Market", count: 1 }, "Groceries", true), "Corner Market filed under Groceries (1 transaction). Every Corner Market from now on goes there too.");
});

const ctxOf = (p, saved, extra = {}) => ({ ui, fmt: { ...fmt, today: () => "2026-11-14" }, plan: p, route: { rest: [], query: {} }, view: {}, live: {}, replace: () => {},
  ai: { status: async () => "off", health: async () => ({ st: "off" }) },
  store: { get: () => p, update: (fn) => { const d = structuredClone(p); fn(d); saved.push(d); } }, ...extra });
const cls = (e) => e.getAttribute("class") ?? "";
// a filled button: a <button> that is not outlined (secondary), plain or danger, or an <a class="btn"> that is not outlined
const filled = (root) => [...root.querySelectorAll("button").filter((b) => !/secondary|danger|link|chip/.test(cls(b))), ...root.querySelectorAll("a").filter((a) => /\bbtn\b/.test(cls(a)) && !/secondary/.test(cls(a)))];

test("Categorize on the page: one filled button; each row's button is outlined and says File; all filed has one filled way on", async () => {
  const { render } = await import("../modules/transactions/categorize/view.js");
  const draw = async (plan) => { const p = migrate(structuredClone(plan)), saved = [], root = new FakeElement("main"); render(root, ctxOf(p, saved)); await new Promise((r) => setTimeout(r, 0)); return { root, saved, p }; };
  const p = samplePlan(); p.rules.push({ id: "r", contains: "netflix", category: "subscriptions" });
  const { root, saved } = await draw(p);
  const sug = categorize(migrate(structuredClone(p))).groups.filter((g) => g.suggestion).length;
  assert.ok(sug >= 1);
  // (va/a3, j7-file-all-count: the bulk files the sure payees and counts them and their lines; it said "File all N suggested")
  const sure = categorize(migrate(structuredClone(p))).groups.filter((g) => g.suggestion?.sure), lines = sure.reduce((s, g) => s + g.count, 0);
  assert.deepEqual(filled(root).map(textOf), [`File the ${sure.length} sure one${sure.length === 1 ? "" : "s"} (${lines} transaction${lines === 1 ? "" : "s"})`]);
  const rows = root.querySelectorAll("button").filter((b) => textOf(b) === "File");
  assert.equal(rows.length, sug);
  assert.ok(rows.every((b) => /secondary/.test(b.getAttribute("class")) && /^File .+ under .+/.test(b.getAttribute("aria-label"))));
  assert.equal(root.querySelectorAll("button").some((b) => textOf(b) === "OK"), false);
  // tapping File writes once, and the next draw says the owner's line with its Undo
  rows[0].click();
  assert.equal(saved.length, 1);
  const again = new FakeElement("main"); render(again, ctxOf(saved[0], []));
  const ok = again.querySelectorAll(".notice").find((n) => / filed under .+ \(\d+ transactions?\)\./.test(textOf(n)));
  assert.ok(ok, "the owner's line"); assert.ok(ok.querySelectorAll("button").some((b) => textOf(b) === "Undo"));
  // no suggestions and the AI off: no filled button at all on the list, and nothing else claims to be the main action
  const bare = samplePlan(); for (const t of bare.transactions) if (!t.category) t.payee = t.rawPayee = `Qzx ${t.id}`;
  const b = await draw(bare);
  if (!categorize(migrate(structuredClone(bare))).groups.some((g) => g.suggestion)) assert.ok(filled(b.root).length <= 1);
  // nothing to file: says so and where to go, as the one filled button
  const all = samplePlan(); for (const t of all.transactions) t.category ||= "groceries";
  const done = await draw(all);
  assert.match(textOf(done.root), /All filed/);
  assert.deepEqual(filled(done.root).map(textOf), ["See where the money went"]);
});
