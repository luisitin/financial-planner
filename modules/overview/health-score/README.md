# Plan health score  (`overview/health-score`)

**Status:** usable (phase 9)
**Purpose:** Your whole plan as one score from 0 to 100: cash cushion, saving, debt, retirement, protection, goals and how complete it is, with where the missing points are.

## Inputs
Through other pages' computes: Emergency fund (`balance/liquidity`), Next best action (the spare money), Debts (`balance/liabilities`), Will the money last? (`retirement/projection`), Stress tests, Goals; and the plan's people, accounts, Social Security, retirement spending and assumptions for the completeness check. Writes nothing. `heavy: true` (it runs the stress tests).

## Outputs
`{ ready, missing, score, band, parts[], gains[], scored }`; each part `{ id, title, points, max, share, status: ok|warn|bad|unknown, detail, fix, go }`, and, where they apply, `hint` and `query` (retirement), `ratio` (a scored retirement part: what the plan can carry / what it plans), `askedIn` (the id of the part whose fix asks for the one thing this part's points wait on) and, on the part that asks for a missing Social Security figure or birth date, `unlock` (what adding it does to the score) and `query: { show: "person-<id>" }`; `gains` = parts missing half a point or more, largest gap first. `askWords(gap, one)` words the ask, `unlockWords({ what, sure, scored })` what it does to the score.

## The parts (`PARTS`, out of 100)
| part | points | full marks when | share |
|---|---|---|---|
| Cash cushion | 15 | usable cash covers the plan's target months of must-pay bills | runway months / target months |
| Saving | 15 | 20% of income after federal and payroll tax is saved (retirement, goals, spare) | rate / 0.20 (`SAVING_TARGET`; the 20 of 50/30/20) |
| Debt | 15 | no debt at 10% or more, payments under 36% of gross income | two thirds: 1 - expensive debt / (a quarter of a year's gross income); one third: 1 at 36% or less, 0.5 to 43% (`DTI`, the qualified-mortgage line), 0 above |
| Retirement on track | 25 | the plan can carry 115% of its planned spending | (affordable / planned - 0.6) / 0.55 |
| Protection | 15 | the money lasts through every life shock in the stress tests | shocks survived / life shocks |
| Goals | 5 | every dated goal done or on track | share on track |
| The plan knows enough | 10 | seven things filled in and current: adults' birth dates, accounts, balances within 90 days, income and expenses, Social Security for every adult (a figure, an earnings record, Social Security on Income, or "won't get it"), retirement spending, assumptions looked over in the last year | share present |
Bands (`BANDS`): Strong from 85, Good from 70, Fair from 50, Needs work below. A part the plan cannot judge yet scores 0 ("unknown") and says what to add.

Income after tax (2026-11-02) takes off the state's income tax and business costs too, as Next best action's month does.

A saved debt plan (2026-11-02): the extra a month on Pay off debts counts as saved (saved = retirement + goals + extra on
debts + spare), since Next best action no longer counts it as spare: saving the plan never lowers the score.

Retired households (2026-11-02): the saving part gets full marks when Next best action says the household draws from
savings as its plan intends (the 20% rule is for working years), "what you will spend in retirement" counts as known for a
retired household, and Social Security typed on the Income page counts as a figure.

Not scored before Social Security (round 4, 2026-11-02): the retirement and protection parts are "unknown" (0 points,
fix "Add Social Security for each adult...") until projection's `retirementKnown` holds, the Dashboard's rule. Before,
the plan ran without Social Security and the score said "runs out in 2067" and that full marks needed about $3,040 a
month less spending; now the biggest gain is adding Social Security.

## Tests
`module.test.mjs`: weights and bands, an empty plan, the family part by part (total = sum, gains order), a better plan scoring higher, and the cases in the sections below.

## Review fixes 2026-11-02
Saving: the share is worked on the careful month on both sides (after-tax income less `spare.held`, the part of uneven pay
not counted on), so counting side income carefully on Side income never marks a saver down.
Goals: a goal waiting its turn on Next best action (alerts' `goalsBehind(...).queued`: nothing in yet, still reachable
from the month the goals step starts) counts as on track, as Goals, the Timeline, Needs attention and the Dashboard say;
the detail adds "counting one waiting its turn", and the fix for the others names when the waiting ones start.
The retirement and protection parts name what is missing with setup's `retirementGap`: a missing birth date says "Add Bo's birth date on People" and links to People; a missing Social Security figure names whose, and links to the Social Security page, which now has the "won't get it" answer.

## Short on the careful month (review 2026-11-02)
When less than nothing is saved and Side income's "count on" holds part of uneven pay back (`spare.held` above $0.50), the
saving part's detail adds ", counting uneven pay at what you can count on (Side income); a month that brings the Income
page's amount leaves about $X" (X = spare + held; "is still about $X short" below 0). The score is unchanged. Test:
`module.test.mjs` ("short on the careful month").

## The retirement hint is Goal seek's answer (round 8, 2026-11-06)
The hint said "about (1.15 x planned yearly spending - what the plan can carry) / 12 a month less spending, or the same in
more saving or later retirement": a yearly gap in retirement spending put as a monthly cut and as a saving. For an invented
renter of 24 (`qa/fixtures/renter-debt-plan.mjs`: the plan can carry $0 against $2,040 a month) it said "$2,350 a month
less spending", more than all the planned spending, while Goal seek, which it links to, said $240 a month more saving.
`retirementHint(plan, { today, ratio, money })` now quotes `scenarios/goal-seek` itself, for the target it names:
- Short of lasting (ratio < 1): the money lasting, leaving nothing (Goal seek's "Just last"), then "Full marks need some room
  for bad luck on top of that." Lasting but under 115% (`FULL_RETIREMENT`): every lever solved for 115% of the
  planned spending (goal seek's `spendingScale: 1.15`).
- Ways, each only when Goal seek gets there with it: "save about $X a month more" (the saving lever's value less what goes
  in now), "retire at 67" (the retirement lever, when later than planned; with two adults, whose), "spend about $Y a month
  less" with Y = planned - (the most it can spend) / target, the cut that makes what it can carry the target share of the
  spending (never as much as the planned spending; dropped when spending alone cannot get there). Example: with $100,000 in
  the 401(k) the renter's plan carries $26,222 a year against $24,480 (107%); 115% needs 2,040 - 26,222 / 12 / 1.15 = $139.9,
  "about $140 a month less", where the old formula said (1.15 x 24,480 - 26,222) / 12 = $161.
- Speed: Goal seek works only those three levers (`only`) and finds the age by halving (`retireSearch: "bisect"`, the same
  age as its year-by-year scan whenever stopping later never hurts; tested on four fixtures), so the score stays about as
  fast as before (the renter: about 0.1 s warm, against 0.6 s with the scan).
- Tests: `module.test.mjs` ("round 8"), and `scenarios/goal-seek/module.test.mjs` for the new arguments.

## A renter's debt payments (round 8, 2026-11-06)
The debt part's third for payments grades a renter (`rentsHome`: no mortgage owed, no Real estate account) on the renters'
line, rent not counted: full to 20%, half to 36%, none above (homeowners: 36% and 43% as before). Detail: "Required payments
take 21% of gross income; for renters the guideline is 20% or less (rent not counted)." Source: CFPB, Your Money, Your Goals, "Debt-to-income calculator tool" (2018-11,
https://files.consumerfinance.gov/f/documents/cfpb_your-money-your-goals_debt_income_calc_tool_2018-11_ADA.pdf, read
2026-11-06): homeowners "36 percent or less ... Some lenders will go up to 43 percent or higher. Your home mortgage is
included in this ratio"; renters "15-20 percent or less. Your rent is not included in this ratio." The invented renter's
debt part goes from 5 to 2.5 points (no points for $9,800 of card debt against a quarter of a $39,000 year, and half of the
third for 21%). The page's "How it is scored" line says the renters' line too. Test: `module.test.mjs` ("round 8").

## Ideas / not yet
- The score over time (save it with the net-worth points); estate documents and insurance once those pages exist; a benchmark part (How am I doing).

## Review 2026-11-02, round 5
The full-month figure in the saving part's detail is Next best action's `spare.full`, said as `spare.fullAbout` (to the
nearest $10), the one number every page shows for it. Test: `module.test.mjs`.

A full month within $5 of $0 (review 2026-11-02, round 5, second review): `spare.fullKind` (cashflow/budget-percent `fullKind`: "ahead", "even" within $5 of $0, "short") decides the words, so it reads "only just about breaks even" instead of "leaves about $0" or "is still about $0 short". Test: `module.test.mjs`.

## Round 8 review fixes (2026-11-06)
- **Debt part, D3 and D7.** A renter's third for payments is graded on the required payments (liabilities `dtiRequired`), not
  an extra chosen on top: $400 extra on a $150-minimum card cost 2.5 points for paying debt down faster. Source: Fannie Mae Selling Guide B3-6-05, "Monthly Debt Obligations" (dated 2026-08-05,
https://selling-guide.fanniemae.com/sel/b3-6-05/monthly-debt-obligations, read 2026-11-06): revolving accounts are counted at
the payment the credit report shows, with "5% of the outstanding balance" only when it shows no required minimum; nothing in
it counts a payment the borrower chooses on top. Every
  share is graded at the whole percent the detail shows (`shownShare`): 20.3% reads "20%" and earns the full third (a
  homeowner at 36.0% to 36.49% likewise).
- **D5: on steady spending.** `retirementWays` asks Goal seek on a copy of the plan with `retirement.strategy = "fixed-real"`,
  the score's own measure (projection `affordableSpending`): under a share of what is left, guardrails or years-left spending
  the money never runs out, so Goal seek's saving lever said "Nothing more" (or $10) and the hint dropped the saving that lifts
  the score. The lead then says "To carry the planned spending every year".
- **D4: the target, named, and the link opens it.** Short of lasting, on steady spending: 'Open the Goal seek page to see the amount that just makes it last.', and the
  part carries `query: { target: "last" }`, which the page's links add (`#/scenarios/goal-seek?target=last`); Goal seek opens
  on "Just last" whatever Legacy goals holds. At 115% the hint says 'Open the Goal seek page to see it with "Room for bad luck" on.' and the link is
  `?target=badluck` (2026-11-07). Otherwise (the plan's own rule for saving) the page has no such figures, so the hint says
  "Worked out as Goal seek does, spending the same every year." instead of pointing at them.
- **A cut of more than half the planned spending is left out** when another way gets there (a couple short only in the two
  years before Social Security read "save about $70 a month more ... or spend about $2,040 a month less"); kept when it is the
  only way. Goal seek still shows it.
- The part also carries `hint` (the ways without "Full marks need some room ..."), which Plan summary uses for "how to make
  the money last".
- "How the score is worked out" says the debt part plainly: "Debt: most points for no card-type debt (10% interest or more);
  the rest for payments under 36% of pay before tax, or 20% if you rent." (the thresholds are above).
- Tests: `module.test.mjs` ("review D3 and D7", "review D5", "review D4", "review UX" x2), failing before the fix.

- **Round 8 batch 4 follow-up (2026-11-07):** the hint's "save about $X a month more" and "spend about $Y a month less" round up
  (a need or a cut that always works), as Goal seek's now do: $243.53 reads $250 (was $240, which fell short). The saving-rate
  hint "about $X a month more" rounds up too.

## Saving share, one yearly figure (2026-11-07)
The saving part reads `core/math/leftover.js` `yearSaving(spare).total / 12` (retirement saving + goal saving + debt extra + what is left over), the same total as before, so Your plan, the Dashboard and the reveal say the same yearly saving.

## Wording follow-up (2026-11-07, claude-b lane B)
- The retirement hint at 115% now says 'Open Goal seek to see it with "Room for bad luck" on.' and links to `#/scenarios/goal-seek?target=badluck` (it said "Worked out as Goal seek does, for 15% more spending" with no link, before the page had the chip). Spending that is not steady keeps the old words and no link.
- Review round 2: the retirement hint ends "Open Goal seek to see it (each) on \"Just last\"" or "... with \"Room for bad luck\" on" (the whole row opens Goal seek, as every row of the score does, so the words say where it goes); the debt row names debts as a sentence does ("the Visa card, the Store card and the Mastercard").
- Merged with the 58-sentence follow-up below (both rewrote this sentence): the hint now ends "Open the Goal seek page to see the amount that just makes it last." (no chip name: 'on "Just last"' read as jargon) or, at 115%, "Open the Goal seek page to see it (each) with \"Room for bad luck\" on." The links and `query` targets (`last`, `badluck`) are as above.

## Wording follow-up (2026-11-07)

Scores are said in words: "76 out of 100", parts "2.2 out of 15" (not "2.2 / 15"). The month's figures follow Next best action (to the dollar, also with uneven pay held back; only "a month that brings the Income page's amount leaves about $150" is to the $10). What the plan can carry a month is an estimate and keeps the $10 Goal seek shows. "You can gain the most points in "Emergency fund" and "Retirement on track"." names the parts as the page does. "Still to do" lists what to do ("look over your assumptions (once a year)").

Review fixes (2026-11-07): "the last update was over 90 days ago" no longer claims an update that never happened; the item says "update your balances (at least every 90 days)". Months of cash use `monthsWords` (26 months, never 26.1). The links to other pages are named in words ("Open the Goal seek page to see the amount that just makes it last.", "the Stress tests page shows how much each shock is short"). The month's figures are to the dollar also with uneven pay held back, as the Dashboard says them; what the plan can carry a month keeps the $10 Goal seek shows. The ring says "out of 100".
Final check (2026-11-07): when the plan cannot run, the retirement part names what it needs in the words every page uses (`core/words.js` `needItem`: "Add a birth date on the People page, your accounts on the Net worth page and what you will spend in retirement (on the Expenses page, or on the Will the money last? page)."). Test in `tests/wording-verify.test.mjs`.

## Before there is anything to score (stress test 2026-11-11, OV-4, OV-5)
`scored` is false until the plan holds people, accounts, and income or spending (or bank lines): the page then says "No score yet",
with one filled button into Get started's questions (or "Continue your plan: question N of 7"), and folds the seven parts. The debt
part is "not known yet" (no points) while there are no debts and no income on file, instead of full marks for an empty plan; with
either on file it is scored as before. Every part's row ends with the page it opens ("Open Stress tests ›").

## Retest 2026-11-11 (claude-f)
Part way through the questions there is no grade ("No score yet", "Continue your plan: question N of 7"). After the questions,
with something still missing, the filled button names the page that takes it (Add who is in your household / Add what you
own / Add what goes out), never the questions again.

## Review 2026-11-11 round 4 (claude-r N18)
- The "No score yet" button reads "Set up my plan ›" (to the Set up page), the words every other page uses for an empty plan; it read "Answer a few easy questions ›" to the same place. With an account and the questions never opened it is the Dashboard's first step instead (`firstStep()` kind `basics`, e.g. "Continue your plan: Add your household ›"), with "Add what is still missing."

## Nothing saved for retirement yet: not scored (whole-app sweep x3, fix round, 2026-11-16; test `module.test.mjs`)
For a plan with nothing saved for retirement and nothing going in, Will the money last? says "We don't know yet" and twelve other
pages now say they can't tell, but this page said "The money runs out in 2067: it can carry about $0 a month against the $2,040
planned." (Riley, 24, an empty Work 401(k); critic F2). The retirement part now follows the projection's own rule
(`savingsUnknown` on the run it already makes, words from `unknownParts`): not scored, "Not scored yet. Nothing is saved for
retirement, so we can't say whether the money lasts yet.", its fix "Once you start saving, add it and we can answer." (told
nothing: "You haven't told us about retirement savings, ..." and "Add what you own and we can answer."), opening Net worth. The
protection part is not scored with it ("Not scored yet: the stress tests need what you own first, like the retirement part."), as
the Stress tests page says it can't tell which shocks the plan would survive; the stress tests are not run then. Both score 0 of
their points, as a part not known yet always has. With a dollar saved or going in, the parts are scored as before (the three
round 8 and review tests that used Riley's plan for "short of lasting" now put $1 in the 401(k)).

## One retirement answer (z1, 2026-11-16; tests `tests/one-answer.test.mjs`)

"Retirement on track" was not scored until every adult's Social Security was in (`retirementKnown`). It is now also scored
when Social Security is the only gap and Will the money last? says the money lasts even counting the missing figure as none
(overview/setup `lastsWithoutSs`, the one rule every overview page asks; its README, "One retirement answer"), on this same
run: the part's formula is unchanged, share = (affordable / planned - 0.6) / 0.55, and "on track" needs the ratio at 1.15 or
more, so such a plan has full marks. The detail adds the shared sentence "Sam's Social Security is not counted yet."
(`ssLeftOutLine`).

"Protection" still waits for the missing figure: the stress tests' shocks are not one-way (a shock the plan fails without the
Social Security might pass with it), so it stays not scored, now in its own words, "Not scored yet: the stress tests need
Social Security for Sam first." with the Social Security page's fix line (it said "..., like the retirement part" and
"Scored as soon as the retirement part above is", which would now be false). Short or only just lasting without it, both
parts read as before.

Ruth and Sam (the invented retired couple, Sam with no figure): the retirement part goes from 0 to 25 of 25 ("The plan can
carry about $7,120 a month against the $2,780 it plans (256%). Sam's Social Security is not counted yet."), and the score
from 51 to 76 ("Good"). 08-retired: 52 to 77; 14-unusual-structures: 49 to 74. Every other household's score is byte for
byte what it was (`tests/one-answer-invariance.test.mjs`). Plan summary, the yearly review, Export and the AI critic read
this score, so they say the same.


Fix round (critic P4): one missing figure was three asks for Ruth and Sam ("+15 Protection: Add Social Security for Sam ...",
the retirement part's "not counted yet" and "+4 The plan knows enough: Still to do: add a Social Security figure for every
adult; ..."). While the retirement part is scored on that answer, "The plan knows enough" names the figure as the one
Protection asks for: "Still to do: add Sam's Social Security (as above); ...". Protection always comes before it, in the seven
parts and in the gains (15 points against at most 10), so "as above" holds on this page and in the next steps of Plan summary
and the yearly review, which list the gains in the same order (test "z1 fix P4", `tests/one-answer.test.mjs`). The points do
not change. (Superseded by ha2 below: one ask, no "as above"; the "(256%)" moved into "How this is worked out"; the
retirement row's link says what it shows.)

## One missing figure, one ask; the retirement part in plain words; simple first (ha2, 2026-11-17)

**What was wrong.** For the invented retired couple Ruth and Sam (`qa/fixtures/retired-couple-plan.mjs`: Sam has no Social
Security figure, the money lasts without it) the page asked for Sam's figure twice, as two rows of "Where the points are":
"+15 Protection: Add Social Security for Sam ..." and "+4 The plan knows enough: Still to do: add Sam's Social Security (as
above); ...", and "All seven parts" repeated both. In 11 of the 14 base households (`qa/households`, 01 to 07 and 09 to 13: no
Social Security, the money not known to last without it) "Retirement on track" asked for it, Protection said "Scored as soon
as the retirement part above is." and "The plan knows enough" asked again ("add a Social Security figure for every adult").
The retirement part read "The plan can carry about $7,120 a month against the $2,780 it plans (256%)." and its row "Open Goal
seek ›".

**One ask, short; what it does to the score one tap away.** The first part that asks for what the retirement check is
missing (setup's `retirementGap(plan, { today })`: Social Security, birth dates) says it in its own short words, `askWords`:
"Add Sam's Social Security estimate from ssa.gov/myaccount, or say Sam won't get it." (one adult of several), "Add your Social
Security estimate from ssa.gov/myaccount, or say you won't get it." (one adult), "Add a Social Security estimate for Ana and Bo
from ssa.gov/myaccount, or say who won't get it." (several), then "Add Bo's birth date on People." as `retirementGap` says
it. Its link opens the Social Security page on the first adult it names (`query: { show: "person-<id>" }`; `core/ui/more.js`
opens that person's part), where the "won't get it" button is. Its gap is worked out with today, as `retirementKnown` and
"The plan knows enough" count Social Security: a line on Income that ended in the past is missing for all three.
- Protection asks (the retirement part scored without the figure, z1), its reason in plain words: "Not scored yet: checking
  life's shocks, like a death or a long life, needs Social Security for Sam."
- "Retirement on track" asks (short or unknown without it). Protection, waiting on it, carries `askedIn: "retirement"` (its
  words are as before) and is never one of the rows of "Where the points are".
- No adult with a birth date (the plan cannot run): "Retirement on track" says "We can't tell yet whether your money lasts."
  and asks for one ("Add a birth date on the People page."), so "The plan knows enough" does not ask for birth dates beside
  it. No `unlock` there: more may be missing, and one date of two fills nothing in "The plan knows enough" yet.
- What the ask does to the score is the asking part's `unlock` (`unlockWords`), said under "How this is worked out": 'Not
  in the score yet: Social Security for Sam. Once added, "The plan knows enough" gains 1.4 points, and "Protection" (out of
  15) is scored on what you add.' Only the sure gain is a figure. "The plan knows enough" counts seven things, and its gain
  is the part's shown points after less before, each rounded to one decimal as the part shows them (points = round(10 x n /
  7, 1)): 4 to 5 of 7 is 5.7 to 7.1, "1.4"; 5 to 6 is 7.1 to 8.6, "1.5"; Social Security and a birth date both are two
  things. A waiting part is scored on what is added, from nothing to its weight (`PARTS`: 25, 15), so its weight is said as
  "(out of 25)", never as a gain. Ruth and Sam: 76 now; with Sam's figure typed or "won't get it", "The plan knows enough"
  goes from 4 to 5 of 7 (5.7 to 7.1) and Protection is scored on the stress tests (0 to 15). (The brief's "4 more points"
  was that part's whole gap, 10 - 5.71 = 4.29, three things; Sam's figure is one of them.)
- Critics' round (2026-11-17): the first version ended the ask with 'This unlocks up to 25 points in "Retirement on track",
  15 in "Protection" and 1.4 in "The plan knows enough".' on the first view: read as the prize, while $2,000 a month of
  Social Security for every adult earned 3, 1, 1 and 5 points in the base households 01, 03, 10 and 13; the row ran nine
  lines at 390 px; it said 1.4 where the part moved 1.5; it called `retirementGap` without today (an ended Social Security
  line on Income made the ask bare, or name one adult of two, while "The plan knows enough" asked again); and with no birth
  date at all both "Retirement on track" and "The plan knows enough" asked for one.
- "The plan knows enough" leaves out of its list what the ask fills: Social Security when the ask names it (`retirementGap`
  with today names every adult not known there), birth dates when the ask names them or the plan cannot run without one.
  With nothing else left it has no fix of its own and `askedIn` (Plan summary and the yearly review skip a gain with no fix;
  the page skips it in "Where the points are").
- "Won't get it" (the Social Security page's answer, `guide.setup.ss[id] === "none"`) now counts as known for "The plan
  knows enough", as every retirement page counts it (projection `retirementKnown`). Before, a person who gave it, as the ask
  offers, was asked for "a Social Security figure for every adult" again and never earned the 1.4 the ask now names. No
  invented household holds that answer, so no invented score moves (the invariance test below).

**The retirement part in plain words.** Lasting: "The plan can carry about $7,120 a month; you plan to spend $2,780." (the
pair a person compares; "Sam's Social Security is not counted yet." after it when z1 lifts it). Short: unchanged ("The money
runs out in 2054: it can carry about $X a month against the $Y planned."). The share, 2.56 for Ruth and Sam, is the part's
`ratio` and is said in "How this is worked out" beside the rule it is measured against: "Retirement: ... nothing at 60%, full
marks at 115% (room for bad luck). Yours is 256%." The part's formula is unchanged: share = (ratio - 0.6) / 0.55, clamped.

**The row's way on.** The retirement row says "See what would change this ›" when it opens Goal seek; every other row keeps
"Open <page title> ›". OV-5 (stress test 2026-11-11, a tester's finding, not a design-log decision) asked rows to say where
they go; "Goal seek" is the one title on this page that tells a layperson nothing, and Will the money last? already links to
the same page as "What would change it ›". The link still opens the same address (with `?target=` as before).

**Simple first (opt spec 6.2, done here because that page's opt commit had not landed; gap spec 3.1).** First view: the
ring, "Good: 76 out of 100", 'You can gain the most points in "Protection" and "Goals".'; "Where the points are" with the TWO
parts that would gain the most (`firstRows`: largest gap first, no part with `askedIn`; the asking part first, as it scores
nothing yet no gain is larger, and on a tie with a 15-point part it still makes the first view), each with its reason, its
step and its page; the ask's step ends "Your score may change once this is in." (`MAY_CHANGE`: "Good: 76 out of 100" with
Protection waiting on Sam's figure read as settled); then one card of two quiet rows (`core/ui/more.js` `parts()`): "5 more
parts" (every other part, as the old "All seven parts" rows) and "How this is worked out" (status "7 parts": first the ask's
`unlock`, what adding the figure does to the score, then the weights and bands line that sat in the hero, the seven rules,
"Yours is N%"). Before a score ("No score yet"), the hand-written fold "The seven parts it will score" is the
part "How this is worked out", with the same body as on a scored page (the weights and bands, the seven rules) and one line
with what the retirement check still needs, in the words every retirement page uses (l001, `tests/wording-verify.test.mjs`:
"Retirement on track: We can't tell yet whether your money lasts. Add a birth date on the People page, ..."; found in the
critics' round, the first version had dropped it with the rows); the seven
part rows it held (what each part needs, all "not known yet") ran 1,440 px open on a phone, over the 1,300 a part may take
(docs/OPTIONAL.md R15, `qa/first-view.mjs`), and say what the questions behind the one filled button ask. Every part's reason and step is
on the page once. No filled button on a scored page; nothing opens or shuts the plan; there is no save on this page. First
view (`node qa/first-view-node.mjs overview/health-score`): the worst household (the invented family) 413 words and 12
figures before, 116 words and 1 figure after (Ruth and Sam 375 and 9 to 113 and 0; in the critics' round the shorter ask took the words before any tap, as the
module test counts them, from 114 to 101, and 01-single-adult's from 133 to 110; the renter 392 and 13 to 99 and 0; the empty plan 37 to 36 words); inside the answer budget (160 words, 8 figures), so its entry in `tests/first-view.known.json`
(500 words, 17 figures) is gone, and so is its entry in `qa/first-view.known.json` (150 words on the first screen at 390 px;
the browser check passes every budget for the four households). Walk (phone, sandbox): "5 more parts" opens in place, "See what would change this" opens
Goal seek, Back comes to the same spot with the part open, a reload keeps it open (`planner.more`, this phone only), opening
or shutting never changes the plan.

**Tests** (`module.test.mjs`): "ha2: Ruth and Sam ...", "'won't get it' ...", "the one ask, case by case ...",
"unlockWords ...", "ha2 fix F1 / F3, P5 / F4 ...", "the retirement part's sentences ...", the view's first view (the ask's
short words, "Your score may change", the link to Sam's row, the `unlock` first in "How this is worked out"); `tests/one-answer.test.mjs` (Plan summary's
and the yearly review's steps ask once). **Invariance**: over every invented household (49: the qa fixtures plans, the 14
base households, the phone-built ones, round 8, the four personas, the demo, the empty plan) the score's whole output and the
yearly review's steps, with 452408a's words put back (`tests/health-score-words.mjs`), are byte for byte what 452408a gave
(`invariance.json`), and every score, band and part's points are the same without putting anything back. The three digest
tests that read the score's words (`tests/one-answer-invariance.test.mjs`, `tests/chance-draws-invariance.test.mjs`, Plan
summary's z2) put the same words back.

## No score yet on too little (usability review 2026-11-26, p1-02)

`compute` adds `notYet: { spending, parts }` (and nothing else changes: score, band and parts are worked out as before)
when a scored plan has no spending in it (no Expenses row and no bank file; pay alone is not enough), or two or more parts
that cannot be measured yet. Each cause counts once: a part whose points wait on another part's ask (`askedIn`) and
Protection while Retirement is not known count with the part they wait on; Goals is left out (a plan may have none on
purpose). The page then reads "No score yet", one line (`notYetWords`: "Your score appears once the plan knows what you
spend. One figure does it." or the parts by name and the first one's step) and one filled button ("Add what goes out ›"
or "Open <page> ›"); the seven parts are "7 more parts" and "How this is worked out". Sam half way through the questions
(21 points, no spending) reads "No score yet"; the Garcia family (76), Pat and Lee (92) and the retired couple (76) keep
theirs. The yearly review says "not yet" too. Plan summary and the plan critic still print the number (not this track's
files).

Fix round (c3 P2, P18): the parts are counted as the person reads them. Every part reading "Not scored yet" counts,
Protection waiting on Retirement too (a grade "Needs work: 43 out of 100" sat above two such rows worth 40 points); a part
whose points wait on another part's ask (`askedIn`) is not a row of its own and is not counted twice. Sam at the end of the
questions now has no score until Retirement can be worked out. The fold under "No score yet" is "The 7 parts", not "7 more
parts" (none is shown above it).

## The points you could gain, said as gains (va/a1, p1-health-points, 2026-12-07)
A circle with "+13" under "Where the points are" read as points already had, the score was said twice side by side, and a
scored page had no filled button. Now (view.js only; compute.js and every digest unchanged):
- **Headline**: "Good: 76 out of 100" first, full width; under it the ring (88 px, `.hs-ring`; its "76" and "out of 100" kept)
  beside the lede, side by side down to 320 px (`.hs-hero` flex without wrap, the lede `flex: 1 1 0; min-width: 0`).
- **Lede**: 'You can gain the most points in "<row 1>" and "<row 2>".' from `firstRows(d)` (the rows below), not `d.gains`;
  `d.gains` only if no row is drawn; "Every part is at full marks." only when `d.gains` is empty.
- **Button rule**: one filled button in the hero under the lede, drawn after the score (inside computeRemote's `.then`): the
  first row's own way on, `opens(first[0])` to `hrefOf(first[0])` ("Open Emergency fund ›" for the invented family; "Open
  Social Security ›" to Sam's row for Ruth and Sam); at full marks "See your plan ›" to #/overview/plan. "No score yet"
  keeps its own button.
- **Gain line** (`gainWords(p)`): "Where you can gain points"; each row's circle holds its place (1, 2) and the title gets a
  second line: `round(max - points)` "points to gain" ("1 point to gain"; "under 1 point to gain" when the rounded gain is 0,
  parts score fractions), or "not scored yet" for a part with status `unknown`. Reason, step and "Open ..." lines as before.
- **More on this** (`MORE_ROWS`): "What needs fixing first?" (Needs attention) and "Where should spare money go?" (What to do
  with spare money), last, with a score and with "No score yet" from compute's `notYet`; not before the questions are done.
First view (`node qa/first-view-node.mjs overview/health-score`): checks S17 and S18 gone; 148 words at worst (budget 160).
