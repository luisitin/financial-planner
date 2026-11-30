## 2026-11-26  A chosen chip is a tint, not a second filled button (p1-08, p2-selected-chip-is-a-filled-button)
Finding: `.chip.on` was painted exactly like the one filled button (solid accent, white words): the Monthly check-in showed "October" solid blue under "Save today's totals", Quick answers "30 years" beside "See the answer", Pay off debts "+$50: Jul 2030". Two or three solid blue things on a screen broke the one-filled-button rule by look.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the look the setup questions already used for a chosen answer, in core/ui/base.css for every page: a light accent tint behind, an accent edge of 2 px drawn inside (an inset shadow over the 1 px border, so no chip grows and no row of chips wraps anew at 320 px), accent words, bold. No check mark added for all chips (it would widen them); Will the money last? keeps its own. Words read 5.8:1 light and 7.8:1 dark.
Changed: core/ui/base.css `.chip.on`; docs/CONVENTIONS.md "The shared look"; tests/uf-f1-look.test.mjs.
Rule: a chosen chip is a light accent tint with an accent edge and accent words; the solid accent is only ever the one action of the screen.

## 2026-11-26  Buttons keep room from their neighbours (j1-btn-text-gap, p1-33, p4-form-button-gap)
Finding: buttons sat 0 to 1 px from the words or boxes beside them: Settings' "Test the connection" on its form's Save and on "Your plan is saved in this browser only.", the Monthly check-in's "Finish the October check-in" on the note box, Your plan's "Start the October check-in" on "A copy to print or save".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one rhythm block in core/ui/base.css, for a row of buttons (`ui.row`) and a button standing alone in a card or a part: 10 px to the words under it (an empty answer box between is skipped), 12 px from a sentence, box, form or notice above it, 14 px to the next card. Rows that space their own children with a gap (chips, a form's buttons, a record's buttons) are left alone, so nothing inside a row moves. The guide strip's two text buttons were already the same size on one baseline (no change).
Changed: core/ui/base.css; docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: a page puts its buttons in `ui.row` and gives them no margin of its own; the kit keeps 10 px under and 12 px over a row of buttons.

## 2026-11-26  A form's tick box sits on its words' row (p2-form-kit-tick-and-heading, p4-score-checkbox-layout)
Finding: in every kit form a tick box sat alone on the line under its words ("I must pay this", "Unspent money rolls into next month", "My spending figure already includes health insurance"); a form's heading sat on its first label ("Add an envelope" on "Category", "Add an income" on "What is it"); changing "Eating out" still showed "for example, rent".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: ui.form draws a tick box as one row, box first then its words, the whole row a 44 px tap target, a help line under the words; a heading right over a form keeps 12 px; a help that is only an example ("for example ...", "e.g. ...") shows for an empty box and hides while the box holds something, back when it is emptied. A help that explains and ends with an example ("what you pay each time, for example 1,200") always shows. Credit score's three bureau ticks keep the page's own row.
Changed: core/ui/dom.js (form: class field-tick, example hints), core/ui/base.css; docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: a tick box is [box] words on one 44 px row that is all one tap; an example is said for an empty box only.

## 2026-11-26  Information is quiet (p8-pill-and-notice-colours)
Finding: `ui.notice("info")` drew an accent edge on an accent tint; stacked (Withdrawal order three, Roth conversions two) the boxes read like a row of warnings, and the same blue also means chosen and the action.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a grey box (the panel's second shade) with calm words (text-2, 7.2:1 light, 8.2:1 dark) and no coloured edge; green, amber and red keep their edges. Grouping three facts into one fold is each page's own work (listed for the lead).
Changed: core/ui/base.css `.notice.info`; docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: information is a quiet grey box; only good, attention and bad carry a coloured edge; three facts in a row go in one fold.

## 2026-11-26  Done is a green tick, not a line through (p1-24)
Finding: the guides' step lists struck a done step through ("The questions"), which reads as removed; the Monthly check-in and Next best action show a done step without one.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no strike-through; the step's name is grey beside its green tick.
Changed: core/ui/base.css `.steps li.done .lbl`; docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: a done step is grey with a green tick; nothing in the app is struck through to mean done.

## 2026-11-26  A status pill stays on its row (p1-25)
Finding: on Needs attention the pill ("fix now", "check") sat on a line of its own under each title, so every row was a line taller and the eye met the word after the title instead of beside it.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one shared rule for list rows: a title holding one pill is a row, the words wrap on the left and the pill stays on the first line at the right; rows with two or more pills keep flowing after the words (a pair at the right would squeeze the title to one word a line at 320 px).
Changed: core/ui/base.css `.page-list .t` with one `.pill`; modules/overview/alerts/view.js (the pill inside the title's row); docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: a status pill sits on the first line of its row's title, at the right; it never takes a line of its own.

## 2026-11-26  An intro is one sentence on a phone (p13-hero-size)
Finding: Backups' intro ran seven lines at 390 px (nine at 320) in a plain card, Change log four, while Help and Methods use the tinted intro card; the page's answer was pushed below the first screen.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one shared way to draw an intro, ui.intro(first, rest): the first sentence as the lede, the rest behind one quiet text button "More" ("Less" closes it); no word dropped. Backups and Change log use it in the tinted intro card. Other pages' words were not shortened here.
Changed: core/ui/dom.js `intro`; core/ui/base.css `.intro`; modules/system/backups/view.js and modules/system/audit/view.js (the intro only); their READMEs; docs/CONVENTIONS.md; tests/first-view.known.json (Backups' empty-plan words entry deleted: 122 -> 82 words, within the budget); tests/uf-f1-look.test.mjs.
Rule: a page's intro shows about two lines at 390 px; the rest is one quiet "More" away, never cut.

## 2026-11-26  "Our guess" only under an empty box (p3-guess-line-under-own-value)
Finding: Debts > Visa card: the box held the person's own 23.9 and the gray line under it still read "Our guess: the average rate on cards that charge interest. On the statement; type 22.9 for 22.9%." (the same under "Payment a month $190"), so a person read their own figure as the app's guess.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the form kit says our guess's sentence only while the box is empty (the guess is then what is used); a typed or saved figure keeps the field's own help, and emptying the box brings the guess's words back. Nothing about what is saved changes.
Changed: core/ui/dom.js (form and setGuess: `.help-guess` span, shown for an empty box); docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: "Our guess" is said under an empty box only; under the person's own figure the help says what to type, never whose figure it is.

## 2026-11-26  A removal's line belongs to its visit (batch ue re-check, new problem)
Finding: after a removal, leaving the page and coming Back drew the old green line again ("Pat Example removed. Undo" on Contacts): the shell puts a one-tap change's line back on Back (forms2), and pages that keep their note drew it again, while the design log already says an Undo lives only on its page and ends when the person leaves it (e1-G2).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the kit's removal line is the visit's: it is marked `data-visit-line`, the shell's Back memory leaves it out, and the kit's `notice()` draws nothing on a later visit. Other one-tap lines ("Put back my amounts") keep coming back on Back as before.
Changed: core/ui/dom.js (removeWithUndo: a visit counter on popstate and hashchange); core/app.js keepWays (one selector); docs/CONVENTIONS.md; tests/uf-f1-visit.test.mjs.
Rule: a removal's green line and its Undo end when the person leaves the page; Back shows the page as it now is.
