// tests/um-m5-estate-forms.test.mjs -- usability batch um, track m5 (p10-05, p10-10, p10-15): Gifting, Digital assets and
// Expected inheritance open on a short first card and their add form, not on paragraphs. Each page is drawn on the fake DOM
// with the invented family (qa/fixtures) and the empty plan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { render as giftingView } from "../modules/estate/gifting/view.js";
import { compute as gifting } from "../modules/estate/gifting/compute.js";
import { compute as inheritance } from "../modules/estate/inheritance/compute.js";

FakeElement.prototype.reset ??= function () {};
const TODAY = "2026-11-26";
const all = (el) => [el, ...el.all()];
/** The words a person sees without opening anything (a shut part or line shows only its summary). */
function seen(el) {
  const walk = (n) => (n.data !== undefined ? n.data : n.hidden ? "" : n.tagName === "DETAILS" && !n.hasAttribute("open") ? walk(n.childNodes.find((c) => c.tagName === "SUMMARY") ?? { data: "" }) : n.tagName === "STYLE" || n.tagName === "OPTION" ? "" : n.childNodes.map(walk).join(" "));
  return walk(el).replace(/\s+/g, " ").trim();
}
const words = (t) => t.split(" ").filter((w) => /[A-Za-z0-9]/.test(w)).length;
/** The boxes of the first form that sit outside every shut section. */
const openBoxes = (root) => { const form = all(root).find((e) => e.tagName === "FORM"); return all(form).filter((e) => ["INPUT", "SELECT", "TEXTAREA"].includes(e.tagName) && !e.closest("details")).map((e) => e.getAttribute("name")); };
const moreBoxes = (root) => { const form = all(root).find((e) => e.tagName === "FORM"); return all(form).filter((e) => ["INPUT", "SELECT", "TEXTAREA"].includes(e.tagName) && e.closest("details")).map((e) => e.getAttribute("name")); };
function draw(view, plan0, id) {
  let p = migrate(structuredClone(plan0));
  const saved = [];
  let root;
  const go = () => { root = new FakeElement("main"); view(root, { ui, fmt: { ...fmt, today: () => TODAY }, plan: p, route: { group: "estate", id, rest: [], query: {} }, module: { group: "estate", id },
    computeRemote: (key, prm) => ({ then: (ok) => ok(inheritance(p, prm)) }),   // Expected inheritance's answer, at once
    store: { get: () => p, update: (fn) => { const d = structuredClone(p); fn(d); saved.push(d); p = d; go(); } }, redraw: go }); };
  go();
  return { root: () => root, saved, plan: () => p };
}
const money = (n) => fmt.money(n, "USD");

// ---------------------------------------------------------------- Gifting
test("Gifting, nothing on file: a heading, one sentence with the yearly amounts from compute.js, the rules one tap away", () => {
  const plan = familyPlan(TODAY); plan.estate.gifts = [];
  const pg = draw(giftingView, plan, "gifting");
  const d = gifting(migrate(structuredClone(plan)), { today: TODAY });
  const t = seen(pg.root());
  assert.ok(t.startsWith(`Giving while you are alive In ${d.year} each of you can give ${money(d.annualExclusion)} to as many people as you like (${money(d.annualExclusion * 2)} together), with no tax and no paperwork.`), t.slice(0, 200));
  assert.ok(!t.includes("Form 709") && !t.includes("tuition") && !t.includes("529 college plan can"), "the rules wait in their part");
  const rules = all(pg.root()).find((e) => e.tagName === "DETAILS" && e.dataset.part === "rules");
  assert.ok(rules && !rules.hasAttribute("open"));
  assert.equal(textOf(rules.querySelector(".fold-title")), "Bigger gifts and school bills");
  assert.equal(textOf(rules.querySelector(".fold-status")), "3 rules");
  const inside = textOf(rules);
  // no advice lost: the gift tax return, the lifetime exemption, school and medical bills and the 529 front-load, word for word
  assert.ok(inside.includes(`Above that you file a gift tax return (Form 709), but you owe no tax: the extra only uses up part of your ${money(d.lifetimeExclusion)} lifetime exemption.`));
  assert.match(inside, /School tuition and medical bills paid straight to the school or the hospital do not count at all\./);
  assert.ok(inside.includes(`A 529 college plan can take 5 years of gifts at once: up to ${money(d.superfund.perGiver)} from one giver, ${money(d.superfund.couple)} from a couple, per child, counted as one-fifth each year.`));
  // the form open at its first four boxes, the filled Add under them; what it is, the 529 tick and the notes under More details (optional)
  assert.deepEqual(openBoxes(pg.root()), ["to", "amount", "year", "from"]);
  assert.deepEqual(moreBoxes(pg.root()), ["kind", "superfund", "notes"]);
  const more = all(pg.root()).find((e) => e.tagName === "DETAILS" && /form-more/.test(e.className));
  assert.ok(!more.hasAttribute("open"), "a new gift's Money does not open the line by itself");
  assert.ok(all(pg.root()).some((e) => e.tagName === "BUTTON" && textOf(e) === "Add gift"));
  assert.ok(words(t) < 130, `${words(t)} words on the first view (130 before)`);
});

test("Gifting, one person on the plan: the sentence says the amount for one giver", () => {
  const pg = draw(giftingView, emptyPlan(), "gifting");
  const d = gifting(migrate(emptyPlan()), { today: TODAY });
  assert.ok(seen(pg.root()).includes(`In ${d.year} you can give ${money(d.annualExclusion)} to as many people as you like, with no tax and no paperwork.`));
});

test("Gifting, with gifts: the list leads, the form waits behind + Add another gift, the rules card comes after it", () => {
  const plan = familyPlan(TODAY); plan.estate.gifts = [{ id: "gf1", to: "Cy", amount: 5000, year: 2026, from: plan.household.people[0].id, kind: "cash" }];
  const pg = draw(giftingView, plan, "gifting");
  const t = seen(pg.root());
  assert.ok(t.indexOf("Your gifts") < t.indexOf("+ Add another gift") && t.indexOf("+ Add another gift") < t.indexOf("with no tax and no paperwork"), t);
  assert.ok(!all(pg.root()).some((e) => e.tagName === "FORM"));
  // a 529 gift spread over five years opens its form with the tick in sight
  const sf = familyPlan(TODAY); sf.estate.gifts = [{ id: "gf2", to: "Cy", amount: 60000, year: 2026, from: sf.household.people[0].id, kind: "529", superfund: true }];
  const p2 = draw(giftingView, sf, "gifting");
  all(p2.root()).find((e) => e.tagName === "LI" && /Cy/.test(textOf(e))).dispatch("click");
  const more = all(p2.root()).find((e) => e.tagName === "DETAILS" && /form-more/.test(e.className));
  assert.ok(more && more.hasAttribute("open"), "the 529 tick is not hidden on a gift that has it");
});
