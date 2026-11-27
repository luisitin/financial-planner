# b1 design: the first ten minutes (Get started and the seven questions)

Worktree: $SP/uxb/ub/b1/wt (detached at 43cb4f0).
Files: modules/overview/setup/view.js, modules/overview/start/**, core/ui/checks.js (item 4 only), new tests/ub-b1-questions.test.mjs.
No compute.js in the diff (setup/compute.js belongs to b3). Proof that nothing else moved: no compute.js changed; the
one saved-answer change (item 9) is a pure view helper with a test against applyOweAmounts (untapped == Not sure; yes,
no, unsure, blank give exactly what they gave before).
Measurement: tools/measure.mjs walks Riley (j1) and Ana and Bo (j2) through every question at 390 x 844 on the old app
(port 9939) and the new one (9930) and counts the screens whose Continue is on the first screen, on arrival and answered.

## 1. Continue on the first screen (j1-continue-below-fold, p1-20, j2-F42)
Now: the top is back, bar, Finish later (44 px), then "Question 2 of 7" on its own line (30 px), a 40 px emoji, the card
with 22 px top padding. Q2 keeps the three tiles full size after one is chosen; Who pays you (2 chips), Retirement plan
at work (3 chips) and "Any other money coming in each month?" (box + 4 chips) are all open. Q4b asks "alone or both of
yours?" though each person has a box. Q3: see item 6.
After:
- the progress row reads [‹] [bar] "2 of 7" [Finish later] ("Question 2 of 7" for screen readers, as now in the
  heading); the separate line goes.
- no emoji below 430 px wide; card padding 14 px top at phone width.
- a chosen trio shrinks to one line: "✓ I work   Change" (in a couple's group "Ana", so "Ana: I work"); Change opens the
  three tiles again. Q1's who-tiles shrink once a tile is tapped (never on arrival: "Just me" is only the default there).
- Q2 per worker: Pay before tax, How often, the live line; then two quiet rows: "I only know what reaches my bank" (as
  now) and "I work for myself" (in place of the Who pays you chips; once tapped it reads "I'm paid by an employer");
  "Retirement plan at work?" becomes a quiet part (more.js, kind item) "Retirement plan at work?" with status
  "optional" (or the answer), shut until tapped.
- "Any other money coming in?" a quiet part under the pay answers, status "side work, rent…", open when it holds a figure.
- Q4b: "Is it yours alone or both of yours?" is not asked when each person has a box (kept only when it was answered
  before, so a saved split is not lost).
Tests: new file pins the progress-row words, no su-count, collapse markup words. Existing: setup module.test greps
"su-emoji" (read it and keep what it pins).

## 2. "A year" switched off by typing (j1-howoften-drop)
Now: blank box shows "about $5,083 a month" (a year assumed); typing 48000 makes it "Tap how often it comes." and Continue
bounces. After: typed $12,000 or more with no chip chosen turns "A year" on by itself and says "That's about $4,000 a
month. Paid some other way? Tap how often." Under $12,000 the ask stays, said at once in the amber notice style under the
chips. Typing it back under $12,000 turns the guessed "A year" off again (only the one the app turned on).
Test: pure helper autoPeriod(amount, period, auto) in setup/view.js.

## 3. Other money before a pay box (j1-q2-other-money)
Covered by item 1's part; plus when "I work" is tapped the pay box is scrolled into view (block nearest).

## 4. A letter in a money box (j2-F01)
Now: "8o000" is rewritten to "8,000" in silence. After: a box whose text holds a letter (other than a trailing k or m) or
two decimal points keeps the text as typed, and says under it in red "Type an amount in numbers, like 80,000."; Continue
stops with that sentence and "Fix it ↑" (as a bad year does); Finish later leaves the box out. core/ui/checks.js gains a
pure `moneyTypo(raw)` (true for such text) beside boxWords, with the same sentence family ("Type an amount in numbers,
like 4,500." is the kit's; this screen's example is 80,000).

## 5. The card question (j1-card-question)
Now: Paid a month, Still owed, Interest rate. After, for cards: "Still owed" first ("All your cards together."), then
"What you pay a month" as more.js choice(): chips "The minimum (about $90)" and "Type my own"; help "Not sure? Leave it:
we use a usual minimum."; rate last, "It's on your statement." The heading help for a cards-only screen: "Start with
what you owe. Leave the rest empty and we'll work it out." Other debts unchanged.

## 6. Social Security for a young worker (j1-ss-young)
Now: "Already retired" and four Social Security chips for a 24-year-old who works. After: a person who said "I work"
never sees "Already retired"; under 55 (or no year yet) with "Estimate it for me" untouched: one quiet row "Social
Security: we'll estimate it (about $2,057 a month from 67) · Change"; Change shows the four chips. The month list's
first entry reads "Month (optional)".

## 7. Finish later (j1-finish-later)
Now: with a stop (pay with no How often) it asks first and scrolls away. After: Finish later always leaves at once,
saves what can be saved (as Continue would, pay with no How often left out) and keeps the screen's typing and taps as a
draft for the way back; Get started's hero then says "Question 2 of 7: one thing left to tap." (the note lives in this
tab's sessionStorage with the drafts).

## 8. The spending question (j1-spend-question, j2-F09)
Now: ~110 words before the first box; "Leave out loan and card payments" twice; "Home, food, car, fun: everything except
the loan and card payments" to a mortgage payer. After: the grey "Leave out…" box goes; the box's help is written from
the plan: "Food, power and phone, gas, insurance, fun: everything except your mortgage and car loan payments ($2,550,
already counted)." (a renter: "Rent, food, car, fun: everything except your card payments ($90, already counted)."); the
fold's status says "home costs, food, car…" to an owner. A renter sees the Rent box first, above the month's box (the
same row the fold held; no new arithmetic).

## 9. Tax and insurance left untapped (j2-F39) -- the one saved-answer change
Now: untapped counts as No. After: once the question shows (a payment typed) and nothing is tapped, "Not sure" is drawn
chosen and saved ("Not sure? We'll count the usual amount, as our guess"). Pure helper escrowShown(x, paymentTyped).
Tests: untapped and Not sure give the same plan (applyOweAmounts deep-equal); yes / no / unsure / no payment give
exactly what they gave before (the helper passes them through). home.js is not changed.

## 10. No state (j2-F12)
Now: "After federal tax (worked out as one return for now), bills and saving." After: "After federal tax, bills and
saving. No state tax yet." and, under the answers, "Add your state ›" (to question 1, back to here). The bracket goes.
The words are in setup/view.js (nothing in compute.js).

## 11. The first answer screen (j1-reveal-layout, j2-F11, p1-32)
Now: four tiles two by two (157 px wide, up to 9 lines), "● Our guesses for now" three times, the heading cheers, the
filled Next 1.5 screens down. After: a neutral heading ("Here is where you stand, Riley." / with fewer than two figures:
"You're set up, Riley. Two more answers fill this in."); the four answers as rows like the Dashboard's (dot, name and one
line, figure on the right; a row that waits says "Not yet" and "Add it ›"); one "Some of these are our guesses for now."
line under them; the filled "Next: <step> ›" right under; then "Change an answer"; the numbered list folded into one
quiet part "5 more steps, about 10 minutes" (more.js). The headline sentence stays only when it carries a number or a
way on; the frightening one without a number is dropped from the heading (the row carries the figure).

## 12. Get started (j1-start-promise, p1-31)
Now: "Build my plan" said three times, "About 20 minutes in all", two exits. After: no card title; "7 quick questions,
a few minutes, and you see where you stand. Then a short look at each part of your plan if you want it (10 minutes
more). Stop any time."; ticks kept; the fold reads "One quick answer"; one quiet exit "See an example plan first ›"
(the dashboard link only once something is in the plan, as now).

## 13. Emergency fund beside costly debt (j1-cushion-vs-debt)
Q7b's emergency fund lines: where a debt above 8% a year is in the plan, "With a card at about 22%, one month of bills
is enough for now. Pay the card first, then build to 6." before the stepper's figure. (liquidity page: not mine.)

## 14. Wording slips (j1-words, j2-F02)
In my files: "In all, about a month" -> "A month, in all"; "Got it: $2,400 saved and invested in all." -> "Got it:
$2,400 in the bank." when every account is cash; "How much, and by when?" -> "How big should it be?" when only the
emergency fund is asked; the start links (item 12); "U.S.." -> one full stop (every "Our guess: <why>." in the view).
Not mine: (1) "Check if Riley's job matches..." (plan/compute), (2) "The move below comes first" (setup/compute.js),
(5) "Family and retirement" (plan/compute), (6) "Net worth" tile (dashboard), (9) tax step words.

## How nothing else moves
- no compute.js changed (git diff --stat), item 9 tested against applyOweAmounts;
- first-view counts for overview/setup and overview/start equal or lower (qa/first-view-node.mjs before and after);
- the setup and start module tests, guide, one-answer-invariance, demo, guesses-saving, guess-sanity-fixes tests run;
- screenshots before and after for each item, both households, 390 / 320, light / dark, Largest text, amounts hidden.
