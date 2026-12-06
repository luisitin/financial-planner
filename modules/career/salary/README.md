# Salary and raises  (`career/salary`)

**Status:** usable, phase 10
**Purpose:** Maps out how your salary could grow with raises and promotions, shown in today's dollars.

## Inputs
- Each active "Pay from a job" item on the Income page (`income[]` with `type: "salary"`, not one-off): its yearly
  amount, its raise (`growth`) and whose it is (`personId`).
- The holder's birth date and retirement age (`household.people[]`, else `assumptions.retirementAge`);
  `assumptions.inflation`, `assumptions.salaryGrowth` (the raise when the Income page has none).
- The household's federal tax (`taxes/federal` `taxInputs`), the state's rate (`taxes/state`), the Social Security wage
  base (`retirement/social-security` `maximumEarnings`).
- Writes `whatIfs.salary = { [incomeId]: { raise, promoEvery, promoBump, levelAge } }` (raise null = the Income page's),
  and, on "Use ... on the Income page", that income's `growth`.

## Outputs
`compute(plan, { today })` -> `{ ready, year, inflation, jobs[], total: { pay, lifetimeReal, lifetimeNominal }, state, benchmarks, warnings }`;
each job: `{ incomeId, name, personId, personName, pay, ageNow, retireAge, retireYear, knownAge, settings, raiseFrom, incomeGrowth, rows: [{ year, age, pay, real, weight, growth, promoted }], atEnd, lifetime: { nominal, real }, avgGrowth, realGrowth, realRaise, extraPercent, raiseNowWorth, nextRaise: { amount, federal, payroll, state, keep, share } }`.

## Formulas
- **The years.** From today to the holder's retirement birthday (birth year + retirement age, on the birth date), or to
  the income's end date on the Income page when that comes first; with no birth date, or pay linked to nobody, 25 years
  (`HORIZON`). Each calendar year's `weight` is the share of it still worked: positions on the
  calendar are year + `yearFraction` (month − 1 + (day − 1) ÷ days in the month) ÷ 12, and weight = min(year + 1, end)
  − max(year, start). This year counts only what is left of it; the retirement year only the months before the birthday.
- **The pay path** (`payPath`). Year 0 is today's yearly pay. Each later calendar year: pay × (1 + raise), and in every
  `promoEvery`-th year also × (1 + promotion raise). From the year the holder reaches `levelAge`, the raise is the
  smaller of the raise and the inflation rate, and promotions stop (pay keeps up with prices, no more; a raise already
  under prices stays as it is). The age needs a birth date. The raise is the one typed here, else the
  Income page's (when above 0), else `assumptions.salaryGrowth`. The promotion raise starts at 8.5%, what employers
  expect to give for a one-level promotion (Mercer, March 2026 survey, reported by WorldatWork on 7 May 2026).
- **Today's dollars.** real = pay ÷ (1 + inflation)^t, t = years from now. Real raise = (1 + raise) ÷ (1 + inflation) − 1.
- **Pay still to come** (`lifetime`) = Σ pay × weight (dollars of each year) and Σ real × weight (today's dollars).
- **Average growth** = (last year's pay ÷ today's pay)^(1 ÷ years between) − 1: the single raise that reaches the same
  pay, offered as the Income page's raise. Real growth = (1 + average) ÷ (1 + inflation) − 1; a real growth under 0
  is warned about. "Use it on the Income page" (`useAverage`) writes the average to that income's `growth` and pins
  this page's own raise, so the promotions are not counted again on top of the new figure.
- **One more percent a year** = the path again at raise + 1%, its pay still to come in today's dollars, less the plan's.
- **A raise won now** (5%, `RAISE_NOW`) scales every later year: pay still to come (today's dollars) × 5%, which is the
  same as the whole path again at 105% of today's pay.
- **What the next raise keeps** (`keepOfRaise`), for next year's rise along the path (pay in year 1 − pay now, so a
  promotion next year or a level-off age already reached is in it): federal = the household's `federalTax` with
  wages + the raise, less without (income tax and the credits that phase out, from `core/math/tax.js` and the 2026
  tables), without the engine's 0.9% extra Medicare tax; Social Security 6.2% on the part of the raise under the
  year's wage base ($184,500 in 2026, SSA) after the holder's other pay; Medicare 1.45% on all of it (IRC 3101(b)),
  plus 0.9% on the part of the household's Medicare wages above $250,000 joint / $200,000 single / $125,000 separate
  (IRC 3101(b)(2)), Medicare wages being pay before pre-tax 401(k) saving (IRC 3121(v)(1)(A)), shown with Medicare;
  the state's rate from the State tax page (typed, last year's average rate, or the state's flat rate; 0 in states with
  no wage tax; not counted when unknown; the page says that last year's average understates the tax on a raise in
  states with brackets). Keep = raise − the three.

- **What raises usually are** (`data/benchmarks.js`, a fold on the page; checked 2026-10-30): salary increase budgets
  for 2027 of 3.4% (WTW, July 2026) to 3.5% (Mercer 31 Aug 2026, Payscale 4 Aug 2026, The Conference Board 3 Sep 2026,
  WorldatWork 15 Jul 2026 median), merit alone 3.1% to 3.2%; pay growth of job switchers 4.7% against stayers 3.4%
  (Atlanta Fed Wage Growth Tracker, median, three-month average, September 2026); full-time median weekly pay highest
  at 35 to 54 (BLS Usual Weekly Earnings, third quarter 2026); prices up 3.7% in the year to September 2026 (BLS CPI).
  A salary increase budget counts promotions and other increases as well as merit raises, so the fold says to use the
  merit figure as the yearly raise when promotions are added (the page itself never uses the budget as a raise: the
  raise is the one typed, the Income page's, or the Assumptions page's).

## Edge cases
- No salary on Income: an empty state pointing there. Bonuses (`type: "bonus"`) are not part of the path (their
  holder's pay still counts toward the Social Security wage base and the household's Medicare wages).
- Already at or past the retirement age: the job shows no years ahead.
- Pay that falls behind prices on average, pay linked to nobody, and a holder without a birth date (shown for 25 years,
  the level-off age unused) are warned about.
- Two salaries for one person are two jobs.

## Tests
`module.test.mjs`: the year fraction, the path (compounding, today's dollars), promotions, the level-off age, part years
and the pay still to come, what a raise keeps (wage base, state, none, the extra Medicare tax on Medicare wages), the
family by hand, one more percent, a raise won now against the path, average and real growth with promotions by hand,
the next raise along the path, an end date, pay linked to nobody, a holder at retirement age, typed settings, using the
average twice changes nothing, the warnings, not ready.

## Ideas / not yet
- Bonuses grown with the pay; a career break (years of no pay) and a part-time stretch.
- The pay path into Social Security's future earnings and the retirement projection's savings growth.

## A raise from a later date: one record (review 2026-11-02, round 5)
A job's settings are kept by the income's chain (`whatIfs.salary[key]`, `key` = cashflow/income `chainId`): when Income
splits a line for a raise from a later date, the new pay reads the raise and promotions typed before its start date
(`jobs[].key`). "Use it on the Income page" (`useAverage`) writes under that key and sets the average on the job's line and
on the lines of its chain that start after it (the pay still to come); a line that has ended keeps its raise. Before, the
settings were copied to the ending line, and a change made before the start date was lost on it. Test: `module.test.mjs`.

Review 2026-11-06 (round 7): "When you retire (2055)", "held to prices (you are past 55)", "You have reached the retirement age" and the warning "You have no birth date on People" say you for the unnamed first adult ("Me") and "your spouse" for the unnamed partner, with the verb to match; typed names read as before (core/words.js). Income names are stored data and stay as typed ("My spouse's salary"). Test: "Review 2026-11-06 (round 7): a missing birth date says you ...".

## Which return it reads (round 8, batch 1 follow-up)

**(a) This household's own tax year.** What a raise keeps after tax stacks on the household's real income. Source: the same function the Federal estimate uses, `known()` in `modules/taxes/federal/known.js` (through `taxView()`), so this page and that one quote one marginal rate, one AGI and one tax. `keepOfRaise()` runs on the Federal estimate's inputs: a raise for a household in the 24% bracket keeps 76 cents less payroll tax, not 78. The 0.9% extra Medicare tax uses the Federal estimate's Medicare wages (the stock units in), and Social Security wages count the units for the person who holds them. Filing separately, a raise is on its earner's own return (`personId`).

## The answer first (usability batch un, n5, 2026-12-06; p5-hero-long, p5-career-pages-answer, p5-tiles-orphans)
- The long intro is gone; the page opens with one sentence from `headline(d, { money })` (compute.js, an addition; `compute()`
  does not call it): what the pay is now and what it is in today's dollars `LOOK_AHEAD` (10) years on, or by the year the first
  job ends when sooner ("Retirement is 3 years away, so this looks only to 2029."). The sample family: "Your pay of $163,800 a
  year buys about the same in 2036: the raises only keep up with prices"; a raise above prices "grows to about $X by 2036, in
  today's dollars"; below prices "buys less each year: about $X by 2036, in today's dollars"; no year ahead: "has no raises left
  to count". The answer shows whether or not raises were saved (it was hidden once a raise was saved).
- Tiles: "Pay now / a year before tax, 2 jobs" and "Still to earn / before retiring, in today's dollars". The household's pay
  still to come in each year's dollars is no longer on the first view (each job's tile still gives its last year in that
  year's dollars).
- "More on this" rows ask a question: "Would another job pay more?" (Compare a job offer), "Where do I change my pay or
  raise?" (Income), "What if prices rise faster?" (Assumptions), drawn in the rows of the shared links helper.
- Nothing typed: "How will your pay grow?" with one filled "Add your pay" (was "Add your pay on Income"). A household on a
  pension or Social Security with no pay from a job (`whyNotReady` "retired"): "No pay from a job to grow" and a quiet
  "Still working? Add your pay ›", no zero. The raise table, "What moves it most" and every fold stand.
- Tests: tests/un-n5-answer-first.test.mjs.
