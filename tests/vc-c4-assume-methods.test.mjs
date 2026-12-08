// tests/vc-c4-assume-methods.test.mjs -- usability review 2026-11-26 (p13-assump-answer, p13-assump-saved-notice, p13-methods-answer,
// p13-methods-rows): Assumptions opens on its answer as a headline and a lede, a save's green line comes before the owner's review
// notice (whose words and tap are unchanged), "from 3% to 4%" in place of an arrow, and both pages end with "More on this" rows
// that name their pages; How we work out the answers opens on its answer and its rows are questions.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, assumptionsHead, assumptionsLede, assumptionsSentence } from "../modules/system/assumptions/compute.js";
import * as M from "../modules/system/methods/compute.js";
import { METHODS } from "../modules/system/methods/data/methods.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { renderPage } from "../qa/fixtures/fake-dom.mjs";
import { jamie } from "../qa/fixtures/phone-households.mjs";
import { loadApp, draw, wayOn, count } from "../qa/first-view-lib.mjs";

const app = await loadApp();
const ASSUME = new URL("../modules/system/assumptions/view.js", import.meta.url).href;
const words = (s) => s.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
const of = (assumptions) => compute({ ...emptyPlan(), assumptions });

const STATES = [
  ["defaults", {}, "Prices rise 3% a year and stocks grow 7% a year",
    "After prices rise, stocks gain about 3.9% a year and cash loses about 1%. Ours are middle-of-the-road figures; change any you want to try."],
  ["own figures", { inflation: 0.04, returnStocks: 0.06 }, "Prices rise 4% a year and stocks grow 6% a year",
    "After prices rise, stocks gain about 1.9% a year and cash loses about 1.9%. 2 of the 10 numbers are your own. Ours are middle-of-the-road figures; change any you want to try."],
  ["prices at 0", { inflation: 0 }, "Prices stay the same and stocks grow 7% a year",
    "With prices flat, stocks gain about 7% a year and cash gains about 2%. 1 of the 10 numbers is your own. Ours are middle-of-the-road figures; change any you want to try."],
  ["a negative stock return", { returnStocks: -0.1 }, "Prices rise 3% a year and stocks shrink 10% a year",
    "After prices rise, stocks lose about 12.6% a year and cash loses about 1%. 1 of the 10 numbers is your own. Ours are middle-of-the-road figures; change any you want to try."],
];
for (const [name, a, head, lede] of STATES) {
  test(`assumptionsHead and assumptionsLede, ${name}: the same figures as assumptionsSentence, no minus sign, 40 words or fewer`, () => {
    const d = of(a);
    assert.equal(assumptionsHead(d), head);
    assert.equal(assumptionsLede(d), lede);
    assert.doesNotMatch(head + lede, /-\d|−/);
    // the first card's words under the headline, as first-view check S19 counts them (aim about 25, never over 40)
    assert.ok(words(lede) <= 40, `${words(lede)} words under the headline`);
    if (name === "defaults") assert.ok(words(lede) <= 26, `${words(lede)} words`);
    // every percent of the old sentence is still said, and the old sentence is unchanged (other pages and tests read it)
    for (const p of assumptionsSentence(d).match(/\d+(\.\d+)?%/g)) assert.ok((head + lede).includes(p), p);
  });
}
test("prices within 0.05% of nothing and a real rate of nothing read as the old sentence reads them", () => {
  const flat = of({ inflation: 0.0004, returnCash: 0.0004 });
  assert.match(assumptionsHead(flat), /^Prices stay the same/);
  assert.match(assumptionsLede(flat), /cash stays about the same\./);
  const pace = of({ inflation: 0.02 });
  assert.match(assumptionsLede(pace), /cash just keeps pace with prices\./);
});

test("Assumptions on four households: the headline is the answer, one lede, no small line, and More on this names its pages", async () => {
  for (const who of ["family", "renterDebt", "retiredCouple", "empty"]) {
    const d = await draw("system/assumptions", who);
    assert.ok(!d.error, d.error);
    const h1 = d.root.all().find((e) => e.tagName === "H1");
    assert.equal(h1.textContent.trim(), "Prices rise 3% a year and stocks grow 7% a year", who);
    assert.ok(!d.root.all().some((e) => /muted small/.test(e.className ?? "") && /middle-of-the-road/.test(e.textContent)), "the small line's words are in the lede");
    assert.deepEqual(wayOn(d.root, { key: "system/assumptions" }), [], who);
    const card = d.root.all().find((e) => e.dataset?.links !== undefined);
    assert.deepEqual(card.all().filter((e) => e.tagName === "A").map((a) => [a.getAttribute("href"), a.querySelector(".t").textContent, a.querySelector(".d")?.textContent ?? null]),
      [["#/retirement/projection", "Will the money last?", null], ["#/overview/guesses", "Which figures are guesses?", "Our guesses for you"]]);
    assert.ok(count(d.root).words <= 210, `${count(d.root).words} words`);
    assert.equal(d.calls.update, 0, "drawing writes nothing");
  }
});

test("a Save with 'All the numbers' shut: the green 'Saved: prices rising from 3% to 4%' line, then the owner's amber notice unchanged", async () => {
  const r = await renderPage(ASSUME, migrate(jamie()), "2026-11-13", { route: { rest: [], query: { show: "returnStocks" } } });
  const form = r.root.querySelector("form");
  form.querySelector('[name="inflation"]').value = "4";
  form.dispatch("input");
  form.reset = () => {};
  form.dispatch("submit");
  assert.equal(r.saved.length, 1);
  assert.equal(r.saved[0].assumptions.reviewedAt ?? null, null, "saving with the part shut is not reviewing");
  const after = await renderPage(ASSUME, r.saved[0], "2026-11-13", { route: { rest: [], query: { show: "returnStocks" } } });
  const t = after.text();
  assert.match(t, /Saved: prices rising from 3% to 4%\. Your retirement answer: now /);
  assert.doesNotMatch(t, /→/);
  const green = t.indexOf("Saved: prices rising"), amber = t.indexOf("You have not looked the other numbers over yet.");
  assert.ok(green >= 0 && amber > green, "the save's line first, the review notice under it");
  const tap = after.root.querySelectorAll("button").filter((b) => b.textContent === "Open all the numbers");
  assert.equal(tap.length, 1, "the notice keeps its tap");
  const fold = after.root.querySelector("form").querySelectorAll("details").find((x) => /as-more/.test(x.className));
  tap[0].click();
  assert.equal(fold.open, true);
  assert.equal(after.saved.length, 0, "opening writes nothing");
});

test("a draw that is not after a save: the review notice sits where it always did, right under the hero", async () => {
  const r = await renderPage(ASSUME, emptyPlan(), "2026-11-26", { route: { rest: [], query: {} } });
  const kids = r.root.childNodes.filter((n) => n.tagName);
  assert.match(kids[0].className, /hero/);
  assert.match(kids[1].textContent, /^You have not looked the other numbers over yet\./);
  assert.doesNotMatch(r.text(), /Saved/);
});

test("How we work out the answers: the headline is the answer, every row a question under ten words, More on this names its pages", async () => {
  assert.equal(M.HEAD, "Every answer is arithmetic on your numbers and published figures");
  assert.equal(typeof M.INTRO, "string"); assert.equal(typeof M.PROMISE, "string");
  const d0 = M.compute();
  for (const t of METHODS) {
    assert.match(t.ask, /\?$/, t.id);
    assert.ok(words(t.ask) < 10, t.ask);
  }
  assert.deepEqual(d0.topics.map((t) => t.ask), METHODS.map((t) => t.ask));
  assert.deepEqual(d0.topics.map((t) => t.topic), ["Retirement", "Taxes", "Debt", "Cash and budget", "Investments", "Insurance", "Our guesses"]);
  const d = await draw("system/methods", "family");
  assert.ok(!d.error, d.error);
  assert.equal(d.root.all().find((e) => e.tagName === "H1").textContent.trim(), M.HEAD);
  assert.ok(d.root.all().some((e) => e.tagName === "H2" && e.textContent.trim() === "Pick a question"));
  const titles = d.root.all().filter((e) => e.tagName === "DETAILS").map((e) => e.querySelector(".fold-title").textContent.trim());
  assert.deepEqual(titles, METHODS.map((t) => t.ask));
  assert.deepEqual(wayOn(d.root, { key: "system/methods" }), []);
  const card = d.root.all().find((e) => e.dataset?.links !== undefined);
  assert.deepEqual(card.all().filter((e) => e.tagName === "A").map((a) => [a.querySelector(".t").textContent, a.querySelector(".d").textContent]),
    [["Which figures are guesses?", "Our guesses for you"], ["What does the plan assume?", "Assumptions"], ["What does a word mean?", "Glossary"]]);
  assert.ok(count(d.root).words <= 100, `${count(d.root).words} words on the first view`);
  for (const p of d.root.all().filter((e) => e.tagName === "DETAILS")) { p.open = true; p.dispatch?.("toggle"); }
  assert.equal(d.calls.update, 0, "opening a part writes nothing");
});
