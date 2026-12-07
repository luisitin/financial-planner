// tests/un-n1-tax-pages.test.mjs -- usability batch un, track n1 (2026-11-26 review: p9-projection-dev-notice,
// p9-hero-density-everywhere, p9-projection-rows, p9-brackets-length). Tax, year by year says the flat rate's difference in a
// person's words with one outlined button to Withdrawal order (which owns the switch), no tile repeats it, the brackets tile is a
// short value with its sentence, and a year on the phone leads with year, ages and tax. Bracket explorer: the headline, one
// sentence of about 25 words, two tiles, and the other three behind "3 more numbers".
import { test } from "node:test";
import assert from "node:assert/strict";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { migrate } from "../core/schema/migrate.js";
import * as P from "../modules/taxes/projection/compute.js";
import * as B from "../modules/taxes/brackets/compute.js";

const T = "2026-11-26";
const usd = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
const pct = (x) => `${Math.round(x * 100)}%`;
const words = (s) => s.split(/\s+/).filter(Boolean).length;

async function draw(page, plan) {
  const { FakeElement, textOf } = await import("../qa/fixtures/fake-dom.mjs");
  const ui = await import("../core/ui/dom.js");
  const fmt = await import("../core/format.js");
  const { render } = await import(`../modules/taxes/${page}/view.js`);
  const saved = [];
  const root = new FakeElement("main");
  render(root, { ui, fmt: { ...fmt, today: () => T }, plan, route: { group: "taxes", id: page, rest: [], query: {} }, module: { group: "taxes", id: page }, store: { get: () => plan, update: (fn) => saved.push(fn) }, redraw() {} });
  return { root, saved, textOf };
}

test("flatNote: the flat rate, what it comes to, what the real rates come to, and where the switch is", () => {
  assert.equal(P.flatNote(0.15, 170917.4, 174664.2), "The retirement pages take one flat 15% off money taken from pre-tax accounts: $170,917 over these years. At the real rates it comes to $174,664. To use them, tap Work out tax at the real rates on Withdrawal order.");
  assert.ok(P.flatNote(0.2, 1, 2).endsWith(P.FLAT_NOTE_END));
  assert.equal(P.FLAT_NOTE_HREF, "#/retirement/withdrawal-order");
  assert.ok(!/projection pages|setting/.test(P.flatNote(0.15, 1, 2)), "no builder words");
});

test("compute: a flat-rate plan's note is flatNote of its own figures; on the real rates there is none", () => {
  const p = migrate(familyPlan(T));
  p.retirement.taxMode = "flat";
  const d = P.compute(p, { today: T });
  const n = d.notes.find((x) => x.endsWith(P.FLAT_NOTE_END));
  assert.equal(n, P.flatNote(p.retirement.taxRate ?? 0.15, d.flatTaxes, d.totals.taxes));
  p.retirement.taxMode = "brackets";
  const on = P.compute(p, { today: T });
  assert.ok(!on.notes.some((x) => x.endsWith(P.FLAT_NOTE_END)));
});

test("mainBracket: the bracket most years reach, a tie to the lower rate, and the rest", () => {
  assert.equal(P.mainBracket([]), null);
  assert.equal(P.mainBracket(undefined), null);
  assert.deepEqual(P.mainBracket([{ rate: 0.1, years: 1 }, { rate: 0.12, years: 30 }]), { rate: 0.12, years: 30, total: 31, others: [{ rate: 0.1, years: 1 }] });
  assert.deepEqual(P.mainBracket([{ rate: 0.1, years: 4 }, { rate: 0.12, years: 4 }]), { rate: 0.1, years: 4, total: 8, others: [{ rate: 0.12, years: 4 }] });
  assert.deepEqual(P.mainBracket([{ rate: 0.22, years: 5 }]), { rate: 0.22, years: 5, total: 5, others: [] });
});

test("rowLine: what a year counts in plain words, never 'ordinary'", () => {
  const r = { ordinary: 20283, socialSecurity: 34800, taxableSocialSecurity: 29580, qualified: 20431, bracketRate: 0.1, conversion: 0, rmd: 0, state: 512 };
  assert.equal(P.rowLine(r, usd, pct), "Counts $20,283 pay and withdrawals, $29,580 of Social Security, $20,431 gains · 10% bracket");
  assert.equal(P.rowLine(r, usd, pct, "Ohio"), "Counts $20,283 pay and withdrawals, $29,580 of Social Security, $20,431 gains · 10% bracket · $512 Ohio tax");
  assert.equal(P.rowLine({ ...r, socialSecurity: 0, qualified: 0, conversion: 9000, rmd: 4000, bracketRate: null }, usd, pct), "Counts $20,283 pay and withdrawals ($9,000 moved to a Roth, $4,000 required by law)");
  assert.ok(!/ordinary/i.test(P.rowLine(r, usd, pct)));
});

test("Tax, year by year: the note in a person's words with one outlined button to Withdrawal order, and no flat-rate tile", async () => {
  const p = migrate(familyPlan(T)); p.retirement.taxMode = "flat";
  const { root, saved, textOf } = await draw("projection", p);
  const t = textOf(root);
  assert.match(t, /The retirement pages take one flat \d+% off money taken from pre-tax accounts/);
  assert.ok(!/Flat setting would say|projection pages/.test(t));
  const notice = root.all().find((e) => /\bnotice\b/.test(e.className ?? "") && textOf(e).includes(P.FLAT_NOTE_END));
  const a = notice.all().filter((e) => e.tagName === "A");
  assert.deepEqual(a.map((e) => [e.getAttribute("href"), e.className, textOf(e)]), [[P.FLAT_NOTE_HREF, "btn secondary", "Open Withdrawal order"]]);
  // on the real rates: no note, no tile
  p.retirement.taxMode = "brackets";
  const on = await draw("projection", p);
  assert.ok(!textOf(on.root).includes(P.FLAT_NOTE_END) && !/Flat setting would say/.test(textOf(on.root)));
  assert.equal(saved.length + on.saved.length, 0, "nothing on this page writes the plan");
});

test("Tax, year by year: Years by bracket is a short value with its sentence; a year's line has no 'ordinary'", async () => {
  const p = migrate(familyPlan(T));
  const { root, textOf } = await draw("projection", p);
  const tile = root.all().find((e) => /\bstat\b/.test(e.className ?? "") && textOf(e).includes("Years by bracket"));
  const value = tile.all().find((e) => /\bstat-value\b|\bv\b|\bvalue\b/.test(e.className ?? ""));
  if (value) assert.ok(textOf(value).length <= 16, textOf(value));
  assert.match(textOf(tile), /(Every year|The one year|\d+ of \d+ years)/);
  assert.match(textOf(tile), /in the \d+% bracket/);
  // the year list's lines (the gains part's own records say other words)
  const narrow = root.all().find((e) => /\bonly-narrow\b/.test(e.className ?? ""));
  const sub = narrow.all().filter((e) => /\brec-sub\b/.test(e.className ?? "")).map((e) => textOf(e));
  assert.ok(sub.length > 0 && sub.every((s) => s.startsWith("Counts ") && !/ordinary/i.test(s)), sub.find((s) => !s.startsWith("Counts ")));
  const wide = root.all().find((e) => /\bonly-wide\b/.test(e.className ?? ""));
  assert.ok(!/ordinary/i.test(textOf(wide) + textOf(narrow)), "neither the phone list nor the wide table says 'ordinary'");
});

test("nextLine: about 25 words on what the next dollar costs; null without income", () => {
  const d = B.compute(familyPlan(T), { today: T });
  const s = B.nextLine(d, usd);
  assert.ok(words(s) <= 28, `${words(s)} words: ${s}`);
  assert.match(s, /^\$[\d,]+ of taxable income in 2026\. The next dollar costs about \d+ cents in federal tax; the \d+% rate starts \$[\d,]+ further up\.$/);
  assert.equal(B.nextLine({ ...d, hasIncome: false }, usd), null);
  assert.match(B.nextLine({ ...d, roomInBracket: Infinity }, usd), /You are in the top bracket: the next dollar costs about \d+ cents in federal tax\.$/);
  assert.match(B.nextLine({ ...d, marginal: 0 }, usd), /The next dollar costs no federal tax;/);
  assert.match(B.nextLine({ ...d, whose: "Ana" }, usd), /^On Ana's return, \$/);
});

test("Bracket explorer: headline, one sentence, two tiles; the slices and the list keep every figure", async () => {
  const p = familyPlan(T);
  const { root, textOf } = await draw("brackets", p);
  const d = B.compute(p, { today: T, extra: 10000 });
  const hero = root.all().find((e) => /\bhero\b/.test(e.className ?? ""));
  const lede = hero.all().find((e) => /\blede\b/.test(e.className ?? ""));
  // uu-u6 (p9-bracket-23): the page draws the sentence with its reason beside the cents
  assert.equal(textOf(lede), B.nextLine(d, (n) => `$${Math.round(n).toLocaleString("en-US")}`, { why: true }));
  const part = root.all().find((e) => e.dataset?.part === "numbers");
  const outside = root.all().filter((e) => /\bstat\b/.test(e.className ?? "") && !/stat-/.test(e.className ?? "") && !part.all().includes(e));
  // two tiles before the what-if, three in it
  assert.deepEqual(outside.slice(0, 2).map((e) => /Room left/.test(textOf(e)) || /Overall rate/.test(textOf(e))), [true, true]);
  const t = textOf(root);
  for (const l of d.ladder) assert.ok(t.includes(l.filled > 0 ? "of yours:" : "none of yours"));
  for (const s of d.above) if (Number.isFinite(s.amount)) assert.ok(t.includes(`The next $${Math.round(s.amount).toLocaleString("en-US")}`), `slice ${s.amount}`);
  // the job j02 quotes these words: they stay in the page
  const fs = await import("node:fs");
  assert.ok(fs.readFileSync(new URL("../modules/taxes/brackets/view.js", import.meta.url), "utf8").includes("more than the bracket: benefits or gains get pulled along"));
});
