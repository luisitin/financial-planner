// tests/uc-c1-round2.test.mjs -- Will the money last?, round 2 of track uc/c1 (the lead's re-check): the filled button back on the
// first screen by the order of the card (answer, sentence, chips, button, then the picture), no sentence with an empty figure while
// the bad-run figure is worked out, the shared first-steps block (modules/retirement/needs.js) when the page cannot answer yet, the
// Social Security row's two links as one group, and the picture's year labels kept apart.
import { test } from "node:test";
import assert from "node:assert/strict";
import { BAD_RUN_WAIT } from "../modules/retirement/projection/compute.js";
import { yearSpots } from "../modules/retirement/charts.js";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import * as personas from "../qa/fixtures/setup-personas.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";

const T = "2026-11-26";
const VIEW = new URL("../modules/retirement/projection/view.js", import.meta.url).href;
const household = (n) => migrate(personas.finishSetup(n, personas[n](T), T));
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const busy = (root) => root.all().some((e) => e.getAttribute("aria-busy") === "true" && e.closest(".hero"));
async function draw(plan, route = { rest: [], query: {} }, { wait = true } = {}) {
  const { renderPage, fullSelectors } = await import("../qa/fixtures/fake-dom.mjs");
  fullSelectors();
  const { compute: nba } = await import("../modules/overview/next-best-action/compute.js");
  const r = await renderPage(VIEW, plan, T, { route, computeOf: { "overview/next-best-action": nba } });
  if (wait) for (let i = 0; i < 200 && busy(r.root); i++) await sleep(50);
  return r;
}
const noSs = (plan, idx) => {
  const adults = plan.household.people.filter((p) => p.role !== "child" && p.role !== "dependent");
  const who = adults[idx] ?? adults.at(-1);
  if (plan.retirement) plan.retirement.socialSecurity = Object.fromEntries(Object.entries(plan.retirement.socialSecurity ?? {}).filter(([k]) => k !== who.id));
  if (plan.guide?.setup) plan.guide.setup.ss = Object.fromEntries(Object.entries(plan.guide.setup.ss ?? {}).filter(([k]) => k !== who.id));
  plan.income = (plan.income ?? []).filter((x) => !(x.type === "social" && x.personId === who.id));
  return plan;
};
// the card's own children, in order, by what each is
const kinds = (hero) => hero.children.map((k) => (k.classList?.contains?.("pj-real") ? "answer" : k.classList?.contains?.("pj-tries") ? "chips"
  : k.querySelector?.("button.btn:not(.secondary)") || /\bbtn\b/.test(k.querySelector?.("button")?.className ?? "") && !/secondary/.test(k.querySelector?.("button")?.className ?? "") ? "button"
  : k.classList?.contains?.("pj-real-pic") ? "picture" : null)).filter(Boolean);

test("P4 the card's order: the answer, the chips, the one filled button, then the picture (Pat and Lee, the family, Ruth, on the path and off it)", async () => {
  for (const [name, plan] of [["Pat and Lee", household("patLee")], ["family", migrate(familyPlan(T))], ["Ruth", household("ruth")]]) {
    for (const route of [{ rest: [], query: {} }, { rest: [], query: { guide: "plan" } }]) {
      const r = await draw(structuredClone(plan), route);
      const hero = r.root.querySelector(".hero");
      const order = kinds(hero);
      assert.deepEqual(order, ["answer", "chips", "button", "picture"], `${name} ${route.query.guide ? "on the path" : ""}`);
      assert.ok(hero.querySelector(".pj-real-pic .pj-chart svg"), `${name}: the picture is in the card, under the button`);
      assert.ok(!hero.querySelector(".pj-real .pj-chart"), `${name}: no picture above the chips`);
    }
  }
});

test("P4 a try redraws the picture below the button, and hides the plan's own", async () => {
  const r = await draw(household("patLee"));
  const hero = r.root.querySelector(".hero");
  const chips = hero.all().find((e) => e.dataset?.choice === "stop-at");
  chips.all().find((e) => e.tagName === "BUTTON" && e.textContent === "62").click();
  for (let i = 0; i < 200 && hero.querySelector(".pj-trybox h1")?.getAttribute("aria-busy") === "true"; i++) await sleep(50);
  const pic = hero.querySelector(".pj-trypic");
  assert.equal(pic.style.display, "", "the try's picture shows");
  assert.ok(pic.querySelector(".pj-chart svg"));
  assert.equal(hero.querySelector(".pj-real-pic").style.display, "none", "the plan's own picture is hidden while trying");
  assert.ok(hero.children.indexOf(pic) > hero.children.indexOf(hero.querySelector(".pj-tries")));
  assert.equal(r.saved.length, 0, "a try saves nothing");
});

test("N1 while the bad-run figure is worked out the sentence says so: never 'about  a month' or any empty figure", async () => {
  for (const [name, plan] of [["family", migrate(familyPlan(T))], ["Pat and Lee", household("patLee")]]) {
    // a figure nobody else draws, so the bad-run answer is not already known from another test in this file
    plan.retirement = { ...(plan.retirement ?? {}), spendingMonthly: 2345 + name.length };
    const r = await draw(plan, { rest: [], query: {} }, { wait: false });
    assert.ok(busy(r.root), `${name}: drawn while the check runs`);
    const hero = r.root.querySelector(".hero");
    const line = hero.all().find((e) => e.dataset?.waiting !== undefined && e.tagName === "P");
    assert.ok(line, `${name}: the waiting line`);
    // what a person sees: the words, not the invisible copy that holds the height
    const seen = line.children.filter((k) => k.dataset?.ghost === undefined).map((k) => k.textContent).join("");
    assert.ok(seen.endsWith(BAD_RUN_WAIT), `${name}: ${seen}`);
    assert.ok(line.querySelector("[data-ghost]")?.getAttribute("aria-hidden") === "true", "the copy is hidden from screen readers");
    const visible = hero.all().filter((e) => e.dataset?.ghost !== undefined).reduce((t, g) => t.replace(g.textContent, ""), hero.textContent);
    assert.doesNotMatch(visible, /about\s+a month|about\s+\.|pay about\s*$|\$\s|\(\s*\)/, name);
    for (let i = 0; i < 200 && busy(r.root); i++) await sleep(50);
    assert.match(line.textContent, /could pay (only )?about \$[\d,]+ a month/, `${name}: the figure lands in the same line`);
    assert.equal(line.style.display, "", "the line is a plain paragraph once filled");
  }
  assert.doesNotMatch(BAD_RUN_WAIT, /\$|about/, "the waiting words carry no figure");
});

test("C3P6 an empty plan and a plan with people but nothing owned: the shared first-steps block, one line of what the page is for", async () => {
  const e = await draw(migrate(emptyPlan()));
  const hero = e.root.querySelector(".hero");
  assert.equal(hero.querySelector("h1").textContent, "Will the money last?");
  assert.ok(hero.querySelector(".needs-block"), "needs.js's block");
  assert.match(hero.querySelector(".needs-head").textContent, /^This page needs 3 things first$/);
  assert.doesNotMatch(hero.textContent, /This page runs your plan year by year|It needs these first/, "not the old wall of words");
  const filled = hero.all().filter((x) => /\bbtn\b/.test(x.className ?? "") && !/secondary/.test(x.className ?? ""));
  assert.equal(filled.length, 1, "one filled button");
  assert.equal(filled[0].textContent, "Add the people in your home ›");
  assert.ok(hero.all().some((x) => x.tagName === "A" && x.getAttribute("href") === "#/retirement/projection?type=spending"), "what you spend is reachable from here");
  assert.ok(e.root.querySelector("details.pj-settings"), "the box where it is typed stays on this page");
  // people, nothing owned
  const p = household("sam");
  p.accounts = []; p.retirement = { ...(p.retirement ?? {}), contributions: [] };
  const plan = migrate(emptyPlan());
  plan.household = p.household;
  const r = await draw(plan);
  const h2 = r.root.querySelector(".hero");
  if (h2.querySelector(".needs-block")) {
    assert.match(h2.querySelector(".needs-head").textContent, /of 3 done$/);
    assert.equal(h2.all().filter((x) => /\bbtn\b/.test(x.className ?? "") && !/secondary/.test(x.className ?? "")).length, 1);
  } else assert.ok(h2.querySelector("h1"), "the plan can answer");
});

test("P10 the Social Security row: the sentence, then its two links as one group that wraps together", async () => {
  for (const [name, plan] of [["family", noSs(migrate(familyPlan(T)), 1)], ["Pat and Lee", noSs(household("patLee"), 1)], ["Sam", noSs(household("sam"), 0)]]) {
    const r = await draw(plan);
    const row = r.root.querySelector(".pj-ss");
    assert.ok(row, name);
    assert.match(row.querySelector(".pj-ss-say").textContent, /Social Security is not counted yet\.$/, name);
    const group = row.querySelector(".pj-ss-links");
    assert.deepEqual(group.children.map((k) => k.textContent.replace(/^.* won't/, "won't")), ["Add it ›", "won't get it"], name);
    const hero = r.root.querySelector(".hero");
    assert.ok(hero.children.indexOf(row) > hero.children.indexOf(hero.querySelector(".pj-real")), `${name}: under the answer`);
  }
  const css = (await draw(household("patLee"))).root.querySelector("style").textContent;
  assert.match(css, /\.pj-ss \.pj-ss-links \{ display: inline-flex; flex-wrap: wrap;/);
  assert.match(css, /\.pj-ss \.pj-ss-links > \* \{ white-space: nowrap; \}/, "a link never breaks inside itself");
});

test("P11 yearSpots: with a gap no two year labels sit closer than it, the last always stays; without one, today's rule", () => {
  const W = 360, padL = 40, padR = 8;
  for (const n of [3, 5, 8, 12, 17, 23, 24, 25, 29, 31, 40, 47, 63]) {
    const years = Array.from({ length: n }, (_, i) => 2026 + i);
    const x = (i) => padL + (i / Math.max(1, n - 1)) * (W - padL - padR);
    const step = Math.max(1, Math.round(n / 5));
    const old = years.map((_, i) => i).filter((i) => (i % step === 0 && x(i) < W - padR - 42) || i === n - 1);
    assert.deepEqual(yearSpots(years, x), old, `${n} years: unchanged without a gap`);
    const got = yearSpots(years, x, 40);
    assert.equal(got.at(-1), n - 1, `${n}: the last year stays`);
    const span = (i) => (i === n - 1 ? [x(i) - 26, x(i)] : i === 0 ? [x(i), x(i) + 26] : [x(i) - 13, x(i) + 13]);
    for (let k = 1; k < got.length; k++) assert.ok(span(got[k])[0] - span(got[k - 1])[1] >= 40, `${n}: ${years[got[k - 1]]} and ${years[got[k]]} too close`);
    assert.ok(got.length >= Math.min(3, old.length), `${n}: still labelled along the way`);
  }
});

test("P11 the page's picture asks for the gap; the retired couple's '2050 2054' no longer touch", async () => {
  const { retiredCouplePlan } = await import("../qa/fixtures/retired-couple-plan.mjs");
  const r = await draw(retiredCouplePlan());
  const labels = r.root.querySelector(".pj-real-pic svg").all().filter((e) => e.tagName === "text" && /^\d{4}$/.test(e.textContent)).map((e) => [Number(e.getAttribute("x")), e.getAttribute("text-anchor")]);
  const span = ([x, a]) => (a === "end" ? [x - 26, x] : a === "start" ? [x, x + 26] : [x - 13, x + 13]);
  for (let k = 1; k < labels.length; k++) assert.ok(span(labels[k])[0] - span(labels[k - 1])[1] >= 40, JSON.stringify(labels));
});

test("opening the page, trying a figure and letting it go change nothing in the plan", async () => {
  const r = await draw(household("patLee"));
  const hero = r.root.querySelector(".hero");
  hero.all().find((e) => e.dataset?.choice === "stop-at").all().find((e) => e.tagName === "BUTTON" && e.textContent === "62").click();
  hero.all().find((e) => e.tagName === "BUTTON" && e.textContent === "Back to my plan")?.click();
  assert.equal(r.saved.length, 0);
});
