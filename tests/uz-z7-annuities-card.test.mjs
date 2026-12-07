// tests/uz-z7-annuities-card.test.mjs -- usability batch uz, track z7 (2026-11-26, p7-ann-result): each quote card leads with what
// the quote does in the page's own colour, names the share as Will the money last? does ("Paid by income", whole percents), keeps
// the bond comparison and the futures note one tap away in "How this is worked out", and says a save back at the top of the page.
import test from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";
import { render } from "../modules/retirement/annuities/view.js";
import { compute } from "../modules/retirement/annuities/compute.js";
import { chanceShown } from "../modules/scenarios/compare/compute.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";

const T = "2026-11-13", PATHS = 30;
FakeElement.prototype.reset ??= function () {};
FakeElement.prototype.scrollIntoView ??= function () {};
FakeElement.prototype.getBoundingClientRect ??= function () { return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }; };

function page(plan) {
  const st = { plan: migrate(plan), writes: 0 };
  const store = { get: () => st.plan, update: (fn) => { const c = structuredClone(st.plan); fn(c); st.plan = c; st.writes++; }, backend: () => "local", sandbox: () => true };
  const draw = async () => {
    const root = new FakeElement("main");
    render(root, { ui, fmt: { ...fmt, today: () => T }, plan: st.plan, store, route: { group: "retirement", id: "annuities", rest: [], query: {} }, computeRemote: async (k, p) => compute(st.plan, { ...p, paths: PATHS }) });
    await new Promise((r) => setTimeout(r, 0));
    return root;
  };
  return { st, draw };
}
const quote = (plan, extra = {}) => { plan.retirement = { ...(plan.retirement ?? {}), annuities: [{ id: "q1", name: "Quote 1", personId: plan.household.people[0].id, premium: 100000, monthly: 500, startAge: 65, ...extra }] }; return plan; };
const money = (n) => fmt.money(Math.round(n / 10) * 10, "USD");
const cardOf = (root, title) => root.all().find((e) => e.tagName === "SECTION" && e.classList.contains("card") && e.all().some((h) => h.tagName === "H2" && textOf(h) === title));
const hostOf = (root) => root.childNodes[0].childNodes[1];

test("a quote with its run: the card's first line says what is left at the end and the chance, built from compute; no amber or green verdict", async () => {
  const plan = quote(familyPlan(T));
  const root = await page(plan).draw();
  const d = compute(migrate(structuredClone(plan)), { today: T, paths: PATHS }), q = d.quotes[0];
  const bs = chanceShown(d.base.chance, null, null), ws = chanceShown(d.base.chance, q.withIt.chance, null);
  const want = `With it, about ${money(q.withIt.endReal)} is left at the end instead of ${money(d.base.endReal)}, in today's dollars; the chance the money lasts ${bs.text === ws.text ? `stays ${bs.text}` : `goes from ${bs.text} to ${ws.text}`}.`;
  const card = cardOf(root, "Quote 1");
  const ps = card.all().filter((e) => e.tagName === "P").map(textOf);
  assert.equal(ps[0], want);
  assert.match(ps[1], /^\$100,000 now for \$500 a month from /, "then the quote itself");
  assert.equal(root.all().filter((e) => e.classList?.contains("an-v")).length, 0, "no amber or green verdict line");
  assert.ok(!card.all().some((e) => e.className?.includes?.("notice")), "no notice on a quote that ran");
  // the share, named and rounded as Will the money last? does
  const row = card.all().find((e) => e.tagName === "LI" && textOf(e).startsWith("Paid by income"));
  assert.equal(textOf(row).replace(/\s+/g, " "), `Paid by income ${fmt.pct(q.floorBefore, 0)} ${fmt.pct(q.floorAfter, 0)}`);
  assert.ok(!/Guaranteed income covers|\d\.\d%/.test(textOf(row)));
  assert.match(textOf(card), /Paid by income: what comes in that year \(Social Security, pensions, annuities, any pay\) against its spending and health insurance, as Will the money last\? counts it\. Today's dollars\./);
});

test("a quote dearer than the savings keeps its warning and draws no first line", async () => {
  const root = await page(quote(renterDebtPlan(), { premium: 5e7 })).draw();
  const card = cardOf(root, "Quote 1");
  assert.ok(card.all().some((e) => e.className?.includes?.("notice") && /so the plan cannot pay for it today/.test(textOf(e))));
  assert.ok(!/With it, about/.test(textOf(card)));
});

test("'How this is worked out' holds the bond line in neutral words, the futures note and the tax note; shut; absent with no quote", async () => {
  const plan = quote(familyPlan(T));
  const root = await page(plan).draw();
  const d = compute(migrate(structuredClone(plan)), { today: T, paths: PATHS }), q = d.quotes[0];
  const how = root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "how");
  assert.ok(how && !how.hasAttribute("open"));
  assert.equal(textOf(how.all().find((e) => e.classList?.contains("fold-title"))), "How this is worked out");
  assert.equal(textOf(how.all().find((e) => e.classList?.contains("fold-status"))), "1 quote");
  const t = textOf(how);
  assert.ok(q.ladderSaving < 0);
  assert.ok(t.includes(`Bonds paying the same until ${q.endAge} would cost ${money(q.ladderCost)}, ${money(-q.ladderSaving)} less than this quote; the quote's extra buys payments after ${q.endAge}, for life.`));
  assert.match(t, /Both chances are tried on the same 300 pretend futures and rounded to the nearest 5/);
  assert.match(t, /inside an IRA it is all taxed\. The plan taxes all of it, to be safe\./);
  assert.equal(how.all().filter((e) => (e.tagName === "BUTTON" && !e.className.includes("secondary")) || e.className?.includes?.("notice")).length, 0, "nothing filled and no notice inside");
  // "Good to know" keeps the what-if bullet in sight; its tax bullet is in the part
  const good = cardOf(root, "Good to know");
  assert.match(textOf(good), /A quote here is a what-if: the plan only counts an annuity you have bought/);
  assert.ok(!/The plan taxes all of it/.test(textOf(good)));
  assert.ok(!good.all().some((e) => e.tagName === "A"), "no hand-drawn buttons");
  // no quote: no part, all four bullets
  const none = await page(familyPlan(T)).draw();
  assert.ok(!none.all().some((e) => e.dataset?.part === "how"));
  assert.equal(cardOf(none, "Good to know").all().filter((e) => e.tagName === "LI").length, 4);
});

test("'More on this' is last, two questions with their pages' names", async () => {
  const root = await page(quote(familyPlan(T))).draw();
  const host = hostOf(root);
  const last = host.childNodes.at(-1);
  assert.ok(last.dataset?.links !== undefined);
  assert.deepEqual(last.all().filter((e) => e.tagName === "A").map((a) => [a.getAttribute("href"), textOf(a).replace(/\s*›$/, "")]), [
    ["#/retirement/pensions", "Where do I add one I bought? Pensions"],
    ["#/retirement/monte-carlo", "What is the chance the money lasts? Chance the money lasts"]]);
});

test("the green line stands first on the page after a save and says the figures back; an edit too", async () => {
  const p = page(familyPlan(T));
  let root = await p.draw();
  const box = (name) => root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === name);
  box("premium").value = "100000"; box("monthly").value = "500";
  root.all().find((e) => e.tagName === "FORM").dispatch("submit");
  root = await p.draw();
  assert.equal(textOf(hostOf(root).childNodes[0]), "Quote 1 added: $100,000 for $500 a month.");
  assert.ok(hostOf(root).childNodes[0].all().some((e) => e.className?.includes?.("notice") && e.className.includes("ok")));
  // edit it: the line says the new figures
  root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Edit").click();
  root.all().find((e) => e.tagName === "INPUT" && e.getAttribute("name") === "monthly").value = "550";
  root.all().find((e) => e.tagName === "FORM").dispatch("submit");
  root = await p.draw();
  assert.equal(textOf(hostOf(root).childNodes[0]), "Quote 1 saved: $100,000 for $550 a month.");
  assert.equal(p.st.writes, 2);
});
