// tests/ud-d3-words-back.mjs -- the words usability track ud/d3 (2026-11-26) changed on purpose in three overview computes, put
// back as they were, for the older invariance tests that digest whole compute outputs (tests/one-answer-invariance.test.mjs,
// tests/worked-balance-invariance.test.mjs, modules/transactions/categories/module.test.mjs). Each puts the words back before its
// digest, so every other byte is still checked against the commit it was written from. No figure is put back: the words only.
//   - Life timeline (p1-29): a goal's event detail. "$20,000 by June 30. Behind: needs about $1,200 a month." was
//     "$20,000 due. Behind: about $1,200 a month is needed."; "... Saving starts in December, once the emergency fund has one
//     month in it." was "... Saving for it starts in December 2026, when its turn comes on Next best action."
//   - Needs attention (p1-22): two set-up rows' details ("every forecast" was "every projection"; "Your plan needs" was
//     "The app needs").
//   - Monthly check-in (p1-12, p1-13, p1-29, fix round P14): three step titles, the net-worth step's "Save them with ..." line,
//     the bank-file and filing lines, and the goals step's waiting sentence.
// tests/ud-d3-invariance.test.mjs compares these computes with the code before the track over every invented household, words
// taken out on both sides; this file is for the tests whose "before" is a stored digest.
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "December" (no year: within the next twelve months of `today`) or "February 2028" -> "December 2026", as monthWords said it. */
function monthYear(word, year, today) {
  if (year) return `${word} ${year}`;
  const m = MONTHS.indexOf(word) + 1;
  const y = Number(String(today).slice(0, 4)), tm = Number(String(today).slice(5, 7));
  return `${word} ${m >= tm ? y : y + 1}`;
}

/** A Life timeline goal event's detail, as it read before ud/d3. */
export function goalDetailBack(detail, today) {
  const m = /^(\S+) by [A-Z][a-z]+ \d{1,2}(?:, \d{4})?\. (.+)$/.exec(String(detail ?? ""));
  if (!m) return detail;
  const [, amount, rest] = m;
  const wait = /^Saving starts in ([A-Z][a-z]+)(?: (\d{4}))?, once .+\.$/.exec(rest);
  if (wait) return `${amount} due. Saving for it starts in ${monthYear(wait[1], wait[2], today)}, when its turn comes on Next best action.`;
  const behind = /^Behind: needs (.+) a month\.$/.exec(rest);
  if (behind) return `${amount} due. Behind: ${behind[1]} a month is needed.`;
  if (rest === "On track at what goes in each month.") return `${amount} due. On track at what goes in each month.`;
  return detail;
}

const walk = (v, fn) => {
  if (Array.isArray(v)) return v.map((x) => walk(x, fn));
  if (v && typeof v === "object") { const o = fn(v); return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, walk(x, fn)])); }
  return v;
};

/** The Life timeline's output with every goal event's detail as before. */
export const timelineBack = (d, today) => walk(d, (o) => (o.kind === "goal" && typeof o.detail === "string" && /^goal-/.test(String(o.id ?? "")) ? { ...o, detail: goalDetailBack(o.detail, today) } : o));

const ALERTS = [
  ["Net worth, the emergency fund and every forecast start from your balances.", "Net worth, the emergency fund and every projection start from your balances."],
  ["Your plan needs your income to check your spending, your debts and how much you save.", "The app needs your income to check your spending, your debts and how much you save."],
];
/** Needs attention's output with the two set-up rows' details as before. */
export const alertsBack = (d) => walk(d, (o) => {
  if (typeof o.detail !== "string") return o;
  const hit = ALERTS.find(([now]) => o.detail === now);
  return hit ? { ...o, detail: hit[1] } : o;
});

const TITLES = { "Add this month's bank file": "Bring in the bank files", "Sort the new transactions": "File what came in", "Compare spending with your budget": "Spending against the budget" };
/** One check-in step (or its firstTodo) as before. */
function stepBack(s, today) {
  const o = { ...s };
  if (typeof o.title === "string" && TITLES[o.title]) o.title = TITLES[o.title];
  if (typeof o.detail !== "string") return o;
  let t = o.detail;
  if (o.id === "net-worth") { const m = /^Today's totals: (\S+)\.$/.exec(t); if (m) t = `Today's totals: ${m[1]}. Save them with "Save today's totals", at the bottom of Net worth, to build the history.`; }
  if (t === "The app works without one; add a file from your bank to see where the money really went." || t === "The app works without them; add a file from your bank to see where the money really went.")
    t = "Optional: the app works without transactions; import a bank file to see real spending.";
  if (t === "Comes after the bank file.") t = "Comes after the bank files.";
  if (t === "Needs a bank file.") t = "Needs the bank files.";
  t = t.replace(/^(Every transaction in .+) is sorted\.$/, "$1 is filed.");
  if (o.id === "goals") t = t.replace(/ Saving for (.+?) starts in ([A-Z][a-z]+)(?: (\d{4}))?, once [^.]+\.$/, (_, who, mon, yr) => {
    const many = /^(\d+) goals$/.exec(who);
    return ` ${many ? `${many[1]} start` : `${who} starts`} in ${monthYear(mon, yr, today)}, when its turn comes on Next best action.`;
  });
  o.detail = t;
  return o;
}
/** The Monthly check-in's output as before. */
export function reviewBack(d, today) {
  if (!d || typeof d !== "object" || !Array.isArray(d.steps)) return d;
  return { ...d, steps: d.steps.map((s) => stepBack(s, today)), ...(d.firstTodo ? { firstTodo: stepBack(d.firstTodo, today) } : {}) };
}

/** By page key: the page's output with ud/d3's words put back (any other key: as it is). */
export function udWordsBack(key, v, today) {
  if (v === null || v === undefined || typeof v !== "object") return v;
  if (key === "timeline" || key === "overview/timeline") return timelineBack(v, today);
  if (key === "alerts" || key === "overview/alerts") return alertsBack(v);
  if (key === "review" || key === "overview/monthly-review") return reviewBack(v, today);
  return v;
}
