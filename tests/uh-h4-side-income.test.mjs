// tests/uh-h4-side-income.test.mjs -- usability review 2026-11-26, finding p5-side-income-open-12: Side income opened on
// twelve empty boxes before any answer. Now the answer comes first ("Count on $600 a month."), and with no month typed the
// card asks how the money comes in (two chips) with one box, "A usual month", whose Save writes the twelve months the page
// already reads (no new field), says so in a green line and can be undone. The twelve boxes wait shut in "The last 12 months".
//
// Invariance: compute() moves no figure. Over the same invented households as tests/ua-a2-invariance.test.mjs (every
// qa/fixtures/*-plan.mjs plan, the 14 households, the phone-built ones, round 8, the Get started personas, the empty plan),
// each as it is, with twelve uneven months typed for each side income, and with the quick way's twelve months, the whole
// compute() output is checked against digests written down from commit 94c4294 (before this change; compute() there is the
// same code, this change only appends the pure helper sameEachMonth). To write them down again from another checkout:
//   UH_H4_ROOT=<that checkout> UH_H4_PRINT=1 node --test tests/uh-h4-side-income.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import * as phone from "../qa/fixtures/phone-households.mjs";
import * as round8 from "../qa/fixtures/round8-households.mjs";
import * as personas from "../qa/fixtures/setup-personas.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { compute, lastMonths, saveMonths, sameEachMonth } from "../modules/career/side-income/compute.js";

const HERE = fileURLToPath(new URL("..", import.meta.url));
const ROOT = process.env.UH_H4_PRINT && process.env.UH_H4_ROOT ? process.env.UH_H4_ROOT : HERE;
const T = "2026-11-26";
const FILE = new URL("./uh-h4-invariance.json", import.meta.url);
const VALS = [450, 900, 0, 600, 1200, 300, 700, 650, 0, 800, 1500, 500];

async function plans() {
  const out = [];
  const dir = path.join(HERE, "qa", "fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `fixture ${f}:${name}`, plan: fn(T) });
  }
  for (const a of ARCHETYPES) out.push({ name: `${a.id}/base`, plan: a.build() });
  for (const [name, fn] of Object.entries(phone)) if (typeof fn === "function") out.push({ name: `phone ${name}`, plan: fn() });
  for (const [name, fn] of Object.entries(round8)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `round8 ${name}`, plan: fn() });
  for (const n of ["sam", "jordan", "patLee", "ruth"]) out.push({ name: `persona ${n}`, plan: personas.finishSetup(n, personas[n](T), T) });
  out.push({ name: "empty plan", plan: emptyPlan() });
  return out.map((x) => ({ ...x, plan: migrate(structuredClone(x.plan)) }));
}
// each plan as it is, with uneven months typed for each side income, and with one usual month in all twelve
function variants(plan, mod) {
  const ms = lastMonths(T);
  const items = (() => { try { return mod.compute(structuredClone(plan), { today: T }).items ?? []; } catch { return []; } })();
  const typed = structuredClone(plan), same = structuredClone(plan);
  items.forEach((it, k) => {
    saveMonths(typed, it, Object.fromEntries(ms.map((m, i) => [m, VALS[(i + k) % 12]])));
    saveMonths(same, it, Object.fromEntries(ms.map((m) => [m, 600 + 100 * k])));
  });
  return { asIs: plan, typed, same };
}
const digest = (v) => crypto.createHash("sha256").update(JSON.stringify(v) ?? "undefined").digest("base64url").slice(0, 22);
const run = (fn) => { try { return fn(); } catch (e) { return { threw: String(e.message) }; } };
const mod = await import(pathToFileURL(path.join(ROOT, "modules/career/side-income/compute.js")).href);
const ALL = await plans();
// (usability batch uy, track y4, 2026-12-07: the state part is now the rate on the profit less half the self-employment tax; tests/uy-y4-fields-back.mjs puts the old state part back before the digest)
const { y4FieldsBack } = await import("./uy-y4-fields-back.mjs");
const figures = (plan) => Object.fromEntries(Object.entries(variants(plan, mod)).map(([k, p]) => [k, y4FieldsBack("career/side-income", run(() => mod.compute(structuredClone(p), { today: T })), p, T)]));

if (process.env.UH_H4_PRINT) {
  const json = { note: "digests of career/side-income compute() before finding p5-side-income-open-12 (commit 94c4294); tests/uh-h4-side-income.test.mjs says how to write them again", today: T, plans: {} };
  for (const { name, plan } of ALL) json.plans[name] = Object.fromEntries(Object.entries(figures(plan)).map(([k, v]) => [k, digest(v)]));
  fs.writeFileSync(FILE, JSON.stringify(json, null, 1) + "\n");
  test("digests written", () => {});
} else {
  test("invariance: Side income's compute() says what it said before, for every invented household, typed months or not", () => {
    const before = JSON.parse(fs.readFileSync(FILE, "utf8"));
    assert.deepEqual(ALL.map((x) => x.name), Object.keys(before.plans));
    let answered = 0;
    for (const { name, plan } of ALL) {
      const now = figures(plan);
      for (const k of ["asIs", "typed", "same"]) {
        assert.ok(!now[k]?.threw, `${name} ${k} threw ${now[k]?.threw}`);
        assert.equal(digest(now[k]), before.plans[name][k], `${name}: ${k} moved`);
        if (k !== "asIs" && now[k].items?.some((it) => it.enough)) answered++;
      }
    }
    assert.ok(answered >= 8, `${answered} outputs with a month to count on`);
  });
}

test("sameEachMonth: the usual month in each of the twelve, and the figures it gives are those of twelve boxes typed alike", () => {
  const ms = lastMonths(T);
  assert.deepEqual(sameEachMonth(ms, 600), Object.fromEntries(ms.map((m) => [m, 600])));
  assert.deepEqual(sameEachMonth(ms, "600"), Object.fromEntries(ms.map((m) => [m, 600])));
  for (const bad of [null, "", -5, "abc", undefined]) assert.deepEqual(sameEachMonth(ms, bad), {}, String(bad));
  assert.deepEqual(sameEachMonth(ms, 0), Object.fromEntries(ms.map((m) => [m, 0])), "0 is an answer: nothing comes");
  const p = migrate(familyPlan(T));
  const it = compute(p, { today: T }).items[0];
  const a = structuredClone(p), b = structuredClone(p);
  saveMonths(a, it, sameEachMonth(ms, 600));
  saveMonths(b, it, Object.fromEntries(ms.map((m) => [m, 600])));
  assert.deepEqual(a, b);
  const d = compute(a, { today: T }).items[0];
  assert.equal(d.countOn, 600); assert.equal(d.stats.average, 600); assert.equal(d.stats.cushion, 0); assert.equal(d.stats.reached, 12);
});

// ---------------------------------------------------------------- the page, drawn under the fake DOM
async function livePage(plan0, today = T) {
  const { FakeElement, textOf } = await import("../qa/fixtures/fake-dom.mjs");
  const ui = await import("../core/ui/dom.js");
  const fmt = await import("../core/format.js");
  const view = await import("../modules/career/side-income/view.js");
  view._reset();
  let cur = migrate(structuredClone(plan0));
  const page = { saves: 0, root: null };
  const store = { get: () => cur, update: (fn) => { const d = structuredClone(cur); fn(d); cur = d; page.saves++; } };
  page.draw = () => { page.root = new FakeElement("main"); view.render(page.root, { ui, fmt: { ...fmt, today: () => today }, plan: cur, route: { group: "career", id: "side-income", rest: [], query: {} }, module: { group: "career", id: "side-income" }, store }); return page; };
  page.plan = () => cur;
  page.part = (id) => page.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === id);
  page.text = (el = page.root) => textOf(el).replace(/\s+/g, " ").trim();
  page.button = (words) => page.root.all().find((e) => e.tagName === "BUTTON" && page.text(e) === words);
  return page.draw();
}
const filled = (page) => page.root.all().filter((e) => e.tagName === "BUTTON" && !(e.className ?? "").split(" ").some((c) => ["secondary", "chip", "link", "notice-action"].includes(c))
  && e.closest?.("details") === null && !hidden(e)).map((e) => page.text(e));
const hidden = (e) => { for (let x = e; x; x = x.parentNode) if (x.style?.display === "none") return true; return false; };

test("nothing typed: one sentence of what to do first, no zeros; two chips and one box before the twelve boxes, which wait shut", async () => {
  const fmt = await import("../core/format.js");
  const page = await livePage(familyPlan(T));
  const hero = page.root.all().find((e) => (e.className ?? "").includes("hero"));
  // the tax to set aside first now (p5-side-income-first-view, uw-w4); still one sentence of what to do first, no zeros
  assert.equal(page.text(hero), "Set aside about $185 a month for tax from your $600 That is about 31% of each payment, $2,225 a year. Say below how it comes in to see what to count on each month.");
  assert.ok(!/\$0\b/.test(page.text(hero)));
  const card = page.root.all().find((e) => e.tagName === "SECTION" && page.text(e).startsWith("Weekend photography"));
  assert.ok(page.text(card).startsWith(`Weekend photography The Income page counts ${fmt.money(600, "USD")} a month. How does it come in? About the same each month Up and down A usual month`));
  const chips = card.all().filter((e) => (e.className ?? "").split(" ").includes("chip"));
  assert.deepEqual(chips.map((c) => [page.text(c), c.getAttribute("aria-pressed")]), [["About the same each month", "true"], ["Up and down", "false"]]);
  assert.equal(page.part("months-i-side").hasAttribute("open"), false);
  assert.equal(page.text(page.part("months-i-side").querySelector("summary")), "The last 12 months none typed ›");
  assert.deepEqual(filled(page), ["Use it for each month"], "one filled button: the quick way's Save");
  // a chip, and opening or closing the twelve boxes, change nothing in the plan
  const before = JSON.stringify(page.plan());
  chips[1].dispatch("click");
  assert.equal(chips[1].getAttribute("aria-pressed"), "true"); assert.equal(chips[0].getAttribute("aria-pressed"), "false");
  assert.ok(hidden(page.root.querySelector('[name="usual"]')), "Up and down: the box goes");
  assert.deepEqual(filled(page), [], "no filled button while the months are the way on");
  const ask = page.button("Type each month"); assert.ok(ask && !hidden(ask));
  ask.dispatch("click");
  assert.equal(page.part("months-i-side").open, true, "Type each month opens the twelve boxes");
  page.part("months-i-side").open = false; page.part("months-i-side").dispatch?.("toggle");
  chips[0].dispatch("click");
  assert.ok(!hidden(page.root.querySelector('[name="usual"]')));
  assert.equal(JSON.stringify(page.plan()), before); assert.equal(page.saves, 0);
});

test("the quick way: one Save writes the twelve months the page reads, says so in green, the answer comes first, Undo puts it back", async () => {
  const fmt = await import("../core/format.js");
  const page = await livePage(familyPlan(T));
  const box = page.root.querySelector('[name="usual"]');
  box.value = "600"; box.dispatch("input"); box.dispatch("change");
  box.closest("form").dispatch("submit");
  assert.equal(page.saves, 1);
  const want = migrate(familyPlan(T)); saveMonths(want, compute(want, { today: T }).items[0], Object.fromEntries(lastMonths(T).map((m) => [m, 600])));
  assert.deepEqual(page.plan().whatIfs.sideIncome, want.whatIfs.sideIncome, "exactly the months twelve boxes typed alike would save; no new field");
  assert.deepEqual(Object.keys(page.plan()).sort(), Object.keys(want).sort());
  page.draw();
  const hero = page.root.all().find((e) => (e.className ?? "").includes("hero"));
  assert.equal(page.text(hero), `Count on ${fmt.money(600, "USD")} a month. Pay that jumps around is safer to plan at a low month. At least that came in during 12 of the 12 months typed.`);
  const si = page.root.all().find((e) => (e.className ?? "").split(" ").includes("si-root"));
  assert.equal([...si.children].find((c) => c.tagName !== "STYLE"), hero, "the answer is the first line");
  const line = page.root.all().find((e) => (e.className ?? "").includes("notice") && (e.className ?? "").includes("ok"));
  assert.ok(page.text(line).startsWith(`Weekend photography: ${fmt.money(600, "USD")} put in each of the last 12 months. Change any month under "The last 12 months".`));
  assert.equal(page.text(page.part("months-i-side").querySelector("summary")), "The last 12 months 12 months typed ›");
  assert.ok(!page.root.querySelector('[name="usual"]'), "with months typed the quick way goes; the twelve boxes hold them");
  const undo = line.all().find((e) => e.tagName === "BUTTON" && page.text(e) === "Undo");
  undo.dispatch("click");
  assert.equal(page.saves, 2);
  assert.deepEqual(page.plan().whatIfs?.sideIncome?.["i-side"]?.months ?? {}, migrate(familyPlan(T)).whatIfs?.sideIncome?.["i-side"]?.months ?? {}, "back as it was");
  page.draw();
  assert.ok(page.text().includes("Weekend photography: back as it was, no month typed."));
  assert.ok(page.root.querySelector('[name="usual"]'), "the quick way is back");
});

test("months typed one by one: the answer first in plain words, the same figures as before, and every way on still one tap away", async () => {
  const fmt = await import("../core/format.js");
  const p = familyPlan(T); const ms = lastMonths(T);
  p.whatIfs = { sideIncome: { "i-side": { months: Object.fromEntries(ms.map((m, i) => [m, VALS[i]])) } } };
  const page = await livePage(p);
  const d = compute(migrate(structuredClone(p)), { today: T }).items[0];
  const hero = page.root.all().find((e) => (e.className ?? "").includes("hero"));
  assert.equal(page.text(hero), `Count on ${fmt.money(Math.round(d.countOn), "USD")} a month. Pay that jumps around is safer to plan at a low month. At least that came in during ${d.stats.reached} of the 12 months typed.`);
  // what the page could do before: count on the careful figure, the twelve boxes, the forms, the links
  assert.ok(page.button(`Count on ${fmt.money(Math.round(d.countOn), "USD")} a month`));
  assert.ok(page.part("months-i-side") && page.part("forms"));
  assert.ok(page.text().includes(`Average`) && page.text().includes(fmt.money(Math.round(d.stats.average), "USD")));
  assert.equal(page.text(page.part("months-i-side").querySelector("summary")), "The last 12 months 12 months typed ›");
  // two side incomes: the hero adds them up and names where from; each card keeps its own month to count on
  const two = structuredClone(p);
  two.income.push({ ...two.income.find((x) => x.id === "i-side"), id: "i-side2", name: "Tutoring" });
  two.whatIfs.sideIncome["i-side2"] = { months: Object.fromEntries(ms.map((m) => [m, 300])) };
  const page2 = await livePage(two);
  const h2 = page2.root.all().find((e) => (e.className ?? "").includes("hero"));
  assert.ok(page2.text(h2).startsWith(`Count on ${fmt.money(Math.round(d.countOn) + 300, "USD")} a month from your side income.`), page2.text(h2));
  assert.equal(page2.root.all().filter((e) => (e.className ?? "").split(" ").includes("stat") && page2.text(e).includes("Count on")).length, 2);
});
