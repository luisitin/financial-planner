// tests/uw-w4-side-business.test.mjs -- usability review 2026-11-26, findings p5-side-income-first-view,
// p5-side-vs-business, p5-business-retirement-words (and S17, S18, S19 on both pages).
// Side income with nothing typed and one side income opens on the tax to set aside, its own d.setAside figures (the
// Income page's amount); the not-ready card is a headline and at most 40 words; "More on this" rows name their pages.
// Small business: one filled button on its first view ("See when to pay the tax" when there is nothing to put on Income),
// "More on this" rows name their pages and never offer the hero's own way, and the SIMPLE IRA says the year.
// Over every ARCHETYPES base plan, every qa/fixtures/*-plan.mjs plan and the round 8 households, on two days.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { firstCard } from "../qa/first-view-lib.mjs";
import { openAll } from "../core/ui/more.js";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import * as round8 from "../qa/fixtures/round8-households.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import * as sideView from "../modules/career/side-income/view.js";
import * as bizView from "../modules/career/business/view.js";
import { compute as sideCompute } from "../modules/career/side-income/compute.js";
import { compute as bizCompute } from "../modules/career/business/compute.js";

const HERE = fileURLToPath(new URL("..", import.meta.url));
const DAYS = ["2026-11-26", "2026-12-07"];
const TITLES = Object.fromEntries(fs.readdirSync(path.join(HERE, "modules")).flatMap((g) => {
  const dir = path.join(HERE, "modules", g);
  if (!fs.statSync(dir).isDirectory()) return [];
  return fs.readdirSync(dir).filter((id) => fs.existsSync(path.join(dir, id, "module.js"))).map((id) => {
    const m = /title:\s*"([^"]+)"/.exec(fs.readFileSync(path.join(dir, id, "module.js"), "utf8"));
    return [`${g}/${id}`, m?.[1]];
  });
}));

async function plans(today) {
  const out = [];
  const dir = path.join(HERE, "qa", "fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `fixture ${f}:${name}`, plan: fn(today) });
  }
  for (const a of ARCHETYPES) out.push({ name: `${a.id}/base`, plan: a.build() });
  for (const [name, fn] of Object.entries(round8)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `round8 ${name}`, plan: fn() });
  out.push({ name: "empty plan", plan: emptyPlan() });
  return out.map((x) => ({ ...x, plan: migrate(structuredClone(x.plan)) }));
}
function draw(view, id, plan, today) {
  view._reset?.();
  const root = new FakeElement("main");
  const store = { get: () => plan, update: () => { throw new Error("drawing must not write"); } };
  view.render(root, { ui: { ...ui, uid: () => "new" }, fmt: { ...fmt, today: () => today }, plan, store, computeOf: () => null,
    route: { group: "career", id, rest: [], query: {} }, module: { group: "career", id } });
  return root;
}
const say = (el) => textOf(el).replace(/\s+/g, " ").trim();
const cls = (e) => String(e.className ?? "").split(/\s+/);
const shut = (e, root) => { for (let p = e.parentNode; p && p !== root; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open")) return true; return false; };
const hidden = (e) => { for (let p = e; p; p = p.parentNode) if (p.style?.display === "none") return true; return false; };
// a filled button a person sees: a button or a link drawn as a button, not outlined, not a chip, outside shut parts
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && cls(e).includes("btn")))
  && !cls(e).some((c) => ["secondary", "chip", "link", "notice-action", "small"].includes(c)) && !shut(e, root) && !hidden(e)).map(say);
const linkRows = (root) => { const card = root.all().find((e) => e.dataset?.links !== undefined); return card ? card.all().filter((e) => e.tagName === "A") : []; };
const money = (n) => fmt.money(Math.round(n), "USD");

for (const today of DAYS) {
  const ALL = await plans(today);
  test(`${today}: Side income: the hero's tax figures are d.setAside's; one filled button; More on this names its pages; the not-ready card is short`, () => {
    let taxHeroes = 0, notReady = 0;
    for (const { name, plan } of ALL) {
      const d = sideCompute(plan, { today });
      const root = draw(sideView, "side-income", plan, today);
      const hero = root.all().find((e) => cls(e).includes("hero"));
      assert.deepEqual(filled(root).length, 1, `${name}: ${filled(root).join(" | ")}`);
      const s = d.setAside;
      const nothing = d.ready && d.items.length === 1 && !d.items.some((it) => it.stats.n > 0) && s && !s.onAverage;
      if (nothing) {
        taxHeroes++;
        assert.equal(say(hero.querySelector("h1")), `Set aside about ${money(s.yearly / 12)} a month for tax from your ${money(d.items[0].monthly)}`, name);
        assert.ok(say(hero).includes(`That is about ${Math.round(s.rate * 100)}% of each payment, ${money(s.yearly)} a year.`), name);
        assert.ok(!say(root).includes("This income adds about"), `${name}: the year's tax is said once, in the hero`);
      }
      if (!d.ready) {
        notReady++;
        const fc = firstCard(root);
        assert.ok(fc.words <= 40, `${name}: ${fc.words} words under "${fc.heading}"`);
        assert.ok(!say(root).includes("comes in unevenly"), name);
      }
      const rows = linkRows(root);
      assert.equal(rows.length, d.ready ? 2 : 0, name);   // the not-ready card has its one way, Add it on Income
      for (const a of rows) assert.equal(say(a.querySelector(".d")), TITLES[a.getAttribute("href").replace(/^#\//, "")], `${name}: ${a.getAttribute("href")}`);
      assert.ok(say(root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "forms")).includes("so its figure can differ a little"), name);
    }
    assert.ok(taxHeroes >= 2, `${taxHeroes} households open on the tax`);
    assert.ok(notReady >= 3, `${notReady} households without side income`);
  });

  test(`${today}: Small business: one filled button; More on this names its pages and never the hero's own way; the SIMPLE IRA says the year`, () => {
    let toEstimated = 0;
    for (const { name, plan } of ALL) {
      const d = bizCompute(plan, { today });
      const root = draw(bizView, "business", plan, today);
      const f = filled(root);
      assert.equal(f.length, 1, `${name}: ${f.join(" | ")}`);
      const rows = linkRows(root);
      for (const a of rows) assert.equal(say(a.querySelector(".d")), TITLES[a.getAttribute("href").replace(/^#\//, "")], `${name}: ${a.getAttribute("href")}`);
      const heroGoes = root.all().find((e) => cls(e).includes("hero")).all().some((e) => e.tagName === "A" && e.getAttribute("href") === "#/taxes/estimated");
      if (heroGoes) { toEstimated++; assert.equal(f[0], "See when to pay the tax ›", name); }
      assert.equal(rows.some((a) => a.getAttribute("href") === "#/taxes/estimated"), !heroGoes, `${name}: Estimated payments is offered once`);
      assert.ok(!say(root).includes("too late now"), name);
      const simple = d.ready ? d.plans?.find((p) => p.key === "simple") : null;
      if (simple?.late && d.earned >= 0.5) assert.match(say(root), new RegExp(`SIMPLE IRA\\s*too late for ${d.year}`), name);
    }
    assert.ok(toEstimated >= 3, `${toEstimated} households`);
  });
}

test("Small business: who puts the money in, in a few words, under How this is worked out (not on the first view)", () => {
  const today = DAYS[0];
  const plan = migrate(familyPlan(today));
  const root = draw(bizView, "business", plan, today);
  const first = root.all().filter((e) => !shut(e, root) && e.dataset?.who !== undefined);
  assert.equal(first.length, 0, "never on the first view");
  openAll(root);   // the shut parts' bodies built as a tap builds them
  const t = say(root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how"));
  for (const w of ["SEP-IRA The business puts the money in.", "Solo 401(k) You and the business both put in.", "SIMPLE IRA A new one is set up by October 1 for that year."]) assert.ok(t.includes(w), w);
});

test("the family: Side income opens on $185 a month from $600; Small business's figure is its own (the pages are not made to agree here)", () => {
  const today = DAYS[0];
  const plan = migrate(familyPlan(today));
  const root = draw(sideView, "side-income", plan, today);
  assert.equal(say(root.all().find((e) => cls(e).includes("hero")).querySelector("h1")), "Set aside about $185 a month for tax from your $600");
  assert.ok(!say(root).includes("2,255"), "Small business's figure is never quoted on Side income");
});
