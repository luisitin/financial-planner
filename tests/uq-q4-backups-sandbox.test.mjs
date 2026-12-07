// tests/uq-q4-backups-sandbox.test.mjs -- p13-sandbox-words and p13-backups-empty-next (usability review 2026-11-26):
// Backups and the Change log say the sandbox in one quiet grey line where it matters (at the foot of the copies, under the
// heading of the saves), never above every state; each empty list says what comes next in plain words; Backups' list ends
// with a "More on this" card that leads on to the Change log and Settings' Download a copy.
import { test } from "node:test";
import assert from "node:assert/strict";
const { FakeElement } = await import("../qa/fixtures/fake-dom.mjs");
const ui = await import("../core/ui/dom.js");
const backups = await import("../modules/system/backups/view.js");
const audit = await import("../modules/system/audit/view.js");

const wordsOf = (n) => (!(n instanceof FakeElement) ? String(n.data ?? n.textContent ?? "") : n.tagName === "STYLE" ? "" : n.childNodes.map(wordsOf).join(" "));
const flat = (s) => s.replace(/\s+/g, " ");
const PRETEND = /pretend plan|sandbox/i;
const BK_LINE = "You are trying things out on a pretend plan. These are copies of your real plan. Putting one back changes the pretend plan only.";
const AU_LINE = "You are trying things out on a pretend plan. The changes below are your real plan's.";
const BASE = "http://localhost:10131";
// the server's names: plan-<date>T<hh>-<mm>-<ss>.json, a minute apart (modules/system/backups/compute.js whenOf)
const nameOf = (i) => `plan-2026-12-05T15-${String(4 - i).padStart(2, "0")}-00.json`;
// an invented plan (qa/ households only): each copy adds one goal, so every save changes something
const planWith = (n) => ({ version: 1, meta: { name: "Invented family" }, goals: Array.from({ length: n }, (_, i) => ({ id: `g${i}`, name: `Goal ${i + 1}`, target: 1000 * (i + 1) })) });

async function draw(view, id, { sandbox = true, base = BASE, copies = 3 } = {}) {
  const names = Array.from({ length: copies }, (_, i) => nameOf(i));
  const asked = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (u) => {
    const url = String(u); asked.push(url);
    const body = url.endsWith("/api/plan/backups") ? { backups: names }
      : url.includes("/api/plan/backups/") ? planWith(copies - names.indexOf(decodeURIComponent(url.split("/").pop())) - 1)
      : planWith(copies);
    return new Response(JSON.stringify(body), { status: 200 });
  };
  const page = new FakeElement("main");
  const p = planWith(copies);
  const ctx = { ui, plan: p, fmt: { money: (x) => `$${x}`, date: (x) => x }, route: { group: "system", id, rest: [], query: {} }, module: { group: "system", id },
    store: { get: () => p, update() { throw new Error("no write"); }, sandbox: () => sandbox, backend: () => (sandbox ? "local" : "server") },
    api: { base: () => base, headers: () => ({}) }, modules: { get: () => null } };
  let cleanup;
  try {
    cleanup = view.render(page, ctx);
    for (let i = 0; i < 30; i++) await new Promise((ok) => setTimeout(ok, 5));
  } finally { globalThis.fetch = real; }
  cleanup?.();
  return { page, asked, words: flat(wordsOf(page)), cards: page.all().filter((e) => e.tagName === "SECTION") };
}
const cardTitled = (d, re) => d.cards.find((c) => re.test(c.querySelector("h2")?.textContent ?? ""));

test("(a) sandbox with no computer address: the Not connected card only, no sandbox line, nothing asked", async () => {
  for (const [view, id] of [[backups, "backups"], [audit, "audit"]]) {
    const d = await draw(view, id, { base: "" });
    assert.ok(cardTitled(d, /^Not connected to your computer$/), id);
    assert.doesNotMatch(d.words, PRETEND, id);
    assert.equal(d.page.all().filter((e) => e.classList.contains("notice")).length, 0, id);
    assert.equal(d.asked.length, 0, id);
    if (id === "backups") assert.equal(d.page.all().find((e) => e.dataset?.links !== undefined) ?? null, null, "(f) no More on this without a list");
  }
});

test("(b) Backups in the sandbox with three copies: the quiet line is the last child of the Copies card", async () => {
  const d = await draw(backups, "backups");
  const card = cardTitled(d, /^Copies \(3\)$/);
  assert.ok(card, "the list is drawn");
  const last = card.lastElementChild;
  assert.ok(last.classList.contains("notice") && last.classList.contains("info") && !last.classList.contains("warn"));
  assert.equal(last.textContent, BK_LINE);
  // said once, and not in the intro any more
  assert.equal(d.page.all().filter((e) => e.classList.contains("notice")).length, 1);
  assert.doesNotMatch(flat(wordsOf(d.cards[0])), PRETEND);
});

test("(c) not in the sandbox: no such line on either page", async () => {
  for (const [view, id] of [[backups, "backups"], [audit, "audit"]]) {
    const d = await draw(view, id, { sandbox: false });
    assert.doesNotMatch(d.words, PRETEND, id);
    assert.equal(d.page.all().filter((e) => e.classList.contains("notice")).length, 0, id);
  }
});

test("(d) Change log in the sandbox with a list: the line comes right after the saves card's heading", async () => {
  const d = await draw(audit, "audit");
  const card = cardTitled(d, /^Your last 3 saves$/);
  assert.ok(card, "the saves are drawn");
  const kids = card.children;
  assert.equal(kids[0].tagName, "H2");
  assert.ok(kids[1].classList.contains("notice") && kids[1].classList.contains("info"));
  assert.equal(kids[1].textContent, AU_LINE);
  assert.doesNotMatch(flat(wordsOf(d.cards[0])), PRETEND, "not in the intro");
  assert.ok(cardTitled(d, /^Undo a change$/) && d.words.includes("Open Backups (Earlier copies of your plan)"));
});

test("(e) the empty lists say what comes next; the Change log's empty card names the real plan in the sandbox", async () => {
  const b = await draw(backups, "backups", { sandbox: false, copies: 0 });
  assert.ok(flat(wordsOf(cardTitled(b, /^Copies$/))).includes("No copies yet. Your computer makes the first one the next time your plan is saved after a change, so you can go back if something goes wrong."));
  assert.equal(b.page.all().find((e) => e.dataset?.links !== undefined) ?? null, null, "no way on beside an empty list");
  const a = await draw(audit, "audit", { sandbox: false, copies: 0 });
  const empty = flat(wordsOf(cardTitled(a, /^Changes$/)));
  assert.ok(empty.includes("Nothing yet. Change something on any page, then come back; each change after your first save shows here."));
  assert.doesNotMatch(empty, /saved twice|Nothing recorded yet/);
  const s = await draw(audit, "audit", { copies: 0 });
  const kids = cardTitled(s, /^Changes$/).children;
  assert.ok(kids[1].classList.contains("info"));
  assert.equal(kids[1].textContent, "You are trying things out on a pretend plan. Nothing is recorded for your real plan yet.");
});

test("(f) Backups' list ends with More on this: two questions, to the Change log and to Settings", async () => {
  for (const sandbox of [false, true]) {
    const d = await draw(backups, "backups", { sandbox });
    const more = d.page.all().find((e) => e.dataset?.links !== undefined) ?? null;
    assert.ok(more, `sandbox ${sandbox}`);
    assert.equal(d.page.children[0].lastElementChild, more, "at the foot of the page");
    const rows = more.all().filter((e) => e.tagName === "A");
    assert.deepEqual(rows.map((a) => a.getAttribute("href")), ["#/system/audit", "#/system/settings"]);
    assert.deepEqual(rows.map((a) => a.querySelector(".t").textContent), ["What did each save change?", "How do I keep a copy for good?"]);
    assert.deepEqual(rows.map((a) => a.querySelector(".d").textContent), ["Every save, with its day and time", "Download a copy under Your data"]);
    assert.ok(rows.every((a) => !a.classList.contains("btn")), "rows, no filled button");
  }
});
