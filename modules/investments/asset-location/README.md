# Asset location  (`investments/asset-location`)

**Status:** usable (phase 7)
**Purpose:** Which investments belong in which kind of account to keep the yearly tax bill down, the drag today, and the swaps that fix it.

## Inputs
Holdings (class and value per tax bucket: taxable, pre-tax, Roth/HSA), the Federal estimate's inputs (your marginal rate and the rate on qualified dividends), yields.

## Outputs
`buckets[]` (value and class split per bucket), `dragNow`, `dragIdeal`, `saving`, `ideal` (the placement with the same mix and the same account sizes), `swaps[]` (per bucket: sell one class, buy another, the same amount, so the mix is unchanged), `score` (good/fair/poor), `marginal`, `gainsRate`, `notes`.

## Formulas
Yearly tax drag of a taxable holding = income x (ordinary share x marginal rate + qualified share x gains rate), with ordinary shares bonds 100%, cash 100%, REITs 80%, other 60%, international 15%, US stocks 10%. Ideal placement: pre-tax accounts take the least efficient classes first (bonds, cash, REITs, other), Roth takes stocks, taxable gets what is left. Cash (a settlement balance) and unclassified holdings stay where they are.

## Edge cases
One kind of account only: nothing to place, a note says so. The tax on selling in a taxable account to make a swap is not in the saving; the page says to use new money and dividends there.

## Tests
`tests/investments.test.mjs`, `module.test.mjs`, `tests/uo-o5-plain-tax-words.test.mjs`.

## Ideas / not yet
- The foreign tax credit as a bonus for international funds in taxable; state tax; growth-adjusted (Roth) placement.

## Which return it reads (round 8, batch 1 follow-up)

**(a) This household's own tax year.** It places bonds and stocks by the household's marginal rate (`taxInputs` before). Source: the same function the Federal estimate uses, `known()` in `modules/taxes/federal/known.js` (through `taxView()`), so this page and that one quote one marginal rate, one AGI and one tax. The ordinary rate is `marginalRate()` on the Federal estimate's inputs (never under 10%), the qualified-dividend rate the cost of the next 1,000 on the same return. Interest and non-qualified dividends are net investment income (IRC 1411(c)(1)(A)(i)), so both probes carry the 3.8% (equity household: 27.8% and 18.8%, as Tax-lot harvesting says). A household with no income tax is shown at the 10% floor, not 22%.

Round 8 follow-up (2026-11-07): the 10% minimum rate is shown as such when the household's income pays little or no income tax (`floored`), not as "your marginal rate".

## No holdings yet (usability review 2026-11-26, c3 fix P14)
The button is chosen by what is missing, as on Allocation (`modules/investments/holdings/first.js` `firstStep`): no
investment account, "Add an investment account ›" straight to Net worth's add form; an account but no fund, "Type your
first fund ›" to Holdings. The sentence says which: "Start with the account you invest in; then the funds inside it." or
"Your accounts are in. Now the funds inside them."

## Plain words, names kept (usability review 2026-11-26, p6-jargon and p6-us-lowercase)
- The first card is a headline and one sentence of about 25 words, from `heroFor` (view.js): "Two swaps could save about
  $155 a year in tax" / "Today you pay about $461 a year in tax on what your taxable accounts pay out; placed better, the
  same mix would cost $306." (Sam and Lee). Cases: one kind of account ("Nothing to move between accounts"), no swap or a
  tie, swaps saving under $50, and swaps worth doing. The one-kind-of-account note is not drawn twice.
- The rates and the rules of thumb wait in one shut part, "How this is worked out" (core/ui/more.js, status "12% and
  15%"). Each tax word is said plainly first; the tax form's word ("qualified") once, where the rates are.
- Kinds keep their names as written inside sentences: `inSentence` (compute.js) lowers only an ordinary first word
  ("bonds", "real estate (REITs)") and keeps "US stocks".
- An account whose holdings have no kind on file shows no "Ideal" line for them: `noKind` (compute.js) names the holding
  ("ACME has no kind yet ..."), with an outlined "Pick a kind for ACME ›" to Holdings' edit form (`?edit=<id>`).
