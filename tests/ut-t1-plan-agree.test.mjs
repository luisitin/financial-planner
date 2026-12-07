// tests/ut-t1-plan-agree.test.mjs -- usability batch ut, track t1 (owner's review 2026-11-26: j1-order, p1-guesses-contradict,
// j1-third, p1-plan-long, p1-time-promises). Your plan says what the rest of the app says: its next moves keep What to do with
// spare money's order (through Get started's standing().moves), its debt date says what it counts and the debt move carries the
// better one in Pay off debts' words, "our guesses" only when Our guesses for you has some, the person using the app is "you",
// the head's answer is the Dashboard's sentence, and the lower answer groups fold without writing anything.
// Invented households only (qa/).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { draw, loadApp, firstCard } from "../qa/first-view-lib.mjs";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { compute, CALM_HEAD } from "../modules/overview/plan/compute.js";
import { taxFromPay } from "../modules/overview/plan/words.js";
import { standing, revealWords } from "../modules/overview/setup/compute.js";
import { compute as nextBest } from "../modules/overview/next-best-action/compute.js";
import { compute as payoff, offer } from "../modules/debt/payoff/compute.js";
import { compute as guessesPage } from "../modules/overview/guesses/compute.js";
import { calmHeadline } from "../modules/overview/dashboard/compute.js";
import { monthYear } from "../modules/overview/plan/words.js";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import * as Personas from "../qa/fixtures/setup-personas.mjs";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import { t1WordsBack } from "./ut-t1-words-back.mjs";

const T = "2026-11-13";
const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** A young renter (invented, Riley-like): $800 checking, $1,500 savings, a car, a $2,500 card at 22%, $42,000 pay. */
export function rileyLike() {
  const p = renterDebtPlan();
  const bal = { "setup-have-checking": 800, "setup-have-savings": 1500, "setup-owe-credit": 2500 };
  p.accounts = p.accounts.filter((a) => ["setup-have-checking", "setup-have-savings", "setup-have-car", "setup-owe-credit"].includes(a.id)).map((a) => (a.id in bal ? { ...a, balance: bal[a.id] } : a));
  p.debts = [{ id: "setup-debt-credit", accountId: "setup-owe-credit", rate: 0.22, minPayment: 70, extra: 0, termMonths: null, startDate: "", securedBy: "", creditLimit: 5000 }];
  delete p.debtPlan;
  p.whatIfs = {};
  p.income[0].amount = 42000;
  return migrate(p);
}

async function everyPlan() {
  const out = [];
  const dir = path.join(ROOT, "qa", "fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `fixture ${f}:${name}`, plan: fn(T) });
  }
  for (const who of ["jordan", "patLee", "sam", "ruth"]) {
    out.push({ name: `${who} mid-way`, plan: Personas[who](T) });
    out.push({ name: `${who} finished`, plan: Personas.finishSetup(who, Personas[who](T), T) });
  }
  for (const a of ARCHETYPES) out.push({ name: `${a.id}/base`, plan: a.build() });
  out.push({ name: "riley-like", plan: rileyLike() });
  return out.map((x) => ({ ...x, plan: migrate(structuredClone(x.plan)) }));
}

test("(a) Your plan's acts keep What to do with spare money's order (standing().moves) in every invented household", async () => {
  const plans = await everyPlan();
  assert.ok(plans.length >= 30, `${plans.length} plans`);
  let compared = 0;
  for (const { name, plan } of plans) {
    const st = standing(plan, { today: T });
    const acts = (st.moves ?? []).filter((m) => !/^guide-/.test(m.id)).map((m) => m.title);
    const guides = (st.moves ?? []).filter((m) => /^guide-/.test(m.id)).map((m) => m.title);
    const mine = compute(plan, { today: T }).moves.map((m) => m.title);
    assert.ok(mine.length <= 3, name);
    const mineActs = mine.filter((t) => acts.includes(t));
    assert.deepEqual(mineActs, acts.filter((t) => mineActs.includes(t)), `${name}: acts in standing's order`);
    // no guide before an act
    const firstGuide = mine.findIndex((t) => guides.includes(t));
    if (firstGuide >= 0) assert.ok(mine.slice(firstGuide).every((t) => guides.includes(t)), `${name}: guides after the acts`);
    // standing's acts are What to do with spare money's steps, in its order
    const steps = (nextBest(plan, { today: T }).steps ?? []).map((s) => s.id);
    const ids = (st.moves ?? []).map((m) => m.id).filter((id) => steps.includes(id));
    assert.deepEqual(ids, [...ids].sort((x, y) => steps.indexOf(x) - steps.indexOf(y)), `${name}: standing follows the steps`);
    compared += mineActs.length > 1 ? 1 : 0;
  }
  assert.ok(compared >= 5, `${compared} plans with two acts or more`);
});

test("(b) the Riley-like renter: the card first with the better date, then the match, in 'you' words", () => {
  const p = rileyLike();
  const nba = nextBest(p, { today: T });
  assert.equal(nba.next.id, "high-debt");
  assert.equal(payoff(p, { today: T }).extraSaved, false);
  const of = offer(p, { today: T, amount: nba.spare.monthly, stepId: "high-debt" });
  assert.ok(of);
  const d = compute(p, { today: T });
  assert.equal(d.moves[0].title, "Pay down the cards first");
  assert.ok(d.moves[0].help.endsWith(`Put $${of.amount.toLocaleString("en-US")} a month on it and it is gone by about ${monthYear(of.soon)}.`), d.moves[0].help);
  assert.match(d.moves[0].help, /^Visa card about 22% a year\. /);
  assert.equal(d.moves[1].title, "Ask if your employer adds money when you save for retirement");
  assert.equal(d.moves[2].title, "Build your emergency fund to 6 months");
  // "In short" says what its date counts
  assert.match(d.head.inShort, /debt-free by [A-Z][a-z]+ \d{4} at what you pay now/);
  // a saved extra: no offer on the move (Pay off debts shows the saved plan)
  const q = structuredClone(p); q.debtPlan = { extra: 100, order: "avalanche" };
  assert.ok(!/Put \$/.test(compute(q, { today: T }).moves.find((m) => m.title === "Pay down the cards first")?.help ?? ""));
});

test("(b) payments under the interest: In short says so, never 'this plan never ends'", () => {
  const p = rileyLike();
  p.debts[0].minPayment = 20;
  const r = compute(p, { today: T }).groups.flatMap((g) => g.rows).find((x) => x.key === "debts");
  assert.equal(r.short, "your debt payments don't cover the interest");
  assert.match(r.line, /never ends/, "the row's own sentence is Pay off debts' headline, unchanged");
});

test("(b) j1-third: the self person is 'you'; a partner and a person not in the household keep the name", () => {
  const p = migrate(emptyPlan());
  p.household.people = [{ id: "s", name: "Riley", role: "self" }, { id: "b", name: "Bo", role: "partner" }];
  const w = (ask) => revealWords({ id: "match", status: "check", ask }, p).title;
  assert.equal(w([{ personId: "s", name: "Riley" }]), "Ask if your employer adds money when you save for retirement");
  assert.equal(w([{ personId: "b", name: "Bo" }]), "Ask if Bo's employer adds money when Bo saves for retirement");
  assert.equal(w([{ personId: "p-riley", name: "Riley" }]), "Ask if Riley's employer adds money when Riley saves for retirement");
  // the family: Ana is the self person, so her Social Security line says "your pay"; the words-back helper puts her name back
  const f = migrate(familyPlan(T));
  const st = standing(f, { today: T });
  const ss = st.later.find((l) => l.key === "ss-estimate");
  if (ss) {
    assert.doesNotMatch(ss.label, /Ana's/);
    assert.match(t1WordsBack({ l: ss.label }, f).l, /Ana's pay/);
  }
  assert.equal(t1WordsBack({ t: "Ask if your employer adds money when you save for retirement" }, f).t, "Ask if Ana's employer adds money when Ana saves for retirement");
  // a self person called "Me" never moved
  const m = structuredClone(f); m.household.people.find((x) => x.role === "self").name = "Me";
  assert.equal(t1WordsBack({ t: "Ask if your employer adds money when you save for retirement" }, m).t, "Ask if your employer adds money when you save for retirement");
});

test("(c) the family: the tax as a bill, 'estimated from your pay', and no 'See our guesses' while there are none", async () => {
  const f = migrate(familyPlan(T));
  const d = compute(f, { today: T });
  assert.match(d.head.inShort, /about \$5,253 of tax to pay in April/);
  assert.ok(d.head.inShort.endsWith("The tax is estimated from your pay."), d.head.inShort);
  const g = guessesPage(f, { today: T });
  assert.equal(g.big.length + g.small.length, 0);
  assert.equal((g.offers?.fill ?? []).length, 0);
  assert.equal(d.someGuessed, false);
  assert.equal(taxFromPay(f, { today: T }), true);
  const tax = d.groups.flatMap((x) => x.rows).find((r) => r.key === "taxes");
  assert.deepEqual([tax.guessed, tax.fromPay], [true, true]);
  const r = await draw("overview/plan", "family");
  const text = r.root.textContent;
  assert.ok(!/See our guesses/.test(text), "no link to an empty page");
  assert.match(text, /The tax your paychecks take out is worked out from your pay until you type it\./);
  assert.ok(r.root.all().some((e) => e.tagName === "A" && e.getAttribute("href") === "#/taxes/federal" && /Type it on Federal estimate/.test(e.textContent)));
  assert.ok(!/Every figure here is one you gave us/.test(text));
  // a retiree with no paycheck: nothing worked out from pay, so the tax row is not tagged
  const rc = migrate(retiredCouplePlan(T));
  assert.equal(taxFromPay(rc, { today: T }), false);
  assert.equal(compute(rc, { today: T }).groups.flatMap((x) => x.rows).find((x) => x.key === "taxes").guessed, false);
  // typed: not from pay either
  const typed = structuredClone(f); typed.taxes = { ...(typed.taxes ?? {}), thisYear: { ...(typed.taxes?.thisYear ?? {}), withheldTyped: true } };
  assert.equal(taxFromPay(typed, { today: T }), false);
});

test("(d) the head's answer is the Dashboard's sentence; never 'good shape' over a red or amber row", async () => {
  await loadApp();
  const fam = await draw("overview/plan", "family");
  const db = await draw("overview/dashboard", "family");
  const dbHead = db.root.all().find((e) => String(e.className ?? "").split(/\s+/).includes("db-head"))?.textContent?.trim();
  const h1 = fam.root.all().find((e) => e.tagName === "H1")?.textContent?.trim();
  assert.ok(dbHead);
  assert.equal(h1, dbHead);
  assert.match(fam.root.textContent, /Your plan so far · step \d+ of \d+/);
  const fc = firstCard(fam.root);
  assert.ok(fc.words <= 40, `${fc.words} words in the first card`);
  // retiredCouple: the calm sentence beside a past-due tax names the row instead
  const rc = migrate(retiredCouplePlan(T));
  const st = standing(rc, { today: T });
  assert.match(calmHeadline(st.headline, { underWay: true }), CALM_HEAD);
  assert.equal(compute(rc, { today: T }).head.answer, "This year's tax needs a look first.");
  const rcDraw = await draw("overview/plan", "retiredCouple");
  assert.notEqual(rcDraw.root.all().find((e) => e.tagName === "H1")?.textContent?.trim(), "You're in good shape.");
  // the empty plan: the Dashboard's figures for the time
  const empty = await draw("overview/plan", "empty");
  assert.equal(empty.root.all().find((e) => e.tagName === "H1")?.textContent?.trim(), "Your plan starts with a few easy questions");
  assert.match(empty.root.textContent, /About five minutes for those, about 20 for your whole plan\. Stop any time\./);
});

test("(e) the lower answer groups are parts: shut when calm, open with an amber, red or missing row; opening writes nothing", async () => {
  const rd = await draw("overview/plan", "renterDebt");
  const parts = rd.root.all().filter((e) => e.tagName === "DETAILS" && /^answers-/.test(e.dataset?.part ?? ""));
  assert.ok(parts.length >= 1);
  const d = compute(migrate(renterDebtPlan()), { today: T });
  for (const el of parts) {
    const g = d.groups.find((x) => `answers-${x.at}` === el.dataset.part);
    const look = g.rows.some((r) => ["bad", "warn", "open"].includes(r.status));
    assert.equal(el.hasAttribute("open"), look, `${g.title}: open only when it holds something to look at`);
    const status = el.querySelector(".fold-status")?.textContent ?? "";
    assert.ok(status.length <= 20, status);
    el.setAttribute("open", "");
    el.dispatchEvent?.({ type: "toggle" });
  }
  assert.equal(rd.calls.update, 0, "opening a part writes nothing");
  // "Right now" is never folded, and a group of one row has no heading
  assert.ok(!d.groups.some((g) => g.at === 0 && parts.some((el) => el.dataset.part === "answers-0")));
  const fam = await draw("overview/plan", "family");
  assert.ok(fam.root.all().filter((e) => e.tagName === "DETAILS" && /^answers-/.test(e.dataset?.part ?? "")).every((e) => e.hasAttribute("open")), "the family's lower groups hold amber rows: open");
  assert.equal(fam.calls.update, 0);
});
