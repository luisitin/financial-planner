## 2026-11-26  Bills: one headline with or without a bank file, one meaning of "bills" (p2-bills-headline-shrinks, p2-three-meanings-of-bills)
Finding: Bills said "$5,426 a month in regular bills and payments" for the invented family (its typed lines, eating out included) and "$117" the moment a bank file was in (only the three charges found there): the mortgage left the headline. "Bills" meant three totals on sibling pages ($5,826, $5,426, $4,768).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: regular bills = Expenses' must-pay bills (the lines marked "I must pay this" and the payments you must make on debts: Expenses' own $4,768) plus the charges the bank shows coming back that are not on Expenses or Debts yet, each once. "$4,768 a month in regular bills." / "The bills you must pay, from your Expenses page. Eating out and 3 more are spending you can change, so they are not counted."; with the bank file "$4,885 ..." / "... and 3 more your bank shows coming back ($117 a month), not on Expenses yet." The list holds every amount in the headline, the found ones marked "from your bank", and ends "12 bills come to $4,885 a month." The empty page: filled "Type your bills", outlined "Import a bank file".
Changed: modules/cashflow/recurring/view.js, compute.js (billsOf, new; compute() unchanged), README; tests/ue-e2-month.test.mjs, recurring/module.test.mjs.
Rule: "Bills" on Your month's pages means must-pay bills, counted once whatever the source; a bank file adds to the figure, never replaces it.
Update 2026-11-30 (e2-P5, e2-P10): a found charge that may be inside a typed line is not added ("$4,768" with or without the family's bank file); the left-out lines are said under the list, not in the sentence.

## 2026-11-26  Budget: the bank's suggestions in one tap (p2-budget-suggestions-taps-lost)
Finding: building a budget from the bank's suggestions took 17 "Use it" taps; each tap redrew the page (a green line and an Envelopes card appeared above), so a quick second tap was refused by the shell's tap guard: 1 of 5 at 300 ms.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: with no envelope yet, the headline is the start ("Start your budget from what you really spend" / "17 kinds of spending, $2,253 a month on average over your last 3 whole months. Use them all, then change any.") with the one filled button "Use all 17 as my budget"; one change adds them all; "17 envelopes added, $2,253 a month in all. Tap one to change it." with Undo. Each "Use it" also has Undo and data-taps="repeat". The typed form folds while suggestions offer the start; spending with no envelope comes after the suggestions.
Changed: modules/cashflow/budget/view.js (suggestWords, useWords), README; tests/ue-e2-month.test.mjs.
Rule: a list of suggestions has one button that takes them all, said back with its total and an Undo.
Update 2026-11-30 (e2-P1): a single "Use it" says its line at the foot of the list; "Use all" sits under the list once an envelope exists.

## 2026-11-26  Paycheck: what lands in the bank first (p2-paycheck-redesign)
Finding: Paycheck opened with a 52-word W-4 warning, then a pay stub to the cent for each earner, a 41-word method note and a hand-drawn fold of 16 boxes; 2,341 px with no sentence that answered.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: headline "About $10,798 lands in your bank each month." (one earner: "About $1,567 lands in your account each payday."), one line per earner ("Ana takes home $2,888 every two weeks (pay $3,900), about $6,257 a month."); the W-4 warning as one amber line under it, only for two earners on joint W-4s with Step 2 empty; each card Pay / Taken out / Take-home in whole dollars and "Of every $100"; "The whole pay stub" and "Set my own numbers" as parts of the card; the notes in "How this is worked out"; "More on this" as questions. The Withholding check button stays (inside the stub part): another page reads what it writes.
Changed: modules/cashflow/paycheck/view.js, README, module.test.mjs (S11); tests/ue-e2-month.test.mjs; tests/first-view.known.json (paycheck 360 words, 30 figures -> within the word budget, 21 figures).
Rule: a page about a paycheck says what reaches the bank before how it is worked out; cents live on the stub, one tap away.
Update 2026-11-30 (e2-P6, e2-P14, e2-G4): "lands in your account" for both; "Set my own numbers" opens with three boxes, the rest under "More options".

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
Update 2026-11-30 (e2-P7, e2-P11, e2-P13): the buttons are verbs again ("Count as a want" / "Count as a need"); "of what comes in after tax"; "is not spent or saved anywhere in your plan".

## 2026-11-26  Forecast: the verdict is the headline; one payday said once; chart labels (p2-forecast-first-view, p2-forecast-pay-twice, p2-forecast-chart-labels)
Finding: the title was the headline and the answer a grey line with dates as 12/6/2026; two select boxes (about 180 px) sat between the answer and its figures; a 38-word footnote ("Right column: ..."); with a bank file and typed pay the same payday was listed twice with no word; month labels drew as "NoDec" and the lowest label crossed the line or ran past the edge.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: H1 "No shortfall in the next 90 days." / lede "Your lowest day is Saturday, December 12, with $11,242." (shortfall: "You run short on Friday, January 15, 2027."); the choices as chips under the chart (accounts only when more than one); the footnote and the two page buttons in "How this is worked out"; one amber line "One paycheck may be counted twice: your bank shows "Payroll Deposit" and Income has Ana's salary. If they are the same pay, mark the bank one "Not regular" on Bills." with "Check it on Bills" (the figures stay as worked out until the person answers); month labels 30 units apart; "lowest $11,242, Dec 12" kept inside the chart with a halo.
Changed: modules/cashflow/forecast/view.js, README; tests/ue-e2-month-b.test.mjs; tests/uc-c3-empty-pages.test.mjs (two headline patterns); tests/first-view.known.json (forecast 220/26/2 -> 140/26/0).
Rule: a day the person must act on or look for is written out ("Saturday, December 12"); a doubt about a figure is one amber line that says how to settle it, and the figure is not changed behind the person's back.
Update 2026-11-30 (e2-P3): the amber line now says the figures below count both until the person says, and is settled on Forecast with "They are the same pay" (Undo), no longer "Check it on Bills".

## 2026-11-26  Income statement: one sentence, signs that mean one thing (p2-income-statement-first-view)
Finding: four tiles and no sentence, the usable figure ("A typical month: $2,125 kept") fourth; "Money in -$6,827" in red and "Money out -$3,381" in black (a minus bad in one row, good in the next); money out drawn as red bars though red means bad; "2 unfiled".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: H1 "In a typical month you keep $2,125." / lede "$4,571 comes in and $2,446 goes out, from your last 6 full months of bank files."; the four totals in "The figures"; plan versus real as sentences ("Your bank shows $6,827 a month less coming in than your plan says.", "You spend $3,381 a month less than your plan says."); bars accent for in, grey for out, red only for a month that ends short; "kept $2,454" / "short $120"; "2 not sorted".
Changed: modules/cashflow/income-statement/view.js (statementWords, gapWords), README, module.test.mjs (S11); tests/ue-e2-month-b.test.mjs.
Rule: a difference between the plan and the bank is said with "more" or "less" in words, never with a sign; red marks only a month or figure that is short.

## 2026-11-26  Budget: the start from Expenses leads; an envelope over says "$55 over" (p2-budget-first-view, p2-budget-over-wording)
Finding: with no bank file the page was the title "Budget", 33 + 20 words of explanation, then a second card "Start from your expenses" saying it again, the button at y=521; an envelope over read "-$55 left" in red beside an amber "over" pill and a red bar; "Uncategorized $129 so far" had no action; the "Spending fast" note showed with no fast row.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: H1 "Give each kind of spending a limit." / "Your Expenses page has 12 kinds of spending, $5,826 a month. Start from those and change any.", the filled "Use these as my budget" and the outlined "Import a bank file instead" in the hero, one line on what an envelope is, the kinds in "What becomes your budget"; "$55 over" in red with the red bar and no pill; "Not sorted yet" with "Sort it ›"; the fast note only beside a fast row. The month as chips (with a bank file) is left for later.
Changed: modules/cashflow/budget/view.js (EXP_HEAD, expLede, EXP_ENVELOPE, leftWords), README, module.test.mjs (four pinned rows); tests/ue-e2-month-b.test.mjs.
Rule: an amount past its limit is said as "$X over", never as a negative "left"; one signal for one state.

## 2026-11-26  p2-three-meanings-of-bills (Irregular expenses, Budget)
Finding: "Bills" meant three totals on sibling pages; Irregular expenses called a gift or a trip a bill, Budget called every line on Expenses a bill.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one vocabulary on the Cash flow pages: "regular bills" (Bills' figure), "must-pay bills" (marked "I must pay this" on Expenses), "spending" (everything that goes out), "costs" (the lines on Irregular expenses).
Changed: Irregular expenses "Tap a cost that comes yearly ...", "Change it on Expenses", "Each cost that comes ..."; Budget "On your Expenses page, with no envelope", "Add what you spend", "In your envelopes, not counting must-pay bills", "What do my once-a-year costs need each month?".
Rule: "bills" in a total means regular or must-pay bills only; a line of spending is a cost or spending, never a bill; "the bill due March" may still name one payment that falls due.

## 2026-11-26  p2-recurring-fold-length (Bills and regular payments)
Finding: "See or change each bill" opened to 2,215 px (found bills, then every typed expense again, then every income); "How this is worked out" was 1,030 px of matching rules; "Not a bill" and "Not regular" named one idea.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the fold holds only what needs a decision; the method in three sentences with the methods page one tap away; one button word.
Changed: the fold "Found in your bank files" (status "N not on Expenses"), the typed lists gone from it (they are rows of Biggest first), "Not regular" on every found row and on the What changed lines.
Rule: a fold holds what a person decides there, never a second copy of a list already on the page.
Update 2026-11-30 (e2-P11): the button is "Not a regular bill" on a charge and "Not regular pay" on a deposit.

## 2026-11-26  p2-subscriptions-polish and p2-empty-states-bank-first (Subscriptions, Budget)
Finding: Subscriptions' headline was a bare "$1,236 a year"; a "typed" pill; an outlined "Not a subscription" heavier than the price; "$39.00 every month / · next 12/12/2026" broke with the dot leading; the empty page made "Import a bank file" the filled way and spoke of "transactions" and "payee".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: H1 "Your subscriptions cost $1,236 a year."; "from your bank" on found rows instead of a pill on typed ones; whole dollars when whole; "next Dec 12"; "Not a subscription" as a quiet text button; typing first when empty.
Changed: modules/cashflow/subscriptions/view.js (headWords, detailWords, shortDay), budget's envelope line "from your bank files".
Rule: where typing works, typing is the filled first way and a bank file the outlined second; a row's own "not this" action is a quiet text button, never heavier than the row's figure.

## 2026-11-26  p2-sinking-add-handoff (Irregular expenses)
Finding: the empty page's one filled button "Add an irregular expense" dropped the person on the generic Expenses form (set to "Every month") with no way back.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: add in place: four boxes (What is it; How much each time; How often as chips Once a year · Every three months · One time; When is it due next), saved to Expenses, a green line with Undo; with costs listed, the form folds behind "+ Add another irregular cost".
Changed: modules/cashflow/sinking-funds/view.js (addForm, costFrom, addedWords, ADD_PERIODS), README.
Rule: a page that lists a kind of thing adds it in place; it never hands the person to another page's general form to add one.

## 2026-11-26  p2-shared-costs-title (Sharing costs)
Finding: one adult and the empty plan saw the bar "Sharing costs as a couple" over "Split a bill with friends or roommates"; two quiet rows had no status while the others did.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the title "Sharing costs" (fits a couple and roommates alike); statuses "what each keeps" and "none yet".
Changed: modules/cashflow/shared-costs/module.js title, docs/MODULE_CATALOG.md row, view.js statuses, module.test.mjs (three pinned statuses).
Rule: a page title fits every household that can open the page; every quiet row of a parts card carries a status.

## 2026-11-26  p2-fold-labels-and-statuses (Budget, Irregular expenses)
Finding: a fold named "Set my own numbers" held a method choice; Irregular expenses and Forecast explained their own layout ("Right column: ...").
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Budget's row "How I budget" (status the way chosen); a small "to set aside" over the right-hand column of Irregular expenses; Paycheck's statuses already read "N set by you" (run 1); Forecast's line moved into How this is worked out (run 2).
Changed: budget/view.js (part title), sinking-funds/view.js (COLUMN label, ONCE_SPREAD only with a one-time cost).
Rule: a fold's title says what it holds; a column is named by a label over it, never by a sentence about the layout.

## 2026-11-26  Removals with Undo on your month's pages (Bills, Subscriptions, Sharing costs)
Finding: "Not a bill" / "Not a subscription" and Sharing costs' Remove and "Mark as settled" asked through the browser's pop-up first.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the change at once, a green line naming it, an outlined Undo (ui.undoable + ui.notice with undo), built as modules/cashflow/expenses/view.js does it.
Changed: recurring/view.js hideRow (and hiddenWords), subscriptions/view.js okLine, shared-costs/view.js remove and settle.
Rule: a removal on these pages never asks through a pop-up; it is done, named and undoable in one tap.

## 2026-11-26  Paycheck's shares with amounts hidden (look pass)
Finding: with "Hide amounts" on, "Of every $100 of pay: $18 goes in tax ..." read "Of every $••• of pay: $••• goes in tax", saying nothing.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the same shares as percents: "Of your pay, 18% goes in tax, 7% into savings, and 75% reaches your account."
Changed: modules/cashflow/paycheck/view.js (sharesWords).
Rule: a ratio is said as a percent, never as dollars "of every $100", so it survives Hide amounts.

## 2026-11-30  Critics' round on Your month's pages (e2-P1 to e2-P14, e2-G1 to e2-G5)
Finding: two critics (guard, person on a phone) found one flow worse than before (Budget, taking suggestions one at a time: the green line at the top pulled the page up and quick taps landed on an envelope), a silent wrong choice (Irregular expenses: a tap beside the "How often" chips chose "Once a year"), hand-offs that did not land (Forecast to Bills, Subscriptions to Expenses), a headline that could count a bill twice (Bills), empty pages with no answer (Where the money goes, Income statement), and words.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose (now built):
- Budget: one "Use it" says its green line (with Undo) at the foot of the suggestions, and "Use all N" sits under the list, so the next row slides under the thumb (five taps one second apart add five envelopes, as before this track). "Use these as my budget" has an Undo; its line says only what is new ("12 envelopes made from your Expenses page, $5,826 a month."). The "Not sorted yet" row is one tap target.
- Irregular expenses: the chips sit in a plain div.field (no label); the due date of a yearly or quarterly cost is its next due date (nextDue), so Expenses, Budget and Bills count it from today; card "Add an irregular cost"; the chosen chip in the light tint of Expenses' form.
- Forecast: the pay that may be counted twice is settled on the page ("They are the same pay", with Undo); until then the amber line says the figures below count both; a deposit already standing for a typed salary is no alarm and its rows say "counted as Bo's salary".
- Subscriptions: "Type a subscription" is a form on the page (Undo; "+ Add another subscription" once the list has one); "Change Streaming on Expenses" opens that line's own form with a way back.
- Bills: a found charge that may be inside a typed line is kept out of the headline ("3 more charges your bank shows ($117 a month) may already be in these, so they are not counted"); the sentence under the headline is short; what is not counted sits beside the list's total, quoted; with a bank file "Next due: Streamwell, $15.99, in 7 days." under the headline; "Not a regular bill" / "Not regular pay".
- Where the money goes / Income statement with no bank file: the plan answers ("Your plan says $5,826 a month goes out." / "Your plan keeps about $2,124 a month."), Expenses filled, the bank file outlined; "October 1 to 16"; "Not sorted yet", "payments".
- Paycheck: the words name "Set my own numbers"; it shows how often you are paid and the two taxes, the W-4 and deductions under "More options: the W-4 and deductions"; the two-jobs line has its own button "Check my tax"; "account" for one or two earners; the two-earner month adds the rounded lines.
- Budget (50/30/20): "Count as a want" / "Count as a need"; under the bars only what is new ("Your largest: Rent $950, Car loan $350. ..."); "of what comes in after tax", and the fold says why it is more than the Paycheck page's take-home; "$3,884 a month is not spent or saved anywhere in your plan: it counts as saved here."
Decided (e2-G2): Bills' "regular bills" stays must-pay bills on Expenses and Debts plus the charges the bank shows that are not in the plan yet; lines typed without "I must pay this" are spending the person called changeable and are named under the list as not counted.
Changed: modules/cashflow/{budget,budget-percent,forecast,income-statement,paycheck,recurring,sinking-funds,spending,subscriptions}/view.js, recurring/compute.js (billsOf's `maybe` option; compute() unchanged), READMEs; tests/ue-e2-fix-*.test.mjs and the pinned words in ue-e2-month*.test.mjs and the module tests.
Rule: a green line after a tap in a list is said where the list is, never at the top of the page; nothing new is drawn above the row the thumb is on.
Rule: a tap target never sits inside a <label> that holds other buttons.
Rule: a doubt the page names is settled on that page, with an Undo; a hand-off opens the very form or row it names, with a way back.
Rule: a found item that may already be inside a typed one is not added to a total until the person says.
