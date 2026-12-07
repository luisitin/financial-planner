// tests/uz-z8-claiming-words.test.mjs -- usability batch uz, track z8 (job j142): When to start Social Security names each
// person's own check (j3-12), says what the plan has after "Use these ages" with Will the money last? as the one filled way on
// (j3-13), says where its yardstick meets Will the money last?'s (j3-09), tells a partner with no figure they can still
// choose, and names each "More on this" row's page (S17).
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, words, stillToChoose, YARDSTICK } from "../modules/retirement/claiming/compute.js";
import { compute as socialSecurity } from "../modules/retirement/social-security/compute.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import * as personas from "../qa/fixtures/setup-personas.mjs";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { firstCard, noFilledReason } from "../qa/first-view-lib.mjs";

const T = "2026-11-13";
const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
const VIEW = new URL("../modules/retirement/claiming/view.js", import.meta.url).href;
const persona = (n) => personas.finishSetup(n, personas[n](T), T);
const plans = () => ({ family: familyPlan(), renterDebt: renterDebtPlan(), retiredCouple: retiredCouplePlan(), empty: emptyPlan(),
  patLee: persona("patLee"), sam: persona("sam"), ruth: persona("ruth"), jordan: persona("jordan") });
const of = (plan) => { const p = migrate(structuredClone(plan)); const d = compute(p, { today: T }); return { p, d, w: words(d, money) }; };
const M = (d, id) => money(Math.round(d.people.find((x) => x.id === id).monthlyAtBest));
const applied = (p, d) => { const q = structuredClone(p); for (const [id, a] of Object.entries(d.apply)) { q.retirement.socialSecurity[id] = { ...(q.retirement.socialSecurity[id] ?? {}), claimAge: a }; } return q; };
const draw = (plan) => renderPage(VIEW, plan, T, { computeOf: { "retirement/projection": () => null }, route: { rest: [], query: {} } });
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && !/secondary|chip|notice-action/.test(e.className));
const rowsOf = (root) => { const c = root.all().find((e) => e.dataset?.links !== undefined); return c ? c.all().filter((e) => e.tagName === "A").map((a) => ({ href: a.getAttribute("href"), ask: textOf(a.querySelector(".t")), says: a.querySelector(".d") ? textOf(a.querySelector(".d")) : "" })) : []; };

test("each state's title and lede, from compute's own fields (family, renterDebt, retiredCouple, empty, patLee, sam, ruth)", () => {
  const P = plans();
  const f = of(P.family), [ana, bo] = f.d.people;
  assert.equal(f.d.state, "gain");
  assert.equal(f.w.title, `${ana.name} at ${ana.bestAge}, ${bo.name} at ${bo.bestAge}`);
  assert.equal(f.w.lede, `${ana.name}'s own check would be about ${M(f.d, ana.id)} a month from ${ana.bestAge} and ${bo.name}'s ${M(f.d, bo.id)} from ${bo.bestAge}: about ${money(Math.round(f.d.gain / 1000) * 1000)} more in checks over your lives than the ages in your plan (${ana.name} at ${f.d.plan.ages[ana.id]}, ${bo.name} at ${f.d.plan.ages[bo.id]}).`);
  assert.equal(f.w.lede, "Ana's own check would be about $1,855 a month from 62 and Bo's $3,596 from 70: about $73,000 more in checks over your lives than the ages in your plan (Ana at 67, Bo at 67).");
  assert.equal(f.w.lede.split(/\s+/).length, 36);
  assert.equal(f.w.yardstick, YARDSTICK);
  const r = of(P.renterDebt), riley = r.d.people[0];
  assert.equal(r.w.title, "Start at 70");
  assert.equal(r.w.lede, `Your own check would be about ${M(r.d, riley.id)} a month from 70: about $8,600 more in checks over your life than at 67, the age in your plan.`);
  const rc = of(P.retiredCouple);
  assert.equal(rc.d.state, "fixed");
  assert.equal(stillToChoose(rc.d)?.name, "Sam");
  assert.equal(rc.w.title, "Sam can still choose when to start");
  assert.equal(rc.w.lede, "Ruth already gets Social Security. Add Sam's figure and this page shows the age that pays the most; waiting past 70 adds nothing.");
  assert.equal(rc.w.yardstick, "");
  const e = of(P.empty);
  assert.equal(e.w.title, "When to start Social Security");
  assert.equal(e.w.lede, "First add the adults in your home, with their birth dates.");
  const pl = of(P.patLee);
  assert.equal(pl.w.title, "Pat at 70, Lee at 62");
  assert.match(pl.w.lede, /^Pat's own check would be about \$3,775 a month from 70 and Lee's \$1,291 from 62: about \$[\d,]+ more in checks over your lives than the ages in your plan \(Pat at 67, Lee at 67\)\.$/);
  const after = of(applied(pl.p, pl.d));
  assert.equal(after.d.state, "best");
  assert.equal(after.w.title, "Your plan already has Pat at 70, Lee at 62");
  assert.equal(after.w.lede, `Pat's own check would be about ${M(after.d, "setup-self")} a month from 70 and Lee's ${M(after.d, "setup-partner")} from 62: the most in checks over your lives.`);
  assert.equal(after.w.lede, "Pat's own check would be about $3,775 a month from 70 and Lee's $1,291 from 62: the most in checks over your lives.");
  assert.equal(after.w.yardstick, YARDSTICK);
  const s = of(P.sam);
  assert.equal(s.w.title, "Start at 70");
  assert.match(s.w.lede, /^Your own check would be about \$[\d,]+ a month from 70: about \$[\d,]+ more in checks over your life than at 67, the age in your plan\.$/);
  const s2 = of(applied(s.p, s.d));
  assert.equal(s2.w.title, "Your plan already starts it at 70");
  assert.equal(s2.w.lede, `Your own check would be about ${M(s2.d, "setup-self")} a month from 70: the most in checks over your life.`);
  const ru = of(P.ruth);
  assert.equal(ru.d.state, "fixed");
  assert.equal(stillToChoose(ru.d), null);
  assert.equal(ru.w.title, "No age left to choose");
  assert.equal(ru.w.lede, "Ruth already gets Social Security, so there is no age left to choose.");
  // ask and link stay as Social Security's row reads them
  assert.equal(f.w.ask, "When should each of us start?");
  assert.equal(f.w.link, "Ana at 62, Bo at 70: about $73,000 more over your lives");
});

test("the monthly amount the lede names is Math.round(monthlyAtBest), and Social Security gives the same once the ages are saved", () => {
  const P = plans();
  for (const k of ["family", "renterDebt", "patLee", "sam", "jordan"]) {
    const { p, d, w } = of(P[k]);
    assert.ok(d.apply, k);
    const ss = socialSecurity(applied(p, d), { today: T });
    for (const x of d.people) {
      assert.ok(w.lede.includes(`${money(Math.round(x.monthlyAtBest))} `), `${k}: ${x.name}`);
      const there = ss.people.find((y) => y.id === x.id);
      assert.equal(money(there.monthly), money(Math.round(x.monthlyAtBest)), `${k}: ${x.name}, Social Security's monthly at ${d.apply[x.id]}`);
    }
  }
});

test("the yardstick line: only when a shown start age is above 62", () => {
  const p = emptyPlan();
  p.household.people.push({ id: "a", name: "Riley", role: "self", birthDate: "1966-03-15" });
  p.retirement.socialSecurity = { a: { monthlyAtFRA: 2400, claimAge: 62 } };
  p.retirement.longevity = { a: { sex: "m", health: "worse" } };
  p.retirement.claimingRate = 0.1;
  const d = compute(p, { today: T });
  assert.equal(d.best.ages.a, 62);
  assert.equal(words(d, money).yardstick, "");
  assert.doesNotMatch(YARDSTICK, /savings cover/);
});

test("first view: one filled button, the yardstick after it, the first card at most 40 words, rows that name their page", async () => {
  const P = plans();
  for (const [k, plan] of Object.entries(P)) {
    const r = await draw(plan);
    const fc = firstCard(r.root);
    assert.ok(fc.words <= 40, `${k}: ${fc.words} words: ${fc.text}`);
    const hero = r.root.all().find((e) => /\bhero\b/.test(e.className));
    assert.doesNotMatch(textOf(hero), /outlives/, k);
    const f = filled(r.root);
    if (k === "ruth") {
      assert.equal(f.length, 0, k);
      assert.equal(noFilledReason(r.root), "does-not-apply");
    } else assert.equal(f.length, 1, `${k}: ${f.map(textOf).join(" | ")}`);
    const rows = rowsOf(r.root);
    for (const x of rows) if (x.href === "#/retirement/social-security") assert.match(x.says, /(^| · )Social Security$/, k);
    for (const x of rows) if (x.href === "#/retirement/longevity") assert.equal(x.says, "How long to plan for", k);
    const yard = hero.all().find((e) => textOf(e) === YARDSTICK);
    if (yard) assert.ok(hero.all().indexOf(yard) > hero.all().indexOf(f[0]), `${k}: the yardstick after the button`);
  }
  const fam = await draw(P.family);
  assert.deepEqual(filled(fam.root).map(textOf), ["Use these ages"]);
  assert.match(textOf(fam.root), /Use these ages Later checks are bigger, but savings or pay carry the years before them; Will the money last\? shows what is left at the end\./);
  assert.deepEqual(rowsOf(fam.root).map((x) => x.says), [`${money(compute(migrate(structuredClone(P.family)), { today: T }).yearly)} a year in your plan · Social Security`, "How long to plan for", ""]);
  const rc = await draw(P.retiredCouple);
  assert.deepEqual(filled(rc.root).map((e) => [textOf(e), e.getAttribute("href")]), [["Add Sam's Social Security ›", "#/retirement/social-security"]]);
  assert.doesNotMatch(textOf(rc.root), /What would each of us get\?/);
  const rt = await draw(P.renterDebt);
  assert.deepEqual(filled(rt.root).map(textOf), ["Use this age"]);
});

test("patLee after 'Use these ages': the plan's ages as the headline, Will the money last? filled, its row gone, Undo in green", async () => {
  const r = await draw(persona("patLee"));
  filled(r.root)[0].click();
  assert.equal(r.saved.length, 1);
  const again = await draw(r.saved[0]);
  const t = textOf(again.root);
  assert.match(t, /^Your plan already has Pat at 70, Lee at 62 Pat's own check would be about \$3,775 a month from 70 and Lee's \$1,291 from 62: the most in checks over your lives\. Will the money last\? ›/);
  assert.deepEqual(filled(again.root).map((e) => [textOf(e), e.getAttribute("href")]), [["Will the money last? ›", "#/retirement/projection"]]);
  assert.ok(!rowsOf(again.root).some((x) => x.href === "#/retirement/projection"), "never twice");
  assert.match(t, /Saved: your plan now starts Pat's at 70 and Lee's at 62\./);
  assert.ok(again.root.all().some((e) => e.tagName === "BUTTON" && textOf(e) === "Undo"));
  // the survivor's sentence is the first paragraph of How this is worked out
  const how = again.root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "how");
  assert.match(textOf(how), /If Lee outlives Pat, Lee keeps Pat's larger check\. 1\. /);
});
