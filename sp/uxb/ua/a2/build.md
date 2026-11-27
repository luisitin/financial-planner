# ua/a2 build log (claude-b)

Worktree: a2/wt at 43cb4f0 (detached). Old app: ua/base on 9929; mine on 9920. Helper: a2/lib.mjs; scripts in a2/scripts/.
Plan: a2/design.md. Entries for docs/DESIGN_LOG.md: a2/design-log.md.

## Reproduced on the old app (2026-11-26)
- 1 print: shots/01-print-*-before.{png,pdf}: top bar, menu (wide), buttons, gray paper, cards split. REAL.
- 2 "5 our guesses": shots/02-*-before.png (Rent vs buy, House down payment). REAL.
- 3 doc links 19 px: census on system/docs: six links 19 px tall. REAL.
- 4 top bar at 320 px: NOT REAL / already fixed (scroll-padding-top since 5fc5273; probes 4, 4b, 4c, 4d: nothing a tap
  brings up is cut by the bar; the green line left above the screen after "Add account" is said by the bottom note).
- 5 "social security at full retirement age" in the gray row (sam, jordan, patLee on Will the money last?). REAL.
- 6 ticks "789k, 1.6M, 2.4M, 3.2M" / "308k, 617k, 925k, 1.2M" / "23, 45, 68, 90". REAL (13 pages listed in scripts/shots.mjs).
- 7 human-capital fold by hand. REAL (view.js:60).
- 8 side-income: 12 boxes open with none typed (family, freelancer); tile in three pieces. REAL.
- 9 rent-vs-buy tile "not in 40 years / Buying pulls ahead / renting stays cheaper". REAL.
- 10 social-security hero leads with "Paste the earnings table". REAL (family with no figures).
- 11 hand-written folds: projection 2 (+1 inner), assumptions 1 (first-view S10 7 and 4). REAL.
- 12 life-needs "More on this" open on the path step (S16). REAL.

First-view counts before: a2/fv-before.txt.

## Built
(filled in as each item lands)
- (run 1) a7bbb5c item 1 print; 8a55153 item 3 doc links; d4ca540 item 2 "5 we guessed"; ae76019 item 5 proper names;
  cb9166e item 6 round ticks; 1e3f883 item 7 human-capital part (+ tests/ua-a2-invariance.test.mjs and .json).
- (run 2, resumed 2026-11-27) re-ran tests of items 1-7: base-css, more, ui-form-guess, charts, human-capital, invariance: 65 pass 0 fail.
- 47ec573 item 8 side-income: part "The last 12 months" (own, pinned), one tile + sentence, "Forms and records" part (more).
  side-income tests 15/15; first-view 297/8/12 -> 247/8/0 (known.json 300/12 -> 250); check OK; leak-guard OK.
- item 9 rent-vs-buy: sub line dropped; tests 23/23; first-view 269 -> 266 words.
