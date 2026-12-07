// tests/ux-x4-estate-beneficiaries.test.mjs -- usability review 2026-11-26, job ux-x4 (p10-13, j52): Beneficiary audit's
// sentence splits out the retirement accounts, which follow each plan's own rule (the two halves add up to compute's sum);
// the empty first card in one sentence; a row's date box starts empty with an "I checked today" chip. View only.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { emptyPlan } from "../core/schema/migrate.js";
import { firstCard, isFilled, unseen } from "../qa/first-view-lib.mjs";
import { compute as named } from "../modules/estate/beneficiaries/compute.js";
import { ledeOf, retirementUnnamed } from "../modules/estate/beneficiaries/view.js";

const TODAY = "2026-11-26";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BEN = new URL("../modules/estate/beneficiaries/view.js", import.meta.url);
const all = (el) => [el, ...el.all()];
const hero = (root) => all(root).find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className));
const filled = (root) => all(root).filter((e) => isFilled(e) && !unseen(e) && !e.closest?.("details:not([open])"));
const sq = (s) => String(s).replace(/\s+/g, " ").trim();
const usd = (n) => `$${Math.round(n).toLocaleString("en-US")}`;

/** Every household of qa/fixtures (each *Plan of each *-plan.mjs) and the empty plan. */
async function households() {
  const out = [];
  const dir = path.join(ROOT, "qa", "fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `${f}:${name}`, plan: fn(TODAY) });
  }
  out.push({ name: "empty", plan: emptyPlan() });
  return out;
}

// ---------------------------------------------------------------- Beneficiary audit
const drawBen = (plan) => renderPage(BEN, plan, TODAY, { route: { group: "estate", id: "beneficiaries", rest: [], query: {} } });

test("Beneficiary audit: retirementUnnamed takes the 401(k) and not the checking account; the two halves add up to compute's sum", async () => {
  const p = familyPlan(TODAY);
  p.accounts = p.accounts.filter((a) => ["a-chk", "a-401"].includes(a.id)); p.insurance = { policies: [] };
  const d = named(p, { today: TODAY });
  const chk = d.items.find((x) => x.id === "a-chk").value, k = d.items.find((x) => x.id === "a-401").value;
  assert.equal(retirementUnnamed(d, p), k);
  assert.equal(d.missingValue, chk + k);
  const lede = ledeOf(d, usd, retirementUnnamed(d, p));
  assert.equal(lede, `${usd(chk)} could go through the courts before anyone gets it; ${usd(k)} in retirement accounts follows each plan's own rule.`);
  const [a, b] = lede.match(/\$[\d,]+/g).map((x) => Number(x.replace(/[$,]/g, "")));
  assert.equal(a + b, d.missingValue);
  // only retirement accounts unnamed: one sentence; left out or 0, the old one
  const only = familyPlan(TODAY); only.accounts = only.accounts.filter((x) => x.id === "a-401"); only.insurance = { policies: [] };
  const o = named(only, { today: TODAY });
  assert.equal(ledeOf(o, usd, retirementUnnamed(o, only)), `${usd(k)} in retirement accounts would follow each plan's own rule, often to a spouse or the estate.`);
  assert.equal(ledeOf(d, usd), `${usd(d.missingValue)} could go through the courts before anyone gets it.`);
  assert.equal(ledeOf(d, usd, 0), ledeOf(d, usd));
  // the page says it
  const r = await drawBen(p);
  assert.equal(textOf(hero(r.root).querySelector(".lede")), lede);
});

test("Beneficiary audit: the view's list of retirement kinds matches compute's, account by account, in every household", async () => {
  let seen = 0;
  for (const { name, plan } of await households()) {
    const d = named(plan, { today: TODAY });
    for (const x of d.items.filter((y) => !y.primary.length && y.source === "account")) {
      const counts = retirementUnnamed({ items: [x] }, plan) > 0 || (x.value === 0 && retirementUnnamed({ items: [{ ...x, value: 1 }] }, plan) > 0);
      assert.equal(counts, /retirement account/.test(x.flags[0]), `${name}: ${x.name}`);
      seen += counts ? 1 : 0;
    }
  }
  assert.ok(seen > 0);
});

test("Beneficiary audit: a row never checked opens with the date box empty; 'I checked today' fills it; Save writes it", async () => {
  const r = await drawBen(familyPlan(TODAY));
  filled(r.root)[0].click();
  const box = all(r.root).find((e) => e.tagName === "INPUT" && e.getAttribute("type") === "date");
  assert.equal(box.value ?? "", "");
  const chip = all(r.root).find((e) => e.tagName === "BUTTON" && textOf(e) === "I checked today");
  assert.match(chip.className, /\bchip\b/); assert.ok(!isFilled(chip), "a chip, never a filled button");
  chip.click();
  assert.equal(box.value, TODAY);
  assert.equal(r.saved.length, 0, "the chip writes nothing");
  all(r.root).find((e) => e.tagName === "BUTTON" && textOf(e) === "+ Bo").click();
  all(r.root).find((e) => e.tagName === "BUTTON" && textOf(e) === "Save").click();
  assert.equal(r.saved.length, 1);
  assert.equal(r.saved[0].estate.beneficiaries.at(-1).reviewedAt, TODAY);
});

test("Beneficiary audit: Save with the date left empty writes '' (never checked); the empty page's first card at most 40 words", async () => {
  const r = await drawBen(familyPlan(TODAY));
  filled(r.root)[0].click();
  all(r.root).find((e) => e.tagName === "BUTTON" && textOf(e) === "+ Bo").click();
  all(r.root).find((e) => e.tagName === "BUTTON" && textOf(e) === "Save").click();
  assert.equal(r.saved[0].estate.beneficiaries.at(-1).reviewedAt, "");
  const e = await drawBen(emptyPlan());
  const fc = firstCard(e.root);
  assert.equal(fc.heading, "Who gets each account");
  assert.ok(fc.words <= 40, `${fc.words}: ${fc.text}`);
  assert.deepEqual(filled(e.root).map((b) => sq(textOf(b))), ["Add accounts"]);
  assert.match(sq(e.text()), /payable-on-death accounts go to whoever is named on them, whatever your will says; an old form can name an ex or a child too young to take it\./);
});
