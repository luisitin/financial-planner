// tests/ux-x6-fire-wait.test.mjs -- usability review 2026-11-26, batch ux, track x6, on Financial independence (retirement/fire):
//   p7-fire-blank: while the careful age was worked out the sentence read "Stopping at [bar] [bar], the money lasts ..." and "You
//     would have about [bar] by [bar]" for about 1.5 s. Now one honest line over a hidden copy of the likely answer, no bar.
//   p7-fire-ages: the first card held four blocks (72 words for the family). The Social Security line is the first paragraph of
//     How this is worked out now; the first card is the headline, the answer's sentence and the savings line.
//   "More on this" last on the page, once an answer is drawn.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import * as view from "../modules/retirement/fire/view.js";
import { compute } from "../modules/retirement/fire/compute.js";

const T = "2026-11-14";
function drawNow(plan0) {
  const plan = migrate(structuredClone(plan0));
  const s = { saved: [], plan };
  s.root = new FakeElement("main");
  view.render(s.root, { ui, fmt: { ...fmt, today: () => T }, plan, view: { build: false }, module: { group: "retirement", id: "fire" }, route: { group: "retirement", id: "fire", rest: [], query: {} },
    store: { get: () => plan, backend: () => "local", update: (fn) => s.saved.push(fn) }, computeRemote: async () => null });
  return s;
}
const all = (el) => [el, ...el.all()];
const text = (el) => (el.tagName ? el.childNodes.map(text).join(" ") : String(el.data ?? "")).replace(/\s+/g, " ").trim();
const busy = (s) => all(s.root).some((e) => e.tagName === "H1" && e.getAttribute("aria-busy") === "true");
async function landed(s) { for (let i = 0; i < 4000 && busy(s); i++) await new Promise((r) => setTimeout(r, 5)); assert.ok(!busy(s), "the answer landed"); }
const hero = (s) => all(s.root).find((e) => /\bhero\b/.test(e.className));
const isSlot = (e) => e.style?.background === "var(--line-2)" && e.style?.display === "inline-block";
/** The first card's words under its headline, up to its row of buttons (what first-view check S19 counts). */
const heroWords = (s) => {
  const out = [];
  for (const k of hero(s).children) { if (k.tagName === "H1") continue; if (k.all().some((e) => e.tagName === "A")) break; out.push(text(k)); }
  return out.join(" ").split(/\s+/).filter(Boolean).length;
};
const part = (s, id) => all(s.root).find((e) => e.tagName === "DETAILS" && e.dataset.part === id) ?? null;
const linkRows = (s) => { const c = all(s.root).find((e) => e.tagName === "SECTION" && e.dataset.links !== undefined); return c ? c.all().filter((e) => e.tagName === "A").map((a) => a.getAttribute("href")) : null; };

test("p7-fire-blank: while the age is worked out, one line of words over a hidden copy; no bar, no button, no part, no savings line", async () => {
  const s = drawNow(familyPlan(T));
  assert.ok(busy(s), "drawn before the answer lands");
  assert.deepEqual(all(s.root).filter(isSlot), [], "no grey bar anywhere");
  const h = hero(s);
  assert.equal(text(h.querySelector("h1")), "Working out when Ana could stop work...");
  const lede = h.querySelector(".lede");
  assert.equal(lede.style.display, "grid");
  const [said, ghost] = lede.children;
  assert.equal(text(said), view.WAIT_WORDS);
  assert.equal(view.WAIT_WORDS, "This takes a moment: the plan is replayed through many good and bad runs of years.");
  assert.equal(ghost.getAttribute("aria-hidden"), "true"); assert.equal(ghost.style.visibility, "hidden");
  assert.equal(text(ghost), "Stopping at 62 (2 years past the 65 planned), the money lasts even in a bad run of years.");
  assert.equal(h.children.length, 2, "the headline and the one line: no savings line yet");
  assert.equal(all(s.root).filter((e) => e.tagName === "A").length, 0, "nothing a thumb aims at");
  assert.equal(all(s.root).filter((e) => e.tagName === "DETAILS").length, 0, "no part");
  assert.equal(linkRows(s), null);
  await landed(s);
  // the line is filled: its copy is gone and no band stays
  assert.equal(lede.style.display, "");
  assert.equal(lede.children.length, 0, "only the answer's words");
  assert.equal(text(lede), "Stopping at 67 (2 years past the 65 planned), the money lasts even in a bad run of years.");
  assert.match(text(h.children[2]), /^You would have about \$[\d,]+ by \d{4} , in today's dollars\.$/);
  assert.equal(s.saved.length, 0, "nothing written");
});

test("p7-fire-ages: the first card is at most 40 words (family, retiredCouple); the Social Security line opens How this is worked out", async () => {
  const f = drawNow(familyPlan(T)); await landed(f);
  assert.ok(heroWords(f) <= 40, `family: ${heroWords(f)} words`);
  assert.doesNotMatch(text(hero(f)), /Social Security would pay/);
  const how = part(f, "how").querySelector(".fold-body");
  assert.match(text(how.children[0]), /^Social Security would pay about \$[\d,]+ a year from \d{4} \(both benefits from \d{4}\), in today's dollars, \d+% of the \$84,000 a year you plan to spend\.$/);
  assert.match(text(how.children[1]), /^Worked out year by year from your plan/);
  // the age for average years, the lede's second sentence before, opens the line that says what it means
  assert.match(text(how), /If the next years are about average, stopping at 62 would do, with little to spare\. "Even in a bad run of years" means/);
  const r = drawNow(retiredCouplePlan());
  assert.ok(!busy(r), "retired: no wait");
  assert.ok(heroWords(r) <= 40, `retiredCouple: ${heroWords(r)} words`);
  assert.equal(text(hero(r).querySelector("h1")), "The money lasts");
  assert.match(text(part(r, "how").querySelector(".fold-body").children[0]), /^Social Security pays about/);
});

test("the way on: More on this last on the page, the early-access row only for a stop before 60, never Will the money last? twice", async () => {
  assert.deepEqual(view.wayOn(62).map((r) => r.href), ["#/retirement/longevity", "#/retirement/historical"]);
  assert.deepEqual(view.wayOn(null).map((r) => r.href), ["#/retirement/longevity", "#/retirement/historical"]);
  assert.deepEqual(view.wayOn(55).map((r) => [r.ask, r.says]), [["How long should the money last?", "How long to plan for"], ["What if markets repeat history?", "If history repeated"], ["How could I reach my savings before 59½?", "Money before 59½"]]);
  const f = drawNow(familyPlan(T)); await landed(f);
  assert.equal(compute(f.plan, { today: T }).withIncome.earliestAge, 62);
  assert.deepEqual(linkRows(f), ["#/retirement/longevity", "#/retirement/historical"]);
  const host = f.root.children[0];
  assert.ok(host.children.at(-1).dataset.links !== undefined, "last on the page");
  assert.equal(all(f.root).filter((e) => e.tagName === "A" && e.getAttribute("href") === "#/retirement/projection").length, 1, "Will the money last? once");
  const r = drawNow(retiredCouplePlan());
  assert.deepEqual(linkRows(r), ["#/retirement/longevity", "#/retirement/historical"]);
});
