## 2026-11-26  Your month: the list adds up to the headline (j2-F18, p2-expenses-total-not-list)
Finding: Expenses' headline ($5,826 for the invented family, $2,710 for the renter with card debt) was more than the rows under it: loan payments kept only on the Debts page were in the total but in no row; the one sentence that said so sat inside "Where it goes", which is often not drawn.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: every payment the month counts from Debts is a read-only row drawn like the others, after the bills typed here and before the ones not counted (critics' round c2-P11: four of them filled the first screen); "Visa card / from your Debts page / Change on Debts ›" on the left, which wraps, only "$400 a month" on the right (c2-P8); a link, no form; one "Other loan payments" row when the amount has no name. The list ends "13 lines add up to $5,826 a month", then one quiet line for the rows not counted ("Daycare has ended and is not counted.": c2-P12); the part's status counts lines. No figure changed.
Changed: modules/cashflow/expenses/view.js (debtLines, linesTotal, totalWords); tests/uc-c2-your-month.test.mjs.
Rule: A list under a total adds up to it on screen: every amount in the total is a row, and the list ends with the total in words.

## 2026-11-26  Just one number asks before it changes typed bills (p2-expenses-one-number-trap)
Finding: "Set your month in one number" on a plan with 13 typed bills added a made-up $3,834 line with no warning and no Undo, and then showed "$1,000 left over a month" under a tile reading "$50 Left over".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: keep the owner's shortcut (2026-11-07); on a plan with bills, Save works it out on a copy and says first, in one sentence with the real figures, what it will do ("Your spending adds up to $5,826 a month. To leave $1,000 a month, we add one line, Shopping and everything else, of $3,834 a month. Your goals take $950 of it, so the top of the page will say $50 left over."), plus "Your spending once work stops becomes $6,300 a month too." when that follows, with outlined "Add that line" (or "Change them") and "Keep my bills". When the groups typed on Get started cannot fit, "What's left over is right" names each line with its new figure before the tap ("Rent $900 to $643, ..."). Every write carries an Undo that puts the whole plan back in one update (bills, spending once work stops, Get started's notes, our guesses: short-form.js undoWhole; critics' round c2-P1, c2-P2). With goals the green line says the one figure the top says: "Done. $50 is left over each month once your goals take their $950. You now spend $9,660 a month." (c2-P6); the part's own line the same; the row's status is "set from left over" ("a shortcut" before), never a second left-over figure; the row is titled "Just one number", its first line "Give one total instead of bill by bill".
Changed: modules/cashflow/expenses/view.js (oneNumberWords, monthPart); tests/uc-c2-your-month.test.mjs, tests/followups-leftover2.test.mjs.
Rule: A shortcut that rewrites figures the person typed says what it will do in one sentence with their own figures (each line it changes, and anything that follows from it), waits for a tap, and carries an Undo that puts the whole plan back; a page shows one left-over figure.

## 2026-11-26  Remove at once, with Undo, on Expenses and Income (p2-remove-browser-dialog-no-undo, j2-F14)
Finding: Remove asked through the browser's own pop-up (titled with the web address on a phone) and offered no Undo.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Remove takes the line off at once; the green line "Eating out removed." is drawn where the row stood with an outlined Undo that puts it back with the same id at the same place (ui.undoable); "Eating out is back." after. A green line in the list stays until the next change (critics' round c2-P4: one that went after 4 seconds moved the list under the thumb). Written as one helper (modules/cashflow/expenses/short-form.js removeWithUndo) for a later batch to lift into the kit.
Changed: modules/cashflow/expenses/view.js, modules/cashflow/income/view.js, modules/cashflow/expenses/short-form.js; tests/uc-c2-your-month.test.mjs.
Rule: A removal is never asked through the browser's pop-up: it happens at once and its green line, where the row was, carries an Undo.

## 2026-11-26  An empty Expenses page has one start (p2-expenses-empty-four-starts)
Finding: an empty Expenses page offered four ways to start (a two-paragraph hero, the one-number row, a guesses card with chips and two buttons, and a second "+ Add an expense").
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "What goes out each month?", one sentence "People like you (one adult renting in Texas on about $48,000 a year) spend about $2,910 a month.", filled "Start with $2,910" (our guesses for the spending alone), outlined "I'll type my own bills", and quiet rows "Give one total instead" (its chips: left over, or the month in all: c2-P15) and "How this is worked out" (the kinds that make the figure; its own part id, so opening it is not remembered on the full page). A debt left out stays on the Dashboard's card; a mortgage not counted is said with "Add it on Debts".
Changed: modules/cashflow/expenses/view.js (emptyWords); modules/overview/guesses/module.test.mjs, tests/sweep-x3.test.mjs.
Rule: An empty page has one filled way to start and at most one outlined other; anything else is a quiet row.

## 2026-11-26  A row's form opens under it, short (p2-edit-form-far-and-long, j2-F15)
Finding: tapping a bill scrolled the page 1,145 px to a form of eight or nine boxes under the whole list.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the form opens under the tapped row (ui.openUnder); first: what it is, amount, how often as chips (A month, A week, Every two weeks, A year, Other), and on Expenses the kind and "I must pay this", on Income the kind of income (a hidden default would mislead: R21 keeps them in sight; an expense's kind is guessed from its name on Add) and, for two grown-ups or more, whose it is as chips ("Ana", "Bo", "Both of us"; a household of one is not asked: c2-P3); the rest under "More details (optional)", which opens by itself only when it holds something and whose line says what ("ends 8/31/2027", "raise 3% a year"). The add form is the same form. Opened from another page or from "Close the gap", the form says "Change Streaming" with the way back beside it, and the row comes to the top of the screen, or the form opens under the tapped gap row (c2-P5). A bill's own form has no "for example, rent" under its name. A chosen chip is drawn soft (accent tint), never like the filled button.
Changed: modules/cashflow/expenses/view.js, modules/cashflow/income/view.js, modules/cashflow/expenses/short-form.js (periodChips, foldStatus, guessCategory).
Rule: A row's form opens under the row; a form's first view is what most entries need, with "how often" as chips; the folded part's line names what it holds when that differs from the usual.

## 2026-11-26  Income leads with one sentence (p2-income-first-view)
Finding: Income's take-home figure was gray small print (31 words on nine lines) beside an equally loud "Next year" tile, which repeated the first when no raise was typed.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: hero "$14,250 a month comes in before tax." / "About $11,398 reaches your bank."; "Next year: $175,914 for the year, after the raises you typed." (a year beside a year: c2-P13) only when a raise is typed; the year, the business-tax clause, untaxed and one-time amounts in "How this is worked out".
Changed: modules/cashflow/income/view.js (incomeHeadWords); modules/cashflow/income/module.test.mjs, tests/one-figure-invariance.test.mjs.
Rule: A page whose answer is one figure says it in a sentence; a second tile that can repeat the first is a quiet line shown only when it says something new.

## 2026-11-26  A bill row says each thing once (j1-expenses-step)
Finding: each bill said its amount and name twice ("Groceries / Our guess ... $400 every month · Groceries · a bill you have to pay / $400 a month / Edit ›") and "Next year about $35,800" floated between the tiles and the folds.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: name, the amount a month on the right with a quiet "›", and one line only for what is new ("our guess: tap to type yours", "you typed this" beside guesses, "$220 a week", "could be cut" on the rows the tile adds up: c2-P7, dates); a row not counted says it once, by its date ("ended 8/31/2026", no pill, no amount: c2-P12); "Next year about ..." in "How this is worked out".
Changed: modules/cashflow/expenses/view.js (rowWords).
Rule: A list row says each fact once; the line under its name is there only when it adds something.

## 2026-11-26  A save says the figure back (j2-F44)
Finding: "Swim lessons added." and "Changes saved." confirmed a mistyped amount unseen.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Eating out added: $150 a month." / "Eating out saved: $300 a month." on Expenses and Income, drawn right under the row it is about.
Changed: modules/cashflow/expenses/short-form.js (savedWords, placeNote), both views.
Rule: A save or add on a list says the name and the figure with how often, under the row it changed.

## 2026-11-26  Expenses' two folds are parts of one card (p2-expenses-folds-look)
Finding: "Set your month in one number" and "See or change each bill" were blue boxed rows that looked like links, their contents on the bare page.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: rows of one card drawn by more.js parts (black title, gray status, body in the card), in the order the list, "Just one number" (status "a shortcut"), "How this is worked out" (critics' round c2-P9: both are kind "more"; "Just one number" is a pinned title); "See or change each bill" keeps its title (the plan path's step and five other pages name it).
Changed: modules/cashflow/expenses/view.js.
Rule: (already R10 / R12) No fold is drawn by hand; a page's parts are rows of one card.

## 2026-11-26  One vocabulary on Your month (p2-three-meanings-of-bills, j2-F02)
Finding: "Per month", "per month" and "a month"; "bills" meant three totals.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Going out each month" for everything that goes out, "Must-pay bills" for the ones marked must pay, "Could be cut"; always "a month" (Income rows too); a row is a "line" ("Tap a line to change it.", "+ Add another line", "13 lines"); "after tax, spending and saving"; "Your spending adds up to" (c2-P10).
Changed: both views.
Rule: On Expenses and Income "spending" is everything that goes out, "must-pay bills" the ones marked must pay, and the month is always "a month".
