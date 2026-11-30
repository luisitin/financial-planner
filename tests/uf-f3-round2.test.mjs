// tests/uf-f3-round2.test.mjs -- usability batch uf, track f3, items 5 to 7 (2026-11-30): a page's first sentence is true to
// the numbers its own compute() gives, for every invented household (tests/uf-f3-plans.mjs). Words only: no compute.js of
// these pages is in the change.
//   Performance (p6-perf-headline): when only some investment accounts have two saved balances, the title names them and
//     the lede says how much of the whole they hold; when every account counts, the title is the rate alone, as before.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { plans, T } from "./uf-f3-plans.mjs";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { migrate } from "../core/schema/migrate.js";
import { compute as perfOf } from "../modules/investments/performance/compute.js";
import * as PW from "../modules/investments/performance/words.js";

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
