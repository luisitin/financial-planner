# Human capital  (`career/human-capital`)

**Status:** usable, phase 10
**Purpose:** What all the pay you are still going to earn is worth today, against your savings over the years, and what it means for insurance and investing.

## Inputs
- Adults with a birth date and retirement age (`household.people`); their salary, bonus and business income (`cashflow/income`, active today).
- `assumptions`: inflation, salary growth, bond and stock returns.
- `whatIfs.humanCapital = { [personId]: "steady" | "average" | "volatile" }` (default average).
- The federal and payroll tax share of pay (`overview/next-best-action` `spare`); life policies naming each earner
  (`insurance.policies`, kinds term, whole, universal, life); investable savings (`balance/net-worth`); the retirement
  projection's year-end balances in today's dollars.

## Outputs
`{ ready, people: [{ id, name, age, retireAge, years, pay, risk, rate, realRate, value, afterTax, cover, coverShare }], total, totalAfterTax, takeHome, financial, share, path: [{ year, human, financial }], crossYear, real, raiseGain }`.

## Formulas
- Everything in today's dollars: real growth g = (1 + salary growth) / (1 + inflation) − 1; real discount r likewise.
- Discount by how steady the pay is (after Ibbotson, Milevsky and Chen, "Lifetime Financial Advice", CFA Institute
  Research Foundation, 2007: human capital is valued at a rate that reflects the job's risk): steady = the bond return,
  average = bond return + 2 points, volatile = the stock return.
- Value = Σ_{k=1..years} pay × (1 + g)^k / (1 + r)^k, years = retirement age − age (pay at each year's end).
- After tax = value × (1 − (federal + payroll tax) ÷ gross pay), the household's share today.
- Path: at year t, the pay still to come = Σ over earners of the same sum from t (pay grown t years); savings = the
  retirement projection's `totalReal` at the end of the year before (today: investable savings). The cross year is the
  first where savings ≥ pay still to come.
- Raise gain = Σ earners Σ_k pay × ((1 + g + 1%)^k − (1 + g)^k): the extra pay from raises one point bigger, undiscounted.
- Share = value ÷ (value + investable savings). Life cover share = cover ÷ after-tax value.

## Edge cases
- No earner with pay and a birth date: a hero. An earner past retirement age: 0 years, left out of the path.
- Survival to retirement is assumed (no mortality weighting).

## Tests
After tax (2026-11-02): the household's federal, payroll and state income tax as a share of pay, from Next best action's month.

`module.test.mjs`: the present value by hand, not ready, the family by hand (rate, after tax, share), steadiness, the
path falling to zero against the projection with a cross year, life cover and the raise gain.

## Ideas / not yet
- Weight each year by the chance of being alive and working (the longevity tables).
- Feed the after-tax value to Life needs as an alternative to its income-replacement method.

Review 2026-11-06 (round 7): "No life insurance on you: the household would lose this pay if you died" says you for the unnamed first adult ("Me") and "your spouse" for the unnamed partner; typed names read as before (core/words.js; view only).

## The steadiness line in plain words (hb1 smoke fix, 2026-11-17, claude-b; test: module.test.mjs "hb1")

The whole-app phone smoke showed the shut "How steady is each job?" row with the status "average, average" (the stored choices
joined). `steadinessWords(people)` now says it the way a person would: one earner "average"; everyone the same "both average" or
"all average"; otherwise each by name, "Ana: steady, Bo: average"; the volatile choice reads "uneven". For the sample family Ana
and Bo, nothing chosen: "both average". Words only: `compute()` is unchanged, no figure moves, and opening the row changes nothing.

Names (critic M1): a typed name as the page's sentences say it ("My spouse" is "Your spouse", core/words.js `NameIn`); the first
person left unnamed ("Me", or no name) is "You", and any later unnamed one "Person 2", "Person 3" by its place among the earners,
so a couple with a blank second name reads "You: average, Person 2: steady", never "You: average, You: steady".

One word for each kind of job (critic F3): the status said "uneven" while the choice inside read "Volatile (commission, a
start-up, your own business)". The choices now read "Steady (...)", "Average" and "Uneven (commission, a start-up, your own
business)", each starting with its status word (`STEADY_WORDS`, a test ties the two), and each earner's line and "What it means"
say "an uneven job" and "Uneven pay behaves like a stock". The stored key stays `volatile` (no data change).

## "How steady is each job?", one quiet row (usability review, 2026-11-26)
The row is drawn by `core/ui/more.js` `part()` (id `steady`, kind `own`, a card of its own) and no longer written by hand,
so it behaves like every other optional part of the app: found by `?show=steady`, opened for the printer, and checked by
`qa/first-view-lib.mjs`. Its title is pinned in that check's list (`PINNED_TITLES`): it holds a pick from a list per earner
and no figure to type, so "Set my own numbers" would be untrue (docs/OPTIONAL.md R24).
- The line beside the title is `steadinessStatus(people)`: at most 20 characters, so title and line share one row of a
  320 px phone (R25). "average"; "both average"; when the jobs differ, the ones that are not average by name: Ana's average
  job and Bo's uneven one read "Bo: uneven" ("Ana: average, Bo: uneven" is 24 characters and took a second line; a count,
  "1 average, 1 uneven", did not say whose job was which: a2-P9); when even that is too long, how many of each in the
  order of the choices ("1 steady, 1 uneven"); three different kinds read "they differ". Inside: one pick under each name.
- `earnerNames(people)` names each earner for the line and for the label over each pick: a typed name as typed, "My
  spouse" as "Your spouse", the first adult left unnamed (or "Me") "You", an unnamed adult after the first "Person 2" (the
  pick of an unnamed second adult had no label at all).
- `steadinessWords` says a typed name as it was typed ("ana: steady"), as the "Each earner" list and the picks do; it
  capitalized it here alone. "My spouse" still reads "Your spouse", an unnamed first earner "You".
- After Save the row stays open (R17) and its green line names the new answer when it moved (R7): with Bo's job set to
  uneven, "Saved. Your future pay is now worth $3,041,230 in today's dollars." (it was $3,157,155; the first tile then shows the same figure); a
  Save that changes nothing says "Saved.". What is saved is unchanged: `plan.whatIfs.humanCapital[personId]`.
- No figure moves: `tests/ua-a2-invariance.test.mjs` holds `compute()` to what it said before, for 48 invented households.

## The answer first (usability batch un, n5, 2026-12-06; p5-human-capital-jargon, p5-hero-long, p5-career-pages-answer, p5-tiles-orphans)
- The page opens with one sentence from `headline(d, { money })` (compute.js, an addition; `compute()` does not call it, so its
  output is unchanged): "The pay you both have yet to earn is worth $3,157,155 today, 95% of everything you have" for the
  sample family Ana and Bo. One earner "The pay you have yet to earn ...", three or more "you all". Nothing saved: no share in
  the sentence and "Nothing is saved yet, so for now this pay is everything you have."; three years or less to retirement:
  "Retirement is close ..."; every earner at retirement age: "No pay from work is left to value" (no zero shown).
- Two tiles inside the answer card, each a short label and a line that finishes it: "After tax / what the household would keep
  of it" and "Saved now / the rest of what you have" (left out when nothing is saved).
- Each earner's row gives the result: "$101,400 a year for 29 more years (to 65) is worth $1,967,269 today, as an average job."
  The rate (6.0% a year for an average job), its reason (`RATE_WORDS`) and each earner's after-tax value moved to the shut
  "How this is worked out" part, in one parts card with "How steady is each job?" (title, status and Save unchanged). The
  amber lines on missing life insurance stand.
- Nothing to value: `whyNotReady(plan, { today })` says "pay", "birth", "both" or "retired". One filled button ("Add your pay",
  or "Add birth dates" when only those are missing) and a quiet link ("Birth dates go on People ›"); a household on a pension
  or Social Security with no pay from work reads "No pay from work is left to value" with a quiet "Still working? Add your pay ›".
- Tests: tests/un-n5-answer-first.test.mjs; module.test.mjs S11 (the how part sits shut beside the steady part).

## The short heading and the way on (usability batch uy, y6, 2026-12-07; p5-human-capital-words, p5-pay-to-come-two-numbers)
- The first card now comes from `headlineShort(d, { money })` (compute.js, an addition; `headline()` stays exported and
  unchanged, `compute()` calls neither): title "Your future pay is worth $3,157,155 today" (the exact figure, as the owner
  chose on 2026-11-26), then the line "That is 95% of everything you both have, and no life insurance covers it yet." for
  the sample family. "you have" / "you both have" / "you all have" by the number of earners with years left. The ending
  reads each earner's cover as `compute()` gives it, no new sum: ", and no life insurance covers it yet." when every earner
  with years left has `cover` 0; ", and life insurance covers less than half of it." when any `coverShare` < 0.5; else ".".
  Nothing saved: "Nothing is saved yet, so for now this pay is everything you both have" with the same ending. Three years
  or less to retirement keeps `headline()`'s line; every earner retired is `headline()`'s case "retired".
- The tile "Saved now" reads "in savings and investments today" (was "the rest of what you have").
- Each row ends "for a job about as steady as most" (`risk` "average"), "for a steady job" or "for a job with uneven pay"
  (it said "as an average job": "average" is the job's steadiness, `RISK`, never its pay).
- One filled "Check your life insurance ›" (to Life insurance needs) in the first card; both retired heroes are marked
  `data-no-filled="does-not-apply"`. The two outlined buttons left "What it means"; its first bullet says "see More on this
  below", and "Invest around it" and "Grow it" moved (unchanged) into a "2 more ideas" part under it. "More on this" at the
  foot: "Would disability insurance replace my pay?" (Disability) and "How much stock should we hold, given our pay?"
  (Allocation); Life insurance needs is left out because the filled button goes there.
- Two figures for the pay to come: "How this is worked out" opens with "Added up, the pay still to come is about
  $4,376,560 in today's dollars (Salary and raises shows it); counted down for time and job risk it is worth $3,157,155
  today." The first figure is `career/salary` compute's `total.lifetimeReal` read through `ctx.computeOf` (left out when
  Salary is not ready); if Salary changes what it counts, this line follows it.
- Tests: tests/uy-y6-equity-future-pay.test.mjs; tests/un-n5-answer-first.test.mjs (three pins changed on purpose).
