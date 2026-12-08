// tests/uk-k2-answer-first.test.mjs -- usability review 2026-11-26, p10-04 / p10-14 / p10-15 / p10-16: Long-term care,
// Disability and Estate tax open with the answer, as Life insurance needs does: a headline that is the household's verdict
// (each compute's answerOf, read from its own output), one line of figures (one per adult for two), one filled button; the
// statistics, cost tables, law and working below in shut parts of core/ui/more.js, no fold written by hand. Every household
// here is invented (qa/fixtures).
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadApp, draw, count, structure, handWritten, readKnown, TODAY, HOUSEHOLDS } from "../qa/first-view-lib.mjs";
import { FakeElement } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import * as LTC from "../modules/insurance/ltc/compute.js";
import * as DI from "../modules/insurance/disability/compute.js";
import * as ET from "../modules/estate/estate-tax/compute.js";

const app = await loadApp();
const PAGES = ["insurance/ltc", "insurance/disability", "estate/estate-tax"];
const fam = () => familyPlan(TODAY);
const textOf = (el) => (el.data !== undefined && !el.tagName ? el.data : el.tagName === "STYLE" ? "" : (el.childNodes ?? []).map(textOf).join(" ")).replace(/\s+/g, " ").replace(/​/g, "");
const h1Of = (root) => textOf(root.all().find((e) => e.tagName === "H1") ?? { childNodes: [] }).trim();
// what a person meets before any tap: the text outside shut sections, and the filled buttons there
const seen = (el, shut = false) => {
  if (el.data !== undefined && !el.tagName) return shut ? "" : el.data;
  if (el.tagName === "STYLE") return "";
  const closed = el.tagName === "DETAILS" && !el.hasAttribute("open");
  return (el.childNodes ?? []).map((c) => seen(c, shut || (closed && c.tagName !== "SUMMARY"))).join(" ").replace(/\s+/g, " ").replace(/​/g, "");
};
async function drawn(key, plan) {
  app.plans.k2 = app.migrate(structuredClone(plan));
  const d = await draw(key, "k2");
  assert.ok(!d.error, `${key}: ${d.error}`);
  return d;
}
const one = (plan, id) => { plan.household.people = plan.household.people.filter((x) => x.id !== id); return plan; };
const LTC_POLICY = { id: "l", name: "Bo's care policy", kind: "ltc", personId: "p-bo", benefit: 4500, premium: 150, period: "monthly", benefitYears: 3 };
const DI_POLICY = { id: "d", name: "Work disability plan", kind: "disability", personId: "p-ana", benefit: 3000, premium: 22, period: "monthly", throughWork: true };

// every state the three pages reach, each with the headline its answerOf gives and the one filled button
const CASES = [
  // Long-term care
  ["insurance/ltc", "couple, both can pay", fam, /^Your savings could pay for up to about 5 years of care for Ana, up to about 4½ years for Bo$/, "Change the care to plan for"],   // (va/a5, p10-07: what the savings carry, compute's maxYears)
  ["insurance/ltc", "couple, both short", () => { const p = fam(); p.insurance = { policies: [], ltc: { years: 8 } }; return p; }, /^Care for either of you would make the money run out$/, "Add a care policy you have"],
  ["insurance/ltc", "couple, one short", () => { const p = fam(); p.insurance = { policies: [], ltc: { costFactor: 1.4 } }; p.retirement.longevity = { "p-ana": { sex: "f" }, "p-bo": { sex: "m" } }; return p; }, /^Care for Ana would make the money run out$/, "Add a care policy you have"],
  ["insurance/ltc", "a policy on file", () => { const p = fam(); p.insurance = { policies: [LTC_POLICY], ltc: { years: 6 } }; return p; }, /^Care for either of you would make the money run out$/, "Add a care policy you have"],
  ["insurance/ltc", "one adult, can pay", () => one(retiredCouplePlan(TODAY), "p-sam"), /^Your savings could pay for about \d+(½)? years of care$/, "Change the care to plan for"],   // (va/a5, p10-07: what the savings carry)
  ["insurance/ltc", "one adult, short", () => { const p = one(retiredCouplePlan(TODAY), "p-sam"); p.insurance = { policies: [], ltc: { years: 12 } }; return p; }, /^12 years of care would make the money run out$/, "Add a care policy you have"],
  ["insurance/ltc", "short even without care", () => { const p = renterDebtPlan(); p.accounts.find((a) => a.type === "401k").balance = 1; return p; }, /^Your plan runs short even without care$/, "Will the money last?"],
  ["insurance/ltc", "nothing saved", renterDebtPlan, /^Could your savings pay for care\?$/, "Add what you own ›"],
  ["insurance/ltc", "too little in the plan", () => app.plans.empty, /^Could your savings pay for care\?$/, "Will the money last?"],
  // Disability
  ["insurance/disability", "couple, none on file", fam, /^If either of you could not work, nothing would replace the pay$/, "Add a disability policy"],
  ["insurance/disability", "couple, a policy for one", () => { const p = fam(); p.insurance = { policies: [DI_POLICY] }; return p; }, /^Ana and Bo need more disability insurance$/, "Add a disability policy"],
  ["insurance/disability", "couple, both covered", () => { const p = fam(); p.insurance = { policies: [{ ...DI_POLICY, benefit: 5070 }, { ...DI_POLICY, id: "e", personId: "p-bo", benefit: 3480, throughWork: false }] }; return p; }, /^Each of you has the disability insurance most planners aim for$/, "Your policies"],
  ["insurance/disability", "one adult, none on file", renterDebtPlan, /^If Riley could not work, nothing would replace the pay$/, "Add a disability policy"],
  ["insurance/disability", "one adult, part covered", () => { const p = one(fam(), "p-bo"); p.insurance = { policies: [DI_POLICY] }; return p; }, /^Ana's disability insurance covers 36% of pay$/, "Add a disability policy"],
  ["insurance/disability", "nobody earns", () => retiredCouplePlan(TODAY), /^If you could not work$/, "Add your pay"],
  // Estate tax
  ["estate/estate-tax", "couple, far under", fam, /^Federal estate tax is very unlikely to touch your estate$/, "Check my beneficiaries ›"],
  ["estate/estate-tax", "couple, close", () => { const p = fam(); p.accounts.push({ id: "big", name: "Brokerage", type: "brokerage", balance: 20000000, ownerId: "p-ana" }); return p; }, /^Under the federal estate tax limit, but close$/, "Check my beneficiaries ›"],
  ["estate/estate-tax", "couple, owes", () => { const p = fam(); p.accounts.push({ id: "big", name: "Brokerage", type: "brokerage", balance: 40000000, ownerId: "p-ana" }); return p; }, /^Your estate could owe federal estate tax$/, "Gifts while you are alive ›"],
  ["estate/estate-tax", "one adult, owes more than owned", renterDebtPlan, /^Federal estate tax is very unlikely to touch your estate$/, "Check my beneficiaries ›"],
  ["estate/estate-tax", "nothing owned", () => app.plans.empty, /^Estate tax$/, "Add what you own"],
];

const filledOf = (root) => {
  const out = [];
  const walk = (n, shut) => {
    if (!n.tagName) return;
    if (!shut && n.tagName !== "DETAILS" && (n.tagName === "BUTTON" || n.tagName === "A") && count({ childNodes: [n], all: () => [n] }).filled) out.push(textOf(n).trim());
    const closed = n.tagName === "DETAILS" && !n.hasAttribute("open");
    for (const c of n.childNodes ?? []) walk(c, shut || (closed && c.tagName !== "SUMMARY"));
  };
  for (const c of root.childNodes ?? []) walk(c, false);
  return out;
};

for (const [key, name, plan, head, button] of CASES) {
  test(`${key}, ${name}: the answer heads the page, one filled button, the rest in parts drawn by the helper`, async () => {
    const d = await drawn(key, plan());
    assert.match(h1Of(d.root), head);
    assert.deepEqual(filledOf(d.root), [button], "one filled button before any tap: the next step");
    assert.deepEqual(handWritten(d.root), [], "no fold written by hand");
    assert.deepEqual(structure(d.root, { key }), [], "the structure checks find nothing");
    // the headline comes before anything else on the page (a notice, a part)
    const first = d.root.all().find((e) => e.tagName === "SECTION" || (e.className ?? "").includes?.("notice"));
    assert.ok(first && String(first.className).includes("hero"), "the hero is the first thing drawn");
    // no zeros or verdict where the plan has too little
    if (/too little|nothing owned|nothing saved/.test(name)) assert.doesNotMatch(seen(d.root), /\$0\b|very unlikely|could pay for \d|run out|the plan pays/);
  });
}

test("the figures in the lines are compute's own: Long-term care for the family, Disability for the family, Estate tax's two tiles", async () => {
  const p = app.migrate(fam());
  const l = LTC.compute(structuredClone(p), { today: TODAY });
  const lt = seen((await drawn("insurance/ltc", fam())).root);
  // (va/a5, p10-07: a couple who can pay reads one record per adult, the cost to the nearest $1,000; the years carried head it)
  const k = (n) => app.fmt.money(Math.round(n / 1000) * 1000);
  for (const x of l.people) assert.ok(lt.includes(`${x.name} about ${k(x.costTotal)}`), lt);
  assert.match(lt, /up to about 5 years .*up to about 4½ years/, "the years of care the savings could carry, as each part says them");
  const di = DI.compute(structuredClone(p), { today: TODAY });
  const dt = seen((await drawn("insurance/disability", fam())).root);
  for (const e of di.earners) assert.ok(dt.includes(`If ${e.name} could not work: no insurance on file; 60% of pay is about ${app.fmt.money(Math.round(e.target))} a month.`), dt);
  const et = seen((await drawn("estate/estate-tax", fam())).root);
  assert.match(et, /\$287,100 Your estate today .*\$30,000,000 Tax starts at for a couple who keep both exemptions/);
  assert.doesNotMatch(et, /Room under the exemption/);
});

test("answerOf: each page's verdict is read from its compute's output only", () => {
  // Long-term care
  assert.deepEqual(LTC.answerOf(null), { state: "missing", people: [] });
  assert.deepEqual(LTC.answerOf({ ready: false, missing: ["x"] }), { state: "missing", people: [] });
  assert.equal(LTC.answerOf({ ready: true, unknown: { nothingSaved: true }, base: { success: false }, people: [] }).state, "unknown");
  assert.equal(LTC.answerOf({ ready: true, base: { success: false }, people: [] }).state, "short-anyway");
  const P = (id, self, withPolicy = null) => ({ id, name: id, self: { success: self }, withPolicy: withPolicy === null ? null : { success: withPolicy } });
  assert.deepEqual(LTC.answerOf({ ready: true, base: { success: true }, people: [P("a", true), P("b", true)] }).state, "pays");
  const mixed = LTC.answerOf({ ready: true, base: { success: true }, people: [P("a", false), P("b", true)] });
  assert.equal(mixed.state, "short"); assert.deepEqual(mixed.people.map((x) => x.pays), [false, true]);
  const byPolicy = LTC.answerOf({ ready: true, base: { success: true }, people: [P("a", false, true)] });
  assert.deepEqual([byPolicy.state, byPolicy.people[0].byPolicy], ["pays", true], "the policy on file counts");
  assert.equal(LTC.answerOf({ ready: true, base: { success: true }, people: [P("a", true, false)] }).state, "short", "premiums the plan cannot carry");
  for (const who of HOUSEHOLDS) {
    const d = LTC.compute(structuredClone(app.plans[who]), { today: TODAY });
    assert.equal(LTC.answerOf(d).state, { family: "pays", renterDebt: "unknown", retiredCouple: "pays", empty: "missing" }[who], who);
  }
  // Disability
  const E = (share, policies = []) => ({ id: "x", name: "x", share, policies });
  assert.deepEqual(DI.answerOf({ earners: [] }), { state: "nobody", earners: [] });
  assert.deepEqual(DI.answerOf({ earners: [E(0)] }).earners.map((e) => e.level), ["none"]);
  assert.deepEqual(DI.answerOf({ earners: [E(0.3, [{}]), E(0.596, [{}])] }).earners.map((e) => e.level), ["part", "covered"], "the page's half-point tolerance");
  assert.equal(DI.answerOf({ earners: [E(0.6, [{}]), E(0.7, [{}])] }).state, "covered");
  assert.equal(DI.answerOf({ earners: [E(0.6, [{}]), E(0)] }).state, "short");
  // Estate tax
  const base = { exclusion: 15000000, couple: true, estateToday: 287100, headroom: 29712900, pair: { secondDeath: { tax: 0 } } };
  assert.deepEqual(ET.answerOf(base), { state: "clear", estate: 287100, exemption: 30000000, tax: 0 });
  assert.equal(ET.answerOf({ ...base, estateToday: 20287100, headroom: 9712900 }).state, "close");
  assert.deepEqual(ET.answerOf({ ...base, pair: { secondDeath: { tax: 4114840 } } }).tax, 4114840);
  assert.equal(ET.answerOf({ ...base, pair: { secondDeath: { tax: 1 } } }).state, "owes");
  assert.equal(ET.answerOf({ exclusion: 15000000, couple: false, estateToday: 0, headroom: 15000000, single: { tax: 0 } }, { owned: false }).state, "empty");
  assert.equal(ET.answerOf({ exclusion: 15000000, couple: false, estateToday: -10800, headroom: 15010800, single: { tax: 0 } }, { owned: true }).estate, 0, "never below zero");
});

test("Long-term care: while the answer is worked out, and when it could not be, the headline is the question, never a verdict", async () => {
  const m = app.modules.get("insurance/ltc");
  const d = await drawn("insurance/ltc", fam());
  for (const [what, remote, words] of [["waiting", () => new Promise(() => {}), /Running your plan with years of care in it/], ["failed", () => Promise.reject(new Error("no answer")), /Long-term care could not be worked out: Error: no answer\./]]) {
    const root = new FakeElement("div");
    root.dataset.page = "insurance/ltc";
    await m.render(root, { ...d.ctx, computeRemote: remote });
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(h1Of(root), "Could your savings pay for care?", what);
    assert.match(textOf(root), words, what);
    assert.doesNotMatch(textOf(root), /could pay for 3|run out when|runs short/, what);
  }
});

test("opening every part writes nothing to the plan, and each page is now within the answer budget (no entry in the counts file)", async () => {
  const known = readKnown(), B = (await import("./first-view.kinds.mjs")).BUDGETS.answer;
  for (const key of PAGES) for (const who of HOUSEHOLDS) {
    const d = await draw(key, who);
    const parts = d.root.all().filter((e) => e.tagName === "DETAILS");
    for (const p of parts) { p.setAttribute("open", ""); p.dispatch?.("toggle", { newState: "open" }); }
    assert.equal(d.calls.update, 0, `${key} for ${who}: opening a part saved something`);
    if (who === "empty") continue;
    const c = count((await draw(key, who)).root);
    assert.equal(known[key]?.plan, undefined, `${key}: within budget, so no entry (was 310, 420 and 210 words)`);   // S19's first-card entry (checks, hero) is no budget count
    assert.ok(c.words <= B.words && c.figs <= B.figs && c.filled === B.filled && c.tiles <= B.tiles, `${key} for ${who}: ${JSON.stringify(c)}`);
  }
});

test("a save still confirms itself: Long-term care's care to plan for, and a policy's terms on Disability", async () => {
  const l = await drawn("insurance/ltc", fam());
  const form = l.root.all().find((e) => e.tagName === "FORM" && e.closest?.("details")?.dataset?.part === "care");
  assert.ok(form, "the care to plan for sits in the part 'Set my own numbers'");
  form.dispatch("submit");
  assert.equal(l.calls.update, 1);
  assert.deepEqual(JSON.parse(l.calls.saved[0]).insurance.ltc, { care: "nursing", startAge: null, years: null, costFactor: 1 });
  const again = await drawn("insurance/ltc", fam());
  assert.match(textOf(again.root), /Care settings saved\./, "the green line on the next draw");
  const p = fam(); p.insurance = { policies: [DI_POLICY] };
  const di = await drawn("insurance/disability", p);
  const f2 = di.root.all().find((e) => e.tagName === "FORM");
  f2.dispatch("submit");
  assert.equal(di.calls.update, 1);
  assert.match(textOf((await drawn("insurance/disability", p)).root), /Work disability plan saved\./);
});
