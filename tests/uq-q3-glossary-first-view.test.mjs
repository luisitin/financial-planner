// tests/uq-q3-glossary-first-view.test.mjs -- usability review p11-glossary-first-view (2026-12-07): the Glossary opens on
// its search box, the household's words five first (ages and family leading) with "N more words" behind one quiet row, the
// topics as one quiet row "Browse by topic" with the topic chosen as its status, then the list; one "Back to top" at its foot
// and a "More on this" card. No word, entry or search moved (modules/ai/glossary/module.test.mjs "invariance"). Invented
// households only (qa/fixtures, through qa/first-view-lib.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { loadApp, planOf, structure, count, TODAY } from "../qa/first-view-lib.mjs";
import { compute, planWordsFirst } from "../modules/ai/glossary/compute.js";
import { render } from "../modules/ai/glossary/view.js";
import { FakeElement } from "../qa/fixtures/fake-dom.mjs";

const app = await loadApp();
const HOMES = ["family", "renterDebt", "retiredCouple", "empty"];

/** The page drawn on the stand-in DOM with the app's real pages; `off` lists pages turned off. */
function draw(who, { rest = [], query = {}, off = [] } = {}) {
  const plan = planOf(who), saved = [];
  const root = new FakeElement("main");
  render(root, {
    ui: app.ui, fmt: { ...app.fmt, today: () => TODAY }, plan, modules: app.modules, isReady: (m) => m.status !== "planned" && !m.placeholder,
    features: { enabled: (m) => !off.includes(`${m.group}/${m.id}`) }, shown: () => true,
    route: { group: "ai", id: "glossary", rest, query }, module: { group: "ai", id: "glossary" }, view: { build: false }, live: {}, ai: { status: async () => "off" },
    store: { get: () => plan, update: (fn) => saved.push(fn) },
  });
  return { root, plan, saved };
}
const partOf = (root, id) => root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === id) ?? null;
const statusOf = (p) => p?.querySelector(".fold-status")?.textContent ?? null;
const titleOf = (p) => p?.querySelector(".fold-title")?.textContent ?? null;
const inShut = (el) => { for (let p = el.parentNode; p; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open") && el.closest("summary")?.parentNode !== p) return true; return false; };
const mineChips = (root) => { const m = root.all().find((e) => /\bgl-mine\b/.test(e.className)); return m ? m.all().filter((e) => e.tagName === "BUTTON" && !inShut(e)).map((e) => e.textContent) : null; };
const countLine = (root) => root.all().find((e) => /\bgl-count\b/.test(e.className)).textContent;
const box = (root) => root.all().find((e) => e.tagName === "INPUT");
const type = (root, v) => { const b = box(root); b.value = v; b.dispatch("input"); };
const topBtn = (root) => root.all().find((e) => e.tagName === "A" && e.textContent === "Back to top" && !e.closest("[hidden]")) ?? null;
const tapTopic = (root, key) => root.all().find((e) => e.tagName === "BUTTON" && e.dataset.key === key).click();

test("the household's words: the first five as chips, ages and family first, the rest behind one shut \"N more words\"", () => {
  const want = {
    family: [["Child tax credit", "401(k)", "Roth IRA", "Cost basis", "Capital gain"], 5],
    retiredCouple: [["Medicare", "Full retirement age", "Required minimum distribution", "Catch-up contribution", "IRA"], 4],
    renterDebt: [["401(k)", "Annual percentage rate (APR)", "Credit utilization", "Amortization"], 0],
  };
  for (const [who, [chips, n]] of Object.entries(want)) {
    const { root, plan } = draw(who);
    const d = compute(plan, { today: TODAY });
    assert.deepEqual(mineChips(root), chips, who);
    assert.deepEqual(planWordsFirst(d.mine).shown.map((t) => t.term), chips, `${who}: compute's order`);
    const more = partOf(root, "mine-more");
    if (!n) { assert.equal(more, null, `${who}: no more row`); continue; }
    assert.equal(titleOf(more), `${n} more words`, who);
    assert.equal(more.dataset.kind, "more");
    assert.ok(!more.hasAttribute("open"), `${who}: shut by default`);
    assert.ok(more.parentNode.className.includes("folds"), `${who}: inside a .folds`);
    const lis = more.all().filter((e) => e.tagName === "LI");
    assert.equal(lis.length, n, `${who}: one li per word`);
    assert.deepEqual(lis.map((l) => l.textContent), planWordsFirst(d.mine).more.map((t) => t.term));
  }
  const { root } = draw("empty");
  assert.equal(mineChips(root), null, "the empty plan: no block");
  assert.ok(!root.all().some((e) => e.tagName === "H3" && e.textContent === "Words for your plan"));
});

test("a tap on one of the household's words still searches it (the shut ones too)", () => {
  const { root } = draw("family");
  const chip = partOf(root, "mine-more").all().find((e) => e.tagName === "BUTTON");
  const word = chip.textContent;
  chip.click();
  assert.equal(box(root).value, word);
  assert.match(countLine(root), /match/);
  type(root, "");
});

test("\"Browse by topic\": one shut row with its status, the chips inside in li rows; a topic names itself and the count", () => {
  const { root, plan } = draw("family");
  const d = compute(plan, { today: TODAY });
  const p = partOf(root, "topics");
  assert.equal(titleOf(p), "Browse by topic");
  assert.equal(p.dataset.kind, "item");
  assert.ok(!p.hasAttribute("open"));
  assert.equal(statusOf(p), `${d.topics.length} topics`);
  assert.equal(statusOf(p), "6 topics");
  for (const x of d.topics) assert.ok(x.label.length <= 20, x.label);
  assert.equal(p.all().filter((e) => e.tagName === "LI").length, d.topics.length + 1);
  assert.equal(countLine(root), `${d.count} words, A to Z.`);
  tapTopic(root, "taxes");
  const taxes = d.topics.find((x) => x.key === "taxes");
  assert.equal(statusOf(p), taxes.label);
  assert.equal(statusOf(p), "Taxes");
  assert.equal(countLine(root), `${taxes.count} words on taxes, A to Z.`);
  const pressed = p.all().filter((e) => e.getAttribute("aria-pressed") === "true").map((e) => e.dataset.key);
  assert.deepEqual(pressed, ["taxes"]);
  tapTopic(root, "all");
  assert.equal(statusOf(p), "6 topics");
  assert.equal(countLine(root), `${d.count} words, A to Z.`);
});

test("one Back to top at the foot while nothing is typed, gone with a word typed; from the keyboard it puts the focus in the search", () => {
  const { root } = draw("family");
  const btn = topBtn(root);
  assert.ok(btn, "drawn with nothing typed");
  assert.equal(root.all().filter((e) => e.tagName === "A" && e.textContent === "Back to top").length, 1, "once, not under each letter");
  assert.ok(btn.closest(".doc-foot"));
  assert.match(btn.className, /\bsecondary\b/);
  const was = globalThis.scrollTo; let scrolled = null, focused = 0;
  globalThis.scrollTo = (o) => { scrolled = o; };
  box(root).focus = () => { focused++; };
  try {
    btn.dispatch("click", { detail: 1 });
    assert.deepEqual(scrolled, { top: 0, behavior: "smooth" });
    assert.equal(focused, 0, "a touch opens no keyboard");
    btn.dispatch("click", { detail: 0 });
    assert.equal(focused, 1, "from the keyboard: the focus in the search box");
  } finally { globalThis.scrollTo = was; }
  type(root, "tax");
  assert.equal(topBtn(root), null, "gone while a word is typed");
  assert.ok(root.all().find((e) => /\bgl-mine\b/.test(e.className)).parentNode.hidden, "browse hidden while a word is typed");
  type(root, "");
});

test("the intro is one sentence", () => {
  const { root, plan } = draw("empty");
  const intro = root.all().find((e) => e.tagName === "H2").parentNode.all().find((e) => e.tagName === "P").textContent;
  assert.equal(intro, `${compute(plan, { today: TODAY }).count} money words the app uses, in plain English; tap one to open it.`);
  assert.equal(intro.split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length, 1);
});

test("\"More on this\": three questions to the pages behind the words; a page turned off has no row", () => {
  const rows = (root) => { const s = root.all().find((e) => e.dataset?.links !== undefined); return s ? s.all().filter((e) => e.tagName === "A").map((a) => [a.getAttribute("href"), a.querySelector(".t").textContent]) : []; };
  for (const who of HOMES) assert.deepEqual(rows(draw(who).root), [["#/system/methods", "Where do the app's numbers come from?"], ["#/system/assumptions", "What does the plan assume?"], ["#/overview/guesses", "Which figures are guesses?"]], who);
  for (const k of ["system/methods", "system/assumptions", "overview/guesses"]) assert.ok(app.modules.get(k)?.title, k);
  assert.deepEqual(rows(draw("family", { off: ["system/assumptions"] }).root).map((r) => r[0]), ["#/system/methods", "#/overview/guesses"]);
  assert.ok(!rows(draw("family").root).some(([h]) => h.startsWith("#/ai/glossary")), "never a link to the page itself");
});

test("#/ai/glossary/roth-ira still searches Roth IRA with its row open; the plain address starts fresh", () => {
  const { root } = draw("family", { rest: ["roth-ira"] });
  assert.equal(box(root).value, "Roth IRA");
  assert.ok(root.all().find((e) => e.getAttribute("id") === "gl-roth-ira").hasAttribute("open"));
  assert.equal(topBtn(root), null);
  const again = draw("family").root;
  assert.equal(box(again).value, "");
  assert.ok(topBtn(again));
  // Methods' own row still lands here
  assert.match(fs.readFileSync(new URL("../modules/system/methods/view.js", import.meta.url), "utf8"), /#\/ai\/glossary/);
});

test("the first-view check finds nothing on this page for the four households; no filled button, nothing written", () => {
  for (const who of HOMES) {
    const { root, saved } = draw(who);
    assert.deepEqual(structure(root, { key: "ai/glossary" }), [], who);
    assert.equal(count(root).filled, 0, `${who}: no filled button`);
    for (const id of ["mine-more", "topics"]) { const p = partOf(root, id); if (p) { p.open = true; p.dispatch("toggle"); p.open = false; p.dispatch("toggle"); } }
    assert.equal(saved.length, 0, `${who}: opening or shutting writes nothing`);
  }
});
