# Long-term care  (`insurance/ltc`)

**Status:** usable (phase 8)
**Purpose:** The odds you will need care in later life, what it costs, and whether your plan could pay for it itself (self-insure) or a long-term care policy would help.

## Inputs
`household`, `accounts`, `income`, `retirement` (the plan; `retirement.longevity[personId].sex` for the average years and the chance of reaching the age), `assumptions`, `insurance.policies` (kind `ltc`), `insurance.ltc` (the care to plan for). Writes `insurance.ltc = { care, startAge, years, costFactor }` and three optional fields on an ltc policy: `waitDays`, `benefitYears`, `inflationProtected`. Heavy: about twenty plan runs per adult.

## Outputs
`compute(plan, { today })` -> `{ ready, missing, primary, settings, care: { key, label, short, yearly }, base: { success, failAge, endReal }, people[] }`; each adult:
`{ id, name, age, sex, startAge, fromYear, years, reachChance, costYearly, costTotal, self: { success, failAge, failYear, endReal }, maxYears, shortToday, policy, withPolicy }`.

## Data
| care | a year | basis |
|---|---|---|
| Nursing home, private room | $129,575 | $355 a day |
| Nursing home, shared room | $114,975 | $315 a day |
| Assisted living | $74,400 | $6,200 a month, one bedroom |
| Caregiver at home | $80,080 | $35 an hour, 44 hours a week, 52 weeks (the survey's "non-medical caregiver", which now includes home health aides) |
| Adult day care | $24,700 | $95 a day, 5 days a week, 52 weeks |
National medians, CareScout / Genworth Cost of Care Survey 2025 (collected July to November 2025, released March 2, 2026: investor.genworth.com press release 1054, read 2026-10-31). Update `CARE` and `COST_YEAR` each spring.

Odds: "almost 70%" of people turning 65 will need some long-term care; women for 3.7 years on average, men for 2.2 (US Administration for Community Living, "How much care will you need?"; acl.gov was not reachable from the build session, so the figures were read from reports quoting it).

## Formulas
- Settings: care `nursing`, from 85, cost factor 100%; years = the stored value, else the average for the person's sex (3.7 / 2.2), else 3.
- Care starts at max(today's age, min(start age, max(retirement age, plan end age - ceil(years) + 1))), so it fits inside the plan.
- Care events (`careEvents`): each year from the start, cost = yearly cost x cost factor x the share of the year (the last one partial), in today's dollars, out of savings on top of normal spending (the engine's `events`).
- A policy pays after its waiting period (`waitDays`, 90 when not given; the first year loses waitDays / 365), up to the monthly benefit x 12 x the covered share, until its pool (monthly x 12 x `benefitYears`, 3 when not given) is spent. Without `inflationProtected` the benefit is a fixed dollar amount: in today's dollars it is divided by (1 + inflation)^(year - this year), the pool likewise.
- Premiums: the policy's yearly premium, level in dollars, out of savings every year from now until care starts (divided by (1 + inflation)^years in today's dollars). `withPolicy` = the care less what the policy pays, plus the premiums: what keeping the policy does to the plan. `premiumsToStart` is their sum in today's dollars.
- Most years the plan can carry (`maxYears`): the largest years of this care (to 0.05, up to `MAX_YEARS` 15) with which the plan still lasts (goal-seek `largestWhere`); null when the plan fails without care.
- Short today (`shortToday`): when the plan cannot pay for the care, the smallest lump sum added to savings today with which it can (goal-seek `smallestWhere`, rounded up to $1,000).
- Chance of reaching the start age: `retirement/longevity` `survival(age, startAge, { sex, health })`.

## Edge cases
- The plan fails without care: the page says to fix that first; no years or lump sum are worked out.
- Care costs rise faster than prices over time; the plan keeps them level in today's dollars (a known understatement).
- Medicaid (once savings are nearly gone, about $2,000 in most states) and partnership policies are mentioned, not modelled.

## Tests
`module.test.mjs`: the medians, the settings and their defaults, care events with and without a policy (wait, pool, the plan's end), the inflation erosion, not ready, the family (costs, the most years, the policy against its premiums, an inflation rider), care the plan cannot pay for.

## Ideas / not yet
- State costs from the survey's tables; care costs growing faster than inflation.
- Hybrid life / long-term care policies; a couple's shared-care rider.
- Both partners needing care, one after the other.

Review 2026-11-06 (round 7): "If you needed care" and "the money would run out when you are 83" say you for the unnamed first adult ("Me"), "your spouse" for the setup's "My spouse", with the verb to match; typed names read as before (core/words.js). Words only (view): no figure or rule changed.
Final check (2026-11-07): the list of what the plan still needs uses the words every page uses (`core/words.js` `needItem`: "a birth date on the People page", "what you will spend in retirement (on the Expenses page, or on the Will the money last? page)"). Test in `tests/wording-verify.test.mjs`.

## Nothing saved yet: "we can't say" (whole-app sweep x3, 2026-11-16; tests `tests/sweep-x3.test.mjs`)
For a plan with nothing saved for retirement and nothing going in, Will the money last? says "We don't know yet"; this page said
"The plan runs short even without care ... the money would run out when Riley is 65" on the same plan (Riley, 24, an empty Work
401(k)). `compute` now adds `unknown: { nothingSaved }` (retirement/projection `retirementUnknown`, that page's own rule) only
when that holds. Each person's card then keeps what care would cost and the chance of reaching that age, and says, in place of
the verdict, the projection's sentence with this page's question ("whether your savings could pay for care", `UNKNOWN_WHAT`);
the first card has the one filled link, "Add what you own ›". For every other plan the result is the same as before (absent
field; the invariance test compares it with ce79d70 over the invented households).

## The answer first (usability review 2026-11-26, p10-04, p10-15, p10-16; tests `tests/uk-k2-answer-first.test.mjs`, `module.test.mjs` "S11", "answerOf")
The page opened with "Care in later life", the odds and the cost table; the verdict sat about 1,700 px down. Now, as Life
insurance needs does, it opens with the household's verdict from `answerOf(d)` (compute.js, read from compute's own output;
`pays` is the plan with the adult's policy in it when there is one, `withPolicy`, else on savings alone, `self`):
- every adult's care paid: "Your plan could pay for 3 years of care for either of you" (one adult: without "for either of
  you"), one line each with what the care would cost (`costTotal`) and the years the savings could carry (`maxYears`, to the
  half year; "15 years or more" at `MAX_YEARS`), or what a policy on file pays (`policy.paysTotal`); filled "Change the care to
  plan for" opens "Set my own numbers" in place (opening it writes nothing);
- someone's care would make the money run out: "Care for Ana would make the money run out" / "Care for either of you ..." /
  one adult "12 years of care would make the money run out", each line with the cost and `shortToday` (or, with a policy, the
  age the money runs out even so); filled "Add a care policy you have" (Policies), or "Will the money last?" when everyone
  short already has one;
- the plan runs short without care: "Your plan runs short even without care", the age from `base.failAge`, filled "Will the
  money last?"; nothing saved for retirement: the question "Could your savings pay for care?" with the projection's own
  sentence and "Add what you own ›"; too little in the plan: the question, the list of what to add, "Will the money last?";
- while the answer is worked out (`computeRemote`) and when it could not be: the question, with "Running your plan with years
  of care in it..." or the error, never a verdict.
Below the answer, shut parts of core/ui/more.js: "If Ana needed care" for each adult (the two tiles, the verdict sentence, a
policy on file and its terms as a heading and a form, no fold inside a fold), "What care costs" (the odds, the cost table and
the sources) and "Set my own numbers" (the care to plan for, which was the hand-written "The care to plan for"). No figure
changed: compute's output is the same; `answerOf` is an addition.

## The headline is what the savings carry (batch va, track a5, 2026-12-08; review p10-07, p10-14, kit j50)
First view only: no figure moved (compute.js untouched). Tests: `tests/va-a5-life-ltc.test.mjs`, `tests/uk-k2-answer-first.test.mjs`.
- Everyone's care paid and no policy paying for anyone (`answerOf(d).people[i].byPolicy` all false): the headline is the
  capacity, compute's `maxYears` (to the half year, "15 years or more" at `MAX_YEARS`): "Your savings could pay for about
  5½ years of care for either of you" when the words are the same for both (one adult: without "for either of you"), else
  "Your savings could pay for up to about 5 years of care for Ana, up to about 4½ years for Bo". It said "Your plan could
  pay for 3 years of care", the years the page assumes, while the next line said 5. With a policy paying for someone the
  headline is the years counted, as before.
- A couple: the adults whose care the plan carries are a records list, one row each: the name, "about $389,000"
  (`costTotal`), and under it "3 years of a nursing home from 85 · the plan still lasts" ("the policy and the plan still last"
  with a policy on file). An adult who is short keeps the whole sentence, in amber under the list, with `shortToday` ("about
  $X more saved today would pay for it, or a long-term care policy"). One adult keeps the sentence.
- Rounding: the first card's "about" figures (`costTotal`, `shortToday`, `policy.paysTotal`) to the nearest $1,000; the parts
  keep $10.
- A policy with no name on file reads "your care policy" ("even with your care policy paying about $32,000 of it"); it read
  "even with  paying".
- "Counted: 3 years of a nursing home from 85, at today's prices, for one of you at a time." moved word for word into "Set
  my own numbers" (still "from age 85" on its row), the boxes that set it.
- "More on this" is `links()`: "What policies do you have?" (Policies) and "How long might we live?" (How long to plan for);
  it was a card of two buttons drawn by hand.
- Too little in the plan: "It needs these first:" over the list (was "Your plan needs the basics first:").
