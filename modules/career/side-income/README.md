# Side income  (`career/side-income`)

**Status:** usable, phase 10
**Purpose:** Models irregular income from gigs, freelance work and a small business so your plan can count on it sensibly.

## Inputs
- Each active "Self-employment / business" item on the Income page (`income[]` with `type: "business"`, not one-off):
  its name, holder and monthly amount.
- `whatIfs.sideIncome = { [incomeId]: { months: { "YYYY-MM": amount } } }`: what came in each of the last twelve whole
  months, typed on this page (blank = not known, 0 = nothing came).
- The Self-employment page's tax on the household's business income (`taxes/self-employment`: `businessTax`, `net`, `half`),
  and the State tax page's rate (`taxes/state`), worked on a copy of the plan with every side income that has enough
  typed months at its months' average (the share to set aside); and whether the whole return needs quarterly payments,
  what is behind and the next one (`taxes/estimated`: `needsEstimates`, `overdue`, `nextDue`, `harbour`), worked on the
  plan itself, as the Quarterly payments page works it (round 8, freelancer-2).
- Writes `whatIfs.sideIncome` (the twelve boxes, or the quick way's usual month in each of them: `sameEachMonth`); "Count on ..." saves `income[].countOn` (the careful figure); the Income page's amount stays.

## Outputs
`compute(plan, { today })` -> `{ ready, year, months, items: [{ id, name, personName, monthly, period, typedMonths, stats, enough, countOn, gap, below }], setAside: { rate, yearly, quarter, federal, state, stateBase, stateKnown, stateAverage, onAverage } | null, estimates: { needed, nextDue, overdue, harbour }, rules, notes }`;
`stats` = `{ n, average, median, low, high, reliable, reached, spread, cushion, deepest, zeros }`.

## Formulas
- **The months** (`lastMonths`): the twelve whole months before today, oldest first.
- **The month to count on** (`monthStats` `reliable`): the largest amount reached in at least 3 months out of 4 of
  those typed (`RELIABLE` 75%): sorted rising, the value at index n − ceil(0.75 n) (with 12 months, the 4th lowest).
  Shown from 3 typed months (`MIN_MONTHS`). The rule follows the Consumer Financial Protection Bureau's advice for
  pay that changes (*Your Money, Your Goals*, 2016: "use the amount you receive in a week when you don't work extra
  hours"; the 2020 toolkit: "estimate your income on a typical month (it's better to estimate lower)"); the 3-in-4
  cut is this page's choice, said on screen.
- Average, median, lowest, highest; spread = standard deviation ÷ average.
- **The cushion**: paying yourself the average every month, the running total of (average − the month) at its
  deepest is the money that would have had to be put by; the month it was deepest is shown.
- **Gap** = the Income page's monthly figure − the month to count on; above 0 (and the month to count on above 0) the
  page offers to count on the lower one. When more than 1 month in 4 brought nothing, there is no amount to count on.
- **The tax**, worked on what comes in on average (the months typed), so that counting on the careful figure does not
  shrink it: this income adds = the Self-employment page's `businessTax` (self-employment tax on 92.35% of profit,
  federal income tax with half of it and the 20% business deduction off, the 0.9% extra Medicare tax) + the state's
  rate × (the profit − half the self-employment tax) (`setAside.stateBase` = `max(0, net − half)`, the Self-employment
  page's `net` and `half`): half of the self-employment tax comes off income before adjusted gross income (Schedule 1
  (Form 1040) 2026, line 15 "Deductible part of self-employment tax"; IRC 164(f); IRS Topic no. 554, read on 2026-12-07
  at irs.gov/taxtopics/tc554 and irs.gov/pub/irs-pdf/f1040s1.pdf), and a state return that starts from federal adjusted
  gross income carries that through. Small business works its state part the same way, so with nothing extra typed
  there (no health premiums, no retirement money, no costs of its own) and no months typed here, the two pages say the
  same tax to the cent (the round 8 freelancer: state 3,189.54, the year 19,087.98 on both). They can still differ: months
  typed here (the tax is then worked on their average); health premiums, retirement money or costs typed on Small
  business (it takes them off its state base too); and the invented family's $30 until the Self-employment page changes
  (below). Before 2026-12-07 this page took the rate on the whole profit ($19,330.44 for the freelancer, $242 more).
  **Set aside from every payment** (the tile) = that ÷ what comes in before expenses (so expenses lower it, and the $400
  line cannot make a $100 step look like the rate). A quarter = ÷ 4. The state part is an average when it comes from
  last year's return (a note says so).
- **Quarterly payments**: whether the whole return needs them, what is behind and the next one come from the Estimated
  payments page on the real plan (`computeEstimated(plan)`; Form 1040-ES 2026: $1,000 or more owed after withholding, the
  safe harbor of 90% of this year's tax or 100% / 110% of last year's, IRC 6654(d)(1)(B)); this page does not decide it
  from the side income alone, and its average-based copy is used only for the share to set aside. The set-aside per
  quarter is split "to the IRS" and "to the state" (federal / 4 and state / 4), and the rule is said once: "the safe
  amount is 90% of this year's tax, paid in four parts, and the rest is due in April". Before, the past-due sentence and
  the next payment came from the copy of the plan at the typed months' average (Jo: 4,833 a quarter with an inflated state
  part, against the Quarterly payments page's 3,577); now both pages say 6,731 behind and 3,577 by January 15, 2027, with
  or without the twelve typed months.
- **Forms** (`data/rules.js`, 2026): clients send a 1099-NEC from $2,000 a year (IRC 6041 as amended by P.L. 119-21
  §70433; $600 before 2026; indexed from 2027); payment apps and marketplaces send a 1099-K over $20,000 and more than
  200 payments (IRC 6050W(e) as restored by §70432, third-party settlement organizations only; IRS FS-2025-08 with
  IR-2025-107); card processors report card sales of any amount. Income tax applies to all of the profit;
  self-employment tax starts once 92.35% of the year's profit (IRC 1402(a)(12); Schedule SE line 4a) reaches $400
  (IRC 1402(b), 6017), about $433 of profit. A year past the table shows the latest rules,
  labelled as such.
- **Mileage**: 72.5 cents a business mile from 1 January 2026 (IRS Notice 2026-10), 76 cents from 1 July 2026
  (Announcement 2026-11); 70 cents in 2025 (Notice 2025-5).

## Edge cases
- No side income on Income: an empty state pointing there. Fewer than three typed months: no figures from them.
- Blank months are left out, not counted as 0. A month typed 0 counts (and is reported).
- Without a state rate the share to set aside leaves state tax out, with a note.

## Tests
`module.test.mjs`: the twelve months across a year end, the figures (the 3-in-4 rule, few months, blanks), the
cushion, the family's photography against its Income figure, the tax worked on the average (the state, expenses,
"Count on" not lowering it, the whole return's quarterly payments), no jump at the $400 line, an unknown state rate,
last year's average state rate, no taxable business, too few months, the year's rules (a later year labelled as the
latest known) and mileage dates, not ready.

## Count on, kept apart (round 4, 2026-11-02)
"Count on $X a month" saves `income[].countOn` and leaves the Income page's amount alone. Before, it overwrote the amount, so every tax page dropped with it (a freelancer's next quarterly payment went from $2,800 to $1,687 and the April bill from $9,453 to $2,807) while this page still said the tax was higher. Now the left-over figure, Forecast and the statements plan with the careful figure, tax stays on the amount, and the card says so, with "Count the full $X again" (deletes `countOn`) and "Count on $Y instead" when the months change. `items[].counted` is the figure on file.
Review fixes 2026-11-02: `counted` is income's `countedOn(x)` (null at or above the amount, so the forecast never lands
more than Income counts). The "counts on $X" sentence and "Count the full $X again" show whenever a figure is on file,
also with too few months typed (it used to disappear while still lowering the left-over figure); "Count on $Y instead"
only when $Y is below the amount. The sentence names the tax pages (Quarterly payments, the April bill) as what stays on
the Income amount, since the set-aside card below works on the typed average.

## Ideas / not yet
- The months read from the ledger: deposits from the same payer into the account it lands in.
- Expenses per side income (mileage logged here feeding the Self-employment page's expenses).

## A raise from a later date: one record (review 2026-11-02, round 5)
When the Income page splits a line for a raise from a later date, the new pay `continues` the old one (cashflow/income
`chainId`). Each item has `key` = `chainId(line)`: the months are read from and saved to `whatIfs.sideIncome[key]`
(`saveMonths(draft, item, months)`), and "Count on $X a month" / "Count the full ... again" set or remove `countOn` on every
line of the chain (`setCountOn(draft, item, value)`; a line of the chain that is not repeating business pay keeps none).
Before, the figure was changed only on the line on screen and the months were copied to the ending line, so turning the
figure off before the start date brought it back on the start date, and months typed in between disappeared then.
Test: `module.test.mjs` ("one record for both halves").

## One quarterly answer on the card (round 8 review, 2026-11-06)
- **The tile:** "This income adds" now says the year's tax on this income as a share to set aside each month (`yearly /
  12`), not "a quarter to the IRS".
- **What to pay and when:** that is the Estimated payments page's one answer, said in the sentence under the tile.
- **Why.** The card said "$3,514 a quarter to the IRS" above "$3,577 by January 15".
- **The state part** stays inside the share. It is not said on its own until claude-a's State page works the business at
  its profit (ranked item 15).
- **Page name:** the page is called "Estimated payments" everywhere on this page (it said "Quarterly payments").

## Wording follow-up (2026-11-07, claude-b lane B)
- On screen the buffer for lean months is the "savings buffer" (not "cushion", which is the emergency fund's old name).

## Simple first (usability review, 2026-11-26, track a2)
- **The last 12 months** is a part drawn by `core/ui/more.js` (kind `own`, one per side income, id `months-<income id>`):
  shut with "none typed" while no month is typed (the first view used to open on twelve empty boxes); open after its
  own Save and while 1 to `MIN_MONTHS - 1` months are typed (the answer waits on these boxes); shut once there is an
  answer, as before. What Save writes is unchanged (`saveMonths`, its test compares the plan).
- While no month is typed the card says "Type what came in each of the last 12 months (your bank or the app that pays
  you shows it) to see how much a month you can safely count on." over one filled button, "Type the last 12 months", which
  opens the row and puts the cursor in its first box (a2-P8: the way on was only the quiet row, and the hero said the same
  instruction a second time; the hero now says only why). With more than one side income, only the first card's button is
  filled; the button goes while the row is open (its own Save is then the way on).
- **Tax to set aside** has one tile, "Set aside from every payment" (the share), and the year's tax in one sentence
  under it: "This income adds about $2,225 of tax a year: set aside about $185 a month." (the family household). As a
  tile it read in three pieces ("$2,225 / This income adds / of tax a year: ...").
- **Forms and records** is a reading part (kind `more`, a card of its own, pinned title); its status is "2026 rules",
  or "2026 rules (latest)" when the tables are a year behind (the old "2026 rules, the latest known" was 28 characters).
- Tests: `module.test.mjs` "S11: ...".

## The answer first, a quick way before the twelve boxes (usability review 2026-11-26, p5-side-income-open-12)
- **The answer first.** Once a side income has at least `MIN_MONTHS` months typed, the page's first line is the month to
  plan with in plain words, "Count on $600 a month." (the sum of the answered side incomes' `countOn`, " from your side
  income" or their names when there are several), then one sentence of why: "Pay that jumps around is safer to plan at a
  low month. At least that came in during 12 of the 12 months typed." When more than 1 month in 4 brought nothing it says
  "Do not count on it every month." With one side income its card no longer repeats the "Count on" tile (the hero says it);
  the Average tile, the bars, the "Count on $X a month" button and the buffer sentence stay.
- **Nothing typed.** The hero says what to do first in one sentence ("Say below how your side income comes in, and this
  page works out how much a month your plan can safely count on."), never zeros. The card asks "How does it come in?" with
  two chips, "About the same each month" (chosen to start) and "Up and down", and one box, "A usual month", with its Save
  "Use it for each month" (the one filled button; a second side income's is outlined).
- **What that Save writes:** the usual month in each of the last twelve months, `sameEachMonth(months, amount)` through
  `saveMonths`, exactly what "Save the months" writes when all twelve boxes are typed alike. No new field in the plan.
  Twelve equal months give count on = average = lowest = highest = that amount and a buffer of 0, worked by the same
  `compute()`. The green line, in the card: "Weekend photography: $600 put in each of the last 12 months. Change any month
  under "The last 12 months"." with Undo (`ui.undoable`: one change, taken back exactly; then "...: back as it was, no
  month typed.").
- **"Up and down"** asks for the months themselves, since only they show how low a month gets: "Pay that jumps around is
  safer to plan at a low month, and only the months show how low: type what came in each month you know, at least 3." with
  an outlined "Type each month" that opens the twelve boxes and puts the cursor in the first. It replaced the filled
  "Type the last 12 months". A chip changes nothing in the plan (`shapes`, for the visit only).
- **The twelve boxes** stay one part, "The last 12 months", whose status now says "none typed" or "N months typed" (was
  "N typed"). Its title stays the pinned one (qa/first-view-lib.mjs PINNED_TITLES, outside this folder).
- Tests: `tests/uh-h4-side-income.test.mjs` (the digests of `compute()` over every invented household as it is, with
  uneven months and with the quick way's months, written from commit 94c4294; `sameEachMonth`; the first view; the quick
  way's Save, line and Undo; chips and the part write nothing), and `module.test.mjs` S11.

## The tax first, and what each page's figure counts (usability review 2026-11-26, p5-side-income-first-view, p5-side-vs-business; uw-w4)
- With one side income, no month typed and no answer yet, the hero is the tax this page already works out (`d.setAside`,
  on the Income page's amount; never `onAverage`): "Set aside about {yearly / 12} a month for tax from your {monthly}",
  then "That is about {rate} of each payment, {yearly} a year. Say below how it comes in to see what to count on each
  month." The invented family reads "Set aside about $185 a month for tax from your $600"; the freelancer (round 8)
  "Set aside about $1,591 a month for tax from your $6,500" ($1,611 before the state part was worked on the profit less
  half the self-employment tax, 2026-12-07). The tax card's year sentence moved up there (said once);
  the card keeps its title, its tile, the quarterly sentence and the two links. No new sum in that change (batch uy later moved the state part to Small business's base: see stateBase above).
  Several side incomes, an average from typed months or no tax keep the old hero; an answer keeps "Count on $X a month."
- Not ready: "This page works out what your plan can count on each month, and the tax to set aside." and "First add it on
  Income as "Self-employment / business", with a rough monthly amount." (31 words, S19).
- "More on this" is `links()` of core/ui/more.js: "How big a cushion do I need?" (Emergency fund) and "What does the
  business keep after tax?" (Small business).
- Side income and Small business do not always say the same tax. For the family's $600 a month this page says $2,225 a
  year and Small business $2,255: the self-employment tax (1,017.33) and the 20% business deduction (1,338.27) agree;
  the $30 is all in the income-tax part (Small business 1,237.68, this page through taxes/self-employment 1,207.68). For
  the round 8 freelancer it was $19,330.44 here against $19,087.98 there ($242), all in the state part: this page took
  the state's rate on the whole profit, Small business on the profit less half the self-employment tax. Since
  2026-12-07 this page does the same and both say $19,087.98 (tests/uy-y4-side-state.test.mjs). The
  highFreelancer, landlordBusiness and stockAndBusiness households agree to the cent. The family's $30 comes from the
  Self-employment page (it lowers income by the 20% business deduction before the child care credit's rate is read), so
  this page does not copy Small business's figure; neither page quotes the other's figure;
  "Forms and records" says in one sentence that the Small business page works the same tax in more detail with what is
  typed there, so its figure can differ a little. One shared figure is later.
- Tests: tests/uw-w4-side-business.test.mjs (every ARCHETYPES base plan, the qa/fixtures plans and round 8, on
  2026-11-26 and 2026-12-07).
