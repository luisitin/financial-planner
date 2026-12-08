// tests/va-a3-categorize-sure-undo.test.mjs -- usability job va/a3 (2026-12-08; p11-categorize-bulk, j7-file-all-count,
// j7-select-files-at-once, j7-payroll-no-suggestion, j7-import-no-undo, j7-rule-invisible, j7-next-drift): Categorize tells a
// sure suggestion from a guess and its one filled button files only the sure payees, counting payees and lines; pay from a
// job is a guess; every filing keeps its Undo while the person is on the page; a filing that writes a rule links to the
// rules; a file just imported can be taken back on the line that says it was added; a visit from the check-in keeps its way
// back. Invented household only (qa/fixtures/family-plan.mjs) and the invented file qa/fixtures/chase-checking.csv.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { compute as categorize, payGuess } from "../modules/transactions/categorize/compute.js";
import { filedAllSaid, filedAllWords, bulkWords, pillWords, takenBackWords } from "../modules/transactions/categorize/view.js";
import { prepareImport, importRecord, setBalanceFromFile, undoBalance, undoCategories, removeImport } from "../modules/transactions/import/compute.js";
import { txKey } from "../modules/transactions/ledger/compute.js";

const T = "2026-11-26";
const CHASE = fs.readFileSync(new URL("../qa/fixtures/chase-checking.csv", import.meta.url), "utf8");
const family = () => migrate(familyPlan(T));
const line = (id, rawPayee, amount, more = {}) => ({ id, key: id, date: "2026-11-0" + (1 + (id.length % 8)), amount, payee: rawPayee, rawPayee, accountId: "a-chk", category: "", tags: [], ...more });

/** A page on a live store (the shell's redraw after each update is draw()). */
function live(page, plan0, query = {}) {
  const st = { plan: structuredClone(plan0) }, went = [];
  const store = { get: () => st.plan, update: (fn) => { const c = structuredClone(st.plan); fn(c); st.plan = c; } };
  const route = { group: page.split("/")[0], id: page.split("/")[1], rest: [], query };
  const ai = { status: async () => "off", health: async () => ({ st: "off" }), chat: async () => { throw new Error("no AI"); } };
  const draw = async () => {
    globalThis.requestAnimationFrame ??= (f) => setTimeout(f, 0);
    const { render } = await import(`../modules/${page}/view.js`);
    const root = new FakeElement("main");
    render(root, { ui, fmt: { ...fmt, today: () => T }, plan: st.plan, store, route, ai, view: {}, live: {}, replace() {}, go: (...a) => went.push(a) });
    await new Promise((r) => setTimeout(r, 0));
    return root;
  };
  return { st, store, draw, went };
}
const buttons = (root) => root.all().filter((e) => e.tagName === "BUTTON");
const cls = (e) => e.getAttribute("class") ?? "";
const filled = (root) => [...buttons(root).filter((b) => !/secondary|danger|link|chip/.test(cls(b))), ...root.all().filter((a) => a.tagName === "A" && /\bbtn\b/.test(cls(a)) && !/secondary/.test(cls(a)))];
const pills = (root) => root.all().filter((e) => e.tagName === "SPAN" && /\bpill\b/.test(cls(e))).map((e) => [textOf(e), /accent/.test(cls(e))]);
const okLines = (root) => root.all().filter((e) => /\bnotice\b/.test(cls(e)) && /\bok\b/.test(cls(e)));
const undoOn = (n) => n.querySelectorAll("button").find((b) => textOf(b) === "Undo");

const sureAndGuesses = () => {
  const p = family();
  p.rules = [{ id: "r-cm", contains: "corner market", category: "groceries", payee: "Corner Market" }];
  p.transactions = [line("cm1", "CORNER MARKET 0042", -31.2), line("cm22", "CORNER MARKET 0042", -18.75), line("sh1", "SHELL OIL 57442", -40), line("sh22", "SHELL OIL 57442", -38.5), line("cvs1", "CVS/PHARMACY #0811", -12.4)];
  return p;
};

test("compute: a rule's or earlier filings' suggestion is sure; a shop's, a move's and pay's are guesses; nothing else changed", () => {
  const p = sureAndGuesses();
  p.transactions.push(line("k-old", "KROGER #0388", -20, { category: "groceries" }), line("k-new", "KROGER #0388", -22));
  const by = Object.fromEntries(categorize(p).groups.map((g) => [g.rawPayee, g.suggestion]));
  assert.deepEqual(by["CORNER MARKET 0042"], { category: "groceries", label: by["CORNER MARKET 0042"].label, why: "a rule matches", sure: true });
  assert.equal(by["KROGER #0388"].sure, true); assert.equal(by["KROGER #0388"].why, "1 earlier one was filed there");
  for (const k of ["SHELL OIL 57442", "CVS/PHARMACY #0811"]) { assert.equal(by[k].guess, true); assert.equal(by[k].sure, undefined); }
  assert.equal(pillWords(by["CORNER MARKET 0042"]), `suggested: ${by["CORNER MARKET 0042"].label}`);
  assert.equal(pillWords(by["SHELL OIL 57442"]), `a guess: ${by["SHELL OIL 57442"].label}`);
  assert.equal(pillWords({ label: "Dining out", why: "the AI thinks so (80%)" }), "a guess: Dining out", "an AI suggestion is a guess");
});

test("(c) payGuess: payroll, direct dep, dir dep, salary and paycheck coming in are a guess of Pay from a job; money out never", () => {
  const p = family();
  const pay = { category: "income-salary", label: "Pay from a job", why: "it looks like pay from a job", guess: true };
  assert.deepEqual(payGuess("ACME CORP PAYROLL PPD ID: 1234567", p), pay);
  assert.deepEqual(payGuess("DIRECT DEP EMPLOYER", p), pay);
  assert.deepEqual(payGuess("ORIG CO DIR DEP 0021", p), pay);
  assert.deepEqual(payGuess("Paycheck", p), pay);
  assert.deepEqual(payGuess("EMPLOYER DIRECT DEPOSIT", p), pay);
  assert.deepEqual(payGuess("Salary", p), pay);
  assert.equal(payGuess("Payroll refund", p, false), null, "money out");
  assert.equal(payGuess("Corner Market", p), null);
  assert.equal(payGuess("PAYROLLX SERVICES", p), null, "whole words only");
  // on the page's queue: "ACME CORP PAYROLL" +3,900 is a guess, a payroll line going out has none
  p.transactions = [line("a1", "ACME CORP PAYROLL", 3900), line("r1", "PAYROLL REFUND", -20)];
  const by = Object.fromEntries(categorize(p).groups.map((g) => [g.rawPayee, g.suggestion]));
  assert.deepEqual(by["ACME CORP PAYROLL"], pay);
  assert.equal(by["PAYROLL REFUND"], null);
  // a plan that hid Pay from a job from its category list: no guess
  const q = family(); q.categories = [{ id: "income-salary", label: "Pay from a job", icon: "💼", kind: "income", hidden: true }];
  assert.equal(payGuess("ACME CORP PAYROLL", q), null);
});

test("(a) a rule for Corner Market, two Shell lines and a CVS line: the guesses read 'a guess:', the bulk files only the sure one", async () => {
  const L = live("transactions/categorize", sureAndGuesses());
  const root = await L.draw();
  const ps = pills(root).filter(([t]) => /^(suggested|a guess):/.test(t));
  assert.deepEqual(ps.map(([t, accent]) => [t.split(":")[0], accent]).sort(), [["a guess", false], ["a guess", false], ["suggested", true]]);
  assert.deepEqual(filled(root).map(textOf), ["File the 1 sure one (2 transactions)"]);
  assert.equal(bulkWords(true, 1, 2), "File the 1 sure one (2 transactions)");
  // the bulk button stands in the first card, under the progress line
  const hero = root.all().find((e) => e.tagName === "SECTION" && /hero/.test(cls(e)));
  assert.ok(hero.all().includes(filled(root)[0]));
  // each guess keeps its own outlined File
  assert.equal(buttons(root).filter((b) => textOf(b) === "File" && /secondary/.test(cls(b))).length, 3);
  filled(root)[0].click();
  const cat = Object.fromEntries(L.st.plan.transactions.map((t) => [t.id, t.category]));
  assert.deepEqual(cat, { cm1: "groceries", cm22: "groceries", sh1: "", sh22: "", cvs1: "" });
  const again = await L.draw();
  const ok = okLines(again).find((n) => textOf(n).startsWith(filedAllSaid(2, 1)));
  assert.ok(ok, okLines(again).map(textOf).join(" | "));
  assert.ok(filedAllSaid(2, 1).endsWith("Change any on the Ledger."));
  assert.ok(filedAllWords(2, 1).endsWith("Change any on the Transactions page."), "the old words are kept for any reader");
  assert.ok(undoOn(ok));
});

test("(b) guesses only: 'File the 3 guesses (5 transactions)' files them all, with the Undo", async () => {
  const p = family();
  p.transactions = [line("sh1", "SHELL OIL 57442", -40), line("sh22", "SHELL OIL 57442", -38.5), line("cvs1", "CVS/PHARMACY #0811", -12.4), line("k1", "KROGER #0388", -54.1), line("k22", "KROGER #0388", -20.3)];
  const L = live("transactions/categorize", p), before = structuredClone(L.st.plan);
  const root = await L.draw();
  assert.deepEqual(filled(root).map(textOf), ["File the 3 guesses (5 transactions)"]);
  filled(root)[0].click();
  assert.ok(L.st.plan.transactions.every((t) => t.category));
  const again = await L.draw();
  const ok = okLines(again).find((n) => textOf(n).startsWith(filedAllSaid(5, 3)));
  assert.ok(ok);
  undoOn(ok).click();
  assert.deepEqual(L.st.plan.transactions, before.transactions);
  assert.deepEqual(L.st.plan.rules ?? [], before.rules ?? []);
});

test("(d) two filings, then Undo on the second line: both payees are back and both rules are gone; a rule's line links to the rules", async () => {
  const p = sureAndGuesses(); p.rules = [];
  const L = live("transactions/categorize", p), before = structuredClone(L.st.plan);
  let root = await L.draw();
  const fileOf = (r, name) => buttons(r).find((b) => textOf(b) === "File" && (b.getAttribute("aria-label") ?? "").startsWith(`File ${name} `));
  fileOf(root, "SHELL OIL 57442").click();
  root = await L.draw();
  const first = okLines(root).find((n) => / filed under /.test(textOf(n)));
  assert.ok(first && undoOn(first));
  const link = first.querySelectorAll("a").find((a) => textOf(a) === "See your rules ›");
  assert.ok(link, "the rule it wrote is one tap away"); assert.equal(link.getAttribute("href"), "#/transactions/rules");
  fileOf(root, "CVS/PHARMACY #0811").click();
  assert.equal(L.st.plan.rules.length, 2);
  root = await L.draw();
  const second = okLines(root).find((n) => / filed under /.test(textOf(n)));
  assert.match(textOf(second), /Undo also puts back SHELL OIL 57442\./);
  undoOn(second).click();
  assert.deepEqual(L.st.plan.transactions, before.transactions);
  assert.deepEqual(L.st.plan.rules, before.rules, "p.rules restored");
  root = await L.draw();
  assert.ok(textOf(root).includes("SHELL OIL 57442 and CVS/PHARMACY #0811 are back."));
});

/** Import chase-checking.csv on the Import page (a stand-in file picker), into Chase checking. */
async function importChase(plan, query = {}) {
  const I = live("transactions/import", plan, query);
  const root = await I.draw();
  globalThis.FileReader = class { readAsArrayBuffer() { this.result = new TextEncoder().encode(CHASE).buffer; this.onload(); } };
  const input = root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("type") === "file");
  input.files = [{ name: "chase-checking.csv", size: CHASE.length }];
  input.dispatch("change");
  const box = root.all().find((e) => e.tagName === "SELECT" && e.getAttribute("aria-label") === "Which account is this file from?");
  box.value = "a-chk"; box.dispatch("change", { target: { value: "a-chk" } });
  buttons(root).find((b) => /^Import \d+ transactions?$/.test(textOf(b))).click();
  return I;
}

test("(e) Import chase-checking.csv, then Undo on Categorize: lines, imports and categories are as before", async () => {
  const p = family(), before = structuredClone(p);
  const I = await importChase(p);
  assert.ok(I.st.plan.transactions.length > 0);
  assert.deepEqual(I.went, [["transactions", "categorize", [], {}]]);
  const C = live("transactions/categorize", I.st.plan);
  let root = await C.draw();
  const ok = okLines(root).find((n) => /^Added \d+ transactions from chase-checking\.csv\./.test(textOf(n)));
  assert.ok(ok, okLines(root).map(textOf).join(" | "));
  undoOn(ok).click();
  for (const k of ["transactions", "imports", "categories"]) assert.deepEqual(C.st.plan[k] ?? [], before[k] ?? [], k);
  root = await C.draw();
  const n = I.st.plan.transactions.length;
  assert.ok(textOf(root).includes(takenBackWords(n, "chase-checking.csv")));
  assert.equal(takenBackWords(10, "chase-checking.csv"), "The 10 transactions from chase-checking.csv are out again; you can import the file again.");
  // the empty page says what it is for, with the one filled way on
  assert.ok(textOf(root).includes("No transactions to file yet"));
  assert.deepEqual(filled(root).map(textOf), ["Import a bank file"]);
});

test("(f) removeImport does exactly what Past imports' Remove did, on a file that also set a balance", () => {
  const p = family();
  const fresh = prepareImport(p, CHASE, { accountId: "a-chk", importId: "im1" });
  for (const [k, t] of fresh.add.entries()) { t.id = `t${k}`; t.key = txKey(t); p.transactions.push(t); }
  const undo = setBalanceFromFile(p, { accountId: "a-chk", amount: 4200.83, date: "2026-11-20" });
  assert.ok(undo, "the file set the balance");
  p.imports = [importRecord(fresh, { id: "im1", at: "2026-11-26T10:00:00Z", accountId: "a-chk", fileName: "chase-checking.csv", balance: undo })];
  const im = structuredClone(p.imports[0]);
  // the steps Past imports' Remove wrote inline before va/a3
  const was = structuredClone(p);
  undoBalance(was, im); was.transactions = was.transactions.filter((t) => t.importId !== im.id); was.imports = was.imports.filter((x) => x.id !== im.id); const goneWas = undoCategories(was, im);
  const now = structuredClone(p);
  const r = removeImport(now, "im1");
  assert.deepEqual(now, was);
  assert.deepEqual(r, { removed: fresh.add.length, gone: goneWas });
  assert.equal(now.accounts.find((a) => a.id === "a-chk").balance, 4200, "the balance is back");
  assert.deepEqual(removeImport(structuredClone(now), "im1"), { removed: 0, gone: [] }, "nothing on file: nothing done");
});

test("(g) from the check-in: Import's jump keeps from and review, and Categorize's links carry them", async () => {
  const q = { from: "review", review: "2026-10" };
  const I = await importChase(family(), q);
  assert.deepEqual(I.went, [["transactions", "categorize", [], q]]);
  // Categorize, the rule line's link
  const p = sureAndGuesses(); p.rules = [];
  const C = live("transactions/categorize", p, q);
  let root = await C.draw();
  buttons(root).find((b) => textOf(b) === "File").click();
  root = await C.draw();
  assert.equal(root.all().find((a) => a.tagName === "A" && textOf(a) === "See your rules ›").getAttribute("href"), "#/transactions/rules?from=review&review=2026-10");
  // empty, and all filed
  const E = live("transactions/categorize", family(), q);
  assert.equal(filled(await E.draw())[0].getAttribute("href"), "#/transactions/import?from=review&review=2026-10");
  const done = sureAndGuesses(); for (const t of done.transactions) t.category = "groceries";
  const D = live("transactions/categorize", done, q);
  assert.equal(filled(await D.draw())[0].getAttribute("href"), "#/cashflow/spending?from=review&review=2026-10");
  // not from the check-in: bare links
  assert.equal(filled(await live("transactions/categorize", done).draw())[0].getAttribute("href"), "#/cashflow/spending");
});

test("Categorize: opening the page writes nothing", async () => {
  const L = live("transactions/categorize", sureAndGuesses()), before = structuredClone(L.st.plan);
  await L.draw(); await L.draw();
  assert.deepEqual(L.st.plan, before);
});
