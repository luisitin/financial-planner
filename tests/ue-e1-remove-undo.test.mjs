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

// e1-P2: a second removal on the same page keeps the first one's Undo; one Undo puts both back, newest first, once
test("removeWithUndo: two removals in a row are one line and one Undo that puts both back (e1-P2)", () => {
  const st = storeOf(goals()), before = strip(st.get());
  const a = ui.removeWithUndo(st, (d) => { d.goals = d.goals.filter((g) => g.id !== "g1"); }, "Replace Bo's car");
  const b = ui.removeWithUndo(st, (d) => { d.goals = d.goals.filter((g) => g.id !== "g3"); }, "New roof");
  assert.equal(a.text, "Replace Bo's car removed.");
  assert.equal(b.text, "Replace Bo's car and New roof removed.");
  assert.equal(b.back, "Replace Bo's car and New roof are back.");
  let heard = null;
  b.opts((t) => { heard = t; }).undone(b.undo());
  assert.equal(heard, "Replace Bo's car and New roof are back.");
  assert.deepEqual(strip(st.get()), before, "both back, in their places");
  assert.deepEqual(b.undo(), { done: 0, kept: 0 }, "once");
  assert.deepEqual(a.undo(), { done: 0, kept: 0 }, "the first one's Undo was used by the second's");
  // after that a removal starts a new run
  const c = ui.removeWithUndo(st, (d) => { d.goals.pop(); }, "New roof");
  assert.equal(c.text, "New roof removed.");
});
test("removeWithUndo: the page's own words keep their shape when a second removal takes the first along (e1-P1, e1-P2)", () => {
  const st = storeOf(goals()), before = strip(st.get());
  ui.removeWithUndo(st, (d) => { d.goals = d.goals.filter((g) => g.id !== "g1"); }, "visa-nov.csv", { text: "Removed the 2 transactions from visa-nov.csv." });
  const b = ui.removeWithUndo(st, (d) => { d.goals = d.goals.filter((g) => g.id !== "g2"); }, "checking-oct.csv", { text: "Removed the 3 transactions from checking-oct.csv." });
  assert.equal(b.text, "Removed the 3 transactions from checking-oct.csv. Undo also puts back visa-nov.csv.");
  b.undo();
  assert.deepEqual(strip(st.get()), before);
});
test("removeWithUndo: another store (another page's plan) never takes an earlier removal along", () => {
  const s1 = storeOf(goals()), s2 = storeOf(goals());
  ui.removeWithUndo(s1, (d) => { d.goals.shift(); }, "Replace Bo's car");
  const b = ui.removeWithUndo(s2, (d) => { d.goals.shift(); }, "Replace Bo's car");
  assert.equal(b.text, "Replace Bo's car removed.");
  b.undo();
  assert.equal(s1.get().goals.length, 2, "the first store keeps its removal");
});
test("atRow: the line takes the row's place in the list (clamped); no line, the rows as they were; the words after an Undo carry the place (e1-P6)", () => {
  const rows = ["a", "b", "c"].map((t) => ui.h("li", {}, t));
  const line = ui.notice("ok", "b removed.");
  const out = ui.atRow(rows, line, 1);
  assert.deepEqual(out.map((e) => textOf(e)), ["a", "b removed.", "b", "c"]);
  assert.ok(out[1].classList.contains("row-line"));
  assert.equal(ui.atRow(rows, line, 9).length, 4);
  assert.equal(textOf(ui.atRow(rows, line, 9)[3]), "b removed.");
  assert.equal(ui.atRow(rows, null, 1), rows);
  const st = storeOf(goals());
  const gone = ui.removeWithUndo(st, (d) => { d.goals.splice(1, 1); }, "Trip to the lake", { at: { list: "goals", index: 1 } });
  let heard = null;
  gone.opts((t, at) => { heard = { t, at }; }).undone(gone.undo());
  assert.deepEqual(heard, { t: "Trip to the lake is back.", at: { list: "goals", index: 1 } });
});

// ---- (2) every converted page -------------------------------------------------------------------------------------------
FakeElement.prototype.reset ??= function () {};
FakeElement.prototype.getBoundingClientRect ??= function () { return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }; };
if (!("parentElement" in FakeElement.prototype)) Object.defineProperty(FakeElement.prototype, "parentElement", { get() { return this.parentNode instanceof FakeElement ? this.parentNode : null; } });
FakeElement.prototype.insertAdjacentElement ??= function (where, el) { if (where === "afterend") this.after(el); else if (where === "beforebegin") this.before(el); else this.append(el); return el; };

/** A page with a live store: draw() renders it on the plan as it stands now (the shell's redraw after an update). */
export function live(page, plan0, { backend = "local", query = {}, remote = null } = {}) {
  const st = { plan: migrate(structuredClone(plan0)) };
  const asked = [];
  const store = { get: () => st.plan, update: (fn) => { const c = structuredClone(st.plan); fn(c); st.plan = c; }, backend: () => backend, sandbox: () => true, syncState: () => ({ state: "local" }), replace() {}, eraseDevice() {} };
  const kit = { ...ui, confirm: (q) => { asked.push(q); return true; } };
  const ai = { settings: async () => ({}), status: async () => "unreachable", models: async () => [], chat: async () => { throw new Error("no AI"); }, set() {}, planSummary: () => "" };
  let V = null;
  const route = { group: page.split("/")[0], id: page.split("/")[1], rest: [], query };   // one visit: the same route on every redraw, as the shell's
  const draw = async () => {
    V ??= await import(new URL(`modules/${page}/view.js`, ROOT));
    const root = new FakeElement("main");
    const ctx = { ui: kit, fmt: { ...fmt, today: () => T }, plan: st.plan, store, route, modules: new Map(), go() {}, announce() {}, layer: () => () => {}, back: () => false, redraw() {},
      computeOf: () => null, computeRemote: async (k, params = {}) => (remote ? remote(st.plan, { today: T, ...params }) : null), api: { base: () => "", ready: () => Promise.resolve(false), headers: () => ({}) }, ai, features: { enabled: () => true, set() {}, sourceOf: () => "default", overrides: {} },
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
export async function removeAndUndo({ page, plan, open = [], remove, said, back, backend, query, changed, undoLabel = "Undo", remote = null }) {
  const L = live(page, plan, { backend, query, remote });
  const before = strip(L.st.plan);
  let root = await L.draw();
  for (const step of open) {
    const el = typeof step === "function" ? step(root) : step.row ? rowWith(root, step.row) : byText(root, step.button);
    assert.ok(el, `${page}: could not find ${JSON.stringify(step)} to open`);
    el.click();
    if (step.redraw) root = await L.draw();
    await new Promise((r) => setTimeout(r, 0));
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
  const undo = [...note.querySelectorAll("button"), ...(note.parentNode?.querySelectorAll?.("button") ?? [])].find((x) => textOf(x) === undoLabel);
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
    // un-n2: the owner's line ("Kroger Dayton filed under Groceries (2 transactions).", design log 2026-09-16)
    said: /^.+ filed under Groceries \(\d+ transactions?\)\. Every .+ from now on goes there too\./, back: "is back on the list to file, and the rule is gone." },
  { page: "transactions/import", plan: withImport, remove: "Remove", said: "Removed the 3 transactions from checking-oct.csv.", back: "checking-oct.csv is back, with its 3 transactions." },
  { page: "transactions/statements", plan: withStatement, backend: "server", remove: "Remove", said: "Removed the 3 transactions from checking-oct.csv.", back: "checking-oct.csv is back, with its 3 transactions." },
  { page: "transactions/duplicates", plan: withCopy, remove: "Remove the copy", said: /^Removed the copy: Green Cart Grocery/, back: "The copy is back, as before." },
  { page: "transactions/transfers", plan: withPair, remove: "Link", said: /^Linked: \$250\.00 from /, back: "Not linked, as before." },
  { page: "transactions/reconcile", plan: withCheck, remove: "Remove", said: /^Removed the check of .+'s statement from /, back: "statement is back." },
  // e1-P5: Unlink has the same Undo as Link
  { page: "transactions/transfers", plan: () => { const p = withPair(); for (const t of p.transactions) if (t.id === "tp-1" || t.id === "tp-2") { t.transferId = "tr-1"; t.category = "transfer"; } return p; }, remove: "Unlink", said: /^Unlinked: \$250\.00 from /, back: "Linked again: $250.00 from" },
];


// e1-P1: two files on record; the row buttons are "Remove", never "Undo"; a second removal keeps the first one's Undo, and
// the one Undo on the page brings both files back exactly; each line stands where its row stood
const withTwo = (method) => () => {
  const p = withImport();
  p.imports.unshift({ id: "im0", at: "2026-11-20T10:00:00Z", accountId: p.transactions[3].accountId, fileName: "visa-nov.csv", added: 2, skipped: 0, ...(method ? { method } : {}) });
  for (const t of p.transactions.slice(3, 5)) t.importId = "im0";
  if (method) p.imports[1].method = method;
  return p;
};
for (const [page, backend, method] of [["transactions/import", "local", null], ["transactions/statements", "server", "text"]]) test(`${page}: Remove on two files, then the one Undo, brings both back; no row button is called Undo (e1-P1, e1-P2)`, async () => {
  const L = live(page, withTwo(method)(), { backend });
  const before = strip(L.st.plan);
  let root = await L.draw();
  const removes = () => buttons(root).filter((b) => textOf(b) === "Remove");
  assert.equal(buttons(root).filter((b) => textOf(b) === "Undo").length, 0);
  assert.equal(removes().length, 2);
  removes()[0].click();
  root = await L.draw();
  assert.equal(buttons(root).filter((b) => textOf(b) === "Undo").length, 1, "one Undo: the green line's");
  const li = root.all().find((e) => e.tagName === "LI" && e.classList.contains("row-line"));
  assert.ok(li && /^Removed the 2 transactions from visa-nov\.csv\./.test(textOf(li)), "the line stands where the row was, in the list");
  removes()[0].click();
  root = await L.draw();
  const note = root.all().find((e) => e.classList.contains("notice") && e.classList.contains("ok"));
  assert.match(textOf(note), /^Removed the 3 transactions from checking-oct\.csv\. Undo also puts back visa-nov\.csv\./);
  assert.deepEqual(L.asked, []);
  byText(root, "Undo").click();
  assert.deepEqual(strip(L.st.plan), before, "both files and their lines are back");
  root = await L.draw();
  assert.match(textOf(root), /visa-nov\.csv and checking-oct\.csv are back\./);
});

// ---- (2b) the other groups -----------------------------------------------------------------------------------------------
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { startEvent } from "../modules/household/life-events/compute.js";
import { addPaper } from "../modules/household/documents/compute.js";
import { compute as inheritanceCompute } from "../modules/estate/inheritance/compute.js";
const fam = () => familyPlan(T);
const withFam = (fn) => () => { const p = fam(); fn(p); return p; };
const withInv = (fn) => () => { const p = investmentsPlan(); fn(p); return p; };
CASES.push(
  { page: "insurance/policies", plan: withFam((p) => { p.insurance.policies = [{ id: "pol1", kind: "life", name: "Ana's term life", insuredId: "p-ana", coverage: 500000, premium: 32, premiumPeriod: "monthly" }]; }), open: [{ row: "Ana's term life" }], remove: "Remove Ana's term life", said: "Ana's term life removed.", back: "Ana's term life is back." },
  { page: "insurance/health", plan: withFam((p) => { p.insurance.health = { plans: [{ id: "hp1", name: "Family PPO", premiumMonthly: 600, deductible: 3000, oopMax: 8000 }] }; }), open: [{ row: "Family PPO" }], remove: "Remove Family PPO", said: "Family PPO removed.", back: "Family PPO is back." },
  { page: "goals/goals", plan: fam, open: [{ row: "Replace Bo's car" }], remove: "Remove Replace Bo's car", said: "Replace Bo's car removed.", back: "Replace Bo's car is back." },
  { page: "goals/prioritizer", plan: fam, remove: "Use these amounts", said: /^Monthly amounts set on \d+ goals?: /, back: "Your own monthly amounts are back." },
  { page: "investments/holdings", plan: investmentsPlan, open: [{ row: "VTI" }], remove: "Remove this holding", said: /^VTI and its 2 lots removed from /, back: "VTI is back." },
  { page: "investments/tax-lots", plan: investmentsPlan, remove: (root) => root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Remove this lot"), said: /^Lot of VTI removed \(.+\)\. The shares stay on Holdings\./, back: "The lot of VTI is back." },
  { page: "investments/employer-stock", plan: withFam((p) => { p.equity = { symbol: "ACME", price: 40, grants: [{ id: "gr1", name: "2025 grant", kind: "rsu", shares: 400, vestStart: "2025-03-01", vestMonths: 48 }] }; }), remove: "Remove", said: "2025 grant removed (400 units).", back: "2025 grant is back." },
  { page: "household/contacts", plan: withFam((p) => { p.contacts = [{ id: "c1", role: "accountant", name: "Pat Example", firm: "Example Tax Co" }]; }), remove: "Remove", said: "Pat Example removed.", back: "Pat Example is back." },
  { page: "household/life-events", plan: withFam((p) => { startEvent(p, { id: "le1", kind: Object.keys(LIFE)[0], date: "2027-03-01" }, T); }), remove: "Remove this event", said: /removed, with its check marks\. Changes already made to your plan stay\./, back: "is back, with its check marks." },
  { page: "household/calendar", plan: withFam((p) => { p.reminders = [{ id: "r1", name: "Renew car tags", date: "2027-02-01", repeat: "yearly" }]; }), remove: "Remove", said: 'Removed the reminder "Renew car tags".', back: 'The reminder "Renew car tags" is back.' },
  { page: "household/documents", plan: withFam((p) => { addPaper(p, "pp1", "Pension letter", { where: "Blue folder" }, T); }), open: [{ button: "Change", redraw: true }], remove: "Remove this paper", said: "Pension letter removed from the list.", back: "Pension letter is back on the list." },
  { page: "estate/inheritance", plan: withFam((p) => { p.estate = { ...(p.estate ?? {}), inheritance: { items: [{ id: "in1", from: "Grandma", amount: 50000, year: 2030, kind: "cash" }] } }; }), remote: (q, o) => inheritanceCompute(q, o), open: [{ row: "Grandma" }], remove: "Remove it", said: /^The inheritance from Grandma \(\$50,000\) removed\./, back: "The inheritance from Grandma ($50,000) is back." },
  { page: "estate/digital", plan: withFam((p) => { p.estate = { ...(p.estate ?? {}), digital: [{ id: "d1", name: "Email account", kind: "email", access: "password manager" }] }; }), open: [{ row: "Email account" }], remove: "Remove Email account", said: "Email account removed.", back: "Email account is back." },
  { page: "estate/gifting", plan: withFam((p) => { p.estate = { ...(p.estate ?? {}), gifts: [{ id: "gf1", to: "Cy", amount: 5000, year: 2026 }] }; }), open: [{ row: "Cy" }], remove: "Remove this gift", said: "The gift to Cy removed.", back: "The gift to Cy is back." },
  { page: "retirement/pensions", plan: investmentsPlan, open: [{ button: "Edit" }], remove: "Remove Lee's state pension", said: "Lee's state pension removed.", back: "Lee's state pension is back." },
  { page: "taxes/capital-gains", plan: investmentsPlan, open: [{ row: "100 VTI" }], remove: "Remove this sale", said: "100 VTI removed from this year's sales.", back: "100 VTI is back." },
  { page: "career/offer-compare", plan: withFam((p) => { p.whatIfs = { ...(p.whatIfs ?? {}), offers: { offers: [{ id: "o1", name: "Northside job", salary: 90000 }, { id: "o2", name: "Riverside job", salary: 95000 }] } }; }), remove: "Remove this offer", said: "Northside job removed.", back: "Northside job is back." },
  // e1-P5: a business expense's own Remove, with its Undo, where its row stood
  { page: "career/business", plan: withFam((p) => { p.whatIfs = { ...(p.whatIfs ?? {}), business: { revenue: 60000, expenses: [{ id: "bx1", category: "supplies", name: "Paper", amount: 600, period: "annual" }, { id: "bx2", category: "software", amount: 60, period: "monthly" }] } }; }),
    remove: (root) => root.all().find((e) => e.tagName === "BUTTON" && /^Remove /.test(e.getAttribute("aria-label") ?? "")), said: /removed\./, back: "is back." },
  { page: "system/assumptions", plan: withFam((p) => { p.assumptions = { ...(p.assumptions ?? {}), inflation: 0.04 }; }), remove: "Reset to defaults", said: /^Every assumption is back to its default\./, back: "Your own assumptions are back, as before." },
);
import { EVENTS as LIFE } from "../modules/household/life-events/data/events.js";

// ---- e1 fixes: where the line stands, the one Undo shape, the words ----------------------------------------------------
const rowLineOf = (root) => root.all().find((e) => e.tagName === "LI" && e.classList.contains("row-line"));
test("e1-P6: Tax lots, Employer stock, Reconcile, Job offers: the green line stands where the removed row stood, and the line after Undo there too", async () => {
  const cases = [
    { page: "investments/tax-lots", plan: investmentsPlan(), tap: (r) => buttons(r).filter((b) => textOf(b) === "Remove this lot")[1], inList: true },
    { page: "investments/employer-stock", plan: withFam((p) => { p.equity = { symbol: "ACME", price: 40, grants: [{ id: "gr1", name: "2024 grant", kind: "rsu", shares: 200, vestStart: "2024-03-01", vestMonths: 48 }, { id: "gr2", name: "2025 grant", kind: "rsu", shares: 400, vestStart: "2025-03-01", vestMonths: 48 }] }; })(), tap: (r) => buttons(r).filter((b) => textOf(b) === "Remove")[0], inList: true },
    { page: "transactions/reconcile", plan: (() => { const p = withCheck(); p.reconciliations.push({ ...p.reconciliations[0], id: "rc2", from: "2026-10-01", to: "2026-10-31", at: "2026-11-03" }); return p; })(), tap: (r) => buttons(r).filter((b) => textOf(b) === "Remove")[0], inList: true },
    // un-n4: the offers are rows of the list of jobs now (no fold per offer), so the line stands in the list where the row was
    { page: "career/offer-compare", plan: withFam((p) => { p.whatIfs = { ...(p.whatIfs ?? {}), offers: { offers: [{ id: "o1", name: "Northside job", salary: 90000 }, { id: "o2", name: "Riverside job", salary: 95000 }] } }; })(), tap: (r) => byText(r, "Remove this offer"), inList: true },
  ];
  for (const c of cases) {
    const L = live(c.page, c.plan), before = strip(L.st.plan);
    let root = await L.draw();
    c.tap(root).click();
    root = await L.draw();
    const note = root.all().find((e) => e.classList.contains("notice") && e.classList.contains("ok") && e.querySelectorAll("button").length);
    assert.ok(note, `${c.page}: a green line with its Undo`);
    if (c.inList) assert.ok(rowLineOf(root)?.querySelectorAll?.(".notice").includes?.(note) || rowLineOf(root)?.all?.().includes(note), `${c.page}: the line is in the list, where the row was`);
    else { const cards = root.all().filter((e) => e.tagName === "DETAILS"); const i = root.all().indexOf(note); assert.ok(cards.some((d) => root.all().indexOf(d) < i), `${c.page}: the line is among the offers, not at the top`); }
    byText(note, "Undo").click();
    assert.deepEqual(strip(L.st.plan), before, `${c.page}: Undo puts the plan back`);
    root = await L.draw();
    if (c.inList) assert.match(textOf(rowLineOf(root) ?? { all: () => [] }), /is back\./, `${c.page}: the words after Undo stand where the row came back`);
  }
});
test("e1-P6: Ledger: after a delete's Undo, the words that it is back stand right above the line in the list", async () => {
  const L = live("transactions/ledger", bank()), before = strip(L.st.plan);
  let root = await L.draw();
  rowWith(root, "Green Cart Grocery").click();
  await new Promise((r) => setTimeout(r, 0));
  byText(root, "Delete this transaction").click();
  root = await L.draw();
  byText(root, "Undo").click();
  assert.deepEqual(strip(L.st.plan), before);
  root = await L.draw();
  const li = rowLineOf(root);
  assert.ok(li && textOf(li) === "Green Cart Grocery is back.", "the line stands in the list");
  const next = li.parentNode.childNodes[li.parentNode.childNodes.indexOf(li) + 1];
  assert.match(textOf(next), /Green Cart Grocery/, "right above the line that came back");
  await new Promise((r) => setTimeout(r, 750));   // the ledger ignores a row tap just after a change (committedAt)
});
test("e1-P2: Contacts: two removals in a row, one line names both and one Undo brings both back", async () => {
  const L = live("household/contacts", withFam((p) => { p.contacts = [{ id: "c1", role: "accountant", name: "Pat Example" }, { id: "c2", role: "lawyer", name: "Kim Sample" }]; })());
  const before = strip(L.st.plan);
  let root = await L.draw();
  buttons(root).filter((b) => textOf(b) === "Remove")[0].click();
  root = await L.draw();
  buttons(root).filter((b) => textOf(b) === "Remove")[0].click();
  root = await L.draw();
  const notes = root.all().filter((e) => e.classList.contains("notice") && e.classList.contains("ok"));
  assert.equal(notes.length, 1);
  assert.match(textOf(notes[0]), /^Pat Example and Kim Sample removed\./);
  byText(notes[0], "Undo").click();
  assert.deepEqual(strip(L.st.plan), before);
});
test("e1-P3: People: a retirement age already passed is saved; Undo puts the plan back and the form again as typed, its cursor box Retirement age", async () => {
  const L = live("household/people", fam()), before = strip(L.st.plan);
  let root = await L.draw();
  const bo = rowWith(root, "Bo");
  assert.ok(bo, "Bo's row");
  bo.click();
  await new Promise((r) => setTimeout(r, 0));
  const f = root.all().find((e) => e.tagName === "FORM");
  const set = (name, v) => { const el = f.all().find((x) => x.getAttribute?.("name") === name); el.value = v; return el; };
  set("name", "Bo Lee"); set("retirementAge", "35");
  f.reset = () => {};
  f.dispatch("submit");
  assert.deepEqual(L.asked, [], "no pop-up");
  assert.notDeepEqual(strip(L.st.plan), before, "saved at once");
  root = await L.draw();
  const note = root.all().find((e) => e.classList.contains("notice") && e.classList.contains("ok"));
  assert.match(textOf(note), /so the plan counts Bo Lee as already retired\. If that is not so, tap Undo: the form comes back as you typed it\./);
  const undo = note.querySelectorAll("button").find((b) => textOf(b) === "Undo");
  assert.ok(undo?.classList.contains("notice-action"), "the kit's Undo, on its own line in the green line (e1-P7)");
  undo.click();
  assert.deepEqual(strip(L.st.plan), before, "the plan is back as it was");
  root = await L.draw();
  assert.match(textOf(root), /Not saved: the changes to Bo Lee are back in the form as you typed them\. Change the retirement age and save\./);
  const f2 = root.all().find((e) => e.tagName === "FORM");
  assert.ok(f2, "the form is open again");
  assert.equal(f2.all().find((x) => x.getAttribute?.("name") === "name").value, "Bo Lee", "with what was typed");
});
test("e1-P4: Goal prioritizer: Use these amounts draws the kit's green line, its Undo inside it", async () => {
  const L = live("goals/prioritizer", fam());
  let root = await L.draw();
  byText(root, "Use these amounts").click();
  root = await L.draw();
  const note = root.all().find((e) => e.classList.contains("notice") && e.classList.contains("ok"));
  assert.ok(note.querySelectorAll("button").some((b) => textOf(b) === "Undo" && b.classList.contains("notice-action")));
  assert.equal(byText(root, "Put back my amounts"), undefined);
});
test("e1-P8: the words: a typed name is never the subject of \"is back\"; which shares; the offer; the fix names what it touched", async () => {
  const src = (p) => fs.readFileSync(new URL(`modules/${p}/view.js`, ROOT), "utf8");
  assert.match(src("career/equity"), /The grant “\$\{g\.name\}”/);
  assert.match(src("career/equity"), /shares bought \$\{shortDate\(e\.purchaseDate\)\}` : "The shares"\} removed\./);
  assert.match(src("taxes/hsa-fsa"), /The receipt for \$\{r\.what\} is back\./);
  assert.doesNotMatch(src("career/offer-compare"), /is removed\./);
  assert.match(src("system/diagnostics"), /\$\{x\.fix\.label\}: done\$\{x\.names \? `, for \$\{x\.names\}` : ""\}/);
  assert.doesNotMatch(src("system/settings"), /cannot be undone/);
});
test("e1-P10: Goals: with the last goal removed, its green line stands apart from the Add a goal heading", async () => {
  const L = live("goals/goals", withFam((p) => { p.goals = [p.goals[0]]; })());
  let root = await L.draw();
  rowWith(root, (L.st.plan.goals[0].name)).click();
  await new Promise((r) => setTimeout(r, 0));
  byText(root, `Remove ${L.st.plan.goals[0].name}`).click();
  root = await L.draw();
  const note = root.all().find((e) => e.classList.contains("notice") && e.classList.contains("ok"));
  assert.equal(note.parentNode.style.marginBottom, "16px");
});

for (const c of CASES) test(`${c.page}: ${typeof c.remove === "string" ? c.remove : "the tap"} happens at once (no pop-up); its green line has an Undo that puts the plan back exactly`, async () => {
  await removeAndUndo({ ...c, plan: c.plan() });
});

// ---- (3) a confirm only for what an Undo cannot put back ----------------------------------------------------------------
// every page of this track: the view source calls ui.confirm only in the places listed here (whole-plan replacements)
const PAGES = ["transactions/categorize", "transactions/categories", "transactions/ledger", "transactions/rules", "transactions/import", "transactions/duplicates", "transactions/transfers", "transactions/reconcile", "transactions/statements",
  "insurance/policies", "insurance/health", "goals/goals", "goals/prioritizer", "investments/tax-lots", "investments/crypto", "investments/holdings", "investments/employer-stock",
  "household/contacts", "household/kids-money", "household/life-events", "household/calendar", "household/documents", "household/people", "estate/inheritance", "estate/digital", "estate/legacy", "estate/gifting",
  "career/business", "career/equity", "career/offer-compare", "retirement/monte-carlo", "retirement/withdrawal-order", "retirement/annuities", "retirement/pensions", "scenarios/compare", "scenarios/goal-seek",
  "taxes/hsa-fsa", "taxes/capital-gains", "ai/categorizer", "system/backups", "system/settings", "system/assumptions", "system/diagnostics"];
// what an Undo cannot put back keeps its question: putting a backup over the plan; erasing the plan from this phone, and
// laying a downloaded file over the plan
const CONFIRM_KEPT = { "system/backups": 1, "system/settings": 2 };
for (const page of PAGES) test(`${page}: the view asks no pop-up question for taking one thing out`, () => {
  const src = fs.readFileSync(new URL(`modules/${page}/view.js`, ROOT), "utf8");
  const calls = (src.match(/\bui\.confirm\(|\bwindow\.confirm\(|(?<![.\w])confirm\(/g) ?? []).length;
  assert.equal(calls, CONFIRM_KEPT[page] ?? 0, `${page}: ${calls} confirm call(s)`);
});
