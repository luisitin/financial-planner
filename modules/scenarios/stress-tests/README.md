# Stress tests  (`scenarios/stress-tests`)

**Status:** usable (phase 9)
**Purpose:** Your plan run through a crash the year you retire, a decade of high prices, a job loss, an illness, losing a partner and a long life: which ones it survives and what would fix the rest.

## Inputs
Everything `retirement/projection` `buildInputs` reads (people, accounts, contributions, Social Security, pensions, spending, assumptions), plus `income` (who earns what, for the job loss and disability), `retirement.longevity` (the long-life odds), `insurance.policies` (a disability policy's monthly benefit; term or whole life benefits paid at a death). Params: `today`, `when` ("retire" or "now": when the market crises hit). Writes nothing. `heavy: true` (about 500 projections): the PC runs it when connected.

## Outputs
`{ ready, missing, when, hitYear, base, scenarios[], passed, total, years, notes, retireYear, startYear }`; each scenario `{ id, group, icon, title, story, success, failYear, failAge, endReal, minReal, path (savings in today's dollars by year), affordable, roomMonthly, worstGap, go }`.

## The shocks (each is the plan's own engine with one thing changed)
| shock | what changes |
|---|---|
| A crash like 2008; a lost decade like 2000-2009; the 1970s (1973-1982); 1929 and the Depression (1929-1938); stocks and bonds down together, like 2022 | from the hit year (the household's retirement year, or now), the real yearly returns of stocks, 10-year Treasuries and bills, and the real CPI inflation of those years (Damodaran, `retirement/historical/data/returns.js`), then the plan's own assumptions again. The stories' figures (the deepest fall, average inflation, the real stock result) are worked out from the same data by `crisisFacts`. |
| Returns 2 points lower, for good | the stock and bond assumptions minus `LOWER_RETURNS` (0.02) every year |
| Out of work for 6 months | the biggest earner still working: `JOB_LOSS_MONTHS` (6) of take-home pay (the Paycheck page's, `cashflow/paycheck` `takeHomeOf`: each salary and bonus at that page's share; business income, and pay it cannot work out, at `TAKE_HOME` 75% of gross, a planning assumption) comes out of savings this year as an engine event, and their contributions skip the year |
| Never working again | the plan rebuilt with that person retiring now (contributions stop; if it is the first person the household's spending years start); their Social Security line starts next year at the full-retirement-age amount (Social Security disability pays the PIA); a disability policy on file pays its monthly `benefit` to 65 |
| If X died this year (couples, each adult) | the plan rebuilt for the survivor alone: X's people entry, income, contributions and Social Security removed; filing single (head of household with a dependent); spending x `SURVIVOR_SPENDING` (0.75, a rule of thumb) from now; the survivor's Social Security the larger of their own and `couple.survivorMonthly` (widow(er)'s limit included); `FUNERAL` ($8,300, NFDA 2023 median with viewing and burial) out, term/whole life benefits on file in |
| Living to 100 | every adult's plan-end age 100 (105 if the plan already runs to 100); the story gives the chance at least one reaches it from `retirement/longevity` `survival` |
| Three years in a care home | `CARE_HOME_YEARLY` ($127,750, the 2024 national median private nursing-home room, CareScout/Genworth Cost of Care Survey) a year in today's dollars for three years from the first person's 85th birthday (earlier if the plan ends before 88), on top of spending |

New engine hooks (`core/math/retirement.js`, tested in `tests/retirement.test.mjs`): `events` (money out of or into savings in a year), `spendingChanges` (spending times a factor from a year), `contributions[].untilYear/skipYears`, `incomes[].fromYear/untilYear`.

## The figures shown
- Lasts / runs out (and the age); left at the end (today's dollars).
- At worst: the deepest the savings sit below the plan's own path, as a share, and the year (`worstGap`).
- Spending room: `affordableSpending` under the shock (the largest steady, inflation-adjusted spending that lasts) minus the plan's spending, a month, in the shock's own spending (a survivor's 75%). Negative: the cut that makes it last.

## Edge cases
No plan basics: not ready, lists what is missing. Already retired: markets hit now. Nobody earning before their retirement age: no job loss or disability, with a note. One adult: no death shocks. A crisis that ends ahead of the plan (history's recoveries beat the assumptions) says so in its story: the dip is what hurts.

## Tests
`module.test.mjs`: the family's twelve shocks and their order, the crisis replay matching the plan until the hit year, `crisisFacts` against the data, the job-loss amount, death shocks only for couples, the long-life length, the care-home cost, an already-retired couple.

## Ideas / not yet
- A shock picker: build your own (crash size, year, a cut in spending in response).
- The Monte Carlo spread under each shock; unemployment benefits; the pre-retirement budget after a death (how many years one paycheck covers), to size life insurance (`insurance/life-needs`).

## Review 2026-11-06 (round 7): you and your
- Review 2026-11-06 (round 7): the job-loss, disability, death and care-home titles and stories say you/your for the unnamed first adult and "your spouse" for Get started's partner ("You are out of work for 6 months", "If you died this year", "Your spouse goes on alone: your pay and saving stop"), via `core/words.js`; typed names read as before. Test: "review 2026-11-06 (round 7)".
Final check (2026-11-07): the list of what the plan still needs uses the words every page uses (`core/words.js` `needItem`: "a birth date on the People page", "what you will spend in retirement (on the Expenses page, or on the Will the money last? page)"). Test in `tests/wording-verify.test.mjs`.

## Stress test 2026-11-11 (claude-e, wave 2)
- **Each button names the page it opens** (x-2): `linkLabel(s, modules)` takes the destination's own title; a death opens Life
  insurance needs and says so (it said "Social Security").

## Simple first (2026-11-13)
Every shock is a shut row, the failing ones too. Before, each shock that ran the money out was drawn open (its story, three
figures and a chart), so a plan that failed several put 20 figures and charts on the first screen. The hero already lists
each failing shock with the age the money runs out, and its row says "Runs out at 84", so nothing is hidden: the hero now
says "marked below: tap one to see what happens". The family's worst first view went from 920 words, 29 figures and 20
tiles to 267 words and 1 figure (`tests/first-view.known.json` lowered). Figures unchanged.

## Room a month and spending that eases with age (2026-11-13, gap design #4)
`roomMonthly = (affordable - spending) x levelFactor(spendingChanges) / 12`. The factor is for a change of level (a
survivor spends less, so their room is in their own spending). The yearly steps of "Spending as you age"
(`spendingChanges` entries marked `ease`, `core/math/retirement.js easeChanges`) are not a level and are left out
(`levelFactor`): both figures are where spending starts. First built without that, the room was multiplied by every
step, 0.99 thirty times over: the retired couple's $4,338 a month fell to $3,968 with easing 1%, where the sums give
(affordable - spending) / 12 = $5,258. Test: "spending that eases with age leaves the room a month what the sums say".

## The extra 10% before 59½ in the shocks (2026-11-14, gap design #38)
The projection now charges the extra 10% on money taken out of a 401(k) or IRA before its owner is 59½
(`modules/retirement/early-access/README.md`), so a shock that sends a working-age household into those accounts (months
out of work, a partner left alone who draws on their own 401(k)) costs that much more. Two shocks say what the law spares,
inside their own copy of the plan (`retirement.early.free`, never saved): "can never work again" frees that person's own
accounts (IRC 72(t)(2)(A)(iii), disability), and the survivor's plan (`survivorInputs`, shared with Life insurance) frees what
the one who died owned (72(t)(2)(A)(ii)).

## Nothing saved yet: "we can't say" (whole-app sweep x3, 2026-11-16; tests `tests/sweep-x3.test.mjs`)
For a plan with nothing saved for retirement and nothing going in, Will the money last? says "We don't know yet"; this page said
"Your plan survives 0 of 10 shocks ... The money runs out in 10 of them" on the same plan (Riley, 24, an empty Work 401(k)).
`compute` now adds `unknown: { nothingSaved }` (projection `retirementUnknown`, the projection's own rule) only when that holds,
and the page then shows, under its title, the projection's sentence with this page's question ("which shocks your plan would
survive", `UNKNOWN_WHAT`) and one filled link, "Add what you own ›"; nothing else. For every other plan the result is the same
as before (absent field; the invariance test compares it with ce79d70 over the invented households).

## The job loss takes Paycheck's take-home (whole-app sweep x3, fix round, 2026-11-16; tests `module.test.mjs`, `tests/sweep-x3-invariance.test.mjs`)
Disability now says the take-home the Paycheck page works out (Ana: $6,257 a month), while this page's job loss took 75% of her pay
($38,030 for six months, $6,338 a month), and Disability links here (critic F3). The job loss now asks the same helper,
`takeHomeOf(plan, { today, fallback: TAKE_HOME })`, so for the invented family it reads "About $37,540 of take-home pay is missing
($50,700 before tax)." A household whose pay Paycheck cannot work out (all business income, like the round 8 freelancer) loses 75%
of its pay as before. "How these are worked out" says it: "take-home pay is what reaches the bank, as the Paycheck page works it
out (75% of pay before tax where it cannot)".
Measured over the 49 invented plans (the invariance test's set): the job loss's amount moved on 30, no shock changed between lasting
and running out, and nothing else on this page moved (the test compares the page without the job loss with ce79d70). The plan
summary's row for a job loss the plan already does not survive moves with it (`tests/chance-draws-invariance.test.mjs` compares the
summary without that row). Life insurance needs keeps its 75% planning share (its README says why).


## Cannot run yet (usability review 2026-11-26, c3 fix P6)
A plan without the basics shows the retirement pages' one block (`modules/retirement/needs.js` `needsFirst`): one purpose
line, "This page needs 3 things first", one filled button for the first thing missing and the checklist. The old list of
three and the button to Will the money last? (which listed them again) stay only for a `missing` line no page types.

## How close the call is, the dip first (usability review 2026-11-26, j3-19, j3-20, p12-06; kits j68, j96; test `tests/vb-b2-stress-sense-export.test.mjs`)
- `closestCall(scenarios)` (compute.js, an addition; `compute()` is unchanged): the passing shock with the least `roomMonthly`
  (the page's own Spending room), null when none passes, the first in list order on a tie. When every shock passes the hero says
  'The closest call is "If Lee died this year": the money still lasts, with about $2,690 a month to spare.' (the room to the
  nearest $10, as the Spending room tile shows it; under $5: "with nothing to spare"). Twelve green "Lasts" did not tell a
  comfortable pass from a squeak; one sentence answers that once, where twelve amounts on the pills would crowd 320 px.
- The no-shock line says it is the average-markets figure ("Without any shock, if markets do as well as average, ...") and lost
  "Worked out on this device." (the first view's words).
- One filled button after the progress bar: "What would it take? ›" (Goal seek) when a shock runs out, else "What matters most? ›".
- An opened shock leads with the dip: "At worst" ("12% lower", "than your plan's path, in 2026"), then Spending room, then "Left at
  the end" last; a market shock that ends above the plan says "today's dollars; markets recovered, so more than with no shock" (a
  life shock ending higher, as with life insurance paid out, keeps "today's dollars"). A failing shock keeps "Runs out" first.
- The Markets line is "A crash hurts most early in retirement:" and the page ends with "More on this" (one row: "What is the
  chance the money lasts?" / Chance the money lasts), both cut to keep the first view at 210 words. The card is drawn in the
  markup of the parts kit's links() by a local `moreOn`, because importing the kit marks a page adopted and its folds are still
  hand-written.
