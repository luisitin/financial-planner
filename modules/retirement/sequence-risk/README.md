# Order of returns  (`retirement/sequence-risk`)

**Status:** usable (phase 5)
**Purpose:** Why bad years early in retirement hurt most: the same years of returns in three orders, on your plan.

## Inputs
The projection inputs and the history table (through `withdrawal-strategy`'s `worstWindow`).

## Outputs
`startYear`, `average` (geometric stocks/bonds/inflation of the retirement years), `runs[]` (as it happened, worst years first, best years first: `success`, `failAge`, `endReal`, `lowestReal`), `steady` (the plan's own assumption).

## Formulas
The working years keep their real order; the retirement years are sorted by the stock return ascending (worst first) or descending (best first). Same set of years, same average, different order.

## Tests
`tests/retirement-pages.test.mjs`: three runs; best-first ends at least as high as the actual order, worst-first at most.

## Independent formula answer key

`tests/golden/retirement/sequence-risk.csv` adds 500 invented plans covering
tail-only sorting, geometric averages, actual/worst/best run summaries, steady
assumptions and readiness. Every group has 60 grid, 30 edge and 10 extreme rows.
Regenerate with `python tools/golden_retirement/sequence_risk.py`; replay with
`tests/golden-retirement.test.mjs`. The exact layout, quoted contracts and
sources are in `tests/golden/retirement/briefs/sequence-risk.md`.

The source observations are independently downloaded from
[Damodaran's NYU workbook](https://www.stern.nyu.edu/~adamodar/pc/datasets/histretSP.xls)
and frozen to six decimal places in
`tests/golden/retirement/sources/damodaran-1928-2025.csv`. Stock returns, bond
returns, bill returns and FRED CPI changes move together when a year is sorted.
The geometric average of n returns is `product(1+r)^(1/n)-1`. With no retirement
years it is undefined and the existing output is NaN. Real year-end money is
nominal money divided by the price level; the first year starts at price level 1.

Every tenth fixture has an independently asserted second calculation: log-space
means, source-year permutations and discounted liabilities for end/lowest
balances and failure timing. Some fixtures separate cash reserves from the
investment portfolio to check that bill returns travel with historical years.
All household figures and dates are invented; no production code or return file
is used to calculate expected outputs.

## Stress test 2026-11-11 (claude-e, retirement leftovers)
The not-ready page has one button per missing answer (`../needs.js`) (R-A9).

## Nothing saved yet: "we can't say" (whole-app sweep x3, 2026-11-16; tests `tests/sweep-x3.test.mjs`)
For a plan with nothing saved for retirement and nothing going in, Will the money last? says "We don't know yet"; this page said
"runs out at 65" in all four rows on the same plan (Riley, 24, an empty Work 401(k)). `compute` now adds `unknown: {
nothingSaved }` (projection `retirementUnknown`, the projection's own rule) only when that holds, and the page then shows, under
its title, the projection's sentence with this page's question ("how the order of good and bad years would change your plan",
`UNKNOWN_WHAT`) and one filled link, "Add what you own ›"; nothing else. For every other plan the result is the same as before
(absent field; the invariance test compares it with ce79d70 over the invented households).

## Before the plan can run (usability review 2026-11-26)

While the plan lacks a person, an account or a spending figure, the page shows the shared block of
`modules/retirement/needs.js` (`needsFirst` / `needButtons`): a short heading ("This page needs 3 things first", "1 of 3 done",
"2 of 3 done"), one button for the first thing missing ("Add the people in your home ›", "Add what you own ›",
"Add what you'll spend ›"), and the checklist "Who lives here", "What you own", "What you spend" with the done lines
ticked and the others links (the first one highlighted; with one thing left no checklist, only "2 of 3 done" and its
button: c3 fix P15). The old list of what is missing is not drawn beside it.
