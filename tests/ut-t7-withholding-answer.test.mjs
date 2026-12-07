// tests/ut-t7-withholding-answer.test.mjs -- usability batch ut/t7 (p9-wh-headline, p9-wh-hidden-input, p9-wh-wrong-audience,
// the Withholding part of p9-est-vs-owe; kit j47 item 4 and j76 item 4). Withholding check never asks one paycheck to carry
// more than half its take-home (it says the April bill instead), asks the Federal estimate's question before it says
// anything about a pension or self-employment income, keeps "withheld so far" in its own paycheck boxes, and names the page
// under each "More on this" row. Invented households only (qa/).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement } from "../qa/fixtures/fake-dom.mjs";
import * as kit from "../core/ui/dom.js";
import * as fmtM from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { freelancerPlan } from "../qa/fixtures/round8-households.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import * as L from "../qa/first-view-lib.mjs";
import { render, nowHead } from "../modules/taxes/withholding/view.js";
import { render as renderFederal } from "../modules/taxes/federal/view.js";
import { compute, taxAnswer, paycheckShare, CATCH_UP_SHARE, projectedWithholding } from "../modules/taxes/withholding/compute.js";
import { compute as computePaycheck } from "../modules/cashflow/paycheck/compute.js";

const T = "2026-11-13", DEC = "2026-12-07";
function page(plan0, today = T, renderer = render, route = { group: "taxes", id: "withholding", rest: [], query: {} }) {
  let plan = migrate(structuredClone(plan0));
  const s = { saved: [], root: null };
  const draw = () => {
    s.root = new FakeElement("main");
    renderer(s.root, { ui: kit, fmt: { ...fmtM, today: () => today }, plan, route,
      store: { get: () => plan, update: (fn) => { const d = structuredClone(plan); fn(d); s.saved.push(d); plan = d; draw(); } }, redraw: () => draw() });
  };
  draw();
  s.plan = () => plan;
  return s;
}
const all = (el) => [el, ...el.all()];
const isOpen = (e) => e.hasAttribute("open");
const shut = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p.tagName === "DETAILS" && !isOpen(p)) return true; return false; };
function seen(el) {
  const walk = (n) => (n.data !== undefined ? n.data : n.hidden ? "" : n.tagName === "STYLE" ? "" : n.tagName === "DETAILS" && !isOpen(n) ? walk(n.childNodes.find((c) => c.tagName === "SUMMARY") ?? { data: "" }) : n.childNodes.map(walk).join(" "));
  return walk(el).replace(/\s+/g, " ").replace(/​/g, "").trim();
}
const hero = (s) => all(s.root).find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className));
const h1 = (s) => seen(all(hero(s)).find((e) => e.tagName === "H1"));
const ledes = (s) => all(hero(s)).filter((e) => e.tagName === "P" && /\blede\b/.test(e.className)).map(seen);
const filled = (s) => all(s.root).filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && !/secondary|chip|link|ghost|small|danger/.test(e.className) && !shut(e)).map(seen);
const part = (s, id) => all(s.root).find((e) => e.tagName === "DETAILS" && e.dataset.part === id) ?? null;
const button = (s, label) => all(s.root).find((e) => e.tagName === "BUTTON" && seen(e) === label) ?? null;
const notices = (s) => all(s.root).filter((e) => /\bnotice\b/.test(e.className ?? "")).map(seen);
const said = (p) => { const q = migrate(structuredClone(p)); q.taxes.thisYear = { ...(q.taxes.thisYear ?? {}), withheld: 0, withheldTyped: true }; return q; };
const typed = (a, b, today = T) => { const p = familyPlan(today); p.taxes = { ...(p.taxes ?? {}), withholding: { self: { perPaycheck: a, period: "biweekly" }, partner: { perPaycheck: b, period: "biweekly" } } }; return p; };

test("family on the held clock: the April bill, over half of each of Ana's three paychecks, January's ask, the quiet way to Estimated payments", () => {
  const s = page(familyPlan(T));
  assert.equal(h1(s), "You would owe about $5,253 in April (our estimate)");
  assert.deepEqual(ledes(s), ["That would be $1,752 more from each of Ana's three paychecks left, over half of each.",
    "From January, ask for about $203 more a paycheck; pay this year's bill when you file."]);
  assert.deepEqual(filled(s), ["Get a new W-4 form ›"]);
  assert.ok(/\bsecondary\b/.test(button(s, "Print what to write").className), "Print what to write stays outlined");
  const link = all(hero(s)).find((e) => e.tagName === "A" && seen(e) === "Paying in April can bring a small charge: see Estimated payments ›");
  assert.ok(link && link.getAttribute("href") === "#/taxes/estimated" && /\bsmall\b/.test(link.className));
  assert.equal(link.style.minHeight, "44px");
  for (const label of ["Tax for the year", "Taken out by December", "Still to pay in April"]) assert.ok(seen(hero(s)).includes(label), label);
  // Make this exact: the form's name and January's step 4(c)
  const ex = seen(part(s, "exact").querySelector(".fold-body"));
  assert.ok(ex.includes('The form your work uses to set this is called a W-4. To cover 2027, put about $203 in Step 4(c), "extra withholding", from January.'), ex);
  // the April dollars are taxAnswer's, the Federal estimate's own figure and h1
  const plan = migrate(familyPlan(T));
  const bal = taxAnswer(plan, { today: T }).balance;
  assert.ok(h1(s).includes(`about ${fmtM.money(bal)} in April`));
  const fed = page(familyPlan(T), T, renderFederal, { group: "taxes", id: "federal", rest: [], query: {} });
  assert.ok(h1(fed).includes(`about ${fmtM.money(bal)} in April`), h1(fed));
  // the green line after a save turns the headline into "would now owe" (R7)
  assert.equal(nowHead(h1(s)), "You would now owe about $5,253 in April (our estimate)");
});

test("family on 2026-12-07: one paycheck left, all of the bill on it, so the page says the bill", () => {
  const s = page(familyPlan(T), DEC);
  const d = compute(migrate(familyPlan(T)), { today: DEC, estimates: true });
  assert.equal(d.estimate.suggestion.paychecks, 1);
  assert.equal(h1(s), `You would owe about ${fmtM.money(d.estimate.balance)} in April (our estimate)`);
  assert.equal(ledes(s)[0], `That would take all ${fmtM.money(d.estimate.balance)} from Ana's one paycheck left, more than half of it.`);
  assert.equal(ledes(s)[0], "That would take all $5,253 from Ana's one paycheck left, more than half of it.");
  assert.deepEqual(filled(s), ["Get a new W-4 form ›"]);
});

test("the print sheet asks what the headline asks: January's figure in Step 4(c) when the catch-up is too big, the catch-up when it fits", async () => {
  const { sheetRows } = await import("../modules/taxes/withholding/view.js");
  const { w4Sheet } = await import("../modules/taxes/withholding/compute.js");
  const row = (plan0, today, later) => {
    const plan = migrate(structuredClone(plan0));
    const d = compute(plan, { today, estimates: true });
    const sheet = w4Sheet(plan, d, { today });
    const f = sheet.forms.find((x) => x.change === "add");
    return { f, r: sheetRows(f, { money: (n) => fmtM.money(n), year: d.year, later }).find((x) => x.step === "Step 4(c)") };
  };
  // too big (the family, three paychecks left): the headline's $203 from January, the $1,752 only as the reason
  const big = row(familyPlan(T), T, true);
  assert.equal(big.f.step4c.january, 203);
  assert.equal(big.r.write, fmtM.money(big.f.step4c.now + 203));
  assert.equal(big.r.note, "This covers 2027's tax as the year goes. Clearing this year's bill would take $1,752 more from each of the 3 paychecks left, over half of each, so that bill is paid when you file.");
  // one paycheck left
  const dec = row(familyPlan(T), DEC, true);
  assert.match(dec.r.note, /would take \$5,25\d more from the one paycheck left, over half of it, so that bill is paid when you file\.$/);
  assert.equal(dec.r.write, fmtM.money(dec.f.step4c.now + (dec.f.step4c.january ?? dec.f.step4c.more)));
  // the same form without `later` is the sheet as it was: the catch-up for the paychecks left
  const was = row(familyPlan(T), T, false);
  assert.equal(was.r.write, fmtM.money(was.f.step4c.write));
  assert.match(was.r.note, /^For the 3 paychecks left this year: that clears the bill\./);
  // the drawn page: Print what to write on the too-big family never writes the catch-up on the form's line
  const s = page(familyPlan(T));
  button(s, "Print what to write").click();
  const li = all(s.root).filter((e) => e.tagName === "LI").map(seen).find((t) => /^Step 4\(c\)/.test(t));
  assert.ok(li && li.startsWith(`Step 4(c) ${big.r.write} This covers 2027's tax`), li);
  // and a catch-up that fits keeps the catch-up
  const fit = page(typed(250, 200));
  button(fit, "Print what to write").click();
  const li2 = all(fit.root).filter((e) => e.tagName === "LI").map(seen).find((t) => /^Step 4\(c\)/.test(t));
  assert.ok(li2 && /this year: that clears the bill\./.test(li2), li2);
});

test("the fits case keeps its words: a share of the paycheck under one half asks for the extra per paycheck", () => {
  const p = typed(250, 200);
  const d = compute(migrate(p), { today: T });
  assert.equal(d.suggestion.kind, "add");
  const sh = paycheckShare(migrate(p), d.withholding.people[0], d.suggestion.perPaycheck, { today: T });
  assert.ok(sh && sh.share <= CATCH_UP_SHARE, JSON.stringify(sh));
  const s = page(p);
  assert.equal(h1(s), `Ask Ana's work to take out ${fmtM.money(d.suggestion.perPaycheck)} more per paycheck`);
  assert.equal(ledes(s)[0], "Three paychecks are left this year.");
});

test("paycheckShare: the extra over the earner's take-home per paycheck; null without a paycheck there", () => {
  const plan = migrate(familyPlan(T));
  const pc = computePaycheck(plan, { today: T });
  const ana = pc.people.find((x) => x.name === "Ana");
  // matched on personId
  const a = paycheckShare(plan, { key: "zz", personId: ana.id, name: "Ana" }, 1752, { today: T });
  assert.equal(a.net, ana.net);
  assert.equal(a.share, 1752 / ana.net);
  assert.ok(Math.abs(a.net - 2887.74) < 0.01, String(a.net));
  // then on key
  assert.equal(paycheckShare(plan, { key: ana.key, personId: null, name: "Ana" }, 100, { today: T }).net, ana.net);
  // nobody, a pension (no paycheck on the Paycheck page), a plan the Paycheck page cannot read
  assert.equal(paycheckShare(plan, null, 100, { today: T }), null);
  assert.equal(paycheckShare(plan, { key: "nobody", personId: "nobody" }, 100, { today: T }), null);
  const ret = migrate(retiredCouplePlan(T));
  assert.equal(paycheckShare(ret, { key: "self", personId: ret.household.people[0].id }, 100, { today: T }), null);
  assert.equal(paycheckShare(migrate(freelancerPlan()), { key: "self", personId: "me" }, 100, { today: T }), null);
  assert.equal(CATCH_UP_SHARE, 0.5);
});

test("retired couple: the Federal estimate's question as chips, no filled button, no 'below'; Yes writes nothing, No saves none with Undo", () => {
  const s = page(retiredCouplePlan(T));
  assert.equal(h1(s), "Has any tax been taken out of your income this year?");
  assert.deepEqual(ledes(s), ["A pension, an IRA withdrawal or a paycheck often has some taken out. Until we know, we can't say what is left to pay."]);
  assert.deepEqual(filled(s), []);
  assert.equal(hero(s).dataset.noFilled, "asking");
  assert.ok(seen(hero(s)).includes("Tax for the year"));
  assert.ok(!/Work out the payments|Type your pay stub figure/.test(seen(s.root)));
  assert.ok(!notices(s).some((n) => /\bbelow\b/.test(n)), notices(s).join(" | "));
  // Yes: opens What a paycheck withholds in place, writes nothing
  const before = JSON.stringify(s.plan());
  assert.ok(!isOpen(part(s, "paycheck")));
  button(s, "Yes, I'll type it").click();
  assert.ok(part(s, "paycheck").open === true || isOpen(part(s, "paycheck")));
  assert.equal(s.saved.length, 0);
  assert.equal(JSON.stringify(s.plan()), before);
  // No, none: withheld 0 as typed, the green line and Undo
  const was = structuredClone(s.plan().taxes.thisYear);
  button(s, "No, none").click();
  assert.equal(s.saved.length, 1);
  assert.equal(s.plan().taxes.thisYear.withheld, 0);
  assert.equal(s.plan().taxes.thisYear.withheldTyped, true);
  const green = all(s.root).find((e) => /\bnotice\b/.test(e.className ?? "") && /Saved: nothing withheld this year\./.test(seen(e)));
  assert.ok(green, notices(s).join(" | "));
  assert.equal(seen(green).replace(/ Undo$/, ""), "Saved: nothing withheld this year.");
  assert.equal(h1(s), "No tax is taken out of your income, so you pay it yourself");
  all(green).find((e) => e.tagName === "BUTTON" && seen(e) === "Undo").click();
  assert.deepEqual(s.plan().taxes.thisYear, was);
  assert.equal(h1(s), "Has any tax been taken out of your income this year?");
});

test("no tax taken from pay: the retired couple after 'No, none' and the freelancer, each its own true headline", () => {
  const r = page(said(retiredCouplePlan(T)));
  const rb = taxAnswer(migrate(said(retiredCouplePlan(T))), { today: T }).balance;
  assert.equal(h1(r), "No tax is taken out of your income, so you pay it yourself");
  assert.deepEqual(ledes(r), [`About ${fmtM.money(rb)} of federal tax for 2026 is still to pay if nothing else is taken out: Estimated payments says how much is due now and when.`]);
  assert.equal(ledes(r)[0], "About $1,839 of federal tax for 2026 is still to pay if nothing else is taken out: Estimated payments says how much is due now and when.");
  assert.deepEqual(filled(r), ["Work out the payments ›"]);
  assert.ok(seen(hero(r)).includes("You said no tax was taken out. Change"));
  // Change: the page asks again
  button(r, "Change").click();
  assert.equal(r.plan().taxes.thisYear.withheldTyped, undefined);
  assert.equal(h1(r), "Has any tax been taken out of your income this year?");
  const f = page(freelancerPlan());
  assert.equal(h1(f), "Tax on self-employment income is paid by you, not by an employer");
  assert.equal(ledes(f)[0], "About $11,898 of federal tax for 2026 is still to pay if nothing else is taken out: Estimated payments says how much is due now and when.");
  assert.deepEqual(filled(f), ["Work out the payments ›"]);
  assert.ok(!/No tax is taken out/.test(seen(f.root)), "never said for a person who has not said so");
  assert.ok(!notices(f).some((n) => /paycheck/.test(n)), notices(f).join(" | "));
});

test("renterDebt: about right, one short worked-out line in the first card", () => {
  const s = page(renterDebtPlan());
  assert.equal(h1(s), "Your withholding looks about right (our estimate)");
  assert.deepEqual(ledes(s), ["Within a few hundred dollars either way: nothing to change."]);
  const line = all(hero(s)).find((e) => e.dataset?.estimate === "withheld");
  assert.equal(seen(line), 'Our estimate from your pay (Riley about $96 a paycheck): type the "Federal income tax" figure from a pay stub under What a paycheck withholds to make it exact.');
});

test("the paycheck boxes hold 'withheld so far': a save writes both fields, and the Federal estimate reads the typed figure", () => {
  const s = page(familyPlan(T));
  const f = part(s, "paycheck").querySelector("form");
  assert.equal(seen(part(s, "paycheck").querySelector(".fold-body")).startsWith('From the latest pay stub. Leave "withheld so far" blank and the page counts the whole year at this rate.'), true);
  f.querySelector('[name="selfPer"]').value = "300";
  f.querySelector('[name="partnerPer"]').value = "200";
  f.querySelector('[name="withheld"]').value = "8000";
  f.dispatch("submit");
  assert.equal(s.saved.length, 1);
  const p = s.plan();
  assert.equal(p.taxes.withholding.self.perPaycheck, 300);
  assert.equal(p.taxes.thisYear.withheld, 8000);
  assert.equal(p.taxes.thisYear.withheldTyped, true);
  assert.equal(projectedWithholding(p, { today: T }).soFar, 8000);
  const fed = page(p, T, renderFederal, { group: "taxes", id: "federal", rest: [], query: {} });
  const box = all(fed.root).find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "withheld");
  assert.ok(box && /8,?000/.test(String(box.value)), String(box?.value));
  assert.equal(taxAnswer(p, { today: T }).balance, compute(p, { today: T }).estimate.balance);
  // blank: withheldTyped false, 0
  const s2 = page(familyPlan(T));
  const f2 = part(s2, "paycheck").querySelector("form");
  f2.querySelector('[name="selfPer"]').value = "300";
  f2.dispatch("submit");
  assert.equal(s2.plan().taxes.thisYear.withheld, 0);
  assert.equal(s2.plan().taxes.thisYear.withheldTyped, false);
});

test("pay on file and nothing worked out from it: the paycheck boxes open as the page's one task; the hero's button outlined", () => {
  // invented: Jo's pay typed on the Federal estimate only (no salary on Income), a pay stub figure typed as 0 so far is not
  // typed, and the page does not ask (withheld so far blank but other payments typed: Estimated payments' asksFirst is false)
  const p = migrate(freelancerPlan());
  p.income = [];
  p.taxes.thisYear = { ...(p.taxes.thisYear ?? {}), wages: 60000 };
  const d = compute(p, { today: T });
  assert.equal(d.estimate.from, "none");
  assert.ok(d.wages >= 1);
  const s = page(p);
  assert.notEqual(h1(s), "Has any tax been taken out of your income this year?", "a plan made for this state, not the question");
  assert.ok(isOpen(part(s, "paycheck")), "opens on its own");
  assert.equal(filled(s).length, 1, filled(s).join(" | "));
  assert.equal(filled(s)[0], "Save");
  const way = all(hero(s)).find((e) => e.tagName === "A" && /\bbtn\b/.test(e.className));
  assert.ok(way && /\bsecondary\b/.test(way.className), "the hero's step is outlined while the form is open for it");
  // opening or reading writes nothing
  assert.equal(s.saved.length, 0);
});

test("first views: one filled button or the asking mark, S17 rows name their pages, first cards at most 40 words", async () => {
  await L.loadApp();
  for (const who of L.HOUSEHOLDS) {
    const d = await L.draw("taxes/withholding", who);
    assert.ok(!d.error, d.error);
    const c = L.count(d.root);
    assert.deepEqual(L.oneAction(c, d.root), [], who);
    assert.ok(c.filled <= 1, `${who}: ${c.filled}`);
    assert.deepEqual(L.wayOn(d.root, { key: "taxes/withholding" }), [], who);
    const fc = L.firstCard(d.root);
    assert.ok(!fc || fc.words <= 40, `${who}: ${fc?.words} ${fc?.text}`);
  }
  const fam = await L.draw("taxes/withholding", "family");
  const t = seen(fam.root);
  assert.ok(t.includes("What does one paycheck take out? Paycheck"), t);
  assert.ok(t.includes("What if no tax comes out of my pay? Estimated payments"), t);
});
