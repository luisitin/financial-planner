// tests/uz-z3-cash-one-figure.test.mjs -- usability batch uz, track z3 (p3-cash-figures-differ, p3-liquidity-first, j93): one cash
// figure said one way. Emergency fund's "Usable today" tile and Net worth's "Cash you can use today" (in "2 more numbers") both
// show balance/liquidity compute().now, and both say how it reaches every cash account (set aside for goals, this year's tax,
// "in all" = nowAll), so a person holding the Balance sheet can add it up. The goal question sits in the first card with the
// months it would give (ifCounted, from compute), the pill keeps the plan's own figure, and "More on this" names Stress tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import * as phone from "../qa/fixtures/phone-households.mjs";
import * as round8 from "../qa/fixtures/round8-households.mjs";
import * as personas from "../qa/fixtures/setup-personas.mjs";
import { renderPage } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { compute, ifCounted } from "../modules/balance/liquidity/compute.js";
import * as fmt from "../core/format.js";

const HERE = fileURLToPath(new URL("..", import.meta.url));
const T = "2026-11-13";
const LIQ = new URL("../modules/balance/liquidity/view.js", import.meta.url).href;
const NW = new URL("../modules/balance/net-worth/view.js", import.meta.url).href;
const money = (n) => fmt.money(n, "USD");

// a freelancer of one with this year's tax not paid yet (as modules/balance/liquidity/module.test.mjs builds her; invented)
function freelancer() {
  const p = emptyPlan();
  p.household = { people: [{ id: "p-rae", name: "Rae", role: "self", birthDate: "1986-06-15", retirementAge: 65 }], filingStatus: "single", state: "CO" };
  p.accounts = [{ id: "a-chk", name: "Business checking", type: "checking", balance: 7400, asOf: "2026-11-02", history: [] }, { id: "a-sav", name: "Savings", type: "savings", balance: 9500, asOf: "2026-11-02", history: [] }];
  p.income = [{ id: "i-fl", name: "Freelance design", type: "business", personId: "p-rae", amount: 6500, period: "monthly", growth: 0, taxable: true }];
  p.expenses = [{ id: "e-rent", name: "Rent", category: "housing", amount: 1900, period: "monthly", essential: true }, { id: "e-fun", name: "Fun", category: "fun", amount: 700, period: "monthly", essential: false }];
  p.taxes = { ...(p.taxes ?? {}), estimated: { paid: [2800, 2800, 2800, 0] }, priorYear: { tax: 11200, agi: 70000 } };
  return p;
}

// the plans tests/ua-a2-invariance.test.mjs walks, plus the freelancer (tax owed)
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
  out.push({ name: "freelancer with tax owed", plan: freelancer() });
  return out.map((x) => ({ ...x, plan: migrate(structuredClone(x.plan)) }));
}
const computeOfAll = async (keys) => {
  const out = {};
  for (const k of keys) out[k] = (await import(new URL(`../modules/${k}/compute.js`, import.meta.url).href)).compute;
  return out;
};
const statOf = (r, label) => {
  const s = r.root.all().find((e) => e.className === "stat" && e.childNodes.some((c) => c.className === "stat-label" && c.textContent === label));
  if (!s) return null;
  const part = (k) => s.childNodes.find((c) => String(c.className ?? "").split(" ").includes(k))?.textContent.replace(/​/g, "") ?? null;
  return { value: part("stat-value"), sub: part("stat-sub") };
};
// the clauses after the figure, as both pages say them
function clauses(d) {
  return [d.earmarked ? `${money(d.earmarked)} more is set aside for goals` : null, d.taxOwed > 0.5 ? `${money(d.taxOwed)} more is this year's tax, not paid yet` : null,
    Math.abs(d.nowAll - d.now) >= 0.5 ? `${money(d.nowAll)} in all` : null].filter(Boolean);
}

test("one cash figure: Net worth's fold, liquidity compute().now and Emergency fund's tile agree, with the same clauses that add up to every cash account", async () => {
  const computeOf = await computeOfAll(["balance/liquidity", "balance/net-worth", "overview/next-best-action", "overview/setup"]);
  let checked = 0, withAside = 0, withTax = 0;
  for (const { name, plan } of await plans()) {
    const d = compute(plan, { today: T });
    if (!d.accounts.length) continue;
    // the parts always add up to the total
    assert.ok(Math.abs(d.now + d.earmarked + d.taxOwed - d.nowAll) < 0.01, `${name}: now + set aside + tax = in all`);
    const liq = statOf(await renderPage(LIQ, plan, T, { computeOf }), "Usable today");
    const nw = statOf(await renderPage(NW, plan, T, { computeOf }), "Cash you can use today");
    assert.ok(liq && nw, `${name}: both figures drawn`);
    assert.equal(liq.value, money(d.now), `${name}: Emergency fund's tile is compute().now`);
    assert.equal(nw.value, money(d.now), `${name}: Net worth's fold is compute().now`);
    const want = clauses(d);
    assert.equal(liq.sub, ["cash, checking, savings", ...want].join("; "), `${name}: the tile's line`);
    for (const c of want) assert.ok(nw.sub.includes(c), `${name}: Net worth says "${c}"`);
    if (want.length) assert.ok(nw.sub.endsWith(want.join("; ")), `${name}: Net worth's clauses in the same order`);
    else assert.ok(!/in all/.test(nw.sub), `${name}: no "in all" when nothing is left out`);
    if (d.earmarked) withAside++;
    if (d.taxOwed > 0.5) withTax++;
    checked++;
  }
  assert.ok(checked > 20 && withAside > 0 && withTax > 0, `${checked} plans, ${withAside} with money set aside, ${withTax} with tax owed`);
});

test("family: Net worth reads 'covers 0.9 months ...; $11,500 more is set aside for goals; $15,700 in all'", async () => {
  const computeOf = await computeOfAll(["balance/liquidity", "balance/net-worth"]);
  const nw = statOf(await renderPage(NW, migrate(familyPlan(T)), T, { computeOf }), "Cash you can use today");
  assert.deepEqual(nw, { value: "$4,200", sub: "covers 0.9 months of the bills you have to pay; $11,500 more is set aside for goals; $15,700 in all" });
});

test("ifCounted: family's Emergency fund goal counted gives $15,700, 3.3 months, 'getting there'; the plan is untouched", () => {
  const p = migrate(familyPlan(T));
  const before = JSON.stringify(p);
  const c = ifCounted(p, { today: T }, "g-ef");
  assert.equal(c.now, 15700); assert.equal(c.added, 11500); assert.equal(c.status, "warn");
  assert.ok(Math.abs(c.runwayMonths - 3.2926) < 1e-4, String(c.runwayMonths));
  assert.equal(JSON.stringify(p), before, "pure: the plan is not changed");
  assert.equal(compute(p, { today: T }).status, "bad", "the plan's own answer stays");
  // no such goal: the same answer, nothing added
  const r = migrate(renterDebtPlan(T));
  const d = compute(r, { today: T }), n = ifCounted(r, { today: T }, "no-such-goal");
  assert.deepEqual(n, { now: d.now, runwayMonths: d.runwayMonths, status: d.status, added: 0 });
  // added is the goal's claim, not now less now: with this year's tax binding, the two differ
  const f = freelancer();
  f.goals = [{ id: "g-rd", name: "Rainy day", target: 20000, fundedBy: ["a-sav"], priority: 1 }];
  const fb = compute(f, { today: T }), fc = ifCounted(f, { today: T }, "g-rd");
  assert.equal(fc.added, fb.earmarked - compute((() => { const x = structuredClone(f); x.goals[0].isEmergencyFund = true; return x; })(), { today: T }).earmarked);
});

test("family's first card: the goal question before the chips, with '3 months'; the pill stays 'thin'; 'More on this' names Stress tests", async () => {
  const computeOf = await computeOfAll(["overview/next-best-action", "overview/setup"]);
  const r = await renderPage(LIQ, migrate(familyPlan(T)), T, { computeOf });
  const first = r.root.all().find((e) => e.tagName === "SECTION" && /Emergency fund/.test(e.textContent) && /months covered/.test(e.textContent));
  assert.ok(first, "the fund card");
  const t = first.textContent;
  assert.match(t, /0\.9 months covered/);
  assert.match(t, /The money in Ally savings is kept for your "Emergency fund" goal, so it is not counted here\. Counting it, your cash would cover 3 months\./);
  assert.ok(t.indexOf("Counting it,") < t.indexOf("Months to aim for:"), "the question comes before the chips");
  assert.ok(first.all().some((e) => e.tagName === "BUTTON" && e.textContent === "Yes, count it as my emergency fund"));
  assert.ok(!r.text().includes("If not, leave it as it is"));
  const pill = first.all().find((e) => /\bpill\b/.test(String(e.className ?? "")));
  assert.equal(pill.textContent, "thin");
  // the move card no longer holds the question; its Save stays
  const move = r.root.all().find((e) => e.tagName === "SECTION" && /Your next move/.test(e.textContent));
  assert.ok(move && !/kept for your/.test(move.textContent) && /Save the new balance/.test(move.textContent));
  const links = r.root.all().find((e) => e.dataset?.links !== undefined);
  assert.ok(links && /What if I lost my job\?/.test(links.textContent) && /Stress tests/.test(links.textContent));
  assert.ok(!/href="#\/goals\/emergency-fund"/.test(links.outerHTML ?? ""), "never this page's twin");
});

test("the other states: renterDebt has no goal question; retiredCouple has no question and no move card", async () => {
  const computeOf = await computeOfAll(["overview/next-best-action", "overview/setup"]);
  const r = await renderPage(LIQ, migrate(renterDebtPlan(T)), T, { computeOf });
  assert.match(r.text(), /0\.4 months covered/);
  assert.ok(!/count it as my emergency fund/.test(r.text()));
  const o = await renderPage(LIQ, migrate(retiredCouplePlan(T)), T, { computeOf });
  assert.match(o.text(), /26 months covered/);
  assert.ok(!/count it as my emergency fund/.test(o.text()) && !/Your next move/.test(o.text()));
  assert.ok(o.root.all().some((e) => e.tagName === "A" && e.textContent === "Update my balances" && /secondary/.test(e.className)));
});
