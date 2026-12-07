// tests/uo-o3-estate.test.mjs -- usability review 2026-11-26, job uo-o3 (p10-12, p10-11, p10-05, p10-16): papers named as
// people say them ("Your will", "Ruth's will") under headings that say whose they are; Estate documents' intro in two short
// sentences with the rest in one shut part; Beneficiary audit's marks in words (no one named yet, looks right, needs a look);
// Legacy goals and Estate documents end with "More on this" rows that ask the question and name the page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute as papers, paperName, paperNameIn, paperGroups, adultCount, nextPaper } from "../modules/estate/documents/compute.js";
import { compute as named } from "../modules/estate/beneficiaries/compute.js";
import { markOf, rowLabel } from "../modules/estate/beneficiaries/view.js";
import { compute as legacy } from "../modules/estate/legacy/compute.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { widowPlan } from "../qa/fixtures/widow-plan.mjs";
import { emptyPlan } from "../core/schema/migrate.js";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";

const TODAY = "2026-11-26";
const DOCS = new URL("../modules/estate/documents/view.js", import.meta.url);
const BEN = new URL("../modules/estate/beneficiaries/view.js", import.meta.url);
const LEG = new URL("../modules/estate/legacy/view.js", import.meta.url);
const all = (el) => [el, ...el.all()];
const cards = (root) => all(root).filter((e) => e.tagName === "SECTION" && /\bcard\b/.test(e.className));
const headed = (root, h) => cards(root).find((c) => c.querySelector("h2")?.textContent === h);
const rowNames = (card) => all(card).filter((e) => /\bed-t\b/.test(e.className)).map((e) => textOf(e));
/** Filled buttons: a button or a link drawn as one, not outlined, not a chip and not a row of a list (the form's Save has no class here). */
const filled = (root) => all(root).filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && !/secondary|chip|danger|eb-|ed-/.test(e.className));

test("paperName: one adult reads 'Your will'; each of a couple by name; an unnamed adult 'Your'; household papers keep their names", () => {
  const one = papers(widowPlan(), { today: TODAY });
  assert.equal(adultCount(one), 1);
  const will = one.items.find((x) => x.kind === "will");
  assert.equal(paperName(will, true), "Your will");
  assert.equal(paperNameIn(will, true), "your will");
  assert.equal(paperName(one.items.find((x) => x.kind === "hipaa"), true), "Your HIPAA release", "a name in capitals keeps them");
  const nobody = papers(emptyPlan(), { today: TODAY });
  assert.equal(adultCount(nobody), 1, "nobody on file counts as one");
  assert.equal(paperName(nobody.items.find((x) => x.kind === "poaFinance"), true), "Your financial power of attorney");
  const two = papers(familyPlan(TODAY), { today: TODAY });
  assert.equal(adultCount(two), 2);
  assert.deepEqual(two.items.filter((x) => x.kind === "will").map((x) => paperName(x, false)), ["Ana's will", "Bo's will"]);
  const me = familyPlan(TODAY); me.household.people[0].name = "Me";
  assert.deepEqual(papers(me, { today: TODAY }).items.filter((x) => x.kind === "will").map((x) => paperName(x, false)), ["Your will", "Bo's will"], "the unnamed first adult reads 'your', once a name is typed it is the name");
  assert.equal(paperName(two.items.find((x) => x.kind === "guardian"), false), "Guardian for the children");
  // additions only: the item's own label and nextPaper's words are as they were
  assert.equal(will.label, "Will"); assert.equal(nextPaper(one).label, "Start here: Will for Ruth");
});

test("paperGroups: 'Your papers' or 'For each of you'; 'For the household' holds only the guardian, and only with children", () => {
  const heads = (p) => paperGroups(papers(p, { today: TODAY })).map(([h, l]) => `${h}: ${l.map((x) => x.kind).join(" ")}`);
  assert.deepEqual(heads(emptyPlan()), ["Your papers: will poaFinance poaHealth livingWill hipaa", "Worth having: trust letter"]);
  assert.deepEqual(heads(widowPlan()), ["Your papers: will poaFinance poaHealth livingWill hipaa", "Worth having: trust letter"]);
  const h = heads(familyPlan(TODAY));
  assert.equal(h[0].split(":")[0], "For each of you"); assert.equal(h[1], "For the household: guardian"); assert.equal(h[2], "Worth having: trust letter");
});

test("Estate documents, one adult: 'Your papers' with 'Your will', never 'Will: You', and no household heading", async () => {
  for (const plan of [emptyPlan(), widowPlan()]) {
    const r = await renderPage(DOCS, plan, TODAY, { route: { group: "estate", id: "documents", rest: [], query: {} } });
    const t = r.text();
    assert.ok(!/Will: |: You\b|For the household/.test(t), t.slice(0, 300));
    assert.deepEqual(rowNames(headed(r.root, "Your papers")).slice(0, 2), ["Your will", "Your financial power of attorney"]);
    assert.ok(all(r.root).some((e) => e.getAttribute?.("aria-label") === "Mark your will signed"));
  }
});

test("Estate documents, a couple with a child: each adult's papers by name, the guardian alone under 'For the household'", async () => {
  const r = await renderPage(DOCS, familyPlan(TODAY), TODAY, { route: { group: "estate", id: "documents", rest: [], query: {} } });
  assert.deepEqual(rowNames(headed(r.root, "For each of you")).slice(0, 3), ["Ana's will", "Bo's will", "Ana's financial power of attorney"]);
  assert.deepEqual(rowNames(headed(r.root, "For the household")), ["Guardian for the children"]);
});

test("Estate documents' intro: two short sentences, the rest in one shut part with a title and a status; the guide's words stand", async () => {
  const r = await renderPage(DOCS, emptyPlan(), TODAY, { route: { group: "estate", id: "documents", rest: [], query: {} } });
  const hero = cards(r.root).find((c) => /\bhero\b/.test(c.className));
  const shown = all(hero).filter((e) => e.tagName === "P" && !e.closest("details")).map((e) => textOf(e));
  assert.equal(shown.length, 2);
  assert.ok(shown.every((x) => x.split(/[.;]\s/).length <= 2 && x.split(" ").length <= 22), shown.join(" | "));
  assert.equal(shown[1], "Tap the square beside a paper to mark it signed; tap its name to note where the original is kept.");
  const about = all(hero).find((e) => e.tagName === "DETAILS");
  assert.equal(about.dataset.part, "about"); assert.ok(!about.hasAttribute("open"));
  assert.equal(textOf(about.querySelector(".fold-title")), "More about these papers");
  assert.equal(textOf(about.querySelector(".fold-status")), "one lawyer visit");
  assert.match(textOf(about), /Most families put them off\. Together they usually take one visit to a lawyer/, "no word of the old intro's advice is lost");
  assert.equal(filled(r.root).length, 1, "one filled button on the first view");
});

test("Estate documents and Legacy goals end with 'More on this' rows that ask the question and name the page", async () => {
  const d = await renderPage(DOCS, familyPlan(TODAY), TODAY, { route: { group: "estate", id: "documents", rest: [], query: {} } });
  const dl = all(d.root).find((e) => e.dataset?.links !== undefined);
  assert.equal(textOf(dl), "More on this Who is named on each account and policy? Beneficiary audit › Who could get into your online accounts and photos? Digital assets ›");
  const l = await renderPage(LEG, familyPlan(TODAY), TODAY, { computeRemote: { "estate/legacy": legacy }, route: { group: "estate", id: "legacy", rest: [], query: {} } });
  const ll = all(l.root).find((e) => e.dataset?.links !== undefined);
  assert.equal(textOf(ll), "More on this Would the estate or a state tax it? Estate tax › Could you give some of it now, while you are alive? Gifting › What should you write down before seeing a lawyer? Choices to take to a lawyer ›");
  assert.deepEqual(all(ll).filter((e) => e.tagName === "A").map((a) => a.getAttribute("href")), ["#/estate/estate-tax", "#/estate/gifting", "#/estate/will-worksheet"]);
  assert.ok(!all(l.root).some((e) => e.tagName === "A" && /\bbtn\b/.test(e.className) && /^(Estate tax|Give some now|Choices for a lawyer)$/.test(textOf(e))), "no bare page names left");
  assert.equal(filled(l.root).length, 1, "one filled button on Legacy goals' first view");
  const empty = await renderPage(LEG, emptyPlan(), TODAY, { computeRemote: { "estate/legacy": legacy }, route: { group: "estate", id: "legacy", rest: [], query: {} } });
  assert.ok(!all(empty.root).some((e) => e.dataset?.links !== undefined), "a plan with nothing on it: the intro and the form only");
});

test("Beneficiary audit: each mark in words, in the app's pill; the row button says it; a tap still opens the form", async () => {
  const p = familyPlan(TODAY);
  p.estate.beneficiaries = [{ accountId: "a-401", primary: [{ name: "Bo", personId: "p-bo", share: 1 }], contingent: [{ name: "Cy's trust", share: 1 }], reviewedAt: "2026-01-01" }, { accountId: "a-roth", primary: [{ name: "Ana", personId: "p-ana", share: 1 }], contingent: [], reviewedAt: "2026-01-01" }];
  const d = named(p, { today: TODAY });
  const by = (id) => d.items.find((x) => x.id === id);
  assert.deepEqual(markOf(by("a-chk")), ["no one named yet", "warn"]);
  assert.deepEqual(markOf(by("a-401")), ["looks right", "ok"]);
  assert.equal(markOf(by("a-roth"))[0], by("a-roth").ok ? "looks right" : "needs a look");
  assert.equal(rowLabel(by("a-chk")), "Chase checking: no one named yet, add who");
  assert.equal(rowLabel(by("a-401")), `${by("a-401").name}: looks right`);
  const r = await renderPage(BEN, p, TODAY, { route: { group: "estate", id: "beneficiaries", rest: [], query: {} } });
  const t = r.text();
  assert.ok(!/[⬜✅⚠]/u.test(t), "no emoji carries a meaning");
  const chase = all(r.root).find((e) => e.tagName === "BUTTON" && /\beb-row\b/.test(e.className) && /^Chase checking: no one named yet, add who\./.test(e.getAttribute("aria-label") ?? ""));
  assert.ok(chase, "the row's spoken name says the mark");
  assert.ok(all(chase).some((e) => e.className === "pill warn" && textOf(e) === "no one named yet"));
  assert.equal(chase.getAttribute("aria-expanded"), "false");
  assert.equal(r.saved.length, 0, "no new 'checked' state: nothing is written by drawing");
});
