export const meta = {
  name: 'ux-lean-batch-ui',
  description: 'One small usability fix from the review: built in its own worktree, then checked independently before the lead lands it',
  phases: [
    { title: 'Build', detail: 'one builder fixes the finding with tests', model: 'opus' },
    { title: 'Check', detail: 'an independent checker tries the page as a person and hunts for regressions', model: 'sonnet' },
  ],
}
const SP = '$SP'
const TRACKS = {
  i1: {
    base: '6c50a01', ports: '9760 to 9769', files: 'modules/system/help/**, modules/system/backups/**, modules/system/settings/** plus new tests (words only; one shared sentence kept in ONE of these modules and imported by the other two)',
    what: `FINDING p13-where-kept (severity 4; read it in full in ${SP}/uxr/r1/p13/findings.md and result.json by its id, pictures in ${SP}/uxr/r1/p13/shots/). Three pages say three different things about where the plan lives: Help (its first card and its questions), Backups (its intro) and Settings ("Your data").

WHAT TO BUILD (words only)
1. First find out what is TRUE, from the code and docs/PLAN.md ("On a static host"), for each way the app runs: opened from the web address on a phone (the plan is kept in that phone's browser only) and served by the owner's own computer (the computer keeps the plan file and the copies on Backups). Write the facts in your notes before any words.
2. One sentence, kept in one place and used by all three pages, that is true in both cases as the page can tell them apart (the pages already know whether a computer is serving the app). The reviewer's example: "Your plan is kept on this phone. If you also run the app on your computer, a second copy is kept there." Use "this phone" or "this browser" only as the page truly knows. Each page may add what is its own (Backups: where the copies are; Settings: download a copy), but none contradicts the sentence.
3. Help and Settings were reviewed by the owner (docs/DESIGN_LOG.md 2026-09-15 "Settings" rounds and the Help entries): every "Owner chose:" line stands; change only the sentences about where the plan is kept. No button is renamed or removed, and nothing moves.`,
  },
  i2: {
    base: '6c50a01', ports: '9750 to 9759', files: 'modules/insurance/health/** plus new tests',
    what: `FINDING p10-03 (severity 4; read it in full in ${SP}/uxr/r1/p10/findings.md and result.json by its id, pictures in ${SP}/uxr/r1/p10/shots/). Health plan compare (insurance/health) shows two forms and an open fold before any answer, and its title reads like a developer's.

WHAT TO BUILD (words and layout; the figures the page works out must not change)
1. The first card says what the page answers, in the words a person would use ("Which health plan costs you least?" is the reviewer's example), with one sentence of what to do ("Type the numbers from each plan's summary of benefits; we add up a quiet, a usual and a bad year."). With plans typed, the answer comes first: which plan costs least and by how much, in one sentence from the page's own figures; every state keeps a true headline (no plan yet, one plan, two or more, a tie).
2. "Your coverage and your bills" is a shut part of core/ui/more.js whose status already says what it holds ("just you, about $5,000 of bills a year"); a change inside it is saved the way the page's other saves are (commit on save or on leaving the box, never per keystroke), says so in the green line, and the part's own Save button goes only if the save still happens without it.
3. A page that already has plans folds its add form behind an outlined "+ Add another plan"; the form stays open only while the list is empty (AGENTS.md design rules). Removing a plan keeps working as it does today (at once, with its Undo).
4. The page's name in the menu and its top bar are NOT changed (page names are the owner's to choose): only the words inside the page.`,
  },
  i3: {
    base: '6c50a01', ports: '9770 to 9779', files: 'modules/investments/backtest/** plus new tests',
    what: `FINDING p6-backtest-redesign (severity 4; read it in full in ${SP}/uxr/r1/p6/findings.md and result.json by its id, pictures in ${SP}/uxr/r1/p6/shots/). Backtest (investments/backtest) opens on a headline of $39.9 million, a six-line paragraph of statistics and 14 chips before any chart.

WHAT TO BUILD (words and layout; the figures the page works out must not change)
1. The first view is one sentence a layperson can repeat, from the page's own figures (what the mix would have turned the money into over the years tested, and its worst year or worst fall, in plain words), then the chart. A figure that large is said with its plain meaning (what was put in, over how many years), never alone.
2. The statistics paragraph becomes at most three short figures through ui.stat with plain labels; the rest goes into one quiet part of core/ui/more.js ("More numbers", with its count).
3. The chips are grouped: the few a person changes most stay in sight (the mix, or the years), the others go behind a part in plain words ("More options"), which says when a choice differs from the usual one. Chips keep working exactly as today; opening or closing a part changes nothing.
4. Every state keeps a true first line (nothing held yet: what to do first in one sentence, never zeros), and everything the page can do today is still one tap away.`,
  },
}
const K = (args && args.key) || 'i1'
const t = TRACKS[K]
const WT = `${SP}/uxb/ui/${K}/wt`, DIR = `${SP}/uxb/ui/${K}`
const HOUSE = `House rules (they bind you). The app: a personal financial planner in plain ES modules, no framework; read AGENTS.md first (the module contract, the design rules, "simple first, detail on request"), then docs/CONVENTIONS.md sections on forms, parts (core/ui/more.js) and the shared look, and the README of each module you touch. The owner reads it on a 390 px phone: plain words, 44 px tap targets, one filled button per first view, nothing off the right edge, also right at 320 px and in dark mode. Work only in ${WT} (a git worktree, detached HEAD; never run git stash; never push; never touch another worktree). You may edit only: ${t.files}. Never edit core/**, docs/DESIGN_LOG.md, docs/WORKBOARD.md, docs/FEEDBACK.md, docs/TEAM.md, AGENTS.md, modules/registry.js, tests/golden/**, or these folders of another builder: goals/emergency-fund, goals/vehicle, goals/travel, goals/charitable, debt/student-loans, debt/consolidation, taxes/state, taxes/self-employment, taxes/filing-status, taxes/documents, balance/projection, balance/statement, cashflow/statement. A choice the owner made is never undone or proposed again: every "Owner chose:" line of docs/DESIGN_LOG.md and row 10 of R9 in docs/OPTIONAL.md stand; build inside them and say under "not done" what could not be done without undoing one. view.js changes the plan only through ctx.store.update on a save; a save confirms itself with ui.notice("ok", ...). compute.js stays pure. No dynamic import() in app code. No new global CSS: scope anything extra inside the page's root element. modules/ai/glossary/module.test.mjs reads every run of two to six capital letters in a view's source text as a money abbreviation that must be explained, even in code: compare tag names in lower case, and a short name such as the tax form's must be explained in plain words where it is first said. Counts in tests/first-view.known.json may only go down. The repository is public: examples and tests use only the invented households in qa/ and invented file names (never a real name, employer, balance, address or account number). Never write a model name or model id in any file, code comment or commit message. Do not use the task-list tools (TaskCreate, TaskUpdate); keep notes in ${DIR}/build.md. Servers you start use ports ${t.ports} only and are stopped by their pid only (never pkill or killall). A walk script that taps something drawn where its last tap landed waits a full second first (the shell's tap guard swallows a second tap on the same spot for 0.8 s). Do NOT run the whole "npm test" (the lead runs it at landing); run tests with node --test --test-concurrency=2 <files> and never pipe a check into tail or anything that hides a failure. Be economical: this is one small fix; read what you need and take at most six phone screenshots (node tools/shot.mjs <group>/<id> shows how pages are opened; the reviewer's scripts show how the finding was reproduced).`
const FINISH = `FINISH. New tests go in a new file tests/ui-${K}-*.test.mjs (plus the module's own module.test.mjs where its rules ask, for example the test that opening a part writes nothing); change an existing test file only where it pins words or behaviour you changed on purpose, with a one-line comment. One commit per change that a person would notice (one or two commits in all), each with exactly one line under Unreleased in CHANGELOG.md starting "- [design:claude-b] " that says what a person now sees, and a message ending with these three lines exactly: "Agent: claude-b" and then the two lines of ${SP}/handover/trailer.txt. Commit with: git -c user.name=Claude -c user.email=noreply@anthropic.com commit ... Update the README of each module you changed. Write ${DIR}/design-log.md: one entry per change in the six-line shape the top entries of docs/DESIGN_LOG.md have (a "## 2026-11-26  <title> (<finding id>)" heading, then Finding:, "Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.", Builder chose:, Changed:, Rule:). Then run and report exactly: the module.test.mjs of every module you changed and of every module that imports a file you changed (grep), tests/ui-${K}-*.test.mjs, tests/first-view*.test.mjs, tests/first-view/*.test.mjs, tests/more.test.mjs, tests/modules.test.mjs, tests/wording*.test.mjs, tests/static-host.test.mjs; npm run -s check; node tools/leak-guard.mjs --worktree. Then the WIDE list: node --test --test-concurrency=3 tests/*invariance*.test.mjs, the module.test.mjs of every modules/*/* folder that holds an invariance*.json, modules/overview/guide/module.test.mjs (every ask of the guide that says tap X must name a button its page really draws: if you rename or remove a button, say the old and new words under "for the lead") and modules/ai/glossary/module.test.mjs. These hold stored digests of whole pages. Where one fails only because you changed words on purpose: do NOT rewrite stored digests and never use PRINT=1; put the changed words back before the digest with a small words-back helper in a new file tests/ui-${K}-words-back.mjs (as tests/ud-d3-words-back.mjs and tests/uc-words-back.mjs do), wired into each failing test with a one-line comment, so the stored digests are met exactly as they stand. Where one fails because a figure moved, that is a bug of yours to fix. (tests/ud-d3-invariance.test.mjs "the words did change somewhere" can fail only because of where this worktree sits: say so and go on.) Last, look at each changed page on a 390 px phone and at 320 px with the invented family (and one household in another state of the page), read the pictures, and fix what you see.`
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
B. As the guard: read the whole diff (git -C ${WT} diff ${t.base}..HEAD). Only the files the brief allows may be in it (${t.files}), plus CHANGELOG lines. No figure the app works out may move: where a compute.js changed, check invariance yourself against the app at the base for the invented households and fixtures it reads. Nothing writes to the plan except through ctx.store.update on a save; opening or closing a part changes nothing. Does the change undo any "Owner chose:" line of docs/DESIGN_LOG.md or row 10 of R9 in docs/OPTIONAL.md (name it if so)? Run: the module.test.mjs of every changed module and of every module that imports a changed file, tests/ui-${K}-*.test.mjs, tests/first-view*.test.mjs, tests/first-view/*.test.mjs, tests/more.test.mjs, tests/modules.test.mjs, tests/wording*.test.mjs, tests/static-host.test.mjs, modules/overview/guide/module.test.mjs, modules/ai/glossary/module.test.mjs; npm run -s check; node tools/leak-guard.mjs --worktree; report every failure exactly. Were stored digests rewritten, or pinned words changed without a comment saying why? Do the commit messages end with "Agent: claude-b" and the two lines of ${SP}/handover/trailer.txt, name no model, and add exactly one CHANGELOG line each? Is ${DIR}/design-log.md true to what is built?

You change NOTHING in the worktree (no edits, no commits; your scripts, pictures and notes go in ${DIR}/check/). Never run git stash, never push, never pkill or killall, do not use the task-list tools, do not run the whole npm test. readyToLand is true only if the finding is closed, no owner's choice is undone, nothing of severity 3 or more is open and every check passed. Write ${DIR}/check.md and return the structured result.`, { label: `check:${K}`, phase: 'Check', model: 'sonnet', schema: CHECK_SCHEMA })
return { key: K, build, check }
