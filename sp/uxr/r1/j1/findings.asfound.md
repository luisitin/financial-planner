# j1 findings (Riley's first-open walk) -- appended as found

## j1-reveal-headline-guess  (sev 4, reach one, effort M)
Screen: the end of the questions, "You did it, Riley. Here is your money so far." (shots/26-reveal-top.png)
Evidence: Riley typed $900 checking, $1,500 savings, $3,200 card debt, left the car blank. The first and biggest figure on
the first answer screen is "$11,200 / What you own, minus what you owe / Partly our guesses. You own about $14,400 and
owe about $3,200." $12,000 of the $14,400 is the app's own guess for the car. A person with $2,400 in the bank and a
$3,200 card balance is told, in the largest type on the screen, that they are $11,200 to the good.
Fix: do not lead with a figure the app mostly guessed. (a) Order the tiles by what the person typed: debts and bank
money first. (b) When more than half of "what you own" is our guess, say what it is in the sub-line: "Mostly your car,
which we guessed at $12,000. In the bank: $2,400. On cards: $3,200." (c) See j1-reveal-verdict for the headline.

## j1-reveal-verdict  (sev 4, reach one, effort M)
Evidence: the same screen has no sentence that answers "am I okay?": four grey tiles, no good/attention colour, and the
line under the heading is an instruction ("Your real spending decides whether your month works, so it's the best figure
to type next."). The card debt Riley came about has no tile; "Paying off debt" was a goal Riley picked one screen earlier.
Fix: replace the instruction line with one written verdict sentence per case, from what is known, e.g. for Riley: "You
spend a little less than you earn (about $450 to spare), you owe $3,200 on a card at about 22%, and you have about one
month of bills saved. The card comes first." Add a debt tile when a debt exists: "$3,200 on cards / costs about $60 a
month in interest / See how fast you can clear it ›".

## j1-reveal-leftover-nonanswer  (sev 3, reach one, effort S)
Evidence: tile headline "Depends on your spending" over "Left over each month"; the figure is in the small print: "With
our spending guesses: about $450 spare. Type yours ›". The two tiles beside it show their guess as the headline
("$11,200", "About 1.1 months") with the same "● Our guesses for now" mark. In the two-column grid the tile wraps to nine
lines at 390 px (157 x 206 px).
Fix: headline "About $450" with label "Left over each month" and sub-line "With our guesses for 6 of your 7 costs. Type
yours ›". Same mark as the others.

## j1-reveal-retirement-unknown  (sev 3, reach one, effort S)
Evidence: "Not known yet / Retirement / Add your retirement savings to see: tick Retirement on the next screen. / Add
them ›" shown to a 24-year-old who ticked Checking, Savings, A car (so: none) and answered "Not sure" to "Retirement plan
at work?". "The next screen" is the screen behind "Add them", not the filled Next button below it.
Fix: when the person went through "What do you have?" and left Retirement unticked, say so: "Nothing saved for
retirement yet / Normal at 24. Step 5 shows what starting now would do." with the link "I do have some ›". Drop "on the
next screen".

## j1-plan-next-already-done  (sev 4, reach one, effort S-M)
Screen: Your plan, "What to do next" (shots/38-your-plan-2.png). Riley saved a payoff plan on step 3 ("Plan saved: $100 a
month on top of the required payments") and the top of Your plan says "In short: debt-free by August 2028". The to-do
list on the same page then says "2  Make a plan to pay off what you owe ›" (link: #/overview/guide/debt, a second guide).
Fix: when plan.debtPlan has been saved (or the path's debts step is done), drop that row or replace it with the real-life
action: "Pay $190 a month on your card (you set this up): debt-free by August 2028". Never link a second guide from the
end of the first.

## j1-plan-next-is-homework  (sev 3, reach one, effort M)
Evidence: "What to do next" #1 is "Type what you really spend" with 47 words under it; it sits at y=1,346 of a 2,783 px
page; the only filled button ("Go to my dashboard") is at y=2,670. A person who asks "what should I do next?" gets a
data-entry chore first and the real-life actions (pay $190 a month on the card; ask HR about the employer match) nowhere.
Fix: put "What to do next" directly under the "In short" card (before "Right now"), cap each row at one line of help
(under 20 words), and split it into "Do this month" (real-life actions with amounts) and one quiet row "Make this plan
more exact: type what you really spend ›".

## j1-all-grey-dots  (sev 3, reach one, effort S)
Evidence: all seven rows of Your plan carry the same dark-grey dot (shots/37, 38). The debt row Riley typed and planned
($3,200, $190 a month, done August 2028) is grey because "Some rates are our guesses". No row says good or attention, so
the page never answers "am I okay?".
Fix: the dot colours by the answer (green/amber/red) whenever the answer would be the same across the guess's usual
range; show the guess as a small hollow ring or "(our guess)" tag instead of taking the colour away. For Riley: debts
amber ("22% card: pay it first"), tax green, emergency fund amber, month green if spare > 0 across the range.

## j1-goals-on-track-wrong  (sev 3, reach one, effort S)
Evidence: Your plan row "Your goals / 1 goal: all on track." Riley picked two goals on question 7 (Paying off debt, An
emergency fund); the emergency fund goal is $2,400 of $12,600 with $0 a month going in ("About 1.1 months ... Aim for 6").
Fix: a goal with no date and nothing being added is "not started" or "no monthly amount yet", not "on track". Count the
debt goal too or say "Your emergency fund: $2,400 of $12,600".
