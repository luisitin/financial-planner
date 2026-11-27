export const meta = {
  name: 'ux-review-lean',
  description: 'Lean page audit: the topics not yet reviewed, each page scored on a 390 px phone, read-only',
  phases: [
    { title: 'Audit', detail: 'one auditor per topic, two at a time, read-only' },
  ],
}

const SP = '$SP'
const REPO = '$REPO'
const APP = `${SP}/uxr/app`
const R = `${SP}/uxr/r1`
const PRE = args?.pre ?? {}
const NOTE = args?.note ?? {}
const call = (p, o) => (Object.prototype.hasOwnProperty.call(PRE, o.label) ? Promise.resolve(PRE[o.label]) : agent(p + (NOTE[o.label] ? `\n${NOTE[o.label]}` : ''), o))
const dir = k => `${R}/${k}`

const CHUNKS = [
  { k: 'p1', topic: 'Overview (the home pages and the path)', who: 'H.family(), H.empty(), plan: null and one MidSetup household', routes: 'overview/dashboard overview/start overview/setup overview/plan overview/guide overview/quick overview/next-best-action overview/alerts overview/health-score overview/monthly-review overview/timeline overview/benchmarks overview/guesses overview/pages' },
  { k: 'p2', topic: 'Cash flow (money in and out)', who: 'H.family(), H.empty(), H.freelancer()', routes: 'cashflow/income cashflow/expenses cashflow/budget cashflow/budget-percent cashflow/forecast cashflow/spending cashflow/recurring cashflow/subscriptions cashflow/sinking-funds cashflow/shared-costs cashflow/paycheck cashflow/income-statement cashflow/statement' },
  { k: 'p3', topic: 'What you own and owe, and Property', who: 'H.family(), H.empty(), H.retiredCouple()', routes: 'balance/net-worth balance/accounts balance/assets balance/liabilities balance/liquidity balance/update balance/projection balance/statement property/home property/purchase property/renovation property/rent-vs-buy property/rental property/vehicles' },
  { k: 'p4', topic: 'Debt, and Household', who: 'H.renterDebt(), H.family(), H.empty()', routes: 'debt/payoff debt/credit-cards debt/mortgage debt/refinance debt/ratios debt/credit-score debt/consolidation debt/student-loans household/people household/life-events household/calendar household/contacts household/documents household/kids-money' },
  { k: 'p5', topic: 'Goals, and Career', who: 'H.family(), H.sam(), H.empty(), H.freelancer()', routes: 'goals/goals goals/emergency-fund goals/house goals/education goals/vehicle goals/travel goals/charitable goals/prioritizer career/salary career/offer-compare career/benefits career/equity career/side-income career/business career/human-capital' },
  { k: 'p6', topic: 'Investments', who: 'H.family(), H.patLee(), H.empty() (holdings may need the sample holdings: see ' + 'APPDIR' + '/qa/flows/seed-holdings.js and qa/fixtures/investments-plan.mjs)', routes: 'investments/holdings investments/allocation investments/rebalance investments/fees investments/performance investments/dividends investments/asset-location investments/glide-path investments/risk investments/backtest investments/limits investments/tax-lots investments/employer-stock investments/crypto' },
  { k: 'p7', topic: 'Retirement, first half', who: 'H.patLee(), H.retiredCouple(), H.sam(), H.empty()', routes: 'retirement/annuities retirement/buckets retirement/cash-flow retirement/claiming retirement/contributions retirement/early-access retirement/fire retirement/healthcare retirement/historical retirement/longevity' },
  { k: 'p8', topic: 'Retirement, second half', who: 'H.patLee(), H.retiredCouple(), H.ruth(), H.empty()', routes: 'retirement/projection retirement/social-security retirement/monte-carlo retirement/medicare retirement/pensions retirement/rmd retirement/roth-conversions retirement/sequence-risk retirement/withdrawal-order retirement/withdrawal-strategy' },
  { k: 'p9', topic: 'Taxes', who: 'H.family(), H.freelancer(), H.retiredCouple(), H.empty()', routes: 'taxes/federal taxes/brackets taxes/withholding taxes/estimated taxes/capital-gains taxes/hsa-fsa taxes/projection taxes/state taxes/self-employment taxes/filing-status taxes/documents' },
  { k: 'p10', topic: 'Insurance, and Estate', who: 'H.family(), H.retiredCouple(), H.empty()', routes: 'insurance/policies insurance/life-needs insurance/term-vs-permanent insurance/cash-value insurance/disability insurance/health insurance/ltc insurance/property estate/documents estate/beneficiaries estate/will-worksheet estate/legacy estate/estate-tax estate/gifting estate/inheritance estate/digital' },
  { k: 'p11', topic: 'Transactions (bank lines), and Helpers', who: 'H.family() (it has bank lines; ' + 'APPDIR' + '/qa/fixtures/ holds sample bank files), H.empty()', routes: 'transactions/import transactions/ledger transactions/categorize transactions/categories transactions/rules transactions/transfers transactions/duplicates transactions/reconcile transactions/statements ai/glossary ai/notes ai/reader ai/assistant ai/explain ai/critic ai/categorizer' },
  { k: 'p12', topic: 'What-ifs (scenarios), and Reports', who: 'H.patLee(), H.family(), H.retiredCouple(), H.empty()', routes: 'scenarios/compare scenarios/goal-seek scenarios/stress-tests scenarios/sensitivity scenarios/advisor-plan reports/plan-summary reports/retirement reports/tax reports/statements reports/annual-review reports/if-something-happens reports/export' },
  { k: 'p13', topic: 'Settings, Help and the app\'s own pages', who: 'H.family(), H.empty(), plan: null', routes: 'system/settings system/help system/methods system/assumptions system/backups system/audit system/docs system/diagnostics' },
]

const AUDIT_SCHEMA = { type: 'object', properties: {
  findings: { type: 'array', items: { type: 'object', properties: {
    id: { type: 'string' }, lens: { type: 'string' },
    routes: { type: 'array', items: { type: 'string' } },
    severity: { type: 'integer' }, reach: { type: 'string', enum: ['app', 'many', 'few', 'one'] },
    title: { type: 'string' }, evidence: { type: 'string' }, fix: { type: 'string' },
    files: { type: 'array', items: { type: 'string' } }, effort: { type: 'string', enum: ['S', 'M', 'L'] },
    ownerDecision: { type: 'boolean' },
  }, required: ['id', 'severity', 'reach', 'title', 'evidence', 'fix'] } },
  pageScores: { type: 'array', items: { type: 'object', properties: { route: { type: 'string' }, score: { type: 'integer' }, why: { type: 'string' } }, required: ['route', 'score', 'why'] } },
  ideas: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, why: { type: 'string' }, how: { type: 'string' } }, required: ['title', 'why'] } },
  keep: { type: 'array', items: { type: 'string' } },
  coverage: { type: 'string' },
}, required: ['findings', 'pageScores'] }

const auditPrompt = c => `
You are one of a team reviewing the usability and design of a personal financial planner: a plain-JavaScript web app that a layperson uses on a 390 px phone. In this job you do NOT fix anything: you look, measure and propose. Builders will fix what you find, so be concrete enough that a builder can act without asking you.

The owner, verbatim (2026-11-26): "Get aggressive with UI/UX review and usability. Make it BETTER do not stop". Earlier, also verbatim: "It should feel easy for a layman to open the app and go through it." ; "be aggressive with OPTIONALITY ... Default to less is more and allow more complexity or toggles. We want subtle optional complexity" ; "when a layman clicks on something to go navigate it, at the end of it, there should be a way to go to the next part and the next part".

THE APP UNDER REVIEW is a read-only copy of what is live on the owner's phone: ${APP} (commit d36c246). Never edit, add or delete anything under ${APP} or under ${REPO}; run no git command that changes anything; never push. Write only under your own folder ${dir(c.k)} (create it).

HOW TO LOOK: the browser kit ${SP}/ux/kit.mjs. Read its header and its exported functions first. Start a script with:
  import { ensure, households, open, census, state, go, act, tapText, tapAt, fillBox, back, kb, shot, settle, pages, PHONE, SMALL_PHONE } from "${SP}/ux/kit.mjs";
  const base = await ensure(9900, "${APP}"); const H = await households("${APP}");
  const s = await open({ base, plan: H.family(), route: "overview/dashboard" });   // a real phone: 390 x 844, touch, the sandbox (a pretend plan in that browser only)
Invented households: H.empty() and H.blank() (nothing typed), H.family() (Ana, Bo and a child: the fullest plan), H.sam(), H.jordan(), H.patLee(), H.ruth(), H.retiredCouple(), H.freelancer(), H.renterDebt(), H.demo(), and the *MidSetup ones. plan: null is a brand-new phone. pages("${APP}") lists every page (key, title, group, heavy, requires). census(page) measures every control on the screen (size, name, problems); state(page) says where you are; go(page, route) moves to a page. open() also takes viewport (SMALL_PHONE is 320 px) and dark: true.
Write your scripts as .mjs files under ${dir(c.k)}/ and run them with node; save screenshots under ${dir(c.k)}/shots/ and READ the PNGs with the Read tool: judge from what the screen shows, never from the code alone (read code only to find where a fix belongs). Take viewport-sized screenshots, not giant full-page ones (scroll and shoot again where a page is long), and Read at most about 50 images in all: choose them well. One browser at a time; close it (s.close()) at the end of every script; never stop the shared server on port 9900 (other reviewers use it) and never start another one. Install nothing. Do not run the test suite. Keep memory low. Pages marked requires "ai" or "pc", and builder-only pages, are hidden on a phone without a helper: say so in coverage and review them only where they show.

WHAT IS ALREADY DECIDED (binding: not a problem to report, not to be undone): read ${APP}/docs/DESIGN_LOG.md (the November 2026 entries in full and the "Rule:" lines of the older ones), the "Design rules" in ${APP}/AGENTS.md and ${APP}/docs/OPTIONAL.md. In short: one accent colour; green, amber and red only mean good, attention and bad; exactly one filled button per screen; no bar fixed to the bottom of the screen; one path with Next at the end of every page; technical sections last and folded; the first view shows the least a person needs, with detail one quiet tap away; the household's view never shows build or developer wording; plain words, abbreviations spelled out. If you believe one of these decisions itself hurts usability, say so once, as a finding with ownerDecision true and your evidence.

YOUR JOB: the page-by-page design audit of ${c.topic}. The pages: ${c.routes.split(' ').join(', ')}. Households to use: ${c.who.split('APPDIR').join(APP)}: for each page pick one household with almost nothing typed and one whose plan fills the page.
For EACH page, on a 390 px phone (light; dark for about a third of them; 320 px for two or three):
 (1) First view: does the eye land on the one thing that matters (the answer, in words a layperson can repeat), then on the one action? Is it short? Exactly one filled button? What is above the fold that should not be, and below it that should be above?
 (2) Empty state: does it say what to do first and why; no zeros, empty tables, "null", "NaN", "undefined", or a confident answer built on nothing.
 (3) Words: every title, label, button and help text. Jargon, abbreviations, sentences over 25 words, developer words, a title that does not say what the page answers.
 (4) The page's main task, done once (add, edit, save, remove, or change a what-if): feedback where the eye is, errors that say what to do, Undo after a removal, nothing lost on reload or Back.
 (5) Folds: open each quiet row once. Is what is inside worth a tap, is the label honest, does the shut row say when it holds something of the person's or an error?
 (6) Layout: alignment, spacing, wrapped pills, orphan words, long numbers, tables as stacked records, nothing off the right edge (census and document.documentElement.scrollWidth), taps at least 44 px.
 (7) The way on: is there a sensible Next or "More on this" at the end; does the page hand the person somewhere useful?
 (8) Consistency with its sibling pages: the same words for the same thing, the same order of parts, the same kind of answer line.
Use census() for the mechanical part and spend your judgment on what a person feels. Score every page from 1 to 5 in pageScores ("how finished and easy does this feel to a layperson": 5 a pleasure, 3 fine but forgettable, 1 confusing) with one sentence of why: the lead picks the lowest scores for a redesign. For the two or three weakest pages, describe the redesign you would make (what the first view becomes, in the exact words) as findings of effort M or L.

WHAT A FINDING IS: something that makes a layperson hesitate, misread, mistrust, wait, tap twice, scroll sideways, lose their place or their typing, or miss the next step; or something that looks unfinished or inconsistent beside the rest of the app. Every finding needs evidence you saw yourself (the exact words on screen in quotes, a screenshot path, a measured number) and a concrete fix (the exact new words, layout or behaviour and, where you can find it, the file and helper to change: shared pieces live in core/ui/ (base.css, dom.js, more.js, the form kit), core/app.js is the shell, modules/<group>/<id>/view.js is one page). Where the same weakness shows on several of your pages, make it ONE finding with all the routes and say whether a shared piece could fix it for every page.
Severity: 5 a layperson is stuck, misled about money or loses data; 4 major friction on a main path; 3 clear friction or confusion; 2 polish many people would notice; 1 cosmetic. Reach: app (a shared piece: every page), many (10 or more pages), few, one. Effort: S (under an hour for a builder), M (half a day), L (more).

WRITE AS YOU GO: append each finding and each page's score to ${dir(c.k)}/findings.md the moment you have it, so a restart of the machine loses nothing. If ${dir(c.k)}/findings.md already exists when you start, an earlier run of you was cut off: read it, keep what it holds and continue from the first page it does not cover. At the end write your whole structured result as JSON to ${dir(c.k)}/result.json (the same object you return) and return it: at most your 35 most valuable findings, most valuable first, the score of every page, up to 4 bold ideas and up to 5 things that work well and must not be broken ("keep"). Give every finding an id that starts with "${c.k}-".
`

phase('Audit')
const ONLY = Array.isArray(args?.only) ? args.only : CHUNKS.map(c => c.k)
const MODEL = args?.model ?? 'sonnet'
const LEAN = `\nBUDGET (the week's allowance is short): about 70 tool calls and 30 images in all. Spend them on the pages a person opens most and the ones that feel worst; a page that is fine gets its score and one line. Return at most your 22 most valuable findings. Write findings.md after every page.`
const todo = CHUNKS.filter(c => ONLY.includes(c.k))
const audits = await pipeline(todo, c => agent(auditPrompt(c) + LEAN + (NOTE[c.k] ? `\n${NOTE[c.k]}` : ''), { label: `audit:${c.k}`, phase: 'Audit', schema: AUDIT_SCHEMA, model: MODEL }))
return { done: todo.filter((c, i) => audits[i]).map(c => c.k), failed: todo.filter((c, i) => !audits[i]).map(c => c.k), scores: audits.filter(Boolean).flatMap(a => a.pageScores || []) }
