# Life timeline  (`overview/timeline`)

**Status:** usable (phase 9)
**Purpose:** Every moment from today to the end of your plan that changes your money: retiring, Social Security, Medicare, the last mortgage payment, children growing up, and whether the savings last.

## Inputs
Reads (through the other pages' computes, so every date matches theirs): `household` (birth dates, roles, retirement and plan-end ages), `accounts` (which kinds each adult owns), `retirement` (contributions, Social Security, spending), `debts` + `debtPlan` (payoff order), `goals`, `income`, `expenses`, `assumptions`. Writes nothing. The topic chip is a per-device view choice, not saved.

## Outputs
`compute(plan, { today })` -> `{ ready, missing, notes, startYear, endYear, people, events, years, savings, headline, counts }`.
- `events[]`: `{ id, date | null, year, kind, topic, icon, title, detail, tone, personId, go }`, sorted by date (a year-only moment sorts on January 1), from today on.
- `years[]`: the years with something in them, each with everyone's age that year, its events, its era (`work` before the household's retirement year, `retired` from it) and `gapBefore` (quiet years since the last one shown).
- `savings[]`: the projection's savings by year in today's dollars (`retirement/projection` `buildInputs` + the engine).
- `headline`: `retireYear`, `retireIn`, `debtFreeYear`, `lastsTo` or `shortYear`, `fiYear`, `endYear`.

## The moments and their sources
| moment | when | source |
|---|---|---|
| Retires | the person's retirement age birthday; before 65 it names the years until Medicare | People page |
| Can save more for retirement | 50, while working, with retirement saving or accounts: the 401(k) and IRA catch-up from `retirement/contributions/data/limits.js` (through `limitsFor`) | IRS notices (in that file) |
| Four bigger catch-up years | 60, while working, with a 401(k): the 60-63 catch-up | SECURE 2.0 §109, same file |
| HSA limit rises | 55, while working, with an HSA | Rev. Proc. in that file |
| Draw on retirement accounts freely | 59½ (the 59th birthday plus six months), with an IRA, 401(k) or Roth | IRC §72(t) |
| Social Security starts | the claiming age on the Social Security page (birth date plus the claiming age in months), with the amount in today's dollars; with no estimate, 62 flagged as missing | `retirement/social-security` |
| Medicare | 65th birthday; sign up in the three months before | Medicare initial enrollment period |
| Required withdrawals begin | `rmdStartYear` (70½ / 72 / 73 / 75 by birth date), with the projection's first-year amount for that person in today's dollars | `core/math/rmd.js`, Pub. 590-B |
| The plan runs to ... | each adult's plan-end birthday | People page |
| Child turns 17 / 18 / 26 | child tax credit stops (under 17), adulthood, the last year on a parent's health plan | IRC §24; ACA dependent coverage to 26 |
| Debt paid off, mortgage paid off, debt-free | the payoff plan's dates in the order the Pay off debts page chose; debt-free with the last one (only when there are two or more) | `debt/payoff` |
| Goals | each open goal's target date, amount then, behind or on track | `goals/goals` |
| Things that will happen | each line set on Will the money last?, on its first year, in that page's words | `retirement/happenings.js` (`retirement.happenings`) |
| Financially independent | the first year the projected savings (the chart's own path, `totalReal`) reach the independence number (yearly spending / withdrawal rate, `retirement/fire` `fiNumber`), when that is before retirement; none when they never do, or when today's savings already pass it (2026-11-01: it took the FIRE page's year, a path that invests every spare dollar, and showed "$2.1 million at 50" beside a chart that peaks at $1.4 million). The line says "On this plan's path (what goes into savings now)" and opens Will the money last?, the projection it is read from, not the FIRE page, whose own year assumes every spare dollar is invested | `retirement/fire` (the number), the projection |
| Savings pass $X | the first year the projection's real savings pass 100k, 250k, 500k, 1M, 2M, 5M, 10M, counting only those above today's level | projection rows |
| Savings peak | the highest year, when it is neither the first nor the last | projection rows |
| The money lasts / runs out | at the last plan-end birthday with what is left, or the failure year in red | projection |

## Edge cases
No adult with a birth date, or no `today`: not ready, says what is missing. No accounts or spending: the people moments still show; a note says what unlocks the money moments. Already retired, on Medicare, claiming: those moments are in the past and left out. Debts without a rate or payment: named in a note. One debt: no separate "debt-free". A person's accounts are theirs by `ownerId`; an account with no owner belongs to the first person (as everywhere in the retirement pages).

Before Social Security is known (`retirementKnown`, 2026-11-02): no red "The savings run out" and no "The money lasts";
one neutral end event, "Whether the money lasts: not worked out yet", links to Social Security.

## Tests
`module.test.mjs` on `qa/fixtures/family-plan.mjs` (Ana, Bo and Cy, made whole for Phase 9) and `retirement-plan.mjs`: every dated moment, the order of debts and goals, sorting, quiet years and ages, milestones, independence, a plan that runs short, people already retired, a plan with no savings.

## Review fixes 2026-11-02
The top box says neither "Savings run out" nor "The money lasts" until Social Security and birth dates are in (`headline.needsSS`, `headline.needs`); it shows "Will it last? Not yet known: needs ...". The needs-ss event names what is missing (setup's `retirementGap`) and links to People for a birth date.
A goal waiting its turn on Next best action (alerts' `goalsBehind`: nothing going in, dated after the goals step starts)
reads "Saving for it starts in <Month YYYY>, when its turn comes on Next best action" with no amber, as on Goals and the
Dashboard (the subject is the saving, so "Cy's college ... starts in September 2027" is not read as college starting then).

## Both payoff dates (round 4, 2026-11-02)
A debt event dated by the payoff plan sooner than its own payment (debt/payoff `twoDates`) adds: "This date has the Visa card and Car loan payments moving onto it once they are paid off; on its own payment it runs to January 2046."

## Review 2026-11-02 (round 5): no start for a benefit already paid
Someone the Social Security page counts as already getting it (`claimed`: setup's "I already get it", or a Social
Security line on Income being paid now) has no `social-<id>` event. A claim date already gone was dropped anyway; the
case that slipped through was a benefit paid before the claim age on file (`startedEarly`, a disability benefit at 55
read "starts in 2038, claimed at 67: at full retirement age"). Nor does a benefit paid and typed only on Income get "can
claim at 62: there is no estimate in the plan yet".

## Review 2026-11-02 (round 5, third pass): never "about $0 a month is needed"
A goal that is behind says its monthly need with `needWords`: to the nearest $100 from $95 up ("about $1,200"), to the
nearest $10 below that ("about $50"), and "under $10" below $5. Before, every amount was rounded to $100, so the Boat
(about $49 to $58 a month) read "Behind: about $0 a month is needed." on the family plan. Tested on the words and on the
family plan with a $36,000 Wedding and a $6,000 Boat.

## Ideas / not yet
- A pension's start (once `retirement/pensions` exists), the partner's survivor years (Social Security's `couple.survivorMonthly`), long-term-care odds by age, estate-document reviews.
- Drag along the line to see the balance sheet in that year.

## Review 2026-11-06
- **A spouse's benefit starts (fix round 6).** When the Social Security page counts a spouse's top-up on the partner's
  record (`couple.spousalCounted`, the projection's "<name>'s spouse's benefit" line), the Timeline has "Sam's spouse's
  benefit starts": "About $150 a month more in today's dollars, on Ruth's record, once both have claimed. It is paid with
  Sam's own Social Security and rises with inflation every year after." Its date is the birth date plus
  `couple.spousalStartAge` (the later of their own claim age and their age at the partner's claim, never before 62; the
  age the top-up is reduced for, SSA Handbook 724 and oact/quickcalc/spouse.html), so its year is the projection's
  (`spousalFromAge`). Ruth 2,100 and Sam 900, both at 67: 150 from 2031-09-20; Sam at 64: 150 x 0.75 = 112.50 from
  2028-09-20 (36 months early at 25/36 of 1%); Sam at 62 and Ruth at 70: from Ruth's claim, 2030-08-20. No event for a
  partner who is not a spouse, or a top-up that already started. Across all plans only the three Social Security
  verifier plans gain it (no qa household has a Social Security figure). Test: "a spouse's benefit on the partner's
  record is a Timeline event".
- **Not before the claim it waits for (verifier, fix round 6).** The spouse's benefit is dated at the later of the month it
  starts (on the spouse's day of the month) and the partner's own claim day, and on the same day it is listed after the
  partner's "Social Security starts": Sam, already paid, read "Sam's spouse's benefit starts" on August 10, 2027 above
  "Ruth's Social Security starts" on August 15 ("once both have claimed"). Now both are August 15, Ruth's first. The month,
  the amount and the year are unchanged. Test: the same, "a spouse's benefit on the partner's record".

Review 2026-11-06 (round 7): the person events ("You retire", "You join Medicare", "Your Social Security starts", "Your required withdrawals begin", "The plan runs until you are 95", "Your benefit as a spouse starts", "on your record"), the savings running out ("when you would be 83") and independence ("(at 45)") say you/your for the unnamed first adult ("Me") and "your spouse" for the unnamed partner; typed names read as before (core/words.js). The ages row above each year ("Me 36 · Cy 6") is a label and stays. Test: "Review 2026-11-06 (round 7): the unnamed first adult ..."

Round 8 (2026-11-06, item 3): Next best action's goals step now comes right after costly debt, so on the family plan its turn is December 2026 (was December 2027). The tests follow: the Japan trip (due October 2027) waits that turn ("Saving for it starts in December 2026"), the trip that must stay behind is dated December 20, 2026, and the wedding that holds the step is $150,000 (a $36,000 one fits now). No change to this page's compute.
Final check (2026-11-07): "Add ... to see your savings and whether the money lasts." names what the plan needs in the words every page uses (`core/words.js` `needItem`). Test in `tests/wording-verify.test.mjs`.

## Things that will happen (2026-11-13, gap design #1)
Each line a person set on Will the money last? under "Things that will happen" (`retirement.happenings`: a home sold,
working less, work after retiring, money in or out once, spending that changes) is a moment on its first year, in the words
that page says it in (`modules/retirement/happenings.js` `lineWords`), with "Counted in whether the money lasts. Tap to see or
change it." A tap opens that part there (`go` carries `?show=happenings`).
Working less and work after retiring are filed under Work, the rest under Money. A line that page does not count (its year
has passed, a year after the plan ends: `check`) is not listed. The savings line and "Will it last?" already count them: they
come from the projection's `buildInputs`. With none set the page is exactly as before (tested). Goals with a date were
already on the timeline; whether they are taken from savings (`retirement.countGoals`) changes only the savings line.


## Nothing saved yet: no "The savings run out" (whole-app sweep x3, 2026-11-16; tests `tests/sweep-x3.test.mjs`)
For a plan with nothing saved for retirement and nothing going in, Will the money last? says "We don't know yet"; this page's top
box said "Savings run out 2067" and its event "The savings run out, in 2067, when Riley would be 65" on the same plan (Riley, 24,
an empty Work 401(k)). When the run falls short and retirement/projection's `retirementUnknown` holds: `headline.unknown = {
nothingSaved }` and `headline.shortYear` is null, so the box reads "Will it last? Not yet known" with "nothing saved for
retirement yet" (told) or "add what you own" (not told); the "short" event becomes, on the plan's last year, "Whether the money
lasts" with the projection's sentence (`unknownWords(unknown, "whether the money lasts")`), opening Net worth. Every other plan:
the same events and headline as before.

## One retirement answer (z1, 2026-11-16; tests `tests/one-answer.test.mjs`)

Whether the money lasts was said only once every adult's Social Security was in (`retirementKnown`). It is now also said when
Social Security is the only gap and Will the money last? says the money lasts even counting the missing figure as none
(overview/setup `lastsWithoutSs`, the one rule every overview page asks; its README, "One retirement answer"): the run is the
same one this page draws, and it lasts. The plan's last moment then reads "The money lasts: About $X is left at the end, in
today's dollars." plus the shared sentence "Sam's Social Security is not counted yet." (`ssLeftOutLine`), and the top box
"The money lasts" / the year / "to the end of the plan, even without Sam's Social Security" (`headline.withoutSs`, only then).
Short or only just lasting without it, the page keeps "Whether the money lasts: Not worked out yet. Add Social Security for
Sam ..." as before.

Ruth and Sam (the invented retired couple, Sam with no figure): "Not yet known / needs Social Security for Sam" becomes "The
money lasts 2054, to the end of the plan, even without Sam's Social Security", and the last moment "The money lasts: About
$966,600 is left at the end, in today's dollars. Sam's Social Security is not counted yet." Every other household's Timeline
is byte for byte what it was (`tests/one-answer-invariance.test.mjs`).

Fix round (critic P2): under the plan's last moment, while `headline.withoutSs` is set, one more link, "Add it ›", opens the
Social Security page (the card itself still opens Will the money last?; the link sits beside it, 44 px tall). View only.

## The goal sentence (ud/d3, p1-29, 2026-11-26)
A goal's line is shared with the Monthly check-in (`goalLine`, `monthOnly`, `onceWords`, `dayWords` in compute.js): the amount
(to the $100) "by" its date, the year only when the date is not within the next twelve months, then how it stands: "$20,000 by
June 30. Behind: needs about $1,200 a month."; a goal waiting for the goals' turn says why, by the step of What to do with
spare money that finishes as the turn starts: "$8,000 by October 1. Saving starts in December, once the emergency fund has
one month in it."; otherwise "On track at what goes in each month." No figure moved: the amounts, dates, needs and turn are
the ones the page already worked out.

## Six years first, the rest one tap away (vb/b3, p1-timeline-length, 2026-12-08; tests `tests/vb-b3-timeline.test.mjs`)
The invented family's page was about 6,900 px long: 33 moments over 59 years in one list. Now:
- **Year by year** shows the first six years that have a moment under the chip that is on, plus any later year with a
  warning or a red ("bad") card, in its place; the other years sit in one quiet row "N more years" (`rest()` from
  `core/ui/more.js`, the owner's rule R19 in `docs/OPTIONAL.md`: six rows, then "N more <things>"; never fewer than three
  hidden, never a row with a warning). A gap line ("N quiet years") is drawn only when the years between this one and the
  year just above it in the same list are truly quiet (none of them sits in the other list), and the "retirement begins"
  band once, above the year retirement begins, in whichever list that year is: both stay true across the cut. A chip tap draws the lists and the part afresh (the part's count is fixed when made); whether
  the part is open is remembered on the phone by `more.js`, never in the plan. Above 40 hidden years the part's body is
  built when opened. Nothing is folded for a list that would hide fewer than three years (the retired couple's four).
- **One filled button** under the hero's tiles: "See your plan ›" (`#/overview/plan`, the Dashboard's words).
- **The empty plan** reads "Your timeline starts with your household" / "Add each person with a birth date, and this page
  lays out the years that change your money." with "Add the people in your household ›"; the old long sentence ("Every
  moment from today ...") is whole in "How this is worked out" under the card.
- Not taken from the review: defaulting the chip to Money (it would hide work, family and health moments) and folding the
  Tax rules chip (a chip is already a choice). `compute.js` did not change.
