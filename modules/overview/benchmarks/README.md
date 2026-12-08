# How am I doing?  (`overview/benchmarks`)

**Status:** usable (phase 9)
**Purpose:** Your net worth against families of your age, your retirement savings against the usual guideline for your age, and the rules of thumb for saving, cash, housing and debt.

## Inputs
`household` (the head's age: the person marked "Me"), `accounts`, `income`, `expenses`, `debts`, `retirement.contributions`, through the Net worth, Income, Expenses, Emergency fund, Debts and Contributions computes. Writes nothing.

## Outputs
`{ ready, missing, age, group, scfYear, items[], ahead, judged }`; each item `{ id, title, you, benchmark, unit, better, verdict: ahead|on par|behind|unknown, sentence, source, go }`.

## The benchmarks
| item | you | benchmark | source |
|---|---|---|---|
| Net worth | Net worth page | the median net worth of families whose head is in the same age group | Federal Reserve, Survey of Consumer Finances 2025 ("Changes in U.S. Family Finances from 2022 to 2025", October 2026), 2025 dollars: `data/scf.js` |
| Retirement savings for your age | 401(k), IRA and Roth balances / a year's pay (salary and bonus) | Fidelity's multiple of pay for the age (1x by 30, 2x by 35, 3x by 40, 4x by 45, 6x by 50, 7x by 55, 8x by 60, 10x by 67), straight-line between (0 at 22) | Fidelity Viewpoints, "How much do I need to save for retirement?" |
| Saving for retirement | contributions with the employer's money / pay | 15% | Fidelity's 15% guideline |
| Emergency fund | the Emergency fund page's months of must-pay bills | 3 months (ahead from 3; the usual range is 3 to 6) | common rule |
| Housing cost | housing expenses / gross monthly income | 28% or less | lenders' front-end ratio |
| Debt payments | Debts page's debt-to-income | 36% or less | lenders' back-end ratio: Fannie Mae's manual maximum (45% with a strong credit score and reserves, 50% through its automated approval; Selling Guide B3-6-02). The CFPB removed the 43% limit from the General Qualified Mortgage rule (12 CFR 1026.43(e)(2), price test since 2021). Read 2026-10-31 |
Verdicts: "ahead" 10% or more past the benchmark (7% for rates), "on par" within it, "behind" short of it; cash is ahead from 3 months, on par from 2.1.

The SCF figures match Table 2 of the Federal Reserve's report (thousands of 2025 dollars, p. 12), checked on 2026-10-31; they were first typed on 2026-10-30 from news reports of the release. The survey is every three years: update `data/scf.js` when the 2028 survey is out (2029).

## The rules of thumb against the plan's own answer (2026-11-02)
"Retirement savings for your age" and "Saving for retirement" are rules of thumb. When one is behind and the plan's own
answer (`savingVerdict` in retirement/projection, once Social Security is known) says the money lasts, its verdict is
`"rule"`: a neutral "your plan lasts" pill and "Behind the rule of thumb, but your own plan lasts (Will the money
last?)." Amber "behind" stays when the plan runs short (the sentence then says at what age) or has no answer yet.

Review fix (2026-11-02): pay counts business income too (salary + bonus + business), as Retirement contributions does, so
a self-employed household gets the two retirement rows and both pages show the same share. (Three other proposals, a
wider "on track" margin, amber for "tight" and cause-based advice, were refuted by the verifier as intended and are
unchanged.)

## Tests
`module.test.mjs`: the age groups and the savings multiple, not ready without a birth date, the family's six items and verdicts.

## Ideas / not yet
- Percentiles (not only the median) and income groups from the SCF tables; the trend from the net-worth history; a couple's own age gap.

## Round 7 (2026-11-06)
- A birth date after today (a typo: 2031 for 1931) has no age group, and the page failed reading the group's median. It now
  waits: "a birth date before today on the People page". Test: "round 7 (2026-11-06): a birth date after today ...".

## A renter's debt payments (round 8, 2026-11-06)
For a renter (`rentsHome`: no mortgage owed, no Real estate account) the debt row's benchmark is the renters' line, rent not
counted: 15% or less "ahead", to 20% "on par", above "behind" (CFPB, Your Money, Your Goals, "Debt-to-income calculator tool" (2018-11,
https://files.consumerfinance.gov/f/documents/cfpb_your-money-your-goals_debt_income_calc_tool_2018-11_ADA.pdf, read
2026-11-06): homeowners "36 percent or less ... Some lenders will go up to 43 percent or higher. Your home mortgage is
included in this ratio"; renters "15-20 percent or less. Your rent is not included in this ratio."). Its sentence adds the figure a home lender would see
with a housing payment like the rent (`lenderWithHousing`, Fannie Mae's 36% / 45% / 50%). The invented renter: "Required
payments on loans and cards ($670 a month) are 21% of income before tax; for renters the guideline is 20% or less, rent not counted.
Add a home payment like your $950 rent and a lender would see 50% of your income going to debts: more than most lenders
accept ..." (it read "ahead" of 36%). A rent that is still our guess reads "the $1,200 rent we guessed for you (type yours on
Expenses)" (verify, 2026-11-06).
Homeowners as before. Test: `module.test.mjs` ("round 8").

## Retired households, and the cash aim (round 8, 2026-11-06)
- Every adult retired (projection's `householdRetired`): the two pay-based rows ("Retirement savings for your age", which
  read "Needs pay on the Income page" to a widow, and "Saving for retirement") give way to one row, "Your savings in
  retirement", that points to Will the money last? (`savingVerdict`): "your plan lasts" (verdict `lasts`, green, counted as
  ahead) when it lasts, "behind" when it runs
  short (with the age), "not yet" until the plan can be checked. Working households: as before.
- Verify (2026-11-06): when the plan lasts only just (the projection's `tight`: it lasts with average returns but carries
  under 115% of the planned spending, "It lasts, just" on Will the money last?), the row is "on par", not ahead: "By your own
  plan the money lasts, but only just: it can carry about $6,327 a month against the $6,000 planned, with little room for a bad
  run of markets". It read a green "your plan lasts", counted as ahead.
- Percents in the sentences (`pctW`) are rounded as core/format.js `pct` prints them (x x 100 to 12 significant digits, then
  the whole percent), so 28.5% housing reads "29%" and "behind", as What lenders see prints and grades it (verify, 2026-11-06).
- Cash: judged against the plan's own aim, liquidity's `targetMonths` (`assumptions.emergencyMonths`, the Emergency fund
  page's): at or past it "ahead", from 3 months (the planners' least) up to it "on par", under 3 "behind". The benchmark (and
  the ruler) is the aim, and the sentence says it: "Usable cash covers 5.1 months of must-pay bills; your plan aims for 6
  (most planners say 3 to 6)." It read "ahead" of a fixed 3, against 6 on every other page. A household with 2.1 to 3 months
  now reads "behind" (it read "on par", within 30% of 3).
- Test: `module.test.mjs` ("round 8: retired ...").

## Round 8 review fixes (2026-11-06)
- **A renter's debt row is of the required payments** (liabilities `dtiRequired`; the lender figure adds the rent to the
  required payments). Source: Fannie Mae Selling Guide B3-6-05, "Monthly Debt Obligations" (dated 2026-08-05,
https://selling-guide.fanniemae.com/sel/b3-6-05/monthly-debt-obligations, read 2026-11-06): revolving accounts are counted at
the payment the credit report shows, with "5% of the outstanding balance" only when it shows no required minimum; nothing in
it counts a payment the borrower chooses on top.
- **One rule on the housing and debt rows: over the line is "behind".** `lineVerdict(x, line)`: at or under 93% of the line
  "ahead", up to the line "on par", above it "behind", on the share at the whole percent shown (liabilities `shownShare`).
  Housing at 29% against 28% read "on par" (a 7% band above the line) right above "Debt payments 21% ... behind", while What
  lenders see called 29% housing "on the high side"; it is now "behind" on both pages. The same for a homeowner's debts against
  36% (37% read "on par"; the Debts tile and What lenders see say "on the high side"). The renters' debt row keeps its own
  steps (15% or less ahead, to 20% on par), on the percent shown (`renterLevel`).
- **A retired household whose plan lasts is counted as ahead**: verdict `lasts`, a green "your plan lasts" pill, and in `ahead`
  ("Ahead on 4 of 5"); the working-age rule-of-thumb rows that are behind but lasting keep the grey "rule" pill.
- Tests: `module.test.mjs` ("review D3 and D7", "review UX" x2), failing before the fix.
- Review round 2: the row is named "Emergency fund", the one name for that money.

## Wording follow-up (2026-11-07)

Months are whole numbers, one decimal only under 2 ("aim 6 months", "Cash covers 11 months", "0.9 months"), the rule of the Emergency fund page (design log 2026-09-15 round 13), now `monthsText` / `monthsWords` in `core/format.js` and used by every page that says a count of months.
Final check (2026-11-07): "it can carry about $4,720 a month against the $4,167 planned": what the plan can carry is an estimate and keeps the $10 Goal seek and Plan health score show; the month planned is to the dollar. Test in `tests/wording-verify.test.mjs`.

## Review 2026-11-11 round 4 (claude-r N17)
- The cash bar's "you" and "aim" labels (and its spoken label) say the months the way the sentence does, `monthsNear(v, aim)`
  from `core/words.js`: 5.7 months reads "you 5.7 months" against "aim 6 months", never "you 6 months" under a sentence
  that says 5.7. Test: `module.test.mjs` ("N17").

## Plain words (spec 13.1, C10, 2026-11-13)
Words only: every figure, verdict, line and id is as before.
- The housing and debt rows lead with what they are, then the share and the line, in the spec's "Rent is 31% of your pay
  before tax; most people aim for under 30%" style: "Housing ($1,980 a month) is 14% of income before tax; lenders like 28% or
  less.", "Loan and card payments ($2,790 a month) are 20% of income before tax; under 36% is comfortable.", and for a renter
  "Required payments on loans and cards ($670 a month) are 21% of income before tax; ...". (debt/ratios' own test reads
  " is 29% of income before tax" in the housing row.)
- "income before tax" stays where the spec says "pay before tax": the figure is the Income page's monthly total, every
  income (a rental's rent, a pension, Social Security), while "pay" on the two retirement rows means wages and business only.
  One word for two figures on one page would mislead.
- The homeowner's grey line no longer names "Fannie Mae's limit for loans checked by hand (36%; up to 45 to 50% ...)"; it
  says "Mortgage lenders' usual guideline: 36% or less of income before tax. Many approve up to 43 to 50% with good credit and
  savings, but above 43% payments get tight." (the wider range moved there from the sentence; the 36% is `RULES.debt`, named
  as the housing row's grey line names its 28%: the critic's C10 #3, "Mortgage lenders' usual line." did not say which line).
  The sources behind 36% are in the table above.
- "debt-to-income guide" reads "guide to debt payments"; the lede says "These comparisons are a compass", not "Benchmarks";
  the bar's spoken label names the dashed line as the bar does ("aim", "under", "median"), not "benchmark".
Test: `module.test.mjs` ("C10 plain words", "critic C10 #3").

## Nothing saved yet: no "runs short" (whole-app sweep x3, 2026-11-16; tests `tests/sweep-x3.test.mjs`)
For a plan with nothing saved for retirement and nothing going in, Will the money last? says "We don't know yet"; the two
retirement rows here added "Your own plan runs short at 65 (see the Will the money last? page)" on the same plan (Riley, 24, an
empty Work 401(k)), and Quick answers' "Am I saving enough?" repeated it. When the plan's own verdict is short and
retirement/projection's `retirementUnknown` holds, the clause is left out: the row keeps the rule of thumb's own sentence ("$0 a
year goes into retirement accounts, employer money included: 0% of pay. The usual aim is 15%."). A short plan with savings
still says it. No figure or verdict changes.

## First view in plain words (ud/d3, p1-19, 2026-11-26)
The page is "How am I doing?". Under the answer ("Ahead on 3 of 6") one sentence: "Compared with households your age and the
usual rules of thumb. A compass, not a grade." Each card is its title, its pill, its bar and its sentence; the bar says
"typical household your age: $155,600" (not "median"), multiples as "2.2 years of pay" (not "2.2x pay"), and a zero in
words ("you: nothing saved yet", "you: nothing going in yet"). The source lines are said once, at the foot, in one part
"Where these numbers come from" (core/ui/more.js part, kind more, its own card); the age band of the survey goes there. The
empty page's button is "Add your birth date ›". compute.js unchanged (its sentences still name "the median for families whose
head is ...": not changed here; see ud/d3 build.md "not done").

## The counts said, one way on (va/a1, p1-benchmarks-mixed, 2026-12-07)
"Ahead on 3 of 6" sat over two grey "your plan lasts" pills and one amber "behind", so the count could not be checked by eye,
and the page had no filled button. Now (view.js only; compute.js unchanged, `plainSentence` unchanged):
- **Counts** (`countWords(d)`): the lede says what the headline does not, from `d.items`: "behind on B", "behind the rule of
  thumb on R, but your own plan lasts", "about even on P", "not known yet on U", only those above zero, in that order, joined
  with "; ", then "A compass, not a grade." Family: "Behind on 1; behind the rule of thumb on 2, but your own plan lasts."
  `d.ahead` already holds the `lasts` rows, so `d.ahead + B + R + P = d.judged` (pinned for every invented household).
- **Pill**: verdict `rule` reads "behind, plan lasts", still grey (amber means something to do; the plan's own answer says
  nothing is). `lasts` keeps the green "your plan lasts".
- **Row sentence** (`rowSentence(x)`): `plainSentence(x)`, without the tail " Behind the rule of thumb, but your own plan lasts
  (see the Will the money last? page)." on a `rule` row (the pill and lede say it), and "Needs pay on the Income page." reads
  "This compares savings with pay, and the Income page has no pay now."
- **Button rule** (`nextStep(ctx)`): one filled button under the lede, What to do with spare money's next step in that page's
  words and address, read through its `answerOf(ctx)` (the guesses' ranges included, as that page draws it); no step: "See
  your plan ›" to #/overview/plan. Not the first behind row: Net worth is not a step, and the plan has one order.
- "Compared with households your age and the usual rules of thumb." is the first line of "Where these numbers come from".
- **More on this** (`MORE_ROWS`): one row, "Will the money last?" (the question is its page's name).
- **Empty**: "First, your birth date" / "Then this page compares what you own, save and owe with households your age and the
  usual rules of thumb." / "Add your birth date ›"; a birth date after today: "Check the birth date" / "The birth date on the
  People page is after today. Fix it, and this page compares what you own, save and owe with households your age."
First view: S17 and S18 gone; 205 words at worst (the renter; entry 210), 15 figures.
