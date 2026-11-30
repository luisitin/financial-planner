# uf / f1, the shared look: the person on a phone

Critic's report, 2026-11-30. Old app = `uxb/uf/base` (b6bfb65), new app = `uxb/uf/f1/wt` (ten commits, 91b198f to 6a21839).
I did not read the builder's build.md. Nothing in the worktree was edited (`git status` clean at the end); both of my
servers (ports 9774 and 9775) were stopped by pid.

## Verdict

Not yet. Five of the ten changes are plainly better and can land as they are (chosen chip, room round buttons, tick
boxes, done steps, "Our guess" under an empty box only). Three things make a screen worse than it was and should be put
right first: the Undo of a removal is gone after Back on some pages and still there on others (P1), an answer to a tap
now reads like grey help text (P2), and the Change log's "short" intro is taller than the old one while hiding a
sentence (P3). Four smaller ones follow (P4 to P7), and two notes (P8, P9).

Nothing scrolls sideways, no page threw an error, and no screen has more than one solid blue thing on its first view.

## What I did

- Households: family, renterDebt, retiredCouple, sam, patLee, samMidSetup (part way through the questions), and the
  empty plan.
- The same 42 first screens in the old app and the new at 390 px, with 11 of them dark, 11 at 320 px, 9 at the Largest
  text size and 6 with amounts hidden (`01-sweep.mjs`, measures in `sweep.out`).
- Every usable page (165) opened in the old app and the new, six times over: family 390, renterDebt 390, retiredCouple
  320, empty 390, family at Largest text, sam at 320 with amounts hidden (`02-allpages.mjs`, `all-*.out`). Measured on
  each: sideways scroll, solid accent things on the first screen, taps under 44 px, the gap over and under every button,
  tick rows, pills in list rows, stacks of information boxes, struck-through words, chip rows that wrap.
- Walks with real taps in both apps: forms with a tick box (ten of them), a chip tapped, an intro opened, a debt
  changed, a contact, a goal, an expense and an income removed then Dashboard and Back, a bank file brought in twice,
  typing kept over reload and Back (`03` to `11-*.mjs`, results in `items2.out`, `flows.out`, `final.out`).
- Read 22 side-by-side sheets (old | new), all under `crit-person/shots/p-*.png`.

Everything below is under
`$SP/uxb/uf/f1/crit-person/`.

## Item by item: old against new

| # | change | verdict | why, as a person |
|---|---|---|---|
| 1 | a chosen chip is a tint, not a filled button | **plainly better** | Monthly check-in showed two solid blue things ("Save today's totals" and "October"); now one. Quick answers (empty plan): "30 years" and "See the answer" were both solid; now only the button. Over the family's 165 pages a chip was a solid blue thing on the first screen of 16 pages; now on none. Words on the tint 5.8:1 light, 7.8:1 dark; the edge against the card 5.2:1 / 6.6:1. A tap moves the look (October to November). `shots/p-monthly.png`, `p-quick.png`, `p-chips2.png` |
| 2 | buttons keep room from their neighbours | **better**, two misses | Settings: "Test the connection" sat on Save and on "Your plan is saved in this browser only."; now about 13 px and 10 px clear (read off the picture; the fold was shut in the measuring run). Monthly check-in: "Finish the October check-in" touched the note box (0 px); now 12. Your plan: the check-in button has room over "A copy to print or save". No gap grew past 20 px anywhere, and nothing on a button's line moved out of line. Still touching: Voice notes and Statements (P6). The Undo inside its green line is unchanged (it was already inside: 73 x 44, 13 px from the foot). `shots/p-gap1.png`, `p-gap2.png`, `p-gap3.png` |
| 3 | a form's tick box on its words' row | **plainly better** | "I must pay this" was a small grey label with a lonely box under it; now [box] words on one 44 px row. A tap on the words and a tap at the far right end of the row both tick it (ten forms). "Add an expense" no longer sits on "What is it" (0 to 12 px). Three-line labels (Term or permanent) keep the box at the middle of the words, which is fine. The example line has a cost (P7). `shots/p-ticks1.png` to `p-ticks4.png`, `p-whole1.png` |
| 4 | information boxes are quiet grey | **better for standing notes, worse for answers** | On Withdrawal order, Roth conversions and Tax, year by year, two or three blue-edged boxes in a row read like warnings; now they read as side notes. But the same look is the app's answer to a tap in some twenty places, and there it now reads like help text (P2). `shots/p-info1.png`, `p-info2.png`, `p-taxproj.png`, `p-import.png` |
| 5 | a done step: green tick and grey, no line through | **plainly better** | "The questions" on Build my plan reads as done, not as crossed out, and now matches the Monthly check-in. Light and dark. `shots/p-guide.png` |
| 6 | a status pill stays on its row | **better on Needs attention, worse on Goals and Income** | Needs attention: "Emergency fund is thin [fix now]" on one line; the family's page is 81 px shorter. But the rule reaches every list: on Goals the first row keeps its two pills beside the name while the next three push theirs to the far right; on Income the pill lands right beside the same word ("[ended] ended"); at 320 px a title is left about 89 px (P5). `shots/p-alerts.png`, `p-goals.png`, `p-extra.png`, `p-extra2.png` |
| 7 | a page's intro is one sentence, the rest behind More | **Backups: better. Change log: worse** | Backups' card is 35 px shorter at 390 and 80 px shorter at 320, and "Copies" comes onto the first screen at 320. The Change log's card is 32 px *taller* at 390 (299 to 331) and 10 px taller at 320, with one sentence fewer (P3). "More" itself: P4. `shots/p-backups.png`, `p-intro2.png` |
| 8 | "Our guess" is said under an empty box only | **plainly better** | Changing the Visa card (renterDebt): under the person's own 29 the line read "Our guess: the average rate on cards that charge interest. On the statement; type 22.9 for 22.9%."; now "On the statement; type 22.9 for 22.9%." Emptying the box brings the guess's words back. Same for the payment. `items2.out` (8-debts-edit) |
| 9 | a removal's green line belongs to its visit | **worse as built** | After Back the line no longer comes again on Goals or Contacts, and with it goes an Undo that worked. Expenses and Income still bring theirs back (P1). `shots/p-undo-back.png`, `flows.out` |
| 10 | the intro's More keeps room from the box under it | **the same** (a small tidy-up of 7) | |

## The screens as a whole

- **First view still simple?** Yes. No first view gained words; Backups lost 40. The only new control is "More".
- **Where the eye lands.** Better: the one filled button now stands alone on Monthly check-in, Quick answers,
  Calendar, Policies, Benefits, Year in review and the rest of the 16.
- **Plain words.** Two I object to: the bare "More" (of what?) and, on screen after Back, nothing at all where
  "Japan trip removed. Undo" stood. Better words in P4.
- **Next step, way back.** Unchanged: every page still ends in its Next row.
- **Does every save confirm itself where the eye is?** Removal lines: yes at the moment of the tap (in view, both
  apps). Weaker now: an answer drawn as an information box (P2).
- **Sideways scroll.** None in six runs of 165 pages (390, 320, Largest, amounts hidden).
- **Taps of 44 px.** One new one under: "More", 32 x 44 (P4). No other tap changed size.
- **One filled button.** No first screen with two in any run.
- **Back and reload.** On Expenses' new line the name, the amount and the tick are kept over a reload and over
  Dashboard and Back, in both apps. The intro's "More" shuts again on reload.

## Findings

### f1-P1 (severity 3) After Back a removal's Undo is gone on some pages and kept on others
Steps (family): Goals > tap "Japan trip" > Remove. Green line "Japan trip removed. Undo". Menu > Dashboard. Phone's Back.
- Old: the line and its Undo are there again; Undo gives "Japan trip is back."
- New: no line, no Undo. The goal stays removed and there is no way to get it back. Same on Contacts ("Chase removed.").
- New, Expenses > "Streaming" > Remove > Dashboard > Back: "Streaming removed. Undo" is back twice (in the page and as
  the note at the foot) and Undo gives "Streaming is back." Same on Income ("Weekend photography").

So two rules are live at once, and the CHANGELOG line ("on every page that removes with an Undo") is not true for the
two lists people use most. A removal asks no question first, so the Undo is the only way back; it used to survive a
slip of the thumb onto another page.
Fix: one rule for every list. I would keep the line while its Undo still works (Back means "show me the page as I left
it") and let it end at the next change to the plan or after a time, not at a glance elsewhere. If the lead wants it
gone after Back, then Expenses and Income (modules/cashflow/expenses/short-form.js `removeWithUndo`) must follow, and
the changelog must say what is true.

### f1-P2 (severity 3) The app's answer to a tap now reads like help text
Steps (family): Import > choose qa/fixtures/chase-checking.csv > "Import 10 transactions" > Dashboard > Import > choose
the same file again.
- Old: "Everything in this file is already on file. Nothing to do." in a blue-edged box, dark words.
- New: the same words in grey (#4b5563) on #f8f9fb with no edge, inside a white card: 1.05:1 between box and card. It is
  the quietest thing on the card and it is the answer to what I just did. `shots/p-import.png`

The same `ui.notice("info")` answers a tap in about twenty places: "Pick what kind of document it is above.", "This is a
list of investments ... Bring it in on the Holdings page instead.", "Add yourself on People first ...", "Stopped before
the AI answered.", "That expense is no longer on the list ...", and every "Reading ..." and "Running your plan ..." line.
Also: in light mode the box is 1.04:1 against the page, so on Withdrawal order three of them look like loose grey
paragraphs set in 14 px from the cards; a notice with no kind at all keeps a grey edge, so "info" is now less of a box
than nothing; and the page's one filled button ("Work out tax at the real rates") sits inside the faintest box on the
page. `shots/p-info1.png`
Fix: keep it calm, but keep it a box: the plain notice's edge (`border-color: var(--line)`) and the ordinary word
colour (`var(--text)`), no blue. Better still, two kinds: standing notes stay quiet; an answer to a tap gets its own
kind with an edge.

### f1-P3 (severity 3) The Change log's "short" intro is taller than the old one and says less
Measured, the intro card, old to new (closed): Change log 390 px 299 to 331 (+32), 320 px 344 to 354 (+10), Largest 408
to 406. One sentence ("Putting the copies in order shows what every save changed, newest first.") now needs a tap.
Why: the first sentence is drawn at 17 px grey instead of 15 px, and "More" adds a 44 px row. Opened, the cards are far
longer than before: Backups 513 against 389, Change log 388 against 299.
Fix: only fold an intro when folding saves at least two lines at 390 px (the Change log's two sentences fit in four
lines: leave them be), and draw the rest at the size the page had. `final.out` (intro-*), `shots/p-backups.png`

### f1-P4 (severity 2) "More" is a 32 px wide tap, a bare word, and a fold of its own kind
Backups and Change log: the button is 32 x 44 (42 x 44 at Largest). It says only "More"; every other fold in the app
names what it holds ("4 more orders", "More details (optional)", "How this is worked out"). It is drawn by a new
`ui.intro` in core/ui/dom.js, not by core/ui/more.js, so it is not kept on reload where other reading parts are.
Fix: `rest()` from more.js, or at least 44 px wide (padding 0 8px, margin-left -8px) and words that say what comes:
"More about these copies" / "Less".

### f1-P5 (severity 2) The pill rule reaches lists it does not suit
- Goals (family, 390): row 1 "Emergency fund [behind] [must have]" keeps its pills beside the name; rows 2 to 4 have
  theirs at the far right beside "Edit". One list, two places for the same word. `shots/p-goals.png`
- Income (retiredCouple): the row already says "ended" / "not yet" at the right; the pill now lands beside it:
  "[ended] ended", "[not yet] not yet". `shots/p-extra2.png`
- At 320 px the title is left about 89 px: "Consulting (starts next year)" goes from two lines to three (row 45 to 68
  px); Debts for sam: 84 px. At Largest text "Emergency fund is thin" breaks to "Emergency fund is / thin".
  At 390: "Visa card is expensive / debt", "About $5,253 of tax to pay / in April". `shots/p-extra.png`, `p-alerts.png`
Fix: make it a choice of the list (a class on Needs attention's rows), not of every `.page-list`; let the pill drop
under when the title would keep less than about 60% of the row (`flex-wrap: wrap` and a basis on the title); two pills
follow the same rule as one.

### f1-P6 (severity 2) Two buttons still sit on the words under them
- Voice notes: "Read my note / Speak instead" is 0 px over "\"Speak instead\" uses your browser's own speech ...". A
  hidden `<p>` sits between the row and the sentence, so the rule's margin lands on the hidden one.
- Statements: "Choose a PDF or picture / Take a photo" is 0 px over "Up to a few pages; a photo works if ...". A file
  box that is not drawn sits between.
Old and new alike; in all six runs. `shots/p-gap3.png`
Fix: have the rule skip what is not drawn (`[hidden]`, `input[type=file]`) as it already skips an empty `.out`.

### f1-P7 (severity 2) The example under a box vanishes at the first letter and the form jumps
Steps (family): Expenses > "+ Add another line" > tap "What is it" > type one letter.
- Old: nothing moves. New: "for example, rent" goes; "Amount" jumps from 701 to 678 and "Add expense" from 1147 to
  1124 (23 px), and back down if the letter is deleted. `items2.out` (3-example-type)
Fix: decide when the form is drawn and when the box is left, not while typing; or keep the line's room
(`visibility: hidden`).

### f1-P8 (severity 1) Three looks of "chosen" remain, and a chosen chip does grow
Kit chips: blue bold words. Will the money last?: black words with a tick. Get started's answers: black regular words.
The brief asked for one look. A chosen chip is 0.6 to 2 px wider than before (bold): 85.1 to 85.8, 216.4 to 218.5; its
neighbours move 0.6 px when the choice moves. No row of chips wrapped anew in any run, so this is a note; the comment
in base.css ("no chip grows") is not quite true.

### f1-P9 (severity 1) Three CHANGELOG lines claim a change that is not one
- "on every page that removes with an Undo": not Expenses, not Income (P1).
- "+$50: Jul 2030 on Pay off debts ... now a light blue tint": it was already a tint in the old app (the page's own
  rule); only the edge and the weight changed. `shots/p-chips2.png`
- "changing Eating out no longer shows the example for example, rent": the old app did not show it there either (the
  line was absent in both). What changed is the add form, once a name is typed.

## For the lead

Pages that stack three information boxes (grouping them is the page's own work):
- Withdrawal order (retiredCouple, sam): spending assumption, Social Security already paid, flat tax rate (with the
  filled button).
- Tax, year by year (retiredCouple, sam): the same first two and "The projection pages still use the flat 15% ...".
Two in a row: Roth conversions, Estimated taxes, Benefits (sam), Withdrawal order and Tax, year by year for the others.

Seen on the way, the same in the old app (not from this build):
- Expenses, a new line: the Kind the app picks from the name ("Piano lessons" gives Childcare) goes back to "Other"
  after a reload or Back, while the name, the amount and the tick are kept.
- Income rows say their state twice (a pill and a word at the right).

Checks I ran in the worktree: `node --test tests/uf-f1-look.test.mjs tests/uf-f1-visit.test.mjs tests/more.test.mjs
tests/static-host.test.mjs`: 46 pass. (The wide list and `npm run check` are the lead's at landing.)
