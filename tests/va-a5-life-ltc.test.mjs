// tests/va-a5-life-ltc.test.mjs -- usability review 2026-11-26, p10-08 / p10-07 / p10-14 (batch va, track a5): Life
// insurance needs and Long-term care say a true headline, one filled step, and the working one tap away.
//   Life insurance needs: with nobody short and no cover on file, "No life insurance needed: your plan would carry the
//   family" (never "Your family is covered" without a policy); every state without "How to get it" has the filled "See
//   what else could go wrong ›"; each person's working and Social Security for the family sit in "How we got $X", word for
//   word; "More on this" rows say their pages' menu names; the not-ready card is short.
//   Long-term care: a couple who can pay reads what the savings could carry (compute's maxYears), one record per adult,
//   figures to the nearest $1,000; a policy with no name reads "your care policy"; "More on this" through links().
// compute.js of both pages untouched: every figure here is read from it. Invented households only (qa/).
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadApp, draw, count, wayOn, firstCard, TODAY } from "../qa/first-view-lib.mjs";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import * as LN from "../modules/insurance/life-needs/compute.js";
import * as LTC from "../modules/insurance/ltc/compute.js";

const app = await loadApp();
const textOf = (el) => (el.data !== undefined && !el.tagName ? el.data : el.tagName === "STYLE" ? "" : (el.childNodes ?? []).map(textOf).join(" ")).replace(/\s+/g, " ").replace(/​/g, "");
const h1Of = (root) => textOf(root.all().find((e) => e.tagName === "H1") ?? { childNodes: [] }).trim();
// what a person meets before any tap: the text outside shut sections
const seen = (el, shut = false) => {
  if (el.data !== undefined && !el.tagName) return shut ? "" : el.data;
  if (el.tagName === "STYLE") return "";
  const closed = el.tagName === "DETAILS" && !el.hasAttribute("open");
  return (el.childNodes ?? []).map((c) => seen(c, shut || (closed && c.tagName !== "SUMMARY"))).join(" ").replace(/\s+/g, " ").replace(/​/g, "");
};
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
let n = 0;
async function drawn(key, plan) {
  const k = `va5-${n++}`;
  app.plans[k] = app.migrate(structuredClone(plan));
  const d = await draw(key, k);
  assert.ok(!d.error, `${key}: ${d.error}`);
  return d;
}
const arch = (id) => ARCHETYPES.find((a) => a.id === id).build();
const term = (id, personId, benefit) => ({ id, kind: "term", name: "Term policy", personId, benefit, premium: 30, period: "monthly" });
// two base plans of qa/households with cover on file: the couple with no children, each with a policy; two parents, the
// earner short today with cover that meets the need
const coupleCovered = () => { const p = arch("02-couple-no-kids"); p.insurance = { policies: [term("t1", "p-priya", 250000), term("t2", "p-tom", 250000)] }; return p; };
const parentsCovered = () => { const p = arch("04-two-parents"); p.insurance = { policies: [term("t1", "p-carlos", 900000)] }; return p; };

// ---------------------------------------------------------------- Life insurance needs
const LIFE = [
  ["family", () => familyPlan(TODAY), /^Ana needs about \$[\d,]+ more life insurance$/, "How to get it"],
  ["renterDebt", () => app.plans.renterDebt, /^Nobody depends on one income$/, "See what else could go wrong ›"],
  ["retiredCouple", () => retiredCouplePlan(TODAY), /^No life insurance needed: your plan would carry the family$/, "See what else could go wrong ›"],
  ["empty", () => app.plans.empty, /^How much life insurance\?$/, "People"],
  ["02-couple-no-kids with cover", coupleCovered, /^Your family is covered$/, "See what else could go wrong ›"],
  ["04-two-parents with cover", parentsCovered, /^Your family is covered$/, "See what else could go wrong ›"],
];
for (const [who, plan, head, button] of LIFE) {
  test(`Life insurance needs, ${who}: the headline, exactly one filled button, and 'covered' only with cover on file`, async () => {
    const p = plan();
    const d = await drawn("insurance/life-needs", p);
    assert.match(h1Of(d.root), head);
    assert.deepEqual(filledOf(d.root), [button]);
    const cover = (p.insurance?.policies ?? []).some((x) => x.kind !== "ltc" && x.kind !== "disability" && x.benefit > 0);
    if (!cover) assert.doesNotMatch(textOf(d.root), /Your family is covered|\(none yet\)/);
    assert.deepEqual(wayOn(d.root, { key: "insurance/life-needs" }), [], "each 'More on this' row says its page's menu name");
    assert.equal(d.calls.update, 0, "drawing writes nothing");
  });
}

test("Life insurance needs, the retired couple: the lede says what carries the family; 'More on this' asks about Disability", async () => {
  const d = await drawn("insurance/life-needs", retiredCouplePlan(TODAY));
  assert.match(seen(d.root), /If one of you died this year, the savings you have would keep the family's plan on track\. See what else could go wrong ›/);
  const a = d.root.all().find((e) => e.tagName === "A" && textOf(e).includes("See what else could go wrong"));
  assert.equal(a.getAttribute("href"), "#/scenarios/stress-tests");
  const card = d.root.all().find((e) => e.dataset?.links !== undefined);
  assert.equal(textOf(card).trim(), "More on this Would anything replace the pay if you could not work? Disability ›");
});

test("Life insurance needs, the family (someone short): 'How to get it' is the one step; 'More on this' asks about Stress tests", async () => {
  const d = await drawn("insurance/life-needs", familyPlan(TODAY));
  const card = d.root.all().find((e) => e.dataset?.links !== undefined);
  assert.equal(textOf(card).trim(), "More on this What else could go wrong? Stress tests ›");
});

test("Life insurance needs, not ready: the first card is the headline and 25 words, the list and the two buttons", async () => {
  const d = await drawn("insurance/life-needs", app.plans.empty);
  const fc = firstCard(d.root);
  assert.equal(fc.text, "If one of you died, what would the family need to stay on track? This page works it out from your plan once it has:");
  assert.equal(fc.text.split(" ").length, 25);
  assert.ok(fc.words <= 25, `${fc.words} words by the check`);
  assert.ok(d.root.all().some((e) => e.tagName === "A" && e.getAttribute("href") === "#/retirement/projection" && textOf(e).trim() === "Will the money last?"));
});

test("Life insurance needs: the working and Social Security for the family are inside 'How we got $X', word for word, shut", async () => {
  for (const plan of [familyPlan(TODAY), arch("04-two-parents"), arch("07-multigenerational")]) {
    const p = app.migrate(structuredClone(plan));
    const d = await drawn("insurance/life-needs", p);
    const c = LN.compute(structuredClone(p), { today: d.ctx.fmt.today() });
    let checked = 0;
    for (const x of c.people.filter((y) => y.dependants && y.need > 0)) {
      const row = d.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === `how-${x.id}`);
      const b = x.plan?.benefits, ss = !!(b && (b.childMonthly > 0 || b.parentMonthly > 0));
      if (!(x.plan && x.plan.need !== null) && !ss) { assert.equal(row, undefined); continue; }
      assert.ok(row, `${x.name}: the part`);
      assert.equal(row.hasAttribute("open"), false, "shut until tapped");
      assert.equal(textOf(row.querySelector("summary")).replace(/\s+/g, " ").trim(), `How we got ${app.fmt.money(x.need)} ${x.method === "dime" ? "rule of thumb" : "your own plan"} ›`);
      const body = textOf(row);
      if (x.plan && x.plan.need !== null) assert.match(body, new RegExp(`How it is worked out: the smallest lump sum that keeps ${x.survivorName}'s plan`));
      if (ss) assert.match(body, /Social Security for the family On [A-Z][a-z]+'s record Social Security would pay .* This is in your plan's answer\./);
      checked++;
    }
    assert.ok(checked > 0, "at least one person's part");
    // nothing of it is in sight before a tap, for anyone with a need
    const need = c.people.filter((y) => y.dependants && y.need > 0 && y.plan && y.plan.need !== null).map((y) => y.survivorName);
    for (const s of need) assert.ok(!seen(d.root).includes(`How it is worked out: the smallest lump sum that keeps ${s}'s plan`), s);
    // the verdict line stays in sight
    assert.match(seen(d.root), /Short by about \$[\d,]+\./);
  }
});

test("Life insurance needs: opening every part writes nothing to the plan", async () => {
  const d = await drawn("insurance/life-needs", arch("04-two-parents"));
  for (const e of d.root.all().filter((x) => x.tagName === "DETAILS")) { e.setAttribute("open", ""); e.dispatchEvent?.({ type: "toggle" }); }
  assert.equal(d.calls.update, 0);
  assert.equal(d.calls.saved.length, 0);
});

// ---------------------------------------------------------------- Long-term care
const yrs = (n) => { const r = Math.round(n * 2) / 2; return `${r % 1 ? `${Math.floor(r)}½` : r} year${r === 1 ? "" : "s"}`; };
const carryOf = (p) => (p.maxYears >= LTC.MAX_YEARS ? `${LTC.MAX_YEARS} years or more` : `about ${yrs(p.maxYears ?? 0)}`);
const upTo = (p) => (p.maxYears >= LTC.MAX_YEARS ? `${LTC.MAX_YEARS} years or more` : `up to about ${yrs(p.maxYears ?? 0)}`);
const thou = (x) => app.fmt.money(Math.round(x / 1000) * 1000);

for (const [who, plan] of [["family", () => familyPlan(TODAY)], ["retiredCouple", () => retiredCouplePlan(TODAY)]]) {
  test(`Long-term care, ${who} (a couple who can pay): the headline says what the savings carry; one record per adult; first card at most 40 words`, async () => {
    const p = app.migrate(structuredClone(plan()));
    const d = await drawn("insurance/ltc", p);
    const c = LTC.compute(structuredClone(p), { today: d.ctx.fmt.today() });
    assert.equal(LTC.answerOf(c).state, "pays");
    const same = c.people.every((x) => carryOf(x) === carryOf(c.people[0]));
    const want = same ? `Your savings could pay for ${carryOf(c.people[0])} of care for either of you`
      : `Your savings could pay for ${upTo(c.people[0])} of care for ${c.people[0].name}, ${c.people.slice(1).map((x) => `${upTo(x)} for ${x.name}`).join(", ")}`;
    assert.equal(h1Of(d.root), want);
    const list = d.root.all().find((e) => e.tagName === "UL" && String(e.className).includes("records"));
    const lis = list.childNodes.filter((e) => e.tagName === "LI");
    assert.equal(lis.length, c.people.length);
    c.people.forEach((x, i) => {
      assert.equal(textOf(lis[i].querySelector(".rec-head")).trim(), `${x.name} about ${thou(x.costTotal)}`);
      assert.equal(textOf(lis[i].querySelector(".rec-sub")).trim(), `${yrs(x.years)} of ${c.care.short} from ${x.startAge} · the plan still lasts`);
    });
    const fc = firstCard(d.root);
    assert.ok(fc.words <= 40, `${fc.words} words: ${fc.text}`);
    assert.deepEqual(filledOf(d.root), ["Change the care to plan for"]);
    // "Counted: ..." moved into "Set my own numbers", word for word
    assert.doesNotMatch(seen(d.root), /Counted/);
    const own = d.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "care");
    assert.match(textOf(own), /Counted: 3 years of a nursing home from 85, at today's prices, for one of you at a time\./);
    assert.match(textOf(own.querySelector("summary")), /from age 85/);
    assert.deepEqual(wayOn(d.root, { key: "insurance/ltc" }), []);
    const more = d.root.all().find((e) => e.dataset?.links !== undefined);
    assert.equal(textOf(more).trim(), "More on this What policies do you have? Policies › How long might we live? How long to plan for ›");
  });
}

const fam = () => familyPlan(TODAY);
test("Long-term care, both short and one short: the short adult's whole sentence stays (what would pay for it), to the $1,000", async () => {
  const both = fam(); both.insurance = { policies: [], ltc: { years: 8 } };
  const d1 = await drawn("insurance/ltc", both);
  const t1 = seen(d1.root);
  assert.match(t1, /If Ana needed it: about \$[\d,]+,000; about \$[\d,]+,000 more saved today would pay for it, or a long-term care policy\./);
  assert.match(t1, /If Bo needed it: about \$[\d,]+,000; about \$[\d,]+,000 more saved today would pay for it, or a long-term care policy\./);
  assert.equal(d1.root.all().filter((e) => e.tagName === "UL" && String(e.className).includes("ltc-recs")).length, 0, "no one pays: no list");
  const one = fam(); one.insurance = { policies: [], ltc: { costFactor: 1.4 } }; one.retirement.longevity = { "p-ana": { sex: "f" }, "p-bo": { sex: "m" } };
  const d2 = await drawn("insurance/ltc", one);
  const t2 = seen(d2.root);
  assert.equal(h1Of(d2.root), "Care for Ana would make the money run out");
  assert.match(t2, /If Ana needed .*: about \$[\d,]+,000; about \$[\d,]+,000 more saved today would pay for it, or a long-term care policy\./);
  const lis = d2.root.all().find((e) => String(e.className).includes("ltc-recs")).childNodes.filter((e) => e.tagName === "LI");
  assert.deepEqual(lis.map((e) => textOf(e.querySelector(".rec-title")).trim()), ["Bo"]);
});

test("Long-term care, a policy on file with no name: 'your care policy', never 'with  paying'", async () => {
  const p = fam(); p.insurance = { policies: [{ id: "l", name: "", kind: "ltc", personId: "p-bo", benefit: 4500, premium: 150, period: "monthly", benefitYears: 3 }], ltc: { years: 6 } };
  const d = await drawn("insurance/ltc", p);
  const t = textOf(d.root);
  assert.match(t, /even with your care policy paying about \$[\d,]+,000 of it/);
  assert.doesNotMatch(t, /with {2}paying|with paying|with {2}/);
});

test("Long-term care, one adult who can pay: the headline is what the savings carry", async () => {
  const p = retiredCouplePlan(TODAY); p.household.people = p.household.people.filter((x) => x.id !== "p-sam");
  const q = app.migrate(structuredClone(p));
  const d = await drawn("insurance/ltc", q);
  const c = LTC.compute(structuredClone(q), { today: d.ctx.fmt.today() });
  assert.equal(h1Of(d.root), `Your savings could pay for ${carryOf(c.people[0])} of care`);
  assert.match(seen(d.root), /would cost about \$[\d,]+,000 at today's prices; your savings could carry /);
});

test("Long-term care, the empty plan: one line before the list, the question and the button as before", async () => {
  const d = await drawn("insurance/ltc", app.plans.empty);
  assert.equal(h1Of(d.root), "Could your savings pay for care?");
  assert.match(seen(d.root), /^ ?Could your savings pay for care\? It needs these first: a birth date on the People page/);
  assert.deepEqual(filledOf(d.root), ["Will the money last?"]);
});
