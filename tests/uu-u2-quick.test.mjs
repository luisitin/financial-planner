// tests/uu-u2-quick.test.mjs -- Quick answers after the owner's usability review (2026-11-26, track uu/u2): the list of
// questions comes before the calculator while there is no answer of the person's own yet (p1-quick-pick-order), the page's
// one filled button is still "See the answer", and the retirement answer names the stopping age it assumes in the
// Dashboard's own words (j3-01). Pages are drawn as the shell draws them (qa/first-view-lib.mjs); households are invented (qa/).
import { test } from "node:test";
import assert from "node:assert/strict";
import { draw, loadApp, planOf } from "../qa/first-view-lib.mjs";
import { textOf } from "../qa/fixtures/fake-dom.mjs";
import { retireHeadline } from "../modules/overview/quick/view.js";
import { retireAgeWords } from "../modules/overview/dashboard/compute.js";

const all = (el) => { const out = []; const walk = (n) => { for (const c of n.children ?? []) { out.push(c); walk(c); } }; walk(el); return out; };
const headings = (root) => all(root).filter((e) => e.tagName === "H2").map((e) => textOf(e));
const filledButtons = (root) => all(root).filter((e) => e.tagName === "BUTTON" && !/secondary|chip/.test(e.className ?? "") && !e.closest("details:not([open])")).map((b) => textOf(b));
const retireRow = (root) => all(root).find((e) => e.tagName === "A" && /Will my money last\?/.test(textOf(e)) && e.closest(".qk-answers"));
const boldOf = (a) => textOf(a.querySelector(".qk-a"));
async function withPlan(name, plan) { const app = await loadApp(); app.plans[name] = app.migrate(structuredClone(plan)); return name; }

test("uu/u2 (a): an empty plan lists the questions first, then the calculator, with one filled button", async () => {
  const { root, error } = await draw("overview/quick", "empty");
  assert.equal(error, null);
  const hs = headings(root);
  assert.equal(hs[0], "Other quick questions", hs.join(" | "));
  assert.ok(hs.indexOf("Will my savings last?") > hs.indexOf("Other quick questions"), hs.join(" | "));
  assert.ok(hs.indexOf("Will my savings last?") < hs.indexOf("Questions that need your numbers first"), hs.join(" | "));
  assert.equal(textOf(all(root).find((e) => e.tagName === "SECTION")), "Get a quick answer Pick a question below: nothing to set up first.");
  assert.deepEqual(filledButtons(root), ["See the answer"]);
  // the button is full width on a phone, scoped inside the page
  const style = all(root).find((e) => e.tagName === "STYLE");
  assert.match(textOf(style) || style.textContent, /@media \(max-width: 520px\) \{ \.qk-root \.qk-last \.form-actions button\[type=submit\] \{ width: 100%; \} \}/);
});

test("uu/u2 (a): a saved answer comes back first, above the other questions", async () => {
  const p = planOf("empty");
  p.whatIfs = { ...(p.whatIfs ?? {}), quickLast: { saved: 600000, monthly: 2500, years: 30, stocks: 0.6, fee: 0.0025 } };
  const { root, error, calls } = await draw("overview/quick", await withPlan("u2-saved", p));
  assert.equal(error, null);
  const hs = headings(root);
  assert.equal(hs[0], "Will my savings last?", hs.join(" | "));
  assert.ok(hs.indexOf("Other quick questions") > 0, hs.join(" | "));
  assert.equal(calls.update, 0, "drawing writes nothing");
});

test("uu/u2 (a): the family keeps its own answers first, then the questions, then the calculator", async () => {
  const { root } = await draw("overview/quick", "family");
  const hs = headings(root);
  assert.deepEqual(hs.slice(0, 3), ["Your plan already answers", "Other quick questions", "Will my savings last?"]);
  assert.deepEqual(filledButtons(root), ["See the answer"]);
});

test("uu/u2 (b): the family's retirement answer is the Dashboard's retirement row, word for word", async () => {
  const q = await draw("overview/quick", "family");
  const dash = await draw("overview/dashboard", "family");
  const row = all(dash.root).find((a) => a.tagName === "A" && a.closest(".db-rows") && /^Retirement/.test(textOf(a.children.find((s) => s.className === "db-k") ?? a)));
  const dashS = textOf(row.querySelector(".db-s"));
  assert.equal(dashS, "The money lasts if you stop at 65 and Bo at 62");
  assert.equal(boldOf(retireRow(q.root)), dashS);
});

test("uu/u2 (c): nobody still working adds no age; the retired couple as shipped names Sam's", async () => {
  const shipped = await draw("overview/quick", "retiredCouple");
  assert.equal(boldOf(retireRow(shipped.root)), "The money lasts if Sam stops at 70");
  const p = planOf("retiredCouple");
  for (const x of p.household.people) if (x.name === "Sam") x.retirementAge = 68;
  assert.equal(retireAgeWords(p, "2026-11-13"), "", "nobody still working");
  const done = await draw("overview/quick", await withPlan("u2-retired", p));
  const r = retireRow(done.root);
  assert.ok(r, "the answer still shows");
  assert.match(boldOf(r), /^(The money lasts|It lasts, just|Runs out in \d{4})$/);
});

test("uu/u2: the other verdicts take the clause before them, as the Dashboard does; 'We don't know yet' stands", () => {
  const plan = planOf("family");
  const T = "2026-11-13";
  assert.equal(retireHeadline({ headline: "It lasts, just", verdict: "tight" }, plan, T), "If you stop at 65 and Bo at 62: it lasts, just");
  assert.equal(retireHeadline({ headline: "Runs out in 2051", verdict: "short" }, plan, T), "If you stop at 65 and Bo at 62: runs out in 2051");
  assert.equal(retireHeadline({ headline: "We don't know yet", verdict: "unknown" }, plan, T), "We don't know yet");
  assert.equal(retireHeadline({ headline: "The money lasts", verdict: "on track" }, plan, T), "The money lasts if you stop at 65 and Bo at 62");
  const ruth = planOf("retiredCouple");
  for (const x of ruth.household.people) if (x.name === "Sam") x.retirementAge = 68;
  assert.equal(retireHeadline({ headline: "Runs out in 2051", verdict: "short" }, ruth, T), "Runs out in 2051");
});
