# Annuities  (`retirement/annuities`)

**Status:** usable (phase 5)
**Purpose:** An income annuity quote against your plan: the payout rate, the return it pays like over the lifetime you are likely to have, what a ladder of bonds paying the same until the plan's end would cost instead, and what buying it does to the plan.

## Inputs
`retirement.annuities` (quotes), the plan (`buildInputs`), `retirement.longevity` (survival). Writes `retirement.annuities[]`: `{ id, name, insurer, personId, premium, monthly, startAge, joint, cola }`. A quote is a what-if: the plan counts an annuity only once bought (entered as a pension). Heavy: per quote one plan run with 300 simulated markets and the affordable-spending search.

## Outputs
`compute(plan, { today, paths })` -> `{ ready, missing, base, quotes[], bondRate, inflation, floorNow, floorYear, floorFrom }`; each quote `{ ..., ageNow, payoutRate, rate, ladderCost, ladderSaving, endAge, withIt, floorBefore, floorAfter }` (`base` and `withIt` are scenarios/compare `results`).

## Formulas
- Payout rate = monthly x 12 / premium.
- Payments by year from now: 0 before the start age, then monthly x 12 (x (1 + inflation)^(years since the start) with a cost-of-living rider). Paying with probability S(person) for single life, 1 - (1 - S_a)(1 - S_b) for joint life (How long to plan for's survival curves).
- Return it pays like = pensions' `impliedRate(premium, payments, paying)`: the rate at which the expected payments equal the premium.
- Bond ladder = the payments until the plan's end age discounted at the plan's bond return (no mortality pooling, nothing after). Ladder - premium > 0: the annuity is cheaper for the plan's horizon; the annuity also pays beyond it.
- With it: the plan's inputs with the premium out of savings this year (an `events` entry) and the payment as guaranteed income from the start age (`cola: false` keeps it fixed in dollars), through scenarios/compare `results` (does it last, the chance over simulated markets, the most it could spend a month, at the end).
- The chance shown (stress test 2026-11-11, review-w7 2; the same rule as scenarios/compare `chanceShown`): "Plan now" and "With it" run on the same 300 pretend futures (`results` draws them with seed 1). When Chance the money lasts has run this plan on this visit (`retirement/careful.js` `knownChance`), "Plan now" shows that page's figure and "With it" shows it plus the quote's difference; otherwise both read "about", to the nearest 5.
- Paid by income (was "Guaranteed income covers") = all the income paid in the first retirement year, fixed-dollar lines in today's dollars, / that year's spending and health cover: the projection's `coverage`, shown with the same name and the same rounding (`fmt.pct(x, 0)`).
- `floorNow` = that share for the plan as it is (no quote): `guaranteedShare(I)`, the same number as every quote's `floorBefore`; null when that year has no spending. `floorYear` = `I.retireYear`. `floorFrom` = the INCOME_WORDS names of the lines paid that year, in INCOME_WORDS order, built exactly as projection `coverageFrom` (modules/retirement/projection/compute.js, `wordKey` copied as a local function).

## Edge cases
- The whole payment is taxed (as from an IRA); bought with taxed savings part of it would be a return of principal (the exclusion ratio): the page says so.
- State guaranty limits are mentioned, not modelled: usually $250,000 of an annuity's present value per person, per failed insurer, with an overall cap; some states go higher (up to $500,000) (NOLHGA, "How You're Protected", state table based on information as of June 1, 2025; read 2026-10-31).

## Tests
`module.test.mjs`: not ready, no quotes, a quote (payout rate, the implied return by hand, the ladder by hand, savings and the guaranteed share with it), joint life against single and a later start.

## Ideas / not yet
- Live quotes; a qualified longevity annuity contract (QLAC) inside an IRA, which also lowers required withdrawals.
- Buy with a share of savings: the floor that covers essential spending (from Expenses).

## Health cover (review 2026-11-02)
"Guaranteed income covers" (`floorBefore`, `floorAfter`) is guaranteed income in the first retirement year over that year's
spending plus its health cover (the projection's "Health cover" events, marked `spending`, in today's dollars), the same
share as Will the money last?'s "Guaranteed income"; it read the spending alone. Tested against the projection's `coverage`.

Review 2026-11-06 (round 7): each quote's words ("a month from your 65, for as long as you or your spouse lives", "over the lifetime you are likely to have") say you/your for the unnamed first adult ("Me"), with the verb to match; typed names read as before (core/words.js). Words only.

## Calendar years (round 8 batch 6 review, 2026-11-06)
A guaranteed income line counts in the first retirement year only when it is paid that year by both its ages and its calendar
years (`fromYear`, `untilYear`), the engine's own test (projection `incomeIn`). A rented-out condo's loan payment that comes
back only once the loan is paid off (from 2051 on the landlord plan) was counted from 2045, so the share read 138% against the
projection's 123%. Tested on `qa/fixtures/round8-rental.mjs`.

## Stress test 2026-11-11 (claude-e, wave 2)
- **Not ready**: the missing basics as buttons and no form (a quote added then was "added" and shown nowhere). Saved quotes wait.
- **A quote dearer than the savings on file** (RC-9): `tooBig` (premium over cash + taxable + pre-tax + Roth on file, which is what
  the model takes in the first year); the card says so instead of 0% and $0. Both amounts are required (RC-2).

## Loans that end (2026-11-11, loans lane fix round 1, money review D11)
The guaranteed share is against the first retirement year's own spending (`core/math/retirement.js spendingRealIn`): a loan the
figure holds is in it as its fixed payment in that year's prices, as Will the money last?'s coverage has it. A rental's loan the
spending holds is no longer an income from the year after its payoff ("loan back").

## Before the plan can run (usability review 2026-11-26)

While the plan lacks a person, an account or a spending figure, the page shows the shared block of
`modules/retirement/needs.js` (`needsFirst` / `needButtons`): a short heading ("This page needs 3 things first", "1 of 3 done",
"2 of 3 done"), one button for the first thing missing ("Add the people in your home ›", "Add what you own ›",
"Add what you'll spend ›"), and the checklist "Who lives here", "What you own", "What you spend" with the done lines
ticked and the others links (the first one highlighted; with one thing left no checklist, only "2 of 3 done" and its
button: c3 fix P15). The old list of what is missing is not drawn beside it.

## First view (usability review 2026-11-26, p7-annuities-form-first)

Before any quote the hero is one plain line, "Got a quote from an insurer? Type two numbers and see.", and the form asks
only "You pay" and "It pays a month", with "See what it does" as its button. The name (left empty: "Quote 1", "Quote 2"
...), the insurer, whose life, from what age, joint life and rising with prices are under "More details (optional)",
shut for a new quote. What an annuity is moved into "Good to know". Once a quote exists the first view is its answer card
and the form waits behind "+ Add another quote".

Fix round (c3 P4): a new quote passes `moreHeld: false` to the form kit (the boxes under "More details (optional)" hold only
the page's own defaults), so "Show every box in forms" and the person's own tap open the fold, and it stays shut otherwise.

## Remove with Undo (usability batch ue, track e1, 2026-11-26)
Remove goes at once (no pop-up), with one Undo (`ui.removeWithUndo`).

## The plan's own answer first (usability review 2026-11-26, uz/z7: p7-ann-hero, p7-ann-result)
- **No quote yet**, plan ready: the hero states the share of the first retirement year paid by income (`floorNow`, rounded as
  Will the money last?'s "Paid by income" tile), names that year ("this year" when it is the current one) and what pays it
  (`floorFrom`). Four cases: all of it ("All your spending this year is paid by Social Security, pensions and rent"), part of
  it ("37% of your spending in 2055 is paid by Social Security"; "Almost all" when it rounds to 100%, "Less than 1%" when to
  0%), none ("Only savings pay for 2067, your first year retired") and no spending that year (the old line). It states a share
  only; it never says whether to buy.
- **Each quote card**: a first line in the page's own colour ("With it, about $X is left at the end instead of $Y, in today's
  dollars; the chance the money lasts goes from A to B" or "stays A"), the quote, the table ("Paid by income", whole percents).
  The bond comparison, the return it pays like, the futures the chances are tried on and the tax note are in "How this is
  worked out" (core/ui/more.js, kind how, status "N quotes"). The amber/green verdict line is gone: the bond line is neutral.
- **Good to know** keeps the what-if bullet in sight; with no quote it keeps all four bullets and no part is drawn.
  "More on this" ends the page (Pensions, Chance the money lasts).
- **The green line** stands at the top of the page and says the figures back ("Quote 1 added: $100,000 for $500 a month.";
  an edit "... saved: ..."). Removal with Undo is unchanged.
- Tests: `module.test.mjs` (floorNow, floorYear, floorFrom; S11), `tests/uz-z7-annuities-floor.test.mjs` (equal to the
  projection over every invented plan; the hero cases; the first card), `tests/uz-z7-annuities-card.test.mjs`.
