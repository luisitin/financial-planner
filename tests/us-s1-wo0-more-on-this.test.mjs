// tests/us-s1-wo0-more-on-this.test.mjs -- docs/OPTIONAL.md R33, first-view check S17 (qa/first-view-lib.mjs wayOn and
// nowhereNext) and what core/ui/more.js links() now refuses: every row of "More on this" is a question with the page it
// leads to named under it as the menu shows it, never the page itself, never drawn by hand; an answer page has one.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadApp, wayOn, nowhereNext } from "../qa/first-view-lib.mjs";

const app = await loadApp();
const ui = app.ui, h = ui.h;
const { links } = await import("../core/ui/more.js");
const ctxOf = (query = {}) => ({ ui, fmt: app.fmt, route: { group: "taxes", id: "check", rest: [], query }, module: { group: "taxes", id: "check" } });
const page = (...kids) => h("div", { dataset: { page: "taxes/check" } }, ...kids);
const s17 = (root, key = "taxes/check") => wayOn(root, { key }).map((c) => c.what);

test("S17: a question with its page's menu name under it passes", () => {
  assert.equal(app.modules.get("estate/estate-tax").title, "Estate tax");
  const root = page(links(ctxOf(), [{ href: "#/estate/estate-tax", ask: "Would the estate or a state tax it?", says: "Estate tax" }]));
  assert.deepEqual(s17(root), []);
});

test("S17: a question with nothing under it does not name its page, and the message says what to write", () => {
  const root = page(links(ctxOf(), [{ href: "#/estate/estate-tax", ask: "Would the estate or a state tax it?" }]));
  const got = s17(root);
  assert.equal(got.length, 1);
  assert.match(got[0], /"More on this" row "Would the estate or a state tax it\?" does not name its page: put "Estate tax" under it/);
});

test("S17: '<answer> · <title>' passes, and so does a question that is the title itself", () => {
  const root = page(links(ctxOf(), [
    { href: "#/taxes/brackets", ask: "What would more income cost?", says: "23% on the next dollar · Bracket explorer" },
    { href: "#/retirement/projection", ask: "Will the money last?" },
  ]));
  assert.deepEqual(s17(root), []);
});

test("S17: a row that is not a question, a row to no page and a row to this page each fail", () => {
  // links() refuses the first and the last in Node, so the rows are drawn as its markup is
  const card = (href, ask, says) => h("section", { class: "card", dataset: { links: "" } }, h("h2", {}, "More on this"),
    h("ul", { class: "page-list" }, h("li", {}, h("a", { href, class: "row-link" }, h("span", { class: "body" }, h("div", { class: "t" }, ask), says ? h("div", { class: "d" }, says) : null)))));
  assert.match(s17(page(card("#/balance/statement", "Everything on one page, to print", "Balance sheet")))[0], /is not a question: ask what Balance sheet answers, in the person's words/);
  assert.match(s17(page(card("#/no/such", "Is it there?")))[0], /leads to #\/no\/such, which is not a page in the menu/);
  assert.match(s17(page(card("#/taxes/brackets?show=how", "What would more income cost?", "Bracket explorer")), "taxes/brackets")[0], /leads to this page itself/);
});

test("S17: a 'More on this' card drawn by hand counts once, with its links", () => {
  const root = page(ui.card("More on this", ui.row(h("a", { class: "btn secondary", href: "#/taxes/brackets" }, "Bracket explorer"), h("a", { class: "btn secondary", href: "#/estate/estate-tax" }, "Estate tax"))));
  const got = s17(root);
  assert.equal(got.length, 1);
  assert.match(got[0], /^"More on this" is drawn by hand with 2 links: draw it with links\(\) from core\/ui\/more\.js/);
  assert.equal(s17(page(ui.card("Next", ui.row(h("a", { class: "btn", href: "#/taxes/brackets" }, "Go"))))).length, 1, "an old Next card too");
});

test("S17: on a step of a guide the rows sit in a shut part and are still read", () => {
  const shut = links(ctxOf({ guide: "plan" }), [{ href: "#/estate/estate-tax", ask: "Would the estate or a state tax it?" }]);
  assert.equal(shut.tagName, "DETAILS");
  assert.equal(shut.dataset.kind, "links");
  assert.equal(shut.hasAttribute("open"), false);
  const got = s17(page(h("div", {}, shut)));
  assert.equal(got.length, 1);
  assert.match(got[0], /does not name its page/);
});

test("nowhereNext: only an answer page that is not resting, drew no card and calls no links(", () => {
  const base = { key: "taxes/check", kind: "answer", drewCard: false, src: "export default {}" };
  const c = nowhereNext(base);
  assert.equal(c.id, "S17");
  assert.equal(c.who, "-");
  assert.match(c.what, /an answer page with nowhere to go next: end it with "More on this" \(links\(\)\)/);
  assert.equal(nowhereNext({ ...base, kind: "list" }), null);
  assert.equal(nowhereNext({ ...base, key: "overview/dashboard" }), null, "a resting page");
  assert.equal(nowhereNext({ ...base, drewCard: true }), null);
  assert.equal(nowhereNext({ ...base, src: "root.append(links(ctx, NEXT));" }), null);
  assert.equal(nowhereNext({}), null, "no kind: skipped");
});

test("links(): refuses in Node a row that is not a question and a row to its own page; nothing to link is still null", () => {
  const ctx = { ui, fmt: app.fmt, route: { group: "balance", id: "net-worth", rest: [], query: {} } };
  assert.throws(() => links(ctx, [{ href: "#/balance/statement", ask: "Everything on one page, to print" }]), /is not a question \("Everything on one page, to print"\)/);
  assert.throws(() => links(ctx, [{ href: "#/balance/statement" }]), /is not a question/);
  assert.throws(() => links(ctx, [{ href: "#/balance/net-worth?show=how", ask: "What am I worth?", says: "Net worth" }]), /leads to this page itself/);
  assert.equal(links(ctx, []), null);
  assert.equal(links(ctx, [null, false]), null);
  assert.ok(links(ctx, [{ href: "#/balance/statement", ask: "Can I print it all on one page?", says: "Balance sheet" }]));
});

test("Net worth's own rows pass S17 for the invented family", async () => {
  const { measurePage } = await import("../qa/first-view-lib.mjs");
  const r = await measurePage("balance/net-worth", { kind: "list" });
  assert.deepEqual(r.checks.filter((c) => c.id === "S17"), []);
});
