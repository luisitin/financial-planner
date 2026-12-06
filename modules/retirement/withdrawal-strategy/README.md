# How much to take out  (`retirement/withdrawal-strategy`)

**Status:** usable (phase 5)
**Purpose:** Four ways of deciding what to withdraw each year, and two more named rules one tap away, compared on your numbers and through the worst stretch of history.

## Inputs
The projection inputs; `retirement.strategy` (one of the four, or "endowment" / "ninety-five") and `retirement.withdrawalRate`. Writes `retirement.strategy` ("Use this one").

## Outputs
`rows[]` per strategy: `name`, `how`, `from`, `expected` and `worst` (`firstYear`, `lowest`, `highest` real spending, `endReal`, `success`, `failAge`), `first` (the first retirement year: `year`, `rule`, `take`, `spend`, `health`, `other`, `tax`, `short`, `back`, `need`, `income`, `required`, `beforeTax`; said "This year: take about $X from savings; with your $G of income, that pays for ..."), `held` (`null`, `"below-spending"` or `"below-income"`), `under` (the first year below income) and `offer` ("Use this one" is shown); `worstStartYear`, `chosen`, `chosenHeld`. `firstYear(plan)` adds `requiredTax`, `other`, `short`. `guardOf`, `heldWays(inputs)`, `wayOptions(plan)` / `wayOptionsFor(inputs, chosen)` (the ways the Projection page's settings list).

## Formulas
The engine's four strategies (see the Projection README). `worstWindow`: every start year in the Damodaran data run with fixed-real spending; the one that fails earliest, else ends lowest. Sources: Bengen (1994) and the Trinity study for the 4% rule; Guyton and Klinger (2006) for guardrails; the Bogleheads VPW; the FI Calc guide's definitions (vendored).

## No Social Security in the plan (2026-11-01)
When an adult has no Social Security figure and has not said they get none (`overview/setup` `ssMissingFor`, the same check as the
Dashboard's "Retirement: Needs Social Security"), the page shows one row under its answer from `modules/retirement/ss-notice.js` (`ssLine`; until ul-l2 a card above
the title, `ssNotice`): "Sam's Social Security is not counted yet, so this page looks worse than it is." with a link "Add it ›" and
a quiet "Sam won't get it", which saves the setup's own `guide.setup.ss[personId] = "none"` so it is never asked again. Before, only a
grey sentence at the end of a paragraph said why the plan looked short.

## The answer first: how much to take out (round 4, 2026-11-02)
The hero answers "how much do we take out, and from where?" for the first year of retirement (this year, for a household already retired), from Will the money last?'s own engine with the chosen way of spending (`firstYear`, today's dollars):
- need = spending + one-time costs + the year's tax - guaranteed income (Social Security, pensions, other income), floor 0.
- from savings = everything the engine takes out that year, the required withdrawal included; extra = from savings - need.
- where from: cash first, then the plan's withdrawal order, each named by its accounts.
Three sentences: nothing needs to come out; or income covers the spending but the law still requires a withdrawal (how much, from which account, the tax on it, and where the rest can go, with a link to Required withdrawals); or take about $X, starting with these accounts, which with the guaranteed income pays for the spending and its tax. Then the most the plan can carry (Will the money last?'s `affordable`, to the $100), or where it runs out.
Before, the page showed four "first year" spending figures and no amount to take out. A range whose two ends are equal now reads "spending stays at $X".
Changed in Batch 5b (2026-11-06, the last section): the share-of-savings, years-left and guardrail rules used to set total spending from the savings alone, so for a household with large guaranteed income they could quote spending below it. The owner said yes to the engine change; they now spend guaranteed income on top of their own withdrawal.

## Tests
`tests/retirement-pages.test.mjs`: four rows, percent never fails, fixed-real first year equals the planned spending.

## Independent answer key and numeric sources

`tests/golden/retirement/withdrawal-strategy.csv` adds 800 invented rows across
the four spending rules, beginning-year payment timing, source-history window
selection, displayed summaries and missing-input defaults. The exact layouts,
quoted contracts, arithmetic and sources are in
`tests/golden/retirement/briefs/withdrawal-strategy.md`. Generate with
`python tools/golden_retirement/withdrawal_strategy.py`; replay with
`tests/golden-retirement.test.mjs`. Every tenth row has a second asserted derivation.

The independent history comes directly from
[Damodaran's NYU workbook](https://www.stern.nyu.edu/~adamodar/pc/datasets/histretSP.xls),
frozen in `tests/golden/retirement/sources/damodaran-1928-2025.csv` to six decimal
places. It uses the labeled stock/Treasury/bill columns and FRED CPI percentage
changes. No production return data or executable formulas are used to generate
the answer key. All household amounts and dates are invented worked examples.

The guardrail factors 1.2/0.8 and spending changes of 10% are the simplified
Projection README model. VPW is withdrawn at the start of the year, before
that year's return, so its payment is the annuity-due amount (ordinary PMT divided
by 1 + the real return): for $100,000 with one year left and a 3% real return it is
$100,000, not $103,000, and the money lasts exactly to the end instead of failing
in the last year (fixed 2026-10-30, F-030; the key's `vpw` rule follows the same timing). Sources: the model's Projection README, the
[FPA Bengen reprint](https://www.financialplanningassociation.org/sites/default/files/2021-04/MAR04%20Determining%20Withdrawal%20Rates%20Using%20Historical%20Data.pdf),
and [Bogleheads VPW](https://www.bogleheads.org/wiki/Variable_percentage_withdrawal).

## The most you can spend, carefully (round 5, 2026-11-02)
The answer's last line was "The most you could spend and still have the money last: $X", the average-market figure, which
lasts in about 4 of 10 markets. It now reads "You can spend about $7,800 a month ($93,600 a year) and the money lasts in
about 9 of 10 markets. If markets do as well as average, up to about $100,800 a year" (Monte Carlo's careful figure, filled
in once worked out; until then the average one, named as such).
Review fixes, 2026-11-02: the month is whole $100s rounded down (never more than the year); the sentence is drawn first with grey
bars where its figures go and filled after the first paint (`modules/retirement/careful.js`: on the PC, or here a slice at a
time), so nothing jumps or freezes; with a rule other than steady spending it says "the same every year"; when nothing lasts in
9 of 10 markets it keeps the average-market sentence. The figure is settled on the Chance page's 2,000 paths, the same as on
Will the money last?.

## Health insurance in the first-year answer (2026-11-02)
`firstYear` returns `health` (the projection's health insurance that year, today's dollars), and the answer says it with the spending: "That pays for the $84,000 you plan to spend, $4,800 of health insurance and about $9,000 of tax." `need` already had it (it is among the year's one-time costs, `eventOut`). `healthAdded` (the plan adds cover in some year) makes the two spending figures say "on top of health insurance".
Review fix 2026-11-02: with no tax that year the two take one "and" ("pays for the $78,000 you plan to spend and $4,051 of
health insurance"); it read "..., $4,051 of health insurance." with the "and" missing.

## Round 8 (2026-11-06): what each way takes and spends, and a guard on "Use this one" (widow-1)
(Superseded by Batch 5b, the last section: the engine changed, `"below-spending"` is gone, and the guard is only a safety net.)
A widow, 74, with $50,400 a year of pension and Social Security, $12,000 in checking and $410,000 in an IRA, spending $36,000. The
engine (`core/math/retirement.js`, frozen by `tests/golden/retirement/withdrawal-strategy.csv`) takes the share-of-savings figure,
4% x $422,000 = $16,880, as all of the year's spending and only then counts income against it; "Use this one" set it, and Will the
money last? read "you plan on $36,000" next to "Paid by income 299%" (50,400 / 16,880). Guardrails, starting at $36,000 against a
$422,000 pot (8.5%, over its 4.8% line), cut her spending to $20,986 while her income alone covers it. The engine is not changed
here (the key is frozen; the owner's question is below). What changed:
- Each way's first retirement year, in today's dollars, from its own run with the plan's expected returns (`first`):
  - same spending every year, guardrails (`rule: "spend"`): spend = the year's spending + health insurance; take = everything taken
    out of savings that year (a required withdrawal included: "the least the law allows; the rest goes back into savings").
  - share of what is left, years-left (`rule: "share"`), when held: the way's amount read as the withdrawal it is: take =
    max(the way's amount, the required withdrawal), spend = take + income, before tax. The widow: take $16,880 (4.0% of what you
    have saved), with $50,400 of income about $67,280 to spend, before tax. Offered, a share way reads like the spend ways.
- `held`: a way other than the same spending every year is not offered when its first-year spending is under the plan's
  spending figure (`"below-spending"`: percent $16,880 and years-left $24,391 against $36,000) or under that year's guaranteed
  income (`"below-income"`: guardrails, $36,000 against $50,400). The row says why in plain words; a held share way whose
  figures leave the income out does not draw its spending range (it would contradict the line above). When the plan already
  uses a held way, a notice at the top says so and "Same spending every year" offers the way back.
- On the 1,372 qa plans that can run, percent is held on 1,253 (1,246 below spending, 7 below income), years-left on 1,175
  and guardrails on 114 (2026-11-06): 4% of savings is under what most households spend. The engine change below would
  let most of them back.
- Owner's question (the key): read the rate as the withdrawal, not the spending: withdrawal = total x rate (percent), pmt(total)
  (years left), guardrails on withdrawal / total starting from max(0, planned spending + tax - income); spending = income +
  withdrawal - tax. It rewrites `tests/golden/retirement/withdrawal-strategy.csv` (`tools/golden_retirement/withdrawal_strategy.py`).

## Round 8 (2026-11-06): the tax on the required withdrawal (widow-2)
"The law still requires about $16,078 ...; after about $2,412 of tax on it" was the plan's quick flat 15%. `firstYear` now gives
`requiredTax`, what the withdrawal adds to that year's federal tax at the brackets, Social Security worksheet included
(`modules/retirement/rmd/compute.js` `addedTax`, the formula and its sources are in that README): $3,429 for the widow, since it
also makes $13,666 more of her Social Security taxable. The take-out sentence ("take about $X ... pays for ... and about $T of
tax") keeps the engine's own tax, so its sums still add up.

## Round 8 reviews (2026-11-06)
- **The guard looks at every year (review D2, UX 8).** It looked at the first retirement year only, so guardrails stayed offered
  where its own run later planned spending far below guaranteed income: Rae (qa/fixtures/retiree-cases.mjs `guardRetiree`: $45,000
  of income, $50,000 of spending, a $500,000 IRA, a real draw of about 1%) was cut from 2027, $43,689 against $44,563 of income and
  down to $25,468; a qa household to $859 a year under $56,208 of income; 119 qa plans in all. `guardOf`: a way other than the
  same spending every year is held when its first-year spending is under the plan's (`"below-spending"`), or when in any retired
  year of its expected run it plans on less than that year's guaranteed income (`"below-income"`, with `under` = that year, its
  spending and income). The row says it as the planner's limit: "Not offered yet: the planner works this way out as if your income
  were not there, so in 2027 it plans on $43,689 of spending, less than your $44,563 of income, and as low as $25,468. "Same spending
  every year" plans on what you really spend." Only the expected run decides (it is what "Use this one" plans on).
- **Each first line adds up (review D6, D7, UX 1).** The parts of the year, in today's dollars, from the way's own run: `spend` =
  the row's own spending (the figure beside "you spend" is never the spending plus health insurance), `health`, `other` (one-time
  costs), `tax`, `take` (all taken from savings), `short` (the engine's shortfall), `back` = take - need - tax, the part of a
  required withdrawal the engine puts back (core/math/retirement.js: `surplus = netOut - need - taxes`). Words: "take about $48,507
  from savings; with your $24,000 of income, that pays for the $60,000 you spend, $5,231 of health insurance and about $7,276 of tax"
  (48,507 + 24,000 = 60,000 + 5,231 + 7,276); a year savings run short: "savings have only about $7,286 left; with your $29,808 of
  income that covers about $37,094 of the $57,861 the year needs"; a required withdrawal beyond the need: "your $50,400 of income
  already pays for the $36,000 you spend, so the withdrawal, less its tax, goes back into savings" (no figure: the plan's tax is
  its flat 15%, the answer above prices it at the brackets). The answer at the top says the same short year the same way.
- **One kind of figure beside every way (UX 2).** Each way shows what it takes from savings in the first year ("$16,078 from
  savings", "$16,880 from savings"...), and the hero says so; the ways not offered fold under "Ways that don't fit your plan yet (3)".
- **A held way already chosen (UX 6).** The answer is worked on the plan's spending, the same every year, and the notice says
  "The answer below is for the $36,000 you spend"; the careful (9 in 10 markets) line waits for that choice.
- **The Projection page's list (UX 7).** "How much to take out each year" lists the ways this page offers plus the one in use
  (`wayOptionsFor`, three engine runs, about 1-16 ms on the round 8 plans), with "N ways are left out: on your plan they would plan
  on less than you spend or than your income (How much to take out says why)".
- Tests: `module.test.mjs` (fixtures `qa/fixtures/retiree-cases.mjs`; the qa check now covers every retired year of every
  offered way on twelve fixture files), each failing before its fix.

## Tests (round 8)
`module.test.mjs`: the widow's required tax (against core/math/tax.js by hand), each way's take and spend, held and offered,
the notice and the way back for a plan already on percent, and on every qa fixture: a way offered never plans on less than the
plan's spending or its first-year income (after "Use this one", "you plan on" and "Paid by income" agree). Fixture
`qa/fixtures/widow-plan.mjs`.

## Verify (2026-11-06): this year's pay
`firstYear`'s `requiredTax` (the hero's "after about $X of tax on it") is priced, for a first retirement year that is this year,
on top of the first adult's own pay drawn earlier this year (`rmd/compute.js` `payThisYear`; formula, hand figures and sources in
the Required withdrawals README), the same figure as that page's card. Test: `rmd/module.test.mjs` "verify: ...".

## Batch 5b (2026-11-06): guaranteed income first, the owner's answer, and a page a layman can use
The owner's answer to the batch 5 question (change the engine and regenerate the frozen answer key), word for word, 2026-11-06:
**"You can do as you please. Just make sure a layman can easily understand and use the page"**. So: yes to the engine change and
to regenerating `tests/golden/retirement/withdrawal-strategy.csv`, on the condition that the pages are easy for a layman.

**The rule (`core/math/retirement.js`, every retired year of a way other than the same spending every year).** In today's dollars
scaled by the year's price level; `total` is savings at the start of the year, `income` the year's guaranteed income (Social
Security, pensions, other income), `health` and `one-offs` the year's health insurance and one-time costs, `tax` the year's tax before
any Roth conversion (a conversion's own tax comes from savings on top and cuts nobody's spending):
- A share of what is left: withdrawal = max(0, total x rate). Years left: withdrawal = max(0, PMT_due(real return, years left,
  total)), the annuity-due payment (unchanged).
- Guardrails: a spending target G, the plan's spending in the first retired year. Each later year the withdrawal G needs is
  worked out (trial year at last year's G: max(0, G + health + one-offs + tax - income), gross of the tax on it); its rate =
  that withdrawal / total. Over 1.2 x the starting rate: G x 0.9 (capital preservation). Under 0.8 x and something is drawn:
  G = min(G x 1.1, the plan's spending grown with prices) (prosperity, never above the plan). Else, after a year whose real
  return was not negative: G x (1 + inflation). A year income pays for everything draws $0 and is never cut.
- Savings pay: max(withdrawal, G + health + one-offs + tax - income) for the year, plus the conversion tax. Spending =
  max(G, income + withdrawal - tax - health - one-offs). A required withdrawal above that still comes out; what is not spent
  goes back into savings (the taxable account), as before. The same spending every year is unchanged, bit for bit.
- Sources: Bengen (1994) and the Trinity study treat the rate as what leaves the portfolio, with Social Security and pensions
  on top; Guyton and Klinger (2006), "Decision Rules and Maximum Initial Withdrawal Rates", Journal of Financial Planning: the
  capital preservation and prosperity rules act on the current withdrawal rate against the initial one (simplified here);
  Bogleheads, "Variable percentage withdrawal": the VPW amount is the portfolio withdrawal, pensions and Social Security added.

**The widow (qa/fixtures/widow-plan.mjs), by hand.** $50,400 of pension and Social Security, $12,000 + $410,000 saved, $36,000
planned, flat 15% tax. A share of what is left: 4% x 422,000 = $16,880 taken (the law's $16,078.43 is inside it); before tax
$16,880 + $50,400 = $67,280; tax 15% x 16,078.43 = $2,411.76, so $64,868.24 to spend (was $16,880 of "spending", not offered).
Years left: $24,391.28 taken, $72,379.52 to spend. Guardrails: her income pays for the $36,000 and the tax, so nothing is drawn
for spending, nothing is cut, she spends $47,988.24 (50,400 - 2,411.76) and the whole $16,078.43 goes back into savings (was
cut to $20,986). The same spending every year: $36,000, unchanged. After "Use this one" on the share way, Will the money last?
reads "you plan on about $64,868 in 2026" and "Paid by income 78%" (50,400 / 64,868.24); it read $36,000 beside 299%.

**The guard stays, as a safety net.** `guardOf` holds a way only when, in some retired year of its expected run, spending +
health + tax is under that year's guaranteed income (`"below-income"`); `"below-spending"` is gone. On every qa fixture plan no
way is held and every way the engine runs is offered (test "5b: on every qa plan ..."). If one ever is, its row in "How this
is worked out" says why in one line and the Projection page's list leaves it out with the same reason.

**What else follows the rule.** Withdrawal order and Roth conversions compare their options on the same spending every year
(`strategy: "fixed-real"`): with a draw way the tax a choice saves would be spent, not kept, so "left at the end" would miss it.
Monte Carlo, History, Sequence risk, Financial independence, Scenarios, Reports and Timeline run the plan's own way through the
engine and so follow it.

**The page, for a layman.** The first screen answers in plain sentences with the real figures: "This year, take about $16,078
from Ruth's retirement account: the law requires it. Your $50,400 of Social Security and pension already pays for the $36,000
you spend." and the 9-in-10-markets line ("You could spend up to about $5,000 a month and the money lasts in about 9 of 10
markets", a grey bar until it is worked out). Then "Ways to decide how much to take": each way one record, its name, "about $X a
month" (its first year), one short line ("A set share of savings each year on top of your income, so it moves with markets. Can
fall to about $4,052 a month; lasts to 95.") and one outlined "Use this one". Method names, the 1.2 / 0.8 tests, the start rate,
each way's first year in full, the ranges, the worst stretch of history and the sources are under "How this is worked out", one
short line each. "Not offered:" walls are gone. Account names read as accounts ("Ruth's retirement account":
`careful.js` `accountName`).

**Tests** (each failed before its change; failing output kept with the batch): `tests/retirement-ways.test.mjs` (the engine: share
with a pension, with tax, years left, guardrails' start and its cut / raise-back sequence, a small draw that must not compound,
no income left unspent, a required withdrawal above the draw, health and one-offs, the same spending every year unchanged);
`module.test.mjs` "5b ..." (the widow's figures, the qa census, Rae, the safety net, each first year adding up for the three
laypeople, the first screens of the widow, the couple retiring at 62 and the early retiree, a short year, and the projection
agreeing after "Use this one"); `withdrawal-order` and `roth-conversions` "5b: ..." (their comparisons do not move with the way).
The answer key: `tools/golden_retirement/withdrawal_strategy.py` (rule above, plus a new `income-first` group of 100 rows) and
`projection.py` (the guardrails raise), regenerated; every moved row and why is listed with the batch.

## Batch 5b reviews (2026-11-06): what the money and layman reviews changed
Still under the owner's answer of 2026-11-06, word for word: "You can do as you please. Just make sure a layman can easily
understand and use the page".

**The rule, corrected (`core/math/retirement.js`).** The share and years-left ways:
- savings pay `share + max(0, tax + health - income)` + one-offs (+ a conversion's own tax);
- spending = `share + max(0, income - tax - health)`.
So guaranteed income pays the year's tax and health insurance first, and savings pay whatever of them it cannot, on top of the share.
In every year savings can pay, spending + health insurance + tax = income + everything taken out (review D1: with no income the
share was cut by its own tax and health insurance; 453 qa plans planned $0 to live on in their first retired year, where bc7f3ca
spent the share. With no income the figures now equal bc7f3ca to the cent: $1,000,000 pre-tax at 20%, 4%: $40,000 spent,
$50,000 taken, $10,000 tax). Guardrails unchanged by this.
Guardrails' target G (review D4): after a losing year G does not rise with prices but still falls with them
(`G x min(1, 1 + inflation)`), and G is never above the plan's spending at the year's prices (a 10% cut in a 1930s year when prices
fell by more than 10% left spending above the plan in today's dollars). The years-left payment (UX review 14) is priced at the
plan's expected real return of the retired mix, `(1 + stocks x s + bonds x (1 - s)) / (1 + inflation) - 1` with the expected
returns and inflation, even in a market sequence (Monte Carlo, History, the worst stretch here): the replayed year's own
return swung Kim's 1966 stretch between $0 and $100,142 a year. Source: Bogleheads, "Variable percentage withdrawal" (a set
return per allocation, not the year's market). The expected run is unchanged. The draw ways settle each year's tax to $0.000001
(the same spending every year keeps its own $0.0005, bit for bit): a gross-up is now routine and a looser stop compounded to
$0.014 over 28 years.

**Each way on its own run (review D2).** `inputsByWay(plan)` builds each way's inputs from the plan with that way saved: health
cover before 65 is priced on the plan's own income, which moves with the way (Pat and Jo's share way: $3,450 of health insurance
when priced on the saved way's income, $33,721 on its own, since its income falls under the line where the help stops). The
figure beside "Use this one", the worst stretch, the guard and the Projection page's list all use it; it equals Will the money
last? with that way saved (test "5b review D2").

**The page (UX review).**
- Each way's line names the bad stretch of history on the worse of the two runs (UX 1): "In a bad stretch like 1966 it runs out
  at 93", "In a bad stretch like 1973 it falls to about $1,339 a month", "Lasts to 95, even in a bad stretch like 1960".
- After "Use this one" the confirmation says what the plan now spends and how it moves (UX 5): "Your plan now spends what the
  years left can afford: about $6,032 a month this year (it was $3,000), rising and falling with markets. Savings are spent
  down to $0 by 2047 on purpose." A way that moves is answered as itself: "This way spends about $6,032 a month this year; in a
  bad stretch like 1960 it falls to about $4,048."
- "How much you could spend: four ways" (UX 6), with one line that answers "which one?" once the 9-in-10 figure is in, and an
  outlined "Plan on $4,600 a month" under the advice; it saves Retirement settings' spending figure
  (`projection/compute.js saveSpendingFigure`) and confirms "Your plan now spends $4,600 a month on top of health insurance (it was
  $5,000). It lasts in 9 of 10 markets." (checked on the phone: Will the money last? then reads 93%).
- The chance in the same words as Will the money last? and Required withdrawals (UX 7, `careful.js chanceWords`): "9 of 10
  markets" at 90% or more, "about half of markets" from 45% to under 60%, else "about N of 10 markets" rounded down (never 9
  under 90%), with the percent: "about half of markets (47%)".
- One name for guardrails everywhere: "Trim after bad years" (UX 8); the Projection list uses these four names.
- One tax figure each (UX 9): the hero gives what is left of the required withdrawal after its real tax ("About $12,650 of it is
  left after tax": 16,078 - 3,429); the fold names the plan's flat 15% as such beside the real $3,429.
- Small lines on the hero tint in the normal text colour (grey was 4.39:1, UX 17); no links inside sentences.
- No blank line under the 9-in-10 sentence (batch 5b, last pass): the line keeps its placeholder's height only when nothing
  follows it. Under the plan, the chance line and "Plan on ..." follow, and the held height had left 27 px of blank on the couple's
  and Kim's first screen (measured on the phone, `min-height` 68 px over two lines of words; now none).

## Batch 5b verify (2026-11-07)
Under the owner's answer of 2026-11-06 ("You can do as you please. Just make sure a layman can easily understand and use the page"):
- R1 (engine): guardrails' target is held after a losing year (`G x min(1, 1 + inflation)`) only while it needs a withdrawal
  (`max(0, G + health insurance + tax - income) > 0`); while income pays for all of it, G follows prices (`G x (1 + inflation)`, still
  never above the plan at the year's prices). Frozen with nothing drawn, the target sank below the plan unseen and, never drawn
  on, was never raised back: the widow through the 1960 window spent $32,946 in today's dollars on a $36,000 plan in 2047 with
  $470,928 of savings untouched ("Nothing is trimmed while income pays for everything" said otherwise); now $36,000. Test:
  `tests/retirement-ways.test.mjs` "verify R1" (a $60,000 pension with no raise for prices, three losing years at 10%
  inflation: 2028 spends $60,500 = $50,000 in today's dollars, was $60,000 = $49,587).
- R2 (page): when a required withdrawal is due in a year that takes more than it, the answer says the required part comes from the
  pre-tax account and where the rest comes from ("About $16,078 of it must come from Ruth's retirement account: the law requires
  it. The rest from Checking."). It said "Take it from Checking first, then Ruth's retirement account", which, read in that order,
  takes $12,000 from Checking and only $4,880 from the account, $11,198 short of the law (the engine takes the required amount
  first). With nothing else to take from: "The rest comes from there too." Test: "verify R2".
- `chanceWords(1)` is "every market tried (100%)", not "9 of 10 markets (100%)".

## Follow-up 2026-11-07: one plain way of saying the odds
The owner's standing words: "It should feel easy for a layman ... not ... concepts / words too hard to understand." Every page that says how often
the money lasts now uses `modules/retirement/odds.js` (`chanceWords`, re-exported by `careful.js`; `BAD_RUN` = "even in a bad run of years",
`BAD_RUN_NOTE` = "(only 1 in 10 is worse)"). A "pretend future" is one made-up run of good and bad years; the share of pretend futures in which the money lasts is the
chance. The words, after "the money lasts": 100% "in every pretend future we ran"; 90% or more "even in a bad run of years"; 45% to under 60% "about half
the time"; under 10% "in fewer than 1 of 10 pretend futures"; else "in about N of 10 pretend futures" (N rounded down, never 9 under 90%); with the number
"(93 of 100)" after "of 10 pretend futures", else "(93 of 100 pretend futures last)", where it helps. No page says "markets" for a try ("9 of 10 markets", "every market tried", "simulated markets",
"100 markets" are gone; "if markets do as well as average" stays: it means average returns, not a try). The amber pill "fewer than 9 in 10" is
"short in a bad run". Decision (no owner to ask), changed after the UX review of 2026-11-07 (it found "tries" unexplained where it first appears): "pretend futures", which explains itself, over "tries" or "runs".
- The old line above (`chanceWords(1)` is "every market tried (100%)") now reads "in every pretend future we ran"; "You could spend up to about $X a month and the money lasts even in a bad run of years (only 1 in 10 is worse)."; "Yours already lasts even in a bad run of years."

## Follow-up 2026-11-07 (batch 5b R3, decided here, no owner to ask): a trimmed guardrails target is raised back once income covers it
Decision: the prosperity rule (strictly below 0.8 times the rate: +10%, never above the plan's spending in today's dollars) also applies when the withdrawal the target
needs is $0 because Social Security or a pension pays for all of it. Before, it needed a withdrawal above $0, so a target trimmed while savings paid stayed down for good once
income covered it. Why this reading: the page promises "trimmed by a tenth after bad years and raised back after good ones", and the owner's rule ("make sure a layman can
easily understand and use the page") is not met by a way that never raises back. The cap at the plan keeps it from compounding past what the household said it spends.
- Pat and Jo (`bridgeCouple`, retiring at 62 on a $60,000 plan; health insurance before 65 pushes the withdrawal past 1.2 x the rate): trimmed 2029-2032 to $34,976, held at
  $43,539 while a withdrawal is still needed, then raised back from 2036 and at the full $60,000 from 2041. Before: $38,000 to $43,500 a year for 29 years under the plan
  and $1,273,219 left at the end; now 12 years under the plan and $577,371 left (the cost of spending the plan, told on the page by the end figure).
- Engine: `core/math/retirement.js` drops `trial > 0` from the raise. Oracles: `withdrawal_strategy.py` (both guardrails branches) and `lead_audit.py`; one key row moved
  (`withdrawal-strategy-income-first-063`, cents), explained in `tests/golden/retirement/QUALITY.md`. Test: `tests/retirement-ways.test.mjs` "5b R3".

Money review M1 (2026-11-07): the raise at a $0 draw waits until savings could pay what the raised target needs without a trim (the withdrawal it would need is $0, or at most
1.2 x the rate of savings); else the target follows prices. Without it a retiree with little or no savings was raised on money that was not there, came up short, was trimmed and
raised again: on 230 sampled qa plans (3,926 runs) 373 short years that start from empty savings on 18 plans, and runs that ran out up to 10 years sooner. With it: 0 such years,
Pat and Jo unchanged ($577,371, 12 years under the plan), key row `income-first-063` unchanged. The cost that remains, said plainly: raising back spends nearer the plan, so less
is left when pay stops; on 3 of 230 sampled plans that run out anyway, they run out 1 to 8 years sooner. Engine `core/math/retirement.js` (`raisedFits`); oracles
`withdrawal_strategy.py` (income-first) and `lead_audit.py`; test `tests/retirement-ways.test.mjs` "money review M1". The first screen also says "You plan $X a month." beside
the figure it could spend, so the plan's own "yours" line below is no surprise. "A bad stretch like the 1970s" (the decade, not 1973).

## Stress test 2026-11-11 (claude-e, retirement leftovers)
"Use this one" names the way back: the green line carries "Put it back: <the earlier way>" and stays until the next change, and it is scrolled into view when it would sit under the top bar (R4; the review found the line off screen).

## Loans in the spending figure (2026-11-11, loans lane fix round 1, money review D11)
The runs on this page spend a loan the figure holds only until its payoff, as Will the money last? does (they use the same
engine inputs). The one figure this page prints as "spending" is the figure itself, loans included; it is not lowered for the
years after a payoff. Left as it is: How much to take out compares runs, and each run has the payoff in it.

## Simple first (2026-11-13, opt C6)
"How this is worked out" (each way's rule, first year, ranges and source) is a part drawn by `core/ui/more.js` (`part`, kind
`how`, a folded card of its own; docs/OPTIONAL.md), title and words unchanged, so the first view is the same. Settings > How
much to show > "Show how answers are worked out" opens it on this phone, and a person's own tap on it is kept for 90 days.
"Use this one" moves no part (S11 in `module.test.mjs`).

## Set my own numbers (2026-11-13, gap design #4; tests `module.test.mjs` "own numbers", `tests/retirement-spending.test.mjs`)
One quiet row under the four ways, shut, with nothing beside its title until something is set ("1 set by you"). It holds
one form with one Save:
- **Lowest spending you'd accept, a month** (`retirement.spendingFloor`, today's dollars; blank = none). "A share of what
  is left", "Spend what the years left can afford" and "Trim after bad years" then never spend under it while savings
  last. "Same spending every year" does not use it.
- **After bad years, trim spending** by 5% / by 10% (usual) / by 15%, or a typed figure from 1 to 50
  (`retirement.guard.cut`; the raise back after good years is the same step, `guard.raise`).
- Under "More details (optional)": "Trim when the share of savings you take is this far above where it started" and
  "Raise it back when it is this far below", each 20 (a fifth) unless changed (`guard.upper` = 1 + the first,
  `guard.lower` = 1 - the second). The fold opens by itself when either is not 20, so a changed figure is never hidden.

The labels and help inside the form name no way in quotes ("The three ways that move with markets never spend less
while savings last"): the critic's P4.

**A lowest figure that asks too much** (`compute().floorWarn`, `floorRisk`, one sentence per case) is said in amber
inside the part, under the green line of the save and on every later visit:
- over what the plan spends, and savings run out: "$15,000 a month is more than the $7,000 a month your plan spends.
  Holding it, savings run out at 73, even if markets do as well as average."
- over what the plan spends: "$7,500 a month is more than the $7,000 a month your plan spends."
- under the plan, but it empties savings: "Holding at least $6,500 a month, one of the ways above runs out of savings at
  88, even if markets do as well as average."
"Runs out" is the youngest age at which a way that takes a share (a share of what is left, the years left) runs out
with the floor when it lasts without it (one more run of the engine for each such way, only when one runs out). The
plan's figure is the one Retirement settings shows. With a floor over the plan, "How this is worked out" adds that
"Trim after bad years" still never spends more than the plan.

**A save the form refuses** (letters in the box) takes the green line of the save before it away (and the shell's
copy of it at the foot of the screen), so the screen never says both "Saved" and what to fix.

**Figures put in the plan by hand** (critic's F5). A `guard.raise` that differs from `guard.cut` is kept while the trim
is left as it is, and the help says it ("and raise it back by 5% after good years (the step your plan holds)"); a new
trim step is one step for both. A stored figure the sums refuse (a trim of 80%, a band of 5, a floor past $100,000 a
month) is read as the usual one (`guardRule`) or the ceiling, and the part says so: "A figure stored in your plan is
outside what the sums can use, so the usual one is used and shown here. Save my numbers keeps what you see."
(`ownNumbers().replaced`).

By default nothing is set, the plan holds neither field, and `compute()` returns what it did (no `own` key; the test
compares the whole output). A chip tap changes only the chips; "Save my numbers" writes the plan (`saveOwnNumbers`: a
blank floor and the usual numbers take the fields away again). The part stays open after the save and its green line
names what changed and the page's answer now (`ownChanges`, `ownSavedWords`, one sentence per case):
- nothing changed: "Saved. Nothing changed."
- the plan's own way moves with markets: "Saved: never under $4,000 a month. This way spends about $6,500 a month in
  2033; in a bad stretch like the 1970s it falls to about $5,900." (the hero's own sentence, so the two agree)
- the plan spends the same every year: "Saved: trims by 5% after bad years. Your own plan is unchanged; the three ways
  above that move with markets now use these numbers."

### Formulas (the engine, `core/math/retirement.js project`; today's dollars, `P` the year's price level)
- A share of what is left, the years left: the year's share `W` becomes
  `max(W, floor x 12 x P - max(0, income - tax - health cover))`; spending is `W + max(0, income - tax - health cover)`,
  so it is at least the floor. By hand: $1,000,000, half in stocks that lose 80% twice, 4% a year: $40,000, then 4% of
  $576,000 = $23,040, raised to a floor of $30,000. With $20,000 of income and $100,000 saved, 4% is $4,000; the floor of
  $30,000 takes $10,000.
- Trim after bad years: after its trim, raise or price step the year's spending is at least
  `min(floor x 12 x P, the plan's own figure that year before any easing with age)`. The floor holds against the trim and
  against "Spending as you age" (spending eases down to it and stays), and never lifts spending past the plan.
- A year savings cannot pay the floor is a short year: the way "runs out" then, and its line on this page says the age.
  By hand: the years-left way with $288,000 and eight years to go pays $36,000 a year; a floor of $38,000 is paid for
  seven years and the eighth is $16,000 short.
- The trim: the target x `(1 - cut)` when what the year needs passes `upper` x the starting share of savings; x
  `(1 + raise)`, never past the plan, when it falls under `lower` x. By hand: $40,000 of $672,000 is 5.95% > 1.2 x 4%:
  $36,000 at the usual tenth, $38,000 at 5%, $34,000 at 15%; with the upper band at 1.5 (6%) nothing is trimmed.
- The words follow the numbers: `guardWords` gives the way's line and rule ("trimmed by 5% after bad years"; with the
  usual numbers, letter for letter the lines of `DESCRIPTIONS`), "Use this one" says "trims spending by 5%", and the
  retirement report's "Spending:" line uses `strategyWords`.

Sources: the rule is Guyton and Klinger (2006), simplified, as above; their paper cuts and raises by 10% at 20% above
and below the starting rate, which is why those are the usual figures. The 5% and 15% chips are this app's own gentler
and firmer steps, not figures from a source, and are labelled as choices. No figure here is a tax limit or a price.

### Decisions (the spec was silent or the code had moved; decided here, no owner to ask)
- The spec placed these under an existing "Set my own numbers" part; the page had none, so this commit adds it, and
  the page's two parts are now rows of one card (`parts()`: the person's numbers, then how it is worked out).
- The raise is the same step as the trim. The spec lists `raise` as a field but gives it no control; one chip that
  sets both keeps "trimmed after bad years and raised back after good ones" true in one tap. The engine reads them apart.
- The bands are asked as "this far above / below" in percent (20), not as multipliers (1.2, 0.8).
- A floor savings cannot pay shows as running out, not as silently lower spending (the projection README says why).
- The first view's line under the card's title lost six words ("A month in 2055, with your income ...") so that the
  new row did not raise the page's word count (307 words for the worst household; the entry in
  `tests/first-view.known.json` stays at 310).
- Goal seek and Retire early name the rule as "spending trimmed after bad years", without "by a tenth"
  (`careful.js RULE_WORDS`), so they stay true for any trim.

## The rule, this year (2026-11-14, gap design #31; tests `module.test.mjs` "the rule this year")
For a household **already retired** whose plan uses "Trim after bad years" (and is not held by the safety net), the
page works out whether the rule says to act now. Everyone else sees nothing new and `compute()` returns what it did
(no `guardNow` key; the test compares every invented household, and the build compared the whole output against the
tree before this change: 33 plans byte-identical).

**On the first view**, only when the rule says to act: one line right under the answer, never folded, amber for a
trim and green for a raise, never red, with one outlined button. The way is named as the page names it ("Trim after
bad years"), never "your rule". One sentence per case (`guardNudgeWords`):
- trim: "This year you take about 5.5% of your savings. Your "Trim after bad years" plan cuts spending above 4.8%, so
  it says spend 10% less: about $450 a month less." Button: "Plan on $4,050 a month".
- far over the line (more than twice it, `GUARD_FAR`), one more sentence: "You are far over that line, so this trim may
  not be enough on its own." The button is the same.
- the trim stops at the lowest spending set: "... cuts spending above 4.8%, but not under the $4,300 a month you set as
  your lowest: about $200 a month less." Button: "Plan on $4,300 a month".
- already at the lowest spending set: "... cuts spending above 4.8%, but you already spend the lowest you set, $4,500 a
  month, so nothing changes." No button. When the lowest figure is over what the plan spends: "... but you already spend
  less than the lowest you set, $9,000 a month, so nothing changes."
- raise (only after a trim made here): "This year you take about 2.9% of your savings. Your "Trim after bad years" plan
  raises spending back under 3.2%, so you could spend 10% more again: about $410 a month more." Button: "Plan on $4,460
  a month".
- a raise while income pays for everything starts "This year your income pays for what you spend. Your "Trim after bad
  years" plan raises spending back when you take under 3.2% of your savings, so ..." (never "about 0% of your savings").
- the raise reaches the figure before the trim: "..., so you could go back to the $4,500 a month you planned before the
  trim." Button: "Plan on $4,500 a month".
- a share a hair past its line reads "just over 4.8%" or "just under 3.2%" (never "4.8%, above 4.8%"); a need over all
  of the savings reads "This year you need more than all of your savings."

**The button** (`applyGuardStep`) saves the spending figure the way Retirement settings saves one
(`saveSpendingFigure`) and writes `retirement.guardStep = { year, top?, at? }`. The green line names the new figure,
"Your plan now spends $4,050 a month (it was $4,500). "Trim after bad years" looks again next year." (when the trimmed
year is still over the line: "... That still takes more than 4.8% of your savings; "Trim after bad years" looks again
next year."), with "Put it back" (the kit's `ui.undoable`: it puts back exactly what the tap changed, then says "Back
to $4,500 a month, as before."). The rule acts once a year, so the line rests until the next year. Drawing the page
never writes anything.

**In "How this is worked out"** a retired household on this rule reads one quiet line (`guardHowWords`): "This year you
take about 4.1% of your savings. Your "Trim after bad years" plan trims above 4.8% and raises spending back under
3.2%.", plus "You followed it in 2026, so it looks again next year." after a tap, or "Social Security is not counted
yet, so this share may be too high and no trim is asked." (see below).

**When the line stays quiet although the share is past a line** (critics' round, 2026-11-14):
- *Social Security is not counted yet* (`ssMissingFor`, the same test as the page's notice "... so this page looks
  worse than it is"): no trim is asked. Income is known to be incomplete, so the share is too high, and the notice
  already says what to do first (add an estimate, or say there is none). A raise is still offered: missing income only
  makes it more careful.
- *Income already pays for the raised figure*: when income pays for more than the plan's figure, the answer at the top
  shows what the year really spends ("about $3,563 a month"); a raise to a figure at or under that would plan on less
  than the page already shows, so none is offered.
- *The figure was changed somewhere else* since the trim (Retirement settings, the button in the answer): the old
  figure is not offered back. `guardStep.at` is the figure the tap set, and `top` counts only while the plan still
  spends it (to the dollar).
- *A step dated after this year* (a wrong clock, a figure typed by hand) is read as no step: it never silences the line.
- *A figure too small to trim to the nearest $10* shows no line (there would be no button).

### Formulas (`guardNudge`; every figure is the plan's own)
- `need` = what savings pay this year toward spending, health insurance and tax once income has paid what it can:
  `max(0, spending + health insurance + tax - income)` from the first row of the engine's own run of this way (the
  figure the engine itself tests against savings in later years). `tax` is the year's tax **before any Roth
  conversion**, as in the engine's own test (`taxSpend` in `core/math/retirement.js`: a conversion's tax comes from
  savings on top and does not cut spending): in a year that converts, it is read from the first year of the same run
  with no conversion in it. By hand, the retired couple on brackets at $5,000 a month, filling the 22% bracket: the year
  converts about $183,555 and owes $36,292, of which $1,155 is owed without the conversion; the share is 1.2% with
  the $1,155 (inside the lines) and would have read 7.7% with the $36,292. (Health insurance priced on the year's
  income can still differ a little with a conversion; the engine counts it the same way.)
- `rate now = need / savings today` (cash, investments, pre-tax and Roth money: the four kinds the engine counts).
- `trim line = starting share x upper`, `raise line = starting share x lower`. The starting share is the plan's
  `retirement.withdrawalRate` (4% unless changed under Retirement settings); `upper`, `lower`, `cut` and `raise` are
  `retirement.guard` from "Set my own numbers", or the usual 1.2, 0.8, 10% and 10%.
- Trim when `rate now > trim line`: the new figure is `spending a month x (1 - cut)`, to the nearest $10, but never
  under `min(lowest spending set, spending now)` (`retirement.spendingFloor`). `after = (need - 12 x the trim) /
  savings` is the share once trimmed (the green line says when it is still over the trim line); `far` is `rate now >
  2 x trim line` (a 10% trim of spending cannot halve the share, so it says the trim may not be enough).
- Raise when `rate now < raise line` and a trim made here is still to give back (`guardStep.top` above spending now):
  `spending a month x (1 + raise)`, to the nearest $10, never past `top`, and only if the raised year stays at or
  under the trim line: `(need + 12 x the raise) / savings <= trim line`, and only to a figure over what income already
  pays for this year.
- By hand: $55,000 of $1,000,000 is 5.5%, over 1.2 x 4% = 4.8%: $4,500 a month becomes $4,050. $29,000 is 2.9%, under
  0.8 x 4% = 3.2%: $4,050 becomes $4,460 (4,455 to the nearest $10), under the $4,500 before the trim.

Source: Guyton and Klinger, "Decision Rules and Maximum Initial Withdrawal Rates", Journal of Financial Planning, March
2006 (the capital-preservation and prosperity rules: cut or raise by 10% when the withdrawal rate is 20% above or below
the starting rate), simplified as the engine already uses it; read 2026-11-14 as described in `core/math/retirement.js`
and this README above. No tax limit, price or other dated figure is used: every number is the plan's or the person's.

### Decisions (the spec was a day old; decided here, no owner to ask)
- **The starting share is the plan's own, not a new stored one.** The spec asked for `retirement.guardStart = { year,
  rate }`, "set the first time it is shown". That would write the plan when a page is merely opened (the design log:
  opening never changes the plan), and it would give the page two starting shares: the engine, this page's lines for
  each way and "How this is worked out" all measure the rule from `retirement.withdrawalRate`. The line uses that same
  figure, so it agrees with everything else on the page, and a person changes it where the page already says
  (Retirement settings).
- **"Markets fell" is not said.** The page cannot know why the share is over the line (markets, or a spending figure
  that was high from the start), so the sentence says what is true either way: the share taken and the line it passed.
- **A new optional field, `retirement.guardStep`,** because a trim acted on must not be asked again the same day (after
  one tap the share is often still over the line; the rule acts once a year), and because the page's own rule is
  "raise it back, never past your plan": a raise is offered only up to the figure before the trim, which the tap keeps
  as `top`. With no trim made here there is no raise line, as the engine never raises past the plan either. `top` is
  kept in the dollars of the year it was written (not raised with prices): the cautious reading. `at` (the figure the
  tap set) came with the critics' round: without it a figure lowered on purpose somewhere else was later "raised back"
  to a stale one.
- **No trim is asked while Social Security is not counted** (critics' M2): suppressed rather than softened, because
  the page already shows one amber notice asking for that figure first, and a second amber line with a button to cut
  spending on income known to be incomplete is the wrong first tap. Once the figure is added, or "won't get it" is
  tapped, the rule speaks.
- **The confirmation comes back with phone Back** (critics' P4): left as it is. The shell does this on purpose for
  every green line that carries its own way back (`core/app.js` `keepWays`, docs/CONVENTIONS.md): it is kept in memory
  while the plan is still that plan, so "Put it back" is never lost by a look at another page; a reload is a new visit.
- **The button stays outlined** (critics' P6): the owner's design asks for a calm line, and the page's other choices
  ("Use this one") are outlined too; a filled button to spend less would be the loudest thing on the page.
- **A negative balance lowers "savings"** exactly as the engine counts it (critics' M7): kept the same so the line and
  the engine never disagree.
- **The green raise line is not drawn with the class of a save's confirmation** (`notice ok`): the shell keeps and
  repeats those as "saved" lines. It is a plain notice with the good colours set inside the module.
- **Needs attention** is not touched (the spec leaves that to another builder).

## Two more named rules (2026-11-15, gap list next 60, item 21; tests `module.test.mjs` "endowment", "the 95% rule", "named rules")
Beside the four ways, two named rules a person can compare and use, one quiet tap away: "2 more ways", a row in the ways' own
card (`part()`, kind "more"), shut by default. The first view is otherwise as before.

What the person sees, inside "2 more ways" (each row like the four: its name, what it lets you spend a month in the first year,
one plain line on how it decides the year's spending with its risk on the worse of the two runs, then its two runs, "With your
assumptions: ..." and "From 1960, the worst stretch: ...", and "Use this one"):
- **A share of a three-year average** (the endowment rule): "A set share of your savings averaged over this year and the two
  before, on top of your income, so it moves more slowly with markets."
- **A share, never under 95% of last year** (the "95% rule"): "A set share of your savings each year on top of your income, but
  never under 95% of the dollars it took the year before."
Their rule in full and where each comes from ("The endowment rule, the way most college endowments spend (a share of a few
years' average)."; "The "95% rule" in Bob Clyatt's book Work Less, Live More (2005).") are under "How this is worked out", after
the four (critics of 2026-11-15, P3: with them in the rows each row ran to 12 lines and more at 320 px, with builder detail on
the first tap).
"Use this one" saves `retirement.strategy` as for the four, with the green line ("Your plan now spends a share of a three-year
average of savings: about $5,406 a month this year (it was $3,000), moving more slowly with markets." / "Your plan now spends a
share of savings, never under 95% of last year's: about $X a month ..., rising with markets and falling slowly.") and "Put it
back: <the way before>". The part it was used in stays open (R17); the rule is then "yours" among the ways in sight (the card
says "five ways"), and the part holds the other one ("1 more way"). "How this is worked out" has the ways in sight in full (the
four, and a named rule the plan uses: its rule, first year, two runs, source) and then each other named rule's rule and source,
without its runs (they are in its row). With all six in full it was 2,347 px open at 390 (docs/OPTIONAL.md R15: at most 1,300;
with the four it was 1,589 before this change). Measured at 390 with this layout (2026-11-15, the family): "2 more ways" open
is 673 px (985 with the rule and source in each row), "How this is worked out" open 2,016 (1,589 before the two short records;
the retired couple 650 and 1,938). The words moved rather than grew: the two open together are 2,689 px against 2,574. How was
over R15's 1,300 before this change and still is; shortening the four's records there is left for its own change.

### Formulas (`core/math/retirement.js project`, the draw step; r = the plan's starting share of savings, `withdrawalRate`)
- Savings S_t: everything in the four buckets at the start of year t, this year's saving in (as "a share of what is left" reads it).
- **Endowment:** W_t = r x P_t x (S_t / P_t + S_t-1 / P_t-1 + S_t-2 / P_t-2) / n, P the price level (1 in the plan's first
  year), counting only years in retirement: n = how many of those the run has (1 to 3). So the first retired year takes r x S_t,
  as "A share of what is left" does, and rising prices alone do not hold it back. Example (test): $1,000,000, no growth, no
  inflation, 4%: $40,000, then 4% x (1,000,000 + 960,000) / 2 = $39,200, then 4% x (1,000,000 + 960,000 + 920,800) / 3 =
  $38,410.67; with prices up 3% a year and savings flat in dollars, the second year is 4% x (1,030,000 + 960,000) / 2 = $39,800.
  Choice (critic of 2026-11-15, M1): first built with the working years in the average and each year's own dollars, as an
  endowment averages its market values; for the family plan (retiring 2055) it then began at $45,459 against $47,910 for "A
  share of what is left" on the same 4%, for a reason the page did not give. Now both start at $47,910 ($5,932 a month); the
  rule's smoothing is unchanged.
- **95% rule:** W_t = max(r x S_t, 0.95 x W_t-1); the first retired year W = r x S_t. W_t-1 is the rule's own amount (before a
  lowest spending set lifts it; with none set, what was taken). In dollars of each year, as the rule is written: after inflation
  a year can fall a little more than 5% in today's dollars. Example (test): $1,000,000 at 4% is $40,000; after a 30% fall 4% of
  $672,000 is $26,880, so $38,000; a flat year, $36,100; after savings double, the share again, $47,832.
- Both are "a share" ways: income comes on top (spending = W + max(0, income - tax - health cover)), the tax and health cover
  income cannot pay come from savings on top of W, and the lowest spending set holds (W lifted to what the floor needs). Easing
  with age and a loan's payoff do not apply (a share sets its own spending), as for "A share of what is left".
- Each runs on the plan with its expected returns and on the worst stretch of history for the plan (`worstWindow`, the same one
  as the four), on its own inputs (`inputsByWay`: its own health cover before 65), with the same safety net (`guardOf`).

### Sources (no primary source could be read this session: the network reaches www.irs.gov and the package registries only;
a web search answered, 2026-11-15, and gave the secondary readings below)
- The endowment rule, a share of a moving average of market value: written out from the common practice the NACUBO-Commonfund
  Study of Endowments reports year after year (most US college endowments spend a percentage of a 12-quarter, about three-year,
  moving average); also Tobin, "What Is Permanent Endowment Income?", American Economic Review 64(2), 1974. Neither was read; the
  three-year window is the builder's reading of "12 quarters" and is a constant (`ENDOWMENT_YEARS`). Web search, 2026-11-15
  (secondary, the pages themselves could not be opened): a TIFF paper calls the trailing average of market value the most
  popular method (77.0% of institutions in the 2015 NACUBO-Commonfund Study); an AGB article gives 74% in the 2021 NACUBO-TIAA
  study; a Cambridge Associates note works an example on the 12-quarter average; a Fiducient paper speaks of 3- or 5-year
  (12 to 20 quarter) lookbacks; Mercer's summary of the 2025 NACUBO-Commonfund Study gives an average policy rate of 4.6%.
- The 95% rule: Bob Clyatt, *Work Less, Live More* (Nolo, first edition October 2005, confirmed on the web by the critic of
  2026-11-15): each year withdraw the set percentage (4%) of the portfolio or 95% of the previous year's withdrawal, whichever
  is greater. The book was not read; the rule is written out as it is widely quoted, and named as such on screen. Web search,
  2026-11-15 (secondary): a reader thread on the early-retirement.org forum states the floor as 95% of the prior year's
  withdrawal, with a worked example against 4% of a lower portfolio, and no adjustment for prices; other secondary pages
  disagree on that point. So the floor stays in dollars (critic of 2026-11-15, M2, "keep as labelled"), and the page says so
  ("never fewer dollars than 95% of what it took the year before ... prices still rise"). FI Calc lists both among its 13 rules
  (the gap map, C3); its pages could not be read.
- No current figure is used: the starting share is the plan's own (4% unless set on Will the money last?), and 95% and three
  years are the rules' own constants.

### A rule tied to how expensive stocks are (CAPE): left out
Its formula sets the year's share from the market's cyclically adjusted price-earnings ratio (a fixed part plus a part of
1/CAPE: cheaper stocks, a larger share). It needs the CAPE of every year the plan runs:
- on the worst stretch of history, Robert Shiller's monthly series. Its terms are "free with attribution" for research and
  personal use, with no licence that clearly allows bundling it in a public MIT repository; the repo bundles only yearly
  returns derived from it (modules/investments/backtest/data/shiller.js), never the CAPE, and the source file lives only on the
  owner's PC (vendor/, git-ignored). This session cannot reach it either;
- on the plan's own run, a CAPE for every future year, which the engine does not model (it has returns, not earnings), and a
  today's CAPE typed by the person would cover only the first year.
So the rule cannot be sourced and bundled with a free licence: it is not offered. It can come back once a CAPE series with a
clear free licence is found and the engine models earnings.

### Decisions (the brief left them open; decided here, no owner to ask)
- Not in `STRATEGIES`, whose four Compare's choices, the pages' lists and their tests hold: their own map (`MORE_WAYS` in the
  engine, `NAMED` here) and a `more` key in `compute()` beside `rows` (still the four). `retirement.strategy` may now be
  "endowment" or "ninety-five"; the readers that name or list the plan's way know them: `buildInputs`, Retirement settings' list
  (`wayOptionsFor` lists the plan's own named rule last, so a save there keeps it; "N ways are left out" counts the four),
  Compare ("Your plan: a share of a three-year average."), the assistant's change words, happenings' `drawSets` (a spending
  change is not used), `RULE_WORDS` (Financial independence, Goal seek), Plan summary's "Spending:" line (`strategyWords`).
- The share is the plan's own `withdrawalRate`, as for "A share of what is left" (one setting, under Retirement settings); a
  share that is not a number (hand-edited data: the box allows 1% to 15%) reads as 4% in `buildInputs`, where every way that
  takes a share spent "NaN" before (critic of 2026-11-15, M4).
- Only a way's own key names it (`isWayKey` in the engine, `Object.hasOwn` in `buildInputs`, the engine and `wayOptionsFor`): a
  word every object has ("toString", "constructor", "__proto__") reads as "The same every year", as any other word, where it
  ran with no withdrawal at all (critic of 2026-11-15, M3; it was so before this change too).
- The lowest spending set (Set my own numbers) holds for them too: "The ways that move with markets" (was "The three ways ...").
- The brief said "never less than 95% of last year's spending"; the rule bounds the withdrawal (Clyatt), and income comes on top,
  so spending can only fall further when income falls. Built as the source, said as "the dollars it took".
- First view: the "2 more ways" row is the one addition (3 words and one row: 307 words before, 310 after for the retired couple,
  inside the page's entry of 310); every other word in sight is unchanged.

## "How this is worked out" under a screen and a half (fix round r2, claude-b, 2026-11-15; tests `module.test.mjs` "r2")
An earlier critic measured the part at about 2,016 px open on a 390 px phone, over the 1,300 px the rules allow
(docs/OPTIONAL.md R15). Reproduced in a phone browser (scratch `gap/gr/r2/s/howh.mjs`): 1,972 px for the invented family and
the demo household (630 words in sight), 1,894 for the retired couple, 1,855 for the renter and Sam; qa/first-view.mjs's
browser pass counted it as "open parts over 1,300 px: 1", with a tap that moved the page and four memory round trips gone
wrong on the same part.
- **Each way is a row of its own inside the part**, shut until tapped: the helper's rows that open (`part`, kind `item`,
  id `how-<way>`, titled with the way's name; R11's exception "a part may hold a list whose rows open", which the structure
  check S1 allows). Each row holds exactly the lines it held before, in the same order: the rule (one line per sentence),
  this year in full, "With your assumptions: ...", "From 1960, the worst stretch: ...", why a way is not offered, and
  "Where it comes from: ...". The two named rules not in use keep their rule and source (their runs are in their rows under
  "2 more ways", as before). One line more under the method: "Tap a way to see its rule, this year in full and where it
  comes from."
- **Measured after** (390 px, the same households): the part opens to 533 px (111 words in sight, the six titles among
  them); one row open adds 192 to 369 px, so the part with any one row open is at most about 900 px. qa/first-view.mjs on the
  page: partTall, tapMoved and memory all 0 for the four households (they were 1, 1 and 4 for the family).
- **Read in blocks** (a person critic of this fix, P6: an opened way was eight or nine muted lines with no space between):
  inside a row the lines come in three short blocks, the rule, this year in full, and the two runs (with why a way is not
  offered), each in the page's normal small text with 10 px after it (inline on the row's own elements: no new CSS); the
  source, "Where it comes from: ...", is the one muted line, last. A named rule's row is its rule as one block and its source.
  The words and their order are as before.
- **Nothing dropped**: a module test opens each row and finds every sentence of its rule, its source, both runs; the closing
  lines (the flat tax, the lowest you set, the rule this year, the starting share) stay in the part itself.
- **The test that measures it**: a Node check cannot read pixels, so it counts the words in sight, which the browser measure
  ties to height (about 3.1 px a word on this part): at most 200 with the rows shut (630 before), at most 340 with any one
  row open, for the family, the retired couple, the renter and the widow.
- First view unchanged: the part's row is the same and the rows inside it are never drawn open (a reason, a landing or the
  "Show how answers are worked out" switch opens the part, never a kind `item` row). Not remembered across visits (R27: kinds
  `more` and `how` only).
- Not changed here, measured on ab3bdde too: the family's first screen holds 191 words in the browser check, one over the
  page's entry of 190 in `qa/first-view.known.json`.

## Nothing saved yet: "we can't say" (whole-app sweep x3, 2026-11-16; tests `tests/sweep-x3.test.mjs`)
For a plan with nothing saved for retirement and nothing going in, Will the money last? says "We don't know yet"; this page said
"At this spending the money runs out at 65" and "Runs out at 65 even if markets do as well as average" under each way, on the
same plan (Riley, 24, an empty Work 401(k)). `compute` now adds `unknown: { nothingSaved }` (projection `retirementUnknown`,
the projection's own rule) only when that holds, and the page then shows, under its title, the projection's sentence with this
page's question ("how much you could take out each year", `UNKNOWN_WHAT`) and one filled link, "Add what you own ›"; nothing
else. For every other plan the result is the same as before (absent field; the invariance test compares it with ce79d70 over the
invented households).

## One filled button under the Social Security notice (whole-app sweep x3, 2026-11-16; tests `tests/sweep-x3.test.mjs`)
With Social Security missing, the notice at the top (ss-notice.js) had the filled "Add Social Security" (until ul-l2: now a row under the answer with no filled button, and `quiet` is false); the page's own way on
(`needButtons` through `needsFirst`, the "we can't say yet" link, the fallback "Open Will the money last?") is then outlined (`quiet`, from
`ssAsks(plan)`), as Will the money last? already does. The sweep found two filled buttons for the round 8 freelancer ("Add
Social Security" and "Add what you'll spend ›"). Nothing else changes.

## Before the plan can run (usability review 2026-11-26)

While the plan lacks a person, an account or a spending figure, the page shows the shared block of
`modules/retirement/needs.js` (`needsFirst` / `needButtons`): a short heading ("This page needs 3 things first", "1 of 3 done",
"2 of 3 done"), one button for the first thing missing ("Add the people in your home ›", "Add what you own ›",
"Add what you'll spend ›"), and the checklist "Who lives here", "What you own", "What you spend" with the done lines
ticked and the others links (the first one highlighted; with one thing left no checklist, only "2 of 3 done" and its
button: c3 fix P15). The old list of what is missing is not drawn beside it.

## The Social Security row under the answer (usability batch ul, track l2, 2026-11-26)
Findings p8-projection-top-notice-above-answer and p7-historical-notice-above-title: the card "Sam's Social Security is not counted
yet, so this page looks worse than it is" with a filled "Add Social Security" sat above the title and the answer. Now the title and
the answer come first, and the missing figure is one row under the answer (`ssLine(ctx, { tone })` in
`modules/retirement/ss-notice.js`, built like Will the money last?'s own row): "... is not counted yet." with "Add it ›" and a quiet
"Sam won't get it" (saved as Get started's `guide.setup.ss[id] = "none"`, its green line with the kit's Undo on the next drawing).
The row has no filled button, so the page's own way on is the one filled button in every state (`quiet` is false). Tones: `worse`
(amber, "so this page looks worse than it is") only while the answer could get better; `best` (a calm line, "The money lasts even
without it.") when it already is the best it can be; `plain` (a calm line, no claim) while the page has no answer to weigh. Names:
one missing in a couple names that person ("Sam's", "Sam won't get it"; the person who uses the app "I won't get it"); both missing
or one adult alone "Your Social Security ..." with "We won't get it" / "I won't get it". The row is drawn with the answer, so it
never moves when the answer arrives. Tests: `tests/ul-l2-ss-row.test.mjs`.
Here the row sits after the answer's lines and before the bad-run line that fills in later; the tone is `plain` when nothing
needs to come out of savings this year, else `worse` (`ssToneFor`). The guide's first line "This year, take about $X from savings."
stays first. The bad-run line now says the plan's own figure first and the larger one as the most, not a target
(p8-strategy-big-number-trap): "You plan $2,780 a month. The money could bear up to about $6,500 a month even in a bad run of years
(only 1 in 10 is worse): the most, not a target." (`CEILING`; it read "You could spend up to about $6,500 a month ..."). The ways'
rows (p8-strategy-rows-crowd-320): under 480 px wide each reads name, amount, words, one under the other (a scoped `@media` rule on
`.ws-ways`), and "yours" is held to the name's last word (`titleWords`), so it never drops to a line of its own. "Use this one"
stays on its own line (owner's choice F3) and its green line names what the plan now spends with "Put it back: ..." (checked).
