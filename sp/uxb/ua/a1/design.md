# a1: the numbers drawn (F-024) -- design

Base: 43cb4f0. Worktree: a1/wt. Old app for before pictures: ua/base on port 9919. Mine: port 9910.
Before pictures: a1/shots/<page>-<household>-before.png (nw, debts, exp, goals x family, history, renter, retired, sam, blank).
"history" = the invented family with six saved totals over 2026 (a1/shoot.mjs).

## What is real (seen on the old app)

| item | old app | real? |
|---|---|---|
| (b) Net worth, change in words | the tile already says "+$1,500 since 11/1/2026" (and ", saved today"). No percent. | partly: only the percent is missing |
| (b) Net worth, line of the history | nothing drawn; "Over time" lists every saved total with three figures and a red Remove each (six totals = 700 px of rows) | real |
| (c) Debts, when each ends | said in each row's words only ("paid off by June 2031 if you keep paying $150 a month, August 2029 on your payoff plan"); nothing drawn | real |
| (d) Expenses, shares | "Where it goes" has a bar per kind, but it is drawn only when two bills share a kind: the family (12 bills, 12 kinds) and the retired couple see no bar at all. The bars have no text alternative | real for most households |
| (e) Goals, progress | a bar on every goal already, also on a goal with no amount (an empty track), with no text alternative | mostly there: the alternative, and no bar without a target |

## (a) core/ui/spark.js (new) + tests/spark.test.mjs (new)

Pure half (numbers in, a plain `{ tag, attrs, children }` tree out; no document): `lineSpec`, `sharesSpec`, `progressSpec`,
and `markup(spec)` (the SVG as text). Drawing half: `line`, `shares`, `progress` build the same tree with
`document.createElementNS` and return the `<svg>`, or `null` when there is nothing to draw or no document.

- line: fewer than two finite points -> null. Points are numbers (even steps) or `{ x, y }` (x grows with time). Scaled
  from the lowest to the highest point; `minSpan` (a share of the largest figure) keeps a change smaller than that nearly
  flat; a hairline at zero when the line crosses it; a dot on the last point. No text inside.
- shares: fewer than two parts above zero -> null. One bar, one segment per part, largest tone first (the accent, lighter
  step by step), hairline gaps in the card's own colour.
- progress: not a number -> null; clamped 0 to 1; `track: false` draws the bar alone (a length, not a part of a whole) and
  nothing at 0; `tone`: accent, ok, warn, bad, muted.
- every picture: `role="img"` and an `aria-label` (a picture without a label throws in a test, warns and is hidden from
  screen readers in a browser). Colours only as `var(--accent)`, `var(--line)`, ... from base.css (not edited).
- Hide amounts: a picture holds no text at all, so there is no figure to lose; its spoken words (aria-label) are covered by
  core/look.js like every other aria-label (SAID_ATTRS). Tested by running look.js `coverAll` over a drawn picture.
- No font size anywhere (no text), so the text-size choice changes nothing in a picture; bars are 8 px like `.progress`.

## (b) Net worth (modules/balance/net-worth/view.js)

Now: tile "Net worth $287,100 / +$1,500 since 11/1/2026"; Over time = hint, Save today's totals, every saved total.
Will be:
- tile sentence, one per case (new exported `changeWords`, each case tested):
  - "+$30,100 since 1/1/2026 (+11.7%)" / "-$4,000 since 1/1/2026 (-1.6%)" (+ ", saved today")
  - percent left out when the earlier total was zero or below, or the percent rounds under 0.1% or is 1,000% or more
  - "No change since 1/1/2026", "saved today", "what you own minus what you owe", the two guesses lines: as before
- under the sentence, inside the tile: the small line of the saved totals before today plus today's figure (x by date).
  Only with two points or more, and not while the figure is partly our guesses. Label: "Line of your net worth: from
  $257,000 on 1/1/2026 to $287,100 today."
- Over time: the list of saved totals moves one tap away, into the row "Saved totals" (status: how many). The line now
  shows them; the dated figures and Remove are detail. Stays open after a Remove (R17); the green line stays outside it.
  This is also what keeps the first view from growing: the percent adds one figure, the folded rows take three away.
Tests that pin the present: module.test.mjs counts `<details>` (0 / 1 / `{ path: false }`) for plans with a saved total:
they gain the new row (0 -> 1, 1 -> 2, `{ path: false, totals: false }`), listed in decisions. "Remove" is clicked by its
text: still found (the fake DOM reads shut sections).

## (c) Debts (modules/balance/liabilities/view.js)

Now: four dense rows; the line "On your payoff plan, each debt's payment moves onto the next one ..." under the list.
Will be: one quiet row under the card, "When each debt ends" (status "all by Jun 2031", "1 never ends", "3 of 4 have a
date"), drawn when two or more debts are being paid. Inside: "If you keep paying what you pay now.", then one record per
debt, soonest first: name, the month it ends, a bar whose length is its months (compute's `months`; the longest = full
width, no track), "4 years 7 months from now"; a debt whose payment does not cover the interest: a full red bar, "never";
then the payoff-plan sentence, moved here word for word (it explains why the plan's dates are sooner). First view: the
sentence leaves (27 words), the row's title and status arrive (about 8).
The view now imports more.js: an S11 test, no hand-written `<details>` (there is none).

## (d) Expenses (modules/cashflow/expenses/view.js)

- "Where it goes": the same bars, drawn by the helper, each with its words ("Housing: 34% of your monthly spending").
- when "Where it goes" is not drawn (one bill per kind), each active bill in the list gets the same bar under its line:
  its share of the month. Never both sets at once. Ended, not-yet and one-time bills: no bar.
- under "Bills you have to pay" and "Could be cut": one bar of the two shares ("82% bills you have to pay, 18% could be
  cut"); nothing when one of them is zero.
No words change. The view keeps its two hand-written folds (not adopted; converting them is the opt lane's).

## (e) Goals (modules/goals/goals/view.js)

- each goal's bar drawn by the helper with its words ("58% saved"); green (ok) once reached; no bar on a goal with no amount.
- "Saved so far" tile: one bar of the total ("11% of the total saved").
No words change.

## Other files (smallest additive change)

- qa/first-view-lib.mjs `PINNED_TITLES`: + "When each debt ends", + "Saved totals", each with its reason.
- tests/spark.test.mjs (the helper's test).
- CHANGELOG.md, the four READMEs.

## Proof nothing else moved

- no compute.js in the diff (`git diff --stat 43cb4f0 -- '*compute.js'` empty).
- `node qa/first-view-node.mjs <four pages>` before (a1/fv-before.json) and after: every count equal or lower, except
  "parts" on Net worth and Debts (0 -> 1: the new quiet rows, inside the budget of 5; said in the report).
- the four module tests, the tests that import these views (tests/place, one-figure-invariance, followups-leftover2,
  left2-fix1, wording-left, overview/guesses, overview/setup), first-view shards, more, modules, wording, static-host,
  look; `npm run -s check`; leak guard.
- core/ui/spark.js is new and imported only by the four views: no other page can be disturbed (checked by grep), so the
  twelve-page comparison is run on the four pages and their neighbours that share nothing else.
