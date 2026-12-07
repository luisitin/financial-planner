// tests/uu-u5-hsa-gains.test.mjs -- usability review 2026-11-26, job uu-u5 (p9-hsa-title, p9-cg-question, p9-cg-whatif-layout,
// j67 item 4, j76 items 2 and 5): HSA and FSA opens on the household's own saving in dollars with HSA and FSA spelled out,
// the Medicare case is marked as having no filled button, Capital gains says its rates in plain words, its what-if amount is
// a money box with a gap under it, and both pages end with "More on this" rows that name their pages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { textOf, renderPage } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { migrate } from "../core/schema/migrate.js";
import * as L from "../qa/first-view-lib.mjs";
import { compute as gainsOf } from "../modules/taxes/capital-gains/compute.js";
import * as fmt from "../core/format.js";

await L.loadApp();
const squeeze = (s) => String(s ?? "").replace(/\u200b/g, "").replace(/\s+/g, " ").trim();   // ui.stat puts a zero-width space after each comma
const h1Of = (root) => squeeze(textOf(root.all().find((e) => e.tagName === "H1")));
const ledeOf = (root) => squeeze(textOf(root.all().find((e) => e.className === "lede")));
/** The words a person sees before any tap: shut <details> show their summary only. */
const seenText = (root) => {
  const out = [];
  const walk = (n, shut) => {
    if (!n.tagName) { if (!shut) out.push(n.data ?? ""); return; }
    if (L.unseen(n)) return;
    const closed = n.tagName === "DETAILS" && !n.hasAttribute("open");
    for (const c of n.childNodes ?? []) walk(c, shut || (closed && c.tagName !== "SUMMARY"));
  };
  walk(root, false);
  return squeeze(out.join(" "));
};
const linkRows = (root) => root.all().filter((e) => e.dataset?.links !== undefined).flatMap((c) => c.all().filter((e) => e.tagName === "A"))
  .map((a) => [a.getAttribute("href"), squeeze(textOf(a.querySelector(".t"))), squeeze(textOf(a.querySelector(".d")))]);

// ---------------------------------------------------------------- HSA and FSA
const HSA = {
  empty: ["A health savings account (HSA) can cut your tax three ways", "With a high-deductible health plan, up to $4,400 can go in for 2026: no tax going in, while it grows, or when it pays medical bills."],
  family: ["A health savings account (HSA) could save you about $1,365 of tax this year", "That is with $4,400 put in for 2026, the most for one person, through a health plan that allows an HSA."],
  renterDebt: ["A health savings account (HSA) could save you about $865 of tax this year", "That is with $4,400 put in for 2026, the most for one person, through a health plan that allows an HSA."],
  retiredCouple: ["Once you're on Medicare you can't add to an HSA", "You can still spend what is in the account on medical bills, tax-free."],
};

test("HSA: the headline and the sentence under it, word for word, for each household; at most 40 words; nothing written", async () => {
  for (const [who, [title, lede]] of Object.entries(HSA)) {
    const d = await L.draw("taxes/hsa-fsa", who);
    assert.ok(!d.error, d.error);
    assert.equal(h1Of(d.root), title, who);
    assert.equal(ledeOf(d.root), lede, who);
    assert.ok(L.firstCard(d.root).words <= 40, `${who}: ${L.firstCard(d.root).words} words`);
    assert.equal(d.calls.update, 0, `${who}: drawing writes nothing`);
  }
});

test("HSA: on Medicare the hero is marked as a page that does not apply (S18); the other households keep a filled Save", async () => {
  const med = await L.draw("taxes/hsa-fsa", "retiredCouple");
  assert.equal(L.noFilledReason(med.root), "does-not-apply");
  for (const who of ["family", "renterDebt", "empty"]) assert.equal(L.noFilledReason((await L.draw("taxes/hsa-fsa", who)).root), null, who);
});

test("HSA: the FSA boxes say 'flexible spending account (FSA)', inside 'More details', not on the first view", async () => {
  for (const who of ["family", "renterDebt"]) {
    const shut = await L.draw("taxes/hsa-fsa", who);
    assert.doesNotMatch(seenText(shut.root), /flexible spending account \(FSA\) this year/, who);
    assert.doesNotMatch(textOf(shut.root), /FSA election/, who);
    const open = await L.draw("taxes/hsa-fsa", who, { boxes: true });
    const labels = open.root.all().filter((e) => e.tagName === "LABEL" || e.className === "label" || /\blabel\b/.test(e.className ?? "")).map((e) => squeeze(textOf(e)));
    const fsa = squeeze(textOf(open.root)).match(/[A-Za-z']* ?flexible spending account \(FSA\) this year/gi) ?? [];
    assert.ok(fsa.length >= 1, `${who}: ${labels.join(" | ")}`);
    // the family has two adults: each gets a box of their own, both spelled out
    if (who === "family") assert.equal(fsa.length, 2, fsa.join(" | "));
  }
});

test("HSA: each 'More on this' row names its page (S17)", async () => {
  const d = await L.draw("taxes/hsa-fsa", "empty");
  assert.deepEqual(linkRows(d.root), [
    ["#/insurance/health", "Which health plan costs least, with or without an HSA?", "Health plan compare"],
    ["#/investments/limits", "How much more can go into each account this year?", "Contribution limits"],
    ["#/taxes/federal", "What would I owe in April?", "Federal estimate"]]);
  assert.deepEqual(L.wayOn(d.root, { key: "taxes/hsa-fsa" }), []);
});

// ---------------------------------------------------------------- Capital gains
test("Capital gains: the tax-free room in plain words, with and without a sale; the Cost help says its words once", async () => {
  assert.equal(ledeOf((await L.draw("taxes/capital-gains", "retiredCouple")).root), "You could sell up to $78,180 of gain on things held over a year and pay no tax on it.");
  assert.equal(ledeOf((await L.draw("taxes/capital-gains", "renterDebt")).root), "You could sell up to $26,550 of gain on things held over a year and pay no tax on it.");
  const fam = await L.draw("taxes/capital-gains", "family");
  assert.equal(ledeOf(fam.root), "Your income already fills the tax-free room, so a gain this year pays 15% or more.");
  assert.match(textOf(fam.root), /Cost \(what you paid\)\s*\$?\s*fees included; the broker's statement calls it "cost basis"\./);
  assert.doesNotMatch(textOf(fam.root), /what you paid, fees included/);
  // with a sale, a household with room left
  const p = L.planOf("renterDebt"); p.taxes = { ...(p.taxes ?? {}), gains: [{ id: "g1", name: "Index fund", proceeds: 6000, basis: 4000, held: "long" }] };
  const r = await renderPage(new URL("../modules/taxes/capital-gains/view.js", import.meta.url).href, p, L.TODAY);
  const d = gainsOf(migrate(structuredClone(p)), { today: L.TODAY });
  assert.ok(d.zeroRoom > 0);
  assert.ok(ledeOf(r.root).endsWith(`${fmt.money(d.zeroRoom, "USD")} more gain on things held over a year would still be tax-free.`), ledeOf(r.root));
});

const withSale = () => { const p = migrate(familyPlan(L.TODAY)); p.taxes = { ...(p.taxes ?? {}), gains: [{ id: "g1", name: "Index fund", proceeds: 20000, basis: 12000, held: "long" }] }; return p; };
const whatIf = async () => {
  const r = await renderPage(new URL("../modules/taxes/capital-gains/view.js", import.meta.url).href, withSale(), L.TODAY);
  const box = r.root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "gain");
  const chip = (a) => r.root.all().find((e) => e.tagName === "BUTTON" && e.classList.contains("chip") && e.dataset.amount === String(a));
  const answer = r.root.all().find((e) => e.getAttribute?.("aria-live") === "polite");
  const said = () => squeeze(textOf(answer));
  const expect = (amount) => { const e = gainsOf(withSale(), { today: L.TODAY, extra: { amount, held: "long" } }).extra; return fmt.money(Math.max(0, e.tax), "USD"); };
  return { r, box, chip, answer, said, expect };
};

test("Capital gains: the what-if amount is a money box showing $10,000, a chip writes 10,000, and the answer stands 12px below", async () => {
  const w = await whatIf();
  assert.ok(w.box, "a money box named gain");
  assert.equal(w.box.value, "10,000");
  assert.equal(squeeze(textOf(w.box.parentNode)).replace(/\s/g, "") + w.box.value, "$10,000");
  assert.equal(w.answer.style.marginTop, "12px");
  w.chip(25000).click();
  assert.equal(w.box.value, "25,000");
  assert.equal(w.r.saved.length, 0, "the what-if saves nothing");
});

test("Capital gains: a chip, then the box, then a chip again keep the answer right (stress test x-3)", async () => {
  const w = await whatIf();
  w.chip(25000).click();
  assert.ok(w.said().startsWith(`${w.expect(25000)} Extra tax on a ${fmt.money(25000, "USD")} long-term gain`), w.said());
  w.box.value = "7,500"; w.box.dispatch("change");
  assert.ok(w.said().startsWith(`${w.expect(7500)} Extra tax on a ${fmt.money(7500, "USD")} long-term gain`), w.said());
  assert.match(w.said(), /\$7,500 long-term gain/);
  assert.equal(w.chip(25000).getAttribute("aria-pressed"), "false");
  w.box.value = ""; w.box.dispatch("change");
  // blank counts as 0: no extra sale, so no tiles and no chip lit
  assert.equal(w.said(), "");
  assert.ok([5000, 10000, 25000, 50000].every((a) => w.chip(a).getAttribute("aria-pressed") === "false"));
  w.chip(5000).click();
  assert.equal(w.box.value, "5,000");
  assert.ok(w.said().startsWith(`${w.expect(5000)} Extra tax on a ${fmt.money(5000, "USD")} long-term gain`), w.said());
  assert.equal(w.chip(5000).getAttribute("aria-pressed"), "true");
  assert.equal(w.r.saved.length, 0);
});

test("Capital gains: 'More on this', last, with two rows that name their pages (S17); none on the empty plan", async () => {
  for (const who of ["family", "retiredCouple"]) {
    const d = await L.draw("taxes/capital-gains", who);
    assert.deepEqual(linkRows(d.root), [
      ["#/investments/tax-lots", "Which shares should I sell first?", "Tax lots and harvesting"],
      ["#/taxes/federal", "What will I owe in April?", "Federal estimate"]], who);
    assert.equal(d.root.childNodes.at(-1).dataset?.links, "", `${who}: the links card comes last`);
    assert.deepEqual(L.wayOn(d.root, { key: "taxes/capital-gains" }), []);
    assert.equal(d.calls.update, 0);
  }
  assert.deepEqual(linkRows((await L.draw("taxes/capital-gains", "empty")).root), []);
});
