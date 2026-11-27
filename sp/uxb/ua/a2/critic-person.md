# Track a2: the person on a phone

Critic of the twelve small fixes in the worktree `uxb/ua/a2/wt` (11 commits on 43cb4f0), against the read-only copy
`uxb/ua/base`. Both served side by side (ports 9924 old, 9925 new; both stopped by pid when done). Phone emulation
through the shared kit, sandbox only. Households: the invented family (Ana, Bo, Cy), the same family with no Social
Security on file, the retired couple (Ruth, Sam), the freelancer (Jo), Sam alone, and a blank plan. Widths 390 and
320, light and dark, Largest text, amounts hidden. Scripts, outputs (`out-*.txt`) and pictures are in
`uxb/ua/a2/crit-person/` (pictures in `shots/`). Nothing in the worktree was edited.

A note on the evidence: the machine restarted in the middle of this review. Every figure below comes from a run made
after the restart, on the same commits.

## Verdict in one paragraph

Eight of the twelve are plainly better on the phone, and two of them are the kind a person notices at once (Social
Security's two-box start, Side income without twelve empty boxes). Two changed nothing a person can see (item 4, item
11). Two are mixed: printing is clean for a short page but is worse on long pages and carries three defects of its
own, and the "How steady" row confirms a save well but no longer says whose job is which. One change made a case
worse: on Social Security, once an earnings record is on file, the box the page now leads with is ignored without a
word. Fix P1 to P5 before this lands; the rest can follow.

## Item by item (old against new)

| # | Item | Verdict | Why, as a person sees it |
|---|------|---------|--------------------------|
| 1 | Print only the page | Mixed | Net worth: 2 gray sheets with the bar and cut-off buttons became 1 clean white sheet, also from dark mode and with amounts hidden (dots stay dots). Reports unchanged (4 and 3 sheets, same words). But long pages now take more paper with near-empty sheets, 29 pages print with no title, and "More on this" prints as an empty box on 33 pages (P2, P3, P4, P12). |
| 2 | "5 we guessed" | Better, slightly | "The figures · 5 we guessed" reads as a sentence beside "4 set by you". One line at 320 px on all six pages that show it. |
| 3 | Docs links 44 px | Better | The three named links are 44 px, the text did not move (document height 1598 and 1907 px before and after), the words of every link still reach their own link in all 13 documents. Links inside tables are 41 px (P11). |
| 4 | Top bar covering what a tap scrolls to | The same | The rule was already in the old app (scroll-padding 68 px in both). Same pixels before and after; the form title is still cut by the bar at 320 px (P7). |
| 5 | Proper names in the gray row | Better | "your credit card's rate and Social Security at full retirement age" (was "social security"). Of 54 labels only the two Social Security ones change. |
| 6 | Round steps on charts | Better, with two costs | "0, 500k, 1M, 1.5M" instead of "0, 308k, 617k, 925k, 1.2M" on every chart page I opened (14 pages, 4 households). Nothing clipped or overlapping at 320 px; hidden amounts stay hidden. Costs: a chart with nothing to draw now reads "0, 0.25, 0.5, 0.75, 1" (P6), and several charts leave their top third empty (P13). |
| 7 | "How steady is each job?" as a part | Mixed | Better: after Save the green line is inside the open part, on screen, and says the new answer ("Saved. Your future pay is now worth $3,041,230 in today's dollars."); before, "Saved." sat off screen at the top. Worse: the row said "Ana: average, Bo: uneven" and now says "1 average, 1 uneven" (P9). |
| 8 | Side income first view | Better | Page height 2570 px to 1511 px for the family; twelve empty boxes became one row; "This income adds about $2,225 of tax a year: set aside about $185 a month." is one sentence. Typing survives a reload, the row stays open after its Save and after a reload, Back returns. The page now has no filled button at all (P8). |
| 9 | Rent or buy tile | Better, slightly | "not in 40 years / Buying pulls ahead", said once. |
| 10 | Social Security lead | Better for the simple path, worse for the record path | Nothing on file: two boxes (amount, age), one filled Save, the record one tap away; page 1537 px to 1169 px. The partner who has not started (Sam, 69) gets the same simple form. But see P1 (a record on file), P5 (an empty Save says "saved") and P10 (the empty household). |
| 11 | Last hand-written folds | The same | First view identical; opening, typing ("1 to save"), reload and Back behave the same in both. The boxes inside "More settings" are now evenly spaced (a help line no longer touches the next label). With the Settings tick on, "What this answer rests on" now starts open too (page 3251 px to 4202 px), as the brief asked. |
| 12 | Life insurance "More on this" on a step | Better, slightly | One shut 44 px row on the step; it opens, the link inside is 52 px, Back returns to the same place with the row still open. Off the path it is a card with the question. |

## Findings

### a2-P1 (severity 4) Social Security: with an earnings record on file, the leading box is ignored without a word
Steps (new app, family with no Social Security on file, 390 px): open Social Security, open "More details
(optional)" in Ana's part, paste 14 years of earnings, Save. The row reads "Ana, 36 · $2,793 a month at 67". Now
type 3000 in the first box, "Monthly benefit at full retirement age / the figure on your Social Security statement",
and tap Save.
What happens: the page says "Ana's Social Security saved, from 14 years of earnings.", the row still reads $2,793, and
3000 stays in the box. Nothing says the box was not used.
Old app, same steps: the same arithmetic, but the box was labelled "If you have no record: monthly benefit at full
retirement age", which told the person why. The new label dropped those words and moved the box to the top.
Evidence: `out-10r.txt`; `shots/10-ss-record-then-amount-after.png`; `shots/10-ss-walk-390-record-reload-after.png`
(shows "$3,379 a month at 67 ... From the record" directly above a box holding 2800).
Fix (no arithmetic changes): while a record is on file, say so at the box, for example "Not counted: the plan uses
$2,793 from your earnings record. To use this amount instead, clear the record under More details." Or keep the old
label in that state.

### a2-P2 (severity 3) Print: the rule that hides a title-only card never applies; "More on this" prints as an empty box on 33 pages
Steps: any page whose "More on this" card holds only buttons (Side income, Paycheck, Health insurance, 30 more),
print media.
What happens: the buttons are hidden and the card stays, a 65 px box holding only "More on this" (or "Next").
Cause: the selector `.card:has(> h2):has(> .row):not(:has(> :not(h2):not(.row:not(:has(...)))))` nests `:has()`
inside `:has()`, which is not valid CSS. Chromium 153 throws on it in `querySelector`, and because it shares a rule
with `.row:not(:has(...))` the whole rule is dropped: the browser's print block holds 12 style rules and `@page`, and
the rule for button-only rows and title-only cards is not among them.
`tests/base-css.test.mjs` passes (10 of 10) because it reads the CSS as text.
Evidence: `out-01c.txt` ("cardSelectorValid": INVALID, "hasRow": false); `out-01m.txt` (old: "More on this Emergency
fund Small business" 109 px; new: "More on this" 65 px); `out-01-sweep.txt` (33 of 165 pages).
Fix: one `:has()` level, and each selector in its own rule so one bad selector cannot drop another, for example
`.card:has(> h2:first-child + .row:last-child):not(:has(> .row > :not(button, .btn)))`. Prove it in a browser
(`emulateMedia({ media: "print" })`), not by matching text.

### a2-P3 (severity 3) Print: long pages take more sheets than before, some nearly empty
Steps: `page.pdf` (Letter) of the same page in both apps, family, phone.
What happens: Social Security 4 sheets to 6; Will the money last? 5 to 6 (6 to 7 at Largest text); Rent vs buy 3 to
4. On Social Security sheet 1 holds the hero alone, sheet 2 holds only "Ana, 36 · $2,650 a month at 67" above a
blank, sheet 4 the same for Bo. On Rent vs buy sheet 2 holds one small table.
Cause: `break-inside: avoid` on every `.card`, including cards taller than what is left of a sheet (and taller than
a sheet), so each big card starts a new sheet and then splits anyway.
Evidence: `out-01.txt`; `shots/01-ss-phone-after.pdf` against `01-ss-phone-before.pdf`; `01-rb-phone-after.pdf`;
`01-pj-phone-after.pdf`.
Fix: keep "do not split" for small things only (`.stat`, `.notice`, `.action`, a table row, a list row); let a card
flow, with `break-after: avoid` on its heading.

### a2-P4 (severity 3) Print: 29 pages print with no title, and no sheet says the date or whose plan it is
Steps: print Net worth, Income, Expenses, Debts, People, Goals, Settings, Emergency fund (29 of 165 pages for the
family).
What happens: the page's name lived only in the top bar, which is now hidden. The Net worth sheet starts at the
tiles; "Will the money last?" prints "It lasts in most cases, not all" without its question. The old print had the
title on sheet 1.
Evidence: `out-01-sweep.txt` ("no heading on the paper"); `shots/01-nw-phone-after.pdf`.
Fix: print one heading line from the page title with the date ("Net worth · November 27, 2026"), drawn by the shell
for print only.

### a2-P5 (severity 3) Social Security: Save with the amount empty says "saved" above a row that says "nothing yet"
Steps (new app, family with no Social Security): open the page, type nothing, tap "Save Ana's Social Security".
What happens: a green "Ana's Social Security saved." appears on screen, directly above "Ana, 36 · nothing yet". The
old app said the same words, but off screen at the top with a passing echo. The new form leads with one amount box,
so this is now the first thing a hesitant person meets.
Evidence: `out-10.txt` ("save empty"); `shots/10-ss-walk-390-empty-save-after.png`.
Fix: with no amount and no record, say under the button "Type the monthly amount first, or paste your earnings
record under More details." and save nothing.

### a2-P6 (severity 2) Charts: a money chart with nothing to draw reads "0, 0.25, 0.5, 0.75, 1"
Steps: household Sam, Taxes > Tax projection, 390 px.
What happens: "Tax each year" is flat at zero and its side now reads 0, 0.25, 0.5, 0.75, 1 (dollars). Before: 0 and 1.
Evidence: `out-06-320-largest.txt`; `shots/06-taxproj-sam-after.png`, `06-taxproj-sam-before.png`.
Fix: no step under 1 on a money axis; for an all-zero series label only 0.

### a2-P7 (severity 2) Item 4 changed nothing on screen: the form title is still cut by the top bar at 320 px
Steps (both apps, family, 320 px): Net worth, "+ Add another account", tap "Add account" with nothing typed.
What happens, identically in both: the page scrolls to the first box to fix; the heading "Add an account" sits at 43
px under a 56 px bar, cut through its letters; the notice "2 boxes need a fix" is off screen. `scroll-padding-top`
reads 68 px in the old app too. The commit adds a test that the CSS line exists, not a change.
Evidence: `out-04.txt`, `out-04-largest.txt`; `shots/04-nw-320-add-empty-usual-after.png`.
Fix: when focus moves to the first wrong box, scroll its card heading (or the notice) to the padding line, then focus
without scrolling.

### a2-P8 (severity 2) Side income: the page's one job is now a gray row, and there is no filled button
Steps (new app, family or freelancer): open Side income.
What happens: the only way forward is the quiet row "The last 12 months · none typed", styled like every optional
row. The hero says "type the last 12 under each side income below" and the card says "Open "The last 12 months" and
type what came in": the same instruction twice, no button. The old page had one filled button ("Save the months").
Evidence: `out-08-pair.txt` (filled: none); `out-sweep-320-largest.txt` (filled on first view 1 to 0);
`shots/08-si-family-390-after.png`.
Fix: one filled button in the card, "Type the last 12 months", that opens the row (as "Check the numbers behind this"
does on Will the money last?), and keep one of the two sentences.

### a2-P9 (severity 2) "How steady is each job?" no longer says whose job is which
Steps (new app, family, Bo set to uneven): the row reads "1 average, 1 uneven" (was "Ana: average, Bo: uneven").
With the second adult's name left empty, the second list inside the part has no label at all (in both apps), so
nothing on the page says whose job is uneven. At 320 px the title still wraps (row 57 px; 126 px at Largest), so the
"fits on one row" gain is partial.
Evidence: `out-07.txt`; `out-07n.txt` (row 76 px to 57 px at 320, 143 px to 126 px at Largest);
`shots/07-hc-lower-390-saved-after.png`.
Fix: label an unnamed earner's list "Person 2" (the words exist in `steadinessWords`), and prefer names when two
people differ ("Ana average, Bo uneven"), letting the line take a second row.

### a2-P10 (severity 2) Social Security on a nearly empty plan tells the person to type into a box that is not there
Steps (new app, blank plan): open Social Security.
What happens: the hero says "Type the monthly amount ... and pick the age" and "open "More details (optional)"", but
the page shows neither until adults are added; the real next step is the card under it. The old hero had the same
flaw with other words.
Evidence: `out-10-blank.txt`; `shots/10-ss-blank-390-after.png`.
Fix: with no adults, the hero says only what the page is for and the filled button "Add the people in your home".

### a2-P11 (severity 1) Docs: links inside tables are 41 px, 3 short of 44
Steps (new app, Docs > RESOURCES, 320 and 390 px): 48 of 51 links are 41 px tall (table text is smaller).
Evidence: `out-03b.txt`.
Fix: `.doc td a` with 3 px more padding, or the padding in em.

### a2-P12 (severity 2) Print leaves stubs where controls were
Steps: print Will the money last?, Monte Carlo, Compare scenarios, Legacy, Emergency fund.
What happens: a label ending in a colon with nothing after it ("Add one:", "How many pretend futures to try:", "Start
from one of these, or make your own:"), a heading "Goals with a date" with nothing under it, and gray placeholder
bars under "What this answer rests on" (4 pages; these bars printed in the old app too, because print opens every
fold before its rows are worked out).
Evidence: `out-01-sweep.txt`; `shots/01-pj-phone-after.pdf` sheets 2 and 3.
Fix: hide a label whose only following sibling is hidden; before printing, work out the rows of a part that print
opens (or do not print a part still loading).

### a2-P13 (severity 1) Charts: the top third of several charts is now empty
Steps: Rent vs buy (family): the lines used 97% of the chart's height and now use 67% (peak 2.06M under a 3M top).
Salary: 38% to 26%. Human capital: 100% to 79%.
Evidence: `out-06-390.txt`.
Fix: keep round labels but end the axis at the first round step at or above the peak from a finer set (allow 6 lines
when the alternative leaves more than a quarter empty), or stop the axis at the peak with the last label under it.

## The changed screens, judged whole

- First view still simple: yes on every changed page; Side income and Social Security are clearly simpler.
- Where the eye lands: right on Social Security (the amount box) and Rent vs buy; on Side income nothing invites the
  tap (P8).
- Plain words: good. Objections: "Monthly benefit at full retirement age" once a record exists (P1); "1 average, 1
  uneven" (P9). The page title "Human capital" is still jargon in the top bar (not part of this track).
- Next step and way back: Back returned to the same place on every walk (Side income, Social Security, Human
  capital, Will the money last?, Assumptions, Life insurance).
- Saves confirming where the eye is: Human capital is fixed. Side income ("Months saved.") and Assumptions ("Saved
  and marked as reviewed.") still put the notice off screen at the top with only the passing echo in view, in both
  apps.
- Sideways scroll and tap size: none and none under 44 px on the eleven changed routes, three households, at 320 px
  with Largest text and at 390 px dark with amounts hidden (`out-sweep-*.txt`), every fold opened.
- One filled button: unchanged except Side income (1 to 0).
- Reload and typing: typed boxes survive a reload and Back on Side income and Social Security. A pick from a list
  (the claim age) does not survive a reload in either app; with the form down to two boxes, that is now half of it.

## What I did not check

The whole test suite (the lead runs it); the first-view word counts (I ran only `tests/base-css.test.mjs` and
`tests/charts.test.mjs`, 10 of 10 pass); the desktop layout beyond one print; pages in the other builder's folders
beyond reading their chart labels.
