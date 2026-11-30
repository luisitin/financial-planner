# e2: Your month's other pages lead with one sentence (claude-b) -- design

Worktree: e2/wt, detached at 521adb8. Base (read-only) served on 9789; mine on 9780.
Households looked at: blank (nearly empty), family (full), family + bank lines (tools/lib.mjs familyBank, the reviewer's
recipe), renterDebt, ruth, sam. Proof that no figure moved: no compute() changes; any new pure helper is a new export
beside compute(), and tests/ue-e2-invariance.test.mjs compares every touched compute() against 521adb8 over every
qa household plus familyBank (byte-identical JSON).

## 1. p2-bills-headline-shrinks (Bills, cashflow/recurring)
Now: family "$5,426 a month in regular bills and payments" (12 typed lines, Groceries and Eating out among them); the same
family with a bank file: "$117 a month in regular bills and payments" (the 3 found charges only), the mortgage gone.
After: one headline for both states, one meaning (item 9): regular bills = Expenses' must-pay bills (the lines marked
"I must pay this" plus the required payments counted from Debts: compute's essentialMonthly, $4,768 for the family) plus
the charges the bank files show coming back that are not on Expenses or Debts yet. Family: "$4,768 a month in regular
bills." / lede "The bills you must pay on Expenses." With the bank file: "$4,885 a month in regular bills." / "The bills
you must pay on Expenses, and 3 more your bank shows coming back ($117 a month) that are not on Expenses yet."
List "Biggest first": every one of them (typed must-pay lines, the debt payments, the found ones marked "from your bank").
Files: recurring/view.js (+ new pure billsOf() in recurring/compute.js, compute() untouched). Tests pinning now:
recurring/module.test.mjs lines 224-231 (sentenceOf), 257, 358 (hero words). Changed on purpose, listed in decisions.

## 2. p2-budget-suggestions-taps-lost (Budget)
Now: 17 "Use it" rows; each tap removes its row; a second quick tap is swallowed by the tap guard (core/taps.js).
After: a filled "Use all 17 as my budget" at the top of "Suggested from your last months" (one store.update adding every
suggestion not yet an envelope) with a green line "17 envelopes added, $2,139 a month. Change any of them below." and an
Undo (ui.undoable). Each single "Use it" carries data-taps="repeat" and its green line an Undo too.
Files: budget/view.js. Tests: budget/module.test.mjs (none pin "Use it" words; checked by grep).

## 3. p2-paycheck-redesign (Paycheck)
Now: a 52-word W-4 notice first, then per earner a stub with cents; a hand-written <details> fold of 16 boxes.
After: hero "About $10,799 lands in your bank each month." (one earner: "About $2,888 lands in your account each payday.")
with one line per earner "Ana takes home $2,888 every two weeks (pay $3,900)." Per earner a card: Pay, Taken out, Take-home
in whole dollars and "Of every $100 ..."; parts: "The whole pay stub" (the table with cents), "Make it match my pay stub"
(the form, kind own), "How this is worked out" (the method notes and the W-4 warning). The W-4 warning becomes one amber
line under the answer only when two earners make it matter: "Two jobs: your employers may take too little tax. Check it ›".
Files: paycheck/view.js. Tests: paycheck/module.test.mjs, first-view known (paycheck 360 words, 30 figs: must go down).

## 4. p2-spending-redesign (Where the money goes)
After: H1 "You spent $2,577 in October, $449 more than September." lede "The most went to Car, gas, transit ($1,312)."
Month select moves under the hero in the same card; categories cut at six with "N more kinds"; "Uncategorized" says
"Not sorted yet" with "Sort it ›"; percent changes outside -90%..+300% said in dollars; "More on this" at the end.

## 5. p2-budget-percent-redesign + p2-count-as-want-silent
After: H1 the verdict sentence (one per case); the tax card becomes a part "Your month after tax"; "Count as a want" says
"Mortgage payment now counts as a want here and on Expenses (your must-pay bills and emergency fund use it)." with Undo.

## 6. Forecast: H1 is the verdict, lede the lowest day in words; selects under the chart; footnote into "How this is worked
out"; pay found in the bank and typed pay on the same day said once ("may be listed twice" line) -- view only;
chart labels: no overlap, clamp. alarm-on-nothing: prove with the uc-c3 tests (run).

## 7. Income statement: H1 "In a typical month you keep $2,125."; plan versus real in words without signs; bars accent/grey.
## 8. Budget first view and "$55 over".
## 9. Bills one meaning (with 1); what Expenses would say: for the lead.
## 10. Small ones. ## 11. Removals with Undo on recurring ("Not a bill") and shared-costs.

Order of work: 1, 2, 3, 4, then as far as room allows; the rest listed under not done in build.md.

## Second run (2026-11-30): items 6, 7, 8 as built
6. Forecast: H1 "No shortfall in the next 90 days." / "Your lowest day is Saturday, December 12, with $11,242." (short: "You
   run short on Friday, January 15, 2027."); chips "30 days · 60 days · 90 days" and "All · <accounts>" (only >1) under the
   chart; footnote + Expenses/Income buttons in "How this is worked out"; amber "One paycheck may be counted twice: ..." with
   "Check it on Bills" (view only: figures unchanged); month labels 30 units apart; "lowest $11,242, Dec 12" clamped, haloed.
   Pinned before: tests/uc-c3-empty-pages.test.mjs ("^Cash-flow forecast The lowest point ..."), first-view.known.json.
7. Income statement: hero statementWords; four tiles in "The figures"; gapWords sentences; bars accent/grey; "kept $X";
   "N not sorted". Pinned before: none of the words (grep); the first-view checker asked for an S11 test.
8. Budget: hero when no envelope, no bank file, Expenses to start from (EXP_HEAD, expLede, buttons, EXP_ENVELOPE), rows in
   "What becomes your budget"; "$X over"; "Not sorted yet · Sort it ›"; fast note only with a fast row. Pinned before:
   budget/module.test.mjs #16, #31, #33, #78.
Proof nothing moved: no compute.js in the diff (git diff 6a1ff21 --stat -- '*compute.js'); tests/ue-e2-invariance.test.mjs.

## Third run (2026-11-30): items 9 (beyond Bills), 10, 11, then the Largest-text and Hide-amounts passes
Vocabulary (one meaning, item 9): "regular bills" = Bills' figure (must-pay bills + charges the bank shows coming back);
"must-pay bills" = the lines marked "I must pay this" on Expenses; "spending" = everything that goes out; "costs" = the
lines on Irregular expenses (a gift or a trip is not a bill); "the bill due March" stays for one payment that falls due.
9. Irregular expenses: "Tap a bill that comes yearly ..." -> "Tap a cost that comes yearly ..."; "Change the bill on
   Expenses" -> "Change it on Expenses"; How: "Each cost that comes every three months ...". Budget: "Bills on your Expenses
   page with no envelope" -> "On your Expenses page, with no envelope"; "Add your bills" -> "Add what you spend"; "In your
   envelopes that are not bills" -> "In your envelopes, not counting must-pay bills"; link "What do my yearly bills need
   each month?" -> "What do my once-a-year costs need each month?". Subscriptions: nothing calls a subscription a bill.
   Pinned: budget/module.test.mjs 547, 975, 1172; sinking-funds/module.test.mjs 259, 371.
10a recurring-fold-length: "See or change each bill" holds only the bills found in the bank files (what needs a decision);
   the typed lists become one line "Your N must-pay bills are in the list above; change them on Expenses ›" -- no: the typed
   ones are already rows of "Biggest first" since item 1, so the fold drops them and keeps one outlined "Change what comes in"
   only when income is typed. Title "Found in your bank files", status "N not on Expenses". How (bank): meaning + 3 short
   sentences; matching rules into a part of their own inside? (no nesting: kept as the last paragraph, cut to one sentence).
   One button word for bills and pay: "Not regular".
10b typing first: Subscriptions blank: filled "Type a subscription" (Expenses), outlined "Import a bank file"; "the same shop,
   the same amount, every month" instead of "transactions ... payee". Irregular expenses blank: "found in your bank files".
   Budget ENVELOPE_INTRO "(from your bank files)". Forecast/Spending/Income statement blank: looked at (run 2 states).
10c subscriptions-polish: H1 "Your subscriptions cost $1,236 a year."; no "typed" pill, "from your bank" on found rows;
   amounts in whole dollars when whole ("$48 every month"), short date "next Dec 12"; "Not a subscription" a quiet link-styled
   button in the row's foot; "Change Streaming on Expenses" when one typed.
10d sinking-add-handoff: blank page: the add form in place (What is it; How much; How often chips Once a year / Every three
   months / One time; When is it due), saved to plan.expenses (module writes expenses already), green line with Undo.
10e shared-costs-title: title "Sharing costs" (module.js, catalog row, registry); "4 more numbers" says "what each keeps";
   "Bills split with others" says "none yet" when empty.
10f fold-labels: Budget "Set my own numbers" -> "How I budget"; statuses "set by you" (Paycheck "yours" -> "set by you",
   "from the plan" -> nothing); Irregular expenses "Right column: ..." -> a small "to set aside" label over the column.
11 removals: hideRow (Not regular / Not a subscription) at once, green line naming it with Undo (ui.undoable); Sharing costs
   remove and settle without the pop-up (their Undo exists).
Proof nothing moved: no compute.js changed; tests/ue-e2-invariance.test.mjs after each item.
