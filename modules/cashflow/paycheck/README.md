# Paycheck  (`cashflow/paycheck`)

**Status:** usable, phase 4 (built by claude-b from codex's idle lane)
**Purpose:** Follows your paycheck from pay to take-home: what comes out before tax, the taxes withheld, Social Security
and Medicare, and what your employer adds.

## Inputs
- Every adult with a salary on the Income page (`income[]`, `type: "salary"`, not one-off, linked to the person): the
  pay of all their salaries together, the paychecks a year from the largest one's period (weekly 52, every two weeks 26,
  twice a month 24, monthly 12; a yearly or quarterly figure assumes 26, said so).
- `retirement.contributions[]` of the person: to a `401k` account = the 401(k) before tax; to an `hsa` account = the HSA;
  `employerMatch` (a year) = what the employer adds.
- `taxes.hsa` (taxes/hsa-fsa, "HSA and FSA"): `contribution`, `fsa` and `employer`, counted for the first adult (the adult marked "Me"); `fsaPartner`, the other adult's own health FSA, for that adult.
- The Benefits elections page (`career/benefits` `compute`, run for each person): its HSA, health FSA, child care FSA,
  transit and parking and stock-purchase-plan figures, already capped by its limits, only when its plan year is the
  paycheck's year (from October it plans next year's, and a note says they are left out).
- `taxes.withholding[self|partner].perPaycheck` (taxes/withholding, "Withholding check") when its period has the same
  number of paychecks; the household's filing status (`taxes/federal` `taxInputs`, whose year picks the tables); the
  State page (`taxes/state`: `tax`, `agi`, `method`).
- `whatIfs.paycheck[personId] = { paychecks, federal, w4Status, step2, credits, otherIncome, deductions, extra, health,
  hsa, fsa, dcfsa, commuter, roth, afterTax, state }`: amounts a paycheck except the W-4's Step 3 and 4(a)/(b) (a year).
- Writes `whatIfs.paycheck`; "Use $X on the Withholding page" writes `taxes.withholding[self|partner] = { perPaycheck, period }`.

## Outputs
`compute(plan, { today })` -> `{ ready, why, year, people: [{ id, name, key, jobName, period, paychecks, paychecksFrom,
gross, pretax, pretaxTotal, wages: { federal, fica, state }, federal: { amount, from, w4, estimate, tableYear, rate }, ss,
medicare, state: { amount, from, rate }, aftertax, aftertaxTotal, taxesTotal, net, monthly, yearly, ssStopsAfter,
extraMedicareFrom, employer: { match, hsa, payroll }, shares, jobs }], notes, stateMethod }`.

`takeHome(plan, { today })` -> `{ ready, monthly, grossMonthly, salaryGrossMonthly, salaryNetMonthly, ratio: { [incomeId]: share }, people: [{ id, name, ratio }] }`
(2026-11-01): what the Income page's money is once it reaches the bank. Each salary of an earner here is scaled by that
earner's `yearly.net / yearly.gross` (clamped to 0..1), including one that starts later; a salary tied to nobody by `household`,
all earners' take-home over their pay; a bonus by 1 - `SUPPLEMENTAL` (22%, IRS Publication 15 (2026) section 7) - 6.2% - 1.45% -
the earner's state share; other income stays as typed. `monthly` counts what is active today. The Forecast, the Income statement
and the Income page's tile read it, so take-home pay is worked out in one place. A salary of an adult who has no pay today (a first or new job that starts later) takes that adult's own share as this page works it out on the day the pay starts, not the household's (2026-11-01).

`takeHomeOf(plan, { today, fallback, types })` -> `(personId) => monthly` (whole-app sweep x3, 2026-11-16): one person's take-home a
month from their pay lines of `types` (salary, bonus, business) active today, a salary or bonus at `takeHome().ratio`, any other
line, and every line when this page cannot work its share out or no `today` is given, at `fallback` (the callers pass 75%, the
stress tests' `TAKE_HOME`). Disability and the Stress tests' job loss ask it, so their take-home is this page's.

`bankOf(plan, { today })` -> `{ ready, paychecks, bank, other, onIncome }` (usability batch uw, track w5, 2026-12-07;
p2-take-home-four-numbers): the two take-home figures side by side. `paychecks` = Σ over `compute().people` of
`Math.round(monthly)` (the headline: job pay only, each earner's month rounded as their line says it, then added; e2-G4);
`bank` = `takeHome().monthly` (Income's "reaches your bank": each salary after its paycheck, every other line as typed,
business income before its own tax); `other` = `bank` − Σ unrounded `monthly` (what is not job pay: Bo's $600 of photography
for the invented family, child support, a pension beside pay); `onIncome` = `ready` and `bank` < Income's `monthly` − 0.5
(exactly when the Income page draws its bank line). Family 2026-11-13: 10,799 / 11,398.31 / 600.00. `compute()` and
`takeHome()` are unchanged (three invariance digests read them whole), so this is a new export.

## Formulas
- **Pay a paycheck** = the person's salaries a year ÷ paychecks.
- **Before tax**: the 401(k) (the plan's contributions ÷ paychecks); health, dental and vision insurance (typed); the HSA
  (typed, else the HSA and FSA page's, else the plan's HSA saving, else Benefits elections), the health FSA (typed, else
  the HSA and FSA page's, else Benefits elections), the child care FSA (typed, else the Federal estimate's one rule for the
  account, `taxInputs` `care.account`: what is chosen on Benefits elections for this year, at most a plan's 7,500; a note
  when part of it would be lost for want of care on Expenses, or taxed when you file) and transit/parking (typed, else
  Benefits elections), each a year ÷ paychecks. Benefits elections is run with `{ paycheck: false }` (it runs this page
  for its own "taken from each paycheck", review of 2026-11-02).
- **Taxable pay**: for income tax = pay − everything before tax; for Social Security and Medicare = pay − everything
  except the 401(k) (a 401(k) deferral is still wages for them, IRC 3121(v)(1)(A); cafeteria-plan items, IRC 125 and
  3121(a)(5)(G), and commuting, IRC 132(f) and 3121(a)(20), are not); for the state = income-tax pay, + the 401(k) in Pennsylvania, + the
  HSA in California and New Jersey (`career/benefits` `K401_TAXED_STATES`, `HSA_TAXED_STATES`).
- **Federal income tax**: the pay stub's figure typed here; else, when no W-4 choice is typed here, the Withholding
  check page's figure if it is for the same number of paychecks; else the IRS
  percentage method for automated payroll, W-4 from 2020 or later (Publication 15-T (2026), Worksheet 1A, dated Dec 3,
  2025, checked 2026-10-30): annual = taxable pay × paychecks + Step 4(a); less Step 4(b) and, without the Step 2 box,
  $12,900 married filing jointly / $8,600 otherwise (line 1g), the result (line 1i) to the cent (Pub 15-T p.9 allows
  rounding; it stops a sum such as 415.03 × 260 + 1,030.20 landing a floating-point hair below a row's start); the
  annual table's base + its rate × the amount over the
  row's start (the Step 2 checkbox tables when ticked; `data/withholding.js`, the published bases kept as printed); ÷
  paychecks; less Step 3 ÷ paychecks (not below 0); + Step 4(c). The W-4 status defaults to the household's: married
  filing jointly (and a qualifying surviving spouse) → married filing jointly, head of household → head of household,
  else single.
- **Social Security** = 6.2% of its taxable pay; each employer stops at the wage base ($184,500 in 2026) of its own
  pay (IRC 3121(a)(1)): with one job, after paycheck ⌈base ÷ pay⌉, the paycheck in which the year's pay reaches the base
  (a year landing exactly on it at its last paycheck gives that paycheck; the page mentions it only when it comes before
  the last); with several, each job's share of the pay counted
  separately (the excess over one base comes back on the tax return). **Medicare** = 1.45%, + 0.9% on pay over
  $200,000 from one employer in the year, whatever the filing status (IRC 3101, 3102(f); IRS Publication 15 (2026);
  IRS Topic no. 751, https://www.irs.gov/taxtopics/tc751, reviewed 24 Sep 2026, checked 2026-10-31): from paycheck
  ⌊200,000 ÷ pay⌋ + 1, per job (exactly $200,000 is not above it).
- **State**: typed, else the State page's tax ÷ its income (the household's average after its allowances and
  deductions, not the top rate) × the state's taxable pay; "none in your state" for a state without income tax. Local income taxes are not counted (a note in states
  that have them).
- **After tax**: a Roth 401(k) and other deductions typed here; the stock purchase plan from the Benefits page (its
  percentage of pay).
- **Take-home** = pay − before tax − the taxes − after tax. A month = (take-home × paychecks + the Social Security not
  taken after the wage base − the 0.9% above $200,000) ÷ 12. Of each $100: taxes, saved (401(k), HSA, Roth 401(k), the
  stock purchase plan), benefits (the rest taken out), take-home, in whole dollars that add up to 100 (`hundred`: each
  part's floor, the largest remainders take what is left).
- **The employer** adds the match (the plan's `employerMatch` ÷ paychecks) and its HSA money, and pays its own 6.2% and
  1.45% on the same pay.

## Edge cases
- No salary: an empty state pointing to Income; a salary linked to no one: says to set Whose there.
- Two earners both "married filing jointly" on the W-4 without Step 2: a note that this usually withholds too little
  (worded as an assumption until the W-4s are typed). A yearly or quarterly salary: 26 paychecks assumed, in a note and
  on the card. Pay linked to no adult (household pay, a removed person, a child): the empty state says to set Whose.
- Bonuses: a note (22% flat, 37% on the part above $1 million in a year; IRS Publication 15 (2026) §7, Supplemental
  Wages, checked 2026-10-31); they are not in the regular paycheck.
- Choices made: the tables are 2026's (the federal tax year's, falling back to the nearest); a W-4 from 2019 or earlier
  (allowances) is not modelled: type the pay stub's figure. Several salaries for one person are taken as one paycheck.

## Tests
`module.test.mjs` (19): the 2026 tables against their own arithmetic and the 2026 standard deductions; Worksheet 1A by
hand (single), the Step 2 box, Steps 3, 4(a), 4(b), 4(c), married filing jointly, head of household, under the first
row, a row's start reached exactly; the wage base reached at the last paycheck, $200,000 reached exactly; the W-4 status; the family's paychecks (the 401(k) before income tax only, the shares, the W-4 note assumed or
typed); `hundred`; cafeteria-plan items, Benefits elections capped and only for this year; the HSA and FSA page's
figures, an HSA as state pay in California; two jobs; the Withholding check page's figure only for the same paychecks
and without a typed W-4; the state's share of income (Colorado), typed state figures; the pay stub's figure and
Pennsylvania's 401(k); the employer's part; paychecks from the period, typed or assumed, a Roth 401(k); not ready,
pay linked to a child; each adult's health FSA; `takeHome` (each earner's share, the household's share, a bonus at the
supplemental rate, no earner) and a later first job at its earner's own share.

## Answer key
`tests/golden-paycheck.test.mjs` checks `withholdFederal` against 3,000 rows of Publication 15-T (2026) Worksheet 1A
(every table row's start, a cent below and above, for each status and both Step 2 choices; 1 to 260 paychecks) and
`compute`'s Social Security, Medicare, the paycheck the wage base is reached and the first with the 0.9% against 1,500
one-job years, all worked independently from Publications 15-T and 15 (`tools/golden_paycheck`,
`tests/golden/paycheck/RULES.md`) and recomputed to the cent by a separate audit. It found the floating-point edge at a
row's start and the year landing exactly on the wage base, both fixed above. The printed single, Step 2 checkbox table
is not continuous (the IRS rounded two row starts and one base: −$0.12 at 108,938, +$0.18 at 328,350); the page and
the key both follow the printed table, as payroll software does.

## Ideas / not yet
- A W-4 from 2019 or earlier (allowances, $4,300 each in 2026), supplemental pay, local taxes, the year-to-date view
  from a real pay stub, the state's own withholding tables.

## Review 2026-11-06
- The child care account's note says both things when both are true: the money it would lose and the part of what it
  pays back that is taxed as pay (the `else` dropped the second). With another adult's account the care on Expenses is
  shared by what each puts in, so the note says the whole and this account's share: the family with 7,500 each and 11,000 of
  care: "Ana's child care account takes 7,500 out of pay this year. The 11,000 of care on Expenses is shared with Bo's
  account by what each puts in, so Ana's pays back 5,500 and about 2,000 would be lost. Of the 5,500 it pays back, 1,750 is
  more than can stay out of income, so it is taxed when you file" (it said "only 5,500 of care is on Expenses"). One
  account keeps its words. Test: "the child care account's note says the part taxed as pay too".

Review 2026-11-06 (round 7): "Your paycheck", the fold "Your W-4 and deductions" (`w4Title`, also quoted by the notes), "set how often you are paid", "Your child care account takes ...", "shared with your account ..., so yours pays back" say you/your for the unnamed first adult ("Me") and "your spouse" for the unnamed partner; typed names read as before ("Jo: W-4 and deductions"; core/words.js). Test: "Review 2026-11-06 (round 7): the notes and the W-4 fold say you/your ...".

## Which return it reads (round 8, batch 1 follow-up)

**(b) Not a statement about the household's return.** The federal line is what an employer holds back from one paycheck from the W-4 and the IRS withholding tables (Publication 15-T), or what is typed; it uses the return only for the year, the filing status and the child care account, none of which `known()` changes. It is left on `taxInputs()` on purpose.

## Touch and input stress test (2026-11-11, claude-g)
- Once a paycheck's federal tax is sent to the Withholding check page, the same place says "Sent to the Withholding check page:
  $243.91 a paycheck." with "See if your paychecks cover the year's tax"; the sentence above says it matches the IRS method instead
  of "Set the W-4 below to use that instead" (CF-6).
- Saving "W-4 and deductions" says the new take-home in the green line: "Ana's paycheck saved: take-home is now $2,832 a paycheck
  (was $2,888)." (p-cashflow-a x-3; the shell repeats it at the bottom when the line is off screen).

## The Roth 401(k) line from the plan (2026-11-11, owner's request; spec D-C6, L6; test `tests/tax-split.test.mjs`)
"Roth 401(k), after tax" reads, when nothing is typed for it here, the person's Roth 401(k) rows on Retirement contributions a
paycheck (a Roth account whose name says 401(k), or whose row has a match: `limitKind`): their yearly amount ÷ paychecks,
`from: "plan"`. A figure typed here still wins. Rows into a Roth IRA are not taken from pay and are not read.

## The answer first (usability batch ue, track e2, 2026-11-26)
The page opens with what lands in the bank (`headWords`): one earner "About $1,567 lands in your account each payday.",
two or more "About $10,799 lands in your account each month." (each earner's month rounded to the dollar as their line says
it, then added: e2-G4; one word, "account", for both: e2-P11), and one line per earner (`earnerWords`): "Ana takes home
$2,888 every two weeks (pay $3,900), about $6,257 a month." When two earners are on joint W-4s with Step 2 empty, one amber
line under it: "Two jobs: your employers may take too little tax." with the notice's own outlined button "Check my tax"
(Withholding check; e2-P9: it was a 68 by 19 link). Each earner's card: Pay, Taken out (tax and, when there is any, savings and benefits), Take-home, in
whole dollars, and "Of every $100 ...". One tap away, as more.js parts: "The whole pay stub" (the table to the cent, the
year's notes, the method and the Withholding check button) and "Set my own numbers" (the W-4 and deductions form, which
stays open after its Save; e2-P14: it shows Paychecks a year and the federal and state tax on the stub, the boxes a person is
sent there for, and the W-4 steps and the deductions under the form's own quiet "More options: the W-4 and deductions",
which opens by itself when one of them holds something); "How this is worked out" holds the page's notes in full. The words
name that fold as it is called (`ownFold`, e2-P6): 'under "Set my own numbers"' (with two earners, 'under ... Ana's
paycheck'); compute's note quoting `w4Title` is said with the page's title in the view (compute is unchanged). "More on this" asks questions.
No figure changed (tests/ue-e2-invariance.test.mjs).

## One take-home, said the same way as Income (usability batch uw, track w5, 2026-12-07; tests `tests/uw-w5-take-home.test.mjs`)
- p2-take-home-four-numbers: the headline counts paychecks; Income's "reaches your bank" counts every income. With other income
  (`bankOf().other` >= 1) the page says so: two or more earners read "About $10,799 a month lands in your account from your
  paychecks." (`bankWords`; `headWords` keeps its meaning and is used otherwise), the per-earner lines stay (log 2026-11-26),
  and under them one line (`otherWords`): "With business income before tax, $11,398 a month reaches your bank, as on Income."
  ("With other income, ..." when none of it is business income; ", as on Income" only when Income draws that line). No amount
  for the other income itself: $10,799 + $600 would read $1 off Income's $11,398. The line is two words shorter than the
  brief's ("before its tax, about"): the page's word budget is 160 and it is at 160 for the family.
- One filled button in every state: with paychecks "Check the tax from my pay ›" (Withholding check), right under the amber
  "Two jobs: your employers may take too little tax." (which no longer has an outlined "Check my tax" of its own);
  "Will my paychecks cover my tax bill?" left "More on this" (never twice), whose rows now name their pages (Work benefits,
  Budget).
- No paycheck (p2-paycheck-self-employed-empty), from Income's active lines, one-time left out (`noPayCase`): business income
  only: "No paycheck: nobody takes tax out of self-employed pay." / "You pay that tax yourself, four times a year." /
  "See what to set aside ›" (Self-employment tax); income but no pay from a job (the retired couple): "No pay from a job in
  your plan, so there is no paycheck to show." / "What comes in, $6,000 a month before tax, is on Income." / "Open Income";
  nothing going today: "No pay from a job yet." / "What comes out of each paycheck (savings, benefits, taxes) and what is left
  for you." / the "Pay from a job" line / "Open Income". Pay tied to no adult keeps its words.
