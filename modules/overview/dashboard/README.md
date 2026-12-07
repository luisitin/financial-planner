# Dashboard  (`overview/dashboard`)

**Status:** usable (grows as pages are added)
**Purpose:** the landing page: where you stand and your next move, headline numbers, a setup checklist, and what is
coming.

## The page, top to bottom (with money in the plan)
1. **Where you stand** (added 2026-11-01, the owner: "biggest possible impacts ... experience-based"): "Hi Ana and Bo.", one
   plain sentence (overview/setup's `standing().headline`), three status lines (left over each month, safety cushion,
   retirement: a dot, the figure and a few words; one not known yet says "Add ›" and opens the setup question that
   fills it, `?back=done`), the page's one filled button "Your next move: <first move> ›" and "See all your moves ›"
   (the setup's end screen). It is the setup's end screen kept up to date, so every return starts with it. A nine-agent
   phone walk-through ranked its absence first: the setup said "More goes out than comes in" and the Dashboard said
   nothing about it.
2. The owner's four tiles (Net worth, You own, You owe, Goals; design log 2026-09-15 pass 2), unchanged except that
   their figures step down a size from 8 characters (`ui.stat(..., { link: true })`), so "$572,700" no longer splits
   into "$572," and "700" in a two-across tile.
3. "What to do now" (Needs attention, Import a bank file, Ask a question), unchanged (the owner's three; when the AI helper is off or not answering, `aiHealth()` (modules/ai/health.js, the same check as Ask the plan and Settings) asked at most once a minute and never waited for, the "Ask a question" tile says "The AI helper is off right now, so this opens your plan's own answers" and opens Quick answers instead of a chat that cannot answer; when the oldest balance is 25 or more days old a fourth line in "where you stand" says so, "Your balances: the oldest is from 10/1/2026, 31 days ago · Update ›", opening Update my balances, not as a card here).
4. The setup checklist: folded to one line once every step is done, or once "Set up my plan" is finished ("Set up your
   plan: done ✓", with "Change an answer" inside); the assumptions step then stays a to-do on Needs attention. While
   the where-you-stand card shows a move, the checklist's "Do step N" is outlined, so the page keeps one filled button.
5. "What is coming", unchanged (the owner's choice, design log 2026-09-15: "leave as is for now, once built it won't
   exist").

An empty plan: the hero says "Start with a few easy questions. It takes about five minutes."; "Start here" opens with
Set up my plan; the checklist's button is "Do steps 1 to 5 in one go: Set up my plan" (the setup writes the accounts,
people, income, spending and goals those steps ask for). Without the setup page (switched off), the old wording and
"Add your accounts".

## Counts that tell the truth (2026-11-01, round 2 of the owner's experience list)
- The Goals tile says how far behind in money: "4 behind, about $2,242 more a month, 1 past its date" (overview/alerts `goalsBehind`: each goal behind its pace adds `neededMonthly - monthly`, the sum Needs attention gives; a goal past its date is counted apart, because its whole remaining amount is not a monthly figure); it read "4 behind".
- "Needs attention: N things" counts what needs a look; housekeeping chores are left out (overview/alerts `total`).
- Once Set up my plan is finished, the folded steps line reads "Set up your plan: 5 of 6 done" while a step is open; "all 6 steps done ✓" only when every step is. It read "done ✓" with a step still open.

## One next step, one count (stress test 2026-11-11, claude-f)
The owner's words: "easy to know next step". The page has exactly one filled button, chosen by `homeNext()` in compute.js
(tested for every kind of household), so the Dashboard, Get started and Your plan name the same next thing with the same count:

| household | the one filled button | count shown |
|---|---|---|
| nothing answered | "Set up my plan" in the hero, on the first screen, opening question 1 (`#/overview/setup/you`); under it a plain preview "Your plan will show" (four lines, no numbers, nothing to tap) | none |
| part way through the questions (with or without an account) | "Continue your plan: question 3 of 7" (the welcome screen counts as question 1) | the question only |
| questions done, no account ticked | "Continue your plan: Your month" in the hero, "See your plan so far" under it; tile "Change an answer" | "step 2 of 4" in the sentence |
| a plan in use, path under way | "Continue your plan: <step>" | "Your plan: step N of M" |
| a plan built by hand, the questions never opened | "Continue your plan: Set your first goal" (the path's first step is done by the five basics) | none; the basics list stays open |
| path complete | "Your next move: <move>", else "See your plan" | none |
| the questions turned off on this device | "Do step N: ..." under the six basics (design log 2026-09-15, round 1) | the basics' |

While a filled button above already says the next thing, the six basics never add a second next thing or a second count with
the word "step": they fold to "What's in your plan: N of 6 basics" (the folded form of 2026-09-15 pass 2), and the guesses
cards draw their first button outlined (`quiet`). The where-you-stand sentence is setup's `standing().headline`, trimmed by
`calmHeadline()`: no "the moves below" (nothing below is a list of moves) and, while the path is under way, no "X is next"
beside a button that continues the path. Words only; no figure changes. Rows: "Left over each month" says only what is
missing (pay, spending); "Retirement" says "Needs what you spend each month" when Social Security and the ages are known and
only the spending is missing, and the retirement-savings row opens "What do you have?" (where the tick is), not the amounts
screen. Months of cash use `monthsNear()` (core/words.js): 2.8 of 3 is "2.8 months", never "3 months" beside "Aim for 3".
On a phone under 360 px each row's explanation goes under its figure, so the filled button is at the first screen's edge.

The check-in row (`checkInDue`) shows all month while the month just ended is not checked in on, and opens that month
(`?month=`); once checked in it says "October check-in done ✓ · Next: early December, to look back at November" (not while
the balances row is due). The six basics' fold no longer carrying its own filled button is a consequence of the 2026-11-06
rule (one filled button continues the path), not a new decision; noted for the design log on the workboard.

## The month's check-in (2026-11-02, round 3 of the owner's experience list)
(Since 2026-11-11: all month, see "One next step, one count" above.) While the month just ended has no entry in `plan.reviews`, the "where you stand"
card has one row "Your October check-in · Start ›" opening the Monthly review. Its first step is the balances, so the
row takes the stale-balances row's place instead of adding a second one; the owner's three What-to-do-now cards stay.

## When the bank shows more going out (2026-11-02, round 4)
With setup's `standing.bank` (the bank files show clearly more going out than Expenses lists), the left-over row is amber,
says "By your plan. Your bank shows about $5,350 a month more going out" and opens Expenses; the headline and the first
move say the same. A row reading $3,804 in green beside a bank that shows the household short was the round-4 finding.

## Our guesses' cards (smart guesses C7, 2026-11-06; spec 11.3)
With a day (and the guesses registry merged from every manifest, `registryOf`), `compute(plan, { today, estimators,
tables })` adds `guesses` (overview/guesses `guessCards`) only while one applies: `{ fill, missing, upgrade, first }`.
The shell's own `compute(plan)` (no day) has no such key, so every other reader of `ctx.derived` is as before. The view
shows one card, `first`, only with money in the plan: "Fill in what you skipped" (blanks a plan made before the guesses
has: a debt picked with no balance, or no spending at all; compact, no rows fold; question 6's open questions as
chips; a line of what else the tap changes) or "Is something missing?" (a typed list far below what households like
this spend) right under "where you stand" (C7 UX review 2: a green "Left over" with the card a screen below read as
money to spare), else "Better guesses are ready" (the older Get started figures, its first two changes with their
why-lines, "Plus one small change of under 2%.", "See all on Our guesses for you ›") after the money tiles. While fill
or missing is up, the rows of "where you stand" that it decides wait on it and lead to it (one way to fill in
spending, UX review 4): "Left over each month" ("Depends on your spending: not counted yet", "...: your list may be
missing about $2,460 a month", or with a debt alone "Depends on what you owe: not all counted yet"), "Safety cushion"
when it is open and the spending is not counted ("Needs your spending"), and "Retirement" whatever its verdict
(`retireWaitRow`, below): no coloured dot, "See below ›", `#/overview/guesses`, and a tap scrolls to the card.
(The headline and the next move are overview/setup's `standing` and Next best action's, another batch's files.) Each
card lists what its filled button writes; nothing is written before a tap; "Not now", "That's everything" and "Keep the
old ones" write only the answer. The green line a tap leaves is kept in a module-level `pending` and shown where the
card was on the next render, with an outlined "Undo" after a tap that wrote figures (overview/guesses `sayNotice`). The
cards are drawn by overview/guesses `fillCard`, `missingCard` and `upgradeCard`; "What is coming" is not touched
(DESIGN_LOG 2026-09-15). Not changed (designer-lane words outside the cards): "You owe ... loans, cards, mortgage"
lists every kind whatever is on file (C7 UX review 12).

## The first day (2026-11-02, round 4)
- Set up my plan stopped part way: the start-here tile says "Question 3 of 7. Next: your ages. Pick up where you left off"
  and links to that screen (start/compute.js `setupCard`, the same card Get started shows). With money in the plan the
  six-step card becomes one card, "Set up my plan: question 4 of 7", with "Pick up at question 4"; the old six-step list
  and its "Do step 1: Add your accounts" (the raw form the questions replaced) no longer show beside it.
- Finished with only the assumptions look left (also on Needs attention), the folded line reads "Set up my plan: done ✓",
  not "5 of 6 done" right after "You did it".
- The check-in row uses monthly-review's `checkInDue`: a plan made this month is not asked about last month.
- The Goals tile counts a goal waiting its turn apart: "1 starts in April 2028" (alerts' `goalsBehind`).

## Inputs
Reads the plan sections listed in `needs` only to decide which setup steps are done. Money
numbers come from other modules through `ctx.computeOf("balance/net-worth")` etc.; where you stand from
`ctx.computeOf("overview/setup", { today, screen: "done" }).standing` (about 14 ms for the family fixture).

## Outputs
`steps[]` `{ key, label, done, go: [group, id] }`, `doneCount`, `total`, `next`, `setupFinished`
(`plan.guide.setup.finishedAt` is set), `hasMoney`, `noteCount`.

## Formulas
None.

## Edge cases
A step whose target page does not exist yet shows a "page not built yet" pill instead of a link.

## Tests
`module.test.mjs`: checklist counts; a finished setup folds the checklist while it still knows what is open.

## Safety cushion while costly debt comes first (round 4, 2026-11-02)
The "Where you stand" Safety cushion line uses setup `standing().cushionLater`: a grey dot (since uu-u1, 2026-11-26; it was amber) and "Enough for now; N months after the costly debt" instead of a red dot and "Aim for N months" when the plan pays costly debt before the full fund.

## Review fixes 2026-11-02 (setup resume)
The "pick up at question N" card shows only while a step of the plan is still to do (the assumptions look aside). A plan built on its own pages after the first question keeps its "N of 6 done" checklist or the folded "done" line.

## Short on the careful month (review 2026-11-02)
When the left-over figure is below 0 only because Side income's "count on" holds part of uneven pay back (no bank gap, not
drawing in retirement, Next best action's `spare.held` above $0.50), the "Left over each month" row reads "In a lean
month. When all your uneven pay comes in, $X is left" (X = spare + held; "it is still $X short" when that is below 0),
and the sentence above the rows is setup's own. Review 2026-11-02, round 5: the sentence and the figure come from setup's
`standing()` (`headline`, `lean: { full, about }`), so the setup's done screen and this card say the same; the card no
longer works out a held amount or a sentence of its own. The row's figure is `lean.about` ("about $X is left"), to the
nearest $10 as every page says it. Test: `module.test.mjs`. A full month within $5 of $0 (second review of round 5):
`lean.kind` "even" (Next best action's `spare.fullKind`) reads "In a lean month. When all your uneven pay comes in, it only
just about breaks even", never "about $0" (test: `overview/setup` `module.test.mjs`).

## Ideas / not yet
- Headline cards for cash flow (this month), next bills, goal progress, plan health score.
- Alerts feed (low balance, budget overrun, rebalance drift, stale snapshot).
- "Next best action" from the r/personalfinance flowchart (see docs/RESOURCES.md).

## One first step (review 2026-11-11, claude-r round 1, claude-f)
`firstStep(plan)` says the path's first step one way for the Dashboard (homeNext), Your plan, Get started and the quiet row at the bottom of every page: `questions` (started, not finished: "question q of 7"), `start` (never opened and no accounts yet, even with pay or people in: "Set up my plan", as Next best action says it), or `basics` (never opened, accounts in: the first missing basic), else null (N4, N5 and their attack). On a phone under 360 px wide the check-in row goes under the filled button, so the button stays on a 568 px first screen (N10).

## Left2 merge (2026-11-11, claude-c)
Get started's where-you-stand sentence no longer says "the moves below" at the source (setup README, W b); `calmHeadline`
still trims the old words and now also drops the new "Your next move starts there." while the path is under way.

## Left2 fix round 1 (2026-11-12, claude-c; tests `tests/left2-fix1.test.mjs`)

The month's row reads "Short each month" with the amount as a plain figure when the month runs short (never "-$550 Left over
each month"), and with a typed leftover below zero and goals it says what the goals add (L-3). While the month waits on our
guesses the row keeps the name "Left over each month".

## "Look over our guesses" (smart guesses C5 B7, 2026-11-13)
The checklist's sixth step was "Check the assumptions (inflation, returns, retirement age)", done by Assumptions' own
`reviewedAt`. It is now **"Look over our guesses"** (short label the same), linking to Our guesses for you
(`overview/guesses`), and done once "These look fine" was tapped there (`guide.guessesLookedAt`), or when no big guess is in
use in a plan that holds something (`bigGuessInUse(plan, estimators)`: any ledger entry or older flag whose estimator weight is
"big", or whose key no module defines any more; the weights come from the registry the view passes, else the guesses' and
setup's own estimators merged). The key stays `assumptions`, so every reader of it (the one next step, Get started's path, the
checklist fold) keeps its place; the next step is the same either way (a test runs it on the fixture plans). The market
assumptions are planning choices, one tap away in that page's fold.

## Each waiting figure says what it waits for (C5 follow-ups, 2026-11-13; hand-off rows H3, C1, N7, C3)
- **A figure that cannot be worked out** (left over, emergency fund, retirement) says setup's `standing().tileWhy`, the reason Get
  started's summary gives on the same tile ("Needs your savings", "Needs what comes in" for a household where nobody works), its
  period dropped; the retirement row opens the question `standing().tileAt.retire` names ("What do you have?" when the savings
  are what it waits for). "Needs a few more of your figures" still opens Will the money last?, which lists them.
- **The left-over while it waits on our guesses** says what it waits for, by `standing().spareWaitsOn` (spending, pay or both;
  critic M1), in the summary tile's own words (`SPARE_WAITS`, the same strings as setup/view.js: a test reads both): "Depends on
  your pay. With our pay guess, about $1,370 spare" with "Type your pay ›" to the pay question; "Depends on your spending. With
  our spending guesses, ..." with "Type yours ›" to the spending question; both: "Depends on your pay and spending. With our
  guesses, ..." (the tile's two lines are one sentence here, so the pay and spending are named once; `spareWaitsRow(st, money)`).
- **Goal amounts left blank** (`guessCards().first === "goals"`: a card that holds only a home or education goal's amount) never
  put the month or retirement rows in the waiting state (`gc.waitsMonth` decides that, not `gc.first`): the card shows after the
  money tiles, its button outlined, and its tap writes the goal amounts alone (`fillCard(..., { only: "goal", quiet: true })`).
- **The Goals tile** is Your plan's goals line (`goalsWords` and `guessedGoals` from overview/plan/words.js, said once): a goal
  whose amount was left blank is "1 needs an amount", never "all on track", and one behind on our guess of its amount says so
  in the short form (`short: true`; critic F5: the full line ran to four lines at 320 px), the need worked out from our amount
  left to Goals and Your plan: "1 goal behind by our guess of its amount; 1 needs an amount" (hand-off H1, N1).
- **Retirement, short or tight:** "Small changes help" only when they would (plan/words.js `smallChangesHelp`: the plan carries
  85% or more of the yearly spending, from `computeOf("retirement/projection")`); else "Check the numbers first", which opens
  Will the money last? at "What this answer rests on" (`?check=1`; retirement spec D1, L12: Morgan, whose plan carries a quarter
  of the spending, read "Small changes help").

## Inside a pretend family (gap design #20, 2026-11-13, by claude-b)
While a pretend family is on screen (`ctx.store.demo()`, `core/demo/README.md`) the page's one filled button goes through
`lookNext()` (`core/demo/names.js`): "Continue your plan: Your month ›" reads **"Look at: Your month ›"**, and the
"Your plan: step 2 of 8" line above it is left out. Same link, same kind; any other label ("See your plan", a next move)
is unchanged. `homeNext()` and every figure are untouched, so the person's own Dashboard is exactly as before.
Test: `tests/demo.test.mjs` ("the Dashboard's button inside a pretend family").

## "Make our guesses yours" (smart guesses C8, 2026-11-14; spec 11.3; tests `tests/guess-ranking.test.mjs`)
- compute: `yours` = `makeYours(plan, { estimators, tables, today, ranked })`, only while it applies (absent otherwise):
  while one of our guesses that change the answers (Our guesses for you's measured ranking, tiers 1 and 2, when its memo is
  for these figures, `rankedFor`; else the estimators weighted `big`) was made or moved since the last "These look fine"
  (overview/guesses `newSinceLooked`: `guide.guessesLookedAt` and `guessesSeen`). Its numbers are that page's own (its
  compute, with the same ranking): `total`, its "N to look over", and `top`, how many of those the ranking found change an
  answer (only with the ranking). A frozen guess is left to the guesses page.
- view: one card after the money tiles, only when no other card about our guesses is up (one at a time, as before):
  "Make our guesses yours", one sentence per case (`yoursWords`: "32 figures are our guesses; 6 of them change your answers
  the most."; before the ranking: "32 figures are our guesses; the ones that change your answers most come first."; one:
  "One figure is our guess, and it can change your answers."), and an outlined "Look at them ›" to Our guesses for you
  (critic F5, F8: the card said 22 above a page that said 32, in a longer sentence). The page's one filled button stays the
  next step. Nothing is written on opening the Dashboard or the page it links to.


## The retirement line says what Will the money last? says (gy1, 2026-11-16, claude-b)
The whole-app sweep found the Dashboard saying "Retirement: Needs Social Security for Sam" for the invented retired couple
while Will the money last? said "The money lasts". The Dashboard's rows come from Get started's `standing()`, which runs
the retirement check only when `retirementKnown` (every adult has a birth date and a Social Security figure, a line on
Income, or "won't get it"); Will the money last? runs without that gate, counts no Social Security for an adult with none,
and says so first ("Sam's Social Security is not counted yet, so this page looks worse than it is").

The row is now `compute.js` `retireRow(st, { plan, today, back, proj })`, the view's branches moved there word for word
(so a test reads them), with one change, `answerWithoutSs(plan, { today, proj })`:
- only while Social Security is the one thing missing (on a copy, each adult `ssMissingFor` names is marked as not getting
  it, `guide.setup.ss[id] = "none"`, what the page's "Sam won't get Social Security" button saves; the copy must then be
  checkable, so a missing birth date keeps the ask);
- and only when Will the money last? says "on track" without it (its own compute, `proj` when the caller has it). More
  income can only keep the money lasting, so that answer stands: the row is the one a checked plan gets, from `standing()`
  of the copy, naming whose Social Security it leaves out (`ssLeftOutWords`: the other adult by name, else "your"; gy1 fix
  F2, P2): "The money lasts, even without Sam's Social Security" / "On track" (green), or "Partly our guesses of your
  spending, without Sam's Social Security" / "On track" while our guesses carry it. (Your plan, Health score, the Timeline
  and Get started still ask for Sam's Social Security; the row now says it is not in, so the pages agree on that, and
  the page it opens begins with "Sam's Social Security is not counted yet".)
- Short or only just lasting, the missing figure could change the answer, and the page's first thing is "Add Social
  Security": the row keeps "Needs Social Security" / "Add ›", as before. Nothing is written; nothing new on screen.

Ruth and Sam (the invented retired couple, Sam with no Social Security figure): "Retirement: The money lasts, even without
Sam's Social Security, On track",
as Will the money last? says ($85,416 a year it can pay for against $33,360 planned). The 14 households' singles and
couples with no Social Security and money that runs short (01-07, 09-13) keep "Needs Social Security". A test over every
invented household (`tests/month-agree-invariance.test.mjs`) checks the row against the page's answer: the page not ready,
an ask; "The money lasts", "On track"; "It lasts, just", "Tight" or the Social Security ask; "Runs out in YEAR (age A)",
"Short at A" or "Needs a look" or the Social Security ask; "We don't know yet", "Not known yet" or an ask; and that every
other household's row is the one the 398a01e view built. The cost: one more `standing()` of the copy (about 20 to 60 ms
in Node) only for a plan missing Social Security whose money lasts.
Not done then: Get started's done screen, the Timeline, Needs attention and the other pages that gate on `retirementKnown`
still said Social Security was needed for such a plan. Done in z1 (below): the answer moved into `standing()`.

### One answer on every overview page (z1, 2026-11-16)

`answerWithoutSs` and `ssLeftOutWords` are gone from this file. The rule is overview/setup's `lastsWithoutSs(plan, { today,
proj })` (its README, "One retirement answer"), asked inside Get started's `standing()`, which then carries the answer
(`retire` and the fields worked out from it) and `withoutSs: "Sam's Social Security"`. `retireRow(st, ...)` reads `st` as it
is: no second `standing()` of a marked copy (the 20 to 60 ms above are gone) and no second copy of the rule. The row's words
are unchanged for every invented household (`tests/one-answer-invariance.test.mjs`: the row's digest is the e223a42 one for
all 49 plans), and Get started's tile, Your plan, Quick answers, the Timeline, Health score and the path's "Your retirement"
step now say the same (`tests/one-answer.test.mjs`).

While a card under "where you stand" waits on the spending or the debts, the row is `retireWaitRow(row, wait)` (compute.js;
fix round, critic P1). It read "Depends on the figures below" whatever it waited on, so for Ruth and Sam, whose list may be
missing about $1,220 a month, the first screen said that while Your plan, Quick answers and the Timeline one tap away said
"The money lasts". Now, one sentence per case, still with no dot, "See below ›" and the tap to the card:
- the list may be short ("Is something missing?") and the row's answer is "The money lasts" (green, not on our guesses):
  "The money lasts on what you listed" (spoken "Retirement: see below. The money lasts on what you listed.", `said`);
- the list may be short, any other answer (or one partly on our guesses): "Depends on your spending list. Check it below";
- spending skipped ("Fill in what you skipped"): "Depends on your spending: not counted yet" (the left-over row's words);
- a debt skipped: "Depends on what you owe: not all counted yet".
After "That's everything" the card goes and the row is `retireRow`'s again ("The money lasts, even without Sam's Social
Security" / "On track"). The first-view count (qa/first-view-node.mjs) for Ruth and Sam stays at 196 words (the
page's entry is 200).

### A row's screen-reader label says each sentence once (z1 (c), 2026-11-16; test "z1 (c)")

Each row is one link whose spoken label is built by `rowLabel(r)` (compute.js): `"<name>: <figure>. <line>."`, with "not known
yet" for the figure of an open row. The line under a row may end with its own period: the left-over row ends with the year's
saving sentence. The label used to add a second one, so a screen reader met "... in checking and savings.." for the invented
retired couple once their spending list is confirmed. Now the line's own trailing periods are dropped before the one stop is
added: "Left over each month: $3,003. After tax, bills and saving. About $36,000 a year builds up in checking and savings."
Two cases the same function settles: a row with no figure (the "October check-in done" row) reads "<name>. <line>." instead of
"<name>: . <line>."; an empty line adds nothing. What is on screen does not change. An open row may carry its own spoken
figure (`said`): the retirement row that lasts on what is listed says "Retirement: see below. The money lasts on what you
listed.", never "not known yet" before an answer (fix round, P1).

## The owner's usability review, 2026-11-26 (track ub-b4)
Words and layout only; no figure changes (tests/ub-b4-dashboard-invariance.test.mjs digests the compute, the next step and the
retirement row's figures over 52 invented plans against commit 43cb4f0). Tests: tests/ub-b4-dashboard.test.mjs.
- Where the plan is kept (p1-21, j2-F04): the hero said "on your own computer" to a phone. It now says "Everything about your
  money in one place. It stays on this device; nothing goes to the cloud." (`PRIVACY` in view.js, Get started's sentence).
  A device connected to the PC (`store.backend()` "server", the pill "Saved on your computer") reads "It is kept on your own
  computer; nothing goes to the cloud." (`PRIVACY_PC`, `privacyWords`; fix P4: "this device" was wrong there).
- One start on a new phone (j2-F05, p1-04): "Set up my plan ›" opens the first question directly (the link Get started's "Let's
  go" uses), not the setup's own welcome, which repeated the hero. Under the button a plain preview, "Your plan will show": what
  you own and what you owe; what's left each month, after tax, bills and saving; whether your money lasts once you stop working;
  your next moves, in the order that helps most (`WILL_SHOW`), then one quiet line, "Rough numbers are fine. Stop any time."
  (`WILL_NOTE`, the setup welcome's reassurance; fix P13). The link carries `?from=home`, so question 1's own "‹ Back" returns
  to the Dashboard (setup view.js), not to Get started's welcome. A long filled label is balanced over two lines
  (`text-wrap: balance`), so "›" is never left alone on the second (fix P14). The six numbered basics ("What your plan will hold", "What's in
  your plan: N of 6 basics", "Set up your plan: all 6 steps done ✓") are no longer drawn while a filled button above names the
  next thing, in any state: they were a second walk in another order than the questions. Only with the questions turned off
  on this device does the checklist with its own "Do step N" stay. (Section 4 above and the "built by hand" row of the table
  describe the page before this round.)
- One decision when only the spending is missing (p1-05): while the guesses card would hold the spending and nothing else, the
  where-you-stand card says "What you spend is missing." (never a count of missing figures: the rows that wait on the spending
  are not drawn, so "one figure" was not always true; fix P6), "Typical for a household like yours: about $2,910 a month."
  (", besides the mortgage" when its payment is counted apart), drops the rows that wait on the spending, and right under that
  line offers a filled "Type what you spend ›" and an outlined "Use $2,910 for now" ("Use the typical figure for now" while
  amounts are hidden; fix P12). The filled one opens Get started's own spending question, one box ("Your best guess for a
  normal month"), whose Save returns here (`back("spend")`: `#/overview/setup/spend?back=done`, or the questions picked up
  where they stopped; fix P1: Expenses offered the same guess again before its form). The outlined one runs the guesses page's
  own `useFillGuesses(draft, { only: "spend" })` and writes `guide.fillSkipped` "used" as "Use these guesses" did (fix G2),
  then says the card's green line with Undo. The rows that do not wait on the spending ("Retirement ... Add", "Your balances")
  come after the two buttons (fix P5). No separate card then; the health-insurance question stays on Our guesses and Expenses.
  A card that also holds a debt or a goal amount is unchanged.
- Rows on a phone (p1-03): below 520 px every row is title and figure on the first line and the sentence full width beneath (the
  layout that began only under 360 px). The 320 px rules that move the check-in row under the button stay at 359 px. The
  title is its own box (`.db-t`, `flex: 1 1 0`) that wraps, so at the largest text the figure stays on the first line in every
  row (fix P15).
- The left-over row (p1-06): "After tax, bills and saving" only (the debt-extra wording stays when extra goes on a debt). The
  year's building-up sentence (`standing().yearWords`) is no longer drawn here; Next best action keeps the full sum.
- Tiles (p1-34): nothing owed is "Nothing" (no small line); no goal is "None yet" with "Set one"; the Goals tile's small line is
  one clause of plan/words.js goalsWords, shortened by `goalsTileLine()` in compute.js ("3 behind", "1 behind (our guess)",
  "1 past its date", "Starts in December 2026", "All on track"); Net worth's default line is "Owned minus owed"; You own says
  "$33,700 in cash or easy to sell"; You owe "Loans, cards, mortgage". The figures are unchanged. A word in place of a figure
  takes the stepped-down size (`long`, as a six-figure amount), so "Nothing" is never the loudest tile and matches "None yet"
  (fix P7). No cash at all: the emergency fund row's figure is "None yet", never "0 months" (fix P9).
- The age the retirement answer is about (j3-01): the row says it, from the plan's own ages (a person's retirementAge, else
  Assumptions', else 65) of the adults still working: "The money lasts if you both stop at 65" (Pat and Lee), "The money lasts
  if you stop at 65 and Bo at 62" (Ana and Bo), "... if Sam stops at 70, even without Sam's Social Security", and before a
  verdict that is not good: "If you stop at 65: check the numbers first" (Morgan, beside "Short at 65"), "If you stop at 67:
  small changes help" (Robin; fix P3). "(our guess)", with no-break spaces so it never splits (fix P11), only while none of them
  typed an age, none answered Get started's ages question (`guide.setup.ss[person]`: an answer of 65 is stored as no age of
  one's own; fix P2) and Assumptions still holds 65; nobody still working (Ruth): no age. `retireAgeWords()` and
  `withRetireAge()` in compute.js; `retireRow()` itself is unchanged, so every page that compares its sentence (one-answer
  tests) still reads the same answer. The figure ("Short at 82", "Tight") keeps its words.
- What you own, mostly our guesses (j1-reveal-headline-guess, the Dashboard's part): when our guessed balances are more than half
  of what you own (net worth compute's `guessedAssets`), the You own tile's small line names it: "Mostly your car: our guess,
  $11,000" (two small lines at most at 390 px; fix P8: the longer words ran three), the largest guess that alone is over half:
  a vehicle reads your car, a home or land your home, anything else its own name up to 14 letters; else "Mostly our guesses".
  Net worth beside it then says "Mostly our guesses", not "Partly" (fix P8). `ownGuessLine()` in compute.js. Nothing owned
  reads "Nothing"; none of it in cash reads "None of it in cash or easy to sell", never "$0 in cash ..." (fix P9). Moving the tile after the month (the review's
  (b)), the liquidity page's mark (c) and a way to leave the car out (d) are not part of this page's change.

## The Dashboard agrees with the pages it points to (owner's usability review 2026-11-26, track uu-u1; tests `tests/uu-u1-dashboard-agree.test.mjs`)
- **What each row's colour means.** Green: good. Amber: something needs doing. Red: bad. Grey: nothing to do now, or not known
  yet. The emergency fund that waits on purpose while costly debt is paid first (setup `standing().cushionLater`) is grey, as
  on Your plan ("calm") and Get started's done screen (j1-dashdot; design log 2026-11-26 "Goals and dots tell the truth").
  "Aim for N months" with no reason to wait stays amber, and red as before.
- **Nothing saved for retirement yet** (j1-retire): when the plan says nothing is saved (a 401(k), IRA or Roth on file at $0, or
  Get started's saving answer "None": projection `nothingSaved`) and the answer is not known for that reason
  (`standing().retireSavingsUnknown`), the row reads Will the money last?'s own sentence: "Nothing saved yet: $100 a month from
  now would be about $94,600 at 65" (renterDebt), "Try it ›", opening that page; grey dot. `startLine(plan, { today, proj, st })`
  in compute.js. Source: the figure is `startSaving` of modules/retirement/projection/compute.js (the future value of a level
  saving, in today's dollars; that file cites it), called with the inputs that page's `startBlock` uses (the first person still
  to retire, `retireBy`; the years to their stop age; the plan's returns, inflation and share in stocks) and its starting amount
  of $100 a month (`START_MONTHLY`, the middle of `START_CHIPS`). Nothing is copied: a test compares the two drawings. A plan
  that has not told us its savings keeps "Add your retirement savings to see". `retireRow()` is unchanged; the view puts the
  sentence in place of its row.
- **No check-in while the spending is missing** (p1-dash-action-mismatch): in the one-decision state ("What you spend is
  missing.") the "Your <month> check-in" row is not drawn: it looks back at spending the plan does not have yet. Every other
  state keeps it.
- **The household is greeted** (j7-dash-name): "Hi Ana and Bo." with two named adults, "Hi Riley." with one (the self
  person's name), else "Where you stand"; dependents never; "Me" is no name. `greeting(people)` in compute.js.
- **Never calm over a warning**: `headWithAttention(head, alerts)` in compute.js. A calm sentence ("You're in good shape ...",
  "Your month and your emergency fund look good ...") while Needs attention holds an alert at level "bad" or "warn" (its
  `counts`; chores and "info" are not counted) reads "One thing needs a look ›" (the retired couple with estimated tax past
  due) or "N things need a look ›", a link (44 px tall) that opens Needs attention. Five words, because the page's first view
  may not grow (tests/first-view.known.json) and the two-name greeting already adds two. Any other sentence is unchanged. The alerts are worked out once, before the card, and the tile reads the same answer.
