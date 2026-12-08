// core/search.js -- finding a page in the owner's own words. Shared by the sidebar search
// (core/app.js) and the All pages directory (modules/overview/pages). PURE.
//
// A person types "what I owe"; the page says "what you owe". So both sides are normalised
// (first person -> second person, punctuation dropped) before matching, and a manifest may
// list `aliases`: the plain phrases people use for that page ("how much am I worth").
// When no phrase matches as a whole, every meaningful word of the query must appear
// somewhere in the page's words (so "how much debt do I have" still finds Debts), compared
// on their stems ("saving", "savings" and "save" are one word) with a few everyday synonyms
// ("house" finds pages that say "home").
//
// PLAIN below adds the phrases people use for pages whose names do not say them ("safety
// cushion", "next move", "can we afford a house", "are we saving enough"), kept here in one
// place so no page's manifest needs touching (2026-11-01, from a phone walk-through where
// those searches found nothing). A phrase of two or more words also matches inside a longer
// question; a one-word alias only matches what it starts with, so "home" (the Dashboard's
// alias) no longer pulls the Dashboard to the top of "buy a home".
//
// 2026-11-02 (the third phone walk-through: whole questions found nothing): amounts ("$30,000",
// "72k") and the household's first names (passed in `opts.ignore`) are left out of the query, so
// "How much will college cost for Cy?" finds Education; more PLAIN phrases ("how much do we have",
// "our will", "second child", "pay cut"); and when no page has every word, `closeShare` ranks the
// closest pages (the menu shows up to five under "Closest pages" for two or more words).

const PRONOUNS = [
  [/\bi am\b/g, "you are"], [/\bi'm\b/g, "you are"], [/\bam i\b/g, "are you"], [/\bdo i\b/g, "do you"], [/\bcan i\b/g, "can you"],
  [/\bi\b/g, "you"], [/\bme\b/g, "you"], [/\bmy\b/g, "your"], [/\bmine\b/g, "yours"], [/\bmyself\b/g, "yourself"],
  [/\bwe\b/g, "you"], [/\bour\b/g, "your"], [/\bus\b/g, "you"],
];
export function normalize(s) {
  let t = String(s ?? "").toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9'\s]+/g, " ").replace(/\s+/g, " ").trim();
  for (const [re, to] of PRONOUNS) t = t.replace(re, to);
  return t.replace(/'/g, "").replace(/\s+/g, " ").trim();
}
// words that carry no meaning for finding a page
export const STOPWORDS = new Set(["a", "an", "the", "of", "to", "in", "on", "for", "and", "or", "is", "are", "am", "be", "do", "does", "did", "have", "has", "had", "can", "could", "should", "would", "will", "what", "which", "where", "when", "how", "much", "many", "you", "your", "yours", "yourself", "it", "its", "this", "that", "there", "with", "about", "from", "page", "pages", "see", "show", "find", "look", "at", "up", "all", "get", "my", "me", "i"]);
export const words = (s) => normalize(s).split(" ").filter((w) => w && !STOPWORDS.has(w));

/**
 * Two pages share a title ("Emergency fund": how long your cash lasts, and the fund you are saving up): the menu says after
 * each what it is, in a few words taken from its own purpose (b2-G3, 2026-11-26). A page not named here that shares its title
 * with another offered page is told apart by its topic.
 */
export const TWINS = { "balance/liquidity": "how long it lasts", "goals/emergency-fund": "your goal" };
/** The few words after a page's title in a list where another offered page has the same title, else "". `pages`: the
 * offered pages ({ group, id, title }); `topicTitle(m)`: the topic's name. */
export function twinWords(m, pages = [], topicTitle = () => "") {
  if (!m) return "";
  const same = pages.filter((x) => x && x !== m && x.title === m.title && `${x.group}/${x.id}` !== `${m.group}/${m.id}`);
  if (!same.length) return "";
  return TWINS[`${m.group}/${m.id}`] ?? String(topicTitle(m) ?? "").toLowerCase();
}

/** The phrases people use for a page, beyond its name and its manifest's aliases (page key -> phrases). */
export const PLAIN = {
  "balance/liquidity": ["emergency fund", "safety cushion", "cushion", "cash I can reach", "how long could we last", "lose my job", "job loss", "laid off"],
  "goals/emergency-fund": ["safety cushion", "cushion", "rainy day", "emergency savings", "how much cash should I keep", "lose my job", "job loss", "laid off"],
  "overview/next-best-action": ["next move", "what next", "what should I do next", "what to do with my money", "spare money", "extra money", "where should my money go", "what to do with a bonus", "what do I do first", "where do I start", "what first"],
  "overview/dashboard": ["where I stand", "left over each month", "am I ok", "am I okay", "are we ok", "how am I doing", "how are we doing"],
  "goals/house": ["the home you can afford", "afford a house", "afford a home", "buy a house", "buy a home", "how much house", "how much home", "down payment", "first home", "bigger house", "bigger home", "move up", "sell and buy", "move house", "moving house", "move home", "moving home", "new house", "bigger place"],
  "property/rent-vs-buy": ["rent or buy", "renting or buying", "buy a house", "buy a home", "should I buy"],
  "property/home": ["my house", "home value", "what my home is worth", "sell my house", "sell the house"],
  "retirement/projection": ["your retirement", "will the money last", "money last", "saving enough", "enough to retire", "can I retire", "run out of money", "on track for retirement", "retire at", "when can I stop working"],
  "retirement/monte-carlo": ["will the money last", "money last", "run out of money", "chance of success"],
  "overview/benchmarks": ["how am I doing", "on track", "saving enough", "compared to others", "am I behind"],
  "retirement/fire": ["retire early", "stop working", "never work again"],
  "cashflow/expenses": ["left over", "how much is left", "what is left each month", "money left", "spend", "my spending", "what we spend", "your month"],
  "cashflow/budget": ["afford to spend", "spending money", "make a budget", "start a budget", "set a budget"],
  "property/purchase": ["afford", "can I afford", "big purchase", "buy something", "save up for", "pay cash or finance"],
  "goals/vehicle": ["new car", "buy a car", "afford a car", "next car"],
  "property/vehicles": ["car costs", "lease or buy", "keep my car", "my car"],
  "insurance/disability": ["can't work", "cannot work", "injured", "too sick to work", "lose my income"],
  "insurance/life-needs": ["life insurance for your family", "if I die", "if something happens to me", "protect my family", "how much life insurance", "enough insurance", "enough life insurance", "die", "died", "dies", "death", "dead", "widow", "widowed", "widower", "if my partner died", "if my husband died", "if my wife died", "if my partner dies", "if one of us dies", "if one of us died"],
  "career/equity": ["stock from work", "company stock", "shares from work", "stock options", "vesting"],
  "investments/employer-stock": ["stock from work", "company stock", "too much company stock"],
  "retirement/medicare": ["medicare at 65", "health insurance at 65", "irmaa", "health care"],
  "retirement/healthcare": ["health insurance before 65", "retire before 65", "marketplace", "obamacare", "aca", "health care"],
  "investments/asset-location": ["what goes where", "which account should hold"],
  "investments/glide-path": ["stocks by age", "how much in stocks at my age"],
  "scenarios/goal-seek": ["what would help", "what would it take", "how much more should I save", "what do I need to change"],
  "scenarios/stress-tests": ["what if the market crashes", "market crash", "recession", "lose my job", "job loss"],
  "scenarios/compare": ["what if", "what happens if", "try a change"],
  "taxes/federal": ["how much tax", "tax bill", "what will I owe", "tax refund", "tax", "taxes", "this year's tax", "refund"],
  // a freelancer's question (round 4, 2026-11-02: "how much should I set aside for taxes" found only Irregular expenses)
  "taxes/estimated": ["set aside for taxes", "set aside for tax", "tax savings", "save for taxes", "how much tax to save", "put aside for taxes", "taxes self employed", "pay my taxes myself"],
  "career/side-income": ["set aside for taxes", "uneven income", "income goes up and down", "count on"],
  "retirement/withdrawal-strategy": ["where to take money from", "how much to take out", "how much can we spend in retirement", "safe withdrawal", "4% rule", "withdraw from savings"],
  "retirement/rmd": ["required withdrawals", "required withdrawal", "the yearly amount the law requires", "required minimum distribution", "rmd", "must take out"],
  "overview/monthly-review": ["monthly check in", "check in", "once a month", "review the month", "monthly routine"],
  "overview/alerts": ["what is wrong", "needs attention", "anything to fix", "what needs fixing"],
  "overview/health-score": ["how healthy", "financial health", "grade my finances", "score"],
  "household/people": ["add my partner", "add a child", "new baby", "my family"],
  "household/life-events": ["having a baby", "getting married", "divorce", "moving house", "new job", "inheritance", "second child", "another baby", "another child", "afford a baby"],
  "estate/documents": ["will", "power of attorney", "living will", "guardian for my kids", "our will", "a will", "will up to date", "my will"],
  "goals/education": ["college costs", "college", "university", "school fees", "529", "save for college", "college cost", "cost of college", "pay for college", "college savings", "saving for college", "tuition"],
  "estate/beneficiaries": ["beneficiary", "who gets my accounts"],
  "cashflow/paycheck": ["take home pay", "net pay", "pay stub", "what comes out of my paycheck"],
  "cashflow/income": ["how much do we make", "household income"],
  "retirement/social-security": ["when to claim", "social security"],
  "debt/payoff": ["pay off debt", "pay off my loans", "which debt first", "paid off", "card paid off", "debt paid off", "debt payoff", "payoff", "car loan", "my debts", "debts", "debt", "credit card debt", "what I owe", "your debts", "when am I debt free"],
  // 2026-11-26 (the owner's usability review, j2-F41: "car loan" found Rental analysis, Renovation and Vehicle; "my debts" listed Net worth first)
  "balance/liabilities": ["car loan", "my debts", "debt", "credit card debt", "loan", "owe", "card", "my loans", "student loan", "what we owe"],
  "overview/plan": ["am I ok", "how am I doing", "my whole plan", "all my results"],
  "investments/fees": ["am I paying too much", "hidden fees"],
  // 2026-11-02, from the third phone walk-through: whole questions as people type them
  "balance/net-worth": ["how much do we have", "how much money do we have", "what are we worth", "how much we have"],
  "debt/credit-cards": ["card paid off", "credit card paid off", "pay off the card", "pay off my card", "credit score", "card utilization", "credit utilization", "under 30%", "card limits"],
  "cashflow/spending": ["more than last month", "spending more", "overspending", "where does the money go", "where the money goes"],
  "cashflow/subscriptions": ["pay for subscriptions", "streaming", "memberships"],
  "debt/mortgage": ["pay off the mortgage early", "pay off my mortgage early", "mortgage early", "extra on the mortgage"],
  "career/offer-compare": ["pay cut", "lower paying job", "change jobs", "job offer", "new job offer"],
  // 2026-11-11 (wave 1, the touch stress test x-3: a page's own heading and the plain word found nothing)
  "household/contacts": ["who to call", "phone numbers", "phone number", "lawyer", "emergency contact", "contacts"],
  "household/documents": ["where your papers are", "papers", "paperwork", "passport", "birth certificate"],
  "system/settings": ["erase", "delete my plan", "start over", "reset", "currency", "download a copy", "language", "font", "large print", "big print", "bigger letters", "larger text", "small print", "hard to read", "zoom", "magnify", "night mode", "too small",
    // 2026-11-26 (vc-c1, j8-search-intent, j8-save-copy: "save a copy" and "back up" never found the Download a copy button; "dark" alone was weak)
    "save a copy", "keep a copy", "back up", "back up my plan", "copy of my plan", "dark", "night", "brightness"],
  // vc-c1 (j8-search-intent): Export's "Download the plan" saves the whole plan as one file too
  "reports/export": ["save a copy", "keep a copy", "download my plan", "spreadsheet"],
  // vc-c1 (j8-search-intent): "how do I use this" listed six pages and not Help
  "system/help": ["how do I use this", "how does this work", "how does this app work", "instructions", "I'm lost"],
  // b2-P5: the step's name, as the top bar shows it on the path (journeys.js PATH_STEPS `name`)
  "overview/setup": ["the questions"],
  "household/calendar": ["reminder", "reminders", "due dates", "when things are due"],
};

// a few everyday words and the word the pages use for them
const SYNONYMS = { house: "home", houses: "home", job: "work", jobs: "work", kid: "child", kids: "child", children: "child", car: "vehicle", cars: "vehicle", auto: "vehicle", taxes: "tax", wage: "pay", wages: "pay", salary: "pay", retiring: "retire", retirement: "retire", paid: "pay", payoff: "pay", overspending: "spending", overspend: "spending" };
/** A word's stem: "savings", "saving" and "save" all become "sav"; plurals and -ed/-ing endings dropped. */
export function stem(w) {
  let t = SYNONYMS[w] ?? w;
  if (t.length > 4 && t.endsWith("ies")) t = t.slice(0, -3) + "y";
  else if (t.length > 3 && t.endsWith("s") && !/(ss|us|is)$/.test(t)) t = t.slice(0, -1);
  if (t.length > 5 && t.endsWith("ing")) t = t.slice(0, -3);
  else if (t.length > 4 && t.endsWith("ed")) t = t.slice(0, -2);
  if (t.length > 3 && t.endsWith("e")) t = t.slice(0, -1);
  return t;
}
const stems = (s) => normalize(s).split(" ").filter(Boolean).map(stem);
// 2026-11-11 (wave 1, the touch stress test N5: "car" listed Career, cards and Medicare before the car pages; "budget"
// listed Expenses first). A query is found in a text as whole words ("car" in "my car") or at the start of a longer word
// ("car" in "career"), never inside a word ("car" in "Medicare"). Whole words rank before word starts at every level.
const W = (s) => ` ${s} `;
/** `q` (normalised) is in the normalised text `t` as whole words, compared on their stems ("card" is in "credit cards"). */
const whole = (t, q) => !!t && !!q && (W(t).includes(W(q)) || W(stems(t).join(" ")).includes(W(stems(q).join(" "))));
/** `q` is in `t` starting at a word's start (the last word of `q` may be the start of a longer word). */
const starts = (t, q) => !!t && !!q && W(t).includes(` ${q}`);
/** hasWords(text, query): the query's words are in the text as words or word starts (a topic name: core/app.js). */
export const hasWords = (text, query) => starts(normalize(text), normalize(query));
/**
 * A phrase `a` (an alias) and the query: 0.1 the same; 0.25 the query's words, as typed, are words of the phrase ("car"
 * in "buy a car"), or a longer question holds the whole phrase; 0.5 the phrase starts with what is typed so far ("who to
 * cal"); -1 not. A word of a phrase found only by its stem ("cards" in "card paid off") is not a name-level hit: the
 * page is still found lower down (every word somewhere), after pages whose own words say it (system/help's test).
 */
export function aliasHit(q, a) {
  if (!a) return -1;
  if (a === q) return 0.1;
  if (W(a).includes(W(q)) || (a.includes(" ") && whole(q, a))) return 0.25;
  if (W(a).startsWith(` ${q}`)) return 0.5;
  return -1;
}

/**
 * How well page `m` (a manifest) in topic `groupTitle` matches `query`.
 * -1 no match; 0 page name or alias; 1 topic name; 2 purpose sentence; 3 every meaningful word found somewhere.
 * Lower is better. Callers keep their own ordering rules on top of this. (matchScore's level, 2026-11-11.)
 */
export function matchRank(m, groupTitle, query, opts = {}) {
  const r = matchScore(m, groupTitle, query, opts);
  return r < 0 ? -1 : Math.floor(r);
}
/**
 * matchRank's finer order inside each level (2026-11-11, wave 1): what the menu and All pages sort by. Level 0: the name
 * is the query 0, a phrase is the query 0.1, the name holds it as whole words 0.2, a phrase holds it (or a longer
 * question holds a whole phrase) 0.25, the name or a phrase starts with what is typed so far 0.5. Topic name 1 (a word
 * start 1.5), purpose 2 (2.5), every word somewhere 3. A hit inside a word ("car" in Medicare) is no hit.
 */
export function matchScore(m, groupTitle, query, opts = {}) {
  const raw = normalize(query);
  if (!raw) return 0;
  const q = cleanQuery(query, opts.ignore) || raw;   // only a name or an amount: search for it as typed
  const title = normalize(m.title), group = normalize(groupTitle), purpose = normalize(m.purpose);
  const aliases = [...(m.aliases ?? []), ...(PLAIN[`${m.group}/${m.id}`] ?? [])].map(normalize);
  const byName = title === q ? 0 : whole(title, q) ? 0.2 : starts(title, q) ? 0.5 : -1;
  const named = Math.min(...[byName, ...aliases.map((a) => aliasHit(q, a))].map((r) => (r < 0 ? 9 : r)));
  if (named < 9) return named;
  if (whole(group, q)) return 1;
  if (starts(group, q)) return 1.5;
  if (whole(purpose, q)) return 2;
  if (starts(purpose, q)) return 2.5;
  const hay = ` ${stems([title, group, purpose, ...aliases].join(" ")).join(" ")}`;
  const qs = words(q).map(stem);
  if (qs.length && qs.every((w) => hay.includes(` ${w}`))) return 3;
  return -1;
}
export const matches = (m, groupTitle, query, opts) => matchRank(m, groupTitle, query, opts) >= 0;

/**
 * The query as matched: normalised, without amounts ("$30,000", "30,000", "30k"; never "401k" or "529") and without the words in `ignore` (the
 * household's first names, passed by the caller, so "college for Cy" finds the college page). An apostrophe-s on a name
 * goes with it ("Bo's"). (2026-11-02)
 */
export function cleanQuery(query, ignore = []) {
  const names = new Set((ignore ?? []).map((n) => normalize(n)).filter((n) => n && !n.includes(" ") && !STOPWORDS.has(n)));
  const raw = String(query ?? "").replace(/\$\s?\d[\d,.]*\s?[km]?\b/gi, " ").replace(/\b\d{1,3}(?:,\d{3})+(?:\.\d+)?\b/g, " ").replace(/\b(?!401k\b|403b\b)\d+(?:\.\d+)?\s?k\b/gi, " ");
  return normalize(raw).split(" ").filter((w) => w && !names.has(w) && !names.has(w.replace(/s$/, ""))).join(" ");
}

/**
 * closeShare(m, groupTitle, query, opts) -> 0..1: the share of the query's meaningful words found in the page's words, a
 * word in the page name or a phrase counting double, for "Closest pages" when no page has every word (2026-11-02, the
 * third walk-through: one extra word gave "No page matches"). The caller shows these only for two or more meaningful
 * words and a share of at least half.
 */
export function closeShare(m, groupTitle, query, opts = {}) {
  const qs = words(cleanQuery(query, opts.ignore)).map(stem);
  if (!qs.length) return 0;
  const aliases = [...(m.aliases ?? []), ...(PLAIN[`${m.group}/${m.id}`] ?? [])].map(normalize);
  const strong = ` ${stems([m.title, ...aliases].join(" ")).join(" ")}`;
  const weak = ` ${stems([groupTitle, m.purpose].join(" ")).join(" ")}`;
  let got = 0;
  for (const w of qs) got += strong.includes(` ${w}`) ? 2 : weak.includes(` ${w}`) ? 1 : 0;
  return qs.some((w) => strong.includes(` ${w}`)) ? got / (2 * qs.length) : 0;   // at least one word in the page name or a phrase
}

// ---------------------------------------------------------------- Best matches (2026-11-26, the owner's usability review)
// j1-search-rank: "debt" listed Pay off debts 9th, under every page of the topic "Assets and debts"; "spend" listed four
// retirement pages above Expenses. While a word is typed the menu first draws up to five pages named for it, from every
// topic, then the topics as before (design log 2026-09-15 ranks inside them).
/** The path's pages (Your plan, the Dashboard, then the step pages in order): the same list as
 * modules/overview/guide/journeys.js PATH_STEPS (tests/ub-b2-shell.test.mjs keeps the two the same). */
export const PATH_PAGES = Object.freeze(["overview/plan", "overview/dashboard", "overview/setup", "cashflow/expenses", "debt/payoff", "balance/liquidity", "insurance/life-needs", "retirement/projection", "scenarios/goal-seek", "retirement/withdrawal-strategy", "retirement/rmd", "goals/house", "goals/education", "taxes/federal"]);
/** The page's own title holds the query: 0 it is the query, 1 holds it as words, 2 a word starts with it; else -1. */
export function titleHit(m, query, opts = {}) {
  const q = cleanQuery(query, opts.ignore) || normalize(query), t = normalize(m?.title);
  if (!q || !t) return -1;
  return t === q ? 0 : whole(t, q) ? 1 : starts(t, q) ? 2 : -1;
}
/**
 * The menu's "Best matches" for a typed word: up to `max` pages named for it, from every topic. Only strong hits (b2-P8:
 * prefix and phrase-holds-the-word hits filled the block with weak pages, "Mortgage" for "insurance", "Settings" for
 * "print"): a page whose title is the word ("Budget"); a page one of whose plain phrases is the word ("car loan" -> Debts,
 * Pay off debts; "budget" -> Expenses); a title that holds the word as a whole word ("Pay off debts" for "debt"). The
 * path's pages first only among title hits; else the page's own order. Two pages with one title are listed once (b2-G3).
 * `pages`: offered manifests; `groupTitle(m)`: its topic's name. Pure.
 */
export function bestMatches(pages, query, { groupTitle = () => "", groupAt = () => 0, ignore = [], max = 5 } = {}) {
  if (!normalize(query)) return [];
  const pathAt = (m) => { const i = PATH_PAGES.indexOf(`${m.group}/${m.id}`); return i < 0 ? 99 : i; };
  const q = cleanQuery(query, ignore) || normalize(query);
  const hits = [];
  for (const m of pages ?? []) {
    const t = titleHit(m, query, { ignore }), s = matchScore(m, groupTitle(m), query, { ignore });
    const tier = t === 0 ? 0 : s === 0.1 ? 1 : t === 1 ? 2 : -1;
    // then: the page's topic is named for the word too ("tax": the Taxes pages before Estate tax), the menu's topic order
    if (tier >= 0) hits.push({ m, tier, topic: whole(normalize(groupTitle(m)), q) ? 0 : 1, g: groupAt(m) });
  }
  // vc-c1 (j8-search-intent): only while the three tiers above found no page, a longer question that holds one of a page's
  // phrases of two or more meaningful words ("what if I lose my job" holds "lose my job"); the phrase with more meaningful
  // words first, then the path's pages, the topic order and the page's own order. No list that had a page changes.
  if (!hits.length) {
    for (const m of pages ?? []) {
      const n = Math.max(0, ...[...(m.aliases ?? []), ...(PLAIN[`${m.group}/${m.id}`] ?? [])].map(normalize)
        .filter((a) => q.length > a.length && words(a).length >= 2 && whole(q, a)).map((a) => words(a).length));
      if (n) hits.push({ m, tier: 3, n, g: groupAt(m) });
    }
    hits.sort((a, b) => b.n - a.n || pathAt(a.m) - pathAt(b.m) || a.g - b.g || (a.m.order ?? 100) - (b.m.order ?? 100));
  }
  hits.sort((a, b) => a.tier - b.tier || (a.tier !== 1 ? pathAt(a.m) - pathAt(b.m) : 0) || a.topic - b.topic || a.g - b.g || (a.m.order ?? 100) - (b.m.order ?? 100));
  const seen = new Set(), out = [];
  for (const { m } of hits) { const k = normalize(m.title); if (seen.has(k)) continue; seen.add(k); out.push(m); if (out.length >= max) break; }
  return out;
}

// ---------------------------------------------------------------- one slip forgiven (2026-11-26, vc-c1: j8-typo-search)
// On a phone keyboard one wrong letter ("retirment", "mortage", "socal security") found nothing at all. When no page
// matches, a word of five letters or more that no page uses is swapped for the nearest word the pages do use, and the
// menu, Help and All pages say so in one sentence (respellLine). It never runs while a page matches.
/**
 * editDistance(a, b, max): the optimal string alignment distance (inserting, deleting or changing a letter, or swapping two
 * neighbouring letters, each costs 1; a textbook formula). Returns max + 1 as soon as it is plainly over `max`: the lengths
 * differ by more, or every cell of a row is over it.
 */
export function editDistance(a, b, max = Infinity) {
  a = String(a ?? ""); b = String(b ?? "");
  if (Math.abs(a.length - b.length) > max) return max + 1;
  if (!a.length || !b.length) return Math.max(a.length, b.length);
  let prev2 = null, prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      row[j] = v;
      if (v < low) low = v;
    }
    if (low > max) return max + 1;
    prev2 = prev; prev = row;
  }
  return prev[b.length];
}
/**
 * spellWords(pages, groupTitle) -> Map(word -> how many pages use it): the normalised words of four letters or more, never a
 * STOPWORD, of each page's title, manifest aliases, PLAIN phrases and topic name (`groupTitle(m)`). Purposes are left out:
 * their long sentences would offer odd fixes.
 */
export function spellWords(pages, groupTitle = () => "") {
  const count = new Map();
  for (const m of pages ?? []) {
    const own = new Set();
    for (const t of [m.title, groupTitle(m), ...(m.aliases ?? []), ...(PLAIN[`${m.group}/${m.id}`] ?? [])]) {
      for (const w of normalize(t).split(" ")) if (w.length >= 4 && !STOPWORDS.has(w)) own.add(w);
    }
    for (const w of own) count.set(w, (count.get(w) ?? 0) + 1);
  }
  return count;
}
/**
 * respell(pages, query, { groupTitle, ignore }) -> null | { typed, query, fixed: [[typedWord, meantWord], ...] }.
 * Null at once when the query is empty or any page matches it (so it costs one early-exit scan while results show).
 * Else each meaningful word of five letters or more that no page uses (nor its stem) becomes the nearest word the pages use:
 * 1 edit for 5 to 7 letters, 2 for 8 or more; a tie goes to the word more pages use, then A to Z. Null when nothing was
 * replaced or the corrected query still matches no page. The household's first names (`ignore`) are never touched.
 */
export function respell(pages, query, { groupTitle = () => "", ignore = [] } = {}) {
  const cq = cleanQuery(query, ignore);
  if (!cq) return null;
  const list = pages ?? [];
  const any = (qq) => list.some((m) => matchScore(m, groupTitle(m), qq, { ignore }) >= 0);
  if (any(query)) return null;
  const dict = spellWords(list, groupTitle);
  const known = new Set([...dict.keys()].map(stem));
  const fixed = [];
  for (const w of new Set(cq.split(" "))) {
    if (w.length < 5 || STOPWORDS.has(w) || !/^[a-z]+$/.test(w) || dict.has(w) || known.has(stem(w))) continue;
    const max = w.length >= 8 ? 2 : 1;
    let pick = null, pd = max + 1, pn = 0;
    for (const [d, n] of dict) {
      if (Math.abs(d.length - w.length) > max) continue;
      const e = editDistance(w, d, max);
      if (e > max) continue;
      if (e < pd || (e === pd && (n > pn || (n === pn && d < pick)))) { pick = d; pd = e; pn = n; }
    }
    if (pick) fixed.push([w, pick]);
  }
  if (!fixed.length) return null;
  const typed = String(query ?? "").trim();
  let meant = typed.toLowerCase();
  for (const [w, d] of fixed) meant = meant.replace(new RegExp(`(^|[^a-z])${w}(?![a-z])`, "g"), `$1${d}`);
  meant = meant.replace(/\s+/g, " ").trim();
  if (!any(meant)) return null;
  return { typed, query: meant, fixed };
}
/** The one sentence the menu, Help and All pages show over a respelled search. */
export const respellLine = (fix) => `No page matches “${fix.typed}”. Showing pages for “${fix.query}”.`;
