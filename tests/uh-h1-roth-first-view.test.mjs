// tests/uh-h1-roth-first-view.test.mjs -- usability review p8-roth-first-view-dense (2026-11-26): Roth conversions opens on
// the answer in one sentence and its one filled button; the page's givens (today's dollars, the plan's flat rate, the extra tax
// on investment earnings, spending as today, Social Security already paid) are one quiet part, "What this assumes"; a note that
// says something is not counted stays in sight (docs/OPTIONAL.md R9 #5). Only the words and their places moved: the figures
// are the page's own (compute.js is untouched). Invented households only (qa/fixtures).
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { migrate } from "../core/schema/migrate.js";
import { compute } from "../modules/retirement/roth-conversions/compute.js";

const VIEW = new URL("../modules/retirement/roth-conversions/view.js", import.meta.url).href;
const DAY = "2026-11-26";
const hero = (root) => root.all().find((e) => e.tagName === "SECTION" && /\bhero\b/.test(e.className));
const partOf = (root, id) => root.all().find((e) => e.tagName === "DETAILS" && e.dataset.part === id);
const filled = (root) => root.all().filter((e) => e.tagName === "BUTTON" && !/\b(secondary|chip)\b/.test(e.className));
// everything a person sees before any part is opened
const outside = (n) => (n.tagName === "DETAILS" ? "" : n.childNodes.map((c) => (c.tagName ? outside(c) : c.textContent)).join(" "));
const noSocialSecurity = () => { const p = retiredCouplePlan(); p.income = (p.income ?? []).filter((x) => !/social/i.test(`${x.type} ${x.name}`)); return p; };

test("the invented retired couple: the answer is one sentence with the page's own figures, then one short line and one filled button", async () => {
  const d = compute(migrate(retiredCouplePlan()), { today: DAY });
  const best = d.options.find((o) => o.best);
  assert.equal(d.verdict, "helps");
  const gain = Math.round(best.endAfterTaxReal - d.none.endAfterTaxReal).toLocaleString("en-US");
  const { root } = await renderPage(VIEW, retiredCouplePlan(), DAY);
  const h = hero(root);
  const ps = h.all().filter((e) => e.tagName === "P").map((p) => p.textContent);
  // j3-21, j3-22 (uv/v2): the gain is the heading, to the nearest $100 (the row keeps $18,261); the move opens the line under it
  assert.equal(h.all().find((e) => e.tagName === "H1").textContent, "Moving money to a Roth could leave you about $18,300 better off");
  assert.equal(ps[0], "Move about $183,600 to a Roth in 2026.");
  assert.equal(gain, "18,261", "the figure the reviewer read, unchanged");
  assert.equal(ps[1], "You pay tax on each move now, at no more than 22% (a little more in some years), and never again.");
  assert.equal(ps.length, 2, "nothing else in the answer");
  const f = filled(root);
  assert.deepEqual(f.map((b) => b.textContent), ["Move money up to the 22% tax rate"], "one filled button on the page, the existing one");
  assert.ok(h.contains ? h.contains(f[0]) : h.all().includes(f[0]));
});

test("the two blue boxes and the three small lines are one shut part, \"What this assumes\", that says how many notes it holds", async () => {
  const { root } = await renderPage(VIEW, retiredCouplePlan(), DAY);
  assert.equal(root.all().filter((e) => /\bnotice\b/.test(e.className)).length, 0, "no notice between the answer and the choices");
  const a = partOf(root, "assume");
  assert.ok(a && !a.hasAttribute("open"), "shut");
  assert.equal(a.dataset.kind, "item", "named for what it holds");
  assert.equal(a.querySelector(".fold-title").textContent, "What this assumes");
  assert.equal(a.querySelector(".fold-status").textContent, "4 notes");
  const t = textOf(a);
  for (const words of [/Amounts are in today's dollars\./, /your plan uses a flat 15% tax rate until you turn conversions on\./,
    /Each move is taxed at no more than 22%, or a little more in years it also raises the tax on your investment earnings\./,
    /Retirement spending is set to what you spend today; change it under Retirement settings on Will the money last\?/,
    /Social Security already paid, from the Income page: /]) assert.match(t, words);
  // the choices follow the answer: the card comes before the part
  const kids = root.children.map((e) => e.dataset?.part ?? (/\bhero\b/.test(e.className) ? "hero" : e.children.find((k) => k.tagName === "H2")?.textContent ?? e.tagName));
  assert.ok(kids.indexOf("How much to convert") > kids.indexOf("hero") && kids.indexOf("How much to convert") < kids.indexOf("assume"), kids.join(" | "));
  const first = outside(root).replace(/\s+/g, " ");
  assert.ok(!/A Roth conversion moves money/.test(first), "what a Roth is is said once, under the answer");
});

test("opening \"What this assumes\" writes nothing to the plan", async () => {
  const r = await renderPage(VIEW, retiredCouplePlan(), DAY);
  const a = partOf(r.root, "assume");
  a.setAttribute("open", "");
  a.dispatch("toggle");
  a.querySelector("summary").dispatch("click", { isTrusted: true });
  await new Promise((ok) => setTimeout(ok, 5));
  assert.equal(r.saved.length, 0);
});

test("a note that says something is not counted stays in sight; the answer keeps its kind", async () => {
  const { root } = await renderPage(VIEW, noSocialSecurity(), DAY);
  const n = root.all().filter((e) => /\bnotice\b/.test(e.className)).map((e) => e.textContent);
  assert.ok(n.some((t) => /No Social Security estimate yet/.test(t)), n.join(" | "));
  const a = partOf(root, "assume");
  assert.ok(a && !/No Social Security estimate yet/.test(textOf(a)), "not also in the part");
  const ps = hero(root).all().filter((e) => e.tagName === "P").map((x) => x.textContent);
  // j3-21 (uv/v2): "little difference" is the heading; the figure and the move under it, the rate said short (kit j59)
  assert.match(ps[0], /^About \$[\d,]+00 more at the end, after tax, from moving about \$[\d,]+00 to a Roth in 2026\.$/);
  assert.match(ps[1], /^Each move is taxed now, at no more than 22%, and never again\.$/);
});

test("Use this: the tap saves, confirms in green, and the redrawn answer says the plan already does it, with no button", async () => {
  const r = await renderPage(VIEW, retiredCouplePlan(), DAY);
  filled(r.root)[0].click();
  assert.equal(r.saved.length, 1);
  const p = r.saved[0];
  assert.deepEqual([p.retirement.rothConversion.on, p.retirement.rothConversion.fillRate, p.retirement.taxMode], [true, 0.22, "brackets"]);
  const after = await renderPage(VIEW, p, DAY);
  const ok = after.root.all().find((e) => /\bnotice\b/.test(e.className) && /\bok\b/.test(e.className));
  assert.match(ok?.textContent ?? "", /^Done: your plan now converts at the 22% rate/);
  const ps = hero(after.root).all().filter((e) => e.tagName === "P").map((x) => x.textContent);
  assert.equal(ps[0], "Move about $183,600 to a Roth in 2026.");   // j3-21 (uv/v2): the gain is the heading now

  assert.ok(ps.includes("Your plan already does this."), ps.join(" | "));
  assert.equal(filled(after.root).length, 0, "nothing left to press: the plan already uses the best");
  // the other ways stay one tap away, with their own outlined buttons
  assert.ok(after.root.all().some((e) => e.tagName === "BUTTON" && e.textContent === "Use this one"));
});

test("every state of the page keeps a headline of its own kind (a lede in the answer)", async () => {
  const rc = await import("../qa/fixtures/retiree-cases.mjs");
  const plans = { retiredCouple: retiredCouplePlan(), noSocialSecurity: noSocialSecurity(), ...Object.fromEntries(["bridgeCouple", "fullBracketRetiree", "taxedDrawRetiree", "earlyRetiree", "youngerOwnerCouple"].map((k) => [k, rc[k]()])) };
  for (const [name, plan] of Object.entries(plans)) {
    const { root } = await renderPage(VIEW, plan, "2026-11-06");
    const lede = hero(root)?.all().find((e) => e.tagName === "P" && /\blede\b/.test(e.className));
    assert.ok(lede && lede.textContent.length > 20, `${name}: ${textOf(root).slice(0, 200)}`);
  }
});
