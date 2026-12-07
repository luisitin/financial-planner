# Pensions  (`retirement/pensions`)

**Status:** usable (phase 5)
**Purpose:** Each pension: what it pays and what inflation does to it, what it is worth over the lifetime it is likely to pay for, a lump sum against the monthly payments, and the survivor option against single life, with your own life expectancy.

## Inputs
`household.people`, `retirement.pensions`, `retirement.longevity` (sex and health for the survival curve), `assumptions.inflation` and `returnBonds`, `income` (pensions entered there are listed, edited on Income). Writes `retirement.pensions[]`: `{ id, name, personId, monthly, startAge, cola, endAge, lumpSum, jointMonthly, survivorShare }` (the projection already counts `monthly`, `startAge`, `endAge`, `cola`).

## Outputs
`compute(plan, { today })` -> `{ items[], fromIncome[], realRate, nominalRate, inflation, totalMonthly, offers[], twice[] }`; each item `{ id, name, personId, personName, monthly, startAge, cola, ageNow, startYear, endAge, atEightyFive, lifetime, lump, survivor, standsFor[] }`.
Also exported: `projectionPeople(plan)`, `incomeCount(plan, today)` -> `{ offers, twice, standsFor(pension) }`, `savedLine(d, id, added, money)`, `twiceLine(t, money)` (see "Counted once or twice" below).

## Formulas
- Payments in today's dollars (`realPayment`), as the projection treats a pension: level with a cost-of-living raise; without one, fixed in dollars from today, so divided by (1 + inflation)^(years from now). At 85: the monthly amount that way.
- Lifetime value at the start = sum over years t from the start age to the stop age (or `TO_AGE` 115) of payment_t x S(start, start + t) / (1 + real bond return)^t; S is How long to plan for's Gompertz survival for the person's sex and health, given alive at the start. Real bond return = (1 + returnBonds) / (1 + inflation) - 1.
- Lump sum: the nominal payments (rising with inflation under a COLA) weighted by survival; `impliedRate` = the rate at which their expected value equals the lump sum (bisection between -50% and 100%; +/- Infinity outside). Monthly is better when that rate is over the bond return by 0.5 point, the lump sum when under by 0.5, else close. Breakeven age = the first age at which the undiscounted payments add up to the lump sum; the chance of reaching it from the start.
- Survivor option: single life = sum of payment x S_person; joint = sum of (joint payment x S_person + joint payment x share x (1 - S_person) x S_partner) x discount, S_partner from today (the partner may die first). Better when 2% apart, else close.

## Edge cases
- No birth date: age 60 is assumed for the arithmetic.
- A pension on Income (type "pension") is counted by the projection already; it is listed, not analysed, unless added here too (the projection skips the duplicate only when it is the same pension by its rule; see below).

## Tests
`module.test.mjs`: real payments, expected value, the implied rate (and both infinities), Income's pensions listed, the county pension by hand (lifetime, breakeven age, the survivor option), a COLA pension with a stop age, a survivor option needing both figures.

## Ideas / not yet
- Pension maximisation: single life plus life insurance against the survivor option.
- The lump sum rolled into the plan as an IRA rollover (a scenario).

Review 2026-11-06 (round 7): each pension's words ("You: $1,200 a month from 65", "by your 85th birthday", "the years you are likely to live", "For your spouse after you die", "while you live") say you/your for the unnamed first adult ("Me"), with the verb to match; typed names read as before (core/words.js). Words only.

## Stress test 2026-11-11 (claude-e, wave 2)
- The monthly amount is required (RC-2: a pension with a name and no amount was saved as $0).

## First view (usability review 2026-11-26, p8-pension-form-first)

- Nobody in the plan: the hero "Pensions", "A pension is paid to a person in your home, so start there." and one filled
  "Add who is in your home first ›" (since the fix round "Add the people in your home ›"); no form (its "Whose" list would be empty).
- With people: the add form shows four boxes, the name, whose, the monthly amount and the age it starts; rises with prices,
  stops at age, the lump sum, the survivor amount and the survivor's share are under the kit's "More details (optional)".
  The age it starts is 65, or the person's age now when they are past 65 (a pension already paid).
- The heading is "Pensions" (was "A pension").

Fix round (c3 P9, P18): with people and no pension the hero is one line ("Type the monthly amount from the pension's yearly
statement; the plan counts it from the age it starts."), so "Add pension" is on the first screen; the fold is named for what
it holds, "Lump sum, survivor and raises (optional)"; with nobody in the plan the button is "Add the people in your home ›",
the label every page uses.

## Remove with Undo (usability batch ue, track e1, 2026-11-26)
Remove goes at once (no pop-up): "Lee's state pension removed." with one Undo.

## Counted once or twice (usability batch ul, track l1, 2026-11-26: p8-pension-double-count, p8-add-feedback-position)
The rule is the projection's, imported, never repeated: `incomePensions(plan, people, pensions, today)` from
`retirement/projection/compute.js` leaves out an Income page pension when a pension here is for the same person and has the
same name (case and spaces aside) or a yearly amount within $12. `projectionPeople(plan)` hands it the projection's own
people (adults with a birth date, the first adult first: `buildInputs(plan).people`; tested equal).
- `offers`: the Income page pensions the plan counts from there, with person, name, monthly (yearly / 12, to the cent), start
  age (clamped 40-80, the form's limits) and whether it rises with prices. With no pension here the hero says "Already
  counted from the Income page: Sam's pension ($1,500 a month). To see its choices, tap Fill in Sam's pension, then Add
  pension: it is still counted once." and one outlined button per offer, "Fill in Sam's pension", fills the four boxes
  (and the raise box); nothing is written until "Add pension".
- `standsFor` (per item): the Income page pensions left out because of this one = incomePensions with no pensions here
  minus incomePensions with this one alone (repeats counted).
- `twice`: per person with a pension here (monthly > 0, no person = the projection's first adult) and one still counted from
  the Income page: both lists, the count, and `yearly` = the monthly amounts here x 12 + the Income page yearly amounts.
- After an add or a save the green line is drawn right under that pension's title, with one Undo, and the page brings the
  title and the line into view: "County plan added: $1,800 a month from 65." plus "It stands in for Sam's pension on the
  Income page, so the plan counts this pension once." or "The plan now counts two pensions for Sam, this one and Sam's
  pension from the Income page: $39,600 a year together. If they are one pension, tap Edit and give this one the same name,
  Sam's pension." After Undo: "County plan is off the list again." (an add) or "County plan is back as it was." (a save).
- While `twice` holds a person, an amber line in the totals card: "The plan counts two pensions for Sam: County plan here
  ($1,800 a month) and Sam's pension from the Income page ($1,500 a month), $39,600 a year together. If they are one
  pension, tap Edit on County plan and give it the same name, Sam's pension." Different people, or none on the Income
  page: nothing extra. Tests: `tests/ul-l1-pensions.test.mjs`, and one in `module.test.mjs`.

## The Income page's pension in one tap; the worth line in plain words (usability batch uv, track v5, 2026-11-26)
Findings p8-pensions-income-note, p8-pension-add-ok, kit j59 item 3 and j85 item 4.
- **First card, nothing saved here, one pension on the Income page** (the retired couple): h1 "Pensions" (kept, logged "Pensions:
  people first"), the lede `incomeLede(d, money)`: "Sam's pension ($1,500 a month) is already counted from Income. To see its
  choices, tap Fill in Sam's pension." (19 words; it was 46 words explaining two taps), then the outlined "Fill in Sam's pension".
  Once the fill is in the form, a muted line directly under the form's "Add pension": "Added as filled in, it is still counted
  once." (only while a prefill from Income is in the form, never while editing). Several pensions on Income, or none to offer,
  keep the earlier lede and muted sentence. With nothing on Income the lede is "Type the monthly amount ...", as before; with
  pensions saved the first card is the two tiles, as before.
- **Worth line:** "The payments over the years Sam is likely to live, in today's dollars: what a lump sum would need to be to pay
  the same." The rate is no longer said on screen ("discounted at what safe bonds earn above inflation" was jargon). It is
  compute's `realRate` = (1 + `assumptions.returnBonds`, 4% by default) / (1 + `assumptions.inflation`, 3%) - 1, about 1.0%, and
  `lifetime` = the sum over the years from the start of payment_t x survival_t / (1 + realRate)^t (Formulas above).
- **More on this** is `links()` of core/ui/more.js: "Will the money last?" and "How long might we live?" ("How long might I
  live?" for one adult) / "How long to plan for". Never this page.
- Tests: tests/uv-v5-medicare-pensions.test.mjs; the S11 test in module.test.mjs (a save redraws the pension, "More on this" and
  every fold as they were).
