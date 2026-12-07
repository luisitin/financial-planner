# Cash-value model  (`insurance/cash-value`)

**Status:** usable (phase 8)
**Purpose:** A whole or universal life policy you already own, as an investment: the return it has earned on the premiums so far, what cashing it in would leave after tax, the return from here if you keep paying, and keeping it against cashing in, buying term for the same cover and investing the rest.

## Inputs
`insurance.policies` (kind `whole`: premium, period, benefit, cash value), `retirement.taxRate` (the tax on a gain), `assumptions` and `retirement.stocksNow` (the return on the alternative, via term-vs-permanent's `planReturn` less its `TAX_DRAG`). Writes six optional fields on a whole-life policy: `yearsPaid`, `surrenderValue`, `basis`, `laterYears`, `cashValueLater`, `termQuote`.

## Outputs
`compute(plan)` -> `{ items[], count, returnRate, taxRate }`; each item `{ id, name, personName, benefit, premiumYearly, cashValue, yearsPaid, surrender, basis, gain, tax, netCash, pastReturn, laterYears, cashValueLater, termQuote, keepReturn, altValue, breakeven, verdict: "cash-in"|"keep"|"close"|null, missing[] }`.

## Formulas
Premiums at the start of each year (annuity due); `rateFor` and `fv` from `core/math/finance.js`.
- Surrender = the entered surrender value, else the cash value. Basis = the entered premiums paid, else premium a year x years paid. Gain = surrender - basis; tax on cashing in = max(0, gain) x the plan's tax rate (`DEFAULT_TAX_RATE` 22% without one): a gain on surrender is ordinary income (IRC 72(e)). Net cash = surrender - tax.
- Return so far = rateFor(surrender, years paid, premium, 0, due).
- Return from here (keep) = rateFor(illustrated cash value in L years, L, premium, surrender, due): the surrender value you leave in plus the premiums still to come, to the in-force illustration's projected value.
- Cash in instead: net cash invested now plus (premium - term quote) a year, at the plan's return less the tax drag: fv(r, L, premium - term, net cash, due). Breakeven = the rate at which that equals the illustrated value; cash in wins when r > breakeven + 0.25 points, keep when r < breakeven - 0.25.

## Edge cases
- No years paid: no return so far. No illustration or no term quote: no verdict; the page lists what to ask for.
- A term quote of 0 means the cover is no longer needed: all of the premium is invested.
- Death benefit differences along the way, policy loans and the tax-free death benefit are not modelled; the page warns never to cancel before new cover is in force and names the 1035 exchange.

## Tests
`module.test.mjs`: no policy, the return so far and cashing in at a loss, the return from here, keep or cash in against the breakeven, the tax on a gain (with and without the plan's rate), missing figures and defaults.

## Ideas / not yet
- Universal life: cost of insurance rising with age, the chance it lapses; policy loans.
- Read the in-force illustration with the AI (the user clicks apply).

## The years paid first, the figures shut (usability review 2026-11-26, batch um m2: p10-09, p10-11, p10-15)
- No "?" tile: while the years paid are missing, the card shows (before batch ux x2) "Cash in today" alone, the sentence "Tell us how many years
  you have paid premiums, and this shows what the policy has earned a year on them.", one box "How many years have you paid
  premiums?" and the filled "See what it has earned" (it saves `yearsPaid` alone). With the years, "Earned so far" is a tile
  as before.
- The comparison's boxes are a shut part drawn by core/ui/more.js (kind "figures", title "The figures", status "not set yet"
  or "N set by you"; drawn open once after its Save), in place of the hand-written fold "From the statement and the
  illustration" that opened itself. The years paid join them once given. While the comparison waits, the first policy's one
  filled button "Compare keeping it with cashing in" opens the part (opening writes nothing).
- Plain words with where to find them: "What the insurer would pay if you canceled today" (the "surrender value" on your
  yearly statement), "Cash value then, from the insurer's projection" (ask the insurer for an "in-force illustration", a
  projection of this policy's values from today).
- The page ends with "More on this" (`links`): "Is the coverage still needed?" Life insurance needs, "Would term or permanent
  suit you better?" Term vs permanent; with no policy the hero keeps the one filled "Add the policy" and the outlined
  "Thinking of buying one?" is that second row.
- `compute` adds `missingKeys` per item (the field each `missing` text is about). Tests: S11 and "opening writes nothing" in
  `module.test.mjs`; the words in `tests/um-m2-insurance.test.mjs`. The page's name is the owner's to change.

## The answer in words, the workings one tap away (usability review 2026-11-26, batch ux x2: p10-01, p10-04, p10-09)
No tiles. Each policy's card opens on a headline and a lede in words, built by `headlineOf(x, money, pct)` and
`ledeOf(x, money, pct)` (pure exports of `view.js`, from compute's item fields; no new math). The first policy's card is the
page's hero (h1); a later policy's card has the same shape with an h2, and its buttons are outlined.
- No policy: "Is your whole-life policy worth keeping?" / "Add it on Policies with the cash value from its latest statement,
  and this page shows what it has earned and whether to keep it." and the filled "Add the policy" to
  `#/insurance/policies?add=whole` (the add form opens on whole life).
- Years missing: "<name>: cashing in today would pay about $X, before any tax" (net cash is the surrender value before tax
  while the premiums paid are unknown); with a typed "Premiums paid in total": "<name>: about $X if you cashed it in today,
  after tax"; no cash value: "<name>: no cash value on file yet". Lede: "Tell us how many years ...", the box, the filled
  "See what it has earned".
- Earned known, no verdict: "<name> has earned about X% a year" (or, for a loss, "<name>: cashing in would pay less than the
  premiums paid") / "Cashing it in today would give you $N after about $T of tax, for $B paid over Y years. To compare it
  with cashing in, add 2 figures from the insurer." and the filled "Compare keeping it with cashing in" (opens "The figures").
- Years known, no return: the cash-in headline; lede "To see what it has earned, it needs what it costs (on Policies) and its
  cash value."
- Verdict: the verdict sentence as the headline (with several policies it starts "<name>: "); "It has earned about X% a year so far; cashing in today would give you $N."
  ("made a loss of about X% a year" when negative); the warning never to cancel first stays in sight in the same card;
  the filled "Change the figures" opens "The figures" (writes nothing).
- The paragraphs "If you keep paying ... is a return of ..." and "The other way, ... comes to about ..." moved word for word
  into one shut item part per policy, "How this is worked out" (several policies: "<name>: how it is worked out"), after
  "The figures". The step no longer names "The figures" as a place.
- Formulas unchanged (compute's): the return so far is rateFor on the premiums; net cash = surrender less tax on the gain.
- Tests: `tests/ux-x2-cash-value.test.mjs` (every state, the first card at most 40 words, one filled button, no tile, the
  moved paragraphs); `module.test.mjs` (opening the workings or tapping "Change the figures" writes nothing).
