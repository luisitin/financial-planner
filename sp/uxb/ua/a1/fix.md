# a1 fix round (F-024, the numbers drawn) -- 2026-11-27, claude-b

Worktree: wt (detached, on top of 43cb4f0). Fixes folded into the commits they belong to (fixup/amend + autosquash);
commit messages, CHANGELOG lines, "Agent: claude-b" and the two trailer lines kept, wording updated to what is built.

| id | sev | verdict | what was done |
|---|---|---|---|
| a1-P1 | 3 | fixed | Reproduced (family with six totals: "+$1,500 since 11/1/2026 (+0.5%)" over a line from 1/1/2026). Under the two ends of the line, page text (not inside the SVG) in `--fs-xs`, muted: the first date left, "today" right. Hide amounts leaves them (dates); Largest text grows them (shot nw-hist-dark-largest). Test: net-worth "the picture sits in the Net worth tile..." pins the two spans, outside the svg, font-size var(--fs-xs). |
| a1-P2 | 3 | fixed | Reproduced in code: one `shares` bar under both tiles, no key. Now a progress bar (with its track) inside each tile, its own share ("82% of your month" / "18% of your month", `splitShares` keeps 100/0 out). Reads the same stacked at 320 px (shot exp-family-320). Tests: expenses F-024 page tests (no `shares` bar; each tile's bar inside its tile, 82% / 18%). |
| a1-P3 | 3 | fixed | Reproduced (renter, Visa $50: status "all by Oct 2031"). `endsStatus` says "1 only on your plan" when a debt ends only through the plan (after "N never end", before "N of M have a date"). Tests: status test + new "a1-P3/P4/P5" page test (fails on the old code). |
| a1-P4 | 3 | fixed | Reproduced (Visa blue 86.96% < Mastercard 93.2%). `endsOf` returns `scale` = longest + a seventh of it when any bar has a red end; every bar (plain, faded, red-ended) is drawn on that scale, so each blue length is its months. Test: the new page test checks blue lengths never shrink down the list and the red-ended bar fills the width. |
| a1-P5 | 2 | fixed | Both cases real. Key now "The faded end of a bar ..." (true in dark mode too: a dimmer end), shown only when some bar has a faded end (`faded` count, a red-ended debt no longer counts); the red-end sentence only when one is red. Tests: renter page test ends with "The faded end ..."; new test: no "faded/lighter" with only a red end. Shot debts-renter-dark, debts-never-390. |
| a1-P6 | 2 | fixed (another way) | Real. The suggested "a month · 34%" was built and then taken out: it raised cashflow/expenses' first-view counts (family: words 303 > 300, figures 43 > 31 in tests/first-view.known.json, which may only go down). Instead a bill's bar is a trackless length, the biggest bill the full width: a bar chart beside the amounts it sits next to, with no empty track to read as "how much is paid", and no longer the look of the Goals progress bar. Its share of the month stays in its spoken words. Test: expenses F-024 page test (one rect per bill bar, biggest = 100%, Groceries = its amount / the mortgage's). |
| a1-P7 | 2 | fixed | Reproduced ("+524.7%"). `changePercent` leaves the percent out above 100% (a fall is at most 100% and is still said; exactly doubled still said). Tests in "one sentence per case". |
| a1-P8 | 2 | fixed | Status of "Saved totals" is `savedStatus`: "6, last 11/1/2026" (shot nw-overtime). Tests: summary texts and `savedStatus` cases. |
| a1-P9 | 1 | left | Real (the Net worth tile is taller, its neighbour "You own" stretches; the two dates add a line). Not cheap: fixing it means moving the line out of the tile (away from the figure it draws) or changing the shared grid in base.css (the other track holds it). At 320 px the tiles stack and nothing is blank. |
| a1-G1 | 1 | left | Real but geometry, not text: the bar height (8) and the line's max width (200) are drawing sizes; text sizes all go through --fs-* (the new dates use --fs-xs). No token exists for drawing sizes and base.css belongs to the other track. |
| a1-G2 | 1 | fixed | Same as a1-P2: no two-tile bar any more; each tile's bar is its own share. |
| a1-G3 | 2 | not a defect (noted for the lead) | tests/one-figure-invariance.json: the netWorthPage digest of the same three fixtures (card-gap, family, held) was rewritten on purpose again (PRINT=1), for the two dates under the line and the "6, last <date>" status; every figure digest and every other page digest unchanged (diff checked: 3 lines, netWorthPage only). Net worth's own invariance test strips the new words the same way it strips the percent. |
| a1-G4 | 1 | not a defect | Intended (dated totals one tap away); the row now also says the last day under the button (a1-P8). |

## Checks (final tree)
- node --test --test-concurrency=2 on: liabilities, net-worth, expenses, goals module tests; tests/spark; importers (overview/guesses, overview/setup, place, left2-fix1, followups-leftover2, one-figure-invariance); tests/first-view*.test.mjs, tests/first-view/*.test.mjs, more, modules, wording*, static-host, look: 1066 pass, 0 fail, 12 todo (claude-a's lane wording todos).
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.
- No compute.js in the diff. tests/first-view.known.json unchanged in this round (net-worth figs 20 stays).
- Phone shots (fixshots/): nw-hist-390, nw-hist-320, nw-hist-dark-largest, nw-hist-hide, nw-overtime, debts-never-390, debts-never-dark, debts-renter-dark, debts-never-top, exp-family-390, exp-family-320, exp-family-320-largest: no horizontal scroll, no page errors. Server on 9911 started and stopped by its pid.

## Final commits (oldest first)
- 6f804c0 Small pictures of the numbers: a shared helper
- d2759a2 Net worth: the change with its percent and a small line of the history
- 418c2e3 Debts: when each debt ends, drawn one tap away
- b9c9942 Expenses: each share of the month drawn as a bar
- c9c91c6 Goals: progress drawn with words, and the total in its tile
