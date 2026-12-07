// modules/ai/glossary/compute.js -- PURE. The glossary: every money word the app uses, in plain words, with a search
// that ranks the closest names first, the words that matter for this household (from what its plan holds), and the
// topics to browse by; behind the words met on the most pages, a two-minute lesson.
import { TERMS, TOPICS } from "./data/terms.js";
import { LESSONS } from "./data/lessons.js";
import { amortization } from "../../../core/math/finance.js";
import { compute as mortgageCompute } from "../../debt/mortgage/compute.js";

/** Lower case, accents, apostrophes and punctuation off (but "401(k)" and "50/30/20" keep their marks), single spaces. */
export const norm = (s) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/['’]/g, "").replace(/[^a-z0-9%()/]+/g, " ").trim();
const names = (t) => [t.term, ...(t.aka ?? [])].map(norm);

/** The short other names worth showing next to a word (abbreviations such as "FICA"), at most two, none already in its name. */
export function shortNames(t) {
  const bare = (x) => ` ${norm(x).replace(/[()]/g, "")} `;   // "401(k)" and "401k" alike; whole words only
  return (t.aka ?? []).filter((a) => /^[A-Z][A-Z0-9]{1,6}$/.test(a) && !bare(t.term).includes(bare(a))).slice(0, 2);
}

/** The entry whose name or other name is exactly `name` (any case), or null. */
export function find(name, terms = TERMS) {
  const q = norm(name);
  return terms.find((t) => names(t).includes(q)) ?? null;
}

/** A simple plural made singular: "annuities" -> "annuity", "taxes" -> "tax", "trusts" -> "trust" (words over 3 letters). */
const stem = (w) => (w.length > 3 ? w.replace(/ies$/, "y").replace(/(x|ch|sh|ss)es$/, "$1").replace(/([^s])s$/, "$1") : w);
/** `w` starts a word of `text`: at the start, or after a space, "(" or "/". */
const at = (text, w) => ` ${text}`.includes(` ${w}`) || text.includes(`(${w}`) || text.includes(`/${w}`);

/**
 * Search: every entry matching what was typed, best first. 100 its own name exactly, 95 an other name exactly, 85 its
 * own name starts with it, 80 an other name starts with it, 60 a word in a name starts with it, 40 every word typed
 * starts a word of one name (in any order), 20 every word typed starts a word of the definition or example (a one-letter
 * word: the whole phrase must; a single letter alone searches names only). The query as typed and its simple singular
 * are both tried. Ties go A to Z. Nothing typed (or only punctuation): every entry, A to Z.
 */
export function search(query, terms = TERMS) {
  const q = norm(query);
  const abc = (a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base" });
  if (!q) return [...terms].sort(abc);
  const qs = [...new Set([q, q.split(" ").map(stem).join(" ")])];
  const scored = [];
  for (const t of terms) {
    const ns = names(t), own = ns[0];
    let score = 0;
    for (const x of qs) {
      const words = x.split(" ");
      const s = own === x ? 100 : ns.includes(x) ? 95 : own.startsWith(x) ? 85 : ns.some((n) => n.startsWith(x)) ? 80
        : ns.some((n) => at(n, x)) ? 60 : ns.some((n) => words.every((w) => at(n, w))) ? 40 : 0;
      score = Math.max(score, s);
    }
    if (!score) {
      const text = norm(`${t.term} ${(t.aka ?? []).join(" ")} ${t.plain} ${t.example ?? ""}`);
      const inText = (x) => { const words = x.split(" "); return x.replace(/ /g, "").length >= 2 && (words.some((w) => w.length < 2) ? at(text, x) : words.every((w) => at(text, w))); };
      if (qs.some(inText)) score = 20;
    }
    if (score) scored.push({ t, score });
  }
  return scored.sort((a, b) => b.score - a.score || abc(a.t, b.t)).map((x) => x.t);
}

/**
 * The words that matter for this household, by what its plan holds: each account type, a business on the Income page,
 * shares from an employer (each kind of grant its own words), children, someone 50 or over this year (catch-up saving),
 * 60 or over (Medicare, Social Security's full retirement age, required withdrawals). Names that the glossary does not
 * have are skipped.
 */
export const PLAN_WORDS = {
  account: {
    "401k": ["401(k)"], ira: ["IRA"], roth: ["Roth IRA"], hsa: ["HSA"], "529": ["529 plan"], brokerage: ["Cost basis", "Capital gains"],
    crypto: ["Crypto"], cash_value_life: ["Cash value"], credit: ["APR", "Credit utilization"], loan: ["APR", "Amortization"],
    mortgage: ["Escrow", "Amortization"], student_loan: ["Income-driven repayment"],
  },
  business: ["Self-employment tax"],
  equity: { any: ["Vesting"], rsu: ["RSU"], option: ["Stock option"], iso: ["ISO"], nso: ["NSO"], espp: ["ESPP"] },
  children: ["Child tax credit"],
  age50: ["Catch-up contribution"],
  age60: ["Medicare", "Full retirement age", "Required minimum distribution"],
};

export function forPlan(plan, { today = null, terms = TERMS } = {}) {
  const want = [];
  const types = new Set((plan.accounts ?? []).map((a) => a?.type));
  for (const [type, ws] of Object.entries(PLAN_WORDS.account)) if (types.has(type)) want.push(...ws);
  if ((plan.income ?? []).some((x) => x?.type === "business")) want.push(...PLAN_WORDS.business);
  // equity: grants [{ kind: "rsu" | "option", optionType?: "nso" | "iso" }] (a grant with no kind counts as shares), espp [...]
  const grants = plan.equity?.grants ?? [];
  if (grants.length) want.push(...PLAN_WORDS.equity.any);
  if (grants.some((g) => g?.kind !== "option")) want.push(...PLAN_WORDS.equity.rsu);
  const opts = grants.filter((g) => g?.kind === "option");
  if (opts.length) want.push(...PLAN_WORDS.equity.option);
  if (opts.some((g) => g?.optionType === "iso")) want.push(...PLAN_WORDS.equity.iso);
  if (opts.some((g) => g?.optionType !== "iso")) want.push(...PLAN_WORDS.equity.nso);
  if ((plan.equity?.espp ?? []).length) want.push(...PLAN_WORDS.equity.espp);
  const people = plan.household?.people ?? [];
  if (people.some((p) => p?.role === "dependent")) want.push(...PLAN_WORDS.children);
  const year = Number(String(today ?? "").slice(0, 4)) || null;
  const ages = year ? people.filter((p) => p?.role !== "dependent" && p?.birthDate).map((p) => year - Number(String(p.birthDate).slice(0, 4))) : [];
  if (ages.some((a) => a >= 50)) want.push(...PLAN_WORDS.age50);
  if (ages.some((a) => a >= 60)) want.push(...PLAN_WORDS.age60);
  const out = [];
  for (const w of want) { const t = find(w, terms); if (t && !out.includes(t)) out.push(t); }
  return out;
}

/**
 * The household's words, short (usability review p11, 2026-12-07): planWordsFirst(mine, { first = 5 }) -> { shown, more }.
 * The words that come from ages and family lead, in this order: 60 or over (PLAN_WORDS.age60), 50 or over (age50), children
 * (children); the rest keep forPlan()'s order. The first `first` are shown, the others go behind "N more words"; never
 * fewer than three behind it (the rule of core/ui/more.js rest()): then every word is shown and `more` is empty. Pure.
 */
export function planWordsFirst(mine = [], { first = 5, terms = TERMS } = {}) {
  const list = [...(mine ?? [])];
  const lead = [];
  for (const w of [...PLAN_WORDS.age60, ...PLAN_WORDS.age50, ...PLAN_WORDS.children]) {
    const t = find(w, terms);
    const hit = t ? list.find((x) => x === t || x?.id === t.id) : null;
    if (hit && !lead.includes(hit)) lead.push(hit);
  }
  const ordered = [...lead, ...list.filter((x) => !lead.includes(x))];
  if (ordered.length - first < 3) return { shown: ordered, more: [] };
  return { shown: ordered.slice(0, first), more: ordered.slice(first) };
}

/**
 * The question sent to the AI helper for a word the glossary does not have: the word only (cut to 80 characters),
 * never anything from the plan, and an instruction to answer plainly with no yearly dollar limits.
 */
export const askMessages = (word) => [
  { role: "system", content: "You explain US personal finance words to someone who is not a finance person. Answer in two or three plain sentences, with one short example using round invented numbers. No advice, no current-year dollar limits, no jargon left unexplained. If the word is not a money word, say so in one sentence." },
  { role: "user", content: `What does "${String(word ?? "").trim().slice(0, 80)}" mean?` },
];

/** Agency short forms at the start of a source's name, in words a layperson knows. */
const AGENCY = {
  CFPB: "Consumer Financial Protection Bureau", FINRA: "FINRA (the brokers' watchdog)", "SSA POMS": "Social Security staff manual",
  SSA: "Social Security", "LII Wex": "Cornell Law School's legal dictionary", LII: "Cornell Law School",
  SEC: "Securities and Exchange Commission", BLS: "Bureau of Labor Statistics", FDIC: "Federal Deposit Insurance Corporation",
  DOL: "Department of Labor",
};
/** A source's name as shown: the agency spelled out, one dash instead of a second colon ("CFPB: What is..." -> "Consumer Financial Protection Bureau – What is..."). */
export const sourceLabel = (name) => String(name ?? "")
  .replace(/^(?:Cornell Law School )?(CFPB|FINRA|SSA POMS|SSA|LII Wex|LII|SEC|BLS|FDIC|DOL)\b/, (_, m) => AGENCY[m])
  .replace(": ", " – ");

/** The words on screen around a lesson: its row's title, the three parts' headings, the line above its one page, the sources. */
export const LESSON = Object.freeze({ title: "A two-minute lesson", what: "What it is", why: "Why it matters to you", example: "An example", tryIt: "Try it with your own numbers:", sources: "Sources:" });

/** The two-minute lesson behind a word (an entry or its id), or null when the word has only its short meaning. */
export function lessonOf(word, lessons = LESSONS) {
  const id = typeof word === "string" ? word : word?.id;
  return lessons.find((l) => l.id === id) ?? null;
}
/** A lesson's length: the words of its three parts (what it is, why it matters to you, the example). */
export const lessonWords = (l) => [...(l?.what ?? []), ...(l?.why ?? []), ...(l?.example ?? [])].join(" ").trim().split(/\s+/).filter(Boolean).length;
/**
 * The pages a lesson's button may have to find working (a lesson's `withData`): that page's own compute(), whose
 * `hasData` says whether the page works out its answer for this plan, and `missing` what it asks for first ("account":
 * there is none; anything else: figures of the one there is).
 */
const PAGE_DATA = { "debt/mortgage": (plan, today) => mortgageCompute(plan, { today }) };
/**
 * The one page a lesson sends you to, for this plan: { page, says } (`says`: the line above its button, the lesson's own
 * `tryIt` or "Try it with your own numbers:"), { page: null, says } for a line with no button, or null for nothing.
 * Most lessons always have their page. A lesson with `withData` (Velocity banking: the Mortgage page) has its button
 * only when that page works out its answer for this plan (its compute's `hasData`, the very test the page itself makes:
 * a mortgage with a rate and a payment, typed or guessed); when the page would first ask for figures of the account
 * the plan holds, the button stays with the lesson's `notYet.figures` as its line; with no such account at all (or none
 * owed), `notYet.none` alone, no button. Whether the page is built and turned on is the view's to check.
 */
export function tryItOf(l, plan, { today = null } = {}) {
  if (!l?.page) return null;
  const go = { page: l.page, says: l.tryIt ?? LESSON.tryIt };
  if (!l.withData) return go;
  let d = null;
  try { d = plan && typeof plan === "object" ? PAGE_DATA[l.page]?.(plan, today) ?? null : null; } catch { d = null; }
  if (!d || d.error) return null;    // a plan the page cannot read: no promise either way
  if (d.hasData === true) return go;
  if (d.missing === "account") return l.notYet?.none ? { page: null, says: l.notYet.none } : null;
  return l.notYet?.figures ? { page: l.page, says: l.notYet.figures } : null;
}
/** How many pages a word is met on: the pages of its entry's "Where you meet it in the app" list that are built (`isBuilt(key)`). */
export const metOn = (t, isBuilt = () => true) => (t?.pages ?? []).filter((k) => isBuilt(k)).length;

/**
 * Velocity banking's worked example (gap list item 59): the figures its lesson quotes, worked out here so a test can hold
 * the words to them. Invented round inputs; information, not advice. A simple model, said in the lesson: the money left
 * over each month lowers the debt by that much either way (the mortgage's own schedule, `amortization`: interest =
 * balance x rate / 12); the chunk sits on the line, paid down by the leftover, so the line's balance runs chunk, chunk -
 * leftover, ... (its average is `onLine`) and costs the gap between the two rates on that average; the everyday spending
 * is spent evenly through the month, so half of it sits on the line on average (`sitting`) and saves the line's rate on
 * it. `low` is the same with the mortgage at `lowRate`.
 */
export const VELOCITY = Object.freeze({ loan: 200000, years: 30, mortgageRate: 0.06, lineRate: 0.09, spending: 5000, leftOver: 1000, chunk: 10000, lowRate: 0.04 });
export function velocity(x = VELOCITY) {
  const plain = amortization({ principal: x.loan, annualRate: x.mortgageRate, years: x.years });
  const extra = amortization({ principal: x.loan, annualRate: x.mortgageRate, years: x.years, extraPayment: x.leftOver });
  const balances = [];
  for (let b = x.chunk; b > 0.005 && x.leftOver > 0 && balances.length < 1200; b -= x.leftOver) balances.push(b);
  const months = balances.length;
  const onLine = months ? balances.reduce((s, b) => s + b, 0) / months : 0;
  const sitting = x.spending / 2;
  const saved = sitting * x.lineRate * months / 12;
  const cost = (rate) => onLine * (x.lineRate - rate) * months / 12;
  const net = saved - cost(x.mortgageRate), netLow = saved - cost(x.lowRate);
  return {
    payment: plain.payment, years: plain.periods / 12, yearsWithExtra: extra.periods / 12, monthsWithExtra: extra.periods,
    interestSaved: plain.totalInterest - extra.totalInterest,
    months, onLine, sitting, rateGap: x.lineRate - x.mortgageRate,
    rateCost: cost(x.mortgageRate), floatSaved: saved, net, perMonth: months ? net / months : 0,
    low: { rateGap: x.lineRate - x.lowRate, rateCost: cost(x.lowRate), net: netLow },
  };
}

/**
 * compute(plan, { today }) -> { count, topics: [{ key, label, count }], mine: [entries for this household] }
 */
export function compute(plan, params = {}) {
  const today = params.today ?? null;
  const topics = TOPICS.map((x) => ({ ...x, count: TERMS.filter((t) => t.topic === x.key).length })).filter((x) => x.count);
  return { count: TERMS.length, topics, mine: forPlan(plan, { today }) };
}
