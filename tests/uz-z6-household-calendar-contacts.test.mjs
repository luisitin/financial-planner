// tests/uz-z6-household-calendar-contacts.test.mjs -- usability batch uz, track z6 (2026-11-26 review: p4-calendar-first-view,
// p4-calendar-sparse, p4-contacts-add-notice-lies, p4-contacts-suggestions-wall, kit j88). Money calendar opens on its answer
// (the next date, how many, why bills or paydays are missing) with the chips under it, a way to load a bank file under the dates,
// and the paydays card below them; Contacts says an add from the suggestions right over the open form with an Undo, takes all of
// them in one tap with an Undo, and names the family packet by its menu name. Drawn as the shell draws them, at 2026-11-13.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as L from "../qa/first-view-lib.mjs";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { migrate } from "../core/schema/migrate.js";
import { compute as calendar } from "../modules/household/calendar/compute.js";
import { compute as contacts } from "../modules/household/contacts/compute.js";
import { render as renderContacts } from "../modules/household/contacts/view.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";

const T = L.TODAY;   // 2026-11-13
const all = (el) => [el, ...el.all()];
const squeeze = (s) => String(s).replace(/\s+/g, " ").trim();
const monthDay = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" });
// the filled buttons a person meets before any tap (outside every shut <details>), as tests/sweep-x3 counts them
const filledOf = (root) => {
  const out = [];
  const walk = (n, shut) => {
    if (!n.tagName || L.unseen(n)) return;
    if (!shut && L.isFilled(n)) out.push(squeeze(textOf(n)));
    const closed = n.tagName === "DETAILS" && !n.hasAttribute("open");
    for (const c of n.childNodes ?? []) walk(c, shut || (closed && c.tagName !== "SUMMARY"));
  };
  for (const c of root.childNodes ?? []) walk(c, false);
  return out;
};
async function cal(who) {
  const d = await L.draw("household/calendar", who);
  assert.ok(!d.error, d.error);
  return d;
}
const hero = (root) => all(root).find((e) => e.tagName === "SECTION" && e.classList.contains("hero"));

// ---- Money calendar --------------------------------------------------------------------------------------------------------
const STATES = {
  renterDebt: (n) => `${n} date${n === 1 ? "" : "s"} in the next 3 months. Bills show once you load a bank file; paydays once you add one below.`,
  family: (n) => `${n} dates in the next 3 months. Bills show once you load a bank file; paydays once you add one below.`,
  retiredCouple: (n) => `${n} dates in the next 3 months. Bills show once you load a bank file; paydays once you add one below.`,
};
for (const who of Object.keys(STATES)) {
  test(`Money calendar, ${who}: the answer first (the next date and how many, why bills and paydays are missing), the chips under it`, async () => {
    await L.loadApp();
    const c = calendar(L.planOf(who), { today: T, range: "quarter" });
    assert.ok(c.events.length && !c.counts.bill && c.needPayday.length, "the state this test is about");
    const { root } = await cal(who);
    const h = hero(root);
    assert.ok(h.classList.contains("accent"), "an accent hero card");
    assert.equal(squeeze(textOf(h.querySelector("h1"))), `Next: ${c.events[0].title}, ${monthDay(c.events[0].date)}`);
    assert.doesNotMatch(textOf(h.querySelector("h1")), /\$/, "no amount in the headline");
    assert.equal(squeeze(textOf(h.querySelector(".lede"))), STATES[who](c.events.length));
    assert.ok(h.querySelector(".chips"), "the range chips are in the same card");
    const fc = L.firstCard(root);
    assert.ok(fc.words <= 40, `the first card says ${fc.words} words`);
    // the grey paragraph is the first line of the shut "Where the dates come from"
    const fold = all(root).filter((e) => e.tagName === "DETAILS").find((e) => /Where the dates come from/.test(textOf(e.querySelector("summary"))));
    assert.ok(fold && !fold.hasAttribute("open"));
    assert.equal(squeeze(textOf(fold.querySelector("p"))), "Bills and paydays come from the payments that repeat in your bank files. Tax, Medicare and insurance dates come from the rest of your plan.");
    assert.ok(!all(h).some((e) => e.tagName === "P" && /payments that repeat/.test(textOf(e))), "not in the hero any more");
    // one filled button: the paydays card's, under the dates
    assert.deepEqual(filledOf(root), ["Show my paydays"]);
    const paydays = all(root).find((e) => e.tagName === "SECTION" && /^Add your paydays/.test(squeeze(textOf(e))));
    assert.ok(paydays, "the paydays card is titled 'Add your paydays'");
    const months = all(root).filter((e) => e.tagName === "SECTION" && /^(January|February|March|November|December) 20\d\d/.test(squeeze(textOf(e))));
    const order = all(root);
    assert.ok(months.length && order.indexOf(paydays) > order.indexOf(months.at(-1)), "the paydays card is below the dates");
    for (const lab of all(paydays).filter((e) => e.classList?.contains("field-label"))) assert.doesNotMatch(textOf(lab), /"/, "no quotes round the name");
  });
}

test("Money calendar, renterDebt: an outlined 'Load a bank file ›' under the dates, before the paydays card; the payday box without quotes", async () => {
  const { root } = await cal("renterDebt");
  const a = all(root).filter((e) => e.tagName === "A" && squeeze(textOf(e)) === "Load a bank file ›");
  assert.equal(a.length, 1);
  assert.equal(a[0].getAttribute("href"), "#/transactions/import");
  assert.ok(a[0].classList.contains("secondary") && !L.isFilled(a[0]), "outlined, never filled");
  const order = all(root);
  const paydays = order.find((e) => e.tagName === "SECTION" && /^Add your paydays/.test(squeeze(textOf(e))));
  assert.ok(order.indexOf(a[0]) < order.indexOf(paydays));
  assert.ok(all(paydays).some((e) => e.classList?.contains("field-label") && squeeze(textOf(e)) === "A recent payday for Riley's pay"));
});

test("Money calendar, the empty plan: 'Nothing due in the next 3 months', the reminder form open with its filled 'Add it'", async () => {
  const { root } = await cal("empty");
  const h = hero(root);
  assert.equal(squeeze(textOf(h.querySelector("h1"))), "Nothing due in the next 3 months");
  assert.equal(squeeze(textOf(h.querySelector(".lede"))), "Tax dates, paydays and your own reminders show here. Add a reminder below.");
  assert.deepEqual(filledOf(root), ["Add it"]);
});

test("Money calendar: a range chip changes the lede's range words and writes nothing", async () => {
  const d = await cal("family");
  const tap = (label) => all(d.root).find((e) => e.tagName === "BUTTON" && e.classList.contains("chip") && squeeze(textOf(e)) === label).click();
  try {
    await L.loadApp();
    const plan = L.planOf("family");
    for (const [label, range, said] of [["A year", "year", "next 12 months"], ["Next month", "month", "next month"]]) {
      tap(label);
      const n = calendar(plan, { today: T, range }).events.length;
      const h = hero(d.root);
      if (n) assert.match(squeeze(textOf(h.querySelector(".lede"))), new RegExp(`^${n} dates? in the ${said}\\.`));
      else assert.equal(squeeze(textOf(h.querySelector("h1"))), `Nothing due in the ${said}`, "no date: the headline says the range");
      assert.match(squeeze(textOf(h.querySelector(".lede"))), /Bills show once you load a bank file; paydays once you add one below\.$/);
    }
    assert.equal(d.calls.update, 0, "a chip writes nothing");
  } finally { tap("3 months"); }
});

// ---- Contacts --------------------------------------------------------------------------------------------------------------
FakeElement.prototype.insertBefore ??= function (n, ref) { if (n.parentNode) n.remove(); n.parentNode = this; const i = ref ? this.childNodes.indexOf(ref) : -1; if (i < 0) this.childNodes.push(n); else this.childNodes.splice(i, 0, n); return n; };
function live(plan0) {
  let p = migrate(structuredClone(plan0));
  const saved = [];
  const s = { root: null, saved, get plan() { return p; } };
  const go = () => { s.root = new FakeElement("main"); renderContacts(s.root, { ui, fmt: { ...fmt, today: () => T }, plan: p, route: { group: "household", id: "contacts", rest: [], query: {} }, module: { group: "household", id: "contacts" },
    store: { get: () => p, update: (fn) => { const d = structuredClone(p); fn(d); saved.push(d); p = d; go(); } }, redraw: go }); };
  go();
  return s;
}
const button = (root, label) => all(root).find((e) => e.tagName === "BUTTON" && squeeze(textOf(e)) === label);

test("Contacts, family: 'Add <first suggestion>' saves one contact; the green line sits right over its open form; Undo leaves none", () => {
  const s = live(familyPlan(T));
  const first = contacts(s.plan).suggestions[0];
  assert.ok(!all(s.root).some((e) => e.classList?.contains("rec-value")), "no suggestion row has a value beside its name");
  assert.ok(all(s.root).some((e) => e.classList?.contains("rec-sub") && squeeze(textOf(e)).startsWith(`${first.role === "bank" ? "Bank or lender" : "Insurer"} · `)));
  button(s.root, `Add ${first.firm}`).click();
  assert.equal(s.saved.length, 1);
  assert.equal(s.plan.contacts.length, 1);
  assert.equal(s.plan.contacts[0].firm, first.firm);
  const line = all(s.root).find((e) => e.className === "notice ok");
  assert.match(squeeze(textOf(line)), new RegExp(`^Added ${first.firm}\\. Type its phone number below, then tap Save\\.`));
  const li = line.parentNode;
  assert.equal(li.tagName, "LI");
  assert.ok(li.querySelector("form"), "the line is inside the li that holds the open form");
  assert.ok(li.childNodes.indexOf(line) < li.childNodes.indexOf(li.querySelector("form")), "above the form");
  button(line, "Undo").click();
  assert.equal(s.saved.length, 2);
  assert.equal((s.plan.contacts ?? []).length, 0, "the Undo leaves no contact");
  assert.ok(!all(s.root).some((e) => e.tagName === "FORM" && e.querySelector('input[name="phone"]') && e.closest("li")), "no contact's form is left open");
  assert.match(squeeze(textOf(all(s.root).find((e) => e.className === "notice ok"))), new RegExp(`^${first.firm} is off your contacts again\\.`));
});

test("Contacts, family: 'Add all N' writes the N suggestions in one update, says so, and its Undo writes them back out", () => {
  const s = live(familyPlan(T));
  const sug = contacts(s.plan).suggestions;
  assert.ok(sug.length >= 2);
  const b = button(s.root, `Add all ${sug.length}`);
  assert.ok(b && b.classList.contains("secondary"), "outlined");
  b.click();
  assert.equal(s.saved.length, 1, "one update");
  assert.deepEqual(s.plan.contacts.map((c) => c.firm).sort(), sug.map((x) => x.firm).sort());
  assert.deepEqual(contacts(s.plan).suggestions, []);
  const line = all(s.root).find((e) => e.className === "notice ok");
  assert.match(squeeze(textOf(line)), new RegExp(`^${sug.length} contacts added from your accounts and policies\\. Type a phone number for each\\.`));
  button(line, "Undo").click();
  assert.equal(s.saved.length, 2);
  assert.equal((s.plan.contacts ?? []).length, 0, "the Undo takes back exactly that update");
  assert.equal(contacts(s.plan).suggestions.length, sug.length);
});

test("Contacts: 'Add someone' in the hero stays the one filled button; the packet row says 'If something happens to us'", async () => {
  const d = await L.draw("household/contacts", "family");
  assert.ok(!d.error, d.error);
  assert.deepEqual(filledOf(d.root), ["Add someone"]);
  const p = familyPlan(T);
  p.contacts = [{ id: "c1", role: "emergency", name: "Pat Example", phone: "555-0100" }];
  const s = live(p);
  assert.match(squeeze(textOf(s.root)), /What would your family need if something happened to you\? If something happens to us ›/);
});
