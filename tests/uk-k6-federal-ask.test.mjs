// tests/uk-k6-federal-ask.test.mjs -- usability job uk/k6 (2026-12-06; p9-overdue-on-nothing, p9-hero-density-everywhere,
// p9-federal-empty-folds): the Federal estimate asks Estimated payments' question on the same condition (its compute's
// asksFirst) before it says "overdue"; "No, none" saves what that page saves, with Undo; one idea under every headline; no
// rows that hold nothing before there is an income. Drawn with the invented households of qa/.
import test from "node:test";
import assert from "node:assert/strict";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { freelancerPlan } from "../qa/fixtures/round8-households.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { ASK } from "../modules/taxes/estimated/view.js";
import { ASK_LEDE } from "../modules/taxes/federal/view.js";

const T = "2026-11-26";
const FED = new URL("../modules/taxes/federal/view.js", import.meta.url).href;
const EST = new URL("../modules/taxes/estimated/view.js", import.meta.url).href;
const ACCUSE = /\b(overdue|behind|late)\b/i;
const head = (r) => textOf(r.root.querySelector("h1"));
const lede = (r) => textOf(r.root.querySelector(".lede"));
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const btn = (r, t) => r.root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === t);
const parts = (r) => r.root.all().filter((e) => e.tagName === "DETAILS" && e.dataset?.part !== undefined);
const filled = (r) => r.root.all().filter((e) => !e.closest("details") && ((e.tagName === "A" && e.classList.contains("btn") && !e.classList.contains("secondary")) || (e.tagName === "BUTTON" && !e.classList.contains("secondary") && !e.classList.contains("chip"))));
const saidNone = (p) => { p.taxes = p.taxes ?? {}; p.taxes.thisYear = { ...(p.taxes.thisYear ?? {}), withheld: 0, withheldTyped: true }; return p; };
// a green line an earlier save left for the next draw is said there: draw once to clear it
const fresh = async (url, plan) => { await renderPage(url, migrate(emptyPlan()), T); return renderPage(url, plan, T); };

test("the two pages never disagree: one asking while the other says overdue or behind (retired couple, freelancer, after 'No, none')", async () => {
  for (const [name, mk] of [["retired couple", () => migrate(retiredCouplePlan(T))], ["freelancer", () => migrate(freelancerPlan())], ["retired couple, said none", () => saidNone(migrate(retiredCouplePlan(T)))]]) {
    const f = await fresh(FED, mk()), e = await fresh(EST, mk());
    const fAsks = head(f) === ASK, eAsks = head(e) === ASK;
    assert.equal(fAsks, eAsks, `${name}: Federal "${head(f)}" / Estimated "${head(e)}"`);
    if (fAsks) {
      assert.doesNotMatch(textOf(f.root), ACCUSE, `${name}: the Federal estimate accuses while it asks`);
      assert.doesNotMatch(textOf(e.root.querySelector("h1")), ACCUSE);
    }
  }
  // the retired couple asks on both; the freelancer (self-employment: nothing is taken out of it) is told on both
  assert.equal(head(await fresh(FED, migrate(retiredCouplePlan(T)))), ASK);
  assert.equal(head(await fresh(FED, migrate(freelancerPlan()))), "$6,731 of tax is overdue now");
});

test("asking: the question, why in one idea, two chips, no filled button over it; 'Yes, I'll type it' writes nothing", async () => {
  const r = await fresh(FED, migrate(retiredCouplePlan(T)));
  assert.equal(head(r), ASK);
  assert.equal(lede(r), ASK_LEDE);
  const chips = r.root.all().filter((e) => e.classList?.contains("chip")).map(textOf);
  assert.deepEqual(chips, ["Yes, I'll type it", "No, none"]);
  assert.deepEqual(filled(r), [], "no filled button over a question");
  btn(r, "Yes, I'll type it").click();
  assert.equal(r.saved.length, 0, "opening the box writes nothing");
  // the part keeps its name and its box (the guide's steps name them)
  const fig = parts(r).find((x) => x.dataset.part === "figures");
  assert.match(textOf(fig), /^Figures the plan cannot see/);
  assert.match(textOf(fig), /Federal tax withheld so far/);
  assert.ok(fig.all().some((e) => e.tagName === "BUTTON" && textOf(e) === "Save figures"));
  // shut parts opened and closed write nothing either
  for (const d of parts(r)) { d.setAttribute("open", ""); d.removeAttribute("open"); }
  assert.equal(r.saved.length, 0);
});

test("'No, none' saves exactly what Estimated payments saves; the green line names the new answer and Undo puts it back", async () => {
  const plan = migrate(retiredCouplePlan(T));
  const f = await fresh(FED, structuredClone(plan)), e = await fresh(EST, structuredClone(plan));
  btn(f, "No, none").click(); btn(e, "No, none").click();
  assert.equal(f.saved.length, 1);
  assert.deepEqual(f.saved[0], e.saved[0]);
  const after = await renderPage(FED, f.saved[0], T);
  assert.equal(head(after), "$1,241 of tax is overdue now");
  const green = after.root.querySelectorAll(".notice.ok");
  assert.equal(green.length, 1);
  assert.equal(textOf(green[0]), "Saved: nothing withheld this year. $1,241 of tax is overdue now. Undo");
  green[0].all().find((x) => x.tagName === "BUTTON" && textOf(x) === "Undo").click();
  assert.deepEqual(after.saved[0], plan, "Undo puts the year's figures back as they were");
  const back = await renderPage(FED, after.saved[0], T);
  assert.equal(head(back), ASK);
  assert.equal(textOf(back.root.querySelector(".notice.ok")), "Undone: the page asks again whether tax was taken out.");
  // said as the person's answer in the working, never "you have not entered"
  const how = parts(after).find((x) => x.dataset.part === "how");
  assert.ok(textOf(how).includes("About $1,839 of federal tax for 2026. You said no tax is taken out, and you have not entered any estimated payments yet."), textOf(how).slice(0, 300));
});

test("one idea of about 25 words under every headline; the rest at the top of 'How this is worked out'", async () => {
  for (const p of [migrate(retiredCouplePlan(T)), saidNone(migrate(retiredCouplePlan(T))), migrate(freelancerPlan()), familyPlan(T), emptyPlan()]) {
    const r = await fresh(FED, p);
    assert.ok(words(lede(r)) <= 28, `${words(lede(r))} words: ${lede(r)}`);
  }
  const fl = await fresh(FED, migrate(freelancerPlan()));
  assert.equal(lede(fl), "You still owe about $11,898: $6,731 is overdue now, $3,577 is due by 1/15/2027, and the rest when you file.");
  const how = parts(fl).find((x) => x.dataset.part === "how");
  assert.ok(!how.hasAttribute("open"));
  assert.match(textOf(how), /^How this is worked out \d+ steps › About \$15,898 of federal tax for 2026\. No tax is taken out of your pay\. You have paid \$4,000 in estimates so far\./);
});

test("no income yet: one filled 'Show my tax', the Income page as a quiet link, no rows that hold nothing", async () => {
  const r = await fresh(FED, emptyPlan());
  assert.deepEqual(filled(r).map(textOf), ["Show my tax"]);
  const link = r.root.all().find((e) => e.tagName === "A" && e.getAttribute("href") === "#/cashflow/income");
  assert.ok(link && !link.classList.contains("btn"), "a quiet link, not a button");
  assert.deepEqual(parts(r).map((x) => x.dataset.part), ["how"]);
  // a step of the tax guide still finds "Figures the plan cannot see"
  const g = await renderPage(FED, emptyPlan(), T, { route: { rest: [], query: { guide: "plan" } } });
  assert.ok(parts(g).some((x) => x.dataset.part === "figures"));
  // something set in a part keeps its row
  const y = emptyPlan(); y.taxes = { ...(y.taxes ?? {}), blind: 1 };
  assert.ok(parts(await fresh(FED, y)).some((x) => x.dataset.part === "year"));
});
