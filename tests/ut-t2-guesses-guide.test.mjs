// tests/ut-t2-guesses-guide.test.mjs -- usability batch ut, track t2 (owner's review 2026-11-26: p1-guesses-contradict, the
// part on Our guesses for you; S18 and kit j63 item 7 on Step-by-step guides). Our guesses' headline is the answer ("Nothing to
// look over", "3 to look over"), and with nothing guessed it names the one figure still worked out for the person, the tax the
// paychecks take out (plan/words.js taxFromPay, the same function Your plan reads), with the way to type it. The guides list
// carries the path's next step as its one filled button, in the words and to the address the path's own page draws.
// Invented households only (qa/).
import { test } from "node:test";
import assert from "node:assert/strict";
import { draw, HOUSEHOLDS, PLAN_HOUSEHOLDS, isFilled, firstCard, planOf, TODAY } from "../qa/first-view-lib.mjs";
import { taxFromPay } from "../modules/overview/plan/words.js";
import { compute as planCompute } from "../modules/overview/plan/compute.js";

const txt = (e) => String(e?.textContent ?? "").replace(/\s+/g, " ").trim();
const filled = (root) => root.all().filter(isFilled);
const h1Of = (root) => txt(root.all().find((e) => e.tagName === "H1"));
const TAX = "The tax your paychecks take out is worked out from your pay until you type it.";

const WANT = {
  "overview/guesses": {
    family: ["Type it on Federal estimate ›", "#/taxes/federal"],
    renterDebt: ["Type it on Federal estimate ›", "#/taxes/federal"],
    retiredCouple: ["Back to the Dashboard", "#/overview/dashboard"],
    empty: ["Get started", "#/overview/setup"],
  },
  "overview/guide": {
    family: ["Continue your plan: Your month ›", "#/cashflow/expenses?guide=plan&step=month"],
    renterDebt: ["Continue your plan: Your month ›", "#/cashflow/expenses?guide=plan&step=month"],
    retiredCouple: ["Continue your plan: Set your first goal ›", "#/goals/goals"],
    empty: ["Set up my plan ›", "#/overview/setup"],
  },
};

test("(a) every household: exactly one filled button on each page's first view, with its words and address; nothing written", async () => {
  for (const key of Object.keys(WANT)) for (const who of HOUSEHOLDS) {
    const { root, error, calls } = await draw(key, who);
    assert.equal(error, null, `${key} ${who}`);
    const f = filled(root);
    assert.equal(f.length, 1, `${key} ${who}: ${f.map(txt).join(" | ")}`);
    assert.deepEqual([txt(f[0]), f[0].getAttribute("href")], WANT[key][who], `${key} ${who}`);
    assert.equal(calls.update, 0, `${key} ${who}: opening writes nothing`);
  }
});

test("(b) Our guesses: the headline is the answer; the family is told the tax is worked out from pay, the retired couple is not", async () => {
  const fam = (await draw("overview/guesses", "family")).root;
  assert.equal(h1Of(fam), "Nothing to look over");
  assert.ok(txt(fam).includes(TAX));
  assert.ok(txt(fam).includes("Every figure you were asked for is one you typed."));
  const fc = firstCard(fam);
  assert.equal(fc.heading, "Nothing to look over");
  assert.ok(fc.words <= 40, `${fc.words} words under the headline`);
  // no second card saying the same
  assert.equal(fam.all().filter((e) => e.tagName === "H2" && /^Nothing to look over/.test(txt(e))).length, 0);
  const sec = fam.all().filter((e) => e.tagName === "A" && txt(e) === "Back to the Dashboard");
  assert.equal(sec.length, 1);
  assert.match(sec[0].getAttribute("class"), /\bsecondary\b/);

  const ret = (await draw("overview/guesses", "retiredCouple")).root;
  assert.equal(h1Of(ret), "Nothing to look over");
  assert.ok(!txt(ret).includes(TAX));
  assert.ok(!/Federal estimate/.test(txt(ret)));

  const emp = (await draw("overview/guesses", "empty")).root;
  assert.equal(h1Of(emp), "Nothing guessed yet");
  assert.ok(!emp.all().some((e) => /^H[23]$/.test(e.tagName) && txt(e) === "Nothing to look over yet"), "the card does not repeat the headline");
});

test("(c) Our guesses and Your plan agree on the tax worked out from pay, and never say every figure was typed", async () => {
  for (const who of PLAN_HOUSEHOLDS) {
    const plan = planOf(who);
    const rows = planCompute(plan, { today: TODAY });
    const flagged = JSON.stringify(rows).includes('"fromPay":true');
    assert.equal(taxFromPay(plan, { today: TODAY }), flagged, `${who}: Your plan's tax row and taxFromPay`);
    const root = (await draw("overview/guesses", who)).root;
    assert.equal(txt(root).includes(TAX), flagged, who);
    assert.ok(!/Every figure in your plan is one you typed/.test(txt(root)), who);
  }
});

test("(d) the guides list's filled button goes where the Dashboard's next step goes (family)", async () => {
  const g = filled((await draw("overview/guide", "family")).root)[0];
  const db = (await draw("overview/dashboard", "family")).root;
  const go = db.all().find((e) => e.tagName === "A" && /\bdb-go\b/.test(e.getAttribute("class") ?? ""));
  assert.ok(go, "the Dashboard draws db-go");
  assert.equal(g.getAttribute("href"), go.getAttribute("href"));
});
