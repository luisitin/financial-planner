// tests/ue-e1-remove-undo.test.mjs -- usability batch ue, track e1 "Remove with Undo, everywhere" (2026-11-26 review: j2-F14,
// p2-remove-browser-dialog-no-undo, p5-remove-native-confirm, p6-native-confirm, p10-02, p11-native-confirm,
// p11-categorize-no-undo, p13-erase-copy). (1) the kit's ui.removeWithUndo; (2) every converted page, driven in the stand-in
// document with a live store: tap its Remove (or bulk action), no pop-up is asked, the plan changed, the green line names
// what went and carries an Undo, the Undo puts the plan back deep-equal to before (meta aside), and the line after says so;
// (3) the views keep ui.confirm only for what an Undo cannot put back. No compute.js changed in this track.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { withBankLines } from "../qa/fixtures/bank-lines.mjs";

const T = "2026-11-29";
const ROOT = new URL("../", import.meta.url);
const strip = (p) => { const c = structuredClone(p); delete c.meta; return c; };

// ---- (1) the helper ------------------------------------------------------------------------------------------------------
const storeOf = (initial) => { let plan = initial; return { get: () => plan, update(fn) { const next = structuredClone(plan); fn(next); plan = next; } }; };
const goals = () => ({ meta: { rev: "a" }, goals: [{ id: "g1", name: "Replace Bo's car", target: 18000 }, { id: "g2", name: "Trip to the lake", target: 2400 }, { id: "g3", name: "New roof", target: 12000 }] });
test("removeWithUndo: the thing goes at once; the line names it; Undo puts the plan back deep-equal, at the same place", () => {
  const st = storeOf(goals()), before = strip(st.get());
  const gone = ui.removeWithUndo(st, (d) => { d.goals = d.goals.filter((g) => g.id !== "g2"); }, "Trip to the lake");
  assert.equal(gone.text, "Trip to the lake removed.");
  assert.equal(gone.back, "Trip to the lake is back.");
  assert.deepEqual(st.get().goals.map((g) => g.id), ["g1", "g3"]);
  assert.deepEqual(gone.undo(), { done: 1, kept: 0 });
  assert.deepEqual(strip(st.get()), before);
  assert.deepEqual(gone.undo(), { done: 0, kept: 0 }, "Undo works once");
  assert.deepEqual(strip(st.get()), before);
});
test("removeWithUndo: a tap that took nothing out gives no line (null)", () => {
  const st = storeOf(goals());
  assert.equal(ui.removeWithUndo(st, (d) => { d.goals = d.goals.filter((g) => g.id !== "nope"); }, "Nothing"), null);
});
test("removeWithUndo: the page's own words; the green line has one outlined Undo, and the words after it reach the page", () => {
  const st = storeOf(goals()), before = strip(st.get());
  const gone = ui.removeWithUndo(st, (d) => { d.goals.shift(); }, "Replace Bo's car", { text: "Replace Bo's car removed: $18,000 goal.", back: "Replace Bo's car is back, as before." });
  let heard = null;
  const n = gone.notice((t) => { heard = t; });
  assert.ok(n.classList.contains("notice") && n.classList.contains("ok"));
  assert.match(textOf(n), /^Replace Bo's car removed: \$18,000 goal\./);
  const b = n.querySelectorAll("button");
  assert.equal(b.length, 1);
  assert.equal(b[0].textContent, "Undo");
  assert.ok(b[0].classList.contains("secondary"), "outlined");
  b[0].click();
  assert.equal(heard, "Replace Bo's car is back, as before.");
  assert.deepEqual(strip(st.get()), before);
  b[0].click();   // a second tap does nothing
  assert.deepEqual(strip(st.get()), before);
});
test("removeWithUndo: a later change to the same thing is kept, and the words after say so", () => {
  const st = storeOf(goals());
  const gone = ui.removeWithUndo(st, (d) => { d.goals = d.goals.filter((g) => g.id !== "g1"); }, "Replace Bo's car");
  st.update((d) => { d.goals.unshift({ id: "g1", name: "Replace Bo's car", target: 20000 }); });   // put back by hand meanwhile
  let heard = null;
  gone.opts((t) => { heard = t; }).undone(gone.undo());
  assert.match(heard, /^Nothing to put back/);
  assert.equal(st.get().goals[0].target, 20000);
});

// ---- (2) every converted page -------------------------------------------------------------------------------------------
FakeElement.prototype.reset ??= function () {};
if (!("parentElement" in FakeElement.prototype)) Object.defineProperty(FakeElement.prototype, "parentElement", { get() { return this.parentNode instanceof FakeElement ? this.parentNode : null; } });
FakeElement.prototype.insertAdjacentElement ??= function (where, el) { if (where === "afterend") this.after(el); else if (where === "beforebegin") this.before(el); else this.append(el); return el; };

/** A page with a live store: draw() renders it on the plan as it stands now (the shell's redraw after an update). */
export function live(page, plan0, { backend = "local", query = {} } = {}) {
  const st = { plan: migrate(structuredClone(plan0)) };
  const asked = [];
  const store = { get: () => st.plan, update: (fn) => { const c = structuredClone(st.plan); fn(c); st.plan = c; }, backend: () => backend, sandbox: () => true, syncState: () => ({ state: "local" }), replace() {}, eraseDevice() {} };
  const kit = { ...ui, confirm: (q) => { asked.push(q); return true; } };
  const ai = { settings: async () => ({}), status: async () => "unreachable", models: async () => [], chat: async () => { throw new Error("no AI"); }, set() {}, planSummary: () => "" };
  let V = null;
  const draw = async () => {
    V ??= await import(new URL(`modules/${page}/view.js`, ROOT));
    const root = new FakeElement("main");
    const ctx = { ui: kit, fmt: { ...fmt, today: () => T }, plan: st.plan, store, route: { group: page.split("/")[0], id: page.split("/")[1], rest: [], query }, modules: new Map(), go() {}, announce() {}, layer: () => () => {}, back: () => false, redraw() {},
      computeOf: () => null, computeRemote: async () => null, api: { base: () => "", ready: () => Promise.resolve(false), headers: () => ({}) }, ai, features: { enabled: () => true, set() {}, sourceOf: () => "default", overrides: {} },
      view: { build: false }, live: { ai: false }, shown: () => true, isReady: () => true, guess: () => null, openSearch() {}, cameFrom: () => null, replace() {}, module: { group: page.split("/")[0], id: page.split("/")[1] } };
    await V.render(root, ctx);
    await new Promise((r) => setTimeout(r, 0));
    return root;
  };
  return { st, asked, draw };
}
const buttons = (root) => root.all().filter((e) => e.tagName === "BUTTON");
export const byText = (root, want) => {
  const ok = (e) => (want instanceof RegExp ? want.test(textOf(e)) : textOf(e).trim() === want);
  return buttons(root).find(ok) ?? root.all().find((e) => (e.getAttribute("role") === "button" || e.tagName === "A") && ok(e));
};
/** Tap a row that holds these words (a list row the page opens a form under, or its Edit). */
export const rowWith = (root, words) => root.all().find((e) => (e.getAttribute("role") === "button" || e.tagName === "LI" || e.tagName === "TR") && textOf(e).includes(words) && (e.getAttribute("role") === "button" || e.listeners?.click?.length))
  ?? null;

/**
 * One removal and its Undo on a page: open (taps, in order: { row: words } | { button: words } | fn(root)), tap `remove`,
 * then the green line that starts with `said` and its Undo. Returns what the test checks.
 */
export async function removeAndUndo({ page, plan, open = [], remove, said, back, backend, query, changed }) {
  const L = live(page, plan, { backend, query });
  const before = strip(L.st.plan);
  let root = await L.draw();
  for (const step of open) {
    const el = typeof step === "function" ? step(root) : step.row ? rowWith(root, step.row) : byText(root, step.button);
    assert.ok(el, `${page}: could not find ${JSON.stringify(step)} to open`);
    el.click();
    if (step.redraw) root = await L.draw();
  }
  const b = typeof remove === "function" ? remove(root) : byText(root, remove);
  assert.ok(b, `${page}: no "${remove}" button`);
  b.click();
  assert.deepEqual(L.asked, [], `${page}: no browser pop-up`);
  assert.notDeepEqual(strip(L.st.plan), before, `${page}: taken out at once`);
  changed?.(L.st.plan);
  root = await L.draw();
  const note = root.all().find((e) => e.classList.contains("notice") && e.classList.contains("ok") && (said instanceof RegExp ? said.test(textOf(e)) : textOf(e).startsWith(said)));
  assert.ok(note, `${page}: the green line "${said}" (saw: ${root.all().filter((e) => e.classList.contains("notice")).map(textOf).join(" | ")})`);
  const undo = note.querySelectorAll("button").find((x) => textOf(x) === "Undo");
  assert.ok(undo, `${page}: the green line has an Undo`);
  undo.click();
  assert.deepEqual(strip(L.st.plan), before, `${page}: the plan after Undo is the plan before`);
  root = await L.draw();
  if (back) assert.ok(textOf(root).includes(back), `${page}: after Undo it says "${back}" (page says: ${root.all().filter((e) => e.classList.contains("notice")).map(textOf).join(" | ")})`);
  return { root, L };
}

// ---- (2a) Transactions (p11-native-confirm, p11-categorize-no-undo) ------------------------------------------------------
const bank = () => withBankLines(familyPlan(T));
const withRule = () => { const p = bank(); p.rules = [{ id: "r1", contains: "corner market", category: "groceries", payee: "Corner Market" }, { id: "r2", contains: "city transit", category: "transportation" }]; return p; };
const withCategory = () => { const p = bank(); p.categories = [...(p.categories ?? []), { id: "coffee", label: "Coffee", icon: "☕", kind: "expense", essential: false }]; p.transactions[3].category = "coffee"; p.transactions[4].category = "coffee"; return p; };
const withImport = () => {
  const p = bank();
  p.imports = [{ id: "im1", at: "2026-11-02T10:00:00Z", accountId: p.transactions[0].accountId, fileName: "checking-oct.csv", added: 3, skipped: 0 }];
  for (const t of p.transactions.slice(0, 3)) t.importId = "im1";
  return p;
};
const withStatement = () => { const p = withImport(); p.imports[0].method = "text"; return p; };
const withCopy = () => { const p = bank(); const t = p.transactions.find((x) => x.payee === "Green Cart Grocery"); p.transactions.push({ ...structuredClone(t), id: "copy-1" }); return p; };
const withPair = () => {
  const p = bank();
  const chk = p.transactions.find((t) => t.payee === "Payroll Deposit").accountId, card = p.transactions.find((t) => t.payee === "Payment Thank You").accountId;
  p.transactions.push({ id: "tp-1", date: "2026-10-27", amount: -250, payee: "Move to card", rawPayee: "MOVE", accountId: chk, category: "", tags: [] }, { id: "tp-2", date: "2026-10-27", amount: 250, payee: "Money in", rawPayee: "IN", accountId: card, category: "", tags: [] });
  return p;
};
const withCheck = () => {
  const p = bank(), acct = p.transactions[0].accountId;
  p.reconciliations = [{ id: "rc1", accountId: acct, from: "2026-09-01", to: "2026-09-30", startBalance: 2500, endBalance: 2710.5, at: "2026-10-03" }];
  return p;
};

export const CASES = [
  { page: "transactions/ledger", plan: bank, open: [{ row: "Green Cart Grocery" }], remove: "Delete this transaction", said: /^Deleted Green Cart Grocery, \$[\d,.]+ on \d\d?\/\d\d?\/2026\./, back: "Green Cart Grocery is back." },
  { page: "transactions/rules", plan: withRule, open: [{ row: "corner market" }], remove: "Remove this rule", said: "Removed the rule for “corner market”. Transactions it already filed keep their category.", back: "The rule for “corner market” is back." },
  { page: "transactions/categories", plan: withCategory, open: [{ row: "Coffee" }], remove: "Remove Coffee", said: "Coffee removed. The 2 transactions that used it have no category now.", back: "Coffee is back, as before." },
  { page: "transactions/categorize", plan: bank, remove: (root) => root.all().find((e) => e.tagName === "SELECT" && /Category for/.test(e.getAttribute("aria-label") ?? "")) && { click() { const s = root.all().find((e) => e.tagName === "SELECT" && /Category for/.test(e.getAttribute("aria-label") ?? "")); s.value = "groceries"; s.dispatch("change", { target: { value: "groceries" } }); } },
    said: /^Filed under Groceries: \d+ transactions? from .+\. Every .+ from now on goes there too\./, back: "is back on the list to file, and the rule is gone." },
  { page: "transactions/import", plan: withImport, remove: "Remove", said: "Removed the 3 transactions from checking-oct.csv.", back: "checking-oct.csv is back, with its 3 transactions." },
  { page: "transactions/statements", plan: withStatement, backend: "server", remove: "Remove", said: "Removed the 3 transactions from checking-oct.csv.", back: "checking-oct.csv is back, with its 3 transactions." },
  { page: "transactions/duplicates", plan: withCopy, remove: "Remove the copy", said: /^Removed the copy: Green Cart Grocery/, back: "The copy is back, as before." },
  { page: "transactions/transfers", plan: withPair, remove: "Link", said: /^Linked: \$250\.00 from /, back: "Not linked, as before." },
  { page: "transactions/reconcile", plan: withCheck, remove: "Remove", said: /^Removed the check of .+'s statement from /, back: "statement is back." },
];

for (const c of CASES) test(`${c.page}: ${typeof c.remove === "string" ? c.remove : "the tap"} happens at once (no pop-up); its green line has an Undo that puts the plan back exactly`, async () => {
  await removeAndUndo({ ...c, plan: c.plan() });
});

// ---- (3) a confirm only for what an Undo cannot put back ----------------------------------------------------------------
// every page of this track: the view source calls ui.confirm only in the places listed here (whole-plan replacements)
const PAGES = ["transactions/categorize", "transactions/categories", "transactions/ledger", "transactions/rules", "transactions/import", "transactions/duplicates", "transactions/transfers", "transactions/reconcile", "transactions/statements"];
const CONFIRM_KEPT = {};
for (const page of PAGES) test(`${page}: the view asks no pop-up question for taking one thing out`, () => {
  const src = fs.readFileSync(new URL(`modules/${page}/view.js`, ROOT), "utf8");
  const calls = (src.match(/\bui\.confirm\(|\bwindow\.confirm\(|(?<![.\w])confirm\(/g) ?? []).length;
  assert.equal(calls, CONFIRM_KEPT[page] ?? 0, `${page}: ${calls} confirm call(s)`);
});
