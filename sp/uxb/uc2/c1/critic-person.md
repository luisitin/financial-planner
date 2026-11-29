# c1 "Will the money last?" -- critic: the person on a phone

Reviewed: worktree `uxb/uc/c1/wt` at 0626839 against the read-only copy `uxb/uc/base` (0ab3d75). I did not read build.md.
Everything below was done in a browser with the shared kit (phone, touch, sandbox), old app and new app side by side.

**Verdict in one line:** the reading part of the page is plainly better (the age in the headline, one sentence in months, the
picture, the Social Security row under the answer, Undo everywhere, a real figure for the 24-year-old). The new "try a figure"
chips are the right idea but are not safe to land as they are: for a couple they change the other person's age without being
asked, the chip marked "(now)" is not the plan as it is now, and the try can say "It lasts, just" where the page, once the
figure is kept, says "Lasts in about 4 of 10 pretend futures". Three findings at severity 4, six at 3.

## What I looked at

- Households: Pat and Lee (`patLee`, the j3 walk), Ruth (`ruth`, retired, j4), Sam (`sam`, 24, nothing saved, j1), the family
  (`family`: Ana 65 and Bo 62, both typed), the retired couple, Jordan, the blank plan, and three plans with one adult's Social
  Security removed (`patLeeNoSs`, `familyNoSs`, `samNoSs`); plus Sam and Jordan with an invented retirement account (one
  working adult with savings).
- 390 x 844 and 320 x 568, light and dark, Largest text (`?look=largest`), amounts hidden (`?look=hide`), on the path
  (`?guide=plan`), and once at 390 x 664 (a phone browser with its bars showing).
- Walks: every chip, "Type my own" (age and spending), "Different years", Keep, Undo, reload during a try, leave and Back,
  Retirement settings (type, reload, save, Undo), the Social Security row (Add it, won't get it, Undo, Back), the left-over
  answer and a happening (save, Undo), every fold opened in both apps.
- Nothing threw: no page error or console error in any run.

Evidence: screenshots in `uxb/uc/c1/crit-person/shots2/` (B- = old, A- = new, WA/WB/WC = walks), logs `crit-person/log-*.txt`,
scripts `crit-person/*.mjs`.

## The eleven items, before and after

| # | item | as a layperson | why |
|---|---|---|---|
| 1 | the headline says the age | **plainly better** | "The money lasts" became "The money lasts if Pat and Lee stop at 65 (our guess)"; Ruth reads "Your money lasts past age 95", "We plan to age 95 (the year 2049). Plan to a different age ›" (it opens How long to plan for; Back returns). One working adult: "Runs out at 66 if you stop at 65 (our guess)". |
| 2 | headline, one sentence, small picture, quiet rows | **better to read, worse to reach** | The sentence is one a person can repeat. But the card grew from about 530 px to about 800 px for a couple: the filled button left the first screen (P4), the picture has no words saying what the line is (P11), and "Even in a bad run ... could pay" reassures when the figure is below what they plan to spend (P9). The rows, the four tiles and the "More on this" foot card are as asked. |
| 3 | "Stop work at" chips | **better in reach, not yet trustworthy** | One tap instead of seven, nothing saved by trying (the stored plan was identical after every try, reload and Back), Keep confirms in view with Undo, Undo puts the plan back exactly. But P1, P2, P3 (severity 4) and P5, P12, P14. |
| 4 | "Spend a month" | **better, with a visible bug** | The gray "$ 2,550" preview and "about $2,550 a month ($30,600 a year)" are there; the chips try without saving. "Type my own" opens a money box holding the word "today" (P6); the help line says $2,550 twice (P15). |
| 5 | Undo on every save that moves the answer | **plainly better** | Verified on Keep, Save settings, "won't get it", the left-over answer and a happening: each green note carries an outlined Undo and Undo restores the plan byte for byte. |
| 6 | nothing saved (Sam, 24) | **plainly better** | "We don't know yet" three times became "Nothing saved for retirement yet. At 24 that is common. $100 a month from now would be about $94,600 at 65 in today's dollars." with chips that redraw it; on the path the only filled button is Next. Two things spoil it: the path card still says "Tap Add what you own" (P8) and with amounts hidden the three chips are identical (P7). |
| 7 | Social Security row under the answer | **better, looks unfinished** | The answer comes first and there is no second filled button; amber only where the answer changes (family), quiet for Pat and Lee and the retired couple. It is not one row, and the quiet link is the loudest thing in it (P10). Not done, as the brief allowed: the three other pages that draw the old notice. |
| 8 | one rounding | **plainly better** | "$74,604", "$616,372", "$1,127,656" became "$74,600", "$616,000", "$1,128,000". |
| 9 | health insurance said once | **plainly better** | One line, "Health insurance is counted separately (Medicare, about $870 a month from 65)." In a try it can read "(about $90 to $2,730 a month before 65)", which tells a person nothing (P15). |
| 10 | levers words | **plainly better** | The intro is English, "today's dollars" once, "See where this comes from ›", and Ruth reads "Nobody can choose this. What you control is how much you spend." The nine other pages that import levers.js show the same words as before (text of 18 page and household pairs compared: identical). |
| 11 | retired: "what you spend today" | **plainly better** | "you plan to spend $30,600 (our estimate)" became "You spend about $2,550 a month today." |

## The changed screens, whole

- **Is the first view still simple?** For Ruth and Sam, simpler than before. For a couple the words are simpler but the card
  is longer than the phone: nine pills stand open under the answer for good, and the rows that used to sit on the first
  screen start a screen further down (page height: Pat and Lee 1,135 -> 1,758 px, family 978 -> 1,655, Ruth 983 -> 1,439,
  Sam 983 -> 889). The node count of the first view is unchanged (155 words and 6 figures against 156 and 6).
- **Where the eye lands:** the headline, then the sentence. Good.
- **Next step obvious?** Less than before for a couple: the one filled button is below the first screen (P4).
- **A way back:** yes. "Back to my plan", Undo, the phone's Back and reload all behave; a try is dropped on reload or Back,
  the scroll place is kept, typing in Retirement settings survives a reload.
- **Does every save confirm itself where the eye is?** Yes: the green note is scrolled to the middle of the screen and names
  the new answer, with Undo.
- **Sideways scroll:** none at 390 or 320. At 320 with Largest text the page is 349 px wide in both old and new (the shell,
  not this change).
- **Taps:** every chip, link and button in the card is at least 44 px tall and 46 px wide.
- **One filled button:** yes in the card. (With Retirement settings open "Save settings" is a second one, as before.)
- **Dark:** chips, green and amber notes and the filled button read correctly at 390 and 320.

## Findings

Severity: 1 cosmetic ... 5 wrong money, lost data, a broken promise or a page made worse.

### c1-P1 (4) A try can promise more than the page says once it is kept
Steps: family, open the page, tap "62" under "Ana stops work at", read the headline, tap "Keep 62".
Evidence: the try reads "It lasts, just, if Ana stops at 62 and Bo at 64". After Keep the same page reads "Lasts in about 4 of
10 pretend futures if Ana stops at 62 and Bo at 64", and the green note under it says "Your retirement answer: lasts to the
end, with about $794,000 less left at 95 than before". Three answers for one plan. (`shots2/FAM62-try.png`,
`shots2/FAM62-kept-top.png`, `log-eye.txt`, `log-fam62.txt`.) Ana at 67 and Ana at 60 gave the same headline before and after.
Fix: the try must reach its headline the way the page does (run the same chance check before the try's headline is drawn, with
the "working it out" line the bad-run figure already uses), or say what it is: "At average markets it lasts, just. We are
checking bad years ...". The green note should use the headline's own words.

### c1-P2 (4) Tapping one person's age moves the other person's, and "Keep 62" saves both
Steps: family (Ana 65 and Bo 62, both the person's own numbers), tap "62" under "Ana stops work at", tap "Keep 62".
Evidence: "Trying: Ana stops at 62 and Bo at 64." Keep writes Ana 62 and Bo 64 (stored ages before: Ana 65, Bo 62; after:
Ana 62, Bo 64). The question was "can Ana stop at 62?"; the answer shown is for a plan where Bo works two years longer,
which flatters it. Pat and Lee: tapping Pat "62" moves Lee from 65 to 60. The card's own "You changed" line then leaves the
partner out when spending changed too: "You changed spending in retirement ($2,550 a month → $3,050 a month) and when Pat
stops work (65 → 62)." (`log-walkA-family-dark.txt`, `log-walkA-patLee.txt`, `shots2/WA-patLee-01.png`.)
Fix: when the plan already has them stopping in different years, or the partner's age is the person's own number, move only
the person named on the row (open as "Different years") and offer "Both in the same year" as the one tap; name everything
Keep writes on the button ("Keep: Ana 62, Bo 64").

### c1-P3 (4) The chip "65 (now)" is not the plan as it is now, and "Keep 65" then changes the partner
Steps: Pat and Lee, tap "62", change your mind, tap "65 (now)", tap "Keep 65". Same with the family.
Evidence: Pat and Lee: with "65 (now)" ticked the page says "Trying: Lee stops at 63."; "Keep 65" stores Lee 63 (the plan had
65): "Saved: Lee stops at 63. ... about $168,000 less left at 97". Family: "Trying: Bo stops at 67."; "Keep 65" stores Bo 67
over the person's own 62. (`shots2/WB-patLee-02.png`, `shots2/NOW-family.png`, `log-walkB-patLee.txt`.)
Fix: the "(now)" chip puts back the plan's own ages for everyone (clears the age try); no Keep row when nothing differs from
the plan.

### c1-P4 (3) For a couple the one filled button fell off the first screen, and on the path Next is past two screens
Steps: open the page as Pat and Lee at 390 x 844 and 320 x 568; then with `?guide=plan`.
Evidence: "Check the numbers behind this ↓" sits at y 858-902 of 844 (old: 419-463); at 320 at 860-923 of 568 (old: 464-527);
at Largest 1,002-1,077 (old: 515-590); with Social Security missing 921-965 (Pat and Lee) and 893-937 (family). The family's
is on the screen by 33 px (767-811), which is why the repo's own first-screen check passes: Pat and Lee are not among its
households. On the path Next is at 1,699 px for Pat and Lee (old 1,335; docs/OPTIONAL.md R6 allows 1,688), 1,641 for the
family (old 1,223). (`log-run1a.txt`, `log-run1b.txt`, `log-run1c.txt`, `log-guide.txt`.)
Fix: one chip row on a line (the preset pills and "Other" on one row; the second row "Spend a month" behind a quiet row
"Try other spending"), or the filled button above the tries; either brings the card back under one screen.

### c1-P5 (3) On a real phone the answer a chip changes is off the screen, and so is Keep
Steps: Pat and Lee at 390 x 664 or 320 x 568, scroll until "+$500" (or "62") is under the thumb, tap it.
Evidence: at 390 x 664 after "+$500" neither the headline nor the sentence is on the screen; what appears by the thumb is
"Pat stops in 2030 (65), Lee in 2032 (65). Different years" (about ages, not spending) and "Keep $3,050 a month". At 320 the
headline is 38 px above the screen after "62". At 390 x 844, after "62" the Keep row is at y 905, below the screen.
(`log-eye.txt`, `shots2/EYE-patLee-664-500.png`.)
Fix: one live line right under the row that was tapped, saying the result ("At $3,050 a month the money still lasts; a bad
run pays about $4,700"), with Keep and "Back to my plan" directly under it.

### c1-P6 (3) "Type my own" under "Spend a month" opens a money box that says "today"
Steps: Pat and Lee (or Ruth), tap "Type my own" in the "Spend a month" row.
Evidence: the box reads "$ today" (value "today", number keyboard). (`shots2/WB-patLee-07.png`, `log-walkB-patLee.txt`.)
Fix: open it empty with the gray "$2,550" preview the settings box already has.

### c1-P7 (3) With amounts hidden the chips cannot be told apart
Steps: Sam with `?look=hide`; Ruth or Pat and Lee with `?look=hide`.
Evidence: Sam's three chips all read "$••• a month"; the spending row reads "As today", "+$•••", "+$•••".
(`shots2/A-sam-retirement_projection-hide.png`, `log-run1b.txt`.)
Fix: these are the app's presets, not the person's money: do not mask them (mask the result in the sentence only).

### c1-P8 (3) On the path Sam is told to tap a button that is no longer there
Steps: Sam, `retirement/projection?guide=plan`.
Evidence: the step card says "Your retirement savings are not in the plan yet, so this page cannot say whether the money
lasts. Tap Add what you own, or go on and come back." The page no longer has "Add what you own"; it has the link "I do have
some: add it ›". The sentence is `modules/overview/guide/journeys.js` line 174. (`shots2/A-sam-retirement_projection-guide-FULL.png`.)
Fix: "Try a figure below, or go on and come back. If you do have some saved, tap I do have some."

### c1-P9 (3) The one sentence reassures when it should warn
Steps: family; or family after keeping Ana at 62.
Evidence: under "It lasts in most cases, not all": "You plan to spend about $7,000 a month. Even in a bad run of years your
money could pay about $6,600 a month." Under "Lasts in about 4 of 10 pretend futures": "... Even in a bad run of years your
money could pay about $5,700 a month." "Even ... could pay" reads as good news; the figure is less than they plan to spend.
Fix: when the bad-run figure is below the planned one, write it as the shortfall: "In a bad run of years your money could
pay only about $6,600 a month, $400 less than you plan."

### c1-P10 (2) The Social Security row is not one row and its quiet link is the loudest thing in it
Steps: retired couple, Pat and Lee without Lee's Social Security, family without Bo's, Sam without his.
Evidence: the sentence follows "Plan to a different age ›" with no space between the two paragraphs; "Sam won't get it" drops
to its own line, underlined, 4 to 8 px off the left edge of the text, with a wide gap above it; "Add it ›" is plain blue and
"won't get it" underlined blue side by side. In the amber version "Add it ›" drops to the second line. Sam, nothing saved,
gets the amber box although his headline cannot change. (`shots2/Z-rc-ss.png`, `shots2/Z-fam-ss.png`, `shots2/Z-sam-ss.png`.)
"Add it ›" opens Social Security with the other person's part open (Ana's, when Bo's is missing), as the old button did.
Fix: its own paragraph with the usual gap; sentence and "Add it ›" on the first line, "Bo won't get it" as a muted link with
no underline on the second, both starting at the text's left edge; amber only when the headline would change.

### c1-P11 (2) The picture has no words, and Ruth's reads "20462049"
Steps: any household with an answer; Ruth at 390 and 320.
Evidence: nothing visible says what the line is (only the screen-reader label does): a person sees "500k, 1M, 1.5M" and a
line. Ruth's last two year labels touch: "20462049" (the old chart did the same, inside a fold; it is now on the first
screen). The chart's words stay 11 px at Largest text and render about 10 px tall at 320.
(`shots2/A-ruth-retirement_projection-320.png`, `log-chart-wt.txt`, `log-chart-base.txt`.)
Fix: a short caption ("Your savings, year by year, in today's dollars"); drop the next-to-last year when it is closer to the
last than a label is wide.

### c1-P12 (2) The Keep row sits flush on the filled button
Steps: any try.
Evidence: 0 px between "Keep 62 / Back to my plan" and "Check the numbers behind this ↓"; for Ruth the two outlined buttons
wrap and three buttons stack. On Sam's page the tap box of "I do have some: add it ›" overlaps "Start saving ›" by 12 px.
(`shots2/WB-patLee-07.png`, `shots2/WA-ruth-03.png`, `log-walkB-patLee.txt` "keepToFilled":0.)
Fix: 12 px above the filled button; shorten "Back to my plan" to "Cancel the try" if that keeps the pair on one line.

### c1-P13 (2) After Keep the change is told three times, and after Undo the card says "You changed"
Steps: any Keep; then Undo.
Evidence: under the headline a bold "If markets do as well as average, before your change: lasts to the end (age 97), about
$1,128,000 left in today's dollars. Now: ... about $580,000 left ...", then "You changed ...", then the sentence, then the
green note with the same news: eight to ten money figures in the card. After Undo: "You changed spending in retirement ($3,050 a
month → $2,550 a month) and when Pat stops work (62 → 65)." (`shots2/WA-ruth-04-FULL.png`, `log-walkA-patLee.txt`.)
Fix: while the green note is on the card, leave the bold before-and-now paragraph and "You changed" out; never after an Undo.

### c1-P14 (2) "Same year" does not make it the same year; "Yours: 64" is not theirs
Steps: Pat and Lee: "62", "Different years", Lee "67", "Same year". Family: "62", "Different years".
Evidence: after "Same year" Lee's row is hidden but the try is still "Pat stops in 2027 (62), Lee in 2034 (67)" and the link
again offers "Different years". Bo's row shows a ticked chip "Yours: 64" for the figure the page chose. A spending-only try
shows the ages line "Pat stops in 2030 (65), Lee in 2032 (65). Different years". (`log-walkB-patLee.txt` steps 10-11.)
Fix: "Same year" re-aligns the partner and says so; label the page's own figure "64 (same year)"; no ages line on a
spending try.

### c1-P15 (2) Words
- "Health insurance is counted separately (about $90 to $2,730 a month before 65)." -> "Health insurance before 65 is
  counted separately: up to about $2,730 a month."
- Retirement settings help: "$2,550, what you spend today: about $2,550 a month ($30,600 a year). Today's dollars, before
  health insurance (the plan adds it); leave blank to use today's expenses. A loan payment in this figure still stops when
  the loan is paid off, whatever you type" (45 words, the figure twice) -> "Blank means what you spend today: about $2,550
  a month ($30,600 a year), before health insurance."
- Row status "2 guesses, 2 missing" where the fold tags the same things "Not counted" and other households read "1 not
  counted"; it also wraps the row title ("What this answer rests / on": 44 -> 57 px at 390, 98 -> 155 px at 320 Largest).
  -> one word ("not counted"), status on its own line when it does not fit.
- "As now" beside "65 (now)" -> "$7,000 (now)". "Spend a month" reads as "spend one month" -> "Spend each month".

### c1-P16 (2) Focus is dropped after every chip tap
Steps: tap any chip; read `document.activeElement`.
Evidence: focus is on the page body after "62", "Different years" and "+$500" (the chips are redrawn); a keyboard or screen
reader user starts again from the top. (`log-walkA-patLee.txt`, "focus=null".)
Fix: put focus back on the chip that was tapped after the redraw.

### c1-P17 (1) Months on the first view, years in the fold
Evidence: the sentence says "$5,600 a month"; the tile in "4 more numbers" says "$67,900 ... a year" (5,600 x 12 is 67,200).
Fix: the tile reads "$5,600 a month ($67,900 a year)".

### c1-P18 (1) Small things
- Two looks for a chosen chip on one page: the card's chips (light, ticked) and Retirement settings' ("Stays the same",
  solid blue).
- Sam picks "$200 a month", taps "Start saving ›" and lands on an empty form: the figure is not carried.

## Not this change (seen in both old and new)

- At 320 px with Largest text the page is 349 px wide (the shell's top bar).
- "Add it ›" / "Add Social Security" opens Social Security with the first person's part open, not the missing person's.
- With Retirement settings open there are two filled buttons.
