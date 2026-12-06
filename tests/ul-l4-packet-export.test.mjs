// tests/ul-l4-packet-export.test.mjs -- usability findings p12-12 and p12-03 (2026-11-26).
// If something happens to us: "Ready to print" only when every part is filled in; until the packet is worth printing
// (who to call, and the papers or the accounts: compute.js readyOf) the one filled button is the next part to fill in and
// the print stays, outlined. Export: an empty plan shows one sentence and one filled way to start, no dead download; a plan
// with some lists shows those first with their download and gathers the empty ones in one shut part.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, headlineOf, readyOf, nextOf } from "../modules/reports/if-something-happens/compute.js";
import { compute as exportCompute, datasetCsv } from "../modules/reports/export/compute.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { widowPlan } from "../qa/fixtures/widow-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";

const T = "2026-11-13";
const { FakeElement, textOf } = await import("../qa/fixtures/fake-dom.mjs");
const ui = await import("../core/ui/dom.js");
const fmt = await import("../core/format.js");
const packetView = await import("../modules/reports/if-something-happens/view.js");
const exportView = await import("../modules/reports/export/view.js");

function draw(render, id, plan0) {
  const plan = migrate(structuredClone(plan0));
  const saved = [];
  const root = new FakeElement("main");
  render(root, { ui, fmt: { ...fmt, today: () => T }, plan, route: { group: "reports", id, rest: [], query: {} }, module: { group: "reports", id },
    store: { get: () => plan, update: (fn) => { const d = structuredClone(plan); fn(d); saved.push(d); } }, redraw: () => {} });
  return { root, saved };
}
const all_ = (el) => [el, ...el.all()];
const hidden = (n) => { for (let a = n; a; a = a.parentNode) if (a.hidden) return true; return false; };
const shut = (n) => { for (let a = n.parentNode; a; a = a.parentNode) if (a.tagName === "DETAILS" && !a.hasAttribute("open")) return true; return false; };
const buttons = (root) => all_(root).filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && e.getAttribute("type") !== "submit" && !hidden(e) && !shut(e));
const filled = (root) => buttons(root).filter((e) => !/secondary|chip|danger/.test(e.className)).map((e) => textOf(e));
const outlined = (root) => buttons(root).filter((e) => /secondary/.test(e.className)).map((e) => textOf(e));
function seen(el) {
  const walk = (n) => (n.data !== undefined ? n.data : n.hidden ? "" : n.tagName === "DETAILS" && !n.hasAttribute("open") ? walk(n.childNodes.find((c) => c.tagName === "SUMMARY") ?? { data: "" }) : n.tagName === "STYLE" ? "" : n.childNodes.map(walk).join(" "));
  return walk(el).replace(/\s+/g, " ").trim();
}

// ---------------------------------------------------------------- the packet's states
const contacts = [{ id: "k-1", role: "emergency", name: "Dee", firm: "", phone: "555-0100", email: "", notes: "", accountIds: [], policyIds: [], last4: {} }];
function allFive() {
  const p = familyPlan(T);
  p.contacts = structuredClone(contacts);
  p.papers = [{ key: "taxReturns", where: "Blue box in the attic", copy: "", who: "", none: false, notes: "", updatedAt: T }];
  p.estate.digital = [{ id: "dg-1", kind: "email", name: "Ana's email", access: "legacy", contact: "Bo", notes: "" }];
  p.estate.wishes = { funeral: "A small service", written: "", pets: "", tell: "", letterWhere: "", updatedAt: T };
  return p;
}
const CASES = [
  ["nothing filled", () => emptyPlan(), { filled: 0, ready: false, next: "contacts", head: "One packet your family can use if something happens to you.", main: ["Start with who to call ›"], quiet: [] }],
  ["one part (the accounts)", () => familyPlan(T), { filled: 1, ready: false, next: "contacts", head: "1 of 5 parts filled in", main: ["Start with who to call ›"], quiet: ["Print what is filled in so far"] }],
  ["one part (who to call)", () => Object.assign(emptyPlan(), { contacts: structuredClone(contacts) }), { filled: 1, ready: false, next: "papers", head: "1 of 5 parts filled in", main: ["Next: where the papers are ›"], quiet: ["Print what is filled in so far"] }],
  ["two parts that make it useful", () => Object.assign(familyPlan(T), { contacts: structuredClone(contacts) }), { filled: 2, ready: true, next: null, head: "2 of 5 parts filled in", main: ["Print the packet"], quiet: [] }],
  ["all but one", () => { const p = allFive(); delete p.estate.wishes; return p; }, { filled: 4, ready: true, next: null, head: "4 of 5 parts filled in", main: ["Print the packet"], quiet: [] }],
  ["all five", allFive, { filled: 5, ready: true, next: null, head: "Ready to print: all 5 parts filled in", main: ["Print the packet"], quiet: [] }],
  ["one adult", () => widowPlan(), { ready: false, next: "contacts", main: ["Start with who to call ›"] }],
  ["a couple", () => retiredCouplePlan(), { ready: false, next: "contacts", main: ["Start with who to call ›"] }],
];
for (const [name, make, want] of CASES) {
  test(`packet, ${name}: the headline counts, and one filled button is the next part or the print`, () => {
    const d = compute(migrate(make()), { today: T });
    if (want.filled !== undefined) assert.equal(d.filled, want.filled);
    assert.equal(readyOf(d), want.ready);
    assert.equal(nextOf(d)?.key ?? null, want.next);
    if (want.head) assert.equal(headlineOf(d), want.head);
    if (d.filled < d.total) assert.ok(!headlineOf(d).includes("Ready to print"), "never 'Ready to print' while a part is empty");
    const { root } = draw(packetView.render, "if-something-happens", make());
    assert.deepEqual(filled(root), want.main, "one filled button");
    if (want.quiet) assert.deepEqual(outlined(root).filter((t) => /^Print/.test(t)), want.quiet);
    // the print of a partly filled packet is never hidden; the empty plan has nothing to print
    if (!d.empty) assert.ok(buttons(root).some((b) => /^Print/.test(textOf(b))), "a filled-in part can always be printed");
    // the printed sheet holds every part, whatever is filled in
    const sheet = all_(root).find((e) => /\brp-sheet\b/.test(e.className ?? ""));
    for (const g of d.groups) assert.ok(textOf(sheet).includes(g.title), `the sheet holds ${g.title}`);
    if (nextOf(d)) assert.equal(buttons(root).find((b) => textOf(b) === nextOf(d).label).getAttribute("href"), nextOf(d).href);
  });
}

test("packet: readyOf and nextOf are pure and agree with every group's own filled", () => {
  const d = compute(migrate(allFive()), { today: T });
  const before = JSON.stringify(d);
  readyOf(d); nextOf(d);
  assert.equal(JSON.stringify(d), before);
});

// ---------------------------------------------------------------- Export
test("export, empty plan: the sentence and one filled way to start; no dead download; the rest one quiet tap away", () => {
  const { root, saved } = draw(exportView.render, "export", emptyPlan());
  const t = seen(root);
  assert.match(t, /There is nothing to export yet: start with your accounts on the Net worth page\. Add your accounts ›/);
  assert.deepEqual(filled(root), ["Add your accounts ›"]);
  assert.equal(buttons(root).find((b) => textOf(b) === "Add your accounts ›").getAttribute("href"), "#/balance/net-worth");
  assert.ok(!t.includes("Download CSV"), "no dead button on the first view");
  assert.ok(!/\d+ columns/.test(t), "'N columns' is off the first view");
  assert.ok(!all_(root).some((e) => e.tagName === "BUTTON" && e.hasAttribute("disabled")), "no dead button anywhere");
  const fold = all_(root).find((e) => e.tagName === "DETAILS" && e.dataset.part === "empty");
  assert.ok(fold && !fold.hasAttribute("open"), "shut");
  assert.match(textOf(fold.querySelector("summary")), /What you could export later\s+11 lists/);
  assert.ok(textOf(fold).includes("Accounts") && textOf(fold).includes("Life timeline"), "every list waits inside");
  assert.ok(textOf(fold).includes("Download the plan (JSON)"), "the whole plan still downloads");
  const words = t.split(" ").filter((w) => /[A-Za-z0-9]/.test(w)).length;
  assert.ok(words < 100, `${words} words on the empty plan's first view`);
  fold.open = true; fold.dispatch?.("toggle");
  assert.equal(saved.length, 0, "opening the part writes nothing");
});

test("export, some lists: those first with their download; the empty ones in one shut part; every list with rows still downloads", () => {
  const p = widowPlan();
  const d = exportCompute(migrate(structuredClone(p)), { today: T });
  const full = d.datasets.filter((x) => x.rows), none = d.datasets.filter((x) => !x.rows);
  assert.ok(full.length && none.length, "a plan with some lists and some empty");
  const { root } = draw(exportView.render, "export", p);
  const t = seen(root);
  assert.ok(!/\d+ columns/.test(t), "'N columns' is off the first view");
  for (const x of full) assert.ok(t.includes(x.title), `${x.title} on the first view`);
  const csv = buttons(root).filter((b) => textOf(b) === "Download CSV");
  assert.equal(csv.length, full.length, "one download per list with rows, none dead");
  assert.ok(!all_(root).some((e) => e.tagName === "BUTTON" && e.hasAttribute("disabled")));
  for (const x of full) assert.ok(datasetCsv(migrate(structuredClone(p)), x.id, T).split("\r\n").length > 2);
  const fold = all_(root).find((e) => e.tagName === "DETAILS" && e.dataset.part === "empty");
  assert.equal(textOf(fold.querySelector("summary")).replace(/\s+/g, " ").replace(" ›", "").trim(), `Empty lists ${none.length} list${none.length === 1 ? "" : "s"}`);
  for (const x of none) assert.ok(textOf(fold).includes(x.title));
  assert.ok(t.includes("Download the plan (JSON)"), "the whole plan on the first view");
  assert.deepEqual(filled(root), [], "no filled button: every download is outlined, as before");
});

test("export, the family: every table with rows is there; a shut part only for three or more empty lists", () => {
  const p = familyPlan(T);
  const d = exportCompute(migrate(structuredClone(p)), { today: T });
  const { root } = draw(exportView.render, "export", p);
  for (const x of d.datasets.filter((y) => y.rows)) assert.ok(seen(root).includes(x.title));
  assert.equal(all_(root).some((e) => e.tagName === "DETAILS" && e.dataset.part === "empty"), d.datasets.filter((x) => !x.rows).length >= 3);
});
