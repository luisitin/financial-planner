# Goal prioritiser  (`goals/prioritizer`)

**Status:** usable (phase 4)
**Purpose:** The money left each month for goals, shared out by priority and date: what each goal gets against what it needs and gets now, which arrive on time, how late the rest would be; one tap sets those amounts on the Goals page.

## Inputs
`goals` (through goals/goals compute: what each needs a month to arrive on time), the money left each month (overview/next-best-action `spare`: gross pay less tax, spending and retirement saving, plus what already goes to goals), `whatIfs.prioritizer.available` (an amount you set instead). Writes `whatIfs.prioritizer = { available }` and, on "Use these amounts", each goal's `monthly`.

## Outputs
`compute(plan, { today })` -> `{ ready, available, fromPlan, override, rows: [{ id, name, icon, priority, targetDate, needed, current, allocated, onTime, finishMonths, slipMonths, noDate }], neededTotal, allocatedTotal, leftover, short, count }`.

## Formulas
- Available = the amount set, else max(0, spare + goal saving now).
- Open goals (not done, something left) sorted by priority (must have, want, nice to have), then by date (no date last).
- Pass 1: each dated goal gets min(what is left, what it needs a month to arrive on time).
- Pass 2: what is left goes to undated goals in order, each up to a twelfth of what it still needs.
- Late by = months to finish at the amount it gets (set-aside money growing at the goal's rate plus the monthly amount, `goals/house` `solveMonths`) - months to its date. A goal that gets nothing is "nothing left for it".

## Tests
`module.test.mjs`: no goals, the family all on time (order, amounts equal to need, leftover), too little money (who waits and how long, the shortfall), an undated goal getting what is left.

## Round 8 (2026-11-06): past-due goals (item 18)
A goal whose date has passed is due now (Goals' `dueNow`), not a month's share: it is left out of the rows and listed in
`pastDue: [{ id, name, icon, dueNow, targetDate }]` (only when there is one), and the page says "Child 2's college: its
date has passed, and $103,000 is due now. Set a new date on Goals, or mark it done." Before, its whole remainder was its
"needed a month" and took the money first. Next best action's dated-goal step gives each goal behind its pace the same
`neededMonthly` this page allocates (round 8 item 3), so both pages say one monthly figure. Test: module.test.mjs "round 8".

## Round 8 batch 2 review fixes (2026-11-06)
A goal whose date has passed reads "Boat: its date has passed, with $8,000 still to go. Set a new date for it on Goals, or lower
its amount if less is needed." ("mark it done" was said where no button does it). Test: module.test.mjs "round 8 review UX 4".

## Touch and input stress test (2026-11-11, claude-g)
- "Use these amounts" asks first, naming the goals and their amounts, keeps the amounts it replaces, and its green line carries
  "Put back my amounts". Once every goal uses the shared-out amount, a sentence replaces the button (x-4).
- "Put back my amounts" restores a blank amount as blank (tester 2026-11-11).

## Remove with Undo (usability batch ue, track e1, 2026-11-26)
"Use these amounts" writes at once (no pop-up); the green line names what changed ("Monthly amounts set on 3 goals: Replace Bo's car $200 to $350, ...") and keeps "Put back my amounts".

Use these amounts (e1-P4, e1-P7): the kit's green line with its Undo inside it, brought into view; Undo puts every amount back exactly (a blank stays blank): "Your own monthly amounts are back."

## Today, then with these amounts (2026-11-30, usability batch uf, item p5-prioritizer-on-time)
The page opens on an answer from compute (view.js `answerOf(d, money)`): the title says what is true today, the sentence
what the amounts below would do, and the one filled button, "Use these amounts", stands under it in the same card (fix P7:
"Every goal can arrive on time" was the headline while all four were behind, and the button sat below the first screen).
- every goal already gets what it needs: "Your goals are on track" / "All 4 already get what they need to arrive on time."
- behind today, the amounts fix it: "All 4 goals are behind today" (one: "Your goal is behind today"; two: "Both goals ...";
  some: "1 of your 2 goals is behind today") / "These amounts get every one there on time." (what is left, $1,548 a month, is the tile beside it)
- not enough: "Not every goal can arrive on time" / "With the amounts below, 1 arrives on time, 1 arrives late and 2 get
  nothing." (fix P3: three outcomes counted, on time, late and nothing left, and each that is not zero named; it said "the
  rest arrive late" while two got $0); one goal: "Your goal cannot arrive on time" / "There is nothing left for it." (it
  said "There is not enough for all of them ... it arrives late" for one goal at $0)
- a goal whose date has passed is said first: "Japan trip's date has passed" / "$6,800 is still to go for it: give it
  a new date on Goals, or lower its amount if less is needed. For the other 3 goals, ..." (it was never counted, so the page said "Every goal can arrive on time"
  or, alone, "Your goals have no dates yet"); several: "2 goals' dates have passed"
- no dates: "Your goals have no dates yet" (one: "Your goal has no date yet ... Give it a date on Goals").
Each row says what is true today first, in amber when the goal gets less than it needs now ("behind today"), then what
the amount on the right does ("on time with this amount (6/30/2027)" in green; "2 years late with this amount" in amber;
"nothing left for it" in red) (`rowStates`). The tiles read "You can put toward goals" and "Left after every goal" (or
"Short of what they need", "... it needs" for one goal). The card is "Suggested amounts" (it was "The amounts we suggest", until batch uy), with a "Goals" link; "Use
these amounts" acts at once with the kit's green line and Undo, as batch ue made it. Two quiet rows follow
(core/ui/more.js): "Set my own numbers", the money-for-goals box with an outlined Save (it opens with "Saved. <the
answer>." after its Save), and "How this is worked out": must-haves first, then wants, then nice-to-haves, the nearest
date first within each (fix P11: it was filed under "Set my own numbers", and its Save was a second filled button).
Test: tests/uf-f3-round2.test.mjs (every invented household and the critic's three cases), module.test.mjs S11.

## One rounding, and More on this as questions (usability batch uy, track y1, 2026-11-26; p5-goals-on-track-contradiction, kit j92)
- `monthlyToSet(x) = x > 0 ? ceil(x - 1e-6) : 0` (compute.js, pure): "Use these amounts" writes each goal's suggested
  amount in whole dollars rounded UP (867 for 866.27; the 1e-6 keeps a float a hair over a whole dollar on it). It was
  `Math.round`, which set the invented family's car to $866 against $866.27 needed and its college to $589 against $589.06;
  Goals then marked both "behind" by cents. The view uses it in three places: the write, `changes` (a row differs when
  `monthlyToSet(allocated) !== round(current)`), and the green line's names ("$300 to $867") and the list's right-hand amounts ("$867 a month": what the button will set).
- So the amounts set can add up to as much as $1 a goal more than "Left after every goal" allows (that tile is worked out
  from the unrounded amounts). compute() is unchanged.
- "More on this" is the kit's `links()` (core/ui/more.js), last on the page: "Where should what is left go?" (What to do
  with spare money) and "What do we spend?" (Expenses), each with its page's menu title. The outlined "Goals" button stays
  under the suggested amounts: it is the way back after "Use these amounts". The card's title became "Suggested amounts" to
  keep the first view at the answer page's 160 words.
Tests: module.test.mjs (monthlyToSet; the family at 2026-12-07 all on track after it), tests/uy-y1-goals-agree.test.mjs.
