// tests/uy-y1-goals-agree.test.mjs -- usability batch uy, track y1 (2026-11-26 review: p5-goals-on-track-contradiction,
// p5-goals-short-vs-room, p5-goals-first-view, p5-goal-add-errors; kit j48, j70, j92). Goals and Goal prioritizer say one
// answer: (a) Goals never draws a "behind" pill under its on-track sentence; (b) when Goal prioritizer's money covers every
// dated goal, Goals says the plan has room (goalsBehind's need, the prioritizer's left-over, the same left-over on its tile)
// and "short" only when the money is short; Your plan then never says the money falls short; (c) "Use these amounts" then
// Goals: every goal the prioritizer put on time is "on track"; (d) one filled button on Goals in every household. Invented
// households only (qa/).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { renderPage, textOf, FakeElement } from "../qa/fixtures/fake-dom.mjs";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { money } from "../core/format.js";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import * as round8 from "../qa/fixtures/round8-households.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { compute as goalsOf, goalsRoom, roomWords, nearlyThere } from "../modules/goals/goals/compute.js";
import { compute as prioOf, monthlyToSet } from "../modules/goals/prioritizer/compute.js";
import { answerOf } from "../modules/goals/prioritizer/view.js";
import { compute as nbaOf } from "../modules/overview/next-best-action/compute.js";
import { goalsBehind } from "../modules/overview/alerts/compute.js";
import { compute as planOf } from "../modules/overview/plan/compute.js";

FakeElement.prototype.reset ??= function () {};
FakeElement.prototype.getBoundingClientRect ??= function () { return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }; };
FakeElement.prototype.scrollIntoView ??= function () {};

const HERE = fileURLToPath(new URL("..", import.meta.url));
const VIEW = (k) => new URL(`../modules/${k}/view.js`, import.meta.url).href;
const DAYS = ["2026-11-26", "2026-12-07"];
const computeOf = { "goals/prioritizer": prioOf, "overview/next-best-action": nbaOf, "goals/goals": goalsOf };

async function households(T) {
  const out = [];
  const dir = path.join(HERE, "qa", "fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `${f}:${name}`, plan: fn(T) });
  }
  for (const a of ARCHETYPES) out.push({ name: `${a.id}/base`, plan: a.build() });
  for (const [name, fn] of Object.entries(round8)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `round8 ${name}`, plan: fn() });
  // the family after "Use these amounts" (rounded up), and as the old page wrote it (Math.round: two goals cents short)
  const set = (round) => { const p = migrate(familyPlan(T)); const d = prioOf(p, { today: T }); for (const r of d.rows) p.goals.find((g) => g.id === r.id).monthly = round(r.allocated); return p; };
  out.push({ name: "family, amounts used", plan: set(monthlyToSet) }, { name: "family, amounts rounded", plan: set(Math.round) });
  return out.map((x) => ({ ...x, plan: migrate(structuredClone(x.plan)) }));
}

const answerEl = (root) => root.all().find((e) => e.tagName === "P" && /\bgoals-answer\b/.test(e.className || ""));
const pills = (root) => root.all().filter((e) => e.tagName === "SPAN" && /\bpill\b/.test(e.className || "")).map((e) => textOf(e));
const shut = (el) => { for (let p = el.parentNode; p; p = p.parentNode) if (p.tagName === "DETAILS" && !p.open) return true; return false; };
const filled = (root) => root.all().filter((e) => !shut(e) && ((e.tagName === "A" && /\bbtn\b/.test(e.className || "") && !/\bsecondary\b/.test(e.className || ""))
  || (e.tagName === "BUTTON" && !/\b(secondary|danger|chip|link)\b/.test(e.className || ""))));

for (const T of DAYS) {
  test(`Goals and Goal prioritizer agree in every household (${T})`, async () => {
    let room = 0, short = 0, onTrack = 0;
    for (const { name, plan } of await households(T)) {
      const d = goalsOf(plan, { today: T });
      const g = await renderPage(VIEW("goals/goals"), plan, T, { computeOf });
      // (d) one filled button on the first view
      assert.equal(filled(g.root).length, 1, `${name}: one filled button (${filled(g.root).map((e) => textOf(e)).join(" | ")})`);
      if (!d.count) continue;
      const nba = nbaOf(plan, { today: T }), gb = goalsBehind(d, { nba, today: T }), pr = prioOf(plan, { today: T });
      const said = textOf(answerEl(g.root) ?? new FakeElement("p"));
      // (a) never a "behind" pill under the on-track sentence
      if (/is on track|are on track/.test(said)) { onTrack++; assert.ok(!pills(g.root).includes("behind"), `${name}: ${pills(g.root).join(", ")}`); }
      // (b) room only where the money covers it; the old sentence otherwise
      const r = goalsRoom(gb, pr);
      if (r?.fits) {
        room++;
        assert.ok(said.startsWith(roomWords(gb, r, d.goals, money).lead), `${name}: ${said}`);
        assert.ok(said.includes(money(gb.need)), name);
        if (pr.leftover >= 0.5) {
          assert.ok(textOf(g.root).includes(`about ${money(pr.leftover)}`), `${name}: the left-over`);
          const p = await renderPage(VIEW("goals/prioritizer"), plan, T, { computeOf });
          assert.match(textOf(p.root).replace(/​/g, ""), new RegExp(`${money(Math.round(pr.leftover)).replace(/[$]/g, "\\$")}\\s*Left after every goal`), name);
        }
        assert.doesNotMatch(said, /short/, name);
        // Your plan never says the money falls short of the goals
        const yp = planOf(plan, { today: T });
        assert.doesNotMatch(JSON.stringify(yp), /falls short|short of what/, name);
      } else if (gb.behind.length && gb.need >= 0.5) {
        short++;
        assert.match(said, /^(You are about \$[\d,]+ a month short of what|Nothing goes into )/, `${name}: ${said}`);
        assert.match(textOf(g.root), /To close the gap, put more in, give a goal a later date or lower its amount\./, name);
      }
      // a goal cents short is never drawn amber
      for (const x of d.goals.filter(nearlyThere)) assert.ok(x.monthly > 0, name);
    }
    assert.ok(room > 0 && short > 0 && onTrack > 0, `each state is met: room ${room}, short ${short}, on track ${onTrack}`);
  });
}

test("the invented family at 2026-12-07: room for it, the same $1,239 on both pages, one filled way on", async () => {
  const T = "2026-12-07";
  const plan = migrate(familyPlan(T));
  const g = await renderPage(VIEW("goals/goals"), plan, T, { computeOf });
  assert.equal(textOf(answerEl(g.root)), "3 of your 4 goals need about $1,897 a month more than goes in now, and your plan has room for it.");
  assert.equal(answerEl(g.root).getAttribute("data-tone"), "");
  const t = textOf(g.root);
  assert.match(t, /After every goal gets what it needs, about \$1,239 a month is still left\./);
  assert.doesNotMatch(t, /To close the gap/);
  const go = filled(g.root);
  assert.equal(go.length, 1);
  assert.equal(textOf(go[0]), "See which goal to fund first on Goal prioritizer ›");
  assert.equal(go[0].getAttribute("href"), "#/goals/prioritizer");
  assert.match(t, /Saving for Japan trip starts in January, once the emergency fund has one month in it\./);
  const p = await renderPage(VIEW("goals/prioritizer"), plan, T, { computeOf });
  assert.match(textOf(p.root).replace(/​/g, ""), /\$1,239\s*Left after every goal/);
  assert.equal(g.saved.length + p.saved.length, 0, "drawing writes nothing");
});

test("(c) tap Use these amounts, then Goals: every goal on time is on track, and the prioritizer says they already use them", async () => {
  for (const T of DAYS) {
    const plan = migrate(familyPlan(T));
    const p = await renderPage(VIEW("goals/prioritizer"), plan, T, { computeOf });
    const use = p.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Use these amounts");
    assert.ok(use, "the button is drawn");
    use.click();
    assert.equal(p.saved.length, 1, "one change");
    const after = p.saved[0];
    const before = prioOf(plan, { today: T });
    for (const r of before.rows) assert.equal(after.goals.find((x) => x.id === r.id).monthly, monthlyToSet(r.allocated));
    const g = await renderPage(VIEW("goals/goals"), after, T, { computeOf });
    assert.equal(textOf(answerEl(g.root)), "Every goal is on track: what you put in each month gets each one there on time.");
    const d = goalsOf(after, { today: T });
    for (const r of before.rows.filter((x) => x.onTime)) assert.equal(d.goals.find((x) => x.id === r.id).status, "on track", `${T}: ${r.name}`);
    assert.deepEqual(pills(g.root).filter((x) => x === "on track").length, before.rows.filter((x) => x.onTime).length);
    assert.ok(!pills(g.root).includes("behind"));
    const go = filled(g.root);
    assert.equal(go.length, 1); assert.equal(textOf(go[0]), "See which goal comes first ›");
    const p2 = await renderPage(VIEW("goals/prioritizer"), after, T, { computeOf });
    assert.match(textOf(p2.root), /Your goals already use these amounts\./);
    assert.equal(answerOf(prioOf(after, { today: T })).title, "Your goals are on track");
  }
});

test("all reached: a filled link to What to do with spare money; the empty Goals keeps its form open", async () => {
  const T = "2026-12-07";
  const p = emptyPlan(); p.goals = [{ id: "a", name: "New sofa", target: 1000, saved: 1000, priority: 2, fundedBy: [], monthly: 0 }];
  const g = await renderPage(VIEW("goals/goals"), p, T, { computeOf });
  assert.equal(textOf(answerEl(g.root)), "You have reached New sofa.");
  const go = filled(g.root);
  assert.equal(go.length, 1);
  assert.equal(textOf(go[0]), "See What to do with spare money ›");
  assert.equal(go[0].getAttribute("href"), "#/overview/next-best-action");
  const e = await renderPage(VIEW("goals/goals"), emptyPlan(), T, { computeOf });
  const t = textOf(e.root);
  assert.match(t, /What are you saving for\?/);
  assert.match(t, /A goal is an amount by a date\. The plan tells you what to put aside each month and whether you are on track\./);
  assert.match(t, /A good first goal: an emergency fund of three to six months of must-pay bills\./);
  assert.match(t, /An emergency fund, a home, a car, a trip or college\./);
  assert.match(t, /Add a date to see what to put in each month\./);
  assert.ok(e.root.all().some((x) => x.tagName === "FORM"), "the form is open");
});

test("Goal prioritizer: More on this is two questions with their pages' names, last on the page; the Goals button stays", async () => {
  const T = "2026-12-07";
  const p = await renderPage(VIEW("goals/prioritizer"), migrate(familyPlan(T)), T, { computeOf });
  const gp = p.root.all().find((e) => /\bgp-root\b/.test(e.className || ""));
  const kids = gp.childNodes.filter((x) => x instanceof FakeElement);
  const last = kids.at(-1);
  assert.equal(last.dataset?.links, "");
  assert.equal(textOf(last).replace(/\s+/g, " ").trim(), "More on this Where should what is left go? What to do with spare money › What do we spend? Expenses ›");
  assert.ok(p.root.all().some((e) => e.tagName === "A" && e.getAttribute("href") === "#/goals/goals" && textOf(e) === "Goals" && /secondary/.test(e.className)));
});

test("Goal prioritizer's list shows the amount 'Use these amounts' writes (whole dollars, rounded up), never a dollar less", async () => {
  const T = "2026-12-07";
  const plan = migrate(familyPlan(T));
  const d = prioOf(plan, { today: T });
  const p = await renderPage(VIEW("goals/prioritizer"), plan, T, { computeOf });
  const shown = p.root.all().filter((e) => e.classList?.contains("gp-v")).map((e) => textOf(e).replace(/​/g, "").replace(/\s*a month$/, "").trim());
  assert.deepEqual(shown, d.rows.map((r) => money(monthlyToSet(r.allocated))));
  assert.ok(d.rows.some((r) => monthlyToSet(r.allocated) !== Math.round(r.allocated)), "the family has an amount that rounds down, so this test would catch the old column");
});
