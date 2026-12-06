// tests/um-m3-allocation-glide.test.mjs -- usability review 2026-11-26 (p6-allocation-words, p6-hero-walls, p6-jargon,
// p6-glide-chart, p6-glide-link-target): Allocation's rows say both numbers by name with a direction pill and the dollars
// in a verb, its first card is the headline and one idea (the drift rule in "How this is worked out"), one quiet way on
// to Rebalance; Stocks by age says the person's mark in words, in the accent colour or amber only where the gap is
// flagged, calls the schema's own path "a typical path" and leads to People with a 44 px verb button.
import { test } from "node:test";
import assert from "node:assert/strict";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { FakeElement } from "../qa/fixtures/fake-dom.mjs";
import * as dom from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { compute as allocation } from "../modules/investments/allocation/compute.js";
import * as W from "../modules/investments/allocation/words.js";
import { render as drawAllocation } from "../modules/investments/allocation/view.js";
import { compute as glide, isTypical, TYPICAL } from "../modules/investments/glide-path/compute.js";
import { heroWords, youWords, youColor } from "../modules/investments/glide-path/risk.js";
import { render as drawGlide } from "../modules/investments/glide-path/view.js";

const T = "2026-11-15";
const textOf = (e) => (e.all ? [e, ...e.all()] : [e]).filter((x) => x.nodeType === 3 || x.data !== undefined).map((x) => x.data ?? "").join("") || e.textContent || "";
const txt = (e) => String(e.textContent ?? textOf(e)).replace(/\s+/g, " ").trim();
function draw(render, plan, id) {
  const root = new FakeElement("main"); const saved = [];
  render(root, { ui: dom, fmt: { ...fmt, today: () => T }, plan, route: { group: "investments", id, rest: [], query: {} }, module: { group: "investments", id },
    store: { get: () => plan, update: (fn) => { const d = structuredClone(plan); fn(d); saved.push(d); } }, redraw: () => {} });
  return { root, saved };
}
const row = (over) => ({ cls: "us_stocks", label: "US stocks", actual: 0.58, target: 0.5, drift: 0.08, value: 513000, move: -73250, flagged: true, ...over });

test("Allocation rows: both numbers by name, the pill for the direction, the dollars in a verb; no target, not held, a tie", () => {
  assert.equal(W.rowValue(row()), "58% now, aiming for 50%");
  assert.equal(W.rowNow(row()), "58% now");
  assert.deepEqual(W.rowPill(row()), { text: "too much", tone: "warn" });
  assert.deepEqual(W.rowPill(row({ drift: -0.17 })), { text: "too little", tone: "warn" });
  assert.deepEqual(W.rowPill(row({ flagged: false })), { text: "on track", tone: "ok" });
  assert.equal(W.rowSub(row(), "USD"), "Aiming for 50% · sell about $73,250 · $513,000 held");
  assert.equal(W.rowSub(row({ cls: "bonds", actual: 0.08, target: 0.25, drift: -0.17, value: 71100, move: 148775 }), "USD"), "Aiming for 25% · buy about $148,775 · $71,100 held");
  // no target for a kind held: "none"
  assert.equal(W.rowValue(row({ target: 0 })), "58% now, aiming for none");
  assert.equal(W.rowSub(row({ target: 0, value: 66500, move: -66500 }), "USD"), "Aiming for none · sell about $66,500 · $66,500 held");
  // aimed for and not held
  assert.equal(W.rowValue(row({ actual: 0, value: 0, target: 0.05, drift: -0.05, move: 31000 })), "none now, aiming for 5%");
  assert.equal(W.rowSub(row({ actual: 0, value: 0, target: 0.05, drift: -0.05, move: 31000 }), "USD"), "Aiming for 5% · buy about $31,000 · none held yet");
  // a tie, and close enough
  assert.equal(W.rowSub(row({ actual: 0.5, drift: 0, move: 0, flagged: false }), "USD"), "Aiming for 50% · right on it · $513,000 held");
  assert.equal(W.rowSub(row({ flagged: false, move: -40100 }), "USD"), "Aiming for 50% · close enough · $513,000 held");
});

test("Allocation first card: the headline and one idea whose stock share is the one Holdings and Stocks by age say", () => {
  const d = allocation(migrate(investmentsPlan()), { today: T });
  assert.equal(W.driftHead(d.flaggedCount), "4 kinds of investment are off your target");
  assert.equal(W.driftHead(1), "One kind of investment is off your target");
  assert.equal(W.driftHead(0), "Your mix is close to the target");
  const lede = W.driftLede(d);
  assert.equal(lede, "You hold 90% in stocks and real estate, aiming for 70%. The biggest gap is bonds: 8% now, aiming for 25%.");
  assert.ok(lede.split(/\s+/).length <= 25, lede);
  // one figure on every page: the exact shares added up and rounded once (compute's stockShareActual), never the rows' rounded percents added up (58 + 25 + 8 = 91)
  assert.equal(W.stockSum(d.rows, "actual"), Math.round(d.stockShareActual * 100), "the plan's own stock share");
  assert.equal(W.stockSum(d.rows, "actual"), 90);
  assert.equal(W.stockSum(d.rows, "target"), Math.round(d.stockShareTarget * 100));
  // a single kind of investment, on its target
  const one = { rows: [{ cls: "bonds", label: "Bonds", actual: 1, target: 1, drift: 0 }], flaggedCount: 0, worst: null };
  assert.equal(W.driftLede(one), "You hold no stocks, and your target has none. No kind of investment has drifted too far from its target.");
  const us = { rows: [{ cls: "us_stocks", label: "US stocks", actual: 1, target: 0.8, drift: 0.2, flagged: true }], flaggedCount: 1 };
  us.worst = us.rows[0];
  assert.equal(W.driftLede(us), "You hold 100% in stocks, aiming for 80%. The biggest gap is US stocks: 100% now, aiming for 80%.");
  assert.equal(W.ruleStatus(0.05), "over 5 points");
  assert.ok(W.ruleStatus(0.25).length <= 20);
  assert.match(W.ruleWords(0.05), /more than 5 points away .* more than a quarter of its own aim away \(aiming for 4%, under 3% or over 5%\)/);
});

test("Allocation page: no rule on the first card, the rule in a shut 'How this is worked out', one quiet link to Rebalance, opening writes nothing", () => {
  const { root, saved } = draw(drawAllocation, migrate(investmentsPlan()), "allocation");
  const hero = root.querySelector("section");
  assert.doesNotMatch(txt(hero), /5\/25|flagged|quarter/);
  const links = hero.querySelectorAll("a");
  assert.deepEqual(links.map((a) => [a.getAttribute("href"), txt(a)]), [["#/investments/rebalance", "See the trades on Rebalance ›"]]);
  assert.equal(links[0].style.minHeight, "44px");
  assert.ok(!String(links[0].className ?? "").includes("btn"), "quiet: not a button");
  const how = root.querySelectorAll("details").find((x) => x.dataset.part === "how");
  assert.ok(how && !how.hasAttribute("open"));
  assert.equal(txt(how.querySelector(".fold-title")), "How this is worked out");
  assert.equal(txt(how.querySelector(".fold-status")), "over 5 points");
  assert.match(txt(how), /more than 5 points away/);
  how.open = true; how.setAttribute?.("open", ""); how.dispatch?.("toggle");
  assert.equal(saved.length, 0, "opening a part writes nothing");
  // the pinned titles stand
  const titles = root.querySelectorAll("details").filter((x) => x.dataset.part).map((x) => txt(x.querySelector(".fold-title")));
  assert.ok(titles.includes("Your target mix") && titles.includes("Mix by account"), titles.join(" | "));
  // each row: a pill and its words
  const pills = root.querySelectorAll(".pill").map(txt);
  assert.deepEqual(pills, ["too much", "on track", "too little", "too little", "too much"]);
  const card = root.querySelectorAll(".card").find((c) => /Actual and target/.test(txt(c)));
  assert.doesNotMatch(txt(card), /off target| of 50%|trim /);
});

test("Allocation with no target of your own: no rule part, no pills, no Rebalance link", () => {
  const p = migrate(investmentsPlan()); p.investments.target = null;
  const { root } = draw(drawAllocation, p, "allocation");
  assert.equal(root.querySelectorAll("details").filter((x) => x.dataset.part === "how").length, 0);
  assert.equal(root.querySelectorAll(".pill").length, 0);
  assert.ok(!root.querySelectorAll("a").some((a) => a.getAttribute("href") === "#/investments/rebalance"));
});

test("Stocks by age: the mark in words, amber only where the gap is flagged, the legend never says red", () => {
  const p = migrate(investmentsPlan());
  const d = glide(p, { today: T });
  assert.equal(youWords(d), "You: 90% in stocks, 20 points above your plan's path.");
  assert.equal(youColor(d), "var(--warn)");
  assert.equal(youWords({ ...d, actual: 0.72, gap: 0.02, verdict: "on path" }), "You: 72% in stocks, within five points of your plan's path.");
  assert.equal(youColor({ ...d, verdict: "on path" }), "var(--accent)");
  assert.equal(youWords({ ...d, actual: 0.55, gap: -0.15, verdict: "fewer stocks than the path", rule: "age" }), "You: 55% in stocks, 15 points below 110 minus your age.");
  assert.equal(youWords({ ...d, actual: null }), "");
  const { root } = draw(drawGlide, p, "glide-path");
  const all = txt(root);
  assert.doesNotMatch(all, /Red/);
  assert.match(all, /You: 90% in stocks, 20 points above your plan's path\./);
  assert.match(all, /Thin solid line: your plan's path\..*The square at the left: you now\./);
  const svg = root.all().find((e) => e.tagName === "svg" || e.tagName === "SVG");
  assert.ok(!JSON.stringify(svg?.all?.().map((e) => e.getAttribute?.("stroke")) ?? []).includes("--bad"), "no red mark");
});

test("Stocks by age before holdings: a typical path, and a 44 px verb button to People", () => {
  assert.deepEqual(TYPICAL, { stocksNow: 0.7, stocksRetired: 0.5 });
  const blank = migrate(emptyPlan());
  assert.equal(isTypical(glide(blank, { today: T })), true);
  assert.equal("typical" in glide(blank, { today: T }), false, "compute()'s output is as it was");
  const d = glide(blank, { today: T });
  assert.equal(heroWords(d).head, "A typical path: 70% in stocks now, about 50% when you retire");
  const chosen = migrate(emptyPlan()); chosen.retirement.stocksNow = 0.8;
  assert.equal(isTypical(glide(chosen, { today: T })), false);
  assert.equal(heroWords(glide(chosen, { today: T })).head, "80% in stocks now; about 50% when you retire, on your plan's path");
  const { root } = draw(drawGlide, blank, "glide-path");
  const people = root.querySelectorAll("a").filter((a) => a.getAttribute("href") === "#/household/people");
  assert.equal(people.length, 1);
  assert.equal(txt(people[0]), "Add a birth date on People ›");
  assert.match(String(people[0].className), /\bbtn\b.*\bsecondary\b/, "an outlined button (44 px from the kit), not a link in running text");
  assert.doesNotMatch(txt(root), /People page/);
});
