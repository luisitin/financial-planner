// tests/ul-l2-ss-row.test.mjs -- usability batch ul, track l2: Chance the money lasts, If history repeated and How much to take
// out put their title and answer first, and the Social Security not counted yet is one row under the answer (ss-notice.js ssLine),
// amber with "looks worse" only while the answer could get better (p8-projection-top-notice-above-answer, p7-historical-notice-
// above-title); "100 of 100" says it is a good sign, not a promise, and its shut parts say plain words (p8-monte-carlo-bare); How
// much to take out says the plan's own figure first and the larger one as the most, not a target (p8-strategy-big-number-trap),
// and each way's "yours" stays on its name's line (p8-strategy-rows-crowd-320). The invented retired couple (qa/fixtures) only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { migrate } from "../core/schema/migrate.js";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { ssLineWords, ssLine, ssNotice, SS_LINE_TONES } from "../modules/retirement/ss-notice.js";
import { ssMissingFor } from "../modules/overview/setup/compute.js";
import { compute as mcCompute, CAREFUL_CHOICES } from "../modules/retirement/monte-carlo/compute.js";
import { compute as histCompute } from "../modules/retirement/historical/compute.js";

const T = "2026-11-26";
const VIEWS = {
  mc: new URL("../modules/retirement/monte-carlo/view.js", import.meta.url).href,
  hist: new URL("../modules/retirement/historical/view.js", import.meta.url).href,
  ws: new URL("../modules/retirement/withdrawal-strategy/view.js", import.meta.url).href,
};
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const couple = () => migrate(retiredCouplePlan());
/** the couple with neither figure, and one adult alone with none */
const bothMissing = () => {
  const p = couple();
  p.income = (p.income ?? []).filter((x) => x.type !== "social");
  if (p.retirement?.socialSecurity) p.retirement.socialSecurity = {};
  if (p.guide?.setup?.ss) p.guide.setup.ss = {};
  return p;
};
const single = () => { const p = bothMissing(); p.household.people = p.household.people.filter((x) => x.role === "self"); return p; };
const remote = {
  "retirement/monte-carlo": (p, q) => mcCompute(p, { ...q, paths: 200 }),
  "retirement/historical": (p, q) => histCompute(p, q),
};
async function draw(view, plan) {
  const { renderPage, fullSelectors } = await import("../qa/fixtures/fake-dom.mjs");
  fullSelectors();
  const r = await renderPage(VIEWS[view], plan, T, { computeRemote: remote });
  for (let i = 0; i < 200 && r.root.all().some((e) => e.getAttribute("aria-busy") === "true" && e.closest(".hero")); i++) await sleep(20);
  return r;
}
const textOf = (el) => String(el?.textContent ?? "").replace(/\s+/g, " ").trim();
const filled = (el) => el.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && /\bbtn\b|^$/.test(e.className ?? "") && !/secondary|ss-wont|chip|notice-action/.test(e.className ?? "") && (e.tagName === "A" || /\bbtn\b/.test(e.className ?? "")));

test("the row's words: one missing in a couple names that person; both missing and one adult alone read right; three tones", () => {
  const p = couple();
  assert.equal(ssMissingFor(p).length, 1, "the couple: Sam's figure is the one missing");
  assert.deepEqual(SS_LINE_TONES, ["worse", "best", "plain"]);
  const w = ssLineWords(p, "worse");
  assert.equal(w.say, "Sam's Social Security is not counted yet, so this page looks worse than it is.");
  assert.equal(w.wont, "Sam won't get it");
  assert.equal(ssLineWords(p, "best").say, "Sam's Social Security is not counted yet. The money lasts even without it.");
  assert.equal(ssLineWords(p, "plain").say, "Sam's Social Security is not counted yet.");
  const b = ssLineWords(bothMissing(), "plain");
  assert.equal(b.say, "Your Social Security is not counted yet.");
  assert.equal(b.wont, "We won't get it");
  const s = ssLineWords(single(), "worse");
  assert.equal(s.say, "Your Social Security is not counted yet, so this page looks worse than it is.");
  assert.equal(s.wont, "I won't get it");
  // the person who uses the app is the one missing: "I won't get it"
  const me = couple();
  me.income = me.income.filter((x) => !(x.type === "social" && x.personId === "p-ruth"));
  me.income.push({ id: "i-sam-ss", name: "Sam's Social Security", type: "social", personId: "p-sam", amount: 1500, period: "monthly", growth: 0, taxable: true });
  if (ssMissingFor(me).length === 1 && ssMissingFor(me)[0].id === "p-ruth") assert.equal(ssLineWords(me).wont, "I won't get it");
  // nothing missing: no row
  const none = couple(); none.guide = { ...(none.guide ?? {}), setup: { ...(none.guide?.setup ?? {}), ss: { "p-sam": "none" } } };
  assert.equal(ssLineWords(none), null);
});

test("the card above is unchanged (other pages and Will the money last?'s test read it)", async () => {
  await import("../qa/fixtures/fake-dom.mjs");
  const ui = await import("../core/ui/dom.js");
  const card = ssNotice({ ui, plan: couple(), store: { update() {} }, fmt: { today: () => T } });
  assert.match(textOf(card), /so this page looks worse than it is/);
});

for (const [view, title] of [["mc", "Chance the money lasts"], ["hist", "If history repeated itself"], ["ws", "How much to take out each year"]]) {
  test(`${title}: the title and the answer come first; the row is under the answer, inside the card; no filled button in it`, async () => {
    const r = await draw(view, couple());
    const first = r.root.children.find((k) => /\bcard\b|\bnotice\b/.test(k.className ?? ""));
    assert.ok(/\bhero\b/.test(first?.className ?? ""), `${title}: the first card is the answer's, not a notice (${textOf(first).slice(0, 80)})`);
    assert.equal(textOf(first.querySelector("h1")), title);
    const row = first.all().find((e) => e.dataset?.ss !== undefined);
    assert.ok(row, `${title}: the row is in the answer's card`);
    assert.match(textOf(row), /^Sam's Social Security is not counted yet/);
    assert.match(textOf(row), /Add it ›\s*Sam won't get it$/);
    assert.equal(filled(row).length, 0, `${title}: the row has no filled button`);
    // the answer is above the row
    const t = textOf(first);
    const at = t.indexOf("Sam's Social Security");
    if (view === "ws") assert.ok(t.indexOf(textOf(first.querySelector(".lede"))) >= 0 && t.indexOf(textOf(first.querySelector(".lede"))) < at && /^This year, /.test(textOf(first.querySelector(".lede"))), "the guide's first line stays first");
    else assert.ok(t.indexOf(" of ") > 0 && t.indexOf(" of ") < at, `${title}: the figure comes before the row`);
    assert.ok(!/Add Social Security/.test(textOf(r.root)), `${title}: no card above with its own button`);
  });
}

test("the row's tone: calm where the answer is already the best it can be (100 of 100, every start year), amber where it could get better", async () => {
  for (const view of ["mc", "hist"]) {
    const r = await draw(view, couple());
    const hero = r.root.querySelector(".hero");
    const row = hero.all().find((e) => e.dataset?.ss !== undefined);
    const best = /^(\d+) of \1$/.test(textOf(hero.querySelector(".stat-value")).replace(/\u200b/g, ""));
    if (best) {
      assert.equal(row.dataset.ss, "best");
      assert.ok(!/\bnotice\b/.test(row.className), "a calm line, not an amber notice");
      assert.ok(!/looks worse/.test(textOf(row)));
    } else {
      assert.equal(row.dataset.ss, "worse");
      assert.match(row.className, /notice warn/);
      assert.match(textOf(row), /looks worse than it is/);
    }
  }
  // How much to take out: amber while something comes out of savings; the couple take nothing out this year, so a calm line
  const ws = await import(VIEWS.ws);
  assert.equal(ws.ssToneFor({ need: 0, fromSavings: 0 }), "plain");
  assert.equal(ws.ssToneFor({ need: 4000, fromSavings: 4000 }), "worse");
  const w = await draw("ws", couple());
  const hero = w.root.querySelector(".hero");
  const row = hero.all().find((e) => e.dataset?.ss !== undefined);
  assert.equal(row.dataset.ss, /nothing needs to come out of savings/.test(textOf(hero)) ? "plain" : "worse");
});

test("\"Sam won't get it\" saves Get started's own \"none\" for Sam only; the next drawing says so in green with Undo", async () => {
  const r = await draw("mc", couple());
  const btn = r.root.all().find((e) => e.tagName === "BUTTON" && e.textContent === "Sam won't get it");
  btn.click();
  assert.equal(r.saved.length, 1);
  assert.deepEqual(r.saved[0].guide.setup.ss, { ...(couple().guide?.setup?.ss ?? {}), "p-sam": "none" });
  const ui = await import("../core/ui/dom.js");
  const n = ssLine({ ui, plan: r.saved[0], store: { get: () => r.saved[0], update() {} } });
  assert.match(textOf(n), /^Saved: no Social Security for Sam\. Change it on the Social Security page\./);
  assert.match(n.className, /notice ok/);
});

test("Chance the money lasts: under 100 of 100 a good sign, not a promise; its shut parts say plain words in at most 20 characters", async () => {
  const mc = await import(VIEWS.mc);
  assert.equal(mc.PROMISE, "That is a good sign, not a promise.");
  for (const c of CAREFUL_CHOICES) assert.ok(mc.carefulSays(c).length <= 20 && /^careful: \d+ in \d+$/.test(mc.carefulSays(c)), mc.carefulSays(c));
  assert.equal(mc.FILE_SAYS, "a file you can save");
  const r = await draw("mc", couple());
  const t = textOf(r.root.querySelector(".hero"));
  if (/100 of 100/.test(t)) assert.ok(t.indexOf("every pretend future.") < t.indexOf(mc.PROMISE) && t.includes(mc.PROMISE));
  else assert.ok(!t.includes(mc.PROMISE), "only under every pretend future");
  // the titles the reviewer would have changed are pinned and stay
  for (const title of ["How the pretend futures end", "How this is done"]) assert.ok(textOf(r.root).includes(title), title);
  const h = await draw("hist", couple());
  assert.ok(textOf(h.root).includes("Never run the savings down"));
});

test("How much to take out: the plan's own monthly figure first, the larger one as the most, not a target; 'yours' kept with the name's last word", async () => {
  const ws = await import(VIEWS.ws);
  const r = await draw("ws", couple());
  const t = textOf(r.root.querySelector(".hero"));
  assert.match(t, /You plan \$[\d,]+ a month\. The money could bear up to about\s.*a month even in a bad run of years \(only 1 in 10 is worse\): the most, not a target\./);
  assert.ok(t.indexOf("You plan") < t.indexOf("could bear"));
  assert.ok(!/You could spend up to/.test(t));
  // the rows: the same text as before, the pill inside a span with the name's last word
  const ui = await import("../core/ui/dom.js");
  const pill = ui.h("span", { class: "pill accent" }, "yours");
  const parts = ws.titleWords("Same spending every year", pill, ui.h);
  assert.equal(parts[0], "Same spending every ");
  assert.equal(parts[1].className, "ws-keep");
  assert.equal(textOf(parts[1]), "yearyours");
  assert.deepEqual(ws.titleWords("Alone"), ["Alone"]);
  const yours = r.root.all().find((e) => e.className === "ws-keep");
  assert.ok(yours && yours.closest(".rec-title"), "the pill is on the name's line");
  assert.ok(r.root.all().some((e) => e.tagName === "STYLE" && /max-width: 480px/.test(e.textContent) && /\.ws-ways \.rec-head/.test(e.textContent)), "rows stack on a phone, scoped to the page");
  // 'Use this one' still on its own line (owner's choice F3) and it confirms with a way back
  const use = r.root.all().find((e) => e.tagName === "BUTTON" && e.textContent === "Use this one");
  assert.ok(use.closest(".rec-foot"));
});

test("opening or drawing writes nothing to the plan", async () => {
  for (const view of ["mc", "hist", "ws"]) { const r = await draw(view, couple()); assert.equal(r.saved.length, 0, view); }
});

test("How much to take out: 'Use this one' confirms in green on the next drawing, with the way back (the reviewer saw none)", async () => {
  const r = await draw("ws", couple());
  const use = r.root.all().find((e) => e.tagName === "BUTTON" && e.textContent === "Use this one");
  use.click();
  assert.equal(r.saved.length, 1);
  const next = await draw("ws", r.saved[0]);
  const ok = next.root.all().find((e) => /\bnotice ok\b/.test(e.className ?? "") && /^Your plan now /.test(textOf(e)));
  assert.ok(ok, "the green line names what the plan now spends");
  assert.ok(ok.all().some((e) => e.tagName === "BUTTON" && /^Put it back: /.test(e.textContent)), "with the way back");
});
