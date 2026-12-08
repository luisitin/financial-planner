// tests/vc-c3-copies-head.test.mjs -- p13-backups-sandbox, p13-backups-words, p13-audit-words (usability review 2026-11-26,
// batch vc, track c3): Backups' and the Change log's first heading is the answer in every state that has one (the newest
// copy's time, the last change's time, "No copies yet"...), the page's name only while there is no answer yet; in the
// sandbox neither page promises a copy or a change record that would never come (the pretend plan stays in this browser,
// core/store.js; the computer copies only its own plan file, server/server.mjs writePlan).
import { test } from "node:test";
import assert from "node:assert/strict";
const { FakeElement } = await import("../qa/fixtures/fake-dom.mjs");
const ui = await import("../core/ui/dom.js");
const backups = await import("../modules/system/backups/view.js");
const audit = await import("../modules/system/audit/view.js");

const wordsOf = (n) => (!(n instanceof FakeElement) ? String(n.data ?? n.textContent ?? "") : n.tagName === "STYLE" ? "" : n.childNodes.map(wordsOf).join(" "));
const flat = (s) => s.replace(/\s+/g, " ").trim();
const BASE = "http://localhost:11620";
const BK_LINE = "You are trying things out on a pretend plan. These are copies of your real plan. Putting one back changes the pretend plan only.";
const AU_LINE = "You are trying things out on a pretend plan. The changes below are your real plan's.";
const AU_EMPTY_LINE = "You are trying things out on a pretend plan. Nothing is recorded for your real plan yet.";
const BK_EMPTY_REAL = "No copies yet. Your computer makes the first one the next time your plan is saved after a change, so you can go back if something goes wrong.";
const BK_EMPTY_SANDBOX = "Your real plan has no copies yet. Changes you try on this pretend plan are never copied: it stays in this browser.";
const AU_EMPTY_REAL = "Nothing yet. Change something on any page, then come back; each change after your first save shows here.";
const AU_EMPTY_SANDBOX = "Changes you try on the pretend plan never show here.";
// the server's names, a minute apart (backups/compute.js whenOf), newest first
const nameOf = (i) => `plan-2026-12-05T15-${String(4 - i).padStart(2, "0")}-00.json`;
const whenOf = (i) => `2026-12-05T15:${String(4 - i).padStart(2, "0")}:00Z`;
// the pages keep AM or PM on the time's line with a no-break space
const short = (iso) => new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }).replace(/ ([AP]M)$/, "\u00a0$1");
// an invented plan (qa/ households only): each copy has one goal fewer, so every save changes something; a schemaVersion
// so the copies are read as plans (asPlan), not as damaged ones
const planWith = (n) => ({ schemaVersion: 1, version: 1, meta: { name: "Invented family" }, goals: Array.from({ length: n }, (_, i) => ({ id: `g${i}`, name: `Goal ${i + 1}`, target: 1000 * (i + 1) })) });

// mode: "ok" (answers), "fail" (500 for the list), "never" (the list never comes), "same" (every copy as the plan now),
// "damaged" (the newest copy is not valid: 422)
async function draw(view, id, { sandbox = true, base = BASE, copies = 3, server = !sandbox, mode = "ok", wait = true } = {}) {
  const names = Array.from({ length: copies }, (_, i) => nameOf(i));
  const asked = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (u) => {
    const url = String(u); asked.push(url.replace(base, ""));
    if (mode === "never") return new Promise(() => {});
    if (mode === "fail") return new Response("{}", { status: 500 });
    if (url.endsWith("/api/plan/backups")) return new Response(JSON.stringify({ backups: names }), { status: 200 });
    if (url.includes("/api/plan/backups/")) {
      const i = names.indexOf(decodeURIComponent(url.split("/").pop()));
      if (mode === "damaged" && i === 0) return new Response("not json", { status: 422 });
      return new Response(JSON.stringify(planWith(mode === "same" ? copies : copies - i - 1)), { status: 200 });
    }
    return new Response(JSON.stringify(planWith(copies)), { status: 200 });
  };
  const page = new FakeElement("main");
  const p = planWith(copies);
  let writes = 0;
  const ctx = { ui, plan: p, fmt: { money: (x) => `$${x}`, date: (x) => x }, route: { group: "system", id, rest: [], query: {} }, module: { group: "system", id },
    store: { get: () => p, update() { writes++; }, replace() { writes++; }, sandbox: () => sandbox, backend: () => (server ? "server" : "local") },
    api: { base: () => base, headers: () => ({}) }, modules: { get: () => null } };
  let cleanup;
  try {
    cleanup = view.render(page, ctx);
    if (wait) for (let i = 0; i < 30; i++) await new Promise((ok) => setTimeout(ok, 5));
  } finally { if (wait) globalThis.fetch = real; }
  const out = { page, asked, writes, words: flat(wordsOf(page)), h1: page.querySelector("h1")?.textContent, cards: page.all().filter((e) => e.tagName === "SECTION") };
  cleanup?.();
  if (!wait) globalThis.fetch = real;
  return out;
}
const cardTitled = (d, re) => d.cards.find((c) => re.test(c.querySelector("h2")?.textContent ?? ""));
const cardWords = (d, re) => { const c = cardTitled(d, re); assert.ok(c, `a card ${re}`); return flat(wordsOf(c)); };

test("Backups: the heading in each state", async () => {
  // 1. real plan, copies listed
  let d = await draw(backups, "backups", { sandbox: false });
  assert.equal(d.h1, `Newest copy: ${short(whenOf(0))}`);
  assert.match(d.h1, /^Newest copy: Dec 5, 2026, \d{1,2}:04\s?[AP]M$/);
  assert.ok(cardTitled(d, /^Copies \(3\)$/));
  // 2. sandbox, copies listed: the foot line stays word for word
  d = await draw(backups, "backups");
  assert.equal(d.h1, `Your real plan's newest copy: ${short(whenOf(0))}`);
  assert.equal(cardTitled(d, /^Copies \(3\)$/).lastElementChild.textContent, BK_LINE);
  assert.doesNotMatch(flat(wordsOf(d.cards[0])), /pretend plan|sandbox/i, "the intro names no pretend plan");
  // 3. real plan, no copies: the card keeps its words
  d = await draw(backups, "backups", { sandbox: false, copies: 0 });
  assert.equal(d.h1, "No copies yet");
  assert.equal(cardWords(d, /^Copies$/), `Copies ${BK_EMPTY_REAL}`);
  // 4. sandbox, no copies: no promise, no links
  d = await draw(backups, "backups", { copies: 0 });
  assert.equal(d.h1, "A pretend plan makes no copies");
  assert.equal(cardWords(d, /^Copies$/), `Copies ${BK_EMPTY_SANDBOX}`);
  assert.equal(d.page.all().find((e) => e.dataset?.links !== undefined) ?? null, null, "no way on beside an empty list");
  // 5. not connected (in and out of the sandbox), asking, failed: the page's name
  for (const o of [{ sandbox: false, server: false }, { sandbox: false, server: true, base: "" }, { base: "" }]) {
    d = await draw(backups, "backups", { ...o });
    assert.equal(d.h1, "Earlier copies of your plan", JSON.stringify(o));
    assert.ok(cardTitled(d, /^Not connected to your computer$/));
  }
  d = await draw(backups, "backups", { mode: "never", wait: false });
  assert.equal(d.h1, "Earlier copies of your plan", "asking");
  assert.match(cardWords(d, /^Copies$/), /Asking your computer for the list/);
  d = await draw(backups, "backups", { sandbox: false, mode: "fail" });
  assert.equal(d.h1, "Earlier copies of your plan", "failed");
  assert.match(d.words, /did not send the list of copies/);
});

test("Change log: the heading in each state", async () => {
  // 6. saves with changes
  let d = await draw(audit, "audit", { sandbox: false });
  assert.equal(d.h1, `Last change: ${short(whenOf(0))}`);
  d = await draw(audit, "audit");
  assert.equal(d.h1, `Your real plan's last change: ${short(whenOf(0))}`);
  assert.equal(cardTitled(d, /^Your last 3 saves$/).children[1].textContent, AU_LINE);
  assert.doesNotMatch(flat(wordsOf(d.cards[0])), /pretend plan|sandbox/i, "the intro names no pretend plan");
  // the damaged copy first: no time to give, so the page's name stays
  d = await draw(audit, "audit", { sandbox: false, mode: "damaged" });
  assert.match(d.words, /can't show/);
  assert.equal(d.h1, "What changed in your plan");
  // 7. saves, none changed anything visible
  d = await draw(audit, "audit", { sandbox: false, mode: "same" });
  assert.equal(d.h1, "Nothing you can see changed");
  assert.match(d.words, /Your plan was saved, but nothing in it changed in these saves\./);
  // 8. real plan, no copies: the card keeps its words
  d = await draw(audit, "audit", { sandbox: false, copies: 0 });
  assert.equal(d.h1, "Nothing has changed yet");
  assert.equal(cardWords(d, /^Changes$/), `Changes ${AU_EMPTY_REAL}`);
  // 9. sandbox, no copies: the quiet line first, then the true sentence
  d = await draw(audit, "audit", { copies: 0 });
  assert.equal(d.h1, "A pretend plan keeps no record");
  const kids = cardTitled(d, /^Changes$/).children;
  assert.equal(kids[1].textContent, AU_EMPTY_LINE);
  assert.equal(kids[2].textContent, AU_EMPTY_SANDBOX);
  assert.equal(kids.length, 3);
  // 10. not connected, asking, failed: the page's name, and the lede stays whole
  for (const o of [{ sandbox: false, server: false }, { base: "" }]) {
    d = await draw(audit, "audit", o);
    assert.equal(d.h1, "What changed in your plan", JSON.stringify(o));
    assert.ok(cardTitled(d, /^Not connected to your computer$/));
  }
  d = await draw(audit, "audit", { mode: "never", wait: false });
  assert.equal(d.h1, "What changed in your plan", "asking");
  d = await draw(audit, "audit", { sandbox: false, mode: "fail" });
  assert.equal(d.h1, "What changed in your plan", "failed");
  assert.match(d.words, /Each time your plan is saved, your computer keeps a copy of how it was just before\. Putting the copies in order shows what every save changed, newest first\./);
});

test("in the sandbox neither page promises a copy or a record that would never come", async () => {
  for (const [view, id] of [[backups, "backups"], [audit, "audit"]]) {
    for (const copies of [0, 3]) {
      const d = await draw(view, id, { copies });
      assert.doesNotMatch(d.words, /the next time your plan is saved|Change something on any page/, `${id} with ${copies}`);
    }
  }
});

test("the same three copies: Backups' newest copy and the Change log's last change read the same time", async () => {
  for (const sandbox of [false, true]) {
    const b = await draw(backups, "backups", { sandbox });
    const a = await draw(audit, "audit", { sandbox });
    const tb = b.h1.split(": ").slice(1).join(": "), ta = a.h1.split(": ").slice(1).join(": ");
    assert.ok(tb.length > 0);
    assert.match(tb, /\d[\u00a0\u202f][AP]M$/, "AM or PM stays on the time's line");
    assert.equal(tb, ta, `sandbox ${sandbox}`);
  }
});

test("nothing is written, and nothing is asked beyond what the pages asked before", async () => {
  for (const sandbox of [false, true]) {
    for (const copies of [0, 3]) {
      const b = await draw(backups, "backups", { sandbox, copies });
      assert.equal(b.writes, 0);
      assert.deepEqual(b.asked, ["/api/plan/backups"]);
      const a = await draw(audit, "audit", { sandbox, copies });
      assert.equal(a.writes, 0);
      const names = Array.from({ length: copies }, (_, i) => `/api/plan/backups/${nameOf(i)}`);
      assert.deepEqual(a.asked.slice().sort(), (copies ? ["/api/plan/backups", "/api/plan", ...names] : ["/api/plan/backups"]).sort());
    }
  }
});
