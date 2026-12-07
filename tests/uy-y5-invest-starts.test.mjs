// tests/uy-y5-invest-starts.test.mjs -- usability batch uy, track y5 (2026-12-07): Dividends, Employer stock and Fees start
// short and say what they leave out.
//   p6-dividends-unknown-yield: with a yield unknown the headline reads "At least", the lede drops the yield (it is low for
//     the same reason), one notice names the holdings left out with a 44 px way to the first one's yield box, and no tile
//     repeats the headline or the lede (log 2026-11-26 Holdings).
//   p6-employer-prefill: one holding outside the common-fund list fills the company's boxes (nothing saved until Save);
//     several are named, none filled.
//   j54 / j49: the empty first cards in at most 40 words, one filled button; j91 / j89: "More on this" rows.
// Words only: no compute.js is changed. Every plan is an invented household from qa/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeElement, textOf } from "../qa/fixtures/fake-dom.mjs";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { compute as dividendsOf } from "../modules/investments/dividends/compute.js";
import { unknownWords, headlineFor } from "../modules/investments/dividends/view.js";
import { prefillLine, GRANTS_LATER } from "../modules/investments/employer-stock/view.js";
import { WHERE_WORDS } from "../modules/investments/fees/view.js";

const ui = await import("../core/ui/dom.js");
const fmt = await import("../core/format.js");
const T = "2026-11-30";
const PAGES = ["dividends", "employer-stock", "fees"];
const views = Object.fromEntries(await Promise.all(PAGES.map(async (id) => [id, (await import(`../modules/investments/${id}/view.js`)).render])));
const HOUSEHOLDS = [...ARCHETYPES.map((a) => ({ name: a.id, plan: migrate(a.build()) })), { name: "empty plan", plan: migrate(emptyPlan()) }];
const inv = () => migrate(investmentsPlan(T));

function page(id, plan0) {
  const P = { plan: migrate(structuredClone(plan0)), saved: [] };
  P.draw = () => {
    P.root = new FakeElement("main");
    views[id](P.root, { ui, fmt: { ...fmt, today: () => T }, plan: P.plan, module: { group: "investments", id }, route: { group: "investments", id, rest: [], query: {} }, go: () => {},
      store: { get: () => P.plan, update: (fn) => { const d = structuredClone(P.plan); fn(d); P.saved.push(d); P.plan = d; P.draw(); } }, redraw: () => P.draw() });
    return P;
  };
  P.text = () => textOf(P.root).replace(/​/g, "");
  return P.draw();
}
const every = (el) => [el, ...el.all()];
const shutAround = (e) => { for (let p = e.parentNode; p; p = p.parentNode) if (p.tagName === "DETAILS" && !p.hasAttribute("open")) return true; return false; };
const filled = (root) => every(root).filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && /\bbtn\b/.test(e.className)) || (e.tagName === "INPUT" && e.getAttribute("type") === "submit"))
  && !/secondary|chip|link|ghost|small|danger/.test(e.className) && !shutAround(e));
const firstCard = (root) => every(root).find((e) => /\bcard\b/.test(e.className || ""));
const words = (s) => s.replace(/​/g, "").split(/\s+/).filter((w) => /[\p{L}\p{N}$]/u.test(w)).length;
const linksOf = (root) => {
  const card = every(root).find((e) => e.dataset && "links" in e.dataset);
  return card ? card.all().filter((e) => e.tagName === "A").map((a) => [textOf(a.all().find((x) => x.className === "t")), a.all().some((x) => x.className === "d") ? textOf(a.all().find((x) => x.className === "d")) : null, a.getAttribute("href")]) : null;
};
const lastCard = (root) => { const top = root.children.at(-1); return top?.className === "es-root" ? top.children.at(-1) : top; };
const input = (root, name) => every(root).find((e) => (e.tagName === "INPUT" || e.tagName === "SELECT") && e.getAttribute("name") === name);
const okLines = (root) => every(root).filter((x) => /\bnotice\b/.test(x.className) && /\bok\b/.test(x.className)).map(textOf);

test("(a) the empty plan and every household: each page's first card is at most 40 words under its title, with one filled button", () => {
  for (const { name, plan } of HOUSEHOLDS) for (const id of PAGES) {
    const P = page(id, plan);
    const card = firstCard(P.root);
    assert.ok(card, `${name} ${id}`);
    const n = words(textOf(card).replace(textOf(card.querySelector("h1") ?? { childNodes: [] }), ""));   // the words under the title (as tests/uw-w1 counts)
    assert.ok(n <= 40, `${name} ${id}: ${n} words: ${textOf(card)}`);
    assert.equal(filled(P.root).length, 1, `${name} ${id}: one filled button`);
    assert.equal(P.saved.length, 0);
  }
  // the words, as they read
  const E = page("employer-stock", migrate(emptyPlan()));
  assert.match(textOf(firstCard(E.root)), /^Your employer's stock Stock in the company you work for puts your pay and your savings on the same bet; this page shows how big it is and how to shrink it\. Start with the stock's symbol and today's price\.$/);
  // no holding outside the common-fund list: no line, no prefill, and the grants are said under the form
  assert.ok(!every(E.root).some((e) => e.dataset && "prefill" in e.dataset));
  assert.equal(input(E.root, "symbol").value ?? "", "");
  assert.ok(E.text().includes(GRANTS_LATER));
  const F = page("fees", migrate(emptyPlan()));
  assert.match(textOf(firstCard(F.root)), /^What your investments cost A 1% yearly fee takes about a quarter of a lifetime's growth; this page adds yours up once your funds are in\. /);
});

test("(b) the investments fixture, Dividends: 'At least', the two holdings named with a way to the first one's yield, no tile repeats the headline", () => {
  const d = dividendsOf(inv(), { today: T });
  assert.equal(d.unknownCount, 2);
  const P = page("dividends", inv());
  const hero = firstCard(P.root);
  assert.equal(textOf(hero.querySelector("h1")), "At least $14,267 a year in dividends and interest");
  assert.equal(textOf(hero.querySelector(".lede")), "$1,189 a month. That covers 17% of your monthly spending.");
  assert.doesNotMatch(textOf(hero), /yield on \$|untaxed/);
  const notices = every(P.root).filter((e) => /\bnotice\b/.test(e.className || ""));
  assert.ok(!notices.some((n) => /holdings have no yield on file; type one/.test(textOf(n))), "compute's note is replaced");
  const named = notices.find((n) => /no yield on file/.test(textOf(n)));
  assert.equal(textOf(named), "VFFVX and ACME have no yield on file, so they are not counted. Type VFFVX's yield on Holdings ›");
  const a = named.querySelector("a");
  assert.equal(a.getAttribute("href"), "#/investments/holdings?edit=h5");
  assert.match(a.className, /\bbtn\b.*\bsecondary\b/);
  assert.equal(unknownWords(["ACME"]), "ACME has no yield on file, so it is not counted.");
  // the tiles: where it lands only, never the year or the month
  const tiles = every(P.root).filter((e) => /\bstat\b/.test(e.className || "") && !/stat-/.test(e.className)).map((e) => textOf(e).replace(/\u200b/g, ""));
  assert.deepEqual(tiles.map((t) => t.replace(/^\$[\d,]+\s*/, "")), ["In taxable accounts taxed each year", "In retirement accounts 401(k), IRA, Roth, HSA: not taxed each year"]);
  for (const t of tiles) assert.ok(!t.includes("$14,267") && !t.includes("$1,189"), t);
  // the tax card stands, its two amounts beside the boxes' names
  assert.match(P.text(), /On your tax return .*“Qualified dividends” \$1,044 “Other income taxed at regular rates” \$2,560/);
});

test("(b) the investments fixture, Employer stock: ACME at $180 filled in with the line above, Save writes it, says Saved., then the answer", () => {
  const P = page("employer-stock", inv());
  assert.equal(input(P.root, "symbol").value, "ACME");
  assert.equal(Number(String(input(P.root, "price").value).replace(/[^\d.]/g, "")), 180);
  const line = every(P.root).find((e) => e.dataset && e.dataset.prefill === "one");
  assert.equal(textOf(line), "ACME is the only holding that is not a common fund, so it is filled in: tap Save if it is your employer's stock.");
  const form = every(P.root).find((e) => e.tagName === "FORM");
  assert.ok(every(line.parentNode).indexOf(line) < every(line.parentNode).indexOf(form), "the line is above the boxes");
  assert.equal(P.saved.length, 0, "nothing is saved until Save");
  form.dispatch("submit");
  assert.equal(P.saved.length, 1);
  assert.equal(P.plan.equity.symbol, "ACME");
  assert.equal(P.plan.equity.price, 180);
  assert.deepEqual(okLines(P.root), ["Saved."]);
  assert.match(P.text(), /Within the usual ceiling\./);
});

test("(b) a fixture copy with two holdings outside the common-fund list: they are named, nothing is filled in", () => {
  const p = inv();
  p.holdings.push({ id: "h9", accountId: "brk", symbol: "XYZ", name: "Xyz Widgets", shares: 10, price: 50, priceAsOf: "2026-09-16", costBasis: 400, assetClass: "", expenseRatio: null, yield: null, lots: [] });
  const P = page("employer-stock", p);
  assert.equal(input(P.root, "symbol").value ?? "", "");
  assert.equal(textOf(every(P.root).find((e) => e.dataset && e.dataset.prefill === "several")), "One of these in Holdings may be your company's stock: ACME, XYZ.");
  assert.equal(prefillLine([]), null);
});

test("(c) a plan where every yield is known reads 'About ...' and its yield, as before", () => {
  const p = inv();
  p.holdings = p.holdings.filter((h) => !["h5", "h8"].includes(h.id));
  const d = dividendsOf(p, { today: T });
  assert.equal(d.unknownCount, 0);
  const P = page("dividends", p);
  assert.match(textOf(firstCard(P.root)), /^About \$[\d,]+ a year in dividends and interest \$[\d,]+ a month, an? [\d.]+% yield on \$[\d,]+\./);
  assert.equal(headlineFor({ unknownCount: 0, total: 11 }, (n) => `$${n}`), "About $11 a year in dividends and interest");
  assert.ok(!every(P.root).some((e) => /\bnotice\b/.test(e.className || "") && /no yield on file/.test(textOf(e))));
});

test("(d) 'More on this' rows, last on each answer", () => {
  const D = page("dividends", inv());
  assert.deepEqual(linksOf(D.root), [["What do they add to my tax?", "Federal estimate", "#/taxes/federal"], ["What do I hold?", "Holdings", "#/investments/holdings"]]);
  assert.ok("links" in lastCard(D.root).dataset);
  // all in retirement accounts: nothing taxed each year, so no row to the Federal estimate
  const ret = inv(); ret.holdings = ret.holdings.filter((h) => ["h4", "h6", "h7"].includes(h.id));
  assert.deepEqual(linksOf(page("dividends", ret).root), [["What do I hold?", "Holdings", "#/investments/holdings"]]);
  const F =page("fees", inv());
  assert.deepEqual(linksOf(F.root), [["Which funds do I hold?", "Holdings", "#/investments/holdings"], ["Will the money last?", null, "#/retirement/projection"]]);
  assert.ok("links" in lastCard(F.root).dataset);
  const p = inv(); p.equity = { symbol: "ACME", price: 180, priceAsOf: T, personId: "", grants: [] };
  const E = page("employer-stock", p);
  assert.deepEqual(linksOf(E.root), [["Where is the rest of my money?", "Holdings", "#/investments/holdings"], ["Is my mix still right?", "Allocation", "#/investments/allocation"]]);
  assert.ok("links" in lastCard(E.root).dataset);
  assert.ok(!every(E.root).some((e) => e.dataset && "prefill" in e.dataset), "a saved company is never filled from Holdings");
  assert.ok(!E.text().includes(GRANTS_LATER), "once saved, the grants card says it");
});

test("(e) Fees: where a fee is found leads 'Set my own numbers', and opening it writes nothing", () => {
  const F = page("fees", inv());
  const own = every(F.root).find((e) => e.tagName === "DETAILS" && e.dataset.part === "own");
  own.setAttribute("open", ""); own.open = true; own.dispatch("toggle");
  assert.equal(textOf(own.querySelector("p")), WHERE_WORDS);
  assert.equal(F.saved.length, 0);
});
