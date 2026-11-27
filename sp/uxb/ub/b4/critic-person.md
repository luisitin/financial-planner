# ub-b4 Dashboard: the person on a phone (independent critic)

Worktree `uxb/ub/b4/wt` at 76398b1 (eight commits on 43cb4f0), compared with the read-only base `uxb/ua/base` (43cb4f0).
Everything below was done in the sandbox with the browser kit, one browser at a time; no tracked file was touched
(`git status` clean in both trees at the end). Scripts, outputs and 128 screenshots are in `uxb/ub/b4/crit-person/`
(`shots/` for the PNGs; `*.out` for what each walk printed).

## Verdict

Plainly better than before on every one of the eight items, and nothing a layperson relies on was lost. It is not
finished: five things are wrong enough to fix before landing (P1 to P5), all in the two new ideas (the one decision,
and the age and guess words), and the rest is polish. No figure moved; no sideways scroll, no small tap target, and
exactly one filled button in every state I opened.

## What I opened

- Households (new and old app): a new phone (plan: null), a blank plan, Sam half-way, Sam, the family (Ana and Bo),
  the renter with debt, Pat and Lee, Ruth, Riley (a car left blank), and today also the freelancer Jo, the debt plan,
  the retired couple, Jordan, the demo family, Casey, Morgan, Robin, Dana and Lee, plus three plans built with the
  setup's own functions (a home left blank; car and home; car and savings).
- A sweep of the new Dashboard over 51 invented households at 390 and 320 px (`sweep-new.out`, re-run today):
  no sideways scroll, exactly one filled button, no tap under 44 px, no page error, no tile line over two lines, no row
  sentence over two lines. (Riley is not in that set: see P8.)
- A second sweep of the 14 households that show the one decision (`sweep2.out`): both buttons are on the first screen
  at 390x844 and 320x568 in every one.
- Sizes and looks: 390 and 320 px, light and dark, Largest text (390 and 320), amounts hidden, and 430 / 519 / 520 / 600
  px for the row layout.
- Walks: Set up my plan from a new phone, Back, Forward, reload; the two decision buttons, the green line, Undo,
  reload; the retirement row and Back; the tiles and Back from a scrolled page; the ages question for Pat and Lee;
  the People page; the questions switched off; the app connected to the PC server (view only).
- Gates in the worktree today: Dashboard tests and the two new test files 30 of 30; first-view 1 to 6, more,
  static-host and the four wording files 266 pass, 0 fail, 12 todo (another builder's lane); `npm run -s check` OK;
  leak guard OK.

## The eight items, before and after

| # | Item | Verdict | Why, as a person |
|---|------|---------|------------------|
| 1 | One start on a new phone | Plainly better | Old: a button and six numbered rows that all looked like things to do, then a second welcome. New: one button, four plain lines of what I will get, and one tap puts me on question 1. Back returns to the Dashboard; reload keeps question 1. The button is on the first screen at 320 px, also at Largest. See P13, P14 for two small leftovers. |
| 2 | "It stays on this device" | Better on a phone, wrong when connected to the PC | True where the owner reads it. On a device connected to the PC server the hero now says "this device" under a pill that says "Saved on your computer" (P4). |
| 3 | One decision when the spending is missing | Plainly better, with three flaws | Old: "See below" twice, "Add" once, a second card with a health-insurance question, 2,174 px tall. New: one headline, one line, two buttons, 1,020 px. Use, the green line, Undo and reload all work. But the filled button does not land on a box (P1), the decision is cut in two by other rows for 11 of 14 households (P5), and "One figure" is not always one (P6). |
| 4 | Rows that read on a phone | Plainly better | Old at 390: the left-over sentence ran five lines in a narrow column beside the figure. New: title and figure on line one, sentence full width under it, up to 519 px; at 520 px the old side-by-side layout returns with room. |
| 5 | Words instead of zeros, short tiles | Better | "Nothing / You owe" and "None yet / Goals / Set one" read at a glance; the Goals tile went from five lines to "3 behind". Left: "Nothing" is now the loudest thing in the grid (P7) and a "$0" remains (P9). |
| 6 | "After tax, bills and saving" | Plainly better | The sentence I could not add up is gone; the row is two short lines. |
| 7 | The age the retirement answer is about | Better for good news only | "The money lasts if you stop at 65 and Bo at 62" is exactly what was missing. When the answer is bad the age is still not said (P3), and "(our guess)" is told to people who picked 65 themselves (P2). |
| 8 | "Mostly your car, which we guessed at ..." | Better | Honest and specific. It runs three lines at 390 px, and the Net worth tile beside it still says "Partly" (P8). |

## Findings

Severity 1 (cosmetic) to 5 (wrong money, lost data, a broken promise, a page made worse).

### b4-P1 (3) "Type what you spend" does not land on a box; it lands on the same question again
Steps: Sam half-way, 390 px, Dashboard, tap the filled "Type what you spend ›".
Seen: Expenses opens (`#/cashflow/expenses`). The first screen is an intro, a folded "Set your month in one number"
and a card "Not sure what you spend?" that offers the same $2,910 again. The only filled button on that page is
"Use these guesses" (y 941, below the first screen): the choice I just turned down. To type I scroll a screen, tap
"I'll type mine" (a second "type" decision), and get an eight-box form for one bill. Same for all 14 decision
households (`sweep2.out`: every filled button goes to `#/cashflow/expenses`).
Evidence: `walk13.out`, `walk10.out`, `shots/walk2-samMidSetup-390-type.png`, `shots/walk13-type-mine.png`.
Not new (the old button led to the same page), but the new words promise typing and the brief's point was to stop
asking the same thing more than once.
Fix: send the filled button to the setup's own spending question, `back("spend")`
(`#/overview/setup/spend?back=done`), which the old retirement row already used. I opened it for Sam
(`walk14.out`, `shots/walk14-setup-spend.png`): one box "Your best guess for a normal month", the typical figure in
gray, one Save, and it returns to where I was.

### b4-P2 (3) "(our guess)" is said about an age the person chose
Steps: Pat and Lee, open question 3 ("Your ages, and when you'd like to stop working"). Each stepper shows 65. Tap +
then - on Pat's, tap Continue. Open the Dashboard.
Seen: "The money lasts if you both stop at 65 (our guess)". The setup stores nothing when the chosen age equals the
plan's 65 (`setup/compute.js` line 1074), so everyone who answers 65 is told it is our guess.
It also stands alone: "Make our guesses yours" on the same screen counts 2 figures (the two Social Security ones) and
the Our guesses page does not list the age; Will the money last? says "Retirement starts in 2030 (Pat at 65)" and
People says "retires at 65 (2030)", both as plain fact. The only way to clear it is People, Edit, and typing 65 into
a box labelled "leave blank to use the plan's assumption (65)" (`walk11.out`: after that the row reads "if you both
stop at 65").
Evidence: `walk3.out`, `walk8.out`, `walk11.out`, `shots/patLee-390-new.png`.
Fix: say "(our guess)" only when nobody answered the ages question (the setup records `guide.setup.ss[person]` when
they did), or drop it for the age altogether and keep "our guess" for what the Our guesses page lists.

### b4-P3 (3) When the answer is bad, the row still does not say the age it is about
Steps: open the Dashboard as Casey, Morgan, Robin, Dana and Lee (phone households), new and old.
Seen, unchanged from the old app: "Retirement / Short at 67 / Check the numbers first" (Casey), "Short at 65"
(Morgan), "Short at 94 / Small changes help" (Robin), "Tight / Small changes help" (Dana and Lee). The age is added
only to "The money lasts ...". Morgan's "Short at 65" even reads like the stopping age. This is where a person most
needs it.
Evidence: `shoot3.out`, `shots/phone-morgan-390-new.png`, `shots/phone-casey-390-new.png`.
Fix: the same clause on every verdict, for example "If you stop at 65: check the numbers first" and "If you stop at
67: small changes help".

### b4-P4 (3) Connected to the PC, the hero says "this device" under a pill that says "Saved on your computer"
Steps: open the app from the PC server without the sandbox, new plan, 390 px (view only).
Seen: pill "Saved on your computer"; hero "It stays on this device; nothing goes to the cloud." The old sentence
("on your own computer") was true here and wrong on a phone; the new one is the reverse. For a household that
connects, it is now less true than before.
Evidence: `walk4.out`, `shots/walk4-connected-new.png` against `shots/walk4-connected-base.png`.
Fix: choose by `store.backend()`: connected, "It is kept on your own computer; nothing goes to the cloud."; not
connected, the new sentence. Or Quick answers' sentence, true in both: "Everything stays on your own devices.
Nothing goes to the cloud."

### b4-P5 (3) For 11 of 14 households the decision is cut in two by rows about other things
Steps: the freelancer Jo, 390 px.
Seen: "What you spend is missing. / Typical for a household like yours: about $4,280 a month." then
"Retirement, Needs Social Security, Add ›" and "Your balances, Some have no date yet, Update ›", and only then
"Type what you spend ›" and "Use $4,280 for now". The outlined button sits right under the balances row, so
"$4,280" reads as if it were a balance. Four things to tap in one card. Of the 14 households that show the decision, eight have two rows in between and
three have one; only the three half-way personas have none. At 320 px the balances row moves under the buttons and
the retirement row stays in between.
Evidence: `sweep2.out`, `shots/freelancer-390-new.png`, `shots/sweep2-r8-freelancerPlan-320.png`.
Fix: keep headline, line and the two buttons together; put the rows that do not wait on the spending after the
buttons (as the check-in row already goes at 320 px).

### b4-P6 (2) "One figure is missing" is followed by another missing figure
Steps: Sam half-way, tap "Use $2,910 for now".
Seen: the card now says "Your real spending decides whether your month works, so it's the best figure to type next"
and "Retirement / Not known yet / Add your retirement savings to see". Same for Riley. The retirement row that
"needs what you spend" was hidden while the decision showed, so the count was one; it was two.
Evidence: `walk2-sam390.out`, `walk2-riley320.out`, `shots/walk2-samMidSetup-390-used-top.png`.
Fix: "First: what you spend." or simply "What you spend is missing." unless the plan really is complete after it.

### b4-P7 (2) "Nothing" is the biggest thing in the tile grid
Steps: Ruth, or the retired couple, 390 px.
Seen: "Nothing" at 26 px beside "$429,000" at 20 px and "None yet" at 20 px (`tiles.out`, `sweep-new.out`). The eye
lands on the empty tile; the two word tiles side by side are two sizes.
Evidence: `shots/ruth-390-new.png`, `shots/retiredCouple-390-new.png`, `shots/sweep2-r8-freelancerPlan-320.png`.
Fix: give a word value the stepped-down size, so it is never larger than the money beside it and both words match.

### b4-P8 (2) The guess line runs three lines at 390 px, and Net worth beside it says "Partly"
Steps: Riley, 390 px; then a plan with a home left blank.
Seen: "Mostly your car, which we guessed at $11,000" is 3 lines at 375, 390 and 412 px, 4 at Larger and Largest
(`tiles.out`); the brief's rule for the tiles is one or two. With the home left blank ($160,000 of $162,500) the
tiles read "$162,500 Net worth / Partly our guesses" next to "$162,500 You own / Mostly your home, which we guessed
at $160,000" (`walk15.out`, `shots/walk15-home.png`).
Fix: shorter words, "Mostly your car: our guess, $11,000" or "Mostly a guess (your car)"; and when You own says
"Mostly", Net worth says "Mostly our guesses".

### b4-P9 (2) A zero is still shown as "$0"
Steps: the debt plan, or Jordan, 390 px.
Seen: "$380,000 You own / $0 in cash or easy to sell" and "$260,000 / $0 in cash or easy to sell". Jordan's row
also reads "Emergency fund / 0 months".
Evidence: `shoot2.out`.
Fix: "None of it in cash or easy to sell"; for the row, "None yet".

### b4-P10 (2) The same "asked three ways" is left for a list that looks short
Steps: the retired couple, 390 px, new app.
Seen, as in the old app: "Left over each month ... See below ›", "Retirement, The money lasts on what you listed,
See below ›" and a card "Is something missing?" under it. Outside the brief's half-way case, but it is the same
complaint (p1-05) on a finished plan, and it now sits beside households that get the one decision.
Evidence: `shots/retiredCouple-390-new.png`, `shoot2.out`.
Fix: the same treatment: one line in the card ("Your list may be missing about $1,220 a month"), one outlined
"Add our guesses for the rest", one quiet "That's everything".

### b4-P11 (1) "(our guess)" breaks across two lines at 390 px
Pat and Lee: "The money lasts if you both stop at 65 (our" / "guess)". Evidence `shots/patLee-390-new.png`.
Fix: a no-break space inside the brackets.

### b4-P12 (1) With amounts hidden the outlined button reads "Use $••• for now"
Riley, `?look=hide`: I am asked to accept a figure I cannot see, twice ("about $••• a month", "Use $••• for now").
Evidence `shots/riley-hide-new.png`. Fix: when amounts are hidden, "Use the typical figure for now".

### b4-P13 (2) Back on question 1 does not return to the Dashboard, and the reassurance went with the old welcome
Steps: new phone, "Set up my plan ›", then the in-page "‹ Back" on question 1.
Seen: Get started ("Let's build your plan / Build my plan ..."), a second welcome after all; the phone's own Back
does return to the Dashboard. The old in-page Back did the same, but it is now the first thing behind the
Dashboard's button. The removed welcome also carried "Rough numbers are fine" and "Stop any time, pick up later";
nothing says either before question 1 now.
Evidence: `walk3.out`, `walk1.out`.
Fix: question 1's Back goes where the person came from; add "Rough numbers are fine. Stop any time." under the
preview list (seven words, no link).

### b4-P14 (1) Part-way through the questions the filled button ends in a lone "›" on its own line
New phone, answer question 1, open the Dashboard at 390 px: "Continue your plan: question 2 of 7" then "›" alone on
line two. Same in the old app; the brief asked for every state to look finished.
Evidence `shots/walk5-q1done-new.png`. Fix: a no-break space before the chevron, or "Continue: question 2 of 7 ›".

### b4-P15 (1) At Largest text the figure drops to a line of its own in some rows and not others
390 px Largest after "Use ... for now": "Left over each month" / "Type yours ›" / sentence, and "Emergency fund" /
"About 0.9 months ›" / sentence, while "Retirement  Not known yet" stays on one line. Readable, a little ragged.
Evidence `shots/walk2-samMidSetup-hide-largest-used-top.png`, `shots/family-largest320-new.png`.
Fix: let the title wrap and keep the figure on the first line (title `flex: 1 1 0`, figure `flex: none`).

### b4-P16 (1) The Dashboard tiles and Net worth now word the same figures differently
Riley, tap the You own tile: Net worth says "$2,400 is cash or easy to sell", "loans, cards, mortgage" and "$0
Invested for later"; the Dashboard says "... in cash or easy to sell", "Loans, cards, mortgage" and words for zero.
Evidence `walk12.out`. Fix: one set of words in both places (Net worth is the builder's own lane).

## The changed screens as a whole

- First view simple: yes. The Dashboard for a full family went from 1,440 to 1,238 px and from 200 to 150 words
  (the known count went down, 200/11 to 150/10); for Sam half-way from 2,174 to 1,020 px.
- Where the eye lands: the hero or the where-you-stand card, then the one filled button. The exception is P7.
- Words: plain throughout. The ones I object to are quoted in P2, P6, P8, P9 and P12, with better ones.
- Next step obvious: yes, one filled button in every state (census, 51 households at two widths, and each walk).
- A way back: the phone's Back returned to the Dashboard from question 1, Expenses, Will the money last?, Net worth
  and Goals, and restored the scroll position from a scrolled page. Reload kept the page each time.
- Saves confirm themselves: "Use $2,910 for now" shows the green line with Undo under the card at 390 px and the
  toast at 320 px where the line is below the fold; focus moves to the line; reload keeps the figures and drops the
  line; Undo restores the plan exactly (expenses and guess ledger compared).
- Sideways scroll: none anywhere. Taps: none under 44 px. Dark: clean at 390 and 320 px. Hidden amounts: every money
  figure is masked, ages and months are not.

## For the lead

- Ports: the first runs used 9960 and 9961; today 9961 answered once from someone else's copy, so every script was
  moved to 9964 (base) and 9965 (new). Nothing of mine is listening now.
- Nothing here needs a schema change. P1, P5, P6 and P12 are in `dashboard/view.js`; P2, P3, P8, P9 and P11 in
  `dashboard/compute.js` (words only, the invariance test still applies); P4 in `dashboard/view.js`; P7 is one
  class on the two word tiles; P13 and P16 touch the setup view and Net worth.
