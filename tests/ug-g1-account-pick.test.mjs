// tests/ug-g1-account-pick.test.mjs -- usability track ug/g1 (2026-11-26, p11-import-account-guess): which account a bank
// file is from. One list (import/compute.js bankFileAccounts) for Import, Read a statement and Check a statement; nothing
// picked unless it is the only one or the file names it (said as a guess); the action off with "Pick the account first"
// until one is chosen. Invented household only (qa/fixtures/family-plan.mjs: Ana and Bo).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bankFileAccounts, guessFileAccount, headLines, nameWords, guessWords, pickAccountWords, pickAccountLabel } from "../modules/transactions/import/compute.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmtM from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHASE = fs.readFileSync(path.join(ROOT, "qa/fixtures/chase-checking.csv"), "utf8");
const family = () => migrate(familyPlan("2026-11-26"));
const tx = (id, accountId) => ({ id, key: id, date: "2026-11-02", amount: -10, payee: "Corner Grocer", rawPayee: "CORNER GROCER", accountId, category: "" });

// ---------------------------------------------------------------- the list
test("bankFileAccounts: checking, savings, cash and cards in plan order, then any other account that holds lines; never a 401(k), an IRA, a brokerage, a home or a loan without lines", () => {
  const p = family();
  assert.deepEqual(bankFileAccounts(p).map((a) => a.name), ["Chase checking", "Ally savings", "Visa card"]);
  // lines on the car loan (typed by hand): it stays in the list, after the bank kinds, with its count
  p.transactions = [tx("t1", "a-car"), tx("t2", "a-car"), tx("t3", "a-chk")];
  assert.deepEqual(bankFileAccounts(p).map((a) => [a.id, a.count]), [["a-chk", 1], ["a-sav", 0], ["a-visa", 0], ["a-car", 2]]);
  assert.deepEqual(bankFileAccounts({}), []);
  assert.deepEqual(bankFileAccounts({ accounts: [{ id: "x", name: "Cash jar", type: "cash" }, { name: "no id", type: "checking" }] }).map((a) => a.id), ["x"]);
});

// ---------------------------------------------------------------- the guess
test("guessFileAccount: the file's name names exactly one account by its own words; two named or none: no guess", () => {
  const list = bankFileAccounts(family());
  assert.deepEqual(guessFileAccount(list, { fileName: "visa-november.csv" }), { id: "a-visa", name: "Visa card", from: "name" });
  assert.deepEqual(guessFileAccount(list, { fileName: "Chase_Checking_Activity.csv" }), { id: "a-chk", name: "Chase checking", from: "name" });
  assert.deepEqual(guessFileAccount(list, { fileName: "AllySavings.csv" }), { id: "a-sav", name: "Ally savings", from: "name" });
  assert.equal(guessFileAccount(list, { fileName: "chase-visa.csv" }), null, "two accounts named: no guess");
  assert.equal(guessFileAccount(list, { fileName: "november-2026.csv" }), null, "none named: no guess");
  assert.equal(guessFileAccount(list, { fileName: "export.csv", text: CHASE }), null, "a file whose first lines name none");
  // a word two names share names neither ("checking"); the word only one has does
  const two = [{ id: "j", name: "Joint checking" }, { id: "c", name: "Chase checking" }, { id: "v", name: "Visa card" }];
  assert.equal(guessFileAccount(two, { fileName: "checking.csv" }), null);
  assert.equal(guessFileAccount(two, { fileName: "joint-checking.csv" })?.id, "j");
  // only one account offered: nothing to guess (the page picks it and says so)
  assert.equal(guessFileAccount([{ id: "v", name: "Visa card" }], { fileName: "visa.csv" }), null);
});

test("guessFileAccount: the lines above the file's rows when its name says nothing; never a payee in its rows", () => {
  const list = bankFileAccounts(family());
  const card = "Visa card activity\nDate,Description,Amount\n11/01/2026,CORNER GROCER,-12.00\n";
  assert.deepEqual(guessFileAccount(list, { fileName: "download.csv", text: card }), { id: "a-visa", name: "Visa card", from: "lines" });
  assert.equal(headLines(card), "Visa card activity\nDate,Description,Amount");
  const payee = "Date,Description,Amount\n11/01/2026,PAYMENT TO VISA CARD,-338.00\n";
  assert.equal(guessFileAccount(list, { fileName: "download.csv", text: payee }), null, "a payee in a row is not the file's account");
  assert.equal(guessFileAccount(list, { fileName: "visa.csv", text: "Ally savings\nDate,Amount\n" })?.id, "a-visa", "the file's name comes first");
  assert.deepEqual(nameWords("Ana's VisaNov-2026.csv"), ["ana", "visa", "nov"]);
  assert.equal(guessWords("Visa card"), "This looks like your Visa card file.");
});

// ---------------------------------------------------------------- Import on the page (a stand-in DOM)
function drawImport(plan, query = {}) {
  return import("../modules/transactions/import/view.js").then(({ render }) => {
    globalThis.requestAnimationFrame ??= (f) => setTimeout(f, 0);
    const root = new FakeElement("div"), saved = [];
    const ctx = { ui, fmt: { ...fmtM, today: () => "2026-11-26" }, plan, route: { group: "transactions", id: "import", rest: [], query }, view: {}, go: () => {},
      store: { get: () => plan, update: (fn) => { const d = structuredClone(plan); fn(d); saved.push(d); } } };
    render(root, ctx);
    const all = () => root.all();
    const button = (re) => all().find((e) => e.tagName === "BUTTON" && re.test(e.textContent));
    const box = () => all().find((e) => e.tagName === "SELECT" && e.getAttribute("aria-label") === "Which account is this file from?");
    return { root, saved, all, button, box, text: () => textOf(root),
      paste(csv) { all().find((e) => e.tagName === "TEXTAREA").value = csv; button(/^Use the pasted text$/).click(); },
      choose(name, csv) {
        // a file chosen with the page's own picker: the file's name and its bytes (FileReader stands in)
        globalThis.FileReader = class { readAsArrayBuffer() { this.result = new TextEncoder().encode(csv).buffer; this.onload(); } };
        const input = all().find((e) => e.tagName === "INPUT" && e.getAttribute("type") === "file");
        input.files = [{ name, size: csv.length }];
        input.dispatch("change");
      } };
  });
}

test("Import, several accounts: the box starts on Pick the account, offers no 401(k), IRA, brokerage, home or loan, and the Import button is off with Pick the account first beside it until one is chosen", async () => {
  const s = await drawImport(family());
  s.choose("activity.csv", CHASE);
  const opts = s.box().all().filter((e) => e.tagName === "OPTION").map((o) => o.textContent);
  assert.deepEqual(opts, [pickAccountLabel, "Chase checking", "Ally savings", "Visa card"]);
  assert.equal(s.box().value, "");
  const btn = s.button(/^Import \d+ transactions?$/);
  assert.ok(btn, "the Import button is there");
  assert.equal(btn.disabled, true, "and plainly off");
  assert.ok(s.text().includes(pickAccountWords));
  assert.ok(!s.text().includes("This looks like your"), "no guess: the file's name names no account");
  btn.click(); btn.dispatch("click");
  assert.equal(s.saved.length, 0, "nothing is read in before an account is chosen");
  // picked by hand: the box loses its "Pick the account", the button comes on, and the lines go to that account
  s.box().value = "a-visa"; s.box().dispatch("change", { target: { value: "a-visa" } });
  assert.deepEqual(s.box().all().filter((e) => e.tagName === "OPTION").map((o) => o.textContent), ["Chase checking", "Ally savings", "Visa card"]);
  assert.ok(!s.text().includes(pickAccountWords));
  const on = s.button(/^Import \d+ transactions?$/);
  assert.equal(on.disabled, false);
  on.click();
  assert.equal(s.saved.length, 1);
  assert.ok(s.saved[0].transactions.length > 0 && s.saved[0].transactions.every((t) => t.accountId === "a-visa"));
});

test("Import: a file named after one account is put there and said as a guess, with the box right there to change it; pasted text with no name is not guessed", async () => {
  const s = await drawImport(family());
  s.choose("visa-november.csv", CHASE);
  assert.equal(s.box().value, "a-visa");
  assert.ok(s.text().includes("This looks like your Visa card file."));
  assert.equal(s.button(/^Import \d+ transactions?$/).disabled, false);
  // changed by hand: the guess sentence goes
  s.box().value = "a-sav"; s.box().dispatch("change", { target: { value: "a-sav" } });
  assert.ok(!s.text().includes("This looks like your"));
  const p = await drawImport(family());
  p.paste(CHASE);
  assert.equal(p.box().value, "");
  assert.equal(p.button(/^Import \d+ transactions?$/).disabled, true);
});

test("Import, one bank or card account: it is chosen and named in words; a plan with no such account starts with adding one", async () => {
  const p = family();
  p.accounts = p.accounts.filter((a) => !["a-sav", "a-visa"].includes(a.id));
  const s = await drawImport(p);
  s.paste(CHASE);
  assert.ok(s.text().includes("This goes to Chase checking, your only bank or card account."));
  assert.equal(s.box(), undefined, "no box of one");
  assert.equal(s.button(/^Import \d+ transactions?$/).disabled, false);
  s.button(/^Import \d+ transactions?$/).click();
  assert.ok(s.saved[0].transactions.every((t) => t.accountId === "a-chk"));
  // only a 401(k) and a home: nothing a bank file can belong to yet
  const q = family();
  q.accounts = q.accounts.filter((a) => ["a-401", "a-home"].includes(a.id));
  const e = await drawImport(q);
  assert.ok(e.text().includes("First, add the account this file comes from"));
});

test("Import opened for an account (the Monthly review's link): that account, as before", async () => {
  const s = await drawImport(family(), { accountId: "a-visa" });
  s.paste(CHASE);
  assert.equal(s.box().value, "a-visa");
  assert.equal(s.button(/^Import \d+ transactions?$/).disabled, false);
});

// ---------------------------------------------------------------- Read a statement
async function drawStatements(plan) {
  const { render } = await import("../modules/transactions/statements/view.js");
  const root = new FakeElement("div");
  const ctx = { ui, fmt: { ...fmtM, today: () => "2026-11-26" }, plan, route: { rest: [], query: {} }, view: {}, go: () => {},
    ai: { status: () => Promise.resolve("off") }, api: {}, store: { backend: () => "server", get: () => plan, update: () => {} } };
  render(root, ctx);
  const all = () => root.all();
  const box = () => all().find((e) => e.tagName === "SELECT" && e.getAttribute("aria-label") === "Account");
  const read = () => all().find((e) => e.tagName === "BUTTON" && e.textContent === "Read the statement");
  const hint = () => all().find((e) => e.tagName === "SPAN" && e.textContent === pickAccountWords);
  const pick = (name) => { const input = all().find((e) => e.tagName === "INPUT" && e.getAttribute("aria-label") === "Statement file"); input.files = [{ name, size: 2048, type: "application/pdf" }]; input.dispatch("change"); };
  return { root, all, box, read, hint, pick, text: () => textOf(root) };
}

test("Read a statement: the same list as Import, starting on Pick the account; Read the statement off with Pick the account first until one is chosen; a file named after one account is put there and said", async () => {
  const s = await drawStatements(family());
  assert.deepEqual(s.box().all().filter((e) => e.tagName === "OPTION").map((o) => o.textContent), [pickAccountLabel, "Chase checking", "Ally savings", "Visa card"]);
  assert.equal(s.read().disabled, true);
  assert.equal(s.hint().hidden, false);
  s.pick("statement-nov.pdf");
  assert.equal(s.read().disabled, true, "a file but no account: still off");
  assert.equal(s.hint().hidden, false);
  s.pick("visa-statement-nov.pdf");
  assert.equal(s.box().value, "a-visa");
  assert.ok(s.text().includes("This looks like your Visa card file."));
  assert.equal(s.read().disabled, false);
  assert.equal(s.hint().hidden, true);
  assert.equal(s.all().find((e) => e.tagName === "SELECT" && e.getAttribute("aria-label") !== "Account").value, "card", "a card's statement");
  // the next file names nothing: back to Pick the account, the guess unsaid
  s.pick("scan.pdf");
  assert.equal(s.box().value, "");
  assert.ok(!s.text().includes("This looks like your"));
  assert.equal(s.read().disabled, true);
  // picked by hand
  s.box().value = "a-chk"; s.box().dispatch("change", { target: { value: "a-chk" } });
  assert.equal(s.read().disabled, false);
  assert.equal(s.hint().hidden, true);
});

test("Read a statement, one bank or card account: named in words, no box", async () => {
  const p = family();
  p.accounts = p.accounts.filter((a) => a.id !== "a-sav" && a.id !== "a-chk");
  const s = await drawStatements(p);
  assert.equal(s.box(), undefined);
  assert.ok(s.text().includes("This goes to Visa card, your only bank or card account."));
  s.pick("scan.pdf");
  assert.equal(s.read().disabled, false);
});

// ---------------------------------------------------------------- Check a statement
async function drawReconcile(plan) {
  const { render } = await import("../modules/transactions/reconcile/view.js");
  const root = new FakeElement("div");
  render(root, { ui, fmt: { ...fmtM, today: () => "2026-11-26" }, plan, route: { rest: [], query: {} }, view: {}, go: () => {}, store: { get: () => plan, update: () => {} } });
  return { root, text: () => textOf(root), options: () => root.all().filter((e) => e.tagName === "OPTION").map((o) => o.textContent) };
}

test("Check a statement: only the accounts that hold transactions; with none, the plain first step that leads to Import", async () => {
  const p = family();
  p.transactions = [tx("t1", "a-chk"), tx("t2", "a-chk"), tx("t3", "a-visa")];
  const s = await drawReconcile(p);
  assert.deepEqual(s.options(), ["Chase checking (2 transactions)", "Visa card (1 transaction)"]);
  for (const w of ["Ally savings", "401(k)", "Roth IRA", "Brokerage", "Mortgage", "Car loan"]) assert.ok(!s.options().some((o) => o.includes(w)), w);
  const e = await drawReconcile(family());
  assert.ok(e.text().includes("Once your bank's transactions are in the app"));
  assert.ok(e.root.all().some((x) => x.tagName === "A" && x.getAttribute("href") === "#/transactions/import" && x.textContent === "Import a bank file"));
});
