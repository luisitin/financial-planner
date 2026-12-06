// tests/uk-k5-help-settings.test.mjs -- usability batch uk, track k5 (p13-help-redesign, p13-help-done-false,
// p13-settings-pages-list; review 2026-11-26). Help opens on one sentence, the search over every page and the questions
// people ask (one tap opens an answer where it is); every page by topic sits one quiet tap away in a part of core/ui/more.js;
// the first steps come after and count truthfully (no debts: neither ticked nor counted, "No debts to fill in."); Settings'
// Pages lists, per topic, the pages this phone can show, on or switched off, so its "N of M on" is Help's number.
import { test } from "node:test";
import assert from "node:assert/strict";
import { directory } from "../modules/system/help/compute.js";
import { topicPages } from "../modules/system/settings/compute.js";

const lib = await import("../qa/first-view-lib.mjs");
const { FakeElement } = await import("../qa/fixtures/fake-dom.mjs");
const wordsOf = (n) => (!(n instanceof FakeElement) ? String(n.data ?? n.textContent ?? "") : n.tagName === "STYLE" ? "" : n.childNodes.map(wordsOf).join(" "));
const flat = (s) => s.replace(/\s+/g, " ").trim();
const seen = (root) => { const go = (n) => (!(n instanceof FakeElement) ? String(n.data ?? "") : lib.unseen(n) || n.tagName === "STYLE" ? "" : n.tagName === "DETAILS" && !n.hasAttribute("open") ? go(n.children.find((k) => k.tagName === "SUMMARY") ?? { data: "" }) : n.childNodes.map(go).join(" ")); return flat(go(root)); };
const tops = (root) => root.children.find((e) => e.classList.contains("hp-root")).children.filter((e) => e.tagName !== "STYLE");

test("Help's first view: one sentence and the search, then the questions; the topics shut in one part; the first steps last", async () => {
  for (const who of ["family", "empty"]) {
    const d = await lib.draw("system/help", who);
    assert.equal(d.error, null, d.error);
    const blocks = tops(d.root);
    const hero = blocks[0];
    assert.match(flat(wordsOf(hero)), /^Help Pick a question below, or type what you want to do\. This device keeps your plan\. Find a page/);
    assert.ok(hero.all().some((e) => e.tagName === "INPUT" && e.getAttribute("type") === "search"), "the search box is in the first card");
    assert.match(flat(wordsOf(blocks[1])), /^Questions people ask Where is my plan kept\?/);
    // each question opens in place: shut first, open after one tap, shut again after another
    const q = blocks[1].all().find((e) => e.tagName === "BUTTON" && /When are my changes saved\?/.test(wordsOf(e)));
    const a = d.root.all().find((e) => e.getAttribute?.("id") === q.getAttribute("aria-controls"));
    assert.equal(a.getAttribute("hidden"), "until-found", "find-in-page still reaches a shut answer");
    q.click(); assert.equal(q.getAttribute("aria-expanded"), "true"); assert.equal(a.hasAttribute("hidden"), false);
    q.click(); assert.equal(a.getAttribute("hidden"), "until-found");
    const topics = blocks[2];
    assert.equal(topics.tagName, "DETAILS"); assert.equal(topics.dataset.part, "topics"); assert.equal(topics.hasAttribute("open"), false, "shut");
    assert.match(flat(wordsOf(topics.children.find((e) => e.tagName === "SUMMARY"))), /^Every page, by topic \d+ topics ›$/);
    assert.equal(blocks.length, 4, "nothing after the first steps");
    assert.doesNotMatch(seen(d.root), /How this app works|Every page\b(?!, by topic)|coming soon|PC\b|helper/, `${who}: none of the old first view, no build or computer words`);
    assert.equal(d.calls.update, 0);
  }
});

test("The first steps count truthfully: no debts is neither ticked nor counted and says so; all done is one line", async () => {
  const e = await lib.draw("system/help", "empty");
  const steps = tops(e.root)[3];
  assert.match(flat(wordsOf(steps)), /^First steps: 0 of 6 done /);
  const row = steps.all().find((x) => x.tagName === "LI" && /Each debt's rate and payment/.test(wordsOf(x)));
  assert.equal(flat(wordsOf(row)), "– Each debt's rate and payment No debts to fill in.");
  assert.ok(row.classList.contains("hp-none") && !row.classList.contains("hp-done"));
  assert.doesNotMatch(flat(wordsOf(steps)), /Done\./, "nothing is ticked on an empty plan");
  const f = await lib.draw("system/help", "family");
  assert.equal(flat(wordsOf(tops(f.root)[3])), "Your plan has the basics: every first step is done.");
});

test("Search still finds every page Help lists: each page on this phone by its own title", async () => {
  const app = await lib.loadApp();
  const shown = [...app.modules.values()].filter((m) => app.viewMod.shown(m, (y) => y.status !== "planned"));
  const mans = shown.map((m) => ({ group: m.group, id: m.id, title: m.title, purpose: m.purpose, status: m.status, placeholder: m.placeholder, order: m.order, aliases: m.aliases, enabled: m.enabledByDefault !== false }));
  for (const m of mans.filter((x) => x.enabled)) assert.ok(directory(mans, app.GROUPS, m.title).results.some((r) => r.key === `${m.group}/${m.id}`), m.title);
});

test("Settings' Pages: per topic the pages this phone can show, on or off; the number on is the number Help gives", async () => {
  const app = await lib.loadApp();
  const { view, reach } = app.viewMod;
  view.set(false, { quiet: true });
  for (const pc of [false, true]) {
    reach.set({ pc });
    const s = await lib.draw("system/settings", "family");
    assert.equal(s.error, null, s.error);
    const pagesCard = s.root.all().find((e) => e.tagName === "SECTION" && /^Pages/.test(flat(wordsOf(e))));
    const settingsSays = Object.fromEntries(pagesCard.all().filter((e) => e.tagName === "DETAILS").map((x) => {
      const sum = x.children.find((k) => k.tagName === "SUMMARY");
      return [flat(wordsOf(sum.children[0])), flat(wordsOf(sum.children[1]))];
    }));
    const h = await lib.draw("system/help", "family");
    const topics = h.root.all().find((e) => e.dataset?.part === "topics");
    topics.open = true; topics.dispatch("toggle");
    const helpSays = Object.fromEntries(topics.all().filter((e) => e.tagName === "BUTTON" && e.classList.contains("hp-open"))
      .map((b) => [flat(wordsOf(b.children[0])), flat(wordsOf(b.children[1]))]));
    for (const [topic, said] of Object.entries(settingsSays)) {
      const [, on, of] = said.match(/^(\d+) of (\d+) on$/);
      assert.equal(on, of, `${topic}: every page on`);
      assert.equal(helpSays[topic], `${on} page${on === "1" ? "" : "s"}`, `pc ${pc}: ${topic}: Settings "${said}", Help "${helpSays[topic]}"`);
    }
    assert.deepEqual(Object.keys(settingsSays).sort(), Object.keys(helpSays).sort(), "the same topics");
    if (!pc) {
      const sys = Object.entries(settingsSays).find(([k]) => /System$/.test(k))[1];
      assert.ok(!pagesCard.all().some((e) => /Backups|Change log/.test(e.tagName === "LABEL" ? wordsOf(e) : "")), "no page that needs the computer is listed without one");
      assert.match(sys, /^\d+ of \d+ on$/);
    }
    assert.doesNotMatch(flat(wordsOf(pagesCard)), /needs the|\bPC\b|helper/, "no computer or helper wording is added");
  }
  reach.set({ pc: false });
  // a page switched off on this phone stays listed (so it can be switched back on) and is not counted as on
  const mods = [{ group: "x", id: "a" }, { group: "x", id: "b" }];
  assert.deepEqual(topicPages(mods, "x", { enabled: (m) => m.id !== "b" }), { pages: mods, on: 1, total: 2 });
});
