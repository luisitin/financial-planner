## 2026-11-26  Dashboard: one start on a new phone (j2-F05, p1-04)
Finding: a new phone saw six numbered, tappable setup rows competing with the one button, and "Set up my plan" opened a second welcome screen.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a plain preview with no numbers and no links ("Your plan will show": four lines), one filled "Set up my plan" that opens the first question directly.
Changed: modules/overview/dashboard/view.js (WILL_SHOW; the six-row list is not drawn while a filled button above names the next thing).
Rule: the Dashboard never draws a second walk beside the path; a preview of what is to come has no numbers and nothing to tap.

## 2026-11-26  Dashboard: where the plan is kept (p1-21, j2-F04)
Finding: a phone was told its plan is "on your own computer".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "It stays on this device; nothing goes to the cloud." (Get started's sentence).
Changed: modules/overview/dashboard/view.js (PRIVACY).
Rule: say "this device", never "your computer", wherever the app may be read on a phone.

## 2026-11-26  Dashboard: one decision when a figure is missing (p1-05)
Finding: half-way through setup the Dashboard asked for the same missing spending three ways and carried a separate question card.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: inside the hero, "One figure is missing: what you spend." / "Typical for a household like yours: about $2,910 a month.", filled "Type what you spend", outlined "Use $2,910 for now" (the guesses page's own writer, with Undo); the rows that wait on it are not drawn.
Changed: modules/overview/dashboard/view.js.
Rule: one missing figure is asked for once, where the person already looks; rows that cannot be answered without it are not drawn.

## 2026-11-26  Dashboard: rows on a phone (p1-03)
Finding: a row's sentence was squeezed into a narrow column beside its figure on phones wider than 360 px.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: below 520 px, title and figure on the first line and the sentence full width beneath.
Changed: modules/overview/dashboard/view.js (its own style block).
Rule: on a phone a status row is title and figure on one line, its sentence full width under them.

## 2026-11-26  Dashboard: tiles say empty figures in words (p1-34)
Finding: tiles showed "$0" and "0" for a near-empty plan and up to five lines of small print for a full one.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Nothing" for nothing owed, "None yet" / "Set one" for no goal; one short clause per tile ("3 behind", "Owned minus owed").
Changed: modules/overview/dashboard/view.js, compute.js (goalsTileLine, words only).
Rule: an empty figure on a tile is a word, and a tile keeps to one or two short small lines.

## 2026-11-26  Dashboard: left over says only what it is after (p1-06)
Finding: "$3,884 left over" stood beside "About $58,000 a year builds up ...", which cannot be added up from it.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "After tax, bills and saving." only; the year's sum stays on Next best action.
Changed: modules/overview/dashboard/view.js.
Rule: a figure's sentence never carries a second figure a reader cannot reconcile with it.

## 2026-11-26  Dashboard: the retirement answer names its age (j3-01)
Finding: "The money lasts" never said which stopping age it was about, and the age was the app's default nobody typed.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "The money lasts if you stop at 65 (our guess)" / "if you both stop at 65" / "if you stop at 65 and Bo at 62"; "(our guess)" while nobody typed an age and Assumptions still has 65; no age when nobody is still working.
Changed: modules/overview/dashboard/compute.js (retireAgeWords, withRetireAge), view.js.
Rule: a retirement verdict says the stopping age it assumes, and marks it "(our guess)" when nobody chose it.

## 2026-11-26  Dashboard: what you own, mostly our guesses (j1-reveal-headline-guess)
Finding: Riley's first big figure was $13,400 owned, $11,000 of it a car the app guessed, with no word on the tile.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: when guesses are more than half of what you own, the tile's small line names it: "Mostly your car, which we guessed at $11,000" (else "Mostly our guesses").
Changed: modules/overview/dashboard/compute.js (ownGuessLine), view.js.
Rule: a headline figure that is mostly our guess says so on its own tile, naming the guess.
