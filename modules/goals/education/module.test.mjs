import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { compute, COSTS, DEFAULT_GROWTH } from "./compute.js";
import { planReturn } from "../../insurance/term-vs-permanent/compute.js";
import { pmtToReach, fv } from "../../../core/math/finance.js";
import { familyPlan } from "../../../qa/fixtures/family-plan.mjs";
import { emptyPlan } from "../../../core/schema/migrate.js";

const TODAY = "2026-10-30";
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("the published prices", () => {
  assert.equal(COSTS.public.yearly, 25850); assert.equal(COSTS.private.yearly, 60920);
});

test("no children: nothing to plan", () => {
  assert.equal(compute(emptyPlan(), { today: TODAY }).children.length, 0);
});

test("Cy: four public years from 2038, rising 4% a year; the college goal supplies what is set aside", () => {
  const p = familyPlan(TODAY);
  const d = compute(p, { today: TODAY });
  const c = d.children[0];
  assert.equal(c.startYear, 2038); assert.equal(c.years, 4); assert.equal(c.yearlyNow, 25850);
  for (const [i, x] of c.costs.entries()) near(x.cost, 25850 * Math.pow(1 + DEFAULT_GROWTH, 2038 + i - 2026));
  near(c.total, c.costs.reduce((s, x) => s + x.cost, 0));
  const r = planReturn(p);
  near(c.atStart, c.costs.reduce((s, x, i) => s + x.cost / Math.pow(1 + r, i), 0));
  assert.equal(c.goal.id, "g-col"); assert.equal(c.monthly, 250);
  near(c.neededMonthly, pmtToReach(r / 12, c.monthsLeft, c.atStart, c.saved), 1e-6);
  near(c.coveredShare, fv(r / 12, c.monthsLeft, 250, c.saved) / c.atStart, 1e-9);
});

test("per child: private, half covered, five years, a custom cost; 529 accounts when there is no goal", () => {
  const p = familyPlan(TODAY);
  p.goals = p.goals.filter((g) => g.id !== "g-col");
  p.accounts.push({ id: "c529", name: "Cy 529", type: "529", balance: 12000 });
  p.whatIfs = { college: { "p-cy": { type: "private", share: 0.5, years: 5 }, growth: 0.05 } };
  const c = compute(p, { today: TODAY }).children[0];
  assert.equal(c.type, "private"); assert.equal(c.costs.length, 5); assert.equal(c.share, 0.5); assert.equal(c.saved, 12000); assert.equal(c.goal, null);
  near(c.costs[0].cost, 60920 * Math.pow(1.05, 12));
  p.whatIfs.college["p-cy"] = { type: "custom", yearly: 10000 };
  assert.equal(compute(p, { today: TODAY }).children[0].yearlyNow, 10000);
});

// ---- 2026-11-02: a goal is a child's only when it names the child as a whole word; the shared pattern and rounding
import { namesPerson, EDUCATION_GOAL, shownAmount } from "./compute.js";

test("a child's name as a whole word ties the goal: 'Education fund' is not Ed's, 'University fund' is not Ty's", () => {
  assert.equal(namesPerson("Ed's college", "Ed"), true); assert.equal(namesPerson("COLLEGE FOR ED", "ed"), true);
  assert.equal(namesPerson("Education fund", "Ed"), false); assert.equal(namesPerson("University fund", "Ty"), false);
  assert.equal(namesPerson("College fund for Child 1", "Child 1"), true); assert.equal(namesPerson("Child 10's college", "Child 1"), false);
  assert.equal(namesPerson("Education", "Cat"), false); assert.equal(namesPerson("anything", ""), false);
  // two children: a goal naming neither is tied to neither (with one child it is still the child's, the lone-child rule)
  const p = familyPlan(TODAY);
  p.household.people = p.household.people.filter((x) => x.id !== "p-cy").concat([
    { id: "k-ed", name: "Ed", role: "dependent", birthDate: "2021-05-05" }, { id: "k-ann", name: "Ann", role: "dependent", birthDate: "2021-05-05" }]);
  p.goals = p.goals.filter((g) => g.id !== "g-col").concat([{ id: "g-fund", name: "Education fund", icon: "🎓", target: 100000, targetDate: "2039-08-15", priority: 2, saved: 0, fundedBy: [], monthly: 0, rate: null, inflates: true }]);
  assert.deepEqual(compute(p, { today: TODAY }).children.map((c) => [c.name, c.goal]), [["Ed", null], ["Ann", null]]);
  p.household.people = p.household.people.map((x) => (x.id === "k-ed" ? { ...x, name: "Ty" } : x));
  p.goals[p.goals.length - 1].name = "University fund";
  assert.deepEqual(compute(p, { today: TODAY }).children.map((c) => [c.name, c.goal]), [["Ty", null], ["Ann", null]]);
  // "Ed's college" is Ed's, and a 529 account named "Education 529" is not Ed's either (shared equally)
  p.household.people = p.household.people.map((x) => (x.id === "k-ed" ? { ...x, name: "Ed" } : x));
  p.goals[p.goals.length - 1].name = "Ed's college";
  p.accounts.push({ id: "e529", name: "Education 529", type: "529", balance: 8000 });
  const [ed, ann] = compute(p, { today: TODAY }).children;
  assert.deepEqual(ed.goal, { id: "g-fund", name: "Ed's college" }); assert.equal(ann.goal, null); assert.equal(ann.saved, 8000 / 2);
});

test("a goal named with 529 is an education goal (the one pattern Life insurance needs reads), and figures are shown to the $10", () => {
  assert.equal(EDUCATION_GOAL.test("Child 1 529"), true); assert.equal(EDUCATION_GOAL.test("Japan trip"), false);
  const p = familyPlan(TODAY);
  p.goals = p.goals.filter((g) => g.id !== "g-col").concat([{ id: "g-529", name: "Cy 529", icon: "🎯", target: 50000, targetDate: "2038-08-15", priority: 2, saved: 0, fundedBy: [], monthly: 0, rate: null, inflates: true }]);
  assert.deepEqual(compute(p, { today: TODAY }).children[0].goal, { id: "g-529", name: "Cy 529" });
  assert.equal(shownAmount(120113.2), 120110); assert.equal(shownAmount(104915), 104920);
});

// ---- fifth pass (2026-11-02): with one child, the first education goal is the child's only when it names nobody else
test("one child: a goal naming another person is never the child's (Mia with no birth date, in either order; an adult's own school first)", () => {
  const goal = (id, name, target, saved = 0) => ({ id, name, icon: "🎓", target, targetDate: "2030-08-15", priority: 2, saved, fundedBy: [], monthly: 0, rate: null, inflates: true });
  const edu = goal("g-edu", "Education", 0);
  const withMia = (goals) => {
    const p = familyPlan(TODAY);
    p.household.people.push({ id: "p-mia", name: "Mia", role: "dependent", birthDate: "" });   // Mia: no birth date, so Cy is the only child
    p.goals = p.goals.filter((g) => g.id !== "g-col").concat(goals);
    return compute(p, { today: TODAY }).children;
  };
  // "Mia college" first or second: Cy's goal is Get started's "Education" (it was "Mia college" when listed first)
  for (const goals of [[goal("g-mia", "Mia college", 40000), edu], [edu, goal("g-mia", "Mia college", 40000)]]) {
    const kids = withMia(goals);
    assert.deepEqual(kids.map((c) => [c.name, c.goal]), [["Cy", { id: "g-edu", name: "Education" }]], goals[0].name);
  }
  // "Mia college" alone: it is Mia's, so Cy has no goal (and nothing set aside from it)
  assert.deepEqual(withMia([goal("g-mia", "Mia college", 40000, 9000)]).map((c) => [c.name, c.goal, c.saved]), [["Cy", null, 0]]);
  // an adult's own goal listed first ("Ana's night school", $2,000 saved) is Ana's, not Cy's: Cy's is "Education"
  const p = familyPlan(TODAY);
  p.goals = [goal("g-ana", "Ana's night school", 6000, 2000), edu, ...p.goals.filter((g) => g.id !== "g-col")];
  const [cy] = compute(p, { today: TODAY }).children;
  assert.deepEqual(cy.goal, { id: "g-edu", name: "Education" }); assert.equal(cy.saved, 0);
});

// Round 8 item 18 (equity-5): children already in college -- what is still to pay, a goal never dated in the past, the FAFSA,
// and the American Opportunity credit only under its income limit
/** Marcus and Lin (invented, as the round-8 tester's plan): $210,000 and $30,000, two children in a public college. */
function inCollege() {
  const p = emptyPlan();
  p.household = { people: [{ id: "p-m", name: "Marcus", role: "self", birthDate: "1972-03-15" }, { id: "p-l", name: "Lin", role: "partner", birthDate: "1974-05-15" },
    { id: "k-1", name: "Child 1", role: "dependent", birthDate: "2007-07-15" }, { id: "k-2", name: "Child 2", role: "dependent", birthDate: "2005-07-15" }], filingStatus: "married_joint", state: "WA" };
  p.income = [{ id: "i-m", name: "Pay", type: "salary", personId: "p-m", amount: 210000, period: "annual", growth: 0, taxable: true }, { id: "i-l", name: "Pay", type: "salary", personId: "p-l", amount: 30000, period: "annual", growth: 0, taxable: true }];
  return p;
}
const T8 = "2026-11-06";

test("round 8 item 18: a child in the last year of college: about one year still to pay, and the goal is dated at the next bill", () => {
  const d = compute(inCollege(), { today: T8 });
  const [c1, c2] = d.children;
  // Child 2 started in 2023: 2023-24, 2024-25 and 2025-26 are over; 2026-27 has begun and its spring bill (January 15, 2027)
  // is still ahead. (Review D7: the fall bill has come due, so what is left of it is the spring half of $25,850, the page's
  // 2025-26 price, prices not yet risen for the year that started in 2026; it counted in full before.)
  assert.equal(c2.started, true);
  assert.deepEqual(c2.left.map((x) => x.label), ["2026-27"]);
  near(c2.stillToPay, 12925, 0.01);
  assert.equal(c2.nextBill, "2027-01-15");
  near(c2.nextYearCost, 12925, 0.01);
  assert.ok(c2.stillToPay > 12000 && c2.stillToPay < 14000, "about half a year");
  // Child 1 (from 2025): this year's spring half, 2027-28 and 2028-29
  assert.deepEqual(c1.left.map((x) => x.label), ["2026-27", "2027-28", "2028-29"]);
  near(c1.stillToPay, 12925 + 25850 * 1.04 + 25850 * 1.04 ** 2, 0.01);
  assert.equal(c1.nextBill, "2027-01-15");
  // the FAFSA: for the next school year still to begin (2027-28 for Child 1, open since October 1, 2026 at the latest,
  // 20 U.S.C. 1090(d)(4)(A)); none for Child 2, whose last year has begun
  assert.deepEqual(c1.fafsa, { year: 2027, label: "2027-28", opens: "2026-10-01", open: true });
  assert.equal(c2.fafsa ?? null, null);
  // $213,000 of income (joint): over the $180,000 where the American Opportunity credit ends (Pub. 970, IRC 25A(d))
  assert.equal(d.aotc ?? null, null);
});

test("round 8 item 18: the American Opportunity credit is named under its income limit, shrinking from $160,000 joint", () => {
  const p = inCollege();
  p.income[0].amount = 120000;   // $150,000 in all: the whole credit
  const d = compute(p, { today: T8 });
  assert.equal(d.aotc.status, "full"); assert.equal(d.aotc.students, 2); assert.equal(d.aotc.perStudent, 2500);
  p.income[0].amount = 140000;   // $170,000: in the $160,000 to $180,000 range where it shrinks
  assert.equal(compute(p, { today: T8 }).aotc.status, "partial");
  p.income[0].amount = 150000;   // $180,000: none
  assert.equal(compute(p, { today: T8 }).aotc ?? null, null);
  p.income[0].amount = 140000;
  p.household.filingStatus = "married_separate";
  assert.equal(compute(p, { today: T8 }).aotc ?? null, null, "no credit on a separate return");
});

test("round 8 item 18: once every school year is over, nothing is still to pay; a child years away has no FAFSA line yet", () => {
  const p = inCollege();
  const later = compute(p, { today: "2027-06-01" });
  assert.equal(later.children[1].finished, true); assert.equal(later.children[1].stillToPay, 0); assert.equal(later.children[1].nextBill, null);
  const fam = compute(familyPlan(TODAY), { today: TODAY }).children[0];
  assert.equal(fam.fafsa ?? null, null, "Cy starts in 2038");
  assert.equal(fam.stillToPay, undefined, "a child not yet in college reads exactly as before");
  assert.equal(fam.started, false);
});

test("round 8 item 18: the goal button's goal for a child in college: next school year's cost, dated at the next bill, never in the past", async () => {
  const { render } = await import("./view.js");
  const fmt = await import("../../../core/format.js");
  const p = inCollege();
  p.goals = [{ id: "g-old", name: "Child 2's college", icon: "🎓", target: 103000, targetDate: "2023-08-15", priority: 2, saved: 0, fundedBy: [], monthly: 0, rate: null, inflates: true }];
  const node = (tag, kids = [], extra = {}) => { const x = { tag, kids: [], style: {}, ...extra, append(...k) { for (const c of k.flat(Infinity)) if (c !== null && c !== undefined && c !== false) x.kids.push(c); }, remove() {}, get textContent() { return x.kids.map((c) => (typeof c === "object" ? c.textContent : String(c))).join(" "); } }; x.append(...kids); return x; };
  const isAttrs = (a) => a && typeof a === "object" && !Array.isArray(a) && !("kids" in a);
  let n = 0;
  const ui = { h: (tag, a, ...k) => node(tag, isAttrs(a) ? k : [a, ...k]), card: (t, ...k) => node("card", [t, ...k]), button: (l, fn) => node("button", [l], { onClick: fn }), notice: (lv, t) => node("notice", [t]), row: (...k) => node("row", k), stat: (l, v, s) => node("stat", [l, v, s]), form: () => node("form"), uid: () => `new-${++n}` };
  const all = (x, out = []) => { if (typeof x !== "object") return out; if (x.tag === "button") out.push(x); for (const c of x.kids) all(c, out); return out; };
  const root = node("root");
  render(root, { ui, fmt: { ...fmt, today: () => T8 }, plan: p, store: { update(fn) { fn(p); } } });
  assert.match(root.textContent, /Still to pay/);
  assert.match(root.textContent, /2026-27/);
  assert.doesNotMatch(root.textContent, /0% covered|covers about 0%/);
  all(root).find((b) => /^Update "Child 2's college"/.test(b.textContent)).onClick();
  const g = p.goals.find((x) => x.id === "g-old");
  // (review D7: the spring half, $12,925, to the $10 as the page shows it)
  assert.equal(g.targetDate, "2027-01-15"); assert.equal(g.target, 12930); assert.equal(g.inflates, false);
  all(root).find((b) => /^Make it Child 1's goal/.test(b.textContent)).onClick();
  const g1 = p.goals.find((x) => x.name === "Child 1's college, 2026-27");
  assert.ok(g1 && g1.targetDate === "2027-01-15" && g1.target === 12930, JSON.stringify(g1));
  assert.ok(p.goals.every((x) => x.targetDate > T8));
});

// Round 8 batch 2 review (money D7): the page's own two-bill model (BILLS: August 15 and January 15) puts half a school year on
// each bill; once the fall bill has come due, what is left of that year is its spring half, so the goal written for the January
// bill asked for the whole year (and "$12,914 a month" for each child, $28,404 on Goals)
test("round 8 review D7: after the fall bill, a school year under way has its spring half left", () => {
  const [c1, c2] = compute(inCollege(), { today: T8 }).children;
  assert.deepEqual(c2.left.map((x) => [x.label, x.part ?? "year"]), [["2026-27", "spring"]]);
  near(c2.nextYearCost, 25850 / 2, 0.01); near(c2.stillToPay, 12925, 0.01);
  assert.equal(c2.nextBill, "2027-01-15");
  // Child 1: 2026-27's spring half, then 2027-28 and 2028-29 in full (4% a year)
  near(c1.stillToPay, 12925 + 25850 * 1.04 + 25850 * 1.04 ** 2, 0.01);
  // before the fall bill the whole year is still ahead, due from its fall bill
  const july = compute(inCollege(), { today: "2026-07-01" }).children[1];
  assert.deepEqual(july.left.map((x) => [x.label, x.part ?? "year"]), [["2026-27", "year"]]);
  near(july.nextYearCost, 25850, 0.01); assert.equal(july.nextBill, "2026-08-15");
});

// Round 8 batch 2 review (UX 1): a generic "Education" goal stayed next to the new per-child goals, so college was counted twice;
// the button offers to turn it into the child's goal, keeping what is set aside for it
test("round 8 review UX 1: a generic Education goal naming no child is offered as the one to turn into a child's goal", async () => {
  const { render } = await import("./view.js");
  const fmt = await import("../../../core/format.js");
  const p = inCollege();
  p.goals = [{ id: "g-edu", name: "Education", icon: "🎓", target: 90000, targetDate: "2029-11-01", priority: 2, saved: 5000, fundedBy: [], monthly: 300, rate: null, inflates: true }];
  assert.deepEqual(compute(p, { today: T8 }).generic, { id: "g-edu", name: "Education" });
  const node = (tag, kids = [], extra = {}) => { const x = { tag, kids: [], style: {}, ...extra, append(...k) { for (const c of k.flat(Infinity)) if (c !== null && c !== undefined && c !== false) x.kids.push(c); }, remove() {}, get textContent() { return x.kids.map((c) => (typeof c === "object" ? c.textContent : String(c))).join(" "); } }; x.append(...kids); return x; };
  const isAttrs = (a) => a && typeof a === "object" && !Array.isArray(a) && !("kids" in a);
  let n = 0;
  const ui = { h: (tag, a, ...k) => node(tag, isAttrs(a) ? k : [a, ...k]), card: (t, ...k) => node("card", [t, ...k]), button: (l, fn) => node("button", [l], { onClick: fn }), notice: (lv, t) => node("notice", [t]), row: (...k) => node("row", k), stat: (l, v, s) => node("stat", [l, v, s]), form: () => node("form"), uid: () => `new-${++n}` };
  const all = (x, out = []) => { if (typeof x !== "object") return out; if (x.tag === "button") out.push(x); for (const c of x.kids) all(c, out); return out; };
  const root = node("root");
  render(root, { ui, fmt: { ...fmt, today: () => T8 }, plan: p, store: { update(fn) { fn(p); } } });
  assert.match(root.textContent, /Next bill/); assert.match(root.textContent, /spring half/);
  all(root).find((b) => /^Use "Education" for Child 2/.test(b.textContent)).onClick();
  assert.equal(p.goals.length, 1, "one goal, not two");
  assert.deepEqual([p.goals[0].id, p.goals[0].name, p.goals[0].target, p.goals[0].targetDate, p.goals[0].saved, p.goals[0].monthly, p.goals[0].inflates], ["g-edu", "Child 2's college, 2026-27", 12930, "2027-01-15", 5000, 300, false]);
});

// Round 8 verify (2026-11-06): with a child still to start college, a goal naming nobody may well be that child's ("College
// fund", $150,000 by 2036), and the filled button turned it into the older child's spring bill, $12,930 by January, with its
// saving. It is offered only while every child has begun college.
test("round 8 verify: a generic college goal is not offered to a child in college while a younger child is still to start", () => {
  const p = inCollege();
  p.household.people.push({ id: "k3", name: "Child 3", role: "dependent", birthDate: "2018-05-01" });
  p.goals = [{ id: "g-fund", name: "College fund", icon: "🎓", target: 150000, targetDate: "2036-08-15", priority: 2, saved: 20000, fundedBy: [], monthly: 400, rate: null, inflates: true }];
  assert.equal(compute(p, { today: T8 }).generic ?? null, null);
  // every child in college (the equity family): offered, as before
  p.household.people = p.household.people.filter((x) => x.id !== "k3");
  assert.deepEqual(compute(p, { today: T8 }).generic, { id: "g-fund", name: "College fund" });
});

// Round 8 verify (2026-11-06): a school year already begun was priced at this calendar year's price, so on January 1 the spring
// half of 2026-27 rose from $12,925 to $13,442 for the same January 15 bill. Each school year is priced as its own.
test("round 8 verify: the spring bill of a year under way keeps its price across January 1", () => {
  const dec = compute(inCollege(), { today: "2026-12-20" }).children[1];
  const jan = compute(inCollege(), { today: "2027-01-14" }).children[1];
  near(dec.nextYearCost, 12925, 0.01); near(jan.nextYearCost, 12925, 0.01); assert.equal(jan.nextBill, "2027-01-15");
  // Child 1 in January: the spring half of 2026-27, then 2027-28 and 2028-29 as before
  near(compute(inCollege(), { today: "2027-01-14" }).children[0].stillToPay, 12925 + 25850 * 1.04 + 25850 * 1.04 ** 2, 0.01);
});

// path part 3: the first screen says things in plain words (the path walk's banned-word check, qa/flows/path-walk.js, runs it in the browser)
test("part 3: plain words on the first screen: no hard word in this page's view or compute strings", () => {
  const strip = (t) => t.replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[^]*?\*\//g, "");
  const view = strip(fs.readFileSync(fileURLToPath(new URL("./view.js", import.meta.url)), "utf8"));
  for (const w of ['faster than prices in general']) assert.ok(view.includes(w), w);
  for (const w of ['faster than inflation']) assert.ok(!view.includes(w), w);
});

// smart guesses C5 (2026-11-13): Get started's Education goal left blank takes this page's own "Make it a goal" figure
test("educationTarget: each child's 'Make it a goal' figure (today's money x share, to the $1,000), summed; compute() unchanged", async () => {
  const { educationTarget } = await import("./compute.js");
  const p = familyPlan("2026-11-02");
  const before = JSON.stringify(compute(p, { today: "2026-11-02" }));
  const t = educationTarget(p, { today: "2026-11-02" });
  const kids = compute(p, { today: "2026-11-02" }).children.filter((c) => !c.started);
  assert.ok(kids.length > 0);
  assert.deepEqual(t.children.map((c) => c.value), kids.map((c) => Math.round((c.totalToday * c.share) / 1000) * 1000));
  assert.equal(t.total, t.children.reduce((s, c) => s + c.value, 0));
  assert.equal(JSON.stringify(compute(p, { today: "2026-11-02" })), before);
  assert.equal(educationTarget(emptyPlan(), { today: "2026-11-02" }), null, "no child with a birth year");
});

// ---- our guess in an empty "A cost I enter" box (smart guesses C9, spec 12.1 K3): gray, counted while empty, never saved
import { estimators, publicYearNow, COSTS_READ } from "./compute.js";
import { PREVIEW_LINE } from "./view.js";
import { estimate, checkEstimators } from "../../../core/estimate/index.js";
import { TABLES } from "../../overview/guesses/compute.js";
import { migrate } from "../../../core/schema/migrate.js";
import { renterDebtPlan } from "../../../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../../../qa/fixtures/retired-couple-plan.mjs";
import { previewsOf } from "./compute.js";
import { compute as planOf } from "../../overview/plan/compute.js";
import { compute as lifeNeedsOf } from "../../insurance/life-needs/compute.js";
import { collegeBills } from "../../overview/next-best-action/compute.js";
import { compute as goalsOf } from "../goals/compute.js";

const T13 = "2026-11-13";
const OPTS = { estimators, tables: TABLES, today: T13 };
const customBlank = () => { const p = familyPlan(T13); p.whatIfs = { college: { "p-cy": { type: "custom", yearly: null } } }; return p; };

test("C9 goals/education:yearly: a public in-state year at published prices, grown to this year at the plan's college growth", () => {
  assert.deepEqual(checkEstimators(estimators), []);
  assert.equal(publicYearNow(familyPlan(T13), T13), 25850, "2026: the 2025-26 price (as the page counts public)");
  near(publicYearNow(familyPlan(T13), "2027-03-01"), 25850 * 1.04);
  const g = familyPlan(T13); g.whatIfs = { college: { growth: 0.05 } };
  near(publicYearNow(g, "2028-01-01"), 25850 * 1.05 * 1.05);
  const e = estimate(familyPlan(T13), "goals/education:yearly", OPTS);
  assert.deepEqual([e.value, e.why, e.basis, e.dataAsOf, e.unit], [25850, "a year at a public in-state college, at published prices", "yours", COSTS_READ, "year"]);
  const eur = familyPlan(T13); eur.meta.currency = "EUR";
  assert.equal(estimate(eur, "goals/education:yearly", OPTS), null, "no U.S. price outside the U.S.");
});
test("C9 invariance and previews: an empty custom cost is 0 with previews: null (as before) and our figure with them; typed wins", () => {
  for (const p of [familyPlan(T13), renterDebtPlan(), retiredCouplePlan(T13), migrate(emptyPlan()), customBlank()]) {
    const a = compute(p, { today: T13, previews: null });
    assert.ok(a.children.every((c) => !("previewed" in c)), "no new key without previews");
    assert.deepEqual(compute(p, { today: T13, previews: false }), a);
  }
  assert.equal(compute(customBlank(), { today: T13, previews: null }).children[0].yearlyNow, 0, "as before: an empty custom cost is $0");
  const d = compute(customBlank(), { today: T13, previews: { yearly: 25850 } });
  assert.deepEqual([d.children[0].yearlyNow, d.children[0].previewed], [25850, true]);
  near(d.children[0].total, d.children[0].costs.reduce((t, x) => t + x.cost, 0));
  const typed = customBlank(); typed.whatIfs.college["p-cy"].yearly = 18000;
  assert.deepEqual([compute(typed, { today: T13, previews: { yearly: 25850 } }).children[0].yearlyNow, compute(typed, { today: T13, previews: { yearly: 25850 } }).children[0].previewed], [18000, false]);
  const pub = compute(familyPlan(T13), { today: T13, previews: { yearly: 99999 } });
  assert.deepEqual([pub.children[0].yearlyNow, pub.children[0].previewed], [25850, false], "only a custom cost left empty");
  const { children: c0, ...rest0 } = compute(familyPlan(T13), { today: T13, previews: null });
  const { children: c1, ...rest1 } = pub;
  assert.deepEqual(rest1, rest0); assert.deepEqual(c1.map(({ previewed, ...x }) => x), c0, "the rest of the answer is the same");
});

async function drawEdu(plan0, { guess = true } = {}) {
  const { FakeElement, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const ui = await import("../../../core/ui/dom.js"); const fmt = await import("../../../core/format.js");
  const { render } = await import("./view.js");
  const p = migrate(structuredClone(plan0)); const saved = []; const root = new FakeElement("main");
  render(root, { ui, fmt: { ...fmt, today: () => T13 }, plan: p, route: { rest: [], query: {} }, module: { group: "goals", id: "education" }, computeOf: () => null,
    store: { get: () => p, update: (fn) => { const d = structuredClone(p); fn(d); saved.push(d); } },
    ...(guess ? { guess: (k, o = {}) => estimate(p, k, { ...OPTS, ...o }) } : {}) });
  return { root, saved, textOf };
}
const openParts = (root) => Object.fromEntries(root.querySelectorAll("details").filter((x) => x.dataset.part).map((x) => [x.dataset.part, x.hasAttribute("open")]));

test("C9 the page: an empty custom cost shows our gray figure, the line says so, and opening writes nothing", async () => {
  await drawEdu(customBlank());   // (a confirmation an earlier test left is said once)
  const { root, saved, textOf } = await drawEdu(customBlank());
  assert.equal(saved.length, 0);
  const box = root.querySelector('[name="yearly"]');
  assert.equal(box.getAttribute("placeholder"), "25,850");
  assert.match(textOf(box.closest("label")), /Our guess: a year at a public in-state college, at published prices\./);
  const line = root.querySelectorAll("p").find((x) => textOf(x) === PREVIEW_LINE);
  assert.ok(line, "the line is in the child's card");
  for (let a = line.parentNode; a; a = a.parentNode) assert.ok(!(a.tagName === "DETAILS" && !a.hasAttribute("open")), "never folded away");
  assert.doesNotMatch(textOf(root), /\$0\s*Four years would cost/, "the custom cost is no longer $0");
  // a public college: no gray figure, no line
  const pub = await drawEdu(familyPlan(T13));
  assert.doesNotMatch(pub.textOf(pub.root), /our guess for now/i);
  // no guesses (another currency): an empty custom cost is $0 as before, and the box has no gray figure
  const eur = customBlank(); eur.meta.currency = "EUR";
  const none = await drawEdu(eur);
  assert.equal(none.root.querySelector('[name="yearly"]').getAttribute("placeholder") ?? "", "");
  assert.doesNotMatch(none.textOf(none.root), /our guess/i);
  // the page no longer leans on ctx.guess (compute counts our figure): a shell without it draws the same page
  const bare = await drawEdu(customBlank(), { guess: false });
  assert.equal(bare.textOf(bare.root), textOf(root));
});
test("C9 (critic e9 F2) an empty custom cost counts the same on Education, Your plan, Next best action and Life insurance needs", () => {
  const p = customBlank();
  const d = compute(p, { today: T13 });
  const cy = d.children.find((c) => c.id === "p-cy");
  // left out, the preview is our own: exactly what the shell's ctx.guess gives the page
  assert.equal(previewsOf(p, { today: T13 }).yearly.value, estimate(p, "goals/education:yearly", OPTS).value);
  assert.deepEqual(d, compute(p, { today: T13, previews: { yearly: estimate(p, "goals/education:yearly", OPTS).value } }));
  assert.deepEqual([cy.yearlyNow, cy.previewed], [25850, true]);
  // 25,850 x (1.04^12 + 1.04^13 + 1.04^14 + 1.04^15), Cy starting in 2038
  near(cy.total, [12, 13, 14, 15].reduce((t, n) => t + 25850 * Math.pow(1.04, n), 0), 1e-6);
  // Your plan's college line quotes it (it said "would cost about $0")
  const row = planOf(p, { today: T13 }).groups.flatMap((g) => g.rows).find((r) => r.key === "college");
  const kids = d.children.reduce((t, c) => t + c.total, 0);
  assert.equal(row.figure, kids);
  assert.ok(row.figure > 100000);
  // Life insurance needs counts the college the page shows (it left the custom cost out): our public in-state year, so the
  // same need as a child on Public
  assert.equal(compute(p, { today: T13, previews: null }).children.find((c) => c.id === "p-cy").total, 0, "the test can tell: with no guess the cost is $0");
  const ln = lifeNeedsOf(p, { today: T13 }), lnPublic = lifeNeedsOf(familyPlan(T13), { today: T13 });
  assert.ok(ln.people[0].dime.education > 0);
  assert.equal(ln.people[0].dime.education, lnPublic.people[0].dime.education);
  assert.equal(ln.people[0].plan.need, lnPublic.people[0].plan.need);
  // Next best action's college bill reads the same compute: a child in college, a custom cost left empty (it said $0)
  const q = familyPlan(T13); q.household.people.find((x) => x.id === "p-cy").birthDate = "2007-03-01";
  q.whatIfs = { college: { "p-cy": { type: "custom", yearly: null } } };
  const edu = compute(q, { today: T13 }).children.find((c) => c.id === "p-cy");
  const bills = collegeBills(q, T13, [...goalsOf(q, { today: T13 }).goals, { id: "gc", name: "Cy's college, 2026-27", status: "past due", planner: { page: "goals/education" } }]);
  assert.ok(edu.nextYearCost > 0, "the bill is our public year, not $0");
  assert.equal([...bills.values()][0]?.amount, edu.nextYearCost);
});
test("C9 (critic e9 F6, F7) the cost box, its gray figure and its line show only for \"A cost I enter\"; no stray example", async () => {
  const { fullSelectors } = await import("../../../qa/fixtures/fake-dom.mjs");
  fullSelectors();   // the page finds its kind box with 'select[name="type"]', as a browser does
  const pub = await drawEdu(familyPlan(T13));
  const lab = pub.root.querySelector('[name="yearly"]').closest("label");
  assert.equal(lab.style.display, "none", "Public: the box is not shown (hidden alone lost to .field { display: flex })");
  const cus = await drawEdu(customBlank());
  assert.equal(cus.root.querySelector('[name="yearly"]').closest("label").style.display, "");
  // switching the kind in the form shows it, with our gray figure
  const sel = pub.root.querySelector('select[name="type"]');
  sel.value = "custom"; sel.dispatch("change");
  assert.equal(lab.style.display, "");
  assert.equal(pub.root.querySelector('[name="yearly"]').getAttribute("placeholder"), "25,850");
  // no percent box keeps the kit's "e.g. 7": gray means counted; and every help line starts as a sentence (P8)
  for (const b of pub.root.querySelectorAll("input")) assert.notEqual(b.getAttribute("placeholder"), "e.g. 7", b.getAttribute("name"));
  for (const h of pub.root.querySelectorAll(".help")) assert.match(pub.textOf(h), /^[A-Z0-9]/, `"${pub.textOf(h)}" starts in lower case`);
});
test("C9 S11 (R17): saving a child's college with the cost left empty saves no figure, and only that part stays open", async () => {
  const a = await drawEdu(customBlank());
  const before = openParts(a.root);
  assert.deepEqual(before, { "college-p-cy": false, borrow: false, state: false, school: false, growth: false });
  a.root.querySelector('[name="yearly"]').closest("form").dispatch("submit");
  assert.equal(a.saved.length, 1);
  assert.equal(a.saved[0].whatIfs.college["p-cy"].yearly, null, "our figure is never written");
  assert.equal(a.saved[0].guesses, undefined);
  const b = await drawEdu(a.saved[0]);
  assert.deepEqual(openParts(b.root), { "college-p-cy": true, borrow: false, state: false, school: false, growth: false }, "the part just saved stays open; no other moves");
  assert.match(b.textOf(b.root), /college saved\./);
  // the growth row: saving it opens only itself
  const c = await drawEdu(familyPlan(T13));
  c.root.querySelector('[name="growth"]').value = "5";
  c.root.querySelector('[name="growth"]').closest("form").dispatch("submit");
  assert.equal(c.saved[0].whatIfs.college.growth, 0.05);
  const e = await drawEdu(c.saved[0]);
  assert.deepEqual(openParts(e.root), { "college-p-cy": false, borrow: false, state: false, school: false, growth: true });
  assert.match(e.textOf(e.root.querySelectorAll("details").find((x) => x.dataset.part === "growth")), /At 5\.0% a year, a public in-state year \(\$25,850 in 2025-26\) would cost about \$\d/);
});

test("C9 the growth row's sentence: what the rate does to the first child still to start, else the rate alone", async () => {
  const { growthExample } = await import("./view.js");
  const money = (n) => `$${Math.round(n / 10) * 10}`;
  const d = compute(familyPlan(T13), { today: T13 });
  assert.equal(growthExample(d, money), `At 4.0% a year, a public in-state year ($25850 in 2025-26) would cost about $${Math.round(25850 * Math.pow(1.04, 2038 - 2026) / 10) * 10} in 2038, when Cy starts.`);
  assert.equal(growthExample({ growth: 0.05, costYear: 2025, children: [{ started: true }] }, money), "The plan assumes 5.0% a year for college prices.");
});

// ---------------------------------------------------------------- gap list, next 60, item 3: your state's tax break (map U4)
import { stateBreak, STATE_EXAMPLE } from "./compute.js";
import { stateSentence, stateCounted, stateRateHelp, rateWords, rateText, STATE_CHECK, stateSaved, stateStatus } from "./view.js";
const money10 = (n) => `$${(Math.round(n / 10) * 10).toLocaleString("en-US")}`;   // the page's own rounding (shownAmount)
/** The family, moved to Colorado (a flat 4.4% on the State tax page), with what they typed in the state row. */
const inColorado = (college = {}) => { const p = familyPlan(T13); p.household.state = "CO"; p.whatIfs = { college }; return p; };
const partOf = (root, id) => root.querySelectorAll("details").find((x) => x.dataset.part === id);

test("state break: no child still to start (empty plan, every child in college) draws no row", () => {
  assert.equal(stateBreak(emptyPlan(), { today: T13 }), null);
  assert.equal(stateBreak(inCollege(), { today: T8 }), null);
});
test("state break: a state with no income tax on pay says so, whatever is typed for the deduction (Texas)", () => {
  for (const college of [{}, { stateDeduction: 5000 }]) {
    const p = familyPlan(T13); p.whatIfs = { college };
    const s = stateBreak(p, { today: T13 });
    assert.deepEqual([s.case, s.name, s.rate, s.rateFrom, s.yearly], ["none", "Texas", 0, "none", null]);
    assert.equal(stateSentence(s, money10), "Texas has no state income tax on pay, so 529 money brings no state tax break there.");
    assert.equal(stateCounted(s, money10), null);
    assert.equal(stateRateHelp(s), "Left empty, we count 0%: Texas has no state income tax on pay.");
  }
  // a rate typed here wins even there (a move, or a plan whose state is out of date)
  const p = familyPlan(T13); p.whatIfs = { college: { stateDeduction: 2000, stateRate: 0.05 } };
  const s = stateBreak(p, { today: T13 });
  assert.deepEqual([s.case, s.rate, s.rateFrom], ["full", 0.05, "yours"]);
  near(s.yearly, 2000 * 0.05);
});
test("state break by hand: Colorado 4.4%, $3,000 a year going in (Cy's goal, $250 a month), 12 years to 2038", () => {
  // the deduction above what goes in: only what goes in comes off (capped)
  const a = stateBreak(inColorado({ stateDeduction: 5000 }), { today: T13 });
  assert.deepEqual([a.case, a.code, a.rate, a.rateFrom, a.put, a.counted, a.years, a.last], ["capped", "CO", 0.044, "flat", 3000, 3000, 12, { name: "Cy", startYear: 2038 }]);
  near(a.yearly, 3000 * 0.044); near(a.total, 3000 * 0.044 * 12);   // $132 a year, $1,584 in all
  assert.equal(stateSentence(a, money10), "About $130 a year less state tax on the $3,000 a year you put in now, $1,580 in all by the time Cy starts college in 2038.");
  assert.equal(stateCounted(a, money10), "Counted: $3,000 a year off your income at 4.4%, Colorado's flat rate on the State tax page, each year until Cy starts college in 2038.");
  assert.equal(stateRateHelp(a), "Left empty, we count 4.4%: Colorado's flat rate on the State tax page.");
  // the deduction under what goes in: all of it (full)
  const b = stateBreak(inColorado({ stateDeduction: 2000 }), { today: T13 });
  assert.equal(b.case, "full"); near(b.yearly, 88); near(b.total, 88 * 12);
  assert.equal(stateSentence(b, money10), "About $90 a year less state tax, $1,060 in all by the time Cy starts college in 2038.");
  // nothing going in yet: if they put the deduction in (assumed)
  const p = inColorado({ stateDeduction: 5000 }); p.goals.find((g) => g.id === "g-col").monthly = 0;
  const c = stateBreak(p, { today: T13 });
  assert.deepEqual([c.case, c.put, c.counted], ["assumed", 0, 5000]); near(c.yearly, 220); near(c.total, 2640);
  assert.equal(stateSentence(c, money10), "Nothing goes into a 529 yet. Putting in $5,000 a year would take about $220 a year off your state tax, $2,640 in all by the time Cy starts college in 2038.");
});
test("state break: two children, the older one starting first: from then on only the younger one's saving comes off", () => {
  const p = inColorado({ stateDeduction: 4000 });
  p.household.people.push({ id: "p-bo", name: "Bo", role: "dependent", birthDate: "2016-04-04" });   // college from 2034
  p.goals.push({ id: "g-bo", name: "Bo's college", icon: "🎓", target: 60000, targetDate: "2034-08-15", priority: 2, saved: 0, fundedBy: [], monthly: 100, rate: null, inflates: true });
  const s = stateBreak(p, { today: T13 });
  // 2026 to 2033: 12 x (250 + 100) = 4,200 a year goes in, 4,000 counts; 2034 to 2037: Cy's 3,000 alone
  assert.deepEqual([s.case, s.put, s.counted, s.years, s.last.name], ["full", 4200, 4000, 12, "Cy"]);
  near(s.total, (4000 * 8 + 3000 * 4) * 0.044);
});
test("critic q4 M5: a true, an array or an object stored by hand is not a figure (Number(true) is 1, Number([5000]) is 5000)", () => {
  // before: stateRate true counted as a 100% rate and stateDeduction [5000] as $5,000
  const s = stateBreak(inColorado({ stateDeduction: [5000], stateRate: true }), { today: T13 });
  assert.deepEqual([s.case, s.deduction, s.rate, s.rateFrom], ["ask", null, 0.044, "flat"]);
  for (const bad of [true, false, [5000], { v: 1 }, "  "]) {
    const q = familyPlan(T13); q.whatIfs = { college: { loanRate: bad, schoolYearly: bad, stateRate: bad, stateDeduction: bad } };
    assert.deepEqual([saveOrBorrow(q, { today: T13 }).loanRate, saveOrBorrow(q, { today: T13 }).example], [0.06, true], JSON.stringify(bad));
    assert.deepEqual([schoolFirst(q, { today: T13 }).picked, schoolFirst(q, { today: T13 }).case], [null, "ask"], JSON.stringify(bad));
    assert.equal(stateBreak(q, { today: T13 }).deduction, null, JSON.stringify(bad));
  }
  // a figure typed as text still counts (the form stores numbers; an older copy may hold a string)
  assert.equal(stateBreak(inColorado({ stateDeduction: "2000" }), { today: T13 }).deduction, 2000);
});
test("critic q4 P1, P2: the state row's status says what it holds while shut; its green line is short and names the figure", () => {
  // Texas (the family): no income tax on pay, said in two words in the shut row
  assert.equal(stateStatus(stateBreak(familyPlan(T13), { today: T13 })), "Texas: none");
  assert.equal(stateStatus(stateBreak(inColorado(), { today: T13 })), "", "nothing typed: statusOf says not set yet");
  const a = stateBreak(inColorado({ stateDeduction: 5000 }), { today: T13 });
  assert.equal(stateSaved(a, money10), "About $130 a year less state tax.");
  assert.equal(stateSaved(stateBreak(inColorado({ stateDeduction: 0 }), { today: T13 }), money10), "", "no figure: Saved. alone, the sentence is under it");
});
test("state break: asks for what it lacks, and 0 typed says there is no break", () => {
  const ask = stateBreak(inColorado(), { today: T13 });
  assert.equal(ask.case, "ask");
  assert.equal(stateSentence(ask, money10), "Type below how much a year your state lets you take off your income for 529 money: we work out what it saves.");
  // a state with graduated rates and nothing typed on the State tax page: no rate to count (Georgia)
  const ga = inColorado({ stateDeduction: 4000 }); ga.household.state = "GA";
  const r = stateBreak(ga, { today: T13 });
  assert.deepEqual([r.case, r.rate, r.page.rate], ["rate", null, null]);
  assert.equal(stateSentence(r, money10), "Type your state's tax rate below to see what that saves.");
  assert.equal(stateRateHelp(r), "Your state's rate on your top dollars, for example 5%.");
  for (const college of [{ stateDeduction: 0 }, { stateDeduction: 4000, stateRate: 0 }]) {
    const z = stateBreak(inColorado(college), { today: T13 });
    assert.equal(z.case, "zero", JSON.stringify(college));
    assert.equal(stateSentence(z, money10), "With nothing taken off or a 0% rate, 529 money brings no state tax break.");
  }
});
test("state break: the rate's words follow the State tax page (a rate typed there, last year's share), and rates read as people write them", () => {
  const typedThere = inColorado({ stateDeduction: 2000 }); typedThere.taxes = { ...(typedThere.taxes ?? {}), state: { rate: 0.05 } };
  const a = stateBreak(typedThere, { today: T13 });
  assert.deepEqual([a.rate, a.rateFrom], [0.05, "typed"]);
  assert.equal(rateWords(a), "your rate on the State tax page");
  const s = stateBreak(inColorado({ stateDeduction: 2000 }), { today: T13, stateTax: { rate: 0.0307, method: "prior", name: "Pennsylvania", code: "PA" } });
  assert.equal(rateWords(s), "what your state took last year as a share of income, on the State tax page");
  assert.deepEqual([rateText(0.044), rateText(0.0495), rateText(0.06), rateText(0.0307)], ["4.4%", "4.95%", "6%", "3.07%"]);
  assert.equal(STATE_EXAMPLE, 5000);
});

test("state break, the page S11: one quiet row, nothing new in the first view; the state clause moved into it; Save names the answer", async () => {
  const { fullSelectors } = await import("../../../qa/fixtures/fake-dom.mjs");
  fullSelectors();
  await drawEdu(familyPlan(T13));   // (a confirmation an earlier test left is said once)
  const a = await drawEdu(inColorado());
  const row = partOf(a.root, "state");
  assert.ok(row && !row.hasAttribute("open"), "a shut row");
  assert.equal(a.textOf(row.querySelector(".fold-title")), "Your state's tax break");
  assert.equal(a.textOf(row.querySelector(".fold-status")), "not set yet", "shut, it says nothing is typed yet (critic q4 P1)");
  assert.ok(row.querySelector('[type="submit"]').className.includes("secondary"), "its Save is outlined (critic q4 P4)");
  // the long bullet is short now; its clause is inside the row (moved, not deleted)
  assert.ok(a.root.querySelectorAll("li").some((li) => a.textOf(li) === "A 529 plan grows tax-free when spent on college."));
  assert.ok(a.textOf(row.querySelector(".fold-body")).includes(STATE_CHECK));
  // the help gives the example in words; the box shows no gray figure
  const box = a.root.querySelector('[name="stateDeduction"]');
  assert.equal(box.getAttribute("placeholder") ?? "", "");
  assert.ok(a.textOf(box.closest("label")).includes("For example $5,000. Your state's 529 plan says how much"));
  // Save: only this row opens, and its green line names the new answer
  box.value = "5,000";
  box.closest("form").dispatch("submit");
  assert.equal(a.saved.length, 1);
  assert.deepEqual([a.saved[0].whatIfs.college.stateDeduction, a.saved[0].whatIfs.college.stateRate], [5000, null]);
  const b = await drawEdu(a.saved[0]);
  assert.deepEqual(openParts(b.root), { "college-p-cy": false, borrow: false, state: true, school: false, growth: false });
  // the green line names the new figure in a few words; the full sentence is right under it, once (critic q4 P2)
  const said = partOf(b.root, "state").querySelector(".notice");
  assert.equal(b.textOf(said), "Saved. About $130 a year less state tax.");
  assert.ok(b.textOf(partOf(b.root, "state")).includes("About $130 a year less state tax on the $3,000 a year you put in now, $1,580 in all by the time Cy starts college in 2038."));
  assert.ok(b.textOf(partOf(b.root, "state").querySelector("summary")).includes("1 set by you"));
  // the family in Texas: the shut row says so
  const tx = await drawEdu(familyPlan(T13));
  assert.equal(tx.textOf(partOf(tx.root, "state").querySelector(".fold-status")), "Texas: none");
  // children all in college: no row, and the bullet keeps its clause
  const c = await drawEdu(inCollege());
  assert.equal(partOf(c.root, "state"), undefined);
  assert.ok(c.root.querySelectorAll("li").some((li) => c.textOf(li).includes("many states take contributions off state income tax")));
});

// ---------------------------------------------------------------- gap list, next 60, item 4: save or borrow (map U5)
import { saveOrBorrow, LOAN } from "./compute.js";
import { borrowSentence, borrowCounted, RETIREMENT_FIRST, borrowValued, borrowStatus, borrowSaved } from "./view.js";
/** Both ways valued today by hand, month by month at the plan's return: each payment discounted to now. */
function valuedByHand(k, c, R) {
  const r = R / 12, at = (m) => Math.pow(1 + r, -m);
  let save = 0, borrow = 0;
  for (let m = 1; m <= c.monthsLeft; m++) { save += k.saveMonthly * at(m); borrow += k.putMonthly * at(m); }
  for (let m = 1; m <= 120; m++) borrow += k.payment * at(c.monthsLeft + 12 * c.years + m);
  return { save, borrow, diff: borrow - save };
}
/** The borrowing side worked out by hand, year by year, for a child of compute(): bills at each fall bill, interest monthly. */
function borrowByHand(c, R, L) {
  let pot = c.saved * Math.pow(1 + R / 12, c.monthsLeft) + c.monthly * (Math.pow(1 + R / 12, c.monthsLeft) - 1) / (R / 12), owed = 0, borrowed = 0;
  for (let i = 0; i < c.years; i++) {
    if (i > 0) pot = pot * (1 + R);
    const bill = c.costs[i].cost * c.share, paid = Math.min(pot, bill);
    pot -= paid; borrowed += bill - paid;
    owed += (bill - paid) * Math.pow(1 + L / 12, 12 * (c.years - i));
  }
  const l = L / 12, payment = owed * l / (1 - Math.pow(1 + l, -120));
  return { borrowed, owed, payment, borrowTotal: c.monthly * c.monthsLeft + payment * 120 };
}

test("save or borrow by hand: Cy, $4,000 set aside, $250 a month, the plan's 6.1%, the 6% example loan over 10 years", () => {
  const p = familyPlan(T13);
  const c = compute(p, { today: T13 }).children[0];
  const sb = saveOrBorrow(p, { today: T13 });
  const k = sb.children[0];
  assert.deepEqual([sb.loanRate, sb.example, sb.termYears, LOAN.example, LOAN.years], [0.06, true, 10, 0.06, 10]);
  near(sb.returnRate, 0.061, 1e-12);
  // saving: the page's own monthly, from now to August 15, 2038 (141 months)
  assert.equal(k.monthsLeft, 141);
  near(k.saveMonthly, c.neededMonthly); near(k.saveTotal, c.neededMonthly * 141);
  near(k.saveTotal, 104706.23, 0.01);
  // borrowing: the 529 pays the first year and part of the second, the rest is borrowed
  const hand = borrowByHand(c, 0.061, 0.06);
  near(k.borrowed, hand.borrowed, 1e-6); near(k.owed, hand.owed, 1e-6); near(k.payment, hand.payment, 1e-6); near(k.borrowTotal, hand.borrowTotal, 1e-6);
  near(k.payment, 1425.08, 0.01); near(k.borrowTotal, 206259.90, 0.01); near(k.putTotal, 250 * 141);
  near(k.diff, k.borrowTotal - k.saveTotal); assert.equal(k.case, "more");
  assert.equal(borrowSentence(k, money10), "Borrowing what is missing means paying about $101,550 more in all than saving it from now, but later.");
  // valued today at the plan's 6.1%: $74,617 saving against $74,130 borrowing, within 1%: about the same (critic q4 M1)
  const v = valuedByHand(k, c, 0.061);
  near(k.pvSave, v.save, 1e-6); near(k.pvBorrow, v.borrow, 1e-6); near(k.pvDiff, v.diff, 1e-6);
  near(k.pvSave, 74616.54, 0.01); near(k.pvBorrow, 74129.90, 0.01);
  assert.equal(k.valued, "same");
  assert.equal(borrowValued(k, money10, sb.returnRate), "Valued today, counting what saved money would earn meanwhile at 6.1% a year, the two ways cost about the same.");
  assert.equal(borrowStatus(sb), "about even");
  assert.equal(borrowCounted(sb), "Counted: what is set aside grows 6.1% a year; a loan costs 6% a year (an example) and is paid back over 10 years after college.");
  assert.equal(borrowSaved(sb, money10), "At 6% a year: $1,430 a month for 10 years after college.");
  // a loan rate typed: used, and no longer called an example
  const typed = familyPlan(T13); typed.whatIfs = { college: { loanRate: 0.04 } };
  const t = saveOrBorrow(typed, { today: T13 });
  assert.deepEqual([t.loanRate, t.example], [0.04, false]);
  near(t.children[0].payment, borrowByHand(c, 0.061, 0.04).payment, 1e-6);
  assert.doesNotMatch(borrowCounted(t), /example/);
});
test("critic q4 M1: dollars paid later are not the same as dollars now: at a loan rate equal to the plan's return the totals differ, valued today they do not", () => {
  const p = familyPlan(T13);
  const d = compute(p, { today: T13 }), c = d.children[0], R = d.returnRate;
  const eq = saveOrBorrow(p, { today: T13, loanRate: R }).children[0];
  // before: "Borrowing what is missing costs about $102,640 more in all", a verdict the money does not bear out
  assert.equal(eq.case, "more"); assert.ok(eq.diff > 100000);
  assert.equal(eq.valued, "same"); assert.ok(Math.abs(eq.pvDiff) < 0.01 * eq.pvSave, String(eq.pvDiff));
  assert.doesNotMatch(borrowSentence(eq, money10), /costs/);
  assert.match(borrowSentence(eq, money10), /paying about \$102,640 more in all than saving it from now, but later\.$/);
  // a cheap loan: more dollars in all, and still less valued today
  const cheap = saveOrBorrow(p, { today: T13, loanRate: 0.03 }), lo = cheap.children[0];
  assert.deepEqual([lo.case, lo.valued], ["more", "less"]);
  near(lo.pvDiff, valuedByHand(lo, c, R).diff, 1e-6);
  assert.equal(borrowValued(lo, money10, cheap.returnRate), `Valued today, counting what saved money would earn meanwhile at 6.1% a year, borrowing costs about ${money10(-lo.pvDiff)} less.`);
  assert.equal(borrowStatus(cheap), "borrowing costs less");
  // a dear loan: more either way
  const dear = saveOrBorrow(p, { today: T13, loanRate: 0.08 }), hi = dear.children[0];
  assert.deepEqual([hi.case, hi.valued], ["more", "more"]);
  near(hi.pvDiff, valuedByHand(hi, c, R).diff, 1e-6);
  assert.equal(borrowValued(hi, money10, dear.returnRate), `Valued today, counting what saved money would earn meanwhile at 6.1% a year, borrowing still costs about ${money10(hi.pvDiff)} more.`);
  assert.equal(borrowStatus(dear), "borrowing costs more");
});
test("save or borrow: putting in what covers it leaves nothing to borrow; with no growth and no interest both ways cost the same", () => {
  const p = familyPlan(T13);
  const need = compute(p, { today: T13 }).children[0].neededMonthly;
  for (const m of [need, 800]) {
    const q = familyPlan(T13); q.goals.find((g) => g.id === "g-col").monthly = m;
    const k = saveOrBorrow(q, { today: T13 }).children[0];
    assert.equal(k.case, "covered", String(m)); assert.ok(k.borrowed < 0.5); assert.equal(k.payment, 0);
    assert.equal(borrowSentence(k, money10), "What goes in now already covers Cy's college: there is nothing to borrow.");
    assert.equal(k.valued, null); assert.equal(borrowValued(k, money10, 0.061), null);
    const sb = saveOrBorrow(q, { today: T13 });
    assert.deepEqual([borrowStatus(sb), borrowSaved(sb, money10)], ["nothing to borrow", "Nothing to borrow."]);
  }
  // R = 0 and L = 0: saving pays the bills less what is set aside; so does borrowing (what goes in, then the rest)
  const z = familyPlan(T13); z.assumptions = { ...z.assumptions, returnStocks: 0, returnBonds: 0 }; z.whatIfs = { college: { loanRate: 0 } };
  const zc = compute(z, { today: T13 }).children[0];
  const k = saveOrBorrow(z, { today: T13 }).children[0];
  near(k.saveTotal, zc.costs.reduce((t, x) => t + x.cost, 0) - 4000, 1e-6); near(k.borrowTotal, k.saveTotal, 1e-6);
  near(k.payment, k.owed / 120); near(k.owed, k.borrowed);
  assert.equal(k.case, "same");
  assert.equal(borrowSentence(k, money10), "Saving and borrowing come to about the same paid in all, at these rates.");
  // nothing earned meanwhile: valued today is the totals, said once
  assert.equal(k.valued, null); assert.equal(borrowValued(k, money10, 0), null); near(k.pvDiff, k.diff, 1e-6);
  // money that shrinks while saved and a free loan: borrowing costs less
  const neg = familyPlan(T13); neg.assumptions = { ...neg.assumptions, returnStocks: -0.03, returnBonds: -0.03 }; neg.whatIfs = { college: { loanRate: 0 } };
  const n = saveOrBorrow(neg, { today: T13 }).children[0];
  assert.equal(n.case, "less"); assert.ok(n.diff < 0);
  assert.equal(borrowSentence(n, money10), `Borrowing what is missing means paying about ${money10(-n.diff)} less in all than saving it from now, at these rates.`);
});
test("save or borrow: no row without a child still to start; a child in college is left out; several children each get their own", () => {
  assert.equal(saveOrBorrow(emptyPlan(), { today: T13 }), null);
  assert.equal(saveOrBorrow(inCollege(), { today: T8 }), null);
  const p = inCollege(); p.household.people.push({ id: "k3", name: "Child 3", role: "dependent", birthDate: "2018-05-01" });
  assert.deepEqual(saveOrBorrow(p, { today: T8 }).children.map((k) => k.name), ["Child 3"]);
  const two = familyPlan(T13); two.household.people.push({ id: "p-bo", name: "Bo", role: "dependent", birthDate: "2016-04-04" });
  const sb2 = saveOrBorrow(two, { today: T13 });
  assert.deepEqual(sb2.children.map((k) => [k.name, k.startYear]), [["Cy", 2038], ["Bo", 2034]]);
  assert.equal(borrowSaved(sb2, money10), `At 6% a year: Cy ${money10(sb2.children[0].payment)} a month, Bo ${money10(sb2.children[1].payment)} a month, for 10 years after college.`);
});
test("save or borrow, the page S11: one quiet row; Retirement first moved into it; Save keeps it open and names the new answer", async () => {
  const { fullSelectors } = await import("../../../qa/fixtures/fake-dom.mjs");
  fullSelectors();
  await drawEdu(familyPlan(T13));
  const a = await drawEdu(familyPlan(T13));
  const row = partOf(a.root, "borrow");
  assert.ok(row && !row.hasAttribute("open"));
  assert.equal(a.textOf(row.querySelector(".fold-title")), "Save or borrow");
  assert.equal(a.textOf(row.querySelector(".fold-status")), "about even", "shut, it says what it holds (critic q4 P1)");
  assert.ok(row.querySelector('[type="submit"]').className.includes("secondary"), "its Save is outlined (critic q4 P4)");
  assert.ok(!a.root.querySelectorAll("li").some((li) => a.textOf(li) === RETIREMENT_FIRST), "no longer a bullet");
  const body = a.textOf(row.querySelector(".fold-body"));
  for (const s of [RETIREMENT_FIRST, "This compares two ways to pay; it is not advice.", "Save each month from now", "$104,710 paid in all by August 2038", "for 10 years, with $250 a month until then: $206,260 paid in all", "Left empty, we count 6% a year, an example",
    "Valued today, counting what saved money would earn meanwhile at 6.1% a year, the two ways cost about the same."]) assert.ok(body.includes(s), s);
  assert.doesNotMatch(body, /each bill|interest builds/, "the counted line is short (critic q4 P3)");
  const box = a.root.querySelector('[name="loanRate"]');
  assert.equal(box.getAttribute("placeholder") ?? "", "", "no gray rate: the example is said in words");
  box.value = "5";
  box.closest("form").dispatch("submit");
  assert.equal(a.saved[0].whatIfs.college.loanRate, 0.05);
  const b = await drawEdu(a.saved[0]);
  assert.deepEqual(openParts(b.root), { "college-p-cy": false, borrow: true, state: false, school: false, growth: false });
  const k = saveOrBorrow(a.saved[0], { today: T13 }).children[0];
  // the green line names the new payment in a few words; the sentences are under it, once (critic q4 P2)
  assert.equal(b.textOf(partOf(b.root, "borrow").querySelector(".notice")), `Saved. At 5% a year: ${money10(k.payment)} a month for 10 years after college.`);
  assert.ok(b.textOf(partOf(b.root, "borrow")).includes(`Borrowing what is missing means paying about ${money10(k.diff)} more in all than saving it from now, but later.`));
  assert.ok(b.textOf(partOf(b.root, "borrow").querySelector("summary")).includes("set by you"));
  // every child in college: no row, and the line is a bullet again
  const c = await drawEdu(inCollege());
  assert.equal(partOf(c.root, "borrow"), undefined);
  assert.ok(c.root.querySelectorAll("li").some((li) => c.textOf(li) === RETIREMENT_FIRST));
});

// ---------------------------------------------------------------- gap list, next 60, item 4: school before college (map U6)
import { schoolFirst, SCHOOL } from "./compute.js";
import { schoolLine, schoolSentence, schoolChild, SCHOOL_CHIPS, schoolSaved, SCHOOL_HINT } from "./view.js";

test("school before college: the federal yearly limit as read at irs.gov (Topic no. 313): $20,000 from 2026, $10,000 before", () => {
  assert.deepEqual([SCHOOL.limit, SCHOOL.before, SCHOOL.from, SCHOOL.grades, SCHOOL.source], [20000, 10000, 2026, 13, "https://www.irs.gov/taxtopics/tc313"]);
  // the limit is the federal one; a state may not follow it (critic q4 M2): said on the same line
  assert.equal(schoolLine(money10), "529 money can also pay up to $20,000 a year of a child's school before college, kindergarten to 12th grade: tuition, books and tutoring at a public, private or religious school (from 2026; $10,000 before). That is the federal rule: your state may tax this money differently.");
  assert.deepEqual(SCHOOL_CHIPS.map((x) => x.value), [0, 5000, 10000, 20000]);
});
test("school before college by hand: $10,000 a year of Cy's school, 2027-28 to 2037-38, at the plan's 6.1%", () => {
  const p = familyPlan(T13);
  const c = compute(p, { today: T13 }).children[0];
  const ask = schoolFirst(p, { today: T13 });
  assert.equal(ask.case, "ask"); assert.equal(ask.children[0].lost, 0); near(ask.children[0].newMonthly, c.neededMonthly);
  assert.equal(schoolSentence(ask, money10), "Pick an amount a year to see how much less that leaves for college.");
  const sf = schoolFirst(p, { today: T13, yearly: 10000 });
  const k = sf.children[0];
  // November 2026: 2026-27 has begun, so the first school year ahead is 2027-28; the last before college 2037-38
  assert.deepEqual([sf.case, sf.yearly, k.first, k.last, k.firstLabel, k.lastLabel, k.years], ["one", 10000, 2027, 2037, "2027-28", "2037-38", 11]);
  // each August payment and what it would have grown to by August 2038: 10,000 x (1 + 0.061 / 12)^(12 x (2038 - y))
  let lost = 0; for (let y = 2027; y <= 2037; y++) lost += 10000 * Math.pow(1 + 0.061 / 12, 12 * (2038 - y));
  near(k.lost, lost, 1e-6); near(k.lost, 161417.62, 0.01);
  near(k.newMonthly, pmtToReach(0.061 / 12, 141, c.atStart + lost, 4000), 1e-6); near(k.newMonthly, 1528.52, 0.01);
  assert.equal(schoolSentence(sf, money10), "Paying $10,000 a year of Cy's school from the 529, 11 school years from 2027-28 to 2037-38, leaves about $161,420 less for college in 2038, at the plan's 6.1% a year. To pay for both, put in about $1,530 a month instead of $740.");
  assert.equal(schoolSaved(sf, money10), "$10,000 a year for school: put in about $1,530 a month to pay for both.");
  assert.equal(k.empty, false);
  // the saved amount is read from the plan the same way
  const saved = familyPlan(T13); saved.whatIfs = { college: { schoolYearly: 10000 } };
  assert.deepEqual(schoolFirst(saved, { today: T13 }), sf);
  // None: nothing lost; over the limit: the most that counts
  const none = schoolFirst(p, { today: T13, yearly: 0 });
  assert.deepEqual([none.case, none.children[0].lost], ["none", 0]);
  assert.equal(schoolSentence(none, money10), "Nothing taken out for school: college keeps all of it.");
  assert.equal(schoolSaved(none, money10), "Nothing taken out for school.");
  const over = schoolFirst(p, { today: T13, yearly: 30000 });
  assert.deepEqual([over.yearly, over.capped], [20000, true]);
  near(over.children[0].lost, 2 * lost, 1e-6);
});
test("school before college: the school years (August 15, kindergarten at 13 years before college, none left), several children", () => {
  // before August 15 the school year of this calendar year is still ahead
  assert.equal(schoolFirst(familyPlan("2026-08-14"), { today: "2026-08-14", yearly: 5000 }).children[0].first, 2026);
  assert.equal(schoolFirst(familyPlan("2026-08-15"), { today: "2026-08-15", yearly: 5000 }).children[0].first, 2027);
  // a one-year-old: 13 school years, kindergarten in 2030-31 to 12th grade in 2042-43
  const baby = familyPlan(T13); baby.household.people.find((x) => x.id === "p-cy").birthDate = "2025-06-01";
  const b = schoolFirst(baby, { today: T13, yearly: 5000 }).children[0];
  assert.deepEqual([b.first, b.last, b.years, b.startYear], [2030, 2042, 13, 2043]);
  // a child starting college next August has no school year left before it: no row
  const senior = familyPlan(T13); senior.household.people.find((x) => x.id === "p-cy").birthDate = "2009-02-01";
  assert.equal(schoolFirst(senior, { today: T13, yearly: 5000 }), null);
  assert.equal(schoolFirst(emptyPlan(), { today: T13 }), null);
  assert.equal(schoolFirst(inCollege(), { today: T8 }), null);
  // two children: one line before the list, one line each (Bo with a goal of his own, so his 529 holds something)
  const two = familyPlan(T13); two.household.people.push({ id: "p-bo", name: "Bo", role: "dependent", birthDate: "2016-04-04" });
  two.goals.push({ id: "g-bo", name: "Bo's college", icon: "🎓", target: 60000, targetDate: "2034-08-15", priority: 2, saved: 0, fundedBy: [], monthly: 100, rate: null, inflates: true });
  const sf = schoolFirst(two, { today: T13, yearly: 10000 });
  assert.equal(sf.case, "several");
  assert.deepEqual(sf.children.map((k) => [k.name, k.years, k.startYear]), [["Cy", 11, 2038], ["Bo", 7, 2034]]);
  let lostBo = 0; for (let y = 2027; y <= 2033; y++) lostBo += 10000 * Math.pow(1 + 0.061 / 12, 12 * (2034 - y));
  near(sf.children[1].lost, lostBo, 1e-6);
  assert.equal(schoolSentence(sf, money10), "Paying $10,000 a year of each child's school from the 529, at the plan's 6.1% a year:");
  assert.equal(schoolChild(sf.children[1], money10), `Bo: 7 school years from 2027-28 to 2033-34, about ${money10(lostBo)} less for college in 2034; for school and college, ${money10(sf.children[1].newMonthly)} a month instead of ${money10(sf.children[1].neededMonthly)}.`);
  assert.equal(schoolSaved(sf, money10), `$10,000 a year for each child's school: Cy ${money10(sf.children[0].newMonthly)} a month, Bo ${money10(sf.children[1].newMonthly)} a month for school and college.`);
  // one school year left: said as that year
  const last = familyPlan(T13); last.household.people.find((x) => x.id === "p-cy").birthDate = "2009-12-01";   // college from 2027... 18 in 2027
  const one = schoolFirst(last, { today: "2026-03-01", yearly: 10000 });
  assert.equal(one.children[0].years, 1);
  assert.match(schoolSentence(one, money10), /, the 2026-27 school year, leaves about/);
});
test("critic q4 P6: a child with nothing set aside and nothing going in: no 'less for college' from an empty 529, but what to put in for both", () => {
  const p = familyPlan(T13); p.goals = p.goals.filter((g) => g.id !== "g-col");
  const c = compute(p, { today: T13 }).children[0];
  assert.deepEqual([c.saved, c.monthly], [0, 0]);
  const sf = schoolFirst(p, { today: T13, yearly: 10000 }), k = sf.children[0];
  assert.deepEqual([k.empty, k.saved, k.putMonthly], [true, 0, 0]);
  near(k.newMonthly, pmtToReach(0.061 / 12, 141, c.atStart + k.lost, 0), 1e-6);
  assert.equal(schoolSentence(sf, money10), `Nothing is set aside for Cy yet. To pay $10,000 a year of school from a 529, 11 school years from 2027-28 to 2037-38, and still cover college, put in about ${money10(k.newMonthly)} a month instead of ${money10(k.neededMonthly)}.`);
  assert.equal(schoolChild(k, money10), `Cy: nothing set aside yet; to pay 11 school years from 2027-28 to 2037-38 and college, ${money10(k.newMonthly)} a month instead of ${money10(k.neededMonthly)}.`);
  assert.doesNotMatch(schoolSentence(sf, money10), /less for college/);
  // the hint on which amount is usual
  assert.equal(SCHOOL_HINT, "None is usual with a public school (no tuition). Pick an amount for private school or tutoring.");
});
test("critic q4 M4: a school year before 2026 counts at most $10,000, the limit of its tax year", () => {
  const p = familyPlan("2025-03-01");
  const sf = schoolFirst(p, { today: "2025-03-01", yearly: 20000 }), k = sf.children[0];
  assert.deepEqual([k.first, k.last, sf.yearly], [2025, 2037, 20000]);
  const r = sf.returnRate / 12;
  let lost = 0; for (let y = 2025; y <= 2037; y++) lost += (y < 2026 ? 10000 : 20000) * Math.pow(1 + r, 12 * (2038 - y));
  near(k.lost, lost, 1e-6);   // before: 20,000 counted for 2025 too
  // under the old limit, nothing changes
  const ten = schoolFirst(p, { today: "2025-03-01", yearly: 10000 }).children[0];
  let lost10 = 0; for (let y = 2025; y <= 2037; y++) lost10 += 10000 * Math.pow(1 + r, 12 * (2038 - y));
  near(ten.lost, lost10, 1e-6);
});
test("school before college, the page S11: a chip saves at once, keeps the row open and names the new answer; no box until Type my own", async () => {
  const { fullSelectors } = await import("../../../qa/fixtures/fake-dom.mjs");
  fullSelectors();
  await drawEdu(familyPlan(T13));
  const a = await drawEdu(familyPlan(T13));
  const row = partOf(a.root, "school");
  assert.ok(row && !row.hasAttribute("open"));
  assert.equal(a.textOf(row.querySelector(".fold-title")), "School before college");
  assert.equal(row.querySelector(".fold-status") ?? null, null);
  assert.equal(row.querySelector('[name="schoolYearly"]') ?? null, null, "no box until Type my own");
  assert.ok(a.textOf(row).includes(schoolLine(money10)));
  const chip = row.querySelectorAll("button").find((b) => a.textOf(b) === "$10,000");
  chip.dispatch("click");
  assert.equal(a.saved.length, 1);
  assert.equal(a.saved[0].whatIfs.college.schoolYearly, 10000);
  const b = await drawEdu(a.saved[0]);
  assert.deepEqual(openParts(b.root), { "college-p-cy": false, borrow: false, state: false, school: true, growth: false });
  const body = b.textOf(partOf(b.root, "school"));
  // the green line names the new monthly in a few words; the sentence is under the chips, once (critic q4 P2)
  assert.equal(b.textOf(partOf(b.root, "school").querySelector(".notice")), "Saved. $10,000 a year for school: put in about $1,530 a month to pay for both.");
  assert.equal(body.split("leaves about $161,420 less for college in 2038").length, 2, "the answer once");
  assert.ok(body.includes(SCHOOL_HINT));
  assert.equal(partOf(b.root, "school").querySelectorAll("button").find((x) => b.textOf(x) === "$10,000").getAttribute("aria-pressed"), "true");
  assert.equal(b.textOf(partOf(b.root, "school").querySelector(".fold-status")), "set by you · $10,000", "shut, it says what was picked (critic q4 P1)");
  // "Type my own": the box says it saves when it is left (critic q4 P5), and leaving it saves
  const own = partOf(b.root, "school").querySelectorAll("button").find((x) => b.textOf(x) === "Type my own");
  own.dispatch("click");
  const box = partOf(b.root, "school").querySelector('[name="schoolYearly"]');
  assert.ok(box, "the box opens in place");
  assert.match(b.textOf(box.closest("label") ?? box.parentNode), /saved when you leave the box/);
  // the plan changed only there
  const before = familyPlan(T13), after = structuredClone(a.saved[0]);
  delete after.whatIfs.college.schoolYearly;
  assert.deepEqual(after.whatIfs.college, before.whatIfs?.college ?? {});
});

// ---------------------------------------------------------------- invariance: nothing new typed, nothing moves (gap next 60, items 3 and 4)
test("invariance: the three rows' fields change nothing compute() or educationTarget() say, over every invented household", async () => {
  const { ARCHETYPES } = await import("../../../qa/households/lib/catalog.mjs");
  const { educationTarget } = await import("./compute.js");
  const KEYS = ["growth", "returnRate", "inflation", "children", "costYear", "aotc", "generic"];
  const plans = [familyPlan(T13), renterDebtPlan(), retiredCouplePlan(T13), migrate(emptyPlan()), inCollege(), customBlank(), ...ARCHETYPES.map((a) => a.build())];
  let kids = 0, rows = 0;
  for (const p0 of plans) for (const today of [T13, T8]) {
    const p = migrate(structuredClone(p0));
    const a = JSON.stringify([compute(p, { today }), compute(p, { today, previews: null }), educationTarget(p, { today })]);
    const q = structuredClone(p);
    q.whatIfs = { ...(q.whatIfs ?? {}), college: { ...(q.whatIfs?.college ?? {}), stateDeduction: 5000, stateRate: 0.05, loanRate: 0.07, schoolYearly: 10000 } };
    assert.equal(JSON.stringify([compute(q, { today }), compute(q, { today, previews: null }), educationTarget(q, { today })]), a, "the new fields are read only by the new rows");
    for (const k of Object.keys(compute(p, { today }))) assert.ok(KEYS.includes(k), `no new key: ${k}`);
    kids += compute(p, { today }).children.length;
    // with nothing typed, the rows ask or use the page's own figures (never a figure of ours as the person's)
    const sb = saveOrBorrow(p, { today }), tb = stateBreak(p, { today }), sf = schoolFirst(p, { today });
    if (sb) { rows++; assert.equal(sb.example, true); }
    if (tb) assert.ok(["none", "ask"].includes(tb.case), tb.case);
    if (sf) assert.equal(sf.case, "ask");
  }
  assert.ok(kids >= 20 && rows >= 10, `${kids} children, ${rows} plans with the rows`);
});

test("the three rows sit in one quiet card of their own, right under the children's cards and before Good to know", async () => {
  const { fullSelectors } = await import("../../../qa/fixtures/fake-dom.mjs");
  fullSelectors();
  await drawEdu(familyPlan(T13));
  const { root, textOf } = await drawEdu(familyPlan(T13));
  const cards = root.querySelectorAll("section").filter((x) => /\bcard\b/.test(x.className ?? ""));
  const at = (pred) => cards.findIndex(pred);
  const rowsCard = at((c) => c.dataset.whatIfs !== undefined);
  const known = at((c) => textOf(c).startsWith("Good to know"));
  const cy = at((c) => textOf(c).startsWith("Cy: college from 2038"));
  assert.ok(cy >= 0 && rowsCard === cy + 1 && known === rowsCard + 1, `${cy} ${rowsCard} ${known}`);
  assert.deepEqual(cards[rowsCard].querySelectorAll("details").map((d) => d.dataset.part), ["borrow", "state", "school"]);
  assert.deepEqual(cards[known].querySelectorAll("details").map((d) => d.dataset.part), ["growth"]);
  assert.equal(cards[rowsCard].querySelectorAll("h2, h3").length, 0, "no heading: three quiet rows");
  // no child still to start: no card at all
  const c = await drawEdu(inCollege());
  assert.equal(c.root.querySelectorAll("section").filter((x) => x.dataset.whatIfs !== undefined).length, 0);
});

// ---- the first card's answer (uy-y2, p5-education-first-view): coverAnswer sums compute()'s own children; coverWords says it
import { coverAnswer, coverWords } from "./compute.js";
const cwMoney = (n) => `$${Math.round(n / 10) * 10 >= 1000 ? (Math.round(n / 10) * 10).toLocaleString("en-US") : Math.round(n / 10) * 10}`;
const cwPct = (x) => `${Math.round(x * 100)}%`;
const kid = (o) => ({ name: "Cy", started: false, neededMonthly: 750.23, monthly: 250, coveredShare: 0.367, share: 1, total: 175747, years: 4, ...o });
test("coverAnswer: one child still to start: the sums are that child's; the family's figures from compute()", () => {
  const d = compute(familyPlan(TODAY), { today: TODAY });
  const a = coverAnswer(d), c = d.children[0];
  assert.equal(a.case, "one");
  assert.deepEqual([a.monthly, a.putIn, a.covered, a.total, a.share], [c.neededMonthly, c.monthly, c.coveredShare, c.total, c.share]);
  assert.equal(coverAnswer({ children: [] }).case, "none");
});
test("coverWords: one child, short: the monthly in the title, what goes in and the share it covers in the lede", () => {
  const w = coverWords(coverAnswer({ children: [kid()] }), cwMoney, cwPct);
  assert.equal(w.title, "To pay for all of Cy's college, put in about $750 a month");
  assert.equal(w.lede, "Today $250 a month goes in: with what is set aside, that covers about 37% of the $175,750 four years would cost.");
  assert.match(coverWords(coverAnswer({ children: [kid({ share: 0.5 })] }), cwMoney, cwPct).title, /^To pay for 50% of Cy's college/);
});
test("coverWords: nothing going in never says $0; a share set aside is said when it is 1% or more", () => {
  const w = coverWords(coverAnswer({ children: [kid({ monthly: 0, coveredShare: 0.12 })] }), cwMoney, cwPct);
  assert.equal(w.lede, "Nothing goes in each month yet. What is set aside covers about 12% of the $175,750 four years would cost.");
  assert.equal(coverWords(coverAnswer({ children: [kid({ monthly: 0, coveredShare: 0 })] }), cwMoney, cwPct).lede, "Nothing goes in each month yet.");
});
test("coverWords: several children: the sum in all; already covered; only in college; every child finished", () => {
  const two = coverAnswer({ children: [kid(), kid({ name: "Bo", neededMonthly: 400, monthly: 0 })] });
  assert.equal(two.case, "several"); assert.equal(two.covered, null);
  assert.deepEqual(coverWords(two, cwMoney, cwPct), { title: "To pay for your children's college, put in about $1,150 a month in all", lede: "Today $250 a month goes in." });
  assert.equal(coverWords(coverAnswer({ children: [kid({ monthly: 0 }), kid({ name: "Bo", monthly: 0 })] }), cwMoney, cwPct).lede, "Nothing goes in each month yet.");
  const on = coverAnswer({ children: [kid({ neededMonthly: 200, monthly: 250 })] });
  assert.equal(on.case, "covered");
  assert.deepEqual(coverWords(on, cwMoney, cwPct), { title: "Cy's college is on track", lede: "$250 a month covers the $175,750 it would cost." });
  assert.equal(coverWords(coverAnswer({ children: [kid({ neededMonthly: 0, monthly: 0 })] }), cwMoney, cwPct).lede, "What is set aside already covers the $175,750 it would cost.");
  const inCollege = { name: "Ann", started: true, finished: false, left: [{}], stillToPay: 51700, nextYearCost: 13440, nextBill: "2027-01-15" };
  assert.deepEqual(coverWords(coverAnswer({ children: [inCollege] }), cwMoney, cwPct), { title: "Ann: about $51,700 still to pay", lede: "The next bill, about $13,440, is due by January 2027." });
  assert.deepEqual(coverWords(coverAnswer({ children: [{ name: "Eli", started: true, finished: true, left: [] }] }), cwMoney, cwPct), { title: "College is paid for", lede: "" });
});
