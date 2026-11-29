// tests/ud-d3-overview.test.mjs -- usability batch ud, track d3 (2026-11-26): Overview's other pages lead with the answer and
// one action. The behaviour each item changed, and the proof that no figure moved.
import { test } from "node:test";
import assert from "node:assert/strict";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";

const T = "2026-11-26";

// ---------------------------------------------------------------- p1-12: the check-in saves today's totals itself
test("p1-12: saveTotals writes what Net worth's own button writes, and Undo puts the plan back exactly", async () => {
  const { saveTotals, totalsBefore, putTotalsBack, totalsNow } = await import("../modules/overview/monthly-review/compute.js");
  const { compute: nwOf } = await import("../modules/balance/net-worth/compute.js");
  const { snapshotOf, keepSnapshot } = await import("../modules/balance/net-worth/path.js");
  const plan = familyPlan(T), start = JSON.stringify(plan);
  // what modules/balance/net-worth/view.js does on "Save today's totals"
  const byNetWorth = structuredClone(plan), d = nwOf(byNetWorth, { today: T }), path = snapshotOf(byNetWorth, T);
  keepSnapshot(byNetWorth, path);
  byNetWorth.netWorthHistory = (byNetWorth.netWorthHistory ?? []).filter((h) => h.date !== T);
  byNetWorth.netWorthHistory.push({ date: T, assets: d.assets, liabilities: d.liabilities, netWorth: d.netWorth });
  for (const a of byNetWorth.accounts ?? []) { a.history = (a.history ?? []).filter((h) => h.date !== T); a.history.push({ date: T, balance: Number(a.balance) || 0 }); }
  const here = structuredClone(plan), before = totalsBefore(here);
  assert.equal(saveTotals(here, T).netWorth, totalsNow(plan, T));
  assert.equal(JSON.stringify(here), JSON.stringify(byNetWorth));
  putTotalsBack(here, before);
  assert.equal(JSON.stringify(here), start);
});

test("p1-12: the step says today's totals only; once saved it is done", async () => {
  const { compute, saveTotals } = await import("../modules/overview/monthly-review/compute.js");
  const plan = familyPlan(T);
  const st = compute(plan, { today: T }).steps.find((s) => s.id === "net-worth");
  assert.match(st.detail, /^Today's totals: \$287,100\.$/);
  saveTotals(plan, T);
  assert.equal(compute(plan, { today: T }).steps.find((s) => s.id === "net-worth").status, "done");
});

// ---------------------------------------------------------------- p1-13: the check-in's words
test("p1-13: the steps in plain words; '(optional)' in the line; 'Your October check-in' with 'check-in' kept whole; months labelled, older first", async () => {
  const { compute } = await import("../modules/overview/monthly-review/compute.js");
  const d = compute(familyPlan(T), { today: T });
  const titles = Object.fromEntries(d.steps.map((s) => [s.id, s.title]));
  assert.equal(titles.import, "Add this month's bank file");
  assert.equal(titles.file, "Sort the new transactions");
  assert.equal(titles.budget, "Compare spending with your budget");
  const { text, html } = await drawCheckIn(familyPlan(T));
  assert.match(text, /Your October check-in/);
  assert.match(html, /<span class="mr-nowrap">check-in<\/span>/);
  assert.match(text, /Add this month's bank file \(optional\)/);
  assert.match(text, /Which month October November/);
  assert.doesNotMatch(text, /October 2026 check-in/);
  // p1-24: a done step is the green tick and the small word "Done"
  assert.match(text, /Update the balances Done All 10 balances/);
});

async function drawCheckIn(plan, today = T) {
  const { render } = await import("../modules/overview/monthly-review/view.js");
  const fmt = await import("../core/format.js");
  const node = (tag, kids = [], attrs = {}) => { const x = { tag, attrs, kids: [], style: {}, append(...k) { for (const c of k.flat(Infinity)) if (c !== null && c !== undefined && c !== false) x.kids.push(c); }, remove() {}, get textContent() { return x.kids.map((c) => (typeof c === "object" ? c.textContent : String(c))).join(" "); }, get html() { return `<${tag}${attrs.class ? ` class="${attrs.class}"` : ""}>${x.kids.map((c) => (typeof c === "object" ? c.html : String(c))).join("")}</${tag}>`; } }; x.append(...kids); return x; };
  const isAttrs = (a) => a && typeof a === "object" && !Array.isArray(a) && !("kids" in a);
  const ui = { h: (tag, a, ...k) => node(tag, isAttrs(a) ? k : [a, ...k], isAttrs(a) ? a : {}), card: (t, ...k) => node("section", [t ? node("h2", [t]) : null, ...k]), button: (l, fn, a = {}) => node("button", [l], { ...a, onClick: fn }), notice: (lv, t) => node("div", [t], { class: `notice ${lv}` }), row: (...k) => node("div", k, { class: "row" }), field: (l, b) => node("label", [l, b]) };
  const root = node("root");
  render(root, { ui, fmt: { ...fmt, today: () => today }, plan, store: { update() {} }, modules: new Map(), route: { query: {} } });
  return { text: root.textContent.replace(/\s+/g, " "), html: root.html };
}

// ---------------------------------------------------------------- p1-14: Quick answers' rows are question, then answer
test("p1-14: a row of the plan's answers is the question, then the answer in one bold line, with no detail sentence", async () => {
  const { render } = await import("../modules/overview/quick/view.js");
  const src = (await import("node:fs")).readFileSync(new URL("../modules/overview/quick/view.js", import.meta.url), "utf8");
  assert.match(src, /h\("div", \{ class: "t" \}, a\.title\), h\("div", \{ class: "d" \}, h\("span", \{ class: "qk-a" \}, a\.headline\)\)/);
  assert.doesNotMatch(src, /a\.headline\), h\("div", \{ class: "d" \}, h\("span", \{ class: "qk-q" \}/);
  assert.equal(typeof render, "function");
});

// ---------------------------------------------------------------- p1-22, p1-25: Needs attention
test("p1-22: a new phone sees one start on Needs attention; p1-25: the three kinds said once, the pill under the title", async () => {
  const { renderPage } = await import("../qa/fixtures/fake-dom.mjs");
  const { emptyPlan } = await import("../core/schema/migrate.js");
  const modules = new Map([["overview/setup", {}]]);
  const view = new URL("../modules/overview/alerts/view.js", import.meta.url);
  const drawWith = async (plan) => {
    const { render } = await import(view);
    const ui = await import("../core/ui/dom.js"), fmt = await import("../core/format.js");
    const { FakeElement, textOf } = await import("../qa/fixtures/fake-dom.mjs");
    const root = new FakeElement("main");
    render(root, { ui, fmt: { ...fmt, today: () => T }, plan, modules, go() {}, store: { update() {} } });
    return { root, text: textOf(root).replace(/\s+/g, " ") };
  };
  const fresh = await drawWith(emptyPlan());
  assert.match(fresh.text, /Nothing to look at yet Once your plan is set up, anything that needs you shows up here, worst first\. Set up my plan ›/);
  assert.doesNotMatch(fresh.text, /Add your accounts|Enter what comes in/);
  const fam = await drawWith(familyPlan(T));
  assert.match(fam.text, /1 to fix now, 3 to check, 2 for when you have time\. Worst first/);
  assert.equal(typeof renderPage, "function");
});
