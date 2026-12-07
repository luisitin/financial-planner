// tests/uv-v2-roth-answer.test.mjs -- usability review j3-21, j3-22, p8-roth-headline, j3-26 and kit j59 / j94 (2026-12-07):
// Roth conversions says its answer as the heading (the gain to $100, best against none from compute.js), the moves whole
// (the span and the total, never two years alone), the same total in the line under the heading and in the best row, at most
// 40 words under the heading, the projection's three notes without a bracketed page name and with a button to that page, and
// "More on this" last. compute.js is untouched: every figure here is read from it. Invented households only (qa/).
import { test } from "node:test";
import assert from "node:assert/strict";
import { firstCard } from "../qa/first-view-lib.mjs";
import { renderPage } from "../qa/fixtures/fake-dom.mjs";
import { migrate } from "../core/schema/migrate.js";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import * as rc from "../qa/fixtures/retiree-cases.mjs";
import * as round8 from "../qa/fixtures/round8-households.mjs";
import * as personas from "../qa/fixtures/setup-personas.mjs";
import { compute } from "../modules/retirement/roth-conversions/compute.js";

const VIEW = new URL("../modules/retirement/roth-conversions/view.js", import.meta.url).href;
const T = "2026-11-13";
const r100 = (n) => `$${(Math.round(n / 100) * 100).toLocaleString("en-US")}`;
const hero = (root) => root.all().find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className));
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && !/\b(secondary|chip|row-link)\b/.test(e.className));
const PLANS = [
  ...ARCHETYPES.map((a) => [`${a.id}/base`, a.build]),
  ["family", () => familyPlan(T)], ["retiredCouple", retiredCouplePlan], ["renterDebt", renterDebtPlan],
  ...Object.entries(rc).filter(([, f]) => typeof f === "function").map(([k, f]) => [k, () => f()]),
  ...Object.entries(round8).filter(([k, f]) => typeof f === "function" && /Plan$/.test(k)).map(([k, f]) => [k, () => f()]),
  ...["sam", "jordan", "patLee", "ruth"].map((n) => [`persona ${n}`, () => personas.finishSetup(n, personas[n](T), T)]),
];

test("every household the page answers for: the heading is the answer, the totals agree, at most 40 words under it", async () => {
  let helps = 0;
  for (const [name, build] of PLANS) {
    const plan = migrate(structuredClone(build()));
    const d = compute(plan, { today: T });
    if (!d.ready) continue;
    const { root, text } = await renderPage(VIEW, plan, T);
    const h = hero(root);
    const h1 = h.all().find((e) => e.tagName === "H1").textContent;
    assert.notEqual(h1, "Roth conversions", `${name}: the heading is the answer, not the page's name`);
    const fc = firstCard(root);
    // the answers this job rewrote (helps, small) stay at 40 words; the others keep their sentences (not changed here)
    if (d.verdict === "helps") assert.ok(fc && fc.words <= 40, `${name}: ${fc?.words} words under "${fc?.heading}"`);
    const words = h.all().filter((e) => e.tagName === "P").map((p) => p.textContent).join(" ");
    const best = d.options.find((o) => o.best);
    if (d.verdict === "helps") {
      const gain = best.endAfterTaxReal - d.none.endAfterTaxReal;
      const small = gain < 0.02 * Math.max(1, d.none.endAfterTaxReal);
      if (!small) { helps++; assert.equal(h1, `Moving money to a Roth could leave you about ${r100(gain)} better off`, name); }
      else assert.equal(h1, "Moving money to a Roth makes little difference for you", name);
      // the total under the heading is the best row's, to $100
      const moves = best.moves;
      const total = moves.length === 1 ? moves[0].real : moves.reduce((t, m) => t + m.real, 0);
      const steady = moves.length > 1 && moves.every((m, i) => i === 0 || m.year === moves[i - 1].year + 1) && Math.max(...moves.map((m) => m.real)) <= 1.25 * Math.min(...moves.map((m) => m.real));
      if (!steady) assert.ok(words.includes(`about ${r100(total)} to a Roth`), `${name}: ${words}`);
      assert.ok(text().includes(`Moves about ${r100(best.totalConvertedReal)} in all.`), `${name}: the best row's total`);
      assert.ok(Math.abs(best.totalConvertedReal - total) < 1, `${name}: the moves add up to the row's total`);
      // a line that names years names the first and the last of the moves
      const ys = [...words.matchAll(/\b(20\d\d)\b/g)].map((m) => Number(m[1]));
      if (ys.length) assert.deepEqual([ys[0], ys.at(-1)], [moves[0].year, moves.at(-1).year], `${name}: ${words}`);
      assert.ok(!/, then about/.test(words), `${name}: two years alone`);
      // one filled button where there was one; the small case keeps its outlined button (the owner's to decide)
      assert.ok(filled(root).length <= 1, name);
      if (small) assert.equal(filled(root).length, 0, `${name}: the small case's button stays outlined`);
    } else if (d.verdict === "fails") assert.equal(h1, `The money runs out in ${d.none.failYear} either way`, name);
    else if (d.verdict === "no-help") assert.equal(h1, "Moving money to a Roth would not leave you more", name);
    else if (d.verdict === "no-pretax") assert.equal(h1, "Nothing to move to a Roth", name);
    // the projection's notes: no bracketed page name, and each with its button to that page
    const t = text();
    assert.ok(!/\((What you save for retirement|Social Security page)\)/.test(t), `${name}: a page name in brackets`);
    const notices = root.all().filter((e) => /\bnotice\b/.test(e.className));
    for (const [said, href, label] of [["You have not entered any retirement saving", "#/retirement/contributions", "Add what you save ›"], ["is left over. That stays in checking", "#/retirement/contributions", "Add what you save ›"], ["No Social Security estimate yet", "#/retirement/social-security", "Add Social Security ›"]]) {
      const n = notices.find((x) => x.textContent.includes(said));
      if (!n) continue;
      const a = n.all().find((e) => e.tagName === "A");
      assert.ok(a && a.attrs?.href === href && a.textContent === label && /\bbtn secondary\b/.test(a.className), `${name}: ${said}`);
    }
    // "More on this" is last
    const links = root.childNodes.at(-1);
    assert.ok(links?.dataset?.links !== undefined, `${name}: More on this last`);
  }
  assert.ok(helps >= 2, "at least two households read a gain in the heading");
});

test("the invented retired couple and family: the figures a person reads", async () => {
  const rcp = await renderPage(VIEW, migrate(retiredCouplePlan()), T);
  const ps = hero(rcp.root).all().filter((e) => e.tagName === "P").map((p) => p.textContent);
  assert.equal(hero(rcp.root).all().find((e) => e.tagName === "H1").textContent, "Moving money to a Roth could leave you about $18,300 better off");
  assert.deepEqual(ps, ["Move about $183,600 to a Roth in 2026.", "You pay tax on each move now, at no more than 22% (a little more in some years), and never again."]);
  assert.ok(rcp.text().includes("$18,261 more Moves about $183,600 in all."), "the row keeps its difference to the dollar");
  const fam = await renderPage(VIEW, migrate(familyPlan(T)), T);
  const fps = hero(fam.root).all().filter((e) => e.tagName === "P").map((p) => p.textContent);
  assert.equal(fps[0], "About $6,200 more at the end, after tax, from moving about $349,300 to a Roth from 2055 to 2062, about $35,500 to $72,500 a year.");
  assert.equal(fps[1], "Each move is taxed now, at no more than 12%, and never again.");
  assert.ok(fam.text().includes("Moves about $349,300 in all."));
});

test("Medicare's charge: what it is opens 'How this is worked out'; what converting does to it stays before the rows", async () => {
  const r = await renderPage(VIEW, migrate(retiredCouplePlan()), T);
  const how = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how");
  const first = how.all().find((e) => e.tagName === "P");
  assert.match(first.textContent, /^Medicare also charges extra on its monthly premiums, from 65, when your income two years earlier passes about \$[\d,]+ \(in today's dollars\)\.$/);
  const card = r.root.all().find((e) => e.tagName === "SECTION" && /How much to convert/.test(e.textContent) && !/\bhero\b/.test(e.className));
  assert.ok(!/Medicare also charges/.test(card.textContent.split("No conversions")[0]));
  assert.match(card.textContent, /Converting at the 22% rate in 2026 would raise your Medicare premiums\. The figures below count that charge\./);
});
