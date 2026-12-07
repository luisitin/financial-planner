// tests/ut-t3-money-lasts-tries.test.mjs -- Will the money last?, the tries after the usability review (track ut/t3): the typed
// spending box says it takes a total and the try says how far it is from now, with one quiet "Meant $800 more?" offer (j3-01);
// "Lee at 62 too" beside the unchanged "Both in the same year" (j3-02); the waiting headline names what it checks (j3-03,
// p8-proj-checking). The figures are pinned unchanged by tests/uc-c1-invariance.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkingWords, spendTryWords, meantMore, stopWho } from "../modules/retirement/projection/compute.js";
import { migrate } from "../core/schema/migrate.js";
import * as personas from "../qa/fixtures/setup-personas.mjs";

const T = "2026-11-26";
const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
const VIEW = new URL("../modules/retirement/projection/view.js", import.meta.url).href;
const household = (n) => migrate(personas.finishSetup(n, personas[n](T), T));
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const busyIn = (r, sel) => r.root.all().some((e) => e.getAttribute?.("aria-busy") === "true" && sel.some((s) => e.closest?.(s)));
async function draw(plan) {
  const { renderPage, fullSelectors } = await import("../qa/fixtures/fake-dom.mjs");
  fullSelectors();
  const { compute: nba } = await import("../modules/overview/next-best-action/compute.js");
  const r = await renderPage(VIEW, plan, T, { route: { rest: [], query: {} }, computeOf: { "overview/next-best-action": nba } });
  for (let i = 0; i < 200 && busyIn(r, [".hero"]); i++) await sleep(50);
  return r;
}
async function settled(r) {
  for (let i = 0; i < 200; i++) {
    const h = r.root.querySelector(".pj-trybox h1");
    if ((!h || !/^Checking/.test(h.textContent)) && !busyIn(r, [".pj-trybox", ".pj-tries"])) return r;
    await sleep(50);
  }
  return r;
}
const button = (root, text, within = null) => (within ?? root).all().find((e) => e.tagName === "BUTTON" && e.textContent === text);
const chipsOf = (root, id) => root.all().find((e) => e.dataset?.choice === id);
const tap = async (r, text, id) => { button(r.root, text, id ? chipsOf(r.root, id) : null).click(); return settled(r); };
const readingOf = (r) => r.root.querySelectorAll(".pj-reading").find((e) => e.querySelector("[data-split]"));
const keepButton = (root) => root.all().find((e) => e.tagName === "BUTTON" && /^Keep /.test(e.textContent));
const sameYear = () => { const p = household("patLee"); p.household.people.find((x) => x.name === "Lee").birthDate = "1965-08-15"; return p; };

// ---- the words, pure ---------------------------------------------------------------------------------------------------------
test("checkingWords: the question and its ages, no dots", () => {
  const one = stopWho([{ id: "a", name: "Sam", birthYear: 1965, retireAge: 65 }], 2026);
  const same = stopWho([{ id: "a", name: "Pat", birthYear: 1965, retireAge: 65 }, { id: "b", name: "Lee", birthYear: 1967, retireAge: 65 }], 2026);
  const diff = stopWho([{ id: "a", name: "Pat", birthYear: 1965, retireAge: 62 }, { id: "b", name: "Lee", birthYear: 1967, retireAge: 65 }], 2026);
  const nobody = stopWho([{ id: "a", name: "Ruth", birthYear: 1954, retireAge: 72 }], 2026);
  assert.equal(checkingWords(one), "Checking whether the money lasts if you stop at 65");
  assert.equal(checkingWords(same), "Checking whether the money lasts if Pat and Lee stop at 65");
  assert.equal(checkingWords(diff), "Checking whether the money lasts if Pat stops at 62 and Lee at 65");
  assert.equal(checkingWords(nobody), "Checking whether the money lasts to the end");
  for (const s of [one, same, diff, nobody]) assert.doesNotMatch(checkingWords(s), /\.\.\.|…/);
});

test("spendTryWords: the total tried and its difference from now, on the figures as shown", () => {
  assert.equal(spendTryWords(800, 2550, money), "spending $800 a month, $1,750 less than now");
  assert.equal(spendTryWords(3050, 2550, money), "spending $3,050 a month, $500 more than now");
  assert.equal(spendTryWords(2550, 2550, money), "spending $2,550 a month, the same as now");
  assert.equal(spendTryWords(2550.4, 2549.6, money), "spending $2,550 a month, the same as now", "rounded first, as shown");
});

test("meantMore: base + tried when tried is above 0 and under half of base, and the sum is within the ceiling", () => {
  assert.equal(meantMore(800, 2550), 3350);
  assert.equal(meantMore(0, 2550), null);
  assert.equal(meantMore(1275, 2550), null, "half of base is not under half");
  assert.equal(meantMore(1274, 2550), 3824, "base / 2 - 1");
  assert.equal(meantMore(40000, 90000, 100000), null, "over the ceiling");
  assert.equal(meantMore(10000, 90000, 100000), 100000, "at the ceiling");
  assert.equal(meantMore(-5, 2550), null);
});

// ---- the page --------------------------------------------------------------------------------------------------------------
test("j3-03 the waiting headline names the ages; a try's live line says it is checked against bad years", async () => {
  const { renderPage, fullSelectors } = await import("../qa/fixtures/fake-dom.mjs");
  fullSelectors();
  const { compute: nba } = await import("../modules/overview/next-best-action/compute.js");
  const r = await renderPage(VIEW, household("patLee"), T, { route: { rest: [], query: {} }, computeOf: { "overview/next-best-action": nba } });
  const h1 = r.root.all().find((e) => e.tagName === "H1");
  assert.equal(h1.getAttribute("aria-busy"), "true", "first open: not yet known");
  assert.equal(h1.textContent, "Checking whether the money lasts if Pat and Lee stop at 65");
  for (let i = 0; i < 200 && busyIn(r, [".hero"]); i++) await sleep(50);
  button(r.root, "67", chipsOf(r.root, "stop-at")).click();
  const head = r.root.querySelector(".pj-trybox h1");
  assert.equal(head.getAttribute("aria-busy"), "true");
  assert.equal(head.textContent, "Checking whether the money lasts if Pat stops at 67 and Lee at 65");
  assert.equal(r.root.querySelector(".pj-result").textContent, "Checking this try against bad years.");
  await settled(r);
  assert.doesNotMatch(r.root.querySelector(".pj-trybox h1").textContent, /^Checking/);
});

test("j3-01 Pat and Lee type 800: the box says it is a total, the try says $1,750 less than now, 'Meant $800 more? Try $3,350' tries $3,350; nothing saved", async () => {
  const r = await draw(household("patLee"));
  r.root.all().find((e) => e.dataset?.spendOpen !== undefined).click();
  const spend = chipsOf(r.root, "spend-month");
  assert.equal(r.root.all().find((e) => e.dataset?.spendTry !== undefined).querySelector(".field-label").textContent, "Spend each month");
  button(r.root, "Type my own", spend).click();
  const own = spend.all().find((e) => e.tagName === "INPUT");
  assert.match(own.closest("label").textContent, /^Total a month, not the extra/);
  own.value = "800";
  own.dispatch("change");
  await settled(r);
  const box = r.root.querySelector(".pj-trybox");
  assert.match(box.textContent, /^Trying: spending \$800 a month, \$1,750 less than now\. Nothing is saved unless you keep it\./);
  assert.match(box.textContent, /You plan to spend about \$800 a month/, "the total typed is the one tried");
  const meant = r.root.all().find((e) => e.dataset?.meantMore !== undefined);
  assert.equal(meant?.textContent, "Meant $800 more? Try $3,350");
  assert.ok(meant.closest(".pj-result-box"), "under the live line");
  assert.equal(r.saved.length, 0);
  meant.click(); await settled(r);
  assert.match(r.root.querySelector(".pj-trybox").textContent, /^Trying: spending \$3,350 a month, \$800 more than now\./);
  assert.match(r.root.querySelector(".pj-trybox").textContent, /You plan to spend about \$3,350 a month/);
  assert.equal(r.root.all().find((e) => e.dataset?.meantMore !== undefined), undefined, "the offer is gone once taken");
  assert.equal(keepButton(r.root).textContent, "Keep $3,350 a month");
  assert.equal(r.saved.length, 0, "trying saves nothing");
});

test("j3-01 a chip's try has no 'Meant ... more?' offer", async () => {
  const r = await draw(household("patLee"));
  r.root.all().find((e) => e.dataset?.spendOpen !== undefined).click();
  await tap(r, "+$500", "spend-month");
  assert.equal(r.root.all().find((e) => e.dataset?.meantMore !== undefined), undefined);
});

test("j3-02 Pat and Lee: 62, then 'Lee at 62 too' tries Lee at 62; 'Both in the same year' is still there and still gives Lee 60", async () => {
  const r = await draw(household("patLee"));
  await tap(r, "62", "stop-at");
  assert.match(readingOf(r).textContent, /^Pat stops in 2027 \(62\), Lee in 2032 \(65\)\. Both in the same year Lee at 62 too$/);
  assert.equal(r.root.querySelector("[data-split]").getAttribute("aria-pressed"), "true");
  await tap(r, "Lee at 62 too");
  assert.equal(chipsOf(r.root, "stop-partner").querySelector('[aria-pressed="true"]').textContent, "62");
  assert.match(readingOf(r).textContent, /^Pat stops in 2027 \(62\), Lee in 2029 \(62\)\. Both in the same year$/, "the button is gone once the ages are equal");
  assert.match(r.root.querySelector(".pj-trybox h1").textContent, / if Pat and Lee stop at 62$/);
  assert.equal(keepButton(r.root).textContent, "Keep Pat 62, Lee 62");
  assert.equal(r.saved.length, 0, "the button saves nothing");
  keepButton(r.root).click();
  assert.deepEqual(r.saved[0].household.people.map((p) => [p.name, p.retirementAge]), [["Pat", 62], ["Lee", 62]]);
  // the toggle as it was: the same calendar year
  const r2 = await draw(household("patLee"));
  await tap(r2, "62", "stop-at");
  await tap(r2, "Both in the same year");
  assert.match(readingOf(r2).textContent, /^Both stop in 2027 \(Pat 62, Lee 60\)\. Different years$/);
  assert.equal(button(r2.root, "Lee at 62 too"), undefined);
  assert.equal(r2.saved.length, 0);
});

test("j3-02 the same year: no 'Lee at ... too' button; the reading and 'Different years' as before", async () => {
  const r = await draw(sameYear());
  assert.match(readingOf(r).textContent, /^Lee stops the same year\. Different years$/);
  await tap(r, "62", "stop-at");
  assert.match(readingOf(r).textContent, /^Both stop in 2027 \(Pat 62, Lee 62\)\. Different years$/);
  assert.equal(r.root.all().find((e) => e.dataset?.same !== undefined), undefined);
});

test("the chips of the tries are at least 44 px wide (p8-small-targets)", async () => {
  const { readFile } = await import("node:fs/promises");
  const src = await readFile(new URL(VIEW), "utf8");
  assert.match(src, /\.pj-tries \.chip \{ min-width: 44px; \}/);
});
