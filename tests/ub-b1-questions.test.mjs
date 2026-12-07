// tests/ub-b1-questions.test.mjs -- the first ten minutes (track ub-b1, 2026-11-26): Get started and the seven questions are
// shorter, forgive more and keep Continue in sight. The pure helpers the setup view gained, the one saved-answer change
// (the mortgage's tax-and-insurance question left untapped is "Not sure"), and the words on screen.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as V from "../modules/overview/setup/view.js";
import * as S from "../modules/overview/setup/compute.js";
import { moneyTypo, MONEY_TYPO_WORDS, boxWords } from "../core/ui/checks.js";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { estimate, mergeEstimators, settle } from "../core/estimate/index.js";
import { estimators, TABLES } from "../modules/overview/guesses/compute.js";
import { estimators as setupEstimators } from "../modules/overview/setup/compute.js";

const ROOT = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, ROOT), "utf8");
const VIEW = read("modules/overview/setup/view.js");
const START = read("modules/overview/start/view.js");
const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;

// ---- item 2: "A year" turned on by itself for a typed yearly figure, and only that one taken back
test("item 2 (j1-howoften-drop): $12,000 or more typed with no How often turns A year on; a tapped chip is never changed", () => {
  assert.deepEqual(V.autoPeriod("48,000", null, false), { period: "annual", autoYear: true });
  assert.deepEqual(V.autoPeriod("12000", null, false), { period: "annual", autoYear: true });
  assert.deepEqual(V.autoPeriod("4,800", null, false), { period: null, autoYear: false }, "under $12,000: still asked");
  assert.deepEqual(V.autoPeriod("4,800", "annual", true), { period: null, autoYear: false }, "the guessed A year goes when the figure drops");
  assert.deepEqual(V.autoPeriod("3,200", "monthly", false), { period: "monthly", autoYear: false }, "a chip the person tapped stays");
  assert.deepEqual(V.autoPeriod("48,000", "monthly", false), { period: "monthly", autoYear: false });
  assert.deepEqual(V.autoPeriod("", null, false), { period: null, autoYear: false });
  assert.ok(VIEW.includes('" Not a year\'s pay? Tap how often it comes."'), "the line says what that is a month and how to change it (words: ub-b1 fix P12)");
});

// ---- item 4: a letter in a money box
test("item 4 (j2-F01): a letter or two decimal points is a slip, kept as typed and said in red", () => {
  for (const t of ["8o000", "1.2.3", "abc", "12,5o0"]) assert.equal(moneyTypo(t), true, t);
  for (const t of ["", "80,000", "$80,000", "72k", "1.5m", "-250", "3200.50", " 4 500 "]) assert.equal(moneyTypo(t), false, t);
  assert.equal(MONEY_TYPO_WORDS(), "Type an amount in numbers, like 80,000.");
  assert.equal(boxWords({ kind: "money" }, "8o000"), "Type an amount in numbers, like 4,500.", "the form kit's own sentence is unchanged");
  assert.equal(S.parseMoney("8o000"), null, "the text kept as typed reads as no figure, never $8,000");
  assert.ok(VIEW.includes("if (slip) { mark(slip); onValue(input.value); return; }"), "the box keeps the text");
  assert.ok(VIEW.includes('typo.scrollIntoView({ block: "center"') && VIEW.includes("typo.focus({ preventScroll: true })"), "Continue takes you to the box itself (ub-b1 fix G2)");
});

// ---- item 9: the one saved-answer change, with its invariance
const T0 = "2026-11-07";
const REG = mergeEstimators([{ from: "overview/guesses", estimators, tables: TABLES }, { from: "overview/setup", estimators: setupEstimators }]);
const OPTS = { estimators: REG.estimators, tables: REG.tables, today: T0 };
function household(mortgage, { ages = [40], pay = 90000 } = {}) {
  const p = migrate(emptyPlan());
  S.applyYou(p, { name: "Pat", who: ages.length > 1 ? "spouse" : "me", partnerName: ages.length > 1 ? "Lee" : undefined, kids: 0, state: "OH" });
  const year = (age) => Number(T0.slice(0, 4)) - age;
  const people = { "setup-self": { status: "work", amount: String(pay), period: "annual" } }, born = { "setup-self": { month: 6, year: year(ages[0]), stopAge: 65, ss: { mode: "estimate" } } };
  if (ages.length > 1) { people["setup-partner"] = { status: "work", amount: String(pay * 0.8), period: "annual" }; born["setup-partner"] = { month: 6, year: year(ages[1]), stopAge: 65, ss: { mode: "estimate" } }; }
  S.applyMoney(p, { people, today: T0 });
  S.applyAges(p, { people: born }, T0);
  S.applyHavePicks(p, ["checking", "home"]);
  S.applyOwePicks(p, ["mortgage"]);
  const via = (fn) => { const before = structuredClone(p); fn(p, (k, o = {}) => estimate(before, k, { ...OPTS, ...o })); settle(p, OPTS); };
  via((d, g) => S.applyHaveAmounts(d, { home: "420,000" }, T0, { guess: g }));
  via((d, g) => S.applyOweAmounts(d, { mortgage }, T0, { guess: g }));
  delete p.meta.createdAt; delete p.meta.updatedAt;   // the clock, not the answer
  return p;
}
const shown = (x) => { const typed = S.parseMoney(x.payment) !== null; return { ...x, ...V.escrowShown(x.escrow ?? null, typed, false) }; };
test("item 9 (j2-F39): untapped tax-and-insurance with a payment typed saves the same plan as Not sure", () => {
  const typed = { payment: "2,100", owed: "", rate: "" };
  assert.deepEqual(V.escrowShown(null, true, false), { escrow: "unsure", escrowAuto: true });
  const untapped = household(shown({ ...typed, escrow: null }));
  const unsure = household({ ...typed, escrow: "unsure" });
  assert.deepEqual(untapped, unsure, "untapped and Not sure give the same plan");
  assert.notDeepEqual(household({ ...typed, escrow: null }), unsure, "before: untapped saved something else (the payoff moved years)");
});
test("item 9 invariance: every other answer saves exactly what it saved before", () => {
  const cases = [
    { payment: "2,100", owed: "", rate: "", escrow: "yes" },
    { payment: "2,100", owed: "", rate: "", escrow: "yes", escrowAmount: "450" },
    { payment: "2,100", owed: "", rate: "", escrow: "no" },
    { payment: "2,100", owed: "250,000", rate: "6.5", escrow: "unsure" },
    { payment: "", owed: "", rate: "", escrow: null },          // no payment: the question is not shown, nothing changes
    { payment: "", owed: "300,000", rate: "", escrow: null },
  ];
  for (const c of cases) {
    const r = V.escrowShown(c.escrow, S.parseMoney(c.payment) !== null, false);
    assert.equal(r.escrow, c.escrow, `${JSON.stringify(c)}: the answer passed through`);
    assert.deepEqual(household(shown(c)), household(c), JSON.stringify(c));
  }
  // a payment cleared again takes back only the "Not sure" the screen put there
  assert.deepEqual(V.escrowShown("unsure", false, true), { escrow: null, escrowAuto: false });
  assert.deepEqual(V.escrowShown("no", false, false), { escrow: "no", escrowAuto: false });
  assert.ok(VIEW.includes("Object.assign(x, escrowShown(x.escrow ?? null, args.payment !== null, !!x.escrowAuto));"));
});

// ---- small sentences, each with its case
test("item 14 (j2-F02): a why-line ends in one full stop", () => {
  assert.equal(`Our guess: ${V.whyText("typical full-time pay in the U.S.")}.`, "Our guess: typical full-time pay in the U.S.");
  assert.equal(V.whyText("a usual minimum"), "a usual minimum");
  assert.ok(!/Our guess: \$\{[a-z]+\.why\}\./.test(VIEW), "every why-line goes through whyText");
});
test("item 8 (j1-spend-question, j2-F09): the spending help names the loans already counted", () => {
  assert.equal(V.spendHelpWords({ loans: ["car loan", "mortgage"], paid: 2550, owner: true, money }), "Food, power and phone, gas, insurance, fun: everything except your car loan and mortgage payments ($2,550, already counted).");
  assert.equal(V.spendHelpWords({ loans: ["card"], paid: 90, money }), "Rent, food, car, fun: everything except your card payments ($90, already counted).");
  assert.equal(V.spendHelpWords({ loans: [], paid: 0, money }), "Rent, food, car, fun: everything. Leave it blank to use the gray figure: what's typical for someone like you.");
  assert.equal(V.spendHelpWords({ loans: [], paid: 0, owner: true, money }).slice(0, 11), "Home costs,");
  const plan = { accounts: [{ id: "a", type: "mortgage", name: "Mortgage" }, { id: "b", type: "loan", name: "Car loan" }, { id: "c", type: "credit", name: "Cards" }], debts: [{ accountId: "a", minPayment: 2100 }, { accountId: "b", minPayment: 450 }, { accountId: "c", minPayment: 0 }] };
  assert.deepEqual(V.loanKinds(plan), ["mortgage", "car loan"]);
  assert.ok(!VIEW.includes("Leave out loan and card payments: we already have them"), "said once, in the box's help");
  assert.ok(VIEW.includes('rentFirst ? "The whole month, rent included" : "Your best guess for a normal month"'), "a renter is asked the rent first");
  assert.ok(VIEW.includes('renting ? "rent, food, car…" : "home, food, car…"'));
});
test("item 13 (j1-cushion-vs-debt): the emergency fund says so beside a costly debt", () => {
  const plan = { accounts: [{ id: "c", type: "credit", name: "Credit cards", balance: -3000 }, { id: "m", type: "mortgage", balance: -200000 }], debts: [{ accountId: "c", rate: 0.2236, minPayment: 90 }, { accountId: "m", rate: 0.12, minPayment: 1500 }] };
  assert.equal(V.cushionDebtWords(plan, 6), "With a card at about 22%, one month of bills is enough for now. Pay the card first, then build to 6.");
  assert.equal(V.cushionDebtWords({ accounts: [{ id: "l", type: "loan", name: "Car loan", balance: -9000 }], debts: [{ accountId: "l", rate: 0.07, minPayment: 300 }] }, 6), null, "under 10% a year: no such line");
  assert.equal(V.cushionDebtWords({ accounts: [], debts: [] }, 6), null);
});
test("item 6 (j1-ss-young): a young worker's Social Security is one quiet line", () => {
  assert.equal(V.ssQuietWords(2057, { years: 67, months: 0 }, money), "We'll estimate it: about $2,057 a month from 67");
  assert.equal(V.ssQuietWords(null, null, money), "We'll estimate it from your pay");
  assert.ok(VIEW.includes('const tog = retiredNow || (worksNow && !x.retired) ? null : toggle("Already retired"'), "no Already retired for someone who works");
  assert.ok(VIEW.includes('"Month (optional)"'));
  assert.ok(VIEW.includes("(a0 === null || a0 < 55)"), "under 55 or no year yet");
});
test("item 7 (j1-finish-later): Get started says what was left", () => {
  // (under the hero's own "Question 2 of 7", so the line does not say it again)
  // (the question named, never "it": ub-b1 fix P12)
  assert.equal(V.heldWords({ q: 2 }), "Question 2 has one thing left to tap.");
  assert.equal(V.heldWords({ q: 4, fix: true }), "Question 4 has an amount to fix.");
  assert.equal(V.heldWords(null), null);
  assert.equal(V.setupHeld(), null, "no tab storage in Node: nothing held");
  assert.ok(START.includes("heldWords(setupHeld())"));
});

// ---- items 1, 3, 5, 10, 11, 12, 14: the screens' shape and words
test("item 1 (j1-continue-below-fold, p1-20, j2-F42): the progress row holds the count; no emoji on a phone; a chosen trio is one line", () => {
  assert.ok(VIEW.includes('ui.h("span", { class: "su-count", "aria-hidden": "true" }, ui.h("span", { class: "su-cw" }, "Question "), `${screen.q} of ${QUESTIONS}`)'));
  assert.ok(!VIEW.includes('ui.h("p", { class: "su-count"'), "no line of its own");
  assert.ok(VIEW.includes("@media (max-width: 429px) { .su-emoji { display: none; } }"));
  assert.ok(VIEW.includes('const line = shrink ? ui.h("div", { class: "su-chosen", hidden: true }, lineText, changeBtn) : null;'));
  assert.ok(VIEW.includes('"Change")'));
  assert.ok(VIEW.includes('by === "self" ? "Switch to: an employer pays me" : "I work for myself"'), "who pays is one quiet row; the way back is an action (ub-b1 fix P2)");
  assert.ok(!VIEW.includes('fieldset("Who pays you"'));
  assert.ok(VIEW.includes('title: "Retirement plan at work?"'), "a quiet part, shut until tapped");
  assert.ok(VIEW.includes("const jointAsked = v.joint !== undefined && v.joint !== null;"), "no 'alone or both' while each person has a box");
  assert.ok(!/<details|"details"/.test(VIEW.split("putFold")[0].slice(-200)), "the new folds are more.js parts");
});
test("item 3 (j1-q2-other-money): other money is one quiet row under the pay answers", () => {
  assert.ok(VIEW.includes('title: "Any other money coming in?", says: otherSays()'));
  assert.ok(!VIEW.includes('group("Any other money coming in each month?"'));
});
test("item 5 (j1-card-question): cards ask what is owed first, then The minimum or Type my own, the rate last", () => {
  const at = VIEW.indexOf('o.key === "credit" ? [');
  const block = VIEW.slice(at, at + 400);
  assert.ok(block.indexOf('"Still owed"') < block.indexOf("cardPay()") && block.indexOf("cardPay()") < block.indexOf('"Interest rate a year"'));
  assert.ok(VIEW.includes('seg([{ value: "min", label: "The minimum" }, { value: "own", label: "Type my own" }]'), "two pills of one size (ub-b1 fix P1)");
  assert.ok(VIEW.includes("`Minimum, about ${money(gm.value)}`"));
  assert.ok(VIEW.includes('"Not sure? Leave it: we use a usual minimum."'));
});
test("items 10 and 11 (j2-F12, j1-reveal-layout, j2-F11, p1-32): the first answer screen", () => {
  assert.ok(!VIEW.includes("(worked out as one return for now)"));
  assert.ok(VIEW.includes('" No state tax yet."'));
  assert.ok(VIEW.includes('"Add your state"'));
  assert.ok(VIEW.includes("`Here is where you stand${who}.`"));
  assert.ok(VIEW.includes("`You're set up${who}. A few more answers fill this in.`"));
  assert.ok(!VIEW.includes("You did it"), "no cheer over answers that say not yet");
  assert.ok(VIEW.includes('const shown = open ? "Add it ›"'), "one form for an empty row");
  assert.ok(VIEW.includes('"Some of these are our guesses for now: type yours to make them yours."'), "one guess note");
  assert.ok(VIEW.includes('part(ctx, { id: "whats-next", kind: "more", n: left, noun: "steps", one: "step", says: `about ${minutes} minutes`'), "the list folded into one row");
});
test("item 12 (j1-start-promise, p1-31): Get started says when the first answer comes, and has one quiet exit", () => {
  // uz-z1 (p1-time-promises): no "(about 10 minutes more)", which no other page agreed with; the first answer screen counts it
  assert.ok(START.includes("`${QUESTIONS} quick questions, a few minutes, and you see where you stand. Then, if you want it, a short look at each part of your plan. Stop any time.`"));
  assert.ok(!START.includes("about 10 minutes more"));
  assert.ok(!START.includes("About 20 minutes in all"));
  assert.ok(START.includes('title: "Or jump straight to one topic"'), "words: ub-b1 fix P12");
  assert.ok(!START.includes("Just want one answer?") && !START.includes("Just exploring?") && !START.includes("Just looking?"));
  assert.ok(START.includes('heroDash || (d.empty && !store.demo?.()) ? null'), "the dashboard link waits until something is in the plan");
  assert.ok(START.includes('"See an example plan first ›"'));
  assert.ok(!/ui\.h\("details"/.test(START), "no hand-written fold");
});
test("item 14 (j1-words): the small wording slips in the questions", () => {
  assert.ok(VIEW.includes('"A month, in all"') && !VIEW.includes("In all, about a month"));
  assert.ok(VIEW.includes('"in the bank" : "saved and invested in all"'));
  assert.ok(VIEW.includes('onlyCushion ? "How big should it be?" : "How much, and by when?"'));
});
