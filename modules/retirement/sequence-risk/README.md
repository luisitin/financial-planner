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

## One true sentence first (usability batch uf, track f3, 2026-11-30)
p8-seq-contradicts: for the invented retired couple "Worst years first" ended at $980,116, above "As it happened"
($898,517), under "Same average; very different endings". The title is now a question every household can open the page
with, "Does the order of good and bad years matter?", and the lede is `orderSays(d, currency)` (view.js), from the three
historical runs of compute() (figures unchanged). The runs are ranked by `rankOf`: a run that lasts beats every run that
runs out; among runs that run out, the later age is better; then what is left (fix P1: a first version counted every run
that ran out as the same ending and told 19 households whose savings run out that the bad years "do not lower" it).
Amounts in the sentence are rounded (`roundedMoney`: "$1.8 million", "$980,000"); the exact ones are in the runs.
- `sameOut`: all three run out within 2 years of each other: "Your savings run out at about 66 whichever order the good
  and bad years come in. The order is not what decides it: Will the money last? shows what would help." (01-single-adult)
- `someOut`: at least one runs out: each order's ending, bad years first, as they came, good years first: "With the bad
  years first, your savings run out at 77; in the order they really came, at 87; with the good years first, about $3.8
  million is left. Bad years early, while you take money out, hurt most." (09-near-retirement; "hurt most" only when the
  bad years first rank lowest of the three, else "The order moves how long the money lasts by a few years.")
- `small`: all last, endings within `SMALL_SHARE` (3%) of the highest: "Your savings last whichever order the years come
  in, and the order hardly changes where you end up: about $1.2 million either way." (Pat and Lee)
- `notWorse`: all last, bad years first end no lower than the real order: "... For you, the bad years first do not lower
  where you end up: about $980,000, against about $899,000 in the order they really came. Bad years early hurt most when
  what you take out each year is large next to your savings." (the retired couple: they do take money out, $615,912 over
  29 years, so the page never says "your income pays your spending")
- `matters`: all last, bad years first end lower: the drop first: "Your savings last whichever order the years come in,
  but with the bad years first you end with less than half as much: about $1.8 million, against about $4.6 million with
  the good years first. ..." (the family; "about N% less" when more than half is left)
The years, averages and the four runs are one quiet tap away under "How this is worked out" (status "4 runs").
Tests: tests/uf-f3-sentences.test.mjs (every invented household: the ages said are the runs' own, every run that runs out
is said, "hurt" only when bad years first rank lowest), module.test.mjs S11.

## The low point, the lesson in the runs, one next step (usability batch uv, track v1, 2026-11-26)
p8-seq-contradiction: the retired couple read "the bad years first do not lower where you end up: about $980,000, against
about $899,000", which a layperson takes as "bad years help". compute() is unchanged (worst-first ends $980,116 but falls to
$297,011 at its lowest; as it happened ends $898,517, lowest $532,442). `orderSays` keeps its five keys and `text`, and adds
`hurt` and `why`:
- `notWorse`, case a (the bad years first fall lower on the way, by the rounded figures shown): "Your savings last in every
  order of the years. With the bad years first they fall to about $297,000 at their lowest, against about $532,000 in the
  order they really came, then recover." (the retired couple, 33 words). Case b (the low points round the same): "Your
  savings last in every order of the years: they end between about $X and $Y whichever comes first." It never says "do not
  lower" beside an ending.
- `hurt`: the bad years first rank lowest of the three by `rankOf` (only `someOut` and `matters` can be true).
- `why`: the general lesson, said as general, moved out of the first card and drawn as the first line of "How this is worked
  out": `matters` "Bad years early, while you take money out, hurt more than the same years later." (left `text`; the family's
  first card is 35 words); `notWorse` "Ending higher with the bad years first can happen when little comes out of savings each
  year; what matters then is how low the savings fall on the way." (left `text`); `small`, `sameOut`, `someOut`: none
  (`someOut` keeps its last sentence: it is the household's own ranking).
The hero ends with one filled button, `nextOf(said)`, chosen by `hurt`, never by the words: "Plan a cash buffer ›"
(`#/retirement/buckets`) when hurt, else "Will the money last? ›" (`#/retirement/projection`). "More on this" is last, from
`MORE` less the row the button leads to: "Would a cash buffer help?" (Bucket strategy), "What if history repeated?" (If
history repeated), "Will the money last?". The not-ready and nothing-saved states are unchanged. Tests:
`tests/uv-v1-order-and-chance.test.mjs` (every invented household), module.test.mjs (each case of `orderSays`, the lesson in the
part, opening it writes nothing), `tests/uf-f3-sentences.test.mjs` (the retired couple's sentence, updated).
