# Track b3: Your plan tells the truth -- design

Worktree: $SP/uxb/ub/b3/wt (base 43cb4f0).
Households: qa fixtures via the kit (blank, family, sam, jordan, patLee, ruth, *MidSetup, freelancer, retiredCouple, demo,
renterDebt) plus scripts/hh.mjs: Ana + Bo, $80,000 + $55,000, one child born 2019, Texas, as partners and as spouses.

## Item 1 -- j2-F35: unmarried partners taxed as one single person

What is computed today (43cb4f0, taxes/federal taxInputs + core/math/tax.js federalTax):
- Married couple (filingStatus married_joint): ONE joint return. Both pays added, $32,200 standard deduction (2026), joint
  brackets, child credit on it. Ana + Bo as spouses: $9,840 federal tax, left over $5,319 a month, "Owe about $2,320 in April".
- One adult (single): one Single return, $16,100 standard deduction, single brackets. Unchanged by this item.
- Married filing separately: two returns (inputs.separate, separateTax), each married_separate. Unchanged.
- Unmarried partners (Q1 "Me and my partner": second adult relation "partner", filingStatus stays "single"): ONE single
  return with BOTH pays ($135,000) and ONE $16,100 deduction: $18,934 of tax, "Owe about $5,744 in April", left over
  $4,562 (about $750 a month too low). The note "Two adults but the filing status is Single. Married couples usually file
  together." shows to people who said they are not married.

The law (IRS Pub. 501: unmarried people file their own return; each claims their own standard deduction; a qualifying
child is claimed on one return). Figures used, 2026 (irs.gov newsroom "IRS releases tax inflation adjustments for tax year
2026", checked 2026-11-27): single standard deduction $16,100; single brackets 10% to $12,400, 12% to $50,400, 22% to
$105,700, 24% to $201,775. Child tax credit up to $2,200 per qualifying child, phase-out from $200,000 single
(irs.gov/credits-deductions/individuals/child-tax-credit, checked 2026-11-27). The tables in taxes/federal/data already hold
these; no table changes.

Fix (smallest honest):
- taxInputs: a household with filingStatus "single", two or more adults and one adult with relation "partner" is
  `partners`. When every pay and business line names one of the two partners (the plan knows whose pay is whose), it is
  worked as two Single returns through the existing separate-returns builder: each partner's own pay, 401(k), IRA, HSA;
  income in neither name split in half; the children on the higher earner's return (as a Single return, not head of
  household: we do not assume who qualifies; said in the README as not counted). inputs.partners = true, filingStatus stays
  "single". The Married note is replaced by "Each of you files your own return as a single person: yours and Bo's, each with
  their own pay ...".
- core/math/tax.js: federalTax routes `filingStatus single + partners + separate` to separateTax; separateTax keeps each part
  Single and skips the married-only rules (63(c)(6)(A) forced itemizing). Married filing separately: byte-for-byte the same
  path. minimum-tax.js step uses the same test (isSeparateReturns).
- Where a pay line names no one: tax stays one return (no better figure), and no April verdict anywhere I hold.
- April: the April balance needs each return's withholding (withholding byReturn, not my file). So for partners:
  federal page head "Each of you files your own tax return", lede "About $A of federal tax for 2026 for you and about $B for
  Bo. We cannot work out April for the two of you together yet." (or, pay not split: "We cannot work out April for the two
  of you together yet: some pay on the Income page names neither of you."), no "Fix it in your paychecks" button. Your plan
  row: same sentence, no value, calm, and no tax clause in "In short".
- setup/compute "Not counted yet" row "Federal tax as two returns ... reads a little low" goes when the two returns are
  worked; it stays (re-worded) when they are not.
Files: core/math/tax.js, modules/taxes/federal/{compute.js,minimum-tax.js,view.js,README.md},
modules/overview/plan/compute.js, modules/overview/setup/compute.js.
Tests that pin today: federal module.test "Two adults but the filing status is Single" (grep), setup "couple" later row.
Proof: tests/ub-b3-plan.test.mjs: hand-worked Ana + Bo (no 401(k) guesses: plain W-2 pay); invariance: for every invented
household that is not partners, taxInputs inputs, federalTax totalTax and standing().spare are equal to 43cb4f0's.

## Item 2 -- j1-plan-next-already-done
Now: "What to do next" lists "Make a plan to pay off what you owe" after the debt plan is saved (and any guide after it is
finished). Will: setup standing() leaves a focus guide out when plan.guide.journeys[id].finishedAt is set, or (debt) a debt
plan is saved, or (home) a home what-if is saved. In place of the debt guide with a saved plan: "Pay $X a month on <names>:
debt-free by <Month YYYY>" (required payments of those debts plus the extra; opens Pay off debts). Files: setup/compute.js.

## Item 3 -- p1-01 "Nothing urgent" over three "Not worked out yet"
Will: when any row is open and there are no moves: "3 answers above are waiting for what you spend." + outlined link
"Add what you spend ›" to the first gap's page. compute head.waiting = { n, what, href }. Files: plan/compute.js, view.js.

## Item 4 -- j1-goals-on-track
goalsWords: a goal with no date and no monthly amount is "not started: no monthly amount yet"; one goal is named with its
figures ("Emergency fund: $2,400 of $12,600"); the saved debt plan is a row ("Paying off debt: done by August 2028").
Status never green for a not-started goal. Files: plan/words.js, plan/compute.js.

## Item 5 -- j1-plan-dots
A row partly on our guesses keeps its colour (the same status the Dashboard reads) and carries a small "(our guess)" tag; a
row mostly on our guesses stays calm (grey) unless item 8 proves the answer holds. Files: plan/view.js.

## Item 6 -- j1-plan-layout, p1-30, p1-03
Order: head with In short, What to do next (three rows), then the answers. "See our 1 guess ›" / "See all 9 of our guesses ›".
A heading follows its rows ("This year's tax" alone, "Retirement" without a family row). Below 520 px: title and figure on
the first line, the sentence full width beneath (scoped CSS). The "What we're counting on" fold uses core/ui/more.js.

## Item 7 -- p1-06
Your plan's month row says "About $3,884 is left each month after tax, bills and saving." (no year sum that does not add
up). The page it opens is not in my files: the sum goes in build.md "not done".

## Item 8 -- j1-verdict-gate
Where the spending is mostly our guess and the left-over is positive at both ends of its range (NBA ranges), the row shows
"About $450 a month" with "(our guess)" and keeps green; otherwise as today with "Type N more of your costs ..." if known.

## Item 9 -- j1-leftover-figures
One rounding on Your plan: whole dollars as the Dashboard shows them ("about $345"), and when a saved debt extra is in the
figure, the sentence names it once: "after tax, bills, saving and the $100 a month extra on Credit cards".

## Item 10 -- j2-F38, j3-01
Goals behind and left-over covers the need: "Put $1,050 of the $1,245 you have left toward it and you reach $60,000 by
November 2031." (calm, not amber); "behind" only when it cannot. Retirement row: "The money lasts if you stop at 65" with
"(our guess)" while no age was typed.

## Item 11 -- j1-words (my files only)
(1) setup/compute "Check if Riley's job matches retirement saving" -> "Ask if your employer adds money when you save for
retirement". (2) "The move below comes first" (setup/compute reveal words) -> "Your month works. Next: <move>, then a bigger
emergency fund.". (5) "Family and retirement" for one adult -> "Retirement" (item 6). (9) federal "standard is better" ->
"the standard one is best for you". The rest live in setup/view.js, start/view.js, dashboard: not done (other tracks).

## How nothing else moves
Items 2-11 change words and order only: tests/ub-b3-plan.test.mjs compares, for every invented household, the figures of
standing() (spare, runway, netWorth) and plan compute's row figures against the base copy at
$SP/uxb/ua/base when it exists
(skipped otherwise), and pins the new sentences.

## Fix round (2026-11-29): item 1 on every page, and what is computed now
- Married couple (married_joint): unchanged. One joint return, one April answer (Kim and Dee as spouses: $8,840 of tax,
  "Owe about $4,180 in April" with paychecks estimated from pay).
- One adult: unchanged.
- Married filing separately: unchanged (byReturn, "filing separately" words).
- Unmarried partners, every pay named: two Single returns (as before this round) AND each return's own April:
  withholding/compute.js `splitStatus(fed)` = "single" lets byReturn, separateBusiness and the safe amount run on the
  partners' two returns (Single lines: 110% from $150,000 last-year AGI, Pub. 505 2026; 0.9% Medicare from $200,000, IRS
  Topic 560). Kim $62,000 / Dee $48,000, stubs $302 / $38 biweekly: Kim $5,260 tax, $7,852 withheld, $2,592 back; Dee
  $3,580 tax, $988 withheld, $2,592 to pay (safe amount $3,222). Every page that says April (Federal estimate, Withholding
  check, Quick answers, Estimated payments, Needs attention, Tax report, Your plan) gives each one's own answer and the words
  "You each file your own return"; no page leads with the two returns' tax added up.
- Unmarried partners, a pay names neither: one Single return for both (reads high), and no April figure on any page ("We can't
  yet say what each of you owes or gets back in April"), one filled "Say whose pay is whose" button to Income.
- Needs attention no longer says "Two adults but the filing status is Single" when an adult's relation is "partner".
- Not changed (other builder's folder): taxes/filing-status still offers "Married filing jointly" to unmarried partners.
