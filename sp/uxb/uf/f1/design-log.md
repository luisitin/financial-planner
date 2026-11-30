## 2026-11-26  A chosen chip is a tint, not a second filled button (p1-08, p2-selected-chip-is-a-filled-button)
Finding: `.chip.on` was painted exactly like the one filled button (solid accent, white words): the Monthly check-in showed "October" solid blue under "Save today's totals", Quick answers "30 years" beside "See the answer", Pay off debts "+$50: Jul 2030". Two or three solid blue things on a screen broke the one-filled-button rule by look.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the look the setup questions already used for a chosen answer, in core/ui/base.css for every page: a light accent tint behind, an accent edge of 2 px drawn inside (an inset shadow over the 1 px border: the edge adds no width; the bold words add up to about 2 px, which wrapped no row of chips anew at 320 px), accent words, bold. No check mark added for all chips (it would widen them); Will the money last? keeps its own. Words read 5.8:1 light and 7.8:1 dark.
Changed: core/ui/base.css `.chip.on`; docs/CONVENTIONS.md "The shared look"; tests/uf-f1-look.test.mjs.
Rule: a chosen chip is a light accent tint with an accent edge and accent words; the solid accent is only ever the one action of the screen.

## 2026-11-26  Buttons keep room from their neighbours (j1-btn-text-gap, p1-33, p4-form-button-gap)
Finding: buttons sat 0 to 1 px from the words or boxes beside them: Settings' "Test the connection" on its form's Save and on "Your plan is saved in this browser only.", the Monthly check-in's "Finish the October check-in" on the note box, Your plan's "Start the October check-in" on "A copy to print or save".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one rhythm block in core/ui/base.css, for a row of buttons (`ui.row`) and a button standing alone in a card or a part: 10 px to the words under it (what is not drawn between, an empty answer box, a hidden line or a file box behind its button, one or two of them, is skipped: Voice notes and Statements), 12 px from a sentence, box, form or notice above it, 14 px to the next card. Rows that space their own children with a gap (chips, a form's buttons, a record's buttons) are left alone, so nothing inside a row moves. The guide strip's two text buttons were already the same size on one baseline (no change).
Changed: core/ui/base.css; docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: a page puts its buttons in `ui.row` and gives them no margin of its own; the kit keeps 10 px under and 12 px over a row of buttons.

## 2026-11-26  A form's tick box sits on its words' row (p2-form-kit-tick-and-heading, p4-score-checkbox-layout)
Finding: in every kit form a tick box sat alone on the line under its words ("I must pay this", "Unspent money rolls into next month", "My spending figure already includes health insurance"); a form's heading sat on its first label ("Add an envelope" on "Category", "Add an income" on "What is it"); changing "Eating out" still showed "for example, rent".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: ui.form draws a tick box as one row, box first then its words, the whole row a 44 px tap target, a help line under the words; a heading right over a form keeps 12 px; a help that is only an example ("for example ...", "e.g. ...") is said under a box that opens empty and not under one that opens with a value; it is decided when the form is drawn (and at its reset), never while typing, because a line that went at the first letter moved every box under it 23 px under the thumb (fix round). A help that explains and ends with an example ("what you pay each time, for example 1,200") always shows. Credit score's three bureau ticks keep the page's own row.
Changed: core/ui/dom.js (form: class field-tick, example hints), core/ui/base.css; docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: a tick box is [box] words on one 44 px row that is all one tap; an example is said under a box that opens empty; nothing under a box moves while the person types in it.

## 2026-11-26  Information is quiet (p8-pill-and-notice-colours)
Finding: `ui.notice("info")` drew an accent edge on an accent tint; stacked (Withdrawal order three, Roth conversions two) the boxes read like a row of warnings, and the same blue also means chosen and the action.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a grey box (the panel's second shade) with a grey edge (line-2) and the page's own dark words, no blue; green, amber and red keep their coloured edges. Still a box, because the same notice also answers a tap ("Everything in this file is already on file. Nothing to do."); the first build had no edge and grey words, and a review found it read as loose help text (1.05:1 against a white card). Grouping three facts into one fold is each page's own work (listed for the lead).
Changed: core/ui/base.css `.notice.info`; docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: information is a quiet grey box with a grey edge and dark words; only good, attention and bad carry a coloured edge; three facts in a row go in one fold.

## 2026-11-26  Done is a green tick, not a line through (p1-24)
Finding: the guides' step lists struck a done step through ("The questions"), which reads as removed; the Monthly check-in and Next best action show a done step without one.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no strike-through; the step's name is grey beside its green tick.
Changed: core/ui/base.css `.steps li.done .lbl`; docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: a done step is grey with a green tick; nothing in the app is struck through to mean done.

## 2026-11-26  A status pill stays on its row on Needs attention (p1-25)
Finding: on Needs attention the pill ("fix now", "check") sat on a line of its own under each title, so every row was a line taller and the eye met the word after the title instead of beside it.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Needs attention's own scoped rule (`.al-t`): the title and the pill share the first line, the words wrapping on the left, the pill at the right; the title keeps at least 60% of the row, and a pill that would leave it less drops under the words. Other lists keep the kit's pill after the words: a first build made it a rule for every `.page-list`, and a review found it detached Goals' and Debts' pills from their names and drew "[ended] ended" on Income.
Changed: modules/overview/alerts/view.js (its STYLE and the title's span); docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: a pill at the right of a row's first line is a list's own choice, only where the row carries no state at the right already; the title keeps at least 60% of the row.

## 2026-11-26  A long intro is one sentence on a phone (p13-hero-size)
Finding: Backups' intro ran seven lines at 390 px (nine at 320) in a plain card; the page's answer was pushed below the first screen.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Backups keeps its first sentence in the card as it was drawn and puts the rest in one part of core/ui/more.js, a 44 px row named "More about these copies" (kind "item"), drawn at the intro's own size; no word dropped. The Change log's two-sentence intro stays whole: folding it saved less than the fold's own row (a review measured the folded card 32 px taller at 390). The first build's own "More" button (32 px wide, a bare word) and the tinted card are gone.
Changed: modules/system/backups/view.js (the intro only) and its README and module test (S11); docs/CONVENTIONS.md; tests/first-view.known.json (Backups' empty-plan words entry deleted: within the budget now); tests/uf-f1-look.test.mjs.
Rule: fold an intro only where it saves at least two lines at 390 px; the rest goes in a part that names what it holds, at the intro's size.

## 2026-11-26  "Our guess" only under an empty box (p3-guess-line-under-own-value)
Finding: Debts > Visa card: the box held the person's own 23.9 and the gray line under it still read "Our guess: the average rate on cards that charge interest. On the statement; type 22.9 for 22.9%." (the same under "Payment a month $190"), so a person read their own figure as the app's guess.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the form kit says our guess's sentence only under a box that opens empty (the guess is then what is used); a saved figure keeps the field's own help. It is decided when the form is drawn (and by setGuess, and at the form's reset), never while typing, so nothing under the box moves under the thumb. Nothing about what is saved changes.
Changed: core/ui/dom.js (form and setGuess: `.help-guess` span, shown for an empty box); docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: "Our guess" is said under an empty box only; under the person's own figure the help says what to type, never whose figure it is.

(The first build also made a removal's green line end when the person left the page, `data-visit-line`. A review found it took the Undo away after Back on Goals and Contacts while Expenses and Income, which draw their own line, kept it: two rules at once, and the only way back gone. It was taken out; every list keeps its line and Undo on Back as before. For the lead: fix.md.)
