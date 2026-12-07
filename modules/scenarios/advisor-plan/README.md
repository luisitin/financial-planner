# Advisor's plan  (`scenarios/advisor-plan`)

**Status:** usable (phase 8)
**Purpose:** An advisor's plan as a scenario: their assumptions and their fee, run through the same engine as your plan; which assumption makes the difference; what the fee costs; their quoted chance of success against the one this app gets with the same assumptions.

## Inputs
`advisor`, the plan. Writes `advisor = { firm, date, fee, quotedChance, notes, changes: { [lever or lever:personId]: value } }`; the levers are `ADVISOR_LEVERS` from `scenarios/compare` `LEVERS` (returns, inflation, stock shares, retirement and claiming ages, spending, extra saving). Heavy: three full runs (400 simulated markets each) and one quick run per assumption.

## Outputs
`compute(plan, { today, paths })` -> `{ ready, missing, entered, firm, date, fee, quotedChance, changes, yours, theirs, theirsNoFee, described, effects: [{ key, text, roomMonthly, endReal }], feeCost: { endReal, affordableMonthly }, chanceGap }` (`results` as in scenarios/compare).

## Formulas
- Theirs = `applyChanges(plan, { ...changes, fee })` then `results` (does it last, the chance over 400 markets, the most it could spend a month, the money left at the end, today's dollars). Their fee comes off both expected returns (the compare page's `fee` lever).
- Each assumption alone: your plan with that one change, no simulation. Its effect is the change in the room a month, (affordable - planned spending), so a spending assumption shows up too; sorted by size.
- Fee cost = their plan without the fee less with it: at the end, and in what could be spent a month.
- Chance gap = their quoted chance - this app's chance with their assumptions; within 5 points is called close.
- The chance shown (stress test 2026-11-11, review-w7 2; the same rule as scenarios/compare `chanceShown`): yours and the advisor's run on the same 400 pretend futures (`results` draws them with seed 1), so their difference is fair. When Chance the money lasts has run this plan on this visit (`retirement/careful.js` `knownChance`), yours shows that page's figure and the advisor's shows it plus their difference; otherwise both read "about", to the nearest 5. The quoted-chance card measures the gap from the advisor's figure as shown, so the card and the table agree.

## Edge cases
- Only the advisor levers are read from `changes`; a stray key is ignored.
- Nothing entered: your plan alone, and the form.

## Tests
`module.test.mjs`: nothing entered, the full comparison (levers kept, the fee's cost, the quote gap, each assumption's sign and the sort, spending's effect equal to the extra spending), the advisor's spending figure taken as typed when the plan's is Get started's own (review fix 2026-11-02: Compare's lever turns `retireAuto` off in the copy; the form's "yours" is the plan's spending before health cover, `yours.spendingMonthly`).

## Ideas / not yet
- Read the advisor's PDF with the AI reader and fill the form (the user clicks apply).
- Their recommended portfolio's own fund costs against an index portfolio.

## Stress test 2026-11-11 (claude-e, wave 2)
- The chance first, then "If markets do as well as average" (RC-8). Compare with nothing typed from the report is refused with a
  sentence under the button (RC-1); emptying an entered plan clears it and says so.

## Review round 1 N2 (2026-11-11, claude-e)
- A plan that cannot run yet (no people, no savings, no spending) shows what it needs as buttons (`retirement/needs.js`,
  as Annuities and How much to take out do) and no form: typing an advisor's figures then saved and said "Compared: their
  plan is below" over nothing. The save message only says "below" when the plan is ready.

## Before the plan can run (usability review 2026-11-26)

While the plan lacks a person, an account or a spending figure, the page shows the shared block of
`modules/retirement/needs.js` (`needsFirst` / `needButtons`): a short heading ("This page needs 3 things first", "1 of 3 done",
"2 of 3 done"), one button for the first thing missing ("Add the people in your home ›", "Add what you own ›",
"Add what you'll spend ›"), and the checklist "Who lives here", "What you own", "What you spend" with the done lines
ticked and the others links (the first one highlighted; with one thing left no checklist, only "2 of 3 done" and its
button: c3 fix P15). The old list of what is missing is not drawn beside it.

## A short start (usability review 2026-11-26, un-n3: p12-11, p12-19)

The hero is one plain sentence pair ("Got a plan from an advisor? Type in the figures from their report; a box left empty
keeps your own."), no "engine". The form shows first the figures a report always gives, `ADVISOR_FIRST` in compute.js
(the lead's choice, at most five boxes under docs/OPTIONAL.md R21): stock return, inflation, retirement age (one box per
adult) and spending a month; the filled "Compare" sits at about 790 px at 390 x 844 (the page went from 2,513 px to about
1,110). Every other accepted figure (bond return, stock shares, claiming ages, extra saving, their fee, the chance they
quote, the firm, the date, their recommendations) waits under the form's "More details (optional)", which opens by itself
when one of them holds something. The person's own figure is the grey hint inside each empty box ("yours: 65"; the box's
own "%" or "$" gives the unit). "More on this" asks questions: "What if I change one thing myself?" (Compare what-ifs) and
"What does my own plan assume?" (Your assumptions). Tests: `module.test.mjs` "S11", `tests/un-n3-compare-advisor.test.mjs`.

## The verdict in words (usability review 2026-11-26, uz-z9: p12-02, j3-19)

Source: the owner's usability review, p12-02. The result card opens with one sentence from Compare's `verdictWords` (see
modules/scenarios/compare/README.md "The verdict in words"), named "The advisor's plan" or "<firm>'s plan", with the
plan's and the advisor's chance as shown; a warn notice when the money runs out or the chance falls 15 points or more.
"Left at the end (average markets)" is to the nearest $1,000. The note under the figures is two sentences ("The advisor's
version: .... Today's dollars."); the chance explanation (both of its variants, word for word) is in a shut "How this is
worked out · 400 pretend futures" part under the list, after one sentence on what "could spend" and "left at the end" mean.
"What makes the difference" shows its amounts in neutral ink with their sign. "More on this" rows say "Scenario compare"
and "Assumptions". Tests: `tests/uz-z9-compare-verdict.test.mjs`.
