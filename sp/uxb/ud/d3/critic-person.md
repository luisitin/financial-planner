# ud/d3 critic: the person on a phone

Worktree judged: `uxb/ud/d3/wt` (11 commits on c4e226f). Compared with the read-only copy `uxb/ud/base` (c4e226f).
Both served side by side (ports 9764 old, 9765 new, both stopped), one browser at a time, always the sandbox.
Scripts and screenshots: `$SP/uxb/ud/d3/crit-person/`
(`run.mjs`, `j1.json` .. `j21.json`, `shots/old-*.png`, `shots/new-*.png`). No tracked file of the worktree was touched
(`git status` clean in both copies). I did not read `build.md`.

Households used: a new phone (no plan), a blank plan, Sam half way through the questions, Sam, Jordan, Pat and Lee, the
family, Ruth, the retired couple, the renter with debt, the freelancer, and the two guess-walk plans (Rivera, Alex) whose
month rests on our guesses. Widths 390 and 320, light and dark, Largest text, amounts hidden.

## Verdict

Plainly better. Every one of the ten items improved the first view, and nothing lost a figure, a save or a way back.
Three things should be fixed before this lands (P1, P2, P3): the renamed page is still called "Next best action" on
five other pages and cannot be found by that name; one household gets a 60-word row in the new three-row card; and
the check-in's step row still sends you to hunt for a button, now without the hint that said where it is.

## The ten items, before and after

| # | Item | Verdict | Why, as a layperson |
|---|------|---------|---------------------|
| 1 | p1-09 spare money | Better | 3,273 px became 1,061 px (family). The title says what the page is for; done / now / then reads at a glance; folds stay open over a reload. But see P2, P6, P7. |
| 2 | p1-12 save in place | Better | One tap, green "Saved: $287,100 on November 29." with Undo right under the hero; Undo really removes the saved point (checked in the stored plan); hidden amounts stay hidden ("-$•••"). But see P3, P4. |
| 3 | p1-13 check-in words | Better | "Your October check-in" no longer breaks at "check-"; steps say what they do; "(optional)" in the line; chips labelled and in order. But see P5, P14. |
| 4 | p1-14 Quick answers rows | Better, not as briefed | Recap is five one-line rows (about 365 px, was about 820); question first, answer bold. Not "three rows and 2 more answers" (the kit never folds two rows). See P13. |
| 5 | p1-15 the answer plainly | Better | "Probably not." / "Maybe." / "Yes." first; green only for good news. But see P9, P10. |
| 6 | p1-19 How am I doing? | Better | One sentence under the heading, "years of pay" instead of "x pay", sources once at the foot. Survey words remain in one sentence: P12. |
| 7 | p1-17/27/16 Our guesses | Better | Sources: 18,605 px became 2,579 px, one row a publisher; hero says what is left after a look; no empty card; 1350 gets the range and the typing stays. But see P8, P15. |
| 8 | p1-22/25 Needs attention | Better | A new phone gets one start; pills sit flush left under the title; "fix" is red like its dot. Words: P11. |
| 9 | p1-29 goal sentence | Better where done | Timeline and check-in read "$8,000 by October 1. Saving starts in December, once the emergency fund has one month in it." Goals, Goal prioritizer and Plan health still say "its turn ... on Next best action": P1. |
| 10 | p1-24 done steps | Same to better | Green tick and small "Done" on both pages. (I found no struck-through text on these two pages in the old app either.) |

## The screens judged whole

- First view simple: yes on all seven pages at 390 px. At 320 x 568 Quick answers' first screen is still all recap.
- Where the eye lands: the hero and its one button on spare money, check-in, Needs attention (new phone). After the
  check-in save there is no button on the screen at all (P4).
- One filled button: held on every first view I opened (the selected month chip is filled too, as before).
- Sideways scroll: none from these pages at 320 or 390, usual or Largest. Not this track's: at 320 px with Largest text
  the shell's "Continue your plan: Set your first goal ›" link makes any page 349 px wide, in the old app too.
- Tap sizes: the kit's census found no control under 44 px on the changed first views or inside the opened folds.
- Back and reload: scroll and open folds kept on spare money; typed numbers kept on Quick answers and Our guesses; the
  check-in note kept; after Back from a step the green "Saved ... Undo" line is still there.
- Dark and hidden amounts: nothing unreadable; every new figure obeys "hide the amounts".

## Findings

### d3-P1 (3) The renamed page is still "Next best action" elsewhere, and that name finds nothing
Steps: new app, family. Goals: the Japan trip row reads "its turn comes in December 2026, after the steps before it on
Next best action". Goal prioritizer: "$1,548 a month is left after every goal: Next best action says where it does the
most good." and an outlined button "Next best action". Plan health score: "...when its turn comes on Next best action."
All pages, type "next best": "No page matches 'next best'."
Evidence: `j14.json`, `j15.json` output; `shots/new-p-search-nextbest.png`. Source strings also in
`modules/debt/payoff/view.js:134`, `modules/retirement/contributions/view.js:298`, `modules/ai/critic/view.js:140,142`.
Why it matters: the person reads a page name, opens the menu or the search, and no such page exists.
Fix: say the page's own title (from the registry) in `goals/goals/view.js:174-175`, `goals/prioritizer/view.js:76,87`,
`debt/payoff/view.js:134`, `retirement/contributions/view.js:298`, `ai/critic/view.js:140,142`; give Goals the new goal
sentence ("Saving starts in December, once the emergency fund has one month in it"); keep "next best action" as a search
word for the page; health-score's sentence goes to its own track.

### d3-P2 (3) One row of "The order" can be a 60-word, six-figure sentence
Steps: Jordan (set-up finished), What to do with spare money, 390 px.
Evidence: `shots/new-nba-jordan.png`. Row 3: "Then: Protect the people who count on you / If Jordan died in 2037,
Child 1 and Child 2 would need about $338,000, in that year's dollars, the most in any year; if Jordan died today, about
$135,000: the children's costs until 18 ($413,100) and college ($209,800) less what each child's own Social Security pays
for them ($496,400), plus a funeral ($8,300)." Eight lines, taller than the row that is "now".
Fix: `lineOf()` takes the first sentence of the detail; give the life-insurance step its own short line ("The children
would be about $135,000 short today") or cut at the first ";" or ":" and cap the length; add a test over `qa/households`
that no first-view row line passes about 20 words or two figures.

### d3-P3 (3) The step row still sends you away to find the button, now with no hint
Steps: family, Monthly check-in, tap row 2 "Save the month's net worth / Today's totals: $287,100. ›" (the blue "2").
Evidence: `shots/new-mr-family-step2-opens.png`: lands at the top of Net worth; its "Save today's totals" button is at
1,947 px of 2,181 (measured, `j20.json`). The old row said: Save them with "Save today's totals", at the bottom of Net
worth. Same in Needs attention: Housekeeping, "Save today's totals ›" lands on Net worth with the button 1,887 px down.
Why it matters: the row with the blue number and a chevron is what a person taps in a to-do list; that path got worse.
Fix: while the step is to do, row 2 saves in place too (or its line reads "Tap Save today's totals above" and the row
scrolls to the hero); Housekeeping's row opens the check-in, or Net worth scrolled to its button.

### d3-P4 (2) After the save the hero has no next step and "check-in" breaks again
Steps: family, Monthly check-in, tap "Save today's totals".
Evidence: `shots/new-mr-family-saved.png`: "Everything to do is done. Then 2 things are worth a look. Then finish the
check- / in below." No button on the screen; the now-filled "Finish the October check-in" is about 1,400 px down.
Fix: "Saved. 2 things are worth a look, then finish below." with "check-in" unbreakable in the lede as in the heading;
the hero's filled button becomes the next thing ("Check the goals ›", then "Finish the October check-in").

### d3-P5 (2) "October" and "October 2026" on the same screen; two date styles
Evidence: `shots/new-mr-family-finished.png`: heading "October is done ✓" over the green "October 2026 check-in
finished." and "Next check-in: early December, for November 2026."; `shots/new-mr-ruth-320-dark-end.png`: "Your November
check-in" over "November 2026 is still going: finish it in early December." and the button "Do the October 2026 check-in
instead"; step pages say "‹ Back to the October 2026 check-in". The green line says "on November 29", the row under it
"saved on 11/29/2026 ... since 1/1/2026".
Fix: one month word everywhere on the page and in the back link; one date style.

### d3-P6 (2) Lines moved out of the month's card lost what they refer to (plans resting on guesses)
Steps: Rivera and Alex (qa/fixtures/guess-walk.mjs), What to do with spare money.
Evidence: `shots/new-nba-rivera.png`: a card of its own reads "Jo's pay is our guess too, and it decides it most.
Type Jo's pay ›" and an outlined "Type what you spend ›", the third control to the same place (hero "Open Expenses ›",
row 1 "Now: Type what you really spend"). Alex: "Type what you really spend and this becomes your real figure." with no
figure in view.
Fix: say the thing: "Jo's pay is our guess too, and it changes what is left each month the most. Type Jo's pay ›"; drop
the outlined duplicate while the hero asks the same; or keep these lines inside "How this is worked out".

### d3-P7 (2) Step numbers jump
Evidence: `shots/new-nba-patlee.png` (✓, 3, 6), `shots/new-nba-jordan.png` (✓, 2, 3, 5), Ruth (✓, 5).
Why: a person sees "3" then "6" and looks for 4 and 5.
Fix: no numerals on the first view (tick, filled dot for now, open dot for then); numbers only in the opened full list.

### d3-P8 (2) Our guesses: the "looked over" confirmation left the button it belongs to
Steps: Sam, Our guesses, scroll down, tap "These look fine"; reload.
Evidence: `shots/new-g-sam-fine.png`, `j21.json`: the card reads "Type a real figure whenever you have one. [These look
fine]"; the old one said "You looked these over on 11/29/2026." beside the button. The new hero line is 1,000 px above.
Fix: keep a short "Looked over on Nov 29." beside the button, and show the button as done until a new guess appears.

### d3-P9 (2) A "Maybe" or "Probably not" answer is no longer announced, and a filler box leads
Steps: new phone, Quick answers, 300000 and 2500, "See the answer".
Evidence: `j21.json`: focus is on the page body (old app: on the notice) and the live region is empty;
`shots/new-q-empty-bad.png`: a grey box "Worked out from your numbers." sits above the question and the answer.
Fix: drop the grey line; move focus to (or announce) the answer sentence in every case.

### d3-P10 (2) "68 of the 69 30-year periods"
Evidence: `shots/new-q-empty-bad.png`; also "Yes. In all 69 30-year periods since 1928".
Fix: the brief's own wording, "thirty-year periods", or "in 68 of 69 periods of 30 years".

### d3-P11 (2) Needs attention: the legend and the pills use different words
Evidence: `shots/new-a-family.png`: "1 to fix now, 3 to check, 2 for when you have time" over pills "fix", "check",
"to do". Sam half way through: "1 thing to look at / 1 for when you have time" for "Enter what goes out", the one thing
the plan is waiting on, above "Continue your plan: Enter what goes out ›".
Fix: pills read as the legend ("fix now", "check", "when you have time"); set-up items are not "for when you have time"
("1 thing to finish setting up").

### d3-P12 (2) How am I doing?: survey words left in the sentence; the plain label is the smallest text
Evidence: `shots/new-b-family.png`: "About 1.8 times the median for families whose head is 35 to 44: half of them have
less than $155,600, half more."; Sam: "you: nothing saved yet" over "$0 in retirement accounts is 0.0 times a year's
pay". The label "typical household your age: $155,600" measures 11 px and stays 11 px at Largest text (`j18.json`;
the same bare size as before, now carrying seven words).
Fix: "About 1.8 times what a typical household your age has ($155,600): half have less, half more."; no "0.0 times";
the bar labels on a `--fs-*` token so they grow with the text size.

### d3-P13 (1) Quick answers recap: five rows, and two lists drawn two ways
Evidence: `shots/new-q-family.png`, `shots/new-q-family-320-dark.png`: five rows (the kit's `rest()` folds only three or
more); at 320 x 568 the page's own tool is more than a screen down. The recap has a grey question over a bold answer;
"Other quick questions" below has a bold question over a grey line.
Fix: `first: 2` gives two rows and "3 more answers", or accept five and say so; one emphasis for both lists.

### d3-P14 (1) "The app works without them" under a singular title
Evidence: step 3 "Add this month's bank file (optional) / The app works without them; ...". Fix: "without one".

### d3-P15 (1) Sources: "18 publishers" over 14 rows; the publisher repeated inside its own fold
Evidence: `j11.json` (13 named rows and "Others"), `shots/new-g-sam-sources-fed.png` ("Federal Reserve Board" under each
of its ten tables; that one row opens 2,950 px). Fix: drop the repeated line inside a publisher's fold.

### d3-P16 (1) Small things on spare money
The "check" pill under a title is indented a few px (`shots/new-nba-family.png`) while Needs attention's is flush left.
Ruth's hero: "debt handled, the retirement accounts that save tax full" stumbles; "and your tax-saving retirement
accounts are full" reads straight.

### d3-P17 (1) Timeline goal rows say the date twice
Evidence: `shots/new-t-family-320-dark-hide.png`: "$••• by June 30. Behind: ..." with "June 30" on the next line.

## Seen, not this track's change
- Plan health score still says "when its turn comes on Next best action" (the brief leaves it to another track).
- Pat and Lee's hero on spare money is an 80-word paragraph (the brief kept the hero as it is).
- All pages is unchanged apart from the two names.
- 320 px with Largest text: the shell's "Continue your plan: Set your first goal ›" link widens the page to 349 px.
