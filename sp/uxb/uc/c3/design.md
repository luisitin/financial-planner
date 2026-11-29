# uc / c3: empty and half-empty pages -- design (claude-b, 2026-11-29)

Base 0ab3d75 (read-only copy uxb/uc/base, served on 9729). Worktree uxb/uc/c3/wt (served on 9720).
Rule behind every item: an empty state explains the first thing to do (one filled button, one plain line) instead of
zeros, an example dressed as an answer, or a form. No compute.js figure changes: where a compute is touched it only gains
a new field, proven by tests/uc-c3-empty-pages.test.mjs (every compute() I touch, over every qa household + fixtures,
byte-identical against the base copy apart from the new field).

## 1. p7-empty-prereq-wall + p8-empty-four-chips -- modules/retirement/needs.js (shared)
Now: hero + a 35-word "needs three things: a birth date on the People page, ..." sentence or a bullet list, then
three or four equal chips ("Add people ›" filled, "Add what you own ›", "Type what you'll spend ›") and "Set up my plan ›".
After: needButtons() (kept as the name every page calls) returns ONE block:
  - a short heading `First, 3 things` / `2 things to go` / `1 thing to go` (h2-like strong line),
  - ONE filled button for the first missing thing only: "Add the people in your home ›" / "Add what you own ›" /
    "Add what you'll spend ›" (or "Check People ›" for a bad birth date),
  - a checklist of the three lines "Who lives here", "What you own", "What you spend": done lines ticked (✓, muted),
    the first missing one plain (its button is above), the others quiet links.
  No separate "Expenses" chip. Pages that also printed their own list or needsWords sentence (cash-flow,
  withdrawal-order, roth-conversions, withdrawal-strategy, buckets, rmd, historical, monte-carlo, advisor-plan,
  annuities) drop that duplicate: smallest edit in each (listed in filesTouched). Projection (track c1) draws its own
  steps and is not touched; its block is c1's to adopt (note for the lead).
  Scoped CSS inside the block (no global CSS): list without bullets, ticks muted.
Tests: tests/sweep-x3.test.mjs, modules/retirement/withdrawal-order/module.test.mjs, advisor-plan test pin the
old chips -> updated (listed in decisions). New: block words per missing set.

## 2. p6-limits-blank -- modules/investments/limits/view.js
Now (no people): 7-line limits paragraph, 7-line gray paragraph, two blue notices, then "You can put up to $7,500 in a
Roth IRA directly this year / Under the income limit" for a plan with no income.
After: no adult or no income -> hero h1 "Add who earns the money to see your room", one line "Limits are per person
and the Roth one depends on income.", one filled button "Add the people in your home ›" (or "Add your pay ›" when the
adults are there but no income); no Roth verdict. With data: hero h1 stays the answer ("$40,680 of tax-advantaged room
left this year" for the Garcia family); the 529 / FSA / gift paragraph folds under a part "Other limits"; the Roth income
rules under a part "How the Roth income limit works" (its verdict line stays visible).

## 3. p9-overdue-on-nothing -- modules/taxes/estimated/view.js, modules/taxes/withholding/view.js
Now (retired couple, nothing typed): "$1,241 behind: pay it now" ... "only $0 withheld".
After: while no withheld figure, no paycheck figure and no payment has been typed and the person has not said "none",
the headline is the question "Has any tax been taken out of your income this year?", one line "Pension, IRA and
paychecks often take some out. Without it we cannot say whether you are behind.", chips "Yes, I'll type it" (opens the
Federal estimate's withheld box) / "No, none" (saves taxes.thisYear.noneWithheld = true: an optional field, no
version bump; DATA_MODEL text in build.md). After "No, none" the page says "behind" as before; "only $0 withheld" reads
"nothing withheld yet" wherever the withheld figure is 0. Withholding page: same question above its present hero only
when no paycheck figure and no "so far" is typed and the plan has wage income? (the page already asks for a paycheck
figure, so only the "$0 withheld" words change there.) Federal page waits for batch ub (not done).

## 4. p2-forecast-alarm-on-nothing -- modules/cashflow/forecast/view.js
Now (freelancer): "Short on 11/29/2026" over two estimated-tax lines.
After: when nothing comes in on a known day, or fewer than three dated items, the hero is "Not enough to go on yet",
one line "The forecast needs your payday and your bills to see ahead.", and two tap rows: "When are you paid? ›"
(cashflow/income) and "Add your bills ›" (cashflow/expenses), the first a filled button, the second a quiet row; the
chart and tiles are folded under "The figures so far". A real shortfall (enough items) keeps its alarm.

## 5. p1-02 -- modules/overview/health-score/compute.js (new flag only) + view.js
Now (Sam mid-setup): "Needs work: 21 out of 100" beside "We can't tell yet whether your money lasts."
After: no score while no spending is in the plan, or while two or more of the seven parts cannot be measured: h1 "No
score yet", line "Your score appears once the plan knows what you spend." (or "... once N more parts can be
measured: X and Y."), one filled button to the first missing part ("Add what goes out ›"). Readers of the score
(grep score( / health-score): Dashboard, plan summary, annual review, Your plan, next-best-action... each checked; the
ones outside my files that print a withheld score go to 'not done'. compute keeps `score` as is and gains
`withheld: true|false` + `withheldWhy`, so nothing that reads the number moves.

## 6. p12-02 -- modules/reports/annual-review/view.js
Now (empty): "The plan's health today: 0 out of 100 (needs work)." under a filled Print.
After: no accounts and no birth date -> the reports' gate: "Your yearly review needs the basics first: your accounts on
the Net worth page." with one filled "Add what you own ›"; no print button, no score. With a plan whose score is
withheld (item 5) the health sentence says "The plan's health score: not yet (it needs what you spend)."

## 7. p9-cg-zeros -- modules/taxes/capital-gains/view.js
Now: four tiles ($0 / $0 / $0 / $78,180) and "If you sold one more thing" before any sale.
After: no sales -> hero "Selling something this year?", one sentence "You could sell up to $78,180 of gain at 0% tax
this year." (the room the page already works out; when there is no room "Gains this year would be taxed at 15% or
more."), the sale form open right under it; tiles and the what-if only once a sale exists.

## 8. p6-empty-hops -- allocation, dividends, tax-lots, holdings (empty state)
Now: "It needs your holdings first." + "Add holdings" -> Holdings -> "First add the account itself" -> Net worth.
After: one shared helper in modules/investments/holdings/first.js (new, view-side, DOM only): no investment account ->
filled "Add an investment account ›" to #/balance/net-worth?add=investment; an account but no holdings -> filled "Type
your first fund ›" to #/investments/holdings?add=1 (opens the add form); sentence "Start with the account you invest in;
then the funds inside it." Fees, asset-location, performance, rebalance are not mine: 'not done' (they can call the
same helper).

## 9. p8-pension-form-first -- modules/retirement/pensions/view.js
Now: nine boxes, blank "Whose" list with nobody in the plan.
After: no people -> hero "Pensions", line "A pension is paid to a person in your home, so start there.", one filled
"Add who is in your home first ›". With people: form shows name, whose, monthly amount, starts at age; the other five
(rises with prices, stops at age, lump sum, survivor amount, survivor share) under the kit's "More details (optional)".
H1 "Pensions".

## 10. p7-annuities-form-first -- modules/retirement/annuities/view.js
Now: an eight-box form, a required free-text name.
After: before any quote: one plain line "Got a quote from an insurer? Type two numbers and see." and two boxes "You pay"
and "It pays a month", filled "See what it does"; name (defaults to "Quote 1"), insurer, whose life, from age, joint,
rises with prices under "More details (optional)". Once a quote exists the first view is the answer sentence the page
already writes for it, and the add form folds behind "+ Add another quote".

## 11. p10-01 -- modules/insurance/policies/view.js
Now: a twenty-box form, its Add 1,700 px down.
After: h1 "What protects you?", one sentence, three boxes "What kind of insurance?" (chips), "Who is covered?", "What
does it pay if the worst happens?", then filled "Add this policy"; the name (defaults to "<Kind> for <person>"),
insurer, premium, how often, ends, renews, cash value, through work, notes under "More details (optional)".

## 12. p12-01 -- modules/scenarios/goal-seek/view.js
Now: "Checking your plan against bad years..." and "about ... a month" while the heavy answer is worked out.
After: while waiting the hero is "How far can each change go?" with one calm line "Working out how far each change can
go... a few seconds." (the only dots on screen, in the waiting line, never inside a sentence about money); the figure
for average markets shows as soon as it is known; a bad-years figure that is not ready is not written at all (the row
says "being worked out").

## 13. p5-empty-confident-answers -- modules/goals/house/view.js
Now (empty): "A $370,000 home ... $2,300 a month ... Cash needed $89,700" over an Income notice.
After: with no price typed, a quiet line above the figures "Example, not yours: a $370,000 home" and one box "Price of the
home you have in mind" right above it (saves like the figures box); when saving a month is 0, the "When you get there"
line reads "Type what you can save a month to see when you get there." and no "$0" tile.

## Proof nothing else moved
- invariance test (new tests/uc-c3-empty-pages.test.mjs): compute() of health-score (minus the new fields), estimated,
  withholding, capital-gains, forecast, limits, allocation, dividends, tax-lots, holdings, pensions, annuities, policies,
  house, annual-review, goal-seek over every household in qa/ against the base copy.
- node qa/first-view-node.mjs <page> before and after: counts equal or lower.
- 390/320, light/dark, Largest text, amounts hidden; empty + samMidSetup + family/patLee.
