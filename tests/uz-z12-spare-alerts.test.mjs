// tests/uz-z12-spare-alerts.test.mjs -- p1-nba-empty-intro: What to do with spare money and Needs attention each open on
// one filled button, the empty spare-money page on what it waits for, the old lesson in "How this is worked out", the way
// on in "More on this", and Needs attention's button doing what its first row does.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadApp, draw, count, firstCard, planOf, TODAY } from "../qa/first-view-lib.mjs";
import { emptyOrder, moreRows } from "../modules/overview/next-best-action/view.js";
import { HIGH_RATE } from "../modules/overview/next-best-action/compute.js";

const NBA = "overview/next-best-action", AL = "overview/alerts";
const cls = (e) => String(e.className ?? "").split(/\s+/);
const filledOf = (root) => root.all().filter((e) => e.tagName === "A" && cls(e).includes("btn") && !cls(e).includes("secondary"));
const sq = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

const WANT = {
  [NBA]: {
    family: ["Open Emergency fund \u203a", "#/balance/liquidity"], renterDebt: ["Open Emergency fund \u203a", "#/balance/liquidity"],
    retiredCouple: ["See your plan \u203a", "#/overview/plan"], empty: ["Set up my plan \u203a", "#/overview/setup"],
  },
  [AL]: {
    family: ["Add to your emergency fund \u203a", "#/balance/liquidity"], renterDebt: ["Add to your emergency fund \u203a", "#/balance/liquidity"],
    retiredCouple: ["See what to pay, and when \u203a", "#/taxes/estimated"], empty: ["Set up my plan \u203a", "#/overview/setup"],
  },
};

test("uz-z12: one filled button on both pages for the three households and the empty plan, with its words and place", async () => {
  await loadApp();
  for (const [key, by] of Object.entries(WANT)) for (const [who, [words, href]] of Object.entries(by)) {
    const r = await draw(key, who);
    assert.equal(r.error, null, `${key} ${who}: ${r.error}`);
    assert.equal(count(r.root).filled, 1, `${key} ${who}`);
    const [b] = filledOf(r.root);
    assert.equal(sq(b.textContent), words, `${key} ${who}`);
    assert.equal(b.getAttribute("href"), href, `${key} ${who}`);
  }
});

test("uz-z12: the empty spare-money page says what it waits for in one sentence; the order is in 'How this is worked out'", async () => {
  await loadApp();
  const r = await draw(NBA, "empty");
  const fc = firstCard(r.root);
  assert.equal(fc.heading, "First, what comes in and what goes out");
  assert.ok(fc.words <= 25, `${fc.words} words: ${fc.text}`);
  // nothing before the part speaks in planner words
  const nb = r.root.all().find((e) => cls(e).includes("nb-root"));
  const kids = nb.children.filter((e) => e.tagName !== "STYLE");
  const at = kids.findIndex((e) => e.tagName === "DETAILS" || e.all().some((x) => x.tagName === "DETAILS"));
  assert.ok(at > 0, "a part after the hero");
  const before = sq(kids.slice(0, at).map((e) => e.textContent).join(" "));
  assert.doesNotMatch(before, /employer match|expensive debt/i, before);
  assert.match(before, /Or add them yourself: Add what comes in › or Add what goes out ›/);
  // the two pages are quiet links with a 44 px target, not buttons
  const quiet = r.root.all().filter((e) => e.tagName === "A" && /^Add what/.test(sq(e.textContent)));
  assert.equal(quiet.length, 2);
  for (const a of quiet) { assert.ok(!cls(a).includes("btn")); assert.equal(a.style.minHeight, "44px"); }
  // the part: seven rows, the old lede's order in plain words, following HIGH_RATE
  const part = kids[at].tagName === "DETAILS" ? kids[at] : kids[at].all().find((x) => x.tagName === "DETAILS");
  assert.match(sq(part.textContent), /How this is worked out/);
  const li = part.all().filter((e) => e.tagName === "LI").map((e) => sq(e.textContent));
  assert.deepEqual(li, emptyOrder());
  assert.equal(li.length, 7);
  assert.match(li[3], new RegExp(`at ${Math.round(HIGH_RATE * 100)}% interest or more`));
  assert.match(li[5], /IRA \(individual retirement account\)/);
  assert.match(li[6], /health savings account/);
  assert.doesNotMatch(sq(part.textContent), /exact order|compute/);
  // no "More on this" on the empty plan
  assert.equal(r.root.all().filter((e) => e.dataset?.links !== undefined).length, 0);
  assert.equal(r.calls.update, 0, "drawing writes nothing");
});

test("uz-z12: only one of the needs missing: the headline says which", async () => {
  const { render } = await import("../modules/overview/next-best-action/view.js");
  const app = await loadApp();
  const fam = planOf("family");
  for (const [drop, head] of [["income", "First, what comes in"], ["expenses", "First, what goes out"]]) {
    app.plans.z12 = { ...structuredClone(fam), [drop]: [] };
    const r = await draw(NBA, "z12");
    assert.equal(r.error, null);
    assert.equal(firstCard(r.root).heading, head);
    assert.equal(count(r.root).filled, 1, drop);
  }
  delete app.plans.z12;
  assert.equal(typeof render, "function");
});

test("uz-z12: 'More on this' on spare money: questions that apply, at most three", async () => {
  await loadApp();
  const r = await draw(NBA, "family");
  const card = r.root.all().find((e) => e.dataset?.links !== undefined);
  const rows = card.all().filter((e) => e.tagName === "A").map((a) => [a.getAttribute("href"), sq(a.querySelector(".t").textContent)]);
  assert.deepEqual(rows, [["#/retirement/projection", "Will the money last?"], ["#/goals/prioritizer", "Which goal gets money first?"], ["#/debt/payoff", "When will my debts be gone?"]]);
  // the last card on the page
  assert.equal(r.root.all().find((e) => cls(e).includes("nb-root")).children.at(-1), card);
  // moreRows: none on an empty plan; the projection row left out while the hero already goes there
  assert.deepEqual(moreRows({ accounts: [], goals: [] }, { ready: false }), []);
  assert.deepEqual(moreRows({ accounts: [{ type: "credit", balance: 0 }], goals: [] }, { ready: true, drawing: true }), []);
  assert.deepEqual(moreRows({ accounts: [{ type: "credit", balance: -20 }], goals: [{}] }, { ready: true, drawing: true }).map((x) => x.href), ["#/goals/prioritizer", "#/debt/payoff"]);
  assert.deepEqual(moreRows({ accounts: [{ type: "checking", balance: 900 }] }, { ready: true }).map((x) => x.href), ["#/retirement/projection"]);
});

test("uz-z12: Needs attention's button does what its first row does; the history row keeps its own place", async () => {
  await loadApp();
  for (const who of ["family", "renterDebt", "retiredCouple"]) {
    const r = await draw(AL, who);
    const got = [];
    r.ctx.go = (...a) => got.push(JSON.stringify(a));
    const [b] = filledOf(r.root);
    let prevented = false;
    b.dispatch("click", { preventDefault() { prevented = true; } });
    assert.ok(prevented, `${who}: the link's own jump is stopped`);
    const firstRow = r.root.all().find((e) => e.tagName === "LI" && e.getAttribute("role") === "button");
    firstRow.dispatch("click");
    assert.equal(got.length, 2, who);
    assert.equal(got[0], got[1], `${who}: ${got.join(" vs ")}`);
    // the row stays in the list, with the same words
    assert.ok(sq(firstRow.textContent).includes(sq(b.textContent)), who);
    // the lede no longer says "tap one": the button says where
    assert.doesNotMatch(sq(r.root.textContent), /tap one to open the page where it is handled/);
  }
  // the history row ("Save today's totals"), wherever it sits: Net worth at its Over time card
  const fam = planOf("family");
  const app = await loadApp();
  app.plans.z12h = { ...fam, netWorthHistory: [] };
  const r = await draw(AL, "z12h");
  const got = [];
  r.ctx.go = (...a) => got.push(a);
  const row = r.root.all().find((e) => e.tagName === "LI" && /Save today's totals/.test(e.textContent));
  assert.ok(row, "a history row");
  row.dispatch("click");
  assert.deepEqual(got[0].slice(0, 2), ["balance", "net-worth"]);
  assert.equal(got[0][3].at, "history");
  delete app.plans.z12h;
});

test("uz-z12: Needs attention 'All clear' has one filled 'See your plan ›' (source)", async () => {
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("../modules/overview/alerts/view.js", import.meta.url), "utf8");
  const clear = src.slice(src.indexOf("if (d.allClear)"), src.indexOf("const n = d.total"));
  assert.match(clear, /class: "btn", href: "#\/overview\/plan" }, "See your plan \\u203a"/);
  assert.ok(TODAY);
});
