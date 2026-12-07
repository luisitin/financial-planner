# Expected inheritance  (`estate/inheritance`)

**Status:** usable (phase 8)
**Purpose:** An inheritance you might receive, as a what-if beside the plan (never inside it): what arrives after tax and costs, what it would change if it came, and if it came half as large or ten years later.

## Inputs
`estate.inheritance`, the retirement plan (`buildInputs`, `project`, `affordableSpending`). Writes `estate.inheritance = { items: [{ id, from, amount (today's dollars), year, kind: "cash"|"home"|"ira"|"roth", notes, pastRbd?, fromBirthYear?, heirId? }] }` (the last three only from an inherited IRA's part, see "Emptying it within 10 years"). Heavy: five plan runs, each with the affordable-spending search.

## Outputs
`compute(plan, { today })` -> `{ ready, missing, items[] (with kindLabel, net), total, net, taxRate, base, withIt, half, later, spendingMonthly, extraMonthly, endGain }`; each run `{ success, failYear, endReal, affordableMonthly }`.

## Formulas
- What arrives (`netOf`): cash and Roth money whole; a traditional IRA or 401(k) x (1 - the plan's flat tax rate) (inherited from a non-spouse after 2019 it must be emptied within ten years, SECURE Act, and each withdrawal is income); a house x (1 - 6% selling costs), with no gains tax on the value stepped up at death (IRC 1014).
- Each item enters the plan's engine as money into savings (a negative event) in its year (not before this year; never after the plan's end).
- Runs: without it (the plan), with it, half as much, every item `LATER_YEARS` (10) years later. Extra spending = with it minus without, in the affordable spending a month (the most the plan could spend in retirement and still last).

## Edge cases
- Nothing entered: only the plan's own run.
- A surviving spouse who is the only heir would have their own figure looked up again each year (26 CFR 1.401(a)(9)-5(d)(3)(iv), T.D. 10001); the yearly minimum here uses the rule for every other heir (the first figure less 1 a year), since the page is for money from outside the household, and the eligible-heir line says a spouse has other choices.
- The engine treats inherited money as taxable savings from then on; in the page's own answer an inherited IRA is still all taxed on arrival, at the flat rate. The ten years and their tax are shown beside it (next section), never inside it.

## Tests
`module.test.mjs`: what arrives per kind, nothing expected, an inheritance's effect (more left, more to spend, half and later in between), a year in the past; the rest under "Emptying it within 10 years".

## Ideas / not yet
- A chance it comes (weighted outcomes); state inheritance tax for the heir's state and relationship.
- The inherited IRA as its own bucket inside the plan's run (today the ten years are shown beside the answer, not in it).
- State income tax on the withdrawals; the required withdrawal for the year of death itself; a trust or an estate as the one that inherits (the 5-year rule).

## Stress test 2026-11-11 (touch and input)

- Add holds until an amount is typed (1 to 1,000,000,000): an empty Add was saved as $0, said "Added." and drew four result rows from it (IE-2).

## Loans in the spending figure (2026-11-11, loans lane fix round 1, money review D11)
The runs on this page spend a loan the figure holds only until its payoff, as Will the money last? does (they use the same
engine inputs). The one figure this page prints as "spending" is the figure itself, loans included; it is not lowered for the
years after a payoff. Left as it is: Inheritance compares runs, and each run has the payoff in it.

## Simple first (2026-11-13, with gap #36; docs/OPTIONAL.md)
**First view.** Nothing entered: the hero and the five-box add form. With something entered: "If it comes" (since uz z5 a hero: a headline, one sentence and two tiles; the sentence written per case in `answerSentence`: the money lasts only with it; lasts either way; runs out either way, later or in the same year), the list (six rows, then "N more inheritances" by `rest()`), "+ Add another inheritance", then "If it is smaller, or later" (four rows; after the list and its form since ur r3). One filled button (the add form's; since uz z5 with something entered, the hero's).
**One tap away**, as rows of one card: "How this is worked out" (the three rules the page used to print at its foot as "Good to know", what arrives per kind, how the ten years are worked, the sources with their read date) and one row per inherited IRA or Roth IRA. **More on this**: three questions (Long-term care, Estate tax, Bracket explorer); with an answer Long-term care is the hero's button instead (uz z5).
**After a save** the green line names the answer (`savedLine`: "Added. If it comes, you could spend about $2,660 a month more in retirement."); the first one added redraws the page from its top, so the line is drawn at the top; a save inside an IRA's part keeps that part open with its line above the form (S11 in the module test).
**Counts.** `tests/first-view.known.json`: the empty plan's words 180 -> 130 (budget 100; what is left is the hero's three sentences, the five labels and the three questions).

## Emptying it within 10 years (gap #36)
One part (kind `item`) per item of kind `ira` or `roth`, at most four (`EMPTYING_MAX`; the page holds five parts). Title "Emptying it within 10 years" for one account; several are named, "Emptying the IRA from <from>" (`partTitles`). A fifth account gets no row and a line under the card says so. Status (`emptyingSays`): the tax of the first way offered ("about $78,160 tax in all"), "no tax" for a Roth IRA, "needs your income" when no income is entered, or "N set by you". All of it is `emptying(plan, { today })` in `compute.js`, called by the view in the browser: `compute()` itself is untouched (40 runs over the 14 households, four fixture plans and the empty plan, with and without an item of every kind, gave byte-identical output against the commit before; the module test holds the rest).

**What it shows.** One sentence per case (`emptyingSentence`), then a row per way the rule allows with its federal tax in all, the tax as a share of what comes out, and (when not known) when the way applies; the line on who has other choices (`eligibleNote`); what the tax covers and that this is not tax advice; and, for an IRA, one question with Save, two more boxes under "More details (optional)".

| the person had begun required withdrawals | ways shown |
|---|---|
| yes (typed, or by their birth year) | evenly; only the yearly minimum, the rest in the last year |
| yes, and an even share is under the yearly minimum in some year (`evenShort`: an heir of about 80 or more) | only the yearly minimum (an even share would be a missed required withdrawal) |
| no | evenly; all in the last year |
| not sure (the default) | all three, the last two saying when they apply (and evenly too, when `evenShort`) |
| a Roth IRA | all in the last year; evenly (both "no tax") |

**Inputs (all optional, on the item).** `pastRbd` "yes" | "no" (absent = not sure; "Not sure" removes it); `fromBirthYear` (read only as a whole year from 1900 to this year, `bornOf`; anything else in a hand-edited file counts as not given; the item's `year` is rounded to a whole year here); `heirId` (absent = the adult marked "Me"; choosing "Me" removes it; asked only when the household has two adults).

**Formulas.** Balance B in today's dollars; k = 1..10 are the years after the year of death (`year`); Bk the balance at the start of year k, wk the withdrawal, B(k+1) = (Bk - wk) x (1 + g).
- g = (1 + s x stocks + (1 - s) x bonds) / (1 + inflation) - 1: the plan's expected return above inflation at the share of stocks it holds now (`buildInputs`; 60% and the Assumptions defaults when the plan cannot be run). Builder's choice: the mix now, not the mix in the years of the withdrawals.
- **Evenly** (`drawPlans().even`): wk = Bk / (11 - k). Year 10 takes all that is left; each year's withdrawal is the one before grown by g.
- **As required** (`drawPlans().required`, `inheritedDivisor` in `core/math/rmd.js`): wk = Bk / Lk for k = 1..9, year 10 takes the rest. Lk = the longer of the heir's figure (Single Life Table at the heir's age in the year after the death, less 1 each later year) and the owner's (the table at the owner's age in the year of death, less 1 for each year after it; only when `fromBirthYear` is set), never under 1. Not worked out when the heir has no birth date on People (the sentence says so).
- **All in the last year** (`drawPlans().last`): w10 = B x (1 + g)^9.
- **Had required withdrawals begun** (`pastRbdOf`): what was typed; else, from `fromBirthYear`, with R = the year the start age is reached (`rmdStartYear`): death after R + 1 = yes, in or before R = no, in R + 1 = not sure (the first one is due by April 1 of that year, and the page asks for years, not days). This is the IRA owner's required beginning date: "April 1 of the calendar year following the calendar year in which the individual attains the applicable age" (26 CFR 1.408-8(b)(1)(i), T.D. 10001). Someone still working at that age who was not a 5% owner of the firm could start a 401(k) later, at "the later of the calendar year in which the employee attains the applicable age or the calendar year in which the employee retires": the birth year then says "yes" too soon, which offers the yearly withdrawals (allowed anyway), and the typed answer stands above it. Not changed.
- **Tax on a year's withdrawal**: `federalTax` (core/math/tax.js) with the withdrawal added to ordinary income, minus without, at this year's tables, everything in today's dollars. The other income: this year's return as the Federal estimate holds it (`known()`) for the years before the household retires; for the years after, what the plan's own run through the brackets holds for that year (pensions, Social Security, its own withdrawals; `project` with `taxSettings({ mode: "brackets" })`, divided by that year's price level); past the plan's last year, its last year. The spec said "the household's other income from the tax projection"; that run holds no pay before retirement, so this year's return stands in for the working years (builder's choice).
- A Roth IRA: tax 0 on every row (a qualified withdrawal; the part says it holds when the person who died first put money in a Roth IRA at least five years before: the five years count from their first Roth IRA, Publication 590-B (2025), "Distributions after owner's death").
- **Two tax figures on one page.** The page's answer takes the plan's flat tax rate off an IRA in one go (`netOf`); the ten years are taxed year by year through the brackets. Each IRA's part says so with both the answer's figure and the rate (`bridgeSentence`).
- **No income entered** (`noIncome`: nothing in this year's return and nothing in the plan's retired years): the tax would be counted on this money alone and come out near $0. The shut row says "needs your income", and the part opens with one sentence saying the figures are too low and a link to Income.
- **Close in age** (`close`): the heir's birth year minus `fromBirthYear` is 10 or less. By years only, so the note says "by the birth years" (the rule goes by the dates of birth: "if an employee's date of birth is October 1, 1953, then the employee's beneficiary is not more than 10 years younger than the employee if the beneficiary was born on or before October 1, 1963", 26 CFR 1.401(a)(9)-4(e)(6), so a gap of exactly 10 birth years can be a few months over).
- **Who else has other choices** (`eligibleNote`): Publication 590-B's eligible designated beneficiaries, "the owner's surviving spouse, the owner's minor child, a disabled individual, a chronically ill individual, or any other individual who is not more than 10 years younger than the IRA owner", a minor being under 21 (1.401(a)(9)-4(e)(3): "An individual reaches the age of majority on the individual's 21st birthday"). Corrected 2026-11-14: the note said "a minor child", which a grandchild under 21 would read as theirs; it now says "a child under 21 of the person who died". "A spouse can treat it as their own" agrees with "If you inherit a traditional IRA from your spouse, you generally have the following two choices" (treat it as your own, by naming yourself the owner when you are the sole beneficiary or by rolling it over; or stay a beneficiary).
- The rows never say "what you keep": money left in longer has grown more, so two ways' totals are not the same money. They give the tax and its share of what comes out.

**Staying open.** A part saved in stays open for the rest of the visit (a module-level set, never stored): after a save in another account's part and when the page is drawn again on Back, until the person shuts it or the app is opened again. The form kit keeps "More details (optional)" the same way, so the two are open or shut together.

**Builder's choices.** Rows with their tax instead of chips (a chip would be a choice with nothing to save; every way is shown at once). One question in sight and two boxes under "More details (optional)" (the spec put all three there; a form with only a Save in sight is not a form). The parts card lists "How this is worked out" before the account rows: that is `parts()`'s fixed order. The 10-year rows are still shown to an heir who is close in age, with the note that they have other choices: the page cannot know they will use them.

**Sources (re-read at the source on 2026-11-14).** The first build (2026-11-13) could not open irs.gov and read public copies; every text below was then read at irs.gov itself, and the page's "How this is worked out" says "Read at irs.gov on November 14, 2026". ecfr.gov and federalregister.gov refuse automated reads and were not tried; the regulations were read as the Treasury printed them in the Internal Revenue Bulletin, on irs.gov.
- IRS Publication 590-B (2025) (www.irs.gov/publications/p590b, page dated 2026-04-30, and www.irs.gov/pub/irs-pdf/p590b.pdf): "10-year rule", "Payment under the 10-year rule", "Eligible designated beneficiaries", "Owner Died on or After Required Beginning Date", "Inherited from spouse", chapter 2 "Distributions After Owner's Death" and Appendix B. Quoted: "withdraw the entire balance of the IRA by December 31 of the year containing the 10th anniversary of the owner's death. For example, if the owner died in 2025, the beneficiary would have to fully distribute the IRA by December 31, 2035"; it applies to "a designated beneficiary who is not an eligible designated beneficiary, regardless of whether the owner died before reaching their required beginning date"; "If the IRA owner dies before the required beginning date and the 10-year rule applies, no distribution is required for any year before the 10th year"; on or after that date, "base your required minimum distributions for years after the year of the owner's death on the longer of: Your single life expectancy shown in Table I in Appendix B; or The owner's life expectancy", the owner's "for their age as of the owner's birthday in the year of death and reduce it by 1 for each subsequent year"; a Roth IRA: the rules apply "as though the Roth IRA owner died before their required beginning date", and a distribution is qualified after "the 5-year period beginning with the first tax year for which a contribution was made to a Roth IRA set up for the owner's benefit". All agree with the code.
- The final regulations, T.D. 10001 (Internal Revenue Bulletin 2024-33, www.irs.gov/irb/2024-33_IRB): they apply "for calendar years beginning on or after January 1, 2025"; 1.401(a)(9)-5(d)(1): "The requirement to take an annual distribution ... continues to apply for every distribution calendar year until the employee's interest is fully distributed", and with section 401(a)(9)(H) the 10-year end too ("Read together, those provisions generally require annual distributions to continue while also requiring full distribution ... by the end of the calendar year that includes the tenth anniversary"); (d)(1)(ii): "the greater of" the beneficiary's and the employee's remaining life expectancy; (d)(3)(ii) and (iii): the employee's at "the employee's birthday in the calendar year of the employee's death", the beneficiary's at "the beneficiary's birthday in the calendar year following the calendar year of the employee's death", each "reduc[ed] ... by one for each calendar year that has elapsed" (`inheritedDivisor`); the preamble: the excise tax was not assessed for yearly withdrawals missed "in 2021, 2022, 2023, or 2024" (Notices 2022-53, 2023-54 and 2024-35; Notice 2024-35 read at www.irs.gov/pub/irs-drop/n-24-35.pdf). Not said on screen.
- The Single Life Table (`SINGLE_LIFE`) and the Uniform Lifetime Table (`UNIFORM_LIFETIME`): all 121 and 49 ages compared by script with Publication 590-B (2025) Table I and Table III, with 26 CFR 1.401(a)(9)-9(b) and (c) as printed in T.D. 9930 (Internal Revenue Bulletin 2020-49, www.irs.gov/irb/2020-49_IRB), with Notice 2022-6 Appendix A (ages 72 and over) and with the Uniform Lifetime Table as republished in the proposed rule printed in Bulletin 2024-33. T.D. 10001 renamed the tables and left the figures. All agree; the module test pins every figure. A US government work and a public fact.
- Not stated as a figure on screen: the size of the excise tax on a missed withdrawal ("How this is worked out" says only that a missed required withdrawal is penalized).
- Not used: the IRS page "Required minimum distributions for IRA beneficiaries" (page dated 2025-11-16) still shows the rules from before 2020 (the 5-year rule, 70½) and is not a source for this page.

**Tests** (`module.test.mjs`): every figure of Publication 590-B (2025) Table I and Table III, with its worked figures and the 10-year example; the table (17 ages, never rising, 121 long); the divisor; evenly empties exactly in year 10; as required uses the table and ends in year 10; all in year 10; had withdrawals begun (typed, by age, the year between); the tax as with-minus-without on this year's return, and lower on a retired year's income; which ways are offered; which adult inherits; a Roth IRA gives tax 0; every sentence case; each way's row; the eligible-heir note (list, close in age, exactly 10, older heir; "a child under 21 of the person who died"); F1 an old heir is never offered a way that takes less than the yearly minimum; F2 no income; F4 a birth year out of range and a year with a fraction; the row titles, the fifth account's line, the bridge sentence with the answer's own figure; a saved part stays open (S11, two accounts, shut by the person); the answer's sentence per case and the green line; invariance (the three boxes move no figure of `compute()`, only `ira` and `roth` get a part, other kinds do not move an IRA's figures, over the 14 households, four fixtures and the empty plan); the page drawn on the stand-in DOM (first view empty and with an IRA, several accounts, S11, adding).

## How much and when are asked (smart guesses C11, 2026-11-15)
The add form's year box opened with this year + 20 typed in (the first one) or the first one's year (the next ones): a year
nobody typed, saved as the person's when they did not change it. Only the person can know when an inheritance might come, so
the box now opens empty and is required, with the words "Type about when, a rough year like 2046." (`yearMissing`: twenty
years on, a labelled example in the message, never a figure in the box); Save keeps nothing without it. The same example is
the box's help line before anything is typed, "a rough year, like 2046" (`yearHelp`; docs/CONVENTIONS.md: gray in a box means
counted, so a labelled example goes in the help line), so nobody meets it first as an error; the hero's "Nothing here changes
your other pages." went to make room (the sentence before it already says "without putting it in your plan"), so the empty
first view is a word shorter (127). The amount was already asked (required). Coverage (modules/overview/guesses/coverage.js):
both rows `ask`. The compute is unchanged: an older item saved with no year still counts as this year; its form opens with the
year box empty and not required, so its notes or amount can be changed without typing a year (one that has a year keeps it
asked: clearing it is held). Tests: module.test.mjs "C11" (the box empty and required, nothing saved without a year, saved
with one, a second one's form empty too, an older one counted as before) and "C11 r1" (the help line, an older one saved
without a year, a dated one's year held).

## Remove with Undo (usability batch ue, track e1, 2026-11-26)
"Remove it" goes at once (no pop-up): "The inheritance from Grandma ($50,000) removed." with one Undo.

## Form first (usability batch um, track m5, 2026-11-26; p10-05, p10-10, p10-15)
With nothing on file the hero is the heading and two short sentences; why not to count on it (care in later life, plans change, this page leaves it out of the plan) and "in today's dollars" wait in the shut part "Why not count on it" (id `why`, kind "item", status "plan leaves it out"). The add form asks From, About how much and About when, then the filled Add; In what form (Money or investments unless picked) and Notes wait under "More details (optional)". Tests: `tests/um-m5-estate-forms.test.mjs`.

**Usability review ur, r3 (2026-12-07).** With something on file and an answer, the order is "If it comes", then "What you
might receive" with its form (and the green line after an add or a save), then "If it is smaller, or later" (the same card,
word for word), then the parts and "More on this". The page already has up to five parts, so the cases stay a card. The
not-ready card stays before the list. No figure, word or part changed. Test: `tests/ur-r3-more-on-this.test.mjs`.

## The answer first (usability batch uz, track z5, 2026-12-07; p10-01)
With something on file and an answer (`d.ready`), "If it comes" is the hero, its headline from `inheritanceHero(d, money)` in
view.js, read from compute()'s fields (no new formula): `withIt.success` and `Math.round(extraMonthly / 10) >= 1`: "If it
comes, you could spend about <extraMonthly> a month more" (savedLine's own words); `!withIt.success`: "Even with it, the money
could run out before the plan ends"; otherwise "If it comes, it changes little". The lede is `answerSentence`. Two tiles:
"What arrives" (unchanged) and "In all, a month" (`withIt.affordableMonthly`, what the plan could spend in retirement with it);
the "+$X" tile that repeated the headline is gone. One filled button, "Could care in later life use it up? ›" to Long-term
care, and that row leaves More on this. Not ready: a hero "What would it change if it came?", the needsWords sentence, and
"Will the money last? ›" filled. The card order (If it comes, What you might receive and its form, If it is smaller, or later)
and the empty hero stay. More on this row 3 says "Bracket explorer", the menu's name. Tests: tests/uz-z5-gifting-inheritance.test.mjs.
