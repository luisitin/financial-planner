# Financial statements  (`reports/statements`)

**Status:** usable (phase 9)
**Purpose:** Bundles your balance sheet, income statement and cash-flow statement into one printable pack.

## Inputs
`accounts`, `household` (owners), and through other computes: Net worth, Income, Expenses, Debts, Next best action (the year's money), Income statement (the bank files). Writes nothing.

## Outputs
`{ ready, missing, today, balance, income, actual, cashflow }`.

## The statements
- **Balance sheet** (today): assets in `ASSET_GROUPS` order, most liquid first (cash; investments; retirement accounts; health and education accounts; home, property and vehicles; other), each account with its owner; liabilities split into owed within a year (`SHORT_TERM_DEBT`: cards) and over years (loans); totals and net worth; a by-owner table (an account with no owner is "Joint").
- **Income statement** (a year, from the plan): income by type (Income page), federal income tax (Federal estimate) and payroll tax (Next best action's `FICA`), spending by category (Expenses page), saving for retirement (own contributions) and goals, what is left. When there are transactions, the last twelve complete months from the bank files beside it (Income statement page; transfers left out).
- **Cash-flow statement** (a year): cash from living (income less taxes and spending, loan payments counted as typed on the Expenses page), money put to work (retirement accounts, goals), left in cash; a memo splitting the Debts page's loan and card payments into interest and principal; and how much net worth grows a year from saving and paying down debt, before investment returns.
Money owed and money going out are plain amounts under a label that says so ("Owed within a year (cards)", "Taxes", "Spending"), taken off the total above them; the foot says it once. Prints through `../report-kit.js`.

## Tests
`module.test.mjs`: the balance sheet adds up (groups, short and long debt, owners); the income and cash-flow statements close; the bank files use complete months only.

## The statements add up (round 4, 2026-11-02)
The income statement and cash-flow statement show every line Next best action takes off the month: state income tax, business costs, the saved debt extra and uneven pay not counted on (after its tax). Before, their "Left over" and "Left in cash" (Next best action's month) did not follow from the lines printed above them, and the note said state tax was left out.

## A tax filed on Expenses that the tax lines hold (gy1 fix F1, 2026-11-16)
Total spending is Next best action's `spare.spending`, which leaves out the part of a line filed under "Taxes not withheld"
that the month's tax already holds (`spare.taxesListed`, `cashflow/forecast` `monthsTaxOf`). The Spending lines come from
Expenses' categories, so the "Taxes not withheld" line is less that amount: it goes when nothing is left of it, and is
called "Taxes not withheld, beyond the tax above" when something is (a property tax filed there, or the part of an
estimated tax above the month's tax). Before, Nadia's (invented, 11-self-employed) lines came to $83,200 against a Total
spending of $66,400; now both are $69,547 (her $16,800 a year of estimated tax, less the $13,653 the tax lines hold,
leaves $3,147). Test: `module.test.mjs` "gy1 fix F1" (the lines add up for every one of the 14 households).

## The answer first (usability review 2026-11-26, p12-04, p12-08, p12-17)
The page opens with a card before the sheet (`section.card.accent.hero.fs-answer`, never printed: the kit's print rules hide
everything outside `.rp-sheet`): a headline, "The short version" (one to four lines under 20 words), then the one filled
"Print or save as PDF" (`printSheet`; the kit's own print row is removed on this page, as on the Retirement report). The words
come from `statementsAnswer(d, { money })` in `view.js`, from the compute's own figures, nothing summed in the view:
- headline: `balance.netWorth` ("Your net worth is $287,100"; below zero "You owe $10,800 more than you own"); with no
  accounts, `income.net` ("A year from the plan leaves $X over" or "comes up $X short");
- lines: `balance.assets` and `balance.liabilities`; `income.total`, `cashflow.taxes` and `income.expensesTotal`;
  `cashflow.saving` and `income.net`; the bank files' `actual.months`, `actual.in`, `actual.out`; with no year of money, a line
  and an outlined "Add what comes in ›".
- "(partly our guesses)" ends the headline and the own-and-owe line when `balance.ours` is set, the year's lines when `income.ours` is.
The sheet opens with the same words in an `rp-lead` paragraph for paper, hidden on screen.
Plain words on the sheet: "What you own and owe (the balance sheet), <date>", "A year of money in and out, from the plan (the
income statement)", "Where a year's money goes (the cash-flow statement)"; the owners' table reads "Whose / Owns / Owes / Net
worth"; no amount in brackets; a total below zero says so in words with the amount positive ("Short $480", "Taken from cash
$480"); a net worth below zero keeps its minus sign in the table. With nothing to put on the sheet (no accounts and no income)
the page says what it is and has one filled "Add what you own ›" (Net worth) and an outlined "Add what comes in ›" (Income).
Tests: `module.test.mjs` "the answer", `tests/up-p1-reports-statements-review.test.mjs`.

## Ideas / not yet
- Last year's balance sheet beside this year's (from the net-worth history); the statements over the bank files' categories (operating, investing, financing) once transfers to investment accounts are tagged.

## Review 2026-11-06
- **Every report finishes (fix round 6).** The page draws its compute's answer through `settleReport` (report-kit): a
  compute that failed (the shell's `{ error }`), a drawing that throws or a remote call that rejects shows "The financial statements
  could not be put together from this plan: something in it stopped the figures being worked out. Check the birth dates
  and the ages on the People page, then reload the page." in place of the loading line. A scan of all 1,406 qa households
  and the fixtures found no other report that hung. For the four "older than 120" households (born 1900) this page's
  compute does not fail and the page reads a full report; the retirement report, the plan summary and the annual review
  fail inside the retirement projection and now show the notice. Test: reports/tax "every report finishes
  when its figures cannot be worked out (settleReport)".

## Net worth grows or shrinks (2026-11-07)
`netWorthGrowth` is the month as it reads (left-over after goals, below zero too) plus retirement and goal saving, x 12, plus the debt principal paid; it is no longer clamped at zero, so a household that spends more than it takes in is told net worth shrinks (one answer with Next best action `spare.year`). The saved debt plan's extra (Pay off debts) pays debt down too and is counted, so the figure is `spare.year.total` plus the principal of the Debts page's payments, exactly (verify 2026-11-07; before, the two renter fixtures with a saved plan were $600 a year short).

## Rentals and the child care account on the statements (left2 fix round 3, 2026-11-12)
Since the left2 lane, Next best action's month (the statements' "Left over" and "Left in cash") also takes off a rental's
empty months and running costs (`spare.rentCosts`, Rental analysis), a rental loan typed only on Rental analysis (`spare.rentLoan`:
no Debts row holds it, so it is not in Spending), and brings in the rent of a rental no Income line holds (`spare.rentOwn`, in
`spare.gross`). The statements now print each of them, with Next best action's labels, so the lines add up again:
- Income statement: "Rent (Rental analysis)" among the income lines when `rentOwn` is above zero (the income lines sum to Total income);
  "Child care account money it would lose", "Rental running costs (Rental analysis)" and "Rental loan payment (Rental analysis)"
  after Total income, beside Business costs (not under the Taxes heading: they are not taxes), each only when above $0.50 a year.
- Cash-flow statement: the same three lines under "Everyday money"; `fromLiving` = income - taxes - spending - business costs -
  uneven pay held - care account money lost - rental running costs - rental loan, and `fromLiving - retirement - goals - debt extra = net`.
The child care account's lost money (Form 2441 line 14, `careLost`) was already in Next best action's month and missing here.
Before (final check round 2, on qa/fixtures/round8-rental.mjs, today 2026-11-06): the lines gave $58,505 (condo on Net worth) and
$68,717 (condo only on Rental analysis) against a Left in cash of $44,545; with no Income rent line the income lines summed to
$167,000 against a Total income of $192,200. Now every line adds up on the four condo plans and a care-account plan (test
tests/left2-fix1.test.mjs "NEW-1").
Decision: `netWorthGrowth` stays `spare.year.total` plus the Debts page's principal. A rental loan typed only on Rental analysis is
not a Debts row and not on the balance sheet, so the part of its payment that pays the loan down is not counted as net worth
growth here (the balance sheet does not hold that loan either).

## Our guesses, marked (smart guesses C8, 2026-11-14; tests `tests/guess-reports.test.mjs`)
A figure this report prints that rests on our guesses is marked "(our guess)", "(partly our guesses)" or "(our estimate)"
(`../guess-marks.js`, report-kit `marked`; the rules and words are in reports/plan-summary/README.md, "Our guesses, marked").
The compute's `ours` key (the export's "Our guesses" file) is there only while one is, so a plan with no guess is unchanged.
