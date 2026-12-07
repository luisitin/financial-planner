// tests/ug-g2-withholding-hero.test.mjs -- usability batch ug/g2 (p9-withholding-hero-wall): Withholding check's first card
// says the change to ask for as one short headline, at most two short lines, one filled button and "Print what to write",
// and the year's figures as figures; the form's name and steps, how the estimate is worked out and "Type your pay stub
// figure" wait under "Make this exact". Every state of the page keeps a true headline. Invented households only (qa/).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement } from "../qa/fixtures/fake-dom.mjs";
import * as kit from "../core/ui/dom.js";
import * as fmtM from "../core/format.js";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { render } from "../modules/taxes/withholding/view.js";
import { compute } from "../modules/taxes/withholding/compute.js";

const T = "2026-11-13";
function page(plan0, today = T) {
  let plan = migrate(structuredClone(plan0));
  const s = { saved: [], root: null };
  const route = { group: "taxes", id: "withholding", rest: [], query: {} };
  const draw = () => {
    s.root = new FakeElement("main");
    render(s.root, { ui: kit, fmt: { ...fmtM, today: () => today }, plan, route,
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
const filled = (s) => all(s.root).filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className))) && !/secondary|chip|link|ghost|small|danger/.test(e.className) && !shut(e)).map((e) => seen(e));
const part = (s, id) => all(s.root).find((e) => e.tagName === "DETAILS" && e.dataset.part === id) ?? null;
const words = (t) => t.split(/\s+/).filter(Boolean).length;
const typed = (a, b) => { const p = familyPlan(T); p.taxes = { ...(p.taxes ?? {}), withholding: { self: { perPaycheck: a, period: "biweekly" }, partner: { perPaycheck: b, period: "biweekly" } } }; return p; };

test("family (estimated, owes): the change to ask for as the headline, two short lines, the figures, one filled button", () => {
  const s = page(familyPlan(T));
  // (ut-t7, p9-wh-headline: $1,752 is over half of each of Ana's paychecks, so the headline is the April bill and the extra moves to January)
  assert.match(h1(s), /^You would owe about \$[\d,]+ in April \(our estimate\)$/);
  assert.deepEqual(ledes(s).map((l) => l.replace(/\$[\d,]+/, "$X")), ["That would be $X more from each of Ana's three paychecks left, over half of each.", "From January, ask for about $X more a paycheck; pay this year's bill when you file."]);
  const t = seen(hero(s));
  assert.ok(words(t) <= 95, `${words(t)} words: ${t}`); // (ut-t7: was 70; the April bill's two lines and the quiet way to Estimated payments that must stand beside them)
  for (const label of ["Tax for the year", "Taken out by December", "Still to pay in April"]) assert.ok(t.includes(label), label);
  assert.ok(t.includes("our estimate"), "the reason to doubt the figure stays in sight (R9 row 5)"); // (ut-t7: said once, on the April headline)
  assert.ok(!/Step 4\(c\)|W-4 \(|Worked out from pay|Type your pay stub figure/.test(t), t);
  assert.deepEqual(filled(s), ["Get a new W-4 form ›"]);
  const pr = all(hero(s)).find((e) => e.tagName === "BUTTON" && seen(e) === "Print what to write");
  assert.ok(pr && /\bsecondary\b/.test(pr.className));
  // the headline's figure is compute's own, the April figure the estimate's balance
  const d = compute(migrate(familyPlan(T)), { today: T, estimates: true });
  assert.ok(t.includes(fmtM.money(d.estimate.suggestion.perPaycheck))); // (ut-t7: in the line under the April headline)
  assert.ok(t.includes(fmtM.money(d.estimate.balance).replace(/,/g, ",")));
});

test("Make this exact: shut, holds the worked-out line, the form's name in plain words and its step, and the pay stub figure; opening it writes nothing", () => {
  const s = page(familyPlan(T));
  const ex = part(s, "exact");
  assert.ok(ex && !isOpen(ex));
  assert.equal(seen(ex.childNodes.find((c) => c.tagName === "SUMMARY")), "Make this exact ›");
  const body = seen(ex.querySelector(".fold-body"));
  assert.match(body, /^Worked out from pay the way payroll does/);
  assert.ok(body.includes("The form your work uses to set this is called a W-4. To cover 2027, put about $203 in Step 4(c), \"extra withholding\", from January."), body); // (ut-t7: January's figure, the catch-up being too big)
  assert.ok(body.includes("Type your pay stub figure"));
  const before = JSON.stringify(s.plan());
  ex.open = true; ex.dispatch?.("toggle");
  assert.equal(s.saved.length, 0, "opening a part writes nothing");
  assert.equal(JSON.stringify(s.plan()), before);
  // the form's name is said in words once on the page (the parts' own "How this is worked out" aside)
  const said = all(s.root).filter((e) => e.tagName === "P").map(seen).filter((x) => /is called a W-4/.test(x));
  assert.equal(said.length, 1);
  // "Type your pay stub figure" is still a button (it opens the pay stub boxes in a browser: tests/ug-g2 walk); tapping it writes nothing
  const stub = all(ex).find((e) => e.tagName === "BUTTON" && seen(e) === "Type your pay stub figure");
  assert.ok(stub && /\bsecondary\b/.test(stub.className), "outlined");
  stub.click();
  assert.equal(s.saved.length, 0);
});

test("typed figures: a cut, about right and a bill each keep a true headline of their kind", () => {
  const cut = page(typed(600, 500));
  assert.match(h1(cut), /^Ana could take home about \$[\d,]+ more per paycheck$/);
  assert.equal(ledes(cut)[0], "Three paychecks are left this year.");
  assert.ok(seen(hero(cut)).includes("Back in April"));
  assert.ok(ledes(cut).length <= 2);
  const ok = page(typed(300, 250));
  assert.equal(h1(ok), "Your withholding is about right");
  assert.deepEqual(ledes(ok), ["Within a few hundred dollars either way: nothing to change."]);
  assert.equal(part(ok, "exact"), null, "nothing to make exact");
  const owe = page(typed(250, 200)); // (ut-t7: 200 and 150 now leave over half of Ana's paycheck to ask for: tests/ut-t7-withholding-answer.test.mjs)
  assert.match(h1(owe), /^Ask Ana's work to take out \$[\d,]+ more per paycheck$/);
  assert.ok(seen(hero(owe)).includes("Still to pay in April"));
  assert.ok(!seen(hero(owe)).includes("our estimate"), "typed figures are not ours");
});

test("no income, nothing typed and two returns keep their own first card", () => {
  const empty = page(emptyPlan());
  assert.equal(h1(empty), "Is enough tax taken out of your pay?");
  assert.deepEqual(filled(empty), ["Add your income"]);
  const ret = page(retiredCouplePlan(T));
  // (ut-t7, p9-wh-wrong-audience: the Federal estimate's question first, as chips; no filled button over it)
  assert.equal(h1(ret), "Has any tax been taken out of your income this year?");
  assert.ok(seen(hero(ret)).includes("Tax for the year"));
  assert.equal(filled(ret).length, 0);
  const mfs = familyPlan("2026-11-02"); mfs.household.filingStatus = "married_separate";
  const two = page(mfs, "2026-11-02");
  assert.match(h1(two), / would (owe about \$[\d,]+ in April|get about \$[\d,]+ back)/);
  assert.ok(seen(two.root).includes("Each return"));
  assert.ok(filled(two).length <= 1);
});

test("every invented household: one filled button at most, at most two lines, never undefined, never $0 withheld", async () => {
  const { ARCHETYPES } = await import("../qa/households/lib/catalog.mjs");
  for (const a of ARCHETYPES) {
    const s = page(a.build());
    const t = seen(hero(s));
    assert.ok(!/undefined|NaN|null/.test(t), `${a.id}: ${t}`);
    assert.ok(!/\$0 withheld/.test(t), a.id);
    assert.ok(filled(s).length <= 1, `${a.id}: ${filled(s)}`);
    assert.ok(ledes(s).length <= 2, `${a.id}: ${ledes(s)}`);
  }
});
