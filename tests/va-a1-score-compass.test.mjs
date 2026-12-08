// tests/va-a1-score-compass.test.mjs -- usability findings p1-health-points and p1-benchmarks-mixed (va/a1). Plan health score:
// the headline first, the ring beside the lede, the first row's page the one filled button, "Where you can gain points" with
// "13 points to gain" under each title, "More on this" last. How am I doing?: the lede counts what "Ahead on N of M" does not,
// the grey pill says "behind, plan lasts", the hero's one filled button is What to do with spare money's own, and "More on
// this" links Will the money last?. Drawn as the shell draws them (qa/first-view-lib.mjs) for the invented households.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement } from "../qa/fixtures/fake-dom.mjs";
import { draw, loadApp, HOUSEHOLDS, unseen, isFilled } from "../qa/first-view-lib.mjs";
import { compute as bench } from "../modules/overview/benchmarks/compute.js";
import { countWords, rowSentence, plainSentence, nextStep, MORE_ROWS as BM_ROWS } from "../modules/overview/benchmarks/view.js";
import { gainWords, firstRows, MORE_ROWS as HS_ROWS } from "../modules/overview/health-score/view.js";
import { answerOf } from "../modules/overview/next-best-action/view.js";

const squeeze = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
/** The words under an element as a person reads them (the page's own <style> left out). */
const walk = (n) => (!(n instanceof FakeElement) ? n.data ?? "" : n.tagName === "STYLE" || n.hidden ? "" : n.childNodes.map(walk).join(" "));
const words = (el) => squeeze(walk(el));
/** The filled buttons a person sees before any tap: not inside a shut part, not hidden. */
function filled(root) {
  const seen = (e) => { for (let p = e; p && p !== root; p = p.parentNode) { if (unseen(p)) return false; if (p !== e && p.tagName === "DETAILS" && !p.hasAttribute("open") && !e.closest?.("summary")) return false; } return true; };
  return root.all().filter((e) => isFilled(e) && seen(e)).map((e) => ({ words: words(e), href: e.getAttribute("href") }));
}
const linksRows = (root) => {
  const card = root.all().find((e) => e.tagName === "SECTION" && (e.dataset?.links !== undefined || e.hasAttribute?.("data-links")));
  return card ? card.all().filter((e) => e.tagName === "A").map((a) => ({ href: a.getAttribute("href"), text: words(a) })) : null;
};

test("Plan health score: one filled button on every first view, the first row's page, in its own words", async () => {
  const want = {
    family: { words: "Open Emergency fund ›", href: "#/balance/liquidity" },
    retiredCouple: { words: "Open Social Security ›", href: "#/retirement/social-security?show=person-p-sam" },
  };
  for (const who of HOUSEHOLDS) {
    const { root, error } = await draw("overview/health-score", who);
    assert.equal(error, null, who);
    const f = filled(root);
    assert.equal(f.length, 1, `${who}: ${JSON.stringify(f)}`);
    if (want[who]) {
      assert.deepEqual(f[0], want[who], who);
      const t = words(root);
      assert.match(t, /^Good: 76 out of 100 /, who);
      // the rows: the place in the circle, then "N points to gain" or "not scored yet", never "+13"
      const nums = root.all().filter((e) => (e.className ?? "").split(" ").includes("num")).map(words);
      assert.deepEqual(nums, ["1", "2"], who);
      const gains = root.all().filter((e) => (e.className ?? "").split(" ").includes("hs-gain")).map(words);
      assert.equal(gains.length, 2, who);
      for (const g of gains) assert.match(g, /^(\d+ points? to gain|under 1 point to gain|not scored yet)$/, who);
      assert.doesNotMatch(t, /\+\d+ (Emergency|Protection|Goals|Retirement)/, who);
      assert.match(t, /Where you can gain points/);
      assert.doesNotMatch(t, /Where the points are/);
    } else if (who === "renterDebt") {
      assert.match(words(root), /^No score yet /);
    }
  }
  const fam = await draw("overview/health-score", "family");
  assert.match(words(fam.root), /You can gain the most points in "Emergency fund" and "Protection"\. Open Emergency fund ›/);
  assert.match(words(fam.root), /1 Emergency fund 13 points to gain .* 2 Protection 5 points to gain /);
  const rc = await draw("overview/health-score", "retiredCouple");
  assert.match(words(rc.root), /1 Protection not scored yet Not scored yet: checking life's shocks/);
});

test("Plan health score: the lede names the rows below it, and full marks opens the plan", async () => {
  const { compute } = await import("../modules/overview/health-score/compute.js");
  const app = await loadApp();
  for (const who of ["family", "retiredCouple"]) {
    const d = compute(app.plans[who], { today: app.fmt.today() });
    const { root } = await draw("overview/health-score", who);
    const first = firstRows(d);
    assert.ok(words(root).includes(`You can gain the most points in "${first[0].title}" and "${first[1].title}".`), who);
  }
  assert.equal(gainWords({ status: "warn", max: 15, points: 2 }), "13 points to gain");
  assert.equal(gainWords({ status: "warn", max: 5, points: 4 }), "1 point to gain");
  assert.equal(gainWords({ status: "warn", max: 5, points: 4.7 }), "under 1 point to gain");
  assert.equal(gainWords({ status: "unknown", max: 15, points: 0 }), "not scored yet");
});

test("Plan health score: 'More on this' last with a score and with 'No score yet' (notYet), each row a question with its page's name", async () => {
  const app = await loadApp();
  for (const who of ["family", "renterDebt", "retiredCouple"]) {
    const { root } = await draw("overview/health-score", who);
    const rows = linksRows(root);
    assert.ok(rows, who);
    assert.deepEqual(rows.map((r) => r.href), HS_ROWS.map((r) => r.href), who);
    for (const r of HS_ROWS) {
      assert.match(r.ask, /\?$/);
      assert.equal(r.says, app.modules.get(r.href.slice(2)).title);
    }
    assert.match(words(root), /More on this What needs fixing first\? Needs attention › Where should spare money go\? What to do with spare money ›$/, who);
  }
  const empty = await draw("overview/health-score", "empty");
  assert.equal(linksRows(empty.root), null, "before the questions are done: no grade and no links (unchanged)");
});

test("How am I doing?: the button is What to do with spare money's own, for every household", async () => {
  const want = {
    family: "Ahead on 3 of 6 Behind on 1; behind the rule of thumb on 2, but your own plan lasts. A compass, not a grade. Open Emergency fund ›",
    renterDebt: "Ahead on 0 of 6 Behind on 6. A compass, not a grade. Open Emergency fund ›",
    retiredCouple: "Ahead on 3 of 3 Not known yet on 1. A compass, not a grade. See your plan ›",
    empty: "First, your birth date Then this page compares what you own, save and owe with households your age and the usual rules of thumb. Add your birth date ›",
  };
  for (const who of HOUSEHOLDS) {
    const { root, ctx, error } = await draw("overview/benchmarks", who);
    assert.equal(error, null, who);
    const hero = root.all().find((e) => e.tagName === "SECTION" && (e.className ?? "").split(" ").includes("hero"));
    assert.equal(words(hero), want[who], who);
    const f = filled(root);
    assert.equal(f.length, 1, `${who}: ${JSON.stringify(f)}`);
    if (who === "empty") { assert.deepEqual(f[0], { words: "Add your birth date ›", href: "#/household/people" }); continue; }
    // read from answerOf
    const a = answerOf(ctx);
    const expect = a.ready && a.next ? { words: `Open ${ctx.modules.get(a.next.go.join("/")).title} ›`, href: `#/${a.next.go[0]}/${a.next.go[1]}` } : { words: "See your plan ›", href: "#/overview/plan" };
    assert.deepEqual(f[0], expect, who);
    assert.deepEqual(nextStep(ctx), { words: expect.words, href: expect.href }, who);
    // and from the spare-money page as it is drawn (its hero's button; none when every step is done)
    const nb = await draw("overview/next-best-action", who);
    const nbHero = nb.root.all().find((e) => e.tagName === "SECTION" && (e.className ?? "").split(" ").includes("hero"));
    const nbBtn = nbHero.all().find((e) => e.tagName === "A" && (e.className ?? "").split(" ").includes("btn"));
    if (nbBtn) assert.deepEqual(f[0], { words: words(nbBtn), href: nbBtn.getAttribute("href") }, who);
    else assert.deepEqual(f[0], { words: "See your plan ›", href: "#/overview/plan" }, who);
    // "More on this": one row, the question that is its page's name
    const rows = linksRows(root);
    assert.deepEqual(rows, [{ href: "#/retirement/projection", text: "Will the money last? ›" }], who);
    assert.equal(ctx.modules.get("retirement/projection").title, BM_ROWS[0].ask);
  }
});

test("How am I doing?: the lede's counts add up to the headline's, one clause per kind", async () => {
  const app = await loadApp();
  for (const who of ["family", "renterDebt", "retiredCouple"]) {
    const d = bench(app.plans[who], { today: app.fmt.today() });
    const c = countWords(d);
    // d.ahead already holds the "lasts" rows: never counted again
    assert.equal(d.ahead + c.behind + c.rule + c.par, d.judged, who);
    assert.equal(c.unknown, d.items.length - d.judged, who);
  }
  const of = (...v) => ({ items: v.map((verdict) => ({ verdict })) });
  assert.equal(countWords(of("ahead", "lasts")).text, "");
  assert.equal(countWords(of("behind")).text, "Behind on 1.");
  assert.equal(countWords(of("rule", "rule")).text, "Behind the rule of thumb on 2, but your own plan lasts.");
  assert.equal(countWords(of("on par")).text, "About even on 1.");
  assert.equal(countWords(of("unknown")).text, "Not known yet on 1.");
  assert.equal(countWords(of("unknown", "on par", "rule", "behind", "ahead")).text, "Behind on 1; behind the rule of thumb on 1, but your own plan lasts; about even on 1; not known yet on 1.");
});

test("How am I doing?: the grey pill says 'behind, plan lasts'; the row's sentence drops the tail the pill and lede say", async () => {
  const { root } = await draw("overview/benchmarks", "family");
  const pills = root.all().filter((e) => (e.className ?? "").split(" ").includes("pill"));
  const rule = pills.filter((p) => words(p) === "behind, plan lasts");
  assert.equal(rule.length, 2);
  for (const p of rule) assert.deepEqual((p.className ?? "").split(" ").filter(Boolean), ["pill"], "grey, not amber");
  assert.doesNotMatch(words(root), /Behind the rule of thumb, but your own plan lasts \(see/);
  // rowSentence: the two shapes; everything else is plainSentence's
  const tail = " Behind the rule of thumb, but your own plan lasts (see the Will the money last? page).";
  assert.equal(rowSentence({ verdict: "rule", sentence: `$18,870 a year goes in.${tail}` }), "$18,870 a year goes in.");
  assert.equal(rowSentence({ verdict: "behind", sentence: `$18,870 a year goes in.${tail}` }), `$18,870 a year goes in.${tail}`);
  assert.equal(rowSentence({ verdict: "unknown", sentence: "Needs pay on the Income page." }), "This compares savings with pay, and the Income page has no pay now.");
  assert.equal(rowSentence({ verdict: "unknown", sentence: "The guideline starts at 22." }), "The guideline starts at 22.");
  const nw = { verdict: "ahead", sentence: "About 1.8 times the median for families whose head is 35 to 44: half of them have less than $155,600, half more." };
  assert.equal(rowSentence(nw), plainSentence(nw));
  const rc = await draw("overview/benchmarks", "retiredCouple");
  assert.match(words(rc.root), /Retirement savings for your age not yet › This compares savings with pay, and the Income page has no pay now\./);
});

test("How am I doing?: a birth date after today asks to check it; the sources part starts 'Compared with ...'; opening it writes nothing", async () => {
  const app = await loadApp();
  const { renderPage } = await import("../qa/fixtures/fake-dom.mjs");
  const p = structuredClone(app.plans.family);
  p.household.people[0].birthDate = "2099-01-01";
  const d = bench(p, { today: app.fmt.today() });
  assert.ok(!d.ready && d.missing.some((m) => /before today/.test(m)), JSON.stringify(d.missing));
  const r = await renderPage(new URL("../modules/overview/benchmarks/view.js", import.meta.url), p, app.fmt.today());
  assert.match(r.text(), /Check the birth date The birth date on the People page is after today\. Fix it, and this page compares what you own, save and owe with households your age\. Add your birth date ›/);
  const fam = await draw("overview/benchmarks", "family");
  const det = fam.root.all().filter((e) => e.tagName === "DETAILS");
  assert.equal(det.length, 1);
  det[0].setAttribute("open", "");
  assert.match(words(det[0]), /^Where these numbers come from › Compared with households your age and the usual rules of thumb\. Net worth: /);
  assert.equal(fam.calls.update, 0);
});
