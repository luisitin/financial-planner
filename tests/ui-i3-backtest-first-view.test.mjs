// tests/ui-i3-backtest-first-view.test.mjs -- p6-backtest-redesign: Backtest's first view is one sentence from the page's
// own figures, then the picture, then three figures; the second mix, the start year and the dollars sit in one shut part
// ("More ways to compare") that says when a choice differs from the usual one; the chips work as before and nothing in
// the plan is written. The invented households of qa/ only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as dom from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { compute } from "../modules/investments/backtest/compute.js";
import { render, resetChoices, resetFlow, heroSentence, heroStats, roundedMoney, mixName, optionsChanged, OPTIONS_TITLE } from "../modules/investments/backtest/view.js";

const T = "2026-11-15";
function page(plan) {
  const P = { plan: migrate(structuredClone(plan)), saved: [] };
  P.draw = () => {
    P.root = new FakeElement("main");
    render(P.root, { ui: dom, fmt: { ...fmt, today: () => T }, plan: P.plan, route: { group: "investments", id: "backtest", rest: [], query: {} }, module: { group: "investments", id: "backtest" },
      store: { get: () => P.plan, update: (fn) => { const d = structuredClone(P.plan); fn(d); P.saved.push(d); P.plan = d; P.draw(); } }, redraw: P.draw });
    return P;
  };
  P.all = () => P.root.all();
  P.part = (id) => P.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === id);
  P.status = (id) => P.part(id).querySelector(".fold-status")?.textContent ?? "";
  P.inShut = (el) => { for (let x = el.parentNode; x; x = x.parentNode) if (x.tagName === "DETAILS") return true; return false; };
  P.mixes = () => P.all().find((e) => e.tagName === "SECTION" && e.querySelector("h2") && textOf(e.querySelector("h2")) === "Which mixes");
  P.tap = (label, within) => { const b = within.all().find((e) => e.tagName === "BUTTON" && textOf(e) === label); assert.ok(b, `a button "${label}"`); b.click(); return P; };
  P.answer = () => textOf(P.mixes().all().find((e) => e.getAttribute?.("aria-live") === "polite"));
  return P.draw();
}
const fresh = (plan) => { resetChoices(); resetFlow(); return page(plan); };

test("the first line is one sentence a person can repeat: what $10,000 put in once became, over how many years, and its worst year", () => {
  const P = fresh(familyPlan(T));
  const h1 = P.all().find((e) => e.tagName === "H1");
  assert.equal(textOf(h1), "With your plan's mix, $10,000 put in once in 1928 grew to $39.9 million over the 98 years to 2025; in its worst year, 1931, it lost 31%.");
  // the big figure never alone: what was put in and over how many years are in the same sentence
  assert.match(textOf(h1), /\$10,000 put in once in \d{4} grew to \$[\d.]+ million over the \d+ years/);
  // the statistics paragraph is gone from the first card
  assert.doesNotMatch(textOf(P.root), /the deepest fall 47% from 1928/);
  // then the picture, before any chip
  const order = P.root.children.map((c) => textOf(c));
  assert.ok(order[0].startsWith("With your plan's mix") && order[1].startsWith("Growth of $10,000") && order[2].startsWith("Which mixes"), order.map((t) => t.slice(0, 20)).join(" | "));
  assert.equal(P.saved.length, 0);
});

test("at most three figures through ui.stat, plain labels; the rest stays in \"9 more numbers\"", () => {
  const P = fresh(familyPlan(T));
  const stats = P.all().filter((e) => e.getAttribute?.("class") === "stat");
  assert.equal(stats.length, 3);
  assert.deepEqual(stats.map((s) => textOf(s)), ["8.8% Growth a year, on average 60 / 40: 8.3%", "47% Deepest fall from 1928, back by 1936", "$25.7 million 60 / 40 ended at"]);
  assert.ok(stats.every((s) => !P.inShut(s)));
  assert.match(textOf(P.part("numbers")), /Ended at \$39,896,571 60 \/ 40: \$25,707,248/);
  // the note on what "stocks" means moved beside the sources, under the quiet row
  assert.ok(P.inShut(P.all().find((e) => /^Stocks are the S&P 500/.test(textOf(e)) && e.tagName === "P")));
});

test("the first mix stays in sight; the second mix, the start year and the dollars are behind \"More ways to compare\", which says when one differs", () => {
  const P = fresh(familyPlan(T));
  const first = P.mixes().all().find((e) => e.tagName === "BUTTON" && textOf(e) === "All stocks");
  assert.ok(first && !P.inShut(first), "the first mix's chips are in sight");
  for (const label of ["1871", "2010", "Today's dollars", "Dollars of each year"]) assert.ok(P.inShut(P.part("options").all().find((e) => e.tagName === "BUTTON" && textOf(e) === label)), label);
  assert.equal(textOf(P.part("options").querySelector(".fold-title")), OPTIONS_TITLE);
  assert.equal(P.part("options").hasAttribute("open"), false, "shut on arrival");
  assert.equal(P.status("options"), "60 / 40 · from 1928");
  // a start year: the answer changes as before, the part says one choice is the person's own and stays open
  P.tap("1871", P.part("options"));
  assert.match(P.answer(), /^\$10,000 from 1871: your plan's mix became \$[\d,]+; 60 \/ 40 became \$[\d,]+\.$/);
  assert.equal(P.status("options"), "1 set by you");
  assert.equal(P.part("options").hasAttribute("open"), true, "a tap inside keeps it in sight");
  // before 1928 the cash figure is approximate: said in sight, never inside the shut part
  const note = P.all().find((e) => /notice/.test(e.getAttribute?.("class") ?? "") && /^Before 1928/.test(textOf(e)));
  assert.ok(note && !P.inShut(note));
  // the second mix and today's dollars: the same figures compute gives
  P.tap("All bonds", P.part("options"));
  P.tap("Today's dollars", P.part("options"));
  const d = compute(P.plan, { today: T, mixB: "0-100", from: 1871, real: true });
  assert.equal(P.answer(), `$10,000 from 1871: your plan's mix became ${fmt.money(d.a.end)} in today's dollars; all bonds became ${fmt.money(d.b.end)}.`);
  assert.equal(P.status("options"), "3 set by you");
  assert.match(textOf(P.all().find((e) => e.tagName === "H1")), / in today's dollars over the 155 years to 2025;/);
  // back to the usual ones
  P.tap("60 / 40", P.part("options")); P.tap("1928", P.part("options")); P.tap("Dollars of each year", P.part("options"));
  assert.equal(P.status("options"), "60 / 40 · from 1928");
  assert.equal(P.saved.length, 0, "no chip writes the plan");
  resetChoices();
});

test("opening or shutting a part writes nothing and changes no figure", () => {
  const P = fresh(familyPlan(T));
  const before = JSON.stringify(P.plan), text = textOf(P.all().find((e) => e.tagName === "H1"));
  for (const id of ["options", "numbers", "flow"]) {
    const el = P.part(id);
    el.setAttribute("open", ""); el.dispatch?.("toggle"); el.removeAttribute("open"); el.dispatch?.("toggle");
  }
  assert.equal(JSON.stringify(P.plan), before);
  assert.equal(P.saved.length, 0);
  assert.equal(textOf(P.all().find((e) => e.tagName === "H1")), text);
});

test("every state has a true first line: no mix of one's own says what to do first; a chosen target does not", () => {
  const E = fresh(emptyPlan());
  assert.match(textOf(E.all().find((e) => e.tagName === "H1")), /^With your plan's mix, \$10,000 put in once in 1928 grew to \$[\d.]+ million/);
  assert.doesNotMatch(textOf(E.root.children[0]), /\$0\b/);
  assert.equal(E.all().filter((e) => e.getAttribute?.("class") === "stat").length, 0, "no tiles on a plan with nothing in it (the empty budget)");
  const link = E.all().find((e) => e.tagName === "A" && textOf(e) === "Set the mix you aim for ›");
  assert.ok(link && link.getAttribute("href") === "#/investments/allocation" && link.style.minHeight === "44px");
  const I = fresh(investmentsPlan());
  assert.match(textOf(I.all().find((e) => e.tagName === "H1")), /^With your target mix, /);
  assert.ok(!I.all().some((e) => e.tagName === "A" && textOf(e) === "Set the mix you aim for ›"));
});

test("the words: rounded amounts, a preset said as its shares, a mix that never lost, the usual choices", () => {
  assert.equal(roundedMoney(39896571), "$39.9 million");
  assert.equal(roundedMoney(2000000), "$2 million");
  assert.equal(roundedMoney(25432), "$25,000");
  assert.equal(roundedMoney(9876), "$9,876");
  assert.equal(mixName({ label: "80 / 20" }), "80% stocks and 20% bonds");
  assert.equal(mixName({ label: "All bonds" }), "all bonds");
  const d = { mixA: { label: "All stocks" }, real: false, a: { from: 2001, to: 2003, years: 3, end: 12000, stats: { worst: 0.01 }, worstYear: 2002 } };
  assert.equal(heroSentence(d, { pct: fmt.pct }), "With all stocks, $10,000 put in once in 2001 grew to $12,000 over the 3 years to 2003, and it never lost money in a year.");
  assert.equal(heroSentence({ ...d, a: { ...d.a, end: 9000, stats: { worst: -0.004 } } }, { pct: fmt.pct }), "With all stocks, $10,000 put in once in 2001 fell to $9,000 over the 3 years to 2003; in its worst year, 2002, it lost less than 1%.");
  const s = heroStats({ mixB: { label: "60 / 40" }, real: false, a: { cagr: 0.05, drawdown: { depth: 0, peakYear: 2000, recoveryYear: null } }, b: { cagr: 0.04, end: 1.5e6 } }, { pct: fmt.pct });
  assert.deepEqual(s.map((x) => [x.label, x.value, x.sub]), [["Growth a year, on average", "5.0%", "60 / 40: 4.0%"], ["Deepest fall", "None", "never below an earlier high"], ["60 / 40 ended at", "$1.5 million", null]]);
  assert.equal(optionsChanged({ mixB: "60-40", from: 1928, real: false }), 0);
  assert.equal(optionsChanged({ mixB: "own", from: 1950, real: true }), 3);
});
