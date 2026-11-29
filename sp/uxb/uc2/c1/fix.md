# uc2/c1 round 2: "Will the money last?" (claude-b)

Worktree uxb/uc2/c1/wt on c4e226f. Round 1's commit 465dab0 is untouched; this round is ONE new commit on top:
**b7118a5** "Will the money last?: the button back on the first screen, no empty figure, the shared first-steps block"
(last lines copied from 465dab0: Agent: claude-b and the two trailers; one new CHANGELOG line, since an empty plan's block, the
"Also try:" line and the waiting words are things a person notices that the first line does not say).

Final commits, oldest first: 465dab0, b7118a5.

Reproduced first: tests/uc-c1-round2.test.mjs (8 tests) fails 7 of 8 on the old page code (run on a copy of 465dab0 with the two
new imports stubbed; only "opening, trying and letting go save nothing" passed there, as it should); browser measures in
r2/pos-base.json (the base copy uxb/uc2/base) and r2/pos-wt.json.

| id | sev | result | what now |
|---|---|---|---|
| r2-P4 | 3 | fixed at 390; left in part at 320 (see below) | Card order is now the lead's: answer (headline + one sentence), Social Security row, chips, the one filled button, THEN health insurance, the picture and "We plan until ...". The try's picture moves with it (`.pj-trypic` under the button; the plan's own `.pj-real-pic` hidden while trying). Shortened without folding: the partner's age and the spending try are one quiet line "Also try: Lee's age  Spending" (aria-labels keep "Change Lee's age too" / "Try other spending"); `.pj-tries` margin 16 -> 8 px; the invisible height-holder under the sentence takes the sentence's likely form (the long warning form only for a plan already tight at average markets), so no blank line is left under it. Browser-free test: the hero's children in order answer, chips, button, picture for Pat and Lee, the family and Ruth, on the path and off it. Measured positions below. |
| r2-N1 | 2 | fixed | While the bad-run figure is worked out the sentence says `BAD_RUN_WAIT` ("What your money could pay in a bad run of years is being worked out.") in place of the figure, never a grey bar inside a sentence. An invisible copy of the filled sentence (aria-hidden, `visibility: hidden`, same grid cell) holds the line at the filled height, and the line keeps that min-height when the figure lands. Same for the fold's chance line ("how often it lasts is being worked out") and a try's sentence; the try's live line says "Working out what this try does..."; the "Before your change ... Now:" line says "being checked against bad years" instead of a bar. Test: the family and Pat and Lee drawn in the waiting state; the visible words end with BAD_RUN_WAIT and contain no "about  a month", "about .", "$ " or "()"; once settled the same line holds the figure. |
| r2-C3P6 | 2 | fixed | `!d.ready` draws `needsFirst` from modules/retirement/needs.js (as Year by year and Chance the money lasts) under one line "Your plan run year by year to the end, to see whether the money lasts.": "This page needs 3 things first", one filled button, the checklist. "What you spend" (checklist line or the block's own button when it is the one left) opens Retirement settings at the box in place (click handler; the path's ?guide stays); the old list stays only as needsFirst's fallback. Retirement settings stays below. Test: empty plan has the block, one filled button "Add the people in your home ›", the spend link, no old wall of words. Sam's nothing-saved view unchanged. First-view tests pass (counts not raised). |
| r2-P10 | 2 | fixed | The sentence is its own span; "Add it ›" and "X won't get it" are one inline-flex group (`flex-wrap`, each link `white-space: nowrap`): beside the sentence when they fit, else together on the line under it. Browser (r2/ss-wt.json): family, Pat and Lee, Sam without Social Security at 390 and 320, usual and Largest text: no link alone on a line (both links share a line every time). Test checks the group and its CSS. |
| r2-P11 | 2 | fixed | charts.js gains `yearSpots(years, x, gap)`: without a gap it returns exactly today's labels (tested over 13 lengths), with one it drops a label closer than `gap` units to the one before it and always keeps the last. Only this page passes `yearGap: 40` (about 36 px at 390, 28 px at 320). Measured smallest gap between year labels: Pat and Lee 73 px (390) / 58 (320), family 79 / 62, retired couple 35 (was "2050 2054" nearly touching; now 2026 2038 2044 2054), Ruth 38 / 30. The chart's 11 px words at the Largest text stay as they are: charts.js draws all 14 pages' charts at a fixed 360-unit width and 11 px; changing it moves every one of them. |
| r2-BASE | 3 | holds, nothing rewritten | Ran, on a clean copy of 465dab0 on the new base (r2/head, from git archive), the projection module test, the 33 files that draw this page or import levers.js, tests/uc-c1-*, tests/one-answer*, tests/month-agree-invariance*, tests/worked-balance-invariance: 863 pass, 0 fail. tests/uc-c1-invariance.json's digests hold on the new base (no partner household moved), so no digest was rewritten; tests/worked-balance-invariance.json passes unchanged. After this round the same set plus charts/needs users: 1354 pass, 1 fail, the one a pinned wait condition (fixed, below; its file then 14/14). |
| r2-P18 | 1 | left | Retirement contributions' view reads no route query (`grep query modules/retirement/contributions/view.js`: none), so carrying Sam's chosen $200 would mean changing that page; outside this page, left. |

## P4: where the filled button is ("Check the numbers behind this ↓", page y in CSS px)
| household | screen | path | now | old app (base copy) | on the first screen? |
|---|---|---|---|---|---|
| Pat and Lee | 390x844 | off | 558-602 | 419-463 | whole |
| Pat and Lee | 390x844 | on the path | 642-686 | 503-547 | whole (round 1: 828-872) |
| Pat and Lee | 320x568 | off | 584-647 | 464-527 | under by 79 |
| Pat and Lee | 320x568 | on the path | 668-731 | 548-611 | under by 163 |
| family | 390x844 | off | 493-537 | 309-353 | whole |
| family | 390x844 | on the path | 577-621 | 347-391 | whole (round 1: 763-807) |
| family | 320x568 | off | 551-614 | 380-443 | under by 46 |
| family | 320x568 | on the path | 635-698 | 464-527 | under by 130 |
| Ruth | 390x844 | off | 387-431 | 290-334 | whole |
| Ruth | 390x844 | on the path | 471-515 | 328-372 | whole |
| Ruth | 320x568 | off | 413-476 | 315-378 | whole |
| Ruth | 320x568 | on the path | 497-560 | 399-462 | whole |

**Left, and why (320x568):** the lead's 390 goal is met for all three households on and off the path; at 320 the button is
still 98 to 171 px lower than in the old app (from 205/171/98 px before this round's shortening). What is above it at 320: the
headline with its age (3 lines: "The money lasts if Pat and Lee stop at 65 (our guess)"; the old app's was 1 line), the one
sentence (5 lines), "Pat stops work at" with its chips on two rows (62, 65 (now), 67 do not fit one row with "Type my own" at
320 px: the shared chip's own size), and the "Also try:" line. The remaining ways need a decision: fold the chips behind one
quiet "Try another age" under 360 px, drop "(our guess)" to the sentence, or shorten "Check the numbers behind this ↓" (wraps to
two lines at 320, pinned in 6 tests). The brief says to shorten before folding; I shortened what was mine to shorten.

## Also checked
- Browser, ports 9700-9703 (each server stopped by the kit after its run): Pat and Lee, the family, Ruth at 390x844 and 320x568
  on and off the path; Pat and Lee 320 Largest and dark; family 390 dark; retired couple 390; Ruth 320; Sam on the path; the
  empty plan at 390 and at 320 Largest; family / Pat and Lee / Sam without one adult's Social Security at 390 and 320, usual and
  Largest. No page errors; no sideways scroll except the shell's known 349 px at 320 Largest. Shots: r2/shots/wt/, base: r2/shots/base/.
- levers.js untouched this round.
- The three other pages that draw ss-notice.js above their answer (Monte Carlo, How much to take out, Roth conversions): not
  touched (round 1 item 7, still not done).

## Tests whose pinned words or order changed on purpose
- modules/retirement/projection/module.test.mjs: N3 test reads the held-height copy instead of the hidden pill after a grey bar;
  four first-view orders now read chips, button, then "We plan until ..." / health insurance ("Try other spending" -> "Also try:",
  "Spending").
- tests/levers-before.test.mjs: F5 "Now: ." -> "Now: being checked against bad years."; P21 order lede, chips, spending, button, plan.
- tests/uc-c1-money-lasts.test.mjs: "Change Lee's age too" is now the aria-label of "Lee's age"; the SS sentence ends at
  "yet." with "Add it ›" in the links group; the caption is in `.pj-real-pic`; the button comes after the tries.
- tests/pages-followup-b.test.mjs: its wait for the bad-run search looked for "it lasts ." (the grey bar's text); it now waits
  on `data-waiting`.

## Checks (final, in the worktree)
- node --test --test-concurrency=2 over 63 files (projection module, every file drawing this page or importing levers.js, every
  module test whose view imports charts.js or needs.js, charts, look, uc-c1-*, uc-c3-empty-pages, one-answer*,
  month-agree-invariance*, worked-balance-invariance): 1354 pass, 1 fail (pages-followup-b's wait, fixed and rerun: 14/14 pass).
- first-view*, first-view/*, more, modules, wording*, static-host: 435 pass, 0 fail, 12 todo (claude-a's lane, as before).
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK (and on the staged commit).
