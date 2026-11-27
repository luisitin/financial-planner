# b1 build log (claude-b, the first ten minutes)

Worktree: $SP/uxb/ub/b1/wt (detached from 43cb4f0)
Servers: old app 9939 (ua/base), this worktree 9930; started by tools/srv.mjs (runner pids in srv-*.log). Stop them by pid at the end.
Measure: tools/measure.mjs <port> <label> walks Riley (j1) and Ana + Bo (j2) through every question at 390 x 844 and
records Continue's place on arrival and once answered (measure-<label>.json, shots/m-<label>/).

## Before (43cb4f0), measured
Riley: Continue on the first screen only on q4 (656), q4b (563) and q7b (689): q1 953, q2 923 / 1,586 after "I work",
q3 951 / 1,118, q5 814, q5b 982, q6 1,060, q7 904; the first answer screen's Next 1,260.
Ana and Bo: only q4 (656): q1 953 / 1,049, q2 1,281 / 2,606 after both "I work", q3 1,654 / 1,987, q4b 1,266, q5 837,
q5b 1,712 / 2,154, q6 1,105, q7 904, q7b 989; Next 1,398.
In all 7 of 39 measurements had Continue on the first screen.

## After (c6f059d), measured the same way
Riley: Continue on the first screen everywhere except q2 just after "I work" with the box still blank (809 top / 861 bottom).
Ana and Bo: q1, q2 arrive (886 bottom, near), q4, q5, q6, the first answer screen on the first screen; still long:
q2 with both working (1,474 after both tap I work), q3 (1,211), q4b (1,146), q5b (1,571 / 2,056 with two loans and the
escrow and start-date taps), q7b (892). In all 29 of 39 (7 before). Couples' screens need two screens per person (j2 idea 4)
to go further; not done.

## Commits
15f5d09 Form kit: say when a money box holds a letter (core/ui/checks.js)
c6f059d Get started and the seven questions (items 1-14; all in setup/view.js and start/view.js, which are interleaved
        enough that one item per commit was not practical from one tree)

## Checks (after c6f059d)
- node --test (setup, start, guide, plan, dashboard module tests; ui-checks, left2-fix1, followups-leftover2, followups-path,
  one-answer, one-answer-invariance, guess-likely, user-view, demo, guesses-saving, guess-sanity-fixes, loans-escrow,
  ub-b1-questions, first-view*, more, modules, wording*, static-host): all pass (the only "not ok" lines are claude-a's
  pre-existing TODO entries in wording.test).
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.
- qa/first-view-node.mjs overview/setup overview/start: setup 91/4/0/0/1/0 with a plan, 84 words empty (was 84); start
  170/0/0/0/1/0 with a plan, 82 words empty (was 86). S11 tests added to both module tests.
- compute.js: none in the diff. Item 9 tested: untapped == Not sure (deep-equal plans), yes/no/unsure/no payment unchanged.
- Walk (9930, riley-money): I work, 4,800, Finish later -> Get started "One thing left to tap on it."; Pick up -> 4,800 still
  typed; A month, Continue -> "Got it: about $4,800 a month before tax."; reload stays on question 3; Back -> question 2 with
  4,800. No page errors.
- Screens looked at (shots/): every item before/after at 390 light; items 2, 5, 6, 11, 12 dark; 1, 2, 5, 6, 11, 12 at 320;
  2, 5, 11r, 12 at the Largest text; 11 and 11r with amounts hidden.

## What exists now
Items 1-14 built in setup/view.js, start/view.js, core/ui/checks.js (moneyTypo, MONEY_TYPO_WORDS). New test
tests/ub-b1-questions.test.mjs (15 tests, pass). Existing tests changed on purpose (words/behaviour I changed):
- modules/overview/setup/module.test.mjs: "Each part below says" -> "Each row says"; "walk 2: Finish later says once" now
  pins the leave-at-once behaviour; two "Our guess: ${g.why}." greps -> whyText; hb1's tile grep -> the rows.
- tests/demo.test.mjs: "Just looking? See a pretend family's plan ›" -> "See an example plan first ›".

## Decisions
- Item 13 uses next-best-action's HIGH_RATE (10%), not "about 8%": the line must agree with the next moves (cushionLater),
  which only put the card first from 10%.
- Item 9 done in the view only (escrowShown): untapped with a payment typed is drawn and saved as "unsure". home.js not
  touched; test proves untapped == Not sure and every other answer unchanged.
- Item 7: the "Kept X: ..." warning (an account that could not be removed) still holds Finish later once; it is about a
  save's result, not a half-answered question.
- Item 1: Q1's who-tiles shrink only after a tap (Just me is a default there, never an answer); Q2's trio shrinks after a
  tap and on arrival when already answered. "Retirement plan at work?" stays on Q2 as a quiet shut part (moving it to Q4 needs
  setup/compute.js, b3's).
- Item 8: the rent-first box only for renters on the guessing screen; health-insurance chips and the stop-working line stay in
  the fold (they feed setup/compute.js and other pages).
- Item 11: the rows drop status words that only repeat the dot ("A solid base", "Covered"...); words that say something stay
  on the line. The headline sentence shows only when it carries a number; otherwise "Rough is fine: you can change any of these."

## Not done
- j1-words (1) "Check if Riley's job matches..." (plan/compute.js), (2) "The move below comes first" (setup/compute.js
  standing headline; on this screen the sentence is now replaced unless it carries a figure), (5) "Family and retirement"
  (plan/compute.js), (6) Dashboard "Net worth" tile, (9) tax step words: not my files.
- j1-cushion-vs-debt on balance/liquidity: not my file.
- p1-20 moving "Retirement plan at work?" to Q4: setup/compute.js (b3).
