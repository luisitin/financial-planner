// uz-z13 (p11-ledger-stack, p11-ledger-edit-accounts, p11-ledger-rows, j7-ledger-scope, 2026-11-26): the Ledger with a bank
// file in. The answer card holds the count of unfiled lines and the page's one filled button; Add by hand waits at the list's
// foot; a saved line's form opens short (Category, Who or what); the Account box lists only bank and card accounts; rows
// under a month header say "10/27"; a long list ends with one Back to top.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { withBankLines } from "../qa/fixtures/bank-lines.mjs";
import { samplePlan } from "../qa/fixtures/sample-plan.mjs";
import { bankFileAccounts } from "../modules/transactions/import/compute.js";
import { accountChoices, startAccount, onlyAccountWords, pickAccountError } from "../modules/transactions/ledger/view.js";

const VIEW = new URL("../modules/transactions/ledger/view.js", import.meta.url).href;
const TODAY = "2026-11-13";
const page = (plan, opts) => renderPage(VIEW, plan, TODAY, opts);
const cls = (e) => e.getAttribute("class") ?? "";
const filled = (root) => [...root.querySelectorAll("button").filter((b) => !/secondary|danger|link|chip/.test(cls(b))), ...root.querySelectorAll("a").filter((a) => /\bbtn\b/.test(cls(a)) && !/secondary/.test(cls(a)))];
const buttons = (root, words) => root.querySelectorAll("button").filter((b) => textOf(b) === words);
const rowsOf = (root) => root.querySelectorAll("li").filter((l) => l.getAttribute("role") === "button");
const named = (f, name) => f.querySelector(`[name="${name}"]`);
const wait = () => new Promise((r) => setTimeout(r, 720));   // the page's own guard after a save or a link
const family = () => withBankLines(familyPlan());

// a link that sets the Showing filters, drawn the way the shell does it (the address replaced, the page drawn again)
async function arrive(plan, rest, query = {}) {
  const had = globalThis.location, raf = globalThis.requestAnimationFrame;
  globalThis.location = { replace: () => {}, hash: "#/transactions/ledger" }; globalThis.requestAnimationFrame = () => 0;
  try { await page(plan, { route: { rest, query } }); return await page(plan); }
  finally { if (had === undefined) delete globalThis.location; else globalThis.location = had; if (raf === undefined) delete globalThis.requestAnimationFrame; else globalThis.requestAnimationFrame = raf; }
}
const reset = async (plan) => { await arrive(plan, ["all"]); await wait(); };

test("uz-z13 (a): the first card holds the totals sentence, the unfiled count and the page's one filled button", async () => {
  const p = family();
  await reset(p);
  const r = await page(p);
  const first = r.root.querySelector(".card");
  const t = textOf(first);
  assert.match(t, /^From May to Oct 2026 you took in \$[\d,]+, spent \$[\d,]+ and kept \$[\d,]+\./);
  assert.match(t, /Moves between your own accounts are left out\./);
  assert.match(t, /12 transactions have no category yet\./);
  assert.deepEqual(filled(first).map(textOf), ["File them in a few taps"]);
  assert.equal(filled(first)[0].getAttribute("href"), "#/transactions/categorize");
  assert.deepEqual(filled(r.root).map(textOf), ["File them in a few taps"], "one filled button on the page");
  assert.equal((r.text().match(/no category yet/g) ?? []).length, 1, "said once");
  // the plan words of the first card stay short
  assert.ok(t.replace(/File them in a few taps/, "").split(/\s+/).filter(Boolean).length <= 40);
  // the Showing fold comes next, then the list: no card of controls between
  const kids = r.root.childNodes.filter((c) => c.tagName !== "STYLE" && !c.hidden);
  assert.match(cls(kids[1]), /lg-show/);
  assert.ok(rowsOf(kids[2]).length > 0, "the list right after Showing");
  // one line left: "has"
  const q = family(); let n = 0; for (const x of q.transactions) if (!x.category && n++) x.category = "groceries";
  assert.match(textOf((await page(q)).root.querySelector(".card")), /1 transaction has no category yet\./);
});

test("uz-z13 (a): every line filed -> See where the money went; the Uncategorized filter -> no count line", async () => {
  const p = family(); for (const x of p.transactions) if (!x.category) x.category = "groceries";
  const r = await page(p);
  const first = r.root.querySelector(".card");
  assert.doesNotMatch(textOf(first), /no category yet/);
  assert.deepEqual(filled(first).map(textOf), ["See where the money went"]);
  assert.equal(filled(first)[0].getAttribute("href"), "#/cashflow/spending");
  const q = family();
  const u = await arrive(q, ["uncategorised"]);
  assert.doesNotMatch(textOf(u.root.querySelector(".card")), /no category yet/);
  assert.equal(u.root.querySelectorAll("a").filter((a) => textOf(a) === "File them in a few taps").length, 0);
  await reset(q);
});

test("uz-z13 (b): a saved line opens short, Category then Who or what; Date, Amount and Account in the fold, shut", async () => {
  const p = family();
  const r = await page(p);
  rowsOf(r.root).find((l) => /Corner Market/.test(textOf(l))).click();
  const f = r.root.querySelector("form"), more = f.querySelector(".form-more");
  const boxes = (el) => el.all().filter((c) => c.tagName === "INPUT" || c.tagName === "SELECT").map((c) => c.getAttribute("name"));
  const inMore = new Set(boxes(more));
  assert.deepEqual(boxes(f).filter((n) => !inMore.has(n)), ["category", "payee"], "Category first, then Who or what");
  for (const n of ["date", "dir", "amount", "accountId"]) assert.ok(inMore.has(n), `${n} in the fold`);
  assert.match(textOf(more.querySelector("summary")), /Date, amount, account and more/);
  assert.equal(more.hasAttribute("open"), false, "shut for a plain line");
  assert.equal(r.saved.length, 0, "opening writes nothing");
  assert.ok(buttons(f, "Save changes").length || f.querySelectorAll("button").some((b) => textOf(b) === "Save changes"));
  assert.ok(buttons(r.root, "Delete this transaction").length === 1);
});

test("uz-z13 (b): the fold opens for a note, tags, a split, a mark, a flag or a comment", async () => {
  const base = () => family();
  const open = async (p, id) => { const r = await page(p); const t = p.transactions.find((x) => x.id === id); rowsOf(r.root).find((l) => textOf(l).includes(t.payee) && textOf(l).includes(Math.abs(t.amount).toFixed(2))).click(); return r.root.querySelector("form").querySelector(".form-more").hasAttribute("open"); };
  const pick = (p) => p.transactions.find((x) => x.amount < -20 && x.amount > -900 && x.date.startsWith("2026-10") && x.category && x.category !== "transfer" && x.accountId === "a-chk");
  const cases = {
    note: (t) => { t.note = "for the party"; },
    tags: (t) => { t.tags = ["trip"]; },
    split: (t) => { const a = Number(t.amount); t.splits = [{ category: "shopping", amount: Math.round(a * 50) / 100 }, { category: t.category, amount: Math.round((a - Math.round(a * 50) / 100) * 100) / 100 }]; },
    mark: (t) => { t.exclude = true; },
    flag: (t) => { t.flag = true; },
  };
  for (const [name, set] of Object.entries(cases)) { const p = base(); const t = pick(p); set(t); assert.equal(await open(p, t.id), true, name); }
  const plain = base(); assert.equal(await open(plain, pick(plain).id), false, "plain");
  // a comment (two adults: Ana and Bo)
  const p = base(); const t = pick(p); t.comment = { text: "What was this?", by: p.household.people.find((x) => x.role !== "dependent")?.id ?? null, on: "2026-11-12" };
  assert.equal(await open(p, t.id), true, "comment");
});

test("uz-z13 (b, d): a new line keeps Date, Amount and Account outside the fold; with two bank accounts and no filter it starts on Pick the account and is not saved", async () => {
  const r = await page(samplePlan());
  assert.equal(buttons(r.root, "Add a transaction by hand").length, 1);
  buttons(r.root, "Add a transaction by hand")[0].click();
  const f = r.root.querySelector("form"), more = f.querySelector(".form-more");
  const inMore = (n) => more.all().some((c) => c.getAttribute?.("name") === n);
  for (const n of ["date", "payee", "dir", "amount", "accountId", "category"]) { assert.ok(named(f, n), n); assert.equal(inMore(n), false, `${n} outside`); }
  assert.match(textOf(more.querySelector("summary")), /More details \(optional\)/);
  assert.equal(named(f, "accountId").value, "");
  assert.equal(textOf(named(f, "accountId").querySelectorAll("option")[0]), "Pick the account");
  named(f, "payee").value = "Corner Market"; named(f, "amount").value = "12.50";
  f.dispatch("submit");
  assert.equal(r.saved.length, 0, "nothing written with no account picked");
  named(f, "accountId").value = "chk";
  f.dispatch("submit");
  assert.equal(r.saved.length, 1);
  assert.equal(r.saved[0].transactions.at(-1).accountId, "chk");
  assert.equal(pickAccountError, "Pick the account this was paid from or into.");
  await wait();
});

test("uz-z13 (d): a blank Amount or Date on a saved line writes nothing; a typed $0.00 still saves", async () => {
  const p = family();
  for (const [box, val, n] of [["amount", "", 0], ["date", "", 0], ["amount", "0.00", 1]]) {
    const r = await page(p);
    rowsOf(r.root).find((l) => /Corner Market/.test(textOf(l))).click();
    const f = r.root.querySelector("form");
    named(f, box).value = val;
    f.dispatch("submit");
    assert.equal(r.saved.length, n, `${box} "${val}"`);
    await wait();
  }
});

test("uz-z13 (c): the Account box lists only bank and card accounts (and one that holds lines); a new line starts on one only with a reason", async () => {
  const p = family();
  const want = bankFileAccounts(p).map((a) => a.name);
  assert.deepEqual(accountChoices(p).map((o) => o.label), want);
  const r = await page(p);
  rowsOf(r.root).find((l) => /Corner Market/.test(textOf(l))).click();
  const labels = named(r.root.querySelector("form"), "accountId").querySelectorAll("option").map(textOf);
  assert.deepEqual(labels, want);
  for (const no of ["Ana's 401(k)", "House", "Mortgage", "Car loan"]) assert.equal(labels.includes(no), false, no);
  // an account that holds lines stays offered; one no longer in the plan keeps its option, so a Save never moves a line
  const q = family(); q.transactions[0].accountId = "a-car";
  assert.ok(accountChoices(q).some((o) => o.value === "a-car"));
  assert.deepEqual(accountChoices(p, "gone").at(-1), { value: "gone", label: "An account no longer in the plan" });
  // the start: named by a link, the Showing filter, the only one; else none
  assert.deepEqual(startAccount(p), { id: "", only: false });
  assert.deepEqual(startAccount(p, { filter: "a-visa" }), { id: "a-visa", only: false });
  assert.deepEqual(startAccount(p, { filter: "a-401" }), { id: "", only: false });
  assert.deepEqual(startAccount(p, { named: "a-sav" }), { id: "a-sav", only: false });
  const one = familyPlan(); one.accounts = one.accounts.filter((a) => !["a-sav", "a-visa"].includes(a.id));
  assert.deepEqual(startAccount(one), { id: "a-chk", only: true });
  assert.equal(onlyAccountWords("Chase checking"), "This goes to Chase checking, your only bank or card account.");
  const o = await page(one);
  buttons(o.root, "Add a transaction by hand")[0].click();
  const f = o.root.querySelector("form");
  assert.equal(named(f, "accountId").value, "a-chk");
  assert.match(textOf(f), /This goes to Chase checking, your only bank or card account\./);
});

const linesPlan = (n, extra = []) => {
  const p = samplePlan();
  p.transactions = [...Array.from({ length: n }, (_, i) => ({ id: `z${i}`, date: `2026-10-${String(1 + (i % 26)).padStart(2, "0")}`, amount: -(10 + i), payee: `Shop ${i}`, rawPayee: `SHOP ${i}`, accountId: "chk", category: "groceries", tags: [], note: "" })), ...extra];
  return p;
};

test("uz-z13 (e): under a month header a row starts 10/27; a transfer says Transfer between my accounts", async () => {
  const p = linesPlan(2, [{ id: "zz", date: "2026-10-27", amount: -55, payee: "Lakeview Books", rawPayee: "LAKEVIEW BOOKS", accountId: "chk", category: "shopping", tags: [], note: "" },
    { id: "zt", date: "2026-10-25", amount: -300, payee: "Card Payment", rawPayee: "CARD PAYMENT", accountId: "chk", category: "transfer", tags: [], note: "" }]);
  const r = await page(p);
  const row = (w) => rowsOf(r.root).find((l) => textOf(l).includes(w)).querySelector(".d");
  assert.match(textOf(row("Lakeview Books")), /^10\/27 · /);
  assert.match(textOf(row("Card Payment")), /^10\/25 · Transfer between my accounts/);
  assert.doesNotMatch(textOf(row("Card Payment")), /· transfer/);
});

test("uz-z13 (f): 25 rows draw one Back to top; 10 rows draw none; it writes nothing", async () => {
  const r = await page(linesPlan(25));
  assert.equal(buttons(r.root, "Back to top").length, 1);
  buttons(r.root, "Back to top")[0].click();
  assert.equal(r.saved.length, 0);
  assert.equal(buttons((await page(linesPlan(10))).root, "Back to top").length, 0);
  // Add by hand waits at the list's foot, outlined, and no form card shows until it is tapped
  const add = buttons(r.root, "Add a transaction by hand");
  assert.equal(add.length, 1); assert.match(cls(add[0]), /secondary/);
  assert.equal(r.root.querySelector("form"), null);
});

test("uz-z13 (g): the empty hero says the answer and keeps Add a transaction by hand", async () => {
  const p = familyPlan(); p.transactions = [];
  const r = await page(p);
  assert.equal(textOf(r.root.querySelector("h1")), "No transactions yet");
  assert.match(r.text(), /You can also add a transaction by hand below\./);
  assert.equal(buttons(r.root, "Add a transaction by hand").length, 1);
  const none = familyPlan(); none.transactions = []; none.accounts = [];
  const n = await page(none);
  assert.equal(textOf(n.root.querySelector("h1")), "No transactions yet");
  assert.match(n.text(), /First add your checking account or card/);
  assert.equal(buttons(n.root, "Add a transaction by hand").length, 0);
});
