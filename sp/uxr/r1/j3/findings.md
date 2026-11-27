# j3 findings (task walk: Pat 57 and Lee 55, stop at 62). Appended as found.

## j3-01  sev 4, reach few (Dashboard, Will the money last?, Your plan), effort S
The retirement verdict never says the age it is about. Dashboard row: "Retirement  On track  The money lasts". Will the money last? headline:
"The money lasts"; the age is the 6th thing in the card, 13 px: "Retirement starts in 2034 (Pat at 65); the plan runs to 2066." Pat never
typed an age (65 is the app's default), wants 62, and cannot tell which the verdict means. shots/01-dashboard.png, shots/03-projection-top.png.
Fix: put the age in the verdict. Dashboard row sub-line: "The money lasts if you stop at 65" (and "(our guess)" while nobody typed it).
Projection headline: "The money lasts if you stop at 65" / "... if Pat stops at 62 and Lee at 60". modules/overview/dashboard/view.js (retirement
row), modules/retirement/projection/view.js (hero).

## j3-02  sev 4, reach one (but it is THE retirement page), effort M
"Can we stop at 62?" has no control on the answer page. "Change the age ›" (a 13 px inline link) leaves for People, where the person opens Pat,
finds "Retirement age" EMPTY (help: "leave blank to use the plan's assumption (65)"), types, saves, opens Lee, works out Lee's age in Pat's
year by hand, types, saves, then finds no way back but the top-bar arrow. Measured: 7 taps, 2 boxes, 3 screens, and the real plan is changed
just to look. Fix: under the headline, one row of chips "Stop work at: 60  62  65 (now)  67  Other" that redraws the answer in place (a try,
not a save) with "Keep 62" (outlined) to write it; for two adults "Both stop in 2031 (Pat 62, Lee 60)" as the default reading, "Different
years" one tap away. modules/retirement/projection/view.js; People keeps its boxes.

## j3-03  sev 3, reach one, effort S
People: after "Changes saved." there is no way back to the answer the person came from. The only way on is "Continue your plan: Set your first
goal ›" (unrelated) or the back arrow. shots/07-people-both-saved.png. Fix: when People was opened from a "Change the age" link, the green
notice reads "Saved. Pat stops at 62 (2031)." with an outlined "See what this changes ›" back to the page that sent them
(modules/household/people/view.js; the frame already knows the previous page).

## j3-04  sev 4, reach one (the retirement answer; the pattern repeats on its sister pages), effort M
The first card of Will the money last? is seven blocks of text, 153 words and 5 money figures on the first screen (9 figures after a change),
with the one filled button in the middle of it and the next sentence touching the button's bottom edge (button bottom 463 px, next paragraph
top 463 px: 0 px gap). Words on screen: "If markets do as well as average, it can pay for $78,189 a year on top of health insurance; you plan to
spend $30,600 (our estimate)." / "This answer rests on 9 numbers: 1 you gave us, 2 our guesses, 6 usual figures. 2 things are not counted yet..."
/ [Check the numbers behind this ↓] / "Even in a bad run of years (only 1 in 10 is worse), the money can pay for about $69,300 a year ($5,700 a
month) on top of health insurance." / "Retirement starts in 2034 (Pat at 65); the plan runs to 2066. Change the age ›" / "Retirement spending
is set to what you spend today; change it under Retirement settings below." No picture. shots/03-projection-top.png.
Fix (modules/retirement/projection/view.js hero): headline with the age; ONE sentence a person can repeat: "You plan to spend about $2,550 a
month. Even in a bad run of years your money could pay about $5,700 a month." ; a small picture (the line chart, 120 px tall) ; two chip rows
(Stop work at / Spend a month) ; then the quiet rows. Move "This answer rests on 9 numbers..." into the status of the row "What this answer
rests on" ("2 guesses, 2 not counted"), drop the average-markets figure to "5 more numbers", and give the button 12 px of space below.

## j3-05  sev 3, reach one, effort S
Mixed precision side by side: "$78,189 a year" (and later "$64,463", "$64,225", tile "$561,021 At retirement") next to "$69,300", "$5,700",
"$831,000", "$30,600". The to-the-dollar ones look like a different kind of number and cost trust. Fix: every projected figure through the same
rounding the bad-run figure uses (nearest $100 under $100,000, nearest $1,000 above): "$78,200", "$561,000".

## j3-06  sev 3, reach few (every page that says it), effort S
"on top of health insurance" appears twice in the hero and again in a tile; a layperson cannot tell whether health insurance is paid for or
still to be found. Fix: say it once, as its own short line: "Health insurance is counted separately (about $X a month before 65)." and drop
the phrase from the sentences. Same wording on Goal seek, Chance the money lasts, Stress tests if they carry it.

## j3-07  sev 4, reach one, effort S
The chart and all five deeper pages ("Could you stop sooner? What would change it ›", "Chance the money lasts ›", "What matters most? ›",
"Try two plans side by side ›", "What if history repeated? ›") sit inside a fold named "5 more numbers" (1,086 px when open). A person looking
for a picture, or for "what if", has no reason to open a row about numbers. shots/09-5-more-numbers.png.
Fix: the chart goes on the first view under the one-sentence answer; the fold keeps the four tiles and is named "4 more numbers"; the deeper
pages become the page's foot card "More on this", each row the question it answers (OPTIONAL.md already says deeper pages are rows of "More
on this" at the foot).

## j3-08  sev 4, reach one, effort S
"Spend $800 more a month" needs arithmetic the page could do. The answer speaks in years ("you plan to spend $30,600 (our estimate)"); the box
is "Spending in retirement, a month" and is EMPTY (no figure, no grey preview). Pat divides 30,600 by 12, adds 800, types 3350.
shots/09-retirement-settings.png. Fix: show today's figure in the box as a grey preview ("$2,550 - what you spend today") and say the answer
in months first ("about $2,550 a month ($30,600 a year)"); add chips over the box: "As today  +$500  +$1,000  Type my own".
modules/retirement/projection/view.js (settings form; the form kit's guess preview already exists: core/ui form kit `guess`).

## j3-09  sev 3, reach many (every page whose Save writes a long green note), effort S
After "Save settings" the same 23-word sentence is on screen twice: the card's green notice, whose first line is hidden under the top bar
(the page scrolls so the notice starts at 37 px; the bar ends near 110 px), and a floating green box over the bottom 230 px of the screen:
"Retirement settings saved. Your retirement answer: lasts to the end, with about $171,000 less left at 97 (today's dollars)."
shots/10-after-save-spending.png, shots/10b-top-after-spending.png. Fix (core/ui: the save echo and the scroll-to-notice): the floating note
says only "Saved ✓" (one line) when the full notice is on screen; scroll the notice to 12 px under the top bar (scroll-margin-top = bar
height + 12 on .notice). Reach: every page that saves.

## j3-10  sev 4, reach few (Will the money last?, People, Retirement settings shared by "every retirement page"), effort M
Every what-if is a real change to the plan, with no Undo. To see "62" and "+$800" Pat rewrote two ages and the spending figure; the note says
"Retirement settings saved." There is no "put it back" and the earlier figures are gone except in the one-time "before your change" sentence.
Fix: the green note after a save that moved the answer carries an outlined "Undo" (other pages already do: Goal seek "Use age N" has Undo), and
the chips proposed in j3-02 and j3-08 try a figure without saving.
