## 2026-11-26  Printing a page (F-035)
Finding: the browser's Print on any page printed the app around it: the top bar, the menu (wide), every button, gray paper, cards cut across sheets.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one print block in core/ui/base.css: only the page prints, in ink on white, cards without shadow; the reports keep their own sheet. After the critics (a2-P2, P3, P4, P12): the page's name and the day print above the page ("Net worth · November 27, 2026", drawn by the shell from the top bar's title); cards flow across sheets and only small things stay whole (tiles, notices, table and list rows; a heading stays with what follows); a button that holds a row of the page (an account, a document) prints, only buttons of words do not; a card left with only its title and buttons, the words that lead into chips, and rows still being worked out (gray bars) do not print; each print rule with :has() stands alone, one :has() level, so a browser cannot drop it with another.
Changed: core/ui/base.css (@media print, last in the file); core/app.js and core/format.js (printTitle); tests/base-css.test.mjs.
Rule: Printing shows only the page, under its name and the day: no top bar, menu, scrim, buttons, chips or Next card, and no empty box where they were; light colours whatever the theme; cards flow, small things stay whole.

## 2026-11-26  "4 our guesses" on a folded part (F-037)
Finding: a folded part's status "4 our guesses" is not a sentence; a layperson asked "4 what?".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "4 we guessed" (one figure stays "our guess"). "4 boxes use our guess" was clearer still but is 21 characters (over the 20 a status may hold at 320 px) and two words more on every page that shows it (Rent vs buy and Big purchase are at their word budget).
Changed: core/ui/more.js statusOf; docs/OPTIONAL.md R25, R26; qa/first-view-lib.mjs STATE_OK; tests/more.test.mjs.
Rule: A part's guess status reads as a sentence after its title: "our guess" for one, "N we guessed" for more.

## 2026-11-26  Links inside a document (F-027)
Finding: on the builder page (system/docs) links inside the text ("MIT license", "AGENTS.md", "docs/PLAN.md") were 19 px tall.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: inline padding on links in rendered documents, so each takes a 44 px tap while the text keeps its lines.
After the critics: a link in a table (smaller text) has 3 px more below, so it is 44 px too (a2-P11). And at 320 px, when Save brings the first wrong box up, the form's title comes with it when both fit on the screen ("Add an account" was cut under the top bar; a2-P7, core/ui/dom.js bringTo).
Changed: core/ui/base.css (.doc a, .doc td a); core/ui/dom.js (formHead); tests/base-css.test.mjs, tests/ui-kit-helpers.test.mjs.
Rule: A box brought up to be fixed comes with its form's title when both fit under the top bar.
Rule: A link inside running text keeps the line as it is and still takes a 44 px tap (padding on the inline link, more below than above).

## 2026-11-26  Proper names in the gray guesses row
Finding: "Some of this uses our guesses: social security at full retirement age." The row lower-cased every label, proper names included, on about ten pages.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a label is kept as written and only its first letter lowered, never when it starts with a proper name (Social Security, Medicare, Medicaid, Roth, Marketplace, Treasury), an acronym or a word with a digit.
Changed: core/ui/dom.js guessNoteNames; tests/ui-form-guess.test.mjs.
Rule: Words joined into a sentence keep proper names and acronyms as written.

## 2026-11-26  Round steps on a chart's side
Finding: lineChart cut its side in quarters of the top value: "789k, 1.6M, 2.4M, 3.2M", "23, 45, 68, 90".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: steps of 1, 2, 2.5 or 5 times a power of ten (never under 1), the top label at or above the highest point, the step whose top leaves the least room above the line (on a tie 4 labels, then 5, then 3); a sixth label only when five or fewer would leave more than a quarter of the chart empty (Rent vs buy "0, 500k ... 2.5M" under a 2.06M peak, not "0, 1M, 2M, 3M"); a chart with nothing to draw labels only "0" (it read "0, 0.25, 0.5, 0.75, 1" dollars); labels of at most 5 characters, hidden amounts still hidden.
Changed: modules/retirement/charts.js (niceTicks, tickLabel); tests/charts.test.mjs.
Rule: A chart's side reads in round steps a person can add up in their head; the scale ends at the top label, and the lines use at least three quarters of the height when a sixth label allows it.

## 2026-11-26  Folds written by hand, drawn by the helper
Finding: "How steady is each job?" (Future pay), "More settings (stocks, tax, how much to take out)" and "What this answer rests on" (Will the money last?), "All the numbers" (Assumptions), the rules of thumb and the need year by year (Life insurance), "The last 12 months" and "Forms and records" (Side income) were hand-written folds: no status rule, no Settings tick, no place kept.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: each is a part of core/ui/more.js with the same title and line; reading parts ("What this answer rests on", "Forms and records") open with "Show how answers are worked out" and are kept on the phone; parts with boxes are not.
Changed: the six views, their tests and READMEs; qa/first-view-lib.mjs PINNED_TITLES; tests/first-view.known.json (counts lowered).
Rule: No fold is written by hand: a view draws every fold with part(), parts(), rest() or links().

## 2026-11-26  Twelve empty boxes on Side income
Finding: with no month typed, "The last 12 months" opened with twelve empty boxes, and the tax tile read in three pieces ("$2,225 / This income adds / of tax a year: ...").
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the boxes one quiet tap away while none is typed (open after their Save and while a few months wait for more), with one filled button in the card, "Type the last 12 months", that opens the row and puts the cursor in its first box (a2-P8: the way on was only the quiet row; the hero no longer repeats the instruction); one tile for the share to set aside and the year in one sentence: "This income adds about $2,225 of tax a year: set aside about $185 a month."
Changed: modules/career/side-income/view.js, README, test.
Rule: A row of empty boxes is not a first view: it waits one tap away until the person has something to type, and opens while an answer waits on it.

## 2026-11-26  A tile that says its answer twice
Finding: Rent or buy's tile read "not in 40 years / Buying pulls ahead / renting stays cheaper".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: drop the line under the tile when it repeats the value.
Changed: modules/property/rent-vs-buy/view.js, README, test.
Rule: A tile's line under the label adds something; when it would repeat the value, there is none.

## 2026-11-26  Social Security leads with the simplest way
Finding: with no figure yet the hero led with "Paste the earnings table from your ssa.gov account"; the form's first boxes were the age and a five-line paste box.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Type the monthly amount your Social Security statement shows at full retirement age, and pick the age you plan to start."; the amount box first, the age second; the earnings record and future earnings under "More details (optional)", open by itself when a record is on file. After the critic: while a record is on file the amount box says it is not counted and how to use it instead (a2-P1); Save with nothing to save saves nothing and says what to type (a2-P5); with no adults on file the hero says only what the page is for, over "Add the people in your home" (a2-P10).
Changed: modules/retirement/social-security/view.js, README, test.
Rule: A page that offers two ways to give a figure leads with the one a person can do from a paper they have; the other is one tap away, and a box the plan does not count says so at the box.

## 2026-11-26  "More on this" on a step of the path (Life insurance)
Finding: on the plan path's step "Check life insurance" the "More on this" card stood open under the page (first-view rule S16).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: links() from core/ui/more.js: one shut row on a step; off the path a card whose row asks "What else could go wrong?".
Changed: modules/insurance/life-needs/view.js, README, test; tests/first-view.known.json.
Rule: (already R6 / S16) On a step of a path, "More on this" is one shut row.

## 2026-11-27  Whose job is uneven (Future pay)
Finding: the row "How steady is each job?" read "1 average, 1 uneven" (it was "Ana: average, Bo: uneven"); an unnamed second adult's pick had no label (a2-P9).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: within the 20 characters a status may hold (R25), the jobs that are not average by name ("Bo: uneven"); a count only when even that is too long; an unnamed adult after the first is "Person 2" in the line and over the pick.
Changed: modules/career/human-capital compute.js (earnerNames, steadinessStatus), view.js, README, test.
Rule: A status that sums up people names who is different, not how many.
