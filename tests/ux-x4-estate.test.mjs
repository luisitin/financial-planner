// tests/ux-x4-estate.test.mjs -- usability review 2026-11-26, job ux-x4 (p10-01, p10-06, p10-11, j52): Digital assets and
// Legacy goals open on the answer, in a hero whose heading says it, with one filled step. Digital assets names the account
// nobody could get into (no "0 of 1" beside "2 still to plan"); Legacy goals' heading is the verdict word for word. Every
// compute is untouched: these are the views only.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { emptyPlan } from "../core/schema/migrate.js";
import { firstCard, isFilled, unseen } from "../qa/first-view-lib.mjs";
import { needsWords } from "../core/words.js";
import { compute as digital } from "../modules/estate/digital/compute.js";
import { firstStep } from "../modules/estate/digital/view.js";
import { compute as legacy, verdictWords } from "../modules/estate/legacy/compute.js";
import { heroOf, keepCaption } from "../modules/estate/legacy/view.js";

const TODAY = "2026-11-26";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIG = new URL("../modules/estate/digital/view.js", import.meta.url);
const LEG = new URL("../modules/estate/legacy/view.js", import.meta.url);
const all = (el) => [el, ...el.all()];
const hero = (root) => all(root).find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className));
const filled = (root) => all(root).filter((e) => isFilled(e) && !unseen(e) && !e.closest?.("details:not([open])"));
const sq = (s) => String(s).replace(/\s+/g, " ").trim();
const usd = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
const linkRows = (root) => all(all(root).find((e) => e.dataset?.links !== undefined) ?? root).filter((e) => e.tagName === "A").map((a) => a.getAttribute("href"));

/** Every household of qa/fixtures (each *Plan of each *-plan.mjs) and the empty plan. */
async function households() {
  const out = [];
  const dir = path.join(ROOT, "qa", "fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `${f}:${name}`, plan: fn(TODAY) });
  }
  out.push({ name: "empty", plan: emptyPlan() });
  return out;
}

// ---------------------------------------------------------------- Digital assets
const withDigital = (items) => { const p = familyPlan(TODAY); p.estate.digital = items; return p; };
const drawDigital = (plan) => renderPage(DIG, plan, TODAY, { route: { group: "estate", id: "digital", rest: [], query: {} } });

test("Digital assets, one email with no plan: its name in the heading, the key kind not listed, one filled step that opens its form", async () => {
  const plan = withDigital([{ id: "d1", kind: "email", name: "Example mail", access: "none" }]);
  const r = await drawDigital(plan);
  const h = hero(r.root);
  assert.equal(textOf(h.querySelector("h1")), "Nobody could get into Example mail yet");
  assert.equal(textOf(h.querySelector(".lede")), "Also worth adding: password manager.");
  assert.deepEqual(filled(r.root).map((b) => sq(textOf(b))), ["Plan the way in: Example mail"]);
  const t = sq(r.text());
  assert.ok(!t.includes("✓"), "the marks are words");
  assert.deepEqual(all(r.root).filter((e) => /\bdg-st\b/.test(e.className)).map((e) => sq(textOf(e))), ["no plan yet"], "no 'to do'");
  assert.ok(!/Still to plan|0 of 1/.test(t), "no tiles that count two out of one");
  assert.ok(all(r.root).some((e) => e.className === "pill warn" && textOf(e) === "no plan yet"));
  // the step opens that row's form in place, as a tap on the row does; opening writes nothing
  filled(r.root)[0].click();
  const form = all(r.root).find((e) => e.tagName === "FORM");
  assert.equal(form.querySelector('[name="name"]').value, "Example mail");
  assert.ok(all(r.root).some((e) => e.tagName === "H2" && textOf(e) === "Change Example mail"));
  assert.equal(r.saved.length, 0);
  // and the add form, once saved, still says so (the form is the page's, unchanged)
  form.querySelector('[name="access"]').value = "legacy";
  form.dispatch("submit");
  assert.equal(r.saved.length, 1); assert.equal(r.saved[0].estate.digital[0].access, "legacy");
});

test("Digital assets, two planned and the password manager missing: every account reachable, the step adds the missing kind", async () => {
  const plan = withDigital([{ id: "d1", kind: "email", name: "Example mail", access: "legacy", contact: "Bo" }, { id: "d2", kind: "photos", name: "Photo library", access: "written", contact: "Bo" }]);
  const d = digital(plan);
  assert.deepEqual(firstStep(d), { headline: "Someone could get into every account here", lede: "Also worth adding: password manager.", step: "add", kind: "manager" });
  const r = await drawDigital(plan);
  assert.equal(textOf(hero(r.root).querySelector("h1")), "Someone could get into every account here");
  assert.deepEqual(filled(r.root).map((b) => sq(textOf(b))), ["Add your password manager"]);
  assert.equal(all(r.root).filter((e) => e.className === "pill ok" && textOf(e) === "has a plan").length, 2);
  filled(r.root)[0].click();
  const form = all(r.root).find((e) => e.tagName === "FORM");
  assert.equal(form.querySelector('[name="kind"]').value, "manager", "the add form opens on the kind it named");
  assert.equal(r.saved.length, 0, "opening writes nothing");
  // two key kinds absent, with crypto held: both named in the line
  const two = withDigital([{ id: "d2", kind: "photos", name: "Photo library", access: "written", contact: "Bo" }]);
  assert.equal(firstStep(digital(two)).lede, "Also worth adding: email and password manager.");
});

test("Digital assets, every key account planned: the step goes to the papers, and that row leaves More on this", async () => {
  const plan = withDigital([{ id: "d1", kind: "email", name: "Example mail", access: "legacy", contact: "Bo" }, { id: "d2", kind: "manager", name: "Example vault", access: "manager" }]);
  const r = await drawDigital(plan);
  const h = hero(r.root);
  assert.equal(textOf(h.querySelector("h1")), "Someone you trust could get into every key account");
  assert.equal(textOf(h.querySelector(".lede")), "Check them again when you change a password manager or a phone.");
  const go = filled(r.root);
  assert.deepEqual(go.map((b) => [sq(textOf(b)), b.getAttribute("href")]), [["Are the will and letter written? ›", "#/estate/documents"]]);
  assert.deepEqual(linkRows(r.root), ["#/estate/beneficiaries", "#/reports/if-something-happens"]);
  assert.match(sq(r.text()), /If something happens to us ›/);
  // two or more with no plan: counted in the heading
  const d = digital(withDigital([{ id: "a", kind: "email", name: "A", access: "none" }, { id: "b", kind: "phone", name: "B", access: "none" }, { id: "c", kind: "manager", name: "C", access: "manager" }]));
  assert.equal(firstStep(d).headline, "Nobody could get into 2 of your 3 accounts yet");
  assert.equal(firstStep(d).lede, "Tap one to say how someone could get in: a password manager, a legacy contact or a note in a safe place.");
  assert.equal(firstStep(digital(emptyPlan())), null, "the empty page keeps its own hero and the form");
});

// ---------------------------------------------------------------- Legacy goals
const withGift = (plan, amount, includeHome = false) => { plan.estate = { ...(plan.estate ?? {}), legacy: { bequests: [{ id: "g", to: "Cy", kind: "person", amount }], includeHome } }; return plan; };
const drawLegacy = (plan) => renderPage(LEG, plan, TODAY, { computeRemote: { "estate/legacy": legacy }, route: { group: "estate", id: "legacy", rest: [], query: {} } });

test("Legacy goals, the family leaving Cy $100,000 with the home: the verdict is the heading, one filled step, the home covers it", async () => {
  const plan = withGift(familyPlan(TODAY), 100000, true);
  const d = legacy(plan, { today: TODAY });
  assert.equal(d.target, 0); assert.equal(d.meets, true);
  const r = await drawLegacy(plan);
  const h = hero(r.root);
  assert.equal(all(r.root).filter((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className))[0], all(r.root).filter((e) => e.tagName === "SECTION")[0], "the hero is the first card");
  assert.equal(textOf(h.querySelector("h1")), verdictWords(d, usd).text);
  assert.match(textOf(h.querySelector("h1")), /^Your plan leaves about \$[\d,]+ in \d{4}: enough\.$/);
  assert.equal(h.className, "card accent hero", "no tone class on the heading");
  assert.deepEqual(filled(r.root).map((b) => [sq(textOf(b)), b.getAttribute("href")]), [["Write down who gets what ›", "#/estate/will-worksheet"]]);
  assert.ok(!linkRows(r.root).includes("#/estate/will-worksheet"), "the lawyer's row leaves More on this");
  const t = sq(r.text());
  assert.match(t, /Left to keep in savings the home covers it/);
  assert.ok(!/Does the plan leave it\?|The plan should keep|Goal seek/.test(t), t.slice(0, 300));
  assert.equal(keepCaption(d, usd), "the home covers it");
  assert.equal(keepCaption({ ...d, target: 50000, home: 380000 }, usd), "after $380,000 from the home");
  assert.equal(keepCaption({ ...d, includeHome: false, target: 100000 }, usd), "in today's dollars");
});

test("Legacy goals, short: the verdict, three changes in the hero, 'What would close the gap?' to Goal seek", async () => {
  const plan = withGift(familyPlan(TODAY), 2000000);
  const d = legacy(plan, { today: TODAY });
  assert.equal(d.meets, false); assert.equal(d.success, true);
  const r = await drawLegacy(plan);
  const h = hero(r.root);
  assert.equal(textOf(h.querySelector("h1")), verdictWords(d, usd).text);
  assert.match(textOf(h.querySelector("h1")), /short\.$/);
  assert.ok(h.querySelector(".lg-levers"), "the changes sit in the hero");
  assert.deepEqual(filled(r.root).map((b) => [sq(textOf(b)), b.getAttribute("href")]), [["What would close the gap? ›", "#/scenarios/goal-seek"]]);
  assert.ok(linkRows(r.root).includes("#/estate/will-worksheet"));
  // runs out: the same step
  assert.equal(heroOf({ ready: true, meets: false, success: false, levers: null }, usd).button, "What would close the gap? ›");
  assert.equal(heroOf({ ready: true, meets: false, success: false, levers: null }, usd).headline, "As it stands the money runs out before the end of the plan, before any legacy.");
});

test("Legacy goals, not known yet (nothing saved): the question as heading, the shared sentence, 'Add what you own' filled", async () => {
  const plan = withGift(renterDebtPlan(), 100000);
  const d = legacy(plan, { today: TODAY });
  assert.ok(d.unknown);
  const r = await drawLegacy(plan);
  const h = hero(r.root);
  assert.equal(textOf(h.querySelector("h1")), "Does your plan leave it?");
  assert.equal(textOf(h.querySelector(".lede")), verdictWords(d, usd).text);
  assert.deepEqual(filled(r.root).map((b) => [sq(textOf(b)), b.getAttribute("href")]), [["Add what you own ›", "#/balance/net-worth"]]);
});

test("Legacy goals, not ready (the plan's basics missing): the question, what it needs, 'Will the money last?' filled", async () => {
  const plan = withGift(emptyPlan(), 100000);
  const d = legacy(plan, { today: TODAY });
  assert.equal(d.ready, false);
  const r = await drawLegacy(plan);
  const h = hero(r.root);
  assert.equal(textOf(h.querySelector("h1")), "Does your plan leave it?");
  assert.equal(textOf(h.querySelector(".lede")), needsWords("To check it against your plan, it needs", d.missing));
  assert.deepEqual(filled(r.root).map((b) => [sq(textOf(b)), b.getAttribute("href")]), [["Will the money last? ›", "#/retirement/projection"]]);
});

test("Legacy goals, nothing listed: the first card says at most 40 words in every household; the examples moved to the box", async () => {
  for (const { name, plan } of await households()) {
    plan.estate = { ...(plan.estate ?? {}), legacy: { bequests: [] } };
    const r = await drawLegacy(plan);
    const fc = firstCard(r.root);
    assert.equal(fc.heading, "What you want to leave", name);
    assert.ok(fc.words <= 40, `${name}: ${fc.words} words: ${fc.text}`);
    assert.equal(all(r.root).find((e) => e.getAttribute?.("name") === "to").getAttribute("placeholder"), "e.g. Cy, a grandchild's education, or a food bank");
  }
});

