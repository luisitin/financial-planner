# Term vs permanent  (`insurance/term-vs-permanent`)

**Status:** usable (phase 8)
**Purpose:** Whole (or universal) life against "buy term and invest the difference", with the whole-life illustration's own numbers: which is ahead at the end of the term, what the family gets along the way, and the return that decides it.

## The page (usability review 2026-11-26: p10-05, p10-11, p10-15, p10-18)
- **Not compared yet** (every invented household): the question "Whole life, or term and invest the rest?" and one sentence, then the card "From the illustration" with five boxes in sight: death benefit, whole-life premium, term premium (same coverage and length), the length of the term (20 to start) and the cash value at the end of the term. Under the kit's "More details (optional)": the guaranteed cash value, the tick for an ordinary (taxed) account and the return. Then the one filled button, "Compare", wholly above the first 844 px at 390 px wide (checked in a browser, qa/first-view.mjs). "More details" opens by itself only when one of those three holds something saved (taxed off, a return, a guaranteed value).
- **Why five boxes, not three:** the death benefit, the two premiums and the cash value are the four figures compute needs, and a box that must be filled is never folded (docs/OPTIONAL.md R9, R22). The term's length decides which year of the illustration the cash value is read from, so it stays beside it (R21). To keep "Compare" on the first screen the help lines were shortened, never a required box folded.
- **Compared:** the headline is the verdict, one written sentence per case: "Term and investing the rest comes out about $X ahead after N years." (also when no return beats the cash value), "Whole life comes out about $X ahead after N years.", "After N years the two come out about even." No green or amber: neither way is good or bad news. Under it one sentence with the return that decides it ("Whole life only comes out ahead if the $5,780 a year invested earns less than 2.4% a year; you are assuming 5.6%."), the one filled button "Change the figures" (opens The figures in place, its first box focused; writes nothing), then the two tiles (the guaranteed cash value stays on its tile).
- **Parts** (core/ui/more.js, one card): "The figures" (the same form, "Save changes"; status "$500,000, 20 years", or only "20 years" past 20 characters), "How this is worked out" (status "4 things left out": the guaranteed breakeven, whole life's own return, why whole life costs more, and the four things left out, the lifelong need first), "If you died along the way" (every 5th year and what happens after the term). After "Save changes" The figures stays open with the green line "Saved. After N years: ..." at its top; the first "Compare" opens no part and brings the answer up with "Compared. After N years: ...".
- **More on this:** two questions, each with the linked page's menu name read from the registry ("How much coverage does your family need?" Life insurance needs; "Already have a whole-life policy? Is it worth keeping?" Cash-value model).

## Inputs
`insurance.compare` (the figures, set on the page), `insurance.policies` (a whole-life policy fills in the death benefit and premium when none are entered), `assumptions.returnStocks` / `returnBonds`, `retirement.stocksNow` (the default return). Writes `insurance.compare = { deathBenefit, wholePremium, termPremium, termYears, cashValue, cashValueGuaranteed, taxed, returnRate }`.

## Outputs
`compute(plan)` -> `{ ready, missing, scenario, difference, rows: [{ year, sideFund, deathTerm, deathWhole }], atEnd: { sideFund, cashValue, cashValueGuaranteed, ahead }, breakeven, breakevenGuaranteed, wholeReturn, wholeReturnGuaranteed, verdict: "term"|"whole"|"close" }`.

## Formulas
Premiums are paid at the start of each year; the difference is invested the same day (annuity due).
- Difference = whole-life premium - term premium, a year.
- Side fund after t years = fv(r, t, difference, 0, due) (`core/math/finance.js`).
- Return r: entered, else the plan's mix now (stocksNow x returnStocks + (1 - stocksNow) x returnBonds), less `TAX_DRAG` 0.5% a year when the difference goes into an ordinary (taxed) account (an assumption for a broad index fund).
- Breakeven = the rate at which the side fund after the term equals the illustrated cash value: rateFor(cashValue, N, difference, 0, due). Whole life is ahead when r is below it; within `CLOSE` (0.25 points) the two are called close. The same against the guaranteed cash value.
- Whole life's own return = rateFor(cashValue, N, whole-life premium, 0, due): every premium as an investment, the cost of the insurance inside it.
- Along the way: term and invest = death benefit + side fund (while the term lasts); whole life = the death benefit.

## Edge cases
- A term premium at or above the whole-life premium: not compared (asks for a real term quote).
- An illustrated cash value below what the difference would be at -99%: any return wins for term; breakeven is null.
- Taxes on the way out and paid-up additions are not modelled (listed on the page).

## Tests
`module.test.mjs`: missing figures, the default return with and without the tax drag, a policy on file filling the figures, the side fund / breakeven / whole-life return against fv, the verdict either side of the breakeven, a term premium above the whole-life premium. The page on the fake DOM: the five boxes in sight and the three folded by key, "More details" opening for a saved figure, each headline case (term, whole, close, no breakeven) read from compute's figures, "Change the figures" opening the part and writing nothing, the status at 21 characters, S11 (after a save only The figures changes), "still needed" right above the buttons, the links' names equal to each page's title. `tests/uq-q2-term-vs-permanent.test.mjs`: one filled button in every state, no first-view structure complaint, every money figure from compute().

## Ideas / not yet
- Read the illustration (PDF or photo) with the AI and fill the form (the user clicks apply).
- Year-by-year cash values from the illustration to chart both lines; surrender charges in the early years.

## Stress test 2026-11-11 (touch and input)

- Compare holds until the four figures are in (required boxes); when a figure makes the comparison impossible (a term premium not below the whole-life premium) it says "To compare, still needed: ..." beside the button instead of "Comparison saved.". A Compare that works says the answer in its green line and brings it and "After N years" to the top of the screen (IE-3, IE-2).
