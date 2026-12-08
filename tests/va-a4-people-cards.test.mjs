// va-a4 (p4-people-stat-tiles, p4-credit-cards-repeats, p4-credit-score-empty): People opens on who is in the plan and when
// they retire, with one filled way on and the three tiles one shut part; Credit cards says "it gets smaller as you owe less"
// once, fills "Open my payoff plan" and names the page its score row opens; Your credit score's empty page asks one box.
import test from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf, FakeElement } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { compute as people } from "../modules/household/people/compute.js";

if (!Object.getOwnPropertyDescriptor(FakeElement.prototype, "lastElementChild")) Object.defineProperty(FakeElement.prototype, "lastElementChild", { configurable: true, get() { return this.children.at(-1) ?? null; } });

const T = "2026-11-13";
const URL_OF = (k) => new URL(`../modules/${k}/view.js`, import.meta.url).href;
const PLANS = { family: () => familyPlan(T), renterDebt: () => renterDebtPlan(), retiredCouple: () => retiredCouplePlan(), empty: () => emptyPlan() };
const draw = (k, who) => renderPage(URL_OF(k), PLANS[who](), T, { route: { rest: [], query: {} } });
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const sq = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const shutAround = (e) => { for (let x = e.parentNode; x; x = x.parentNode) if (x.tagName === "DETAILS" && !x.hasAttribute("open")) return true; return false; };
const filled = (root) => root.querySelectorAll("button").filter((b) => !/secondary|chip|notice-action/.test(b.className) && b.getAttribute("type") !== "button")
  .concat(root.querySelectorAll("a").filter((a) => /^btn$|^btn /.test(a.className) && !/secondary/.test(a.className))).filter((b) => !shutAround(b));
/** The words a person sees before a tap: a shut section's summary, never its body. */
const seen = (n) => {
  if (n.tagName === "STYLE") return "";
  if (n.tagName === "DETAILS" && !n.hasAttribute("open")) return ` ${textOf(n.querySelector("summary") ?? { childNodes: [] })} `;
  if (!n.childNodes) return n.textContent ?? "";
  return n.childNodes.map(seen).join(" ");
};

// ---- People
test("People with people: the names, who retires when (compute's own fields), one filled way on, the tiles in one shut part", async () => {
  const want = {
    family: ["Ana, Bo and Cy", "Bo retires in 2050 and Ana in 2055. The plan lasts 59 years, until Ana is 95 in 2085."],
    renterDebt: ["Riley", "Riley retires in 2067, at 65. The plan lasts 71 years, until Riley is 95 in 2097."],
    retiredCouple: ["Ruth and Sam", "Ruth is retired; Sam retires in 2027, at 70. The plan lasts 28 years, until Ruth is 100 in 2054."],
  };
  for (const [who, [h1, lede]] of Object.entries(want)) {
    const r = await draw("household/people", who);
    const hero = r.root.querySelector("section");
    assert.equal(sq(textOf(hero.querySelector("h1"))), h1, who);
    assert.equal(sq(textOf(hero.querySelector(".lede"))), lede, who);
    // the sentence's figures are compute's own
    const d = people(migrate(PLANS[who]()), { today: T });
    for (const p of d.people.filter((x) => x.role !== "dependent")) {
      if (p.retired) assert.ok(lede.includes(`${p.name} is retired`), who);
      else assert.ok(lede.includes(`${p.name} in ${p.retirementDate.slice(0, 4)}`) || lede.includes(`${p.name} retires in ${p.retirementDate.slice(0, 4)}`), `${who} ${p.name}`);
    }
    assert.ok(lede.includes(`lasts ${d.horizonYears} years`), who);
    assert.ok(words(sq(textOf(hero)).replace(h1, "")) <= 40, `${who}: first card ${words(textOf(hero))} words`);
    const f = filled(r.root);
    assert.equal(f.length, 1, `${who}: ${f.map((x) => textOf(x)).join(" | ")}`);
    assert.equal(f[0].getAttribute("href"), "#/cashflow/income");
    assert.ok(/^(Check|Add) what comes in ›$/.test(sq(textOf(f[0]))));
    const part = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "numbers");
    assert.ok(part && !part.hasAttribute("open"), `${who}: the tiles in a shut part`);
    assert.equal(sq(textOf(part.querySelector("summary"))), "3 more numbers ›");
    assert.match(textOf(part), /The plan must last/);
    assert.ok(!/plan age/.test(r.text()), `${who}: no 'plan age'`);
    // the order under the hero: Household (with + Add another person outlined), the part, Taxes
    const text = r.text();
    assert.ok(text.indexOf("Household") < text.indexOf("3 more numbers") && text.indexOf("3 more numbers") < text.indexOf("Taxes"), who);
    const add = r.root.all().find((e) => e.tagName === "BUTTON" && sq(textOf(e)) === "+ Add another person");
    assert.ok(add && /secondary/.test(add.className), "outlined (R20)");
  }
  // the income on file says Check; none says Add
  const noPay = familyPlan(T); noPay.income = [];
  const r = await renderPage(URL_OF("household/people"), noPay, T, { route: { rest: [], query: {} } });
  assert.equal(sq(textOf(filled(r.root)[0])), "Add what comes in ›");
});

test("People, empty: the shorter lede, the open form, one filled Add person; the birth date's help says what the ages are for", async () => {
  const r = await draw("household/people", "empty");
  const hero = r.root.querySelector("section");
  assert.equal(sq(textOf(hero.querySelector("h1"))), "Who is in this plan?");
  assert.equal(sq(textOf(hero.querySelector(".lede"))), "Add yourself first, then a partner and anyone who depends on you; birth dates set the ages the plan uses.");
  assert.ok(words(sq(textOf(hero)).replace("Who is in this plan?", "")) <= 40);
  assert.ok(r.root.querySelector("form"), "the form is open (R20)");
  assert.deepEqual(filled(r.root).map((b) => sq(textOf(b))), ["Add person"]);
  assert.match(r.text(), /sets the ages the plan uses for retirement, insurance and how long the money needs to last/);
  assert.ok(!/plan age/.test(r.text()));
});

// ---- Credit cards
test("Credit cards, renterDebt: the range's reason once in the foot, a filled Open my payoff plan, the score row names its page", async () => {
  const r = await draw("debt/credit-cards", "renterDebt");
  const lines = r.root.querySelectorAll("li").map((li) => textOf(li));
  assert.ok(lines.length && lines.every((l) => !/it gets smaller/.test(l)), "no card line repeats it");
  assert.match(r.text(), /If you pay only the minimum: about 16 to 19 years and \$8,900 to \$9,700 of interest\./);
  assert.equal((r.text().match(/gets smaller as you owe less/g) ?? []).length, 1, "said once");
  assert.match(r.text(), /\(at least \$25 to \$40\), and that gets smaller as you owe less, so the time is a range\./);
  assert.deepEqual(filled(r.root).map((b) => sq(textOf(b))), ["Open my payoff plan"]);
  const add = r.root.all().find((e) => e.tagName === "A" && sq(textOf(e)) === "+ Add another card");
  assert.ok(/secondary/.test(add.className), "+ Add another card stays outlined");
  const row = r.root.all().find((e) => e.dataset?.links !== undefined).querySelectorAll("a").find((a) => a.getAttribute("href") === "#/debt/credit-score");
  assert.equal(sq(textOf(row.querySelector(".d"))), "Your credit score");
  assert.ok(words(seen(r.root)) <= 280, `${words(seen(r.root))} words`);
  // the empty page keeps Add your first card
  const e = await draw("debt/credit-cards", "empty");
  assert.deepEqual(filled(e.root).map((b) => sq(textOf(b))), ["Add your first card"]);
});

// ---- Your credit score
test("Your credit score, empty: the question as headline, one box in sight, a blank day saves as today with 'unsure'", async () => {
  for (const who of ["empty", "renterDebt"]) {
    const r = await draw("debt/credit-score", who);
    assert.equal(sq(textOf(r.root.querySelector("h1"))), "What is your credit score?");
    const boxes = r.root.querySelector("form").all().filter((e) => ["INPUT", "SELECT", "TEXTAREA"].includes(e.tagName));
    assert.deepEqual(boxes.filter((b) => !shutAround(b)).map((b) => b.getAttribute("name")), ["score"], who);
    const fold = r.root.querySelector("form").all().find((e) => e.tagName === "DETAILS");
    assert.ok(fold && !fold.hasAttribute("open"), `${who}: More details (optional) shut`);
    const row = r.root.all().find((e) => e.dataset?.links !== undefined).querySelectorAll("a").find((a) => a.getAttribute("href") === "#/debt/ratios");
    assert.equal(sq(textOf(row.querySelector(".d"))), "What lenders see");
  }
  // the fold untouched: the day is today, the kind 'unsure'
  const r = await draw("debt/credit-score", "renterDebt");
  const form = r.root.querySelector("form");
  form.querySelector('[name="score"]').value = "655";
  form.dispatch("submit");
  assert.equal(r.saved.length, 1);
  assert.deepEqual(r.saved[0].credit.scores.map((s) => [s.score, s.date, s.model]), [[655, T, "unsure"]]);
  // the day emptied by hand: still today
  const b = await draw("debt/credit-score", "renterDebt");
  const f2 = b.root.querySelector("form");
  f2.querySelector('[name="score"]').value = "700"; f2.querySelector('[name="date"]').value = "";
  f2.dispatch("submit");
  assert.deepEqual(b.saved[0].credit.scores.map((s) => [s.score, s.date]), [[700, T]]);
});
