// tests/vc-c2-all-pages-topics.test.mjs -- All pages, topics first (batch vc, track c2; the owner's usability review,
// p1-pages-wall, j8-all-pages-long and j8-typo-search's All pages part): the page was one wall of every page with its
// sentence (about 17,600 px on a phone). With no word typed it now lists the topics, one row each ("💳 Debt" over
// "8 pages, like Debts, Pay off debts and Mortgage"); a row opens #/overview/pages/topic-<id>, that topic's pages with
// their full sentences (owner 2026-09-15), and "Next topic: ... ›" at the foot. A word typed still searches every page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { draw, count, HOUSEHOLDS } from "../qa/first-view-lib.mjs";
import { FakeElement } from "../qa/fixtures/fake-dom.mjs";
import { render } from "../modules/overview/pages/view.js";
import { topicRows } from "../modules/overview/pages/compute.js";

const texts = (root, sel) => root.querySelectorAll(sel).map((e) => e.textContent);
const offeredOf = (ctx) => [...ctx.modules.values()].filter((m) => ctx.features.enabled(m) && ctx.shown(m));
async function at(rest = [], query = {}, who = "family") {
  const d = await draw("overview/pages", who);
  const root = new FakeElement("div");
  render(root, { ...d.ctx, route: { ...d.ctx.route, rest, query } });
  return { d, root };
}

test("the topics screen: one row per topic, the Debt row's words, no page's sentence, the box in the first card, under 300 words", async () => {
  for (const who of HOUSEHOLDS) {
    const d = await draw("overview/pages", who);
    assert.equal(d.error, null, who);
    const rows = topicRows(offeredOf(d.ctx), d.ctx.GROUPS, "overview/pages", d.ctx.isReady);
    const links = d.root.querySelectorAll("a.row-link");
    assert.equal(links.length, rows.length, who);
    assert.deepEqual(links.map((a) => a.getAttribute("href")), rows.map((r) => `#/overview/pages/topic-${r.id}`), who);
    const debt = links.find((a) => a.getAttribute("href") === "#/overview/pages/topic-debt");
    assert.equal(debt.querySelector(".t").textContent, "Debt");
    assert.equal(debt.querySelector(".d").textContent, "8 pages, like Debts, Pay off debts and Mortgage");
    assert.ok(debt.querySelector(".ic").textContent.length > 0, "an icon on every row");
    // no page's own sentence on this screen
    const text = d.root.textContent;
    for (const m of offeredOf(d.ctx)) if (m.purpose) assert.ok(!text.includes(m.purpose), `${who}: ${m.group}/${m.id}`);
    // the box sits in the first card, under its visible label, and keeps the name the walks find it by
    const first = d.root.querySelector(".card");
    const box = first.querySelectorAll("input").find((e) => e.getAttribute("aria-label") === "Search pages");
    assert.ok(box, who);
    assert.equal(box.getAttribute("placeholder"), "e.g. mortgage, Roth");
    assert.ok(first.textContent.includes("Find a page"));
    // the head line counts the pages the same ctx offers, and the rows add up to it
    const sum = rows.reduce((n, r) => n + r.count, 0);
    assert.equal(sum, offeredOf(d.ctx).length, who);
    assert.ok(first.textContent.includes(`${sum} pages.`), who);
    assert.ok(count(d.root).words < 300, `${who}: ${count(d.root).words} words`);
    assert.equal(d.calls.update, 0);
    // the household's view: no soon, no phases, no "Ready now"
    assert.ok(!/soon|Ready now|Any phase|phase/i.test(text), who);
  }
});

test("Debt's screen: Debts first with its short line, 9 rows with full sentences, then 'Next topic: Goals ›'", async () => {
  const { d, root } = await at(["topic-debt"]);
  const rows = root.querySelectorAll("a.row-link");
  assert.equal(rows.length, 9);
  assert.equal(rows[0].getAttribute("href"), "#/balance/liabilities");
  assert.equal(rows[0].querySelector(".d").textContent, "Loans and cards");
  const payoff = d.ctx.modules.get("debt/payoff");
  assert.ok(root.textContent.includes(payoff.purpose), "the full sentence, never cut");
  const hrefs = root.querySelectorAll("a").map((a) => [a.getAttribute("href"), a.textContent]);
  assert.deepEqual(hrefs[0], ["#/overview/pages", "‹ All topics"]);
  assert.deepEqual(hrefs.at(-1), ["#/overview/pages/topic-goals", "Next topic: Goals ›"]);
  assert.ok(root.textContent.includes("💳 Debt: 8 pages."));
  assert.equal(d.calls.update, 0, "opening a topic writes nothing");
});

test("the last topic leads back to the topics; an unknown topic draws the topics list", async () => {
  const { d } = await at();
  const rows = topicRows(offeredOf(d.ctx), d.ctx.GROUPS, "overview/pages", d.ctx.isReady);
  const { root: last } = await at([`topic-${rows.at(-1).id}`]);
  const ls = last.querySelectorAll("a");
  assert.equal(ls.at(-1).textContent, "‹ All topics");
  const { root } = await at(["topic-nowhere"]);
  assert.equal(root.querySelectorAll("a.row-link").length, rows.length);
  assert.ok(!root.textContent.includes("‹ All topics"));
});

test("a slip typed: 'retirment' shows the one sentence and the pages for 'retirement'", async () => {
  const { root } = await at([], { q: "retirment" });
  const t = root.textContent;
  assert.ok(t.includes("No page matches “retirment”. Showing pages for “retirement”."), t.slice(0, 200));
  assert.ok(root.querySelectorAll("a.row-link").length > 0);
  assert.ok(/\d+ pages match “retirement”\./.test(t));
  // on a topic's screen the search covers every page too
  const { root: r2 } = await at(["topic-debt"], { q: "retirment" });
  assert.ok(r2.textContent.includes("Showing pages for “retirement”."));
});

test("nothing near: the owner's no-result card, word for word", async () => {
  const { root } = await at([], { q: "zzqx" });
  assert.ok(root.textContent.includes("No page matches “zzqx”. Try another word, like mortgage, Roth or budget."));
  assert.equal(root.querySelectorAll("a.row-link").length, 0);
});
