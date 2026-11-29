## 2026-11-26  Dashboard: one start on a new phone (j2-F05, p1-04)
Finding: a new phone saw six numbered, tappable setup rows competing with the one button, and "Set up my plan" opened a second welcome screen.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a plain preview with no numbers and no links ("Your plan will show": four lines, then one quiet line "Rough numbers are fine. Stop any time."), one filled "Set up my plan" that opens the first question directly; that question's own Back returns to the Dashboard (`?from=home`), not to a second welcome. A long filled label is balanced over two lines so its chevron is never alone.
Changed: modules/overview/dashboard/view.js (WILL_SHOW, WILL_NOTE; the six-row list is not drawn while a filled button above names the next thing), modules/overview/setup/view.js (Back on question 1 with ?from=home).
Rule: the Dashboard never draws a second walk beside the path; a preview of what is to come has no numbers and nothing to tap.

## 2026-11-26  Dashboard: where the plan is kept (p1-21, j2-F04)
Finding: a phone was told its plan is "on your own computer".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "It stays on this device; nothing goes to the cloud." (Get started's sentence); on a device connected to the PC (the pill says "Saved on your computer"): "It is kept on your own computer; nothing goes to the cloud."
Changed: modules/overview/dashboard/view.js (PRIVACY, PRIVACY_PC, privacyWords).
Rule: say where the plan really is for this device: "this device" when it keeps the plan itself, "your own computer" only when it is connected to the PC.

## 2026-11-26  Dashboard: one decision when a figure is missing (p1-05)
Finding: half-way through setup the Dashboard asked for the same missing spending three ways and carried a separate question card.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: inside the where-you-stand card, "What you spend is missing." / "Typical for a household like yours: about $2,910 a month.", then right under it a filled "Type what you spend" (Get started's one-box spending question, whose Save returns to the Dashboard) and an outlined "Use $2,910 for now" ("Use the typical figure for now" while amounts are hidden; the guesses page's own writer, with Undo); the rows that wait on it are not drawn, and rows about other things come after the two buttons.
Changed: modules/overview/dashboard/view.js.
Rule: one missing figure is asked for once, where the person already looks, with its two answers together and never a count of what is missing; the button that says "type" lands on one box; rows that cannot be answered without it are not drawn.

## 2026-11-26  Dashboard: rows on a phone (p1-03)
Finding: a row's sentence was squeezed into a narrow column beside its figure on phones wider than 360 px.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: below 520 px, title and figure on the first line and the sentence full width beneath; the title wraps on its own so the figure stays on the first line at the largest text.
Changed: modules/overview/dashboard/view.js (its own style block).
Rule: on a phone a status row is title and figure on one line, its sentence full width under them.

## 2026-11-26  Dashboard: tiles say empty figures in words (p1-34)
Finding: tiles showed "$0" and "0" for a near-empty plan and up to five lines of small print for a full one.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Nothing" for nothing owed (or nothing owned), "None yet" / "Set one" for no goal, "None of it in cash or easy to sell", and "None yet" for an emergency fund with no cash; a word is drawn one size down, as a six-figure amount is; one short clause per tile ("3 behind", "Owned minus owed").
Changed: modules/overview/dashboard/view.js, compute.js (goalsTileLine, words only).
Rule: an empty figure is a word, never larger than the money beside it, and a tile keeps to one or two short small lines.

## 2026-11-26  Dashboard: left over says only what it is after (p1-06)
Finding: "$3,884 left over" stood beside "About $58,000 a year builds up ...", which cannot be added up from it.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "After tax, bills and saving." only; the year's sum stays on Next best action.
Changed: modules/overview/dashboard/view.js.
Rule: a figure's sentence never carries a second figure a reader cannot reconcile with it.

## 2026-11-26  Dashboard: the retirement answer names its age (j3-01)
Finding: "The money lasts" never said which stopping age it was about, and the age was the app's default nobody typed.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "The money lasts if you both stop at 65" / "if you stop at 65 and Bo at 62", and the same clause before a verdict that is not good: "If you stop at 65: check the numbers first", "If you stop at 67: small changes help"; "(our guess)" (never split over two lines) only while nobody typed an age, nobody answered Get started's ages question and Assumptions still has 65; no age when nobody is still working.
Changed: modules/overview/dashboard/compute.js (retireAgeWords, withRetireAge), view.js.
Rule: every retirement verdict says the stopping age it assumes, and marks it "(our guess)" only when nobody chose it.

## 2026-11-26  Dashboard: what you own, mostly our guesses (j1-reveal-headline-guess)
Finding: Riley's first big figure was $13,400 owned, $11,000 of it a car the app guessed, with no word on the tile.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: when guesses are more than half of what you own, the tile's small line names it in two small lines at most: "Mostly your car: our guess, $11,000" (else "Mostly our guesses"), and Net worth beside it says "Mostly our guesses", not "Partly".
Changed: modules/overview/dashboard/compute.js (ownGuessLine), view.js.
Rule: a headline figure that is mostly our guess says so on its own tile, naming the guess.
