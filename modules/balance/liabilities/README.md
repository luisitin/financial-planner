# Debts  (`balance/liabilities`)

**Status:** usable (phase 2)
**Purpose:** Lists every debt you owe with its interest rate, term, minimum payment and whether anything secures it, plus payoff dates and the debt-to-income ratio.

## Inputs
Plan sections read (`needs`): `accounts` (liability types from `balance/net-worth`), `debts` (detail per account: `{ id, accountId, rate, minPayment, extra, termMonths?, startDate?, securedBy? }`), `income` (for the debt-to-income ratio, through `cashflow/income`).
`compute(plan, { today })`: `today` for payoff dates.

## Outputs
`rows[]` (account fields plus `icon`, `typeLabel`, `owed`, `detail`, `rate`, `minPayment`, `extra`, `payment`, `interestMonthly`, `months`, `payoffDate`, `totalInterest`, `expensive`, `neverPaysOff`, `byGuesses?`, `guessed?`), `count`, `withDetail`, `owed`, `minimums`, `payments`, `interestMonthly`, `avgRate`, `income`, `dti`, `highest`, `warnings[]`.

## Formulas
- Interest per month = balance x rate / 12.
- Months to payoff at the current payment (required + extra): `nper(rate / 12, payment, balance)` (`core/math/finance.js`), rounded up. Infinity when the payment does not cover the interest.
- Payoff date = today + months (`core/math/dates.js` `addMonths`).
- Interest still to come: `amortization({ principal, annualRate, payment })` total interest.
- Average rate: weighted by balance over debts that have a rate.
- Debt-to-income = monthly debt payments / monthly gross income (from the Income page). 36% and 43% are the usual lender thresholds shown on screen.
- "Expensive" = rate at or above `HIGH_RATE` (15%) with a balance, unless the debt rests on our guesses alone:
  `byGuesses` (present only when true) = both what is owed (`accounts[<id>].balance`) and the rate
  (`debts[<id>].rate`) are our guesses (core/estimate `isGuess`; a plan with no `guesses` is never looked at). Such a
  debt gets no "expensive" flag, warning or Needs attention alert: a guess never turns a figure amber by itself
  (smart-guesses spec P7; C2 review, 2026-11-06). A typed balance or rate keeps the flag as before.
- Sort: highest rate first (the avalanche order), then largest balance.

Paid off (round 4, 2026-11-02): a debt with its details and nothing owed (`paidOff`) has payment and minPayment 0, so
"Paying each month", debt-to-income, What lenders see and Expenses' check drop it; the row says "paid off" with no
payment. `typedPayment` keeps the payment typed, so Expenses can still find the expense that was its payment.

## Edge cases
No liability accounts: empty state pointing to Net worth. Debt without detail: listed with "needs details", excluded from average rate and payoff. Payment below interest: warning. Balance 0: paid off. Detail whose account was deleted: ignored.

## Tests
`module.test.mjs`: no debts, missing detail, nper agreement and payoff date, expensive flag, weighted rate, DTI, never-pays-off and zero balance; a card whose balance and rate are both our guesses is not flagged (no warning, no alert) while a typed balance or rate still is.

## Both payoff dates (round 4, 2026-11-02)
A debt the payoff plan finishes sooner (debt/payoff `twoDates`) reads "paid off by January 2046 on its own payment, March 2039 on your payoff plan", and a line under the list says why (each debt's payment moves onto the next once it is paid off), with a link to Pay off debts.

## A date holds only at the same payment (round 8, 2026-11-06)
"Paid off by June 2031 on its own payment" read, for a card, as "paying the minimum", but a bank's minimum shrinks with the
balance and takes far longer (Credit cards). Every dated debt now says the payment the date rests on, once: "29.0% · paid
off by June 2031 if you keep paying $150 a month, August 2029 on your payoff plan" (the separate "$150 a month" is dropped
when a date says it). Test: `module.test.mjs` ("round 8"), the page's words on `qa/fixtures/renter-debt-plan.mjs`.

## Debt payments against income: the line for renters (round 8, 2026-11-06)
`DTI_LINES`, `LENDER_DTI`, `rentsHome(plan, rows)` and `lenderWithHousing(share, rent, currency)` live here, so Debts, What
lenders see, How am I doing and the Plan health score grade a renter alike. A renter (no mortgage owed, no Real estate
account) is graded on 20% (rent not counted); the tile reads "over the 20% guideline for renters (rent not counted)" where it
said "under 36%: comfortable" for 21%. Homeowners: as before. Sources: CFPB, Your Money, Your Goals, "Debt-to-income calculator tool" (2018-11,
https://files.consumerfinance.gov/f/documents/cfpb_your-money-your-goals_debt_income_calc_tool_2018-11_ADA.pdf, read
2026-11-06): homeowners "36 percent or less ... Some lenders will go up to 43 percent or higher. Your home mortgage is
included in this ratio"; renters "15-20 percent or less. Your rent is not included in this ratio." Fannie Mae Selling Guide B3-6-02 "Debt-to-Income Ratios" (updated 2025-04-02,
https://selling-guide.fanniemae.com/sel/b3-6-02/debt-income-ratios, read 2026-11-06): "maximum total DTI ratio is 36%" for
loans checked by hand, up to 45% with the credit score and reserves its matrix asks for; through DU "the maximum allowable DTI
ratio is 50%". Test: `module.test.mjs` ("round 8").

## When each debt ends (F-024, 2026-11-26, claude-b) -- `core/ui/spark.js`
One quiet row under the debts, "When each debt ends", shut; its status says the last month ("all by Jul 2030"), or
"1 never ends" / "1 only on your plan" (a debt whose own payment never ends it: the last month holds only on the payoff
plan, a1-P3) / "3 of 4 have a date". Drawn when there are two or more debts with an end to compare and the row holds
more than the list says (`endsOf`: two debts the payoff plan does not shorten are not worth a tap).
Inside: one record per debt still owed, soonest first: name, the month it ends, a bar, and "N years M months from now".
- The bar's length is the debt's months (compute's `rows[].months`, at the payment kept up) on one scale (`endsOf().scale`):
  the longest = the full width, no track; when some bar has a red end, the longest plus a seventh of it (the red end's
  room), so every blue length is still its months (a1-P4). Where the payoff plan (debt/payoff `twoDates`) ends a debt
  sooner, the bar has a faded end: the time the plan saves, and the record shows the plan's month. The key under the bars
  names only what is drawn: "The faded end ..." when a bar has one, "A red end ..." when one is red (a1-P5).
- A payment that does not cover the interest: if the payoff plan still ends that debt (`compute(...).chosen.debts`), the
  bar ends in red ("never at this payment alone"); otherwise a full red bar, "never". A debt with no rate or payment yet:
  no bar, "not known yet", "Add its rate and payment above."
- The sentence "On your payoff plan, each debt's payment moves onto the next one ..." moves inside this row, under the
  bars, word for word (it stays under the list when the row is not drawn). First view: about 20 words fewer.
- Every bar says in words what it shows (`endsBarWords`). No compute output changes.

## Add a debt here: one short form (d2 item 1, 2026-11-29, claude-b) -- `add-debt.js`
A first card used to take three pages (Debts, then Net worth's 19-kind form with no rate or payment, then back here for a
second form). Now this page holds the one form: the kind as chips (Credit card / Car loan / Mortgage / Student loan / Other),
then "What you owe", "Paid a month", "Interest rate a year"; "More details (optional)" holds the name (left empty it is the
kind's: "Credit card", then "Credit card 2"), the lender, whose it is (two grown-ups or more) and a card's credit limit. It is
open on an empty page and folded behind "+ Add another debt" once there is a debt. `?add=<type>` opens it set to that kind and
`?back=<group/id>` puts "Back to <page> ›" on the green line (Credit cards' "Add your first card" uses both).
`addDebt(draft, input, today)` writes, in one update, exactly what the two forms wrote: the account as Net worth saved it
(`{ id, name, type, institution, balance, asOf: today, ownerId, history: [] }`, the balance our guess marked when it was left on
our gray figure, `unmarkOnAdd` for a kind kept as one figure) and the `debts` row as this page's form saved it (`{ id, accountId,
rate, minPayment, extra: 0, termMonths: null, startDate: "", securedBy: "", creditLimit }`, rate and payment through `saveField`,
then `escrowKept`). Proved in the browser against the app at c4e226f for four cases (typed card on an empty plan, a typed
student loan, a mortgage with rate and payment left to our guesses, a student loan with every box left to our guesses): the
saved plans are identical but for the save times. The green line says it back with an Undo: "Visa card added: $2,400 owed, $75
a month at 22.9%." Rates are said as typed ("3.75%", not "3.8%"). Tests: tests/ud-d2-debts.test.mjs.

## Ideas / not yet
- Snowball vs avalanche schedules with a fixed extra budget (phase 4 `debt/payoff`).
- Amortisation tables and refinance comparison (phase 4 `debt/mortgage`, `debt/refinance`).

## Round 8 review fixes (2026-11-06)
- **A renter's share is of the required payments.** `dtiRequired` = minimums / gross monthly income (additive; `dti` = all
  payments, with any extra chosen on the Debts page, stays for the homeowners' line, which has always used it). A renter paying
  $400 a month extra on a card read 22%, "over the guideline", and lost score points for paying debt down faster; a lender
  counts the required $320: 9.8%. Source: Fannie Mae Selling Guide B3-6-05, "Monthly Debt Obligations" (dated 2026-08-05,
https://selling-guide.fanniemae.com/sel/b3-6-05/monthly-debt-obligations, read 2026-11-06): revolving accounts are counted at
the payment the credit report shows, with "5% of the outstanding balance" only when it shows no required minimum; nothing in
it counts a payment the borrower chooses on top.
- **Graded at the percent shown.** `shownShare(x)` = round(x x 100) / 100; `renterLevel(share)` -> "fine" (15% or less),
  "within" (to 20%), "over" (to 36%), "stretched", on it. 20.3% read "20%" and "over the 20% guideline"; it is now within, as
  it reads. The tile grades a homeowner's share on it too (36.0% to 36.49% now reads "under 36%: comfortable", as it shows).
  Verify (2026-11-06): x x 100 is first taken to 12 significant digits, as core/format.js `pct` prints a percent: 0.285 is
  stored as 0.28499999999999998, so round(x x 100) gave 28 while the page printed "29%" (housing of exactly 28.5% read "29%
  comfortable" on What lenders see). Only exact half percents stored just under the half move (in a sweep of whole-dollar
  payments on incomes of $500 to $30,000: 14.5%, 28.5%, 56.5% and 57.5%).
- **The tile** for a renter: the required share, "within the 20% guideline for renters", with "required payments: " in front
  when an extra is paid on top (so it is not read against the "Paying each month" tile beside it).
- **The home lender's sentence has a verdict** (`lenderWithHousing`, at the percent shown): "Add a home payment like your $950
  rent and a lender would see 50% of your income going to debts: more than most lenders accept (36%, or up to 45 to 50% only
  with a strong credit score and savings)." 36% or less: "within the 36% most lenders want"; to 45%: "more than the 36% most
  lenders like; some go to 45% with a strong credit score and savings" (Fannie Mae B3-6-02, above).
  Verify (2026-11-06): `lenderWithHousing(..., { guessed })`: when some of the rent is still our guess (a housing bill whose
  amount is in the guesses ledger, core/estimate `isGuess`; Get started's spending guesses fill the rent in), it is not "your
  rent": "Add a home payment like the $1,200 rent we guessed for you (type yours on Expenses) and a lender would see 58% ...".
- Tests: `module.test.mjs` ("review D3", "review UX"), failing before the fix.
- **One "first".** The expensive-debt notices (rows highest rate first) say "Paying it down first saves the most" only for the
  first; each later one "Pay it down once the Visa card is paid off" (the one before it). Three amber notices each said
  "first". Test: "only one expensive debt is 'first'", failing before the fix.

- **Notices follow the saved payoff order (2026-11-07).** With a saved smallest-balance-first or own order (`debtPlan.order`,
  `customOrder`) the expensive-debt notices are ranked as Pay off debts pays them: each says "Pay it down once the X is paid off"
  for the expensive debt before it in that order, and the first says "Your payoff plan pays it down first of these." (not
  "saves the most", which is only true highest-rate-first). Highest rate first, or nothing saved: as before. Test "F2".

## Notices follow a saved order (review D3, 2026-11-07)
With a saved smallest-first or own order, "Pay it down once the X is paid off" names the debt Pay off debts pays just before it, counting every
debt it pays (a cheaper car loan or medical bill between two cards included). The note under the list says which order the plan uses.
- Verify (2026-11-07): "Paying the highest interest rate first would save more in interest" under the list is said only when Pay off
  debts (`debt/payoff` compute, `plans[order].totalInterest - plans.avalanche.totalInterest` of $0.50 or more) finds it does; an own
  order that is already highest rate first costs the same and no longer reads that. Test "verify: the order note".

## Touch and input stress test (2026-11-11, claude-g)
- **One costly notice** (D7): two or more expensive debts are one amber notice with what they cost together and the order the
  payoff plan pays them ("3 debts cost about $220 a month in interest. Pay them down in this order: Visa card first (29%), then
  Store card, then Mastercard.") and the filled "See my payoff plan". `compute` returns `costly: { count, interestMonthly,
  order }` and `stuck` (the "never pays off" lines, still one each). One costly debt keeps its own sentence.
- **A form for the kind** (D3): a card's form has rate, required payment, extra and credit limit; a loan's has no credit limit.
  Boxes not shown keep what is on file. The form's heading takes the focus (without scrolling), so a screen reader lands on it.
- **A way to add** (D1): "+ Add a loan or card" under the list opens Net worth's add form for a loan or card; after the save the
  green line's button opens the new debt's rate and payment here. "Open my payoff plan" is a 44 px button (B8, FF8).
- **Opened at one debt** (`#/balance/liabilities/<id>`): that form opens once, in view; the redraw after its save closes it.
- **`?back=<group/id>`** (2026-11-11): opened from Mortgage, Refinance, Credit cards or Pay off debts to give a debt its rate, the
  green line after the save carries "Back to <that page> ›" and stays. Under an own order that pays a cheaper debt first, the
  costly notice names it ("the Car loan first, then Mastercard, ..."; `costly.before`). "Secured by" reads "What it is borrowed
  against".
- One costly debt also gets the filled "See my payoff plan" in its notice (Needs attention opens this page; MR-7's other half).

## Tax and insurance in a mortgage payment, asked once (2026-11-07, loans lane 1; tests `tests/loans-escrow.test.mjs`)
- `loanMonths(plan, account, debt, today)` -> `{ months, toLoan, escrow }`: the one payoff every page uses (Debts, Will the money
  last?, Get started's retirement figure, a rental's lines): `months = ceil(nper(rate/12, payment + extra - escrow, owed))`,
  `escrow = loanEscrow(...)`. Source: amortization arithmetic.
- The mortgage's details ask "Does this payment include property tax and home insurance?": "Yes, the lender pays them from it
  (the usual)" / "No, I pay them myself" / "Not sure", with "Of that, tax and insurance a month (if you know it)". Yes and a
  figure writes `debts[].escrowMonthly` = that figure; No writes 0; Yes with no figure, or Not sure, writes the usual figure for
  the home (overview/guesses `debt.mortgage.escrow`), marked as our guess. SCF 2025 (X810; recomputed 2026-11-11 as 55.8%, see overview/guesses' README "Fix round 1"): 56.0% of mortgage payers' payment
  includes both, so "Not sure" means included. Not asked for a rental's loan. A plan that typed both figures and never answers
  does not move (a typed payment with no answer is the loan's alone, as before).
- Saving a guessed payment unchanged (or "Keep" on Our guesses) keeps the tax and insurance it held (`escrowKept`): before, the
  couple aged 25's payoff moved from June 2054 to June 2043 when their guessed payment was kept.

## Fix round 1 on the loans lane (2026-11-11, claude-c; tests `tests/loans-escrow.test.mjs`)
- A row says the split where the payoff is printed: "$380 of the payment is property tax and home insurance; the other $1,070
  pays the loan" ("(our guess)" when the figure is ours: `escrowOurs`). The whole payment used to stand beside a payoff worked from
  the rest of it.
- The question's first answer is "Yes" (the long label was cut off at 390 px). The amount box shows only under Yes. The notice
  after a save says what was written: a figure above the payment cut to the payment, our guess of the usual amount, or that none
  could be worked out and the figure should be typed.
- A typed tax and insurance is used as typed, up to the payment (it was cut to half). When what is left does not cover the
  interest, the warning names that figure: "after the $1,000 of property tax and home insurance in the payment, what is left does
  not cover the interest".
- The answer on one mortgage no longer changes another (`debts[].escrowSaid`; the plan-wide tap is Get started's own mortgage's).

## Fix round 2 on the loans lane (2026-11-11, claude-c; tests in `tests/loans-escrow.test.mjs` named "fix2 ...")
- **A typed tax and insurance that leaves barely more than the interest** now gets a warning: "<name>: after the $X of property tax
  and home insurance in the payment, what is left only just covers the interest, so the loan would take about N years to pay
  off. Check that figure on this page, or raise the payment." It is shown for a mortgage whose figure the person gave and whose
  months left are over 480 (`LONGEST_LOAN`: 40 years, the longest term lenders write and the longest an FHA loan modification can
  stretch to, 24 CFR part 203 as amended at 88 FR 14252, March 8, 2023, "Increased Forty-Year Term for Loan Modifications", https://www.federalregister.gov/documents/2023/03/08/2023-04284/increased-forty-year-term-for-loan-modifications, read
  2026-11-11). Examples: $230,000 at 6.7%, $1,700, "Yes, $400": 792 months (66 years); $200,000 at 5%, $1,200, "Yes, $337": 811
  months. A figure of ours never needs it (it is held to 30 years, `escrowCap`). The months are not changed: the figure is the
  person's.

## Plain words (plain-words pass C10, 2026-11-13; SPEC 13.1)
- The form: "Interest rate a year" (was "per year"), "Payment a month" (was "Required payment each month"; its help still says it
  is the minimum the lender asks for), "Extra you pay a month" ("on top of that minimum"). Kept: "Loan length in months" (the spec
  asked "Months left to pay", but the box is the loan's whole term counted from "Started": overview/guesses reads the months left
  as the term less the months since the start, so another meaning would change a saved figure; it is already not shown for a
  card) and "What it is borrowed against" (the spec's "Secured by" was already reworded). The list's "secured by ..." bit reads
  "borrowed against ..." (it reads `securedBy` off the account, where it is never saved, so it has not shown; left so, nothing new
  on the list).
- `debtWords(name)` -> `{ many, own, name, Name, it, they, is, costs, pays }`: a name that is a plural (ends in cards, loans,
  debts or bills: Get started's "Credit cards" and "Student loans", "Store cards", "Medical bills") takes the plural words, and a
  name that is only a kind of debt is said as yours. The warnings read "Your credit cards cost about $57 a month in interest at
  22.9%. Paying them down first saves the most." (was "Credit cards costs ... Paying it down"), "Pay them down once your credit
  cards are paid off.", "Your payoff plan pays them down first.", and "Credit cards: the payment does not even cover the
  interest, so they never pay off." (`stuck` has the same line). A singular name reads exactly as before. Needs attention's "...
  is expensive debt" is overview/alerts' own sentence: it can use `debtWords` from here.
- Tests: "C10: a debt named as a plural ..." (the figures beside the words) and "C10: the form asks in plain words ...".


## A blank rate or payment is our guess (smart guesses C6, 2026-11-14)
The form asks for the rate and the payment with our guess grey in each empty box (the form kit's `guess`,
docs/CONVENTIONS.md "Guesses"). Left blank, the box saves our guess, counted on every page that reads Debts and marked in
the ledger (`saveField` with `guessed: true`); a figure typed is the person's, even when it equals ours, and any guess on it
ends. Neither box is `required` while it shows a guess, so a debt is never refused for a figure the person does not know and
never saved at a silent 0; with no guess (a plan outside the U.S., `applies`) the two stay required as before.

| box | estimator (modules/overview/guesses, README "Loans and cards") | what it is |
|---|---|---|
| Interest rate a year | `debt.<kind>.rate` | a published average: card plans that charge interest (Federal Reserve G.19), a two-year personal loan (G.19), the federal undergraduate student loan rate, a mortgage people already have (FHFA, by state) |
| Payment a month | `debt.<kind>.payment` | a card: the month's interest plus 1% of what is owed, $40 at least (CFPB's most common minimum); a student loan: `pmt(rate / 12, 120, owed)`; a personal or car loan: `pmt(rate / 12, 36, owed)`; a mortgage: principal and interest over the months left, plus the usual tax and insurance unless the person said they pay them apart |

The kind is Get started's own (`setup-owe-<kind>`) or the account's type (`debtKind`: credit, mortgage, student_loan ->
student, anything else -> loan). The payment's grey figure follows what the screen holds (`args`: the rate typed above it,
the tax-and-insurance answer: No is `escrow: 0`, Yes with an amount is that amount), so the grey figure is what saving the
blank box writes and the refresh after the save leaves it there. A paid-off debt (nothing owed) gets no new payment of ours,
and neither does a payment that rounds to $0 (a $1 loan, a $250 mortgage or student loan): the box is asked instead, so a
"typical minimum" of $0 is never counted, marked and left with no payoff date (review round 2, F2).

- A figure still ours reopens grey (the page passes `null`), never as typed text (spec P2). Its grey figure is the one the
  plan counts now, read from the ledger entry or an older plan's `rateGuessed` / `paymentGuessed`, not today's table read
  again: saved untouched, it is not written at all, so nothing moves (review fix F1/P2, 2026-11-14: an older plan's 7.17%
  car-loan rate showed 11.2 grey and a Save with nothing typed wrote 11.2%; a card's 22.36% became 22.4%). Its why is
  today's when today's table gives the same figure, else "what we filled in for now". The older figures move only through
  "Better guesses" on Our guesses, as before.
- A payment still ours stays the one on file while what it was worked out from is as on file (the rate box left as it was,
  the tax-and-insurance answer unchanged); a rate typed works it out again, with that rate (blank: the rate the plan counts).
- A paid-off debt whose payment is ours opens with that figure grey, not an empty required box (review fix F4: Save did
  nothing until a payment was typed for a $0 card), and its row names neither its rate nor its payment as a guess (they
  count for nothing while nothing is owed: no interest, no payment).
- "Extra you pay a month" opens empty when there is none (review fix P4: it showed a typed $0 under "leave blank for none");
  empty saves 0, as before.
- The green line: "Saved Mastercard. Rate and payment are our guesses for now: type the real ones when you have them." (one:
  "The payment is our guess for now: type the real one when you have it."); a typed figure cleared back to ours: "Saved
  Mastercard. Cleared: we'll use our guess, about 21.8%, until you type yours."
- One muted line over the form while a box shows a guess: "Not sure? Leave a box empty and we'll use the gray figure."
  (review round 2, P6: shorter; the line under each box says what the figure is).
- `rows[].guessed` (only when one is): `["owed", "rate", "payment"]`, the row's figures that are our guesses (the ledger, or
  an older plan's `rateGuessed` / `paymentGuessed`); the row's muted line reads it in spec 9.4's words, "The rate and the
  payment are our guesses for now." (review fix P5: the ": tap to type the real ones" went, the row's own "Edit ›" says
  it). A paid-off row names neither rate nor payment. A plan with no guesses gets no such key, so its output is the same as
  before (test).
- No grey example in a box: "What it is borrowed against" says "for example, the house or the car" in its help line.

Tests (`module.test.mjs`, "C6 ..."): saved blank, both are guesses and counted; typed equal to ours is typed; a guess reopens
grey and saves unchanged; typed over, the payment's guess follows the typed rate; cleared back to ours; outside the U.S.
the boxes are required and nothing is marked; `guessed` and the invariance; no grey example in a box. Review fixes ("C6 fix
..."): an older plan's rate and a frozen ledger guess show and keep the figure counted; a paid-off debt; the extra box and the
row's line. Round 2: a payment of ours that rounds to $0 is no guess.

The page's one muted note (the shell's, `restsOn: ["debts"]`) names a debt's guesses together in plain words, "Some of this
uses our guesses: your credit card's balance, rate and payment." (`ui.guessNoteNames`), and a debt's guessed balance counts
for "debts" though it is kept on its account (`guessesTouching`; review round 2, P4). A 401(k) of ours is still not named here.

### After the critics (d2 fix, 2026-11-29)
- "What you owe" is asked, never our guess: an untouched form adds nothing (it added a made-up $3,100 card). The empty page has a
  quiet "I owe nothing" (nothing is written; Get started's "I don't owe anything" reads the same) and "+ Add a debt" after it.
- A kind tapped after typing changes the form in place: the same boxes for every kind (the credit limit hidden for a loan), the
  typing kept, and the gray rate and payment worked out again from what is typed ($9,000 at 11.9% gives $300, the figure saved).
  The gray "Our guess" line shows only while its box is empty; "Car loan" says its rate guess is the two-year loan average.
- "Add another debt" open, and its kind, are kept in this tab for an hour (sessionStorage, a per-tab convenience): a reload
  brings the form back as it was, with place.js's typing in it.
- The payoff plan's second date ("..., October 2038 on your payoff plan", "all by Oct 2038") only once a plan is saved on Pay
  off debts; "Open my payoff plan" shares one row with "+ Add another debt". One debt's tile says its rate as typed ("1 debt at 3.75%").

## One answer, one sentence (batch va, track a2, 2026-12-07; p3-liabilities-stats)
- The first card: the "You owe" tile, then one sentence from compute's own figures (`paySentence(d, money)`, exported; no
  sum in the view): interest at most the payments "You pay $2,790 a month, $1,577 of it interest."; interest above the
  payments "You pay $50 a month; the interest alone is $90."; no interest "You pay $300 a month.".
- "Paying each month", "Interest each month" and the share of income when it is within its line (a homeowner at or under
  36%, a renter within the 20% guideline) are one tap away under "N more numbers" (`part` id `numbers`, kind `more`, inside the
  card's `.folds`). A share above its line ("above 43%: ...", "above 36%: ...", "over the 20% guideline ...") stays in the
  first card, never folded (docs/OPTIONAL.md R9).
- The share's tile is named "Income going to debts" (was "Debt payments vs income"); the lines under it are unchanged.
  qa/households/run.mjs still reads the old name (left for the lead).
- Not done: shorter debt rows (the owner chose their wording, 2026-09-15 round 14).
- Tests: `tests/va-a2-own-pages.test.mjs`; module.test.mjs pins the new tile name and the page's two parts.
