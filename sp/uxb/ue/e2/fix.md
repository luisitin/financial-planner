# e2 fix round (claude-b): the critics' findings on Your month's pages

Worktree e2/wt on 6a1ff21. Each fix folded into the commit it belongs to (git commit --fixup + rebase --autosquash);
messages, trailers and CHANGELOG lines unchanged. New tests: tests/ue-e2-fix-*.test.mjs (one file per commit that got one).
Reproduction and look scripts: e2/fx/ (quick-spot.mjs, sink-chip3.mjs copied from the critic's kit with my ports 9781/9783).

| id | sev | verdict | what was done | folded into |
|---|---|---|---|---|
| e2-P1 | 4 | fixed | Reproduced (quick-spot new 0 0: 1 of 5 taps added, 2nd tap on the Envelopes card). The green line of one "Use it" goes at the foot of the suggestions card (never at the top), "Use all N" moved under the list. After: 5 of 5 at 400 and 1,100 ms, with and without an envelope first (fx/shots/quick-spot-new-*.png). Test ue-e2-fix-budget-pick. | Budget: use all the bank's suggestions |
| e2-P2 | 4 | fixed | Reproduced in code (chips inside the field's label). Irregular expenses rebuilds the field as div.field; sink-chip3 after: gap tap and label-words tap leave "One time" chosen. selectChips (Expenses' short-form, batch uc) still wraps Income's "Whose" chips: for the lead. Test ue-e2-fix-sinking. | Irregular expenses: add a cost in place |
| e2-P3 | 3 | fixed | "They are the same pay" on Forecast (writes recurringIgnored, as Bills' "Not regular pay"; Undo); the amber line says the figures below count both until then; a deposit compute already pairs with a typed salary is no alarm and its rows say "counted as Bo's salary" (the family's false alarm). Renter after: $21,584 in -> $7,652 in over 90 days (fx-fc-renterbank-same.png). Test ue-e2-fix-forecast; month-b updated. | Forecast leads with the verdict |
| e2-P4 | 3 | fixed | "Type a subscription" is a form on Subscriptions (Every month / Once a year chips, no label; Undo; "+ Add another subscription"); "Change Streaming on Expenses" calls ctx.go with edit and back. Test ue-e2-fix-subscriptions. | Subscriptions answers in a sentence |
| e2-P5 | 3 | fixed | billsOf takes `maybe`: a found charge that may be inside a typed line ('Maybe part of ...') is out of the total, said under the list. Family: $4,768 with and without the bank file. Test ue-e2-fix-bills. | Bills says one figure |
| e2-P12 | 3 | fixed | No bank file: "Your plan says $5,826 a month goes out." + biggest line; Income statement "Your plan keeps about $X a month." + the adding-up sentence; Expenses filled, bank file outlined; blank plans type first. Test ue-e2-fix-empty. | Empty Forecast, Spending and Income statement |
| e2-G1 | 3 | fixed | The form writes nextDue (yearly, quarterly) or startDate (one time); Expenses counts a yearly cost from today ($100 a month for $1,200), next due stays the typed day. README states it. | Irregular expenses: add a cost in place |
| e2-P6 | 2 | fixed | ownFold(): 'under "Set my own numbers"' in the stub and method words; compute's note quoting w4Title is said with the page's title in the view (compute unchanged). | Paycheck opens with ... / Paycheck: say health insurance (the notes line) |
| e2-P7 | 2 | fixed | "Count as a want" / "Count as a need"; under the bars only what the headline does not say (verdictCase). Test ue-e2-fix-budget-percent. | Budget (50/30/20) leads with the verdict |
| e2-P8 | 2 | fixed | ui.undoable on "Use these as my budget"; line "12 envelopes made from your Expenses page, $5,826 a month. Tap one to change it." Test ue-e2-fix-budget-start. | Budget opens with the start from Expenses |
| e2-P9 | 2 | fixed | Budget's "Not sorted yet" row is the link (role link, whole row); Paycheck's two-jobs line has the notice's own outlined 44 px button "Check my tax". | Budget opens with ... / Paycheck opens with ... |
| e2-P10 | 2 | fixed | Sentence under the headline short (left-out lines moved beside "N bills come to"); "Next due: X, $Y, in N days." under the headline with a bank file. Test ue-e2-fix-bills (hero at most 30 words). | Bills says one figure |
| e2-P11 | 2 | fixed | All listed words: "is not spent or saved anywhere in your plan", "Not a regular bill"/"Not regular pay" and Bills' line no longer says "off Subscriptions", "October 1 to 16", "Add an irregular cost", "Or bring in a file from your bank ...", "Not sorted yet" and "payments" on Income statement, "account" on Paycheck, quoted names under Bills, the light chip tint on Irregular expenses. | the commit of each page |
| e2-P13 | 2 | fixed | 50/30/20 says "of what comes in after tax"; its fold says why it is more than Paycheck's take-home. | Budget (50/30/20) / Paycheck |
| e2-P14 | 2 | fixed | Paychecks a year, federal and state tax on the stub first; the W-4 steps and deductions under the form's own "More options: the W-4 and deductions" (opens by itself when one holds something). Test ue-e2-fix-paycheck. | Paycheck opens with ... |
| e2-G2 | 2 | fixed (decided) | Kept the meaning (must-pay + bank charges not in the plan); written in the recurring README and design-log; the changeable typed lines are named under the list. | Bills says one figure |
| e2-G3 | 2 | fixed | Same as P9 (Check my tax button). | Paycheck opens with ... |
| e2-G4 | 1 | fixed | Headline adds the rounded months ($6,257 + $4,541 = $10,798). | Paycheck opens with ... |
| e2-G5 | 1 | not real | Looked by eye: the census counts a chosen chip (.chip.on, solid accent in core/ui/base.css) as filled; Forecast and Sharing costs have no filled button. The chip look is core's: not changed. | - |

alarm-on-nothing (batch uc) still holds: tests/uc-c3-empty-pages.test.mjs passes.

## For the lead
- selectChips (modules/cashflow/expenses/short-form.js, batch uc) builds chips inside the field's <label>: Income's "Whose"
  chips have the same silent-tap problem as e2-P2. Irregular expenses and Subscriptions rebuild the field as a div here.
- DESIGN_LOG: the new entry and five "Update 2026-11-30" lines in e2/design-log.md.

## Checks (out in e2/fx/run-*.txt)
- Named list (ten module tests, ue-e2-*, uc-c3, ud-d1, left-out, first-view*, more, modules, wording*, static-host): 916 tests, 901 pass, 1 fail (wording-left: Income statement's month rounded to $10; fixed to the dollar), 14 todo (as before). After: final run 553 tests, 541 pass, 0 fail, 12 todo.
- Importers of changed files (categories, followups-leftover2, split-tags, uc-c2, explain, calendar, if-something-happens, monthly-review, next-best-action, one-figure/month-agree/one-answer invariance, left2-fix1, guide): 371 pass, 0 fail.
- npm run -s check: OK. leak-guard --worktree: OK. first-view.known.json not touched.
- Phone looks (390, one at 320 dark): fx-*.png in e2/shots: Bills family+bank, Forecast renter+bank before and after "They are the same pay", Subscriptions blank (320 dark), Where the money goes family, Budget, Paycheck, 50/30/20, Irregular expenses.

## Final commits (oldest first)
aacd986 764dfa8 1a84ed0 d7958cc d3674c2 60938b8 9b39e5a c0fa8d4 ddf5be7 af0114c 27e28ad ad623d4 2ac076b 7b8654d 3dee006 f9b06cf 2c67441 378bc12 92a2c26 2915a19 bfc123e
