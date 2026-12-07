// tests/un-n5-answer-first.test.mjs -- usability batch un, n5 (2026-12-06; p5-human-capital-jargon, p5-hero-long,
// p5-career-pages-answer, p5-tiles-orphans): Human capital and Salary and raises open with one sentence a person can repeat.
//   Human capital: what the pay still to come is worth today and its share of everything; tiles "After tax" and "Saved now",
//     each with a line that finishes it; each earner's row says "is worth $X today" and the 6.0% and its reason wait in the
//     shut "How this is worked out"; nothing to value: one filled "Add your pay" (or "Add birth dates") and a quiet link;
//     a retired household is told so, with no zero.
//   Salary and raises: what the pay is now and what it grows to in today's dollars; "Pay now" / "Still to earn"; "More on
//     this" rows ask a question; nothing typed: one filled "Add your pay"; retired: said so, no zero.
// Words only: both compute() outputs are unchanged (tests/ua-a2-invariance.test.mjs holds them); the new helpers are additions.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { plans, T } from "./uf-f3-plans.mjs";
import * as fmt from "../core/format.js";
import { emptyPlan } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import * as HC from "../modules/career/human-capital/compute.js";
import * as SL from "../modules/career/salary/compute.js";

const ALL = await plans();
const url = (k) => new URL(`../modules/${k}/view.js`, import.meta.url).href;
const cls = (e) => e.className || "";
const shut = (el, root) => { for (let p = el.parentNode; p && p !== root; p = p.parentNode) if (p.tagName === "DETAILS" && !p.open) return true; return false; };
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(cls(e)))) && !/\b(secondary|chip|link|ghost)\b/.test(cls(e)) && !shut(e, root));
const isStat = (e) => cls(e).split(/\s+/).includes("stat");
const tileText = (e) => textOf(e).replace(/[\u200b]/g, "").replace(/\s+/g, " ").trim().replace(/^\$[\d,]+ /, "");
const h1 = (root) => textOf(root.all().find((e) => e.tagName === "H1")).replace(/\s+/g, " ").trim();
const seen = (root) => { const out = []; const go = (n) => { if (!n.tagName) { out.push(n.data ?? ""); return; } if (n.tagName === "STYLE") return; if (n.tagName === "DETAILS" && !n.open) { go(n.children.find((k) => k.tagName === "SUMMARY") ?? { data: "" }); return; } for (const k of n.childNodes) go(k); }; go(root); return out.join(" ").replace(/[\u200b]/g, "").replace(/\s+/g, " "); };
const hcMoney = (n) => fmt.money(Math.round(n), "USD");
const slMoney = (n) => fmt.money(Math.round(n / 10) * 10, "USD");
const fam = () => familyPlan(T);

// ---------------------------------------------------------------- Human capital
test("Human capital: headline says what the pay still to come is worth today and its share, for one earner, two and three", () => {
  const d = HC.compute(fam(), { today: T });
  const A = HC.headline(d, { money: hcMoney });
  assert.equal(A.case, "two");
  assert.equal(A.title, `The pay you both have yet to earn is worth ${hcMoney(d.total)} today, ${Math.round(d.share * 100)}% of everything you have`);
  assert.equal(A.line, null);
  const one = { ...d, people: d.people.slice(0, 1) };
  assert.match(HC.headline(one, { money: hcMoney }).title, /^The pay you have yet to earn is worth /);
  assert.equal(HC.headline(one).case, "one");
  const three = { ...d, people: [...d.people, { ...d.people[0], id: "x" }] };
  assert.match(HC.headline(three).title, /^The pay you all have yet to earn/);
  assert.equal(HC.headline({ ready: false }), null);
});

test("Human capital: nothing saved, near retiring and retired each say so; no zero in the sentence", () => {
  const d = HC.compute(fam(), { today: T });
  const none = HC.headline({ ...d, financial: 0, share: 1 }, { money: hcMoney });
  assert.ok(!/%|all of what/.test(none.title), none.title);
  assert.equal(none.line, "Nothing is saved yet, so for now this pay is everything you have.");
  assert.equal(HC.headline({ ...d, share: 0.997 }).title.endsWith(", nearly all of what you have"), true);
  const near = HC.headline({ ...d, people: d.people.map((p) => ({ ...p, years: 2 })) });
  assert.equal(near.case, "near"); assert.match(near.line, /^Retirement is close/);
  const gone = HC.headline({ ...d, total: 0, people: d.people.map((p) => ({ ...p, years: 0, value: 0 })) });
  assert.equal(gone.case, "retired"); assert.ok(!/\$|\d/.test(gone.title + gone.line), gone.title);
});

test("Human capital: whyNotReady names the missing step, and a retired household", () => {
  assert.equal(HC.whyNotReady(fam(), { today: T }), null);
  assert.equal(HC.whyNotReady(emptyPlan(), { today: T }), "both");
  assert.equal(HC.whyNotReady(retiredCouplePlan(), { today: T }), "retired");
  const noPay = fam(); noPay.income = [];
  assert.equal(HC.whyNotReady(noPay, { today: T }), "pay");
  const noBirth = fam(); for (const p of noBirth.household.people) p.birthDate = "";
  assert.equal(HC.whyNotReady(noBirth, { today: T }), "birth");
  for (const { name, plan } of ALL) assert.equal(HC.whyNotReady(structuredClone(plan), { today: T }) === null, HC.compute(structuredClone(plan), { today: T }).ready, name);
});

test("Human capital page: the answer, tiles that finish a thought, 'is worth $X today' on each row, the rate one tap away", async () => {
  const r = await renderPage(url("career/human-capital"), fam(), T);
  const d = HC.compute(fam(), { today: T });
  assert.equal(h1(r.root), HC.headlineShort(d, { money: hcMoney }).title);   // uy-y6: the short heading
  const tiles = r.root.all().filter(isStat).map(tileText);
  assert.deepEqual(tiles, ["After tax what the household would keep of it", "Saved now in savings and investments today"]);   // uy-y6: the caption says what it is
  const text = seen(r.root);
  for (const p of d.people) assert.ok(text.includes(`${hcMoney(p.pay)} a year for ${p.years} more years (to ${p.retireAge}) is worth ${hcMoney(p.value)} today, for a job about as steady as most.`), p.name);   // uy-y6: the steadiness in plain words
  assert.ok(!/reduced by|6\.0%|for each year away/.test(text), "the rate is not in the first view");
  const how = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how");
  assert.ok(how && !how.open, "How this is worked out, shut");
  assert.match(textOf(how), /6\.0% a year/); assert.match(textOf(how), /plan's bond return plus 2 percentage points/);
  assert.ok(textOf(r.root.all().find((e) => e.dataset?.part === "steady").querySelector("summary")).includes("How steady is each job?"));
  assert.equal(r.root.all().filter((e) => /\bhc-warn\b/.test(cls(e))).length, 2, "the amber lines on missing life insurance stand");
  // opening the part writes nothing
  how.open = true; how.dispatch?.("toggle");
  assert.equal(r.saved.length, 0);
});

test("Human capital page: nothing typed has one filled 'Add your pay' and a quiet link; retired says so with no zero", async () => {
  const e = await renderPage(url("career/human-capital"), emptyPlan(), T);
  assert.deepEqual(filled(e.root).map((x) => textOf(x)), ["Add your pay"]);
  assert.ok(e.root.all().some((x) => x.tagName === "A" && /hc-quiet/.test(cls(x)) && /People/.test(textOf(x))));
  const noBirth = fam(); for (const p of noBirth.household.people) p.birthDate = "";
  assert.deepEqual(filled((await renderPage(url("career/human-capital"), noBirth, T)).root).map((x) => textOf(x)), ["Add birth dates"]);
  const r = await renderPage(url("career/human-capital"), retiredCouplePlan(), T);
  assert.equal(h1(r.root), "No pay from work is left to value");
  assert.ok(!/\$0\b|\b0%/.test(r.text()));
});

test("Human capital page: every invented household opens on a sentence, never a bare zero", async () => {
  for (const { name, plan } of ALL) {
    const r = await renderPage(url("career/human-capital"), plan, T);
    const head = h1(r.root);
    assert.ok(head.length > 10, name);
    assert.ok(!/\$0\b/.test(seen(r.root).split("Pay still to come against savings")[0]), `${name}: ${head}`);
    assert.ok(filled(r.root).length <= 1, name);
  }
});

// ---------------------------------------------------------------- Salary and raises
const job = (plan, growth) => { for (const x of plan.income) if (x.type === "salary") x.growth = growth; return plan; };

test("Salary: headline says what the pay is now and grows to in today's dollars, ten years on", () => {
  const d = SL.compute(fam(), { today: T });
  const A = SL.headline(d, { money: slMoney });
  assert.equal(A.case, "flat"); assert.equal(A.year, d.year + 10);
  assert.equal(A.title, `Your pay of ${slMoney(d.total.pay)} a year buys about the same in ${d.year + 10}: the raises only keep up with prices`);
  const up = SL.headline(SL.compute(job(fam(), 0.05), { today: T }), { money: slMoney });
  assert.equal(up.case, "grows"); assert.match(up.title, /^Your pay of \$[\d,]+ a year grows to about \$[\d,]+ by \d{4}, in today's dollars$/);
  assert.ok(up.then > up.now);
  const down = SL.headline(SL.compute(job(fam(), 0.01), { today: T }), { money: slMoney });
  assert.equal(down.case, "shrinks"); assert.match(down.title, /buys less each year: about \$[\d,]+ by \d{4}, in today's dollars$/);
  assert.equal(SL.headline({ ready: false }), null);
});

test("Salary: near retiring looks only that far; nothing ahead says so with no zero", () => {
  const p = fam(); const ana = p.household.people.find((x) => x.name === "Ana"); const bo = p.household.people.find((x) => x.name === "Bo");
  ana.retirementAge = 40; bo.retirementAge = 41;
  const d = SL.compute(p, { today: T });
  const A = SL.headline(d, { money: slMoney });
  assert.ok(A.year - d.year < 10 && A.year - d.year > 0, String(A.year));
  assert.match(A.line, /^Retirement is \d+ years? away, so this looks only to \d{4}\.$/);
  const none = SL.headline({ ...d, jobs: d.jobs.map((j) => ({ ...j, atEnd: null, rows: [] })) }, { money: slMoney });
  assert.equal(none.case, "retiring"); assert.ok(!/\$0\b/.test(none.title + none.line));
});

test("Salary: whyNotReady tells nothing typed from retired", () => {
  assert.equal(SL.whyNotReady(fam(), { today: T }), null);
  assert.equal(SL.whyNotReady(emptyPlan(), { today: T }), "pay");
  assert.equal(SL.whyNotReady(retiredCouplePlan(), { today: T }), "retired");
  for (const { name, plan } of ALL) assert.equal(SL.whyNotReady(structuredClone(plan), { today: T }) === null, SL.compute(structuredClone(plan), { today: T }).ready, name);
});

test("Salary page: the answer, two tiles, 'More on this' rows that ask, the raise table still there", async () => {
  const r = await renderPage(url("career/salary"), fam(), T);
  const d = SL.compute(fam(), { today: T });
  assert.equal(h1(r.root), SL.headline(d, { money: slMoney }).title);
  const tiles = r.root.all().filter(isStat).slice(0, 2).map(tileText);
  assert.deepEqual(tiles, ["Pay now a year before tax, 2 jobs", "Still to earn before retiring, in today's dollars"]);
  const asks = r.root.all().filter((e) => /\brow-link\b/.test(cls(e))).map((e) => textOf(e.querySelector(".t")));
  assert.deepEqual(asks, ["Would another job pay more?", "Where do I change my pay or raise?", "What if prices rise faster?"]);
  assert.ok(asks.every((q) => q.endsWith("?")));
  const text = seen(r.root);
  assert.ok(text.includes("The next raise, in 2027") && text.includes("You keep"), "the raise table stands");
  assert.ok(!text.includes("Each job's pay from now until retirement"), "the long intro is gone");
});

test("Salary page: nothing typed has one filled 'Add your pay'; retired says so with no zero", async () => {
  const e = await renderPage(url("career/salary"), emptyPlan(), T);
  assert.deepEqual(filled(e.root).map((x) => textOf(x)), ["Add your pay"]);
  assert.equal(h1(e.root), "How will your pay grow?");
  const r = await renderPage(url("career/salary"), retiredCouplePlan(), T);
  assert.equal(h1(r.root), "No pay from a job to grow");
  assert.equal(filled(r.root).length, 0);
  assert.ok(!/\$0\b|\b0%/.test(r.text()));
  for (const { name, plan } of ALL) {
    const x = await renderPage(url("career/salary"), plan, T);
    assert.ok(h1(x.root).length > 10, name);
    assert.ok(filled(x.root).length <= 1, name);
  }
});
