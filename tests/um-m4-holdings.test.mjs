// tests/um-m4-holdings.test.mjs -- Holdings, usability review p6-holdings-first-view and p6-holdings-add-errors (2026-11-26):
// the total once (the tiles add up to it: what you paid and what it gained, no sign on the gain), an account whose holdings
// and Net worth balance differ says which one the plan counts and where to change it, a failed add says what is missing at
// the box, and the green line after an add sits under the new row (with "Pick its kind" when its kind is not known).
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, differs, gapWarning } from "../modules/investments/holdings/compute.js";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { renderPage, textOf, FakeElement } from "../qa/fixtures/fake-dom.mjs";

const T = "2026-11-15";
const view = new URL("../modules/investments/holdings/view.js", import.meta.url);
FakeElement.prototype.getBoundingClientRect ??= () => ({ top: 100, bottom: 200 });
globalThis.window ??= { innerHeight: 844 };
const page = async (plan, route = { rest: [], query: {} }) => {
  const r = await renderPage(view, plan, T, { route });
  return { ...r, button: (w) => r.root.querySelectorAll("button").find((b) => textOf(b) === w), tiles: () => r.root.querySelectorAll(".stat").map((s) => [textOf(s.querySelector(".stat-label")), textOf(s.querySelector(".stat-value")).replace(/​/g, ""), textOf(s.querySelector(".stat-sub") ?? new FakeElement("i"))]) };
};
const fill = (form, typed) => { for (const [k, v] of Object.entries(typed)) form.querySelector(`[name="${k}"]`).value = v; form.reset = () => {}; form.dispatch("submit"); };
const gapPlan = () => { const p = investmentsPlan(); p.accounts.find((a) => a.id === "brk").balance = 140000; return p; };

test("compute (additions only): differs() marks an account more than $500 and 2% off its Net worth balance; gapWarning() is that warning", () => {
  const same = compute(investmentsPlan(), { today: T });
  assert.deepEqual(same.byAccount.map((a) => [a.accountId, differs(a)]), [["brk", false], ["k401", false], ["ira", false], ["roth", false]], "$2,000 on $520,000 and $500 are small");
  assert.ok(!("differs" in same.byAccount[0]) && !("gapWarnings" in same), "compute()'s output is as it was (other pages digest it)");
  const off = compute(gapPlan(), { today: T });
  const brk = off.byAccount.find((a) => a.accountId === "brk");
  assert.equal(differs(brk), true);
  assert.equal(brk.gap, -11000, "gap keeps its meaning: balance minus holdings");
  assert.equal(gapWarning(brk), "Brokerage: the holdings add up to 151,000 but the account balance on Net worth says 140,000.");
  assert.ok(off.warnings.includes(gapWarning(brk)), "compute() still gives it, word for word");
  const none = investmentsPlan(); none.holdings = none.holdings.filter((h) => h.accountId !== "brk"); none.accounts.find((a) => a.id === "brk").balance = 5000;
  assert.equal(differs(compute(none, { today: T }).byAccount.find((a) => a.accountId === "brk")), false, "an account with no holdings typed is not off");
});

test("the total once: the headline says it; the tiles are what you paid, what it gained (no sign) and the share in stocks", async () => {
  const r = await page(investmentsPlan());
  assert.match(textOf(r.root.querySelector("h1")), /^\$969,500 invested$/);
  assert.deepEqual(r.tiles(), [["What you paid", "$738,900", ""], ["Gained so far", "$230,600", "up 31.2%"], ["In stocks", "90%", "not counting ACME"]]);   // uw w2: the sub names what the share leaves out (was "of what is classified")
  const lede = textOf(r.root.querySelector(".lede"));
  assert.equal(lede, "8 funds and stocks in 4 accounts.", "the gain and the stock share are the tiles'");   // uw w2: the builder's reason left the lede
  assert.doesNotMatch(r.text(), /Worth\b|cost basis|Net worth balance/);
  // no sign on a figure: "+$230,600" was 9 characters and broke over two lines in a tile two across at 390 px
  for (const [, v] of r.tiles()) assert.match(v, /^[$\d]/, v);
});

test("a loss says so in the label; with nothing paid typed there is no paid or gain tile", async () => {
  const p = investmentsPlan(); for (const h of p.holdings) h.costBasis *= 1.6;
  const r = await page(p);
  const [paid, lost] = r.tiles();
  assert.equal(paid[0], "What you paid");
  assert.deepEqual(lost, ["Lost so far", "$212,740", "down 18.0%"]);
  const q = investmentsPlan(); for (const h of q.holdings) h.costBasis = null;
  const n = await page(q);
  assert.deepEqual(n.tiles().map((t) => t[0]), ["In stocks"]);
  assert.match(textOf(n.root.querySelector(".lede")), /; what you paid is not typed yet\./);
});

test("holdings far from the Net worth balance: the account's own card says which the plan counts, with the way to change it", async () => {
  const r = await page(gapPlan());
  const card = r.root.querySelectorAll(".card").find((c) => textOf(c.querySelector("h2") ?? new FakeElement("i")) === "Brokerage");
  const line = card.querySelector(".notice");
  assert.ok(line.classList.contains("warn"));
  assert.equal(textOf(line), "Your plan counts this account at $140,000, its balance on Net worth; these holdings add up to $151,000. Change the balance on Net worth ›");
  assert.equal(line.querySelector("a").getAttribute("href"), "#/balance/net-worth?edit=brk&back=investments/holdings");
  const top = r.root.children.filter((c) => c.classList?.contains("notice")).map((n) => textOf(n));
  assert.ok(!top.some((t) => /the holdings add up to/.test(t)), "said once, on the card");
  // a small gap (prices moved since the balance was typed) says nothing
  const s = await page(investmentsPlan());
  assert.doesNotMatch(s.text(), /Your plan counts this account/);
});

test("a failed add says what is missing at the box; one account only is already chosen", async () => {
  const p = investmentsPlan(); p.holdings = [];
  const r = await page(p);
  const form = r.root.querySelector("form");
  fill(form, { accountId: "brk", symbol: "   ", shares: "5" });
  assert.equal(r.saved.length, 0, "a symbol of spaces is not saved");
  const one = investmentsPlan(); one.holdings = []; one.accounts = one.accounts.filter((a) => !["k401", "ira", "roth"].includes(a.id));
  const o = await page(one);
  const sel = o.root.querySelector("form").querySelector('[name="accountId"]');
  assert.equal(sel.value, "brk");
  assert.ok(!sel.querySelectorAll("option").some((x) => textOf(x) === "Pick the account"), "nothing to pick");
  const many = await page(p);
  assert.ok(many.root.querySelector("form").querySelector('[name="accountId"]').querySelectorAll("option").some((x) => textOf(x) === "Pick the account"), "several: it asks");
});

test("after an add the green line sits right under the new row; a holding of no known kind offers Pick its kind", async () => {
  const r = await page(investmentsPlan());
  r.button("+ Add a holding").click();
  fill(r.root.querySelector("form"), { accountId: "brk", symbol: "QQQX", shares: "10", price: "5" });
  const after = await page(r.saved.at(-1));
  const added = r.saved.at(-1).holdings.at(-1);
  const row = after.root.querySelectorAll("li").find((li) => li.getAttribute("data-id") === added.id);
  const next = row.parentNode.children[row.parentNode.children.indexOf(row) + 1];
  assert.ok(next.classList.contains("row-line"));
  assert.equal(textOf(next.querySelector(".notice")).replace("Pick its kind", "").trim(), "QQQX added to Brokerage. What kind of investment is it? Pick one so Allocation can count it.");
  after.button("Pick its kind").click();
  assert.equal(after.saved.length, 0, "opening the form writes nothing");
  assert.match(after.text(), /Edit: QQQX/);
  // a known fund: the plain line, under its row, and not again at the top
  const k = await page(investmentsPlan());
  k.button("+ Add a holding").click();
  fill(k.root.querySelector("form"), { accountId: "ira", symbol: "VXUS", shares: "5", price: "60" });
  const shown = await page(k.saved.at(-1));
  const lines = shown.root.querySelectorAll(".notice").filter((n) => n.classList.contains("ok"));
  assert.equal(lines.length, 1);
  assert.equal(textOf(lines[0]), "VXUS added to Lee's IRA.");
  assert.ok(lines[0].closest(".row-line"));
  assert.equal(shown.button("Pick its kind"), undefined);
});
