## 2026-11-26  uf-f3 item 1: Forecast counts a regular payment once, as Bills does (b2 re-check, e2 recheck P3 note)
Finding: for the invented family with a bank file, Forecast listed the typed "Streaming" ($48) and the bank's Streamwell ($15.99) and Ironworks Gym ($39) every month, which Bills already calls 'Maybe part of "Streaming"' and leaves out.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Forecast asks Bills' own pairing (recurring/compute.js billsOf with the maybe test, moved there as kindRowsOf / mayHoldOf); a bank charge a counted typed line holds is left out, a charge that covers a typed line keeps standing for it. The charges left out are named in one quiet line under the day list ('Left out: Streamwell $15.99 and Ironworks Gym $39 a month, which may already be in "Streaming". Settle them on Bills ›'), and Bills' "Next due" names only a bill Bills counts (critic fix P5).
Changed: modules/cashflow/forecast (compute, view, README), modules/cashflow/recurring (compute export, view uses it, next due). Family: 90-day spending $16,299.97 -> $16,135.00, lowest day $11,242 (Dec 12) -> $11,297 (Dec 6). Every household with the same kind of pair moves the same way (about $351 over 90 days with the three invented charges; the card-gap fixture $22,885 -> $16,148).
Rule: two pages that count the same payments ask the same function; a figure on one page never counts a payment the other page says is already inside a line; a payment left out of a figure is named where the figure is read, not only in How this is worked out.
Open for the lead: (a) Forecast's step 2 word match finds "water" inside "Tidewater", so a $62 power charge stands for the typed "Electric, water, gas" ($260): Forecast counts $62 where Bills counts $260 (critic P4); (b) whether a typed line smaller than the bank's charges of its kind should still hold them all (card-gap: Groceries $953 beside about $1,916 a month of Kroger), on both pages at once (critic G1).

## 2026-11-26  uf-f3 item 2: Order of returns (p8-seq-contradicts)
Finding: "Worst years first" ended highest ($980,116) under an intro saying bad early years hurt.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the title is a question every household can open the page with ("Does the order of good and bad years matter?"); the lede comes from the page's own three runs, ranked by whether each lasts, the age it runs out and what is left: all run out within two years ("Your savings run out at about 66 whichever order ... The order is not what decides it"), some run out (each order's ending with its age: "With the bad years first, your savings run out at 77; in the order they really came, at 87; with the good years first, about $3.8 million is left."), all last and close ("hardly changes"), all last and bad years first no lower ("do not lower where you end up"), all last and bad years first lower (the drop first: "less than half as much"). Amounts rounded in the sentence; the runs, one tap away under How this is worked out, keep the exact figures.
Changed: modules/retirement/sequence-risk/view.js, README.
Rule: a page's first sentence is true to its own numbers for every household; a run that runs out is compared by the age it runs out, never as one ending with all the others; a general lesson the household's figures do not show is said as general, never as theirs.

## 2026-11-26  uf-f3 item 3: Longevity (p7-longevity-contradict)
Finding: "about 100 (Ruth's age)" beside Ruth's own 1 in 10 age of 96, and cards saying "the plan runs to 100" and "90".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Plan for the money to last until Ruth would be about 100, in 2054: by then the chance that either of you is still alive is 1 in 10 or less." and the plan's end once, with how far off it is ("Your plan runs to 2062 now, 2 years short of that."), the filled "Plan to 2064 instead of 2062" right under it; the cards' "1 in 10 reach" tile has no caption.
Changed: modules/retirement/longevity/view.js, README.
Rule: a fact about the whole plan (where it ends) is said once, at the top, never per person; the tap that follows the advice stands beside the advice.

## 2026-11-26  uf-f3 item 4: Financial independence (p7-fire-patlee-headline)
Finding: "Pat could stop work now" beside "with Lee stopping at 65", a blank band of about 100 px, an 80-word paragraph.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the title carries the condition ("Pat could stop work now if Lee works until 65"); two short lines ("You have about $556,100 today, savings and investments together." / a later stop "Robin would have about $384,800 by 2036, in today's dollars."; what Social Security pays); How this is worked out as a quiet row (with what is not counted and the spending-rule note). While the careful answer is worked out only the title and the sentence are drawn; the lines under them, the two buttons and the quiet rows come with the answer (critic fix P6: letting a held height go moved the filled button 44 to 76 px).
Changed: modules/retirement/fire/view.js, README.
Rule: a title says "now" for a household only when it is true for everyone in it, and names who must keep working as a condition ("if"); while a figure is worked out after the first paint, nothing a thumb aims at is drawn under it, so nothing moves when it lands and no blank band stays.

## 2026-11-26  uf-f3 item 5: Performance (p6-perf-headline)
Finding: "+15.0% a year" is about one account holding 16% of the money, but reads as all of it.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: when only some accounts are measured, the title names them ("Brokerage: +15.0% a year") and the first line says how much of the whole they hold and what the others need, with the button that fixes it, in one block ("Only Brokerage is measured: it holds 16% of your investments; your other 3 accounts need one more saved balance." [Save today's totals on Net worth]); the notice that said the same under it is not drawn; the tile reads "Brokerage earned"; "You earned" shows only when it differs by a point or more.
Changed: modules/investments/performance/words.js, view.js, README.
Rule: a headline figure about part of the money names that part and says its share of the whole; a fact is said once.

## 2026-11-26  uf-f3 item 6: Rebalance (p6-rebalance-first-view)
Finding: the one filled button belonged to the optional new-money box, the trades sat two screens down, and each trade repeated its verb in an amber or green pill.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the answer first ("4 kinds of investment are off target. Moving $179,850 fixes it, all in accounts where a sale costs no tax."), what is left out said just above the trades in plain words ("kind of investment", not "asset class"), the trades right under it as stacked records without pills ("Keep as cash" for a cash row); with enough new money the trades are what it buys and the full rebalance is one quiet row, "Without the new money"; "New money to invest" a quiet row (saved at once, green line naming the new answer, Undo); where sells come from under "How this is worked out"; no filled button on the answer.
Changed: modules/investments/rebalance/view.js, README, module.test.mjs.
Rule: an optional box never holds the page's filled button; a page whose answer needs no tap in the app has none (the trades are made at the bank) [judgement for the lead: the batch spec says "one filled button"; critic G2 asks to log it or make Next filled; Next is the shell's]. A pill never repeats the word beside it, and green/amber are not used to tell buy from sell. A list never contradicts the sentence over it ("nothing has to be sold" over sales).

## 2026-11-26  uf-f3 item 7: Goal prioritizer (p5-prioritizer-on-time)
Finding: every goal said "on time" in green while the same row said it gets far less than it needs; "Left over $1,548, every dated goal on time" read as already true; the page had no answer.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the title says today ("All 4 goals are behind today"), the sentence the move ("These amounts get every one there on time." (what is left, $1,548 a month, is the tile beside it)), and "Use these amounts" (filled) right under it; when the money is short each outcome that is not zero is named ("With the amounts below, 1 arrives on time, 1 arrives late and 2 get nothing."; one goal: "There is nothing left for it."); a goal whose date has passed is said first; each row says "behind today" in amber before "on time with this amount" in green; "Set my own numbers" (outlined Save) and "How this is worked out" (how the amounts are chosen) as two quiet rows.
Changed: modules/goals/prioritizer/view.js, README, module.test.mjs; tests/first-view.known.json (figures 15 -> 14).
Rule: a headline states what is true today; a suggestion is never coloured as if it were already true; a sentence that counts outcomes names each one that is not zero; one is spoken of as one.
