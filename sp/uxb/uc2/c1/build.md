# uc/c1 Will the money last? -- builder's log (claude-b)

Worktree $SP/uxb/uc/c1/wt (from 0ab3d75). Commit 0626839 (one coherent commit: the eleven items share one view and one hero;
one CHANGELOG line). Design: design.md. Design-log entry for the lead: design-log.md. Shots: shots/ (N-before.png / N-after.png
per item, plus before-*/after-* by household and 3-after-try62, 4-after-try-both, 5-after-kept).

## Done (all eleven items)
1 headline with the age; nobody working "Your money lasts past age 95"; "We plan to age 95 (the year 2049)"; "Plan to a different age ›".
2 one sentence in months; chart 120 tall on the first view; rests-on line -> card status ("2 guesses, 2 missing"); average figure
  in "4 more numbers"; deeper pages -> links() "More on this" at the foot; 12 px under the filled button.
3 Stop work at chips (try in place, two adults same year, Different years), Keep N with Undo. Test: trying/closing saves nothing.
4 Spend a month chips (As today, +$500, +$1,000, Type my own), Keep with Undo; settings box grey placeholder + month-first help.
5 Undo on settings save, happenings add/edit/goals, left-over answers (3), SS "won't get it", Keeps (saveWithUndo -> ui.undoable).
6 nothing saved: headline, startSaving/startWords (formula + test + README), $50/$100/$200 chips, path Next stays the filled one.
7 SS row under the answer, amber only when lastsWithoutSs is false.
8 roundShown on projected screen figures.
9 healthOnceWords line; phrase dropped from sentences, tiles and the spending record.
10 levers.js: growth note for nobody working, checkLabel; intro words in view; effect lines drop "(today's dollars)".
11 retired: "You spend about $X a month today."

## Decisions
- One commit, not eleven: every item rewrites the same hero; split commits would not each pass their tests.
- Chips are a try on a copy of the plan (compute on structuredClone + careful.js whenWorked with carefulKey's own key). Kept tries
  write household.people[].retirementAge and saveSpendingFigure through ui.undoable (core/ui/undo.js untouched).
- The settings box's grey figure is a placeholder, not the kit's `guess`: a guess box inside the shut settings part would break
  R9 #9 / S5; blank still saves blank (today's spending), so the meaning is the same.
- "(our guess)" is a span inside the h1 (muted, --fs-md); the verdict core (without the age) is what "Before your change" compares.
- Rests-on status: "N guesses, M missing" only when it fits 20 characters (R25), else "M not counted".
- Chosen chips drawn as tint + tick (scoped CSS, as Things that will happen), never filled (design log 2026-11-26).
- "Sam won't get it" / "Different years" are buttons class "secondary pj-quiet" styled as links in the page's own scoped style.
- Whole-plan figures unchanged: tests/uc-c1-invariance.test.mjs digests of compute() (page and plain params) and leverList
  figures for 50+ plans, written from a git-archive copy of 0ab3d75.
- First view (qa/first-view-node.mjs retirement/projection): before 156/6/0/0/1/5, empty 95/0/0/0/1/1; after 155/6/0/0/1/5,
  empty 95/0/0/0/1/1 (no known-file entry; under the 160 budget).

## Tests whose pinned words changed on purpose
modules/retirement/projection/module.test.mjs (simple first retired couple / family / nothing saved / short card, critic 2,
critic 3, Undo on happenings add + goals + ease + move notices, "4 more numbers", gy1 P3, z1 P3 -> SS row), tests/levers-before
(F5 h1 with age, intro words, P21 redefined, P19 words), tests/levers (growth link label, ?check status, filled button "Start
saving ›", More on this), tests/sweep-x3 (nothing saved words), tests/wording-review (UX1 heading, UX2/3 words),
tests/guess-estimates ("what you spend today" not "(our estimate)"), modules/retirement/withdrawal-strategy/module.test.mjs
(5b widow: "You spend about $3,000 a month today.").

## Checks
- node --test (projection module, all 31 files that draw this view or import levers.js, one-answer, month-agree): 778 pass, 0 fail
  after the fixes (2 fixed in the second round); final re-run of the touched files: 206 pass, 0 fail.
- tests/first-view/*.test.mjs, more, modules, wording*, static-host: 435 pass, 0 fail (12 known TODOs, claude-a's lane).
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.
- Browser (kit, ports 9700/9701, base on 9709; all stopped): patLee, ruth (Largest), sam on the path, retiredCouple, family
  (amounts hidden), patLee 320 dark. Walk: tap 62 -> try drawn, nothing saved; +$500; Keep both -> saved Pat 62 / Lee 60 /
  $3,050 with Undo; Undo -> both back; reload -> real answer, no try; Back from the Dashboard -> same. No page errors.

## Not done
- p8 item 7 on the other three pages (Monte Carlo, How much to take out, Roth conversions): they still draw
  modules/retirement/ss-notice.js (not this track's file) above their answer.
- The guide's step card for Sam still says "Tap Add what you own" (modules/overview/guide, batch ub's).
- Dashboard / Your plan rows do not yet say the age ("The money lasts if you stop at 65"): modules/overview/dashboard (not mine).
- j3-03 (People: way back after saving) and j3-09 (double green note) are outside this track.
- charts.js: the last two year labels can touch on a short plan at the Largest text size ("20462049" for Ruth); shared chart,
  not this track's file.
