// tests/va-a9-reports-true.test.mjs -- usability review 2026-11-26 (p12-13, p12-12, p12-11, j3-19, p12-09): the Tax report, the
// Retirement report and the Annual review pack say only what is true. Nothing saved for retirement: the Tax report's "Tax in
// retirement" says the shared "we can't say yet", never "$0 of federal tax"; the step row is not circular and the rates show
// one tile when the next dollar and the bracket are the same; the survivor line names who keeps what once; the plan-by-year
// list says what its years and columns are; the chance line names the middle pretend future; the months line reads as a way
// on; a Plan health part not scored yet is not a step for next year.
import { test } from "node:test";
import assert from "node:assert/strict";
import { migrate } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import * as personas from "../qa/fixtures/setup-personas.mjs";
import { compute as taxCompute } from "../modules/reports/tax/compute.js";
import { compute as tpCompute } from "../modules/taxes/projection/compute.js";
import { compute as retireCompute, STEP } from "../modules/reports/retirement/compute.js";
import { compute as cashFlow } from "../modules/retirement/cash-flow/compute.js";
import { compute as arCompute } from "../modules/reports/annual-review/compute.js";
import { unknownWords } from "../modules/retirement/projection/compute.js";
import { STEP_WORDS } from "../modules/reports/tax/view.js";
import { survivorWords, retireAnswer, chanceLine, YEARS_NOTE } from "../modules/reports/retirement/view.js";
import { reviewAnswer } from "../modules/reports/annual-review/view.js";
import { a9Back } from "./va-a9-words-back.mjs";

const T = "2026-11-13";   // qa/first-view-lib's held TODAY
const PLANS = {
  family: () => migrate(familyPlan(T)), renterDebt: () => migrate(renterDebtPlan()), retiredCouple: () => migrate(retiredCouplePlan(T)),
  patLee: () => migrate(personas.finishSetup("patLee", personas.patLee(T), T)),
};
const textOf = (el) => (el.data !== undefined && !el.tagName ? el.data : el.tagName === "STYLE" ? "" : (el.childNodes ?? []).map(textOf).join(" ")).replace(/\s+/g, " ").trim();
const cls = (e) => String(e.getAttribute?.("class") ?? "").split(/\s+/);
const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`, big = (n) => money(Math.round(n / 1000) * 1000), pct = (x) => `${Math.round(x * 100)}%`;
const longDate = (iso) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
const words = (t) => t.split(/\s+/).filter(Boolean).length;
let L = null;
async function drawn(key, plan) {
  L = L ?? await import("../qa/first-view-lib.mjs");
  const app = await L.loadApp();
  app.plans.a9 = migrate(structuredClone(plan));
  const d = await L.draw(key, "a9");
  assert.ok(!d.error, `${key}: ${d.error}`);
  const all = d.root.all();
  return { root: d.root, all, text: textOf(d.root) };
}
/** A sheet section by its heading: the heading's parent's text. */
const sectionText = (r, title) => { const h = r.all.find((e) => /^H[23]$/.test(e.tagName) && textOf(e) === title); return h ? textOf(h.parentNode) : null; };

// ---------------------------------------------------------------- Tax report
test("Tax report, nothing saved for retirement: 'Tax in retirement' is the shared can't-say-yet sentence, no table, no $0", async () => {
  const p = PLANS.renterDebt();
  const tp = tpCompute(p, { today: T });
  assert.ok(tp.unknown, "Tax projection says it does not know");
  const d = taxCompute(p, { today: T });
  assert.deepEqual(d.retirement.unknown, tp.unknown, "the report carries Tax projection's own unknown");
  // an addition only: taken back out, the field is gone and nothing else moved
  assert.equal("unknown" in a9Back("reports/tax", d).retirement, false);
  const r = await drawn("reports/tax", p);
  const sec = sectionText(r, "Tax in retirement");
  assert.equal(sec, `Tax in retirement ${unknownWords(tp.unknown, "its tax in retirement")}`);
  assert.match(sec, /^Tax in retirement Nothing is saved for retirement, so we can't say its tax in retirement yet\. Once you start saving, add it and we can answer\.$/);
  assert.doesNotMatch(sec, /\$0|flat rate|Years in it/);
  // the not-told wording comes from the same shared words
  assert.equal(unknownWords({ nothingSaved: false }, "its tax in retirement"), "You haven't told us about retirement savings, so we can't say its tax in retirement yet. Add what you own and we can answer.");
  for (const who of ["family", "retiredCouple", "patLee"]) {
    const x = taxCompute(PLANS[who](), { today: T });
    assert.equal("unknown" in x.retirement, false, `${who}: no unknown field`);
    if (x.retirement.ready && x.retirement.years > 0) assert.match(sectionText(await drawn("reports/tax", PLANS[who]()), "Tax in retirement") ?? "", /retirement years? the plan pays about/, who);
  }
});

test("Tax report: the step row's words are not circular; one rate tile when the next dollar and the bracket show the same percent", async () => {
  assert.deepEqual(STEP_WORDS["Adjusted gross income"], ["Income after adjustments", "what the tax forms call adjusted gross income"]);
  const pl = await drawn("reports/tax", PLANS.patLee());
  assert.match(pl.text, /Income after adjustments · what the tax forms call adjusted gross income(?! :)/);
  assert.doesNotMatch(pl.text, /your income after the adjustments above/);
  const rates = (r) => sectionText(r, "The rates");
  const d = taxCompute(PLANS.patLee(), { today: T }).thisYear;
  assert.equal(pct(d.nextDollar ?? d.marginal), "12%"); assert.equal(pct(d.bracketRate), "12%");
  assert.match(rates(pl), /12% The next dollar/);
  assert.doesNotMatch(rates(pl), /Your bracket/, "patLee: 12% and 12%, one tile");
  assert.match(rates(pl), /Room left in it/);
  const rc = await drawn("reports/tax", PLANS.retiredCouple());
  const t = taxCompute(PLANS.retiredCouple(), { today: T }).thisYear;
  assert.notEqual(pct(t.nextDollar ?? t.marginal), pct(t.bracketRate));
  assert.match(rates(rc), new RegExp(`${pct(t.nextDollar ?? t.marginal)} The next dollar ${pct(t.bracketRate)} Your bracket`));
  assert.match(rates(rc), /The next dollar costs more than the bracket/, "the reason line stays");
});

// ---------------------------------------------------------------- Retirement report
test("survivorWords: equal amounts once, different amounts name who dies and who keeps what, none gives null", () => {
  const m = (n) => money(Math.round(n / 10) * 10);
  assert.equal(survivorWords({ a: 3044, b: 3044 }, { a: "Pat", b: "Lee" }, m), "If either of you dies, the other keeps $3,040 a month.");
  assert.equal(survivorWords({ a: 2900, b: 2900 }, { a: "Ana", b: "Bo" }, m), "If either of you dies, the other keeps $2,900 a month.");
  // keyed by the one who survives: Pat keeps X when Lee dies
  assert.equal(survivorWords({ a: 3000, b: 2100 }, { a: "Pat", b: "Lee" }, m), "If Lee dies, Pat keeps $3,000 a month; if Pat dies, Lee keeps $2,100 a month.");
  assert.equal(survivorWords({ a: 3000, b: 2100 }, { a: "You", b: "Lee" }, m), "If Lee dies, you keep $3,000 a month; if you die, Lee keeps $2,100 a month.");
  assert.equal(survivorWords(null, {}, m), null);
  assert.equal(survivorWords({}, {}, m), null);
});

test("Retirement report: the survivor sentence, the plan by year's title, columns and the line under it, and the chance line", async () => {
  const pl = PLANS.patLee();
  const d = retireCompute(pl, { today: T });
  const r = await drawn("reports/retirement", pl);
  assert.match(r.text, /If either of you dies, the other keeps \$3,040 a month\./);
  assert.doesNotMatch(r.text, /\(Pat\) or|\(Lee\)/);
  const fam = await drawn("reports/retirement", PLANS.family());
  assert.match(fam.text, /If either of you dies, the other keeps \$2,900 a month\./);
  const rc = await drawn("reports/retirement", PLANS.retiredCouple());
  assert.doesNotMatch(rc.text, /dies, /, "no survivor figure: no line");
  // the list: its title, its columns and the line under it
  for (const x of [r, fam, rc]) {
    assert.ok(x.all.some((e) => e.tagName === "H2" && textOf(e) === "The plan by year"));
    assert.ok(!/every 5 years/.test(x.text));
    const heads = x.all.filter((e) => e.tagName === "TH").map(textOf);
    for (const h of ["Year", "Ages", "Saved", "Coming in", "Spent, with health insurance", "Tax", "Left"]) assert.ok(heads.includes(h), `${h} in ${heads.join("|")}`);
    assert.ok(!heads.includes("Income") && !heads.includes("Spent"));
    assert.ok(x.text.includes(YEARS_NOTE));
  }
  assert.equal(YEARS_NOTE, "The first year, every fifth year, the year spending starts and the last. Coming in is Social Security, pensions, rent and the pay of anyone who keeps working past the year spending starts; pay that stops when spending starts is not listed here.");
  // the years are the ones the note names: the first, the year spending starts, every fifth from the first, the last
  const cf = cashFlow(pl, { today: T, real: true });
  const first = cf.rows[0].year, last = cf.rows[cf.rows.length - 1].year;
  assert.deepEqual(d.years.map((y) => y.year), cf.rows.filter((x) => x.year === first || x.year === cf.retireYear || (x.year - first) % STEP === 0 || x.year === last).map((x) => x.year));
  assert.ok(d.years.some((y) => y.year === cf.retireYear) && (cf.retireYear - first) % STEP !== 0, "the year spending starts is in on purpose");
});

test("'Coming in' says no more than cash-flow counts: Social Security, pensions, rent, and pay only past the year spending starts", () => {
  const seen = new Set();
  for (const who of ["patLee", "family", "retiredCouple"]) {
    const cf = cashFlow(PLANS[who](), { today: T, real: true });
    const pay = new Map();
    for (const row of cf.rows) for (const l of row.in.lines) {
      const kind = /Social Security$/.test(l.name) ? "ss" : /pension$/i.test(l.name) ? "pension" : /rental|rent/i.test(l.name) ? "rent" : /pay$/.test(l.name) ? "pay" : `other: ${l.name}`;
      seen.add(kind);
      if (kind === "pay") pay.set(l.name, Math.max(pay.get(l.name) ?? 0, row.year));
    }
    // every pay line that is listed goes on past the year spending starts (one who keeps working)
    for (const [name, lastYear] of pay) assert.ok(lastYear > cf.retireYear, `${who}: ${name} ends ${lastYear}, spending starts ${cf.retireYear}`);
  }
  assert.deepEqual([...seen].sort(), ["pay", "pension", "rent", "ss"], "only the kinds the note names");
});

test("the short version's chance line names the middle pretend future; 3 or 4 lines, each under 20 words; the head is word for word", () => {
  const d = retireCompute(PLANS.patLee(), { today: T });
  const a = retireAnswer(d, { money, big, pct });
  const mid = d.chance.bands[d.chance.bands.length - 1].p50;
  assert.equal(a.head, `Your money lasts to ${d.plan.lastsTo} and leaves about ${big(d.plan.endReal)}, if our guesses hold`);
  const line = `The money lasts in ${pct(d.chance.rate)} of ${d.chance.paths.toLocaleString("en-US")} pretend futures; the middle one leaves about ${big(mid)}.`;
  assert.ok(a.lines.includes(line), a.lines.join(" | "));
  assert.equal(chanceLine(d.chance, { big, pct }), line);
  assert.ok(a.lines.length >= 3 && a.lines.length <= 4);
  for (const l of a.lines) assert.ok(words(l) < 20, l);
  // a middle future that runs out says so, never "$0"
  assert.match(chanceLine({ rate: 0.3, paths: 1000, bands: [{ year: 2060, p10: 0, p50: 0, p90: 10 }] }, { big, pct }), /in the middle one it runs out\.$/);
  // under "we can't say yet" no chance line, as before
  const u = retireAnswer(retireCompute(PLANS.renterDebt(), { today: T }), { money, big, pct });
  assert.ok(!u.lines.some((l) => /pretend futures/.test(l)));
});

// ---------------------------------------------------------------- Annual review pack
test("Annual review: the months line at 0 and at 3; a Plan health part not scored yet is not a step for next year", async () => {
  const f = arCompute(PLANS.family(), { today: T });
  assert.ok(reviewAnswer(f, { money, pct, longDate }).lines.includes("No month checked in on yet: the Monthly check-in takes ten minutes."));
  const three = { ...f, reviews: { count: 3, months: [] } };
  assert.ok(reviewAnswer(three, { money, pct, longDate }).lines.includes("3 of 11 months checked in on."));
  const one = { ...f, partial: true, today: "2026-01-20", reviews: { count: 1, months: [] } };
  assert.ok(reviewAnswer(one, { money, pct, longDate }).lines.includes("1 of 1 month checked in on."));
  // renterDebt: the parts not scored yet carry `wait`, and the sheet lists none of them
  const p = PLANS.renterDebt();
  const d = arCompute(p, { today: T });
  assert.ok(d.ahead.steps.some((s) => s.wait), "a part not scored yet is marked");
  assert.ok(d.ahead.steps.some((s) => s.wait && /part above/.test(s.detail)), "Protection's wait note is the one the review printed");
  assert.ok(d.ahead.steps.some((s) => !s.wait), "the scored steps stay");
  assert.equal(a9Back("reports/annual-review", d).ahead.steps.some((s) => "wait" in s), false);
  const r = await drawn("reports/annual-review", p);
  assert.doesNotMatch(r.text, /part above/);
  const shown = d.ahead.steps.filter((s) => !s.wait);
  if (!shown.length && !d.ahead.moments.length) {
    assert.ok(!r.all.some((e) => e.tagName === "H2" && /^What \d+ holds$/.test(textOf(e))));
    assert.match(r.text, /Not in this review yet: .*next year's moments\./);
  }
  // the family's steps are scored: all still listed
  const fd = arCompute(PLANS.family(), { today: T });
  const fr = await drawn("reports/annual-review", PLANS.family());
  for (const s of fd.ahead.steps.filter((x) => !x.wait)) assert.ok(fr.text.includes(s.title), s.title);
});
