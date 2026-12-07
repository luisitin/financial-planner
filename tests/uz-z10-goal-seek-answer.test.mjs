// tests/uz-z10-goal-seek-answer.test.mjs -- usability review 2026-11-26, findings j3-18, j3-19, p12-03, p12-04, p12-05 and the
// first-view checks S17 (kit j96) and S18 (kit j68): Goal seek says the figure a person came for in its hero, as What matters most
// says it ("the most it can pay ... a limit, not a target"), to the nearest $10 like the other pages, with one filled button; the
// goal is asked after the answers; the way on is "More on this". Invented households of qa/ only.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as Personas from "../qa/fixtures/setup-personas.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { casey } from "../qa/fixtures/phone-households.mjs";
import * as retirees from "../qa/fixtures/retiree-cases.mjs";
import * as round8 from "../qa/fixtures/round8-households.mjs";
import * as phones from "../qa/fixtures/phone-households.mjs";
import * as rentals from "../qa/fixtures/round8-rental.mjs";
import { demoHousehold } from "../qa/fixtures/demo-household.mjs";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { retirementPlan } from "../qa/fixtures/retirement-plan.mjs";
import { taxPlan } from "../qa/fixtures/tax-plan.mjs";
import { widowPlan } from "../qa/fixtures/widow-plan.mjs";
import { heldPlan } from "../qa/fixtures/held-plan.mjs";
import { guessedPlan } from "../qa/fixtures/guessed-plan.mjs";
import { renderPage } from "../qa/fixtures/fake-dom.mjs";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { compute, shownValue, spendShown, spendingWords, limitWords, BAD_LUCK } from "../modules/scenarios/goal-seek/compute.js";
import { compute as sensitivity } from "../modules/scenarios/sensitivity/compute.js";
import { compute as compare } from "../modules/scenarios/compare/compute.js";

const T = "2026-11-26";
const VIEW = new URL("../modules/scenarios/goal-seek/view.js", import.meta.url);
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const k = (n) => `$${n.toLocaleString("en-US")}`;
const near10 = (n) => Math.round(n / 10) * 10;
const HOUSES = {
  patLee: () => Personas.finishSetup("patLee", Personas.patLee(T), T),
  family: () => migrate(structuredClone(familyPlan(T))),
  retiredCouple: () => migrate(retiredCouplePlan()),
};
const spending = (d) => d.levers.find((l) => l.id === "spending");
const live = { "scenarios/goal-seek": (p, params) => compute(p, params) };
async function page(plan, opts = {}) {
  const r = await renderPage(new URL(`${VIEW.href}?${Math.random()}`), plan, T, { computeRemote: live, ...opts });
  await tick(20);
  r.sections = () => r.root.querySelectorAll("section");
  r.hero = () => r.sections()[0];
  return r;
}
const isFilled = (a) => /\bbtn\b/.test(a.className ?? "") && !/\bsecondary\b/.test(a.className ?? "");
const shut = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open")) return true; return false; };

// ---- the rule, one test each -------------------------------------------------------------------------------------------------
test("spendShown: what you can spend to the nearest $10 in the plan's terms; every other lever is shownValue's; shownValue unchanged", () => {
  const sp = { id: "spending", unit: "month", status: "room", value: 6216.97, current: 2550 };
  assert.equal(spendShown(sp), 6220); assert.equal(shownValue(sp), 6210, "the round-down other pages read is as it was");
  assert.equal(spendShown({ ...sp, value: 6214.99 }), 6210);
  assert.equal(spendShown({ ...sp, value: 8000 * BAD_LUCK }, BAD_LUCK), 8000);
  assert.equal(spendShown({ ...sp, value: 7300 }, BAD_LUCK), near10(7300 / BAD_LUCK));
  const saving = { id: "saving", unit: "month", status: "needs", value: 243.53 }, lump = { id: "lump", unit: "once", status: "room", value: 12345 };
  assert.equal(spendShown(saving), shownValue(saving)); assert.equal(spendShown(saving), 250);
  assert.equal(spendShown(lump), 12340);
  assert.equal(spendShown({ id: "retire", unit: "age", value: 62 }), 62);
  assert.equal(spendShown({ ...sp, value: null }), null);
});

test("spendingWords: Pat's card, $6,220 and $3,670 more than the $2,550, the health words kept; short, under, cannot", () => {
  const l = spending(compute(HOUSES.patLee(), { today: T, only: ["spending"] }));
  assert.match(l.sentence, / on top of health insurance/);
  assert.equal(spendingWords(l), "If markets do as well as average, up to about $6,220 a month on top of health insurance, $3,670 more than the $2,550 the plan spends before health insurance.");
  assert.equal(spendingWords(l, { short: true }), "That is $3,670 more than you plan before health insurance.");
  // no health line: no health words
  const bare = { id: "spending", unit: "month", status: "room", value: 7117.96, current: 2775, sentence: "If markets do as well as average, up to about $7,110 a month, $4,330 more than the $2,780 the plan spends." };
  assert.equal(spendingWords(bare), "If markets do as well as average, up to about $7,120 a month, $4,340 more than the $2,780 the plan spends.");
  // below the plan: how much less, from the two shown figures
  const under = { ...bare, status: "needs", value: 2433.4, current: 3090 };
  assert.equal(spendingWords(under), "If markets do as well as average, about $2,430 a month: $660 less than the $3,090 the plan spends.");
  assert.equal(spendingWords(under, { short: true }), spendingWords(under), "a plan short of its goal always gets the whole sentence");
  // room for bad luck: both in the plan's terms
  const s = { ...bare, value: 9200, current: 7000 * BAD_LUCK };
  assert.equal(spendingWords(s, { scale: BAD_LUCK }), `If markets do as well as average, up to about ${k(near10(9200 / BAD_LUCK))} a month, ${k(near10(9200 / BAD_LUCK) - 7000)} more than the $7,000 the plan spends.`);
  const cannot = { id: "spending", unit: "month", status: "cannot", value: 0, current: 3000, sentence: "Even spending nothing in retirement does not reach the goal: look at the other changes." };
  assert.equal(spendingWords(cannot), cannot.sentence);
});

test("limitWords: What matters most's sentence word for word; with an amount to leave", () => {
  const l = { id: "spending", unit: "month", status: "room", value: 6216.97, current: 2550 };
  assert.equal(limitWords(l, { planned: 2550 }), "If markets do as well as average, the most it can pay and still last is about $6,220 a month. That is a limit, not a target; you plan $2,550.");
  assert.equal(limitWords(l, { planned: 2550, legacy: 500000 }), "If markets do as well as average, the most it can pay and still last and leave $500,000 is about $6,220 a month. That is a limit, not a target; you plan $2,550.");
});

// ---- one figure for one thing, on every household that can be built -----------------------------------------------------------
test("the most it can pay: Goal seek's figure is What matters most's and Scenario compare's on every household Goal seek can answer", () => {
  // every plan of qa/fixtures that Goal seek can answer (the others: no plan yet, nothing saved, or no spending that lasts)
  const more = { ...retirees, ...round8, ...phones, ...rentals, demoHousehold, investmentsPlan, retirementPlan, taxPlan, widowPlan, heldPlan, guessedPlan };
  const all = { ...HOUSES, ...Object.fromEntries(Object.entries(more).filter(([, f]) => typeof f === "function").map(([n, f]) => [n, () => migrate(structuredClone(f(T)))])) };
  let n = 0;
  for (const [name, make] of Object.entries(all)) {
    const p = make();
    const d = compute(p, { today: T, only: ["spending"] });
    const l = d.ready && !d.noSavings ? spending(d) : null;
    if (!l || l.status === "cannot") continue;
    n++;
    const s = sensitivity(p, { today: T }), c = compare(p, { today: T, paths: 0 });
    assert.equal(spendShown(l), near10(s.base.affordableMonthly), `${name}: What matters most`);
    assert.equal(spendShown(l), near10(c.base.affordableMonthly), `${name}: Scenario compare`);
  }
  assert.ok(n >= 26, `${n} households answered`);   // 26 on 2026-12-07: patLee, family, retiredCouple and 23 fixture plans
});

// ---- the page -----------------------------------------------------------------------------------------------------------------
for (const [name, make] of Object.entries(HOUSES)) {
  test(`${name}: the limit sentence in the hero, the same figure on the card and on the other pages; one filled button; goal after the answers; More on this`, async () => {
    const p = make();
    const d = compute(p, { today: T });
    const l = spending(d);
    const most = spendShown(l);
    assert.equal(most, near10(sensitivity(p, { today: T }).base.affordableMonthly), "What matters most's figure");
    assert.equal(most, near10(compare(p, { today: T, paths: 0 }).base.affordableMonthly), "Scenario compare's 'Could spend a month' for Your plan");
    const r = await page(p);
    const hero = r.hero();
    const lede = hero.querySelector(".lede");
    assert.equal(lede.textContent, `If markets do as well as average, the most it can pay and still last is about ${k(most)} a month. That is a limit, not a target; you plan ${k(near10(d.spendingMonthly))}.`);
    assert.doesNotMatch(r.text(), /you could spend/i);
    // the spending card's figure is the hero's
    const card = r.root.querySelectorAll(".gs-lever").find((c) => c.querySelector(".gs-t")?.textContent === "What you can spend");
    assert.match(card.querySelector(".gs-v").textContent, new RegExp(`^\\${k(most)}a month$`));
    assert.match(card.textContent, /Even in a bad run of years:/, "the careful line stays on the card");
    assert.match(card.textContent, /That is \$[\d,]+ more than you plan/);
    // one filled button on the first view: in the hero, after the answer
    const filled = r.root.querySelectorAll("a").filter((a) => isFilled(a) && !shut(a));
    assert.deepEqual(filled.map((a) => a.textContent), ["Try a change side by side ›"]);
    assert.equal(filled[0].getAttribute("href"), "#/scenarios/compare");
    assert.ok(hero.querySelectorAll("a").includes(filled[0]));
    const kids = hero.all();
    assert.ok(kids.indexOf(lede) < kids.indexOf(filled[0]), "the button comes after the answer");
    // the levers card, then the goal asked as a question with what the plan leaves in average markets
    const heads = r.sections().map((s) => s.querySelector("h2")?.textContent ?? s.querySelector("h1")?.textContent);
    const iLevers = heads.indexOf("How far each change could go"), iGoal = heads.indexOf("Want to leave something behind?");
    assert.ok(iLevers > 0 && iGoal > iLevers, heads.join(" | "));
    assert.equal(r.sections()[iGoal].querySelector("p").textContent, `If markets do as well as average, your plan leaves about ${k(Math.round(d.endReal / 1000) * 1000)}.`);
    assert.equal(r.sections()[iLevers].querySelector("p").textContent, "Each answer changes one thing and keeps the rest of your plan as it is.");
    assert.ok(!/The goal/.test(r.text()));
    // More on this, last: two rows, each with its page's name
    const links = r.root.querySelectorAll("section").find((s) => s.dataset?.links !== undefined);
    assert.ok(links); assert.equal(r.sections().at(-1), links);
    assert.deepEqual(links.querySelectorAll("a").map((a) => [a.getAttribute("href"), a.querySelector(".t").textContent, a.querySelector(".d").textContent]), [
      ["#/scenarios/sensitivity", "Which of my numbers matter most?", "What matters most"],
      ["#/scenarios/stress-tests", "Would my plan survive a crash or a death?", "Stress tests"]]);
    assert.ok(!r.root.querySelectorAll(".gs-more").length, "the old outlined link is gone");
    assert.deepEqual(r.saved, [], "nothing writes the plan");
  });
}

test("a goal to leave money that is met: the limit sentence names it", async () => {
  const r = await page(HOUSES.retiredCouple());
  r.root.querySelectorAll(".chip").find((c) => c.textContent === "Leave $250,000").click(); await tick(20);
  assert.match(r.hero().querySelector(".lede").textContent, /^If markets do as well as average, the most it can pay and still last and leave \$250,000 is about \$[\d,]+ a month\. That is a limit, not a target; you plan \$2,780\.$/);
  assert.deepEqual(r.saved, []);
});

test("Room for bad luck: the 15% sentence with the yardstick, never the limit sentence; the card in the plan's terms", async () => {
  const p = HOUSES.family();
  const r = await page(p);
  r.root.querySelectorAll(".chip").find((c) => c.textContent === "Room for bad luck").click(); await tick(20);
  const d = compute(p, { today: T, spendingScale: BAD_LUCK });
  const lede = r.hero().querySelector(".lede").textContent;
  assert.doesNotMatch(lede, /a limit, not a target/);
  if (d.meets) assert.match(lede, /^With 15% more spending than you plan, the money lasts and leaves about \$[\d,]+ if markets do as well as average \(today's dollars\)\.$/);
  else assert.match(lede, /^With 15% more spending than you plan, the money (runs out in 20\d\d|lasts but leaves about \$[\d,]+) if markets do as well as average/);
  const card = r.root.querySelectorAll(".gs-lever").find((c) => c.querySelector(".gs-t")?.textContent === "What you can spend");
  assert.match(card.querySelector(".gs-v").textContent, new RegExp(`^\\${k(spendShown(spending(d), BAD_LUCK))}a month$`));
  const goal = r.sections().find((s) => s.querySelector("h2")?.textContent === "Want to leave something behind?");
  assert.match(goal.querySelector("p").textContent, d.success ? /^If markets do as well as average and you spend 15% more, your plan leaves about \$[\d,]+\.$/ : /runs out in 20\d\d, so nothing is left\.$/);
});

test("a plan that runs out: the old sentence with the yardstick after the year, the whole spending sentence", async () => {
  const p = migrate(casey());
  const d = compute(p, { today: T });
  assert.equal(d.meets, false);
  const r = await page(p);
  const lede = r.hero().querySelector(".lede").textContent;
  if (!d.success) assert.equal(lede, `As it stands the money runs out in ${d.failYear} if markets do as well as average. Below: what each change would have to be for it to last.`);
  assert.doesNotMatch(lede, /a limit, not a target/);
  assert.deepEqual(r.root.querySelectorAll("a").filter((a) => isFilled(a) && !shut(a)).map((a) => a.textContent), ["Try a change side by side ›"]);
});

test("the plan with nothing saved and the empty plan: their words as they were", async () => {
  const r = await page(migrate(renterDebtPlan(T)));
  assert.equal(r.sections().map((s) => s.textContent).join(" | "), "What it would takeNothing is saved for retirement, so we can't say what it would take yet. Once you start saving, add it and we can answer.Add what you own ›");
  const e = await page(emptyPlan());
  assert.equal(e.sections().map((s) => s.textContent).join(" | "), "Goal seekHow far each change would have to go for the money to last: what you spend, when you retire, what you save.This page needs 3 things firstAdd the people in your home ›1Who lives here›2What you own›3What you spend›");
});
