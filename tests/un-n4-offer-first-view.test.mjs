// tests/un-n4-offer-first-view.test.mjs -- usability findings p5-offer-first-view and p5-hero-long on Job offer compare:
// the first view is the answer (with no offer: what the job now keeps a year and three boxes; with offers: which pays more
// after tax, by how much a year, and what the offers' blanks leave out), the job now's figures and the working are parts
// of core/ui/more.js, nothing written by hand; compute's additions (a year, the verdict, what is left out) by hand.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, SAME_WITHIN, LEFT_OUT, MAX_OFFERS } from "../modules/career/offer-compare/compute.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { emptyPlan } from "../core/schema/migrate.js";
import { handWritten } from "../qa/first-view-lib.mjs";

const TODAY = "2026-10-30";
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const withOffers = (offers, extra = {}, plan = familyPlan(TODAY)) => { plan.whatIfs = { ...(plan.whatIfs ?? {}), offers: { offers, ...extra } }; return plan; };
/** The family with Bo taken out: one adult, so the page says "your job now". */
const single = () => { const p = familyPlan(TODAY); p.household.people = p.household.people.filter((x) => x.name !== "Bo"); return p; };

async function livePage(plan0, today = TODAY) {
  const { FakeElement, textOf } = await import("../qa/fixtures/fake-dom.mjs");
  const ui = await import("../core/ui/dom.js");
  const fmt = await import("../core/format.js");
  const { migrate } = await import("../core/schema/migrate.js");
  const view = await import("../modules/career/offer-compare/view.js");
  view._reset();
  let cur = plan0 ? migrate(structuredClone(plan0)) : migrate(emptyPlan());
  const page = { saves: 0, root: null };
  const store = { get: () => cur, update: (fn) => { const d = structuredClone(cur); fn(d); cur = d; page.saves++; } };
  page.draw = () => { page.root = new FakeElement("main"); view.render(page.root, { ui, fmt: { ...fmt, today: () => today }, plan: cur, route: { group: "career", id: "offer-compare", rest: [], query: {} }, module: { group: "career", id: "offer-compare" }, store }); return page; };
  page.plan = () => cur;
  page.text = (el = page.root) => textOf(el).replace(/\s+/g, " ").trim();
  page.byText = (t, el = page.root) => el.all().find((e) => (e.tagName === "BUTTON" || e.tagName === "A") && page.text(e) === t);
  // what is on screen: nothing inside a shut <details> but its summary
  page.seen = () => page.root.all().filter((e) => { for (let p = e.parentNode; p && p !== page.root; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open") && !(e.closest("summary")?.parentNode === p)) return false; return true; });
  page.boxes = () => page.seen().filter((e) => ["INPUT", "SELECT", "TEXTAREA"].includes(e.tagName) && e.getAttribute("type") !== "hidden").map((e) => e.getAttribute("name"));
  // a filled button: a button or a link drawn as one, not outlined
  page.filled = () => page.seen().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && (e.className ?? "").split(" ").includes("btn"))) && !(e.className ?? "").split(" ").some((c) => ["secondary", "chip", "link", "ghost"].includes(c))).map((e) => page.text(e));
  page.stat = () => page.text(page.root.all().find((e) => (e.className ?? "").split(" ").includes("stat"))).replace(/\u200b/g, "");
  return page.draw();
}

// ---- compute: additions only
test("a year: the net over the years spread evenly, against the job now, and if the stock halved", () => {
  const d = compute(withOffers([{ id: "o1", name: "Northside job", salary: 90000, stockYearly: 8000 }]), { today: TODAY });
  for (const o of d.options) {
    near(o.perYear, o.overYears.net / d.years);
    near(o.vsCurrentYear, o.vsCurrent / d.years);
    near(o.ifStockHalvesYear, o.ifStockHalves / d.years);
  }
  near(d.options[0].vsCurrentYear, 0);
  assert.equal(SAME_WITHIN, 250);
  assert.deepEqual([...LEFT_OUT], ["match", "stock", "hsa", "other"]);
});

test("what an offer's blanks leave out: the match the job now has, until a match is typed", () => {
  const d = compute(withOffers([{ id: "o1", name: "Northside job", salary: 90000 }, { id: "o2", name: "Riverside job", salary: 95000, matchRate: 1, matchUpTo: 0.05 }]), { today: TODAY });
  assert.ok(d.options[0].yearly.match > 0, "Ana's job now has a match");
  assert.deepEqual(d.options[0].leftOut, [], "the job now leaves nothing out");
  assert.deepEqual(d.options.find((o) => o.id === "o1").leftOut, ["match"]);
  assert.deepEqual(d.options.find((o) => o.id === "o2").leftOut, []);
  const typed = compute(withOffers([{ id: "o1", name: "Northside job", salary: 90000, matchYearly: 0 }]), { today: TODAY });
  assert.deepEqual(typed.options[1].leftOut, [], "a match typed as 0 is the person's own answer");
});

test("the verdict: the offer wins, the job now wins, about the same, no job now; the best of three is named", () => {
  const now = compute(withOffers([]), { today: TODAY }).options[0];
  assert.equal(compute(withOffers([]), { today: TODAY }).verdict, null, "no offer, no verdict");
  const win = compute(withOffers([{ id: "o1", name: "Big", salary: 140000 }]), { today: TODAY });
  assert.equal(win.verdict.kind, "offer"); assert.equal(win.verdict.best, "o1"); assert.equal(win.verdict.other, "current");
  near(win.verdict.byYear, win.options[1].vsCurrentYear);
  const lose = compute(withOffers([{ id: "o1", name: "Small", salary: 40000 }, { id: "o2", name: "Mid", salary: 60000 }]), { today: TODAY });
  assert.equal(lose.verdict.kind, "now"); assert.equal(lose.verdict.best, "o2", "the best offer is the one named");
  near(lose.verdict.byYear, now.perYear - lose.options.find((o) => o.id === "o2").perYear, 1e-6);
  // about the same: an offer whose year is the job now's within SAME_WITHIN (salary searched so the gap is under it)
  let lo = 40000, hi = 200000, d = null;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; d = compute(withOffers([{ id: "o1", name: "Twin", salary: mid }]), { today: TODAY }); if (d.options[1].perYear < now.perYear) lo = mid; else hi = mid; }
  assert.ok(Math.abs(d.options[1].perYear - now.perYear) < SAME_WITHIN);
  assert.equal(d.verdict.kind, "same");
  const three = compute(withOffers([{ id: "a", name: "A", salary: 150000 }, { id: "b", name: "B", salary: 170000 }, { id: "c", name: "C", salary: 160000 }]), { today: TODAY });
  assert.equal(three.verdict.kind, "offer"); assert.equal(three.verdict.best, "b");
  // no job now: the best offer against the next one; one offer alone has no gap
  const plan = emptyPlan(); plan.household = { people: [{ id: "p1", name: "Sam", role: "self", birthYear: 1990 }] };
  const noJob = compute(withOffers([{ id: "a", name: "A", salary: 50000 }, { id: "b", name: "B", salary: 70000 }], {}, plan), { today: TODAY });
  assert.equal(noJob.hasJob, false); assert.equal(noJob.verdict.kind, "noJob"); assert.equal(noJob.verdict.best, "b"); assert.equal(noJob.verdict.other, "a");
  near(noJob.verdict.byYear, noJob.options.find((o) => o.id === "b").perYear - noJob.options.find((o) => o.id === "a").perYear);
  const alone = compute(withOffers([{ id: "a", name: "A", salary: 50000 }], {}, (() => { const p = emptyPlan(); p.household = { people: [{ id: "p1", name: "Sam", role: "self", birthYear: 1990 }] }; return p; })()), { today: TODAY });
  assert.equal(alone.verdict.kind, "noJob"); assert.equal(alone.verdict.other, null); assert.equal(alone.verdict.byYear, null);
  assert.equal(MAX_OFFERS, 3);
});

// ---- the page
test("no offer yet: one line on what the job now keeps a year, three boxes and the filled add button; the rest folded", async () => {
  const page = await livePage(familyPlan(TODAY));
  const d = compute(page.plan(), { today: TODAY });
  const fmt = await import("../core/format.js");
  assert.match(page.text(), new RegExp(`Ana's job now keeps about \\${fmt.money(Math.round(d.options[0].perYear / 100) * 100, "USD")} a year after tax and the commute`), "a couple's page says whose job");
  assert.deepEqual(page.boxes(), ["name", "salary", "bonus"]);
  assert.deepEqual(page.filled(), ["Add the offer"]);
  assert.deepEqual(handWritten(page.root), [], "no fold written by hand");
  const titles = page.root.all().filter((e) => e.tagName === "SUMMARY").map((e) => page.text(e));
  assert.deepEqual(titles, ["More details (optional) ›", "Set my own numbers ›", "How this is worked out the first year ›"], "the old hand-written folds are gone");
  const one = await livePage(single());
  assert.match(one.text(), /Your job now keeps you about \$[\d,]+ a year/, "one adult: your job now");
  // the three boxes add the offer; the folded ones count only when typed
  const f = page.root.querySelector('[name="salary"]').closest("form");
  page.root.querySelector('[name="name"]').value = "Northside job";
  page.root.querySelector('[name="salary"]').value = "90000";
  f.dispatch("submit");
  assert.equal(page.saves, 1);
  const o = page.plan().whatIfs.offers.offers[0];
  assert.equal(o.name, "Northside job"); assert.equal(o.salary, 90000); assert.equal(o.id, "offer-1");
  page.draw();
  assert.ok(page.root.all().some((e) => (e.className ?? "").includes("notice") && (e.className ?? "").includes("ok") && page.text(e) === "Northside job is added."), "the add confirms itself");
});

test("with offers: the headline is the comparison, what it leaves out, each job in the order typed, the form behind '+ Add another offer'", async () => {
  const fmt = await import("../core/format.js");
  const big = (n) => fmt.money(Math.round(n / 100) * 100, "USD");
  const plan = withOffers([{ id: "o1", name: "Northside job", salary: 90000 }, { id: "o2", name: "Riverside job", salary: 95000, bonus: 9000, matchRate: 1, matchUpTo: 0.05 }]);
  const page = await livePage(plan);
  const d = compute(page.plan(), { today: TODAY });
  assert.equal(d.verdict.kind, "offer");
  assert.equal(page.stat(), `${big(d.verdict.byYear)} Riverside job pays more a year more than Ana's job now, after tax and the commute, over 4 years`);
  assert.match(page.text(), /Not typed for Northside job: a retirement match, which Ana's job now has\. Tap Change to add it\./);
  const rows = page.root.all().filter((e) => e.tagName === "LI" && e.parentNode?.className === "records").map((e) => page.text(e.querySelector(".rec-title")));
  assert.deepEqual(rows, ["Ana's job now", "Northside job", "Riverside job best"], "in the order typed, the best marked");
  assert.deepEqual(page.boxes(), [], "no box on the first view: the add form waits behind its button");
  assert.deepEqual(page.filled(), []);
  assert.deepEqual(handWritten(page.root), []);
  page.byText("+ Add another offer").click();
  assert.deepEqual(page.boxes(), ["name", "salary", "bonus"]);
  // the job now wins: said so, the best offer named
  const lose = await livePage(withOffers([{ id: "o1", name: "Small job", salary: 40000 }, { id: "o2", name: "Mid job", salary: 60000 }], {}, single()));
  assert.match(lose.stat(), /Your job now pays more a year more than Mid job, the best offer, after tax and the commute, over 4 years$/);
});

test("Change opens an offer's whole form under its row; its Save keeps it open with the green line; Remove has an Undo", async () => {
  const page = await livePage(withOffers([{ id: "o1", name: "Northside job", salary: 90000 }, { id: "o2", name: "Riverside job", salary: 95000 }]));
  page.byText("Change", page.root.all().find((e) => e.tagName === "LI" && page.text(e).startsWith("Northside job"))).click();
  const form = page.root.all().find((e) => e.tagName === "LI" && (e.className ?? "").includes("rec-form"))?.querySelector("form");
  assert.ok(form, "the form opens under the row");
  assert.equal(form.querySelector('[name="salary"]').value.replace(/[^\d]/g, ""), "90000");
  form.querySelector('[name="bonus"]').value = "5000";
  form.dispatch("submit");
  assert.equal(page.plan().whatIfs.offers.offers[0].bonus, 5000);
  page.draw();
  const open = page.root.all().find((e) => e.tagName === "LI" && (e.className ?? "").includes("rec-form"));
  assert.ok(open?.querySelector("form"), "just saved: the form stays open");
  assert.equal(page.text(open.querySelector(".notice.ok")), "Northside job is saved.");
  page.draw();
  assert.ok(!page.root.all().some((e) => e.tagName === "LI" && (e.className ?? "").includes("rec-form")), "the next draw shuts it");
  const before = JSON.stringify(page.plan());
  page.byText("Remove this offer").click();
  assert.equal(page.plan().whatIfs.offers.offers.length, 1);
  page.draw();
  const line = page.root.all().find((e) => e.tagName === "LI" && (e.className ?? "").includes("row-line"));
  assert.ok(line, "the line stands in the list where the row was");
  page.byText("Undo", line).click();
  assert.equal(JSON.stringify(page.plan()), before, "Undo puts the offer back");
});

test("no job on file: what to add first, one filled button; an offer can still be added (the form stays open)", async () => {
  for (const plan of [null, (() => { const p = emptyPlan(); p.household = { people: [{ id: "p1", name: "Sam", role: "self", birthYear: 1990 }] }; return p; })()]) {
    const page = await livePage(plan);
    assert.match(page.text(), /First add your pay on the Income page, so an offer has something to beat\./);
    assert.deepEqual(page.filled(), ["Add my pay"]);
    assert.equal(page.byText("Add my pay").getAttribute("href"), "#/cashflow/income");
    assert.deepEqual(page.boxes(), ["name", "salary", "bonus"], "R20: nothing on file keeps the form open");
    assert.deepEqual(handWritten(page.root), []);
  }
});

test("no job on file and an offer: no row for a job there is not, and one offer alone is not called best (check of un/n4)", async () => {
  const noJob = () => { const p = emptyPlan(); p.household = { people: [{ id: "p1", name: "Sam", role: "self", birthYear: 1990 }] }; return p; };
  const one = await livePage(withOffers([{ id: "a", name: "Shop job", salary: 50000 }], {}, noJob()));
  const rows = (page) => page.root.all().filter((e) => (e.className ?? "").split(" ").includes("rec-title")).map((e) => page.text(e));
  assert.deepEqual(rows(one), ["Shop job"], "the offer only: no 'Your job now $0 a year kept'");
  assert.doesNotMatch(one.text(one.root.all().find((e) => (e.className ?? "").split(" ").includes("records"))), /\$0 a year kept|job now/i);
  const two = await livePage(withOffers([{ id: "a", name: "Shop job", salary: 50000 }, { id: "b", name: "Office job", salary: 70000 }], {}, noJob()));
  assert.deepEqual(rows(two), ["Shop job", "Office job best"], "two offers: the better one is marked, in the order typed");
  // with a job on file its row is still first
  const withJob = await livePage(withOffers([{ id: "a", name: "Shop job", salary: 50000 }], {}, single()));
  assert.equal(rows(withJob).length, 2);
  assert.match(rows(withJob)[0], /^Your job now/);
});
