// tests/ux-x6-cash-flow.test.mjs -- usability review 2026-11-26, batch ux, track x6, on Year by year (retirement/cash-flow):
//   p7-cf-empty: for a plan with nothing saved the page said it could not answer and then drew a ledger of years "of spending not
//     covered". The ledger is one shut part "How this is worked out · N years" now, built at once, every year in it; it opens for
//     a change, the open year or a green line (docs/OPTIONAL.md R9).
//   p7-cf-intro: the tap line says what a tap shows and changes.
//   p7-cf-nextlink: the answer known, the hero's one filled button "Which account pays first? ›"; "More on this" last on the page.
// The pages are drawn as the shell draws them (qa/first-view-lib: the real UI kit on the stand-in DOM, the clock at its TODAY).
import { test } from "node:test";
import assert from "node:assert/strict";
import { migrate } from "../core/schema/migrate.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import * as personas from "../qa/fixtures/setup-personas.mjs";
import { TAP_WORDS, ORDER_BUTTON, UNKNOWN_LEDGER, WAY_ON } from "../modules/retirement/cash-flow/view.js";
import { compute } from "../modules/retirement/cash-flow/compute.js";

const T = "2026-11-13";
let L = null;
async function drawn(plan) {
  L = L ?? await import("../qa/first-view-lib.mjs");
  const app = await L.loadApp();
  app.plans.x6 = migrate(structuredClone(plan));
  const d = await L.draw("retirement/cash-flow", "x6");
  assert.ok(!d.error, d.error);
  return d.root;
}
const all = (el) => [el, ...el.all()];
const text = (el) => (el.tagName ? (el.tagName === "STYLE" ? "" : el.childNodes.map(text).join(" ")) : String(el.data ?? "")).replace(/\s+/g, " ").trim();
const isOpen = (d) => d.hasAttribute("open");
const ledgerOf = (root) => all(root).find((e) => e.tagName === "DETAILS" && e.dataset.part === "ledger") ?? null;
/** Filled buttons outside every shut part, as first-view check S18 reads them. */
const filled = (root) => {
  const out = [];
  const go = (n) => { if (!n.tagName) return; if (n.tagName === "DETAILS" && !isOpen(n)) return; if (L.isFilled(n)) out.push(text(n)); n.childNodes.forEach(go); };
  go(root);
  return out;
};
const linkRows = (root) => { const c = all(root).find((e) => e.tagName === "SECTION" && e.dataset.links !== undefined); return c ? c.all().filter((e) => e.tagName === "A").map((a) => a.getAttribute("href")) : null; };
const sam = () => personas.finishSetup("sam", personas.sam(T), T);

test("p7-cf-empty: nothing saved (renterDebt, sam): the ledger sits in one shut part with its title and status; every year in it, nothing red, no part inside", async () => {
  for (const [who, plan] of [["renterDebt", renterDebtPlan()], ["sam", sam()]]) {
    const root = await drawn(plan);
    const d = compute(migrate(structuredClone(plan)), { today: T });
    assert.ok(d.unknown, `${who}: the page cannot answer`);
    const p = ledgerOf(root);
    assert.ok(p, `${who}: the ledger part`);
    assert.equal(isOpen(p), false, `${who}: shut`);
    const n = d.rows.filter((r) => r.retired).length;
    assert.equal(text(p.querySelector("summary")), `How this is worked out ${n} years ›`);
    const body = p.querySelector(".fold-body");
    assert.equal(text(body.children[0]), UNKNOWN_LEDGER);
    assert.match(text(body), /of spending not covered this year/, `${who}: the rows are in the drawing`);
    assert.match(text(body), /Left: not known yet about \$[\d,]+ of spending a year not covered/);
    assert.equal(p.all().filter((e) => e.tagName === "DETAILS").length, 0, `${who}: no part inside the part`);
    assert.deepEqual(all(root).filter((e) => /\bbad\b/.test(e.className)).map(text), [], `${who}: nothing red`);
    // the hero as it was: the unknown sentence and its one filled button; Change the view first
    assert.deepEqual(filled(root), ["Add what you own ›"]);
    const parts = all(root).filter((e) => e.tagName === "DETAILS" && e.dataset.part).map((e) => e.dataset.part);
    assert.deepEqual(parts, ["view", "ledger"]);
    assert.equal(all(root).filter((e) => e.tagName === "SECTION" && e.dataset.parts !== undefined && !e.all().some((x) => x.tagName === "DETAILS")).length, 0);
  }
  assert.equal(text(ledgerOf(await drawn(renterDebtPlan())).querySelector(".fold-status")), "31 years");
});

test("p7-cf-empty, R9: nothing saved with a change of one year: the ledger part is open", async () => {
  const p = renterDebtPlan();
  p.retirement.happenings = [...(p.retirement.happenings ?? []), { id: "h1", kind: "out", year: 2067, name: "A new roof", amount: 5000 }];
  const root = await drawn(p);
  const part = ledgerOf(root);
  assert.ok(part && isOpen(part), "open: a change is never inside a shut part");
  assert.match(text(part), /changed/);
  const later = renterDebtPlan();
  later.retirement.happenings = [{ id: "h2", kind: "out", year: 2080, name: "A new roof", amount: 5000 }];
  assert.ok(isOpen(ledgerOf(await drawn(later))), "a change in the folded years: its line is in sight");
});

test("p7-cf-nextlink: family and retiredCouple have one filled button, Which account pays first?; More on this last; the tap line", async () => {
  assert.equal(ORDER_BUTTON, "Which account pays first? ›");
  assert.equal(TAP_WORDS, "Tap a year to see more, or to change it: spend more or less, or add money in or a cost that happens once.");
  assert.deepEqual(WAY_ON.map((r) => r.href), ["#/retirement/historical", "#/retirement/projection"]);
  for (const plan of [familyPlan(T), retiredCouplePlan()]) {
    const root = await drawn(plan);
    assert.deepEqual(filled(root), [ORDER_BUTTON]);
    const btn = all(root).find((e) => e.tagName === "A" && text(e) === ORDER_BUTTON);
    assert.equal(btn.getAttribute("href"), "#/retirement/withdrawal-order");
    assert.ok(btn.closest(".hero"), "in the hero");
    assert.deepEqual(linkRows(root), ["#/retirement/historical", "#/retirement/projection"]);
    const page = all(root).find((e) => /\bcf-root\b/.test(e.className));
    assert.ok(page.children.at(-1).dataset.links !== undefined, "last on the page");
    assert.ok(all(root).some((e) => e.tagName === "P" && text(e) === TAP_WORDS));
    assert.equal(ledgerOf(root), null, "the answer known: the ledger is not folded");
  }
});
