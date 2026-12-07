// tests/uf-f3-sentences.test.mjs -- usability batch uf, track f3, items 2 to 4 (2026-11-30): a page's first sentence is true to
// the numbers its own compute() gives, for every invented household (tests/uf-f3-plans.mjs). The words change, never the
// numbers (tests/uf-f3-invariance.test.mjs).
//   Order of returns (p8-seq-contradicts): "bad years first hurt" only when the bad years first end lowest; otherwise the
//     sentence says the order hardly changes the ending or that bad years first do not lower it, with the page's figures.
//   Longevity (p7-longevity-contradict): the age, the year and "1 in 10 or less" agree with compute; the plan's end said once.
//   Financial independence (p7-fire-patlee-headline): "now" alone in the title only when nobody else is still working.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { plans, T } from "./uf-f3-plans.mjs";
import * as fmt from "../core/format.js";
import { compute as seqOf } from "../modules/retirement/sequence-risk/compute.js";
import { orderSays, RUNS_TITLE, TITLE, rankOf, roundedMoney } from "../modules/retirement/sequence-risk/view.js";
import { compute as lifeOf, survival } from "../modules/retirement/longevity/compute.js";
import { planWords } from "../modules/retirement/longevity/view.js";
import { compute as fireOf } from "../modules/retirement/fire/compute.js";

const ALL = await plans();
const url = (k) => new URL(`../modules/${k}/view.js`, import.meta.url).href;
const lede = (root) => textOf(root.all().find((e) => /\blede\b/.test(e.className || "")) ?? root);
const h1Of = (root) => textOf(root.all().find((e) => e.tagName === "H1"));
const money = (n) => fmt.money(Math.max(0, n), "USD");
const dollars = (s) => [...s.matchAll(/\$([\d,]+)/g)].map((m) => Number(m[1].replace(/,/g, "")));

test("Order of returns: the first sentence matches the page's own runs, ages included, for every household", async () => {
  // uf-f3 fix P1: a run that runs out is ranked by the age it runs out (rankOf), never as one ending for all; the ages and
  // the rounded amounts in the sentence are the runs' own
  const seen = new Set();
  for (const { name, plan } of ALL) {
    const d = seqOf(structuredClone(plan), { today: T });
    if (!d.ready || d.unknown) continue;
    const r = await renderPage(url("retirement/sequence-risk"), plan, T);
    const said = orderSays(d, "USD");
    assert.equal(lede(r.root), said.text, name);
    assert.equal(h1Of(r.root), TITLE, name);
    seen.add(said.key);
    const by = Object.fromEntries(d.runs.map((x) => [x.key, x]));
    const three = [by["worst-first"], by.actual, by["best-first"]];
    const out = three.filter((x) => !x.success);
    // every age in the sentence is an age one of the three runs runs out at, and every run that runs out is said
    const ages = [...said.text.matchAll(/\b(?:at about|at|between|and) (\d{2,3})\b/g)].map((m) => Number(m[1]));
    for (const a of ages) assert.ok(out.some((x) => x.failAge === a), `${name}: age ${a} is no run's`);
    if (said.key === "sameOut") {
      assert.equal(out.length, 3, name);
      assert.ok(Math.max(...out.map((x) => x.failAge)) - Math.min(...out.map((x) => x.failAge)) <= 2, name);
    } else if (said.key === "someOut") {
      assert.ok(out.length >= 1, name);
      for (const x of out) assert.ok(ages.includes(x.failAge), `${name}: ${x.key} runs out at ${x.failAge}, unsaid`);
      for (const x of three.filter((y) => y.success)) assert.ok(said.text.includes(roundedMoney(x.endReal)), name);
      if (/hurt most/.test(said.text)) assert.ok(rankOf(by["worst-first"]) < rankOf(by.actual) && rankOf(by["worst-first"]) < rankOf(by["best-first"]), name);
    } else {
      assert.equal(out.length, 0, `${name}: a run that runs out is said`);
      assert.doesNotMatch(said.text, /run out/, name);
      if (said.key === "small") assert.ok((Math.max(...three.map((x) => x.endReal)) - Math.min(...three.map((x) => x.endReal))) / Math.max(...three.map((x) => x.endReal)) <= 0.03 + 1e-9, name);
      if (said.key === "notWorse") assert.ok(by["worst-first"].endReal >= by.actual.endReal, name);
      if (said.key === "matters") {
        assert.ok(by["worst-first"].endReal < by.actual.endReal, name);
        assert.ok(said.text.includes(roundedMoney(by["worst-first"].endReal)) && said.text.includes(roundedMoney(by["best-first"].endReal)), name);
        const share = by["worst-first"].endReal / by["best-first"].endReal;
        if (/less than half/.test(said.text)) assert.ok(share <= 0.5, name); else assert.ok(share > 0.5, name);
      }
    }
    // "hurt" is said only when the bad years first end lowest of the three
    if (/hurt (most|more)/.test(said.text) && said.key !== "notWorse") assert.ok(rankOf(by["worst-first"]) <= Math.min(rankOf(by.actual), rankOf(by["best-first"])), name);
    // the four runs are one quiet tap away, closed
    const fold = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "runs");
    assert.ok(fold && !fold.open && textOf(fold).startsWith(RUNS_TITLE), name);
  }
  for (const k of ["sameOut", "someOut", "notWorse", "small", "matters"]) assert.ok(seen.has(k), `${k} unseen: ${[...seen].join(",")}`);
});

test("Order of returns: the households the reviewer and the critic used", async () => {
  const say = async (n) => lede((await renderPage(url("retirement/sequence-risk"), ALL.find((x) => x.name === n).plan, T)).root);
  // uv-v1 (p8-seq-contradiction): notWorse compares the low points, never "do not lower" beside the higher ending
  assert.equal(await say("fixture retired-couple-plan.mjs:retiredCouplePlan"), "Your savings last in every order of the years. With the bad years first they fall to about $297,000 at their lowest, against about $532,000 in the order they really came, then recover.");
  assert.match(await say("persona patLee"), /^Your savings last whichever order the years come in, and the order hardly changes where you end up: about \$1\.2 million either way\.$/);
  assert.equal(await say("09-near-retirement/base"), "With the bad years first, your savings run out at 77; in the order they really came, at 87; with the good years first, about $3.8 million is left. Bad years early, while you take money out, hurt most.");
  assert.match(await say("01-single-adult/base"), /^Your savings run out at about 66 whichever order the good and bad years come in\. The order is not what decides it/);
  const fam = await say("fixture family-plan.mjs:familyPlan");
  assert.match(fam, /^Your savings last whichever order the years come in, but with the bad years first you end with (less than half as much|about \d+% less): about \$[\d.,]+( million)?, against about \$[\d.,]+( million)? with the good years first\./);
});

test("Longevity: the age, the year and the chance in the first sentence are compute's, and the plan's end is said once", async () => {
  let n = 0;
  for (const { name, plan } of ALL) {
    const d = lifeOf(structuredClone(plan), { today: T });
    if (!d.hasData) continue;
    const r = await renderPage(url("retirement/longevity"), plan, T);
    const text = textOf(r.root), first = lede(r.root);
    const w = planWords(d, plan, T);
    assert.equal(first, w.lede, name);
    const alive = d.people.filter((p) => p.age !== null);
    if (d.either) {
      assert.ok(first.includes(`about ${d.either.planTo}, in ${d.either.planToYear}:`), name);
      // the chance either is alive at that age on the first person's clock is 1 in 10 or less, and above it a year sooner
      const [a, b] = alive, y = d.either.planTo - a.age;
      const pEither = (k) => 1 - (1 - survival(a.age, a.age + k, a)) * (1 - survival(b.age, b.age + k, b));
      assert.ok(pEither(y) <= 0.1 + 1e-12 && (y === 0 || pEither(y - 1) > 0.1), name);
    } else {
      const p = alive[0];
      assert.ok(first.startsWith(`Plan to about ${p.planTo}`), name);
      assert.ok(survival(p.age, p.planTo, p) <= 0.1 + 1e-12 && survival(p.age, p.planTo - 1, p) > 0.1, name);
    }
    assert.doesNotMatch(text, /the plan runs to \d+/, `${name}: no per-person plan end`);
    assert.equal((text.match(/Your plan runs to/g) ?? []).length, w.end ? 1 : 0, name);
    n++;
  }
  assert.ok(n >= 30, `${n} households`);
});

test("Longevity: the retired couple reads one true sentence", async () => {
  const r = await renderPage(url("retirement/longevity"), ALL.find((x) => x.name === "fixture retired-couple-plan.mjs:retiredCouplePlan").plan, T);
  assert.match(textOf(r.root), /Plan for the money to last until Ruth would be about 100, in 2054: by then the chance that either of you is still alive is 1 in 10 or less\. Your plan runs to 2054 now\./);
});

test("Longevity: the one tap that follows the advice stands in the first card, under the plan's end, which says how far off it is", async () => {
  // uf-f3 fix P8 (the button was three screens down, outlined) and P14 (no caption repeating "1 in 10 reach"; no "pick your
  // health below" with nothing below)
  let n = 0;
  for (const { name, plan } of ALL) {
    const d = lifeOf(structuredClone(plan), { today: T });
    const r = await renderPage(url("retirement/longevity"), plan, T);
    const hero = r.root.all().find((e) => /\bhero\b/.test(e.className || ""));
    const buttons = r.root.all().filter((e) => e.tagName === "BUTTON" && /^Plan to /.test(textOf(e)));
    if (!d.hasData) { assert.doesNotMatch(textOf(r.root), /pick your health below/, name); assert.equal(buttons.length, 0, name); continue; }
    assert.doesNotMatch(textOf(r.root), /one in ten live this long/, name);
    assert.equal(buttons.length, d.apply ? 1 : 0, name);
    if (!d.apply) continue;
    assert.ok(hero.all ? hero.all().includes(buttons[0]) : textOf(hero).includes(textOf(buttons[0])), `${name}: the button is in the first card`);
    assert.ok(!/\bsecondary\b/.test(buttons[0].className || ""), `${name}: filled`);
    const w = planWords(d, plan, T);
    if (d.either && w.endYear !== null) {
      const k = d.either.planToYear - w.endYear;
      assert.ok(k === 0 ? !/short of|past that/.test(w.end) : w.end.includes(`${Math.abs(k)} year${Math.abs(k) === 1 ? "" : "s"} ${k > 0 ? "short of" : "past"} that`), `${name}: ${w.end}`);
      assert.equal(textOf(buttons[0]), `Plan to ${d.apply.year} instead of ${d.apply.fromYear}`, name);
    }
    n++;
  }
  assert.ok(n >= 10, `${n} households with a suggestion`);
  const pl = await renderPage(url("retirement/longevity"), ALL.find((x) => x.name === "persona patLee").plan, T);
  assert.match(textOf(pl.root), /Your plan runs to 2062 now, 2 years short of that\. Plan to 2064 instead of 2062/);
});

const settled = async (root) => { for (let i = 0; i < 400 && root.all().some((e) => e.tagName === "H1" && e.getAttribute?.("aria-busy") === "true"); i++) await new Promise((r) => setTimeout(r, 5)); };
test("Financial independence: the title says 'now' alone only when nobody else in the plan is still working", async () => {
  let n = 0, withWhile = 0;
  for (const { name, plan } of ALL) {
    const d = fireOf(structuredClone(plan), { today: T });
    const w = d.withIncome;
    if (!d.ready || !w || w.retired || w.earliestAge === null || (d.unknown && !w.retired)) continue;
    const r = await renderPage(url("retirement/fire"), plan, T);
    await settled(r.root);
    const title = h1Of(r.root);
    const still = (w.others ?? []).filter((o) => !o.notWorking && !o.stoppingNow && !o.retired);
    if (/could stop work now$/.test(title)) assert.equal(still.length, 0, `${name}: ${title}`);
    if (/could stop work|would need to work/.test(title)) for (const o of still) assert.ok(title.includes(` works until ${o.retireAge}`), `${name}: ${title}`);
    if (still.length && /could stop work|would need to work/.test(title)) assert.match(title, / if .* works until \d+$/, `${name}: the condition, not a side note`);
    if (still.length) withWhile++;
    // no 80-word paragraph in the answer's card: how it is worked out is one quiet row
    assert.doesNotMatch(textOf(r.root.all().find((e) => /\bhero\b/.test(e.className || ""))), /Worked out year by year/, name);
    n++;
  }
  assert.ok(n >= 10 && withWhile >= 3, `${n} answers, ${withWhile} with someone still working`);
});

test("Financial independence: Pat and Lee", async () => {
  const r = await renderPage(url("retirement/fire"), ALL.find((x) => x.name === "persona patLee").plan, T);
  await settled(r.root);
  assert.match(h1Of(r.root), /^Pat could stop work (now|at \d+|this year, as planned,) if Lee works until 65$/);
  const hero = textOf(r.root.all().find((e) => /\bhero\b/.test(e.className || "")));
  assert.doesNotMatch(hero, /with Lee stopping at 65|with Lee working until/);
  // (uf-f3 fix P12) money they have is said as had, today; a later stop says the year, not the name again
  assert.doesNotMatch(hero, /would have about \$[\d,]+ now|when \w+ stops work in/);
  if (/could stop work now/.test(h1Of(r.root))) assert.match(hero, /You have about \$[\d,]+ today, savings and investments together\./);
});
