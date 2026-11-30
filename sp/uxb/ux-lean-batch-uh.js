export const meta = {
  name: 'ux-lean-batch-uh',
  description: 'One small usability fix from the review: built in its own worktree, then checked independently before the lead lands it',
  phases: [
    { title: 'Build', detail: 'one builder fixes the finding with tests', model: 'opus' },
    { title: 'Check', detail: 'an independent checker tries the page as a person and hunts for regressions', model: 'sonnet' },
  ],
}
const SP = '$SP'
const TRACKS = {
  h1: {
    base: '94c4294', ports: '9760 to 9769', files: 'modules/retirement/roth-conversions/** plus new tests',
    what: `FINDING p8-roth-first-view-dense (severity 4; read it in full in ${SP}/uxr/r1/p8/findings.md and result.json by its id, pictures in ${SP}/uxr/r1/p8/shots/). The first view of Roth conversions (retirement/roth-conversions) stacks jargon, two grey notices and a sentence of about 30 words before any choice.

WHAT TO BUILD (words and layout; the figures the page works out must not change)
1. The first view is the answer and its one action. For a household the page has an answer for, one sentence a person can repeat ("Moving about $183,600 to a Roth in 2026 would leave you about $18,261 better off at the end." is the reviewer's example; use the page's own figures) and one filled button, the page's existing way to use the plan. Read the view first and list its states in your notes (an answer to use, already best or nothing worth moving, nothing to convert, not known yet because nothing is saved, the plan already applied): every state keeps a true headline of the same kind.
2. The two information boxes go into one quiet part of core/ui/more.js with a plain title that says what it holds (for example "What this assumes"); the long sentence about the extra tax becomes one short line; a word of jargon is said in plain words where it is first met, or moves into that part.
3. Nothing the page can do today is lost: the existing parts and flows (the best mix of all three, the chunks, Use this, the confirm and its Undo, the notes about Social Security) stay reachable in one tap from the first view and keep working. What docs/OPTIONAL.md says must stay in sight stays in sight.`,
  },
  h2: {
    base: '94c4294', ports: '9750 to 9759', files: 'modules/retirement/buckets/** plus new tests',
    what: `FINDING p7-buckets-zeros (severity 4; read it in full in ${SP}/uxr/r1/p7/findings.md and result.json by its id, pictures in ${SP}/uxr/r1/p7/shots/). Three buckets (retirement/buckets) shows "$0" for cash, "$0" for bonds and a ten-row list of mostly "$0", under a headline that is not an answer.

WHAT TO BUILD (words and layout; the figures the page works out must not change; compute.js may gain only a pure additive helper if the sentence needs one)
1. The first line is the answer for every state of the page. When the next ten years of withdrawals are small, it says so in plain words from the page's own figures ("Social Security and your pay cover your spending until 2032, so you need almost nothing in cash or bonds." is the reviewer's example); when they are not, it says how much to keep in cash and in bonds and why, in one sentence; a plan with nothing saved or no retirement yet gets what to do first, never zeros.
2. Rows that are "$0" are not listed: one line says how many years need nothing. "The withdrawals it covers" goes behind one quiet part of core/ui/more.js whose title says what it holds (for example "10 years of withdrawals"). A figure of zero is never shown as a big figure.
3. Nothing the page can do today is lost, and every word on screen is plain.`,
  },
  h3: {
    base: '94c4294', ports: '9740 to 9749', files: 'modules/retirement/cash-flow/** plus new tests',
    what: `FINDING p7-cashflow-wall (severity 4; read it in full in ${SP}/uxr/r1/p7/findings.md and result.json by its id, pictures in ${SP}/uxr/r1/p7/shots/). Year by year (retirement/cash-flow) opens with three dollar totals and then a wall of about 37 text rows.

WHAT TO BUILD (words and layout; the figures the page works out must not change)
1. The first card is a sentence answer from the page's own figures ("The money lasts to 2062, age 99 for Pat." and one more, "You take $761,923 from savings in all." are the reviewer's examples); every state of the page keeps a true headline (the money runs out and when, not known yet, nothing typed).
2. The two choice boxes at the top go behind one quiet row "Change the view" (a part of core/ui/more.js; it says when a choice differs from the usual one).
3. On a phone each year is a short record: first line the year (and the age) and what is left, second line "Spending $34,729 · Income $40,000 · From savings $0" in that spirit, leaving out pieces that are "$0". The first years are shown (about five) with "All years" one tap away; the wide-screen table stays for wide screens (the .only-wide and .only-narrow pattern of AGENTS.md).
4. This page lets a person tap a year and change it ("Change this year", saved as a happening, with its mark on the row, its remove and its Undo): all of that keeps working exactly as its README and tests say, from the new rows too.`,
  },
  h4: {
    base: '94c4294', ports: '9730 to 9739', files: 'modules/career/side-income/** plus new tests',
    what: `FINDING p5-side-income-open-12 (severity 4; read it in full in ${SP}/uxr/r1/p5/findings.md and result.json by its id, pictures in ${SP}/uxr/r1/p5/shots/). Side income (career/side-income) opens with twelve empty boxes before any answer.

WHAT TO BUILD
1. The answer first: when the page has figures, its first line is the figure to plan with in plain words ("Count on $600 a month" is the reviewer's example; use the page's own answer), then one short sentence of why ("Pay that jumps around is safer to plan at a low month."). With nothing typed, the first view says what to do first in one sentence, never zeros.
2. A quick way before the twelve boxes: two chips ("About the same each month" / "Up and down") and one box ("A usual month"). Saving it writes, through ctx.store.update, the months the page's compute already reads (no new field in the plan), says what it did in the green line, and can be undone. If that cannot be done without a new field, build the rest and say so under "not done".
3. The twelve month boxes are folded shut behind one part of core/ui/more.js whose title says what it holds ("What came in each month: none typed" / "7 months typed"); opening or closing it changes nothing in the plan.
4. Every figure the page works out from the same typed months is the same as before (prove it with an invariance test of compute across the invented households), and everything the page can do today is still reachable in one tap.`,
  },
}
const K = (args && args.key) || 'h1'
const t = TRACKS[K]
const WT = `${SP}/uxb/uh/${K}/wt`, DIR = `${SP}/uxb/uh/${K}`
const HOUSE = `House rules (they bind you). The app: a personal financial planner in plain ES modules, no framework; read AGENTS.md first (the module contract, the design rules, "simple first, detail on request"), then docs/CONVENTIONS.md sections on forms, parts (core/ui/more.js) and the shared look, and the README of each module you touch. The owner reads it on a 390 px phone: plain words, 44 px tap targets, one filled button per first view, nothing off the right edge, also right at 320 px and in dark mode. Work only in ${WT} (a git worktree, detached HEAD; never run git stash; never push; never touch another worktree). You may edit only: ${t.files}. Never edit core/**, docs/DESIGN_LOG.md, docs/WORKBOARD.md, docs/FEEDBACK.md, docs/TEAM.md, AGENTS.md, modules/registry.js, tests/golden/**, or these folders of another builder: goals/emergency-fund, goals/vehicle, goals/travel, goals/charitable, debt/student-loans, debt/consolidation, taxes/state, taxes/self-employment, taxes/filing-status, taxes/documents, balance/projection, balance/statement, cashflow/statement. A choice the owner made is never undone or proposed again: every "Owner chose:" line of docs/DESIGN_LOG.md and row 10 of R9 in docs/OPTIONAL.md stand; build inside them and say under "not done" what could not be done without undoing one. view.js changes the plan only through ctx.store.update on a save; a save confirms itself with ui.notice("ok", ...). compute.js stays pure. No dynamic import() in app code. No new global CSS: scope anything extra inside the page's root element. modules/ai/glossary/module.test.mjs reads every run of two to six capital letters in a view's source text as a money abbreviation that must be explained, even in code: compare tag names in lower case, and a short name such as the tax form's must be explained in plain words where it is first said. Counts in tests/first-view.known.json may only go down. The repository is public: examples and tests use only the invented households in qa/ and invented file names (never a real name, employer, balance, address or account number). Never write a model name or model id in any file, code comment or commit message. Do not use the task-list tools (TaskCreate, TaskUpdate); keep notes in ${DIR}/build.md. Servers you start use ports ${t.ports} only and are stopped by their pid only (never pkill or killall). A walk script that taps something drawn where its last tap landed waits a full second first (the shell's tap guard swallows a second tap on the same spot for 0.8 s). Do NOT run the whole "npm test" (the lead runs it at landing); run tests with node --test --test-concurrency=2 <files> and never pipe a check into tail or anything that hides a failure. Be economical: this is one small fix; read what you need and take at most six phone screenshots (node tools/shot.mjs <group>/<id> shows how pages are opened; the reviewer's scripts show how the finding was reproduced).`
const FINISH = `FINISH. New tests go in a new file tests/uh-${K}-*.test.mjs (plus the module's own module.test.mjs where its rules ask, for example the test that opening a part writes nothing); change an existing test file only where it pins words or behaviour you changed on purpose, with a one-line comment. One commit per change that a person would notice (one or two commits in all), each with exactly one line under Unreleased in CHANGELOG.md starting "- [design:claude-b] " that says what a person now sees, and a message ending with these three lines exactly: "Agent: claude-b" and then the two lines of ${SP}/handover/trailer.txt. Commit with: git -c user.name=Claude -c user.email=noreply@anthropic.com commit ... Update the README of each module you changed. Write ${DIR}/design-log.md: one entry per change in the six-line shape the top entries of docs/DESIGN_LOG.md have (a "## 2026-11-26  <title> (<finding id>)" heading, then Finding:, "Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.", Builder chose:, Changed:, Rule:). Then run and report exactly: the module.test.mjs of every module you changed and of every module that imports a file you changed (grep), tests/uh-${K}-*.test.mjs, tests/first-view*.test.mjs, tests/first-view/*.test.mjs, tests/more.test.mjs, tests/modules.test.mjs, tests/wording*.test.mjs, tests/static-host.test.mjs; npm run -s check; node tools/leak-guard.mjs --worktree. Then the WIDE list: node --test --test-concurrency=3 tests/*invariance*.test.mjs, the module.test.mjs of every modules/*/* folder that holds an invariance*.json, modules/overview/guide/module.test.mjs (every ask of the guide that says tap X must name a button its page really draws: if you rename or remove a button, say the old and new words under "for the lead") and modules/ai/glossary/module.test.mjs. These hold stored digests of whole pages. Where one fails only because you changed words on purpose: do NOT rewrite stored digests and never use PRINT=1; put the changed words back before the digest with a small words-back helper in a new file tests/uh-${K}-words-back.mjs (as tests/ud-d3-words-back.mjs and tests/uc-words-back.mjs do), wired into each failing test with a one-line comment, so the stored digests are met exactly as they stand. Where one fails because a figure moved, that is a bug of yours to fix. (tests/ud-d3-invariance.test.mjs "the words did change somewhere" can fail only because of where this worktree sits: say so and go on.) Last, look at each changed page on a 390 px phone and at 320 px with the invented family (and one household in another state of the page), read the pictures, and fix what you see.`
const BUILD_SCHEMA = { type: 'object', properties: {
  commits: { type: 'array', items: { type: 'string' } },
  summary: { type: 'string', description: 'what a person now sees, with the words on screen for the invented family' },
  checks: { type: 'string', description: 'each check run with pass and fail counts' },
  decisions: { type: 'string' }, notDone: { type: 'string' },
}, required: ['commits', 'summary', 'checks', 'decisions', 'notDone'] }
const CHECK_SCHEMA = { type: 'object', properties: {
  head: { type: 'string' },
  findingClosed: { type: 'boolean' },
  findings: { type: 'array', items: { type: 'object', properties: {
    severity: { type: 'number', description: '1 cosmetic to 5 wrong money or lost data' },
    what: { type: 'string' }, evidence: { type: 'string' }, fix: { type: 'string' } }, required: ['severity', 'what', 'evidence'] } },
  ownerChoiceUndone: { type: 'string', description: 'empty, or which Owner chose line the change undoes' },
  checks: { type: 'string' },
  readyToLand: { type: 'boolean' },
}, required: ['head', 'findingClosed', 'findings', 'ownerChoiceUndone', 'checks', 'readyToLand'] }

phase('Build')
const build = await agent(`You are fixing one finding of the owner's usability review in ${WT} (base commit ${t.base}).

${t.what}

${HOUSE}

${FINISH}`, { label: `build:${K}`, phase: 'Build', model: 'opus', schema: BUILD_SCHEMA })
if (!build) return { key: K, build: null, check: null }
phase('Check')
const check = await agent(`You are an independent checker of unpushed commits in ${WT} (a git worktree of a personal financial planner; plain ES modules; read AGENTS.md first: the design rules bind the change). The commits above ${t.base} were made to close this finding of a usability review:

${t.what}

The builder reports: ${JSON.stringify(build).slice(0, 7000)}

Do not trust the report: verify, as two people at once.
A. As the person the app is for (a layperson on a 390 px phone, thumbs, no jargon): start the app from the worktree on a port from ${t.ports} (the reviewer's scripts named in the finding and node tools/shot.mjs show how pages are opened and how the invented family is loaded; stop your server by its pid) and redo the finding's steps. Is it closed? Then try to break it: the other states of the page (the empty plan, one account, several, a household in another state), 320 px, dark mode, a save then reload then Back. Read your screenshots (at most eight). Every word on screen plain; one filled button per first view; nothing off the right edge; nothing that could be done before is now unreachable.
B. As the guard: read the whole diff (git -C ${WT} diff ${t.base}..HEAD). Only the files the brief allows may be in it (${t.files}), plus CHANGELOG lines. No figure the app works out may move: where a compute.js changed, check invariance yourself against the app at the base for the invented households and fixtures it reads. Nothing writes to the plan except through ctx.store.update on a save; opening or closing a part changes nothing. Does the change undo any "Owner chose:" line of docs/DESIGN_LOG.md or row 10 of R9 in docs/OPTIONAL.md (name it if so)? Run: the module.test.mjs of every changed module and of every module that imports a changed file, tests/uh-${K}-*.test.mjs, tests/first-view*.test.mjs, tests/first-view/*.test.mjs, tests/more.test.mjs, tests/modules.test.mjs, tests/wording*.test.mjs, tests/static-host.test.mjs, modules/overview/guide/module.test.mjs, modules/ai/glossary/module.test.mjs; npm run -s check; node tools/leak-guard.mjs --worktree; report every failure exactly. Were stored digests rewritten, or pinned words changed without a comment saying why? Do the commit messages end with "Agent: claude-b" and the two lines of ${SP}/handover/trailer.txt, name no model, and add exactly one CHANGELOG line each? Is ${DIR}/design-log.md true to what is built?

You change NOTHING in the worktree (no edits, no commits; your scripts, pictures and notes go in ${DIR}/check/). Never run git stash, never push, never pkill or killall, do not use the task-list tools, do not run the whole npm test. readyToLand is true only if the finding is closed, no owner's choice is undone, nothing of severity 3 or more is open and every check passed. Write ${DIR}/check.md and return the structured result.`, { label: `check:${K}`, phase: 'Check', model: 'sonnet', schema: CHECK_SCHEMA })
return { key: K, build, check }
