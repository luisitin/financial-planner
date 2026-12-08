// tests/va-a6-property.test.mjs -- batch va track a6 (usability review 2026-11-26: p3-home-first, p3-vehicles-form,
// p3-rental-form, p3-way-on-property; first-view j57, j73, j80): Your home, Vehicles and Rental analysis open on a short
// first card, one filled button, "More on this" rows that name their pages; a new car's form opens on two boxes and a
// rental's on five with "Already on Net worth?" folded; what the forms save is what the old ones saved.
// Invented households only (qa/).
import test from "node:test";
import assert from "node:assert/strict";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { landlordPlan } from "../qa/fixtures/round8-households.mjs";

const T = "2026-11-26";
const url = (id) => new URL(`../modules/property/${id}/view.js`, import.meta.url).href;
const shut = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open")) return true; return false; };
const filled = (root) => root.all().filter((e) => ((e.tagName === "A" && e.classList.contains("btn") && !e.classList.contains("secondary"))
  || (e.tagName === "BUTTON" && !e.classList.contains("secondary") && !e.classList.contains("link"))) && !shut(e)).map((e) => textOf(e).trim());
const words = (s) => s.trim().split(/\s+/).filter(Boolean).length;
// the first card's words under its headline
const firstCardWords = (root) => {
  const card = root.all().find((e) => e.classList?.contains("card"));
  const head = card.all().find((e) => /^H[12]$/.test(e.tagName));
  return words(textOf(card)) - (head ? words(textOf(head)) : 0);
};
const linkRows = (root) => {
  const sec = root.all().find((e) => e.dataset?.links !== undefined);
  return sec ? sec.all().filter((e) => e.tagName === "A").map((a) => ({ href: a.getAttribute("href"), ask: textOf(a.all().find((x) => x.className === "t")).trim(), says: textOf(a.all().find((x) => x.className === "d") ?? { textContent: "" }).trim() })) : [];
};
const visibleBoxes = (root) => root.all().filter((b) => /^(INPUT|SELECT|TEXTAREA)$/.test(b.tagName) && b.getAttribute("type") !== "hidden" && !shut(b)).map((b) => b.getAttribute("name"));
const box = (root, name) => root.all().find((e) => e.getAttribute?.("name") === name);
const withCar = () => { const p = migrate(emptyPlan()); p.accounts.push({ id: "car-a", name: "Hatchback", type: "vehicle", balance: 9000 }); return p; };
const withRental = () => landlordPlan();
const PLANS = { family: () => familyPlan(T), renterDebt: renterDebtPlan, retiredCouple: retiredCouplePlan, empty: () => migrate(emptyPlan()), rental: withRental, car: withCar };

for (const id of ["home", "vehicles", "rental"]) {
  test(`${id}: on every household the first card is at most 40 words, one filled button, and every "More on this" row names its page`, async () => {
    for (const [name, make] of Object.entries(PLANS)) {
      const r = await renderPage(url(id), make(), T, { route: { rest: [], query: {} } });
      assert.ok(firstCardWords(r.root) <= 40, `${id}/${name}: first card ${firstCardWords(r.root)} words`);
      assert.equal(filled(r.root).length, 1, `${id}/${name}: filled ${JSON.stringify(filled(r.root))}`);
      const rows = linkRows(r.root);
      // an empty Your home has its one step (Add your home) and no rows; every other state has its own "More on this"
      if (!(id === "home" && !/Worth/.test(r.text()))) assert.ok(rows.length >= 1, `${id}/${name}: a "More on this" card`);
      for (const row of rows) assert.ok(row.says.length > 0 && /\?$/.test(row.ask), `${id}/${name}: ${row.ask} names no page`);
    }
  });
}

test("home: the empty card is two short lines; with a home, 'Year's total', 'Later years', and the growth row opens the details on the price", async () => {
  const e = await renderPage(url("home"), migrate(emptyPlan()), T);
  assert.match(e.text(), /No home on file yet Add your home on Net worth with what it is worth today; this page then shows how much is yours, its yearly cost and what selling would leave\. The mortgage goes in as its own account\./);
  assert.equal(e.root.all().find((a) => a.tagName === "A" && a.classList.contains("btn")).getAttribute("href"), "#/balance/net-worth?add=property&back=property/home");
  const f = await renderPage(url("home"), familyPlan(T), T, { route: { rest: [], query: { show: "purchasePrice" } } });
  const way = f.root.all().find((a) => a.tagName === "A" && /^Add what you paid and when/.test(textOf(a)));
  assert.equal(way.className, "hm-way");
  assert.equal(way.getAttribute("href"), "#/property/home?show=purchasePrice");
  const details = f.root.all().find((x) => x.tagName === "DETAILS" && x.dataset?.part === "details");
  assert.ok(details.hasAttribute("open") && box(details, "purchasePrice"), "the details part opens on the price box");
  assert.match(f.text(), /Year's total \$/);
  assert.ok(f.root.all().some((x) => x.tagName === "H2" && textOf(x).trim() === "Later years"));
  assert.doesNotMatch(f.text(), /below, to see its growth/);
  assert.deepEqual(linkRows(f.root).map((r) => r.says), ["Mortgage", "Renovation"]);
});

test("vehicles: a new car's form shows two boxes, the three moved boxes keep their help; with a car, 'Save for the next car' is the filled step", async () => {
  const e = await renderPage(url("vehicles"), migrate(emptyPlan()), T);
  assert.deepEqual(visibleBoxes(e.root), ["name", "value"]);
  const t = e.text();
  assert.match(t, /No car on file yet/);
  assert.match(t, /Left empty, we count 12,000 miles\./); assert.match(t, /Left empty, we count \$1,500 a year\./);
  const how = e.root.all().find((x) => x.tagName === "DETAILS" && x.dataset?.part === "how");
  assert.ok(how && !how.hasAttribute("open"), "How this is worked out starts shut");
  how.setAttribute("open", ""); how.dispatch("toggle");
  assert.match(textOf(how), /A car's year adds up the value it loses, fuel, insurance, upkeep and repairs, and registration and fees\./);
  how.removeAttribute("open"); how.dispatch("toggle");
  assert.equal(e.saved.length, 0, "opening and shutting writes nothing");
  assert.deepEqual(linkRows(e.root).map((r) => [r.href, r.says]), [["#/goals/vehicle", "Vehicle"], ["#/property/purchase", "Big purchase planner"]]);
  const c = await renderPage(url("vehicles"), renterDebtPlan(), T);
  assert.deepEqual(filled(c.root), ["Save for the next car ›"]);
  assert.deepEqual(linkRows(c.root).map((r) => r.says), ["Auto, home, umbrella", "Debts"]);
});

test("vehicles: a new car saved through the two-box form is the car the five-box form saved", async () => {
  const e = await renderPage(url("vehicles"), migrate(emptyPlan()), T);
  box(e.root, "name").value = "Hatchback"; box(e.root, "value").value = "8000";
  box(e.root, "milesYear").value = "9000"; box(e.root, "insuranceYear").value = "1100";
  box(e.root, "value").closest("form").dispatch("submit");
  assert.equal(e.saved.length, 1);
  const { id, ...car } = e.saved[0].property.find((x) => x.kind === "vehicle");
  assert.ok(id);
  assert.deepEqual(car, { kind: "vehicle", accountId: null, name: "Hatchback", value: 8000, milesYear: 9000, insuranceYear: 1100, loanAccountId: "",
    mpg: null, fuelPrice: null, maintenanceYear: null, registrationYear: null, loss: null });
});

test("rental: with a home on Net worth the first form is five boxes, 'Already on Net worth?' folded; a pick still saves as before", async () => {
  const r = await renderPage(url("rental"), familyPlan(T), T);
  assert.match(r.text(), /No rental on file yet/);
  assert.deepEqual(visibleBoxes(r.root), ["name", "value", "rentMonthly", "propertyTax", "insurance"]);
  const pick = box(r.root, "accountId");
  assert.ok(pick && shut(pick), "the picker waits under More details (optional)");
  assert.match(r.text(), /Already on Net worth\? No House \(\$380,000\) Pick it so it is counted once, at the value there\./);
  assert.match(r.text(), /Or pick it from Net worth under More details\./);
  box(r.root, "name").value = "House"; pick.value = "a-home"; box(r.root, "rentMonthly").value = "1800"; box(r.root, "insurance").value = "900";
  pick.closest("form").dispatch("submit");
  assert.equal(r.saved.length, 1);
  const item = r.saved[0].property.find((x) => x.kind === "rental");
  assert.deepEqual([item.name, item.accountId, item.rentMonthly, item.insurance, item.value ?? null], ["House", "a-home", 1800, 900, null]);
  // with rentals: both rows name their pages
  const w = await renderPage(url("rental"), withRental(), T);
  assert.deepEqual(linkRows(w.root).map((x) => x.says), ["Net worth", "Federal estimate"]);
});
