# Retirement report  (`reports/retirement`)

**Status:** usable (phase 9)
**Purpose:** Pulls your retirement projections, Social Security, withdrawal plan and chance of success into one report.

## Inputs
Through the retirement pages' computes: Will the money last?, Chance the money lasts (`REPORT_PATHS` = 1,000, seed 1, capped by the PC's `maxPaths`), If history repeated (quick mode), Social Security, Withdrawal order, Roth conversions (brackets mode only), Required withdrawals, Year by year, and the Stress tests' market shocks. Writes nothing. `heavy: true`.

## Outputs
`{ ready, missing, today, plan, chance, history, socialSecurity, order, roth, rmd, years, market, hitYear }`: figures only; the view writes the sentences. `years` holds the first year, the retirement year, every `STEP` (5) years and the last.

## The document
An opening paragraph (when the spending years start, whether the money lasts at expected returns, the simulated chance, history's, how much guaranteed income covers), the range-of-outcomes chart (Monte Carlo 10th-90th percentile band and the median), the plan's figures and settings, history's hardest starting years, Social Security (claiming age, the amount, at 62 and at 70, what a survivor keeps), how the money comes out (the best withdrawal order and what it gains, Roth conversions, when required withdrawals start), the plan every five years (records on a phone, a table on paper: `wideTable` in `../report-kit.js`), the market stress tests. Prints through `../report-kit.js`.

## Tests
`module.test.mjs`: not ready without basics; the figures match the pages; the five-year table's years.

## Ideas / not yet
- The advisor's numbers beside these (`scenarios/advisor-plan`); the withdrawal-strategy comparison; a page per person for a couple's Social Security choices.

## Average markets, said so (round 5, 2026-11-02)
"Can carry a month" is the average-market figure: it reads "Can carry a month if markets do as well as average". The Monte
Carlo run here passes `careful: false`: the careful figure (9 of 10 markets) is not shown in the report, so it is not worked out.

## Review 2026-11-06
- **Every report finishes (fix round 6).** The page draws its compute's answer through `settleReport` (report-kit): a
  compute that failed (the shell's `{ error }`), a drawing that throws or a remote call that rejects shows "The retirement report
  could not be put together from this plan: something in it stopped the figures being worked out. Check the birth dates
  and the ages on the People page, then reload the page." in place of the loading line. A scan of all 1,406 qa households
  and the fixtures found no other report that hung; for the four "older than 120" households (born 1900) this page's
  compute fails inside the retirement projection, and the page read "It needs:" with nothing after it. Test: reports/tax "every report finishes
  when its figures cannot be worked out (settleReport)".

Review 2026-11-06 (round 7): "Your required withdrawals begin in 2065" and the survivor line ("$2,900 a month (you) or $2,900 a month (your spouse)") say you/your for the unnamed first adult ("Me") and "your spouse" for the unnamed partner; typed names read as before (core/words.js; view only). The Social Security table's name column is a label and stays.

Round 8 batch 5b review D3 (2026-11-06): `plan.spendingMonthly` is what the plan spends a month in its first retirement year,
today's dollars: the settings figure on the same spending every year, the way's own first-year figure (`spendingReal` of the
retirement year's row) on a way that sets its own withdrawal, the figure `coverage` is worked on; `plan.plannedMonthly` is the
settings figure. The widow on "A share of what is left" read "at $3,000 a month" beside "income covers 78%" of her $64,868;
it reads about $5,406. Test: "batch 5b review D3". The view's wording ("Planned a month") is the designer's (not changed here).

Round 8 batch 5b UX review 8 (2026-11-06): `plan.strategy` is the engine's description of the way (`STRATEGIES` in
core/math/retirement.js). Guardrails now reads "What you plan, trimmed by a tenth after bad years and raised back after good
ones" (the words of How much to take out's "Trim after bad years"), not "Your spending, cut 10% after a bad stretch, back up
after a good one". Test: "batch 5b UX review 8: the report says guardrails in the words the retirement pages use".

Follow-up 2026-11-07: "In 93% of 2,000 pretend futures the money lasts" (was "simulated markets"); "the middle 80% of the pretend futures".
- Verify (2026-11-07): the last two "simulations" on the page (the loading line and the foot) and the chart's label say "pretend futures", as the rest of the page and `modules/retirement/odds.js` do.
Final check (2026-11-07): the list of what the plan still needs uses the words every page uses (`core/words.js` `needItem`: "a birth date on the People page", "what you will spend in retirement (on the Expenses page, or on the Will the money last? page)"). Test in `tests/wording-verify.test.mjs`.

## The "Spending:" line follows the trim's own numbers (2026-11-13, gap design #4)
`plan.strategy` is `strategyWords(strategy, inputs.guard)` (core/math/retirement.js): the way's usual line, and for "Trim
after bad years" with a trim of the person's own, "What you plan, trimmed by 5% after bad years and raised back after
good ones". With nothing set it is the line as before.

## Our guesses, marked (smart guesses C8, 2026-11-14; tests `tests/guess-reports.test.mjs`)
A figure this report prints that rests on our guesses is marked "(our guess)", "(partly our guesses)" or "(our estimate)"
(`../guess-marks.js`, report-kit `marked`; the rules and words are in reports/plan-summary/README.md, "Our guesses, marked").
The compute's `ours` key is there only while one is, so a plan with no guess is unchanged. "Saved by then" is not marked when
it comes to $0 (nothing there is a figure we filled in; critic F3).

## Nothing saved yet: "we can't say" (whole-app sweep x3, 2026-11-16; tests `tests/sweep-x3.test.mjs`)
For a plan with nothing saved for retirement and nothing going in, Will the money last? says "We don't know yet"; this report said
"At expected returns the money runs out in 2067, at 65. In 0% of 1,000 pretend futures the money lasts; replayed through history
since 1928 it lasts in 0% of 27 starting years" on the same plan (Riley, 24, an empty Work 401(k)). `compute` now adds `unknown:
{ nothingSaved }` when the projection's own `savingsUnknown` holds on the run it reports (`nothingSaved` from retirement/projection),
and the sheet then says the projection's sentence with the report's question ("whether the money lasts", `UNKNOWN_WHAT`) in the
lead, "Whether the money lasts: Not known yet" among the plan's figures, and leaves out the range chart, "If history repeated"
and "Market stress tests" (each would say it runs out). Social Security and the plan every 5 years stay. Every other plan: the
same report as before.

Fix round (critic P1, Riley at 390 px; test `tests/sweep-x3.test.mjs`): under that lead the sheet still showed red "short" on every
year from 2067, "Left at the end $0", "Can carry a month $0" and "The withdrawal order ... is already the one that leaves the most
after tax" for $0 of savings, with no way to add any. Now, when it can't say: the plan's figures leave out "Left at the end" and
"Can carry a month" (the answer's own figures), "How the money comes out" is left out (there is nothing to take out), the 5-year
table shows what is left in the plain colour instead of a red "short", and an outlined "Add what you own ›" (Net worth) sits beside
"Print or save as PDF", outside the sheet so it never prints (report-kit `reportFrame`'s `actions`). On a phone each record's value
now says what it is, "$1,000 left" (it was a bare "$1,000" beside the ages; report-kit `wideTable`'s optional `narrow`), for every
plan. A plan with savings that runs short keeps its red "short" years.

## The answer first (usability review 2026-11-26, p12-04 and p12-08; tests `tests/uj-j2-reports-answer.test.mjs`)
One card before the sheet: the headline (`retireAnswer` in view.js, from this report's own compute) "Your money lasts to
2062 and leaves about $1,128,000" (runs out in, or "We can't say yet whether your money lasts"; ", if our guesses hold"
while the spending, the savings by then or Social Security rest on our guesses), then the short version, the opening
paragraph's figures a line each under 20 words (the spending years and the month's spending; the chance in pretend futures;
history; Social Security and pensions' share of the first year), then "Print or save as PDF", the one filled button, and,
when it can't say, the outlined "Add what you own ›" beside it (moved here from report-kit's `actions`; the kit's print row
is removed). The sheet keeps its opening paragraph and every section for paper; on screen that paragraph is hidden. Not
ready: the shared needs block (needs.js `needsFirst`: "This page needs 3 things first", one button, the checklist); a gate
it does not know keeps the list and "Check Will the money last? ›".

## Sentences that read true (usability review 2026-11-26, p12-11, j3-19; tests `tests/va-a9-reports-true.test.mjs`)
- `survivorWords(survivorMonthly, names, money)`: Social Security's `survivorMonthly` is keyed by the one who survives. Equal
  amounts: "If either of you dies, the other keeps $3,040 a month."; different: "If Lee dies, Pat keeps $X a month; if Pat dies,
  Lee keeps $Y a month." (it read "$3,040 a month (Pat) or $3,040 a month (Lee)"). No figure: no line.
- The list is "The plan by year" (it holds the first year and the year spending starts as well as every fifth, so not "every 5
  years"); columns "Coming in" (was Income) and "Spent, with health insurance" (cash-flow's spending includes health insurance); one line
  under it, `YEARS_NOTE`, says which years and what "Coming in" counts. That sentence was checked against cash-flow's
  `rows[].in.lines` for patLee, the family and the retired couple: Social Security, a pension, a rental, and the pay of someone
  who works past the year spending starts (patLee's Lee); pay that stops then is not a line.
- The short version's chance line: "The money lasts in 93% of 1,000 pretend futures; the middle one leaves about $1,008,000."
  (`chanceLine`, the last band's middle figure in today's dollars, the one the band chart draws), so the head's expected-returns
  "leaves about $1,128,000" and the middle future's figure are told apart. A middle future that runs out says so. The head is
  unchanged.
