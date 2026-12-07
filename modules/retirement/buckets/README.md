# Bucket strategy  (`retirement/buckets`)

**Status:** usable (phase 5)
**Purpose:** Cash, bond and stock buckets for retirement, sized in years of the plan's own withdrawals, and the stock share they leave against the plan's.

## Inputs
The plan through `retirement/cash-flow` (today's dollars), `retirement.stocksRetired`, `assumptions.returnBonds` and `inflation`, `retirement.buckets`. Writes `retirement.buckets = { cashYears, bondYears }`.

## Outputs
`compute(plan, { today })` -> `{ ready, missing, retireYear, savings, cashYears, bondYears, draws: [{ year, age, draw }], buckets: [{ key, label, from, to, amount, share }], impliedStocks, planStocks, short, bondRealRate, warnings }`.

`answerOf(d)` (pure, reads compute()'s output only) -> `{ kind, years, from, to, zeroYears, need, drawn }`: which first line the page says. `kind`: `not-ready`, `none` (no retirement years), `short` (savings below cash + bonds), `nothing` (every year of the cash and bond span shows a $0 withdrawal), `small` (cash + bonds under `SMALL_NEED` = $10,000, today's dollars), `buckets`. `need` = cash + bonds; `drawn` = the span's withdrawals added up, undiscounted; a withdrawal counts as zero when it rounds to $0 at the page's nearest $100.

## Formulas
- Withdrawal each retirement year = spending + tax - guaranteed income (Social Security, pensions, a partner's pay), floored at 0.
- Savings at retirement = the plan's total at the end of the year before the first retirement year.
- Cash = the first `cashYears` (2) withdrawals; bonds = the next `bondYears` (8), each discounted at the real bond return ((1 + bonds) / (1 + inflation) - 1) for the years until it is needed; stocks = savings - cash - bonds (not below 0).
- Implied stock share = stocks / (cash + bonds + stocks), set against `stocksRetired`; more than 5 points apart is called out.
- Short: savings below cash + bonds.

## Edge cases
- No retirement years: a warning. Buckets inside retirement accounts are labels only (no tax to move between them): the page says so.

## Tests
`module.test.mjs`: not ready, the family's buckets by hand (savings, cash, discounted bonds, stocks, shares, years), more years in the safe buckets, a plan too small to fill them.

## Ideas / not yet
- Replay the buckets through history (If history repeated) against a fixed mix.

## Stress test 2026-11-11 (claude-e, retirement leftovers)
The not-ready page has one button per missing answer (`../needs.js`) (R-A9).

## Before the plan can run (usability review 2026-11-26)

While the plan lacks a person, an account or a spending figure, the page shows the shared block of
`modules/retirement/needs.js` (`needsFirst` / `needButtons`): a short heading ("This page needs 3 things first", "1 of 3 done",
"2 of 3 done"), one button for the first thing missing ("Add the people in your home ›", "Add what you own ›",
"Add what you'll spend ›"), and the checklist "Who lives here", "What you own", "What you spend" with the done lines
ticked and the others links (the first one highlighted; with one thing left no checklist, only "2 of 3 done" and its
button: c3 fix P15). The old list of what is missing is not drawn beside it.

## The answer first (usability review 2026-11-26, p7-buckets-zeros)

A plan whose income covers its first years of retirement showed "$0" cash, "$0" bonds and ten rows of "$0" under
"When you retire (2030): $602,700". Now the hero's line is the answer, one written sentence per `answerOf` kind
(`answerWords` in view.js):
- buckets: "Keep about $133,200 in cash for 2055 and 2056 and $248,700 in bonds for 2057 to 2064, so a fall in stocks never makes you sell low; the other $851,800 can stay in stocks."
- small: "What comes in each year (Social Security, pensions, any pay) covers almost all your spending from 2030 to 2039, so you need almost nothing in cash or bonds: about $5,500 in all."
- nothing: "... covers all your spending from 2026 to 2035, so you need nothing in cash or bonds for now: your savings can stay invested."
- short: "By 2055 your plan has about $X saved, less than the $Y the next 10 years of withdrawals need in cash and bonds: keep fewer years in each, or retire later." (its warning is not repeated)
- none: "Your plan has no years of retirement, so there is nothing to put in cash or bonds yet. ..." with "Will the money last? ›".
- nothing saved for retirement (projection `retirementUnknown`): the shared "we can't say yet" hero with "Add what you own ›", no buckets.
- not ready: the purpose line and the shared checklist (`../needs.js`).

A bucket of $0 says "none needed" (stocks: "none left"), never "$0 0%"; the card title drops the savings figure when it
is $0. The share line reads "Your plan assumes 50% of your savings in stocks in retirement; these buckets would leave 99%
there." with a reason. The withdrawals moved into "How this is worked out" (core/ui/more.js; status "2 years need money"
or "none needed"): only the years with money are listed, then "The other 8 years need nothing from savings: ...", then
how the strategy works. The years setting is the part "Set my own numbers" (status "2 in cash, 8 bonds"), drawn by the
helper instead of a hand-written fold. The title "10 years of withdrawals" the review asked for is not in the first-view
check's vocabulary (qa/first-view-lib.mjs S4), so the part keeps the fixed title and its status says what it holds.
Tests: `module.test.mjs` (answerOf, S11), `tests/uh-h2-buckets.test.mjs`.

## The heading is the answer (usability review 2026-11-26, ux-x7: p7-buckets-title)
The hero's headline was the page's name, "Three buckets". Now it is the answer (`headWords` in view.js, from `answerOf`):
buckets and small "Keep about $381,900 in cash and bonds" (the family; `a.need`, cash plus bonds), nothing "You need
nothing in cash or bonds for now", short "Your savings fall short of 10 years of withdrawals", none "No retirement years
to plan for yet". The sentence under it is `answerWords`, word for word. `TITLE` still heads the not-ready and "can't say
yet" heroes. The next step is a filled "Which account pays first? ›" to Withdrawal order (kind `none` keeps "Will the
money last? ›"), the same words as Year by year's button. "Set my own numbers" says "10 years put aside" (1: "1 year put
aside"; at most 18 characters at the boxes' maxima 5 and 20; "set aside" would read as the person's state to the first-
view check S3); the split into cash and bonds stays in the part. "Keeping them full" left the page's sight: its three
lines (`KEEP_FULL`) close "How this is worked out" under "Keeping them full:". "More on this" is the shared helper: "What
if bad years come first?" (Order of returns) and "What if markets repeat history?" (If history repeated); Withdrawal
order is the hero's button, never twice. The bar card's title is "When you retire (2055)" in every case: its savings
figure is the three buckets' sum, and dropping it keeps the first view at 12 figures with the headline's one.
Tests: `tests/ux-x7-buckets.test.mjs`, `tests/uh-h2-buckets.test.mjs`.
