# d2 critic: the person on a phone

Worktree judged: `uxb/ud/d2/wt` (8 commits on c4e226f). Compared with `uxb/ud/base` (c4e226f).
Everything below was done in a browser (the kit, sandbox, phone emulation), old app on port 9750, new on 9751.
Scripts, logs and screenshots: `$SP/uxb/ud/d2/crit-person/`
(`p1/` old and new at 390 px light; `p2/` the new app at 390 dark, 320 light and dark, Largest at 390 and 320, amounts hidden;
`w1/` to `w9/` the walks, with their scripts `w1.mjs` to `w10.mjs` beside them).

Households used (all invented): the renter with three cards and a car loan (`renterDebt`, saved plan of $50 extra);
the same renter with no plan saved; the renter with every debt removed; one card only; the family (mortgage, card, car loan,
no plan saved); the j2 pair (mortgage at 3.75%, car loan at $450); a blank plan; a new phone with no plan at all.

## Verdict in one paragraph

Six of the twelve items are plainly better for a layperson and I would keep them: the short debt form (three pages became
one, and the saved plan is the same), the Mortgage headline, What lenders see, the renter's Mortgage and Refinance pages,
the Credit cards headline, and "More on this" on Mortgage and Refinance. Pay off debts is better to look at and worse to
use: **typing your own extra and tapping "Save plan" saves $0** (the old page saved what you typed), and the one-tap chips
under the plain headline quietly include the roll-over the person has not chosen, so "+$50" appears to cut years. Refinance
got its both-sides sentence, but not as the headline and not where the eye is after Compare. Item 10 (credit score) was not
built. Do not land Pay off debts as it is.

## Item by item (before and after, read side by side)

| # | Item | Verdict | Why, as a layperson |
|---|------|---------|---------------------|
| 1 | One short debt form on Debts | **Plainly better** | Old: Credit cards, then Net worth's form (name, type, lender, balance, date), then "Next: its rate and payment", then Debts' four-box form: 3 pages, 4 taps. New: one form, chips for the kind, three boxes, "Add it", green line with Undo and "Back to Credit cards". I added the same card both ways ("Visa card", $2,400, $75, 22.9%) and the saved accounts, debts and guess marks are identical once ids are renamed (`w9/old-plan.json`, `w9/new-plan.json`). Faults: P8, P9, P10, P17. |
| 2 | Plain case headline, the move, rate as typed | **Headline plainly better; the rest undermines it** | "Car loan gone by October 2029. Mortgage gone by May 2041." is the truth today, and 3.75% reads 3.75%. But the chips right under it use the roll-over nobody chose (P2), the Undo line contradicts the headline (P4), and Debts and Mortgage still quote "your payoff plan" for a plan that is not saved (P7). The move's button is filled, not outlined, and is called "Save plan". |
| 3 | One-tap extras | **Better idea, broken in use** | Each chip says its month and saving, saves at once with a green line and Undo: good. "Type my own" plus "Save plan" loses the amount (P1, severity 5). "Save plan" stays after everything is saved (P5). A chip named "Yours: $0" appears (P6). With one debt the order chips are gone but "3 orders" is still the fold's status (P13). |
| 4 | Refinance says both sides | **Better, not what was asked** | The amber sentence "$475 less a month, but $86,476 more interest and 10 years 10 months longer." now exists and the green line no longer repeats it. But the headline is still "Pays for itself if the closing costs are under $6,567", and after tapping Compare the page lands on "What this offer does" with the amber line scrolled off the top (P3). |
| 5 | What lenders see: verdicts first | **Plainly better** | Three one-line verdicts, worst first, each with its figure and a word ("Card limits in use 85%: hurts a lot"). "30% of your card limits" says of what. Small word faults in P16. |
| 6 | Mortgage headline, no "no change" tile, years folded | **Plainly better** | "Paid off in January 2046 / $190,195 of interest still to come." 239 words and 44 figures became 159 and 13. The year list waits behind "Year by year, 20 years" and stays open while typing. One orphan tile (P20). |
| 7 | Renter and empty pages | **Plainly better** on Mortgage, Refinance, Credit cards | "This page is for a home loan. You rent, so there is nothing to work out here yet." with one quiet "Saving to buy a home". Empty pages open the short form with the right kind picked and bring you back. Pay off debts' own empty page was left as it was (P19). |
| 8 | Ticks, three figures, one extra, stale green line | **Mostly better** | Green ticks gone (a calendar picture took their place, P12); the hero keeps to three figures; one place holds the extra. The green line does leave while a box is red, but "Save plan" under a red box brings a green "Plan saved" back and wipes the box (P5). |
| 9 | Credit cards headline and rows | **Plainly better** | "Put extra money on the Visa card first: it costs the most (29%)." then one line of three figures. Name and amount share the first line. Faults: two buttons touching (P14), small things in P18. |
| 10 | Credit score in plain words, edit, remove, freeze ticks | **Not built** | No commit touches `modules/debt/credit-score`. A saved "Not sure" score still reads "pick it with your next score to see what it means", has no way to correct or remove it, the "Frozen at ..." ticks are still stacked, and "bureau" is still on screen (P11). |
| 11 | "More on this" | **Done on Mortgage and Refinance; not on Credit score** | Each row is a question; Mortgage points to Refinance. Credit score shows its card only after a score is saved, as before (P11). |
| 12 | The 0% example named | **Done inside the fold** | "These figures use an example: 15 months at 0% and a 3% fee, a common offer." The shut row says only "15 months, 3% fee" (P18). |

## The changed screens, judged whole

- **First view still simple?** Yes on Debts, Mortgage, What lenders see, Credit cards' hero. Pay off debts: 159 words became 117
  (renter). Refinance after Compare grew (242 words and 32 figures to 276 and 36).
- **Where the eye lands:** right on Mortgage, Credit cards, What lenders see and the plain Pay off debts headline. Wrong on Refinance
  after Compare (P3).
- **Next step obvious?** Yes on the empty pages and the short form. On Pay off debts a person cannot tell whether a chip tap needs
  "Save plan" (P5).
- **Way back:** yes. "Back to Credit cards" and "Back to Mortgage" after an add; the phone's Back does not loop.
- **Every save confirms itself where the eye is:** yes for the add, the chips, Undo. The order chips inside "How this is worked out"
  confirm with the toast (the green line is off screen), which is acceptable.
- **Sideways scroll:** none. 196 screenshots (98 old and new at 390 px light; 98 of the new app at 390 dark, 320 light, 320 dark,
  Largest at 390 and 320, amounts hidden): no page wider than the screen, no page error.
- **Taps under 44 px:** none found on the page controls (the kit's census on every screenshot).
- **One filled button:** holds on every first view. Debts with the add form open has "See my payoff plan" and "Add it" on one page,
  never on one screen.
- **Back and reload:** Pay off debts keeps its place. The first debt's form keeps its typing over reload and Back. "Add another debt"
  with another kind picked does not (P10).

## Findings

### d2-P1 (severity 5) Type my own extra, tap "Save plan": the plan saves $0 and says so in green
Steps: Pay off debts as the one-card renter (also the renter with four debts and no plan, and the family). Tap "Type my own",
type 60, tap the blue "Save plan" under the box.
New: plan holds `extra: 0`; green line "Plan saved: the required payments only, highest interest rate first." (or "Plan saved: each
finished debt's payment moves on to the next ..."); the headline stays at the no-extra date; the chip "Yours: $0" is lit. The Undo
on that line answers "Undone ... What you changed after that was left as it is." and the plan still holds 0.
Old: the same gesture saved `extra: 60` with "Plan saved: $60 a month on top of the required payments".
Evidence: `crit-person/w5.mjs` output; `w5/new-oneCard-60-typed.png`, `w5/new-oneCard-60-save.png`, `w5/old-60-save.png`.
The builder's tests pass (91 of 91 in the three debt test files), so nothing covers it.
Cause as far as I can see: leaving the box saves the 60 and redraws; the tap then lands on the old "Save plan", whose handler
writes the extra it captured before the typing (0). Pressing Enter in the box saves 60 correctly.
Fix: "Save plan" must never write a captured extra. Either read the open box and save that (refusing with the box's own red line
when it cannot be read), or give the box its own small "Save" and drop "Save plan" once a plan exists.

### d2-P2 (severity 4) Under the plain headline, the chips count the roll-over nobody chose
Steps: Pay off debts as the j2 pair (no plan saved). Headline: "Car loan gone by October 2029. Mortgage gone by May 2041. ...
$80,030 of interest to come." Chips: "+$50: Jul 2038", "+$100: Mar 2038". Tap "+$50".
Result: green "Saved: $50 more a month. Debt-free by July 2038, $1,878 less interest."; the headline becomes "Debt-free by July
2038 ... $66,042 of interest"; the "Pay them off sooner" card is gone. A person reads that $50 a month took the mortgage from 2041
to 2038, and cannot square "$1,878 less" with interest that fell by $13,988. The family is starker: "All paid off by January 2046"
beside "+$50: Nov 2038". The only hint is the gray "Each finished debt's payment then moves onto the next."
This is j2-F21 again in a new place: the assumption is in small print and the tap accepts it for the person.
Evidence: `w3.mjs` output (P1 lines); `p1/debt_payoff--j2--390--new.png`, `p1/debt_payoff--family--390--new.png`,
`w3/P1-plus50-full.png`.
Fix: until the move is chosen, either work the chips on the plain case, or say it on the chip row in normal text ("These dates also
keep each finished payment going, as above") and name both parts in the green line ("$50 more a month and the car payment kept
going: debt-free by July 2038, $13,988 less interest than today").

### d2-P3 (severity 4) Refinance: the both-sides sentence is not the headline and is off screen after Compare
Steps: Refinance as the family, type 5.5, tap Compare.
Result: the page scrolls to "What this offer does": green "Compared: 5.5% over 30 years.", then "... $475 less than now. Over the 7
years you plan to stay you pay $6,567 less interest, so it pays for itself ...". The $86,476 is on that screen only in the fourth
tile's gray small print, exactly as before. The amber sentence sits in the hero, above the screen, under a headline that still reads
"Pays for itself if the closing costs are under $6,567".
Evidence: `w4/refi-new.png` (what the person sees), `w4/refi-new-full.png`, `w4/refi-old-full.png`.
Fix: make the both-sides sentence the headline when the long run costs more, and repeat it as the first line of "What this offer
does" (amber), with "pays for itself if you sell within 7 years and closing costs are under $6,567" as the second line.

### d2-P4 (severity 3) The Undo line contradicts the headline
Steps: j2 pair, tap "+$50", tap Undo.
Result: "Undone: Debt-free by October 2038 now." directly above "Mortgage, May 2041", with the headline back at "Mortgage gone by
May 2041". No plan is saved, so October 2038 is nobody's date.
Evidence: `w3/P1-undone.png`, `w3.mjs` output ("P1 undo").
Fix: after an Undo that leaves no plan, say the plain case: "Undone: back to what you pay now. Mortgage gone by May 2041."

### d2-P5 (severity 3) "Save plan" stays filled when nothing is left to save, and overrides a red box
Steps (a): one-card renter, tap "+$100" (green line, Undo). The blue "Save plan" is still there; tapping it says "Plan saved: $100 a
month on top of the required payments, highest interest rate first." Nothing changed. A person cannot tell whether the chip needed it.
Steps (b): tap "Type my own", type abc (box turns red, green line leaves: good), tap "Save plan": the box disappears and a green
"Plan saved: $100 a month ..." returns. The typing is thrown away without a word. The old page refused with the box's own message.
Evidence: `w3.mjs` (P2 lines), `w4.mjs` ("RED+Save"), `w3/P2-own-abc.png`, `w4/red-save.png`.
Fix: once a plan is saved, no "Save plan"; the page's filled action becomes the next step. With a red box, refuse and keep the box.

### d2-P6 (severity 3) A chip named "Yours: $0"
Steps: renter with the $50 plan, tap "None". Or the j2 pair, tap "Save plan" on the move.
Result: the "None" chip disappears and a lit chip "Yours: $0" takes its place beside "Type my own".
Evidence: `w3.mjs` (chips after "P1 save move" and "P3 None"), `w3/P1-saved-move-full.png`, `w5/new-oneCard-60-save.png`.
Fix: keep "None" in the row always and light it at $0; "Yours: $N" only for an amount the person typed.

### d2-P7 (severity 3) Debts and Mortgage still quote "your payoff plan" for a plan that is not saved
Steps: j2 pair or family (no plan saved). Debts: "Mortgage ... paid off by May 2041 if you keep paying $1,980 a month, October 2038
on your payoff plan" and "When each debt ends, all by Oct 2038". Mortgage: "On your payoff plan it ends in March 2039 instead".
Open the plan: "Mortgage gone by May 2041", and the 2038 date is an offer with a Save button.
Before this batch the three pages agreed. Evidence: `p1/balance_liabilities--j2--390--new.png`, `p1/debt_mortgage--family--390--new.png`,
`p1/debt_payoff--j2--390--new.png`.
Fix: until a plan is saved, Debts and Mortgage say "October 2038 if you keep the car payment going (see Pay off debts)" or drop the
second date.

### d2-P8 (severity 3) "Add it" on an untouched form adds a made-up $3,100 card
Steps: new phone or blank plan, Debts, tap "Add it" without typing.
Result: "Credit card added: $3,100 owed, $90 a month at 22.4%. What you owe, the rate and the payment are our guesses ..."; the plan
now owes $3,100. The old Net worth form refused an untouched form. A person with no debts has no "I owe nothing" on this page, and
the one blue button invents a debt.
Evidence: `w1/A1-empty-addit.png`, `w1.mjs` (A1), `w2.mjs` ("OLD blank save": nothing added).
Fix: ask for "What you owe" at least (rate and payment may stay our guess); give the empty page a quiet "I owe nothing".

### d2-P9 (severity 3) Changing the kind after typing: a false warning, and a gray payment for the wrong amount
Steps: blank plan, type 9000 in "What you owe", tap "Car loan".
Result: a notice "What you typed in "Add a debt" was not put back: that form has changed since." although 9,000 is still in the box.
"Paid a month" shows a gray 70 with "Our guess: what pays off $2,000 at 11.9% over 3 years." Tap "Add it": the plan saves $300 a
month. The gray figure shown was not the one counted.
Evidence: `w4/chip-switch.png`, `w5.mjs` ("CHIP then gray", "CHIP then saved").
Fix: work the gray figures from what is typed when the form is redrawn; do not raise the "not put back" notice on a chip tap.

### d2-P10 (severity 3) Reload with "Add another debt" open: kind and typing gone
Steps: renter, "+ Add another debt", tap "Car loan", type 8000, reload (what a phone does when you come back from the bank's app).
Result: the form is shut; a note says "Not saved yet: what you typed in "Add another debt"."; opening the form shows "Credit card"
picked and empty boxes. (The first debt's form on an empty page does keep its typing over reload and Back.)
Evidence: `w2/new-renter-reload.png`, `w4.mjs` ("REOPEN after reload"), `w4/reopen.png`.
Fix: remember the open form and its kind with the typing.

### d2-P11 (severity 3) Item 10 was not built; item 11 only on two of three pages
`git diff --stat c4e226f..HEAD -- modules/debt/credit-score` is empty. Saved "Not sure" score 640: "Your app names the kind of score
(FICO or VantageScore): pick it with your next score to see what it means." Buttons: "+ Add a newer score", "Save the alert day": no
edit, no remove. "bureau" three times in the folds. "More on this" appears only once a score is saved.
Evidence: `w9/score-new-open.png`, `w10.mjs` output.

### d2-P12 (severity 2) A calendar picture that reads "July 17" beside every debt's month
"When each debt ends": each row starts with the calendar emoji, which draws "JUL 17" next to "August 2029". Evidence: every
Pay off debts screenshot. Fix: no picture, or the row's number.

### d2-P13 (severity 2) One debt: "order" is still on the page
The one-card renter's fold reads "How this is worked out, 3 orders", holds "The three orders, same money" and "With one debt there
is no order to choose", and the green line says "highest interest rate first". Evidence: `w3.mjs` (P2), `p1/debt_payoff--oneCard--390--new.png`.

### d2-P14 (severity 2) Two outlined buttons touching on Credit cards
"Open my payoff plan" and "+ Add another card" are stacked with 0 px between them (new on this page; Debts has the same pair,
already so before). Evidence: `w7.mjs` ("stacked new cards"), `p2/debt_credit-cards--renterDebt--320d-folds.png`.

### d2-P15 (severity 2) Amounts hidden: three chips nobody can tell apart
"+$•••: Jul 2030, saves $•••", "+$•••: Mar 2030, saves $•••", "+$•••: Sep 2029, saves $•••". A tap saves an amount the person
cannot see. Evidence: `p2/debt_payoff--renterDebt--hide.png`. Fix: a preset is a choice, not a balance: show "+$50".

### d2-P16 (severity 2) Words on Pay off debts and What lenders see
- "Pay them off sooner, for the same money" with a button "Save plan": after the car is paid you pay $450 a month more than the
  papers ask. Better: "Pay them off sooner without paying more than today", button "Plan it this way".
- "How this is worked out, 4 ratios" under three verdicts: "ratios" is a builder's word. Better: "what each figure means".
- The headline calls 21% "on the high side"; the row under it calls the same 21% "over the guideline for renters" and gives "on the
  high side" to housing. One word per figure.
- The headline leads with the second-worst figure (21%) while the list leads with the worst (85%, "hurts a lot").
- No debts: "No debts on file ... every ratio here is zero". Better: "You have no debts here. Nothing for a lender to worry about."

### d2-P17 (severity 2) Words in the short form
- Under "Car loan": "Our guess: the average bank rate on a two-year personal loan." The chip says car loan.
- All three "Our guess: ..." lines stay under figures the person typed (`w1/B0-typed.png`): it reads as if the app doubts them.
- "Our guess: the month's interest plus 1% of what you owe, a usual minimum. The least the lender asks for." Two thoughts glued.
  Better under the label: "the least the lender asks for"; and the gray line only while the box is empty.
- At 320 px the form is two screens long before "Add it"; at 390 px "Add it" is cut by the bottom edge.

### d2-P18 (severity 2) Credit cards: small things left
- The shut row "Moving a balance to a 0% card, 15 months, 3% fee" does not say it is an example. Better: "example: 15 months, 3% fee".
- At 320 px with Largest text that row's title breaks into five lines, one word a line.
- The pills still read "29.0%", "27.0%", "24.0%" under a headline that says "(29%)", and carry no word ("29% interest").
- The three card rows' folds have no status shut.

### d2-P19 (severity 2) Pay off debts' empty page was left as it was
"... It needs each debt's interest rate and required payment." and "Add your debts" opens Debts with no way back offered after the
add (the other empty pages got `back=`). Evidence: `p1/debt_payoff--blank--390--new.png`, `w6.mjs` (B lines).

### d2-P20 (severity 1) Mortgage: one tile alone in a card with no title
Before an extra is typed, "2 years 7 months sooner / Half a payment every two weeks" sits alone in an untitled card under "What if".
Give the card a title ("Another way") or put the tile inside "What if".

## What I did not check
The plan path's own strip for step 3 beyond the foot link; desktop widths; printing; the two-adult "Whose it is" box; the escrow
question on a mortgage added through the short form.
