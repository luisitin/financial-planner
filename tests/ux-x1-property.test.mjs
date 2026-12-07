// tests/ux-x1-property.test.mjs -- batch ux track x1 (usability review 2026-11-26, p10-01, p10-02, p10-03): Auto, home,
// umbrella opens on its answer, "A lawsuit could reach $X more than your insurance covers", with no tiles; the liability
// check's arithmetic is in "How this is worked out"; "Policy terms" is an item part; an empty plan gets no renters check.
// Invented households only (qa/).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { renderPage, textOf, FakeElement } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import { compute, HOME_LIABILITY_DEFAULT } from "../modules/insurance/property/compute.js";
import { money as fmtMoney } from "../core/format.js";

FakeElement.prototype.getBoundingClientRect ??= () => ({ top: 100, bottom: 200 });
FakeElement.prototype.scrollIntoView ??= () => {};
globalThis.window ??= { innerHeight: 844 };

const T = "2026-11-26";
const URL_ = new URL("../modules/insurance/property/view.js", import.meta.url).href;
const money = (n) => fmtMoney(Math.round(n), "USD");
const CAR = { id: "car", name: "Car", kind: "auto", benefit: 100000, premium: 600, period: "annual" };
const HOME = { id: "home", name: "Homeowners", kind: "home", benefit: 410000, premium: 2160, period: "annual" };
const fam = (policies) => { const p = migrate(familyPlan(T)); p.insurance = { policies }; return p; };
const shut = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open")) return true; return false; };
const filled = (root) => root.all().filter((e) => ((e.tagName === "A" && e.classList.contains("btn") && !e.classList.contains("secondary"))
  || (e.tagName === "BUTTON" && e.getAttribute("type") === "submit")) && !shut(e)).map((e) => textOf(e).trim());
const firstCard = (root) => root.all().find((e) => e.classList?.contains("card"));
const h1Of = (root) => textOf(root.all().find((e) => e.tagName === "H1")).trim();
const words = (s) => s.trim().split(/\s+/).filter(Boolean).length;
const ledeWords = (root) => words(textOf(firstCard(root).all().find((e) => e.tagName === "P")));
const checksCard = (root) => root.all().find((e) => e.classList?.contains("card") && /^The checks/.test(textOf(e).trim())) ?? null;
const partOf = (root, id) => root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === id) ?? null;

test("(a) the empty plan: the hero as before, one filled button, no 'The checks' card (nothing says where anyone lives)", async () => {
  const r = await renderPage(URL_, emptyPlan(), T);
  assert.equal(h1Of(r.root), "Your home, your car, a lawsuit");
  assert.deepEqual(filled(r.root), ["Add your policies"]);
  assert.equal(checksCard(r.root), null);
  assert.doesNotMatch(textOf(r.root), /renters/i);
  // compute still suggests it (module.test.mjs pins that): only the view leaves it out
  assert.ok(compute(emptyPlan(), { today: T }).checks.some((c) => c.id === "renters"));
});

test("(b) the family with a $100,000 car policy and a home policy with no liability limit: the gap is the headline", async () => {
  const plan = fam([CAR, HOME]);
  const d = compute(plan, { today: T });
  const r = await renderPage(URL_, plan, T);
  assert.equal(h1Of(r.root), `A lawsuit could reach ${money(d.uncovered)} more than your insurance covers`);
  assert.equal(money(d.uncovered), "$28,100");
  const card = firstCard(r.root);
  assert.ok(card.classList.contains("hero"));
  assert.equal(card.all().filter((e) => e.classList?.contains("stat")).length, 0, "no tiles");
  assert.match(textOf(card), /It could reach \$128,100, your net worth outside retirement accounts; your liability coverage is \$100,000, the lower of car and home\. The home policy's limit is taken as \$100,000 until you enter it under Policy terms\./);
  assert.equal(HOME_LIABILITY_DEFAULT, 100000);
  assert.ok(ledeWords(r.root) <= 40, `${ledeWords(r.root)} words`);
  assert.equal(filled(r.root).length, 1);
  // the liability check is the headline: not in the list, its words whole in "How this is worked out"
  const liab = d.checks.find((c) => c.id === "liability");
  assert.doesNotMatch(textOf(checksCard(r.root)), new RegExp(liab.title.replace(/[$.]/g, "\\$&")));
  const how = partOf(r.root, "how");
  assert.ok(how && !how.hasAttribute("open"));
  assert.match(textOf(how), /How this is worked out net worth and limits/);
  assert.ok(textOf(how).includes(liab.text), "compute's liability text word for word");
  // the suggestion row is still there when compute makes one; the list keeps compute's order
  const listed = d.checks.filter((c) => c.id !== "liability").map((c) => c.title);
  let at = -1;
  const list = textOf(checksCard(r.root)).toLowerCase();
  for (const t of listed) { const i = list.indexOf(t.toLowerCase()); assert.ok(i > at, t); at = i; }
  assert.match(textOf(checksCard(r.root)), /Worth adding: an umbrella policy of \$1,000,000/);
});

test("(c) an umbrella large enough that nothing is left over: the covered headline", async () => {
  const plan = fam([CAR, HOME, { id: "u", name: "Umbrella", kind: "umbrella", benefit: 1000000, premium: 300, period: "annual" }]);
  const d = compute(plan, { today: T });
  assert.equal(d.uncovered, 0);
  const r = await renderPage(URL_, plan, T);
  assert.equal(h1Of(r.root), "Your liability coverage is enough for what a lawsuit could reach");
  assert.match(textOf(firstCard(r.root)), new RegExp(`your liability coverage is \\${money(d.liabilityCover)}`));
  assert.ok(ledeWords(r.root) <= 40);
  assert.equal(filled(r.root).length, 1);
});

test("(d) only an umbrella on file: no '$0 of coverage', the headline names what a lawsuit could reach", async () => {
  const plan = fam([{ id: "u", name: "Umbrella", kind: "umbrella", benefit: 1000000, premium: 300, period: "annual" }]);
  const d = compute(plan, { today: T });
  assert.equal(d.liabilityCover, 0);
  const r = await renderPage(URL_, plan, T);
  assert.equal(h1Of(r.root), `A lawsuit could reach ${money(d.exposed)}; no car or home policy is on file`);
  assert.match(textOf(firstCard(r.root)), /Add the car or home policy, so this page can check what stands in the way\./);
  assert.doesNotMatch(textOf(firstCard(r.root)), /\$0\b/);
  assert.equal(filled(r.root).length, 1);
  assert.equal(partOf(r.root, "how"), null, "no liability check, no 'How this is worked out'");
});

test("(e) 'Policy terms' is an item part: a short status, a Save writes only its terms and leaves it shut, opening writes nothing", async () => {
  const plan = fam([CAR, HOME]);
  const r = await renderPage(URL_, plan, T);
  const terms = partOf(r.root, "terms");
  assert.ok(terms, "a part"); assert.equal(terms.dataset.kind, "item");
  const status = textOf(terms.all().find((e) => e.classList?.contains("fold-status"))).trim();
  assert.equal(status, "home figures blank"); assert.ok(status.length <= 20);
  assert.equal(r.root.all().filter((e) => e.tagName === "DETAILS" && e.dataset?.part === undefined).length, 0, "no <details> by hand");
  // opening it writes nothing
  terms.setAttribute("open", ""); terms.dispatch?.("toggle");
  assert.equal(r.saved.length, 0);
  const box = terms.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "liability");
  box.value = "300000";
  box.closest("form").dispatch("submit");
  assert.equal(r.saved.length, 1);
  const after = r.saved[0], before = migrate(structuredClone(plan));
  const h = after.insurance.policies.find((x) => x.id === "home");
  assert.equal(h.liability, 300000);
  const { liability, rebuildCost, deductible, ...rest } = h;
  const { liability: _l, rebuildCost: _r, deductible: _d, ...restBefore } = before.insurance.policies.find((x) => x.id === "home");
  assert.deepEqual(rest, restBefore);
  assert.deepEqual(after.insurance.policies.find((x) => x.id === "car"), before.insurance.policies.find((x) => x.id === "car"));
  const { insurance: _a, ...o1 } = after, { insurance: _b, ...o2 } = before;
  assert.deepEqual(o1, o2, "nothing outside the policies changed");
  const again = await renderPage(URL_, after, T);
  assert.ok(!partOf(again.root, "terms").hasAttribute("open"), "shut after a Save");
});

test("(f) every household in qa/fixtures and the base plans of qa/households draws, and its figures are compute's", async () => {
  const ROOT = fileURLToPath(new URL("..", import.meta.url));
  const out = [];
  const dir = path.join(ROOT, "qa", "fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name, plan: fn(T) });
  }
  for (const a of ARCHETYPES) out.push({ name: `${a.id}/base`, plan: a.build() });
  out.push({ name: "empty", plan: emptyPlan() });
  for (const { name, plan: raw } of out) {
    for (const policies of [null, [CAR, HOME]]) {
      const plan = migrate(structuredClone(raw));
      if (policies) plan.insurance = { policies: structuredClone(policies) };
      const d = compute(plan, { today: T });
      const r = await renderPage(URL_, plan, T);
      const t = textOf(r.root);
      assert.equal(filled(r.root).length, 1, `${name}: one filled button`);
      if (d.hasAny && d.auto) {
        assert.ok(h1Of(r.root).includes(d.uncovered > 0.5 ? money(d.uncovered) : "enough"), `${name}: ${h1Of(r.root)}`);
        assert.ok(t.includes(money(d.exposed)) && t.includes(money(d.liabilityCover)), `${name}: the lede's figures`);
        assert.ok(ledeWords(r.root) <= 40, `${name}: ${ledeWords(r.root)} words`);
      }
    }
  }
});

test("(g) a policy on a plan with no account and no person: the renters check the list leaves out is never the filled button", async () => {
  const p = emptyPlan(); p.insurance = { policies: [CAR] };
  // compute leads with the renters gap for this plan; the view shows neither the row nor a button for it
  assert.ok(compute(p, { today: T }).checks.some((c) => c.id === "renters" && c.ok === false));
  const r = await renderPage(URL_, p, T);
  assert.doesNotMatch(textOf(r.root), /renters/i);
  const f = filled(r.root);
  assert.equal(f.length, 1);
  assert.doesNotMatch(f[0], /renters/i);
});
