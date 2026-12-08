// tests/va-a8-answer-first.test.mjs -- usability batch va, track a8 (2026-11-26 review: p11-reconcile-form-first,
// p11-duplicates-empty, p11-notes-copy): Check a statement opens on where the account stands, with the days filled in and the
// answer above the form; Duplicates never gives a verdict on nothing, and has one filled button; Voice notes' first card is
// one line, its examples beside the box. Invented households only (qa/fixtures).
import { test } from "node:test";
import assert from "node:assert/strict";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmtM from "../core/format.js";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { suggestPeriod, nextStart, compute } from "../modules/transactions/reconcile/compute.js";

const TODAY = "2026-11-13";
const family = () => migrate(familyPlan(TODAY));
const tx = (id, accountId, date, amount, payee = "Corner Market") => ({ id, key: id, date, amount, payee, rawPayee: payee.toUpperCase(), accountId, category: "" });
const withLines = (lines) => { const p = family(); p.transactions = lines; return p; };
const october = () => withLines([tx("t1", "a-chk", "2026-09-12", -30), tx("t2", "a-chk", "2026-10-03", 200), tx("t3", "a-chk", "2026-10-27", -50)]);
const savedTo930 = () => { const p = october(); p.reconciliations = [{ id: "rc1", accountId: "a-chk", from: "2026-09-01", to: "2026-09-30", startBalance: 2133.77, endBalance: 2103.77, lines: 1, at: "2026-10-02" }]; return p; };
const classes = (e) => String(e.getAttribute?.("class") ?? "").split(/\s+/);
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && classes(e).includes("btn"))) && !e.disabled
  && !["secondary", "danger", "link", "chip", "ghost"].some((c) => classes(e).includes(c)));

// ---------------------------------------------------------------- (a) suggestPeriod
test("suggestPeriod: the last month that ended with a line on file; nothing while that month runs; after a saved check, the rest of its month", () => {
  assert.deepEqual(suggestPeriod(october(), "a-chk", TODAY), { from: "2026-10-01", to: "2026-10-31", month: "2026-10" });
  assert.equal(suggestPeriod(withLines([tx("n1", "a-chk", "2026-11-02", -12)]), "a-chk", TODAY), null, "lines only in a month not yet over");
  assert.deepEqual(suggestPeriod(savedTo930(), "a-chk", TODAY), { from: "2026-10-01", to: "2026-10-31", month: "2026-10" });
  assert.equal(nextStart(savedTo930(), "a-chk").from, "2026-10-01", "the same first day as nextStart");
  // a saved check whose next month has not ended: nothing (the form keeps nextStart's first day alone)
  const late = october(); late.reconciliations = [{ id: "rc2", accountId: "a-chk", from: "2026-10-01", to: "2026-10-31", startBalance: 1, endBalance: 2, lines: 2 }];
  assert.equal(suggestPeriod(late, "a-chk", TODAY), null);
  // a card's cycle: the day after its last check to that month's end
  const card = october(); card.reconciliations = [{ id: "rc3", accountId: "a-chk", from: "2026-08-16", to: "2026-09-15", startBalance: 1, endBalance: 2, lines: 0 }];
  assert.deepEqual(suggestPeriod(card, "a-chk", TODAY), { from: "2026-09-16", to: "2026-09-30", month: "2026-09" });
  assert.equal(suggestPeriod(october(), "a-visa", TODAY), null, "an account with no lines");
  assert.equal(suggestPeriod(october(), "a-chk", "not a day"), null);
  assert.deepEqual(suggestPeriod(october(), "a-chk", "2026-11-01"), { from: "2026-10-01", to: "2026-10-31", month: "2026-10" }, "a month ended the day before");
  assert.deepEqual(suggestPeriod(october(), "a-chk", "2026-10-31"), { from: "2026-09-01", to: "2026-09-30", month: "2026-09" }, "October not over on its last day");
  // pure: the plan is unchanged and compute() is not touched
  const p = october(), before = JSON.stringify(p), c = JSON.stringify(compute(p));
  suggestPeriod(p, "a-chk", TODAY);
  assert.equal(JSON.stringify(p), before);
  assert.equal(JSON.stringify(compute(p)), c);
});

// ---------------------------------------------------------------- (b) Check a statement
// a fresh copy of the view each time: its module keeps the form's last values while the app is open
let drawn = 0;
async function drawReconcile(plan) {
  const { render } = await import(`../modules/transactions/reconcile/view.js?va-a8-${++drawn}`);
  const root = new FakeElement("div");
  const writes = [];
  render(root, { ui, fmt: { ...fmtM, today: () => TODAY }, plan, route: { rest: [], query: {} }, view: {}, go: () => {}, store: { get: () => plan, update: (f) => writes.push(f) } });
  const form = () => root.all().find((e) => e.tagName === "FORM");
  const box = (name) => form().all().find((e) => e.getAttribute?.("name") === name);
  const check = (v) => { for (const [k, x] of Object.entries(v)) box(k).value = x; form().dispatch("submit"); };
  return { root, form, box, check, writes, text: () => textOf(root), h1: () => textOf(root.all().find((e) => e.tagName === "H1")) };
}

test("Check a statement with nothing on file: an answer heading and the one Import button", async () => {
  const s = await drawReconcile(family());
  assert.equal(s.h1(), "Nothing to check yet");
  assert.ok(s.text().includes("Once your bank's transactions are in the app, this page checks them against a statement and shows what could explain any difference."));
  assert.deepEqual(filled(s.root).map((e) => textOf(e)), ["Import a bank file"]);
});

test("Check a statement with lines: the heading names the account; the days are filled in for October, the balances are not; Check puts the answer above the form", async () => {
  const s = await drawReconcile(october());
  assert.equal(s.h1(), "Chase checking has not been checked against a statement yet.");
  assert.ok(!s.text().includes("Your statement"), "no card title");
  assert.ok(s.text().includes("Type four things from your Chase checking statement"));
  assert.equal(s.box("from").value, "2026-10-01");
  assert.equal(s.box("to").value, "2026-10-31");
  assert.equal(s.box("startBalance").value, "");
  assert.equal(s.box("endBalance").value, "");
  assert.equal(s.text().split("Filled in for October; change them to your statement's own dates.").length, 2, "said once");
  assert.equal(s.writes.length, 0, "drawing writes nothing");
  s.check({ startBalance: "100", endBalance: "250" });
  const order = s.root.all().find((e) => classes(e).includes("rc-root")).children.filter((e) => e.tagName === "SECTION" || e.tagName === "DIV" || e.tagName === "DETAILS");
  const result = order.findIndex((e) => classes(e).includes("rc-result")), form = order.findIndex((e) => e.all().some((x) => x.tagName === "FORM"));
  assert.ok(result >= 0 && form > result, "the answer first, the form under it");
  assert.equal(textOf(order[result].all().find((e) => e.tagName === "H2")), "It matches: your transactions agree with the statement");
  assert.ok(!s.text().includes("Filled in for October"), "once checked, the days are the person's own");
  assert.equal(s.writes.length, 0, "Check writes nothing");
});

test("Check a statement after a saved check: the heading says where it ended; first day, starting balance and last day filled in", async () => {
  const s = await drawReconcile(savedTo930());
  assert.equal(s.h1(), "Chase checking was last checked up to 9/30/2026, ending at $2,103.77.".replace("9/30/2026", fmtM.date("2026-09-30")));
  assert.ok(!s.text().includes("Last statement checked"), "the heading says it");
  assert.ok(s.text().includes("The first day and starting balance below are filled in from it; make sure they match your new statement."));
  assert.equal(s.box("from").value, "2026-10-01");
  assert.equal(s.box("to").value, "2026-10-31");
  assert.equal(Number(String(s.box("startBalance").value).replace(/,/g, "")), 2103.77);
  assert.equal(s.box("endBalance").value, "", "never a guessed balance");
});

// ---------------------------------------------------------------- (c) Duplicates
async function drawDuplicates(plan, tag) {
  const { render } = await import(`../modules/transactions/duplicates/view.js?va-a8-${tag}`);
  const root = new FakeElement("main");
  render(root, { ui, fmt: { ...fmtM, today: () => TODAY }, plan, route: { rest: [] }, store: { get: () => plan, update: () => {} } });
  return { root, text: () => textOf(root), h1: () => textOf(root.all().find((e) => e.tagName === "H1")) };
}
const pairsOf = (n) => withLines([tx("k0", "a-chk", "2026-10-01", 500, "Payroll Deposit"),
  ...Array.from({ length: n }, (_, i) => [tx(`k${i + 1}`, "a-chk", `2026-10-1${i}`, -(20 + i), "Corner Market"), tx(`c${i + 1}`, "a-chk", `2026-10-1${i}`, -(20 + i), "Corner Market")]).flat()]);

test("Duplicates in the four households: one filled button each; never 'No duplicates' with nothing on file", async () => {
  const plans = [["family", family()], ["renterDebt", migrate(renterDebtPlan())], ["retiredCouple", migrate(retiredCouplePlan())], ["empty", migrate(emptyPlan())]];
  for (const [who, p] of plans) {
    const s = await drawDuplicates(p, who);
    assert.equal(filled(s.root).length, 1, `${who}: one filled`);
    if (!(p.transactions ?? []).length) {
      assert.equal(s.h1(), "Nothing to check yet", who);
      assert.ok(s.text().includes("Import a bank file first; this page then looks for lines that came in twice."), who);
      assert.equal(filled(s.root)[0].getAttribute("href"), "#/transactions/import");
    }
  }
  const none = await drawDuplicates(pairsOf(0), "none");
  assert.equal(none.h1(), "No duplicates");
  assert.deepEqual(filled(none.root).map((e) => [textOf(e), e.getAttribute("href")]), [["See where the money went", "#/cashflow/spending"]]);
});

test("Duplicates with pairs: one pair, its Remove the copy is the filled one; three pairs, Remove all 3 copies is, not red", async () => {
  const one = await drawDuplicates(pairsOf(1), "one");
  assert.deepEqual(filled(one.root).map((e) => textOf(e)), ["Remove the copy"]);
  const three = await drawDuplicates(pairsOf(3), "three");
  assert.equal(three.h1(), "3 likely duplicates");
  assert.deepEqual(filled(three.root).map((e) => textOf(e)), ["Remove all 3 copies"]);
  assert.ok(!three.root.all().some((e) => classes(e).includes("danger")), "no red button");
  assert.equal(three.root.all().filter((e) => e.tagName === "BUTTON" && textOf(e) === "Remove the copy").length, 3);
  assert.equal(three.root.all().filter((e) => e.tagName === "BUTTON" && textOf(e) === "Keep both" && classes(e).includes("secondary")).length, 3);
});

// ---------------------------------------------------------------- (d) Voice notes
async function drawNotes(plan, tag) {
  globalThis.requestAnimationFrame ??= (f) => setTimeout(f, 0);
  const { render } = await import(`../modules/ai/notes/view.js?va-a8-${tag}`);
  const root = new FakeElement("main");
  render(root, { ui, fmt: { ...fmtM, today: () => TODAY }, plan, route: { rest: [] }, store: { get: () => plan, update: () => {} }, view: { build: false }, live: { ai: false }, ai: { status: async () => "off", chat: async () => null } });
  return { root, text: () => textOf(root) };
}
const PRIVACY = "\"Speak instead\" uses your browser's own speech to text; some browsers, Chrome among them, send the sound to their maker's servers to do it.";

test("Voice notes: a first card of one line; the four examples by the box (placeholder and help); no card title", async () => {
  const s = await drawNotes(family(), "plain");
  const first = s.root.all().find((e) => e.tagName === "SECTION");
  assert.equal(textOf(first.all().find((e) => e.tagName === "H1")), "Say or type what happened, and I will write it down for you to check");
  assert.ok(textOf(first).split(" ").length <= 40, `${textOf(first).split(" ").length} words`);
  const box = s.root.all().find((e) => e.tagName === "TEXTAREA");
  assert.equal(box.getAttribute("aria-label"), "Your note");
  assert.equal(box.getAttribute("placeholder"), "e.g. spent 42 dollars at Corner Market yesterday");
  for (const w of ["my savings is at 12,400", "rent is due on the 1st", "I owe 4,000 on my Visa at 24 percent"]) assert.ok(s.text().includes(w), w);
  assert.ok(!s.root.all().some((e) => e.tagName === "H2" && textOf(e) === "Your note"));
  assert.ok(!s.text().includes(PRIVACY), "no speech in this browser: nothing about it");
});

test("Voice notes with the browser's speech: the privacy sentence in sight, once", async () => {
  const had = globalThis.window;
  globalThis.window = { ...(had ?? {}), SpeechRecognition: class { start() {} stop() {} } };
  try {
    const s = await drawNotes(family(), "speech");
    assert.equal(s.text().split(PRIVACY).length, 2, "once");
    assert.ok(s.root.all().some((e) => e.tagName === "BUTTON" && textOf(e) === "Speak instead"));
    const p = s.root.all().find((e) => e.tagName === "P" && textOf(e).startsWith("\"Speak instead\""));
    assert.equal(p.closest("details"), null, "never folded");
  } finally { if (had === undefined) delete globalThis.window; else globalThis.window = had; }
});
