// tests/uk-k4-capital-gains.test.mjs -- usability review 2026-11-26 (p9-cg-after-add, p9-hero-density-everywhere,
// p9-notice-wording-help) on Capital gains: a save's green line names the sale and what the year's sales now add in tax
// (the headline's own figure, worked from the plan as saved), with one Undo, and stands under the row it is about; the first
// card is the headline and one short idea; the rates wait in a shut part; Schedule D and the 3.8% tax are said in plain words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { compute } from "../modules/taxes/capital-gains/compute.js";
import { taxWords, saleWords, savedLine } from "../modules/taxes/capital-gains/view.js";

const T = "2026-11-29";
const PAGE = "taxes/capital-gains";
const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const strip = (p) => { const c = structuredClone(p); delete c.meta; return c; };
const notes = (root) => root.all().filter((e) => e.classList.contains("notice") && e.classList.contains("ok"));
const h1 = (root) => textOf(root.all().find((e) => e.tagName === "H1"));
const tax$ = (s) => (/about (\$[\d,]+) of tax/.exec(s) ?? [])[1];
const withSales = (...gains) => { const p = familyPlan(T); p.taxes.gains = gains; return p; };
const VTI = { id: "s1", name: "100 VTI", proceeds: 30000, basis: 20000, held: "long" };

/** The page drawn in the stand-in document with a live store, as tests/ue-e1-remove-undo.test.mjs's live() (a test file is
 * not imported: its tests would run here too). */
function live(page, plan0) {
  const st = { plan: migrate(structuredClone(plan0)) };
  const store = { get: () => st.plan, update: (fn) => { const c = structuredClone(st.plan); fn(c); st.plan = c; }, backend: () => "local", sandbox: () => true };
  const route = { group: page.split("/")[0], id: page.split("/")[1], rest: [], query: {} };
  let V = null;
  const draw = async () => {
    V ??= await import(new URL(`../modules/${page}/view.js`, import.meta.url));
    const root = new FakeElement("main");
    await V.render(root, { ui, fmt: { ...fmt, today: () => T }, plan: st.plan, store, route, module: { group: route.group, id: route.id } });
    await new Promise((r) => setTimeout(r, 0));
    return root;
  };
  return { st, draw };
}

/** Fill the open sale form and tap its button (the kit's submit). */
function addSale(root, { name, proceeds, basis, held = "long" }) {
  const f = root.all().find((e) => e.tagName === "FORM");
  assert.ok(f, "the sale form is open");
  const set = (k, v) => { const el = f.all().find((x) => x.getAttribute?.("name") === k); assert.ok(el, `box ${k}`); el.value = String(v); };
  set("name", name); set("proceeds", proceeds); set("basis", basis); set("held", held);
  f.reset = () => {};
  f.dispatch("submit");
}
const openForm = async (L, root) => { const b = root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "+ Add a sale"); if (b) { b.click(); await new Promise((r) => setTimeout(r, 0)); } return root; };

test("the words: a gain, a loss, a loss carried over, several sales, none", () => {
  const one = compute(withSales(VTI), { today: T });
  assert.equal(saleWords(one.rows[0], money), "100 VTI, a $10,000 long-term gain.");
  assert.match(taxWords(one, money), /^Your 2026 sale now adds about \$[\d,]+ of tax\.$/);
  assert.equal(tax$(taxWords(one, money)), money(one.taxOnGains));
  const loss = compute(withSales({ id: "s2", name: "Bond fund", proceeds: 4000, basis: 6000, held: "short" }), { today: T });
  assert.equal(saleWords(loss.rows[0], money), "Bond fund, a $2,000 short-term loss.");
  assert.equal(taxWords(loss, money), `Your 2026 sale now takes about ${money(loss.lossSaves)} off your tax.`);
  const big = compute(withSales({ id: "s3", name: "Old fund", proceeds: 1000, basis: 9000, held: "long" }), { today: T });
  assert.equal(taxWords(big, money), `Your 2026 sale now takes about ${money(big.lossSaves)} off your tax, and $5,000 of the loss carries to next year.`);
  const two = compute(withSales(VTI, { id: "s4", name: "Index fund", proceeds: 8000, basis: 5000, held: "short" }), { today: T });
  assert.match(taxWords(two, money), /^Your 2 sales in 2026 now add about \$[\d,]+ of tax\.$/);
  const even = compute(withSales({ id: "s5", name: "Cash fund", proceeds: 5000, basis: 5000, held: "long" }), { today: T });
  assert.equal(saleWords(even.rows[0], money), "Cash fund, sold for what it cost: no gain or loss.");
  assert.equal(taxWords(even, money), "Your 2026 sale now adds no tax.");
  assert.equal(taxWords(compute(familyPlan(T), { today: T }), money), "With no sale on file for 2026, your sales add no tax.");
  assert.equal(savedLine(one, { kind: "add", id: "s1", first: true }, money), `Sale added. Your first this year: 100 VTI, a $10,000 long-term gain. ${taxWords(one, money)}`);
  assert.equal(savedLine(two, { kind: "save", id: "s4" }, money), `Sale saved. Index fund, a $3,000 short-term gain. ${taxWords(two, money)}`);
});

test("the first sale added: the line names it and the tax the headline says, under its row, with an Undo that takes it off", async () => {
  const L = live(PAGE, familyPlan(T)), before = strip(L.st.plan);
  let root = await L.draw();
  assert.equal(h1(root), "Selling something this year?", "design log 'Capital gains before any sale': the question stands");
  addSale(root, { name: "100 VTI", proceeds: 30000, basis: 20000 });
  root = await L.draw();
  const [n] = notes(root);
  assert.ok(n, "a green line");
  assert.match(textOf(n), /^Sale added\. Your first this year: 100 VTI, a \$10,000 long-term gain\. Your 2026 sale now adds about \$[\d,]+ of tax\./);
  assert.ok(tax$(textOf(n)) && h1(root).includes(tax$(textOf(n))), `the line's tax is the headline's (${h1(root)})`);
  // the line stands right under the row it names, outside any row (so the shell brings that row under the top bar)
  const card = n.parentNode;
  const kids = card.children, at = kids.indexOf(n);
  assert.ok(at > 0 && kids[at - 1].tagName === "UL" && textOf(kids[at - 1]).includes("100 VTI"), "under the list run that ends with the new row");
  assert.ok(!n.closest?.("li"), "not in a row of its own");
  const undo = n.querySelectorAll("button").find((b) => textOf(b) === "Undo");
  assert.ok(undo, "one Undo");
  undo.click();
  assert.deepEqual(strip(L.st.plan), before, "Undo takes the sale off");
  root = await L.draw();
  assert.ok(textOf(root).includes("100 VTI is off the list again."));
  assert.equal(h1(root), "Selling something this year?");
});

test("several sales, a loss: the line says what the year's sales now do, and a change saved says so with Undo", async () => {
  const L = live(PAGE, withSales(VTI));
  let root = await L.draw();
  root = await openForm(L, root);
  addSale(root, { name: "Bond fund", proceeds: 4000, basis: 30000, held: "short" });
  root = await L.draw();
  const t = textOf(notes(root)[0]);
  const d = compute(L.st.plan, { today: T });
  assert.equal(t.replace(/Undo$/, "").trim(), `Sale added. Bond fund, a $26,000 short-term loss. Your 2 sales in 2026 now take about ${money(d.lossSaves)} off your tax, and ${money(-d.gains.carryForward)} of the loss carries to next year.`);
  assert.ok(h1(root).includes(money(d.lossSaves)), "the headline's figure");
  // edit the first sale
  const row = root.all().find((e) => e.tagName === "LI" && textOf(e).includes("100 VTI"));
  row.click();
  await new Promise((r) => setTimeout(r, 0));
  const before = strip(L.st.plan);
  addSale(root, { name: "100 VTI", proceeds: 60000, basis: 20000 });
  root = await L.draw();
  const n = notes(root)[0];
  assert.match(textOf(n), /^Sale saved\. 100 VTI, a \$40,000 long-term gain\. Your 2 sales in 2026 now add about \$[\d,]+ of tax\./);
  assert.ok(h1(root).includes(tax$(textOf(n))));
  n.querySelectorAll("button").find((b) => textOf(b) === "Undo").click();
  assert.deepEqual(strip(L.st.plan), before, "Undo puts the sale back as it was");
  root = await L.draw();
  assert.ok(textOf(root).includes("100 VTI is back as it was."));
});

test("the last sale removed: the line says no sale is left and no tax, with Undo; the page asks again", async () => {
  const L = live(PAGE, withSales(VTI)), before = strip(L.st.plan);
  let root = await L.draw();
  root.all().find((e) => e.tagName === "LI" && textOf(e).includes("100 VTI")).click();
  await new Promise((r) => setTimeout(r, 0));
  root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Remove this sale").click();
  root = await L.draw();
  const n = notes(root)[0];
  assert.match(textOf(n), /^100 VTI removed from this year's sales\. With no sale on file for 2026, your sales add no tax\./);
  assert.equal(h1(root), "Selling something this year?");
  n.querySelectorAll("button").find((b) => textOf(b) === "Undo").click();
  assert.deepEqual(strip(L.st.plan), before);
  root = await L.draw();
  assert.ok(textOf(root).includes("100 VTI is back."));
});

test("the first card: the headline and about 25 words; the rates wait shut in 'How this is worked out'; plain words", async () => {
  for (const plan of [withSales(VTI), withSales(VTI, { id: "s4", name: "Index fund", proceeds: 8000, basis: 5000, held: "short" }), withSales({ id: "s3", name: "Old fund", proceeds: 1000, basis: 9000, held: "long" }), emptyPlan(), familyPlan(T)]) {
    const L = live(PAGE, plan);
    const root = await L.draw();
    const hero = root.all().find((e) => e.classList.contains("hero"));
    const lede = hero.all().find((e) => e.classList.contains("lede"));
    assert.ok(words(textOf(lede)) <= 26, `about 25 words: "${textOf(lede)}"`);
    assert.ok(!hero.all().some((e) => e.classList.contains("muted")), "no grey paragraph in the first card");
    const how = root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "rates");
    assert.ok(how, "the rates part");
    assert.ok(!how.open, "shut");
    assert.equal(textOf(how.all().find((e) => e.classList.contains("fold-status"))), "0, 15 or 20%");
    const t = textOf(root);
    assert.ok(!/surtax/.test(t), "no 'surtax'");
    assert.ok(!/\(Schedule D\)/.test(t) && (!/Schedule D/.test(t) || /Schedule D, the form that lists sales/.test(t)), "Schedule D said in plain words");
  }
});

test("opening the rates part writes nothing to the plan", async () => {
  const L = live(PAGE, withSales(VTI)), before = strip(L.st.plan);
  const root = await L.draw();
  const how = root.all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "rates");
  how.open = true; how.dispatch?.("toggle");
  assert.deepEqual(strip(L.st.plan), before);
  assert.ok(/An extra 3\.8% tax on investment income/.test(textOf(how)));
});
