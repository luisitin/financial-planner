# b4 the Dashboard: builder's log (claude-b)
Worktree: scratchpad/uxb/ub/b4/wt (detached from 43cb4f0). Shots: scratchpad/uxb/ub/b4/shots. Shooter: scratchpad/uxb/ub/b4/shoot.mjs
(node shoot.mjs base|wt <port> <suffix> household[:variant]). Commit helper: commit.sh.
Before: shots/*-390-before.png for empty, samMidSetup, sam, family, renterDebt, patLee, ruth (all reproduce the findings).
First view before: overview/dashboard plan 196 words / 11 figures, empty 84 words.

## Done
- item 2 (p1-21): c3cba29. Hero lede uses PRIVACY. Test item 2. Invariance digests (52 plans) written from unchanged compute.js.
- (restart 2) found commits: be8b135 item 1, d9e37b5 item 3, 61e7556 item 4, 272e7fd item 6, e66abf3 item 5. Left: items 7 and 8, design-log.md, final look.
- item 7 (j3-01) + item 8 (j1-reveal-headline-guess): 76398b1. retireAgeWords/withRetireAge, ownGuessLine in compute.js (helpers; compute() untouched; retireRow untouched so one-answer tests and digests hold). View appends the age to a closed "The money lasts..." row only.
- a9dece7: modules/overview/guesses/module.test.mjs C7 UX 2/4 test pinned the pre-item-3 Dashboard (three See below rows + card); re-pinned to the one decision (found failing in this run).
- first-view known.json lowered: dashboard plan 200/11 -> 150/10 (now 146 words, 10 figures; empty 84 -> 78).
## Checks (restart 2)
- node --test dashboard module, guesses module, month-agree-invariance, one-answer(-invariance), wording-*, left2-fix1, followups-leftover2, guess-ranking, demo, ub-b4-*: 317+122 pass, 0 fail (after re-pins).
- first-view/*, modules, more, static-host, wording*: 436 pass, 0 fail (todo lines are claude-a's lane). first-view + ub-b4 again after lowering counts: 192 pass.
- npm run -s check: OK. leak-guard --worktree: OK.
- Shots: item7-before/after (patLee), item8-before/after (riley 390 before, 320 after), riley-dark-after, patLee-largest-after, family-hide-after, ruth-top-after. Read: correct, no overflow at 320, dark fine.
## Not done
- j1-reveal-headline-guess (b) moving the tile, (c) liquidity marking the guessed row, (d) "leave the car out": other files/pages.
- j3-01's Will the money last? headline (retirement/projection/view.js): not my file.
- "Largest text" shot looks like the normal size: the kit's look=largest query may not apply; not investigated further.
