# b4 the Dashboard: design (claude-b, 2026-11-27)

Files: modules/overview/dashboard/{view.js, compute.js (helpers only, never compute()), README.md, module.test.mjs},
new tests/ub-b4-dashboard.test.mjs, CHANGELOG.md. Nothing in plan/, setup/, guesses/ (imported, never edited).
Proof nothing else moved: an invariance test runs the Dashboard's compute() (and homeNext/firstStep) on every invented
household of qa/households plus the fixture plans and compares with the base copy (43cb4f0, read-only, imported by path).
First view: node qa/first-view-node.mjs overview/dashboard before 196 words / 11 figures with a plan, 84 empty; must not rise.

## 1 j2-F05, p1-04  one start on a new phone
Now: hero "Set up my plan ›" -> #/overview/setup (a second welcome, "Let's go"), then a card "What your plan will hold" with
six numbered tappable rows that open the raw pages. Mid-way and done: "What's in your plan: 3 of 6 basics" (open, numbered)
or "Set up your plan: all 6 steps done ✓" (folded) under a filled button that already says the next step.
Will be: the hero, then a plain list with no numbers and no links, "Your plan will show": "What you own and what you owe" /
"What's left each month, after tax, bills and saving" / "Whether your money lasts once you stop working" / "Your next
moves, in the order that helps most". One filled "Set up my plan ›" opens the first question (#/overview/setup/you, the
link Get started's "Let's go" uses). Whenever a filled button above already names the next thing, the six-row list is not
drawn (any state); only with the questions turned off (the checklist's own "Do step N") does it stay.
Tests pinning: none pin the words; new test pins the preview, the href and that no ol.steps is drawn.

## 2 p1-21, j2-F04  "on your own computer" on a phone
Now: "Everything about your money in one place, on your own computer. Nothing here goes to the cloud."
Will be: "Everything about your money in one place. It stays on this device; nothing goes to the cloud."

## 3 p1-05  one decision when the spending is missing
Now (Sam half-way): rows "See below ›" twice and "Add ›", filled "Continue your plan: Enter what goes out", then the
"Fill in what you skipped" card with a health-insurance question and "Use these guesses" / "Not now".
Will be (only when the card would hold the spending and nothing else): inside the where-you-stand card, headline
"One figure is missing: what you spend." line "Typical for a household like yours: about $2,910 a month.", the rows that
wait on the spending are not drawn (a row that does not wait stays), filled "Type what you spend ›" (the path's step:
homeNext's href when it is the spending step, else Expenses), outlined "Use $2,910 for now" which calls the guesses page's
own useFillGuesses(draft, { only: "spend" }) and says the card's green line with Undo (guesses/view.js sayNotice, undoOf).
No separate card. A card with a debt or a goal in it stays as it is.

## 4 p1-03  rows on a phone
Now: under 360 px only, title and figure on one line, sentence full width beneath; 360-519 the sentence is squeezed.
Will be: the same stacked layout under 520 px (CSS in the view's own style block). The 320 px ordering rule stays at 359.

## 5 p1-34  tiles
Now: "$0 You owe nothing on file"; "0 Goals none set yet"; family Goals "3 goals behind (they need about $1,664 more a
month); 1 starts in December 2026" (5 lines); Net worth "what you own minus what you owe" (3 lines).
Will be: You owe "Nothing" (no small line); Goals "None yet" / "Set one"; Goals small line one clause ("3 behind",
"All on track", "Starts in December 2026", "1 needs an amount"); Net worth "Owned minus owed"; You own "$33,700 within easy reach".

## 6 p1-06  left over
Now: "After tax, bills and saving. About $58,000 a year builds up in checking, savings and your goals, and $15,800 more goes
into retirement." Will be: "After tax, bills and saving." (the debt-extra variant keeps its own words).

## 7 j3-01  the age
Now: Retirement "On track / The money lasts". Will be: "The money lasts if you stop at 65 (our guess)" (Pat and Lee:
"if you both stop at 65 (our guess)"; Ana and Bo: "if you stop at 65 and Bo at 62"); nobody still working (Ruth): no age.
"(our guess)" when no adult still working has an age of their own and Assumptions still has 65. Words only.

## 8 j1-reveal-headline-guess  what you own, mostly guessed
When our guesses are more than half of what you own, the You own tile's small line: "Mostly your car, which we guessed at
$11,000" (largest guessed asset); several guessed and none over half alone: "Mostly our guesses".
