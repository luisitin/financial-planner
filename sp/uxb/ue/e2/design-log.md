## 2026-11-26  Bills: one headline with or without a bank file, one meaning of "bills" (p2-bills-headline-shrinks, p2-three-meanings-of-bills)
Finding: Bills said "$5,426 a month in regular bills and payments" for the invented family (its typed lines, eating out included) and "$117" the moment a bank file was in (only the three charges found there): the mortgage left the headline. "Bills" meant three totals on sibling pages ($5,826, $5,426, $4,768).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: regular bills = Expenses' must-pay bills (the lines marked "I must pay this" and the payments you must make on debts: Expenses' own $4,768) plus the charges the bank shows coming back that are not on Expenses or Debts yet, each once. "$4,768 a month in regular bills." / "The bills you must pay, from your Expenses page. Eating out and 3 more are spending you can change, so they are not counted."; with the bank file "$4,885 ..." / "... and 3 more your bank shows coming back ($117 a month), not on Expenses yet." The list holds every amount in the headline, the found ones marked "from your bank", and ends "12 bills come to $4,885 a month." The empty page: filled "Type your bills", outlined "Import a bank file".
Changed: modules/cashflow/recurring/view.js, compute.js (billsOf, new; compute() unchanged), README; tests/ue-e2-month.test.mjs, recurring/module.test.mjs.
Rule: "Bills" on Your month's pages means must-pay bills, counted once whatever the source; a bank file adds to the figure, never replaces it.

## 2026-11-26  Budget: the bank's suggestions in one tap (p2-budget-suggestions-taps-lost)
Finding: building a budget from the bank's suggestions took 17 "Use it" taps; each tap redrew the page (a green line and an Envelopes card appeared above), so a quick second tap was refused by the shell's tap guard: 1 of 5 at 300 ms.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: with no envelope yet, the headline is the start ("Start your budget from what you really spend" / "17 kinds of spending, $2,253 a month on average over your last 3 whole months. Use them all, then change any.") with the one filled button "Use all 17 as my budget"; one change adds them all; "17 envelopes added, $2,253 a month in all. Tap one to change it." with Undo. Each "Use it" also has Undo and data-taps="repeat". The typed form folds while suggestions offer the start; spending with no envelope comes after the suggestions.
Changed: modules/cashflow/budget/view.js (suggestWords, useWords), README; tests/ue-e2-month.test.mjs.
Rule: a list of suggestions has one button that takes them all, said back with its total and an Undo.

## 2026-11-26  Paycheck: what lands in the bank first (p2-paycheck-redesign)
Finding: Paycheck opened with a 52-word W-4 warning, then a pay stub to the cent for each earner, a 41-word method note and a hand-drawn fold of 16 boxes; 2,341 px with no sentence that answered.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: headline "About $10,798 lands in your bank each month." (one earner: "About $1,567 lands in your account each payday."), one line per earner ("Ana takes home $2,888 every two weeks (pay $3,900), about $6,257 a month."); the W-4 warning as one amber line under it, only for two earners on joint W-4s with Step 2 empty; each card Pay / Taken out / Take-home in whole dollars and "Of every $100"; "The whole pay stub" and "Set my own numbers" as parts of the card; the notes in "How this is worked out"; "More on this" as questions. The Withholding check button stays (inside the stub part): another page reads what it writes.
Changed: modules/cashflow/paycheck/view.js, README, module.test.mjs (S11); tests/ue-e2-month.test.mjs; tests/first-view.known.json (paycheck 360 words, 30 figures -> within the word budget, 21 figures).
Rule: a page about a paycheck says what reaches the bank before how it is worked out; cents live on the stub, one tap away.

## 2026-11-26  Where the money goes: one sentence first (p2-spending-redesign)
Finding: no answer sentence: a Month select alone in a card, three tiles, then 15 category rows, 10 shops and 5 lines (3,223 px); captions such as "4% · 1 transaction · up 2676% from Sep 2026"; "Uncategorized" with a pill and no action.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: H1 "You spent $2,577 in October, $449 more than September." (one sentence per case), lede "The most went to Car, gas, transit ($1,312). 21 purchases, about $83 a day."; the month select under it (chips were not used: up to 13 months); "Where it went" five rows then "N more kinds of spending"; a row's line is its share and change, in dollars outside -90%..+300%; "Not sorted yet · Sort it ›"; shops and biggest purchases as parts; "More on this". The tiles go.
Changed: modules/cashflow/spending/view.js (spendHead, spendLede, rowChange), README, module.test.mjs; modules/transactions/categories/module.test.mjs (one row's words); tests/ue-e2-month.test.mjs.
Rule: a percent change is said only between -90% and +300%; beyond that, in dollars.

## 2026-11-26  Budget (50/30/20): the verdict first; moving a bill says what it changes (p2-budget-percent-redesign, p2-count-as-want-silent)
Finding: no headline; the first card was taxes; the verdict sat under three bars; "Count as a want" changed a bill's must-pay mark for the whole plan with one tap, the words "now counts as a want." and no Undo.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: H1 one sentence per case ("Your must-pay bills take 40% of your take-home pay. The usual limit is 50%, so you have room."); unplaced money named under it ("has no job yet: it counts as saved here"); the tax card a part after the groups; the buttons "Not a must-pay bill" / "A must-pay bill" with the green line "... no longer counts as a must-pay bill, here and on Expenses (your emergency fund target leaves it out)." and Undo. The split chips and keeping unplaced money out of "saved" (a compute change) are left for later.
Changed: modules/cashflow/budget-percent/view.js (verdictWords, moveWords), README, module.test.mjs; tests/ue-e2-month.test.mjs; tests/first-view.known.json (260 words, 35 figures -> 250, 30).
Rule: a button that changes a mark other pages use names those pages in its green line and has an Undo.
