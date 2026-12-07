// tests/uo-o5-plain-tax-words.test.mjs -- usability review 2026-11-26, p6-jargon and p6-us-lowercase (job j30): Asset
// location and Dividends in plain words. Kinds keep their names as written ("buy US stocks"); an account whose holdings
// have no kind shows no "ideal" mix but names the holding and taps to Holdings; Asset location leads with a headline and
// one sentence, the rates and rules of thumb in one shut part; Dividends writes out the two amounts for the Federal
// estimate's two boxes, named as they read there, with one button to them. Every figure is the code's, as before.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { compute as location, inSentence, noKind, BUCKETS } from "../modules/investments/asset-location/compute.js";
import { heroFor, swapLine, unsortedLine, RULES } from "../modules/investments/asset-location/view.js";
import { compute as dividends, taxBoxes, taxNote, BOXES_HREF } from "../modules/investments/dividends/compute.js";
import { boxesFor, noneFor, BOX_NAMES } from "../modules/investments/dividends/view.js";

const T = "2026-11-15";
const money = (n) => `$${Math.round(Number(n)).toLocaleString("en-US")}`;
const LOC = new URL("../modules/investments/asset-location/view.js", import.meta.url);
const DIV = new URL("../modules/investments/dividends/view.js", import.meta.url);
const only = (ids, edit) => { const p = investmentsPlan(); p.holdings = p.holdings.filter((h) => ids.includes(h.id)); edit?.(p); return migrate(p); };
const draw = async (url, plan) => renderPage(url, plan, T, { route: { rest: [], query: {} } });
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const shutText = (root) => { const out = []; const walk = (n, shut) => { for (const k of n.childNodes ?? []) { if (k.nodeType === 3) { if (!shut) out.push(k.textContent); continue; } walk(k, shut || (k.tagName === "DIV" && k.classList?.contains?.("fold-body") && !k.parentNode?.hasAttribute?.("open"))); } }; walk(root, false); return out.join(" ").replace(/\s+/g, " "); };

test("inSentence: a kind's name as written; only an ordinary first word is lowered", () => {
  assert.equal(inSentence("US stocks"), "US stocks");
  assert.equal(inSentence("Bonds"), "bonds");
  assert.equal(inSentence("Real estate (REITs)"), "real estate (REITs)");
  assert.equal(inSentence("International stocks"), "international stocks");
  assert.equal(inSentence(""), "");
  assert.equal(inSentence(undefined), "");
});

test("swaps say 'buy US stocks', never 'us stocks'", async () => {
  const d = location(investmentsPlan(), { today: T });
  const lines = d.swaps.map((s) => swapLine(s, money));
  assert.ok(lines.some((l) => l.startsWith("Sell $51,100 of bonds and buy US stocks for the same amount, inside Brokerage.")), lines.join("\n"));
  assert.ok(lines.some((l) => l.startsWith("Sell $51,100 of US stocks and buy bonds for the same amount")));
  const r = await draw(LOC, investmentsPlan());
  assert.doesNotMatch(r.text(), /\bus stocks\b/);
});

test("an account whose holdings have no kind: no 'ideal' mix, the holding named and one tap to it on Holdings", async () => {
  assert.deepEqual(noKind(investmentsPlan(), { today: T }), [{ bucket: "free", id: "h8", symbol: "ACME", name: "Acme Robotics" }]);
  assert.deepEqual(noKind(emptyPlan(), { today: T }), []);
  assert.equal(unsortedLine(["ACME"]), "ACME has no kind yet (stocks, bonds and so on), so this page cannot place it. Pick one on Holdings.");
  assert.equal(unsortedLine(["ACME", "XYZ"]), "ACME and XYZ have no kind yet (stocks, bonds and so on), so this page cannot place them. Pick one on Holdings.");
  const r = await draw(LOC, investmentsPlan());
  const text = r.text();
  assert.doesNotMatch(text, /Not classified yet/);
  assert.doesNotMatch(text, /Ideal: -/);
  const roth = r.root.querySelectorAll("li").find((li) => /^Roth and HSA/.test(textOf(li)));
  assert.ok(roth && /ACME has no kind yet/.test(textOf(roth)) && !/Ideal/.test(textOf(roth)), textOf(roth));
  const a = roth.querySelectorAll("a")[0];
  assert.equal(a.getAttribute("href"), "#/investments/holdings?edit=h8");
  assert.equal(textOf(a), "Pick a kind for ACME ›");
  assert.ok(a.getAttribute("class").includes("secondary"), "outlined: not the page's filled button");
  // the accounts with kinds keep their ideal line
  assert.match(text, /Ideal: US stocks 91% · Cash 9%/);
});

test("Asset location: a headline and one sentence of about 25 words, the code's figures; rates and rules in one shut part", async () => {
  const d = location(investmentsPlan(), { today: T });
  const h = heroFor(d, money);
  assert.equal(h.key, "save");
  assert.equal(h.title, `Two swaps could save about ${money(d.saving)} a year in tax`);
  assert.equal(h.title, "Two swaps could save about $155 a year in tax");
  assert.equal(h.line, "Today you pay about $461 a year in tax on what your taxable accounts pay out; placed better, the same mix would cost $306.");
  assert.ok(words(h.line) <= 30, `${words(h.line)} words`);
  const r = await draw(LOC, investmentsPlan());
  const hero = r.root.querySelector(".hero");
  assert.equal(textOf(hero.querySelector("h1")), h.title);
  assert.equal(hero.querySelectorAll("p").length, 1);
  const parts = r.root.querySelectorAll("details").filter((x) => x.dataset.part);
  assert.deepEqual(parts.map((p) => [p.dataset.part, p.dataset.kind, p.hasAttribute("open"), textOf(p.querySelector(".fold-title")), textOf(p.querySelector(".fold-status"))]), [["how", "how", false, "How this is worked out", "12% and 15%"]]);
  // the rates, the form's word and the rules wait behind the tap
  const seen = shutText(r.root);
  for (const w of ["qualified", "foreign tax credit", "rate on your next dollar", "Rules of thumb", "non-qualified"]) assert.ok(!seen.includes(w), `"${w}" on the first view`);
  const all = r.text();
  assert.equal((all.match(/qualified/g) ?? []).length, 1, "the form's word once");
  assert.ok(all.indexOf("taxed at the lower rate") < all.indexOf("\"qualified\""), "plain words first");
  for (const [t] of RULES) assert.ok(all.includes(t));
  assert.doesNotMatch(all, /non-qualified|realize a gain/);
  assert.equal(r.saved.length, 0);
});

test("Asset location, the other states: one kind of account, all in retirement accounts, no swap (a tie), small swaps, nothing invested", async () => {
  const one = only(["h4", "h5"]);   // Sam's 401(k) only: one account
  const d1 = location(one, { today: T });
  assert.equal(heroFor(d1, money).key, "one");
  const r1 = await draw(LOC, one);
  assert.match(r1.text(), /^Nothing to move between accounts All your investments sit in one kind of account\./);
  assert.doesNotMatch(r1.text(), /there is nothing to place/, "not said twice");
  const retired = only(["h4", "h5", "h6", "h7"]);   // 401(k) and IRA: both pre-tax, one kind
  assert.equal(heroFor(location(retired, { today: T }), money).key, "one");
  const stub = { buckets: [{ value: 1 }, { value: 1 }], swaps: [], score: "good", dragNow: 120, dragIdeal: 120, saving: 0 };
  assert.deepEqual(heroFor(stub, money), { key: "none", title: "Your investments are in the right accounts", line: "Each kind already sits where it costs the least tax: about $120 a year on what your taxable accounts pay out." });
  const small = { ...stub, swaps: [{}], saving: 30 };
  assert.equal(heroFor(small, money).line, "The swaps below would save only about $30 a year in tax, so they can wait.");
  assert.equal(heroFor({ ...stub, swaps: [{}], score: "poor", saving: 900, dragNow: 1000, dragIdeal: 100 }, money).title, "One swap could save about $900 a year in tax");
  const e = await draw(LOC, emptyPlan());
  assert.match(e.text(), /^Which investments belong in which account/);
  assert.equal(e.root.querySelectorAll("details").length, 0);
  assert.deepEqual(Object.keys(BUCKETS), ["taxable", "deferred", "free"]);
});

test("taxBoxes: the two amounts from the page's own figures, in every case", () => {
  assert.deepEqual(taxBoxes({ taxable: 3604.3, qualifiedGuess: 1044.4 }), { case: "both", qualified: 1044.4, other: 3604.3 - 1044.4 });
  assert.deepEqual(taxBoxes({ taxable: 2000, qualifiedGuess: 1000 }), { case: "both", qualified: 1000, other: 1000 }, "a tie");
  assert.deepEqual(taxBoxes({ taxable: 1044, qualifiedGuess: 1044 }), { case: "qualified", qualified: 1044, other: 0 });
  assert.deepEqual(taxBoxes({ taxable: 346.2, qualifiedGuess: 0.49 }), { case: "other", qualified: 0, other: 346.2 });
  assert.equal(taxBoxes({ taxable: 0.4, qualifiedGuess: 0 }), null);
  assert.equal(taxBoxes(null), null);
  // the same 50-cent lines as the note
  for (const [t, q] of [[3604.3, 1044.4], [346.2, 0.49], [346.2, 0]]) assert.equal(taxBoxes({ taxable: t, qualifiedGuess: q }).case === "other", /None of it looks/.test(taxNote(t, q)));
  const d = dividends(investmentsPlan(), { today: T });
  const b = taxBoxes(d);
  assert.equal(money(b.qualified), "$1,044"); assert.equal(money(b.other), "$2,560");
});

test("Dividends: the card names the Federal estimate's boxes as they read there, the two amounts, and one button to them", async () => {
  const fed = readFileSync(new URL("../modules/taxes/federal/view.js", import.meta.url), "utf8");
  assert.ok(fed.includes(`key: "qualifiedIncome", label: "${BOX_NAMES.qualified}"`) && fed.includes(`key: "otherOrdinary", label: "${BOX_NAMES.other}"`));
  assert.match(fed, /id: "figures", kind: "own", title: "Figures the plan cannot see", holds: FIELDS\.map\(\(f\) => f\.key\)/, "?show=<box> opens the part that holds it");
  assert.equal(BOXES_HREF, "#/taxes/federal?show=qualifiedIncome");
  const r = await draw(DIV, investmentsPlan());
  const card = r.root.children.find((c) => /^On your tax return/.test(textOf(c)));
  assert.ok(card);
  assert.equal(textOf(card), "On your tax return $3,604 of it lands in taxable accounts and is taxed every year, even when reinvested. About $1,044 of that is dividends from stock funds, which are taxed at a lower rate. “Qualified dividends” $1,044 “Other income taxed at regular rates” $2,560 Type these in the boxes of that name on the Federal estimate page. Type them on Federal estimate ›");
  const a = card.querySelectorAll("a");
  assert.equal(a.length, 1);
  assert.equal(a[0].getAttribute("href"), BOXES_HREF);
  assert.ok(a[0].getAttribute("class").includes("secondary"));
  // the long note is not said twice; the other notes stay
  assert.ok(!r.root.querySelectorAll(".notice").some((n) => /Federal estimate/.test(textOf(n))));
  assert.ok(r.root.querySelectorAll(".notice").some((n) => /VFFVX and ACME have no yield on file, so they are not counted/.test(textOf(n))));   // uy-y5 p6-dividends-unknown-yield: the notice names them now
  // "qualified" only inside the box's own name
  assert.doesNotMatch(textOf(card).replace(/“Qualified dividends”/, ""), /qualified/i);
  assert.equal(r.saved.length, 0);
});

test("Dividends, the other states: one account, all in retirement accounts, all taxed lower, none taxed lower, no dividends, nothing invested", async () => {
  // one account (the brokerage): no By account card; the card shows both boxes
  const brk = await draw(DIV, only(["h1", "h2", "h3"]));
  assert.ok(!/By account/.test(brk.text()) && /On your tax return/.test(brk.text()));
  // all in retirement accounts: nothing to type, no card
  const ret = await draw(DIV, only(["h4", "h5", "h6", "h7"]));
  assert.match(ret.text(), /^At least \$\d/);   // uy-y5 p6-dividends-unknown-yield: VFFVX's yield is unknown here, so "At least"
  assert.doesNotMatch(ret.text(), /On your tax return|Federal estimate/);
  // only a stock fund in the brokerage: one box, "it"
  const q = boxesFor(taxBoxes(dividends(only(["h1"]), { today: T })), dividends(only(["h1"]), { today: T }).taxable, money);
  assert.deepEqual([q.key, q.rows.map((x) => x.box), q.button], ["qualified", [BOX_NAMES.qualified], "Type it on Federal estimate ›"]);
  // only bonds and cash in the brokerage: the other box
  const dO = dividends(only(["h2", "h3"]), { today: T });
  const o = boxesFor(taxBoxes(dO), dO.taxable, money);
  assert.deepEqual([o.key, o.rows.map((x) => x.box), o.lead.endsWith("None of it looks like dividends from stock funds, the kind taxed at a lower rate.")], ["other", [BOX_NAMES.other], true]);
  // a tie: two rows of the same amount
  const tie = boxesFor(taxBoxes({ taxable: 2000, qualifiedGuess: 1000 }), 2000, money);
  assert.deepEqual(tie.rows.map((x) => money(x.amount)), ["$1,000", "$1,000"]);
  // no dividends: yields of 0 on file, or none on file
  const zero = only(["h1", "h4"], (p) => { for (const h of p.holdings) h.yield = 0; });
  const z = dividends(zero, { today: T });
  assert.ok(z.total < 0.5 && z.unknownCount === 0 && z.portfolio > 0, JSON.stringify([z.total, z.unknownCount]));
  const rz = await draw(DIV, zero);
  assert.match(rz.text(), /^No dividends or interest on file Your holdings pay no dividends or interest/);
  assert.doesNotMatch(rz.text(), /\$0 a year in dividends/);
  const unknown = only(["h8"]);
  assert.equal(noneFor(dividends(unknown, { today: T })), "None of your holdings has a yield on file yet. Type each one's yield on Holdings (the fund's own page shows it), and this page works out what they pay each year.");
  const ru = await draw(DIV, unknown);
  assert.match(ru.text(), /^No dividends or interest on file None of your holdings/);
  assert.equal(ru.root.querySelectorAll("a").filter((x) => x.getAttribute("class") === "btn").length, 1, "one filled button");
  assert.equal(noneFor({ unknownCount: 1, items: [{}, {}] }), "1 of your holdings has no yield on file, and the others pay nothing. Type its yield on Holdings (the fund's own page shows it), and this page works out what they pay.");
  // nothing invested: the first step by what is missing (design log 2026-11-26), as before
  const e = await draw(DIV, emptyPlan());
  assert.match(e.text(), /^Dividends and interest What your holdings pay out/);
});
