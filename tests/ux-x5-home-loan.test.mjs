// tests/ux-x5-home-loan.test.mjs -- batch ux, track x5 (p4-refi-default-term, p4-refi-figures-ghost, p4-mortgage-headline-static,
// kit j66): Refinance compares like with like first (the term box starts at the years left), Mortgage's what-if is the page's one
// step and says its answer in the hero, What lenders see draws its next step filled. Drawn for the invented households of qa/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { textOf, renderPage } from "../qa/fixtures/fake-dom.mjs";
import * as L from "../qa/first-view-lib.mjs";
import * as fmt from "../core/format.js";
import { sameEndYears, compute as refiOf } from "../modules/debt/refinance/compute.js";
import { bothSides, headline } from "../modules/debt/refinance/view.js";

await L.loadApp();
const T = L.TODAY;   // 2026-11-13
const REFI = new URL("../modules/debt/refinance/view.js", import.meta.url).href;
const hero = (root) => root.all().find((e) => String(e.className).includes("hero"));
const h1 = (root) => textOf(hero(root).all().find((e) => e.tagName === "H1"));
const box = (root, name) => root.all().find((e) => e.getAttribute?.("name") === name);
const filled = (root) => root.all().filter((e) => L.isFilled(e) && !L.unseen(e)).map((e) => textOf(e));

test("sameEndYears: the months left in whole years, 1 to 40; not known: 30", () => {
  assert.equal(sameEndYears(230), 19);   // 19 years 2 months left
  assert.equal(sameEndYears(NaN), 30);
  assert.equal(sameEndYears(600), 40);
  assert.equal(sameEndYears(5), 1);
  assert.equal(sameEndYears(0), 30);
  assert.equal(sameEndYears(Infinity), 30);
});

test("Refinance, family: the term box starts at the years left and says what 30 would do; Compare as drawn saves 19 and the hero says its figures", async () => {
  const d = await L.draw("debt/refinance", "family");
  assert.ok(!d.error, d.error);
  assert.equal(box(d.root, "termYears").value, "19");
  assert.match(textOf(hero(d.root)), /^Refinance Your mortgage: \$265,000 at 6\.25%, \$1,980 a month, 19 years 2 months left\. Type an offer below\.$/);
  assert.match(textOf(d.root), /New term in years your loan has 19 years 2 months left; 19 years keeps about the same end date, 30 years lowers the payment but usually costs more interest/);
  assert.equal(d.calls.update, 0, "drawing writes nothing");
  const rate = box(d.root, "rate"); rate.value = "5.5"; rate.dispatch("input"); rate.dispatch("change");
  rate.closest("form").dispatch("submit");
  assert.equal(d.calls.update, 1);
  const saved = JSON.parse(d.calls.saved[0]);
  assert.equal(saved.debtPlan.refinance.termYears, 19);
  assert.equal(saved.debtPlan.refinance.rate, 0.055);
  // the hero reads what the refinance compute gives at 19 years
  const x = refiOf(saved, { today: T });
  assert.equal(x.offer.termYears, 19);
  const both = bothSides(x, fmt, "USD");
  assert.equal(both.costsMore, false, "at the same end date the whole loan costs less");
  const pg = await renderPage(REFI, saved, T);
  assert.equal(h1(pg.root), headline(x, fmt, "USD"));
  assert.equal(textOf(hero(pg.root).all().find((e) => e.className === "lede")), both.text);
  assert.match(both.text, /^\$\d[\d,]* less a month and \$\d[\d,]* less interest over the whole loan\.$/);
  // closing costs left blank: the tile says where to type them
  assert.match(pg.text(), /Not known yet Costs paid back in Type the closing costs in “The figures” below to see when they are paid back\./);
});

test("Mortgage, family: one filled button, 'Try paying a little extra'; a tap brings the box up and writes nothing; typing 200 says the date in the hero", async () => {
  const d = await L.draw("debt/mortgage", "family");
  assert.ok(!d.error, d.error);
  assert.deepEqual(filled(d.root), ["Try paying a little extra"]);
  const top = h1(d.root);
  assert.equal(top, "Paid off in January 2046");
  const extra = box(d.root, "extra");
  let focused = null, scrolled = null;
  extra.focus = (o) => { focused = o; };
  const card = extra.closest(".card");
  assert.equal(textOf(card.querySelector("h2")), "What if I pay more?");
  card.scrollIntoView = (o) => { scrolled = o; };
  d.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Try paying a little extra").click();
  assert.deepEqual(focused, { preventScroll: true });
  assert.deepEqual(scrolled, { block: "center" });
  assert.equal(d.calls.update, 0, "the button writes nothing");
  assert.match(textOf(d.root), /What if I pay more\? Extra each month \$ on top of the required payment\. A what-if only: nothing is saved here; the extra you really pay is set on Debts\./);
  const line = d.root.all().find((e) => e.dataset?.extraLine !== undefined);
  assert.equal(line.hidden, true);
  extra.value = "200"; extra.dispatch("input");
  assert.equal(line.hidden, false);
  assert.match(textOf(line), /^With \$200 more a month: paid off in [A-Z][a-z]+ \d{4}\.$/);
  assert.equal(line.closest(".hero"), hero(d.root), "the line is in the hero");
  assert.equal(h1(d.root), top, "the headline stays what is true if nothing changes");
  extra.value = ""; extra.dispatch("input");
  assert.equal(line.hidden, true);
  assert.equal(textOf(line), "");
  assert.equal(d.calls.update, 0, "typing writes nothing");
});

test("Mortgage and Refinance for a renter: the hero is marked as a page that does not apply; the empty plan keeps its filled Add your mortgage", async () => {
  for (const key of ["debt/mortgage", "debt/refinance"]) {
    const r = await L.draw(key, "renterDebt");
    assert.equal(L.noFilledReason(r.root), "does-not-apply", key);
    assert.deepEqual(filled(r.root), [], key);
    for (const who of ["empty", "retiredCouple"]) {
      const e = await L.draw(key, who);
      assert.equal(L.noFilledReason(e.root), null, `${key} ${who}`);
      assert.deepEqual(filled(e.root), ["Add your mortgage"], `${key} ${who}`);
    }
  }
});

test("What lenders see: one filled button, the next step", async () => {
  for (const [who, want] of [["family", ["Open my payoff plan"]], ["renterDebt", ["Open my payoff plan"]], ["retiredCouple", ["Add your debts"]], ["empty", ["Add your income"]]]) {
    const d = await L.draw("debt/ratios", who);
    assert.ok(!d.error, d.error);
    assert.deepEqual(filled(d.root), want, who);
  }
  const r = await L.draw("debt/ratios", "renterDebt");
  assert.match(h1(r.root), /^Lenders would see 85% of your card limits in use: hurts a lot$/);
  const e = await L.draw("debt/ratios", "empty");
  assert.ok(e.root.all().some((x) => x.tagName === "A" && x.className === "btn secondary" && textOf(x) === "Add your debts"), "Add your debts stays outlined beside Add your income");
});
