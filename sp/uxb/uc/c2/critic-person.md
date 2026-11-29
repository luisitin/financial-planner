# c2 "Your month" (Expenses and Income): the person on a phone

Critic: independent, did not read build.md. Old app = `uxb/uc/base` (0ab3d75) on port 9710, new app = `uxb/uc/c2/wt`
(10 commits, 06d24f2..54c4c37) on port 9711, both in the sandbox with the shared browser kit. Both servers are stopped.
Scripts, logs and 379 screenshots: `$SP/uxb/uc/c2/crit-person/`
(`run*.mjs`, the `*.txt` logs named below, `shots/`). Nothing in the worktree was edited (`git status` is clean).

Walked as: a blank phone, Sam mid-setup (nearly empty), Sam, the family (Ana and Bo), Riley (renter with four debts),
Pat and Lee, plus Jordan, Ruth and the retired couple for the one-number shortcut. 390 and 320 px, light and dark,
Largest text, amounts hidden (family, Sam mid-setup, Riley for each).

## Verdict

Better on most screens, and not ready to land as it is. Seven of the ten items are plainly better for a layperson.
Three things are not: the one-number shortcut still rewrites typed bills with no Undo on one path and its Undo leaves
the retirement plan changed on another (c2-P1, c2-P2); the "short form" on Income is longer than the old form for
every household that has a person (c2-P3); and the green line that now sits under a saved row makes the list jump
under the thumb four seconds later (c2-P4).

## Item by item (before and after read side by side)

| # | Item | Verdict | Why, in a layperson's terms |
|---|------|---------|------------------------------|
| 1 | List adds up to the headline | **Plainly better** | Sam: 9 rows add to $2,650 (old: 7 rows added to $2,250 under a $2,650 headline). Riley 11 rows = $2,710, family 13 = $5,826, Pat and Lee 7 = $2,550. No headline changed. The debt rows squeeze badly at 320 px with Largest text (c2-P8) and fill the first screen for Riley (c2-P11). |
| 2 | One number cannot quietly rewrite | **Better on the usual path, promise not kept** | The sentence before saving is good ("Your bills add up to $5,826 a month. To leave $1,000 a month, we add one line, Shopping and everything else, of $3,834 a month..."), and Undo works for the family. But "What's left over is right" still rewrites all seven typed bills with no Undo (c2-P1), Undo leaves retirement spending changed for Sam and for Pat and Lee (c2-P2), and two left-over figures are still on screen after (c2-P6). |
| 3 | Remove with Undo | **Plainly better** | No browser pop-up; "Eating out removed." with an outlined Undo where the row stood; Undo puts back the same id at the same place; reload keeps it. Works when the only bill is removed too. |
| 4 | Empty page has one start | **Plainly better** | Old: a hero, a blue fold, a guesses card with a health question, and an add button. New: one question, one sentence, filled "Start with $2,910", outlined "I'll type my own bills", two quiet rows. Same seven guesses are written as before. |
| 5 | Form in place and short | **Expenses plainly better; Income worse** | Expenses: opens under the tapped row, 4 boxes and chips (old: 8 boxes a screen away). Income: opens in place, but "More details" opens by itself, 8 boxes, 984 px tall against 866 px before (c2-P3). Arriving from Bills or from "Close the gap" now lands with the form cut off (c2-P5). |
| 6 | Income first view | **Plainly better** | "$14,250 a month comes in before tax. About $11,398 reaches your bank." replaces two tiles with a nine-line caption. Holds at 320 px and Largest text. The quiet line mixes a year with a month (c2-P13). |
| 7 | A bill row says each thing once | **Better to read, two things lost** | Rows are name, amount, and one quiet line only when there is something new. But no row says "could be cut" any more, and the rows lost "Edit ›" (c2-P7). |
| 8 | Notes repeat the figure | **Plainly better** | "Eating out saved: $300 a month.", "Groceries saved: $230 a week.", "Tutoring added: $350 a month." in view under the row (old: "Changes saved." off screen). The line then vanishes and the list jumps (c2-P4). |
| 9 | Folds look | **Plainly better look, order questionable** | One card, black titles, grey status, body inside. But "How this is worked out" is now the first row and the list is third (c2-P9). |
| 10 | One vocabulary | **Partly** | Tiles and "a month" are fixed. A row is still called a bill, a line and an expense in one card, and "bills" still means all spending in two sentences (c2-P10). |

## The changed screens as a whole

- **First view still simple:** yes. Expenses with data is two tiles and three rows; empty is one hero and two rows; Income is one sentence, who brings in what, the list.
- **Eye lands on the one thing:** yes on all three.
- **Next step obvious:** yes, "Continue your plan ›" ends every state of both pages.
- **A way back:** Cancel in every form, "Keep my bills", Undo after Remove, the back arrow on Debts after a debt row. Missing on one path (c2-P1).
- **Every save confirms itself where the eye is:** yes for edit, remove and add on both pages. Half-clipped after an add from the foot of a long list (c2-P14).
- **Sideways scroll:** none in any of 6 looks x 4 screens (`variants.txt`: overflowX=false everywhere).
- **44 px taps:** rows 64 px or more, chips, buttons and fold lines 44 px or more. Only the kit's own 20x20 tick boxes are smaller (inside their labels, same as before).
- **One filled button:** held on every first view. Remove is outlined red, the ask's two buttons are outlined. On the empty page with "I only know what is left over" open, "Start with $2,910" and "Save my month" are both filled and about 600 px apart (by position, not seen on one screenshot).
- **Back and reload keep place and typing:** yes. With 3 s between typing and reload, 12 of 12 forms came back with the typing, "Not saved yet" and the same scroll, the in-place form re-opened under its row (`typing2.txt`). Back from Debts returns with the list still open.
- **Dark:** correct at 390 and 320; the filled button's text is dark on the accent.
- **Amounts hidden:** every figure masked, including the ask sentence and the green lines.

## Findings

### c2-P1 (severity 4) "What's left over is right" still rewrites every typed bill with no Undo
Steps: Sam (finished setup) > Expenses > "Just one number" > type 1500 > "Save my month" > amber question > "What's left over is right".
Seen: green "Done: with $1,500 left over each month, you spend about $1,896 a month. The groups you typed were replaced by our split of that." No Undo. Rent 900 to 643, Groceries 400 to 160, Utilities 200 to 112, Insurance 200 to 37. Riley with 100: Rent 950 to 680, all seven rows changed, no Undo.
Evidence: `clash.txt`, `shots/clash-sam-1500-ask.png`, `shots/clash-sam-1500-after.png`.
Why it matters: this is the branch of the shortcut that really rewrites a typed plan, and it is the one left without the Undo item 2 asked for.
Fix: send this button through the same `ui.undoable` + `pending { undo }` as the direct path, and name the rows with their new figures before the tap.

### c2-P2 (severity 4) Undo after "Just one number" leaves the retirement plan changed
Steps: Pat and Lee > Expenses > "Just one number" > 3000 > "Save my month" > "Add that line" > Undo > open "Will the money last?".
Seen: before, "you plan to spend $30,600 (our estimate)". After Undo, "you plan to spend $39,720" ($3,310 a month left behind as "our guess"), and the Dashboard says "3 figures are our guesses" (was 2). Sam: $2,250 a month left behind. The green line reads "Undone: your bills are back as they were. What you changed after that was left as it is. 1 of our guesses moved with it." The person changed nothing after.
Not put back: `retirement.spendingMonthly` (null before), `guide.setup.retireAuto`, `guesses["retirement.spendingMonthly"]`. The family, Sam mid-setup and Jordan come back whole.
Evidence: `undo-diff.txt`, `undo-effect.txt`, `one-more.txt`.
Related: the sentence before saving never says that spending once work stops changes too (Pat and Lee: to $6,300 a month on "Add that line").
Fix: take back the retirement keys with the bills (or run the Undo before the guesses are worked out again), drop the "What you changed after that" sentence when nothing was, and add the retirement figure to the ask.

### c2-P3 (severity 4) Income: the short form is longer than the old form for every household with a person
Steps: Sam (one person) > Income > "+ Add another income"; or tap any income row.
Seen: "More details (optional)" is open from the start, 8 boxes plus chips. Add form 984 px (old 866 px); edit 1,003 to 1,016 px (old 885 px). Same for Pat and Lee and the family. Only a plan with no people gets the short form (3 boxes, 514 px). At 320 px with Largest text the edit form is 1,388 px, about two and a half screens.
Evidence: `incform.txt`, `shots/inc-add-sam-new-t0.png`.
Cause: "Whose" defaults to the first person, and the kit opens the fold when a folded box holds something.
Fix: pass `moreOpen: false` unless the row holds a raise, a date, "not taxed" or a person other than the default; leave "Whose" out for one person; show it as chips in the first view for two.
The CHANGELOG line that says the rest "wait under More details (optional)" is not true on Income today.

### c2-P4 (severity 3) Four seconds after a save the list jumps under the thumb
Steps: family > Expenses > tap "Eating out" > change the amount > "Save changes" > wait.
Seen: the row below ("Electric, water, gas") sits at y=215 for 4 s, then at 129 with no touch. Income: "Weekend photography" moves from 289 to 374 (the page scroll also changes, 294 to 209). Old app: no movement on either page.
Evidence: output of `run26.mjs`; `flowB.txt` step 4 (grew=-86).
Why it matters: a person saving one bill and reaching for the next opens the wrong one.
Fix: keep the line until the next tap, as the Undo line already does, or keep its height when it fades.

### c2-P5 (severity 3) Arriving at one bill from elsewhere now lands with the form cut off
Steps (a): Bills and regular payments > edit Streaming (`#/cashflow/expenses?edit=e-stream&back=cashflow/recurring`).
Steps (b): Riley with rent raised so the month is short > "Close the gap" > tap "Eating out and fun, Change ›".
Seen: (a) form top at y=745 of 844, ten other bills above it, no heading; "Back to Bills ›" is 700 px further down. Old: "Edit Streaming" and the whole form at y=90. (b) the page jumps 1,288 px into the list, form top at y=744, four Debts rows fill the screen. Old: form at y=89.
Evidence: `misc.txt`, `misc2.txt`, `shots/m-new-deeplink-open.png` against `shots/m-old-deeplink-open.png`, `shots/gap-new-tapped.png`.
Fix: when the form is opened from another page or card, put the row at the top of the screen, keep a one-line "Change Streaming" heading and the Back link beside it; in "Close the gap", open the form under the tapped gap row.

### c2-P6 (severity 3) Two left-over figures are still on screen after the shortcut
Steps: family > "Just one number" > 1000 > "Add that line".
Seen: green line "Done: with $1,000 left over each month... Your goals take $950 of the $1,000."; inside the part "from the $1,000 you said is left over each month"; top tile "$50 Left over". The ask said "$50", the confirmation does not.
Evidence: `flowC.txt`, `shots/fC-family-1000-new-04.png`.
Better words: "Done. $50 is left over each month once your goals take their $950. You now spend $9,660 a month."

### c2-P7 (severity 3) Rows no longer say which could be cut, and the editable rows lost their hint
Seen: the tile says "Could be cut $1,058" and no row says which four make it up; the old rows said "could be cut" or "a bill you have to pay". Expenses rows have no "Edit ›" while the read-only Debts rows carry "Change on Debts ›", so the only rows that look tappable are the ones you cannot change here. Income and Debts rows still say "Edit ›".
Evidence: `run2.txt`, `shots/p2-sam-list-old-t0.png` against `shots/p2-sam-list-new-t0.png`.
Fix: a quiet "could be cut" on those rows only, and a "›" at the right of each editable row.

### c2-P8 (severity 2) Debts rows break at 320 px with Largest text
Seen: "Visa / card / from / your / Debts / page", one word a line, because "Change on Debts ›" does not wrap. Riley has four such rows. At 320 px with usual text the tag already takes two lines.
Evidence: `shots/v-320largest-renter-exp-t0.png`, `shots/v-320-fam-exp-t0.png`.
Fix: put "Change on Debts ›" under the tag in the left column.

### c2-P9 (severity 2) "How this is worked out" is the first row; the list a family uses most is third
Seen on Expenses with data and on the empty page. On Income the same part is last, under the list.
Evidence: `shots/p1-sam-expenses-new-v.png`, `shots/p1-family-income-new-t0.png`.
Fix: list first, "Just one number" second, "How this is worked out" last on both pages.

### c2-P10 (severity 2) Still three words for a row, and "bills" still means everything
Seen in one card: "See or change each bill", "13 lines", "Tap an expense to change it.", "+ Add another expense". "Left over: each month, after tax, bills and saving" and "Your bills add up to $5,826" use "bills" for all spending. How often is said three ways on Expenses: chip "A week", row "$220 every week", note "$230 a week"; Income rows now say "a month", Expenses rows still "every week", "once a year".
Evidence: `vocab.txt`.
Better: "See or change each line", "Tap a line to change it", "+ Add another line"; "after tax, spending and saving"; "Your spending adds up to..."; "$220 a week" in the row.

### c2-P11 (severity 2) With several debts the first screen of the list is rows you cannot change here
Seen: Riley's list opens with Visa card, Store card, Mastercard and Car loan, about 520 px, before Rent. They are not in amount order (Credit cards $90 above Rent $900 for Sam) and carry no bar.
Evidence: `shots/v-390hide-renter-exp-t0.png`, `shots/p2-sam-list-new-t0.png`.
Fix: one row "Loan and card payments, 4 from your Debts page, $670 a month ›" that opens the four, or place them after the typed rows.

### c2-P12 (severity 2) The total line reads awkwardly, and "ended" is said three times
Seen: "13 lines, $5,826 a month, and 1 not counted now" wraps bold and right-aligned with "now" alone on a line. The Daycare row says "ended" in a pill, "ended 8/31/2026" under it and "ended" at the right.
Evidence: `shots/p2-family-list-new-t1.png`.
Better: "13 lines add up to $5,826 a month", then a quiet "Daycare has ended and is not counted."; keep only "ended 8/31/2026".

### c2-P13 (severity 1) The quiet Income line sets a year beside a month
"Next year: $175,914 after the raises you typed." under "$14,250 a month". Better: "Next year: $175,914 for the year (now $171,000), after the raises you typed."

### c2-P14 (severity 1) After an add from the foot of a long list the new row hides under the top bar
Steps: family > "+ Add another expense" > "School fees", 2500 > "Add expense".
Seen: the new row is at y=-38, its green line half clipped by the top bar, and the same sentence is in the bottom toast.
Evidence: `addbig.txt`, `shots/ab-expenses-new.png`.

### c2-P15 (severity 1) Small things
- Peek at "How this is worked out, 7 kinds" on the empty page, tap "Start with $2,910": the full page opens with the explanation expanded and the list two rows below, while the green line says "Tap any line below" (`shots/fD1-samMidSetup-new-02.png`).
- "Just one number" wraps to three lines at 320 px with Largest text because its status "instead of each bill" is long; "a shortcut" would fit.
- The row "I only know what is left over" opens to two chips, one of them "I know what I spend".
- "for example, rent" still shows under a name box that already holds "Eating out".

## What I did not check
- The whole `npm test`. I ran only `modules/cashflow/expenses/module.test.mjs`, `modules/cashflow/income/module.test.mjs` and `tests/uc-c2-your-month.test.mjs`: 65 pass, 0 fail.
- Desktop widths and landscape.
- A swallowed tap after Cancel showed once with the kit's own tap and never with a real touch at the row's coordinates (3 of 3 worked), so it is not reported.
