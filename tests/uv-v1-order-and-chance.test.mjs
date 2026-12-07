// tests/uv-v1-order-and-chance.test.mjs -- usability batch uv, track v1 (p8-seq-contradiction, j3-15; S17, S18, S19 for these
// two pages). Order of returns: when the bad years first end higher, the first sentence compares the low points (or gives the
// range of endings), never "do not lower"; the one filled button offers a cash buffer only where the household's own runs
// rank the bad years first lowest. Chance the money lasts: the plan it tested (who stops at what age, the monthly spending) is
// said under the answer, with the same figures Will the money last? uses. Both pages end with "More on this".
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { plans, T } from "./uf-f3-plans.mjs";
import * as fmt from "../core/format.js";
import { compute as seqOf } from "../modules/retirement/sequence-risk/compute.js";
import { orderSays, rankOf, roundedMoney, nextOf as seqNext } from "../modules/retirement/sequence-risk/view.js";
import { compute as chanceOf } from "../modules/retirement/monte-carlo/compute.js";
import { testedWords, nextOf as chanceNext } from "../modules/retirement/monte-carlo/view.js";
import { compute as projOf, stopWho, monthShown } from "../modules/retirement/projection/compute.js";
import { loadApp, draw, firstCard, isFilled } from "../qa/first-view-lib.mjs";

const ALL = await plans();
const url = (k) => new URL(`../modules/${k}/view.js`, import.meta.url).href;
const lede = (root) => textOf(root.all().find((e) => /\blede\b/.test(e.className || "")) ?? root);
const filled = (root) => root.all().filter((e) => (e.tagName === "A" && /\bbtn\b/.test(e.className || "") && !/\bsecondary\b/.test(e.className || "")));
const money = (n) => fmt.money(n, "USD");
const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;

test("Order of returns: notWorse never says 'do not lower'; case a names both low points; the cushion only where hurt", async () => {
  let a = 0, cushion = 0;
  for (const { name, plan } of ALL) {
    const d = seqOf(structuredClone(plan), { today: T });
    if (!d.ready || d.unknown) continue;
    const said = orderSays(d, "USD");
    const r = await renderPage(url("retirement/sequence-risk"), plan, T);
    assert.equal(lede(r.root), said.text, name);
    const by = Object.fromEntries(d.runs.map((x) => [x.key, x]));
    if (said.key === "notWorse") {
      assert.doesNotMatch(said.text, /do not lower/, name);
      if (by["worst-first"].lowestReal < by.actual.lowestReal && roundedMoney(by["worst-first"].lowestReal) !== roundedMoney(by.actual.lowestReal)) {
        a++;
        assert.ok(said.text.includes(`about ${roundedMoney(by["worst-first"].lowestReal)} at their lowest`), name);
        assert.ok(said.text.includes(`against about ${roundedMoney(by.actual.lowestReal)} in the order they really came`), name);
      }
    }
    const btns = filled(r.root);
    assert.equal(btns.length, 1, `${name}: one filled button`);
    assert.equal(btns[0].textContent === "Plan a cash buffer ›", said.hurt, name);
    assert.deepEqual({ href: btns[0].getAttribute("href"), label: btns[0].textContent }, seqNext(said), name);
    if (said.hurt) {
      cushion++;
      const w = rankOf(by["worst-first"]);
      assert.ok(w < rankOf(by.actual) && w < rankOf(by["best-first"]), `${name}: the cushion without the bad years first ranking lowest`);
    }
    // More on this: never the page itself, never where the button leads
    const rows = r.root.all().filter((e) => e.tagName === "A" && e.className === "row-link").map((e) => e.getAttribute("href"));
    assert.ok(rows.length >= 2 && !rows.includes(btns[0].getAttribute("href")) && !rows.includes("#/retirement/sequence-risk"), name);
  }
  assert.ok(a >= 1 && cushion >= 1, `case a seen ${a}, cushion seen ${cushion}`);
});

test("Chance the money lasts: the plan tested is Will the money last?'s own spending and stop ages", async () => {
  let n = 0;
  for (const { name, plan } of ALL) {
    const p = projOf(structuredClone(plan), { today: T });
    if (!p?.inputs) continue;
    const r = await renderPage(url("retirement/monte-carlo"), plan, T, { computeRemote: { "retirement/monte-carlo": (q, params) => chanceOf(q, { ...params, paths: 50 }) } });
    for (let i = 0; i < 5; i++) await new Promise((res) => setTimeout(res, 0));
    const line = r.root.all().find((e) => e.dataset?.tested !== undefined);
    const d = chanceOf(structuredClone(plan), { today: T, paths: 50, careful: false });
    if (!d.ready || d.unknown) { assert.ok(!line, `${name}: no tested line without an answer`); continue; }
    n++;
    assert.equal(monthShown(d.spendingYearly), monthShown(p.spendingYearly), `${name}: the same spending as Will the money last?`);
    const typed = (id) => Number((plan.household?.people ?? []).find((x) => x.id === id)?.retirementAge) > 0;
    const stop = stopWho(p.people, p.inputs.startYear, typed);
    const t = testedWords(stop, monthShown(p.spendingYearly), money);
    // (textOf puts a space between text nodes; the phone draws "(our guess)," with none)
    assert.equal(textOf(line).replace(/\s+/g, " ").replace(" ,", ","), t.text, name);
    assert.ok(t.text.includes(`about ${money(monthShown(p.spendingYearly))} a month`), name);
    const btns = filled(r.root);
    assert.equal(btns.length, 1, `${name}: one filled button`);
    assert.deepEqual({ href: btns[0].getAttribute("href"), label: btns[0].textContent }, chanceNext(stop), name);
  }
  assert.ok(n >= 5, `${n} households with an answer`);
});

test("first view for family, renterDebt, retiredCouple: one filled button, short first card, More on this", async () => {
  await loadApp();
  const want = {
    "retirement/sequence-risk": { family: ["Plan a cash buffer ›", "#/retirement/buckets"], renterDebt: ["Add what you own ›", "#/balance/net-worth"], retiredCouple: ["Will the money last? ›", "#/retirement/projection"] },
    "retirement/monte-carlo": { family: ["Try another age to stop ›", "#/retirement/projection"], renterDebt: ["Add what you own ›", "#/balance/net-worth"], retiredCouple: ["Try another age to stop ›", "#/retirement/projection"] },
  };
  for (const [key, by] of Object.entries(want)) for (const [who, [label, href]] of Object.entries(by)) {
    const r = await draw(key, who);
    assert.equal(r.error, null, `${key} ${who}`);
    const f = r.root.all().filter((e) => isFilled(e));
    assert.equal(f.length, 1, `${key} ${who}: ${f.map((e) => e.textContent).join(" | ")}`);
    assert.deepEqual([f[0].textContent, f[0].getAttribute("href")], [label, href], `${key} ${who}`);
    assert.ok(label.length <= 32);
    const fc = firstCard(r.root);
    if (key === "retirement/sequence-risk") assert.ok(fc.words <= 40, `${who}: ${fc.words} words`);
    const tested = r.root.all().find((e) => e.dataset?.tested !== undefined);
    if (key === "retirement/monte-carlo" && who !== "renterDebt") assert.ok(tested && words(textOf(tested)) <= 25, `${who}: ${tested && textOf(tested)}`);
    const card = r.root.all().find((e) => e.dataset?.links !== undefined);
    if (who === "renterDebt") continue;   // no answer yet: the shared block alone, as before
    assert.ok(card, `${key} ${who}: More on this`);
    const rows = card.all().filter((e) => e.tagName === "A").map((e) => e.getAttribute("href"));
    assert.ok(rows.length >= 2 && !rows.includes(`#/${key}`) && !rows.includes(href), `${key} ${who}: ${rows}`);
  }
});
