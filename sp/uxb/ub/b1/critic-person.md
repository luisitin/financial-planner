# ub-b1, critic: the person on a phone

What was judged: the two commits on top of 43cb4f0 in `uxb/ub/b1/wt` (Get started and the seven questions), against the
old app (`uxb/ua/base`, 43cb4f0). Both were served side by side (new on 9934, old on 9935, both stopped) and walked with
the browser kit as a phone in the sandbox.

Everything below was done by hand in the browser; nothing is taken from the builder's notes (build.md was not read).
Scripts, logs and 505 screenshots are in `uxb/ub/b1/crit-person/` (shots in `crit-person/shots/`, named
`<old|new>-<household>-<screen>.png`).

## Verdict in one paragraph

It is plainly better: shorter, calmer, Continue in sight on most screens, and the three traps the brief named (pay with
no How often, a letter in a money box, the untapped mortgage question) are closed. It should not land as it is, because
one new control loses a typed amount in silence: the card question's "Type my own" opens with the word "min" already in
the box, so a thumb types "min150", nothing is said, and the plan keeps our $90 guess (P1). Five more things are worse
than they need to be on screens this work touched (P2 to P6). The rest is polish.

## Who walked it

| Household | How | Sizes |
|---|---|---|
| Riley, 24, renting in Ohio, $48,000, $2,400 saved, a card of $3,000 at 22% | every screen from a first open, old and new | 390x844, 320x568, Largest text, dark, amounts hidden |
| Ana and Bo, partners, one child, no state, $80,000 and $55,000, a mortgage and a car loan | every screen from a first open, old and new | 390x844, 320x568, Largest, 320 + dark + Largest |
| Nearly empty A: taps "Skip" on all seven questions | old and new | 390 |
| Nearly empty B: types pay only ($30,000), skips the rest | old and new | 390 |
| Ruth and Sam, both retired, a pension | new, questions 1 to 3 | 390 |
| Pat (works) and Lee (not working now) | new, questions 1 to 3 | 390 |

## The measurement (item 1), mine

Continue (or Next) fully on the first screen at 390x844, each question on arrival and once answered:

| Household | Old | New | Screens of scrolling in all (old to new) | Words in all (old to new) |
|---|---|---|---|---|
| Riley | 5 of 21 | 20 of 21 | 29.6 to 23.1 | 2,584 to 2,110 |
| Ana and Bo | 2 of 20 | 10 of 20 | 37.1 to 28.9 | 3,315 to 2,718 |
| Both | 7 of 41 | 30 of 41 | | |

The one miss for Riley is the moment that matters most: right after tapping "I work" Continue sits at 807 to 859 of 844,
15 px under. For Ana and Bo the long screens are still long: question 2 is 1.9 screens (was 3.2), question 3 is 1.8
(was 2.6), "About how much is in each?" 1.5, and "Tell us about each one" with a mortgage and a car loan 2.7 (was 2.8,
hardly moved). New only: at 320x568 Riley has Continue on the first screen on 3 of 21, at Largest text on 8 of 21.
No screen scrolls sideways and no tap target is under 44 px at 320, 390, Largest or dark (every walked screen, kit census).

## Item by item: before and after, side by side

| # | Item | Verdict | Why, as a layperson |
|---|---|---|---|
| 1 | Continue in sight, shorter questions | Plainly better | The question, its boxes and Continue are one look for a single person. The chosen answer as one line ("I work, Change") reads well. Couples and mortgage payers still scroll two to three screens (P7). |
| 2 | How often turns itself on | Plainly better | Old: typed 48,000, Continue bounced with "How often does $48,000 come?". New: "A year" lights and it says "That's about $4,000 a month. Paid some other way? Tap how often." Under $12,000 it still asks. Not said in "what reaches my bank" mode (P11). |
| 3 | Other money folded, pay block in view | Plainly better | Old: the only box on arrival was "Any other money" and the pay box appeared at 708 px. New: one quiet row, and the pay box appears at 297 px, no scroll needed. |
| 4 | A letter in a money box | Better, with holes | "8o000" stays as typed, red line, Continue goes to it; in a shut row Continue opens the row. Holes: the card's own box (P1), the percent box (P6), leftovers (P9). |
| 5 | Cards: owed first, The minimum / Type my own, rate last | Order better; "Type my own" is broken | Asking what is owed first is right, and "The minimum (about $90)" is clear. But typing your own loses the amount (P1). |
| 6 | Social Security for a young worker | Plainly better | One line, "We'll estimate it: about $2,057 a month from 67, Change", no "Already retired". Change opens the four chips. A 58-year-old worker still gets the chips. |
| 7 | Finish later leaves at once | Plainly better | Old needed two taps and scrolled its own button away. New leaves, Get started says "Question 2 of 7" and what is left, and the typing is there on return and after a reload. Words: P12. |
| 8 | Spending question | Mortgage payer: plainly better. Renter: better first view, one new trap | "Food, power and phone, gas, insurance, fun: everything except your car loan and mortgage payments ($2,550, already counted)" replaces three paragraphs. The renter's new Rent box opens P3; the pre-ticked line is P8. |
| 9 | Mortgage tax-and-insurance question | Plainly better | Once a payment is typed "Not sure" is drawn chosen; the plan saved tax and insurance of $488.52 a month where the old app saved none. Tapping "No" stays "No"; clearing the payment takes the default away. |
| 10 | No state | Better | "After federal tax ... No state tax yet." and "Add your state". After adding Ohio the row read "After tax" and $1,762 became $1,512. The link is far from the sentence and lands awkwardly (P13). |
| 11 | First answer screen | Plainly better for a full household; one row breaks for a thin one | Four calm rows, Next on the first screen (was 1.8 to 1.95 screens down), no fright in the heading ("You have costly debt to pay off." and "...would be short if an earner died." are gone). With pay only, one row breaks (P5). |
| 12 | Get started | Better | Says how soon the first answer comes, one way out. The fold's new name misleads (P12). |
| 13 | Emergency fund beside costly debt | Right for Riley; wrong-footed for Ana and Bo | Riley typed 22%: the line is true and useful. Ana and Bo never typed a rate and already have the 3 months (P4). |
| 14 | Words | Better | "U.S.." is gone, "Yes" for "Yes, every month", "How big should it be?" for a fund with no date, "in the bank". Objections are quoted in the findings. |

## Findings

Severity: 1 cosmetic ... 5 wrong money, lost data, a broken promise or a page made worse.

### b1-P1 (5) Cards: "Type my own" opens holding "min"; the typed amount is dropped in silence
Steps (new app, Riley at "Tell us about each one"): tap "No, I carry a balance", type 3000 in Still owed, tap "Type my
own". A box appears that already reads `$ min`. Tap the box (the caret lands after "min"), type 150: the box reads
"min150". Leave the box: no red line, a small bubble "Type an amount in numbers, like 4,500." floats over the next
label. Tap Continue: it moves on with "Got it: $3,000 owed in all." and the plan holds a payment of $90 (our guess).
Evidence: `crit-person/s3.mjs` output: `own box value on open: "min"`, `after typing 150: "min150"`,
`after Continue: #/overview/setup/spend ... debts: [{"min":90,"rate":0.224}]`; shots `new-s2-card-own.png`,
`new-s3-card-min150-blur.png`. Only clearing the box first gives "Yours: $150".
Also on this control: focus stays on the chip, not in the new box; the box is a different, smaller box (16 px text,
44 px high, beside 20 px boxes) under a second label "Credit cards: paid a month"; "The minimum (about $90)" stays lit
while you type; the two chips are 13 px beside "Yes / No, I carry a balance" at 15 px; after it works there are three
chips ("The minimum", "Yours: $150", "Type my own") for a two-way choice.
Fix: never hand the word "min" to the box (open it empty, with the gray guess as placeholder); move focus into it; use
the screen's own money box so the red line and Continue's stop apply; one chip size.

### b1-P2 (3) Self-employed: the only sign is a blue line that says the opposite
Steps: question 2, "I work", then "I work for myself". The link now reads "I'm paid by an employer", right under the pay
box. Nothing says "self-employed" is on except the box label. A reader takes the blue line as the app's statement.
The old app had two chips with one lit ("An employer" / "Myself: my business or freelance"). Shot `new-s1-self.png`.
On the same view "Tax on your own work: Estimated tax paid so far this year ... quarterly payments sent to the IRS" is
still an open box, the most technical ask of the screen, where the brief wanted the rest behind quiet rows.
Fix: once chosen show it as the chosen line ("I work for myself, Change"), or word the way back as an action
("Switch to: an employer pays me"); fold the estimated-tax box behind "Already sent tax to the IRS this year?".

### b1-P3 (3) Renter's spending: the new Rent box can swallow the rest of the month, and the note points at nothing
Steps: Riley at question 6. Type 1200 in Rent, then 1000 in "The whole month, rent included" (what a person types who
reads the second box as "everything else"). The total reads "A month, in all $1,290" with "$1,200 your best guess + $90
loan payments", and a note: "The groups below add up to more than this, so we use the groups. Clear a box below to use
your figure." There are no groups on screen and no box below; the Rent box is above. The month is counted as rent only.
Shot `new-s2-spend-rent-over.png`. The old screen had no Rent box here, so this path is new.
Also: the box labelled "The whole month, rent included" is still announced as "Your best guess for a normal month,
leave blank to use our guess of about $2,770" (`s7.mjs` output).
Fix: when the whole month is under the rent, ask in place: "That is less than your rent. Is $1,000 what you spend on
top of rent?" with "Yes, add them" and "No, I'll fix it"; make the spoken name match.

### b1-P4 (3) "Pay the car loan first" is said on a rate we guessed, and to someone already at the target
Steps: Ana and Bo (car loan, payment typed, rate left blank), pick "An emergency fund". The screen says in bold "With a
car loan at about 11%, one month of bills is enough for now. Pay the car loan first, then build to 3." and two lines
later "You already have $16,000 in checking, savings and cash: 3 months so far, and we suggest 3." with the bar full.
The 11% is our own guess for a used-car loan; "build to 3" is said to people at 3. The bold line also sits between the
stepper and "That's $15,966: 3 months of ...", so "That's" now reads as the one month. Shot `new-s2-cushion-ana.png`.
For Riley, who typed 22%, the line is right (`new-riley-07b-arrive-full.png`).
Fix: put the debt line after "That's ..."; say "about 11% (our guess)" or keep the line for a typed rate; when the cash
already covers the target, drop "then build to N".

### b1-P5 (3) First answer screen with pay only: the "Left over each month" row breaks the one form
Steps: type pay $30,000, skip the other questions. Three rows read "Not yet. Needs ... Add it ›". The fourth has the
sentence "Depends on your spending" in bold in the figure's place, squeezing its name into "Left over each / month",
and its way on, "Type yours ›", is gray text at the end of "With our spending guesses: about $100 short."
Shot `new-s4-payonly-done-full.png`. In the old tiles "Depends on your spending" sat in the big-figure slot and fitted.
Fix: the same form as its neighbours ("Not yet. Needs your spending. Add it ›"), the guess as the quiet line.

### b1-P6 (3) The percent box beside the fixed boxes still drops a letter in silence
Steps: card question, type "2o" in "Interest rate a year": the box shows 2, and the minimum chip moves from "about $50"
to "about $40". No word. (`s2-new.log`, scene card-rate-typo.) Same slip as "8o000", one box down.
Fix: keep the text and say "Type the rate in numbers, like 22."

### b1-P7 (2) Still two to three screens for a couple or a mortgage
See the measurement. Single person just after "I work": 15 px short. Couple on arriving at question 2: 41 px short.
Mortgage plus car loan: 2.7 screens, seven boxes, two chip rows. Ideas: lose 15 px by moving "Our guess ... Leave it
empty" behind the gray figure until the box is tapped; for each loan show the payment and fold "Still owed", the rate
and the year into one quiet row "3 more, we've guessed them" that opens when one is typed.

### b1-P8 (2) Spending: a tick on an answer nobody gave, and "Change" does not say to what
The screen opens with "✓ I know roughly what I spend, Change". The other way ("I know what's left over") is now
invisible until Change is tapped. Better: no ticked line, and one quiet link under the boxes, "Easier to say what's
left over each month?". Also the Rent row (label left, small box right, a rule above it) and the box under it (label
over a full-width box) are two layouts for two boxes in a row (`new-riley-06-spend-arrive-full.png`).

### b1-P9 (2) Loose ends on the letter fix
(a) Under the red line the gray "Our guess: typical full-time pay in Ohio. Leave it empty to use it ..." still shows:
the line is given the hidden attribute but its own style keeps it drawn (`s5.mjs`: hiddenAttr true, display block;
shot `new-s1-typo.png`). Two instructions at once. (b) After the box is fixed the amber "Type an amount in numbers,
like 80,000. Fix it ↑" stays above Continue. (c) "like 80,000" is the example on rent, a card balance and "Other money
a month" too. (d) "-500" becomes 500 without a word (as before).

### b1-P10 (2) A shut row says "optional" while it holds an answer
Steps: open "Any other money coming in?", type 500, pick Side work, shut the row: it reads "Any other money coming in?
optional". Same for "Retirement plan at work?" after tapping Yes. They read right only after the screen is redrawn
(`s7.mjs`, `s6.mjs`). House rule: a folded part says when it holds a figure.

### b1-P11 (2) "What reaches my bank": a year is assumed and not said
Steps: "I only know what reaches my bank", type 15000. "A year" lights; the line reads "That's about $16,250 a year
before tax."; the help above still says "What one paycheck puts in your bank". No "Paid some other way?" here
(`new-s1-bank-15000.png`). Fix: "We took $15,000 as a year. One paycheck? Tap how often."

### b1-P12 (2) Words on Get started
"One quick answer" opens eight tiles; seven are guides of 10 to 30 minutes (`new-s5-start-390-open.png`). Better:
"Just want one thing?" or "Or jump straight to one topic". After Finish later: "One thing left to tap on it." ("it"
reads as "Build my plan"); better "Question 2 has one thing left to tap." And after Finish later with a complete answer
there is no confirmation and the card says "Next: what comes in." although that was just saved (same in the old app).
On question 2: "Paid some other way? Tap how often." reads as cash or cheque; better "Not a year's pay? Tap how often."

### b1-P13 (2) "Add your state" is far from its sentence and lands at the wrong end of the screen
"No state tax yet." is in the second row; the link is under the fourth row and a note, indented 12 px from the text
above it. Tapping it opens "Who is this plan for?" at the top; the state box is at 766 to 818 of 844, its help cut off
(`new-s2-state-q1.png`). Fix: the link in or right under the row; open on the state box (or fold the name tiles to
their one line on arrival, as answered trios do elsewhere).

### b1-P14 (2) Two people, two treatments on question 3
Pat (works, 36) gets the quiet Social Security line. Lee (not working now, 35) still gets "Already retired",
"67 (full Social Security)" and four chips, none lit (`new-s4-mixed-q3-full.png`). Same as before for Lee, but it now
looks like a mistake beside Pat. The quiet line fits anyone under 55 who is not retired.

### b1-P15 (1) Progress bar squeezed
217 px wide before, 112 px now, 62 px at Largest text: at "2 of 7" it is a dot (`new-s5-progress-390-largest.png`).
Drop the word "Question" at Larger and Largest too, or drop the bar and keep the count.

### b1-P16 (1) Small things
"5 more steps" row's rule sits 5 px under "Change an answer". "Split it up (optional)" wraps to two lines for owners
("home costs, food, car…"). At 320 px with Largest text the "That's about ..." line runs straight into "I only know
what reaches my bank". "Amounts are before tax." shows on arrival and for "Not working now", where no amount is asked.
When a trio folds, what was below jumps under the thumb: after "Not working now" the "Any other money" row is where
the finger is (a double tap opens it); it is never Continue.

## The changed screens, whole

- First view simple: yes. Get started 85 words, question 2 on arrival 55 words, the answer screen 123 to 141 words.
- The one thing that matters is where the eye lands: yes on every question; on the answer screen the four rows, then Next.
- Next step obvious, exactly one filled button: yes on every walked screen (Let's go, Continue or See where I stand,
  Next). Chosen chips are now tinted, not filled.
- A way back: the ‹ at the top, "‹ Back" beside Continue, the phone's Back; all three went to the screen before.
- Back and reload keep the place and the typing: yes (pay with "A year" assumed; the card's "Yours: $150"; Finish later
  then reload then Pick up). The first answer screen survives a reload; Next then Back returns to it.
- Saves confirm themselves where the eye is: the green "Got it: ..." is at the top of the next question, in view, with
  the screen opened at the top. Not after Finish later (P12).
- Sideways scroll: none. Taps under 44 px: none.
- Dark, amounts hidden: correct on every walked screen (`new-riley-dark-*`, `new-riley-hide-*`).

## Checks run in the worktree (nothing edited)

- `node --test --test-concurrency=2` on the setup, start, dashboard and plan module tests and the 16 test files that
  import a changed file or are named in the brief: 692 tests, 0 failed (12 "todo" lines are another lane's wording list).
- `tests/first-view/1..6.test.mjs`: 183 passed.
- `npm run -s check`: OK. `node tools/leak-guard.mjs --worktree`: OK.
- Not run: the whole `npm test`. Not looked at: desktop width, a real phone keyboard, what a screen reader says beyond
  the names of the boxes.
