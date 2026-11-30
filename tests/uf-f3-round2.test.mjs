// tests/uf-f3-round2.test.mjs -- usability batch uf, track f3, items 5 to 7 (2026-11-30): a page's first sentence is true to
// the numbers its own compute() gives, for every invented household (tests/uf-f3-plans.mjs). Words only: no compute.js of
// these pages is in the change.
//   Performance (p6-perf-headline): when only some investment accounts have two saved balances, the title names them and
//     the lede says how much of the whole they hold; when every account counts, the title is the rate alone, as before.
//   Rebalance (p6-rebalance-first-view): the answer first (how many kinds are off target, what moving fixes it, the tax),
//     the trades right under it as stacked records, "I have new money to invest" one quiet tap away; no filled button
//     on the answer; its save stays open with a green line naming the new answer and an Undo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { plans, T } from "./uf-f3-plans.mjs";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { migrate } from "../core/schema/migrate.js";
import { compute as perfOf } from "../modules/investments/performance/compute.js";
import * as PW from "../modules/investments/performance/words.js";
import { compute as rebOf } from "../modules/investments/rebalance/compute.js";
import { answerWords } from "../modules/investments/rebalance/view.js";
import * as fmt from "../core/format.js";
import { FakeElement } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";

const ALL = await plans();
const url = (k) => new URL(`../modules/${k}/view.js`, import.meta.url).href;
const lede = (root) => textOf(root.all().find((e) => /\blede\b/.test(e.className || "")) ?? root);
const h1Of = (root) => textOf(root.all().find((e) => e.tagName === "H1"));

test("Performance: the title speaks for the accounts it measures, for every household", async () => {
  let some = 0, every = 0;
  for (const { name, plan } of [...ALL, { name: "investments", plan: migrate(investmentsPlan()) }]) {
    const d = perfOf(structuredClone(plan), { today: T });
    if (!d.ready) continue;
    const r = await renderPage(url("investments/performance"), plan, T);
    const ready = d.accounts.filter((a) => a.ready);
    const title = h1Of(r.root), first = lede(r.root);
    assert.ok(title.includes(PW.pc(d.overall.twrAnnual)), name);
    if (ready.length < d.accounts.length) {
      some++;
      if (ready.length === 1) assert.ok(title.startsWith(`${ready[0].name}: `), `${name}: ${title}`);
      else assert.ok(title.startsWith(`${ready.length} accounts: `), `${name}: ${title}`);
      for (const a of ready) assert.ok(first.includes(a.name), `${name}: ${first}`);
      // the share said is the measured accounts' balances over every investment account's
      const bal = (id) => Math.max(0, Number(plan.accounts.find((a) => a.id === id)?.balance) || 0);
      const whole = d.accounts.reduce((s, a) => s + bal(a.accountId), 0), part = ready.reduce((s, a) => s + bal(a.accountId), 0);
      if (whole > 0) assert.ok(first.includes(`${PW.shareOfWhole(part / whole)} of your investments`), `${name}: ${first}`);
    } else {
      every++;
      assert.match(title, /^[+−]\d/, `${name}: every account counts, the rate alone`);
      assert.match(first, /^From /, name);
    }
  }
  assert.ok(some >= 1, "a household with accounts left out");
});

test("Performance: the invented investor household, as the reviewer saw it", async () => {
  const plan = migrate(investmentsPlan());
  const r = await renderPage(url("investments/performance"), plan, T);
  assert.equal(h1Of(r.root), "Brokerage: +15.0% a year");
  // (uf-f3 fix P13: one block: what is measured, its share, the others waiting, and the button that fixes it, in the hero;
  // the notice that said the same under it is not drawn; the tile names the account; "You earned" only a point apart)
  assert.match(lede(r.root), /^Only Brokerage is measured: it holds 16% of your investments; your other 3 accounts need one more saved balance\. From 9\/16\/2025 to 9\/16\/2026: \$120,000 grew to \$151,000/);
  const hero = r.root.all().find((e) => /\bhero\b/.test(e.className || ""));
  assert.match(textOf(hero), /Save today's totals on Net worth$/);
  const text = textOf(r.root);
  assert.doesNotMatch(text, /only one saved balance/);
  assert.match(text, /Brokerage earned/);
  const d = perfOf(structuredClone(plan), { today: T });
  assert.equal(/You earned \+/.test(text), Math.abs(d.overall.mwr - d.overall.twrAnnual) >= 0.01);
  // two of three measured; a share that rounds to nothing or to all
  assert.equal(PW.heroTitle({ names: ["A", "B"], share: 0.4 }, 0.05, false), "2 accounts: +5.0% a year");
  assert.equal(PW.heroPart({ names: ["A", "B"], share: 0.4 }), "Only A and B are measured: they hold 40% of your investments. ");
  assert.equal(PW.heroPart({ names: ["A"], share: null }, 1), "Only A is measured; your other account needs one more saved balance. ");
  assert.equal(PW.shareOfWhole(0.003), "less than 1%");
  assert.equal(PW.shareOfWhole(0.998), "almost all");
  assert.equal(PW.heroTitle(null, 0.05, true), "+5.0% a year so far");
});

// a page drawn the way the shell draws it: after a store update the test draws it again (the shell does so 50 ms later)
async function live(key, plan0, today = T) {
  const { render } = await import(url(key));
  const P = { plan: migrate(structuredClone(plan0)), saved: [], route: { group: key.split("/")[0], id: key.split("/")[1], rest: [], query: {} } };
  P.draw = () => { P.root = new FakeElement("main"); render(P.root, { ui, fmt: { ...fmt, today: () => today }, plan: P.plan, route: P.route, module: { group: P.route.group, id: P.route.id },
    store: { get: () => P.plan, update: (fn) => { const d = structuredClone(P.plan); fn(d); P.saved.push(d); P.plan = d; } }, redraw: P.draw }); return P; };
  P.part = (id) => P.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === id);
  P.filled = () => P.root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className || ""))) && /\bbtn\b|^$/.test(String(e.className || "")) && !/\bsecondary\b|\bchip\b|\blink\b|\bquiet\b|\bghost\b/.test(String(e.className || "")) && !e.closest?.("details"));
  return P.draw();
}
const money = (n) => fmt.money(n, "USD");

test("Rebalance: the answer is true to compute and the trades come right under it, for every household", async () => {
  let n = 0;
  for (const { name, plan } of [...ALL, { name: "investments", plan: migrate(investmentsPlan()) }]) {
    const d = rebOf(structuredClone(plan), { today: T });
    if (!d.ready || d.waiting || d.onlyInFund) continue;
    n++;
    const r = await renderPage(url("investments/rebalance"), plan, T);
    const said = lede(r.root);
    assert.equal(said, answerWords(d, money), name);
    if (d.needed) {
      assert.ok(said.startsWith(d.flaggedCount === 1 ? "One kind of investment is off target." : `${d.flaggedCount} kinds of investment are off target.`), name);
      if (!d.newMoneyEnough) assert.ok(said.includes(money(d.sells.reduce((s, t) => s + t.amount, 0))), name);
      assert.equal(/may be taxed/.test(said), d.taxableSells > 0 && !d.newMoneyEnough, name);
      // the card right after the hero is the trades, one record per sell and buy, no pill repeating the verb
      const cards = r.root.children;
      assert.match(textOf(cards[1]), /^The trades/, name);
      assert.equal(cards[1].all().filter((e) => e.tagName === "LI").length, d.trades.length || 0, name);
      assert.equal(cards[1].all().filter((e) => /\bpill\b/.test(e.className || "")).length, 0, name);
    }
    const fold = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "money");
    assert.ok(fold && !fold.open, `${name}: new money is one quiet tap away`);
  }
  assert.ok(n >= 1);
});

test("Rebalance: the invented investor household, as the reviewer saw it; new money saved, said and undone", async () => {
  const P = await live("investments/rebalance", investmentsPlan());
  assert.equal(lede(P.root), "4 kinds of investment are off target. Moving $179,850 fixes it, all in accounts where a sale costs no tax.");
  assert.match(textOf(P.root.children[1]), /^The trades Sell FXAIX \$73,250 Sam's 401\(k\) · US stocks · no tax inside this account/);
  assert.match(textOf(P.root.children[1]), /Buy Bonds \$106,600 Lee's IRA · pick a fund of this kind/);
  assert.deepEqual(P.root.all().filter((e) => e.tagName === "DETAILS").map((e) => e.dataset.part), ["money", "trade", "how"]);
  assert.equal(P.filled().length, 0, "no filled button on the answer");
  // the box saves at once, its part stays open with the new answer in green and an Undo
  const form = P.part("money").all().find((e) => e.tagName === "FORM");
  const submit = form.all().find((e) => e.tagName === "BUTTON" && e.getAttribute("type") === "submit");
  assert.equal(textOf(submit), "Show what it buys"); assert.match(String(submit.className), /\bsecondary\b/);
  form.querySelector('[name="newMoney"]').value = "10000"; form.dispatch("submit");
  await new Promise((r) => setTimeout(r, 0));
  P.draw();
  assert.equal(P.plan.investments.newMoney, 10000);
  const d = rebOf(P.plan, { today: T });
  assert.equal(lede(P.root), answerWords(d, money));
  assert.match(lede(P.root), /^4 kinds of investment are off target\. Your \$10,000 of new money helps but is not enough on its own; the full rebalance below moves \$179,850, all in accounts where a sale costs no tax\.$/);
  assert.ok(P.part("money").open, "the saved part stays open");
  const green = P.part("money").all().find((e) => /\bok\b/.test(e.className || "") && /Saved\./.test(textOf(e)));
  assert.ok(green && textOf(green).includes(answerWords(d, money)), "the green line names the new answer");
  const undo = green.all().find((e) => e.tagName === "BUTTON" && /Undo/.test(textOf(e)));
  undo.dispatch("click");
  P.draw();
  assert.equal(P.plan.investments.newMoney ?? 0, 0, "Undo puts it back");
});
