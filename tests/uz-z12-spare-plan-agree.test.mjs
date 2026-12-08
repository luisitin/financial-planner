// tests/uz-z12-spare-plan-agree.test.mjs -- What to do with spare money and Your plan agree on the next step
// (p1-nba-empty-intro, item 8). The order is decided elsewhere (the planner's "plan" job); this test only pins it.
//
// For every household of qa/households/lib/catalog.mjs ARCHETYPES and the three fixtures (migrated, held at the first-view
// day 2026-11-13): the first entry of Get started's standing().moves that is not a bank, card, pay, saved debt plan or
// guide move (those come before or between the real steps on purpose) has the id of the spare-money page's next step, and
// the drawn page's one filled button is "Open <that step's page> ›" to that step's page. Both may be null (nothing left).
// moves is cut to three: when all three are of the kinds skipped there is no open move to compare, and the household is
// skipped (said in the test's diagnostic).
//
// Known limit: this page passes the guesses' ranges to compute() while a guess is moving (answerOf in its view.js), and
// standing() does not; the page side here is answerOf(ctx), as the page draws it. Where the ids differ, report it to the
// lead: never patch either compute.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadApp, draw, count, TODAY } from "../qa/first-view-lib.mjs";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import { standing } from "../modules/overview/setup/compute.js";
import { answerOf } from "../modules/overview/next-best-action/view.js";

const SKIP = (id) => ["bank", "bank-card", "pay", "debt-plan"].includes(id) || /^guide-/.test(String(id ?? ""));
const isFilledBtn = (e) => e.tagName === "A" && String(e.className).split(/\s+/).includes("btn") && !String(e.className).split(/\s+/).includes("secondary");

test("uz-z12 item 8: the spare-money page's next step is Your plan's first open move, for 14 archetypes and the three fixtures", async () => {
  const app = await loadApp();
  const who = ["family", "renterDebt", "retiredCouple"];
  for (const a of ARCHETYPES) { const k = `z12-${a.id}`; app.plans[k] = app.migrate(structuredClone(a.build())); who.push(k); }
  const skipped = [], checked = [];
  for (const w of who) {
    const plan = structuredClone(app.plans[w]);
    const st = standing(plan, { today: TODAY });
    const moves = st?.moves ?? [];
    const open = moves.find((m) => !SKIP(m.id)) ?? null;
    const d = answerOf({ plan, fmt: { ...app.fmt, today: () => TODAY }, modules: app.modules });
    const next = d.ready ? d.next : null;
    if (!open && next && moves.length >= 3) { skipped.push(w); continue; }
    assert.equal(open?.id ?? null, next?.id ?? null, `${w}: Your plan's first open move ${open?.id} vs spare money's next ${next?.id}`);
    checked.push(`${w}:${next?.id ?? "none"}`);
    if (next) {
      const r = await draw("overview/next-best-action", w);
      assert.equal(r.error, null, `${w}: ${r.error}`);
      const filled = r.root.all().filter(isFilledBtn);
      assert.equal(count(r.root).filled, 1, `${w}: one filled button`);
      const title = app.modules.get(next.go.join("/"))?.title;
      assert.equal(filled[0].textContent.trim(), `Open ${title} ›`, w);
      assert.equal(filled[0].getAttribute("href"), `#/${next.go.join("/")}`, w);
    }
  }
  assert.ok(checked.length >= 15, `checked ${checked.join(", ")}; skipped (three moves, none a step) ${skipped.join(", ") || "none"}`);
});
