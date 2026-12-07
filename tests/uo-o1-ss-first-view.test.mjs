// tests/uo-o1-ss-first-view.test.mjs -- usability review 2026-11-26, p8-ss-editor-first-view and p8-empty-wordy-hero:
// Social Security's first view is the yearly figure and one line (each person's monthly amount and starting age); the
// survivor and top-up sentences sit in a shut row under the people; a person with no figure says "not set yet" on the
// shut row and opens at the amount box; the "Future earnings" choices are short enough to show whole at 320 px. The
// owner's fold rule stands (design log 2026-09-16, pass 4: one fold per person, the first open, the one saved stays open).
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyPlan } from "../core/schema/migrate.js";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { heroLine, FUTURE_LABELS } from "../modules/retirement/social-security/view.js";
import { compute } from "../modules/retirement/social-security/compute.js";

const VIEW = new URL("../modules/retirement/social-security/view.js", import.meta.url).href;
const T = "2026-11-26";
const t = (e) => textOf(e).replace(/\s+/g, " ").trim();
const hero = (root) => root.all().find((e) => e.classList.contains("hero"));
const partOf = (root, id) => root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === id);
const statusOf = (d) => t(d.querySelector(".fold-status") ?? { childNodes: [] });
const couple = (ss = { a: { monthlyAtFRA: 2650 }, b: { monthlyAtFRA: 1500 } }) => {
  const p = emptyPlan();
  p.household.people = [{ id: "a", name: "Ana", role: "self", birthDate: "1990-04-02" }, { id: "b", name: "Bo", role: "partner", birthDate: "1988-09-12" }];
  p.retirement.socialSecurity = ss;
  return p;
};
const solo = (ss = { a: { monthlyAtFRA: 2650 } }) => {
  const p = emptyPlan();
  p.household.people = [{ id: "a", name: "Ana", role: "self", birthDate: "1990-04-02" }];
  p.retirement.socialSecurity = ss;
  return p;
};

test("one person: the headline and one line, the amount and the age, no name; the rest moved to How this is worked out", async () => {
  const r = await renderPage(VIEW, solo(), T);
  const h = hero(r.root);
  assert.equal(t(h.querySelector("h1")), "$31,800 a year from Social Security");
  assert.equal(t(h.querySelector(".lede")), "$2,650 a month from 67.");
  assert.equal(h.querySelector(".small"), null, "no second line under the headline");
  assert.match(t(partOf(r.root, "how")), /in today's dollars, at the claiming ages chosen above\. .*Nothing is sent anywhere/);
  assert.equal(partOf(r.root, "together"), undefined, "one adult: no survivor row");
});

test("a couple: each person's amount and age in one line; the survivor sentence in a shut row under the people", async () => {
  const r = await renderPage(VIEW, couple(), T);
  assert.equal(t(hero(r.root).querySelector(".lede")), "Ana's $2,650 a month from 67, Bo's $1,500 a month from 67.");
  assert.doesNotMatch(t(hero(r.root)), /dies|today's dollars/);
  const tog = partOf(r.root, "together");
  assert.ok(tog, "a row of its own");
  assert.equal(tog.hasAttribute("open"), false, "shut");
  assert.equal(t(tog.querySelector(".fold-title")), "If one of you dies");
  assert.equal(statusOf(tog), "the smaller stops");
  assert.match(t(tog.querySelector(".fold-body")), /^If one of you dies, the one left keeps about/);
  // the people's rows come before it, the first open (owner, pass 4)
  const order = r.root.all().filter((e) => e.tagName === "DETAILS" && e.dataset?.part).map((e) => e.dataset.part);
  assert.deepEqual(order.slice(0, 3), ["person-a", "person-b", "together"]);
  assert.equal(partOf(r.root, "person-a").hasAttribute("open"), true);
  // opening a row writes nothing
  tog.setAttribute("open", ""); partOf(r.root, "person-b").setAttribute("open", "");
  assert.equal(r.saved.length, 0);
});

test("the unnamed first adult reads 'Your', the next one by name", () => {
  const p = couple(); p.household.people[0].name = "Me";
  const d = compute(p, { today: T });
  assert.equal(heroLine(d, (n) => `$${Math.round(n).toLocaleString("en-US")}`), "Your $2,650 a month from 67, Bo's $1,500 a month from 67.");
});

test("one person with no figure: the shut row says 'not set yet', and opens at the amount box; the hero leaves them out", async () => {
  const r = await renderPage(VIEW, couple({ a: { monthlyAtFRA: 2650 } }), T);
  assert.equal(t(hero(r.root).querySelector(".lede")), "Ana's $2,650 a month from 67.");
  const bo = partOf(r.root, "person-b");
  assert.equal(bo.hasAttribute("open"), false, "not the first: shut, as the owner chose");
  assert.equal(statusOf(bo), "not set yet");
  const body = bo.querySelector(".fold-body");
  assert.equal(body.childNodes[0].tagName, "FORM", "the form first");
  const firstBox = body.all().find((e) => e.tagName === "INPUT" || e.tagName === "SELECT" || e.tagName === "TEXTAREA");
  assert.equal(firstBox.getAttribute("aria-label"), "Monthly benefit at full retirement age");
  // the first person with no figure is open at the amount box too
  const n = await renderPage(VIEW, couple({}), T);
  assert.equal(statusOf(partOf(n.root, "person-a")), "not set yet");
  assert.equal(partOf(n.root, "person-a").hasAttribute("open"), true);
});

test("'won't get it' saved elsewhere: the row says so, and inside, how to change it", async () => {
  const p = couple({ a: { monthlyAtFRA: 2650 } }); p.guide = { setup: { ss: { b: "none" } } };
  const r = await renderPage(VIEW, p, T);
  const bo = partOf(r.root, "person-b");
  assert.equal(statusOf(bo), "won't get it");
  assert.match(t(bo), /Saved: Bo won't get Social Security, so the plan counts none\. If that changes, tap "Undo: Bo may get it" below\./);
  assert.ok(bo.all().some((e) => e.tagName === "BUTTON" && t(e) === "Undo: Bo may get it"), "the button the line names");
});

test("an earnings record on file: the hero line still names the amount and age; More details (optional) opens by itself", async () => {
  const rec = []; for (let y = 2010; y <= 2025; y++) rec.push({ year: y, earnings: 60000 });
  const r = await renderPage(VIEW, solo({ a: { record: rec } }), T);
  assert.match(t(hero(r.root).querySelector(".lede")), /^\$[\d,]+ a month from 67\.$/);
  const more = partOf(r.root, "person-a").all().find((e) => e.tagName === "DETAILS" && e.classList.contains("form-more"));
  assert.equal(more.hasAttribute("open"), true);
});

test("the Future earnings choices are short enough to show whole in the select at 320 px", async () => {
  assert.deepEqual(FUTURE_LABELS, { same: "Same pay until I retire", none: "No more pay from now" });
  for (const l of Object.values(FUTURE_LABELS)) assert.ok(l.length <= 24, l);
  const r = await renderPage(VIEW, solo(), T);
  const sel = r.root.all().find((e) => e.tagName === "SELECT" && e.getAttribute("aria-label") === "Future earnings");
  assert.deepEqual(sel.all().filter((e) => e.tagName === "OPTION").map(t), [FUTURE_LABELS.same, FUTURE_LABELS.none]);
});
