# Your plan  (`overview/plan`)

**Status:** usable
**Purpose:** Your whole plan on one page: each answer in one plain sentence, which figures are our guesses, and what to do next.

The owner asked (2026-11-06): "when a layman clicks on something to go navigate it, at the end of it, there should be a way
to go to the next part and the next part and the next part, right? It should be very easy to follow a set of steps to go from
point A to point B, where point B is the final plan with everything in it and all the result pages." This page is B. A is
Get started; the way between is the path: overview/guide's `plan` journey, with Next at the end of every page
(`overview/guide/frame.js`, path mode). Spec: the path build spec of 2026-11-06 (revision 2).

## Inputs
Plan sections read (`needs`): accounts, household, income, expenses, debts, debtPlan, goals, retirement, taxes, insurance,
whatIfs, assumptions, guesses, guide, reviews.
`compute(plan, { today, off })`: `off` is the list of pages turned off or hidden on this device; a row whose page is off is not drawn.

## B quotes; it never works out a figure
Each row's figure and words come from the function the result page uses for its own top answer, so the two never disagree
(the test compares them on four households). This file adds no formula of its own.

| row | page | source |
|---|---|---|
| What you own, minus what you owe | balance/net-worth | `standing()` netWorth, assets, liabilities, netWorthGuessed (overview/setup) |
| Your month | cashflow/expenses | `standing()` spare, spareWaits, drawing, bank |
| Your debts | debt/payoff | `answerFor("debt")` (overview/quick); a guessed rate from `standing().guessed` |
| Your cash cushion | balance/liquidity | `standing()` runway, runwayTarget, runwayStatus, runwayWaits, cushionLater |
| Cover for your family | insurance/life-needs | `protectionGaps()`, or the "No one depends on my pay" mark |
| Your retirement | retirement/projection | `answerFor("retire")` (headline, line, verdict, shortAge); `standing().retireGuessed` |
| What would help | scenarios/goal-seek | no figure: goal seek is heavy and stays on its own page |
| Where to take money from | retirement/withdrawal-strategy | `firstYear()` |
| Required withdrawals | retirement/rmd | `thisYear()` |
| Your goals | goals/goals | goals compute and `goalsBehind`, worded by `goalsWords` (words.js) |
| The home you can afford | goals/house | `maxPrice` |
| College costs | goals/education | the children's totals |
| This year's tax | taxes/federal | `answerFor("taxes")` |

No heavy simulation runs here (Monte Carlo, stress tests, goal seek and the health score stay on their own pages and in
Plan summary; the test reads this file's imports). Life-needs is heavy-marked but Next best action already runs it.

## Outputs
`{ head: { state: empty | going | complete, ready, title, lede, step, total, doneCount, next, name, inShort, gaps, firstGap, answer }, groups: [{ title, at,
rows: [{ key, label, value, line, short, status: ok | warn | bad | calm | open, guessed, fromPay?, href, figure, note, needs, fixHref }] }],
moves, guesses, guessCount, notCounted, assumptions, checkIn: { due, next, nextName }, madeOn, someGuessed }`.
- A row shows when its step applies (guide/compute.js `resultOrder`) and its page is not off. "What you own, minus what you
  owe" and "Your goals" also show whenever there is data.
- `status`: ok (green), warn (amber), bad (red), calm (grey: information, or a figure that rests mostly on our guesses),
  open (a gap: "Not worked out yet: needs ...").
- A row that rests mostly on guesses is never warn or bad (`mostlyGuessed`).
- `head.inShort` joins up to three rows' `short` phrases, the red ones first, then amber, then green; it ends "Some of this
  rests on our guesses." when one of those rows is `guessed`, or "The tax is estimated from your pay." when the only guessed
  one is the tax worked out from the pay and Our guesses for you has nothing (`someGuessed` false; ut/t1 below).
- `head.ready` is true only when the steps are all done and no row is open. With a gap the title is "Your plan is not
  finished yet" (no check mark, no "ready"), "What to do next" says to fill the gaps first, and the closing "You're done for now"
  lines are left out (review of the first build: an empty plan that skipped every question read "ready" and "Nothing urgent").
- The cushion row has no bare figure while its bills are mostly our guesses ("isn't known yet", like its page); the month row
  says "Spending is our guess (about $X a month). Add your pay to see what is left." when only the pay is missing; the cover row
  is grey "Not checked yet" until the life insurance step is passed; the retirement row drops the page's "(Will the money last? shows
  how much less)" pointer.
- Rows that open a setup screen end in `?back=done&from=plan`: setup's Back ("‹ Your plan") and Save lead back here.
- `words.js` holds what is shared with the path: `goalsWords` (the Dashboard's Goals tile says the same line),
  `protectionAsks` (life-needs' first test, for the path's "Cover for your family" step), `guessList` and `notCounted` (what the
  questions' last screen used to list).

## The page
Head (one filled button in every state: Let's go; Continue: <step>; Fill in the first gap; or, when complete and a check-in is
due, Start the <Month> check-in; else Go to my dashboard), the three groups, What to do next (`standing().moves`), Make it fit you
better (three guesses, then the page with all of them), What we're counting on (folded; "These sound fine" calls setup's
`applyGuesses`), Keep it up to date (the monthly check-in, Plan summary for a copy to print, Timeline), and the end.

## Edge cases
An empty plan (the intro and Let's go); a path under way; complete with gaps (a step whose page waits); a household that
is retired (the retirement steps instead of the saving ones); a page turned off (its row and step are left out).

## Tests
`module.test.mjs`: the numbers agree with the result pages for four households, calm rows, `inShort`, the guess list, banned
words, imports, and the A-to-B walk in pure code (taps from an empty plan to this page).

## Ideas / not yet
- A row for Medicare, Social Security and stress tests as links, not steps.

## Path part 3, review fixes
- The retirement row reads "Not known yet" (calm; not a gap, so the plan is not held unfinished) when Quick answers' retire answer has `verdict: "unknown"` (`savingsUnknown` in retirement/projection).

## Follow-up, 2026-11-07 (workflow wfu1; tests `tests/followups-*.test.mjs`)
- A cushion at or above its target reads "Cash for 18 months of the bills you have to pay, well over the 6 you want." and "cash for 18 months, well over the 6 you want" in In short, never "18 of 6 months". The row is named "Emergency fund" (the page's name), with the path step; `ROWS` is exported for the test.

## Wording follow-up (2026-11-07, claude-b lane B)
- The Emergency fund row says "a bit over" or "well over" the months wanted by `overTarget` (`core/words.js`, 1.5 times the target); see Get started's README.

## Wording follow-up, final check (2026-11-07; test `tests/wording-verify.test.mjs`)
- The goals row says the Dashboard's sentence: "1 reached; 1 goal behind (it needs about $120 more a month)", parts joined by a semicolon (w017).
- No cash at all is said in words: "No cash set aside yet for the bills you have to pay. Aim for 6 months." and, in In short, "no cash set aside for bills yet (the aim is 6 months)" (it said "about 0 months").
- A tax answer that starts with a person's name keeps its capital in In short ("Bo owes about $1,785; Ana gets about $2,200 back", filing separately).
- A plan that only just lasts reads "the money only just lasts" in In short ("..., the money only just lasts and you owe about $4,300 in April"); it read "the money lasts, just and you owe". The row's figure stays "It lasts, just".

## Review 2026-11-11 round 5 (claude-r N21)
- The empty plan's "Set up my plan ›" opens the questions' intro (`#/overview/setup`), as the Dashboard's and `firstStep()`'s do; it opened Question 1 (`#/overview/setup/you`).

## Our guesses, biggest first; the left-over says what it waits for (C5 follow-ups, 2026-11-13; hand-off rows H2, C2)
- **Make it fit you better** lists every guess in use (`guessesInUse`). The month's own figures lead: our pay, then our
  spending (what the left-over waits for, and what the Dashboard and Needs attention ask for first; critic F4: the spending,
  nearly all of the month's outgo, had come after a card and a 401(k) balance). Then a big one before a small one, in the
  order Our guesses for you lists them (each estimator's `tier * 100 + order`; the guesses' and setup's estimators merged, as
  the Dashboard's `bigGuessInUse` does). Get started's own rows keep their words and stand for the guesses they hold (the
  spending rows, a home's value, each debt's figures, Social Security from pay); every other guess is one row in Our guesses
  for you's words with its figure: "Sam's pay before tax: about $69,000 a year", "Spending: about $4,030 a month", "Credit
  cards: still owed about $2,400, ...", "Your retirement savings at work: about $42,000", "House down payment goal: about
  $43,000". A row that opens one of Get started's questions comes back here (`?back=done&from=plan`). The page shows the
  first three.
- **What to do next**, while the left-over waits on our pay (`spareWaitsOn` "pay" or "both"), starts with "Type your pay"
  ("Your pay is our guess for now, and what is left each month waits for it."), opening the pay question, as the Dashboard,
  Get started's tile and Needs attention ask it (critic F3); Get started's own moves follow ("Type what you really spend" when
  the spending is ours too), three in all. Get started's own move list (`standing().moves`, setup's file) still starts with the
  spending: that is for setup's owner.
- **Your month**, while the left-over waits on our guesses, says what it waits for (`standing().spareWaitsOn`): "Your pay is our
  guess for now, so this waits for yours. With our guess, about $1,370 spare."; "Your pay and most of your spending are our
  guesses for now, ..."; or, as before, "Most of your spending is our guesses, ...". With the pay ours the row opens the pay
  question (a row's builder may give its own `href`).

## Goals with our amount or none (C5 follow-ups, 2026-11-13; hand-off rows H1, N1)
- `goalsWords(gl, gb, money, { guessed })` never says "all on track" while a goal has no amount: "1 needs an amount", "2 need
  amounts". A goal behind on an amount we filled in (`guessedGoals(plan)`: `goals[<id>].target` is a guess in the ledger) says
  so: "1 goal behind by our guess of its amount (it needs about $1,302 more a month)"; with some ours and some typed: "2 goals
  behind (they need about $2,000 more a month), 1 by our guess of its amount". `short: true` (the Dashboard's tile; critic F5:
  it ran to four lines at 320 px) leaves out a need worked out only from our amounts: "1 goal behind by our guess of its
  amount; 1 needs an amount"; a need on an amount the person gave stays (w017). Your plan's row says the whole line.
- The goals row is amber only for a goal behind on an amount the person gave, or past its date; behind on our amount, or a goal
  with no amount, is calm (P7: our own blank never turns anything amber); green only when every goal is counted. The row
  carries `guessed` when any goal's amount is ours.
- The Dashboard's Goals tile says the same line (it imports `goalsWords` and `guessedGoals` from here).

## Check before fix (retirement spec D1, L12; 2026-11-13)
- **What would help** opens Will the money last? at "What this answer rests on" (`#/retirement/projection?check=1&from=plan`):
  check the numbers before changing them. "A few changes would make it last, like working a little longer or spending a little
  less. Check the numbers it rests on first, then see them." only when they would (`smallChangesHelp`: the plan carries 85% or
  more of the yearly spending it plans, `affordable / spendingYearly` from retirement/projection's `savingVerdict`); else "The
  gap is big, so check the numbers the answer rests on first: one may be off. Then see what would help." (Morgan, phone
  households: 24%; Jamie 72%; Robin 99% gets the first).
- `words.js` exports `SMALL_CHANGES_AT` (0.85), `fitRatio` and `smallChangesHelp` for the Dashboard's retirement row.

## One retirement answer (z1, 2026-11-16; tests `tests/one-answer.test.mjs`)

The "Will the money last?" row quotes Quick answers' `answerFor("retire")`, which now gives the answer that stands without the
Social Security not in yet (overview/setup `lastsWithoutSs`, the one rule). No change in this module's code: for Ruth and Sam
(the invented retired couple, Sam with no figure) the row read "Not yet. Not worked out yet: needs Social Security for Sam."
(open, so the head said the plan was not finished) and now reads "The money lasts. You plan to spend $33,360 a year. If
markets do as well as average, your plan can pay for $85,416 a year; less after a run of bad years. Sam's Social Security is
not counted yet." (green; "In short" may name "the money lasts"). Short without it, the row
keeps asking for Social Security, as before.

Fix round (critic P2): that row now carries `add: { words: "Add it", href: "#/retirement/social-security" }` while the answer
leaves a figure out (Quick answers' `withoutSs`; no `add` key at all otherwise, so every other row is as it was), and the view
draws "Add it ›" under the row, outside its link, 44 px tall: the sentence said the figure was not counted but the row only
opened Will the money last?.

## What to do next never hands back finished work (2026-11-26, j1-plan-next-already-done, track b3)
setup/compute.js standing() leaves a focus guide out of the moves once it is done: its journey has `finishedAt`, or its plan
is saved (debt: a saved extra on Pay off debts; home: a home worked out on Buy a home). In place of the debt guide comes the
real-life act the saved plan asks, from Next best action's `debtPlan` and the Debts page's payments: "Pay $500 a month on
Credit cards and Car loan: debt-free by March 2029" / "That is the $400 they ask for plus the $100 a month extra you chose."
(opens Pay off debts). Your plan, the Dashboard and Get started read the same moves.

## The page's order and rows (2026-11-26, j1-plan-layout, p1-30, p1-03, track b3)
- Order: the head with "In short" and the one filled button, then **What to do next** (three rows, each title with only the
  first sentence of its help), then the answers (Right now, ...), then Make it fit you better, What we're counting on (a
  `core/ui/more.js` part, status "not checked yet" / "checked"), Keep it up to date, the end.
- A group's heading follows its rows (`groupTitle`): "Family and retirement" without a life insurance row is "Retirement";
  "Goals and this year's tax" without a goal is "This year's tax", without the tax row "Goals".
- The link to every guess: "See our 1 guess ›" / "See all 9 of our guesses ›" (`guessLink`).
- Under 520 px every answer row is title and figure on the first line, the sentence full width beneath (scoped CSS on
  `.pl-ans`; the Dashboard does the same at 320 px).
- With no move and answers still "Not worked out yet", What to do next says what they wait for (`head.waiting`: "3 answers
  below are waiting for your spending." and an outlined "Add your spending ›" to the first gap), never "Nothing urgent" (p1-01).
- Goals row (j1-goals-on-track): a goal with no date and nothing going in is "not started: no monthly amount yet" (plan/words.js
  `notStartedGoal`, in `goalsWords`, so the Dashboard's tile says it too) and the row is grey, never green; one goal is named
  with its figures ("Emergency fund: $1,000 of $14,500; ..."); with paying off debt picked and a debt plan saved, "Paying off
  debt: done by March 2029." follows.
- Dots (j1-plan-dots): the row's own status, as the Dashboard colours it; a row partly on our guesses keeps it and shows
  "(our guess)" after its title; a row mostly on our guesses is calm (grey) in compute, as before.
- Your month (p1-06, j1-leftover-figures, j1-verdict-gate): "About $3,884 is left each month after tax, bills and saving." (the
  year sum that did not add up is gone from this page); whole dollars, the Dashboard's rounding, also while it waits ("about
  $196 spare"); a saved debt extra is named ("after tax, bills, saving and the $100 a month extra on Credit cards"). While the
  spending is mostly our guesses, Next best action's `spareRange` (our guesses at their usual ends) decides: when the month
  stays above $0 at both ends the row gives "About $386 a month", green, "(our guess)"; when the range crosses $0 it waits as before.
- Goals behind (j2-F38): when what is left over each month (not waiting on our guesses) covers what the goals behind need
  (rounded up to $10), the row says the move instead of the grade, grey not amber: "put $1,050 of the $1,245 you have left
  toward next home and you reach $60,000 by November 2031" (`coverWords`); "behind" only when it cannot.
- Retirement (j3-01): the verdict carries the age it is about (`stopWords`): "The money lasts if you stop at 65", "... if you
  both stop at 65", "... if Ana stops at 65 and Bo at 62"; "(our guess)" when no working adult has an age on file. Get
  started stores the plan's usual age as no age, so 65 picked there also reads "(our guess)": said, not hidden.

## Fix round (2026-11-29, critics of track b3)
- **Who the stop age is about** (`stopWords(plan, today)`): only adults still to stop: a birth date, not marked retired, pay
  on the Income page in their name (an unnamed pay is the adult marked "Me"), and younger than their stop age today. Nobody
  left: no clause ("The money lasts", never "if Ruth stops at 62" for a 72-year-old). With two adults and one still working,
  that one is named ("if Sam stops at 70"). An age nobody typed is the plan's usual one, said in the words: "if you both stop
  at 65, the usual age".
- **One wording for the verdict** (row and "In short"): "The money lasts if ...", "The money only just lasts if ...",
  "Runs out at 67 (you stop at 65)", and "Runs out the year you stop, at 65" when the two ages are the same.
- **What to do next**: each move carries one short line written for it (`moveHelp`): two people's required withdrawals give
  both amounts, two people's life insurance both shortfalls, the employer-match ask says "If they do, put in enough to get every
  dollar of it."; a move with an amount comes before a guide (Get started's order kept otherwise; typing our pay guess stays
  first). With no move and nothing waiting, the worst amber or red answer is named and linked (`head.attention`: "This year's
  tax: About $1,655 left to pay in estimates for 2026: $1,241 of it is past due."); "Nothing urgent" only when none is.
- **The left-over on our guesses** is to the nearest $10, as the Dashboard, Get started's done page and Next best action say
  it; when it stays above $0 at both ends of our guesses the row says "$600 a month" and "Even if you spend a good deal more
  than we guessed, some is still left.", and the "Type what you really spend" move no longer says it "is not known yet".
- **Goals**: a goal with money in it but nothing going in each month reads "nothing going in each month yet" ("not started"
  only with nothing saved); several goals with dates that the left-over covers read "the 3 with dates need about $1,664 more a
  month between them, and the $3,884 you have left covers it (Goals shows each one's amount)", the Dashboard's figure.
- **Layout**: a group of one row has no heading of its own; "(our guess)" beside a title only when its sentence does not
  already say so; the lede says "What we can work out so far is below; the next steps fill in the rest." while answers wait,
  and the waiting card points at the filled button above instead of a second one.
- **Partners' tax row**: each one's own April, from Quick answers' words (taxes/federal README "Unmarried partners").
- Figures: none moved (tests/ub-b3-plan.test.mjs digests every invented household's tax, standing, every row's figure, and the
  pages that say April, against 43cb4f0).

## Your plan agrees with the rest of the app (2026-11-26 review, track ut/t1: j1-order, p1-guesses-contradict, j1-third, p1-plan-long, p1-time-promises; tests `tests/ut-t1-plan-agree.test.mjs`)
- **Order of What to do next.** The acts come in What to do with spare money's order (overview/next-best-action `steps`:
  bills, starter cushion, match, high-debt, full fund, ...), as Get started's `standing().moves` gives them (open[0], the
  guides, open.slice(1)); Your plan keeps every move that is not a guide (`id` not `guide-...`) in that order, then the guides,
  three at most. Two acts are never reordered: the order of the acts is the advice. (It sorted moves with a dollar sign first,
  which put "Build your emergency fund to 6 months" over a 22% card.) "Type your pay" is one of the acts and comes first there.
- **Which debt date.** The debts row and "In short" quote Pay off debts' own headline, the plain case (today's payments, or the
  saved plan: quick/compute.js `answerFor("debt")` = payoff `compute().chosen`), and say so: "debt-free by October 2031 at what
  you pay now"; payments under the interest read "your debt payments don't cover the interest" (the row keeps "This plan never
  ends"). The better date sits on the debt move, from Pay off debts' own `offer(plan, { today, amount: nba.spare.monthly,
  stepId })`, the call its "Put $X a month on it" card makes, under the same conditions (What to do with spare money ready, its
  next step high-debt or mid-debt and not paid from savings, no extra saved on Pay off debts): "Visa card about 22% a year. Put
  $840 a month on it and it is gone by about February 2027." ("them" / "they are" for several).
- **The tax "guess".** `words.js taxFromPay(plan, { today })`: true while `taxes.thisYear.withheldTyped` is not true and
  Withholding's `taxAnswer().from` is "paycheck" or "mixed". It is the tax row's `guessed` (with `fromPay: true`), so a retiree
  with no paycheck is not tagged. It is not one of our guesses (core/estimate's ledger), so with nothing on Our guesses for you,
  "In short" ends "The tax is estimated from your pay.", "Make it fit you better" says "The tax your paychecks take out is
  worked out from your pay until you type it." with "Type it on Federal estimate ›" (#/taxes/federal, its "Federal tax withheld
  so far"), and "See our guesses ›" shows only when that page has rows. "(our guess)" is not drawn beside a sentence that says
  "estimated from your pay"; "Every figure here is one you gave us." never stands under a guessed row.
- **Tax words.** "Owe about $5,253 in April" reads "about $5,253 of tax to pay in April" in "In short" (Needs attention's words
  for a bill); a headline that starts with a name keeps it ("Bo owes about").
- **You, not a name.** Get started's match step and its Social Security lines call the person using the app "you" (their role
  is "self"): "Ask if your employer adds money when you save for retirement"; a partner keeps the name.
- **The head.** With the questions done, the headline is the answer, the Dashboard's own sentence (`head.answer`: dashboard
  `calmHeadline(standing().headline, { underWay: true })`), except the calm one ("You're in good shape.", "Your month and your
  emergency fund look good ...", `CALM_HEAD`) while a row is red, amber or not worked out: "This year's tax needs a look
  first." Under the bar, small: "Your plan so far · step 2 of 8"; then "In short" and the filled button. While the questions are
  not done the head is as before. Empty: "Your plan starts with a few easy questions" / "About five minutes for those, about 20
  for your whole plan. Stop any time." (the Dashboard's figures).
- **Shorter page.** "Right now" stays open; each other group with a heading is a `core/ui/more.js` part (kind "item",
  `answers-<at>`, `groups[].at` its place in `GROUP_TITLES`), shut with "2 answers" / "1 not worked out", and open (no status)
  whenever it holds an amber, red or not-worked-out row. A group of one row is never folded. Opening writes nothing.
- "What to do next" says "In this order." (was "In this order; each opens its page.": the rows' chevrons say it).
