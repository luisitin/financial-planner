// tests/uy-y6-equity-future-pay.test.mjs -- usability batch uy, track y6 (2026-12-07; p5-equity-empty-form-wall,
// p5-human-capital-words, p5-pay-to-come-two-numbers): Stock from work asks first ("Do you get stock from your employer?"),
// names each kind of grant in plain words and lets a person with no stock skip on; Human capital opens on
// "Your future pay is worth $X today", its share and what life insurance does about it, with one filled
// "Check your life insurance ›", and says how its figure differs from the one Salary and raises adds up.
// Words only: both compute() outputs are unchanged (the invariance digests hold them); headlineShort is an addition.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { plans, T } from "./uf-f3-plans.mjs";
import * as fmt from "../core/format.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import * as HC from "../modules/career/human-capital/compute.js";
import * as SL from "../modules/career/salary/compute.js";
import * as EQ from "../modules/career/equity/compute.js";

const ALL = await plans();
const url = (k) => new URL(`../modules/${k}/view.js`, import.meta.url).href;
const cls = (e) => e.className || "";
const shut = (el, root) => { for (let p = el.parentNode; p && p !== root; p = p.parentNode) if (p.tagName === "DETAILS" && !p.open) return true; return false; };
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(cls(e)))) && !/\b(secondary|chip|link|ghost)\b/.test(cls(e)) && !shut(e, root));
const noFilled = (root) => root.all().some((e) => e.dataset?.noFilled);
const h1 = (root) => textOf(root.all().find((e) => e.tagName === "H1")).replace(/\s+/g, " ").trim();
const money = (n) => fmt.money(Math.round(n), "USD");
const salaryOf = { "career/salary": SL.compute };
const linkRows = (root) => {
  const card = root.all().find((e) => e.dataset && "links" in e.dataset);
  return card ? card.all().filter((e) => e.tagName === "A").map((a) => ({ href: a.getAttribute("href"), says: textOf(a.all().find((x) => cls(x) === "d") ?? { all: () => [] }) })) : [];
};

test("headlineShort: the short title, the share, and what life insurance does, for one, two and many earners", () => {
  const d = HC.compute(familyPlan(T), { today: T });
  const A = HC.headlineShort(d, { money });
  assert.equal(A.title, `Your future pay is worth ${money(d.total)} today`);
  assert.equal(A.line, `That is ${Math.round(d.share * 100)}% of everything you both have, and no life insurance covers it yet.`);
  assert.equal(A.case, "two");
  const covered = (share) => ({ ...d, people: d.people.map((p) => ({ ...p, cover: 1, coverShare: share })) });
  assert.match(HC.headlineShort(covered(0.3)).line, /, and life insurance covers less than half of it\.$/);
  assert.match(HC.headlineShort(covered(0.8)).line, /everything you both have\.$/);
  const one = { ...d, people: [d.people[0]] };
  assert.match(HC.headlineShort(one).line, /^That is \d+% of everything you have,/);
  const three = { ...d, people: [...d.people, { ...d.people[0], id: "c" }] };
  assert.match(HC.headlineShort(three).line, /everything you all have/);
  assert.match(HC.headlineShort({ ...d, financial: 0, share: 1 }).line, /^Nothing is saved yet, so for now this pay is everything you both have,/);
  const near = { ...d, people: d.people.map((p) => ({ ...p, years: 2 })) };
  assert.equal(HC.headlineShort(near).line, HC.headline(near).line);
  assert.equal(HC.headlineShort({ ready: false }), null);
  const gone = { ...d, total: 0, people: d.people.map((p) => ({ ...p, years: 0, value: 0 })) };
  assert.deepEqual(HC.headlineShort(gone), HC.headline(gone));
});

test("Human capital, every household: one filled button (or marked), the short heading, the share, the two pay figures explained", async () => {
  for (const { name, plan } of ALL) {
    const r = await renderPage(url("career/human-capital"), structuredClone(plan), T, { computeOf: salaryOf });
    const f = filled(r.root);
    assert.ok(f.length === 1 || (f.length === 0 && noFilled(r.root)), `${name}: ${f.length} filled`);
    const d = HC.compute(structuredClone(plan), { today: T });
    if (!d.ready || !(d.total > 0)) continue;
    const A = HC.headlineShort(d, { money });
    assert.equal(h1(r.root), A.title, name);
    if (A.case !== "near" && d.financial > 0) assert.ok(A.line.includes(`That is ${Math.round(d.share * 100)}% of everything`), name);
    assert.equal(textOf(f[0]).trim(), "Check your life insurance ›", name);
    const s = SL.compute(structuredClone(plan), { today: T });
    const how = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "how");
    const said = textOf(how).includes(`Added up, the pay still to come is about ${money(s.total.lifetimeReal)} in today's dollars`);
    assert.equal(said, !!s.ready, `${name}: the added-up figure is Salary's`);
    assert.deepEqual(linkRows(r.root).map((x) => x.says), ["Disability", "Allocation"], name);
  }
});

test("Human capital: opening the ideas part writes nothing, and the two ideas are kept under it", async () => {
  const r = await renderPage(url("career/human-capital"), familyPlan(T), T, { computeOf: salaryOf });
  const ideas = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "ideas");
  assert.ok(ideas && !ideas.open);
  assert.match(textOf(ideas), /2 more ideas/); assert.match(textOf(ideas), /Invest around it\./); assert.match(textOf(ideas), /Grow it\./);
  ideas.open = true; ideas.dispatch?.("toggle");
  assert.equal(r.saved.length, 0);
});

test("Stock from work, every household: one filled button; with no grants it asks first, names the kinds plainly, lets you skip", async () => {
  for (const { name, plan } of ALL) {
    const r = await renderPage(url("career/equity"), structuredClone(plan), T);
    const f = filled(r.root);
    assert.ok(f.length === 1 || (f.length === 0 && noFilled(r.root)), `${name}: ${f.length} filled`);
    assert.deepEqual(linkRows(r.root).map((x) => x.says), ["Employer stock", "Work benefits", "Capital gains"], name);
    if (EQ.compute(structuredClone(plan), { today: T }).ready) continue;
    assert.equal(h1(r.root), "Do you get stock from your employer?", name);
    assert.ok(r.root.all().some((e) => e.tagName === "A" && e.getAttribute("href") === "#/career/side-income" && /Skip to Side income/.test(textOf(e))), name);
    const kind = r.root.all().find((e) => e.tagName === "SELECT" && e.getAttribute("name") === "kind");
    assert.deepEqual(kind.all().filter((o) => o.tagName === "OPTION").map((o) => textOf(o).trim()), [
      "Shares you get over time (restricted stock units, RSUs)",
      "The right to buy shares at a set price (nonqualified options)",
      "The right to buy shares at a set price, with special tax rules (incentive options)"], name);
    assert.equal(r.root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "shares").getAttribute("placeholder"), "e.g. 400", name);
  }
});
