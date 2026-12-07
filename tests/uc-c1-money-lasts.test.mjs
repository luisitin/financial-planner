// tests/uc-c1-money-lasts.test.mjs -- Will the money last? after the usability review of 2026-11-26 (track uc/c1): the answer says
// the age it is about, one sentence in months, a small picture, "Stop work at" and "Spend a month" chips that try a figure without
// saving (Keep with Undo), Undo on every save that moves the answer, a 24-year-old with nothing saved gets a real figure, the Social
// Security row under the answer, one rounding, health insurance said once, and the "What this answer rests on" words.
// The figures themselves are pinned unchanged by tests/uc-c1-invariance.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { roundShown, monthShown, stopWho, headWords, spendWords, badRunWords, healthOnceWords, planToWords, startSaving, startWords, START_CHIPS, stopChips, compute } from "../modules/retirement/projection/compute.js";
import { checkLabel, leverList } from "../modules/retirement/levers.js";
import { migrate } from "../core/schema/migrate.js";
import * as personas from "../qa/fixtures/setup-personas.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";

const T = "2026-11-26";
const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
const VIEW = new URL("../modules/retirement/projection/view.js", import.meta.url).href;
const household = (n) => migrate(personas.finishSetup(n, personas[n](T), T));
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function draw(plan, route = { rest: [], query: {} }) {
  const { renderPage, fullSelectors } = await import("../qa/fixtures/fake-dom.mjs");
  fullSelectors();   // ".pj-tries .notice", as a browser reads it
  const { compute: nba } = await import("../modules/overview/next-best-action/compute.js");
  const r = await renderPage(VIEW, plan, T, { route, computeOf: { "overview/next-best-action": nba } });
  // (the waiting headline names what it checks since ut/t3, j3-03: "Checking whether the money lasts if ...")
  for (let i = 0; i < 200; i++) { const h1 = r.root.all().find((e) => e.tagName === "H1")?.textContent ?? ""; if (!/^Checking/.test(h1) && !r.root.all().some((e) => e.getAttribute("aria-busy") === "true" && e.closest(".hero"))) break; await sleep(50); }
  return r;
}
const button = (root, text, within = null) => (within ?? root).all().find((e) => e.tagName === "BUTTON" && e.textContent === text);
const chipsOf = (root, id) => root.all().find((e) => e.dataset?.choice === id);

// ---- (8) one rounding, on screen only --------------------------------------------------------------------------------------
test("roundShown: the nearest $100 under $100,000, the nearest $1,000 from there; monthShown: a month to the nearest $10", () => {
  assert.equal(roundShown(78189), 78200);
  assert.equal(roundShown(561021), 561000);
  assert.equal(roundShown(99949), 99900);
  assert.equal(roundShown(99950), 100000);
  assert.equal(roundShown(-1234), -1200);
  assert.equal(roundShown(NaN), 0);
  assert.equal(monthShown(30600), 2550);
  assert.equal(monthShown(33360), 2780);
});

// ---- (1) the headline says the age -----------------------------------------------------------------------------------------
test("stopWho and headWords: one sentence per case, the age in it", () => {
  const one = [{ id: "a", name: "Sam", birthYear: 1965, retireAge: 65 }];
  const two = [{ id: "a", name: "Pat", birthYear: 1965, retireAge: 62 }, { id: "b", name: "Lee", birthYear: 1967, retireAge: 60 }];
  const same = [{ id: "a", name: "Pat", birthYear: 1965, retireAge: 65 }, { id: "b", name: "Lee", birthYear: 1967, retireAge: 65 }];
  const retired = [{ id: "a", name: "Ruth", birthYear: 1954, retireAge: 72 }];
  const s1 = stopWho(one, 2026, () => false), s2 = stopWho(two, 2026), s3 = stopWho(same, 2026, (id) => id === "a"), s0 = stopWho(retired, 2026);
  assert.deepEqual([s1.tail, s1.guessed], [" if you stop at 65", true]);
  assert.deepEqual([s2.tail, s2.guessed], [" if Pat stops at 62 and Lee at 60", false]);
  assert.deepEqual([s3.tail, s3.guessed], [" if Pat and Lee stop at 65", true]);
  assert.deepEqual([s0.nobody, s0.tail], [true, ""]);
  const d1 = { people: one, atEnd: { age: 95 }, shortAge: 88 }, d2 = { people: two, atEnd: { age: 97 }, shortAge: 88 };
  assert.equal(headWords("The money lasts", d1, s1), "The money lasts if you stop at 65");
  assert.equal(headWords("The money lasts", d2, s2), "The money lasts if Pat stops at 62 and Lee at 60");
  assert.equal(headWords("It lasts, just", d1, s1), "It lasts, just, if you stop at 65");
  assert.equal(headWords("It lasts in most cases, not all", d1, s1), "It lasts in most cases, not all, if you stop at 65");
  assert.equal(headWords("Runs out in 2053", d1, s1), "Runs out at 88 if you stop at 65");
  assert.equal(headWords("Runs out in 2053", d2, s2), "Runs out when Pat is 88, if Pat stops at 62 and Lee at 60");
  // nobody works
  const r1 = { people: retired, atEnd: { age: 95 }, shortAge: 88 }, rc = { people: [retired[0], { name: "Sam" }], atEnd: { age: 100 }, shortAge: 91 };
  assert.equal(headWords("The money lasts", r1, s0), "Your money lasts past age 95");
  assert.equal(headWords("The money lasts", rc, s0), "Your money lasts until Ruth is 100");
  assert.equal(headWords("It lasts, just", r1, s0), "It lasts, just, to age 95");
  assert.equal(headWords("Runs out in 2042", r1, s0), "Runs short at 88");
  assert.equal(headWords("Runs out in 2042", rc, s0), "Runs short when Ruth is 91");
  assert.equal(headWords("Nothing saved for retirement yet", d1, s1), "Nothing saved for retirement yet");
});

test("planToWords: how long the plan runs, in ages", () => {
  assert.equal(planToWords({ people: [{ name: "Ruth" }], rows: [{ year: 2049, ages: [95] }] }), "We plan to age 95 (the year 2049).");
  assert.equal(planToWords({ people: [{ name: "Pat" }, { name: "Lee" }], rows: [{ year: 2062, ages: [97, 95] }] }), "We plan until Pat is 97, Lee 95 (2062).");
});

test("(1, 11) the page: Pat and Lee read the age and '(our guess)'; Ruth reads 'Your money lasts past age 95', 'what you spend today' and no 'Retirement starts'", async () => {
  const p = await draw(household("patLee"));
  assert.equal(p.root.all().find((e) => e.tagName === "H1").textContent, "The money lasts if Pat and Lee stop at 65 (our guess)");
  const r = await draw(household("ruth"));
  const t = r.text();
  assert.equal(r.root.all().find((e) => e.tagName === "H1").textContent, "Your money lasts past age 95");
  assert.match(t, /You spend about \$2,550 a month today\. Even in a bad run of years your money could pay about \$[\d,]+ a month\./);
  assert.match(t, /We plan to age 95 \(the year 2049\)\. Plan to a different age ›/);
  assert.doesNotMatch(t, /Retirement starts in|nobody in the plan works now|\(our estimate\)|you plan to spend/);
  assert.equal(chipsOf(r.root, "stop-at"), undefined, "nobody works: no 'Stop work at'");
  assert.ok(chipsOf(r.root, "spend-month"), "the spending can still be tried");
});

// ---- (2) one sentence in months, the picture, the fold, More on this -----------------------------------------------------
test("spendWords and badRunWords: one sentence per case", () => {
  assert.equal(spendWords(2550, { money }), "You plan to spend about $2,550 a month.");
  assert.equal(spendWords(2550, { from: "today", money }), "You plan to spend about $2,550 a month, what you spend today.");
  assert.equal(spendWords(2550, { from: "list", money }), "You plan to spend about $2,550 a month, from your Expenses list.");
  assert.equal(spendWords(2550, { retired: true, from: "today", money }), "You spend about $2,550 a month today.");
  assert.equal(spendWords(2550, { retired: true, from: "typed", money }), "You plan to spend about $2,550 a month.");
  assert.equal(badRunWords(5700, money), "Even in a bad run of years your money could pay about $5,700 a month.");
  assert.equal(badRunWords(null, money), "Even in a bad run of years the money does not last to the end of the plan.");
});

test("(2) Pat and Lee's first card: the headline, one sentence, the picture, the chips, the button; the average figure and the four tiles are in '4 more numbers'; the deeper pages are 'More on this'", async () => {
  const r = await draw(household("patLee"));
  const hero = r.root.querySelector(".hero");
  const t = hero.textContent;
  assert.match(t, /You plan to spend about \$2,550 a month, what you spend today\. Even in a bad run of years your money could pay about \$[\d,]+ a month\./);
  assert.doesNotMatch(t, /This answer rests on|If markets do as well as average|on top of health insurance|\(our estimate\)/);
  assert.ok(hero.querySelector(".pj-chart svg"), "the line chart");
  assert.equal(hero.querySelector(".pj-chart svg").getAttribute("viewBox"), "0 0 360 120", "small: 120 tall");
  const status = r.root.querySelector(".lv").querySelector(".fold-status").textContent;
  assert.equal(status, "2 not counted", "one count, the tags' own word (G2, P15c)");
  const numbers = r.root.querySelectorAll("details").find((d) => d.dataset.part === "numbers");
  assert.match(numbers.querySelector(".fold-title").textContent, /^4 more numbers$/);
  assert.match(numbers.textContent, /If markets do as well as average, it could pay about \$6,200 a month \(\$74,600 a year\)\./);
  assert.doesNotMatch(numbers.textContent, /Go deeper|Chance the money lasts ›/);
  const more = r.root.all().find((e) => e.dataset?.links !== undefined);
  assert.equal(more.querySelector("h2").textContent, "More on this");
  // (ut/t4, j75: "How do two plans compare?" is "Compare two plans?", with "Scenario compare" under it)
  assert.deepEqual(more.querySelectorAll(".t").map((e) => e.textContent), ["Could you stop sooner?", "How likely is it to last?", "What matters most?", "Compare two plans?", "What if history repeated?"]);
  // on a step of the path it is one shut row (R6)
  const g = await draw(household("patLee"), { rest: [], query: { guide: "plan" } });
  assert.equal(g.root.querySelectorAll("details").filter((d) => d.dataset.part === "links").length, 1);
});

test("(2) restsStatus: what is not counted first, in the tags' own word, else our guesses, never over 20 characters (G2, P15c)", async () => {
  const { restsStatus } = await import(VIEW);
  const rows = (m, g, u = 0) => ({ rows: [...Array(m).fill({ tag: "missing" }), ...Array(g).fill({ tag: "guess" }), ...Array(u).fill({ tag: "usual" })] });
  assert.equal(restsStatus(rows(2, 2)), "2 not counted");
  assert.equal(restsStatus(rows(1, 1)), "1 not counted");
  assert.equal(restsStatus(rows(12, 12)), "12 not counted");
  assert.equal(restsStatus(rows(0, 1, 3)), "our guess");
  assert.equal(restsStatus(rows(0, 3)), "3 we guessed");
  assert.equal(restsStatus(rows(0, 0, 6)), "6 numbers");
  for (const x of [rows(2, 2), rows(12, 12), rows(0, 3)]) assert.ok(restsStatus(x).length <= 20);
});

// ---- (3) Stop work at: a try, Keep with Undo -------------------------------------------------------------------------------
test("stopChips: 60, 62, 65, 67 and the age now, after the person's age", () => {
  assert.deepEqual(stopChips(65, 57).map((c) => c.label), ["60", "62", "65 (now)", "67"]);
  assert.deepEqual(stopChips(65, 61).map((c) => c.label), ["62", "65 (now)", "67"]);
  assert.deepEqual(stopChips(64, 40).map((c) => c.label), ["60", "62", "64 (now)", "65", "67"]);
  // past 67: the years after the plan's own, so there is something to try (G3)
  assert.deepEqual(stopChips(70, 69).map((c) => c.label), ["70 (now)", "71", "72", "73"]);
  assert.deepEqual(stopChips(69, 68).map((c) => c.label), ["69 (now)", "70", "71", "72"]);
});

// a try's headline is checked against bad years first, as the page's own is (P1): wait for it
async function settled(r) {
  for (let i = 0; i < 200; i++) {
    const h = r.root.querySelector(".pj-trybox h1");
    const busy = r.root.all().some((e) => e.getAttribute?.("aria-busy") === "true" && (e.closest?.(".pj-trybox") || e.closest?.(".pj-tries")));
    if ((!h || !/^Checking/.test(h.textContent)) && !busy) return r;   // the waiting words name the question since ut/t3 (j3-03)
    await sleep(50);
  }
  return r;
}
const tap = async (r, text, id) => { button(r.root, text, id ? chipsOf(r.root, id) : null).click(); return settled(r); };
const readingOf = (r) => r.root.querySelectorAll(".pj-reading").find((e) => e.querySelector("[data-split]"));
const keepButton = (root) => root.all().find((e) => e.tagName === "BUTTON" && /^Keep /.test(e.textContent));
const sameYear = () => { const p = household("patLee"); p.household.people.find((x) => x.name === "Lee").birthDate = "1965-08-15"; return p; };

test("(3) Pat and Lee stop in different years: 'Pat 62' moves only Pat, the answer redraws in place, nothing is saved; Back to my plan lets it go; Keep names what it writes (P2)", async () => {
  const route = { rest: [], query: {} };
  const r = await draw(household("patLee"), route);
  assert.equal(chipsOf(r.root, "stop-partner"), undefined, "Lee's own row is one quiet tap away");
  assert.ok(r.root.all().find((e) => e.tagName === "BUTTON" && e.getAttribute("aria-label") === "Change Lee's age too" && e.textContent === "Lee's age"), "different years: each row moves only the person it names");
  await tap(r, "62", "stop-at");
  assert.equal(r.saved.length, 0, "trying saves nothing");
  const tryBox = r.root.querySelector(".pj-trybox");
  assert.equal(tryBox.hidden, false); assert.equal(r.root.querySelector(".pj-real").hidden, true);
  assert.match(tryBox.textContent, /^Trying: Pat stops at 62\. Nothing is saved unless you keep it\./);
  assert.match(tryBox.querySelector("h1").textContent, / if Pat stops at 62 and Lee at 65$/);
  assert.match(readingOf(r).textContent, /^Pat stops in 2027 \(62\), Lee in 2032 \(65\)\. Both in the same year Lee at 62 too$/);   // "Lee at 62 too" beside the toggle since ut/t3 (j3-02)
  assert.equal(keepButton(r.root).textContent, "Keep Pat 62");
  button(r.root, "Back to my plan").click();
  assert.equal(r.root.querySelector(".pj-trybox").hidden, true); assert.equal(r.root.querySelector(".pj-real").hidden, false);
  assert.equal(r.saved.length, 0, "opening, trying and closing never change the plan");
  await tap(r, "62", "stop-at");
  keepButton(r.root).click();
  assert.equal(r.saved.length, 1);
  assert.deepEqual(r.saved[0].household.people.map((p) => [p.name, p.retirementAge]), [["Pat", 62], ["Lee", null]], "Lee is left as the plan had it");
});

test("(3) the same year and the partner's age our guess: one row moves both, 'Different years' one tap away; 'Both in the same year' lines them up again and says so (P2, P14)", async () => {
  const r = await draw(sameYear());
  assert.equal(chipsOf(r.root, "stop-partner"), undefined);
  assert.match(readingOf(r).textContent, /^Lee stops the same year\. Different years$/);
  await tap(r, "62", "stop-at");
  assert.match(readingOf(r).textContent, /^Both stop in 2027 \(Pat 62, Lee 62\)\. Different years$/);
  assert.equal(keepButton(r.root).textContent, "Keep Pat 62, Lee 62", "the button names both");
  // Different years: Lee goes back to the plan's own age, and has a row
  await tap(r, "Different years");
  assert.ok(chipsOf(r.root, "stop-partner"));
  assert.equal(chipsOf(r.root, "stop-partner").querySelector('[aria-pressed="true"]').textContent, "65 (now)");
  assert.equal(keepButton(r.root).textContent, "Keep Pat 62");
  await tap(r, "67", "stop-partner");
  assert.match(readingOf(r).textContent, /^Pat stops in 2027 \(62\), Lee in 2032 \(67\)\./);
  await tap(r, "Both in the same year");
  assert.equal(chipsOf(r.root, "stop-partner"), undefined);
  assert.match(readingOf(r).textContent, /^Both stop in 2027 \(Pat 62, Lee 62\)\./, "lined up again, and said");
  assert.equal(r.saved.length, 0);
});

test("(3) '65 (now)' puts back the plan's own ages for everyone: no try, no Keep (P3)", async () => {
  for (const make of [() => household("patLee"), sameYear, () => migrate(familyPlan(T))]) {
    const r = await draw(make());
    await tap(r, "62", "stop-at");
    assert.ok(keepButton(r.root));
    const now = chipsOf(r.root, "stop-at").all().find((e) => e.tagName === "BUTTON" && /\(now\)$/.test(e.textContent));
    now.click(); await settled(r);
    assert.equal(keepButton(r.root), undefined, "nothing differs from the plan");
    assert.equal(r.root.querySelector(".pj-trybox").hidden, true);
    assert.equal(r.saved.length, 0);
  }
});

test("(3) the family (both ages typed): 'Ana 62' leaves Bo at 62; the try's headline is the page's own once kept, and the green note uses its words (P1, P2)", async () => {
  const route = { rest: [], query: {} };
  const r = await draw(migrate(familyPlan(T)), route);
  await tap(r, "62", "stop-at");
  const tried = r.root.querySelector(".pj-trybox h1").textContent;
  assert.match(tried, / if Ana and Bo stop at 62$/, "Bo stays at his own 62");
  const live = r.root.querySelector(".pj-result").textContent;
  assert.ok(live.startsWith(tried), `the live line under the chips says the same answer: ${live}`);
  assert.equal(keepButton(r.root).textContent, "Keep Ana 62");
  keepButton(r.root).click();
  assert.deepEqual(r.saved[0].household.people.filter((p) => p.role !== "dependent").map((p) => [p.name, p.retirementAge]), [["Ana", 62], ["Bo", 62]]);
  const after = await draw(r.saved[0], route);
  const head = after.root.querySelector(".pj-real h1").textContent;
  assert.equal(head, tried, "the same headline tried and kept");
  const n = after.root.querySelector(".pj-tries .notice").textContent;
  assert.ok(n.includes(`Now: ${head.charAt(0).toLowerCase()}${head.slice(1)}.`), n);
  assert.match(n, /^Saved: Ana stops at 62\. Now: .+Undo$/);
  // the change is said once: no "before your change" or "You changed" lines in the hero beside the green note (P13)
  assert.equal(after.root.querySelector(".lv-before"), null);
  assert.equal(after.root.querySelector(".lv-what"), null);
});

test("(3) a try goes with a new arrival: another page, Back", async () => {
  const plan = household("patLee");
  const r = await draw(plan, { rest: [], query: {} });
  await tap(r, "67", "stop-at");
  assert.equal(r.root.querySelector(".pj-trybox").hidden, false);
  const again = await draw(plan, { rest: [], query: {} });
  assert.equal(again.root.querySelector(".pj-trybox").hidden, true);
  assert.equal(again.saved.length + r.saved.length, 0);
});

test("(3, 4) the result is said right under the row tapped, with Keep and Back to my plan directly under it; the tapped chip has the focus again (P5, P16)", async () => {
  const r = await draw(household("patLee"));
  const proto = Object.getPrototypeOf(r.root);
  let focused = null;
  const was = proto.focus;
  proto.focus = function () { focused = this; };
  try {
    await tap(r, "62", "stop-at");
    assert.equal(focused?.textContent, "62", "focus back on the chip tapped");
    const area = r.root.querySelector(".pj-tries");
    const kids = area.children;
    const at = (pred) => kids.findIndex(pred);
    const row = at((k) => k.dataset?.stopAt !== undefined), box = at((k) => /pj-result-box/.test(k.className ?? ""));
    assert.equal(box, row + 1, "right under the row tapped");
    assert.ok(kids[box].querySelector(".pj-keep"), "Keep under the line");
    assert.match(kids[box].querySelector(".pj-result").textContent, /^The money lasts|^It lasts|^Lasts|^Runs out/);
    await tap(r, "Different years".replace("Different years", "Both in the same year"));
    assert.equal(focused?.dataset?.split, "", "the toggle keeps the focus");
  } finally { proto.focus = was; }
});

// ---- (4) Spend each month: a try, Keep; the settings box shows today's figure grey ----------------------------------------------
test("(4) spending: one quiet tap away for a couple; '+$500' tries $3,050 a month without saving; 'Type my own' opens empty with $2,550 grey; Keep writes the figure with Undo; the settings help says the figure once", async () => {
  const route = { rest: [], query: {} };
  const r = await draw(household("patLee"), route);
  const box = r.root.all().find((e) => e.getAttribute?.("name") === "spendingMonthly");
  assert.equal(box.value ?? "", "");
  assert.equal(box.getAttribute("placeholder"), "2,550");
  const help = box.closest("label").querySelector(".help").textContent;
  assert.equal((help.match(/\$2,550/g) ?? []).length, 1, help);
  assert.match(help, /^Blank means what you spend today: about \$2,550 a month \(\$30,600 a year\), before health insurance\./);
  assert.equal(chipsOf(r.root, "spend-month"), undefined, "folded for a couple: the card stays short (P4)");
  r.root.all().find((e) => e.dataset?.spendOpen !== undefined).click();
  assert.equal(r.saved.length, 0, "opening saves nothing");
  const spend = chipsOf(r.root, "spend-month");
  assert.equal(spend.querySelector('[aria-pressed="true"]').textContent, "As today");
  assert.equal(r.root.all().find((e) => e.dataset?.spendTry !== undefined).querySelector(".field-label").textContent, "Spend each month");
  // the app's own presets stay readable with amounts hidden (P7)
  assert.equal(button(r.root, "+$500", spend).getAttribute("data-not-money"), "");
  // "Type my own" opens an empty box with today's figure grey (P6)
  button(r.root, "Type my own", spend).click();
  const own = spend.all().find((e) => e.tagName === "INPUT");
  assert.equal(own.value ?? "", "");
  assert.equal(own.getAttribute("placeholder"), "2,550");
  await tap(r, "+$500", "spend-month");
  assert.equal(r.saved.length, 0);
  assert.match(r.root.querySelector(".pj-trybox").textContent, /^Trying: spending \$3,050 a month, \$500 more than now\./);   // the try says the total and its difference since ut/t3 (j3-01)
  assert.match(r.root.querySelector(".pj-trybox").textContent, /You plan to spend about \$3,050 a month\./);
  assert.doesNotMatch(r.root.querySelector(".pj-tries").textContent, /stops in 20\d\d/, "no ages line on a spending-only try (P14)");
  keepButton(r.root).click();
  assert.equal(r.saved.length, 1);
  assert.equal(r.saved[0].retirement.spendingMonthly, 3050);
  const after = await draw(r.saved[0], route);
  assert.match(after.root.querySelector(".pj-tries .notice").textContent, /^Saved: spending in retirement \$3,050 a month\. Now: .+Undo$/);
});

test("(4) a typed spending figure's first chip is the figure itself, '$3,000 (now)' (P15d); Ruth, retired, has the spending row open", async () => {
  const p = household("patLee"); p.retirement.spendingMonthly = 3000;
  const r = await draw(p);
  r.root.all().find((e) => e.dataset?.spendOpen !== undefined).click();
  assert.equal(chipsOf(r.root, "spend-month").querySelector('[aria-pressed="true"]').textContent, "$3,000 (now)");
  const ruth = await draw(household("ruth"));
  assert.ok(chipsOf(ruth.root, "spend-month"));
  assert.equal(chipsOf(ruth.root, "stop-at"), undefined);
});

// ---- (5) Undo on every save that moves the answer -----------------------------------------------------------------------
test("(5) Retirement settings' save carries the kit's Undo in its green line, and stays until the person moves on", async () => {
  const route = { rest: [], query: {} };
  const r = await draw(household("patLee"), route);
  const form = r.root.querySelectorAll("details").find((d) => d.dataset.part === "settings").querySelector("form");
  form.querySelector('[name="spendingMonthly"]').value = "3000";
  form.reset = () => {};
  form.dispatch("submit");
  assert.equal(r.saved.length, 1);
  const after = await draw(r.saved[0], route);
  const n = after.root.querySelectorAll("details").find((d) => d.dataset.part === "settings").querySelector(".notice");
  assert.match(n.textContent, /^Retirement settings saved\. Your retirement answer: .+\.Undo$/);
});

// ---- (6) nothing saved: a real figure ------------------------------------------------------------------------------------
test("startSaving: the ordinary future value of a year's saving at the plan's own real return, rounded as the page shows it", () => {
  const r = (1 + 0.7 * 0.07 + 0.3 * 0.04) / 1.03 - 1;
  const by = (m, n) => roundShown(12 * m * (Math.pow(1 + r, n) - 1) / r);
  assert.equal(startSaving({ monthly: 100, years: 41 }), by(100, 41));
  assert.equal(startSaving({ monthly: 100, years: 41 }), 94600);
  assert.equal(startSaving({ monthly: 200, years: 41 }), by(200, 41));
  assert.equal(startSaving({ monthly: 100, years: 0 }), 0);
  assert.equal(startSaving({ monthly: 100, years: 10, stocks: 0.03, bonds: 0.03, inflation: 0.03 }), 12000, "no real growth: what is put in");
  assert.deepEqual(START_CHIPS, [50, 100, 200]);
  assert.equal(startWords({ age: 24, stopAge: 65, monthly: 100, value: 94600, money }), "At 24 that is common. $100 a month from now would be about $94,600 at 65 in today's dollars.");
  assert.equal(startWords({ age: 40, stopAge: 67, monthly: 50, value: 20000, money }), "$50 a month from now would be about $20,000 at 67 in today's dollars.");
});

test("(6) Sam, 24, nothing saved: 'Nothing saved for retirement yet', the sentence with a real figure, chips that redraw it without saving, the path's Next the one filled button", async () => {
  const route = { rest: [], query: { guide: "plan" } };
  const r = await draw(household("sam"), route);
  const t = r.text();
  assert.equal(r.root.all().find((e) => e.tagName === "H1").textContent, "Nothing saved for retirement yet");
  assert.match(t, /At 24 that is common\. \$100 a month from now would be about \$[\d,]+ at 65 in today's dollars\./);
  assert.doesNotMatch(t, /We don't know yet|You haven't told us|can't say/);
  const filled = r.root.all().filter((e) => (e.tagName === "BUTTON" || /\bbtn\b/.test(e.className)) && !/\b(secondary|chip)\b/.test(e.className) && e.getAttribute("type") !== "submit");
  assert.deepEqual(filled.map((e) => e.textContent), [], "on the path the shell's Next is the filled button");
  const before = r.root.querySelector(".pj-start .lede").textContent;
  button(r.root, "$200 a month", chipsOf(r.root, "start-monthly")).click();
  const now = r.root.querySelector(".pj-start .lede").textContent;
  assert.notEqual(now, before);
  assert.match(now, /^At 24 that is common\. \$200 a month from now would be about/);
  assert.equal(r.saved.length, 0, "the chips save nothing");
});

// ---- (7) Social Security under the answer (the row's own test is in the module test) ------------------------------------------
test("(7) the row comes after the answer, with no filled button of its own", async () => {
  const { retiredCouplePlan } = await import("../qa/fixtures/retired-couple-plan.mjs");
  const r = await draw(retiredCouplePlan());
  const hero = r.root.querySelector(".hero");
  assert.ok(hero.textContent.indexOf("The money lasts") < hero.textContent.indexOf("Social Security is not counted yet"));
  assert.equal(r.root.children.filter((k) => k.tagName !== "STYLE")[0], hero, "nothing above the answer");
});

// ---- (9) health insurance said once ---------------------------------------------------------------------------------------
test("healthOnceWords: health insurance said once, with what it costs a month", () => {
  assert.equal(healthOnceWords(null), "");
  assert.equal(healthOnceWords({ included: true, bridge: { monthlyLow: 400, monthlyHigh: 480 } }), "");
  // (ut/t4, j3-28: "comes on top", proved in tests/ut-t4-money-lasts-words.test.mjs)
  assert.equal(healthOnceWords({ bridge: { monthlyLow: 474, monthlyHigh: 520 } }, money), "Health insurance comes on top: about $470 a month before 65.");
  assert.equal(healthOnceWords({ bridge: { parts: [{ monthlyLow: 210, monthlyHigh: 1440 }] } }, money), "Health insurance comes on top: up to about $1,440 a month before 65.", "a wide range by its top (P15a)");
  assert.equal(healthOnceWords({ medicare: { monthlyLow: 868, monthlyHigh: 900 } }, money), "Health insurance comes on top: Medicare, about $870 a month from 65.");
});

test("(9) Pat and Lee's page says 'on top of health insurance' nowhere outside the record of what goes in", async () => {
  const r = await draw(household("patLee"));
  const hero = r.root.querySelector(".hero").textContent;
  assert.equal((hero.match(/Health insurance comes on top/g) ?? []).length, 1);   // (ut/t4, j3-28: "comes on top")
  assert.doesNotMatch(hero, /on top of health insurance/);
  assert.doesNotMatch(r.root.querySelectorAll("details").find((d) => d.dataset.part === "numbers").textContent, /on top of health insurance/);
});

// ---- (10) the words of "What this answer rests on" ----------------------------------------------------------------------
test("(10) checkLabel says what the link does; the growth row speaks to a household where nobody works", () => {
  assert.equal(checkLabel("yours"), "Change it ›");
  assert.equal(checkLabel("usual"), "See where this comes from ›");
  assert.equal(checkLabel("guess"), "See where this comes from ›");
  const ruth = leverList(household("ruth"), { today: T });
  const g = ruth.rows.find((x) => x.key === "growth");
  assert.equal(g.note, "Nobody can choose this. What you control is how much you spend.");
  assert.deepEqual(g.acts.map((a) => a.label), ["See where this comes from ›"]);
  const pat = leverList(household("patLee"), { today: T }).rows.find((x) => x.key === "growth");
  assert.equal(pat.note, "Nobody can choose this. Fix the plan with what you control: saving, when you stop, spending.");
  for (const l of [ruth, leverList(household("patLee"), { today: T })]) for (const x of l.rows) for (const a of x.acts ?? []) assert.notEqual(a.label, "Check ›", x.key);
});

test("(10) the card's intro is English, says 'in today's dollars' once, and its effect lines do not repeat it", async () => {
  const r = await draw(household("ruth"));
  const card = r.root.querySelector(".lv");
  card.open = true; card.dispatch("toggle");
  for (let i = 0; i < 200 && card.querySelector(".lv-rows").getAttribute("aria-busy"); i++) await sleep(50);
  const t = card.textContent;
  assert.match(t, /The numbers behind this answer, and what changing one would do\. "Usual figure" means we filled it in; you can make it yours\. All figures are in today's dollars\./);
  assert.equal((t.match(/today's dollars/g) ?? []).length, 1);
  assert.doesNotMatch(t, /whose each one/);
});

test("the projection's compute is untouched by the page's words (a check beside tests/uc-c1-invariance.test.mjs)", () => {
  const d = compute(household("patLee"), { today: T, showHealth: true, estimates: true });
  assert.equal(d.spendingYearly, 30600);
  assert.equal(monthShown(d.spendingYearly), 2550);
});

// ---- the critics' second round (uc/c1 fix) ---------------------------------------------------------------------------------
// one adult's Social Security taken out of a plan (as the person critic built them)
const noSs = (plan, idx) => {
  const adults = plan.household.people.filter((p) => p.role !== "child" && p.role !== "dependent");
  const who = adults[idx] ?? adults.at(-1);
  const ss = { ...(plan.retirement?.socialSecurity ?? {}) }, setup = { ...(plan.guide?.setup?.ss ?? {}) };
  if (plan.retirement) plan.retirement.socialSecurity = Object.fromEntries(Object.entries(ss).filter(([k]) => k !== who.id));
  if (plan.guide?.setup) plan.guide.setup.ss = Object.fromEntries(Object.entries(setup).filter(([k]) => k !== who.id));
  plan.income = (plan.income ?? []).filter((x) => !(x.type === "social" && x.personId === who.id));
  return plan;
};

test("P9 badRunWords warns when the bad-run figure is below the plan, with the gap of the two shown figures", () => {
  assert.equal(badRunWords(6600, money, 7000), "In a bad run of years your money could pay only about $6,600 a month, $400 less than you plan.");
  assert.equal(badRunWords(5700, money, 2550), "Even in a bad run of years your money could pay about $5,700 a month.");
  assert.equal(badRunWords(2550, money, 2550), "Even in a bad run of years your money could pay about $2,550 a month.");
});

test("P9 the family's sentence says the shortfall, never 'Even ... could pay' below what they plan", async () => {
  const r = await draw(migrate(familyPlan(T)));
  const t = r.root.querySelector(".pj-real").textContent;
  const m = t.match(/You plan to spend about \$([\d,]+) a month\. (Even in|In) a bad run of years your money could pay (only )?about \$([\d,]+) a month/);
  assert.ok(m, t);
  const plan = Number(m[1].replace(/,/g, "")), bad = Number(m[4].replace(/,/g, ""));
  if (bad < plan) assert.ok(t.includes(`only about $${m[4]} a month, $${(plan - bad).toLocaleString("en-US")} less than you plan.`), t);
  else assert.equal(m[2], "Even in");
});

test("P10, G1 the Social Security row: its own block, the sentence and 'Add it' first, the quiet link under it; never amber under 'Nothing saved'", async () => {
  const { retiredCouplePlan } = await import("../qa/fixtures/retired-couple-plan.mjs");
  for (const [name, plan] of [["retired couple", retiredCouplePlan()], ["Sam", noSs(household("sam"), 0)], ["Pat and Lee", noSs(household("patLee"), 1)], ["family", noSs(migrate(familyPlan(T)), 1)]]) {
    const r = await draw(plan);
    const row = r.root.querySelector(".pj-ss");
    assert.ok(row, name);
    const say = row.querySelector(".pj-ss-say"), wont = row.querySelector(".pj-ss-wont");
    // (round 2 P10: the sentence alone, then its two links as one group: tests/uc-c1-round2.test.mjs)
    assert.match(say.textContent, /Social Security is not counted yet\.$/, name);
    assert.equal(row.querySelector(".pj-ss-links a").textContent, "Add it ›", name);
    assert.match(wont.textContent, /won't get it$/, name);
    assert.ok(row.textContent.indexOf(say.textContent) < row.textContent.indexOf(wont.textContent), name);
    if (name === "Sam") assert.doesNotMatch(row.className, /warn/, "nothing saved: the headline cannot change");
  }
  const css = (await draw(household("patLee"))).root.querySelector("style").textContent;
  assert.match(css, /button\.pj-quiet \{[^}]*text-decoration: none/, "quiet links look like the page's other links (G1)");
  assert.match(css, /\.pj-ss \{ margin-top: 12px; \}/, "its own paragraph, with the usual gap");
});

test("P4, P11, P12, P17 the filled button after the tries (round 2), 12 px each side; the picture says what it is; the tile says the month first", async () => {
  const r = await draw(household("patLee"));
  assert.equal(r.root.querySelector(".pj-real-pic .pj-chart-cap").textContent, "Savings each year, in today's dollars");   // (ut/t4: one word fewer)
  const btn = r.root.all().find((e) => e.tagName === "BUTTON" && e.textContent === "Check the numbers behind this ↓").parentNode;
  assert.equal(btn.style.marginTop, "12px"); assert.equal(btn.style.marginBottom, "12px");
  const hero = r.root.querySelector(".hero");
  // (round 2 P4, the lead's order: the chips, the button, then the picture; tests/uc-c1-round2.test.mjs measures the rest)
  assert.ok(hero.children.indexOf(btn) > hero.children.indexOf(r.root.querySelector(".pj-tries")), "the chips, then the button");
  assert.ok(hero.children.indexOf(btn) < hero.children.indexOf(r.root.querySelector(".pj-real-pic")), "the button, then the picture");
  const numbers = r.root.querySelectorAll("details").find((d) => d.dataset.part === "numbers");
  assert.match(numbers.textContent, /\$[\d,\u200b]+Spending that lasts, even in a bad run of yearsa month \(\$[\d,]+ a year\), today's dollars/);
  const sam = await draw(household("sam"));
  assert.ok(sam.root.querySelector(".pj-start [data-not-money]"), "Sam's chips stay readable with amounts hidden (P7)");
});

test("P8 on the path, Sam's step card names a link the page has ('Tap Add what you own')", async () => {
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("../modules/overview/guide/journeys.js", import.meta.url), "utf8");
  assert.match(src, /Tap Add what you own, or go on and come back/);
  const r = await draw(household("sam"), { rest: [], query: { guide: "plan" } });
  const a = r.root.all().find((e) => e.tagName === "A" && e.textContent === "Add what you own ›");
  assert.ok(a, "the page has the link the step card names");
  assert.equal(a.getAttribute("href"), "#/balance/net-worth");
});
