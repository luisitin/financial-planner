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
async function drawn(key, plan, opts = {}) {
  L = L ?? await import("../qa/first-view-lib.mjs");
  const app = await L.loadApp();
  const who = `c3_${++n}`;
  app.plans[who] = plan ? migrate(structuredClone(plan)) : migrate(emptyPlan());
  const d = await L.draw(key, who, opts);
  assert.ok(!d.error, `${key}: ${d.error}`);
  return { root: d.root, text: textOf(d.root), filled: filledOf(L, d.root) };
}

// ---- 1. p7-empty-prereq-wall, p8-empty-four-chips: one block on every retirement page that cannot answer yet -----------------
import { needButtons, needsHead, needKey, NEEDS } from "../modules/retirement/needs.js";
const NEED_PAGES = ["retirement/cash-flow", "retirement/withdrawal-order", "retirement/roth-conversions", "retirement/withdrawal-strategy", "retirement/sequence-risk", "retirement/buckets", "retirement/early-access", "retirement/monte-carlo", "retirement/historical", "retirement/annuities", "scenarios/advisor-plan", "scenarios/stress-tests", "scenarios/goal-seek"];

test("needs.js: the heading counts what is left; the three lines in the order a newcomer types them", () => {
  assert.equal(needsHead(3), "This page needs 3 things first");
  assert.equal(needsHead(2), "1 of 3 done");
  assert.equal(needsHead(1), "2 of 3 done");
  assert.deepEqual(NEEDS.map((x) => x.line), ["Who lives here", "What you own", "What you spend"]);
  assert.equal(needKey("the plan is longer than the history on file"), null);
});

test("an empty plan: every retirement page shows one filled 'Add the people in your home', the three lines, and no 35-word list", async () => {
  for (const key of NEED_PAGES) {
    const r = await drawn(key, null);
    assert.deepEqual(r.filled, ["Add the people in your home ›"], `${key}: ${r.filled}`);
    for (const w of ["This page needs 3 things first", "Who lives here", "What you own", "What you spend"]) assert.ok(r.text.includes(w), `${key}: "${w}" missing in ${r.text.slice(0, 300)}`);
    assert.doesNotMatch(r.text, /a birth date on the People page|It needs the same answers|Type what you'll spend|Expenses ›/, key);
  }
});

test("Sam half way through the questions: '2 of 3 done' and the one button, no checklist for one ask (c3 fix P15)", async () => {
  for (const key of ["retirement/cash-flow", "retirement/buckets", "retirement/sequence-risk"]) {
    const r = await drawn(key, samMid());
    assert.deepEqual(r.filled, ["Add what you'll spend ›"], key);
    assert.match(r.text, /2 of 3 done Add what you'll spend ›/, key);
    assert.ok(!r.root.all().some((e) => e.tagName === "OL" && e.getAttribute("aria-label") === "What this page needs"), `${key}: no checklist for one thing left`);
  }
});
test("needButtons: every line still to do is a link, the highlighted first one too; done lines are ticked (c3 fix P15)", async () => {
  const ui = await import("../core/ui/dom.js");
  const b = needButtons(ui, ["your accounts on the Net worth page", "what you plan to spend in retirement"]);
  const lis = b.querySelectorAll("li");
  assert.equal(lis[0].className, "done");
  assert.equal(lis[1].className, "next");
  assert.equal(lis[1].querySelector("a")?.getAttribute("href"), "#/balance/net-worth", "the highlighted row is a link, not dead");
  assert.ok(lis[2].querySelector("a"));
  assert.equal(b.querySelector("p").textContent, "1 of 3 done");
});

test("Financial independence with no spending: one sentence and one filled 'Add what you spend', no list (c3 fix P6)", async () => {
  const r = await drawn("retirement/fire", null);
  assert.match(r.text, /Financial independence The savings that could pay your living costs without a paycheck\. It needs what you spend first\. Add what you spend ›/);
  assert.deepEqual(r.filled, ["Add what you spend ›"]);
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
  assert.match(e.text, /^Add who earns the money to see your room Limits are per person, and the Roth one depends on income\. Add the people in your home › This year's limits/);
  assert.deepEqual(e.filled, ["Add the people in your home ›"]);
  assert.doesNotMatch(e.text, /Roth IRA directly|Under the income limit/);
  const noPay = migrate(emptyPlan()); noPay.household.people = [{ id: "a", name: "Riley", role: "self", birthDate: "1995-04-02" }];
  const n2 = await drawn("investments/limits", noPay);
  assert.deepEqual(n2.filled, ["Add your pay ›"]);
  assert.match(n2.text, /^Add your pay to see your room /);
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
  // j14 (2026-12-06): the line under the headline says what to pay and by when; the year's figures moved to "How this is worked out"
  assert.match(r.text, /^\$1,241 behind: pay it now You said no tax was taken out\. Change Pay \$1,241 now for the quarters already past, then \$414 by 1\/15\/2027\. The other \$184 is due when you file: \$1,839 in all\./); // ut-t8: the April figure the Federal estimate says
  assert.ok(r.text.includes("2026: about $1,839 of federal tax and nothing withheld yet."));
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
test("Forecast (freelancer: pay, no bills but the app's tax lines) -> 'Not enough to go on yet', one row for what is missing; the figures one tap away without their headline", async () => {
  const r = await drawn("cashflow/forecast", migrate(freelancerPlan()));
  assert.equal(THIN_HEAD, "Not enough to go on yet");
  assert.match(r.text, /^Not enough to go on yet (Your pay is in\. Add your bills to see the lows\. Add your bills|The forecast needs your payday and your bills to see ahead\. When are you paid\? › Add your bills) ›/);
  assert.doesNotMatch(r.text, /Short on/);
  const hrefs = r.root.all().filter((e) => e.tagName === "A" && e.classList.contains("step-link")).map((e) => e.getAttribute("href"));
  assert.ok(hrefs.includes("#/cashflow/expenses"));
  const fig = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "figures");
  assert.ok(fig && !fig.hasAttribute("open"));
});
test("Forecast: pay on file and no bills -> only 'Add your bills' (c3 fix P5); pay and one bill -> the calm forecast", async () => {
  const sam = await drawn("cashflow/forecast", samMid());
  assert.match(sam.text, /^Not enough to go on yet Your pay is in\. Add your bills to see the lows\. Add your bills ›/);
  assert.doesNotMatch(sam.text, /When are you paid/);
  const p = samMid(); p.expenses = [{ id: "rent", name: "Rent", amount: 900, period: "monthly", category: "housing", essential: true }];
  const one = await drawn("cashflow/forecast", p);
  // (usability batch uy, track y3: a lowest day that is today gives way to the biggest day out, on purpose)
  assert.match(one.text, /^No shortfall in the next 90 days\. (Your lowest day is |Your cash barely dips\. The biggest day out is )/);
});
test("Forecast: a full plan keeps its answer; thinForecast reads compute's own output", async () => {
  const r = await drawn("cashflow/forecast", fam());
  // (usability batch uy, track y3: a lowest day that is today gives way to the biggest day out, on purpose)
  assert.match(r.text, /^No shortfall in the next 90 days\. (Your lowest day is |Your cash barely dips\. The biggest day out is )/);
  assert.equal(thinForecast({ hasData: false }), null);
  const day = (amount) => ({ events: [{ amount }] });
  assert.deepEqual(thinForecast({ hasData: true, days: [day(-100)] }), { noPay: true, noBills: false });
  assert.deepEqual(thinForecast({ hasData: true, days: [day(900)] }), { noPay: false, noBills: true });
  assert.deepEqual(thinForecast({ hasData: true, days: [day(900), { events: [{ amount: -300, tax: true }] }] }), { noPay: false, noBills: true }, "the app's own tax lines are not bills");
  assert.equal(thinForecast({ hasData: true, days: [day(900), day(-50)] }), null);
});
test("Forecast: inside 'The figures' no second headline (c3 fix P16) and no bare px size in the view (G4)", async () => {
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("../modules/cashflow/forecast/view.js", import.meta.url), "utf8");
  assert.doesNotMatch(src, /fontSize: "\d+px"/);
  assert.match(src, /drawFull\(holder, false\)/);
});

// ---- 5. p1-02: no grade for a plan with no spending, or two parts that cannot be measured ----------------------------------------
import { compute as healthOf } from "../modules/overview/health-score/compute.js";
import { notYetWords } from "../modules/overview/health-score/view.js";
test("Plan health: Sam half way through (no spending) has no score; the line and the one button lead to Expenses", () => {
  const d = healthOf(samMid(), { today: T });
  assert.equal(d.scored, true, "scored stays what it was: the parts are worked out");
  assert.deepEqual(d.notYet, { spending: true, parts: ["cushion", "saving", "retirement", "protection"] });
  assert.deepEqual(notYetWords(d), { line: "Your score appears once the plan knows what you spend. One figure does it.", href: "#/cashflow/expenses", go: "Add what goes out ›" });
});
test("Plan health: a full plan and one part not measured keep their score", () => {
  for (const p of [fam(), migrate(retiredCouplePlan(T)), migrate(P.finishSetup("patLee", P.patLee(T), T))]) assert.equal(healthOf(p, { today: T }).notYet, undefined);
  // (c3 fix P2, on purpose: Sam at the end of the questions has Retirement and Protection both "Not scored yet", so no score)
  assert.deepEqual(healthOf(migrate(P.finishSetup("sam", P.sam(T), T)), { today: T }).notYet, { spending: false, parts: ["retirement", "protection"] });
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
  assert.equal(GATE, "This review needs the basics first: your accounts on the Net worth page.");
  assert.match(r.text, /^Annual review pack This review needs the basics first: your accounts on the Net worth page\. Add what you own ›/);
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
  // uu-u5 (p9-cg-question): the 0% rate in plain words
  assert.match(r.text, /^Selling something this year\? You could sell up to \$[\d,]+ of gain on things held over a year and pay no tax on it\. A sale in 2026 What you sold/);
  assert.doesNotMatch(r.text, /Room at 0%|If you sold one more thing|Long-term after netting/);
  assert.deepEqual(r.filled, ["Add sale"]);
  const f = await drawn("taxes/capital-gains", fam());
  assert.match(f.text, /^Selling something this year\? Your income already fills the tax-free room, so a gain this year pays 15% or more\./);   // uu-u5: plain words
});
test("Capital gains with a sale: the answer, the four figures and the what-if as before", async () => {
  const p = fam(); p.taxes.gains = [{ id: "g1", name: "Fund shares", proceeds: 12000, basis: 8000, held: "long" }];
  const r = await drawn("taxes/capital-gains", p);
  assert.match(r.text, /^Your sales add about \$[\d,]+ of tax in 2026/);
  assert.match(r.text, /Room at 0%/); assert.match(r.text, /If you sold one more thing/);
});

// ---- 8. p6-empty-hops: the first step is chosen by what is missing ----------------------------------------------------------------
import { firstAct, firstLine, FIRST_LINE, NEXT_LINE } from "../modules/investments/holdings/first.js";
test("Investments: no investment account -> 'Add an investment account' to Net worth's add form; an account but no fund -> 'Type your first fund'", async () => {
  assert.equal(FIRST_LINE, "Start with the account you invest in; then the funds inside it.");
  assert.deepEqual(firstAct(migrate(emptyPlan())), { href: "#/balance/net-worth?add=investment", label: "Add an investment account ›" });
  assert.deepEqual(firstAct(samMid()), { href: "#/balance/net-worth?add=investment", label: "Add an investment account ›" }, "a checking account is not one you invest in");
  const f = fam(); f.holdings = [];
  assert.deepEqual(firstAct(f), { href: "#/investments/holdings", label: "Type your first fund ›" });
  assert.equal(firstLine(f), NEXT_LINE, "an account in: the sentence says the funds come next (c3 fix P14)");
  assert.equal(NEXT_LINE, "Your accounts are in. Now the funds inside them.");
  // (c3 fix P14: the siblings ask the same way)
  for (const key of ["investments/allocation", "investments/dividends", "investments/tax-lots", "investments/holdings", "investments/fees", "investments/asset-location", "investments/rebalance"]) {
    const r = await drawn(key, null);
    assert.ok(r.text.includes(FIRST_LINE), key);
    assert.deepEqual(r.filled, ["Add an investment account ›"], key);
    assert.doesNotMatch(r.text, /It needs your holdings first|First add the account itself/, key);
  }
});

// ---- 9. p8-pension-form-first: people first; four boxes, the rest behind "More details (optional)" ---------------------------
test("Pensions: nobody in the plan -> 'Pensions', one line, one filled 'Add the people in your home' (the label every page uses), no form", async () => {
  const r = await drawn("retirement/pensions", null);
  assert.match(r.text, /\} Pensions A pension is paid to a person in your home, so start there\. Add the people in your home ›/);
  assert.deepEqual(r.filled, ["Add the people in your home ›"]);
  assert.equal(r.root.all().filter((e) => e.tagName === "INPUT" || e.tagName === "SELECT").length, 0);
});
test("Pensions with people: one line, four boxes on the first view, five behind a fold named for them; a person past 65 starts at their age", async () => {
  const r = await drawn("retirement/pensions", migrate(retiredCouplePlan(T)));
  // (c3 fix P9: one line in the hero, the fold named for what it holds; batch uv, p8-pensions-income-note: this household has one
  // pension on Income to fill in here, so the one line says that; the general line stays for a household with none)
  assert.match(r.text, /\} Pensions Sam's pension \(\$1,500 a month\) is already counted from Income\. To see its choices, tap Fill in Sam's pension\. Fill in Sam's pension Add a pension /);
  const none = migrate(retiredCouplePlan(T)); none.income = (none.income ?? []).filter((x) => x.type !== "pension");
  assert.match((await drawn("retirement/pensions", none)).text, /Pensions Type the monthly amount from the pension's yearly statement; the plan counts it from the age it starts\. /);
  const more = r.root.all().find((e) => e.tagName === "DETAILS" && e.classList.contains("form-more"));
  assert.ok(more && !more.hasAttribute("open"));
  assert.match(textOf(more), /Lump sum, survivor and raises \(optional\)/);
  const outside = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p === more) return false; return true; };
  const boxes = r.root.all().filter((e) => (e.tagName === "INPUT" || e.tagName === "SELECT") && outside(e) && e.getAttribute("type") !== "hidden");
  assert.equal(boxes.length, 4, boxes.map((b) => b.getAttribute("name")).join(","));
  const age = r.root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "startAge");
  assert.ok(Number(age.value ?? age.getAttribute("value")) >= 65);
});

// ---- 10. p7-annuities-form-first: one plain line, two boxes, the rest folded ----------------------------------------------------
test("Annuities, no quote yet: one plain line, 'You pay' and 'It pays a month' only, the rest behind 'More details (optional)'", async () => {
  const plan = migrate(P.finishSetup("patLee", P.patLee(T), T));
  const r = await drawn("retirement/annuities", plan);
  // (uz/z7, p7-ann-hero: the hero answers with the plan's own share of its first retired year, built from compute's fields)
  const { compute: annuities } = await import("../modules/retirement/annuities/compute.js");
  const { pct } = await import("../core/format.js");
  const a = annuities(plan, { today: T, paths: 0 }), esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  assert.ok(a.floorNow >= 1.005 && a.floorYear > 2026);   // over 100%: said in words before the percent
  assert.match(r.text, new RegExp(esc(`} All your spending in ${a.floorYear} is paid by ${a.floorFrom.join(", ")} That comes to more than you spend (${pct(a.floorNow, 0)} of it), in your first year retired. Got a quote anyway? Type its two numbers below. Add a quote You pay`)));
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

// ---- c3 fixes P3, P10, P11, P4: Policies picks the kind with chips, asks what it pays in the kind's words, needs it only for
// life, disability and care, shows no $0 premium; "Show every box in forms" opens Policies' and Annuities' folds -------------
test("Policies: the kind as chips (Other opens the list); a car policy saves with a premium alone; a life policy still needs what it pays", async () => {
  const { renderPage } = await import("../qa/fixtures/fake-dom.mjs");
  const url = new URL("../modules/insurance/policies/view.js", import.meta.url).href;
  const plan = fam(); plan.insurance = { policies: [] };
  const r = await renderPage(url, plan, T);
  const chips = r.root.all().filter((e) => e.tagName === "BUTTON" && e.classList.contains("chip")).map((e) => textOf(e));
  assert.deepEqual(chips, ["Life", "Disability", "Health", "Home or renters", "Car", "Other"]);
  const kind = r.root.all().find((e) => e.tagName === "SELECT" && e.getAttribute("name") === "kind");
  assert.equal(kind.closest("label").style.display, "none", "the full list waits behind Other");
  const label = () => textOf(r.root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "benefit").closest("label").querySelector(".field-label"));
  assert.equal(label(), "What does it pay if you die?");
  r.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Health").click();
  assert.equal(label(), "Most you would pay in a year (out-of-pocket maximum) (optional)");
  r.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Car").click();
  assert.equal(kind.value, "auto");
  r.root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "premium").value = "120";
  kind.closest("form").reset = () => {};   // (the stand-in document has no form reset)
  kind.closest("form").dispatch("submit");
  assert.equal(r.saved.length, 1, "a car policy with a premium and no pay-out figure is added");
  assert.deepEqual([r.saved[0].insurance.policies[0].kind, r.saved[0].insurance.policies[0].premium, r.saved[0].insurance.policies[0].benefit], ["auto", 120, 0]);
  const t = await renderPage(url, plan, T);
  t.root.all().find((e) => e.tagName === "SELECT" && e.getAttribute("name") === "kind").closest("form").dispatch("submit");
  assert.equal(t.saved.length, 0, "term life with no pay-out is not added");
  r.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Other").click();
  assert.equal(kind.closest("label").style.display, "");
});
test("Policies after a quick add: no '$0 Premiums a year' tile; the row says 'Add what it costs'", async () => {
  const plan = fam(); plan.insurance = { policies: [{ id: "q1", name: "Term life for Ana", kind: "term", personId: plan.household.people[0].id, benefit: 500000, premium: 0, period: "monthly" }] };
  const r = await drawn("insurance/policies", plan);
  assert.doesNotMatch(r.text, /Premiums a year/);
  assert.match(r.text, /Add what it costs/);
});
test("'Show every box in forms' opens the folds of Policies and Annuities for a new item (c3 fix P4)", async () => {
  // (the first-view check's own switch: draw(..., { boxes }) turns "Show every box in forms" on for that drawing)
  const fold = async (key, plan, on) => (await drawn(key, plan, { boxes: on })).root.all().find((e) => e.tagName === "DETAILS" && e.classList.contains("form-more"));
  const pol = fam(); pol.insurance = { policies: [] };
  assert.ok((await fold("insurance/policies", pol, true)).hasAttribute("open"));
  assert.ok(!(await fold("insurance/policies", pol, false)).hasAttribute("open"));
  const ann = migrate(P.finishSetup("patLee", P.patLee(T), T));
  assert.ok((await fold("retirement/annuities", ann, true)).hasAttribute("open"));
  assert.ok(!(await fold("retirement/annuities", ann, false)).hasAttribute("open"), "shut by default although its boxes hold the page's own defaults");
});

// ---- 12. p12-01: no literal dots inside a sentence while Goal seek works -----------------------------------------------------------
test("Goal seek: while the bad-run figure is worked out, one calm line and 'being worked out', never 'about ... a month'", async () => {
  const { readFileSync } = await import("node:fs");
  const { WAITING } = await import("../modules/scenarios/goal-seek/view.js");
  assert.equal(WAITING, "Working out how far each change can go");
  assert.doesNotMatch(WAITING, /\.\.\.|…/, "no dots in the headline (c3 fix P13)");
  const src = readFileSync(new URL("../modules/scenarios/goal-seek/view.js", import.meta.url), "utf8");
  assert.doesNotMatch(src, /words\("\.\.\."\)|\}, "Checking your plan against bad years/);
  assert.match(src, /"Even in a bad run of years:"\), " being worked out"/);
});

// ---- 13. p5-empty-confident-answers (goals/house): the invented home is called an example, one box makes it yours --------------
test("Home: an empty plan reads 'Example, not yours: a $370,000 home' under the price box, the monthly saving one tap away; no '$0 set aside'", async () => {
  const r = await drawn("goals/house", null);
  // (c3 fix P12: the monthly box beside the price, one button, the tile says it is an example, no stale "figures below" line)
  assert.match(r.text, /Price of the home you have in mind \$ What you can save a month \(optional\) › Saved toward it a month \$ Work it out Example, not yours: a \$[\d,]+ home/);
  assert.match(r.text, /When you get there Add what you can save a month/);   // uy-y2 (p5-fold-label-late): the hint is an outlined button
  assert.doesNotMatch(r.text, /\$0 set aside|Put the home you have in mind in the figures below|leave the box/);
  assert.deepEqual(r.filled, ["Work it out"]);
  const fig = r.root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === "figures");
  assert.ok(fig && !fig.hasAttribute("open"), "the other boxes wait one tap away");
  const f = await drawn("goals/house", fam());
  if (/What your income supports/.test(f.text)) assert.match(f.text, /Its payment a month/);   // uq-q1 (j2-F28): one home in the tiles, the most the income supports
});
test("Home: 'Work it out' under the two boxes saves the price and the monthly saving", async () => {
  const { renderPage } = await import("../qa/fixtures/fake-dom.mjs");
  const r = await renderPage(new URL("../modules/goals/house/view.js", import.meta.url).href, emptyPlan(), T);
  const box = (n) => r.root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === n);
  box("firstPrice").value = "410,000"; box("firstMonthly").value = "900";
  const form = box("firstPrice").closest("form");
  form.dispatch("submit");
  assert.equal(r.saved.length, 1);
  assert.equal(r.saved[0].whatIfs.house.price, 410000);
  assert.equal(r.saved[0].whatIfs.house.monthly, 900);
});

// ---- no figure moved ------------------------------------------------------------------------------------------------------------
// The track changed three compute.js files, each only to add a field (Plan health score's notYet, Year in review's and Plan summary's health.notYet).
// With those fields left out, both computes give byte-identical output to 0ab3d75 over every fixture plan, archetype and persona.
// Every other page the track touched changed its view.js only.
test("invariance: Plan health score, Year in review and Plan summary, without the new fields, are those of 0ab3d75 over 36 plans", async () => {
  const fs = await import("node:fs");
  const { digests } = await import("./uc-c3-invariance.mjs");
  const was = JSON.parse(fs.readFileSync(new URL("./uc-c3-invariance.json", import.meta.url), "utf8")).plans;
  const now = await digests(new URL("..", import.meta.url).pathname);
  assert.ok(Object.keys(was).length >= 36);
  assert.deepEqual(Object.keys(now), Object.keys(was));
  for (const k of Object.keys(was)) assert.deepEqual(now[k], was[k], k);
});

// ---- c3 fix P1/G1: no page prints the score Plan health withholds ---------------------------------------------------------------
import { compute as summaryOf } from "../modules/reports/plan-summary/compute.js";
import { factSheet as criticSheet } from "../modules/ai/critic/compute.js";
test("Plan summary and the AI helper's fact sheet: no score while Plan health shows 'No score yet'; a scored plan keeps it", async () => {
  const s = summaryOf(samMid(), { today: T });
  assert.equal(s.health.notYet, "spending");
  const r = await drawn("reports/plan-summary", samMid());
  assert.match(r.text, /Plan health: no score yet \(it needs what you spend\)\./);
  assert.match(r.text, /Plan health: no score yet The score appears once the plan knows what you spend\./);
  assert.doesNotMatch(r.text, /out of 100|Part Points/);
  assert.match(criticSheet(samMid(), { today: T }).lines.join("\n"), /Plan health score: not worked out yet \(the plan has no spending\)\./);
  assert.doesNotMatch(criticSheet(samMid(), { today: T }).lines.join("\n"), /\d+ of 100/);
  const f = await drawn("reports/plan-summary", fam());
  assert.match(f.text, /Plan health: \d+ out of 100 Part Points/);
  assert.equal(summaryOf(fam(), { today: T }).health.notYet, undefined);
});
// ---- c3 fix P2: a grade never shows over two "Not scored yet" rows ------------------------------------------------------------------
import { compute as healthOf2 } from "../modules/overview/health-score/compute.js";
test("Plan health: spending in the plan but Retirement and Protection both 'Not scored yet' -> no score yet, both named", () => {
  const p = samMid(); p.expenses = [{ id: "rent", name: "Rent", amount: 900, period: "monthly", category: "housing", essential: true }];
  const d = healthOf2(p, { today: T });
  assert.equal(d.parts.filter((x) => x.status === "unknown" && x.id !== "goals").length, 2);
  assert.deepEqual(d.notYet, { spending: false, parts: ["retirement", "protection"] });
  assert.equal(healthOf2(migrate(retiredCouplePlan(T)), { today: T }).notYet, undefined, "one part not measured keeps the score");
});

// ---- c3 fix P7, P17: "No, none" can be taken back on the page; the penalty hint waits for the answer ----------------------------
test("Estimated payments: after 'No, none' a quiet 'Change' and an Undo in the green line put the question back", async () => {
  const { renderPage } = await import("../qa/fixtures/fake-dom.mjs");
  const url = new URL("../modules/taxes/estimated/view.js", import.meta.url).href;
  const plan = migrate(retiredCouplePlan(T));
  const r = await renderPage(url, plan, T);
  assert.doesNotMatch(textOf(r.root), /Type last year's total tax/, "no penalty hint under the question");
  r.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "No, none").click();
  const after = await renderPage(url, r.saved[0], T);
  const t = textOf(after.root);
  assert.match(t, /behind: pay it now You said no tax was taken out\. Change/);
  assert.match(t, /Saved: nothing withheld this year\. .* Undo/);
  after.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Undo").click();
  assert.deepEqual(after.saved.at(-1), plan, "Undo puts the plan back as it was");
  const again = await renderPage(url, r.saved[0], T);
  again.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Change").click();
  assert.equal(again.saved.at(-1).taxes.thisYear.withheldTyped, undefined);
  assert.ok(textOf((await renderPage(url, again.saved.at(-1), T)).root).startsWith(ASK), "Change asks the question again");
});
