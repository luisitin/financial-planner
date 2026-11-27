# ua/a2 design: twelve small things (track a2, builder claude-b acting as designer)

Base: 43cb4f0. Worktree: a2/wt. Old app for before pictures: ua/base on port 9929; mine on 9920.
Every item was reproduced on the old app first (shots/NN-...-before.png). Nothing below touches a compute() result:
no figure moves (proof: the only compute.js in the diff is career/human-capital's words helper `steadinessWords`,
which compute() does not call; an invariance test compares compute() over the invented households with 43cb4f0).

## 1. Print only the page (F-035) -- core/ui/base.css
Now: the browser's Print on Net worth prints the top bar ("Net worth", the menu button, the status pill), on a wide
screen the whole menu, every Edit / Delete button (cut off at the paper's edge), gray paper and cards cut in two.
Will see: the page's own cards on white, in ink: no top bar, menu, scrim, skip link, buttons, chips, chevrons, the
bottom note, the "not saved yet" hints, nor anything the shell draws around the page (the step bar, the Next card, the
"Continue your plan" row). A card that held only a title and buttons is not printed. Cards have no shadow and are
kept whole on a sheet when they fit; tables print whole (no sideways scroll box). Light colours also when the phone
or the Settings choice is dark. The gray "Some of this uses our guesses" row stays (a reason to doubt a figure).
Reports keep printing through their own sheet (modules/reports/report-kit.js: its rules are `!important` and later).
Files: core/ui/base.css (one `@media print` block, last in the file). Test: tests/base-css.test.mjs (new: the block
hides the shell and the controls, resets every colour token of `:root`, keeps the two dark blocks as they are).
Proof nothing else moved: the block is print-only; 12 pages before/after on screen are byte-equal in layout
(scripts/sweep.mjs compares document heights and screenshots); a report's PDF before/after has the same pages.

## 2. "4 our guesses" (F-037) -- core/ui/more.js, docs/OPTIONAL.md R26, qa/first-view-lib.mjs
Now: a folded part with gray guesses says "The figures  5 our guesses". Not a sentence; a critic's layperson asked
"5 what?". Will see: "The figures  5 we guessed" (and "Set my own numbers  3 we guessed"); one figure stays
"our guess". Why these words: the status may hold 20 characters and the first-view word counts may not rise.
"4 boxes use our guess" is 21 characters and 5 words (2 more than today on every page that shows it: Rent vs buy is
at 269 of 270, Big purchase at 200 of 200); "4 are our guesses" is one word more. "4 we guessed" is 3 words like
today's, 12 characters, reads as a sentence after either title, and mirrors "4 set by you".
Files: core/ui/more.js statusOf; docs/OPTIONAL.md R25, R26, section 11 table; qa/first-view-lib.mjs STATE_OK.
Tests that pin the old words: tests/more.test.mjs:332; READMEs that quote it (goals/house, property/renovation,
property/rent-vs-buy) are text only (the two in my folders are updated; goals/house and property/renovation are
other folders: one-word README fixes, listed).
Proof: node qa/first-view-node.mjs on the nine pages that pass `guess:` before and after: same counts.

## 3. Links in rendered docs are 19 px tall (F-027) -- core/ui/base.css
Now: "MIT license", "AGENTS.md", "docs/PLAN.md" in system/docs are 19 px tall. Will see: the same text, line for
line; each link takes a tap 44 px tall: `.doc a { padding: 5px 0 20px; }` on the inline link (inline padding does
not move a line). More below than above on purpose: links on lines that follow each other (the README's list) then
split the room between them at the text's own edges instead of the later link covering the lower third of the one
above it. Test: tests/base-css.test.mjs; the kit's census shows no "small target" on system/docs.

## 4. The top bar covering what a tap scrolls to at 320 px -- already there
Checked on the old app at 320 px (scripts/probe4*.mjs: Net worth for family, renterDebt, demo, retiredCouple, blank):
`html { scroll-padding-top: calc(var(--topbar) + 12px) }` is in base.css since commit 5fc5273 (computed 68 px), the
kit's own `ui.reveal` and the shell's place memory stop under the bar, and no heading, row, button, notice or label a
tap brought up was cut by the bar ("+ Add another account", "Edit", a held "Add account", "More details (optional)").
The one thing found is by design: after "Add account" the form folds away, the page gets shorter and the green line
ends above the screen; the shell's bottom note says it instead. Not built again; a test now pins the rule
(tests/base-css.test.mjs) so it cannot be lost.

## 5. Proper names in the gray guesses row -- core/ui/dom.js guessNoteNames
Now: "Some of this uses our guesses: social security at full retirement age." (the whole label lower-cased).
Will see: "... : Social Security at full retirement age." Rule: a label is kept as written; only its first letter is
lowered, and not when the label starts with a proper name (Social Security, Medicare, Medicaid, Roth, Marketplace,
Treasury), an acronym (HOA, IRA, HSA) or a word with a digit (401(k)). Tests: tests/ui-form-guess.test.mjs (line 249
"Home value" -> "home value" still holds; new cases).

## 6. Round steps on charts -- modules/retirement/charts.js
Now: the side of a chart is cut in quarters of the top value: "789k, 1.6M, 2.4M, 3.2M", "308k, 617k, 925k, 1.2M",
"23, 45, 68, 90". Will see: steps of 1, 2, 2.5 or 5 times a power of ten, at most five labels, the top one at or
above the highest point: "1M, 2M, 3M, 4M", "500k, 1M, 1.5M", "25, 50, 75, 100", "2k, 4k, 6k, 8k". "1.0M" reads "1M";
"2.5k" is no longer rounded to "3k". The scale ends at the top label, so a line no longer touches the top edge.
(The brief's own example, "800k, 1.6M, 2.4M, 3.2M", is a step of 8: not one of the round steps it names. The rule is
followed.) Labels stay at most 5 characters, so they fit the 34 units left of the plot at 320 px. Hidden amounts:
every label over 999 keeps its k / M / B letter, which is what core/format.js maskAxisLabel hides.
Files: modules/retirement/charts.js (`niceTicks`, `tickLabel` exported and pure; scales() uses them; bandChart too).
Test: tests/charts.test.mjs (new). Look: all 14 pages that draw it (five are the other builder's: look only).

## 7. career/human-capital: "How steady is each job?"
Now: a <details> written by hand; "ana" typed in People reads "Ana" in its line after an unnamed "You".
Will see: the same row, drawn by part() (kind own, a card of its own, title pinned in the check's list: it holds
only picks from a list, no figure to type). Its line: one earner "average"; "both average"; "Ana: steady, Bo:
average" while that fits 20 characters, else "they differ" (R25: a status never pushes the title off a 320 px row).
A typed name is said as typed ("ana: steady"); "My spouse" still reads "Your spouse". After Save the row stays open
and the green line names the new answer when it moved: "Saved. Your future pay is now worth $2,950,000 in today's
dollars." (R7, R17).
Files: view.js, compute.js (steadinessWords only), README.md, module.test.mjs (S11 test; line 89 pinned the old
markup), qa/first-view-lib.mjs PINNED_TITLES.

## 8. career/side-income: twelve boxes and a tile in three pieces
Now (family, "Weekend photography", no month typed): the card opens with twelve empty boxes; the second tile reads
"$2,225 / This income adds / of tax a year: set aside about $185 a month".
Will see: the card says "The Income page counts $600 a month. Open "The last 12 months" and type what came in, to
see how much a month you can safely count on." and one shut row "The last 12 months  none typed". The row is open
after its own Save, and while 1 or 2 months are typed (the answer still waits on those boxes); shut once there is an
answer, as today. "Tax to set aside": one tile "31% / Set aside from every payment / self-employment and federal
income tax, on what comes in before expenses" and one sentence under it: "This income adds about $2,225 of tax a
year: set aside about $185 a month." "Forms and records" is drawn by part() (kind more, pinned title; "2026 rules",
or "2026 rules (latest)" when the tables are a year behind: the old "2026 rules, the latest known" is 28 characters).
What is saved is unchanged (saveMonths, setCountOn untouched).
Files: view.js, README.md, module.test.mjs (S11), tests/first-view.known.json (boxes 12 -> gone, words lower),
qa/first-view-lib.mjs PINNED_TITLES.

## 9. property/rent-vs-buy: the second tile
Now: "not in 40 years / Buying pulls ahead / renting stays cheaper". Will see: "not in 40 years / Buying pulls
ahead" (the third line said the first two again). With a break-even the tile is as today: "after 7 years / Buying
pulls ahead / if you stay that long". Files: view.js, README, module.test.mjs.

## 10. retirement/social-security: lead with the simplest way
Now (nobody has a figure): "Paste the earnings table from your ssa.gov account, or type the monthly figure ..." and
a line of "ssa.gov > my Social Security > Earnings Record: copy the year and earnings columns ..."; the form's
first box is the claim age, the second a five-line paste box, the amount box third under "If you have no record:".
Will see: "Type the monthly amount your Social Security statement shows at full retirement age, and pick the age
you plan to start." / small: "No statement? Sign in at ssa.gov to see it. To have it worked out from your earnings
instead, open "More details (optional)" and paste your earnings record. Nothing is sent anywhere." The form of
someone not yet paid: "Monthly benefit at full retirement age" (help: "the figure on your Social Security
statement") first, "Claim at age" second, then "More details (optional)" holding the earnings record ("Earnings
record from ssa.gov", help "sign in at ssa.gov, open Earnings Record, copy the year and earnings columns and paste
them here: one year per line"), "Future earnings", then the divorce and still-working boxes. The line opens by
itself when a record is on file (or any of its boxes holds something). With a figure on file the hero's small line
is "Nothing is sent anywhere: this device does the math with the Social Security Administration's own formula."
Someone already paid: unchanged (their boxes are inside "Correct these, ..." already). No arithmetic changes:
saveFigures, readRecord and compute are untouched; Save reads every box whether the line is open or shut.
Files: view.js, README.md, module.test.mjs.

## 11. retirement/projection and system/assumptions: the last folds by hand
- "What this answer rests on" (projection): part kind how, card, pinned title, same line ("1 not counted" /
  "12 numbers"). The Settings tick "Show how answers are worked out" now opens it and a person's own tap is kept on
  this phone, like every "how" part; its rows are worked out when it is first drawn open. The helper's last line
  "All our methods and sources" is added, as on every "how" part. Its inner "5 more numbers, 2 you gave us" row:
  part kind item (a row inside a part), same words.
- "More settings (stocks, tax, how much to take out)" (inside the Retirement settings form): part kind item, same
  title and line ("as usual", "2 changed", "1 to save").
- "All the numbers" (Assumptions): part kind own (it holds boxes; opening it changes what Save does, so no switch
  opens it), pinned title, same line ("8 more", "8 more, 1 to save", "8 more, 1 changed").
Same words, same figures; the summary's text gains the helper's space between title and line ("What this answer
rests on 1 not counted"), which the tests that read the raw text pin. Files: both view.js, both READMEs, their
module tests, tests/levers*.test.mjs (4 files), qa/first-view-lib.mjs PINNED_TITLES, tests/first-view.known.json
(S10 7 -> gone, S10 4 -> gone).

## 12. insurance/life-needs: "More on this" on a step of the path
Now: on step "Check life insurance" the card "More on this" stands open under the page. Will see: one shut row
"More on this" there (links() does it); off the path the card as a row that asks "What else could go wrong?" with
"Stress tests: a job loss, a market drop, a long illness" under it. The view then uses the helper, so its two
folds by hand ("Two rules of thumb, for comparison", "The need year by year, to 2046") are drawn by part() too
(kind item, a row per person's card, same words). Files: view.js, README.md, module.test.mjs (S11),
tests/first-view.known.json (S16 1 -> gone).

## Shared pieces: who is looked at
base.css (1, 3), more.js (2), dom.js (5), charts.js (6): scripts/sweep.mjs opens 14 pages on both apps at 390 px
light, four of them also dark, at 320 px and with Largest text, and compares what each shows.
