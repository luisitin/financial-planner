// tests/ue-e3-own.test.mjs -- batch ue, track e3 (What you own and your home): the behaviour and the sentences this track changed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import * as ui from "../core/ui/dom.js";
import * as fmt from "../core/format.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { compute as worthOf } from "../modules/balance/net-worth/compute.js";
import { compute as liquidityOf } from "../modules/balance/liquidity/compute.js";
import { render as netWorth, ownOweWords, usualDate, cashLine } from "../modules/balance/net-worth/view.js";

const T = "2026-11-16";
const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
function household() {
  const p = emptyPlan();
  p.household.people = [{ id: "a", name: "Ana", role: "self", birthDate: "1988-01-01" }];
  p.accounts.push(
    { id: "h", name: "House", type: "property", balance: 380000, asOf: "2026-11-11" },
    { id: "c", name: "Checking", type: "checking", balance: 4200, asOf: "2026-11-11" },
    { id: "s", name: "Savings", type: "savings", balance: 11500, asOf: "2026-10-01" },
    { id: "m", name: "Mortgage", type: "mortgage", balance: 265000, asOf: "2026-11-11" },
    { id: "v", name: "Visa card", type: "credit", balance: 6400, asOf: "2026-11-11" });
  p.expenses.push({ id: "e1", name: "Rent", category: "housing", amount: 2000, period: "monthly", essential: true });
  return p;
}
/** Net worth drawn with a store that keeps its changes and draws again, as the app does. */
function page(plan, query = {}) {
  const P = { plan: migrate(structuredClone(plan)), saved: [], asked: [] };
  const route = { rest: [], query };
  const keys = { "balance/net-worth": (p, o) => worthOf(p, o), "balance/liquidity": (p, o) => liquidityOf(p, o) };
  P.draw = () => {
    P.root = new FakeElement("main");
    netWorth(P.root, { ui: { ...ui, confirm: (t) => { P.asked.push(t); return true; } }, fmt: { ...fmt, today: () => T }, plan: P.plan, route,
      computeOf: (k, o = {}) => keys[k]?.(P.plan, { today: T, ...o }) ?? null,
      store: { get: () => P.plan, update: (fn) => { const d = structuredClone(P.plan); fn(d); P.saved.push(d); P.plan = d; P.draw(); } }, redraw: () => P.draw() });
    return P;
  };
  P.text = () => textOf(P.root);
  P.rows = () => P.root.all().filter((e) => e.classList?.contains("nw-row"));
  P.row = (name) => P.rows().find((li) => textOf(li.querySelector(".rec-title")) === name);
  P.button = (t, within = P.root) => within.all().find((e) => e.tagName === "BUTTON" && textOf(e) === t);
  // a phone row's own buttons, on its name line (the owner's choice, design log 2026-09-15: B)
  P.edit = (name) => P.button("Edit", P.row(name).querySelector(".rec-actions"));
  P.del = (name) => P.button("Delete", P.row(name).querySelector(".rec-actions"));
  return P.draw();
}

test("Net worth, first view: the figure, one sentence of what it is made of, the rest one quiet row; Edit and Delete on every phone row", () => {
  assert.equal(ownOweWords({ assets: 395700, liabilities: 271400 }, money), "You own $395,700 and owe $271,400.");
  assert.equal(ownOweWords({ assets: 4200, liabilities: 0 }, money), "You own $4,200 and owe nothing.");
  assert.equal(ownOweWords({ assets: 0, liabilities: 900 }, money), "You own nothing on file yet and owe $900.");
  const P = page(household());
  const hero = P.root.all().find((e) => e.dataset?.nwHero !== undefined);
  assert.match(textOf(hero), /You own \$395,700 and owe \$271,400\./);
  const more = hero.all().find((e) => e.tagName === "DETAILS");
  assert.equal(more.dataset.part, "numbers"); assert.equal(more.hasAttribute("open"), false, "shut");
  assert.match(textOf(more.querySelector("summary")), /^2 more numbers/);
  const narrow = P.root.all().find((e) => e.tagName === "DIV" && String(e.className) === "only-narrow");
  assert.equal(narrow.all().filter((e) => e.tagName === "BUTTON").length, 2 * P.rows().length, "two buttons a row, nothing else");
  assert.deepEqual(narrow.all().filter((e) => e.tagName === "H3").map(textOf), ["What you own", "What you owe"]);
  // the usual day said once; a row from another day says its own
  assert.equal(usualDate(["2026-11-11", "2026-11-11", "2026-10-01", null]), "2026-11-11");
  assert.equal(usualDate(["2026-11-11"]), null, "one row: no usual day");
  assert.match(textOf(narrow), /^Balances as of 11\/11\/2026\. What you own/);
  assert.match(textOf(narrow), /Savings Edit Delete Savings or money market \$11,500 as of 10\/1\/2026/);
  assert.doesNotMatch(textOf(P.row("Checking")), /as of/);
  // the way on: questions, never this page
  // each row a question with its page's menu name under it (us-s1, docs/OPTIONAL.md R33)
  assert.match(P.text(), /More on this What do my debts cost\? Debts › How long would my cash last\? Emergency fund › What could I be worth in ten years\? Net worth projection › Can I print it all on one page\? Balance sheet ›/);
});

test("Net worth: the cash figure is Cash on hand's own (one function, one figure on both pages)", () => {
  const p = migrate(household());
  const q = liquidityOf(p, { today: T });
  const c = cashLine({ computeOf: (k, o) => (k === "balance/liquidity" ? liquidityOf(p, o) : null) }, worthOf(p, { today: T }), { ...fmt, today: () => T }, "USD");
  assert.equal(c.value, fmt.money(q.now, "USD"));
  assert.match(c.sub, /^covers .* of the bills you have to pay/);
  assert.equal(c.href, "#/balance/liquidity");
  // with no such answer (a stand-in), the old figure: what is cash or easy to sell
  const d = worthOf(p, { today: T });
  assert.equal(cashLine({}, d, { ...fmt, today: () => T }, "USD").value, fmt.money(d.liquid, "USD"));
});

// The owner's choice of 2026-09-15 (design log, Pass 2 round 4, finding 1: B) and docs/OPTIONAL.md R9 row 10: every row of the
// phone list keeps Edit and Delete in sight on its name line, never behind a tap on the row or inside a shut part.
test("Net worth: every phone row, owned and owed, has its Edit and its Delete in sight on the name line, the amount under them", () => {
  for (const plan of [household(), migrate(familyPlan(T))]) {
    const P = page(plan);
    const rows = P.rows();
    assert.ok(rows.length >= 5, `${rows.length} rows`);
    for (const li of rows) {
      const name = textOf(li.querySelector(".rec-title"));
      const head = li.childNodes[0];
      assert.equal(String(head.className), "rec-head", `${name}: the name line first`);
      const acts = head.childNodes.find((e) => e.classList?.contains("rec-actions"));
      assert.ok(acts, `${name}: its buttons are on the name line`);
      assert.equal(acts.closest("details"), null, `${name}: not inside a shut part`);
      const [ed, del] = acts.childNodes;
      assert.equal(textOf(ed), "Edit", `${name}: Edit`); assert.equal(String(ed.className), "secondary small");
      assert.equal(textOf(del), "Delete", `${name}: Delete`); assert.equal(String(del.className), "danger small");
      assert.ok(li.childNodes[1].querySelector(".rec-value"), `${name}: the amount on the second line`);
      assert.equal(li.getAttribute("role"), null, `${name}: the row itself is not a button`);
      assert.doesNotMatch(textOf(li), /›/, `${name}: no arrow`);
    }
    assert.deepEqual([...new Set(rows.map((li) => li.parentNode.dataset.group))], ["own", "owe"], "both groups");
  }
});

test("Net worth: Delete then Undo leaves the plan exactly as before", () => {
  for (const [plan, name] of [[household(), "Checking"], [household(), "Mortgage"], [migrate(familyPlan(T)), null]]) {
    const P = page(plan);
    const who = name ?? textOf(P.rows().at(-1).querySelector(".rec-title"));
    const before = structuredClone(P.plan);
    P.del(who).dispatch("click");
    assert.deepEqual(P.asked, [], "no pop-up");
    assert.equal(P.plan.accounts.length, before.accounts.length - 1, `${who} is off`);
    P.button("Undo", P.root.all().find((e) => e.classList?.contains("nw-note"))).dispatch("click");
    assert.deepEqual(P.plan, before, `${who}: the plan deep-equal to before`);
  }
});

test("Net worth: Edit opens the row's own form right under it; Cancel puts the row back alone", () => {
  const P = page(household());
  const li = P.row("Checking");
  P.edit("Checking").dispatch("click");
  const next = li.parentNode.childNodes[li.parentNode.childNodes.indexOf(li) + 1];
  assert.ok(next?.classList?.contains("rec-form"), "the form is the next item of the list");
  assert.ok(next.all().find((e) => e.getAttribute?.("name") === "balance"), "with the balance box");
  assert.equal(P.button("Remove Checking", next), undefined, "no second Remove in the form: Delete is on the row (one place for one action)");
  assert.equal(P.root.all().filter((e) => e.tagName === "FORM").length, 1, "one form open");
  P.button("Cancel", next).dispatch("click");
  assert.equal(P.root.all().filter((e) => e.classList?.contains("rec-form")).length, 0);
  // (the wide table keeps Edit alone, as the track drew it: its form, under the table row, keeps "Remove <name>")
  const tr = P.root.all().find((e) => e.tagName === "TR" && /^Checking/.test(textOf(e)));
  const tEdit = P.button("Edit", tr);
  tEdit.dispatch("click", { currentTarget: tEdit });
  const under = tr.parentNode.childNodes[tr.parentNode.childNodes.indexOf(tr) + 1];
  assert.ok(under && P.button("Remove Checking", under), "the table row's form has its Remove");
  P.button("Cancel", under).dispatch("click");
  assert.equal(P.root.all().filter((e) => e.classList?.contains("rec-form")).length, 0);
  // ?edit=<id> (another page sends here): the same form, under its row
  const Q = page(household(), { edit: "s" });
  const s = Q.row("Savings");
  assert.ok(s.parentNode.childNodes[s.parentNode.childNodes.indexOf(s) + 1]?.classList?.contains("rec-form"));
});

test("e3-P1: each row's form is named for its account, so typing left in one is kept for that account (core/place.js reads the name)", () => {
  const P = page(household());
  const formIn = (li) => li.parentNode.childNodes[li.parentNode.childNodes.indexOf(li) + 1];
  P.edit("Checking").dispatch("click");
  const a = formIn(P.row("Checking")).all().find((e) => e.classList?.contains("nw-edit"));
  assert.equal(a?.getAttribute("aria-label"), "Change Checking", "the form's section names the account, as the old heading 'Edit Checking' did");
  assert.ok(a.all().some((e) => e.tagName === "FORM"), "the form sits in that section");
  assert.equal(a.all().filter((e) => /^H[1-4]$/.test(e.tagName)).length, 0, "no heading inside that would name it otherwise");
  P.edit("Savings").dispatch("click");
  const b = formIn(P.row("Savings")).all().find((e) => e.classList?.contains("nw-edit"));
  assert.equal(b?.getAttribute("aria-label"), "Change Savings", "another row: another name, so the two forms are never the same form");
  assert.equal(P.root.all().filter((e) => e.tagName === "FORM").length, 1, "still one form open");
});

test("e3-P13/G6: a second tap on Edit shuts the form, and Edit says whether it is open; a tap on the row itself opens nothing", () => {
  const P = page(household());
  const li = P.row("Checking"), ed = P.edit("Checking");
  li.dispatch("click");
  assert.equal(P.root.all().filter((e) => e.classList?.contains("rec-form")).length, 0, "the row is not a button");
  assert.equal(ed.getAttribute("aria-expanded"), "false");
  ed.dispatch("click");
  assert.equal(ed.getAttribute("aria-expanded"), "true");
  assert.equal(P.root.all().filter((e) => e.classList?.contains("rec-form")).length, 1);
  ed.dispatch("click");
  assert.equal(P.root.all().filter((e) => e.classList?.contains("rec-form")).length, 0, "shut again");
  assert.equal(ed.getAttribute("aria-expanded"), "false");
  assert.equal(P.saved.length, 0, "opening or closing never changes the plan");
});

test("e3-P10: a row's save says the new net worth when it moved", () => {
  const P = page(household());
  P.edit("House").dispatch("click");
  const box = (n) => P.root.all().find((e) => e.getAttribute?.("name") === n && e.closest?.(".rec-form"));
  box("balance").value = "395,000";
  P.root.all().find((e) => e.tagName === "FORM" && e.closest?.(".rec-form")).dispatch("submit");
  assert.equal(P.plan.accounts.find((a) => a.id === "h").balance, 395000);
  assert.match(P.text(), /House saved\. Your net worth is now \$139,300\./);
  // a save that moves nothing says only that it is saved
  P.edit("Checking").dispatch("click");
  P.root.all().find((e) => e.tagName === "FORM" && e.closest?.(".rec-form")).dispatch("submit");
  assert.match(P.text(), /Checking saved\.(?! Your net worth)/);
});

test("Net worth: Delete takes the account off at once, says so where it stood with Undo, and Undo puts it back", () => {
  const P = page(household());
  P.del("Checking").dispatch("click");
  assert.deepEqual(P.asked, [], "no pop-up");
  assert.equal(P.saved.length, 1);
  assert.equal(P.plan.accounts.some((a) => a.id === "c"), false);
  const note = P.root.all().find((e) => e.classList?.contains("nw-note"));
  assert.match(textOf(note), /^Checking removed\./);
  const kids = note.parentNode.childNodes;
  assert.equal(textOf(kids[kids.indexOf(note) - 1].querySelector(".rec-title")), "Savings", "where the row stood: under the one above it (Savings, $11,500, sorts above Checking, $4,200)");
  P.button("Undo", note).dispatch("click");
  assert.equal(P.plan.accounts.find((a) => a.id === "c")?.balance, 4200, "back, as it was");
  assert.match(P.text(), /Checking is back\./);
  // the first row of a group: its line goes first in that group
  P.del("Mortgage").dispatch("click");
  const ul = P.root.all().find((e) => e.dataset?.group === "owe");
  assert.match(textOf(ul.childNodes[0]), /^Mortgage removed\./);
});

test("Net worth: a saved total is removed at once with Undo", () => {
  const p = household();
  p.netWorthHistory = [{ date: "2026-01-01", assets: 1, liabilities: 0, netWorth: 1 }, { date: "2026-06-01", assets: 2, liabilities: 0, netWorth: 2 }];
  const P = page(p);
  const removes = P.root.all().filter((e) => e.tagName === "BUTTON" && textOf(e) === "Remove" && e.closest("li"));
  removes[removes.length - 1].dispatch("click");
  assert.deepEqual(P.asked, []);
  assert.deepEqual(P.plan.netWorthHistory.map((h) => h.date), ["2026-06-01"]);
  const n = P.root.all().find((e) => e.classList?.contains("notice") && /The totals of 1\/1\/2026 are removed\./.test(textOf(e)));
  P.button("Undo", n).dispatch("click");
  assert.deepEqual(P.plan.netWorthHistory.map((h) => h.date), ["2026-01-01", "2026-06-01"]);
  assert.match(P.text(), /The totals of 1\/1\/2026 are back\./);
});

// ---------------------------------------------------------------- What you own (p3-assets-kind-default, p3-assets-form-long)
import { render as assetsPage, guessKind, FIRST_BOXES } from "../modules/balance/assets/view.js";
function assets(plan) {
  const P = { plan: migrate(structuredClone(plan)), saved: [], asked: [] };
  P.draw = () => {
    P.root = new FakeElement("main");
    assetsPage(P.root, { ui: { ...ui, confirm: (t) => { P.asked.push(t); return true; } }, fmt: { ...fmt, today: () => T }, plan: P.plan, route: { rest: [], query: {} },
      store: { get: () => P.plan, update: (fn) => { const d = structuredClone(P.plan); fn(d); P.saved.push(d); P.plan = d; P.draw(); } } });
    return P;
  };
  P.text = () => textOf(P.root);
  P.button = (t, within = P.root) => within.all().find((e) => e.tagName === "BUTTON" && textOf(e) === t);
  return P.draw();
}
const withThings = () => { const p = household(); p.belongings = [{ id: "b1", name: "Laptop", kind: "electronics", paid: 1500, bought: "2024-10-31", life: 5 }]; return p; };

test("What you own: a kind is guessed from the name only when the name says it", () => {
  assert.equal(guessKind("Sofa"), "furniture");
  assert.equal(guessKind("Grey corner couch"), "furniture");
  assert.equal(guessKind("MacBook Air"), "electronics");
  assert.equal(guessKind("Engagement ring"), "jewelry");
  assert.equal(guessKind("Road bike"), "sports");
  assert.equal(guessKind("Washing machine"), "appliances");
  assert.equal(guessKind("Grandma's quilt"), "", "nothing sure: no kind picked");
  assert.equal(guessKind(""), "");
});

test("What you own, the add form: no kind chosen until tapped, four boxes first, the other seven one quiet tap away", () => {
  const P = assets(withThings());
  P.button("+ Add another belonging").dispatch("click");
  const form = P.root.all().find((e) => e.tagName === "FORM");
  const kind = form.all().find((e) => e.getAttribute?.("name") === "kind");
  assert.equal(kind.value, "", "Kind starts empty");
  assert.equal(textOf(kind.childNodes[0]), "Choose one");
  assert.ok(kind.hasAttribute("required"), "and must be picked");
  const fold = form.all().find((e) => e.tagName === "DETAILS");
  assert.match(textOf(fold.querySelector("summary")), /^More details \(optional\)/);
  assert.equal(fold.hasAttribute("open"), false, "shut on a new belonging");
  const named = (within) => within.all().filter((e) => ["INPUT", "SELECT"].includes(e.tagName)).map((e) => e.getAttribute("name"));
  assert.deepEqual(named(form).filter((n) => !named(fold).includes(n)), FIRST_BOXES);
  assert.deepEqual(named(fold), ["room", "life", "value", "policyId", "listed", "details", "proof"]);
  // leaving the name box while Kind says "Choose one": the kind the name points to, with its years
  const name = form.all().find((e) => e.getAttribute?.("name") === "name");
  name.value = "Sofa"; name.dispatch("change");
  assert.equal(kind.value, "furniture");
  assert.equal(form.all().find((e) => e.getAttribute?.("name") === "life").value, "10");
  // a kind the person picked is never replaced
  kind.value = "art"; name.value = "Laptop"; name.dispatch("change");
  assert.equal(kind.value, "art");
});

test("What you own: a saved belonging's form keeps its kind and opens its details when they hold something", () => {
  const p = withThings(); p.belongings[0].room = "Office";
  const P = assets(p);
  P.button("Edit").dispatch("click");
  const form = P.root.all().find((e) => e.tagName === "FORM");
  const kind = form.all().find((e) => e.getAttribute?.("name") === "kind");
  assert.equal(kind.value, "electronics");
  assert.equal(kind.childNodes.some((o) => textOf(o) === "Choose one"), false);
  assert.ok(form.all().find((e) => e.tagName === "DETAILS").hasAttribute("open"), "Where it is holds Office: open");
});

// ---------------------------------------------------------------- Cash on hand (p3-months-disagree, p3-liq-first-view)
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renderPage } from "../qa/fixtures/fake-dom.mjs";
const LIQ = new URL("../modules/balance/liquidity/view.js", import.meta.url);

test("Cash on hand: an account a goal saves in sits under its own line, in Net worth's words for the same money", async () => {
  const p = migrate(familyPlan(T));
  const q = liquidityOf(p, { today: T });
  assert.ok(q.earmarked > 0, "the family's savings is kept for a goal");
  const pg = await renderPage(LIQ, p, T);
  const lines = pg.root.all().filter((e) => e.dataset?.aside !== undefined);
  assert.equal(lines.length, 2, "the line and its list");
  assert.equal(textOf(lines[0]), `${fmt.money(q.earmarked, "USD")} more is set aside for goals (not counted)`);
  // the same words, the same figure as Net worth's cash line
  const c = cashLine({ computeOf: (k, o) => (k === "balance/liquidity" ? liquidityOf(p, o) : null) }, worthOf(p, { today: T }), { ...fmt, today: () => T }, "USD");
  assert.ok(c.sub.includes(textOf(lines[0]).replace(" (not counted)", "")));
  // the counted list above the line adds up to what is usable before the year's tax
  const card = lines[0].parentNode;
  const counted = card.all().find((e) => e.tagName === "UL" && e.dataset?.aside === undefined);
  const sum = q.accounts.filter((a) => a.tier === "now" && !textOf(lines[1]).includes(a.name)).reduce((t, a) => t + a.balance, 0);
  assert.equal(Math.round(sum), Math.round(q.nowAll - q.earmarked), textOf(counted));
});

// ---------------------------------------------------------------- Remove at once with Undo (p3-nw-delete-no-undo): the other pages
test("What you own: Remove takes a belonging off at once, says so where it stood with Undo, and Undo puts it back", () => {
  const p = withThings(); p.belongings.push({ id: "b2", name: "Sofa", kind: "furniture", paid: 900, life: 10 }, { id: "b3", name: "Ring", kind: "jewelry", paid: 2000 });
  const P = assets(p);
  const rows = () => P.root.all().filter((e) => e.tagName === "LI" && e.querySelector?.(".rec-title"));
  const order = rows().map((li) => textOf(li.querySelector(".rec-title")));
  const above = order[order.indexOf("Sofa") - 1];
  const sofa = rows().find((li) => textOf(li.querySelector(".rec-title")) === "Sofa");
  P.button("Remove", sofa).dispatch("click");
  assert.deepEqual(P.asked, [], "no pop-up");
  assert.deepEqual(P.plan.belongings.map((b) => b.id).sort(), ["b1", "b3"]);
  const li = P.root.all().find((e) => e.classList?.contains("as-note"));
  assert.match(textOf(li), /^Sofa removed\./);
  const kids = li.parentNode.childNodes;
  assert.ok(above, "Sofa was not the first row");
  assert.equal(textOf(kids[kids.indexOf(li) - 1].querySelector(".rec-title")), above, "where it stood: under the row above it");
  P.button("Undo", li).dispatch("click");
  assert.deepEqual(P.plan.belongings.map((b) => b.id).sort(), ["b1", "b2", "b3"]);
  assert.equal(P.plan.belongings.find((b) => b.id === "b2")?.paid, 900, "back, as it was");
  assert.match(P.text(), /Sofa is back\./);
});

test("Accounts: removing a balance saved for a day happens at once, with Undo where it stood", async () => {
  const { render } = await import("../modules/balance/accounts/view.js");
  // (the stand-in DOM has no parentElement; the balance chart reads its card's width through it)
  if (!("parentElement" in FakeElement.prototype)) Object.defineProperty(FakeElement.prototype, "parentElement", { configurable: true, get() { return this.parentNode ?? null; } });
  let p = migrate(household());
  p.accounts.find((a) => a.id === "c").history = [{ date: "2026-09-01", balance: 3900 }, { date: "2026-10-01", balance: 4000 }];
  const asked = [];
  let root;
  const draw = () => { root = new FakeElement("main"); render(root, { ui: { ...ui, confirm: (t) => { asked.push(t); return true; } }, fmt: { ...fmt, today: () => T }, plan: p, route: { rest: ["c"], query: {} },
    store: { get: () => p, update: (fn) => { const d = structuredClone(p); fn(d); p = d; draw(); } } }); };
  draw();
  const day = (iso) => root.all().find((e) => e.tagName === "LI" && e.dataset?.day === iso);
  assert.ok(day("2026-10-01"), "the saved days are listed");
  root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Remove" && day("2026-10-01").all().includes(e)).dispatch("click");
  assert.deepEqual(asked, [], "no pop-up");
  assert.equal(p.accounts.find((a) => a.id === "c").history.some((h) => h.date === "2026-10-01"), false);
  const li = root.all().find((e) => e.classList?.contains("ac-note"));
  assert.match(textOf(li), /^Removed the balance for 10\/1\/2026\./);
  assert.ok(li.closest("details").hasAttribute("open"), "its card is open, so the line is seen");
  root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Undo").dispatch("click");
  assert.equal(p.accounts.find((a) => a.id === "c").history.find((h) => h.date === "2026-10-01")?.balance, 4000);
  assert.match(textOf(root), /The balance for 10\/1\/2026 is back\./);
});

test("Rental: Remove this rental happens at once, with Undo where its cards stood", async () => {
  const { render } = await import("../modules/property/rental/view.js");
  let p = migrate(household());
  p.property = [{ id: "r1", kind: "rental", name: "Duplex", value: 250000, rent: 2000 }, { id: "r2", kind: "rental", name: "Cabin", value: 150000, rent: 1200 }];
  const asked = [];
  let root;
  const draw = () => { root = new FakeElement("main"); render(root, { ui: { ...ui, confirm: (t) => { asked.push(t); return true; } }, fmt: { ...fmt, today: () => T }, plan: p, route: { rest: [], query: {} }, module: { group: "property", id: "rental" }, computeOf: () => null,
    store: { get: () => p, update: (fn) => { const d = structuredClone(p); fn(d); p = d; draw(); } }, redraw: () => draw() }); };
  draw();
  root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Change Cabin").dispatch("click");
  root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Remove this rental").dispatch("click");
  assert.deepEqual(asked, [], "no pop-up");
  assert.deepEqual(p.property.map((x) => x.id), ["r1"]);
  const t = textOf(root);
  assert.match(t, /Cabin removed\. Undo/);
  assert.ok(t.indexOf("Cabin removed.") > t.indexOf("Duplex"), "where its cards stood: after the Duplex's");
  root.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Undo").dispatch("click");
  assert.deepEqual(p.property.map((x) => x.id).sort(), ["r1", "r2"]);
  assert.match(textOf(root), /Cabin is back\./);
});

test("e3-P8: the green line with Undo is itself the list's item (no wrapper of the page's own), so the shell puts it back where the row stood after Back", async () => {
  const isLine = (li) => li?.tagName === "LI" && li.classList.contains("notice") && li.classList.contains("ok") && li.all().some((e) => e.tagName === "BUTTON" && textOf(e) === "Undo");
  // Net worth
  const P = page(household());
  P.del("Checking").dispatch("click");
  const nw = P.root.all().find((e) => e.classList?.contains("nw-note"));
  assert.ok(isLine(nw), "Net worth: the <li> is the green line");
  assert.equal(nw.parentNode.dataset.group, "own", "a child of the list itself");
  assert.equal(nw.all().filter((e) => e.classList?.contains("notice")).length, 0, "no notice inside a wrapper");
  // What you own
  const p = withThings(); p.belongings.push({ id: "b2", name: "Sofa", kind: "furniture", paid: 900, life: 10 });
  const A = assets(p);
  const sofa = A.root.all().find((e) => e.tagName === "LI" && textOf(e.querySelector?.(".rec-title") ?? { childNodes: [] }) === "Sofa");
  A.button("Remove", sofa).dispatch("click");
  assert.ok(isLine(A.root.all().find((e) => e.classList?.contains("as-note"))), "What you own: the <li> is the green line");
  // Account detail: the line is the list's item, and "Balances by day" stays open on the next drawing (Back) so it is seen
  const { render } = await import("../modules/balance/accounts/view.js");
  if (!("parentElement" in FakeElement.prototype)) Object.defineProperty(FakeElement.prototype, "parentElement", { configurable: true, get() { return this.parentNode ?? null; } });
  let q = migrate(household());
  q.accounts.find((a) => a.id === "s").history = [{ date: "2026-09-01", balance: 3900 }, { date: "2026-10-01", balance: 4000 }, { date: "2026-11-01", balance: 4100 }].map((h) => ({ ...h, balance: h.balance + 7000 }));
  let root;
  const draw = () => { root = new FakeElement("main"); render(root, { ui, fmt: { ...fmt, today: () => T }, plan: q, route: { rest: ["s"], query: {} },
    store: { get: () => q, update: (fn) => { const d = structuredClone(q); fn(d); q = d; draw(); } } }); };
  draw();
  const days = () => root.all().find((e) => e.dataset?.part === "days");
  assert.equal(days().tagName, "DETAILS", "the kit's part, not a hand-written fold");
  assert.equal(days().hasAttribute("open"), false, "shut while nothing is said in it (three balances)");
  const row = root.all().find((e) => e.tagName === "LI" && e.dataset?.day === "2026-10-01");
  row.all().find((e) => e.tagName === "BUTTON" && textOf(e) === "Remove").dispatch("click");
  assert.ok(isLine(root.all().find((e) => e.classList?.contains("ac-note"))), "Account detail: the <li> is the green line");
  draw();   // another page, then Back: the page is drawn again with nothing pending
  assert.ok(days().hasAttribute("open"), "the part stays open, so the line the shell puts back is in sight");
});
