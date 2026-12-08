// tests/va-a2-own-pages.test.mjs -- usability batch va, track a2 (2026-12-07 review: p3-accounts-first,
// p3-empty-pages-heading-sentence, p3-assets-register, p3-liabilities-stats): Account detail, Asset register and Debts each
// give one clear answer and one action. Drawn for the invented households of qa/ (family, renterDebt, retiredCouple, the
// empty plan) and a plan with one account that has a balance history.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadApp, draw, isFilled, HOUSEHOLDS, TODAY } from "../qa/first-view-lib.mjs";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { compute as debts } from "../modules/balance/liabilities/compute.js";
import { compute as assets } from "../modules/balance/assets/compute.js";
import { paySentence } from "../modules/balance/liabilities/view.js";
import { a2AccountsBack, OLD_HERO, NEW_HERO } from "./va-a2-words-back.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const view = (rel) => new URL(`../modules/${rel}/view.js`, import.meta.url).href;
const flat = (s) => String(s).replace(/\s+/g, " ").replace(/​/g, "");
const count = (hay, needle) => hay.split(needle).length - 1;
/** The elements a person sees before any tap: not inside a shut <details> (its summary aside). */
const seen = (root) => {
  const out = [];
  const go = (n, shut) => {
    if (!n || !n.tagName) return;
    if (!shut) out.push(n);
    const open = n.tagName !== "DETAILS" || n.hasAttribute("open");
    for (const k of n.childNodes ?? []) go(k, shut || (!open && k.tagName !== "SUMMARY"));
  };
  for (const k of root.childNodes) go(k, false);
  return out;
};
const filled = (root) => seen(root).filter(isFilled).map((e) => flat(textOf(e)).trim());
const oneAccountPlan = () => {
  const p = emptyPlan();
  p.accounts = [{ id: "acc-1", name: "Everyday checking", type: "checking", institution: "Example Bank", balance: 2400, asOf: "2026-11-01",
    history: [{ date: "2026-08-01", balance: 1800 }, { date: "2026-10-01", balance: 2100 }] }];
  return p;
};
await loadApp();
// Account detail draws its chart with the browser's SVG calls: a stand-in for the plans with two balances or more, set after
// the app has loaded (its kit reads `document` when it loads, and must still see no browser)
const { FakeElement } = await import("../qa/fixtures/fake-dom.mjs");
if (typeof globalThis.document === "undefined") globalThis.document = { createElementNS: (_ns, tag) => new FakeElement(tag) };
if (!("parentElement" in FakeElement.prototype)) Object.defineProperty(FakeElement.prototype, "parentElement", { get() { return this.parentNode; } });

// ---- Account detail ------------------------------------------------------------------------------------------------------
test("Account detail: one filled button on every first view, 'Update this balance on Net worth' when there is an account", async () => {
  for (const who of HOUSEHOLDS) {
    const r = await draw("balance/accounts", who);
    assert.equal(r.error, null, who);
    const f = filled(r.root);
    assert.equal(f.length, 1, `${who}: ${f.join(" | ")}`);
    assert.equal(f[0], who === "empty" ? "Add an account" : "Update this balance on Net worth", who);
    if (who !== "empty") {
      // the backdating form's submit is outlined now
      const sub = r.root.all().find((e) => e.getAttribute?.("type") === "submit");
      assert.ok(String(sub.className).split(/\s+/).includes("secondary"), `${who}: Add this balance is outlined`);
    }
  }
  const r = await renderPage(view("balance/accounts"), oneAccountPlan(), TODAY, { route: { rest: ["acc-1"] } });
  assert.deepEqual(filled(r.root), ["Update this balance on Net worth"]);
  assert.match(flat(r.text()), /Everyday checking .*\$2,400 Balance on 11\/1\/2026/);
});

test("Account detail, empty: the headline says the state, one short sentence the way on", async () => {
  const t = flat((await draw("balance/accounts", "empty")).root.childNodes.map((n) => textOf(n)).join(" "));
  assert.ok(t.includes(`${NEW_HERO[0]} ${NEW_HERO[1]}`), t);
  assert.ok(!t.includes(OLD_HERO[0]));
  assert.ok(!t.includes("No accounts yet"), "not Net worth's own empty headline");
  assert.ok(NEW_HERO[1].split(" ").length <= 25);
});

test("Account detail: the words-back helper gives the old empty first card for every plan with no account, and nothing else changes", async () => {
  const plans = [{ name: "empty", plan: emptyPlan() }, { name: "one account", plan: oneAccountPlan() }];
  const dir = path.join(ROOT, "qa", "fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) plans.push({ name, plan: fn(TODAY) });
  }
  let empties = 0;
  for (const { name, plan } of plans) {
    const p = migrate(structuredClone(plan));
    const firstId = (p.accounts ?? [])[0]?.id;
    const text = (await renderPage(view("balance/accounts"), p, TODAY, { route: { rest: firstId ? [firstId] : [] } })).text();
    const back = a2AccountsBack(text);
    if (firstId) { assert.equal(back, text, name); continue; }
    empties++;
    assert.ok(back.includes(OLD_HERO[0]) && back.includes(OLD_HERO[1]), name);
    assert.ok(!back.includes(NEW_HERO[0]) && !back.includes(NEW_HERO[1]), name);
    assert.equal(back.length - text.length, OLD_HERO.join("").length - NEW_HERO.join("").length, `${name}: only the two lines change`);
  }
  assert.ok(empties >= 1);
});

// ---- Asset register ------------------------------------------------------------------------------------------------------
test("Asset register: an insurance gap is said once (one home, one car), and no 'None listed' tile", async () => {
  for (const [who, said, pill] of [["family", "No home insurance on file for House.", "No policy on file"], ["retiredCouple", "No home insurance on file for House.", "No policy on file"], ["renterDebt", "Your car has no car insurance on file.", "No car insurance on file"]]) {
    const r = await draw("balance/assets", who);
    const t = flat(textOf(r.root));
    assert.equal(count(t, said), 1, `${who}: ${said}`);
    assert.equal(count(t, pill), 0, `${who}: no pill "${pill}" under the row`);
    assert.ok(!t.includes("None listed"), who);
    assert.equal(count(t, "Your belongings"), 1, `${who}: the card only, no tile`);
    assert.equal(filled(r.root).length, 1, who);
  }
});

test("Asset register: a gap 'Worth a look' does not show in sight keeps its pill on the row", async () => {
  // the family's home, four more homes and a car, none insured: six checks, the first three in sight, three behind "3 more"
  const q = (await import("../qa/fixtures/family-plan.mjs")).familyPlan(TODAY);
  q.accounts.push({ id: "car-x", name: "Car", type: "vehicle", balance: 9000 });
  for (let i = 0; i < 4; i++) q.accounts.push({ id: `h-${i}`, name: `Cabin ${i}`, type: "property", balance: 100000 + i });
  const d = assets(migrate(structuredClone(q)), { today: TODAY });
  assert.deepEqual(d.checks.map((c) => c.id), ["home-a-home", "home-h-0", "home-h-1", "home-h-2", "home-h-3", "cars"]);
  const r = await renderPage(view("balance/assets"), q, TODAY);
  const rows = r.root.all().filter((e) => e.tagName === "LI" && e.all().some((x) => x.className === "rec-title"));
  const pillOf = (title) => { const li = rows.find((e) => flat(textOf(e.all().find((x) => x.className === "rec-title"))) === title); return li.all().filter((x) => String(x.className).includes("pill")).map((x) => flat(textOf(x))); };
  for (const t of ["House", "Cabin 0", "Cabin 1"]) assert.deepEqual(pillOf(t), [], t);
  for (const t of ["Cabin 2", "Cabin 3"]) assert.deepEqual(pillOf(t), ["No policy on file"], t);
  assert.deepEqual(pillOf("Car"), ["No car insurance on file"]);
});

test("Asset register, empty: the headline says the state; 'How this is worked out' is drawn, shut, with the sentence that left the lede", async () => {
  const r = await draw("balance/assets", "empty");
  const t = flat(textOf(r.root));
  assert.match(t, /Nothing listed yet List your home, your car and the things in your home; if there is ever a fire or a break-in, this list is what your insurer will ask for\. Add your first belonging Add a home or car How this is worked out ›/);
  const how = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how");
  assert.ok(how && !how.hasAttribute("open"));
  assert.match(flat(textOf(how)), /Each belonging is listed with what you paid, what it is worth now and which insurance covers it\./);
  assert.deepEqual(filled(r.root), ["Add your first belonging"]);
  assert.equal(r.calls.update, 0);
});

// ---- Debts ---------------------------------------------------------------------------------------------------------------
test("Debts: the first card's sentence is compute's payments and interestMonthly", async () => {
  const { fmt } = await loadApp();
  for (const [who, words] of [["family", "You pay $2,790 a month, $1,577 of it interest."], ["renterDebt", "You pay $670 a month, $325 of it interest."]]) {
    const r = await draw("balance/liabilities", who);
    const d = debts(r.ctx.plan, { today: TODAY });
    const s = r.root.all().find((e) => e.dataset?.paySentence !== undefined);
    assert.equal(flat(textOf(s)), words, who);
    assert.equal(flat(textOf(s)), flat(paySentence(d, (n) => fmt.money(n, r.ctx.plan.meta.currency))), who);
    // the first card, before any tap: "You owe" and the sentence; Paying each month and Interest each month one tap away
    const card = s.closest(".card");
    const part = card.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "numbers");
    assert.ok(part && !part.hasAttribute("open"), who);
    const inside = flat(textOf(part));
    assert.match(inside, /Paying each month/); assert.match(inside, /Interest each month/);
    const n = part.all().filter((e) => String(e.className).split(/\s+/).includes("stat")).length;
    assert.match(flat(textOf(part.querySelector("summary"))), new RegExp(`^${n} more numbers`), who);
    assert.equal(r.calls.update, 0, `${who}: drawing writes nothing`);
  }
  // family's 20% is within its line: folded with the others (3); renterDebt's 21% is over the renters' 20%: in sight (2)
  const fam = await draw("balance/liabilities", "family");
  assert.match(flat(textOf(fam.root.all().find((e) => e.dataset?.part === "numbers"))), /3 more numbers.*20% Income going to debts under 36%: comfortable/);
  const ren = await draw("balance/liabilities", "renterDebt");
  const rp = ren.root.all().find((e) => e.dataset?.part === "numbers");
  assert.match(flat(textOf(rp)), /^2 more numbers/);
  assert.ok(!/Income going to debts/.test(textOf(rp)));
  assert.match(flat(textOf(rp.closest(".card"))), /21% Income going to debts over the 20% guideline for renters \(rent not counted\)/);
  assert.ok(!/Debt payments vs income/.test(textOf(ren.root)));
});

test("Debts: the sentence's three cases", () => {
  const m = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  assert.equal(paySentence({ payments: 600, interestMonthly: 200 }, m), "You pay $600 a month, $200 of it interest.");
  assert.equal(paySentence({ payments: 600, interestMonthly: 600 }, m), "You pay $600 a month, $600 of it interest.");
  assert.equal(paySentence({ payments: 50, interestMonthly: 90 }, m), "You pay $50 a month; the interest alone is $90.");
  assert.equal(paySentence({ payments: 300, interestMonthly: 0 }, m), "You pay $300 a month.");
  assert.equal(paySentence({ payments: 300, interestMonthly: null }, m), "You pay $300 a month.");
});

test("Debts: a stretched share of income stays in the first card, never folded (docs/OPTIONAL.md R9)", async () => {
  // the family's car loan at $4,000 a month: well above 43% of their income
  const p = (await import("../qa/fixtures/family-plan.mjs")).familyPlan(TODAY);
  const mp = migrate(structuredClone(p));
  mp.debts.find((x) => x.id === "d-car").minPayment = 4000;
  const d = debts(mp, { today: TODAY });
  assert.ok(d.dti > 0.43, String(d.dti));
  const r = await renderPage(view("balance/liabilities"), mp, TODAY, { route: { rest: [], query: {} } });
  const part = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "numbers");
  assert.ok(!/Income going to debts/.test(textOf(part)));
  assert.match(flat(textOf(part.closest(".card"))), /\d+% Income going to debts above 43%: lenders see this as stretched/);
  assert.match(flat(textOf(part)), /^2 more numbers/);
});

test("Debts, the empty plan and retiredCouple: no first card of figures, nothing folded", async () => {
  for (const who of ["empty", "retiredCouple"]) {
    const r = await draw("balance/liabilities", who);
    assert.ok(!r.root.all().some((e) => e.dataset?.part === "numbers"), who);
    assert.match(flat(textOf(r.root)), /What do you owe\?/);
  }
});
