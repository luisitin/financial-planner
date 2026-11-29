# c2 fix round (claude-b, 2026-11-29): the critics' findings on "Your month"

Worktree: uxb/uc/c2/wt, on 0ab3d75. Walk script and logs: uxb/uc/c2/tools/walk.mjs, walk.txt, land2.mjs; shots: uxb/uc/c2/shots/fix/.
Servers used ports 9712 and 9713, each stopped by its own pid when the script ended.

## Per finding

| id | sev | result | what now (evidence) |
|----|-----|--------|---------------------|
| c2-P1 | 4 | fixed | "What's left over is right" is worked out on a copy first; the warning names each line with its new figure ("If what's left over is right, we change 7 lines: Rent $900 to $643, Utilities and phone $200 to $112, Groceries $400 to $160 and 4 more."), and the write goes through the same Undo as the other path. Browser: Sam 1500 and Riley 100, Undo puts the whole plan back (walk.txt). Test: uc-c2 "c2-P1" (fails with the old code). |
| c2-P2 | 4 | fixed | New `undoWhole` (short-form.js): the Undo restores expenses, retirement, guide and guesses exactly as they were, in one update, so the guesses' refresh cannot keep "spending once work stops". The ask and the green line say "Your spending once work stops becomes $6,300 a month too." when it follows; "What you changed after that..." no longer appears. Browser: Pat and Lee 3000, Sam 500, family 1000: "not put back: (whole plan back)". Tests: uc-c2 "c2-P2" x2 (the Undo test fails with ui.undoable). |
| c2-P3 | 4 | fixed | "Whose" is out of the fold: not asked for a household with one grown-up (the line stays the person's own), chips ("Ana", "Bo", "Both of us") for two or more; the fold now opens by itself only for a raise or a date. Add form: Sam 514 px, family and Pat and Lee 607 px (old 866). Tests: uc-c2 "c2-P3" x2 and item 5. |
| c2-P4 | 3 | fixed | A green line in the list is no longer removed by a timer; it stays until the next change. Browser: the next row stays at y=225 before and 4.8 s after the save. Test: uc-c2 "c2-P4". |
| c2-P5 | 3 | fixed | Opened from Bills (?edit=&back=) the row is scrolled under the top bar (form top at y=139, was 673) and the form starts "Change Streaming / Back to Bills and regular payments ›"; from "Close the gap" the form opens under the tapped gap row with the same heading. Shot: shots/fix/land-streaming.png. Tests: uc-c2 "c2-P5" x2. |
| c2-P6 / c2-G1 | 3 / 2 | fixed | With goals the green line is "Done. $50 is left over each month once your goals take their $950. You now spend $9,660 a month." and the part's line says "so that $50 is left over each month once your goals take their $950."; the $1,000 is not on screen after. Browser: family 1000. Tests: uc-c2 item 2, followups-leftover2 #5. |
| c2-P7 | 3 | fixed | "could be cut" on exactly the rows the tile adds up; a quiet "›" at the right of every row that opens a form. Test: uc-c2 item 7. |
| c2-P8 | 2 | fixed | "Change on Debts ›" is a line under the tag in the left column; only the amount on the right. Shot: shots/fix/crop-renter-b.png (320 px, Largest text: wraps by words, no one-word lines). |
| c2-P9 | 2 | fixed | Card order: See or change each bill, Just one number, How this is worked out (both shortcut and list are kind "more"; "Just one number" added to PINNED_TITLES in qa/first-view-lib.mjs with its reason, since S4 allows free titles only on "item" parts and S2 puts "item" after "how"). Empty page: Give one total instead, then How. Test: uc-c2 "c2-P9". |
| c2-P10 | 2 | fixed, one part left | "Tap a line to change it.", "+ Add another line" (and the plan path's ask in overview/guide/journeys.js), "after tax, spending and saving" on the tile, "Your spending adds up to", rows "$220 a week". Left: the part keeps its title "See or change each bill": the plan path's step, "Show me where", and five other pages (Debts payoff, Liquidity, Business, Bills and regular payments, Your plan) name it; renaming it there is wider than this brief. |
| c2-P11 | 2 | fixed | Debts rows come after the bills typed here and before the ones not counted. Test: uc-c2 "c2-P11, P8". |
| c2-P12 | 2 | fixed | "13 lines add up to $5,826 a month", then a quiet "Daycare has ended and is not counted."; the Daycare row says only "ended 8/31/2026" (no pill, no word on the right). Shot: shots/fix/crop-fam-b.png. Tests: uc-c2 items 1 and 7. |
| c2-P13 | 1 | fixed | "Next year: $175,914 for the year, after the raises you typed." The "(now $171,000)" the critic suggested was left out: it adds a figure and the first-view count for Income may only go down (retired couple went 21 -> 22 with it). |
| c2-P14 | 1 | fixed | The green line under a saved or added row is brought below the top bar (placeNote calls ui.reveal). Browser: "School fees added" at y=82, below the top bar. The bottom toast copy was not re-checked. |
| c2-P15 | 1 | fixed | Empty page's explanation has its own part id ("how-typical"); status "a shortcut"; empty-page row titled "Give one total instead"; a bill's own form has no "for example, rent". Tests: uc-c2 "c2-P9", "c2-P15". |
| c2-G2 | 2 | not real | Kind stays in the first view on purpose: docs/OPTIONAL.md R21 says "A box whose hidden default would mislead stays out of the fold (a bill's category)". The form is four boxes plus chips, within R21's five. |
| c2-G3 | 1 | left | "Shopping and everything else" is the name of Get started's own row (overview/setup), which the shortcut writes; renaming it is a change to Get started, outside this brief. |
| c2-G4 | 1 | left (by design) | The "is back." line stays until the next change, as every green line in the list now does (c2-P4: a line that leaves by itself moves the list under the thumb). |
| c2-G5 | - | noted | Still true after this round for core/: no core/ui file changed. This round changed qa/first-view-lib.mjs (one pinned title) and modules/overview/guide/journeys.js (one word in the plan path's ask). |

## Checks (final tree)
- node --test (expenses, income, side-income, guesses, setup, guide, recurring module tests; followups-leftover2, guess-likely, left2-fix1, one-figure-invariance, sweep-x3, uc-c2, first-view/1-6, more, modules, wording x4, static-host): 1014 pass, 0 fail, 12 todo (other lanes' wording todos).
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.
- Each of the ten commits imports both views cleanly (git archive per commit).
- tests/first-view.known.json not changed in this round (no count rose).

## Commits (final, oldest first)
06d24f2, 1aa76e4, 14554fe, 21ecebf, b07451f, a8a2ab3, 5b7fd44, 3b596e8, 568e067, 0ad6865.
The fixups for P3 (short-form part), P4, P14, P15d, P1/P2/P6 went into their commits (b07451f, a8a2ab3, 5b7fd44). The hunks that touch
lines later commits of the track also change (list rows, parts order, vocabulary, Income's Whose, the deep-link landing, tests,
READMEs) conflicted on autosquash and are folded into the last commit 0ad6865, whose message says so; its trailers are kept.
