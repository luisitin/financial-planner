# How long to plan for  (`retirement/longevity`)

**Status:** usable (phase 5)
**Purpose:** The chance of reaching each age, for each of you and for at least one of a couple, and the age the plan should run to.

## Inputs
`household` (adults, birth dates), `retirement.longevity[personId]` = `{ sex, health }`. Writes the same.

## Outputs
`people[]` (age, expectancy, chances at 80/85/90/95/100, `planTo` = the age where the chance drops under 10%, `currentPlanEnd`), `either` (a couple: the chance at least one is alive; `planTo`), `suggestion`.

## Formulas
A Gompertz mortality law S(t | x) = exp(-e^((x-m)/b) (e^((t-x)/b) - 1)) with modal age m and dispersion b fitted to approximate the Social Security Administration's 2021 period life tables: men m = 84, b = 10.5; women m = 88, b = 9.5; unsaid m = 86, b = 10. "Better" health shifts m by +3 years, "worse" by -4. Life expectancy = the sum of the survival curve. Couple: 1 - (1 - S_a)(1 - S_b), on the first person's age clock. An approximation: the exact SSA table (vendor fetch failed with a 403) is a planned improvement.

## Tests
`tests/retirement-pages.test.mjs`: monotonic curve, sex and health shifts, expectancy and 90th-percentile ages in the expected ranges, the couple.

## Independent formula answer key

`tests/golden/retirement/longevity.csv` contains800 invented examples, replayed
by `tests/golden-retirement.test.mjs`. Its specification and exact flat CSV
layout are in `tests/golden/retirement/briefs/longevity.md`; reproduce it with
`python tools/golden_retirement/longevity.py`. The generator does not import or
execute application code. Each of eight formula/rule groups has60 grid,30 edge
and10 extreme cases. Every tenth row has a separately asserted derivation.

The model's84/88/86 modal ages,10.5/9.5/10 dispersions and+3/-4 health shifts
come from the modeling assumptions stated above. They are **not published SSA
coefficients**. [SSA's period table](https://www.ssa.gov/oact/STATS/table4c6.html)
explains life expectancy as average remaining years at an exact age; its current
page is2023 data. We preserve the original documented approximate fit rather
than claiming the current table validates its coefficients.

The oracle independently uses cumulative hazard H(t)=exp((t-m)/b) and
S(x,t)=exp(H(x)-H(t)). Solving S=p gives the threshold
`ceil(m+b*ln(exp((x-m)/b)-ln(p)))`. Reached ages have survival one. The couple
rule is inclusion-exclusion, `S_a+S_b-S_a*S_b`, with an independence assumption
and ages labeled on the first adult's clock. Input birthdays use ordinary whole
calendar years; February29 birthdays advance March1 in a nonleap year.

The original README did not specify how its survival "sum" was sampled. The
answer key discloses the numerical contract: one-year midpoint
rectangles, summed until the survival left is negligible (the Gompertz law has
no maximum age; the key evaluates to age 200); expected age is current age plus that remaining-year
sum. It checks that sum a second way using weighted survival decrements plus
the surviving tail. This is a numerical approximation, not an SSA table value.
Probability and decimal-year expectations have six decimal places; ages and
calendar years are integers. No dollar arithmetic occurs here.

Fixed 2026-10-30 (F-030): the searches no longer stop at age 120 or after 70
calendar years. `ageAtSurvival` walks on until the chance falls to the target,
`lifeExpectancy` sums the curve until what is left is negligible, and the couple's
"at least one alive" search runs until it crosses 10%; 300 years is only a guard.
The age200 endpoint used for the unbounded midpoint checks has a tail below half
the last stored decimal, as bounded in the brief.

Review 2026-11-06 (round 7): the suggestion ("(your age)"), the couple card ("At least one of you and your spouse", "Someone still here when you would be 80", "on your clock") and the saved note ("Your details saved.") say you/your for the unnamed first adult ("Me"); typed names read as before (core/words.js). Test: "Review 2026-11-06 (round 7): the couple's age is 'your age' ...".

## Stress test 2026-11-11 (claude-e, wave 2)
- **Choices are used at once** (RC-5): Sex and Health save on change, with the green line; the Save button is gone.
- **The advice as a button** (RC-6): compute's `apply` gives the "Plan to age" values that make the plan run to the suggested year.
  One adult: their own 1 in 10 age. A couple: the year the chance that either is alive drops under 1 in 10; the adult whose age ends
  the plan is set to their age that year, and any other adult ending later comes down to it (the other keeps theirs, so their own
  income is not counted into an age nobody suggested). The button writes `household.people[].lifeExpectancy`, the People page's box;
  "Change ages on People ›" beside it.
- One adult has its own "Change the age on People ›" button beside the suggestion (a review of the above).

## One true sentence first (usability batch uf, track f3, 2026-11-30)
p7-longevity-contradict: "about 100 (Ruth's age)" read as Ruth's own 1 in 10 age (96), and each card said "the plan runs to"
a different age. The lede is now `planWords(d, plan, today)` (view.js), from compute()'s figures (unchanged): a couple "Plan
for the money to last until Ruth would be about 100, in 2054: by then the chance that either of you is still alive is 1 in
10 or less."; one adult "Plan to about 95, in 2097: by then the chance of still being alive is 1 in 10 or less." The plan's
end is said once under it, with how far it is from that year ("Your plan runs to 2062 now, 2 years short of that.": the
latest year an adult's Plan to age ends it; "past that" when it runs longer), and the one tap that follows the advice
("Plan to 2064 instead of 2062", filled) stands right under it in the first card (fix P8: it sat three screens down,
outlined, after the cards); "Change ages on People ›" stays at the bottom. The cards' "1 in 10 reach" tile has no caption
(fix P14: "one in ten live this long" repeated its label), and the source line says "pick your health below" only when a
person is listed. compute()'s `suggestion` string is no longer drawn.
Tests: tests/uf-f3-sentences.test.mjs (the age, year and chance against compute for every invented household; the button
in the first card, filled, and the gap's words against compute).

## The couple's answer first (usability batch um, m6, 2026-12-06)
p7-longevity-jargon-length: a card per person (two tiles, five bars, "Sex: not said", "Health") stood before "At least one of
Pat and Lee", the figure the plan uses. Now a couple reads the hero (answer, plan end, the filled "Plan to 2064 instead of
2062", kept as design log uf-f3 item 3 set it), then "At least one of you", then "Each of you": one shut part per adult
(core/ui/more.js, kind "item", title "Pat, 61", status "1 in 10 reach 95"; opening writes nothing). One adult sees their card
at once. The tile is "Average lifespan / half live longer than this"; sex ("not given", female, male) and health sit under one
quiet line on why they matter. A choice saves at once and the green line, in that person's card or part (which stays open),
names the page's answer worked from the plan as saved: `savedWords(before, after, id, what, label)` ("Saved: Lee's health is
better than most. The page now suggests planning to 2065 (it said 2064)."). When the hero has no button, "Change ages on
People ›" is the filled one. Exports added: `savedWords`, `SEX_CHOICES`, `HEALTH_CHOICES` (tests/um-m6-answer-first.test.mjs,
module.test.mjs "um-m6"). compute.js is unchanged.

## Each row "At 80", the save said back, a way on (usability batch uz, z8, job j142)
p7-long-repeat: "Someone still here when Ana would be 80" repeated five times, each wrapping. The card "At least one of you"
now opens with one muted line, "The chance that at least one of you is still alive, by Ana's age. From US life tables, not a
prediction about you." (`eitherLead(first)` and `SOURCE_SHORT`), and its rows read "At 80" ... "At 100" with the percent and
the bar. One adult keeps "Reaching 80" and their card opens with `SOURCE_SHORT`; the empty plan shows it under "Add birth
dates on People" and its lede is "Plans usually run to 95; this page shows the chance of reaching each age once the adults
have birth dates on People." The full source, "From the Social Security Administration's life tables for the whole US. Not
a prediction about you." (`SOURCE_FULL`), sits in each adult's card or part after the bars. It left the hero (first-view
check S19: the hero was up to 53 words; family stays at 42, the lede and end line pinned by tests/uf-f3-sentences.test.mjs).
p7-long-notice: the green line after "Plan to 2064 instead of 2062" says the answer as it now stands, `appliedWords(d)`:
"Saved: your plan now runs to 2064, when Pat would be 97. Will the money last? now checks to that year." (one adult: "Saved:
your plan now runs to age 97, in 2077. Will the money last? now checks to that age."), with Undo (`ui.undoable`: each Plan to
age goes back, an absent one stays absent; then "Back to 2062, as your plan had it."). It no longer names "Plan to age on
People". The page ends with "More on this": "When should we start Social Security?" (When to start Social Security) and
"Will the money last?" (first-view check S17). Tests: tests/uz-z8-longevity.test.mjs, module.test.mjs "job j142".
compute.js is unchanged.
