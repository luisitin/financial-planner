# Estate tax  (`estate/estate-tax`)

**Status:** usable (phase 8)
**Purpose:** Whether the estate could owe federal (or state) estate tax: today, at each death for a couple, and at the end of the plan, and how much of the exemption is left.

## Inputs
`household` (adults, `state`), `accounts` (owners), `insurance.policies` (life cover in force), `estate.gifts` (through estate/gifting: lifetime taxable gifts), `estate.legacy.bequests` (kind `charity`), `estate.stateTax`, the retirement plan (its end balance). Writes `estate.stateTax = { exemption, rate }`.

## Outputs
`compute(plan, { today })` -> `{ year, exclusion, couple, people[], estateToday, lifeCover, charity, single, pair, end, headroom, state, warnings }` (see the JSDoc in compute.js).

## Formulas
- Estate today = net worth + the death benefit of every life policy in force (assumed owned by the insured, so in their estate). Per person: the accounts they own, an equal share of accounts with no owner, the life cover on them.
- Federal tax (`estateTax`) = max(0, tentativeTax(taxable estate + lifetime taxable gifts) - gift tax payable on those gifts) - tentativeTax(exemption), floored at 0 (IRC 2001(b)(1)-(2), 2010(a), (d)). Gift tax payable (`giftTaxOn`) = max(0, tentativeTax(gifts) - tentativeTax(the giver's exemption)), at today's rates (2001(g)): 0 until the gifts pass the exemption; tentativeTax is the IRC 2001(c) schedule (`estate/gifting/data/transfer-tax.js`). Taxable estate = estate - charitable bequests. Exemption: $15,000,000 in 2026.
- One person: that tax on today's estate.
- A couple: the first death owes nothing (the unlimited marital deduction, IRC 2056, for a US-citizen spouse); the unused exemption (DSUE = exemption - that person's taxable gifts) can pass to the survivor if a return is filed (portability, IRC 2010(c)(4)-(5)). Second death: who dies first is not known, so both orders are worked: the whole estate, the survivor's own gifts added back and their gift tax subtracted, against the exemption + the first to die's DSUE (with portability) or the exemption alone (without), IRC 2001(b), 2010(c)(2) and (4). The costlier order is shown, with and without portability (on a tie, the one carrying the smaller DSUE). With portability the two orders usually cost the same: 40% x (estate + both people's gifts - 2 exemptions).
- End of the plan: the projection's end balance (today's dollars) + homes, vehicles and other assets it does not spend + whole-life death benefits, against one or two exemptions (no gifts, charity off). The exemption is indexed for inflation from 2027, so today's dollars compare like with like.
- State: the household's state in `STATE_ESTATE_TAX` or `STATE_INHERITANCE_TAX` (2026). With an exemption and top rate entered: at most rate x (estate - charity - exemption), flagged as an upper bound (states use graduated rates; most have no portability).
- Warning (couples): when the headroom is less than one exemption, file Form 706 at the first death to keep the unused exemption.

## Edge cases
- Life insurance held in an irrevocable trust is outside the estate: the page mentions it, it is not modelled.
- Non-citizen spouses (no unlimited marital deduction), state portability and the state tables themselves are not modelled.
- Gift tax paid on gifts in the last three years before death is added back to the estate (IRC 2035(b)); the page values the estate today and does not add it. It matters only once lifetime gifts pass the exemption.
- Checked against `tools/golden_estate` (`tests/golden-estate.test.mjs`): 1,000 schedule rows, 1,500 estates and 1,000 gift plans worked from the statute and the IRS figures without reading this code.

## Tests
`module.test.mjs`: the tax at and over the exemption with gifts, an empty plan, the family (shares, life cover, both deaths, the end of the plan), a large estate with and without portability and with gifts, charity and a state with its own tax, an inheritance-tax state.

## Ideas / not yet
- State tables (exemptions and graduated rates) once a reliable yearly source is in reach.
- The estate year by year along the plan, with the exemption growing.

Review 2026-11-06 (round 7): "Gifts already count" says "you have $X left", "your spouse has $X left" for the unnamed first adult ("Me") and the setup's "My spouse"; typed names read as before (core/words.js). Words only (view).

## Stress test 2026-11-11 (touch and input)

- With nothing owned on file (no accounts and no estate), the page opens on a short intro and one filled "Add what you own" (Net worth) instead of "$0 Your estate today" and a verdict; "People" in the state line is a link (x-4).

## The answer first (usability review 2026-11-26, p10-04, p10-14, p10-15, p10-16; tests `tests/uk-k2-answer-first.test.mjs`, `module.test.mjs` "S11", "answerOf")
The page opened with a legal paragraph, the tiles "Your estate today" and "Room under the exemption $29,712,900", and its answer
in small grey text. Now a hero gives the verdict from `answerOf(d, { owned })` (compute.js: `clear` with more than half of the
exemption unused, `close` with half or less, `owes` when the federal tax at today's values is above zero, `empty` with nothing
owned on file): "Federal estate tax is very unlikely to touch your estate", "Under the federal estate tax limit, but close" or
"Your estate could owe federal estate tax"; two tiles a person can use, "Your estate today" and "Tax starts at $30,000,000 for a
couple who keep both exemptions" ($15,000,000 for one person), or "Tax owed today" when there is tax; one sentence; one filled
button, "Check my beneficiaries ›" (or "Gifts while you are alive ›" when there is tax). The tiles stack on a phone so
"$30,000,000" never wraps at a comma. The couple's two deaths and the end of the plan are shut parts (items); the law and the
working ("How the tax is worked out", a hand-written fold) are "How this is worked out". The state card stays in sight. No
figure changed; `answerOf` is an addition.
