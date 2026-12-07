// tests/ux-x2-cash-value.test.mjs -- batch ux track x2 (usability review 2026-11-26, p10-01, p10-04, p10-09): the
// Cash-value model opens on its answer in words, never on tiles; the first card is a headline and at most 40 words; one
// filled button on every first view; "How this is worked out" holds the paragraphs the card said before, word for word.
// Invented household only (qa/); the figures are read from compute, never typed by hand.
import test from "node:test";
import assert from "node:assert/strict";
import { migrate } from "../core/schema/migrate.js";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { money as fmtMoney } from "../core/format.js";
import { compute } from "../modules/insurance/cash-value/compute.js";
import { headlineOf, ledeOf } from "../modules/insurance/cash-value/view.js";
import { firstCard as firstCardOf } from "../qa/first-view-lib.mjs";

const T = "2026-11-26";
const URL_ = new URL("../modules/insurance/cash-value/view.js", import.meta.url).href;
const money = (n) => fmtMoney(Math.round(n), "USD");
const pct = (x) => `${(Math.round(x * 1000) / 10).toFixed(1)}%`;
const rate = (x) => (x < -0.0005 ? `−${pct(-x)} (a loss)` : pct(x));
const WHOLE = { id: "w1", kind: "whole", name: "Bo's whole life", benefit: 100000, premium: 1200, period: "annual", cashValue: 20000 };
const fam = (policies) => { const p = migrate(familyPlan(T)); p.insurance = { policies }; return p; };
const shut = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open")) return true; return false; };
/** Every filled button a person sees before a tap: a button or a .btn link without "secondary", outside a shut part. */
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && e.classList.contains("btn")))
  && !e.classList.contains("secondary") && !shut(e)).map((e) => textOf(e).trim());
const hero = (root) => root.all().find((e) => e.classList?.contains("hero"));
const h1Of = (root) => textOf(root.all().find((e) => e.tagName === "H1")).trim();
const partOf = (root, id) => root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === id) ?? null;
const item = (pol) => compute(fam([pol])).items[0];
const draw = async (pols) => { const r = await renderPage(URL_, fam(pols), T); return { ...r, t: textOf(r.root) }; };
const firstView = (r) => {
  const fc = firstCardOf(r.root);
  assert.ok(fc.words <= 40, `the first card says ${fc.words} words: ${fc.text}`);
  assert.equal(filled(r.root).length, 1, `one filled button: ${filled(r.root).join(" | ")}`);
  assert.equal(hero(r.root).all().filter((e) => e.classList?.contains("stat")).length, 0, "no tile in the first card");
  assert.doesNotMatch(r.t, /under The figures|\(a loss\)\s*Earned so far|Cash in today/);
  return fc;
};
/** The moved paragraphs, in the words the card said them before (rate() keeps "(a loss)"). */
const keepPara = (x) => `If you keep paying ${money(x.premiumYearly)} a year, the illustration's ${money(x.cashValueLater)} in ${x.laterYears} years is a return of ${rate(x.keepReturn)} a year on what you leave in (the ${money(x.surrender)} you could take out today) and the premiums still to come. The death benefit of ${money(x.benefit)} stays in force meanwhile.`;
const otherPara = (x, d) => {
  const alt = x.termQuote > 0 ? `cash in (${money(x.netCash)} after tax), buy term for ${money(x.termQuote)} a year and invest the other ${money(Math.max(0, x.premiumYearly - x.termQuote))} a year` : `cash in (${money(x.netCash)} after tax) and invest it with the ${money(x.premiumYearly)} a year`;
  return `The other way, ${alt}, comes to about ${money(x.altValue)} in ${x.laterYears} years at ${pct(d.returnRate)} a year, against ${money(x.cashValueLater)} of cash value. ${x.breakeven !== null ? `Keeping wins when investments would earn less than ${rate(x.breakeven)} a year.` : ""}`;
};

test("no policy: the question, one sentence, the one filled 'Add the policy' opening Policies on whole life", async () => {
  const r = await draw([]);
  assert.equal(h1Of(r.root), "Is your whole-life policy worth keeping?");
  const fc = firstView(r);
  assert.equal(fc.text, "Add it on Policies with the cash value from its latest statement, and this page shows what it has earned and whether to keep it.");
  assert.equal(r.root.all().find((e) => e.tagName === "A" && textOf(e).trim() === "Add the policy").getAttribute("href"), "#/insurance/policies?add=whole");
  assert.match(r.t, /Would term or permanent suit you better\? Term vs permanent ›$/);
});

test("years missing: what cashing in would pay, 'before any tax'; the one box and 'See what it has earned'", async () => {
  const x = item(WHOLE);
  assert.equal(x.gain, null);
  const r = await draw([WHOLE]);
  assert.equal(h1Of(r.root), `Bo's whole life: cashing in today would pay about ${money(x.surrender)}, before any tax`);
  assert.equal(headlineOf(x, money, pct), h1Of(r.root));
  assert.equal(ledeOf(x, money, pct), "Tell us how many years you have paid premiums, and this shows what the policy has earned a year on them.");
  firstView(r);
  assert.deepEqual(filled(r.root), ["See what it has earned"]);
  assert.equal(partOf(r.root, "how-w1"), null, "nothing to work out yet");
  // no cash value yet; a typed basis gives the after-tax figure
  assert.equal(headlineOf(item({ ...WHOLE, cashValue: 0 }), money, pct), "Bo's whole life: no cash value on file yet");
  const b = item({ ...WHOLE, basis: 12000 });
  assert.equal(headlineOf(b, money, pct), `Bo's whole life: about ${money(b.netCash)} if you cashed it in today, after tax`);
});

test("years 12: what it has earned as the headline, the figures behind it in the lede, 'Compare keeping it with cashing in'", async () => {
  const pol = { ...WHOLE, yearsPaid: 12 };
  const x = item(pol);
  const r = await draw([pol]);
  assert.equal(h1Of(r.root), `Bo's whole life has earned about ${pct(x.pastReturn)} a year`);
  const fc = firstView(r);
  const lede = `Cashing it in today would give you ${money(x.netCash)} after about ${money(x.tax)} of tax, for ${money(x.basis)} paid over 12 years. To compare it with cashing in, add 2 figures from the insurer.`;
  assert.equal(ledeOf(x, money, pct), lede);
  assert.equal(fc.text, lede);
  assert.deepEqual(filled(r.root), ["Compare keeping it with cashing in"]);
  const fig = partOf(r.root, "figures-w1");
  assert.ok(fig && !fig.hasAttribute("open"));
  r.root.all().find((e) => e.tagName === "BUTTON" && textOf(e).trim() === "Compare keeping it with cashing in").click();
  assert.ok(fig.open || fig.hasAttribute("open"));
  assert.equal(r.saved.length, 0, "opening writes nothing");
  // one figure missing: "one figure"; none missing and no verdict cannot happen, the second sentence is then left out
  assert.match(ledeOf(item({ ...pol, cashValueLater: 30000 }), money, pct), /add one figure from the insurer\.$/);
});

test("the verdict: its sentence is the headline, the warning stays in sight, 'Change the figures', the workings in a shut part", async () => {
  const pol = { ...WHOLE, yearsPaid: 12, cashValueLater: 30000, termQuote: 200 };
  const d = compute(fam([pol])), x = d.items[0];
  assert.ok(x.verdict);
  const r = await draw([pol]);
  const h = headlineOf(x, money, pct);
  assert.equal(h1Of(r.root), h);
  assert.doesNotMatch(h, /\.$/);
  assert.equal(ledeOf(x, money, pct), `It has earned about ${pct(x.pastReturn)} a year so far; cashing in today would give you ${money(x.netCash)}.`);
  firstView(r);
  assert.deepEqual(filled(r.root), ["Change the figures"]);
  if (x.verdict !== "keep") assert.ok(hero(r.root).all().some((e) => e.classList?.contains("notice") && /Never cancel a policy before the new policy is in force/.test(textOf(e))));
  const how = partOf(r.root, "how-w1");
  assert.ok(how && !how.hasAttribute("open") && how.dataset.kind === "item");
  assert.match(textOf(how), /^\s*How this is worked out/);
  const body = how.all().filter((e) => e.tagName === "P").map((e) => textOf(e));
  assert.deepEqual(body, [keepPara(x), otherPara(x, d)]);
  assert.ok(r.t.indexOf("The figures") < r.t.indexOf("How this is worked out"), "after the figures");
  r.root.all().find((e) => e.tagName === "BUTTON" && textOf(e).trim() === "Change the figures").click();
  assert.ok(partOf(r.root, "figures-w1").open || partOf(r.root, "figures-w1").hasAttribute("open"));
  assert.equal(r.saved.length, 0);
});

test("cash in wins: the warning is under the headline in the first card, never folded", async () => {
  const pol = { ...WHOLE, yearsPaid: 12, cashValueLater: 21000, termQuote: 200 };
  const x = item(pol);
  assert.equal(x.verdict, "cash-in");
  const r = await draw([pol]);
  assert.match(h1Of(r.root), /^Cashing in and buying term looks better, by about \$[\d,]+ in 10 years$/);
  const n = hero(r.root).all().find((e) => e.classList?.contains("notice"));
  assert.ok(n && !shut(n));
  firstView(r);
});

test("a loss: said in words in the first card, '(a loss)' only in the workings", async () => {
  const pol = { ...WHOLE, yearsPaid: 12, surrenderValue: 9000 };
  const x = item(pol);
  assert.ok(x.pastReturn < -0.0005);
  const r = await draw([pol]);
  assert.equal(h1Of(r.root), "Bo's whole life: cashing in would pay less than the premiums paid");
  const fc = firstView(r);
  assert.equal(fc.text, `Cashing it in today would give you ${money(x.netCash)}, for ${money(x.basis)} paid over 12 years. To compare it with cashing in, add 2 figures from the insurer.`);
  assert.doesNotMatch(textOf(hero(r.root)).replace(/How this is worked out[\s\S]*/, ""), /\(a loss\)|−/);
  const v = item({ ...pol, cashValueLater: 30000, termQuote: 200 });
  assert.match(ledeOf(v, money, pct), new RegExp(`^It has made a loss of about ${pct(-v.pastReturn).replace(".", "\\.")} a year so far; cashing in today would give you`));
});

test("one year paid: 'over 1 year'", async () => {
  const x = item({ ...WHOLE, yearsPaid: 1, cashValue: 1000 });
  assert.match(ledeOf(x, money, pct), /paid over 1 year\./);
});

test("two policies: the first is the hero with the one filled button, the second an h2 card with outlined buttons; one item part each", async () => {
  const a = { ...WHOLE, yearsPaid: 12, cashValueLater: 30000, termQuote: 200 };
  const b = { ...WHOLE, id: "w2", name: "Ana's whole life", yearsPaid: 6, cashValueLater: 15000, termQuote: 150 };
  const r = await draw([a, b]);
  firstView(r);
  assert.deepEqual(filled(r.root), ["Change the figures"]);
  const h2 = r.root.all().find((e) => e.tagName === "H2" && /^Ana's whole life: (keeping|cashing|the two)/.test(textOf(e).trim()));
  assert.ok(h2, "the second policy's card opens on its own headline, naming the policy");
  assert.match(h1Of(r.root), /^Bo's whole life: (keeping|cashing|the two)/);
  const second = r.root.all().filter((e) => e.tagName === "BUTTON" && textOf(e).trim() === "Change the figures");
  assert.equal(second.length, 2); assert.ok(second[1].classList.contains("secondary"));
  assert.match(textOf(partOf(r.root, "how-w1")), /Bo's whole life: how it is worked out/);
  assert.match(textOf(partOf(r.root, "how-w2")), /Ana's whole life: how it is worked out/);
  // a second policy still asking for its years: its Save is outlined too
  const r2 = await draw([a, { ...b, yearsPaid: null }]);
  assert.deepEqual(filled(r2.root), ["Change the figures"]);
});

test("saves confirm themselves; the saved figures part opens once", async () => {
  const r = await draw([WHOLE]);
  const box = r.root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "yearsPaid");
  box.value = "12"; box.closest("form").dispatch("submit");
  assert.equal(r.saved[0].insurance.policies[0].yearsPaid, 12);
  const again = await renderPage(URL_, r.saved[0], T);
  assert.match(textOf(again.root), /Bo's whole life: 12 years of premiums saved\./);
});
