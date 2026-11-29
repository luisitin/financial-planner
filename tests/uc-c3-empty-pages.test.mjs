// tests/uc-c3-empty-pages.test.mjs -- usability review 2026-11-26, batch uc track c3: empty and half-empty pages say the one
// first thing to do instead of zeros, examples dressed as answers or a long form. One block per item, each pinning the words
// it puts on screen; the last block proves no figure the app works out moved.
import test from "node:test";
import assert from "node:assert/strict";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import * as P from "../qa/fixtures/setup-personas.mjs";

const T = "2026-11-26";
const fam = () => migrate(familyPlan(T));
const samMid = () => migrate(P.sam(T));
const filledOf = (L, root) => {
  const out = [];
  const walk = (n, shut) => {
    if (!n.tagName) return;
    if (L.unseen(n)) return;
    if (!shut && L.isFilled(n)) out.push(textOf(n).trim());
    const closed = n.tagName === "DETAILS" && !n.hasAttribute("open");
    for (const c of n.childNodes ?? []) walk(c, shut || (closed && c.tagName !== "SUMMARY"));
  };
  for (const c of root.childNodes ?? []) walk(c, false);
  return out;
};
let L = null, n = 0;
/** A page drawn as the first-view check draws it (its compute, run here; heavy pages too), for a plan. */
async function drawn(key, plan) {
  L = L ?? await import("../qa/first-view-lib.mjs");
  const app = await L.loadApp();
  const who = `c3_${++n}`;
  app.plans[who] = plan ? migrate(structuredClone(plan)) : migrate(emptyPlan());
  const d = await L.draw(key, who);
  assert.ok(!d.error, `${key}: ${d.error}`);
  return { root: d.root, text: textOf(d.root), filled: filledOf(L, d.root) };
}

// ---- 1. p7-empty-prereq-wall, p8-empty-four-chips: one block on every retirement page that cannot answer yet -----------------
import { needButtons, needsHead, needKey, NEEDS } from "../modules/retirement/needs.js";
const NEED_PAGES = ["retirement/cash-flow", "retirement/withdrawal-order", "retirement/roth-conversions", "retirement/withdrawal-strategy", "retirement/sequence-risk", "retirement/buckets", "retirement/early-access", "retirement/monte-carlo", "retirement/historical", "retirement/annuities", "scenarios/advisor-plan"];

test("needs.js: the heading counts what is left; the three lines in the order a newcomer types them", () => {
  assert.equal(needsHead(3), "First, 3 things");
  assert.equal(needsHead(2), "2 things to go");
  assert.equal(needsHead(1), "1 thing to go");
  assert.deepEqual(NEEDS.map((x) => x.line), ["Who lives here", "What you own", "What you spend"]);
  assert.equal(needKey("the plan is longer than the history on file"), null);
});

test("an empty plan: every retirement page shows one filled 'Add the people in your home', the three lines, and no 35-word list", async () => {
  for (const key of NEED_PAGES) {
    const r = await drawn(key, null);
    assert.deepEqual(r.filled, ["Add the people in your home ›"], `${key}: ${r.filled}`);
    for (const w of ["First, 3 things", "Who lives here", "What you own", "What you spend"]) assert.ok(r.text.includes(w), `${key}: "${w}" missing in ${r.text.slice(0, 300)}`);
    assert.doesNotMatch(r.text, /a birth date on the People page|It needs the same answers|Type what you'll spend|Expenses ›/, key);
  }
});

test("Sam half way through the questions: '1 thing to go', the one button is what is left, the done lines are ticked", async () => {
  for (const key of ["retirement/cash-flow", "retirement/buckets", "retirement/sequence-risk"]) {
    const r = await drawn(key, samMid());
    assert.deepEqual(r.filled, ["Add what you'll spend ›"], key);
    assert.match(r.text, /1 thing to go/, key);
    const done = r.root.all().filter((e) => e.tagName === "LI" && e.classList.contains("done")).map((e) => textOf(e));
    assert.deepEqual(done.map((t) => t.replace(/\W*done$/, "").replace(/^\W+/, "").trim()), ["Who lives here", "What you own"], key);
  }
});

test("needButtons: quiet makes the one button outlined; a list nothing is typed for gives no block", async () => {
  const ui = await import("../core/ui/dom.js");
  const q = needButtons(ui, ["your accounts on the Net worth page"], { quiet: true });
  assert.ok(q.querySelectorAll("a").some((a) => a.className === "btn secondary" && a.textContent === "Add what you own ›"));
  assert.ok(!q.querySelectorAll("a").some((a) => a.className === "btn"));
  assert.equal(needButtons(ui, ["the plan is longer than the history on file"]), null);
});

// ---- 2. p6-limits-blank: no verdict for a plan with nobody in it or no pay ---------------------------------------------------
test("Contribution limits: an empty plan asks for the people, one filled button, no Roth verdict; a plan with an adult and no pay asks for the pay", async () => {
  const e = await drawn("investments/limits", null);
  assert.match(e.text, /^Add who earns the money to see your room Limits are per person, and the Roth one depends on income\. Add the people in your home › 3 more limits/);
  assert.deepEqual(e.filled, ["Add the people in your home ›"]);
  assert.doesNotMatch(e.text, /Roth IRA directly|Under the income limit/);
  const noPay = migrate(emptyPlan()); noPay.household.people = [{ id: "a", name: "Riley", role: "self", birthDate: "1995-04-02" }];
  const n2 = await drawn("investments/limits", noPay);
  assert.deepEqual(n2.filled, ["Add your pay ›"]);
  assert.doesNotMatch(n2.text, /Roth IRA directly/);
});
test("Contribution limits with a plan: the hero is the answer; the 529, FSA and gift text and the Roth rules are one quiet row each", async () => {
  const r = await drawn("investments/limits", fam());
  assert.match(r.text, /^You have \$40,680 of room left this year /);
  const shut = r.root.all().filter((e) => e.tagName === "DETAILS").map((e) => [e.dataset.part, e.hasAttribute("open")]);
  assert.deepEqual(shut.filter(([id]) => id === "limits" || id === "roth-how"), [["roth-how", false], ["limits", false]]);
  const sam = await drawn("investments/limits", samMid());
  assert.match(sam.text, /^You can put up to \$7,500 in an IRA this year There is no 401\(k\), IRA or HSA on file yet\./);
});

// ---- 3. p9-overdue-on-nothing: ask before saying "behind" ----------------------------------------------------------------------
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { freelancerPlan } from "../qa/fixtures/round8-households.mjs";
import { ASK } from "../modules/taxes/estimated/view.js";
test("Estimated payments: nothing withheld or paid typed -> the question and two chips, no 'behind', no payment boxes open", async () => {
  const r = await drawn("taxes/estimated", migrate(retiredCouplePlan(T)));
  assert.equal(ASK, "Has any tax been taken out of your income this year?");
  assert.ok(r.text.startsWith(`${ASK} A pension, an IRA withdrawal or a paycheck often has some taken out. Until we know, we can't say whether you are behind. Yes, I'll type it No, none`), r.text.slice(0, 300));
  assert.doesNotMatch(r.text, /behind: pay it now|only \$0 withheld|The four payments/);
  const yes = r.root.all().find((e) => e.tagName === "A" && textOf(e) === "Yes, I'll type it");
  assert.equal(yes.getAttribute("href"), "#/taxes/federal?show=withheld");
  assert.deepEqual(r.filled, [], "two chips, no filled button over a question");
});
test("Estimated payments: after 'No, none' (withheld 0, typed) the page says behind, and 'nothing withheld yet', never '$0 withheld'", async () => {
  const p = migrate(retiredCouplePlan(T)); p.taxes.thisYear = { ...(p.taxes.thisYear ?? {}), withheld: 0, withheldTyped: true };
  const r = await drawn("taxes/estimated", p);
  assert.match(r.text, /^\$1,241 behind: pay it now 2026: about \$1,839 of federal tax and nothing withheld yet\./);
  const f = await drawn("taxes/estimated", migrate(freelancerPlan()));
  assert.doesNotMatch(f.text, /only \$0 withheld/);
});
test("Estimated payments: 'No, none' saves withheld 0 as typed, nothing else", async () => {
  const { renderPage } = await import("../qa/fixtures/fake-dom.mjs");
  const plan = migrate(retiredCouplePlan(T));
  const r = await renderPage(new URL("../modules/taxes/estimated/view.js", import.meta.url).href, plan, T);
  r.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "No, none").click();
  assert.equal(r.saved.length, 1);
  assert.deepEqual({ w: r.saved[0].taxes.thisYear.withheld, t: r.saved[0].taxes.thisYear.withheldTyped }, { w: 0, t: true });
  const before = migrate(retiredCouplePlan(T)); before.taxes.thisYear = { ...(before.taxes.thisYear ?? {}), withheld: 0, withheldTyped: true };
  assert.deepEqual(r.saved[0], before);
});
test("Withholding check: a year with nothing withheld says 'nothing withheld yet', never '$0 withheld'", async () => {
  for (const p of [migrate(retiredCouplePlan(T)), migrate(freelancerPlan())]) {
    const r = await drawn("taxes/withholding", p);
    assert.doesNotMatch(r.text, /\$0 withheld/);
  }
});

// ---- 4. p2-forecast-alarm-on-nothing: no "Short on" built on two tax lines -------------------------------------------------------
import { thinForecast, THIN_HEAD } from "../modules/cashflow/forecast/view.js";
test("Forecast: no payday on a known day or fewer than three dated items -> 'Not enough to go on yet' with two rows; the figures one tap away", async () => {
  const r = await drawn("cashflow/forecast", migrate(freelancerPlan()));
  assert.equal(THIN_HEAD, "Not enough to go on yet");
  assert.match(r.text, /^Not enough to go on yet The forecast needs your payday and your bills to see ahead\. When are you paid\? (Nothing comes in on a known day yet )?› Add your bills ›/);
  assert.doesNotMatch(r.text, /Short on/);
  const hrefs = r.root.all().filter((e) => e.tagName === "A" && e.classList.contains("row-link")).map((e) => e.getAttribute("href"));
  assert.deepEqual(hrefs.slice(0, 2), ["#/cashflow/income", "#/cashflow/expenses"]);
  const fig = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "figures");
  assert.ok(fig && !fig.hasAttribute("open"));
});
test("Forecast: a full plan keeps its answer; thinForecast reads compute's own output", async () => {
  const r = await drawn("cashflow/forecast", fam());
  assert.match(r.text, /^Cash-flow forecast The lowest point in the next 90 days is /);
  assert.equal(thinForecast({ hasData: false }), null);
  const day = (amount) => ({ events: [{ amount }] });
  assert.deepEqual(thinForecast({ hasData: true, sources: { found: 0, planned: 5 }, days: [day(-100)] }), { noPay: true, items: 5 });
  assert.deepEqual(thinForecast({ hasData: true, sources: { found: 1, planned: 1 }, days: [day(900)] }), { noPay: false, items: 2 });
  assert.equal(thinForecast({ hasData: true, sources: { found: 2, planned: 1, fromDebts: 0 }, days: [day(900), day(-50)] }), null);
});

// ---- 5. p1-02: no grade for a plan with no spending, or two parts that cannot be measured ----------------------------------------
import { compute as healthOf } from "../modules/overview/health-score/compute.js";
import { notYetWords } from "../modules/overview/health-score/view.js";
test("Plan health: Sam half way through (no spending) has no score; the line and the one button lead to Expenses", () => {
  const d = healthOf(samMid(), { today: T });
  assert.equal(d.scored, true, "scored stays what it was: the parts are worked out");
  assert.deepEqual(d.notYet, { spending: true, parts: ["cushion", "saving", "retirement"] });
  assert.deepEqual(notYetWords(d), { line: "Your score appears once the plan knows what you spend. One figure does it.", href: "#/cashflow/expenses", go: "Add what goes out ›" });
});
test("Plan health: a full plan and one missing figure keep their score (one cause is counted once)", () => {
  for (const p of [fam(), migrate(retiredCouplePlan(T)), migrate(P.finishSetup("sam", P.sam(T), T)), migrate(P.finishSetup("patLee", P.patLee(T), T))]) assert.equal(healthOf(p, { today: T }).notYet, undefined);
});
test("Plan health: two parts that cannot be measured, with spending in the plan -> they are named, with the first one's step", () => {
  const d = { notYet: { spending: false, parts: ["cushion", "debt"] }, parts: [
    { id: "cushion", title: "Emergency fund", fix: "Mark the bills you cannot skip.", go: ["cashflow", "expenses"] },
    { id: "debt", title: "Debt", fix: "Add what comes in.", go: ["cashflow", "income"] }] };
  const w = notYetWords(d);
  assert.equal(w.line, 'Your score appears once "Emergency fund" and "Debt" can be worked out. Mark the bills you cannot skip.');
  assert.equal(w.href, "#/cashflow/expenses");
});
test("Plan health page: Sam half way through reads 'No score yet', no ring, no 'Needs work'", async () => {
  const r = await drawn("overview/health-score", samMid());
  assert.match(r.text, /No score yet Your score appears once the plan knows what you spend\. One figure does it\. Add what goes out ›/);
  assert.doesNotMatch(r.text, /out of 100|Needs work/);
  assert.deepEqual(r.filled, ["Add what goes out ›"]);
});

// ---- 6. p12-02: the yearly review waits for the basics, and never prints a score Plan health withholds -------------------------
import { GATE } from "../modules/reports/annual-review/view.js";
import { compute as annualOf } from "../modules/reports/annual-review/compute.js";
test("Year in review: an empty plan gets the reports' gate, one button, no print, no score", async () => {
  const r = await drawn("reports/annual-review", null);
  assert.equal(GATE, "Your yearly review needs the basics first: your accounts on the Net worth page.");
  assert.match(r.text, /^Your year in review Your yearly review needs the basics first: your accounts on the Net worth page\. Add what you own ›/);
  assert.doesNotMatch(r.text, /out of 100|Print/);
  assert.deepEqual(r.filled, ["Add what you own ›"]);
});
test("Year in review: Sam half way through reads 'not yet' for the health score; the Garcia family keeps its number", async () => {
  assert.equal(annualOf(samMid(), { today: T, year: 2026 }).health.notYet, "spending");
  const r = await drawn("reports/annual-review", samMid());
  assert.match(r.text, /The plan's health score: not yet \(it needs what you spend\)\./);
  assert.doesNotMatch(r.text, /out of 100/);
  const f = annualOf(fam(), { today: T, year: 2026 });
  assert.equal(f.health.notYet, undefined);
  assert.match((await drawn("reports/annual-review", fam())).text, /The plan's health today: \d+ out of 100/);
});

// ---- 7. p9-cg-zeros: no $0 tiles or what-if before a sale -----------------------------------------------------------------------
test("Capital gains, no sale yet: the question, the 0% room in one sentence, the sale form open; no tiles, no what-if", async () => {
  const r = await drawn("taxes/capital-gains", migrate(retiredCouplePlan(T)));
  assert.match(r.text, /^Selling something this year\? You could sell up to \$[\d,]+ of gain at 0% tax this year\. A sale in 2026 What you sold/);
  assert.doesNotMatch(r.text, /Room at 0%|If you sold one more thing|Long-term after netting/);
  assert.deepEqual(r.filled, ["Add sale"]);
  const f = await drawn("taxes/capital-gains", fam());
  assert.match(f.text, /^Selling something this year\? Your income already uses up the 0% rate, so a gain this year pays 15% or more\./);
});
test("Capital gains with a sale: the answer, the four figures and the what-if as before", async () => {
  const p = fam(); p.taxes.gains = [{ id: "g1", name: "Fund shares", proceeds: 12000, basis: 8000, held: "long" }];
  const r = await drawn("taxes/capital-gains", p);
  assert.match(r.text, /^Your sales add about \$[\d,]+ of tax in 2026/);
  assert.match(r.text, /Room at 0%/); assert.match(r.text, /If you sold one more thing/);
});

// ---- 8. p6-empty-hops: the first step is chosen by what is missing ----------------------------------------------------------------
import { firstAct, FIRST_LINE } from "../modules/investments/holdings/first.js";
test("Investments: no investment account -> 'Add an investment account' to Net worth's add form; an account but no fund -> 'Type your first fund'", async () => {
  assert.equal(FIRST_LINE, "Start with the account you invest in; then the funds inside it.");
  assert.deepEqual(firstAct(migrate(emptyPlan())), { href: "#/balance/net-worth?add=investment", label: "Add an investment account ›" });
  assert.deepEqual(firstAct(samMid()), { href: "#/balance/net-worth?add=investment", label: "Add an investment account ›" }, "a checking account is not one you invest in");
  const f = fam(); f.holdings = [];
  assert.deepEqual(firstAct(f), { href: "#/investments/holdings", label: "Type your first fund ›" });
  for (const key of ["investments/allocation", "investments/dividends", "investments/tax-lots", "investments/holdings"]) {
    const r = await drawn(key, null);
    assert.ok(r.text.includes(FIRST_LINE), key);
    assert.deepEqual(r.filled, ["Add an investment account ›"], key);
    assert.doesNotMatch(r.text, /It needs your holdings first|First add the account itself/, key);
  }
});

// ---- 9. p8-pension-form-first: people first; four boxes, the rest behind "More details (optional)" ---------------------------
test("Pensions: nobody in the plan -> 'Pensions', one line, one filled 'Add who is in your home first', no form", async () => {
  const r = await drawn("retirement/pensions", null);
  assert.match(r.text, /\} Pensions A pension is paid to a person in your home, so start there\. Add who is in your home first ›/);
  assert.deepEqual(r.filled, ["Add who is in your home first ›"]);
  assert.equal(r.root.all().filter((e) => e.tagName === "INPUT" || e.tagName === "SELECT").length, 0);
});
test("Pensions with people: four boxes on the first view, five behind 'More details (optional)'; a person past 65 starts at their age", async () => {
  const r = await drawn("retirement/pensions", migrate(retiredCouplePlan(T)));
  const more = r.root.all().find((e) => e.tagName === "DETAILS" && e.classList.contains("form-more"));
  assert.ok(more && !more.hasAttribute("open"));
  assert.match(textOf(more), /More details \(optional\)/);
  const outside = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p === more) return false; return true; };
  const boxes = r.root.all().filter((e) => (e.tagName === "INPUT" || e.tagName === "SELECT") && outside(e) && e.getAttribute("type") !== "hidden");
  assert.equal(boxes.length, 4, boxes.map((b) => b.getAttribute("name")).join(","));
  const age = r.root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "startAge");
  assert.ok(Number(age.value ?? age.getAttribute("value")) >= 65);
});

// ---- 10. p7-annuities-form-first: one plain line, two boxes, the rest folded ----------------------------------------------------
test("Annuities, no quote yet: one plain line, 'You pay' and 'It pays a month' only, the rest behind 'More details (optional)'", async () => {
  const r = await drawn("retirement/annuities", migrate(P.finishSetup("patLee", P.patLee(T), T)));
  assert.match(r.text, /\} An income for life Got a quote from an insurer\? Type two numbers and see\. Add a quote You pay/);
  const more = r.root.all().find((e) => e.tagName === "DETAILS" && e.classList.contains("form-more"));
  assert.ok(more && !more.hasAttribute("open"));
  const outside = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p === more) return false; return true; };
  const boxes = r.root.all().filter((e) => (e.tagName === "INPUT" || e.tagName === "SELECT") && outside(e) && e.getAttribute("type") !== "hidden");
  assert.deepEqual(boxes.map((b) => b.getAttribute("name")), ["premium", "monthly"]);
  assert.deepEqual(r.filled, ["See what it does"]);
});

// ---- 11. p10-01: three boxes, then "Add this policy"; the rest folded; the name is optional -------------------------------------
test("Policies, none yet: 'What protects you?', one sentence, three boxes, the filled 'Add this policy'; ten boxes folded", async () => {
  const r = await drawn("insurance/policies", samMid());
  assert.match(r.text, /^What protects you\? Add each policy, and the plan can tell whether a death, an illness or a lawsuit would sink it\. Add a policy What kind of insurance\?/);
  const more = r.root.all().find((e) => e.tagName === "DETAILS" && e.classList.contains("form-more"));
  assert.ok(more && !more.hasAttribute("open"));
  const outside = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p === more) return false; return true; };
  const boxes = r.root.all().filter((e) => ["INPUT", "SELECT", "TEXTAREA"].includes(e.tagName) && outside(e) && e.getAttribute("type") !== "hidden");
  assert.deepEqual(boxes.map((b) => b.getAttribute("name")), ["kind", "personId", "benefit"]);
  assert.deepEqual(r.filled, ["Add this policy"]);
});

// ---- 12. p12-01: no literal dots inside a sentence while Goal seek works -----------------------------------------------------------
test("Goal seek: while the bad-run figure is worked out, one calm line and 'being worked out', never 'about ... a month'", async () => {
  const { readFileSync } = await import("node:fs");
  const { WAITING } = await import("../modules/scenarios/goal-seek/view.js");
  assert.equal(WAITING, "Working out how far each change can go... a few seconds.");
  const src = readFileSync(new URL("../modules/scenarios/goal-seek/view.js", import.meta.url), "utf8");
  assert.doesNotMatch(src, /words\("\.\.\."\)|\}, "Checking your plan against bad years/);
  assert.match(src, /"Even in a bad run of years:"\), " being worked out"/);
});

// ---- 13. p5-empty-confident-answers (goals/house): the invented home is called an example, one box makes it yours --------------
test("Home: an empty plan reads 'Example, not yours: a $370,000 home' under one box 'Price of the home you have in mind'; no '$0 set aside'", async () => {
  const r = await drawn("goals/house", null);
  assert.match(r.text, /Price of the home you have in mind \$ Type it and leave the box; the figures below follow\. Example, not yours: a \$[\d,]+ home/);
  assert.match(r.text, /When you get there Type what you can save a month to see when you get there\./);
  assert.doesNotMatch(r.text, /\$0 set aside/);
  const fig = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "figures");
  assert.ok(fig && !fig.hasAttribute("open"), "the other boxes wait one tap away");
});
test("Home: leaving the price box saves the price as the figures' Work it out would", async () => {
  const { renderPage } = await import("../qa/fixtures/fake-dom.mjs");
  const r = await renderPage(new URL("../modules/goals/house/view.js", import.meta.url).href, emptyPlan(), T);
  const box = r.root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "price-first");
  box.value = "410,000"; box.dispatch("change");
  assert.equal(r.saved.length, 1);
  assert.equal(r.saved[0].whatIfs.house.price, 410000);
});
