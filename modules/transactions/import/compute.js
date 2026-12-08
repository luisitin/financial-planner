// modules/transactions/import/compute.js -- PURE. Turn a bank's CSV into transactions:
// find which column is the date, the description and the amount (or debit/credit), read
// dates and money in the formats banks use, drop lines already on file, and apply the rules.
// An OFX / QFX / QBO file (the "Quicken" or "QuickBooks" download, 2026-11-11) needs no columns: core/ofx.js reads it and
// prepareOfx feeds its lines to prepareRows, its FITIDs to the duplicate check and its balance to a one-tap offer.
// A Quicken QIF file and a European bank's CAMT.053 statement (gap list, next 60, item 43, 2026-11-14) are read by qif.js and
// camt.js into the same shape and go the same way (prepareQif, prepareCamt; prepareStatement picks by what the file holds).
// The view only reads the file and shows the preview; everything decidable is here.
import { parseCsv } from "../../../core/csv.js";
import { isOfx, parseOfx, decodeOfx } from "../../../core/ofx.js";
import { isQif, parseQif, qifDate } from "./qif.js";
import { isCamt, parseCamt } from "./camt.js";
import { clearGuess, guessAt, markGuess } from "../../../core/estimate/ledger.js";
import { saveBalance } from "../../balance/accounts/compute.js";
import { keepOnFile } from "../../balance/update/compute.js";
import { isValidDate, isoOf } from "../../../core/math/dates.js";
import { applyRules, prettyPayee } from "../rules/compute.js";
import { txKey, coverageByAccount, usualInDays, usualWords } from "../ledger/compute.js";
import { isLiability, countedBalance } from "../../balance/net-worth/compute.js";
import { isWorked, workedOf, toBalance } from "../../balance/net-worth/worked.js";
import { matchHeaders, pickAccount, fileCategories, mergeSplits, profileFor, undoCategories, accountKey, addKindFor, tidyName, plainName, APP_ACCOUNT_TYPES, categoryByName, norm } from "./formats.js";
import { cleanTags, splitsOf, mainCategory, centsOf } from "../splits.js";
// the account's usual payments due in some days: one test, in the ledger, for its holes, this page's warning and the Monthly
// review's "nothing happened" button (re-check 4, 2026-11-02)
export { usualInDays };
// another app's file (gap #33): what importProfiles keeps, Undo's categories, and the helpers the page reads
export { profileFor, undoCategories, accountKey, addKindFor, tidyName, plainName, APP_ACCOUNT_TYPES };
// a Quicken QIF file and a CAMT.053 statement (item 43): their readers, for the page and the tests
export { isQif, parseQif, isCamt, parseCamt };

// ---------------------------------------------------------------- detection
const H = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const DATE_NAMES = ["date", "posted", "posting date", "transaction date", "trans date", "post date", "datum", "fecha", "booking date", "value date"];
const DESC_NAMES = ["description", "memo", "payee", "name", "merchant", "details", "transaction", "narrative", "text", "concepto", "beschreibung", "original description"];
const AMOUNT_NAMES = ["amount", "transaction amount", "betrag", "importe", "value", "sum"];
const DEBIT_NAMES = ["debit", "withdrawal", "withdrawals", "money out", "paid out", "charge", "outflow", "spent"];
const CREDIT_NAMES = ["credit", "deposit", "deposits", "money in", "paid in", "inflow", "received"];
const TYPE_NAMES = ["type", "transaction type", "debit credit", "dr cr", "cr dr", "details"];
const TYPE_WORD = /^(debit|credit|dr|cr|d|c|withdrawal|deposit|debit card|ach|check|fee|payment|purchase)$/i;
const scoreName = (h, names) => { const x = H(h); return names.some((n) => x === n) ? 3 : names.some((n) => x.includes(n)) ? 2 : 0; };

/** The share of sample cells that read as a date / a money amount. */
const sampleScore = (rows, i, fn) => { const cells = rows.slice(0, 25).map((r) => r[i]).filter((c) => c !== undefined && c !== ""); return cells.length ? cells.filter((c) => fn(c) !== null).length / cells.length : 0; };
/** A column of a few repeated words (DEBIT / CREDIT) is a type column, never a description. */
const looksLikeType = (rows, i) => { const cells = rows.slice(0, 50).map((r) => String(r[i] ?? "").trim()).filter(Boolean); if (cells.length < 2) return false; const distinct = new Set(cells.map((c) => c.toLowerCase())).size; return cells.every((c) => TYPE_WORD.test(c)) || (cells.length >= 5 && distinct / cells.length < 0.3 && cells.every((c) => c.length <= 12 && !/\d/.test(c))); };

/** Some banks (Wells Fargo) export no header row. If the "header" has a date and an amount in it, it is data. */
export function parseBankCsv(text) {
  const parsed = parseCsv(text);
  const h = parsed.headers;
  if (h.length >= 2 && h.some((c) => parseDate(c) !== null) && h.some((c) => parseAmount(c) !== null && parseDate(c) === null)) {
    return { ...parsed, headers: h.map((_, i) => `Column ${i + 1}`), rows: [h, ...parsed.rows], headerless: true };
  }
  return { ...parsed, headerless: false };
}

/**
 * looksLikeBankFile(parsed) -> boolean. Text with at least one line that has a date in one cell and an amount in another
 * (either date order) could be a bank file, even when its column names are not recognised (then the person picks the
 * columns). Anything else ("hello world", a sentence, an empty paste) is said to be no bank file instead of being answered
 * with column pickers and tiles of 0 (stress test T6, 2026-11-11).
 */
export function looksLikeBankFile(parsed) {
  for (const r of (parsed?.rows ?? []).slice(0, 50)) {
    const cells = (r ?? []).map((c) => String(c ?? "").trim()).filter(Boolean);
    const dateAt = cells.findIndex((c) => parseDate(c, "MDY") !== null || parseDate(c, "DMY") !== null);
    if (dateAt >= 0 && cells.some((c, i) => i !== dateAt && /\d/.test(c) && parseAmount(c) !== null && parseDate(c) === null)) return true;
  }
  return false;
}

/**
 * detectMapping(headers, rows) -> { date, payee, amount, debit, credit, type, dateOrder }
 * Column indexes (or null). `amount` is a single signed column; `debit`/`credit` are the
 * two-column style; `type` is a DEBIT/CREDIT column that gives the sign to a positive amount.
 */
export function detectMapping(headers, rows) {
  const best = (names, fn, exclude = []) => {
    let top = { i: null, s: 0 };
    headers.forEach((h, i) => { if (exclude.includes(i)) return; const s = scoreName(h, names) + (fn ? sampleScore(rows, i, fn) : 0); if (s > top.s) top = { i, s }; });
    return top.s >= 1 ? top.i : null;
  };
  const date = best(DATE_NAMES, (c) => parseDate(c));
  const debit = best(DEBIT_NAMES, null, [date]);
  const credit = best(CREDIT_NAMES, null, [date, debit]);
  const amount = debit !== null && credit !== null ? null : best(AMOUNT_NAMES, (c) => parseAmount(c), [date, debit, credit]);
  const typeCols = headers.map((_, i) => i).filter((i) => ![date, debit, credit, amount].includes(i) && looksLikeType(rows, i));
  let type = best(TYPE_NAMES, null, [date, debit, credit, amount]);   // a named type column, else the first that looks like one
  if (type === null && typeCols.length) type = typeCols[0];
  // a signed amount column (any negative value) already says which way the money went: ignore the type column then
  if (type !== null && amount !== null && rows.some((r) => (parseAmount(r[amount]) ?? 0) < 0)) type = null;
  const taken = [date, debit, credit, amount, type, ...typeCols];
  const payee = best(DESC_NAMES, null, taken) ?? headers.findIndex((h, i) => !taken.includes(i) && sampleScore(rows, i, (c) => /[a-z]{3}/i.test(c) ? c : null) > 0.8);
  return { date, payee: payee >= 0 ? payee : null, amount, debit, credit, type, dateOrder: guessDateOrder(rows.map((r) => r[date])) };
}
/**
 * fileCurrency(parsed) -> "EUR" | "USD" | ... | null: the currency a file names in a column headed Currency (Währung,
 * Moneda, Devise, Valuta, Divisa, Ccy) whose cells are three-letter codes; with several, the first that is not USD.
 * Kept on the import record (importRecord), so a plan holding lines in another currency gets no U.S. guesses
 * (core/estimate applies; guesses spec 4.8). null when no column names one.
 */
const CURRENCY_NAMES = /^(currency|currency code|iso currency|curr|ccy|w(a|ä|ae)hrung|moneda|devise|valuta|divisa)$/i;
export function fileCurrency(parsed) {
  const i = (parsed?.headers ?? []).findIndex((h) => CURRENCY_NAMES.test(String(h ?? "").replace(/^\uFEFF/, "").trim()));
  if (i < 0) return null;
  const cells = (parsed.rows ?? []).map((r) => String(r?.[i] ?? "").trim()).filter(Boolean);
  if (!cells.length || !cells.every((c) => /^[A-Za-z]{3}$/.test(c))) return null;
  const codes = [...new Set(cells.map((c) => c.toUpperCase()))];
  return codes.find((c) => c !== "USD") ?? codes[0];
}
/**
 * importRecord(prep, { id, at, accountId, fileName, checkedOnly, balance }) -> the `imports[]` record the page writes for a
 * file: { id, at, accountId, fileName, rows, added, skipped, bad, from, to, currency?, balance? }. checkedOnly: nothing was
 * added, the file only counts its days as checked. `currency` only when the file names one (fileCurrency). `balance`: what
 * setBalanceFromFile returned when the import also set the account's balance, so Undo can put the old figure back.
 */
export function importRecord(prep, { id, at, accountId, fileName, checkedOnly = false, balance = null }) {
  // another app's file (gap #33): `rows` counts this account's rows, `categories` the categories the import added (Undo
  // takes off the ones nothing uses any more)
  const added = !checkedOnly && prep.format ? (prep.newCategories ?? []).map((c) => c.id) : [];
  return {
    id, at, accountId, fileName: STATEMENT_KINDS.includes(prep.kind) ? safeFileName(fileName, prep.fileAccounts.map((a) => a.last4)) : fileName, rows: prep.rowsIn ?? prep.parsed.rows.length, added: checkedOnly ? 0 : prep.add.length, skipped: prep.skip.length, bad: checkedOnly ? 0 : prep.bad.length,
    from: prep.fileFrom, to: prep.fileTo, ...(prep.currency ? { currency: prep.currency } : {}), ...(balance ? { balance } : {}), ...(added.length ? { categories: added } : {}),
  };
}
/** "MDY" or "DMY" from a column of dates: if any first number is > 12 it is a day. */
export function guessDateOrder(samples) {
  for (const s of samples ?? []) { const m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-]\d{2,4}/.exec(String(s ?? "").trim()); if (m) { if (Number(m[1]) > 12) return "DMY"; if (Number(m[2]) > 12) return "MDY"; } }
  return "MDY";
}

// ---------------------------------------------------------------- values
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
/** Read a date cell into "YYYY-MM-DD"; null if it is not a date. `order` is MDY (US) or DMY. */
export function parseDate(cell, order = "MDY") {
  const s = String(cell ?? "").trim();
  let m;
  if ((m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(s))) return check(+m[1], +m[2], +m[3]);
  if ((m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/.exec(s))) { const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]); return order === "DMY" ? check(y, +m[2], +m[1]) : check(y, +m[1], +m[2]); }
  if ((m = /^(\d{1,2})\s+([a-z]{3,9})\.?,?\s+(\d{4})/i.exec(s)) && MONTHS[m[2].slice(0, 3).toLowerCase()]) return check(+m[3], MONTHS[m[2].slice(0, 3).toLowerCase()], +m[1]);
  if ((m = /^([a-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})/i.exec(s)) && MONTHS[m[1].slice(0, 3).toLowerCase()]) return check(+m[3], MONTHS[m[1].slice(0, 3).toLowerCase()], +m[2]);
  if ((m = /^(\d{4})(\d{2})(\d{2})$/.exec(s))) return check(+m[1], +m[2], +m[3]);
  return null;
}
const check = (y, mo, d) => { const iso = isoOf(y, mo, d); return y >= 1970 && y <= 2100 && isValidDate(iso) && iso === `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}` ? iso : null; };
/** Read a money cell: "$1,234.56", "-12.00", "(12.00)" (negative), "12,34" (European), "1.234,56". null if empty or not a number.
 * Commas every three digits with no point ("1,234", "$12,500", "-1,234,567") are thousands (2026-11-14): money has two
 * decimals, so a comma before three digits is never the cents; a comma before one or two ("12,5", "12,34") still is. */
export function parseAmount(cell) {
  let s = String(cell ?? "").trim();
  if (!s) return null;
  if (/^[^\d.,]*[1-9]\d{0,2}(,\d{3})+[^\d.,]*$/.test(s)) s = s.replace(/,/g, "");
  let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (/^-/.test(s) || /-$/.test(s)) { neg = !neg; s = s.replace(/^-|-$/g, ""); }
  if (/^\+/.test(s)) s = s.slice(1);
  s = s.replace(/[^\d.,]/g, "");
  if (!s) return null;
  const lastDot = s.lastIndexOf("."), lastComma = s.lastIndexOf(",");
  if (lastComma > lastDot) s = s.replace(/\./g, "").replace(",", ".");   // 1.234,56 or 12,34
  else s = s.replace(/,/g, "");
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return neg ? -n : n;
}
const isDebitWord = (v) => /^(d|dr|db|debit|withdrawal|withdraw|payment|purchase|charge|out|sent|wd|w)\b/i.test(String(v ?? "").trim()) && !/^dep/i.test(String(v ?? "").trim());

/**
 * rowsToTransactions(parsed, mapping, { accountId, importId, flipSign }) -> { txs, bad: [{ row, why }] }
 * Sign convention of the plan: money in positive, money out negative. A single amount column is
 * taken as signed, unless a type column says debit; `flipSign` reverses everything (some card
 * exports list charges as positive).
 */
export function rowsToTransactions(parsed, mapping, { accountId, importId = "", flipSign = false } = {}) {
  const txs = [], bad = [];
  parsed.rows.forEach((r, n) => {
    const date = mapping.date === null ? null : parseDate(r[mapping.date], mapping.dateOrder);
    let amount = null;
    if (mapping.amount !== null && mapping.amount !== undefined) {
      amount = parseAmount(r[mapping.amount]);
      if (amount !== null && mapping.type !== null && mapping.type !== undefined && isDebitWord(r[mapping.type]) && amount > 0) amount = -amount;
    } else {
      const dr = mapping.debit !== null ? parseAmount(r[mapping.debit]) : null, cr = mapping.credit !== null ? parseAmount(r[mapping.credit]) : null;
      if (dr !== null && dr !== 0) amount = -Math.abs(dr); else if (cr !== null) amount = Math.abs(cr); else if (dr === 0) amount = 0;
    }
    if (flipSign && amount !== null) amount = -amount;
    const raw = mapping.payee === null ? "" : String(r[mapping.payee] ?? "").trim();
    if (!date) { bad.push({ row: n + 1, why: "no date" }); return; }
    if (amount === null) { bad.push({ row: n + 1, why: "no amount" }); return; }
    const t = { id: `${importId || "csv"}-${n + 1}`, date, amount: Math.round(amount * 100) / 100, payee: prettyPayee(raw) || "(no description)", rawPayee: raw, accountId, category: "", tags: [], note: "", importId };
    t.key = txKey(t);
    txs.push(t);
  });
  return { txs, bad };
}
/**
 * Split incoming transactions into ones to add and ones already on file.
 * A line with no bank id (a CSV's) is checked by key, as a count (2026-11-14; before, a second identical line in the same
 * file was dropped): each line on file with that key stands for one incoming line, so two $2.90 subway fares on one day
 * both come in when the plan holds none, one when it holds one, and none when the same file is brought in again.
 * A line with the bank's own id (`extId`, from an OFX file's FITID; 2026-11-11) goes through three checks, each line on file
 * standing for one incoming line at most:
 *   1. the id, within its account: the same id with the same amount and a day within ID_DAYS is the same line. The same
 *      id with another amount or another day is NOT (some banks repeat an id, or build it from the day): that line comes
 *      in and its id is not kept, so it cannot hide a later line.
 *   2. the key, as a count: the plan already holds a line with this key that no incoming line has claimed (the same lines
 *      downloaded again with new ids; a CSV of the same days). Two $4.50 coffees in one file both come in when the plan
 *      holds none, and one of them when it holds one.
 *   3. a cut name: a line on file in that account with the same day and amount whose bank text starts with this one's, or
 *      the other way round (an OFX NAME stops at 32 characters, a CSV's does not; OFX 2.1.1 GenericNameType).
 * A CSV line is checked against OFX lines on file by 3 as well.
 * `counted` (gap #33's YNAB, Monarch and Mint files) changes nothing since 2026-11-14: every file's lines with no bank id are
 * counted that way now. It is still accepted so that its callers read as before.
 */
const ID_DAYS = 5;
export function dedupe(existing, incoming) {
  const cents = (t) => Math.round((Number(t.amount) || 0) * 100);
  const text = (t) => String(t.rawPayee ?? t.payee ?? "").trim().toUpperCase();
  const dayNo = (d) => Math.round(Date.parse(`${String(d ?? "").slice(0, 10)}T00:00:00Z`) / 864e5);
  const near = (a, b) => { const x = dayNo(a), y = dayNo(b); return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= ID_DAYS; };
  const cut = (a, b) => { const [s, l] = a.length <= b.length ? [a, b] : [b, a]; return s.length >= 6 && l.startsWith(s); };
  const byKey = new Map(), byId = new Map(), byDay = new Map();
  const push = (m, k, v) => (m.get(k) ?? m.set(k, []).get(k)).push(v);
  for (const t of existing ?? []) {
    const k = t.key ?? txKey(t);
    const e = { date: String(t.date ?? "").slice(0, 10), cents: cents(t), text: text(t), hasId: !!t.extId, used: false };
    push(byKey, k, e); push(byDay, `${t.accountId ?? ""}|${e.date}|${e.cents}`, e);
    if (t.extId) push(byId, `${t.accountId ?? ""}|${t.extId}`, e);
  }
  const add = [], skip = [];
  for (const t of incoming) {
    const k = t.key ?? txKey(t), c = cents(t), tx = text(t);
    const sameDay = () => (byDay.get(`${t.accountId ?? ""}|${String(t.date ?? "").slice(0, 10)}|${c}`) ?? []);
    if (!t.extId) {
      const on = (byKey.get(k) ?? []).find((e) => !e.used); if (on) { on.used = true; skip.push(t); continue; }
      const short = sameDay().find((e) => e.hasId && !e.used && cut(e.text, tx));
      if (short) { short.used = true; skip.push(t); continue; }
      add.push(t);
      continue;
    }
    const id = `${t.accountId ?? ""}|${t.extId}`, withId = byId.get(id) ?? [];
    const same = withId.find((e) => !e.used && e.cents === c && near(e.date, t.date));
    if (same) { same.used = true; skip.push(t); continue; }
    const held = (byKey.get(k) ?? []).find((e) => !e.used) ?? sameDay().find((e) => !e.hasId && !e.used && cut(e.text, tx));
    if (held) { held.used = true; skip.push(t); continue; }
    // an id the account already holds for another line is no id: the line comes in without it
    let line = t;
    if (withId.length) { line = { ...t }; delete line.extId; }
    else push(byId, id, { date: String(t.date ?? "").slice(0, 10), cents: c, text: tx, hasId: true, used: false });
    add.push(line);
  }
  return { add, skip };
}
/** A fingerprint of a file's header row, so a saved column mapping can be reused next month. */
export const headerKey = (headers) => headers.map(H).join("|");

/**
 * prepareImport(plan, text, { accountId, mapping?, flipSign?, importId }) -> {
 *   parsed, mapping, headerKey, currency (fileCurrency), txs (after rules), add, skip, bad, dateFrom, dateTo (of what is added), fileFrom, fileTo (the file's
 *   own first and last day), inTotal, outTotal, ruled, elsewhere (alsoOn: another account already has most of these lines) | null,
 *   gap (gapBefore: days between the account's last lines and this file) | null, fills (uncoveredDays: the days of this file the
 *   account's files did not cover; with nothing new to add, the page offers to record the file so those days count as checked),
 *   auto: { mapping, flipSign, bad } (the columns and the sign the file, or the layout saved from an earlier import, works out
 *   with nothing changed by hand, and how many rows they leave unreadable: columnChanges says what a change by hand differs
 *   in, and the page says it when that change leaves more rows unreadable; fix round 3, F4)
 * }
 * The whole import decided in one call; the view shows it and, on confirm, appends `add`.
 */
export function prepareImport(plan, text, { accountId, mapping = null, flipSign = null, importId = "csv", which = null, fileAccount = null, categories = null, formats = true, statements = true } = {}) {
  // an OFX / QFX / QBO file, known by what it holds: no columns to work out (prepareOfx)
  if (isOfx(text)) return prepareOfx(plan, text, { accountId, importId, which });
  // a Quicken QIF file or a CAMT.053 statement (item 43), known by what it holds: the same way. `statements: false` reads any
  // other file the old way (the invariance test compares the two)
  if (statements && isQif(text)) return prepareQif(plan, text, { accountId, importId, which });
  if (statements && isCamt(text)) return prepareCamt(plan, text, { accountId, importId, which });
  const parsed = parseBankCsv(text);
  const key = headerKey(parsed.headers);
  const profile = plan.importProfiles?.[key] ?? null;
  // a YNAB, Monarch or Mint file (gap #33): that app's own columns, accounts and categories (prepareFormat). Every other
  // file, and one of theirs that does not read cleanly, goes on below exactly as before. `formats: false` reads any file
  // the old way (the tests compare the two).
  const fmt = formats ? readFormat(parsed) : null;
  if (fmt) return prepareFormat(plan, parsed, fmt, { key, profile, accountId, mapping, flipSign, importId, fileAccount, categories });
  const autoMap = profile?.mapping ?? detectMapping(parsed.headers, parsed.rows);
  const map = mapping ?? autoMap;
  let flip = flipSign, flipAuto = false;
  if (flip === null || flip === undefined) {
    if (profile && typeof profile.flipSign === "boolean") flip = profile.flipSign;
    else { flip = suggestFlip(plan, accountId, parsed, map); flipAuto = flip; }
  }
  const { txs: rawTxs, bad } = rowsToTransactions(parsed, map, { accountId, importId, flipSign: flip });
  const autoFlip = profile && typeof profile.flipSign === "boolean" ? profile.flipSign : suggestFlip(plan, accountId, parsed, autoMap);
  // (the sign counts as changed only when the box was set by hand: left alone, it follows the columns chosen)
  const flipByHand = flipSign !== null && flipSign !== undefined;
  const mine = { mapping: map, flipSign: flip, flipByHand, auto: { mapping: autoMap, flipSign: autoFlip } };
  const autoBad = columnChanges(mine).length ? rowsToTransactions(parsed, autoMap, { accountId, importId, flipSign: autoFlip }).bad.length : bad.length;
  return { parsed, mapping: map, headerKey: key, flipSign: flip, flipByHand, flipAuto, bad, currency: fileCurrency(parsed), auto: { ...mine.auto, bad: autoBad }, ...finish(plan, rawTxs) };
}
/**
 * columnChanges(prep) -> [{ key, to }]: how a CSV's columns, as chosen now, differ from what the file worked out (prep.auto):
 * key "date", "dateOrder" ("MDY" | "DMY"; none set reads as "MDY"), "payee", "amount" (the signed amount column or the money
 * out / money in pair, one change; `to`: the amount column, or { debit, credit }), "type", or "flip" (`to`: the amounts turned
 * around or not; only when the box was set by hand, `flipByHand`: left alone, the sign follows the columns chosen). Empty
 * when nothing was changed by hand (fix round 3, F4: the columns fold says "changed by you").
 */
export function columnChanges(prep) {
  const m = prep?.mapping, a = prep?.auto?.mapping;
  if (!m || !a) return [];
  const v = (x, k) => (k === "dateOrder" ? x[k] ?? "MDY" : x[k] ?? null);
  const out = ["date", "dateOrder", "payee", "type"].filter((k) => v(m, k) !== v(a, k)).map((k) => ({ key: k, to: v(m, k) }));
  if (["amount", "debit", "credit"].some((k) => v(m, k) !== v(a, k))) out.push({ key: "amount", to: v(m, "amount") ?? { debit: v(m, "debit"), credit: v(m, "credit") } });
  if (prep.flipByHand && !!prep.flipSign !== !!prep.auto.flipSign) out.push({ key: "flip", to: !!prep.flipSign });
  return out;
}

// ---------------------------------------------------------------- another app's file: YNAB, Monarch, Mint (gap #33)
// The sentences the page writes for one, each written out for every case (tests read every one).
const linesOf = (n) => `${n} transaction${n === 1 ? "" : "s"}`;
/**
 * formatSaid({ added, kept, app, from, to, next, needCat }) -> the green line after an app's file (or one of its accounts) is
 * brought in: "Added 120 transactions from register.csv to Chase checking." then how many kept the app's category (none:
 * nothing said; all; some), then the next of the file's accounts when there is one (the page stays on the file, in its
 * memory only: leaving or reloading the page drops it, and the person is told), else how many still need a category.
 */
export function formatSaid({ added, kept = 0, app, from, to, next = null, needCat = 0 }) {
  let s = `Added ${linesOf(added)} from ${from} to ${to}.`;
  if (kept > 0 && kept >= added) s += added === 1 ? ` It kept its ${app} category.` : ` All of them kept their ${app} category.`;
  else if (kept > 0) s += ` ${kept} of them kept ${kept === 1 ? "its" : "their"} ${app} category.`;
  if (next) s += ` Next in this file: ${next.name ? `“${next.name}”` : "the lines with no account name"} (${next.count} line${next.count === 1 ? "" : "s"}). If you leave this page, choose the file again for the rest.`;
  else if (needCat > 0 && needCat >= added) s += " Now give them a category.";
  else if (needCat > 0) s += ` ${needCat} still need${needCat === 1 ? "s" : ""} a category.`;
  return s;
}
/** fileAccountsWords(n) -> the label over the box that picks which of a file's n accounts comes in now. */
export const fileAccountsWords = (n) => `This file has ${n} accounts. Choose the one to bring in now`;
/** What the Import button says at the account box when a file's account has none of the plan's picked for it yet. */
export const pickFirstWords = "Pick which of your accounts these lines go to first, or tap “It is not on my plan yet”.";
/** formatNotes(prep) -> the lines "See the lines" adds for an app's file: YNAB's starting balances left out, split purchases put back together. */
export function formatNotes(prep) {
  const out = [], left = (prep?.left ?? []).length, merged = prep?.merged ?? 0;
  if (left) out.push(left === 1 ? "1 starting balance was left out: YNAB's opening figure for an account, not money in or out." : `${left} starting balances were left out: YNAB's opening figure for each account, not money in or out.`);
  if (merged) out.push(merged === 1 ? "1 purchase split across categories comes in whole, with its parts." : `${merged} purchases split across categories come in whole, with their parts.`);
  return out;
}
/** categoryLine(same, total) -> the sentence above an app's categories in the columns step. */
export function categoryLine(same, total) {
  if (total === 1) return same ? "It has the same name as one on your list, so its lines come in with it." : "It is not on your list by name. Pick one of yours, add it as a new category, or leave its lines for Categorize.";
  if (same >= total) return `All ${total} have the same name as one on your list, so their lines come in with them.`;
  if (!same) return `None of the ${total} is on your list by name. For each, pick one of yours, add it as a new category, or leave its lines for Categorize.`;
  return `${same} of the ${total} have the same name as one on your list, so their lines come in with them. For the other ${total - same}, pick one of yours, add it as a new category, or leave the lines for Categorize.`;
}
/** undoCategoryWords(n) -> what Undo's question adds for an import that added n categories ("" for none). */
export const undoCategoryWords = (n) => (n > 0 ? (n === 1 ? " The category it added goes too, unless something else uses it." : ` The ${n} categories it added go too, unless something else uses them.`) : "");
/** goneWords(labels) -> what Undo's green line adds for the categories it took off the list ("" for none). */
export const goneWords = (labels = []) => (labels.length === 1 ? ` ${labels[0]} is off your list of categories again.` : labels.length > 1 ? ` The ${labels.length} categories it added are off your list again.` : "");
/**
 * readFormat(parsed) -> null | { format (formats.js FORMATS: id, name), at ({ role: column }), mapping (the columns as
 * detectMapping writes them: the date, the bank's text as the description, the signed amount or YNAB's outflow and inflow,
 * Mint's debit / credit type), accounts: [{ name, count, from, to }] (the file's account names in the order they first
 * appear; [] when its account column is empty) }.
 * null, and the file is read as any bank file, when: the header is not exactly one app's (formats.js matchHeaders), the file
 * has no header row, or with these columns fewer than 9 rows in 10 read a date and an amount (not sure it is that app's).
 */
export function readFormat(parsed) {
  if (!parsed || parsed.headerless) return null;
  const hit = matchHeaders(parsed.headers);
  if (!hit) return null;
  const { format, at } = hit;
  const mapping = { date: at.date, payee: at.raw ?? at.payee, amount: at.amount ?? null, debit: at.outflow ?? null, credit: at.inflow ?? null, type: at.type ?? null, dateOrder: guessDateOrder(parsed.rows.map((r) => r[at.date])) };
  const fmt = { format, at, mapping };
  const { txs, bad } = formatRows(parsed, mapping, fmt, {});
  const n = txs.length + bad.length;
  if (!n || bad.length > n / 10) return null;
  const byName = new Map();
  if (at.account !== undefined && parsed.rows.some((r) => String(r[at.account] ?? "").trim())) {
    for (const r of parsed.rows) {
      const name = String(r[at.account] ?? "").trim();
      const x = byName.get(name) ?? byName.set(name, { name, count: 0, from: null, to: null }).get(name);
      x.count++;
      const d = parseDate(r[at.date], mapping.dateOrder);
      if (d) { if (!x.from || d < x.from) x.from = d; if (!x.to || d > x.to) x.to = d; }
    }
  }
  return { ...fmt, accounts: [...byName.values()] };
}
/**
 * appAmount(cell) -> a number or null: parseAmount, except that an amount with commas every three digits and no point
 * ("1,234", "$12,500", "-1,234,567") is in thousands. parseAmount reads "1,234" as 1.234 (a comma before the cents, as in
 * "12,34"); these three apps are American and write money with two decimals, so a comma before three digits is a thousands
 * comma. A comma before one or two digits ("12,5", "12,34") is still the cents.
 */
export const appAmount = (cell) => parseAmount(cell);   // parseAmount itself reads thousands now (2026-11-14); kept for gap #33's callers
/**
 * formatRows(parsed, mapping, fmt, { accountId, importId, flipSign, account }) -> { txs, bad, meta, left, rowsIn }: an app's
 * rows as transactions, the way rowsToTransactions reads a bank's, plus:
 *   - only the rows of the file's account `account` (a name; null: every row), numbered as in the file; rowsIn counts them;
 *   - the payee is the app's own clean name (YNAB's Payee, Monarch's Merchant, Mint's Description) and rawPayee the bank's
 *     text (Original Statement, Original Description; YNAB has none, so its payee), while the description column is the
 *     app's own; YNAB's amount is Inflow - Outflow while both money columns are its own (a column changed by hand is read
 *     as any bank file's);
 *   - `note` from Notes or YNAB's Memo (without YNAB's "(Split 1/2)"), `tags` from Tags or Mint's Labels (splits.js cleanTags);
 *   - amounts by appAmount ("1,234" is a thousand and more);
 *   - meta[i] for txs[i]: { row, category, group, payee, split: { i, n } | null } (the file's category, for fileCategories);
 *   - left: YNAB's "Starting Balance" rows, its opening figure for an account (not money in or out): left out and said.
 */
function formatRows(parsed, map, fmt, { accountId, importId = "", flipSign = false, account = null } = {}) {
  const txs = [], bad = [], meta = [], left = [];
  const at = fmt.at, id = fmt.format.id;
  const cell = (r, i) => (i === null || i === undefined ? "" : String(r[i] ?? "").trim());
  const has = (i) => i !== null && i !== undefined;
  const clean = has(at.payee) && map.payee === fmt.mapping.payee;
  const net = id === "ynab" && !has(map.amount) && map.debit === at.outflow && map.credit === at.inflow;
  let rowsIn = 0;
  parsed.rows.forEach((r, n) => {
    if (account !== null && has(at.account) && cell(r, at.account) !== account) return;
    rowsIn++;
    const name = cell(r, at.payee);
    if (id === "ynab" && /^starting balance$/i.test(name)) { left.push({ row: n + 1, why: "starting balance" }); return; }
    const date = has(map.date) ? parseDate(r[map.date], map.dateOrder) : null;
    let amount = null;
    if (net) { const dr = appAmount(r[map.debit]), cr = appAmount(r[map.credit]); amount = dr === null && cr === null ? null : (cr ?? 0) - (dr ?? 0); }
    else if (has(map.amount)) {
      amount = appAmount(r[map.amount]);
      if (amount !== null && has(map.type) && isDebitWord(r[map.type]) && amount > 0) amount = -amount;
    } else {
      const dr = has(map.debit) ? appAmount(r[map.debit]) : null, cr = has(map.credit) ? appAmount(r[map.credit]) : null;
      if (dr !== null && dr !== 0) amount = -Math.abs(dr); else if (cr !== null) amount = Math.abs(cr); else if (dr === 0) amount = 0;
    }
    if (flipSign && amount !== null) amount = -amount;
    const raw = has(map.payee) ? cell(r, map.payee) : "";
    if (!date) { bad.push({ row: n + 1, why: "no date" }); return; }
    if (amount === null) { bad.push({ row: n + 1, why: "no amount" }); return; }
    let note = cell(r, at.note);
    const split = id === "ynab" ? /^\(split (\d+)\/(\d+)\)\s*/i.exec(note) : null;
    if (split) note = note.slice(split[0].length).trim();
    const t = { id: `${importId || "csv"}-${n + 1}`, date, amount: Math.round(amount * 100) / 100, payee: (clean ? name : "") || prettyPayee(raw) || "(no description)", rawPayee: raw || (clean ? name : ""), accountId, category: "", tags: has(at.tags) ? cleanTags(cell(r, at.tags)) : [], note, importId };
    t.key = txKey(t);
    txs.push(t);
    meta.push({ row: n + 1, category: cell(r, at.category), group: cell(r, at.group), payee: name, split: split ? { i: Number(split[1]), n: Number(split[2]) } : null });
  });
  return { txs, bad, meta, left, rowsIn };
}
/**
 * prepareFormat(plan, parsed, fmt, ...) -> what prepareImport returns for any CSV, plus { format: { id, name }, fileAccounts:
 * [{ name, count, from, to, pick (formats.js pickAccount: { accountId, why: "before" | "name" } | null) }], fileAccount (the
 * name being brought in, or null for a file with no account names), rowsIn, categoryRows (formats.js fileCategories rows),
 * newCategories (the ones "+new" choices add, only those the lines to add use), fileFiled (lines to add whose category came
 * from the file), left (YNAB's starting balances, left out), merged (YNAB split purchases put back together) }.
 * One import per account name: `fileAccount` names it (default: the first, in file order, that has no account picked yet
 * or lines not on file yet). `accountId` is the plan account the person picked for it (null: not picked yet; nothing is
 * brought in then). The sign follows the app's columns, and nothing is turned around for the person: each app writes money
 * out as money out on every account, a card's too (YNAB's Outflow, Mint's debit, Monarch's minus sign), so a card's month of
 * more payments than purchases is not a "card file that lists charges as positive" (suggestFlip is a bank file's test). The
 * "Amounts look backwards" box still turns them by hand. A file with account names never uses the sign saved for its layout
 * (one tick for a card would turn a checking account's lines around); one without uses it, as any file.
 * In order: rows (formatRows), the file's categories (fileCategories), YNAB's split purchases (mergeSplits), then rules,
 * duplicates by the key as a count and totals (finish), as for any bank file. A split purchase whose parts are all on file
 * already (the file brought in as any bank file before 2026-11-14, part by part) is on file: never the whole purchase again.
 */
function prepareFormat(plan, parsed, fmt, { key, profile, accountId, mapping, flipSign, importId, fileAccount, categories }) {
  const byName = fmt.accounts.length > 0;
  const fileAccounts = fmt.accounts.map((x) => ({ ...x, pick: pickAccount(plan, profile, x.name) }));
  const keys = new Set((plan.transactions ?? []).map((t) => t.key ?? txKey(t)));
  const autoMap = profile?.mapping ?? fmt.mapping;
  const map = mapping ?? autoMap;
  // the sign: the person's tick, else the one saved for a layout without account names, else as the app wrote it
  const flipNow = !byName && profile && typeof profile.flipSign === "boolean" ? profile.flipSign : false;
  const join = (txs, meta) => (fmt.format.id === "ynab" ? mergeSplits(txs, meta, txKey) : { txs, merged: 0, partKeys: new Map() });
  // a split purchase whose parts are all on file (brought in part by part before): on file as a whole
  const splitOnFile = (j) => j.txs.filter((t) => j.partKeys.get(t.id)?.every((k) => keys.has(k)));
  let sub = byName ? fileAccounts.find((x) => x.name === fileAccount)?.name ?? null : null;
  if (byName && sub === null) {
    // the first account in the file with no account picked, or with a line the plan does not hold yet (the key as a count)
    const anyNew = (x) => {
      const got = formatRows(parsed, map, fmt, { accountId: x.pick.accountId, flipSign: flipNow, account: x.name });
      const j = join(got.txs, got.meta);
      return dedupe([...(plan.transactions ?? []), ...splitOnFile(j)], j.txs, { counted: true }).add.length > 0;
    };
    const open = fileAccounts.find((x) => !x.pick || anyNew(x));
    sub = (open ?? fileAccounts[0]).name;
  }
  const id = accountId || null;
  const flip = flipSign === null || flipSign === undefined ? flipNow : flipSign, flipAuto = false;
  const read = (m, f) => formatRows(parsed, m, fmt, { accountId: id, importId, flipSign: f, account: sub });
  const r = read(map, flip);
  const cats = fileCategories(plan, { txs: r.txs, meta: r.meta, choices: categories, saved: profile?.categories });
  const joined = join(cats.txs, r.meta);
  const autoFlip = flipNow;
  const flipByHand = flipSign !== null && flipSign !== undefined;
  const mine = { mapping: map, flipSign: flip, flipByHand, auto: { mapping: autoMap, flipSign: autoFlip } };
  const autoBad = columnChanges(mine).length ? read(autoMap, autoFlip).bad.length : r.bad.length;
  const done = finish(plan, joined.txs, { accountId: id, counted: true, alsoOnFile: splitOnFile(joined) });
  const used = new Set(done.add.flatMap((t) => [t.category, ...(Array.isArray(t.splits) ? t.splits.map((p) => p.category) : [])]));
  return { parsed, mapping: map, headerKey: key, flipSign: flip, flipByHand, flipAuto, bad: r.bad, currency: fileCurrency(parsed), auto: { ...mine.auto, bad: autoBad }, ...done,
    format: { id: fmt.format.id, name: fmt.format.name }, fileAccounts, fileAccount: sub, rowsIn: r.rowsIn, categoryRows: cats.rows,
    newCategories: cats.newCategories.filter((c) => used.has(c.id)), fileFiled: done.add.filter((t) => cats.fromFile.has(t.id)).length, left: r.left, merged: joined.merged };
}
/**
 * Rules, duplicates and totals for a batch of new transactions (shared by CSV and statement imports). `range`: the days
 * the file itself says it covers ({ from, to }: an OFX file's DTSTART and DTEND), used for fileFrom / fileTo, the gap
 * before it and the days it fills, in place of its first and last line; `accountId`: the account, for a file with no lines.
 * An app's file (gap #33): `counted` reads duplicates by the key as a count (dedupe), and `alsoOnFile` are lines the plan
 * holds under another shape (a YNAB split purchase brought in part by part before: the whole purchase stands for its parts).
 */
function finish(plan, rawTxs, { range = null, accountId: given = null, counted = false, alsoOnFile = [] } = {}) {
  const ruled = applyRules(plan.rules ?? [], rawTxs);
  const { add, skip } = dedupe([...(plan.transactions ?? []), ...alsoOnFile], ruled.txs, { counted });
  const dates = add.map((t) => t.date).sort();
  const all = ruled.txs.map((t) => t.date).filter(Boolean).sort();   // the file's own first and last day, duplicates included
  let inTotal = 0, outTotal = 0;
  for (const t of add) { if (t.amount >= 0) inTotal += t.amount; else outTotal += -t.amount; }
  const fileFrom = range?.from ?? all[0] ?? null, fileTo = range?.to ?? all[all.length - 1] ?? null;
  const accountId = rawTxs[0]?.accountId ?? given ?? null;
  return { txs: ruled.txs, add, skip, dateFrom: dates[0] ?? null, dateTo: dates[dates.length - 1] ?? null, fileFrom, fileTo, inTotal, outTotal, ruled: ruled.changed, ruleHits: ruled.hits, elsewhere: alsoOn(plan, add),
    gap: gapBefore(plan, { accountId, fileFrom, fileTo, add }), fills: fileFrom ? uncoveredDays(plan, accountId, fileFrom, fileTo) : [] };
}
/**
 * uncoveredDays(plan, accountId, from, to) -> [{ from, to, days }]: the days between from and to that the account's files do not
 * cover yet (coverageByAccount: before its first day, after its last, or in a hole). A file with nothing new in it that spans
 * them still says something: nothing happened on those days, so importing it records them as covered (2026-11-02).
 */
export function uncoveredDays(plan, accountId, from, to) {
  if (!accountId || !from || !to || from > to) return [];
  const c = coverageByAccount(plan)[accountId];
  const spans = !c ? [{ from, to }] : [
    ...(from < c.from ? [{ from, to: to < c.from ? to : plusDays(c.from, -1) }] : []),
    ...(c.holes ?? []).filter((h) => h.from <= to && h.to >= from).map((h) => ({ from: h.from > from ? h.from : from, to: h.to < to ? h.to : to })),
    ...(to > c.to ? [{ from: from > c.to ? from : plusDays(c.to, 1), to }] : []),
  ];
  return spans.map((s) => ({ ...s, days: Math.round((Date.parse(`${s.to}T00:00:00Z`) - Date.parse(`${s.from}T00:00:00Z`)) / 864e5) + 1 }));
}

const md = (iso) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}`;
const plusDays = (iso, n) => { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
/**
 * gapBefore(plan, { accountId, fileFrom, fileTo, add }) -> null | { accountId, name, last, fileFrom, from, to, days, hole, usual: [{ name, day, out }], text }
 * Said before importing (2026-11-02): the days between that account's last line (or its last import's `to`) and the file's
 * first line would be a hole once it is in (coverageByAccount's one rule, re-check 4: more than a quiet spell, or a usual
 * payment due in them with none of it that month), so `hole` is always true when this is said. `usual`: usualInDays over the
 * gap. "Your last Chase checking lines end 7/30; this file starts 8/3. Anything on 7/31 to 8/2 is missing (your
 * mortgage usually goes out on the 2nd and a paycheck on the 1st). Bring in a file from 7/31, or add those by hand."
 */
export function gapBefore(plan, { accountId, fileFrom, fileTo = null, add = [] } = {}) {
  if (!accountId || !fileFrom) return null;
  const mine = (plan.transactions ?? []).filter((t) => t.accountId === accountId);
  let last = null;
  for (const d of [...mine.map((t) => String(t.date ?? "").slice(0, 10)), ...(plan.imports ?? []).filter((im) => im.accountId === accountId).map((im) => String(im.to ?? "").slice(0, 10))]) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d < fileFrom && (!last || d > last)) last = d;
  if (!last) return null;
  const gFrom = plusDays(last, 1), gTo = plusDays(fileFrom, -1);
  if (gFrom > gTo) return null;
  // the hole as the coverage will see it once this file is in (coverageByAccount decides)
  const sim = { ...plan, transactions: [...(plan.transactions ?? []), ...add], imports: [...(plan.imports ?? []), { accountId, from: fileFrom, to: fileTo ?? fileFrom }] };
  const hole = (coverageByAccount(sim)[accountId]?.holes ?? []).find((h) => h.to === gTo) ?? null;
  // a few quiet days with nothing usual due in them are not a hole, and are not said (re-check 4, 2026-11-02)
  if (!hole) return null;
  const from = hole.from, to = hole.to;
  const usual = usualInDays(plan, accountId, from, to, add);
  const days = Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 864e5) + 1;
  const list = usualWords(usual);
  const name = (plan.accounts ?? []).find((a) => a.id === accountId)?.name ?? "account";
  const span = days === 1 ? md(from) : `${md(from)} to ${md(to)}`;
  const text = `Your last ${name} lines end ${md(last)}; this file starts ${md(fileFrom)}. Anything on ${span} is missing${list ? ` (${list})` : ""}. Bring in a file from ${md(from)}, or add ${days === 1 ? "that" : "those"} by hand.`;
  return { accountId, name, last, fileFrom, from, to, days, hole: !!hole, usual: usual.map(({ name: n, day, out }) => ({ name: n, day, out })), text };
}
/**
 * alsoOn(plan, add) -> { accountId, count, of } | null: the other account that already has most of these lines (the same day,
 * amount and bank description), when it has at least 80% of them and at least 3: the same file imported on the wrong
 * account first (dedupe() only looks within one account, so importing it again on the right one would count it twice).
 * Only a warning: two real lines can match by chance. (2026-11-02)
 */
export function alsoOn(plan, add) {
  if (!add?.length) return null;
  const target = add[0].accountId;
  const norm = (t) => `${t.date}|${Math.round((Number(t.amount) || 0) * 100)}|${String(t.rawPayee ?? t.payee ?? "").trim().toUpperCase()}`;
  const by = new Map();
  for (const t of plan.transactions ?? []) { if (t.accountId === target) continue; const k = norm(t); if (!by.has(k)) by.set(k, new Set()); by.get(k).add(t.accountId); }
  const count = new Map();
  for (const t of add) for (const a of by.get(norm(t)) ?? []) count.set(a, (count.get(a) ?? 0) + 1);
  const [accountId, n] = [...count.entries()].sort((x, y) => y[1] - x[1])[0] ?? [null, 0];
  return accountId && n >= 3 && n >= 0.8 * add.length ? { accountId, count: n, of: add.length } : null;
}
/**
 * prepareRows(plan, rows, { accountId, importId, flipSign, range }) -> same shape as prepareImport (minus parsed/mapping).
 * `rows` come from any reader: [{ date "YYYY-MM-DD", payee?, rawPayee?, amount, extId?, category?, note?, splits? }] (the
 * statement reader, an OFX, QIF or CAMT file). `extId`: the bank's own id for the line (an OFX FITID or a CAMT reference as
 * core/ofx lineId), kept on the transaction for the duplicate check. `category`, `note`, `splits`: what a QIF file says
 * (its category by the plan's own names, a split purchase) or a CAMT entry's words; absent, the line has none, as before.
 * `range`: the days the file says it covers (finish).
 */
export function prepareRows(plan, rows, { accountId, importId = "rows", flipSign = false, range = null } = {}) {
  const txs = (rows ?? []).map((r, n) => {
    const amount = Math.round((flipSign ? -Number(r.amount) : Number(r.amount)) * 100) / 100;
    const raw = String(r.rawPayee ?? r.payee ?? "").trim();
    const t = { id: `${importId}-${n + 1}`, date: r.date, amount, payee: (r.payee || prettyPayee(raw) || raw || "(no description)"), rawPayee: raw, accountId, category: r.category ? String(r.category) : "", tags: [], note: r.note ? String(r.note) : "", importId, ...(r.extId ? { extId: String(r.extId) } : {}), ...(Array.isArray(r.splits) && r.splits.length ? { splits: r.splits } : {}) };
    t.key = txKey(t);
    return t;
  }).filter((t) => t.date && Number.isFinite(t.amount));
  return { flipSign: !!flipSign, bad: [], ...finish(plan, txs, { range, accountId }) };
}
// ---------------------------------------------------------------- OFX / QFX / QBO (2026-11-11)
// The plan's account types a file's account may go to: a bank file to checking, savings or cash, a card file to a card.
// Never a 401(k), an IRA, a loan, a mortgage or a home (round-1 review, 2026-11-12: a card file once landed on a 401(k)).
// A QIF file's kinds (item 43, 2026-11-14): "bank" (QIF's Bank does not say checking or savings), "cash", "other asset"
// (Quicken's Oth A: something you own) and "other debt" (Oth L: a loan or mortgage). A CAMT file's are checking, savings,
// card or other debt.
export const OFX_TYPES = { checking: ["checking", "savings", "cash"], savings: ["savings", "checking", "cash"], card: ["credit"], "credit line": ["credit", "loan"],
  bank: ["checking", "savings", "cash"], cash: ["cash"], "other asset": ["other_asset"], "other debt": ["loan", "mortgage", "student_loan", "other_liability"] };
// the type a file's kind is, exactly: the only-one-of-its-kind guess and the balance offer look at these alone (a checking
// file may be brought in to a savings account by hand, but its balance is never offered there)
const OFX_OWN = { checking: ["checking"], savings: ["savings"], card: ["credit"], "credit line": ["credit", "loan"],
  bank: ["checking", "savings"], cash: ["cash"], "other asset": ["other_asset"], "other debt": ["loan", "mortgage", "student_loan", "other_liability"] };
const OFX_WORDS = { checking: "Checking", savings: "Savings", card: "Card", "credit line": "Credit line", bank: "Bank account", cash: "Cash", "other asset": "Something you own", "other debt": "Loan or other debt" };
/** how a file's kind reads in a sentence: "a checking account", "a card" */
export const OFX_A = { checking: "a checking account", savings: "a savings account", card: "a card", "credit line": "a credit line",
  bank: "a bank account", cash: "a cash account", "other asset": "an account for something you own", "other debt": "a loan or other debt" };
/** true when a file's account of this kind may go to a plan account of this type */
export const ofxFits = (kind, type) => (OFX_TYPES[kind] ?? []).includes(type);
/** true when the plan account's type is the file's own kind (a checking file and a checking account) */
export const ofxOwn = (kind, type) => (OFX_OWN[kind] ?? []).includes(type);
/** "Checking ending 1234": how a file's account is named on screen (the last 4 are shown, never kept). */
export const ofxLabel = (a) => `${OFX_WORDS[a.kind] ?? "Account"}${a.last4 ? ` ending ${a.last4}` : ""}`;
/**
 * A file's lines as prepareRows reads them: the bank's NAME (else MEMO) as the description, the line id as `extId`. A QIF
 * or CAMT line (item 43) also brings `shown` (the payee as the page shows it, when the file's own name is kept as written),
 * `note`, `category` and `splits` (prepareQif, prepareCamt); an OFX line has none of them, so it reads exactly as before.
 */
export const ofxRows = (a) => (a?.rows ?? []).map((r) => ({ date: r.date, amount: r.amount, rawPayee: r.payee, ...(r.fitid ? { extId: r.fitid } : {}),
  ...(r.shown ? { payee: r.shown } : {}), ...(r.note ? { note: r.note } : {}), ...(r.category ? { category: r.category } : {}), ...(r.splits?.length ? { splits: r.splits } : {}) }));
/** Get started's one line for every card together ("Credit cards"): one card's file is not its balance */
export const isCardLump = (a) => !!a && a.type === "credit" && /^credit cards$/i.test(String(a.name ?? "").trim());
// words in a bank's name that say nothing about which bank it is
const BANK_NOISE = new Set(["bank", "the", "credit", "union", "card", "cards", "financial", "national", "services", "service", "federal", "savings", "trust", "company", "corp", "inc", "and", "of"]);
const bankWords = (org) => String(org ?? "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !BANK_NOISE.has(w));
// words in an account's name that say what it is, not where it is
const KIND_NOISE = new Set(["checking", "savings", "account", "accounts", "card", "cards", "credit", "debit", "cash", "joint", "shared", "main", "our", "my", "the", "money", "market", "emergency", "fund", "line", "loan", "personal", "household", "bills", "spending", "everyday", "rainy", "day", "and", "for", "new", "old"]);
const namesABank = (a) => !!String(a.institution ?? "").trim() || String(a.name ?? "").toLowerCase().split(/[^a-z0-9]+/).some((w) => w.length >= 3 && !KIND_NOISE.has(w));

/**
 * guessOfxAccount(plan, fileAccount, org, { peers }) -> { accountId, why, options, otherBank, lump }: the plan's account a
 * file's account most likely is, without its number (never kept). Only accounts the file's kind may go to are looked at
 * (`options`, ofxFits: a bank file never goes to a 401(k), a loan or a home; a former job's account is left out).
 *   why "holds": an option that already holds at least half of its lines (the same day, amount and bank text, or the same
 *       line id with the same day and amount; an id alone proves nothing, two accounts' ids can repeat);
 *   why "kind": the only account of the file's own kind (a checking file and one checking account), when the file is the
 *       only account of that kind in its file (`peers`, the file's kinds) and the plan's account does not name another
 *       bank. When it does (the file says Prairie Bank, the account is "Chase checking" or at Chase), nothing is picked
 *       and `otherBank` says so: { org, accountId, name, at };
 *   why "name": among several of that kind, the one whose name or bank names the file's bank (FI ORG).
 *   why "same": a file that names its account (a QIF file's !Account, item 43) and exactly one option with that name
 *       (letters and digits, case and a masked number at the end aside, as formats.js pickAccount), after "holds".
 * accountId null: the person picks, from `options`. `lump`: the pick is Get started's one "Credit cards" line.
 */
export function guessOfxAccount(plan, fileAccount, org = null, { peers = null } = {}) {
  const kind = fileAccount?.kind;
  const options = (plan.accounts ?? []).filter((a) => ofxFits(kind, a.type) && !a.formerJob);
  const ids = options.map((a) => a.id);
  const out = (accountId, why, extra = {}) => ({ accountId, why, options: ids, otherBank: null, lump: isCardLump(options.find((a) => a.id === accountId)), ...extra });
  const rows = ofxRows(fileAccount);
  if (rows.length && options.length) {
    const line = (date, amount, text) => `${date}|${(Math.round((Number(amount) || 0) * 100) / 100).toFixed(2)}|${String(text ?? "").trim().toUpperCase()}`;
    const keys = new Map();
    const note = (k, a) => { if (!keys.has(k)) keys.set(k, new Set()); keys.get(k).add(a); };
    for (const t of plan.transactions ?? []) {
      if (!ids.includes(t.accountId)) continue;
      note(line(t.date, t.amount, t.rawPayee ?? t.payee), t.accountId);
      if (t.extId) note(line(t.date, t.amount, `#${t.extId}`), t.accountId);
    }
    const count = new Map();
    for (const r of rows) for (const a of new Set([...(keys.get(line(r.date, r.amount, r.rawPayee)) ?? []), ...(r.extId ? keys.get(line(r.date, r.amount, `#${r.extId}`)) ?? [] : [])])) count.set(a, (count.get(a) ?? 0) + 1);
    const [best, n] = [...count.entries()].sort((x, y) => y[1] - x[1])[0] ?? [null, 0];
    if (best && n >= Math.max(1, rows.length / 2)) return out(best, "holds");
  }
  const own = norm(plainName(fileAccount?.name ?? ""));
  if (own) { const same = options.filter((a) => norm(plainName(a.name)) === own); if (same.length === 1) return out(same[0].id, "same"); }
  // two accounts of one kind in the file: which is which cannot be told from the kind or the bank
  const alone = !peers || peers.filter((k) => k === kind).length < 2;
  const ofKind = options.filter((a) => (OFX_OWN[kind] ?? []).includes(a.type));
  const words = bankWords(org);
  const at = (a) => words.some((w) => `${a.name ?? ""} ${a.institution ?? ""}`.toLowerCase().includes(w));
  if (alone && ofKind.length === 1) {
    const a = ofKind[0];
    if (words.length && !at(a) && namesABank(a)) return out(null, null, { otherBank: { org, accountId: a.id, name: a.name, at: String(a.institution ?? "").trim() || null } });
    return out(a.id, "kind");
  }
  const named = ofKind.filter(at);
  if (alone && named.length === 1) return out(named[0].id, "name");
  return out(null, null);
}

/**
 * balanceOffer(plan, accountId, fileAccount, { today }) -> { accountId, amount, date, was, wasAsOf, debt, ask? } | null:
 * the bank's own balance in the file (LEDGERBAL: BALAMT as of DTASOF) offered for the account. A debt (a card) is what is
 * owed: |BALAMT| (card files send it negative).
 * Not offered when: the file has none; the file counts in another currency than the plan (`fileAccount.currency` is not
 * `plan.meta.currency`, USD when unset: a euro figure is never saved as dollars; fix round, P1/F6, 2026-11-15); the account's
 * type is not the file's own kind (ofxOwn: a card's figure is never a
 * checking balance, a checking figure never what is owed on a card or held in savings); the plan's balance is dated after the
 * file's; the same figure is on file for that day; or the file's date is more than a day ahead of `today` (a typo).
 * A date one day ahead (an evening download stamped in GMT) is taken as today.
 * An account in another currency or only partly the household's (balance/net-worth/worked.js, gap next-60 #18 and #19): the
 * file's figure is the whole account in its own currency, offered when the file names that currency or none (a euro file for
 * an account in euros; never for an account whose currency has no rate yet), compared with the whole on file, and the offer
 * gains `own: { code, share, rate, dollars }` (what it counts in the plan). Every other account: as before.
 * `ask: "credit"`: a card file whose charges are negative (half its lines or more, or no lines to tell by) and whose BALAMT
 * is positive may be a card in credit, or an issuer that writes what is owed as a positive figure; the sign cannot be
 * trusted, so the person is asked.
 */
/** true when a file's currency code is not the plan's (USD when the plan names none); a file that names none is the plan's */
export const otherCurrency = (plan, code) => !!code && String(code).toUpperCase() !== String(plan?.meta?.currency || "USD").toUpperCase();
export function balanceOffer(plan, accountId, fileAccount, { today = null } = {}) {
  const a = (plan.accounts ?? []).find((x) => x.id === accountId);
  if (!a || !fileAccount || fileAccount.balance === null || fileAccount.balance === undefined || !fileAccount.balanceDate) return null;
  const w = isWorked(plan, a) ? workedOf(plan, a) : null;
  if (w?.code) { if ((fileAccount.currency && String(fileAccount.currency).toUpperCase() !== w.code) || w.rate === null) return null; }
  else if (otherCurrency(plan, fileAccount.currency)) return null;
  if (!ofxOwn(fileAccount.kind, a.type)) return null;
  let date = fileAccount.balanceDate;
  if (isValidDate(today) && date > today) { if (date > plusDays(today, 1)) return null; date = today; }
  const debt = isLiability(a.type);
  const amount = Math.round((debt ? Math.abs(fileAccount.balance) : fileAccount.balance) * 100) / 100;
  const was = w ? w.full ?? w.balance : debt ? countedBalance(a) : Number(a.balance) || 0;
  const wasAsOf = isValidDate(a.asOf) ? a.asOf : null;
  if (wasAsOf && wasAsOf > date) return null;
  if (wasAsOf === date && Math.abs(was - amount) < 0.005) return null;
  // charges negative on half the lines or more (the format's own sign; a file with one charge and one payment is such a
  // file), or no lines to tell by: a positive figure may be a credit (fix round 2: a two-line file was not asked)
  const rows = fileAccount.rows ?? [], out = rows.filter((r) => r.amount < 0).length;
  const ask = debt && fileAccount.balance > 0 && (!rows.length || out >= rows.length / 2) ? { ask: "credit" } : {};
  return { accountId, amount, date, was, wasAsOf, debt, ...ask, ...(w ? { own: { code: w.code, share: w.share, rate: w.rate, dollars: Math.abs(toBalance(plan, a, amount) ?? 0) } } : {}) };
}
/**
 * setBalanceFromFile(draft, offer) -> null | { was, wasAsOf, set, setAsOf, point?, kept?, guess? }: use the offer on a draft
 * (inside store.update). The balance on file is kept as a point of its own day (Update my balances' keepOnFile), the
 * bank's figure becomes the balance and its date the "as of" (balance/accounts saveBalance: a debt keeps its stored
 * sign), and a guess on that balance is dropped: it is the bank's figure now. What it returns goes on the import record
 * (imports[].balance) so Undo can put things back: the balance and date as stored before and after, `point` (the point
 * that day held before, when it held one: the same-day figure the bank's replaced), `kept` (keepOnFile added a point for
 * the old date) and `guess` (the guess entry that was dropped). null when nothing was saved.
 */
export function setBalanceFromFile(draft, offer) {
  const a = (draft.accounts ?? []).find((x) => x.id === offer?.accountId);
  if (!a) return null;
  const path = `accounts[${a.id}].balance`;
  const was = a.balance ?? null, wasAsOf = a.asOf ?? null, guess = guessAt(draft, path);
  const point = (a.history ?? []).find((h) => h?.date === offer.date) ?? null;
  // an account in another currency or partly yours: the bank's figure is the whole, in its own currency (worked.js), and the
  // whole typed before goes on the record, for Undo
  const own = isWorked(draft, a), wasFull = own ? a.fullBalance ?? null : undefined;
  const kept = keepOnFile(draft, a, offer.date);
  const r = saveBalance(draft, a.id, offer.date, offer.amount, own ? { own } : undefined);
  if (!r.saved) return null;
  clearGuess(draft, path);
  return { was, wasAsOf, set: a.balance, setAsOf: a.asOf, ...(point ? { point: point.balance } : {}), ...(kept ? { kept: true } : {}), ...(guess ? { guess } : {}), ...(own ? { wasFull } : {}) };
}
/** setBalanceFromFile as a yes or no (the balance button with nothing to import). */
export const applyBalanceOffer = (draft, offer) => setBalanceFromFile(draft, offer) !== null;
/**
 * canUndoBalance(plan, im) -> { accountId, was, wasAsOf } | null: an import that also set its account's balance
 * (im.balance) can put the old one back while the account still holds exactly what the import set.
 * undoBalance(draft, im) -> true when it did: the balance, its date, that day's point, the point keepOnFile added and a
 * dropped guess are as they were before the import.
 */
export function canUndoBalance(plan, im) {
  const b = im?.balance, a = (plan.accounts ?? []).find((x) => x.id === im?.accountId);
  if (!b || !a || a.balance !== b.set || (a.asOf ?? null) !== (b.setAsOf ?? null)) return null;
  return { accountId: a.id, was: isLiability(a.type) ? Math.abs(Number(b.was) || 0) : Number(b.was) || 0, wasAsOf: b.wasAsOf ?? null };
}
export function undoBalance(draft, im) {
  if (!canUndoBalance(draft, im)) return false;
  const b = im.balance, a = draft.accounts.find((x) => x.id === im.accountId);
  a.history = (a.history ?? []).filter((h) => h?.date !== b.setAsOf && !(b.kept && h?.date === b.wasAsOf));
  if (b.point !== undefined) { a.history.push({ date: b.setAsOf, balance: b.point }); a.history.sort((x, y) => String(x.date).localeCompare(String(y.date))); }
  a.balance = b.was;
  if (b.wasFull !== undefined) { if (b.wasFull === null) delete a.fullBalance; else a.fullBalance = b.wasFull; }
  if (b.wasAsOf === null || b.wasAsOf === undefined) delete a.asOf; else a.asOf = b.wasAsOf;
  if (b.guess) markGuess(draft, `accounts[${a.id}].balance`, { key: b.guess.k, value: b.guess.v, unit: b.guess.u, sigma: b.guess.s, dataAsOf: b.guess.d }, b.guess.at);
  return true;
}

/**
 * Take one import back out of the plan (a draft inside store.update): the balance it set put back while the account still
 * holds it, its lines, its record and the categories it added that nothing else uses. The same steps, in the same order, as
 * Past imports' Remove, which calls this; Categorize's Undo on "Added 10 transactions ..." calls it too (va-a3).
 * -> { removed: the number of lines taken out, gone: the categories taken out (undoCategories) }; nothing on file: { 0, [] }.
 */
export function removeImport(draft, importId) {
  const im = (draft.imports ?? []).find((x) => x.id === importId);
  if (!im) return { removed: 0, gone: [] };
  undoBalance(draft, im);
  const was = (draft.transactions ?? []).length;
  draft.transactions = (draft.transactions ?? []).filter((t) => t.importId !== im.id);
  draft.imports = (draft.imports ?? []).filter((x) => x.id !== im.id);
  const gone = undoCategories(draft, im);
  return { removed: was - draft.transactions.length, gone };
}

/**
 * A file name with account numbers taken out: every run of 6 or more digits, counting dashes, dots and spaces between
 * them ("0040-2899-64_activity.qfx" -> "XXXX_activity.qfx"; a date in the name goes too), then the account's last 4 with
 * any digits before them ("Chase1234_Activity.QFX" -> "ChaseXXXX_Activity.QFX").
 */
export function safeFileName(name, last4s = []) {
  let n = String(name ?? "").replace(/\d(?:[\s.\-]?\d){5,}/g, "XXXX");
  for (const l of last4s.filter((x) => x && x.length >= 3)) n = n.replace(new RegExp(`\\d*${l.replace(/[^0-9A-Za-z]/g, "")}`, "g"), "XXXX");
  return n;
}

/**
 * prepareOfx(plan, text, { accountId, importId, which, today, force }) -> the prepareRows result for one account of the
 * file, plus { kind: "ofx", ok, complete (core/ofx: the file ends as a whole file does), investment, org,
 * fileAccounts: [{ i, kind, last4, label, count, bad, currency, from, to, hasBalance }], which, guess (guessOfxAccount),
 * accountId (the plan's account the lines are prepared for, or null: none yet), mismatch (the account given is not one
 * this kind of file may go to: { accountId, type }; nothing is prepared unless `force`), forced, otherKind (the account
 * used is not the file's own kind: a checking file on a savings account; said on the page, no balance), currency (CURDEF),
 * balance (balanceOffer, with `tick`: whether the page ticks it by default, and `lump`), bad (lines left out: no date or
 * no amount), parsed: { rows } }.
 * The account: the one given (the person's pick, or the account the page was opened for) when the file's kind may go to
 * it; else the guess; else none, and the person picks. A file never goes to the first account in a list.
 * `which`: the file's account to bring in (a file can hold several): by default the first whose lines are not all on
 * file yet. fileFrom / fileTo are the file's own DTSTART and DTEND when they are real dates that contain the lines
 * (DTEND not after `today`), so a quiet week at a file's edge is not read as missing days.
 * `tick`: only when the account is the guess for a sure reason ("holds" or "name"), every line was read, the file is
 * whole, it is not Get started's cards lump and the figure needs no question. The account number is never in the result.
 */
export function prepareOfx(plan, text, { accountId = null, importId = "ofx", which = null, today = null, force = false } = {}) {
  return prepareParsed(plan, parseOfx(text), "ofx", { accountId, importId, which, today, force });
}
/**
 * prepareParsed(plan, ofx, kind, opts): prepareOfx's work on a file already read into parseOfx's shape (an OFX file, or a
 * QIF or CAMT file, item 43: `kind` "ofx", "qif" or "camt" on the result). A file account may carry `label` (a QIF
 * account's own name), else ofxLabel names it.
 */
function prepareParsed(plan, ofx, kind, { accountId = null, importId = "ofx", which = null, today = null, force = false } = {}) {
  const fileAccounts = ofx.accounts.map((a, i) => ({ i, kind: a.kind, last4: a.last4, label: a.label ?? ofxLabel(a), count: a.rows.length, bad: a.bad.length, currency: a.currency, from: a.from, to: a.to, hasBalance: a.balance !== null && !!a.balanceDate }));
  const empty = { kind, ok: false, complete: ofx.complete, investment: ofx.investment, org: ofx.org, fileAccounts, which: null, guess: null, accountId: null, mismatch: null, forced: false, otherKind: false, currency: null, balance: null, parsed: { rows: [] }, flipSign: false, bad: [], txs: [], add: [], skip: [], dateFrom: null, dateTo: null, fileFrom: null, fileTo: null, inTotal: 0, outTotal: 0, ruled: 0, ruleHits: {}, elsewhere: null, gap: null, fills: [] };
  if (!ofx.ok) return empty;
  const peers = ofx.accounts.map((a) => a.kind);
  const typeOf = (id) => (plan.accounts ?? []).find((a) => a.id === id)?.type ?? null;
  const guessOf = (a) => guessOfxAccount(plan, a, ofx.org, { peers });
  const target = (a) => (accountId ? (typeOf(accountId) && (force || ofxFits(a.kind, typeOf(accountId))) ? accountId : null) : guessOf(a).accountId);
  const rangeOf = (a) => {
    const days = a.rows.map((r) => r.date).sort(), first = days[0] ?? null, last = days[days.length - 1] ?? null;
    const from = a.from && (!first || a.from <= first) ? a.from : first;
    let to = a.to && (!last || a.to >= last) ? a.to : last;
    if (to && isValidDate(today) && to > today) to = last && last > today ? last : today;
    return from && to && from <= to ? { from, to } : null;
  };
  const rowsFor = (a, id) => prepareRows(plan, ofxRows(a), { accountId: id, importId, range: rangeOf(a) });
  let w = Number.isInteger(which) && ofx.accounts[which] ? which : null;
  if (w === null) {
    w = ofx.accounts.findIndex((a) => { const id = target(a); return id && rowsFor(a, id).add.length > 0; });
    if (w < 0) w = 0;
  }
  const fa = ofx.accounts[w];
  const guess = guessOf(fa);
  const used = target(fa);
  const given = accountId && typeOf(accountId) ? accountId : null;
  const mismatch = given && !ofxFits(fa.kind, typeOf(given)) ? { accountId: given, type: typeOf(given) } : null;
  const base = { ...empty, ok: true, which: w, guess, mismatch, currency: fa.currency, bad: fa.bad, parsed: { rows: fa.rows } };
  if (!used) return base;
  const offer = balanceOffer(plan, used, fa, { today });
  const lump = isCardLump((plan.accounts ?? []).find((a) => a.id === used));
  const sure = guess.accountId === used && (guess.why === "holds" || guess.why === "name");
  return { ...base, accountId: used, forced: !!mismatch, otherKind: !ofxOwn(fa.kind, typeOf(used)),
    balance: offer ? { ...offer, lump, tick: sure && !lump && !offer.ask && !fa.bad.length && ofx.complete } : null,
    ...rowsFor(fa, used), bad: fa.bad };
}

// ---------------------------------------------------------------- QIF and CAMT.053 (gap list, next 60, item 43; 2026-11-14)
// A Quicken QIF file (qif.js) and a European bank's CAMT.053 statement (camt.js) are read into parseOfx's shape and prepared
// exactly as an OFX file is (prepareParsed): no column step, the account said or asked, duplicates, rules, the gap check and,
// for CAMT, the bank's closing balance. The page shows them in the same preview (prepareStatement).
/** The kinds of file read without a column step: their names are masked on the import record (safeFileName). */
export const STATEMENT_KINDS = Object.freeze(["ofx", "qif", "camt"]);
/** true for a file read without a column step: OFX, QFX, QBO, QIF or a CAMT statement (by what it holds, never its name). */
export const isStatement = (text) => isOfx(text) || isQif(text) || isCamt(text);
/** prepareStatement(plan, text, opts) -> prepareOfx, prepareQif or prepareCamt, by what the file holds; null for any other file. */
export function prepareStatement(plan, text, opts = {}) {
  if (isOfx(text)) return prepareOfx(plan, text, opts);
  if (isQif(text)) return prepareQif(plan, text, opts);
  if (isCamt(text)) return prepareCamt(plan, text, opts);
  return null;
}
// windows-1252's bytes 0x80-0x9F (the WHATWG Encoding Standard's index-windows-1252, as core/ofx decodeOfx maps them): Node's
// TextDecoder reads "windows-1252" as ISO-8859-1 and leaves them as control characters; a browser already maps them
const CP1252 = ["€", null, "‚", "ƒ", "„", "…", "†", "‡", "ˆ", "‰", "Š", "‹", "Œ", null, "Ž", null,
  null, "‘", "’", "“", "”", "•", "–", "—", "˜", "™", "š", "›", "œ", null, "ž", "Ÿ"];
const from1252 = (b) => new TextDecoder("windows-1252").decode(b).replace(/[\u0080-\u009F]/g, (c) => CP1252[c.charCodeAt(0) - 0x80] ?? c);
/**
 * decodeFile(bytes) -> the text of a chosen file (Uint8Array or ArrayBuffer), decided by what its first bytes hold: an OFX
 * file by the charset its header names (core/ofx decodeOfx); a CAMT file by its XML declaration's encoding (UTF-8 when it
 * names none; ISO-8859-1 as windows-1252, as browsers read it); a QIF file as UTF-8 when its bytes are valid UTF-8, else as
 * windows-1252 (Quicken for Windows writes the computer's own code page); anything else as UTF-8, exactly as before.
 */
export function decodeFile(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes ?? []);
  let head = "";
  for (let i = 0; i < Math.min(b.length, 4096); i++) head += String.fromCharCode(b[i]);
  if (isOfx(head)) return decodeOfx(b);
  if (isCamt(head)) {
    const enc = (/<\?xml[^>]*encoding\s*=\s*["']([^"']+)["']/i.exec(head)?.[1] ?? "utf-8").trim().toLowerCase();
    if (/^(windows-1252|cp1252|iso-8859-1|iso_8859-1|latin-?1)$/.test(enc)) return from1252(b);
    try { return new TextDecoder(enc).decode(b); } catch { return new TextDecoder("utf-8").decode(b); }
  }
  if (isQif(head)) { try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { return from1252(b); } }
  return new TextDecoder("utf-8").decode(b);
}
/**
 * qifCategory(plan, name, { moneyIn }) -> a category id of the plan's list, or "". `name` as qif.js reads an L or S line (the
 * class after "/" already dropped): "[Savings]" is a transfer between your own accounts ("transfer": neither spending nor
 * income); "Auto:Fuel" is looked up whole, then by its last part, then by its first ("Fuel", then "Auto"), by the plan's own
 * names only (formats.js categoryByName, as a YNAB file's categories are: no other word is guessed). Quicken's
 * "--Split--", and a name the plan does not have, give "": the line waits on Categorize, as any bank line.
 */
export function qifCategory(plan, name, { moneyIn = false } = {}) {
  const s = String(name ?? "").trim();
  if (!s) return "";
  if (/^\[.*\]$/.test(s)) return "transfer";
  const path = s.split(":").map((x) => x.trim()).filter(Boolean);
  for (const n of [...new Set([path.join(" "), path[path.length - 1], path[0]])]) { const id = n ? categoryByName(plan, n, { moneyIn }) : null; if (id) return id; }
  return "";
}
/**
 * shownName(text) -> the payee a QIF or CAMT line shows when it is a name: as written when it has small letters (a name a
 * person kept in Quicken, or a payment system's: "Dr. Lee Dental", "McDonald's", which prettyPayee would cut); "" for a
 * name all in capitals, which then goes through prettyPayee as a bank's text does ("KROGER #412" -> "Kroger").
 */
export const shownName = (text) => { const t = String(text ?? "").trim(); return /[a-z]/.test(t) ? t : ""; };
const money2 = (x) => (Math.round(x * 100) / 100).toFixed(2);
/** A QIF row with the plan's category, its split purchase and its note (prepareQif). */
function qifRow(plan, r) {
  const notes = [r.memo && r.memo !== r.payee ? r.memo : "", r.number && r.payee !== `Check ${r.number}` ? `Check ${r.number}` : ""];
  let category = qifCategory(plan, r.category, { moneyIn: r.amount > 0 }), splits = null;
  if (r.splits.length) {
    const parts = r.splits.map((p) => ({ category: qifCategory(plan, p.category, { moneyIn: (p.amount ?? 0) > 0 }), amount: p.amount === null ? null : centsOf(p.amount) / 100, name: p.category }));
    const cats = [...new Set(parts.map((p) => p.category))];
    const whole = parts.map((p) => ({ category: p.category, amount: p.amount }));
    if (cats.length >= 2 && parts.every((p) => p.category && p.amount !== null) && splitsOf({ amount: r.amount, splits: whole })) { splits = whole; category = mainCategory(whole); }
    else {
      category = cats.length === 1 ? cats[0] : "";
      notes.push(`Split: ${parts.map((p) => `${p.name ? p.name.replace(/^\[(.*)\]$/, "$1 (transfer)") : "no category"}${p.amount !== null ? ` ${money2(p.amount)}` : ""}`).join("; ")}`);
    }
  }
  return { ...r, shown: shownName(r.payee), category, splits, note: notes.filter(Boolean).join("; ") };
}
/**
 * prepareQif(plan, text, opts) -> what prepareOfx returns (kind "qif"), plus `dateOrder` (the order the dates were read in:
 * `opts.dateOrder`, the person's answer, else the file's own), `dateAsk` (null when the file settles its order, qif.js
 * qifDateCheck; else { sample, MDY, DMY }: one of the file's dates that reads two ways, as written, and its two readings in
 * words, "11/1/2026", "November 1", "January 11"; sample null when only dates that disagree make it unsure; fix round F1,
 * F2) and `notes` (qifNotes: the sentences "See the lines" adds). Each line's category is the plan's own for its Quicken category
 * (qifCategory). A split line (S and $ lines) is one line of its total: `splits` (splits.js) when every part has a
 * category of the plan's, there are two or more of them and the parts add up (splitsOf), with `category` the biggest
 * part's (mainCategory); else the parts' one category (or none) and the parts in its note ("Split: Groceries 40.00;
 * Household 12.50"). note: the memo, "Check 1042" (a check number beside a payee) and that split note, joined by "; ".
 * The payee: shownName, else prettyPayee. A QIF file has no bank id or balance: duplicates by the key as a count (dedupe),
 * no balance offered. An account named in the file is picked by that name (guessOfxAccount "same").
 */
export function prepareQif(plan, text, { accountId = null, importId = "qif", which = null, today = null, force = false, dateOrder = null } = {}) {
  const q = parseQif(text, { dateOrder });
  const marks = [];
  const accounts = q.accounts.map((a) => {
    const rows = a.rows.map((r) => qifRow(plan, r));
    marks.push(rows.map((x, i) => ({ cat: x.category === "transfer" ? "transfer" : x.category ? "file" : null, split: a.rows[i].splits.length > 0 })));
    return { ...a, rows, ...(a.name ? { label: tidyName(a.name) } : {}) };
  });
  const prep = prepareParsed(plan, { ...q, accounts }, "qif", { accountId, importId, which, today, force });
  const fa = q.accounts[prep.which] ?? null;
  const byId = new Map((marks[prep.which] ?? []).map((x, i) => [`${importId}-${i + 1}`, x]));
  const add = prep.add.map((t) => byId.get(t.id)).filter(Boolean);
  const left = (why) => (fa?.left ?? []).filter((x) => x.why === why).length;
  // (a day-first file is said here only when the file settles it: otherwise the page asks, and its answer is on screen)
  const notes = !prep.ok ? [] : qifNotes({ added: prep.add.length, kept: add.filter((x) => x.cat === "file").length, transfers: add.filter((x) => x.cat === "transfer").length,
    splits: add.filter((x) => x.split).length, left: left("opening balance"), zero: left("no money"), dayFirst: q.dateOrder === "DMY" && q.dateCheck.sure, investment: q.investment });
  const s = q.dateCheck.sample;
  const dateAsk = q.dateCheck.sure ? null : { sample: s, MDY: s ? monthDay(qifDate(s, "MDY")) : null, DMY: s ? monthDay(qifDate(s, "DMY")) : null };
  return { ...prep, dateOrder: q.dateOrder, dateAsk, notes };
}
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "2026-11-01" -> "November 1" (the date question's chips); null for no date */
const monthDay = (iso) => (iso ? `${MONTH_NAMES[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}` : null);
/** the sentence for lines of 0.00 left out (a QIF file's voided checks, a CAMT entry for nothing): one for both readers */
const zeroNote = (n) => (n === 1 ? "1 line for 0.00 was left out: it moves no money." : `${n} lines for 0.00 were left out: they move no money.`);
/**
 * qifNotes({ added, kept, transfers, splits, left, zero, dayFirst, investment }) -> the sentences "See the lines" adds for a
 * QIF file, one per case: opening balances left out; lines for 0.00 left out; how many of the lines to add kept their
 * Quicken category (none: nothing said; all; some); transfers between your accounts; split lines put back together; dates
 * read day first; investment accounts beside the bank lines, left out.
 */
export function qifNotes({ added = 0, kept = 0, transfers = 0, splits = 0, left = 0, zero = 0, dayFirst = false, investment = 0 } = {}) {
  const out = [];
  if (left) out.push(left === 1 ? "1 opening balance was left out: Quicken's starting figure for the account, not money in or out." : `${left} opening balances were left out: Quicken's starting figures, not money in or out.`);
  if (zero) out.push(zeroNote(zero));
  if (kept > 0) out.push(kept >= added ? (added === 1 ? "The line kept its Quicken category." : `All ${added} lines kept their Quicken category.`) : `${kept} of the ${added} lines kept ${kept === 1 ? "its" : "their"} Quicken category.`);
  if (transfers) out.push(transfers === 1 ? "1 line is a transfer between your accounts, so it counts as neither spending nor income." : `${transfers} lines are transfers between your accounts, so they count as neither spending nor income.`);
  if (splits) out.push(splits === 1 ? "1 line split across categories in Quicken comes in as one line, with its parts." : `${splits} lines split across categories in Quicken come in as one line each, with their parts.`);
  if (dayFirst) out.push("This file writes the day before the month, and its dates are read that way.");
  if (investment) out.push(investment === 1 ? "This file also holds an investment account, which is left out: bring in what you hold on the Holdings page." : `This file also holds ${investment} investment accounts, which are left out: bring in what you hold on the Holdings page.`);
  return out;
}
/**
 * prepareCamt(plan, text, opts) -> what prepareOfx returns (kind "camt"), plus `version` ("053", "052" or "054") and
 * `notes` (camtNotes). The other party's name is the payee (shownName, else prettyPayee), the payment's words the note; the
 * bank's reference with the day the line id (`extId`, camt.js); the closing booked balance is offered as an OFX file's is;
 * the file's currency is said on the page when it is not the plan's, and never converted.
 */
export function prepareCamt(plan, text, { accountId = null, importId = "camt", which = null, today = null, force = false } = {}) {
  const c = parseCamt(text);
  const accounts = c.accounts.map((a) => ({ ...a, rows: a.rows.map((r) => ({ ...r, shown: r.named ? shownName(r.payee) : "" })) }));
  const prep = prepareParsed(plan, { ...c, accounts }, "camt", { accountId, importId, which, today, force });
  const fa = c.accounts[prep.which] ?? null;
  const parts = new Map((fa?.rows ?? []).map((r, i) => [`${importId}-${i + 1}`, r.parts]));
  return { ...prep, version: c.version, notes: !prep.ok ? [] : camtNotes({ pending: fa?.pending ?? 0, zero: fa?.zero ?? 0, batches: prep.add.filter((t) => (parts.get(t.id) ?? 1) >= 2).length }) };
}
/** camtNotes({ pending, zero, batches }) -> the sentences "See the lines" adds for a CAMT file, one per case: lines not booked yet left out; lines for 0.00 left out; bank lines that hold several payments. */
export function camtNotes({ pending = 0, zero = 0, batches = 0 } = {}) {
  const out = [];
  if (pending) out.push(pending === 1 ? "1 line your bank has not booked yet was left out: it comes in with a later file." : `${pending} lines your bank has not booked yet were left out: they come in with a later file.`);
  if (zero) out.push(zeroNote(zero));
  if (batches) out.push(batches === 1 ? "1 bank line holds several payments; it comes in as one line, with each payment in its note." : `${batches} bank lines hold several payments each; each comes in as one line, with the payments in its note.`);
  return out;
}

/**
 * Card exports (Amex, Discover, many others) list charges as positive numbers and payments as
 * negative: the opposite of the plan's convention. For a card or loan account with one signed
 * amount column and mostly positive values, flip. Checking and savings files are left alone
 * (deposits can outnumber withdrawals); the preview lets the person flip by hand.
 */
export function suggestFlip(plan, accountId, parsed, mapping) {
  const acct = (plan.accounts ?? []).find((a) => a.id === accountId);
  if (!acct || !isLiability(acct.type)) return false;
  if (mapping.amount === null || mapping.amount === undefined || (mapping.type !== null && mapping.type !== undefined)) return false;
  const amounts = parsed.rows.map((r) => parseAmount(r[mapping.amount])).filter((a) => a !== null && a !== 0);
  if (amounts.length < 2) return false;
  return amounts.filter((a) => a > 0).length / amounts.length >= 0.6;
}

// ---------------------------------------------------------------- which account a bank file is from (ug/g1, p11-import-account-guess)
/**
 * bankFileAccounts(plan) -> [{ id, name, type, count }]: the accounts a bank or card file can belong to, the one list Import,
 * Read a statement and Check a statement offer (a page never decides this for itself): everyday money and cards
 * (APP_ACCOUNT_TYPES: checking, savings, cash, credit), bank kinds first in plan order; then any other account that already
 * holds transactions, whatever its kind (where a person's lines already are is never hidden). Never a 401(k), an IRA, a
 * brokerage, a home, a mortgage or a loan that holds no lines: no bank file is ever theirs. `count`: its transactions.
 */
export function bankFileAccounts(plan) {
  const counts = new Map();
  for (const t of plan?.transactions ?? []) if (t?.accountId) counts.set(t.accountId, (counts.get(t.accountId) ?? 0) + 1);
  const all = (plan?.accounts ?? []).filter((a) => a?.id).map((a) => ({ id: a.id, name: a.name, type: a.type, count: counts.get(a.id) ?? 0 }));
  return [...all.filter((a) => APP_ACCOUNT_TYPES.includes(a.type)), ...all.filter((a) => !APP_ACCOUNT_TYPES.includes(a.type) && a.count > 0)];
}

// words that name no one account: never a reason to guess
const NAME_STOP = new Set(["the", "and", "for", "account", "accounts", "acct", "bank", "file", "files", "statement", "export", "download", "transactions", "activity", "csv", "txt", "tsv"]);
/** nameWords(s) -> the words of a name or a file name, lower case, letters only, at least three ("VisaNov-2026.csv" -> visa, nov). */
export const nameWords = (s) => String(s ?? "").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/['’]s\b/g, "")
  .split(/[^a-z]+/).filter((w) => w.length >= 3 && !NAME_STOP.has(w));
/** The first lines of a file, up to the first one that holds a date (the lines above its rows: a bank's title, the header). */
const DATE_IN_LINE = /\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}/;
export function headLines(text, most = 6) {
  const out = [];
  for (const line of String(text ?? "").split(/\r?\n/).slice(0, most)) { if (DATE_IN_LINE.test(line)) break; out.push(line); }
  return out.join("\n");
}
/**
 * guessFileAccount(accounts, { fileName, text }) -> { id, name, from: "name" | "lines" } or null: the account a file names.
 * An account's own name words that no other offered account shares ("visa" for "Visa card" beside "Chase checking"; a word
 * two names share, "checking" for two checking accounts, names neither). The file's name first: one account named -> that
 * one; two or more -> no guess. Its name naming none: the lines above its rows (headLines), the same way. Fewer than two
 * accounts offered: nothing to guess (the page picks the only one, and says so).
 */
export function guessFileAccount(accounts, { fileName = "", text = "" } = {}) {
  const list = (accounts ?? []).filter((a) => a?.id);
  if (list.length < 2) return null;
  const words = list.map((a) => new Set(nameWords(a.name)));
  const seen = new Map();
  for (const set of words) for (const w of set) seen.set(w, (seen.get(w) ?? 0) + 1);
  const own = words.map((set) => [...set].filter((w) => seen.get(w) === 1));
  const named = (src) => { const in_ = new Set(nameWords(src)); return list.filter((a, i) => own[i].some((w) => in_.has(w))); };
  for (const [from, src] of [["name", fileName], ["lines", headLines(text)]]) {
    const hit = named(src);
    if (hit.length === 1) return { id: hit[0].id, name: hit[0].name, from };
    if (hit.length > 1) return null;
  }
  return null;
}
/** The sentence said under the account box when the page guessed it: "This looks like your Visa card file." */
export const guessWords = (name) => `This looks like your ${name} file.`;
/** The short line beside the page's action while no account is chosen. */
export const pickAccountWords = "Pick the account first";
/** The first entry of an account box with nothing chosen. */
export const pickAccountLabel = "Pick the account";

/** compute(plan) -> { imports: [...newest first], accounts: [{ id, name, type, count }], lastImport } for the page header. */
export function compute(plan) {
  const imports = [...(plan.imports ?? [])].sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const accounts = (plan.accounts ?? []).map((a) => ({ id: a.id, name: a.name, type: a.type, count: (plan.transactions ?? []).filter((t) => t.accountId === a.id).length }));
  return { imports, accounts, lastImport: imports[0] ?? null, total: (plan.transactions ?? []).length };
}
