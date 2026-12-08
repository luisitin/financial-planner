// modules/system/help/compute.js -- PURE. The help page's content: the first steps of a plan and which are
// done (from the plan itself), every page grouped by section with what it is for (from the page manifests the
// view passes in), a search over them, and the questions people ask most.
import { matchRank, respell } from "../../../core/search.js";
import { DEMOS } from "../../../core/demo/names.js";
import { whereAnswer } from "./where.js";

/** The accounts the debts step asks about: every debt with a balance (a paid-off one has nothing to fill in). */
export const debtAccounts = (plan) => (plan.accounts ?? []).filter((a) => ["credit", "loan", "mortgage", "student_loan", "other_liability"].includes(a.type) && Number(a.balance) !== 0);

/** The first steps, in order, with how to tell each is done (`done`: nothing left to do; no debts reads as done here). */
export function startSteps(plan) {
  const people = plan.household?.people ?? [];
  const has = (k) => (plan[k] ?? []).length > 0;
  const debts = debtAccounts(plan);
  // a 0% card or a family loan has its rate (0) saved too; Liabilities counts any saved detail
  const debtDetail = new Set((plan.debts ?? []).filter((d) => d.rate !== null && d.rate !== undefined && d.rate !== "" && Number(d.rate) >= 0 && Number(d.minPayment) > 0).map((d) => d.accountId));
  return [
    { id: "people", title: "Who is in the household", why: "Ages drive retirement, Social Security, Medicare and tax.", done: people.some((p) => p.role !== "dependent" && p.birthDate), go: ["household", "people"] },
    { id: "accounts", title: "What you own and owe", why: "Every account, the home and each debt, with today's balance.", done: has("accounts"), go: ["balance", "accounts"] },
    { id: "income", title: "What comes in", why: "Pay, a business, rent, pensions: the starting point for tax and saving.", done: has("income"), go: ["cashflow", "income"] },
    { id: "expenses", title: "What goes out", why: "Bills and spending; a bank file can fill it for you.", done: has("expenses") || has("transactions"), go: ["cashflow", "expenses"] },
    { id: "debts", title: "Each debt's rate and payment", why: "So payoff dates and interest are real.", done: debts.length === 0 || debts.every((a) => debtDetail.has(a.id)), go: ["debt", "payoff"] },
    { id: "goals", title: "What you are saving for", why: "An emergency fund, a home, college, a trip.", done: has("goals"), go: ["goals", "goals"] },
    { id: "retirement", title: "Retirement saving", why: "What goes into the 401(k) and IRA, so Will the money last? can grow it.", done: (plan.retirement?.contributions ?? []).length > 0, go: ["retirement", "contributions"] },
  ];
}

/**
 * The page directory: sections in sidebar order, each page with its title, what it is for and whether it is
 * ready. `manifests`: [{ group, id, title, purpose, status, placeholder, enabled }]; `groups`: [{ id, title, icon, also? }]
 * (`also`: pages of another topic listed first in this one too, as the menu lists them; core/groups.js).
 * With a query, only matching pages, best first, in one list. When no page matches and one mistyped word is near a word
 * the pages use (core/search.js respell: "retirment"), the pages for the corrected words, with `typed` (as typed) and
 * `meant` (what was searched instead); those two fields are there only then (vc-c1, j8-typo-search).
 */
export function directory(manifests, groups, query = "") {
  const q = String(query ?? "").trim();
  const entry = (m) => ({ key: `${m.group}/${m.id}`, group: m.group, id: m.id, title: m.title, purpose: m.purpose ?? "", ready: m.status === "usable" || m.status === "stub", planned: m.status === "planned" || !!m.placeholder, enabled: m.enabled !== false });
  const list = manifests.filter((m) => m.group && m.id && m.enabled !== false);
  if (q) {
    const title = (g) => groups.find((x) => x.id === g)?.title ?? g;
    const found = (qq) => list.map((m) => ({ m, r: matchRank(m, title(m.group), qq) })).filter((x) => x.r >= 0).sort((a, b) => a.r - b.r || a.m.title.localeCompare(b.m.title)).map((x) => entry(x.m));
    const results = found(q);
    const fix = results.length ? null : respell(list, q, { groupTitle: (m) => title(m.group) });
    if (fix) return { query: q, results: found(fix.query), sections: [], typed: fix.typed, meant: fix.query };
    return { query: q, results, sections: [] };
  }
  const sections = groups.map((g) => {
    // a page another topic also lists first (core/groups.js `also`: Debts under Debt, b2-P14), as the menu does
    const also = (g.also ?? []).map((k) => list.find((m) => `${m.group}/${m.id}` === k && m.group !== g.id)).filter(Boolean).map(entry);
    const pages = [...also, ...list.filter((m) => m.group === g.id).sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.title.localeCompare(b.title)).map(entry)];
    // (`also`: how many of `pages` are another topic's, so the section's count is its own pages: "8 pages", d1-P8)
    return { id: g.id, title: g.title, icon: g.icon, pages, ready: pages.filter((p) => p.ready).length, ...(also.length ? { also: also.length, alsoReady: also.filter((p) => p.ready).length } : {}) };
  }).filter((s) => s.pages.length);
  return { query: "", results: [], sections };
}

export const TRY_Q = "Can I try it without my numbers?";
/**
 * The answer to TRY_Q, one sentence set per case, and the families to offer.
 * `on`: the pretend family on screen now (an id of core/demo/names.js DEMOS), or null when the person's own plan is.
 * -> { a, chips: [{ id, label, current }] }
 */
export function tryAnswer(on = null) {
  const now = DEMOS.find((d) => d.id === on) ?? null;
  const whatIf = "To try one change on your own numbers instead, the What-if scenarios pages copy your plan and change one thing.";
  const a = now
    ? `You are doing that now: this is ${now.who.toLowerCase()}, not your plan. Change anything you like; nothing here touches your numbers. Pick another below, or scroll to the top and tap Leave to go back to your plan. Changes here are forgotten when you leave.`
    : `Yes. Pick a pretend family below and tap around; change anything you like. It is kept apart from your plan, so nothing you do there touches your numbers. To come back, scroll to the top and tap Leave; what you changed there is then forgotten. ${whatIf}`;
  return { a, chips: DEMOS.map((d) => ({ id: d.id, label: d.chip, current: d.id === on })) };
}

/** The questions people ask most, in plain words. */
export const FAQ = [
  // where.js holds the words (one sentence shared with Backups and Settings, p13-where-kept); this is the computer's answer, and
  // the view asks whereAnswer() with what it knows (ctx.live.pc)
  { q: "Where is my plan kept?", a: whereAnswer(true) },
  { q: "How are the numbers worked out?", a: "By formulas written into each page, from published tax tables, Social Security's rules and the figures you type. Each page's notes say which formula and where it comes from.", link: { key: "system/methods", label: "How we work out the answers" } },
  // simple first, and everything one tap away (docs/OPTIONAL.md; the Settings card of opt C7): two plain sentences, and only
  // what is true on every page ("most" forms: two still draw their own "More details (optional)", settings/show.js)
  { q: "Can I see everything at once?", a: "Yes: tap a row under an answer, like \"How this is worked out\", and it opens right where it is. To have every \"How this is worked out\" start open, and most forms show all their boxes, tick them in System > Settings under How much to show; your plan stays the same." },
  { q: "What does the AI helper do?", a: "It reads, sorts and explains: it can put bank lines into categories, pull figures out of a statement, or answer a question about your plan. It never changes a number on its own: nothing it suggests reaches your plan until you press apply. It runs on your own computer unless you set it up otherwise." },
  // looking around in a pretend family (gap design #20, core/demo/README.md): the view draws the three choices under the
  // answer (`demos`); the words are tryAnswer()'s, which also knows the answer while a pretend family is on screen
  { q: TRY_Q, a: tryAnswer(null).a, demos: true },
  { q: "When are my changes saved?", a: "When you press Save, Add or a similar button, or check a box. Each page says so in a green line at the top. Typing alone does not save." },
  { q: "Why does a balance differ from my bank's?", a: "The plan uses the balance you typed and the date you typed it. Update it on Net worth, or import a bank file on Transactions." },
  { q: "What does \"in today's dollars\" mean?", a: "A future amount with rising prices taken out, so it buys what that amount would buy today. $100 in 20 years at 3% inflation is about $55 in today's dollars." },
  { q: "How do I keep a copy of my plan?", a: "System > Settings has a \"Download a copy\" button: the whole plan as one file, which the same page can restore. Keep it somewhere safe; it holds your whole financial picture." },
  { q: "Some pages say \"Coming soon\"", a: "They are planned and not built yet. Each says what it will do; you can leave a note on it saying what you want from it." },
];

/** The words of a step with nothing to do in this plan (the debts step with no debt). */
export const NONE_WHY = { debts: "No debts to fill in." };
/**
 * The first steps as Help shows them (p13-help-done-false): a step with nothing to do in this plan (no debts) is neither
 * ticked nor counted, and says so (`none: true`, `why` from NONE_WHY). `done` / `total` count the other steps only.
 * startSteps() and compute() are kept as they were (their `done` reads "nothing left to do").
 * -> { steps: [{ ...step, none? }], done, total, all }  (`all`: every counted step done)
 */
export function stepsToShow(plan) {
  const noDebts = debtAccounts(plan).length === 0;
  const steps = startSteps(plan).map((s) => (s.id === "debts" && noDebts ? { ...s, done: false, none: true, why: NONE_WHY.debts } : s));
  const counted = steps.filter((s) => !s.none);
  const done = counted.filter((s) => s.done).length;
  return { steps, done, total: counted.length, all: done === counted.length };
}

export function compute(plan) {
  const steps = startSteps(plan);
  return { steps, done: steps.filter((s) => s.done).length, total: steps.length, faq: FAQ };
}
