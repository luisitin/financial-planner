// tests/uo-o4-statement-pages.test.mjs -- usability track uo/o4 (2026-11-26; p11-reconcile-form, p11-statements-nohelper).
// Check a statement: one sentence, the four things a statement shows, below zero by a minus sign or one tick on its own
// words' row (folded under one quiet line), no help that repeats its label, and the answer first ("It matches" or "Off by
// $X"). Read a statement without the computer: one plain line and one filled "Import a bank file", no steps drawn as if they
// worked; with it, as the owner chose (2026-09-15). Invented household only (qa/fixtures/family-plan.mjs: Ana and Bo).
import { test } from "node:test";
import assert from "node:assert/strict";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmtM from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";
import { reconcile } from "../modules/transactions/reconcile/compute.js";

const family = () => migrate(familyPlan("2026-11-26"));
const tx = (id, accountId, date, amount) => ({ id, key: id, date, amount, payee: "Corner Grocer", rawPayee: "CORNER GROCER", accountId, category: "" });
const withLines = (accounts = ["a-chk"]) => {
  const p = family();
  p.transactions = [tx("t1", "a-chk", "2026-10-03", 200), tx("t2", "a-chk", "2026-10-20", -50)];   // +150 in October
  if (accounts.includes("a-visa")) p.transactions.push(tx("t3", "a-visa", "2026-10-05", -20));
  return p;
};

// ---------------------------------------------------------------- Check a statement
async function drawReconcile(plan) {
  const { render } = await import("../modules/transactions/reconcile/view.js");
  const root = new FakeElement("div");
  const writes = [];
  render(root, { ui, fmt: { ...fmtM, today: () => "2026-11-26" }, plan, route: { rest: [], query: {} }, view: {}, go: () => {}, store: { get: () => plan, update: (f) => writes.push(f) } });
  const all = () => root.all();
  const form = () => all().find((e) => e.tagName === "FORM");
  const box = (name) => form().all().find((e) => e.getAttribute?.("name") === name);
  const check = (v) => {
    for (const [k, x] of Object.entries(v)) { const b = box(k); if (b.getAttribute("type") === "checkbox") b.checked = x; else b.value = x; }
    form().dispatch("submit");
  };
  return { root, all, form, box, check, writes, text: () => textOf(root), heading: () => textOf(all().find((e) => e.classList?.contains("rc-result"))?.all().find((e) => e.tagName === "H2") ?? new FakeElement("i")) };
}

test("Check a statement, first view: one sentence naming the four things, no help repeating a label, the below-zero ticks folded under one line, each naming its balance; drawing it writes nothing", async () => {
  const s = await drawReconcile(withLines(["a-chk", "a-visa"]));
  const intro = s.all().find((e) => e.tagName === "P" && textOf(e).startsWith("Type four things"));
  assert.ok(intro, "the one-sentence intro");
  assert.equal(textOf(intro).split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length, 1, "one sentence");
  for (const w of ["first and last day", "starting and ending balance"]) assert.ok(textOf(intro).includes(w), w);
  assert.ok(!s.text().includes('often called "Ending balance"'), "no help that repeats its label");
  const fold = s.form().all().find((e) => e.tagName === "DETAILS" && e.classList.contains("form-more"));
  assert.ok(fold, "the ticks wait under one quiet line");
  assert.equal(fold.hasAttribute("open"), false, "closed at first");
  assert.ok(textOf(fold).startsWith("A balance below zero?"));
  const ticks = fold.all().filter((e) => e.tagName === "INPUT" && e.getAttribute("type") === "checkbox");
  assert.equal(ticks.length, 2);
  const labels = ticks.map((t) => textOf(t.parentNode));
  assert.deepEqual(labels, ["The starting balance was below zero (overdrawn)", "The ending balance was below zero (overdrawn)"]);
  for (const t of ticks) assert.ok(t.parentNode.classList.contains("field-tick"), "the tick sits on its words' row");
  assert.equal(s.writes.length, 0);
});

test("Check a statement: a minus sign and the tick give the same sum, both ways; a plain balance without either is off by the difference", async () => {
  // the statement went from -50 (overdrawn) to 100: +150, as the two October lines on file
  const direct = reconcile(withLines(), { accountId: "a-chk", from: "2026-10-01", to: "2026-10-31", startBalance: -50, endBalance: 100 });
  assert.equal(direct.matches, true);
  const s = await drawReconcile(withLines());
  s.check({ from: "2026-10-01", to: "2026-10-31", startBalance: "-50", endBalance: "100" });
  assert.equal(s.heading(), "It matches: your transactions agree with the statement", "typed minus");
  const typed = s.text();
  s.check({ from: "2026-10-01", to: "2026-10-31", startBalance: "50", startNeg: true, endBalance: "100" });
  assert.equal(s.heading(), "It matches: your transactions agree with the statement", "the tick");
  assert.equal(s.text(), typed, "the same page either way");
  // a ticked balance keeps its fold open when the page is drawn again
  assert.equal(s.form().all().find((e) => e.tagName === "DETAILS").hasAttribute("open"), true, "a held tick opens its fold");
  // both: a typed minus with the tick is still below zero, never above
  s.check({ from: "2026-10-01", to: "2026-10-31", startBalance: "-50", startNeg: true, endBalance: "100" });
  assert.equal(s.heading(), "It matches: your transactions agree with the statement");
  // neither: 50 to 100 is +50 on the statement against +150 on file
  s.check({ from: "2026-10-01", to: "2026-10-31", startBalance: "50", startNeg: false, endBalance: "100" });
  assert.equal(s.heading(), "Off by $100.00: the statement ends lower");
  assert.ok(s.all().some((e) => e.classList?.contains("card") && textOf(e).startsWith("Where to look")), "where to look follows the answer");
  // an overdrawn end: 100 to -50 is -150 against +150 on file
  s.check({ from: "2026-10-01", to: "2026-10-31", startBalance: "100", startNeg: false, endBalance: "50", endNeg: true });
  assert.equal(s.heading(), "Off by $300.00: the statement ends lower");
});

test("Check a statement, states: no account with lines (one button), one account (chosen, said in words, no box), no lines in the days", async () => {
  const none = await drawReconcile(family());
  const links = none.all().filter((e) => e.tagName === "A" || e.tagName === "BUTTON");
  assert.deepEqual(links.map((e) => textOf(e)), ["Import a bank file"]);
  const one = await drawReconcile(withLines());
  assert.equal(one.all().find((e) => e.tagName === "SELECT"), undefined, "no box for the only account");
  assert.ok(one.text().includes("Type four things from your Chase checking statement"));
  one.check({ from: "2026-06-01", to: "2026-06-30", startBalance: "10", startNeg: false, endBalance: "20", endNeg: false });
  assert.equal(one.heading(), "Off by $10.00: the statement ends higher");
  assert.ok(one.text().includes("There are no Chase checking transactions in the app from"));
});

// ---------------------------------------------------------------- Read a statement
async function drawStatements(plan, backend) {
  const { render } = await import("../modules/transactions/statements/view.js");
  const root = new FakeElement("div");
  render(root, { ui, fmt: { ...fmtM, today: () => "2026-11-26" }, plan, route: { rest: [], query: {} }, view: {}, go: () => {},
    ai: { status: () => Promise.resolve("unreachable") }, api: {}, store: { backend: () => backend, get: () => plan, update: () => {} } });
  return { root, all: () => root.all(), text: () => textOf(root) };
}

test("Read a statement without the computer: one plain line and one filled Import a bank file; no steps, no helper pill", async () => {
  const s = await drawStatements(family(), "local");
  const acts = s.all().filter((e) => e.tagName === "A" || e.tagName === "BUTTON");
  assert.deepEqual(acts.map((e) => [textOf(e), e.getAttribute("class"), e.getAttribute("href")]), [["Import a bank file", "btn", "#/transactions/import"]]);
  for (const w of ["1. Which account", "2. The statement", "3. Check and import", "only PDFs with real text", "the pill at the top"]) assert.ok(!s.text().includes(w), w);
  assert.equal(s.all().filter((e) => e.tagName === "P").length, 1, "one plain line");
});

test("Read a statement with the computer: the owner's steps stay; the helper pill wraps at 320 px; with no account, a 44 px outlined Add an account", async () => {
  const s = await drawStatements(family(), "server");
  for (const w of ["1. Which account", "2. The statement", "Choose a PDF or picture", "Take a photo", "No file chosen yet", "Read the statement"]) assert.ok(s.text().includes(w), w);
  assert.equal(s.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Read the statement").disabled, true, "off until a file is picked");
  const pill = s.all().find((e) => e.classList?.contains("pill"));
  assert.equal(pill.style.whiteSpace, "normal");
  const p = family(); p.accounts = p.accounts.filter((a) => !["a-chk", "a-sav", "a-visa"].includes(a.id));
  const e = await drawStatements(p, "server");
  const add = e.all().find((x) => x.tagName === "A" && textOf(x) === "Add an account");
  assert.ok(add, "a verb button");
  assert.equal(add.getAttribute("class"), "btn secondary", "outlined, the kit's 44 px button");
  assert.match(add.getAttribute("href"), /^#\/balance\/net-worth\?add=checking&back=transactions\/statements$/);
});
