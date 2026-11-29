# ud/d3 design: Overview's other pages lead with the answer and one action

Worktree: wt/ (detached at c4e226f). Base for pictures: ../base on port 9769. My ports 9760-9768.
Proof that nothing else moved: no figure of any compute changes. Where a compute changes, it is words only (detail
strings); tests/ud-d3-overview.test.mjs runs every touched compute() over every invented household (qa/fixtures:
family, sam, jordan, patLee, ruth, the mid-setup four, freelancer, retiredCouple, demo, renterDebt, empty) against the
base copy (c4e226f, imported from ../base) and asserts byte-identical JSON once the named word fields are taken out.

## 1. p1-09 Next best action -> "What to do with spare money"
Now: title "Next best action", 3,273 px for the family: hero, "Each month's money" (7 rows + notes), "The order" (11
steps, each title + detail + blue date line + gray reason), a hand-written "Why this order" fold.
Will be: module title, menu name and empty h1 "What to do with spare money". Hero unchanged. Card "The order" with the
last done step before the one now, the one now, the one after it: each a row (title, one line) linking to its page:
  "✓ Spend less than you bring in" / "Done"
  "A starter emergency fund" / "Now: $568 to go, done by about December 2026"
  "Protect the people who count on you" / "Then: ..." (its one line)
then the quiet row "8 more steps" (rest(), keep: a step marked "check" (an employer match not taken: R9 #6) and a step
resting on our guesses stay). A row's reason ("why") shows on the page it opens; the date line in text colour, 600.
"Each month's money" and "Why this order" become the one part "How this is worked out" (parts()). What the month waits
on (ww lines and their outlined button), the "state tax not counted" line and the "may be missing" line stay in view
(R9 #5) under the order card. Empty lede: "...then the retirement accounts that save tax." Why this order: "It follows
the order most planners and the well-known personal-finance guides agree on."
Files: next-best-action/module.js, view.js, README. Tests pinning: NBA module.test 741 (date words in the order),
929 (match words), 1074/1098 (the month lines: they stay in the DOM inside the part). No compute change.

## 2. p1-12 the check-in saves today's totals in place
Now: step 2 says go to Net worth and find "Save today's totals" at its foot; the hero's filled button opens Net worth.
Will be: step 2 row text "Today's totals: $287,100." (compute words), the hero's filled button "Save today's totals"
writes the same snapshot Net worth writes (netWorthHistory point, per-account history point, the path snapshot), via
a pure helper saveTotals(draft, plan, today) in monthly-review/compute.js (reuses net-worth compute and path.js), then
the green line "Saved: $287,100 on November 26." with Undo (puts the three fields back), and the step ticks.
Files: monthly-review compute.js (words + new pure helper), view.js, README.

## 3. p1-13 check-in words
"Your October check-in" (year only when not this year; "check-in" in a nowrap span), steps: "Add this month's bank
file (optional)", "Sort the new transactions (optional)", "Compare spending with your budget (optional)" (the word in
the title, no pill, only while optional), month chips under the label "Which month", older month first, below the hero.
Files: monthly-review compute.js (titles), view.js. Tests: monthly-review module.test, guide (Check in on the month).

## 4. p1-14 Quick answers: question first, three rows, the recap folds
Row: the question as the title ("Will my money last?"), the answer as one bold line ("The money lasts"); no detail
sentence (it is on the page it opens). Three rows, then "2 more answers" (rest(first 3)). The tool then starts on the
first screen. Files: quick/view.js.

## 5. p1-15 Quick answer says the answer plainly
sentence by case: all/most: "Yes. ..."; often: "Maybe. ..."; seldom/never: "Probably not. $2,500 a month ran out before
30 years in 51 of the 69 thirty-year periods since 1928." ("stretch" -> "period" everywhere on screen). After a save: the
notice is green only when the answer is good (all, most); otherwise a plain line "Worked out from your numbers."
Empty submit: "Fill in 2 boxes: ..." is the form kit's words (core/ui, not mine): not done, written down.
Files: quick/compute.js (lastWords: words only), view.js.

## 6. p1-19 How am I doing?
Title "How am I doing?". Under "Ahead on 3 of 6": "Compared with households your age and the usual rules of thumb. A
compass, not a grade." Rulers: "typical household your age: $155,600"; multiples "0.9 years of pay"; a zero in words
("nothing saved yet"). Sources once at the foot: part "Where these numbers come from". Empty button "Add your birth date ›".
Files: benchmarks module.js, view.js. compute unchanged.

## 7. p1-17, p1-27, p1-16 Our guesses
Sources: one part "Where our guesses come from" (card), inside one row per publisher (part kind item, "9 tables"),
each opening its tables (R11 exception: a list whose rows open). After "These look fine": hero line "Looked over on
Nov 26. 2 figures are still our guesses."; the empty "Better guesses / Nothing left to change here." card is not drawn
(its height hold is dropped: the rows may move up once; accepted, written down). Rate 1350: "That looks too high for an
interest rate. Type a rate between 0 and 60, like 6.5." Money: "That looks too large. Check the number of zeros."
(only for a money figure the box refuses: below 0 is the only refusal today, so money keeps its words). Save stays
outlined while "Use the new guesses" is on the page. Files: guesses/view.js.

## 8. p1-22, p1-25 Needs attention
Empty plan (setupCard state new, nothing in it): h1 "Nothing to look at yet", "Once your plan is set up, anything that
needs you shows up here, worst first.", filled "Set up my plan ›". Pill: under the title flush left (scoped CSS in
.al-root). Hero: "1 to fix now, 3 to check, 2 for when you have time." Files: alerts/view.js. compute unchanged
("The app needs" -> "Your plan needs" is compute words of alerts: done as words only).

## 9. p1-29 the shared goal sentence
timeline and monthly-review: "$20,000 by June 30. Behind: needs about $1,200 a month." and "$8,000 by October 1. Saving
starts in December, once the emergency fund has one month in it." One helper goalLine() in timeline/compute.js; the
"once ..." names the Next best action step that finishes as the goals' turn starts. Year said only when the date is
more than 12 months ahead or in the past. Health score: not mine (not done).

## 10. p1-24 done = green tick + small "Done"
NBA rows and check-in steps: a done row keeps its normal text colour, the green tick, and the small word "Done" under
the title. Scoped CSS inside .nb-root / .mr-root.
