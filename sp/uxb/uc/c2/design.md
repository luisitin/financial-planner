# c2 "Your month" (Income and Expenses) -- design

Worktree: uxb/uc/c2/wt (detached from 0ab3d75). Base for before pictures: uxb/uc/base on port 9719; mine on 9710.
Files: modules/cashflow/expenses/** and modules/cashflow/income/** only (+ CHANGELOG line, tests pinning words I change,
a new tests/uc-c2-your-month.test.mjs). No compute.js changes at all: every figure is read from compute() as it is now
(proof: `git diff 0ab3d75 -- '*compute.js'` empty, plus an invariance test of both computes across qa/households).

Order of building (one commit each): 9, 1, 7, 10, 5, 3, 8, 2, 4, 6 (9 first because 1 and 7 live inside the new list part).

## 9 p2-expenses-folds-look
Now: two hand-written <details class="fold ex-fold"> with blue titles and a border, contents on the bare page
("Set your month in one number / leftover or spending", "See or change each bill / 13 bills").
After: one card of parts (parts() from core/ui/more.js) under the answer: part `month` kind "own" title "Just one number",
status "instead of each bill" (20 chars; "left over or spending" is 21, over R25); part `bills` kind "item" title
"See or change each bill" (title kept: overview/guide's step hint and "Show me where" name it, and the guide is batch ub's;
qa/first-view-lib PINNED_TITLES has it). Body inside the card; tiles and lists drawn without nested cards
(sections with a small h3). The ex-fold CSS goes. Tests pinning: expenses module.test "verify: adding a bill with the
list folded" (looks for a <details> child of the page), F-024 tests (card("Expenses") / card("Where it goes") by h2),
"part 3: plain words" ('ex-link' string). Updated on purpose.

## 1 j2-F18, p2-expenses-total-not-list
Now: renterDebt "$2,710 Per month" over seven rows adding to $2,040; family $5,826 over rows adding to $5,426.
After: each payment compute's `fromDebts` counts is a read-only row at the top of the list, drawn like the others:
title "Visa card", line "from your Debts page", right "$400 / a month / Change on Debts ›" (a link to #/balance/liabilities,
no Edit form). When compute counts a Debts amount but not by name (`debtFromDebts` > 0 with `fromDebts` empty: a filed
loan line covers part), one row "Other loan payments / from your Debts page". The list ends with a total line
"13 lines, $5,826 a month" (+ " · 1 not counted now" for ended, not-yet and one-time rows). The part's status counts the
lines: "13 lines". The "Counted from the Debts page" sentence under Where it goes goes (the rows say it).
No total changes (view only).

## 7 j1-expenses-step
Now: "Groceries / Our guess for now: tap to type yours · $400 every month · Groceries · a bill you have to pay / $400 a month Edit ›".
After: name; one line with only what is new: "our guess: tap to type yours" | "from your bank files: tap to type yours" |
"$1,200 every three months" (only when not monthly) | "ended 8/31/2026" | "starts ..." | "until ..." | otherwise nothing
for a typed monthly bill... the item asks "you typed this": a typed row says "you typed this" only beside a guess-holding
list (when any row is our guess), else nothing (less is more). Amount on the right ("$400 a month"), no "Edit ›".
The must-pay mark moves to the form (the tiles still split must-pay / could be cut).
"Next year about $70,992 once prices rise." moves into a "How this is worked out" part (kind how) of the same card,
with the one-time costs sentence. Pinned: 'once prices rise' (kept, inside the part), "a bill you have to pay" (part 3
test: kept in Close the gap).

## 10 p2-three-meanings-of-bills, j2-F02 (Expenses and Income only)
Tile "Per month" -> "Going out each month" (sub: "$69,916 a year" kept); must-pay tile "Must-pay bills" sub "a month,
the ones that cannot wait"; "Could be cut" sub "a month, nice to have"; always "a month". Row "Give one total instead of
bill by bill" is the first line inside "Just one number". Income tile already "a month". Pinned: '"Bills you have to pay"'
(part 3 test) -> updated; qa/households/run.mjs reads "Per month" (a qa script, not a test; noted).

## 5 p2-edit-form-far-and-long, j2-F15
Now: tapping a row scrolls 1,145 px to a nine-box form under the list.
After: ui.openUnder(rowEl) opens the form under the tapped row. First view: What is it, Amount, How often (chips:
Every month, Every week, Once a year, Other... which shows the select), Category (R21: a hidden default would mislead;
on Add it is guessed from the name while untouched), "I must pay this". Behind the kit's "More details (optional)"
(more: true): "Goes up with prices", Starts, Ends; its line gets a status when it holds a change ("ends 8/31/2027",
"starts ...", "stays the same each year"). Income: What is it, Kind of income, Amount, How often (chips); in the fold:
Whose, Yearly raise, Starts, Ends, Income tax applies; status "Bo's · raise 3% a year". Add form: same short form.
Starts help: "Leave empty if it has already started."

## 3 p2-remove-browser-dialog-no-undo, j2-F14
Remove removes at once (no window.confirm), confirms with ui.notice("ok", "Eating out removed.", { undo }) drawn where
the row was, staying until the next draw; Undo puts the row back with the same id at the same place (ui.undoable /
core/ui/undo.js takeBack). One helper, modules/cashflow/expenses/remove-undo.js `removeWithUndo(ui, store, {list, id,
name, say})`, used by both pages: the shape a later batch can lift into core/ui/dom.js as ui.removeWithUndo.

## 8 j2-F44
"Eating out added: $150 a month." / "Eating out saved: $150 a month." (period words for a non-monthly: "$1,200 once a
year"). Income: "Weekend tutoring added: $350 every month." -> same helper `savedWords(name, verb, amount, period)`.

## 2 p2-expenses-one-number-trap
With bills on file, Save in "Just one number" works the answer out on a copy first and asks in place, one sentence:
"Your bills add up to $5,826 a month. To leave $1,000, we add one line, Everything else, of $3,834 a month." (or
"we change 3 lines: A, B and C", or for spending "To make your month $9,660 in all, ..."), with goals: " Your goals take
$950 of it, so the top of the page will say $50 left over." Outlined "Add that line" / "Change them" and outlined
"Keep my bills". After: green line with an outlined Undo (ui.undoable). The part's status no longer carries a second
left-over figure ("worked out from it" style status: "set from left over"); the inside paragraph says the before-goals
figure and the after-goals one together (already leftGoalsWords).

## 4 p2-expenses-empty-four-starts
Empty page: h1 "What goes out each month?", one sentence "People like you (<who>) spend about $2,910 a month." from
fillOffers (the existing estimator), filled "Start with $2,910" (useFillGuesses, same as "Use these guesses", with Undo),
outlined "I'll type my own bills" (opens the short add form), one quiet part "I only know what is left over"
(the one-number part, only with income). Without the estimator (guesses page off): the hero says what to do and the form
opens as before. The health-insurance chips and "How it adds up" are one quiet tap away in "How this is worked out".

## 6 p2-income-first-view
Hero h1: "$14,250 a month comes in before tax." lede "About $11,398 reaches your bank." (when take-home is known).
One quiet line, only when a raise exists: "Next year: $175,914 after the raises you typed." The business-tax clause moves
into "How this is worked out" part (with the yearly figure). Not-taxed and one-time tiles stay as short lines.

Proof nothing else moved: invariance test tests/uc-c2-your-month.test.mjs runs both computes over qa/households/* and
the fixtures and compares with 0ab3d75's computes (imported from uxb/uc/base would be outside the repo; instead the test
compares against the stored JSON written from base before any change). First-view counts before: expenses plan
291 words / 31 figs, empty 99 words / 6 boxes; income plan 163 / 23, empty 128 / 8.
