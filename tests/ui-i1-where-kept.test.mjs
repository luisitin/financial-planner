// tests/ui-i1-where-kept.test.mjs -- p13-where-kept (usability review 2026-11-26): Help, Backups and Settings say one thing
// about where the plan is kept, from one sentence in modules/system/help/where.js, as it is for this device: "This device
// keeps your plan." with no computer keeping it, "Your own computer keeps your plan; this device keeps a copy." while one does.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { WHERE_HERE, WHERE_PC, whereKept, whereAnswer } from "../modules/system/help/where.js";

const src = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const lib = await import("../qa/first-view-lib.mjs");
const { FakeElement } = await import("../qa/fixtures/fake-dom.mjs");
const wordsOf = (n) => (!(n instanceof FakeElement) ? String(n.data ?? n.textContent ?? "") : n.tagName === "STYLE" ? "" : n.childNodes.map(wordsOf).join(" "));
const flat = (s) => s.replace(/\s+/g, " ");
// words that said something else on one of the three pages before (the review's evidence)
const OLD = [/kept on your own computer/, /On this device, in this browser\./, /In one file on the computer that runs the app/, /saved in this browser only/, /Keep a copy anywhere/];

test("one sentence in one place: two cases, short, plain, and pure", () => {
  assert.equal(whereKept(false), WHERE_HERE);
  assert.equal(whereKept(true), WHERE_PC);
  assert.equal(WHERE_HERE, "This device keeps your plan.");
  assert.equal(WHERE_PC, "Your own computer keeps your plan; this device keeps a copy.");
  // five words: Settings' empty first view is at its allowed count (tests/first-view.known.json)
  assert.equal(WHERE_HERE.split(/\s+/).length, 5);
  // never "phone" (the page cannot tell a phone from a laptop) and never "a second copy" on a device the computer does not
  // keep the plan for (a computer running the app on its own keeps a different plan)
  for (const s of [WHERE_HERE, WHERE_PC, whereAnswer(false), whereAnswer(true)]) assert.doesNotMatch(s, /phone\b(?! does not)|second copy|\bPC\b/);
  assert.ok(whereAnswer(false).startsWith(WHERE_HERE) && whereAnswer(true).startsWith(WHERE_PC), "the answer starts with the sentence");
  assert.match(whereAnswer(false), /in this browser only/);
  assert.doesNotMatch(src("modules/system/help/where.js"), /\b(document|window|fetch|localStorage|setTimeout)\b\s*[.(]/, "pure");
});

test("the three pages import the sentence from help/where.js and none keeps an older one", () => {
  for (const [rel, imp] of [["modules/system/help/view.js", /import \{ whereKept, whereAnswer \} from "\.\/where\.js";/],
    ["modules/system/backups/view.js", /import \{ whereKept \} from "\.\.\/help\/where\.js";/],
    ["modules/system/settings/view.js", /import \{ whereKept \} from "\.\.\/help\/where\.js";/]]) {
    const s = src(rel);
    assert.match(s, imp, rel);
    for (const re of OLD) assert.doesNotMatch(s, re, `${rel}: ${re}`);
  }
  // Settings says the computer's sentence only while the computer keeps the plan, in Your data and in PC connection
  const settings = src("modules/system/settings/view.js");
  assert.match(settings, /\$\{whereKept\(store\.backend\(\) === "server"\)\} Restoring replaces this plan with the file\./);
  assert.match(settings, /ui\.muted\(whereKept\(onPc\)\)/);
  // the PC connection fold no longer says the plan is on the PC before anything is connected
  assert.match(settings, /"Once connected, your plan is saved on your PC, which also does the heavy math\./);
});

test("Help: the first card and the question say this device with no computer, the computer's sentence with one; in both views", async () => {
  const app = await lib.loadApp();
  const { reach, view } = app.viewMod;
  for (const build of [false, true]) {
    view.set(build, { quiet: true });
    for (const pc of [false, true]) {
      reach.set({ pc });
      const d = await lib.draw("system/help", "family");
      assert.equal(d.error, null, d.error);
      // (uk/k5, p13-help-redesign: Help's first card is now "Help", one sentence, then the sentence on its own line; each
      // question a row that opens in place, its answer hidden until tapped)
      const hero = d.root.all().find((e) => e.tagName === "SECTION" && wordsOf(e).includes("Pick a question below"));
      assert.ok(flat(wordsOf(hero)).includes(whereKept(pc)), `build ${build}, pc ${pc}`);
      const q = d.root.all().find((e) => e.tagName === "LI" && /Where is my plan kept\?/.test(wordsOf(e)));
      assert.ok(q, "the question is there");
      assert.equal(q.all().find((e) => e.tagName === "BUTTON").getAttribute("aria-expanded"), "false", "shut");
      assert.ok(flat(wordsOf(q)).includes(whereAnswer(pc)), `the answer, pc ${pc}`);
      for (const re of OLD) assert.doesNotMatch(flat(wordsOf(d.root)), re);
      assert.equal(d.calls.update, 0, "drawing writes nothing");
    }
  }
  reach.set({ pc: false }); view.set(false, { quiet: true });
});

test("Backups: the intro starts with the sentence, then what the copies are; no computer: when they are made", async () => {
  const ui = await import("../core/ui/dom.js");
  const { render } = await import("../modules/system/backups/view.js");
  const lede = (backend, sandbox = false, base = "") => {
    const page = new FakeElement("main");
    const p = { meta: {} };
    render(page, { ui, plan: p, route: { group: "system", id: "backups", rest: [], query: {} }, module: { group: "system", id: "backups" },
      store: { get: () => p, update() { throw new Error("no write"); }, sandbox: () => sandbox, backend: () => backend },
      api: { base: () => base, headers: () => ({}) } });
    return { lede: page.all().find((e) => e.tagName === "P" && e.classList.contains("lede")).textContent, all: flat(wordsOf(page)) };
  };
  const off = lede("local");
  assert.equal(off.lede, `${WHERE_HERE} Earlier copies are kept only by your own computer, while this device is connected to it.`);
  assert.match(off.all, /This device is not connected to your computer right now, so there are no copies to show\. Tap Open Settings and look under PC connection\./);
  assert.doesNotMatch(off.all, /only saved here/, "said once, in the intro");
  const on = lede("server");
  assert.equal(on.lede, `${WHERE_PC} Every time your plan changes, your computer first keeps a copy of how it was.`);
  // the sandbox: the plan on screen is the pretend one, kept in this browser, as Help and Settings say there too
  assert.ok(lede("local", true, "http://localhost:9761").lede.startsWith(WHERE_HERE));
  assert.ok(lede("local", true, "").lede.startsWith(WHERE_HERE));
});

test("Settings: Your data says the sentence beside Download a copy; the folded PC connection ends with it; nothing renamed", async () => {
  for (const who of ["empty", "family"]) {
    const d = await lib.draw("system/settings", who);
    assert.equal(d.error, null, d.error);
    const data = d.root.all().find((e) => e.tagName === "SECTION" && e.querySelector("h2")?.textContent === "Your data");
    const words = flat(wordsOf(data));
    assert.match(words, new RegExp(`${WHERE_HERE.replace(/\./g, "\\.")} Restoring replaces this plan with the file\\.`), who);
    // (the first-view stand-in runs in the sandbox, so the erase button names the pretend plan)
    for (const b of ["Download a copy", "Restore from a copy", "Start over", "Erase the pretend plan"]) assert.ok(words.includes(b), `${who}: ${b}`);
    const pc = d.root.all().find((e) => e.tagName === "DETAILS" && /PC connection/.test(e.querySelector("summary") ? wordsOf(e.querySelector("summary")) : ""));
    assert.ok(pc, "PC connection fold");
    assert.match(flat(wordsOf(pc)), new RegExp(`${WHERE_HERE.replace(/\./g, "\\.")}\\s*$`), "its last line");
    assert.equal(d.calls.update, 0, "drawing writes nothing");
  }
});
