// tests/ub-b1-fix.test.mjs -- the first ten minutes, after the two critics (track ub-b1, 2026-11-27): what each fix
// changed, as pure helpers of the setup view and the words on screen. Each test names the finding it would have caught.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as V from "../modules/overview/setup/view.js";
import * as S from "../modules/overview/setup/compute.js";

const ROOT = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, ROOT), "utf8");
const VIEW = read("modules/overview/setup/view.js");
const START = read("modules/overview/start/view.js");
const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;

test("b1-P1: the card's own box opens empty, so 150 typed without clearing it reads as $150 (never 'min150')", () => {
  assert.equal(V.cardOwnStart({ payment: "" }), false, "no payment: The minimum is on, no box");
  assert.equal(V.cardOwnStart({ payment: "150" }), true, "a payment typed: Type my own, the box holds it");
  assert.equal(V.cardOwnStart({ payment: "1o0" }), true, "a slip is kept in the box too");
  assert.equal(V.cardOwnStart({ payment: "", payOwn: true }), true, "Type my own tapped: stays open, empty");
  // the box starts from x.payment, which is "" while The minimum is on: typing into it key by key gives the figure
  const typed = V.typeKeys(["1", "5", "0"]);
  assert.equal(typed, "150");
  assert.equal(S.parseMoney(typed), 150);
  assert.ok(!VIEW.includes('value: n === null ? "min" : n'), "the preset's value is never handed to a box");
  assert.ok(VIEW.includes('const c = moneyBox("payment", labels.payment, "300")'), "the screen's own money box: a letter is said in red and Continue stops");
  assert.ok(VIEW.includes("boxes.payment?.input.focus({ preventScroll: true })"), "the cursor goes into the box");
});

test("b1-P6: a letter in the rate box is kept and said, never dropped (\"2o\" was read as 2%)", () => {
  for (const t of ["2o", "1.2.5", "abc", "2 o"]) assert.equal(V.pctTypo(t), true, t);
  for (const t of ["", "22", "22.4", "22%", " 6.5 % "]) assert.equal(V.pctTypo(t), false, t);
  assert.equal(V.PCT_TYPO_WORDS, "Type the rate in numbers, like 22.");
  assert.equal((VIEW.match(/labels\.rate, "", \{ typo: true \}\)/g) ?? []).length, 2, "both debt rate boxes");
});

test("b1-P9: the money box's own words, with an example of its size; a minus where none can go is said", () => {
  assert.equal(V.moneySlip("8o000", { like: "80,000" }), "Type an amount in numbers, like 80,000.");
  assert.equal(V.moneySlip("12o0", { like: "1,200" }), "Type an amount in numbers, like 1,200.");
  assert.equal(V.moneySlip("-500", { like: "1,200" }), "Type the amount without a minus sign, like 1,200.");
  assert.equal(V.moneySlip("-500", { signed: true }), null, "the left-over box takes a minus");
  assert.equal(V.moneySlip("4,500"), null);
  assert.equal(V.moneySlip(""), null);
  assert.ok(VIEW.includes(".su-root .su-sub[hidden] { display: none; }"), "a hidden guess line is not drawn under the red line");
  assert.ok(VIEW.includes('like: "80,000"') && VIEW.includes('like: "1,200"') && VIEW.includes('like: "2,500"'), "pay, rent and the month each have their own example");
});

test("b1-G1, b1-G2: Finish later with a letter saves nothing on the screen; Continue goes to the box itself", () => {
  assert.ok(VIEW.includes("if (typo) { savedNote = null; toStart(); return; }"), "no save: the letter's box would read as blank and our pay guess would be saved");
  assert.ok(VIEW.includes("d.held && setupHeld()?.screen === screenId"), "the kept screen survives Get started's own tap");
  assert.ok(VIEW.includes('typo.scrollIntoView({ block: "center"'), "the box, not an amber notice at the foot");
  assert.ok(!VIEW.includes("askHere({ text: MONEY_TYPO_WORDS()"), "no amber notice for a slip");
});

test("b1-P12: Finish later says what it saved on Get started, and the held line names the question", () => {
  assert.equal(V.savedWords("Got it: about $4,000 a month before tax."), "Saved: about $4,000 a month before tax.");
  assert.equal(V.savedWords(null), null);
  assert.equal(V.heldWords({ q: 2 }), "Question 2 has one thing left to tap.");
  assert.equal(V.takeSetupSaved(), null, "said once, then gone");
  assert.ok(START.includes("const saved = takeSetupSaved();"));
  assert.ok(START.includes('title: "Or jump straight to one topic"'));
  assert.ok(VIEW.includes('" Not a year\'s pay? Tap how often it comes."'));
});

test("b1-P11: a year taken in 'what reaches my bank' is said, with how to change it", () => {
  assert.ok(VIEW.includes("`We took ${money(n)} as a year: `"));
  assert.ok(VIEW.includes('" One paycheck? Tap how often."'));
});

test("b1-P4: the emergency fund beside a costly debt: our guessed rate says so; cash at the target is not told to build to it", () => {
  const plan = { accounts: [{ id: "l", type: "loan", name: "Car loan", balance: -16000 }], debts: [{ id: "d", accountId: "l", rate: 0.112, minPayment: 450 }] };
  assert.equal(V.cushionDebtWords(plan, 3, { guessed: () => true, covered: true }), "With a car loan at about 11% (our guess), one month of bills is enough for now. Pay the car loan first.");
  assert.equal(V.cushionDebtWords(plan, 3, { guessed: () => false }), "With a car loan at about 11%, one month of bills is enough for now. Pay the car loan first, then build to 3.");
  // the line comes after "That's ..." and what is had, so "That's" reads as the target
  const at = VIEW.indexOf("cushionHave(pv, c)) : null,");
  assert.ok(at > 0 && VIEW.indexOf('dear ? ui.h("p", { class: "su-live" }, ui.h("b", {}, dear)) : null', at) > at);
});

test("b1-P14: anyone under 55 who has not said they are retired gets the quiet Social Security line", () => {
  assert.ok(VIEW.includes('!ssOpen && !retiredNow && !x.retired && (x.ss.mode === "estimate" || x.ss.mode === "unsure")'));
  assert.equal(V.ssQuietWords(null, null, money, { works: false }), "We'll estimate it");
  assert.ok(VIEW.includes("togHost.hidden = quiet;"), "no Already retired beside the quiet line");
});

test("b1-P2, b1-P10: self-employed reads as the chosen answer; a shut row says its answer as it changes", () => {
  assert.ok(VIEW.includes('mine ? "I work for myself" : "Works for themselves"'));
  assert.ok(VIEW.includes('"Switch to: an employer pays me"'));
  assert.ok(VIEW.includes('title: "Already sent tax to the IRS this year?"'), "the estimated tax is one quiet row");
  assert.ok(VIEW.includes("liveSays(otherEl, otherSays())") && VIEW.includes("liveSays(el, planSays())") && VIEW.includes("liveSays(el, taxSays())"));
});

test("b1-P3, b1-P8: the renter's spending asks in place when the whole month is under the rent; one quiet way to the left-over", () => {
  assert.ok(VIEW.includes("`That is less than your rent. Is ${money(sumTyped)} what you spend on top of rent?`"));
  assert.ok(VIEW.includes('"Yes, add them"') && VIEW.includes('"No, I\'ll fix it"'));
  assert.ok(VIEW.includes("`${sumLabel}${t > 0 ?"), "the spoken name is the label on screen");
  assert.ok(VIEW.includes('"Easier to say what\'s left over each month?"'));
  assert.ok(!VIEW.includes('onPick: (o) => { v.way = o.key; showWay(); }, shrink: { shut: true } }'), "no ticked line over an answer nobody gave");
  assert.ok(VIEW.includes("const rentField = (s) =>"), "the rent drawn as the box under it");
});

test("b1-P5, b1-P13: the first answer screen's waiting left-over has the one form; Add your state sits in its sentence and opens on the box", () => {
  assert.ok(VIEW.includes('st.spareWaits ? fig("open", "Left over each month", "Not yet", `${WAIT_NEEDS[st.spareWaitsOn ?? "spending"]} ${waitWords.with}'));
  assert.ok(VIEW.includes('`${setupHref("you")}&at=state`'));
  assert.ok(VIEW.includes('if (ctx.route.query?.at === "state")'));
});

test("b1-P15, b1-P16: small things", () => {
  assert.ok(VIEW.includes(':root[data-text="largest"] .su-count .su-cw'), "no 'Question' at the larger text sizes on a phone");
  assert.ok(VIEW.includes('renting ? "rent, food, car…" : "home, food, car…"'));
  assert.ok(VIEW.includes("wrapEl.style.minHeight = `${tall}px`"), "a folding trio keeps its height for a moment");
  assert.ok(VIEW.includes('"What comes in?", null);'), "no 'Amounts are before tax.' over a screen with no amount");
});

test("b1-P7: a loan shows its payment; what is owed, the rate and the year are one quiet row, open while one is typed", () => {
  assert.ok(VIEW.includes("const loanMore = (kids) =>"));
  assert.ok(VIEW.includes('title: `${boxesIn} more numbers`, says: typed ? `${typed} set by you` : "our guesses", open'));
  const at = VIEW.indexOf('fieldWith("Paid a month", "payment"');
  assert.ok(at > 0 && VIEW.indexOf("loanMore([", at) > at && VIEW.indexOf("loanMore([", at) < VIEW.indexOf('fieldWith("Still owed", "owed"', at), "the payment first, the rest folded");
  assert.ok(VIEW.includes('const shut = focus.closest?.("details:not([open])"); if (shut) shut.open = true;'), "an ask about a folded box opens its row");
});
