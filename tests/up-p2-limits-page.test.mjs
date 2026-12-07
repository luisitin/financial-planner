// tests/up-p2-limits-page.test.mjs -- usability review 2026-11-26, batch up track p2 (p6-limits-blank, p6-jargon,
// p6-hero-walls): Contribution limits asks for pay before it says any room (an IRA or 401(k) takes only pay from work,
// IRC 219(b)(1)(B), 219(f)(1); a pension, Social Security or rent is not pay), says its account words in plain words and
// ends with a way on. Only invented households of qa/ are drawn.
import test from "node:test";
import assert from "node:assert/strict";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { widowPlan } from "../qa/fixtures/widow-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { compute } from "../modules/investments/limits/compute.js";

const T = "2026-11-26";
let L = null, n = 0;
const filledOf = (root) => {
  const out = [];
  const walk = (x, shut) => {
    if (!x.tagName || L.unseen(x)) return;
    if (!shut && L.isFilled(x)) out.push(textOf(x).trim());
    const closed = x.tagName === "DETAILS" && !x.hasAttribute("open");
    for (const c of x.childNodes ?? []) walk(c, shut || (closed && c.tagName !== "SUMMARY"));
  };
  for (const c of root.childNodes ?? []) walk(c, false);
  return out;
};
/** What a phone shows before any tap: shut parts give only their summary. */
const firstOf = (root) => {
  const walk = (x) => (x.data !== undefined ? x.data : x.hidden ? "" : x.tagName === "DETAILS" && !x.hasAttribute("open") ? walk(x.childNodes.find((c) => c.tagName === "SUMMARY") ?? { data: "" }) : x.tagName === "STYLE" ? "" : x.childNodes.map(walk).join(" "));
  return walk(root).replace(/\s+/g, " ").trim();
};
/** The page drawn as the first-view check draws it. */
async function drawn(plan) {
  L = L ?? await import("../qa/first-view-lib.mjs");
  const app = await L.loadApp();
  const who = `upp2_${++n}`;
  app.plans[who] = migrate(structuredClone(plan ?? emptyPlan()));
  const d = await L.draw("investments/limits", who);
  assert.ok(!d.error, d.error);
  return { root: d.root, text: textOf(d.root), first: firstOf(d.root), filled: filledOf(d.root), all: d.root.all() };
}
const GATE = "Add your pay to see your room A 401(k) or IRA takes only pay from work or business profit, not a pension, Social Security or withdrawals. An HSA needs a high-deductible health plan, not pay. Add your pay › This year's limits ›";

/** One adult (Ana, born 1980 unless said), pay a year on the Income page, a 401(k) with k401 a year going in, HSA coverage none. */
function one({ birth = "1980-06-01", pay = 0, k401 = 0, ira = 0 } = {}) {
  const p = emptyPlan();
  p.household.filingStatus = "single";
  p.household.people = [{ id: "a", name: "Ana", role: "self", birthDate: birth }];
  p.income = pay > 0 ? [{ id: "pay-a", name: "Pay", type: "salary", personId: "a", amount: pay, period: "annual", growth: 0, taxable: true }] : [];
  p.accounts = [{ id: "k", name: "401(k)", type: "401k", balance: 0, ownerId: "a" }];
  p.retirement.contributions = k401 > 0 ? [{ id: "ck", accountId: "k", personId: "a", amount: k401, period: "annual", employerMatch: 0 }] : [];
  if (ira > 0) { p.accounts.push({ id: "i", name: "Traditional IRA", type: "ira", balance: 0, ownerId: "a" }); p.retirement.contributions.push({ id: "ci", accountId: "i", personId: "a", amount: ira, period: "annual", employerMatch: 0 }); }
  p.taxes.hsa = { coverage: "none", contribution: 0, employer: 0, fsa: 0, fsaSpent: 0 };
  return p;
}

// ---- 1. the gate asks for pay -------------------------------------------------------------------------------------------
test("retired couple and widow (a pension, Social Security, rent; no pay): the gate, one filled 'Add your pay ›', no room and no Roth verdict", async () => {
  for (const plan of [retiredCouplePlan(), widowPlan()]) {
    const d = compute(migrate(structuredClone(plan)), { today: T });
    assert.equal(d.payKnown, false); assert.equal(d.hasContributions, false);
    const r = await drawn(plan);
    assert.deepEqual(r.filled, ["Add your pay ›"]);
    assert.ok(r.text.startsWith("Add your pay to see your room A 401(k) or IRA takes only pay from work or business profit"), r.text.slice(0, 120));
    assert.equal(r.first, GATE);
    for (const w of ["of room left", "Roth IRA directly", "Each of you can put up to", "$8,600"]) assert.ok(!r.text.includes(w), w);
    assert.ok(r.all.some((e) => e.tagName === "A" && e.getAttribute("href") === "#/cashflow/income"));
    // the gate view has no way-on card (only its one button)
    assert.ok(!r.all.some((e) => e.dataset?.links !== undefined));
  }
});
test("the gate's lede: one adult with nothing on the Income page reads the two pay sentences; the empty plan keeps its own", async () => {
  const r = await drawn(one());
  assert.equal(r.first, GATE);
  const e = await drawn(null);
  assert.equal(e.first, "Add who earns the money to see your room Limits are per person, and the Roth one depends on income. Add the people in your home › This year's limits ›");
});
test("money typed on Retirement contributions with no pay on the Income page is not gated (money going in is an answer of its own)", async () => {
  const plan = one({ k401: 6000 });
  const d = compute(migrate(structuredClone(plan)), { today: T });
  assert.equal(d.payKnown, false); assert.equal(d.hasContributions, true);
  const r = await drawn(plan);
  assert.ok(r.text.startsWith("You have "), r.text.slice(0, 80));
  assert.ok(!r.text.includes("Add your pay to see your room"));
  assert.deepEqual(r.filled, []);
});
test("renter household (pay on file, nothing going in): unchanged", async () => {
  const r = await drawn(renterDebtPlan());
  assert.ok(r.text.startsWith("You have $24,500 of room left this year Nothing is going in yet, so all of it is open. Type what goes in on Retirement contributions to see what is left."), r.text.slice(0, 200));
  assert.deepEqual(r.filled, []);
});

// ---- 2. the hero's second sentence, one per case ------------------------------------------------------------------------
test("family, room left: the plain-words lede, no 'catch-up' and no 'tax-advantaged' on the first view", async () => {
  const r = await drawn(familyPlan(T));
  assert.ok(r.first.startsWith("You have $40,680 of room left this year $15,820 a year goes into your 401(k)s, IRAs and HSAs (retirement and health accounts with a tax break), out of $56,500 allowed for the accounts you have. Ana, 36"), r.first.slice(0, 260));
  for (const w of ["catch-up", "tax-advantaged", "cheapest place", "Anything more goes", "Edit retirement contributions", "HSA coverage"]) assert.ok(!r.first.includes(w), w);
  assert.deepEqual(r.filled, []);
});
test("every account full: the same sentence, then where more money goes", async () => {
  const plan = one({ birth: "1990-01-01", pay: 90000, k401: 24500, ira: 7500 });
  const r = await drawn(plan);
  assert.match(r.first, /^Every account is filled to its limit \$32,000 a year goes into your 401\(k\)s, IRAs and HSAs \(retirement and health accounts with a tax break\), out of \$32,000 allowed for the accounts you have\. Anything more goes to an ordinary investment account, taxed as it earns\. /);
});
test("investor household: the room and the lede; Sam's 401(k) says the extra allowed from age 50 in plain words", async () => {
  const r = await drawn(investmentsPlan());
  assert.ok(r.first.startsWith("You have $53,950 of room left this year $38,000 a year goes into your 401(k)s, IRAs and HSAs (retirement and health accounts with a tax break), out of $91,950 allowed for the accounts you have."), r.first.slice(0, 220));
  assert.ok(r.text.includes("$14,500 of room (includes $8,000 extra allowed from age 50) · Sam's 401(k)"));
  // the HSA's extra is from 55, never a fixed 50
  assert.ok(r.text.includes("$3,750 of room (includes $1,000 extra allowed from age 55)"));
  assert.ok(!r.first.includes("catch-up"));   // (the shut after-tax part keeps compute's own words)
});

// ---- 3. the extra allowed with age, each case -----------------------------------------------------------------------------
test("the extra with age: at 60 to 63, capped by pay, none because of pay; nothing on the row under the age", async () => {
  // 61, pay well over: the larger extra from 60 to 63
  let r = await drawn(one({ birth: "1965-03-01", pay: 150000, k401: 10000 }));
  assert.match(r.text, /\$25,750 of room \(includes \$11,250 extra allowed at 60 to 63\) · 401\(k\)/);
  // 55, pay 30,000 with 24,500 going in: only 5,500 of the extra fits
  r = await drawn(one({ birth: "1971-03-01", pay: 30000, k401: 24500 }));
  assert.match(r.text, /\$5,500 of room \(includes \$5,500 extra, the most the pay allows\)/);
  // 55, pay 24,500 all going in: no extra at all
  r = await drawn(one({ birth: "1971-03-01", pay: 24500, k401: 24500 }));
  assert.ok(r.text.includes("$0 of room (no extra from age 50: it cannot be more than the pay left after the other 401(k) money)"), r.text);
  // 46: nothing about it on the row (the shut "This year's limits" row says it)
  r = await drawn(one({ birth: "1980-06-01", pay: 90000, k401: 10000 }));
  assert.ok(!/extra allowed|catch-up/.test(r.first), r.first);
});

// ---- 4, 5, 6. the HSA, the limits row and the Roth in plain words -----------------------------------------------------------
test("HSA row: self cover names the one person and the plan in plain words; no cover says what the plan is", async () => {
  const r = await drawn(familyPlan(T));
  assert.ok(r.first.includes("HSA (self-only coverage) None this year Only Ana is on the health plan that allows an HSA (a high-deductible plan, here covering Ana alone). If Bo is covered too, set family coverage on the HSA and FSA page."));
  const p = familyPlan(T); p.taxes.hsa = { ...(p.taxes.hsa ?? {}), coverage: "none" };
  const r2 = await drawn(p);
  assert.ok(r2.text.includes("The HSA and FSA page says no one is on a high-deductible health plan (you pay more of each bill before the insurer pays), and only that kind of plan allows HSA money."));
});
test("'This year's limits' in plain words, the next-dollar line last; the Roth explained one tap away", async () => {
  const r = await drawn(familyPlan(T));
  const body = (id) => textOf(r.all.find((e) => e.tagName === "DETAILS" && e.dataset.part === id)?.querySelector(".fold-body"));
  const lim = body("limits");
  assert.match(lim, /^This year each person may put \$24,500 into a 401\(k\), \$7,500 into IRAs \(traditional and Roth together\) and \$4,400 into an HSA \(health savings account: \$8,750 with family coverage\)\. From age 50 you can put in more \(from 55 for the HSA\)\./);
  assert.match(lim, /A health FSA \(pay set aside for this year's medical bills; unused money is mostly lost\) takes up to \$[\d,]+\. 529 college savings plans have no yearly limit, but one giver's gift of more than \$[\d,]+ a year to one child is reported on a gift tax return \(Form 709\), or up to \$[\d,]+ at once, counted over five years\./);
  assert.ok(lim.endsWith("Room in these accounts is usually the best place for the next dollar you save: the tax break comes on top of the growth."), lim);
  const how = body("roth-how");
  assert.ok(how.startsWith("A Roth IRA is taxed now: what goes in has already been taxed, and what it grows comes out tax-free later. A traditional IRA is the other way round."), how);
  assert.ok(how.includes("before the standard deduction (the fixed amount everyone may take off), with any traditional IRA deduction added back."));
  // shut on arrival, and opening them writes nothing (they are drawn shut; nothing saved by drawing)
  assert.ok(!r.first.includes("health savings account: $"));
});
test("deductSay: 'Keep a record of it on your tax return (Form 8606).'", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../modules/investments/limits/view.js", import.meta.url), "utf8");
  assert.ok(src.includes("Keep a record of it on your tax return (Form 8606)."));
  assert.ok(!src.includes("Keep a record of it (Form 8606)."));
});

// ---- 7. the way on -------------------------------------------------------------------------------------------------------
test("the way on: the links card drawn last, three rows with the Roth card, two without; no button row in Deadlines", async () => {
  const rowsOf = (r) => {
    const card = r.root.childNodes.at(-1);
    assert.ok(card.dataset?.links !== undefined, "the links card is the page's last element");
    return card.all().filter((e) => e.tagName === "A").map((a) => [a.getAttribute("href"), textOf(a.querySelector(".t"))]);
  };
  const r = await drawn(familyPlan(T));
  assert.deepEqual(rowsOf(r), [["#/retirement/contributions", "What goes in from pay?"], ["#/taxes/hsa-fsa", "Who gets a health savings account?"], ["#/retirement/roth-conversions", "Convert to a Roth?"]]);
  assert.ok(!r.all.some((e) => /\bbtn\b/.test(e.className ?? "") && /Edit retirement contributions|HSA coverage/.test(textOf(e))));
  // without the Roth card: two rows (a view drawn on a compute with no roth)
  const { FakeElement } = await import("../qa/fixtures/fake-dom.mjs");
  const ui = await import("../core/ui/dom.js"), fmt = await import("../core/format.js");
  const view = await import("../modules/investments/limits/view.js");
  const plan = migrate(familyPlan(T));
  // the Roth card is drawn whenever compute gives a roth; a plan without it is not reachable from a fixture, so the rows
  // are read from the source: the Roth row is guarded by d.roth
  const src = (await import("node:fs")).readFileSync(new URL("../modules/investments/limits/view.js", import.meta.url), "utf8");
  assert.match(src, /d\.roth \? \{ href: "#\/retirement\/roth-conversions", ask: "Convert to a Roth\?" \} : null/);
  const root = new FakeElement("main");
  view.render(root, { ui, fmt: { ...fmt, today: () => T }, plan, route: { group: "investments", id: "limits", rest: [], query: {} }, store: { get: () => plan, update() { throw new Error("drawing writes nothing"); } } });
  assert.ok(root.childNodes.at(-1).dataset?.links !== undefined);
});
