import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, txKey, monthOf, monthLabel, isTransfer, coverage, monthCover, COVER_SLACK, signedAmount, directionOf } from "./compute.js";
import { samplePlan } from "../../../qa/fixtures/sample-plan.mjs";
import { emptyPlan } from "../../../core/schema/migrate.js";

const near = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} != ${b}`);

test("a line typed by hand: the direction gives the sign, a typed minus is always money out (stress test T3)", () => {
  assert.equal(signedAmount("out", 4.5), -4.5);
  assert.equal(signedAmount("in", 4.5), 4.5);
  assert.equal(signedAmount("in", -45.2), -45.2);     // a typed minus wins
  assert.equal(signedAmount("out", -45.2), -45.2);
  assert.equal(signedAmount(undefined, 1200), -1200); // no choice reads as money out, the common case
  assert.equal(signedAmount("out", 0), 0); assert.equal(signedAmount("in", null), null); assert.equal(signedAmount("out", "x"), null);
  assert.equal(directionOf(15.49), "in"); assert.equal(directionOf(-15.49), "out"); assert.equal(directionOf(0), "out");
});

test("helpers: key, month, label, transfer", () => {
  assert.equal(txKey({ accountId: "chk", date: "2026-09-02", amount: -42.174, payee: "x", rawPayee: "AMAZON MKTPL*2K3 AMZN.COM/BILL WA" }), "chk|2026-09-02|-42.17|amazon mktpl amzn wa");
  assert.equal(monthOf("2026-09-15"), "2026-09"); assert.equal(monthLabel("2026-09"), "Sep 2026"); assert.equal(monthLabel("x"), "x");
  const p = samplePlan();
  assert.equal(isTransfer(p.transactions.find((t) => t.id === "t7"), p), true);
  assert.equal(isTransfer(p.transactions.find((t) => t.id === "t4"), p), false);
});
test("empty plan", () => {
  const d = compute(emptyPlan());
  assert.equal(d.total, 0); assert.equal(d.rows.length, 0); assert.equal(d.in, 0); assert.deepEqual(d.months, []);
});
test("all transactions, newest first, totals exclude transfers, months and accounts listed", () => {
  const p = samplePlan();
  const d = compute(p);
  assert.equal(d.total, 16); assert.equal(d.matched, 16); assert.equal(d.shown, 16); assert.equal(d.hasMore, false);
  assert.equal(d.rows[0].date, "2026-09-15");
  near(d.in, 1950 * 3 + 640.22);
  near(d.out, 1500 + 86.40 + 54.12 + 15.49 + 640.22 + 42.17 + 42.17 + 1500 + 48 + 60);
  assert.deepEqual(d.months.map((m) => m.ym), ["2026-09", "2026-08"]);
  assert.equal(d.months[0].count, 12);
  assert.equal(d.accounts[0].name, "Chase checking"); assert.equal(d.accounts[0].count, 12);
  assert.equal(d.uncategorisedAll, 4);
  assert.equal(d.rows.find((r) => r.id === "t4").categoryLabel, "Groceries");
  assert.equal(d.rows.find((r) => r.id === "t7").transfer, true);
});
test("filters: month, account, uncategorized, search; paging", () => {
  const p = samplePlan();
  let d = compute(p, { month: "2026-08" });
  assert.equal(d.matched, 4); near(d.in, 1950); near(d.out, 1608);
  d = compute(p, { accountId: "visa" });
  assert.equal(d.matched, 3);
  d = compute(p, { category: "none" });
  assert.equal(d.matched, 4); assert.equal(d.uncategorised, 4);
  d = compute(p, { category: "groceries" });
  assert.equal(d.matched, 3);
  d = compute(p, { q: "kroger" });
  assert.equal(d.matched, 3);
  d = compute(p, { limit: 5 });
  assert.equal(d.shown, 5); assert.equal(d.hasMore, true);
  d = compute(p, { limit: 5, offset: 15 });
  assert.equal(d.shown, 1); assert.equal(d.hasMore, false);
});
test("coverage: the days the bank files cover; a month is whole when it misses at most 3 days at either end and is over", () => {
  assert.equal(coverage(emptyPlan()), null);
  const p = emptyPlan();
  p.transactions.push({ id: "a", date: "2026-08-12", amount: -1 }, { id: "b", date: "2026-10-29", amount: -1 }, { id: "c", date: "bad", amount: -1 });
  const cov = coverage(p);
  assert.deepEqual(cov, { from: "2026-08-12", to: "2026-10-29" });
  assert.equal(COVER_SLACK, 3);
  const aug = monthCover(cov, "2026-08", "2026-11-01");
  assert.deepEqual([aug.firstDay, aug.lastDay, aug.days, aug.full], [12, 31, 20, false], "starts on the 12th");
  assert.equal(monthCover(cov, "2026-09", "2026-11-01").full, true);
  const oct = monthCover(cov, "2026-10", "2026-11-01");
  assert.deepEqual([oct.lastDay, oct.full], [29, true], "a file cut on the 29th of 31 still counts as the whole month");
  assert.equal(monthCover(cov, "2026-10", "2026-10-30").full, false, "not over yet");
  assert.equal(monthCover({ from: "2026-08-04", to: "2026-10-29" }, "2026-08", null).full, true, "the 4th is within 3 days of the 1st");
  assert.equal(monthCover({ from: "2026-08-05", to: "2026-10-29" }, "2026-08", null).full, false);
  const jul = monthCover(cov, "2026-07", "2026-11-01");
  assert.deepEqual([jul.days, jul.full, jul.from], [0, false, null], "the files do not reach July");
  assert.equal(monthCover(cov, "2026-10", "2026-10-20").lastDay, 20, "never past today");
});

// ---- coverage per account, holes between files, cards whose file is missing (2026-11-02)
import { coverageByAccount, monthHoles, monthGaps, missingCardFiles, cardPayments, unimportedCardLines, CARD_UNIMPORTED, LINE_GAP_DAYS, RHYTHM_DAYS, holeWords, cardWords,
  cardStandIns, gapIssues, markQuiet, isQuietImport, wholeMonth, monthsWords, theCard, MATCH_DAYS, SHORT_DAYS, paymentsTo, firstLineOf,
  quietTooLong, usualInDays, usualPayments, unsureCardPayments, unsureWords, beforeLabel, OWN_DAYS, allUnimportedCardLines } from "./compute.js";
import { cardGapPlan } from "../../../qa/fixtures/card-gap-plan.mjs";

const days = (from, to, step = 1) => { const out = []; for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += step * 864e5) out.push(new Date(t).toISOString().slice(0, 10)); return out; };
const line = (accountId, date, amount = -10, payee = "Kroger", category = "groceries", extra = {}) => ({ id: `${accountId}-${date}-${payee}-${amount}`, accountId, date, amount, payee, rawPayee: payee.toUpperCase(), category, tags: [], note: "", ...extra });
const daily = (accountId, from, to) => days(from, to).map((d) => line(accountId, d));

test("coverageByAccount (re-check 4): days between two files are a hole when more than a quiet spell, or a usual payment is due in them", () => {
  assert.equal(COVER_SLACK, 3); assert.equal(LINE_GAP_DAYS, 31); assert.equal(RHYTHM_DAYS, 5); assert.equal(SHORT_DAYS, 7);
  assert.deepEqual([quietTooLong(8, 1), quietTooLong(7, 1), quietTooLong(9, 5), quietTooLong(11, 5), quietTooLong(30, null)], [true, false, false, true, false]);
  const p = emptyPlan();
  // a line every day: spacing 1; records hold the first and last line dates, so 9/11 to 9/14 (4 quiet days) is no hole
  p.transactions = [...daily("c", "2026-09-01", "2026-09-10"), ...daily("c", "2026-09-15", "2026-09-30")];
  p.imports = [{ id: "a", accountId: "c", from: "2026-09-01", to: "2026-09-10" }, { id: "b", accountId: "c", from: "2026-09-15", to: "2026-09-30" }];
  const c = coverageByAccount(p).c;
  assert.equal(c.spacing, 1); assert.equal(c.slack, 3);
  assert.deepEqual([c.from, c.to], ["2026-09-01", "2026-09-30"]);
  assert.deepEqual(c.holes, []);
  // the next file from 9/19: 8 days with nothing (more than 7 and more than 2 x 1): a hole; from 9/18 (7 days): none
  p.transactions = [...daily("c", "2026-09-01", "2026-09-10"), ...daily("c", "2026-09-19", "2026-09-30")]; p.imports[1].from = "2026-09-19";
  assert.deepEqual(coverageByAccount(p).c.holes, [{ from: "2026-09-11", to: "2026-09-18", days: 8 }]);
  p.imports[1].from = "2026-09-18"; p.transactions.push(line("c", "2026-09-18"));
  assert.deepEqual(coverageByAccount(p).c.holes, []);
  // a usual payment (rent on the 12th, July to August, $1,000 each) due in 3 quiet days with none of it in September: a hole
  const q = emptyPlan();
  q.transactions = [...daily("c", "2026-07-01", "2026-09-10"), ...daily("c", "2026-09-14", "2026-09-30"), line("c", "2026-07-12", -1000, "OAK ST RENT", "housing"), line("c", "2026-08-12", -1000, "OAK ST RENT", "housing")];
  q.imports = [{ id: "a", accountId: "c", from: "2026-07-01", to: "2026-09-10" }, { id: "b", accountId: "c", from: "2026-09-14", to: "2026-09-30" }];
  assert.deepEqual(usualInDays(q, "c", "2026-09-11", "2026-09-13"), [{ name: "your rent", day: 12, out: true, amount: 1000 }]);
  assert.deepEqual(coverageByAccount(q).c.holes, [{ from: "2026-09-11", to: "2026-09-13", days: 3 }]);
  // paid on 9/9 instead (a line of it in September): nothing usual is missing, no hole
  q.transactions.push(line("c", "2026-09-09", -1000, "OAK ST RENT", "housing"));
  assert.deepEqual(coverageByAccount(q).c.holes, []);
  // overlapping or back-to-back files never leave a hole
  p.imports = [{ accountId: "c", from: "2026-09-01", to: "2026-09-20" }, { accountId: "c", from: "2026-09-21", to: "2026-09-30" }];
  assert.deepEqual(coverageByAccount(p).c.holes, []);
});

test("coverageByAccount: lines with no import record are one run until a month with nothing; next to a file the one hole rule applies", () => {
  const p = emptyPlan();
  // a quiet week inside lines with no record is not a hole (no file edge is known there)
  p.transactions = ["2026-07-01", "2026-07-02", "2026-07-06", "2026-07-10", "2026-07-21", "2026-07-27"].map((d) => line("c", d));
  assert.deepEqual(coverageByAccount(p).c.holes, []);
  // more than LINE_GAP_DAYS (31) with nothing: 7/27 -> 8/28 is 32 days, so 7/28 to 8/27 (31 days) are missing; 7/27 -> 8/27 (31) is not
  p.transactions.push(line("c", "2026-08-28"));
  assert.deepEqual(coverageByAccount(p).c.holes, [{ from: "2026-07-28", to: "2026-08-27", days: 31 }]);
  p.transactions = p.transactions.filter((t) => t.date !== "2026-08-28"); p.transactions.push(line("c", "2026-08-27"));
  assert.deepEqual(coverageByAccount(p).c.holes, []);
  // July's lines (no record) to 7/30, then a file from 8/3: 3 quiet days, a quiet spell (re-check 4)...
  const q = emptyPlan();
  q.transactions = [...daily("c", "2026-07-01", "2026-07-30"), ...daily("c", "2026-08-03", "2026-10-31").map((t) => ({ ...t, importId: "f" }))];
  q.imports = [{ id: "f", accountId: "c", from: "2026-08-03", to: "2026-10-31" }];
  assert.deepEqual(coverageByAccount(q).c.holes, []);
  // ...until the file's mortgage of the 2nd (September, October; the same amount twice is a usual payment, and a month before its
  // first line it is due too, USUAL_REACH) is due in them with none of it in August: 7/31 to 8/2 are missing
  q.transactions.push(...["2026-09-02", "2026-10-02"].map((d) => line("c", d, -1980, "HOME MTG", "housing")));
  assert.deepEqual(coverageByAccount(q).c.holes, [{ from: "2026-07-31", to: "2026-08-02", days: 3 }]);
  q.imports[0].from = "2026-08-02"; q.transactions.push(line("c", "2026-08-02", -1980, "HOME MTG", "housing"));
  assert.deepEqual(coverageByAccount(q).c.holes, [], "August's mortgage is on file");
});

test("coverageByAccount: a sparse account is judged by its own spacing; a few lines have no rhythm (a month with nothing only)", () => {
  const p = emptyPlan();
  // savings: a line on the 16th of each month (spacing about 30, slack 2 x 30 = 60): two files a month apart are not holed
  p.transactions = ["2026-01-16", "2026-02-16", "2026-03-16", "2026-04-16", "2026-05-16", "2026-06-16"].map((d) => line("s", d, 400, "Transfer from checking", "transfer"));
  p.imports = [{ accountId: "s", from: "2026-01-16", to: "2026-03-16" }, { accountId: "s", from: "2026-04-16", to: "2026-06-16" }];
  const s = coverageByAccount(p).s;
  assert.equal(s.spacing, 31, "gaps 31, 28, 31, 30, 31: the median is 31"); assert.equal(s.slack, 62);
  assert.deepEqual(s.holes, []);
  // two lines only: no rhythm, slack LINE_GAP_DAYS
  const q = emptyPlan();
  q.transactions = [line("s", "2026-09-06"), line("s", "2026-09-20")];
  q.imports = [{ accountId: "s", from: "2026-09-06", to: "2026-09-06" }, { accountId: "s", from: "2026-09-20", to: "2026-09-20" }];
  const t = coverageByAccount(q).s;
  assert.equal(t.spacing, null); assert.equal(t.slack, LINE_GAP_DAYS); assert.deepEqual(t.holes, []);
});

test("monthCover takes one account's coverage: a hole inside the month makes it not whole; monthHoles names the account", () => {
  const p = emptyPlan();
  p.accounts = [{ id: "c", name: "Checking", type: "checking", balance: 0 }];
  p.transactions = [...daily("c", "2026-09-01", "2026-09-10"), ...daily("c", "2026-09-20", "2026-10-31")];
  p.imports = [{ accountId: "c", from: "2026-09-01", to: "2026-09-10" }, { accountId: "c", from: "2026-09-20", to: "2026-10-31" }];
  const c = coverageByAccount(p).c;
  const sep = monthCover(c, "2026-09", "2026-11-02");
  assert.equal(sep.full, false); assert.deepEqual(sep.holes.map((h) => [h.from, h.to, h.days]), [["2026-09-11", "2026-09-19", 9]]);
  assert.equal(monthCover(coverage(p), "2026-09", "2026-11-02").full, true, "the span alone still reaches both ends");
  assert.equal(monthCover(c, "2026-10", "2026-11-02").full, true);
  assert.deepEqual(monthHoles(p, "2026-09", "2026-11-02").map((h) => [h.name, h.from, h.to]), [["Checking", "2026-09-11", "2026-09-19"]]);
  assert.deepEqual(monthHoles(p, "2026-10", "2026-11-02"), []);
  // a hole across two months is clipped to each, and keeps the whole span for the words
  const q = emptyPlan();
  q.accounts = [{ id: "c", name: "Chase checking", type: "checking", balance: 0 }];
  q.transactions = [...daily("c", "2026-07-01", "2026-07-25"), ...daily("c", "2026-08-03", "2026-08-31")];
  q.imports = [{ accountId: "c", from: "2026-08-03", to: "2026-08-31" }];
  const jul = monthHoles(q, "2026-07", "2026-11-02"), aug = monthHoles(q, "2026-08", "2026-11-02");
  assert.deepEqual([jul[0].from, jul[0].to, jul[0].days], ["2026-07-26", "2026-07-31", 6]);
  assert.deepEqual([aug[0].from, aug[0].to, aug[0].days], ["2026-08-01", "2026-08-02", 2]);
  assert.deepEqual(aug[0].whole, { from: "2026-07-26", to: "2026-08-02", days: 8 });
  assert.equal(holeWords(aug[0]), "Chase checking has no lines from 7/26 to 8/2: bring in a file that covers those days, or add them by hand.");
  // with the usual payments due in it (re-check 4: the Monthly review's step names them, as the Import page's warning does)
  assert.equal(holeWords(aug[0], [{ name: "your mortgage", day: 2, out: true }, { name: "a paycheck", day: 1, out: false }]),
    "Chase checking has no lines from 7/26 to 8/2 (your mortgage usually goes out on the 2nd and a paycheck on the 1st): bring in a file that covers those days, or add them by hand.");
});

function cards() {
  const p = emptyPlan();
  p.accounts = [
    { id: "chk", name: "Chase checking", type: "checking", institution: "Chase", balance: 5000 },
    { id: "sav", name: "Ally savings", type: "savings", institution: "Ally", balance: 9000 },
    { id: "visa", name: "Visa card", type: "credit", institution: "Chase", balance: 2000 },
    { id: "amex", name: "Amex Blue", type: "credit", institution: "American Express", balance: 300 },
    { id: "car", name: "Car loan", type: "loan", institution: "Toyota", balance: 9000 },
  ];
  p.transactions = [
    line("chk", "2026-10-14", -500, "CHASE CREDIT CRD AUTOPAY", "transfer"),        // to the Visa: Chase is its bank, and card words
    line("chk", "2026-10-20", -120.5, "AMEX EPAYMENT ACH PMT", "transfer"),         // to the Amex: its own name
    line("chk", "2026-10-05", -75, "CREDIT CARD PAYMENT", "transfer"),              // a card, no name: the one with no lines this month
    line("chk", "2026-10-16", -400, "Online Transfer to SAV", "transfer"),          // money to savings: not a card
    line("chk", "2026-10-25", -60, "Zelle payment to Ana", "transfer"),             // to a person: not a card
    line("chk", "2026-10-12", -410, "TOYOTA MOTOR CREDIT PMT", "transfer"),         // a loan filed as a transfer: not a card
    line("chk", "2026-10-18", -999, "CHASE CREDIT CRD AUTOPAY", "debt"),            // filed as spending already: not counted again
    line("chk", "2026-10-22", -300, "ONLINE PAYMENT", "transfer", { transferId: "x1" }), line("sav", "2026-10-22", 300, "ONLINE PAYMENT", "transfer", { transferId: "x1" }),
    line("amex", "2026-10-09", -35, "BOOKSHOP", "shopping"),
    line("chk", "2026-10-01", 3000, "PAYROLL", "income-salary"),
  ];
  return p;
}
test("missingCardFiles: a card with no lines in the month and what went to it from checking (hand-worked: $500; the unnamed $75 counts once)", () => {
  const p = cards();
  // "CHASE CREDIT CRD AUTOPAY": a card word, two cards it could be, only the Visa at Chase; "AMEX EPAYMENT": the Amex's network;
  // "CREDIT CARD PAYMENT": either card, named by none: unsure, it stands in for neither (re-check 2026-11-02, rule 3)
  const pays = cardPayments(p, "2026-10").map((x) => [x.t.payee, x.cardId, x.maybe ?? null]).sort();
  assert.deepEqual(pays, [["AMEX EPAYMENT ACH PMT", "amex", null], ["CHASE CREDIT CRD AUTOPAY", "visa", null], ["CREDIT CARD PAYMENT", null, ["visa", "amex"]]]);
  const m = missingCardFiles(p, "2026-10", { today: "2026-11-02" });
  assert.equal(m.length, 1, "the Amex has a line in October: its file is in");
  assert.deepEqual([m[0].accountId, m[0].name, m[0].paid, m[0].from, m[0].unsure], ["visa", "Visa card", 500, ["chk"], undefined]);
  assert.deepEqual(m[0].lines.map((t) => t.amount), [-500]);
  // the other side of a transferId says where it went: a payment linked to the Visa's own line means its file is in
  p.transactions.push(line("chk", "2026-10-28", -200, "PAYMENT", "transfer", { transferId: "y1" }), line("visa", "2026-10-28", 200, "PAYMENT THANK YOU", "transfer", { transferId: "y1" }));
  assert.deepEqual(missingCardFiles(p, "2026-10", { today: "2026-11-02" }), []);
  assert.deepEqual(cardPayments(p, "2026-10").filter((x) => x.t.transferId === "y1").map((x) => x.cardId), ["visa"]);
});
test("missingCardFiles: only a card money went to; a card with a few lines never 'stops early'; a daily one does, and quiet days clear it", () => {
  const p = emptyPlan();
  p.accounts = [{ id: "chk", name: "Checking", type: "checking", balance: 1 }, { id: "v", name: "Credit card", type: "credit", balance: 1 }];
  p.transactions = [line("v", "2026-09-03", -20, "CAFE", "dining"), line("chk", "2026-10-02", -5, "x", "groceries"), line("chk", "2026-11-01", -5, "x", "groceries")];
  // nothing paid to it in October: not a missing card file (its purchases are not known to be missing; review 2026-11-02)
  assert.deepEqual(missingCardFiles(p, "2026-10", { today: "2026-11-02" }), []);
  // one line: fewer than RHYTHM_DAYS days of lines, so no rhythm to judge it by, and never "lines stop early" (re-check rule 5)
  const g = monthGaps(p, "2026-10", "2026-11-02");
  assert.deepEqual([g.short, g.holes, g.whole], [[], [], true]);
  // a card with a line every day Sep 1 to Oct 10: 21 days with nothing before the 31st (more than 2 x 1 and more than 7)
  const d = emptyPlan();
  d.accounts = [{ id: "chk", name: "Checking", type: "checking", balance: 1 }, { id: "v", name: "Credit card", type: "credit", balance: 1 }];
  d.transactions = [...days("2026-09-01", "2026-10-10").map((x) => line("v", x, -20, "CAFE", "dining")), ...daily("chk", "2026-09-01", "2026-11-01")];
  const h = monthGaps(d, "2026-10", "2026-11-02");
  assert.deepEqual(h.short, [{ accountId: "v", name: "Credit card", to: "2026-10-10" }]); assert.equal(h.whole, false);
  assert.deepEqual(gapIssues(d, h, "2026-10")[0], { accountId: "v", kind: "short", text: "Credit card's lines stop on 10/10: bring in the rest of October.", why: "Credit card's lines stop on 10/10", quiet: { accountId: "v", from: "2026-10-11", to: "2026-10-31" } });
  assert.deepEqual(monthGaps(d, "2026-12", "2026-12-31").short.filter((s) => s.accountId === "v"), [], "the card is not asked about in December (nothing since October)");
  // "Nothing happened 10/11 to 10/31": an import entry with no lines covers those days
  const q = markQuiet(JSON.parse(JSON.stringify(d)), { ...gapIssues(d, h, "2026-10")[0].quiet, at: "2026-11-02T10:00:00.000Z", id: "q1" });
  assert.deepEqual(q.imports, [{ id: "q1", at: "2026-11-02T10:00:00.000Z", accountId: "v", fileName: "", rows: 0, added: 0, skipped: 0, bad: 0, from: "2026-10-11", to: "2026-10-31" }]);
  assert.ok(isQuietImport(q.imports[0]));
  assert.deepEqual(monthGaps(q, "2026-10", "2026-11-02").short, []); assert.equal(monthGaps(q, "2026-10", "2026-11-02").whole, true);
  assert.deepEqual(missingCardFiles(p, "2026-10", { today: "2026-10-20" }), [], "October still running and nothing went to it");
  p.transactions.push(line("chk", "2026-10-14", -88, "CARD PAYMENT", "transfer"));
  assert.equal(missingCardFiles(p, "2026-10", { today: "2026-10-20" })[0].paid, 88);
  assert.equal(cardWords(p, missingCardFiles(p, "2026-10", { today: "2026-11-02" })[0], "2026-10", (n) => `$${n}`), "Credit card: $88 went to it from checking in October, but its own file isn't in, so what you bought on it is missing. Bring in that card's file.");
});
test("unimportedCardLines: one stand-in spending line per payment while the card's file is missing, gone once it has lines", () => {
  const p = cards();
  const st = unimportedCardLines(p, "2026-10");
  assert.deepEqual(st.map((t) => [t.date, t.amount, t.category, t.cardId, t.payee, t.synthetic, t.before]), [
    ["2026-10-14", -500, CARD_UNIMPORTED, "visa", "Visa card, details not imported yet", true, false]]);
  assert.equal(isTransfer(st[0], p), false, "the stand-in is spending");
  assert.ok(!p.transactions.some((t) => t.category === CARD_UNIMPORTED), "never stored in the plan");
  p.transactions.push(line("visa", "2026-10-03", -42, "GROCER", "groceries"));
  assert.deepEqual(unimportedCardLines(p, "2026-10"), []);
});
test("monthGaps: an account whose lines stop early is named; one closed long ago is not", () => {
  const p = emptyPlan();
  p.accounts = [{ id: "a", name: "Checking", type: "checking", balance: 1 }, { id: "b", name: "Second checking", type: "checking", balance: 1 }, { id: "z", name: "Old account", type: "checking", balance: 1 }];
  p.transactions = [...daily("a", "2026-09-01", "2026-10-31"), ...days("2026-09-01", "2026-10-20", 2).map((d) => line("b", d)), ...days("2026-06-01", "2026-07-31", 2).map((d) => line("z", d))];
  const g = monthGaps(p, "2026-10", "2026-11-02");
  // b: a line every 2 days from 9/1 (slack 4), its last on 10/19: 12 days before the 31st
  assert.deepEqual(g.short, [{ accountId: "b", name: "Second checking", to: "2026-10-19" }]);
  assert.deepEqual(g.holes, []); assert.deepEqual(g.cards, []);
  // stopping early needs more than 2 x its spacing (4 days) and more than SHORT_DAYS (7) days (re-check rule 5)
  assert.equal(SHORT_DAYS, 7);
  assert.deepEqual(monthGaps(p, "2026-10", "2026-10-24").short, [], "October still running: 10/19 is 5 days before today, not more than 7");
  assert.deepEqual(monthGaps(p, "2026-10", "2026-10-26").short, [], "7 days: not more than 7");
  assert.deepEqual(monthGaps(p, "2026-10", "2026-10-27").short.map((s) => s.accountId), ["b"], "8 days: more than 7 and more than 4");
  // the days that can be marked "nothing happened" stop at today in the month still running, never in the future (review)
  assert.deepEqual(gapIssues(p, monthGaps(p, "2026-10", "2026-10-27"), "2026-10")[0].quiet, { accountId: "b", from: "2026-10-20", to: "2026-10-27" });
  assert.deepEqual(gapIssues(p, g, "2026-10")[0].quiet, { accountId: "b", from: "2026-10-20", to: "2026-10-31" });
});
test("the sample family back after three months: Chase has a hole 7/31 to 8/2, so August is not whole for it; the Visa's file is missing", () => {
  const T = "2026-11-02";
  const p = cardGapPlan(T);
  const chk = coverageByAccount(p)["a-chk"];
  assert.deepEqual(chk.holes, [{ from: "2026-07-31", to: "2026-08-02", days: 3 }]);
  assert.equal(monthCover(coverage(p), "2026-08", T).full, true, "the files together span August (the old check)");
  assert.equal(monthCover(chk, "2026-08", T).full, false, "Chase misses the 1st and the 2nd");
  assert.equal(monthCover(chk, "2026-09", T).full, true);
  const oct = missingCardFiles(p, "2026-10", { today: T });
  assert.deepEqual(oct.map((c) => [c.accountId, c.paid]), [["a-visa", 2610.3]]);
  assert.deepEqual(["2026-07", "2026-08", "2026-09"].map((ym) => missingCardFiles(p, ym, { today: T })[0].paid), [640.22, 2450.22, 2980.55]);
});

// ---- round-5 review of the card patch (2026-11-02): two cards at one bank, other accounts' payments, money back, partial files
test("cardPayments: two cards at one bank are told apart by the card's own line of the same amount; only the other one stands in", () => {
  // hand-worked (math review 1): Freedom's October file is in (31 x $20 and its +$2,610.30 payment on 10/15); the Sapphire has
  // no file. Checking paid -2,610.30 on 10/14 and -800 on 10/20, both "CHASE CREDIT CRD AUTOPAY". The first matches Freedom's
  // own line (same amount, 1 day): a transfer. The second matches nothing, ties on the words, goes to the Sapphire: $800.
  const T = "2026-11-02";
  const p = emptyPlan();
  p.accounts = [{ id: "chk", name: "Chase checking", type: "checking", institution: "Chase", balance: 1 }, { id: "fr", name: "Freedom card", type: "credit", institution: "Chase", balance: 1 }, { id: "sa", name: "Sapphire card", type: "credit", institution: "Chase", balance: 1 }];
  p.transactions = [...days("2026-10-01", "2026-10-31").map((d) => line("fr", d, -20, "OLIVE GARDEN", "dining")), line("fr", "2026-10-15", 2610.3, "AUTOMATIC PAYMENT - THANK", "transfer"),
    line("chk", "2026-10-14", -2610.3, "CHASE CREDIT CRD AUTOPAY", "transfer"), line("chk", "2026-10-20", -800, "CHASE CREDIT CRD AUTOPAY 2", "transfer"), line("chk", "2026-10-01", 5000, "PAYROLL", "income-salary")];
  const pays = cardPayments(p, "2026-10", { today: T });
  assert.deepEqual(pays.map((x) => [x.t.date, x.cardId, x.matched, x.standIn]), [["2026-10-14", "fr", true, false], ["2026-10-20", "sa", false, true]]);
  assert.equal(MATCH_DAYS, 7);
  assert.deepEqual(missingCardFiles(p, "2026-10", { today: T }).map((c) => [c.accountId, c.paid]), [["sa", 800]]);
  // the card's own line 8 days later is past MATCH_DAYS: no match, the tie goes to the card whose file does not cover 10/14
  p.transactions.find((t) => t.accountId === "fr" && t.amount > 0).date = "2026-10-22";
  assert.deepEqual(cardPayments(p, "2026-10", { today: T }).map((x) => x.cardId), ["sa", "sa"]);
});
test("cardPayments: money to your own 529, a loan or a mortgage servicer is never a card's, even with 'payment' in it", () => {
  const p = emptyPlan();
  p.accounts = [{ id: "chk", name: "Chase checking", type: "checking", institution: "Chase", balance: 1 }, { id: "sav", name: "Ally savings", type: "savings", institution: "Ally", balance: 1 },
    { id: "v", name: "Visa card", type: "credit", institution: "Chase", balance: 1 }, { id: "529", name: "Cy's 529", type: "529", institution: "Ohio CollegeAdvantage", balance: 1 }, { id: "car", name: "Car loan", type: "loan", institution: "Honda Financial", balance: 1 }];
  // re-check 2026-11-02 (rule 1): the line must name the card (its name's own words, last four digits, network) or use a card
  // word; a bank's name with "pmt"/"payment" is never enough ("CHASE MOBILE PMT", "JPMORGAN CHASE PAYMENT"), and a loan's or
  // another account's word rules it out ("CHASE HOME LENDING PMT", "CHASE AUTO PMT", "CHASE INVESTMENTS PMT", a 401(k))
  const lines = { "OHIO 529 COLLEGEADV PAYMENT": false, "NAVIENT PAYMENT": false, "HONDA FINANCIAL SVCS PMT": false, "FIDELITY INVESTMENTS PAYMENT": false, "ONLINE PAYMENT 12345 TO MR COOPER": false,
    "HSA BANK CONTRIBUTION PMT": false, "ALLY BANK PAYMENT TO SAVINGS": false, "Online Transfer to SAV ...5566": false, "ZELLE PAYMENT TO ANA": false,
    "CHASE MOBILE PMT": false, "CITI AUTOPAY PAYMENT": false, "JPMORGAN CHASE PAYMENT": false, "CHASE HOME LENDING PMT": false, "CHASE AUTO PMT": false, "CHASE INVESTMENTS PMT": false,
    "ONLINE TRANSFER TO CHASE SAVINGS": false, "CHASE CARD SERVICES 401(K) LOAN": false, "CHASE MORTGAGE CREDIT CARD": false,
    "CHASE CREDIT CRD AUTOPAY": true, "PAYMENT TO CHASE CARD ENDING 1234": true, "APPLECARD GSBANK PAYMENT": true, "VISA ONLINE PMT": true, "CHASE CREDIT CRD AUTO PAY": true };
  p.transactions = Object.keys(lines).map((raw, i) => line("chk", `2026-10-${String(i + 1).padStart(2, "0")}`, -100, raw, "transfer"));
  const hit = new Set(cardPayments(p, "2026-10").map((x) => x.t.payee));
  for (const [raw, card] of Object.entries(lines)) assert.equal(hit.has(raw), card, raw);
  // a card paid from savings: the checking account's name is not the card's ("Chase checking" names Chase, the Visa's bank too)
  p.transactions = [line("sav", "2026-10-14", -500, "CHASE CREDIT CRD EPAY", "transfer")];
  assert.deepEqual(missingCardFiles(p, "2026-10").map((c) => [c.accountId, c.paid, c.from]), [["v", 500, ["sav"]]]);
});
test("cardStandIns: money back from the card comes off what went to it (a returned autopay, a refund), never below 0", () => {
  const T = "2026-11-02";
  const p = emptyPlan();
  p.accounts = [{ id: "chk", name: "Chase checking", type: "checking", institution: "Chase", balance: 1 }, { id: "v", name: "Visa card", type: "credit", institution: "Chase", balance: 1 }];
  // hand-worked (math review 4): -2,610.30 on 10/14, +2,610.30 back on 10/16 (returned), -2,610.30 again on 10/20: paid 2,610.30
  p.transactions = [line("chk", "2026-10-14", -2610.3, "CHASE CREDIT CRD AUTOPAY", "transfer"), line("chk", "2026-10-16", 2610.3, "CHASE CREDIT CRD AUTOPAY RETURN", "transfer"), line("chk", "2026-10-20", -2610.3, "CHASE CREDIT CRD EPAY", "transfer")];
  let s = cardStandIns(p, "2026-10", { today: T });
  assert.deepEqual(s.map((c) => [c.accountId, c.paid, c.lines.map((t) => [t.date, t.amount])]), [["v", 2610.3, [["2026-10-20", -2610.3]]]]);
  near(unimportedCardLines(p, "2026-10", { today: T }).reduce((a, t) => a - t.amount, 0), 2610.3);
  // money in with a card word is a refund of a credit balance from the card (re-check 5, 2026-11-05: round 4 asked for the
  // card's own name words and lost it): "CHASE CARD REFUND" $50 comes off the latest payment, $2,560.30 left
  p.transactions.push(line("chk", "2026-10-25", 50, "CHASE CARD REFUND", "transfer"));
  assert.equal(cardStandIns(p, "2026-10", { today: T })[0].paid, 2560.3);
  // the card named "Visa card 4321" and the refund "CHASE CARD REFUND XXXX4321" ($50, no amount like it): off the latest
  // payment, $2,560.30 left
  p.accounts[1].name = "Visa card 4321"; p.transactions[p.transactions.length - 1] = line("chk", "2026-10-25", 50, "CHASE CARD REFUND XXXX4321", "transfer");
  s = cardStandIns(p, "2026-10", { today: T });
  assert.deepEqual(s[0].lines.map((t) => [t.date, t.amount]), [["2026-10-20", -2560.3]]); assert.equal(s[0].paid, 2560.3);
  // only money back and nothing paid: no stand-in, never negative spending
  p.transactions = [line("chk", "2026-10-25", 50, "CHASE CARD REFUND XXXX4321", "transfer")];
  assert.deepEqual(cardStandIns(p, "2026-10", { today: T }), []);
});
test("a card's file that starts late or stops early: the month is not whole; a payment stands in only before its first line or in a month with none", () => {
  const T = "2026-11-02";
  const p = emptyPlan();
  p.accounts = [{ id: "chk", name: "Chase checking", type: "checking", institution: "Chase", balance: 1 }, { id: "v", name: "Visa card", type: "credit", institution: "Chase", balance: 1 }];
  // checking every day Aug 1 to Oct 31 ($10), the Visa's file from 8/20 to 9/19 ($30 a day, its +2,980.55 payment on 9/15)
  p.transactions = [...days("2026-08-01", "2026-10-31").map((d) => line("chk", d, -10)), line("chk", "2026-08-14", -2450.22, "CHASE CREDIT CRD AUTOPAY", "transfer"), line("chk", "2026-09-14", -2980.55, "CHASE CREDIT CRD AUTOPAY", "transfer"), line("chk", "2026-10-14", -2610.3, "CHASE CREDIT CRD AUTOPAY", "transfer"),
    ...days("2026-08-20", "2026-09-19").map((d) => line("v", d, -30, "OLIVE GARDEN", "dining")), line("v", "2026-09-15", 2980.55, "AUTOMATIC PAYMENT - THANK", "transfer")];
  p.imports = [{ id: "c", accountId: "chk", from: "2026-08-01", to: "2026-10-31" }, { id: "v", accountId: "v", from: "2026-08-20", to: "2026-09-19" }];
  assert.equal(firstLineOf(p, "v"), "2026-08-20");
  // August: the Visa starts on 8/20 (late); the 8/14 payment is dated before its first line ever, so it stands in
  const aug = monthGaps(p, "2026-08", T);
  assert.deepEqual([aug.late, aug.short, aug.holes, aug.cards, aug.whole], [[{ accountId: "v", name: "Visa card", from: "2026-08-20" }], [], [], [], false]);
  assert.equal(gapIssues(p, aug, "2026-08")[0].text, "Visa card's lines start on 8/20: bring in a file from 8/1.");
  assert.deepEqual(gapIssues(p, aug, "2026-08")[0].quiet, { accountId: "v", from: "2026-08-01", to: "2026-08-19" });
  assert.deepEqual(unimportedCardLines(p, "2026-08", { today: T }).map((t) => [t.date, t.amount, t.before]), [["2026-08-14", -2450.22, true]]);
  // ...and money went to the card on 8/14, inside those days: "nothing happened" is never offered for them (rule 4)
  assert.deepEqual(paymentsTo(p, "v", "2026-08-01", "2026-08-19", { today: T }).map((t) => [t.date, t.amount]), [["2026-08-14", -2450.22]]);
  assert.deepEqual(paymentsTo(p, "v", "2026-08-15", "2026-08-19", { today: T }), []);
  // September: the Visa stops on 9/19 (short); the 9/14 payment matches its own 9/15 line: no stand-in
  const sep = monthGaps(p, "2026-09", T);
  assert.deepEqual([sep.short, sep.late, sep.whole], [[{ accountId: "v", name: "Visa card", to: "2026-09-19" }], [], false]);
  assert.deepEqual(unimportedCardLines(p, "2026-09", { today: T }), []);
  // October: no Visa lines, its $2,610.30 stands in: the card is listed (not "short"), and the month is whole
  const oct = monthGaps(p, "2026-10", T);
  assert.deepEqual([oct.cards.map((c) => c.paid), oct.short, oct.whole], [[2610.3], [], true]);
  assert.deepEqual(["2026-08", "2026-09", "2026-10"].map((ym) => wholeMonth(p, ym, T)), [false, false, true]);
  // the late start's days marked as nothing on the card by hand: August is whole, the 8/14 payment (before the first line) still stands in
  const q = markQuiet(JSON.parse(JSON.stringify(p)), { accountId: "v", from: "2026-08-01", to: "2026-08-19" });
  assert.equal(monthGaps(q, "2026-08", T).whole, true); assert.deepEqual(unimportedCardLines(q, "2026-08", { today: T }).map((t) => t.amount), [-2450.22]);
});
// ---- re-check of the card patch (2026-11-02): the findings' own inputs and figures
test("finding 1: payments to a car loan or a mortgage at the card's bank stay transfers (October $5,063.62, the Visa paid $2,610.30)", () => {
  const T = "2026-11-02";
  const p = cardGapPlan(T);
  p.accounts.find((a) => a.id === "a-car").institution = "Chase"; p.accounts.find((a) => a.id === "a-mort").institution = "Chase";
  p.transactions = p.transactions.filter((t) => !(t.date.startsWith("2026-10") && /TOYOTA|HOME MTG/.test(t.rawPayee)));
  p.transactions.push(line("a-chk", "2026-10-02", -1980, "CHASE HOME LENDING PMT", "transfer"), line("a-chk", "2026-10-12", -410, "CHASE AUTO PMT", "transfer"));
  assert.deepEqual(cardPayments(p, "2026-10", { today: T }).map((x) => [x.t.date, x.cardId]), [["2026-10-14", "a-visa"]]);
  assert.deepEqual(missingCardFiles(p, "2026-10", { today: T }).map((c) => [c.accountId, c.paid]), [["a-visa", 2610.3]]);
  // savings and the brokerage at Chase too: "CHASE INVESTMENTS PMT" -$700, "ONLINE TRANSFER TO CHASE SAVINGS", "JPMORGAN CHASE PAYMENT"
  const q = cardGapPlan(T);
  q.accounts.find((a) => a.id === "a-sav").institution = "Chase"; q.accounts.find((a) => a.id === "a-brk").institution = "Chase";
  q.transactions.push(line("a-chk", "2026-10-20", -500, "ONLINE TRANSFER TO CHASE SAVINGS", "transfer"), line("a-chk", "2026-10-21", -700, "CHASE INVESTMENTS PMT", "transfer"), line("a-chk", "2026-10-22", -150, "JPMORGAN CHASE PAYMENT", "transfer"));
  assert.deepEqual(missingCardFiles(q, "2026-10", { today: T }).map((c) => [c.accountId, c.paid]), [["a-visa", 2610.3]]);
});
test("finding 6: two cards at one bank, Freedom's own line for its 10/30 autopay not in its file: it stands in for neither (October $6,263.32)", () => {
  const T = "2026-11-02";
  const p = cardGapPlan(T);
  p.accounts.find((a) => a.id === "a-visa").name = "Freedom card";
  p.accounts.push({ id: "a-sap", name: "Sapphire card", type: "credit", institution: "Chase", balance: 800 });
  p.transactions.push(...days("2026-10-01", "2026-10-31").map((d) => line("a-visa", d, -20, "TRADER JOES", "groceries", { importId: "imp-f" })));
  p.imports.push({ id: "imp-f", accountId: "a-visa", from: "2026-10-01", to: "2026-10-31" });
  p.transactions.find((t) => t.accountId === "a-chk" && t.date === "2026-10-14" && /CRD AUTOPAY/.test(t.rawPayee)).date = "2026-10-30";
  p.transactions.push(line("a-chk", "2026-10-20", -800, "CHASE CREDIT CRD AUTOPAY PPD ID: 999", "transfer"));
  // 10/20 -$800: Freedom's file covers 10/13 to 10/27 with no +$800 on it, so only the Sapphire is left: it stands in.
  // 10/30 -$2,610.30: Freedom's file stops on 10/31, before its card side would post; either card, named by neither: unsure
  assert.deepEqual(cardPayments(p, "2026-10", { today: T }).map((x) => [x.t.date, x.cardId, x.standIn, x.maybe ?? null]),
    [["2026-10-20", "a-sap", true, null], ["2026-10-30", null, false, ["a-visa", "a-sap"]]]);
  assert.deepEqual(missingCardFiles(p, "2026-10", { today: T }).map((c) => [c.accountId, c.paid]), [["a-sap", 800]]);
  near(unimportedCardLines(p, "2026-10", { today: T }).reduce((s, t) => s - t.amount, 0), 800);
  // the Sapphire's payment gone: the unsure one stands in for nothing, keeps October from counting as whole, and is said in
  // one sentence (re-check 4, decision 3)
  p.transactions = p.transactions.filter((t) => t.amount !== -800);
  assert.deepEqual(missingCardFiles(p, "2026-10", { today: T }), []);
  const u = unsureCardPayments(p, "2026-10", { today: T });
  assert.deepEqual([u.paid, u.count, u.maybe, u.cardIds, u.bank], [2610.3, 1, ["a-visa", "a-sap"], ["a-sap"], "Chase"]);
  assert.equal(unsureWords(p, u, "2026-10"), "$2,610 went to one of your Chase cards in October; bring in the Sapphire file to see what it bought");
  const g = monthGaps(p, "2026-10", T);
  assert.deepEqual([g.unsure.paid, g.whole], [2610.3, false]);
  assert.deepEqual(gapIssues(p, g, "2026-10").map((x) => [x.kind, x.cardIds, x.text]), [["unsure", ["a-sap"], ["$2,610 went to one of your Chase cards in October; bring in the Sapphire file to see what it bought."][0]]]);
  assert.deepEqual(unimportedCardLines(p, "2026-10", { today: T }), []);
});
test("finding 4, money 3 (re-check 4): an account with lines on fewer than 5 days never gets a hole, from records or lines, and never stops early", () => {
  const T = "2026-11-02";
  const p = emptyPlan();
  p.accounts = [{ id: "s", name: "Ally savings", type: "savings", balance: 1 }];
  // quarterly interest with no record: 92 days with nothing is not a hole
  p.transactions = [line("s", "2026-07-31", 12, "INTEREST PAID", "income-interest"), line("s", "2026-10-31", 12, "INTEREST PAID", "income-interest")];
  const c = coverageByAccount(p).s;
  assert.deepEqual([c.lineDays, c.spacing, c.holes], [2, null, []]);
  assert.deepEqual(["2026-08", "2026-09", "2026-10"].map((ym) => monthGaps(p, ym, T).whole), [true, true, true]);
  // the same days as two one-line Ally files a quarter (records 7/31-7/31 and 10/31-10/31, what the Import page writes): no
  // hole either; three quarterly files the same
  p.imports = [{ accountId: "s", from: "2026-07-31", to: "2026-07-31" }, { accountId: "s", from: "2026-10-31", to: "2026-10-31" }];
  assert.deepEqual(coverageByAccount(p).s.holes, []);
  assert.deepEqual(["2026-08", "2026-09", "2026-10"].map((ym) => monthGaps(p, ym, T).whole), [true, true, true]);
  p.transactions.push(line("s", "2026-04-30", 12, "INTEREST PAID", "income-interest")); p.imports.push({ accountId: "s", from: "2026-04-30", to: "2026-04-30" });
  assert.deepEqual(coverageByAccount(p).s.holes, []);
  // a record, then a loose line: no hole (one side is a line, not a record)
  p.imports = [{ accountId: "s", from: "2026-07-31", to: "2026-07-31" }];
  assert.deepEqual(coverageByAccount(p).s.holes, []);
});
test("words: months, the card, the slack edge of a late start", () => {
  assert.deepEqual([monthsWords(["2026-07"]), monthsWords(["2026-08", "2026-07"]), monthsWords(["2026-07", "2026-08", "2026-09", "2026-10"]), monthsWords(["2026-07", "2026-08", "2026-10"]), monthsWords(["2025-12", "2026-01"])],
    ["July", "July and August", "July to October", "July, August and October", "December 2025 and January 2026"]);
  assert.deepEqual([theCard("Visa card"), theCard("Ana's Visa"), theCard("My card")], ["the Visa card", "Ana's Visa", "My card"]);
  // a daily account whose lines start on the 8th (7 quiet days) is not late; on the 9th (8 days) it is: the same quiet-spell
  // rule as a stop and a hole (re-check 4)
  const p = emptyPlan();
  p.accounts = [{ id: "c", name: "Checking", type: "checking", balance: 1 }];
  p.transactions = days("2026-10-08", "2026-10-31").map((d) => line("c", d));
  assert.deepEqual(monthGaps(p, "2026-10", "2026-11-02").late, []);
  p.transactions = days("2026-10-09", "2026-10-31").map((d) => line("c", d));
  assert.deepEqual(monthGaps(p, "2026-10", "2026-11-02").late.map((x) => x.from), ["2026-10-09"]);
});
// ---- households with no card file to miss and no real gap: every month is judged as before the card patch (dc6e73c asked
// monthCover(coverage(plan)).full only), and nothing stands in; the re-check's field-by-field comparison, as a guard
test("no card, no real gap: wholeMonth is the old whole-span test for every month, no stand-ins, no issues (the re-check's no-card households)", () => {
  const T = "2026-11-02";
  const noCard = (p) => { p.accounts = p.accounts.filter((a) => a.type !== "credit"); return p; };
  const dropAutopay = (p) => { p.transactions = p.transactions.filter((t) => !/CRD AUTOPAY|CARD AUTOPAY/i.test(t.rawPayee ?? "")); return p; };
  const fromAug = () => { const p = dropAutopay(noCard(cardGapPlan(T))); p.transactions = p.transactions.filter((t) => t.date >= "2026-08-01"); return p; };
  const loose = (id, date, amount, category, raw = "INTEREST PAID") => ({ id, date, amount, payee: raw, rawPayee: raw, accountId: "a-sav", category, tags: [], note: "" });
  const v = [];
  v.push(["90-day file only", fromAug(), T]);
  { const p = fromAug(); p.transactions.push(...["07-31", "08-31", "09-30", "10-31"].map((md, i) => loose(`i${i}`, `2026-${md}`, 4.1 + i, "income-interest")), ...["08-16", "09-16", "10-16"].map((md, i) => loose(`t${i}`, `2026-${md}`, 400, "transfer", "TRANSFER FROM CHASE"))); v.push(["monthly savings, loose lines", p, T]); }
  { const p = fromAug(); p.accounts.push({ id: "a-joint", name: "Joint checking", type: "checking", institution: "Fifth Third", balance: 900 });
    let n = 0; for (const d of days("2026-08-01", "2026-10-31")) if ((Number(d.slice(8, 10)) * 7 + Number(d.slice(5, 7))) % 12 < 5) p.transactions.push({ ...line("a-joint", d, -(5 + (++n % 40)), "CORNER STORE"), importId: "imp-j" });
    const ds = p.transactions.filter((t) => t.accountId === "a-joint").map((t) => t.date).sort(); p.imports.push({ id: "imp-j", accountId: "a-joint", from: ds[0], to: ds[ds.length - 1] }); v.push(["a second checking account every few days", p, T]); }
  v.push(["the month still running (11/20)", fromAug(), "2026-11-20"]);
  { const p = fromAug(); p.transactions.push(loose("q1", "2026-07-31", 12.3, "income-interest"), loose("q2", "2026-10-31", 12.9, "income-interest")); v.push(["quarterly interest on savings", p, T]); }
  { const p = noCard(cardGapPlan(T)); p.transactions = []; p.imports = []; let n = 0;
    for (const m of ["06", "07", "08", "09", "10"]) for (const [d, amt, pay, c] of [["01", 4542, "Payroll", "income-salary"], ["02", -1980, "Mortgage", "housing"], ["05", -150, "Power", "utilities"], ["12", -410, "Toyota", "debt"], ["15", 3900, "Payroll", "income-salary"], ["20", -600, "Kroger", "groceries"], ["27", -80, "Shell", "transport"]]) p.transactions.push({ id: `h${++n}`, date: `2026-${m}-${d}`, amount: amt, payee: pay, rawPayee: pay.toUpperCase(), accountId: "a-chk", category: c, tags: [], note: "" });
    v.push(["typed by hand, 7 lines a month", p, T]); }
  { const p = fromAug(); for (const t of p.transactions) if (/TOYOTA|HOME MTG/.test(t.rawPayee)) t.category = "transfer"; v.push(["loan and mortgage filed as transfers", p, T]); }
  { const p = dropAutopay(cardGapPlan(T)); p.transactions = p.transactions.filter((t) => t.date >= "2026-08-01"); v.push(["a card on file, nothing paid to it", p, T]); }
  { const p = cardGapPlan(T); p.transactions = p.transactions.filter((t) => t.date >= "2026-08-01"); for (const t of p.transactions) if (/CRD AUTOPAY/.test(t.rawPayee)) t.category = "debt"; v.push(["the card's autopay filed as spending", p, T]); }
  { const p = fromAug(); p.transactions.push({ ...line("a-chk", "2026-09-03", -250, "OHIO 529 COLLEGEADV PAYMENT", "transfer") }); v.push(["a 529 transfer", p, T]); }
  for (const [name, p, today] of v) {
    const cov = coverage(p);
    for (const ym of [...new Set(p.transactions.map((t) => t.date.slice(0, 7)))]) {
      assert.equal(wholeMonth(p, ym, today), monthCover(cov, ym, today).full, `${name} ${ym}`);
      // a month that is over has no gap of its own (the month still running stops where the files stop, as before)
      const g = monthGaps(p, ym, today);
      if (ym < today.slice(0, 7)) assert.deepEqual([g.holes, g.short, g.late, g.cards], [[], [], [], []], `${name} ${ym}`);
      assert.deepEqual(unimportedCardLines(p, ym, { today }), [], `${name} ${ym}`);
    }
  }
});

// ---- re-check 4 of the card patch (2026-11-02): the findings' own inputs and figures
test("money 1 (re-check 4): checking imported one file a month (8/3-8/29, 9/1-9/26, 10/1-10/31) has no hole, as one long file", async () => {
  const { noCardFromAug, oneFileAMonth } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02";
  const one = noCardFromAug(cardGapPlan(T)); one.transactions = one.transactions.filter((t) => t.date !== "2026-09-28" && t.date !== "2026-09-30");
  const p = oneFileAMonth(JSON.parse(JSON.stringify(one)), "a-chk");
  assert.deepEqual(p.imports.map((i) => `${i.from}..${i.to}`), ["2026-08-03..2026-08-29", "2026-09-01..2026-09-26", "2026-10-01..2026-10-31", "2026-11-01..2026-11-01"]);
  // 9/27 to 9/30: 4 quiet days, nothing usual due in them (the bills fall on the 1st, 2nd, 3rd, 5th, 9th, 10th, 12th, 21st and 22nd)
  assert.deepEqual(usualInDays(p, "a-chk", "2026-09-27", "2026-09-30"), []);
  assert.deepEqual(coverageByAccount(p)["a-chk"].holes, []);
  assert.deepEqual(["2026-08", "2026-09", "2026-10"].map((ym) => wholeMonth(p, ym, T)), [true, true, true]);
  assert.deepEqual(["2026-08", "2026-09", "2026-10"].map((ym) => wholeMonth(one, ym, T)), [true, true, true]);
  // the usual payments it knows: the file's mortgage of the 2nd and paycheck of the 1st (two or three months each)
  const u = usualPayments(p, p.transactions.filter((t) => t.accountId === "a-chk")).map((x) => [x.rawPayee.slice(0, 22), x.day]).sort();
  assert.ok(u.some(([r, d]) => /HOME MTG/.test(r) && d === 2) && u.some(([r, d]) => /BRIGHTWAY/.test(r) && d === 1));
});
test("money 2 (re-check 4): your own accounts are never cards; wallet and transfer words need the card's own name", async () => {
  const { anAccount: acct, bankLine: tx } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02";
  assert.equal(OWN_DAYS, 3);
  // Discover it card (no file) and Discover savings (its file in: +$500 each 5th): DISCOVER BANK ACH TRANSFER is to savings
  const p = cardGapPlan(T); const v = p.accounts.find((a) => a.id === "a-visa"); v.name = "Discover it card"; v.institution = "Discover";
  for (const t of p.transactions) if (/CRD AUTOPAY|CARD AUTOPAY/i.test(t.rawPayee)) { t.rawPayee = "DISCOVER E-PAYMENT 1234"; t.payee = "Discover E-payment"; }
  p.accounts.push(acct("a-dsav", "Discover savings", "savings", "Discover"));
  for (const [i, d] of ["2026-08-05", "2026-09-05", "2026-10-05"].entries()) p.transactions.push(tx(`ds${i}`, d, -500, "DISCOVER BANK ACH TRANSFER", "a-chk", "transfer"), tx(`dsi${i}`, d, 500, "TRANSFER FROM CHASE", "a-dsav", "transfer"));
  assert.deepEqual(cardPayments(p, "2026-10", { today: T }).map((f) => [f.t.date, f.t.amount, f.cardId]), [["2026-10-14", -2610.3, "a-visa"]]);
  assert.deepEqual(missingCardFiles(p, "2026-10", { today: T }).map((c) => c.paid), [2610.3]);
  near(allUnimportedCardLines(p, { today: T }).reduce((s, t) => s - t.amount, 0), 8681.29);
  // the savings file not in: "...BANK ... TRANSFER" names the bank of another of your accounts that is not a card: a transfer
  p.transactions = p.transactions.filter((t) => t.accountId !== "a-dsav");
  assert.deepEqual(missingCardFiles(p, "2026-10", { today: T }).map((c) => c.paid), [2610.3]);
  // an Amex (American Express) and American Express savings, no savings file: AMERICAN EXPRESS NATIONAL BANK TRANSFER -$500
  const a = cardGapPlan(T); const x = a.accounts.find((y) => y.id === "a-visa"); x.name = "Blue Cash card"; x.institution = "American Express";
  for (const t of a.transactions) if (/CRD AUTOPAY|CARD AUTOPAY/i.test(t.rawPayee)) { t.rawPayee = "AMERICAN EXPRESS ACH PMT W5678"; t.payee = "American Express"; }
  a.accounts.push(acct("a-axsav", "High yield savings", "savings", "American Express"));
  a.transactions.push(tx("axs", "2026-10-05", -500, "AMERICAN EXPRESS NATIONAL BANK TRANSFER", "a-chk", "transfer"));
  assert.deepEqual(missingCardFiles(a, "2026-10", { today: T }).map((c) => c.paid), [2610.3]);
  // PayPal Mastercard and a PayPal account whose file shows the $200 arriving: PAYPAL TRANSFER is to PayPal
  const q = cardGapPlan(T); q.accounts.find((y) => y.id === "a-visa").name = "PayPal Mastercard"; q.accounts.find((y) => y.id === "a-visa").institution = "Synchrony";
  q.accounts.push(acct("a-pp", "PayPal", "checking", "PayPal"));
  q.transactions.push(tx("pp1", "2026-10-08", -200, "PAYPAL TRANSFER", "a-chk", "transfer"), tx("pp2", "2026-10-08", 200, "TRANSFER FROM BANK", "a-pp", "transfer"));
  assert.deepEqual(cardPayments(q, "2026-10", { today: T }).map((f) => f.t.id), ["c64"].map(() => q.transactions.find((t) => t.date === "2026-10-14" && /CRD AUTOPAY/.test(t.rawPayee)).id));
  // Apple Card and Apple Cash (its file shows -$100 on 10/8): +$100 APPLE CASH TRANSFER on 10/9 is from Apple Cash, no refund
  const r = cardGapPlan(T); r.accounts.find((y) => y.id === "a-visa").name = "Apple Card"; r.accounts.find((y) => y.id === "a-visa").institution = "Goldman Sachs";
  r.accounts.push(acct("a-ac", "Apple Cash", "checking", "Green Dot"));
  r.transactions.push(tx("ac1", "2026-10-09", 100, "APPLE CASH TRANSFER", "a-chk", "transfer"), tx("ac2", "2026-10-08", -100, "TRANSFER TO BANK", "a-ac", "transfer"));
  assert.deepEqual(missingCardFiles(r, "2026-10", { today: T }).map((c) => c.paid), [2610.3]);
  // the Chase Visa and +$150 VISA DIRECT VENMO CASHOUT: wallet words, and "Visa" is the network, not the card's own name
  const s = cardGapPlan(T); s.accounts.push(acct("a-venmo", "Venmo", "checking", "Venmo"));
  s.transactions.push(tx("vd1", "2026-10-18", 150, "VISA DIRECT VENMO CASHOUT", "a-chk", "transfer"));
  assert.deepEqual(cardPayments(s, "2026-10", { today: T }).map((f) => f.t.id), [s.transactions.find((t) => t.date === "2026-10-14" && /CRD AUTOPAY/.test(t.rawPayee)).id]);
  assert.deepEqual(missingCardFiles(s, "2026-10", { today: T }).map((c) => c.paid), [2610.3]);
  // money in names the card's own words or last four, or it is no refund of it
  const w = cardGapPlan(T); w.accounts.find((y) => y.id === "a-visa").name = "Freedom card";
  w.transactions.push(tx("rf1", "2026-10-20", 200, "CHASE FREEDOM REFUND", "a-chk", "transfer"), tx("rf2", "2026-10-21", 75, "ZELLE FROM FREEDOM", "a-chk", "transfer"));
  assert.deepEqual(missingCardFiles(w, "2026-10", { today: T }).map((c) => c.paid), [2610.3 - 200 - 75]);
});
test("money 5 and 6 (re-check 4): a bank's name matches whole words only; last four at the end of a word after letters", async () => {
  const { anAccount: acct, bankLine: tx } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02";
  // a Cash Rewards card (Bank of America) and an Amex (American Express), no files: "america" is not "american"
  const p = cardGapPlan(T); p.accounts = p.accounts.filter((a) => a.id !== "a-visa"); p.debts = p.debts.filter((d) => d.accountId !== "a-visa");
  p.transactions = p.transactions.filter((t) => !/CRD AUTOPAY|CARD AUTOPAY/i.test(t.rawPayee));
  p.accounts.push(acct("a-boa", "Cash Rewards card", "credit", "Bank of America"), acct("a-amex", "Amex", "credit", "American Express"));
  p.transactions.push(tx("b1", "2026-10-14", -900, "BANK OF AMERICA CREDIT CARD BILL PAYMENT", "a-chk", "transfer"), tx("b2", "2026-10-22", -300, "AMERICAN EXPRESS ACH PMT", "a-chk", "transfer"));
  assert.deepEqual(cardPayments(p, "2026-10", { today: T }).map((f) => [f.t.amount, f.cardId]), [[-900, "a-boa"], [-300, "a-amex"]]);
  // "Card 4321" at US Bank, paid with US BANK PMT XXXX4321 (also *4321, x4321); an ACH id ending in 4321 is no card's last four
  for (const raw of ["US BANK PMT XXXX4321", "US BANK PMT *4321", "US BANK PMT x4321"]) {
    const q = cardGapPlan(T); const v = q.accounts.find((a) => a.id === "a-visa"); v.name = "Card 4321"; v.institution = "US Bank";
    for (const t of q.transactions) if (/CRD AUTOPAY|CARD AUTOPAY/i.test(t.rawPayee)) { t.rawPayee = raw; t.payee = "US Bank"; }
    assert.deepEqual(missingCardFiles(q, "2026-10", { today: T }).map((c) => [c.accountId, c.paid]), [["a-visa", 2610.3]], raw);
  }
  const z = cardGapPlan(T); const v = z.accounts.find((a) => a.id === "a-visa"); v.name = "Card 9224"; v.institution = "US Bank";
  for (const t of z.transactions) if (/CRD AUTOPAY|CARD AUTOPAY/i.test(t.rawPayee)) { t.rawPayee = "US BANK PMT PPD ID: 889224"; t.payee = "US Bank"; }
  assert.deepEqual(missingCardFiles(z, "2026-10", { today: T }), []);
});
test("pages 3 (re-check 4): on plan3 the Ledger, the Income statement and the Annual review give the same money in, out and kept", async () => {
  const { compute: incomeStatement } = await import("../../cashflow/income-statement/compute.js");
  const { compute: annual } = await import("../../reports/annual-review/compute.js");
  const T = "2026-11-02";
  const p = cardGapPlan(T);
  const l = compute(p, { today: T }), s = incomeStatement(p, { today: T }), a = annual(p, { today: T, year: 2026 });
  // 17,450.25 from the bank lines and 8,681.29 that went to the Visa (its file isn't in): 26,131.54 out; 44,234 in; 18,102.46 kept
  near(l.out, 26131.54); near(l.cardsOut, 8681.29); assert.deepEqual(l.cardsOutNames, ["Visa card"]); near(l.in, 44234); near(l.net, 18102.46);
  near(s.totals.out, l.out); near(a.money.out, l.out); near(s.totals.in, l.in); near(a.money.in, l.in); near(s.totals.net, l.net);
  // a month, and one account: October's 7,453.62; the Visa alone is its stand-ins; a category filter has none
  near(compute(p, { today: T, month: "2026-10" }).out, 7453.62); near(compute(p, { today: T, accountId: "a-visa" }).out, 8681.29);
  near(compute(p, { today: T, month: "2026-10", category: "groceries" }).cardsOut, 0);
  // a refund filed under groceries takes money out down, as on the Income statement
  p.transactions.push({ id: "rf", date: "2026-10-20", amount: 20, payee: "Kroger refund", rawPayee: "KROGER REFUND", accountId: "a-chk", category: "groceries", tags: [], note: "" });
  near(compute(p, { today: T, month: "2026-10" }).out, 7433.62); near(incomeStatement(p, { today: T }).rows.find((r) => r.ym === "2026-10").out, 7433.62);
});
test("pages 4 (re-check 4): a payment before the card's first line says 'before its file starts' in any month before it", async () => {
  const { withVisaFile } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02";
  const p = withVisaFile(cardGapPlan(T), "2026-08-01", "2026-10-31");
  const jul = missingCardFiles(p, "2026-07", { today: T });
  assert.deepEqual(jul.map((c) => [c.paid, c.first, c.before]), [[640.22, "2026-08-01", true]]);
  assert.deepEqual(unimportedCardLines(p, "2026-07", { today: T }).map((t) => [t.payee, t.before]), [["Visa card, before its file starts on 8/1", true]]);
  assert.equal(beforeLabel("Visa card", "2026-08-01"), "Visa card, before its file starts on 8/1");
  assert.equal(cardWords(p, jul[0], "2026-07"), "Visa card: $640 went to it from checking in July, before its file starts on 8/1, so what you bought on it then is missing. Bring in the Visa file for July.");
});

// --- re-check 5 (2026-11-05): "transfer to ... card" is a card's payment again; own-account mates from transfer lines only,
// card-worded lines yield; a refund of a credit balance counts; a wallet account named in the line is that account ---
const AUTOPAY = /CRE?D(IT)? (CRD|CARD) AUTOPAY/i;
const reword = (p, raw, name, institution) => {
  const v = p.accounts.find((a) => a.id === "a-visa"); v.name = name; v.institution = institution;
  for (const t of p.transactions) if (AUTOPAY.test(t.rawPayee)) { t.rawPayee = raw; t.payee = raw; }
  return p;
};
test("re-check 5, defect 1: four ways banks word paying their own card ('transfer to ... card') count as the card's payment", () => {
  const T = "2026-11-02";
  // plan3's October by hand: 4,843.32 from checking's own spending lines + 2,610.30 to the Visa (its file isn't in) = 7,453.62
  for (const [raw, name, bank] of [
    ["TRANSFER TO CREDIT CARD", "Visa card", "Navy Federal"],
    ["ONLINE TRANSFER REF #IBE7Q2 TO WELLS FARGO VISA CARD XXXXXXXXXXXX1234 ON 10/14/26", "Visa card", "Wells Fargo"],
    ["ONLINE TRANSFER TO CITI CARD", "Citi card", "Citi"],
    ["Online Banking transfer to CRD 1234 Confirmation# AB12CD", "Visa card", "Bank of America"],
    ["ONLINE TRANSFER REF #IBE7Q2 TO WELLS FARGO VISA CARD XXXXXXXXXXXX1234 ON 10/14/26", "Visa 1234", "Wells Fargo"],
  ]) {
    const p = reword(cardGapPlan(T), raw, name, bank);
    assert.deepEqual(missingCardFiles(p, "2026-10", { today: T }).map((c) => [c.accountId, c.paid]), [["a-visa", 2610.3]], `${raw} (${name}, ${bank})`);
    near(compute(p, { today: T, month: "2026-10" }).out, 7453.62);
  }
  // "transfer to" with no card word is still money to another account, never a card's ("ONLINE TRANSFER TO DISCOVER")
  const q = reword(cardGapPlan(T), "DISCOVER E-PAYMENT 1234", "Discover it card", "Discover");
  q.transactions.push({ id: "td", date: "2026-10-20", amount: -300, payee: "ONLINE TRANSFER TO DISCOVER", rawPayee: "ONLINE TRANSFER TO DISCOVER", accountId: "a-chk", category: "transfer", tags: [], note: "" });
  assert.deepEqual(missingCardFiles(q, "2026-10", { today: T }).map((c) => c.paid), [2610.3]);
});
test("re-check 5, defect 2: the other side on your own account comes from transfer lines only, and a card-worded line yields", async () => {
  const { anAccount: acct, bankLine: tx } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02";
  // H2: a $3,000 paycheck on a second checking account the day after a $3,000 card payment: a paycheck is never the other side
  const p = cardGapPlan(T); p.accounts.push(acct("a-chk2", "Joint checking", "checking", "Ally"));
  for (const t of p.transactions) if (AUTOPAY.test(t.rawPayee) && t.date.startsWith("2026-10")) t.amount = -3000;
  p.transactions.push(tx("pay2", "2026-10-15", 3000, "ACME PAYROLL", "a-chk2", "income-salary"));
  assert.deepEqual(missingCardFiles(p, "2026-10", { today: T }).map((c) => c.paid), [3000]);
  // H3: $500 to savings and $500 to the card on the same day, savings' file showing one +$500: the savings line takes it, in
  // either order of their ids (a real import's ids are random)
  for (const id of ["s1", "zz-s1"]) {
    const q = cardGapPlan(T); q.accounts.push(acct("a-sav2", "Emergency savings", "savings", "Chase"));
    for (const t of q.transactions) if (AUTOPAY.test(t.rawPayee) && t.date.startsWith("2026-10")) t.amount = -500;
    q.transactions.push(tx(id, "2026-10-14", -500, "ONLINE TRANSFER TO SAV 5678", "a-chk", "transfer"), tx("s1b", "2026-10-14", 500, "ONLINE TRANSFER FROM CHK 1111", "a-sav2", "transfer"));
    assert.deepEqual(cardPayments(q, "2026-10", { today: T }).map((f) => [/^CHASE CREDIT CRD AUTOPAY/.test(f.t.rawPayee), f.t.amount, f.cardId]), [[true, -500, "a-visa"]], id);
    near(compute(q, { today: T, month: "2026-10" }).out, 5343.32);
  }
  // a card-worded line still takes its other side when nothing else could: a card kept as an "other debt" with no card word
  // in its name is one of your own accounts, not a card (the app does not know it as one)
  const r = cardGapPlan(T); r.accounts.push(acct("a-store", "Store account", "other_liability", "Synchrony"));
  r.transactions.push(tx("st1", "2026-10-20", -120, "SYNCHRONY STORE CARD PMT", "a-chk", "transfer"), tx("st2", "2026-10-21", 120, "PAYMENT THANK YOU", "a-store", "transfer"));
  assert.deepEqual(missingCardFiles(r, "2026-10", { today: T }).map((c) => c.paid), [2610.3]);
});
test("re-check 5, defect 3: a refund of a credit balance from the card counts again (card word, money in)", async () => {
  const { bankLine: tx } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02";
  // October: 2,610.30 paid, 200 back: 2,410.30 stands in; 4,843.32 + 2,410.30 = 7,253.62
  const p = cardGapPlan(T); p.transactions.push(tx("r1", "2026-10-20", 200, "CHASE CREDIT CRD REFUND", "a-chk", "transfer"));
  assert.deepEqual(missingCardFiles(p, "2026-10", { today: T }).map((c) => c.paid), [2410.3]);
  near(compute(p, { today: T, month: "2026-10" }).out, 7253.62);
  // September: 2,980.55 paid, 300 back: 8,727.03 - 300 = 8,427.03
  const q = cardGapPlan(T); q.transactions.push(tx("r2", "2026-09-22", 300, "CHASE CREDIT CRD REFUND", "a-chk", "transfer"));
  near(compute(q, { today: T, month: "2026-09" }).out, 8427.03);
  // money in with no card word still needs the card's own name ("ZELLE FROM ANA" is no refund)
  q.transactions.push(tx("r3", "2026-09-23", 80, "ZELLE FROM ANA", "a-chk", "transfer"));
  near(compute(q, { today: T, month: "2026-09" }).out, 8427.03);
});
test("re-check 5, residual: a wallet account named in a transfer line is that account, even with no file of its own", async () => {
  const { anAccount: acct, bankLine: tx } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02";
  // Apple Card and an Apple Cash account (no Apple Cash file): +$100 APPLE CASH TRANSFER is from Apple Cash, no refund
  const p = reword(cardGapPlan(T), "APPLECARD GSBANK PAYMENT", "Apple Card", "Goldman Sachs");
  p.accounts.push(acct("a-ac", "Apple Cash", "checking", "Green Dot"));
  p.transactions.push(tx("ac1", "2026-10-09", 100, "APPLE CASH TRANSFER", "a-chk", "transfer"));
  assert.deepEqual(missingCardFiles(p, "2026-10", { today: T }).map((c) => c.paid), [2610.3]);
  near(compute(p, { today: T, month: "2026-10" }).out, 7453.62);
  // PayPal Mastercard and a PayPal account (no PayPal file): -$200 PAYPAL TRANSFER is to PayPal; "PAYPAL CREDIT PAYMENT" (no
  // transfer word) is still the card's
  const q = cardGapPlan(T); q.accounts.find((a) => a.id === "a-visa").name = "PayPal Mastercard"; q.accounts.find((a) => a.id === "a-visa").institution = "Synchrony";
  q.accounts.push(acct("a-pp", "PayPal", "checking", "PayPal"));
  q.transactions.push(tx("pp1", "2026-10-08", -200, "PAYPAL TRANSFER", "a-chk", "transfer"));
  assert.deepEqual(missingCardFiles(q, "2026-10", { today: T }).map((c) => c.paid), [2610.3]);
  q.transactions.push(tx("pp2", "2026-10-25", -150, "PAYPAL CREDIT PAYMENT", "a-chk", "transfer"));
  assert.deepEqual(missingCardFiles(q, "2026-10", { today: T }).map((c) => c.paid), [2760.3]);
});
// --- verification of re-check 5 (2026-11-05): money from the card into checking is a cash advance unless it says refund; a
// "transfer to" line naming the card by its Visa or Mastercard network is the card's payment; the pairing stays fast ---
test("verify 5, A: money in from a card with no refund word (a cash advance) takes nothing off what the card's payments stand in for", async () => {
  const { bankLine: tx } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02";
  // plan3's October by hand: 4,843.32 + 2,610.30 to the Visa = 7,453.62; a $1,000 cash advance into checking is borrowing, not a refund
  for (const raw of ["TRANSFER FROM CREDIT CARD", "Online Banking transfer from CRD 1234 Confirmation# AB12CD", "CHASE CREDIT CRD CASH ADVANCE"]) {
    const p = cardGapPlan(T); p.transactions.push(tx("adv", "2026-10-20", 1000, raw, "a-chk", "transfer"));
    assert.deepEqual(missingCardFiles(p, "2026-10", { today: T }).map((c) => c.paid), [2610.3], raw);
    near(compute(p, { today: T, month: "2026-10" }).out, 7453.62);
  }
  // a refund of a credit balance still counts: 2,610.30 - 200 = 2,410.30 stands in
  const q = cardGapPlan(T); q.transactions.push(tx("r1", "2026-10-20", 200, "CHASE CREDIT CRD REFUND", "a-chk", "transfer"));
  assert.deepEqual(missingCardFiles(q, "2026-10", { today: T }).map((c) => c.paid), [2410.3]);
});
test("verify 5, B: 'transfer to' naming the card by its Visa or Mastercard network (no card word) is the card's payment; Amex and Discover need more", () => {
  const T = "2026-11-02";
  for (const [raw, name, bank] of [["TRANSFER TO VISA 1234", "Visa card", "Navy Federal"], ["ONLINE XFER TO VISA", "Visa card", "Alliant"], ["ONLINE TRANSFER TO VISA SIGNATURE X1234", "Visa", "PenFed"]]) {
    const p = reword(cardGapPlan(T), raw, name, bank);
    assert.deepEqual(missingCardFiles(p, "2026-10", { today: T }).map((c) => c.paid), [2610.3], raw);
    near(compute(p, { today: T, month: "2026-10" }).out, 7453.62);
  }
  // Amex and Discover are banks with savings accounts too: "ONLINE TRANSFER TO DISCOVER" is still no payment
  const d = reword(cardGapPlan(T), "ONLINE TRANSFER TO DISCOVER", "Discover it", "Discover");
  assert.deepEqual(missingCardFiles(d, "2026-10", { today: T }), []);
});
test("verify 5, C: three years of daily lines: what one Income statement render asks of every month takes well under 1.5 s", async () => {
  const { bankLine: tx, anAccount: acct } = await import("../../../qa/fixtures/card-gap-plan.mjs");
  const T = "2026-11-02", p = cardGapPlan(T);
  p.accounts.push(acct("a-amex", "Gold", "credit", "American Express"));
  for (let d = Date.UTC(2023, 10, 1), n = 0; d <= Date.UTC(2026, 6, 31); d += 864e5) {
    const iso = new Date(d).toISOString().slice(0, 10);
    for (let k = 0; k < 3; k++) p.transactions.push(tx(`x${n++}`, iso, -12.5, "KROGER", "a-chk", "groceries"));
    for (let k = 0; k < 2; k++) p.transactions.push(tx(`x${n++}`, iso, -9.5, "TARGET", "a-amex", "shopping"));
    if (iso.endsWith("-14")) p.transactions.push(tx(`x${n++}`, iso, -900, "CHASE CREDIT CRD AUTOPAY", "a-chk", "transfer"));
  }
  const covBy = coverageByAccount(p), yms = [...new Set(p.transactions.map((t) => t.date.slice(0, 7)))];
  const { cpuMs } = await import("../../../qa/fixtures/cpu-ms.mjs");   // processor time: a busy machine does not fail the speed check
  const t0 = cpuMs();
  for (const ym of yms) { monthGaps(p, ym, T, covBy); monthGaps(p, ym, T, covBy); unimportedCardLines(p, ym, { today: T, covBy }); }
  const ms = cpuMs() - t0;
  assert.ok(ms < 1500, `${yms.length} months took ${Math.round(ms)} ms`);
});

test("filter by direction: a spending page's count (money out) matches the Ledger it opens (review N3)", () => {
  const p = samplePlan();
  const both = compute(p, { month: "2026-08" });
  const out = compute(p, { month: "2026-08", dir: "out" }), inn = compute(p, { month: "2026-08", dir: "in" });
  assert.equal(out.matched + inn.matched, both.matched);
  assert.equal(both.matchedIn, inn.matched);
  assert.ok(out.rows.every((t) => t.amount < 0)); assert.ok(inn.rows.every((t) => t.amount > 0));
  assert.equal(out.matchedIn, 0);
  assert.equal(out.matchedOut, out.matched);
  assert.equal(both.matchedIn + both.matchedOut + both.rows.filter((t) => Number(t.amount) === 0).length, both.matched);
});

// ---------------------------------------------------------------- gap #24 (2026-11-14): a purchase split across categories; tags
const G24 = await import("./compute.js");
const splitPlan = () => {
  const p = samplePlan();
  // $300.00 at one shop: $100.00 of it household things (shopping), the rest groceries
  p.transactions.push({ id: "s1", date: "2026-09-12", amount: -300, payee: "Big Box Store", rawPayee: "BIG BOX STORE 114", accountId: "chk", category: "groceries", tags: ["trip"], note: "",
    splits: [{ category: "shopping", amount: -100 }, { category: "groceries", amount: -200 }] });
  return p;
};

test("gap #24 formula: linesOf gives one line per part, the parts add up to the purchase; anything that does not add up counts whole", () => {
  const t = { id: "a", amount: -300, category: "groceries", payee: "X", splits: [{ category: "shopping", amount: -100 }, { category: "groceries", amount: -200 }] };
  const lines = G24.linesOf(t);
  assert.deepEqual(lines.map((l) => [l.category, l.amount, l.splitOf, l.splitIndex]), [["shopping", -100, "a", 0], ["groceries", -200, "a", 1]]);
  assert.equal(lines.reduce((s, l) => s + l.amount, 0), t.amount);
  assert.ok(lines.every((l) => l.splits === undefined && l.payee === "X"), "a line never splits again");
  assert.equal(G24.wholeCount(lines), 1);
  const plain = { id: "b", amount: -20, category: "dining" };
  assert.deepEqual(G24.linesOf(plain), [plain]); assert.equal(G24.linesOf(plain)[0], plain);
  // counted whole: parts that do not add up, one part, a part the other way, a part of $0, a transfer, a $0 line
  for (const bad of [
    { ...t, splits: [{ category: "shopping", amount: -100 }, { category: "groceries", amount: -150 }] },
    { ...t, splits: [{ category: "shopping", amount: -300 }] },
    { ...t, splits: [{ category: "shopping", amount: 100 }, { category: "groceries", amount: -400 }] },
    { ...t, splits: [{ category: "shopping", amount: 0 }, { category: "groceries", amount: -300 }] },
    { ...t, transferId: "x" }, { ...t, category: "transfer" }, { ...t, amount: 0 }, { ...t, splits: "no" },
  ]) { assert.equal(G24.splitsOf(bad), null); assert.deepEqual(G24.linesOf(bad), [bad]); }
  // cents: three parts of $33.33, $33.33 and $33.34 are $100.00
  assert.equal(G24.linesOf({ id: "c", amount: -100, splits: [{ category: "a", amount: -33.33 }, { category: "b", amount: -33.33 }, { category: "c", amount: -33.34 }] }).length, 3);
  assert.equal(G24.mainCategory(t.splits), "groceries");
  assert.equal(G24.mainCategory([{ category: "a", amount: -5 }, { category: "b", amount: -5 }]), "b", "of equals, the one that took the rest");
});

test("gap #24: allLines is plan.transactions itself with no split; a line in a transfer category of the plan's own stays whole", () => {
  const p = samplePlan();
  assert.equal(G24.allLines(p), p.transactions);
  const s = splitPlan();
  const lines = G24.allLines(s);
  assert.equal(lines.length, s.transactions.length + 1);
  near(lines.reduce((x, l) => x + l.amount, 0), s.transactions.reduce((x, t) => x + t.amount, 0));
  s.categories = [{ id: "moving-money", label: "Moving money", icon: "🔁", kind: "transfer" }];
  s.transactions.find((t) => t.id === "s1").category = "moving-money";
  assert.equal(G24.allLines(s).length, s.transactions.length, "never split");
});

test("gap #24 test 1: the parts typed come off the amount and the Category box keeps the rest; each refusal is said in words", () => {
  const label = (id) => ({ groceries: "Groceries", shopping: "Shopping and clothes", gifts: "Gifts and giving" })[id] ?? id;
  const mk = (o) => G24.makeSplit({ amount: -300, category: "groceries", ...o }, { label });
  // rest = 300.00 - 100.00 = 200.00; the parts first, the rest last
  assert.deepEqual(mk({ parts: [{ category: "shopping", amount: 100 }] }), { ok: true, splits: [{ category: "shopping", amount: -100 }, { category: "groceries", amount: -200 }], category: "groceries", empty: 0 });
  // the bigger part names the purchase for a page that reads whole transactions
  assert.equal(mk({ parts: [{ category: "shopping", amount: 250 }] }).category, "shopping");
  // two parts in one category are added; a part in the Category box's own category goes back to the rest
  assert.deepEqual(mk({ parts: [{ category: "shopping", amount: 40.1 }, { category: "shopping", amount: 5 }, { category: "groceries", amount: 20 }] }).splits, [{ category: "shopping", amount: -45.1 }, { category: "groceries", amount: -254.9 }]);
  assert.deepEqual(mk({ parts: [{ category: "groceries", amount: 20 }] }), { ok: true, splits: null, category: "groceries", empty: 0 });
  // money in keeps its sign
  assert.deepEqual(G24.makeSplit({ amount: 50, category: "groceries", parts: [{ category: "shopping", amount: 20 }] }).splits, [{ category: "shopping", amount: 20 }, { category: "groceries", amount: 30 }]);
  // nothing typed, or an empty row: one category, no split
  assert.deepEqual(mk({ parts: [] }), { ok: true, splits: null, category: "groceries", empty: 0 });
  // (`empty` counts the rows left out, so the green line can say so)
  assert.deepEqual(mk({ parts: [{ category: "", amount: null }] }), { ok: true, splits: null, category: "groceries", empty: 1 });
  assert.equal(mk({ parts: [{ category: "shopping", amount: 100 }, { category: "", amount: "" }, { category: "", amount: null }] }).empty, 2);
  // every refusal, in its own words, at its own box
  const no = (o, error, at, on) => assert.deepEqual(mk(o), { ok: false, at, on, error });
  no({ parts: [{ category: "shopping", amount: 320 }] }, "The parts add up to $320.00, more than the $300.00 paid. Lower one of them.", 0, "amount");
  no({ parts: [{ category: "shopping", amount: 100 }, { category: "gifts", amount: 200 }] }, "The parts take the whole $300.00, so nothing is left for Groceries. Lower one of them, or remove one.", 1, "amount");
  no({ parts: [{ category: "shopping", amount: null }] }, "Type how much of it was Shopping and clothes, or remove that part.", 0, "amount");
  no({ parts: [{ category: "shopping", amount: 10 }, { category: "", amount: 0 }] }, "Type how much the other part was, or remove it.", 1, "amount");
  no({ parts: [{ category: "", amount: 30 }] }, "Pick a category for the $30.00 part.", 0, "category");
  no({ category: "", parts: [{ category: "shopping", amount: 30 }] }, "Pick a category above for the rest ($270.00).", -1, "category");
  no({ amount: 0, parts: [{ category: "shopping", amount: 30 }] }, "Type the amount first, then split it.", -1, "category");
  no({ transfer: true, parts: [{ category: "shopping", amount: 30 }] }, "Money moved between your own accounts is not spending, so it cannot be split. Remove the parts, or pick another category.", -1, "category");
  // whatever is typed, a split that is accepted adds up to the amount, to the cent
  for (const [amount, a, b] of [[-0.03, 0.01, 0.01], [-1234.56, 0.01, 1234.54], [-99.99, 33.33, 33.33], [-10, 3.335, 3.335]]) {
    const r = G24.makeSplit({ amount, category: "groceries", parts: [{ category: "shopping", amount: a }, { category: "gifts", amount: b }] });
    assert.ok(r.ok); assert.ok(G24.splitsOf({ amount, splits: r.splits }), `${amount}`);
    assert.equal(r.splits.reduce((s, x) => s + Math.round(x.amount * 100), 0), Math.round(amount * 100));
  }
});

test("gap #24 test 6: the form reads a saved split back, and with its parts removed the purchase is one category again", () => {
  const t = splitPlan().transactions.find((x) => x.id === "s1");
  const f = G24.splitForm(t);
  assert.deepEqual(f, { category: "groceries", parts: [{ category: "shopping", amount: 100 }] });
  // saved again as read: the same split
  assert.deepEqual(G24.makeSplit({ amount: t.amount, category: f.category, parts: f.parts }).splits, t.splits);
  // every part removed: no split, the Category box's category
  assert.deepEqual(G24.makeSplit({ amount: t.amount, category: f.category, parts: [] }), { ok: true, splits: null, category: "groceries", empty: 0 });
  assert.deepEqual(G24.splitForm({ id: "x", amount: -5, category: "dining" }), { category: "dining", parts: [] });
  assert.equal(G24.splitWords(t, { label: (id) => id.toUpperCase() }), "SHOPPING $100.00, GROCERIES $200.00");
  assert.equal(G24.splitWords({ amount: -5, category: "dining" }), "");
});

test("gap #24 test 2: a split purchase is one row; in a category it counts for that part only; with no category it counts once", () => {
  const p = splitPlan(), base = samplePlan();
  const all = compute(p, {}), before = compute(base, {});
  near(all.out, before.out + 300); near(all.in, before.in); assert.equal(all.total, before.total + 1); assert.equal(all.matched, before.matched + 1);
  const row = all.rows.find((r) => r.id === "s1");
  assert.equal(row.splitLabel, "Shopping and clothes + Groceries"); assert.equal(row.amount, -300);
  assert.ok(all.rows.every((r) => r.id === "s1" || r.splitLabel === undefined));
  const g = compute(p, { category: "groceries" }), g0 = compute(base, { category: "groceries" });
  near(g.out, g0.out + 200); assert.equal(g.matched, g0.matched + 1);
  const s = compute(p, { category: "shopping" }), s0 = compute(base, { category: "shopping" });
  near(s.out, s0.out + 100); assert.equal(s.matched, s0.matched + 1);
  assert.equal(compute(p, { category: "dining" }).rows.some((r) => r.id === "s1"), false);
  assert.equal(compute(p, { category: "none" }).rows.some((r) => r.id === "s1"), false, "a split purchase is filed");
  assert.equal(all.uncategorisedAll, before.uncategorisedAll);
  // the categories partition the total: nothing counted twice, nothing left out
  const cats = [...new Set(G24.allLines(p).map((l) => l.category || "none"))];
  near(cats.reduce((x, c) => x + compute(p, { category: c }).out, 0), all.out - all.cardsOut);
  near(cats.reduce((x, c) => x + compute(p, { category: c }).in, 0), all.in);
  // three parts: the first and how many more
  p.transactions.find((t) => t.id === "s1").splits = [{ category: "shopping", amount: -100 }, { category: "gifts", amount: -50 }, { category: "groceries", amount: -150 }];
  assert.equal(compute(p, {}).rows.find((r) => r.id === "s1").splitLabel, "Shopping and clothes + 2 more");
});

test("gap #24 test 4: tags are kept lower case without '#'; search finds a tag by '#trip' or by its word", () => {
  assert.deepEqual(G24.cleanTags("#Trip #kids"), ["trip", "kids"]);
  assert.deepEqual(G24.cleanTags("Summer Trip, kids,, #KIDS ,"), ["summer trip", "kids"]);
  assert.deepEqual(G24.cleanTags(""), []); assert.deepEqual(G24.cleanTags(null), []);
  assert.deepEqual(G24.tagsOf({ tags: ["Vacation", " #kids "] }), ["vacation", "kids"]);
  assert.deepEqual(G24.tagsOf({}), []);
  const p = splitPlan();
  p.transactions.find((t) => t.id === "t4").tags = ["Trip", "kids"];
  const ids = (q) => compute(p, { q }).rows.map((r) => r.id).sort();
  assert.deepEqual(ids("#trip"), ["s1", "t4"]);
  assert.deepEqual(ids("#tr"), ["s1", "t4"], "as it is typed");
  assert.deepEqual(ids("#kids"), ["t4"]);
  assert.deepEqual(ids("kid"), ["t4"]);
  assert.deepEqual(ids("#nothing"), []);
  assert.deepEqual(ids("#"), []);
  near(compute(p, { q: "#trip" }).out, 300 + 86.4);
  // a search that found lines before still finds them: payee, the bank's text, the note
  assert.deepEqual(compute(samplePlan(), { q: "kroger" }).rows.map((r) => r.id), compute(p, { q: "kroger" }).rows.map((r) => r.id));
});

test("gap #24: a category removed takes the split off, whole: the purchase waits for a category again", () => {
  const t = splitPlan().transactions.find((x) => x.id === "s1");
  G24.dropCategory(t, "dining"); assert.equal(t.category, "groceries"); assert.equal(t.splits.length, 2);
  G24.dropCategory(t, "shopping"); assert.equal(t.category, ""); assert.equal(t.splits, undefined);
  const plain = { category: "dining" }; G24.dropCategory(plain, "dining"); assert.equal(plain.category, "");
});

// ---- fixes after the critics' review (2026-11-14)
test("gap #24 fix F1: a purchase counts once whichever of its parts a page keeps, also when the first part is the one left out", () => {
  const t = { id: "a", date: "2026-10-06", amount: -100, payee: "Shop", accountId: "chk", category: "groceries", splits: [{ category: "income-bonus", amount: -40 }, { category: "groceries", amount: -60 }] };
  const lines = G24.linesOf(t), plain = { id: "b", amount: -5 };
  assert.equal(G24.wholeCount(lines), 1);
  assert.equal(G24.wholeCount(lines.slice(1)), 1, "the first part filtered out: still one purchase");
  assert.equal(G24.wholeCount([lines[1], plain, lines[0], plain]), 3);
  // two split purchases stay two; a purchase without an id still counts once
  const u = { ...t, id: "c" };
  assert.equal(G24.wholeCount([...G24.linesOf(t).slice(1), ...G24.linesOf(u)]), 2);
  const { id, ...noId } = t;
  assert.equal(G24.wholeCount(G24.linesOf(noId).slice(1)), 1);
  const one = G24.countOnce();
  assert.deepEqual([lines[1], lines[0], plain, plain].map(one), [1, 0, 1, 1]);
});
test("gap #24 fix P1: the line under the parts says before Save what Save would refuse", () => {
  const label = (id) => ({ groceries: "Groceries" })[id] ?? id;
  // 86.38 paid, 30.00 taken out: 56.38 left
  assert.equal(G24.restWords({ total: 86.38, taken: 30, main: "groceries" }, { label }), "Groceries keeps the rest: $56.38.");
  assert.equal(G24.restWords({ total: 86.38, taken: 30, main: "" }, { label }), "Pick a category above: it keeps the rest ($56.38).");
  assert.equal(G24.restWords({ total: 0, taken: 30, main: "groceries" }, { label }), "Type the amount above first.");
  assert.equal(G24.restWords({ total: 86.38, taken: 86.38, main: "groceries" }, { label }), "Nothing is left for the rest: the parts add up to $86.38 of $86.38.");
  assert.equal(G24.restWords({ total: 0.3, taken: 0.1 + 0.1, main: "groceries" }, { label }), "Groceries keeps the rest: $0.10.", "in cents");
  // and Save agrees: the same case is refused at the Category box
  assert.equal(G24.makeSplit({ amount: -86.38, category: "", parts: [{ category: "shopping", amount: 30 }] }).error, "Pick a category above for the rest ($56.38).");
});
test("gap #24 fix F4: removing a category or linking a transfer says what happens to a split purchase", () => {
  const p = splitPlan();
  assert.equal(G24.splitsUsing(p, "shopping"), 1); assert.equal(G24.splitsUsing(p, "groceries"), 1); assert.equal(G24.splitsUsing(p, "dining"), 0);
  assert.equal(G24.splitsUsing(samplePlan(), "groceries"), 0); assert.equal(G24.splitsUsing({}, "x"), 0);
  assert.equal(G24.splitLossWords(0), ""); assert.equal(G24.splitBackWords(0), ""); assert.equal(G24.unsplitWords(0), "");
  assert.equal(G24.splitLossWords(1), " One of them is a purchase split across categories: it will stop being split and wait for a category again, whole.");
  assert.equal(G24.splitLossWords(3), " 3 of them are purchases split across categories: they will stop being split and wait for a category again, whole.");
  assert.equal(G24.splitBackWords(1), " One split purchase is whole again and waiting for a category.");
  assert.equal(G24.splitBackWords(2), " 2 split purchases are whole again and waiting for a category.");
  assert.equal(G24.unsplitWords(1), " One of them was split across categories; it is whole again, since a transfer is not spending.");
  assert.equal(G24.unsplitWords(2), " 2 of them were split across categories; they are whole again, since a transfer is not spending.");
});
test("gap #24 fix F5: a list of tags is read entry by entry, so commas kept inside one entry still separate", () => {
  assert.deepEqual(G24.cleanTags(["x,y #z"]), ["x", "y", "z"]);
  assert.deepEqual(G24.cleanTags(["Summer Trip", "kids"]), ["summer trip", "kids"]);
  assert.deepEqual(G24.cleanTags([null, 5, " "]), ["5"]);
});

// ---- on the page
const ledgerPage = async (plan, opts) => { const { renderPage } = await import("../../../qa/fixtures/fake-dom.mjs"); return renderPage(new URL("./view.js", import.meta.url).href, plan, "2026-11-13", opts); };
const { textOf: textIn } = await import("../../../qa/fixtures/fake-dom.mjs");
const rowsOf = (root) => root.querySelectorAll("li").filter((l) => l.getAttribute("role") === "button");
const openRow = (r, payee, also = "") => { rowsOf(r.root).find((l) => textIn(l).includes(payee) && textIn(l).includes(also)).click(); return r.root.querySelector("form"); };
const named = (f, name) => f.querySelector(`[name="${name}"]`);

test("gap #24 on the page: Note and Tags wait under More details (optional), shut; a saved tag or split opens it; the first boxes are as they were", async () => {
  const r = await ledgerPage(samplePlan());
  const f = openRow(r, "Kroger");
  const more = f.querySelector(".form-more");
  assert.ok(more && !more.hasAttribute("open"), "shut by default");
  // uz-z13: a saved line opens short, Category and Who or what; Date, Which way, Amount and Account wait in the fold
  assert.match(textIn(more.querySelector("summary")), /Date, amount, account and more/);
  const boxesIn = (el) => [...el.querySelectorAll("input"), ...el.querySelectorAll("select")];
  const inMore = (name) => boxesIn(more).some((c) => c.getAttribute("name") === name);
  for (const name of ["payee", "category"]) { assert.ok(named(f, name), name); assert.equal(inMore(name), false, `${name} is not folded`); }
  for (const name of ["date", "dir", "amount", "accountId", "note", "tagsText"]) assert.equal(inMore(name), true, `${name} is one tap away`);
  assert.ok(more.querySelectorAll("button").some((b) => textIn(b) === "Split this across categories"));
  // Note, Tags, then (gap #32) "How this counts" and "Flag to look at later": no split box until it is asked for
  assert.deepEqual(boxesIn(more).map((c) => c.getAttribute("name")).sort(), ["accountId", "amount", "date", "dir", "flag", "markKind", "note", "tagsText"]);
  // one filled button: Save changes; the split's own buttons are outlined
  assert.ok(more.querySelectorAll("button").every((b) => /secondary/.test(b.getAttribute("class") ?? "")));
  // a purchase that is split opens with its parts on show, the Category box on the part that kept the rest
  const r2 = await ledgerPage(splitPlan());
  const f2 = openRow(r2, "Big Box Store");
  assert.ok(f2.querySelector(".form-more").hasAttribute("open"));
  assert.equal(named(f2, "category").value, "groceries"); assert.equal(named(f2, "splitCategory1").value, "shopping"); assert.equal(named(f2, "splitAmount1").value, "100");
  assert.match(textIn(f2.querySelector(".lg-split")), /Groceries keeps the rest: \$200\.00\./);
  // plain words on a part (fix P3), with one line saying what a part is
  assert.match(textIn(f2.querySelector(".lg-split")), /Take part of this out into another category\./);
  assert.match(textIn(f2.querySelector(".lg-part")), /This part is for/); assert.match(textIn(f2.querySelector(".lg-part")), /Its amount/);
  assert.equal(named(f2, "tagsText").value, "trip");
  // a linked transfer is never offered a split
  const f3 = openRow(await ledgerPage(samplePlan()), "Transfer");
  assert.equal(f3.querySelector(".form-more").querySelectorAll("button").length, 0);
});

test("gap #24 on the page: Split this, a part typed, Save changes writes the parts (adding up) and the green line names them; removing the part restores one category", async () => {
  const r = await ledgerPage(samplePlan());
  const f = openRow(r, "Kroger", "86.40");   // t4: $86.40, groceries
  f.querySelector(".form-more").querySelectorAll("button").find((b) => textIn(b) === "Split this across categories").click();
  // opening the split changes nothing in the plan
  assert.equal(r.saved.length, 0);
  named(f, "splitCategory1").value = "shopping"; named(f, "splitAmount1").value = "26.40";
  named(f, "tagsText").value = "#Trip, kids";
  f.dispatch("submit");
  assert.equal(r.saved.length, 1);
  const t = r.saved[0].transactions.find((x) => x.id === "t4");
  assert.deepEqual(t.splits, [{ category: "shopping", amount: -26.4 }, { category: "groceries", amount: -60 }]);
  assert.equal(t.amount, -86.4); assert.equal(t.category, "groceries"); assert.deepEqual(t.tags, ["trip", "kids"]);
  assert.equal(t.key, txKey(t), "the duplicate key stays the whole purchase's");
  const r2 = await ledgerPage(r.saved[0]);
  assert.deepEqual(r2.root.querySelectorAll(".notice.ok").map((n) => textIn(n)), ["Saved Kroger: $86.40 out, split: Shopping and clothes $26.40, Groceries $60.00."]);
  const row = rowsOf(r2.root).find((l) => textIn(l).includes("Kroger") && textIn(l).includes("86.40"));
  assert.match(textIn(row), /split: Shopping and clothes \+ Groceries/); assert.match(textIn(row), /#trip #kids/); assert.match(textIn(row), /-\$86\.40/);
  // said once
  assert.equal((await ledgerPage(r.saved[0])).root.querySelectorAll(".notice.ok").length, 0);
  // too much in the parts: nothing saved (a row opens again 700 ms after a save: the page's own guard against a second tap)
  await new Promise((done) => setTimeout(done, 720));
  const r3 = await ledgerPage(r.saved[0]);
  const f3 = openRow(r3, "Kroger", "86.40");
  named(f3, "splitAmount1").value = "90";
  f3.dispatch("submit");
  assert.equal(r3.saved.length, 0);
  // Remove this part, Save: one category again, and the line says so
  const r4 = await ledgerPage(r.saved[0]);
  const f4 = openRow(r4, "Kroger", "86.40");
  f4.querySelectorAll("button").find((b) => textIn(b) === "Remove this part").click();
  f4.dispatch("submit");
  const back = r4.saved[0].transactions.find((x) => x.id === "t4");
  assert.equal(back.splits, undefined); assert.equal(back.category, "groceries"); assert.equal(back.amount, -86.4);
  assert.deepEqual((await ledgerPage(r4.saved[0])).root.querySelectorAll(".notice.ok").map((n) => textIn(n)), ["Saved Kroger: $86.40 out, Groceries, no longer split."]);
});

test("gap #24 fixes P1 and P5 on the page: with no category above, the line says to pick one before Save; an empty part left out is said in the green line", async () => {
  await new Promise((done) => setTimeout(done, 720));   // the page's own guard: a row opens again 700 ms after a save
  const p = samplePlan();
  p.transactions.find((x) => x.id === "t4").category = "";
  const r = await ledgerPage(p);
  const f = openRow(r, "Kroger", "86.40");
  const add = () => f.querySelector(".form-more").querySelectorAll("button").find((b) => /Split this across categories|Take out another part/.test(textIn(b))).click();
  add();
  named(f, "splitCategory1").value = "shopping"; named(f, "splitAmount1").value = "30";
  named(f, "splitAmount1").dispatch("input");
  assert.match(textIn(f.querySelector(".lg-split")), /Pick a category above: it keeps the rest \(\$56\.40\)\./);
  assert.doesNotMatch(textIn(f.querySelector(".lg-split")), /keeps the rest: /);
  f.dispatch("submit");
  assert.equal(r.saved.length, 0, "refused, as the line said");
  // a category picked, and a second part left empty: saved, and the line says the empty part was left out
  named(f, "category").value = "groceries";
  add();
  f.dispatch("submit");
  assert.equal(r.saved.length, 1);
  assert.deepEqual(r.saved[0].transactions.find((x) => x.id === "t4").splits, [{ category: "shopping", amount: -30 }, { category: "groceries", amount: -56.4 }]);
  assert.deepEqual((await ledgerPage(r.saved[0])).root.querySelectorAll(".notice.ok").map((n) => textIn(n)), ["Saved Kroger: $86.40 out, split: Shopping and clothes $30.00, Groceries $56.40 (the empty part was left out)."]);
  // only an empty part: an ordinary save, which says so too
  await new Promise((done) => setTimeout(done, 720));
  const r2 = await ledgerPage(samplePlan());
  const f2 = openRow(r2, "Kroger", "86.40");
  f2.querySelector(".form-more").querySelectorAll("button").find((b) => textIn(b) === "Split this across categories").click();
  f2.dispatch("submit");
  assert.equal(r2.saved[0].transactions.find((x) => x.id === "t4").splits, undefined);
  assert.deepEqual((await ledgerPage(r2.saved[0])).root.querySelectorAll(".notice.ok").map((n) => textIn(n)), ["Saved Kroger: $86.40 out, Groceries (the empty part was left out)."]);
});

test("gap #24 on the page: a link from Where the money goes (?q=#trip) searches the tag", async () => {
  const p = splitPlan();
  // the arrival sets the search and replaces the address (a browser then draws the bare page): stand in for both
  const had = { location: globalThis.location, raf: globalThis.requestAnimationFrame };
  const went = [];
  globalThis.location = { replace: (h) => went.push(h), hash: "#/transactions/ledger" };
  globalThis.requestAnimationFrame = () => 0;
  try {
    const r = await ledgerPage(p, { route: { rest: ["month", "2026-09"], query: { q: "#trip" } } });
    assert.deepEqual(went, ["#/transactions/ledger"]); assert.equal(r.saved.length, 0);
    const rows = rowsOf((await ledgerPage(p)).root).map((l) => textIn(l));
    assert.equal(rows.length, 1); assert.match(rows[0], /Big Box Store/); assert.match(rows[0], /#trip/);
    // fix P2: it lands on the lines with "Showing" shut (its one line says the month and the tag); the "See all" link
    // (every month) does the same, and any other link opens the filters as before
    const fold = async () => (await ledgerPage(p)).root.querySelector(".lg-show");
    assert.equal((await fold()).hasAttribute("open"), false); assert.match(textIn((await fold()).querySelector("summary")), /Sep 2026 .*#trip/);
    await ledgerPage(p, { route: { rest: ["all"], query: { q: "#trip" } } });
    assert.equal((await fold()).hasAttribute("open"), false); assert.match(textIn((await fold()).querySelector("summary")), /all months .*#trip/);
    await ledgerPage(p, { route: { rest: ["month", "2026-09"], query: {} } });
    assert.equal((await fold()).hasAttribute("open"), true);
    // another link clears it again
    await ledgerPage(p, { route: { rest: ["month", "2026-09"], query: {} } });
    assert.ok(rowsOf((await ledgerPage(p)).root).length > 1);
  } finally { globalThis.location = had.location; globalThis.requestAnimationFrame = had.raf; if (had.location === undefined) delete globalThis.location; if (had.raf === undefined) delete globalThis.requestAnimationFrame; }
});

// ---------------------------------------------------------------- gap #32 (2026-11-14): paid back later, left out, flagged, a refund
const G32 = await import("./compute.js");
const tx32 = (id, date, amount, payee, category = "", extra = {}) => ({ id, date, amount, payee, rawPayee: payee.toUpperCase(), accountId: "chk", category, tags: [], note: "", ...extra });
const plan32 = (marks = {}) => {
  const p = emptyPlan();
  p.accounts = [{ id: "chk", name: "Checking", type: "checking", balance: 1000 }];
  p.transactions = [
    tx32("pay", "2026-10-01", 3000, "Employer", "income-salary"),
    tx32("din", "2026-10-03", -120, "Corner Bistro", "dining"),
    tx32("gro", "2026-10-05", -80, "Kroger", "groceries"),
    tx32("ven", "2026-10-09", 120, "Venmo", ""),
    tx32("hw", "2026-10-10", -64.2, "Hardware Store", "shopping"),
    tx32("hwr", "2026-10-14", 20, "Hardware Store", "shopping", { rawPayee: "HARDWARE STORE RETURN" }),
    tx32("car", "2026-10-20", -900, "Garage", "transport"),
  ];
  for (const [id, m] of Object.entries(marks)) Object.assign(p.transactions.find((t) => t.id === id), m);
  return p;
};

test("gap #32: leftOut and linesOf: an excluded line, a purchase to be paid back and the money back give no line; a flag or a refund link changes nothing", () => {
  const t = tx32("x", "2026-10-03", -120, "Corner Bistro", "dining");
  assert.equal(G32.leftOut(t), false); assert.deepEqual(G32.linesOf(t), [t]);
  for (const m of [{ exclude: true }, { reimb: true }, { reimb: "ven" }]) { assert.equal(G32.leftOut({ ...t, ...m }), true); assert.deepEqual(G32.linesOf({ ...t, ...m }), []); }
  for (const m of [{ flag: true }, { refundOf: "hw" }, { exclude: false }, { reimb: false }, { reimb: "" }]) { const x = { ...t, ...m }; assert.equal(G32.leftOut(x), false); assert.deepEqual(G32.linesOf(x), [x]); }
  // a split purchase left out gives no part to a total; partsOf still names its parts (the Categories page counts where a category is used)
  const s = { ...t, exclude: true, splits: [{ category: "dining", amount: -100 }, { category: "fun", amount: -20 }] };
  assert.deepEqual(G32.linesOf(s), []); assert.equal(G32.partsOf(s).length, 2);
});

test("gap #32, critic M3: only the values the app writes leave a line out; a pair whose other line is gone comes apart the way a delete does", () => {
  const t = tx32("x", "2026-10-03", -120, "Corner Bistro", "dining");
  // junk kept in the fields (a plan edited by hand) leaves nothing out
  for (const m of [{ exclude: "no" }, { exclude: "yes" }, { exclude: 1 }, { reimb: 1 }, { reimb: {} }, { reimb: [] }, { exclude: null, reimb: null }]) { const x = { ...t, ...m }; assert.equal(G32.leftOut(x), false, JSON.stringify(m)); assert.deepEqual(G32.linesOf(x), [x]); }
  const base = compute(plan32());
  const junk = compute(plan32({ din: { exclude: "no" }, gro: { reimb: 7 } }));
  near(junk.out, base.out); near(junk.in, base.in); assert.equal("leftOut" in junk, false); assert.equal(junk.rows.some((r) => r.mark), false);
  assert.deepEqual(G32.markOf({ ...t, exclude: "no" }), { kind: "usual", of: null });
  // money in that names a purchase that is gone counts as money in again; nothing on its row, and its form reads "As usual"
  const gone = plan32({ ven: { reimb: "nonexistent" } });
  const g = compute(gone);
  near(g.in, base.in); near(g.out, base.out); assert.equal("leftOut" in g, false); assert.equal(g.rows.find((r) => r.id === "ven").mark, undefined);
  assert.equal(g.uncategorisedAll, 1, "it waits for a category again");
  assert.equal(G32.allLines(gone), gone.transactions); assert.equal(G32.counted(gone), gone.transactions);
  assert.deepEqual(G32.markOf(gone.transactions.find((x) => x.id === "ven"), gone.transactions), { kind: "usual", of: null });
  // a purchase whose money back is gone waits again: still out, the row says so, and a money-in line can pick it
  const waits = plan32({ din: { reimb: "nonexistent" } });
  const w = compute(waits);
  near(w.out, base.out - 120); near(w.in, base.in); assert.equal(w.leftOut, 1); assert.equal(w.rows.find((r) => r.id === "din").mark, "to be paid back");
  assert.deepEqual(G32.markOf(waits.transactions.find((x) => x.id === "din"), waits.transactions), { kind: "payback", of: null });
  assert.deepEqual(G32.markChoices(waits, waits.transactions.find((x) => x.id === "ven")).waiting.map((x) => x.id), ["din"]);
  // leftOutIn with no pair is leftOut itself; a true pair is out on both lines
  assert.equal(G32.leftOutIn(plan32({ car: { exclude: true } }).transactions), G32.leftOut);
  const pair = plan32({ din: { reimb: "ven" }, ven: { reimb: "din" } }), isOut = G32.leftOutIn(pair.transactions);
  assert.deepEqual(pair.transactions.filter(isOut).map((x) => x.id), ["din", "ven"]);
  assert.deepEqual(G32.counted(pair).map((x) => x.id), ["pay", "gro", "hw", "hwr", "car"]);
});

test("gap #32, critic P4: only: \"left\" lists just the lines in no total", () => {
  const p = plan32({ din: { reimb: "ven" }, ven: { reimb: "din" }, car: { exclude: true } });
  const d = compute(p, { only: "left" });
  assert.deepEqual(d.rows.map((r) => r.id).sort(), ["car", "din", "ven"]); assert.equal(d.matched, 3); assert.equal(d.leftOut, 3);
  near(d.in, 0); near(d.out, 0);
  assert.equal(compute(plan32(), { only: "left" }).matched, 0);
  assert.equal(compute(p, { only: "left", month: "2026-09" }).matched, 0, "the other filters still apply");
});

test("gap #32 test 1: an excluded line is in no total: money in, money out and the count of lines left out", () => {
  const base = compute(plan32());
  near(base.in, 3000 + 120); near(base.out, 120 + 80 + 64.2 - 20 + 900); assert.equal("leftOut" in base, false, "the key is absent with nothing left out");
  const d = compute(plan32({ car: { exclude: true } }));
  near(d.in, base.in); near(d.out, base.out - 900); assert.equal(d.leftOut, 1);
  assert.equal(d.matched, base.matched, "the line stays in the list"); assert.equal(d.rows.find((r) => r.id === "car").mark, "left out");
  // money in left out
  const e = compute(plan32({ pay: { exclude: true } })); near(e.in, 120); near(e.out, base.out);
  // allLines drops it, everyLine keeps it
  const p = plan32({ car: { exclude: true } });
  assert.equal(G32.allLines(p).some((t) => t.id === "car"), false); assert.equal(G32.everyLine(p), p.transactions);
  const q = plan32(); assert.equal(G32.allLines(q), q.transactions, "with no mark and no split: the plan's own list");
});

test("gap #32 test 2: a paid-back pair is out of both money in and money out; while it waits only the purchase is", () => {
  const base = compute(plan32());
  const waiting = compute(plan32({ din: { reimb: true } }));
  near(waiting.out, base.out - 120); near(waiting.in, base.in); assert.equal(waiting.rows.find((r) => r.id === "din").mark, "to be paid back");
  const pair = compute(plan32({ din: { reimb: "ven" }, ven: { reimb: "din" } }));
  near(pair.out, base.out - 120); near(pair.in, base.in - 120); assert.equal(pair.leftOut, 2);
  assert.equal(pair.rows.find((r) => r.id === "din").mark, "paid back"); assert.equal(pair.rows.find((r) => r.id === "ven").mark, "money back");
  // the money back has no category and waits for none
  assert.equal(base.uncategorisedAll, 1); assert.equal(pair.uncategorisedAll, 0);
  // within one category the purchase is out too
  near(compute(plan32({ din: { reimb: true } }), { category: "dining" }).out, 0);
});

test("gap #32 test 4: the refund link shows on the row; it changes no total (the refund already comes off its category)", () => {
  const base = compute(plan32()), d = compute(plan32({ hwr: { refundOf: "hw" } }));
  near(d.in, base.in); near(d.out, base.out); assert.equal("leftOut" in d, false);
  assert.equal(d.rows.find((r) => r.id === "hwr").refundLabel, "refund of Hardware Store, 10/10");
  assert.equal(compute(plan32({ hwr: { refundOf: "gone" } })).rows.find((r) => r.id === "hwr").refundLabel, undefined, "a purchase that is gone is not named");
});

test("gap #32: markOf reads a saved line: each kind", () => {
  const m = (amount, extra) => G32.markOf({ id: "x", amount, ...extra });
  assert.deepEqual(m(-10, {}), { kind: "usual", of: null });
  assert.deepEqual(m(-10, { reimb: true }), { kind: "payback", of: null });
  assert.deepEqual(m(-10, { reimb: "b" }), { kind: "payback", of: "b" });
  assert.deepEqual(m(10, { reimb: "p" }), { kind: "back", of: "p" });
  assert.deepEqual(m(10, { reimb: true }), { kind: "leave", of: null }, "money in cannot wait to be paid back: it is left out");
  assert.deepEqual(m(-10, { exclude: true }), { kind: "leave", of: null }); assert.deepEqual(m(10, { exclude: true }), { kind: "leave", of: null });
  assert.deepEqual(m(10, { refundOf: "p" }), { kind: "refund", of: "p" });
  assert.deepEqual(m(-10, { refundOf: "p" }), { kind: "usual", of: null }, "money out is not a refund");
});

test("gap #32: markChoices: money out has three choices; money in is offered a refund or the money back only when there is a line to pick", () => {
  const p = plan32();
  const c = (line, plan = p) => G32.markChoices(plan, line);
  assert.deepEqual(c({ amount: -1, date: "2026-10-03", payee: "Corner Bistro" }).kinds, ["usual", "payback", "leave"]);
  assert.deepEqual(c({ id: "ven", amount: 1, date: "2026-10-09", payee: "Venmo" }).kinds, ["usual", "leave"], "nothing waits, no spending at Venmo");
  // a purchase waits: the money back is offered, newest first
  const w = plan32({ din: { reimb: true }, gro: { reimb: true } });
  const cw = c({ id: "ven", amount: 1, date: "2026-10-09", payee: "Venmo" }, w);
  assert.deepEqual(cw.kinds, ["usual", "back", "leave"]); assert.deepEqual(cw.waiting.map((t) => t.id), ["gro", "din"]);
  // one already paid back is not offered to another line, but stays offered to its own money back
  const l = plan32({ din: { reimb: "ven" }, ven: { reimb: "din" } });
  assert.deepEqual(c({ id: "pay", amount: 1, date: "2026-10-01", payee: "Employer" }, l).kinds, ["usual", "leave"]);
  assert.deepEqual(c({ id: "ven", amount: 1, date: "2026-10-09", payee: "Venmo" }, l).waiting.map((t) => t.id), ["din"]);
  // a refund: spending at the same payee, on or before the day and at most REFUND_DAYS before
  const r = c({ id: "hwr", amount: 1, date: "2026-10-14", payee: "Hardware Store", rawPayee: "HARDWARE STORE RETURN" });
  assert.deepEqual(r.kinds, ["usual", "refund", "leave"]); assert.deepEqual(r.refunds.map((t) => t.id), ["hw"]);
  assert.deepEqual(c({ id: "hwr", amount: 1, date: "2026-10-09", payee: "Hardware Store" }).refunds, [], "bought after the refund: not offered");
  assert.equal(G32.REFUND_DAYS, 120);
  assert.deepEqual(c({ id: "hwr", amount: 1, date: "2027-02-07", payee: "Hardware Store" }).refunds.map((t) => t.id), ["hw"], "120 days");
  assert.deepEqual(c({ id: "hwr", amount: 1, date: "2027-02-08", payee: "Hardware Store" }).refunds, [], "121 days");
  assert.deepEqual(c({ id: "hwr", amount: 1, date: "2027-02-08", payee: "Hardware Store", refundOf: "hw" }).refunds.map((t) => t.id), ["hw"], "the one already picked stays");
  // the bank's first word is enough ("HARDWARE DEPOT RFND" for "Hardware Store")
  assert.deepEqual(c({ amount: 1, date: "2026-10-14", payee: "Hardware Depot Rfnd", rawPayee: "HARDWARE DEPOT RFND" }).refunds.map((t) => t.id), ["hw"]);
  // at most PICK_MAX, the newest first
  const many = plan32(); for (let i = 1; i <= 20; i++) many.transactions.push(tx32(`k${i}`, `2026-09-${String(i).padStart(2, "0")}`, -i, "Kroger", "groceries"));
  const k = c({ amount: 1, date: "2026-10-30", payee: "Kroger" }, many).refunds;
  assert.equal(k.length, G32.PICK_MAX); assert.equal(k[0].id, "gro"); assert.equal(k[1].id, "k20");
  // money moved between your own accounts has no choice
  assert.deepEqual(c({ amount: -1, transferId: "t" }).kinds, []);
  // every choice has its words
  for (const kind of ["usual", "payback", "back", "refund", "leave"]) assert.ok(G32.MARK_LABELS[kind]);
});

test("gap #32: applyMark writes each kind and keeps a pair true on both lines", () => {
  const p = plan32(), tx = (id) => p.transactions.find((t) => t.id === id);
  // payback, then the money back links both
  assert.equal(G32.applyMark(p.transactions, "din", { kind: "payback" }).kind, "payback"); assert.equal(tx("din").reimb, true);
  const r = G32.applyMark(p.transactions, "ven", { kind: "back", of: "din" });
  assert.equal(r.kind, "back"); assert.equal(r.partner.id, "din"); assert.equal(tx("ven").reimb, "din"); assert.equal(tx("din").reimb, "ven");
  // saving the purchase again as "payback" keeps the link
  assert.equal(G32.applyMark(p.transactions, "din", { kind: "payback" }).partner.id, "ven"); assert.equal(tx("din").reimb, "ven"); assert.equal(tx("ven").reimb, "din");
  // the money back set to usual: the purchase waits again
  const u = G32.applyMark(p.transactions, "ven", { kind: "usual" });
  assert.equal(u.freed.id, "din"); assert.equal("reimb" in tx("ven"), false); assert.equal(tx("din").reimb, true);
  // linked again, then the purchase set to usual: the money back counts again
  G32.applyMark(p.transactions, "ven", { kind: "back", of: "din" });
  const v = G32.applyMark(p.transactions, "din", { kind: "usual" });
  assert.equal(v.freed.id, "ven"); assert.equal("reimb" in tx("din"), false); assert.equal("reimb" in tx("ven"), false);
  // leave, refund, flag
  G32.applyMark(p.transactions, "car", { kind: "leave", flag: true }); assert.equal(tx("car").exclude, true); assert.equal(tx("car").flag, true);
  G32.applyMark(p.transactions, "car", { kind: "usual", flag: false }); assert.equal("exclude" in tx("car"), false); assert.equal("flag" in tx("car"), false);
  G32.applyMark(p.transactions, "car", { kind: "leave" }); G32.applyMark(p.transactions, "car", { kind: "payback" }); assert.equal("exclude" in tx("car"), false, "one mark at a time"); assert.equal(tx("car").reimb, true);
  assert.equal(G32.applyMark(p.transactions, "hwr", { kind: "refund", of: "hw" }).kind, "refund"); assert.equal(tx("hwr").refundOf, "hw");
  // a flag left alone when not said
  tx("gro").flag = true; G32.applyMark(p.transactions, "gro", { kind: "usual" }); assert.equal(tx("gro").flag, true);
  // a kind that does not fit is saved as usual: payback on money in, back or refund on money out, a line that is gone, itself
  assert.equal(G32.applyMark(p.transactions, "pay", { kind: "payback" }).kind, "usual"); assert.equal("reimb" in tx("pay"), false);
  assert.equal(G32.applyMark(p.transactions, "gro", { kind: "back", of: "din" }).kind, "usual");
  assert.equal(G32.applyMark(p.transactions, "gro", { kind: "refund", of: "hw" }).kind, "usual");
  assert.equal(G32.applyMark(p.transactions, "ven", { kind: "back", of: "nope" }).kind, "usual");
  assert.equal(G32.applyMark(p.transactions, "ven", { kind: "back", of: "pay" }).kind, "usual", "money in is not a purchase");
  assert.equal(G32.applyMark(p.transactions, "hwr", { kind: "refund", of: "hwr" }).kind, "usual");
  assert.equal(G32.applyMark(p.transactions, "ven", { kind: "odd" }).kind, "usual");
  assert.deepEqual(G32.applyMark(p.transactions, "nope", { kind: "leave" }), { kind: "usual", partner: null, freed: null });
  // a purchase paid back by one line, then by another: the first counts as money in again
  const q = plan32({ din: { reimb: "ven" }, ven: { reimb: "din" } }), qx = (id) => q.transactions.find((t) => t.id === id);
  G32.applyMark(q.transactions, "hwr", { kind: "back", of: "din" });
  assert.equal(qx("din").reimb, "hwr"); assert.equal(qx("hwr").reimb, "din"); assert.equal("reimb" in qx("ven"), false);
});

test("gap #32: unlinkGone: deleting half a pair lets the other half count again; a refund stops naming a purchase that is gone", () => {
  const p = plan32({ din: { reimb: "ven" }, ven: { reimb: "din" }, hwr: { refundOf: "hw" } }), tx = (id) => p.transactions.find((t) => t.id === id);
  assert.equal(G32.unlinkGone(p.transactions, "ven"), 1); assert.equal(tx("din").reimb, true, "the purchase waits again");
  tx("din").reimb = "ven"; tx("ven").reimb = "din";
  assert.equal(G32.unlinkGone(p.transactions, "din"), 1); assert.equal("reimb" in tx("ven"), false, "the money back is money in again");
  assert.equal(G32.unlinkGone(p.transactions, "hw"), 1); assert.equal("refundOf" in tx("hwr"), false);
  assert.equal(G32.unlinkGone(p.transactions, "gro"), 0);
});

test("gap #32: the words: a row's mark, the line under the choice, and the green line, one sentence a case", () => {
  const din = tx32("din", "2026-10-03", -120, "Corner Bistro", "dining"), ven = tx32("ven", "2026-10-09", 120, "Venmo");
  assert.equal(G32.lineWords(din), "Corner Bistro, 10/3, $120.00"); assert.equal(G32.lineWords({ amount: 5 }), "A transaction, $5.00");
  // the row
  assert.equal(G32.markPill(din), null);
  assert.equal(G32.markPill({ ...din, reimb: true }), "to be paid back");
  assert.equal(G32.markPill({ ...din, reimb: "ven" }, ven), "paid back");
  assert.equal(G32.markPill({ ...din, reimb: "ven" }, null), "to be paid back", "the money back is gone");
  assert.equal(G32.markPill({ ...ven, reimb: "din" }, din), "money back");
  assert.equal(G32.markPill({ ...ven, reimb: "din" }, null), "left out");
  assert.equal(G32.markPill({ ...din, exclude: true }), "left out");
  // under the choice
  assert.equal(G32.markHelp("usual"), "");
  assert.equal(G32.markHelp("payback"), "For money that work or a friend will pay back. Not counted in your spending. When the money comes in, open that line and pick “That's the money back”.");
  assert.equal(G32.markHelp("payback", { other: ven }), "Paid back: Venmo, 10/9, $120.00. Neither line is counted in your spending or income.");
  assert.equal(G32.markHelp("back"), "Pick the purchase it pays back. Neither line is then counted in your spending or income.");
  assert.equal(G32.markHelp("refund"), "Pick what was bought. The refund is filed under the same category, so it comes off that spending.");
  assert.equal(G32.markHelp("leave", { out: true }), "For a one-time thing. Not counted in your spending; it still counts in the account's own balance.");
  assert.equal(G32.markHelp("leave", { out: false }), "For a one-time thing. Not counted in your income; it still counts in the account's own balance.");
  // the green line
  const said = (o) => G32.markSaid(o);
  assert.equal(said({}), "", "nothing changed: nothing added");
  assert.equal(said({ kind: "payback", was: "payback" }), "");
  assert.equal(said({ kind: "payback" }), " Not counted in your spending. When the money comes in, open that line and pick “That's the money back”.");
  assert.equal(said({ kind: "back", of: "din", out: false, line: ven, other: din }), " Not counted in your spending or income.");
  assert.equal(said({ kind: "back", of: "din", out: false, line: { ...ven, amount: 80 }, other: din }), " Not counted in your spending or income. Only $80.00 of the $120.00 came back; the other $40.00 is not counted either.");
  assert.equal(said({ kind: "back", of: "din", out: false, line: { ...ven, amount: 150 }, other: din }), " Not counted in your spending or income. $30.00 more came back than you paid. Is this really the same purchase?");
  // critic P1: the green line stays short and says "not counted", never "in no total" or "money in and money out"
  for (const o of [{ kind: "payback" }, { kind: "leave" }, { kind: "leave", out: false }, { kind: "back", of: "din", out: false, line: { ...ven, amount: 640.22 }, other: { ...din, amount: -48 } }]) {
    assert.doesNotMatch(said(o), /in no total|money in and money out|left out of/); assert.ok(said(o).trim().split(/\s+/).length <= 22, said(o));
  }
  // critic P2: the form says a difference in amounts under the picker, before Save
  assert.equal(G32.backGap(120, din), "", "the same amount: nothing to say"); assert.equal(G32.backGap(-120, din), "");
  assert.equal(G32.backGap(null, din), "", "no amount typed yet"); assert.equal(G32.backGap(120, null), "");
  assert.equal(G32.backGap(640.22, { ...din, amount: -48 }), "This line is $640.22; the purchase was $48.00. Is this the same purchase?");
  assert.equal(G32.backGap(80, din), "This line is $80.00; the purchase was $120.00. The other $40.00 will not be counted as spending either.");
  assert.equal(G32.notCounted(2), "2 not counted (paid back or left out)");
  assert.equal(said({ kind: "refund", of: "hw", out: false, other: tx32("hw", "2026-10-10", -64.2, "Hardware Store"), category: "Shopping and clothes" }), " Marked as a refund of Hardware Store, 10/10, $64.20; it comes off Shopping and clothes spending.");
  assert.equal(said({ kind: "refund", of: "hw", out: false, other: tx32("hw", "2026-10-10", -64.2, "Hardware Store") }), " Marked as a refund of Hardware Store, 10/10, $64.20.");
  assert.equal(said({ kind: "leave", out: true }), " Not counted in your spending.");
  assert.equal(said({ kind: "leave", out: false }), " Not counted in your income.");
  assert.equal(said({ kind: "usual", was: "leave" }), " It counts as usual again.");
  assert.equal(said({ kind: "usual", was: "back", wasOf: "din", freed: { ...din, reimb: true } }), " It counts as usual again. Corner Bistro waits to be paid back again.");
  assert.equal(said({ kind: "usual", was: "payback", wasOf: "ven", freed: ven }), " It counts as usual again. Venmo counts as money in again.");
  assert.equal(said({ flag: true }), " Flagged to look at later: it waits on the Categorize page.");
  assert.equal(said({ flag: false, flagWas: true }), " The flag is off.");
  assert.equal(said({ flag: true, flagWas: true }), "");
});

test("gap #32: a payment to a card whose file is missing stands in for nothing once it is left out of reports", () => {
  const p = cardGapPlan();
  const lines = G32.allUnimportedCardLines(p, { today: "2026-11-13" });
  assert.ok(lines.length > 0, "the fixture has stand-in lines");
  const pays = new Set(lines.map((l) => l.id.replace(`${CARD_UNIMPORTED}-`, "")));
  for (const t of p.transactions) if (pays.has(t.id)) t.exclude = true;
  assert.equal(G32.allUnimportedCardLines(p, { today: "2026-11-13" }).length, 0);
});

// the page keeps its filters and its last save between draws: a link to "all" clears the filters, and a row opens 700 ms after a save
const fresh32 = async () => {
  const had = globalThis.location, raf = globalThis.requestAnimationFrame;
  globalThis.location = { replace: () => {}, hash: "#/transactions/ledger" }; globalThis.requestAnimationFrame = () => 0;
  try { await ledgerPage(plan32(), { route: { rest: ["all"], query: {} } }); await ledgerPage(plan32()); }   // the second draw brings the list up, once
  finally { if (had === undefined) delete globalThis.location; else globalThis.location = had; if (raf === undefined) delete globalThis.requestAnimationFrame; else globalThis.requestAnimationFrame = raf; }
  await new Promise((res) => setTimeout(res, 750));
};
test("gap #32 on the page: the first boxes and the fold are as they were; How this counts and the flag wait under More details (optional)", async () => {
  await fresh32();
  const r = await ledgerPage(plan32());
  const f = openRow(r, "Corner Bistro");
  const more = f.querySelector(".form-more");
  assert.ok(!more.hasAttribute("open"), "shut by default");
  assert.deepEqual(named(f, "markKind").querySelectorAll("option").map((o) => textIn(o)), ["As usual", "This will be paid back", "Leave out of reports"]);
  assert.equal(named(f, "markOf"), null, "no second box until a choice needs one");
  assert.match(textIn(more), /How this counts/); assert.match(textIn(more), /Flag to look at later/);
  assert.equal(f.querySelectorAll("details").length, 1, "no fold of its own");
  // nothing saved by opening; a save with nothing touched says nothing new
  f.dispatch("submit");
  assert.equal(r.saved.length, 1); const t = r.saved[0].transactions.find((x) => x.id === "din");
  for (const k of ["reimb", "exclude", "flag", "refundOf"]) assert.equal(k in t, false, `${k} is not written`);
  assert.deepEqual((await ledgerPage(r.saved[0])).root.querySelectorAll(".notice.ok").map((n) => textIn(n)), ["Saved Corner Bistro: $120.00 out, Eating out."]);
});

test("gap #32 on the page: paid back later, then the money back; each save confirms itself; the fold opens on a marked line; the totals say what is left out", async () => {
  await fresh32();
  const r = await ledgerPage(plan32());
  let f = openRow(r, "Corner Bistro");
  named(f, "markKind").value = "payback"; named(f, "markKind").dispatch("change");
  assert.match(textIn(f.querySelector(".lg-count")), /Not counted in your spending\. When the money comes in,/);
  named(f, "flag").checked = true;
  f.dispatch("submit");
  const one = r.saved[0]; assert.equal(one.transactions.find((x) => x.id === "din").reimb, true); assert.equal(one.transactions.find((x) => x.id === "din").flag, true);
  const r2 = await ledgerPage(one);
  assert.deepEqual(r2.root.querySelectorAll(".notice.ok").map((n) => textIn(n)), ["Saved Corner Bistro: $120.00 out, Eating out. Not counted in your spending. When the money comes in, open that line and pick “That's the money back”. Flagged to look at later: it waits on the Categorize page."]);
  const row = rowsOf(r2.root).find((l) => textIn(l).includes("Corner Bistro"));
  assert.match(textIn(row), /to be paid back/); assert.match(textIn(row), /flagged/);
  // critic P4: the totals say it in plain words, and the words are a button that lists those lines
  const left = r2.root.querySelectorAll("button").find((b) => textIn(b) === "1 not counted (paid back or left out)");
  assert.ok(left, "the count is a button"); assert.match(left.getAttribute("class"), /secondary/);
  // the marked line opens with the fold open (it holds something)
  await new Promise((res) => setTimeout(res, 750));
  f = openRow(r2, "Corner Bistro");
  assert.ok(f.querySelector(".form-more").hasAttribute("open")); assert.equal(named(f, "markKind").value, "payback"); assert.equal(named(f, "flag").checked, true);
  // the money back: offered now, needs the purchase picked
  f = openRow(r2, "Venmo");
  assert.deepEqual(named(f, "markKind").querySelectorAll("option").map((o) => textIn(o)), ["As usual", "That's the money back", "Leave out of reports"]);
  named(f, "markKind").value = "back"; named(f, "markKind").dispatch("change");
  assert.deepEqual(named(f, "markOf").querySelectorAll("option").map((o) => textIn(o)), ["Pick the purchase...", "Corner Bistro, 10/3, $120.00"]);
  f.dispatch("submit");
  assert.equal(r2.saved.length, 0, "no purchase picked: nothing saved");
  named(f, "markOf").value = "din"; named(f, "markOf").dispatch("change");
  // critic P2: the same amount says nothing; a different one is said under the picker before Save
  const gapNote = f.querySelector(".lg-gap");
  assert.equal(textIn(gapNote), "");
  named(f, "amount").value = "150"; named(f, "amount").dispatch("input");
  assert.equal(textIn(gapNote), "This line is $150.00; the purchase was $120.00. Is this the same purchase?");
  named(f, "amount").value = "120"; named(f, "amount").dispatch("input");
  assert.equal(textIn(gapNote), "");
  f.dispatch("submit");
  const two = r2.saved[0]; assert.equal(two.transactions.find((x) => x.id === "ven").reimb, "din"); assert.equal(two.transactions.find((x) => x.id === "din").reimb, "ven");
  const r3 = await ledgerPage(two);
  assert.deepEqual(r3.root.querySelectorAll(".notice.ok").map((n) => textIn(n)), ["Saved Venmo: $120.00 in. Not counted in your spending or income."]);
  assert.match(textIn(rowsOf(r3.root).find((l) => textIn(l).includes("Venmo"))), /money back/); assert.match(textIn(rowsOf(r3.root).find((l) => textIn(l).includes("Corner Bistro"))), /paid back/);
  // critic P4: one tap on the count lists just those two lines, says so, and offers the way back
  r3.root.querySelectorAll("button").find((b) => textIn(b) === "2 not counted (paid back or left out)").click();
  assert.deepEqual(rowsOf(r3.root).map((l) => /Venmo|Corner Bistro/.test(textIn(l))), [true, true]);
  assert.match(textIn(r3.root), /Showing only the lines not counted in your spending or income: paid back, or left out\./);
  assert.equal(r3.root.querySelectorAll("button").some((b) => /not counted \(/.test(textIn(b))), false, "the count is not offered again inside its own list");
  r3.root.querySelectorAll("button").find((b) => textIn(b) === "Show every line").click();
  assert.ok(rowsOf(r3.root).length > 2);
  // the purchase's form names the money back
  await new Promise((res) => setTimeout(res, 750));
  f = openRow(r3, "Corner Bistro");
  assert.match(textIn(f.querySelector(".lg-count")), /Paid back: Venmo, 10\/9, \$120\.00\./);
  // deleting the money back: the purchase waits again
  f = openRow(r3, "Venmo");
  r3.root.querySelectorAll("button").find((b) => textIn(b) === "Delete this transaction").click();
  const three = r3.saved[0]; assert.equal(three.transactions.some((x) => x.id === "ven"), false); assert.equal(three.transactions.find((x) => x.id === "din").reimb, true);
});

test("gap #32 on the page: a refund is offered for money in at a payee with spending; picking the purchase files it where the purchase was; the row names it", async () => {
  await fresh32();
  const p = plan32(); p.transactions.find((t) => t.id === "hwr").category = "";
  const r = await ledgerPage(p);
  const f = openRow(r, "Hardware Store", "+$20");
  assert.deepEqual(named(f, "markKind").querySelectorAll("option").map((o) => textIn(o)), ["As usual", "This is a refund of…", "Leave out of reports"]);
  named(f, "markKind").value = "refund"; named(f, "markKind").dispatch("change");
  assert.match(textIn(f.querySelector(".lg-count")), /What was bought/);
  named(f, "markOf").value = "hw"; named(f, "markOf").dispatch("change");
  assert.equal(named(f, "category").value, "shopping", "the Category box takes the purchase's category");
  f.dispatch("submit");
  const t = r.saved[0].transactions.find((x) => x.id === "hwr"); assert.equal(t.refundOf, "hw"); assert.equal(t.category, "shopping");
  const r2 = await ledgerPage(r.saved[0]);
  assert.deepEqual(r2.root.querySelectorAll(".notice.ok").map((n) => textIn(n)), ["Saved Hardware Store: $20.00 in, Shopping and clothes. Marked as a refund of Hardware Store, 10/10, $64.20; it comes off Shopping and clothes spending."]);
  assert.match(textIn(rowsOf(r2.root).find((l) => textIn(l).includes("+$20"))), /refund of Hardware Store, 10\/10/);
  // leave out of reports, and back to usual
  await new Promise((res) => setTimeout(res, 750));
  const g = openRow(r2, "Garage");
  named(g, "markKind").value = "leave"; named(g, "markKind").dispatch("change"); g.dispatch("submit");
  assert.equal(r2.saved[0].transactions.find((x) => x.id === "car").exclude, true);
  const r3 = await ledgerPage(r2.saved[0]);
  assert.deepEqual(r3.root.querySelectorAll(".notice.ok").map((n) => textIn(n)), ["Saved Garage: $900.00 out, Car, gas, transit. Not counted in your spending."]);
  await new Promise((res) => setTimeout(res, 750));
  const h = openRow(r3, "Garage");
  named(h, "markKind").value = "usual"; named(h, "markKind").dispatch("change"); h.dispatch("submit");
  assert.equal("exclude" in r3.saved[0].transactions.find((x) => x.id === "car"), false);
  assert.deepEqual((await ledgerPage(r3.saved[0])).root.querySelectorAll(".notice.ok").map((n) => textIn(n)), ["Saved Garage: $900.00 out, Car, gas, transit. It counts as usual again."]);
});

test("gap #32, critic P3: a link with ?edit=<id> opens that line's own form, once; a line that is gone opens nothing", async () => {
  const had = globalThis.location, raf = globalThis.requestAnimationFrame;
  globalThis.location = { replace: () => {}, hash: "#/transactions/ledger" }; globalThis.requestAnimationFrame = () => 0;
  try {
    await ledgerPage(plan32(), { route: { rest: ["month", "2026-10"], query: { edit: "gro" } } });   // the link: filters set, the address replaced
    const r = await ledgerPage(plan32());
    const f = r.root.querySelector("form");
    assert.ok(f, "the form is open"); assert.equal(named(f, "payee").value, "Kroger"); assert.match(textIn(r.root), /Edit: Kroger/);
    assert.ok(rowsOf(r.root).length > 1, "the month's other lines are still listed, not a search for the payee");
    assert.equal((await ledgerPage(plan32())).root.querySelector("form"), null, "only once");
    await ledgerPage(plan32(), { route: { rest: ["all"], query: { edit: "no-such-line" } } });
    assert.equal((await ledgerPage(plan32())).root.querySelector("form"), null);
  } finally { if (had === undefined) delete globalThis.location; else globalThis.location = had; if (raf === undefined) delete globalThis.requestAnimationFrame; else globalThis.requestAnimationFrame = raf; }
});

test("gap #32 on the page: money moved between your own accounts is offered the flag only", async () => {
  await fresh32();
  const f = openRow(await ledgerPage(samplePlan()), "Transfer");
  assert.equal(named(f, "markKind"), null); assert.ok(named(f, "flag"));
});

// ---- a comment from someone in the household (gap list next 60, item 58; X9) --------------------------------------------------
const { commentOf, writers, commentsOffered, commentsOn, writerChoices, realDay, dayWords, commentWords, commentHelp, nextComment, commentSaid, commentUndone, commentedCount, COMMENT_MAX, LONG_LIST, PICK_WRITER, PICK_LABEL, GONE_LABEL } = await import("./compute.js");
const { writer, WRITER_KEY, forgetWriter } = await import("./writer.js");
const TODAY58 = "2026-11-13";   // renderPage's day
const couple = (p = samplePlan()) => { p.household = { ...(p.household ?? {}), people: [{ id: "p-ana", name: "Ana", role: "self" }, { id: "p-bo", name: "Bo", role: "partner" }, { id: "p-cy", name: "Cy", role: "dependent" }] }; return p; };
const said58 = { text: "What was this?", by: "p-bo", on: "2026-11-12" };
const wait700 = () => new Promise((res) => setTimeout(res, 720));   // the page's own guard: a row opens again 700 ms after a save

test("item 58: a comment is read only as an object with words; who can write one; offered with two or more adults", () => {
  assert.equal(commentOf({}), null); assert.equal(commentOf({ comment: "hi" }), null); assert.equal(commentOf({ comment: { text: "   " } }), null); assert.equal(commentOf({ comment: [] }), null);
  assert.deepEqual(commentOf({ comment: { text: "  What   was\nthis? ", by: "p-bo", on: "2026-11-12" } }), said58);
  assert.deepEqual(commentOf({ comment: { text: "x", by: 7, on: "Nov 12" } }), { text: "x", by: null, on: null });
  assert.equal(commentOf({ comment: { text: "y".repeat(400) } }).text.length, COMMENT_MAX);
  assert.equal(COMMENT_MAX, 140); assert.equal(LONG_LIST, 6);
  const p = couple();
  assert.deepEqual(writers(p), [{ value: "p-ana", label: "Ana" }, { value: "p-bo", label: "Bo" }], "the adults, never a child");
  assert.equal(commentsOffered(p), true);
  assert.equal(commentsOffered(samplePlan()), false, "no one in the plan: no comments");
  const one = couple(); one.household.people = [{ id: "me", name: "", role: "self" }];
  assert.equal(commentsOffered(one), false, "one adult: the note is enough");
  one.household.people.push({ id: "sp", name: "My spouse", role: "partner" });
  assert.deepEqual(writers(one), [{ value: "me", label: "Me" }, { value: "sp", label: "My spouse" }]);
});

test("item 58: the line under a row's note, one sentence per case", () => {
  const p = couple();
  const line = (c) => ({ comment: c });
  assert.equal(commentWords({}, p), "");
  assert.equal(commentWords(line(said58), p, { today: TODAY58 }), "Bo wrote on Nov 12: “What was this?”");
  assert.equal(commentWords(line({ ...said58, on: "2025-12-30" }), p, { today: TODAY58 }), "Bo wrote on Dec 30, 2025: “What was this?”", "another year: the year is said");
  assert.equal(commentWords(line({ ...said58, by: "gone" }), p, { today: TODAY58 }), "Someone wrote on Nov 12: “What was this?”", "someone no longer in the plan");
  assert.equal(commentWords(line({ text: "Ok" }), p), "Someone wrote: “Ok”", "no one and no day kept");
  const me = couple(); me.household.people = [{ id: "me", name: "Me", role: "self" }, { id: "sp", name: "My spouse", role: "partner" }];
  assert.equal(commentWords(line({ text: "School trip", by: "me", on: "2026-11-01" }), me, { today: TODAY58 }), "You wrote on Nov 1: “School trip”");
  assert.equal(commentWords(line({ text: "School trip", by: "sp", on: "2026-11-01" }), me, { today: TODAY58 }), "Your spouse wrote on Nov 1: “School trip”");
  assert.equal(commentHelp({}, p), "For the others in the household to read. It keeps who wrote it and the day. Up to 140 letters.");
  assert.equal(commentHelp(line(said58), p, { today: TODAY58 }), "Bo wrote this on Nov 12. Clear the box to remove it.");
  assert.equal(dayWords("2026-02-03", "2026-11-13"), "Feb 3"); assert.equal(dayWords("x"), "");
});

test("item 58: what Save keeps, and the sentence that says it, one per case", () => {
  const p = couple();
  assert.deepEqual(nextComment(null, { text: "", by: "p-bo" }, { today: TODAY58, plan: p }), { comment: null }, "nothing typed: none");
  assert.deepEqual(nextComment(null, { text: "What was this?", by: "" }, { today: TODAY58, plan: p }), { error: PICK_WRITER });
  assert.equal(PICK_WRITER, "Pick who is writing this comment.");
  assert.deepEqual(nextComment(null, { text: "What was this?", by: "p-cy" }, { today: TODAY58, plan: p }), { error: PICK_WRITER }, "a child is not among the writers");
  assert.deepEqual(nextComment(null, { text: " What was  this? ", by: "p-bo" }, { today: TODAY58, plan: p }), { comment: { text: "What was this?", by: "p-bo", on: TODAY58 } });
  assert.equal(nextComment(said58, { text: "What was this?", by: "p-bo" }, { today: TODAY58, plan: p }).comment, said58, "unchanged: the same comment, its day kept");
  assert.deepEqual(nextComment(said58, { text: "Gift for Cy", by: "p-ana" }, { today: TODAY58, plan: p }), { comment: { text: "Gift for Cy", by: "p-ana", on: TODAY58 } });
  assert.deepEqual(nextComment(said58, { text: "", by: "p-bo" }, { today: TODAY58, plan: p }), { comment: null }, "cleared: removed");
  assert.equal(nextComment(null, { text: "z".repeat(300), by: "p-ana" }, { today: TODAY58, plan: p }).comment.text.length, COMMENT_MAX);
  assert.equal(commentSaid(null, null, p), "");
  assert.equal(commentSaid(null, said58, p), "Bo's comment was added.");
  assert.equal(commentSaid(said58, null, p), "Bo's comment was removed.");
  assert.equal(commentSaid(said58, { ...said58, text: "Gift" }, p), "The comment was changed.");
  assert.equal(commentSaid(said58, { ...said58, by: "p-ana" }, p), "The comment was changed.");
  assert.equal(commentSaid(said58, { ...said58 }, p), "", "the same words by the same person: nothing to say");
  assert.equal(commentSaid(null, { ...said58, by: "gone" }, p), "The comment was added.");
  const me = couple(); me.household.people = [{ id: "me", name: "Me", role: "self" }, { id: "sp", name: "My spouse", role: "partner" }];
  assert.equal(commentSaid(null, { text: "x", by: "me" }, me), "Your comment was added.");
  assert.equal(commentSaid(null, { text: "x", by: "sp" }, me), "Your spouse's comment was added.");
  assert.equal(commentUndone("Kroger"), "Undone. Kroger is back as it was before this save.");
});

test("item 58: Only lines with a comment, the count, and search; a comment is in no total", () => {
  const p = couple();
  const base = compute(p, { today: TODAY58 });
  for (const id of ["t4", "t2"]) p.transactions.find((t) => t.id === id).comment = { ...said58, text: id === "t4" ? "Party food" : "What was this?" };
  assert.equal(commentedCount(p), 2);
  const all = compute(p, { today: TODAY58 });
  for (const k of ["in", "out", "net", "matched", "total", "uncategorised", "uncategorisedAll", "matchedIn", "matchedOut", "cardsOut"]) assert.equal(all[k], base[k], k);
  assert.deepEqual(Object.keys(all), Object.keys(base), "no new key: a plan with comments reads as one without");
  assert.deepEqual(all.rows.map((r) => r.id), base.rows.map((r) => r.id));
  const only = compute(p, { today: TODAY58, commented: true });
  assert.deepEqual(only.rows.map((r) => r.id).sort(), ["t2", "t4"]);
  assert.equal(only.matched, 2);
  assert.equal(compute(p, { today: TODAY58, q: "party" }).rows.map((r) => r.id).join(), "t4", "search reads a comment's words");
  assert.equal(compute(p, { today: TODAY58, q: "#party" }).matched, 0, "a #word is a tag search");
});

test("item 58 invariance: no comment and the tick off, every Ledger result is what it was, over every household and fixture plan", async () => {
  const fs = await import("node:fs"), path = await import("node:path"), { fileURLToPath, pathToFileURL } = await import("node:url");
  const { ARCHETYPES } = await import("../../../qa/households/lib/catalog.mjs");
  const phone = await import("../../../qa/fixtures/phone-households.mjs");
  const { migrate } = await import("../../../core/schema/migrate.js");
  const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
  const plans = [["sample", samplePlan()], ["sample couple", couple()], ["empty", emptyPlan()]];
  for (const f of fs.readdirSync(path.join(ROOT, "qa", "fixtures")).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(ROOT, "qa", "fixtures", f)).href);
    for (const [n, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(n)) plans.push([`${f}:${n}`, fn(TODAY58)]);
  }
  for (const a of ARCHETYPES) plans.push([a.id, a.build()]);
  for (const [n, fn] of Object.entries(phone)) if (typeof fn === "function") plans.push([`phone ${n}`, fn()]);
  assert.ok(plans.length >= 25 && plans.filter(([, p]) => (p.transactions ?? []).length > LONG_LIST).length >= 2);
  const KEYS = ["rows", "shown", "matched", "matchedIn", "matchedOut", "total", "in", "out", "net", "cardsOut", "cardsOutNames", "months", "accounts", "uncategorised", "uncategorisedAll", "hasMore"];
  for (const [name, p0] of plans) {
    const p = migrate(structuredClone(p0)), snap = JSON.stringify(p);
    assert.equal(commentedCount(p), 0, `${name}: no invented household has a comment`);
    const months = [...new Set((p.transactions ?? []).map((t) => String(t.date).slice(0, 7)))].slice(0, 2);
    for (const params of [{}, { q: "a" }, { category: "none" }, { dir: "out" }, { only: "left" }, ...months.map((month) => ({ month }))]) {
      const was = compute(p, { ...params, today: TODAY58 });
      assert.deepEqual(Object.keys(was).filter((k) => k !== "leftOut"), KEYS, name);
      // the page now passes commented: false with its filters (state.commented): the same result, key for key
      assert.equal(JSON.stringify(compute(p, { ...params, commented: false, today: TODAY58 })), JSON.stringify(was), `${name} ${JSON.stringify(params)}`);
      assert.ok(was.rows.every((r) => !("comment" in r)), name);
    }
    assert.equal(JSON.stringify(p), snap, `${name}: nothing written`);
  }
});

test("item 58 on the page: Comment and Who is writing wait under More details (optional), right under Note, only on a saved line of a plan with two adults", async () => {
  writer.forget();
  const f = openRow(await ledgerPage(couple()), "Kroger", "86.40");
  const more = f.querySelector(".form-more");
  assert.ok(more && !more.hasAttribute("open"), "shut: no comment yet");
  const names = more.all().filter((c) => c.tagName === "INPUT" || c.tagName === "SELECT").map((c) => c.getAttribute("name"));
  assert.deepEqual(names.filter((n) => ["note", "commentText", "commentBy", "tagsText"].includes(n)), ["note", "commentText", "commentBy", "tagsText"], "right under Note");
  assert.equal(named(f, "commentText").getAttribute("maxlength"), "140");
  assert.equal(named(f, "commentBy").value, "p-ana", "starts on the plan's Me (Ana, marked as you): nobody has to pick on every save");
  assert.deepEqual(named(f, "commentBy").querySelectorAll("option").map((o) => textIn(o)), ["Ana", "Bo"], "the one picked first, so the fold does not open for it");
  assert.match(textIn(more), /For the others in the household to read\. It keeps who wrote it and the day\. Up to 140 letters\./, "the 140 is said, not a silent stop");
  // no adults (the sample plan), or a new line: no comment boxes, the form as it was
  assert.equal(named(openRow(await ledgerPage(samplePlan()), "Kroger", "86.40"), "commentText"), null);
  const r = await ledgerPage(couple());
  r.root.querySelectorAll("button").find((b) => textIn(b) === "Add a transaction by hand").click();
  assert.equal(named(r.root.querySelector("form"), "commentText"), null, "a new line: the note is yours");
  // a line with a comment opens its fold with it, said who and when
  const p = couple(); p.transactions.find((t) => t.id === "t4").comment = said58;
  const g = openRow(await ledgerPage(p), "Kroger", "86.40");
  assert.ok(g.querySelector(".form-more").hasAttribute("open"));
  assert.equal(named(g, "commentText").value, "What was this?"); assert.equal(named(g, "commentBy").value, "p-bo");
  assert.match(textIn(g), /Bo wrote this on Nov 12\. Clear the box to remove it\./);
});

test("item 58 on the page: Save adds the comment (today's day, who wrote it), the row shows it under the note, the green line says so with Undo", async () => {
  await wait700();
  const r = await ledgerPage(couple());
  const f = openRow(r, "Kroger", "86.40");
  named(f, "commentText").value = "  What was   this? "; named(f, "commentBy").value = "p-bo";
  f.dispatch("submit");
  assert.equal(r.saved.length, 1, "one save");
  const t = r.saved[0].transactions.find((x) => x.id === "t4");
  assert.deepEqual(t.comment, { text: "What was this?", by: "p-bo", on: TODAY58 });
  assert.equal(t.amount, -86.4); assert.equal(t.category, "groceries"); assert.equal(t.key, txKey(t), "the rest of the line as it was");
  const r2 = await ledgerPage(r.saved[0]);
  const ok = r2.root.querySelectorAll(".notice.ok");
  assert.deepEqual(ok.map((n) => textIn(n.firstChild ?? n)), ["Saved Kroger: $86.40 out, Groceries. Bo's comment was added."]);
  assert.ok(ok[0].querySelectorAll("button").some((b) => textIn(b) === "Undo"), "with Undo");
  const row = rowsOf(r2.root).find((l) => textIn(l).includes("Kroger") && textIn(l).includes("86.40"));
  assert.match(textIn(row), /Bo wrote on Nov 13: “What was this\?”/);
  const lines = row.querySelectorAll(".d").map((d) => textIn(d));
  assert.equal(lines.length, 2, "one more grey line, under the note's"); assert.equal(lines[1], "Bo wrote on Nov 13: “What was this?”");
  // a row without a comment draws as before: one grey line
  assert.equal(rowsOf(r2.root).find((l) => textIn(l).includes("Shell")).querySelectorAll(".d").length, 1);
});

test("item 58 on the page (P1): a first comment saves at the first try, under the plan's Me; a comment kept without a writer asks who before new words", async () => {
  await wait700();
  writer.forget();
  const r = await ledgerPage(couple());
  const f = openRow(r, "Kroger", "86.40");
  named(f, "commentText").value = "What was this?";   // Who is writing not touched
  f.dispatch("submit");
  assert.equal(r.saved.length, 1, "saved at the first try");
  assert.deepEqual(r.saved[0].transactions.find((x) => x.id === "t4").comment, { text: "What was this?", by: "p-ana", on: TODAY58 });
  assert.match(textIn((await ledgerPage(r.saved[0])).root.querySelectorAll(".notice.ok")[0]), /Ana's comment was added\./, "the green line names who wrote it");
  // a comment kept without a writer (an older or hand-made plan): its line saves as it is; new words need someone picked
  await wait700();
  const p = couple(); p.transactions.find((t) => t.id === "t4").comment = { text: "Ok", on: "2026-11-01" };
  const r2 = await ledgerPage(p);
  const g = openRow(r2, "Kroger", "86.40");
  assert.equal(named(g, "commentBy").value, ""); assert.equal(textIn(named(g, "commentBy").querySelectorAll("option")[0]), PICK_LABEL);
  g.dispatch("submit");
  assert.equal(r2.saved.length, 1, "nothing changed in it: saved as before");
  assert.deepEqual(r2.saved[0].transactions.find((x) => x.id === "t4").comment, { text: "Ok", on: "2026-11-01" });
  await wait700();
  const r3 = await ledgerPage(p);
  const h = openRow(r3, "Kroger", "86.40");
  named(h, "commentText").value = "What was this?";
  h.dispatch("submit");
  assert.equal(r3.saved.length, 0, "new words with no one picked are held at the box");
});

test("item 58 on the page: clearing the box removes the comment, said in green with Undo; a save that touches no comment is as before (no Undo)", async () => {
  await wait700();
  const p = couple(); p.transactions.find((t) => t.id === "t4").comment = said58;
  const r = await ledgerPage(p);
  const f = openRow(r, "Kroger", "86.40");
  named(f, "commentText").value = "";
  f.dispatch("submit");
  assert.equal("comment" in r.saved[0].transactions.find((x) => x.id === "t4"), false);
  const ok = (await ledgerPage(r.saved[0])).root.querySelectorAll(".notice.ok");
  assert.equal(textIn(ok[0].firstChild ?? ok[0]), "Saved Kroger: $86.40 out, Groceries. Bo's comment was removed.");
  assert.ok(ok[0].querySelectorAll("button").some((b) => textIn(b) === "Undo"));
  await wait700();
  const r3 = await ledgerPage(p);
  const g = openRow(r3, "Kroger", "86.40");
  named(g, "note").value = "party";
  g.dispatch("submit");
  assert.deepEqual(r3.saved[0].transactions.find((x) => x.id === "t4").comment, said58, "the comment kept as it was, its day too");
  const ok3 = (await ledgerPage(r3.saved[0])).root.querySelectorAll(".notice.ok");
  assert.deepEqual(ok3.map((n) => textIn(n)), ["Saved Kroger: $86.40 out, Groceries."], "the green line of before, no Undo");
});

/** The page with a store that keeps what it is given (Undo needs one), drawn again after each save as the shell does. */
async function livePage(plan0) {
  const { FakeElement } = await import("../../../qa/fixtures/fake-dom.mjs");
  const ui = await import("../../../core/ui/dom.js"), fmt = await import("../../../core/format.js"), { migrate } = await import("../../../core/schema/migrate.js");
  const { render } = await import("./view.js");
  const s = { p: migrate(structuredClone(plan0)), saved: [] };
  const store = { get: () => s.p, update: (fn) => { const d = structuredClone(s.p); fn(d); s.p = d; s.saved.push(d); } };
  s.draw = () => { s.root = new FakeElement("main"); render(s.root, { ui, fmt: { ...fmt, today: () => TODAY58 }, plan: s.p, route: { rest: [], query: {} }, store }); return s; };
  return s.draw();
}

test("item 58 on the page: Undo puts the line back as it was before that save, and says so", async () => {
  await wait700();
  const s = await livePage(couple());
  const before = JSON.stringify(s.p.transactions.find((x) => x.id === "t4"));
  const f = openRow(s, "Kroger", "86.40");
  named(f, "commentText").value = "What was this?"; named(f, "commentBy").value = "p-ana"; named(f, "category").value = "dining";
  f.dispatch("submit");
  assert.equal(s.p.transactions.find((x) => x.id === "t4").comment.by, "p-ana");
  s.draw();
  const undo = s.root.querySelectorAll(".notice.ok")[0].querySelectorAll("button").find((b) => textIn(b) === "Undo");
  undo.click();
  assert.equal(JSON.stringify(s.p.transactions.find((x) => x.id === "t4")), before, "the comment and the category of that save, both back");
  s.draw();
  assert.deepEqual(s.root.querySelectorAll(".notice.ok").map((n) => textIn(n)), ["Undone. Kroger is back as it was before this save."]);
});

test("item 58 on the page: Only lines with a comment waits shut in Showing, only while there are comments and the list is long; S11 nothing else opens", async () => {
  const none = await ledgerPage(couple());
  assert.equal(none.root.querySelector('[name="commented"]'), null, "no comment yet: no tick");
  const p = couple(); p.transactions.find((t) => t.id === "t4").comment = said58; p.transactions.find((t) => t.id === "t2").comment = { ...said58, text: "Ok" };
  const r = await ledgerPage(p);
  const showing = r.root.querySelectorAll("details").find((d) => /lg-show/.test(d.getAttribute("class")));
  assert.equal(showing.hasAttribute("open"), false, "Showing stays shut: the first view is as it was");
  const tick = r.root.querySelector('[name="commented"]');
  assert.ok(tick && showing.querySelectorAll("input").includes(tick), "inside Showing");
  assert.match(textIn(tick.closest("label")), /^Only lines with a comment \(2\)$/);
  assert.equal(r.root.querySelectorAll("details").filter((d) => d.hasAttribute("open")).length, 0);
  tick.checked = true; tick.dispatch("change");
  assert.equal(rowsOf(r.root).length, 2, "the two lines with a comment");
  const shown = r.root.querySelectorAll("details").find((d) => /lg-show/.test(d.getAttribute("class")));
  assert.match(textIn(shown.querySelector("summary")), /all months · all accounts · all categories · with a comment only/);
  assert.equal(shown.hasAttribute("open"), true, "a filter set keeps Showing open, as the others do");
  assert.equal(r.saved.length, 0, "the tick writes nothing");
  // the comments gone (or a short list): no tick, and the filter is off by itself
  const short = couple(); short.transactions = short.transactions.slice(0, LONG_LIST); short.transactions[0].comment = said58;
  const r2 = await ledgerPage(short);
  assert.equal(r2.root.querySelector('[name="commented"]'), null, "six lines or fewer: no tick");
  assert.equal(rowsOf(r2.root).length, LONG_LIST, "and every line listed");
});

// ---- item 58, after the critics (u2 fix): who wrote it, a comment that can always be cleared, days and words read with care
const sam2 = () => { const p = couple(); p.household.people = [{ id: "p1", name: "Sam" }, { id: "p2", name: "" }, { id: "p3", name: "Kid", role: "dependent" }]; return p; };

test("item 58 (M1): an unnamed adult is named as Who is writing lists them, in every sentence (never 'You' for someone else)", () => {
  const p = sam2(), c = { text: "hi", by: "p2", on: "2025-03-01" };
  assert.deepEqual(writers(p), [{ value: "p1", label: "Sam" }, { value: "p2", label: "Person 2" }]);
  assert.equal(commentWords({ comment: c }, p, { today: TODAY58 }), "Person 2 wrote on Mar 1, 2025: “hi”");
  assert.equal(commentHelp({ comment: c }, p, { today: TODAY58 }), "Person 2 wrote this on Mar 1, 2025. Clear the box to remove it.");
  assert.equal(commentSaid(null, c, p), "Person 2's comment was added.");
  assert.equal(commentSaid(c, null, p), "Person 2's comment was removed.");
  // the adult marked as you keeps "Me" (and "You wrote") wherever they sit in the list; Get started's own names as before
  const q = couple(); q.household.people = [{ id: "a", name: "", role: "partner" }, { id: "b", name: "", role: "self" }];
  assert.deepEqual(writers(q), [{ value: "a", label: "Person 1" }, { value: "b", label: "Me" }]);
  assert.equal(commentWords({ comment: { text: "x", by: "a" } }, q), "Person 1 wrote: “x”");
  assert.equal(commentWords({ comment: { text: "x", by: "b" } }, q), "You wrote: “x”");
  const me = couple(); me.household.people = [{ id: "me", name: "Me", role: "self" }, { id: "sp", name: "My spouse", role: "partner" }];
  assert.equal(commentWords({ comment: { text: "x", by: "sp" } }, me), "Your spouse wrote: “x”");
  // someone who is now a child in the plan is not among the writers: "Someone", as for a person no longer in the plan
  assert.equal(commentWords({ comment: { text: "x", by: "p3" } }, p), "Someone wrote: “x”");
});

test("item 58 (M4, M5): a day that does not exist is no day, and words that are not text are no comment", () => {
  for (const bad of ["2026-13-45", "0000-00-00", "2026-02-30", "2026-00-10", "0999-01-01", "2026-1-5", 20261101, null]) {
    assert.equal(realDay(bad), false, String(bad));
    assert.equal(commentOf({ comment: { text: "hi", by: "p-bo", on: bad } }).on, null, String(bad));
    assert.equal(dayWords(bad, TODAY58), "", String(bad));
    assert.equal(commentWords({ comment: { text: "hi", by: "p-bo", on: bad } }, couple(), { today: TODAY58 }), "Bo wrote: “hi”", String(bad));
  }
  for (const good of ["2026-11-13", "2024-02-29", "1999-12-31"]) assert.equal(realDay(good), true, good);
  assert.equal(realDay("2025-02-29"), false, "not a leap year");
  for (const text of [{}, [], 123, true, null]) assert.equal(commentOf({ comment: { text, by: "p-bo", on: "2026-11-12" } }), null, JSON.stringify(text));
  assert.equal(commentWords({ comment: { text: {} } }, couple()), "");
  // a save never keeps a day that does not exist: the comment's own day, else none
  assert.deepEqual(nextComment(null, { text: "x", by: "p-bo" }, { today: "2026-13-45", plan: couple() }), { comment: { text: "x", by: "p-bo", on: null } });
});

test("item 58 (P1): Who is writing starts on whoever last wrote on this phone, else the plan's Me, else the first adult; a comment's own writer first", () => {
  const p = couple();
  assert.deepEqual(writerChoices(p, { id: "t4" }), { options: [{ value: "p-ana", label: "Ana" }, { value: "p-bo", label: "Bo" }], value: "p-ana" }, "the plan's Me");
  assert.deepEqual(writerChoices(p, { id: "t4" }, { last: "p-bo" }), { options: [{ value: "p-bo", label: "Bo" }, { value: "p-ana", label: "Ana" }], value: "p-bo" }, "this phone last wrote as Bo");
  assert.equal(writerChoices(p, { id: "t4" }, { last: "p-cy" }).value, "p-ana", "a child is never picked");
  assert.equal(writerChoices(p, { id: "t4" }, { last: "gone" }).value, "p-ana", "someone no longer in the plan is not picked");
  assert.equal(writerChoices(sam2(), { id: "t4" }).value, "p1", "no one marked as you: the first adult");
  const withBo = { id: "t4", comment: said58 };
  assert.deepEqual(writerChoices(p, withBo, { last: "p-ana" }), { options: [{ value: "p-bo", label: "Bo" }, { value: "p-ana", label: "Ana" }], value: "p-bo" }, "the comment's writer, so a save that leaves it keeps it");
  assert.deepEqual(writerChoices(p, { id: "t4", comment: { ...said58, by: "gone" } }), { options: [{ value: "gone", label: GONE_LABEL }, { value: "p-ana", label: "Ana" }, { value: "p-bo", label: "Bo" }], value: "gone" });
  assert.deepEqual(writerChoices(p, { id: "t4", comment: { text: "Ok" } }).options[0], { value: "", label: PICK_LABEL });
  assert.equal(GONE_LABEL, "Someone no longer in the plan"); assert.equal(PICK_LABEL, "Pick who is writing...");
});

test("item 58 (P1): this phone remembers who last wrote, in its own key (the sandbox's twin in the sandbox); a broken value is nothing; Erase forgets it", () => {
  const disk = new Map(), was = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k) => (disk.has(k) ? disk.get(k) : null), setItem: (k, v) => { disk.set(k, String(v)); }, removeItem: (k) => { disk.delete(k); } } });
  try {
    assert.equal(WRITER_KEY, "planner.writer");
    writer._reset(); assert.equal(writer.last, null, "a new phone: nothing kept");
    writer.set("p-bo");
    assert.deepEqual(JSON.parse(disk.get("planner.writer")), { fmt: 1, by: "p-bo" }, "an id, never a name");
    writer._reset(); assert.equal(writer.last, "p-bo", "read back after a reload");
    for (const raw of ["{", "null", "[]", '"p-bo"', '{"by":"p-bo"}', '{"fmt":2,"by":"p-bo"}', '{"fmt":1,"by":7}', '{"fmt":1,"by":""}']) { disk.set("planner.writer", raw); writer._reset(); assert.equal(writer.last, null, raw); }
    writer.set("p-ana"); forgetWriter();
    assert.equal(disk.has("planner.writer"), false); assert.equal(writer.last, null);
  } finally {
    if (was) Object.defineProperty(globalThis, "localStorage", was); else delete globalThis.localStorage;
    writer._reset(); writer.forget();
  }
});

test("item 58 (P1): on the page, Who is writing starts on the person this phone last wrote as; the fold stays shut for it", async () => {
  await wait700();
  writer.forget();
  const r = await ledgerPage(couple());
  const f = openRow(r, "Kroger", "86.40");
  named(f, "commentText").value = "Party food"; named(f, "commentBy").value = "p-bo";
  f.dispatch("submit");
  assert.equal(writer.last, "p-bo", "remembered on this phone");
  await wait700();
  const g = openRow(await ledgerPage(r.saved[0]), "Shell");
  assert.equal(named(g, "commentBy").value, "p-bo");
  assert.equal(g.querySelector(".form-more").hasAttribute("open"), false, "More details stays shut: nothing on this line to show");
  // a save that only removes a comment does not change who this phone remembers
  writer.set("p-ana");
  const p = couple(); p.transactions.find((t) => t.id === "t4").comment = said58;
  await wait700();
  const r2 = await ledgerPage(p);
  const h = openRow(r2, "Kroger", "86.40");
  named(h, "commentText").value = "";
  h.dispatch("submit");
  assert.equal(r2.saved.length, 1); assert.equal(writer.last, "p-ana");
  writer.forget();
});

test("item 58 (M3): with one adult left, a comment the other wrote can still be changed or cleared; with none, no boxes as before", async () => {
  const one = (p = couple()) => { p.household.people = p.household.people.filter((x) => x.id !== "p-bo"); return p; };
  const p = one(); p.transactions.find((t) => t.id === "t4").comment = said58;
  assert.equal(commentsOffered(p), false);
  assert.equal(commentsOn(p, p.transactions.find((t) => t.id === "t4")), true, "the line with a comment");
  assert.equal(commentsOn(p, p.transactions.find((t) => t.id !== "t4")), false, "the others: the note is enough");
  assert.equal(commentsOn(p, { comment: said58 }), false, "a line being typed has no comment boxes");
  await wait700();
  const r = await ledgerPage(p);
  const f = openRow(r, "Kroger", "86.40");
  assert.equal(named(f, "commentText").value, "What was this?");
  assert.deepEqual(named(f, "commentBy").querySelectorAll("option").map((o) => textIn(o)), [GONE_LABEL, "Ana"]);
  assert.match(textIn(f), /Someone wrote this on Nov 12\. Clear the box to remove it\./);
  named(f, "commentText").value = "";
  f.dispatch("submit");
  assert.equal("comment" in r.saved[0].transactions.find((x) => x.id === "t4"), false, "cleared");
  assert.match(textIn((await ledgerPage(r.saved[0])).root.querySelectorAll(".notice.ok")[0]), /The comment was removed\./);
  // another line on the one-adult plan: no comment boxes, the form as it was
  await wait700();
  assert.equal(named(openRow(await ledgerPage(p), "Shell"), "commentText"), null);
});

test("item 58: Settings' Erase the copy on this device also forgets who last wrote a comment here", async () => {
  const fs = await import("node:fs");
  const view = fs.readFileSync(new URL("../../system/settings/view.js", import.meta.url), "utf8");
  assert.match(view, /forgetWriter\(\);[^\n]*\n\s*forgetTalk\(\);/);
  assert.match(view, /import \{ forgetWriter \} from "\.\.\/\.\.\/transactions\/ledger\/writer\.js";/);
});
