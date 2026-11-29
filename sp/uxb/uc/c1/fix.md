# uc/c1 fix round: "Will the money last?" (claude-b)

Worktree uxb/uc/c1/wt, on 0ab3d75. Final commit: **e1b2fe7** (one commit; the fix folded into 0626839 with --fixup + autosquash,
message reworded: the garbled "00 a month" is now "a hundred dollars a month"; last lines Agent: claude-b + the two trailers;
the CHANGELOG line is the builder's, unchanged).

Reproduced: each critic finding by its own logs and shots (crit-person/log-*.txt, shots2/), then by a test in
tests/uc-c1-money-lasts.test.mjs written against the new rule. The P1/P2/P3/P5/P6/P9/P10/P11/P13/P14/P16/G2/G3 tests fail on 0626839.

| id | sev | result | what now |
|---|---|---|---|
| P1 | 4 | fixed | A try's headline waits on the same bad-run check as the page's own (`turnedHead`, shared; "Checking your plan against bad years..." while it works, careful.js key = carefulKey's). Family Ana 62: try "Lasts in about 4 of 10 pretend futures if Ana and Bo stop at 62" = kept headline; green note "Saved: Ana stops at 62. Now: lasts in about 4 of 10 pretend futures if ... About $812,000 less left at 95 than before, if markets do as well as average." (browser log fix-shots/log-b.txt). |
| P2 | 4 | fixed | One row moves both only when the plan has both stopping the same year and the partner's age is our guess; otherwise each row moves only its person (partner row behind "Change Lee's age too"; "Both in the same year" lines them up). Keep names all it writes: "Keep Pat 62", "Keep Ana 62", "Keep Pat 62, Lee 62". Family keep stores Ana 62, Bo stays 62; Pat and Lee keep leaves Lee as planned. |
| P3 | 4 | fixed | "(now)" puts back the plan's own age (both, in the same-year mode); no Keep row when nothing differs (test over three households). |
| P4 | 3 | fixed | Filled button now before the tries, 12 px above and below; spending row folded behind "Try other spending" for working households; partner row folded. Pat and Lee 390x844: button y 602-646 (critic: 858-902). On the path page height 1726 (critic 1699): see "left" below. At 320x568 the button is at 605-668: still under the fold by 100 px (old 464-527), see "left". |
| P5 | 3 | fixed | One live line right under the row tapped, with Keep and Back to my plan directly under it ("The money lasts if Pat stops at 62 and Lee at 65. Even in a bad run of years your money could pay about $5,400 a month."). |
| P6 | 3 | fixed | "Type my own" under spending opens empty with "2,550" grey (more.js choice `own.blank` / `own.placeholder`, additive; docs/OPTIONAL.md table row updated). Chip values are numbers now, never the word "today". |
| P7 | 3 | fixed | core/look.js leaves text inside `data-not-money` unmasked; "+$500", "+$1,000" and Sam's "$50/$100/$200 a month" carry it (tests/look.test.mjs + shot sam-390-lookhide.png). The person's own figures ("$3,000 (now)", the sentence) stay masked. |
| P8 | 3 | fixed (other way) | journeys.js is batch ub's and its text is pinned by one-answer-invariance digests; instead the page's link is "If you have some saved: Add what you own ›", which is exactly what the step card says to tap. Test checks the page has the link the card names. |
| P9 | 3 | fixed | `badRunWords(monthly, money, planned)`: below the plan "In a bad run of years your money could pay only about $6,600 a month, $400 less than you plan." (gap of the two shown figures). README formula. |
| P10 | 2 | fixed | SS row is its own block (margin 12 px): sentence + "Add it ›" on the first line, "Bo won't get it" muted, no underline, at the left edge under it. Amber only when lastsWithoutSs is false and the plan has savings (Sam: plain). |
| P11 | 2 | fixed | Caption "Your savings each year, in today's dollars" over the chart; charts.js drops a year label closer than 42 units to the last (Ruth 320 now "2041 ... 2049"). Shared chart file, so every retirement chart gains it (test in tests/charts.test.mjs). The 11 px chart words at Largest text: left (shared chart's fixed size). |
| P12 | 2 | fixed | 12 px above and under the filled button; Keep row no longer sits on it (it is below the button now); "Start saving" has 12 px above. |
| P13 | 2 | fixed | While the Keep green line (or its Undo) is drawn, the hero's "before your change" and "You changed" lines and the card's changed marks are left out. |
| P14 | 2 | fixed | "Both in the same year" re-aligns and says "Both stop in 2027 (Pat 62, Lee 62)."; "Different years" puts the partner back at their own age (chip "65 (now)" ticked, no "Yours: 64"); no ages line on a spending-only try. |
| P15 | 2 | fixed | (a) "(up to about $2,730 a month before 65)"; (b) settings help "Blank means what you spend today: about $2,550 a month ($30,600 a year), before health insurance."; (c) "2 not counted" (one count; R25 allows 20 characters, so "2 guesses, 2 not counted" from the brief cannot be the status); (d) "$3,000 (now)"; (e) "Spend each month". |
| P16 | 2 | fixed | After each chip or toggle redraw the tapped control gets the focus back (browser: focus "62", "+$500"). |
| P17 | 1 | fixed | Tile "Spending that lasts, even in a bad run of years": "$5,600" "a month ($67,900 a year), ...". |
| P18 | 1 | part | One chip look: the settings part's chosen chip now uses the same tint + tick (scoped). Carrying Sam's chosen monthly into Retirement contributions: left (needs the contributions page to read a query; another page, widening). |
| G1 | 2 | fixed | as P10; quiet links are accent colour without underline like the page's other links. |
| G2 | 2 | fixed | as P15c. |
| G3 | 1 | fixed | `stopChips` past 67: the three years after the plan's own ("70 (now) 71 72 73"). |
| G4 | 1 | fixed / left | Keep names both people; commit message figure fixed. Still one commit, not eleven: every item rewrites the same hero and the same tests, a split would leave intermediate commits that do not pass. |
| G5 | 1 | fixed | as P11 (penultimate label). |

## Left, and why
- 320x568: the filled button is ~100 px under the first screen for Pat and Lee (answer headline, sentence, health line, chart and
  the ages line take the screen). Folding the chart there would undo the brief's "a small picture on the first view"; left for the
  lead to choose (option: chart behind "See it as a picture" under 360 px).
- On the path the page is 1726 px (Next after it), over docs/OPTIONAL.md R6's 1688 by about 40 px: the chart and its caption are
  the brief's. Same choice as above.
- Item 7 on the other three pages (Monte Carlo, How much to take out, Roth conversions) still draw ss-notice.js above their answer.
- Chart words at the Largest text size stay 11 px (charts.js draws at a fixed 360-unit width; changing it moves 14 pages).
- Sam's "Start saving" does not carry the chosen monthly figure into the contributions form.

## Tests whose pinned words changed on purpose (this round)
tests/uc-c1-money-lasts.test.mjs (rewritten (3)/(4) tests, new P/G tests); modules/retirement/projection/module.test.mjs (order:
button before "Stop work at", "Try other spending"; SS row a DIV; amber class match; "Add what you own ›"); tests/levers-before.test.mjs
P21 (button before the tries, 12 px above); tests/levers.test.mjs, tests/sweep-x3.test.mjs, tests/wording-review.test.mjs ("If you
have some saved: Add what you own ›"); tests/look.test.mjs and tests/charts.test.mjs (new tests).

## Checks (final)
- node --test (50 files: projection module, every file that imports view/levers/charts/look/journeys or draws the page, uc-c1,
  contributions, guide): 1282 pass, 0 fail.
- first-view*, first-view/*, more, modules, wording*, static-host: 435 pass, 0 fail, 12 todo (claude-a's lane, pre-existing).
- qa/first-view-node.mjs retirement/projection: 157/6/0/0/1/5 (budget 160; before the fix 170 on the family; base 156).
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.
- Browser (ports 9702, 9704, 9705; each server stopped; 9703 answered with someone else's app and was left alone): Pat and Lee 390
  light (try 62, Keep), 320 Largest, 320 dark, path; family dark (try 62, Keep); Ruth 320 (+$500); Sam path and amounts hidden;
  Pat and Lee / family without one adult's Social Security; retired couple; spending row amounts hidden. No page errors; no
  sideways scroll except the shell's known 349 px at 320 Largest. Shots and logs: uxb/uc/c1/fix-shots/.
