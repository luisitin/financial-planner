# a1 critic: the person on a phone

The numbers drawn (F-024): Net worth, Debts, Expenses, Goals. Old app = `uxb/ua/base` (43cb4f0), new = `uxb/ua/a1/wt`
(5 commits, 6f804c0..562f404). Both served side by side (ports 9910 and 9911, stopped), phone emulation, sandbox only.
Scripts, measurements and 279 screenshots: `uxb/ua/a1/crit-person/` (`shots/`, `b1`..`b10.mjs`, `b*.json`).

## Verdict

Better on three pages, mixed on one. Nothing is wrong with money, nothing is lost, nothing scrolls sideways.
No finding is above severity 3. Four findings are severity 3 and should be fixed before this lands: one on Net worth,
one on Expenses, two on Debts in the case of a debt whose payment does not cover its interest.

| Brief item | Before -> after, for a layperson | Verdict |
|---|---|---|
| (b) Net worth | "+$1,500 since 11/1/2026" -> "+$1,500 since 11/1/2026 (+0.5%)" and a small rising line; the six dated totals with their six red Remove buttons fold into "Saved totals 6" | plainly better, with P1 |
| (c) Debts | nothing drawn -> one quiet row "When each debt ends · all by Jul 2030"; open: a bar per debt, month on the right, "2 years 9 months from now; 4 years 7 months without your payoff plan" | plainly better; the best of the four |
| (d) Expenses | no picture (or the old bars by kind) -> a bar under every bill, and one two-tone bar under the two tiles | mixed: the bill bars are about the same as before, the two-tone bar is worse than nothing at 320 px (P2, P6) |
| (e) Goals | a bar per goal already -> the same bars, green once reached, none for a goal with no amount, a sliver for $150 of $80,000, one more bar in "Saved so far" | slightly better, no finding |
| (a) helper | every picture has role img and words; none drawn with under two points; labels read "$•••" with amounts hidden; dark and Largest keep them whole | fine |

## What I did

Households (all invented): the family Ana and Bo (one saved total); the same with six saved totals; Riley, a renter with
four debts (and with two saved totals below zero); Jordan and Sam from Get started; the retired couple; the blank plan
(nearly empty). Edge plans built from them: level, falling, tiny, zero-crossing and 36-point histories; a card paying $50
against $109 of monthly interest; two such cards; a loan with no rate yet; one debt; goals reached, over-reached, with no
amount, with nothing saved; two bills of one kind; guesses added.

Each of the four pages, old and new, at 390 px; then 320 px, dark, Largest text and amounts hidden; 390 px Largest;
one look at 1280 px. Walks on the new app: save today's totals, open "Saved totals", reload, remove a total, away and Back;
open "When each debt ends", reload, to the payoff plan and Back, edit a debt and save; add our guesses on Expenses.

## The changed screens, whole

- First view still simple: yes. Words on screen, family, old -> new: Net worth 228 -> 223 (278 -> 223 with six totals),
  Debts 210 -> 191, Expenses 359 -> 359, Goals 190 -> 190. Empty and one-debt households see exactly the old pages.
- Where the eye lands: the Net worth figure, then its sentence, then the line. Good. On Expenses the eye is pulled to a
  loose blue bar between two sections (P2).
- Plain words: yes, with two sentences to change (P3, P5).
- Next step and way back: unchanged; every page still ends on "Continue your plan".
- Saves confirm where the eye is: "Today's totals saved..." in view under the button; "The totals of 1/1/2026 are removed."
  as the bottom note in view (the card's own green line is above the screen, as it was in the old app); "Saved Visa card."
  in view, and the open row redraws with the new months.
- Sideways scroll: none, in any of 120 measured screens.
- Taps: both new rows are 328 x 44; the census found no small target on any changed page.
- One filled button: unchanged on every page (Save today's totals; See my payoff plan).
- Back and reload: an opened row is still open after reload and after Back, at the same scroll (550 px in the walk).
  Opening and closing does not change the plan (the stored plan compared byte for byte).
- Dark, Largest, amounts hidden: all pictures keep their shape; "(+0.5%)" stays when amounts are dots, as the hide rule says.
- Tests on named files: 213 of 213 (the helper and the four modules); first-view, more, modules, wording, static-host
  435 pass, 0 fail (12 older to-dos of another lane); `npm run -s check` OK; leak guard OK. Worktree left clean.

## Findings

### a1-P1 (3) Net worth: the line and the sentence above it cover different stretches of time, and nothing on screen says so
- Steps: the family with six saved totals (1/1, 3/1, 5/1, 7/1, 9/1, 11/1/2026), Net worth, 390 px.
- Seen: "+$1,500 since 11/1/2026 (+0.5%)" and, right under it, a line that climbs the full height of the picture. The line
  is the whole year (its spoken words: "from $257,000 on 1/1/2026 to $287,100 today", which is +11.7%). A person reads a
  steep climb as the picture of "+0.5%". With 36 totals: "+$13,100 since 11/1/2026 (+4.8%)" over a line from 12/1/2023.
  Only a screen reader is told where the line starts.
- Evidence: `shots/nw-familyHist-new-390-fv.png`, `shots/m-nw-edges.png`, `b4.json`.
- Fix: two small muted words under the ends of the line, as page text, not inside the picture: the first date on the left
  ("1/1/2026"), "today" on the right. They are dates, so "Hide amounts" leaves them, and they grow with the text size.

### a1-P2 (3) Expenses: the two-tone bar under the two tiles has no key, reads as a progress bar, and at 320 px sits under "Could be cut" alone
- Steps: the family, Expenses. At 390 px, then 320 px.
- Seen at 390: a bar on the page background between the tiles and the "Expenses" card, in no card, with no words. The
  tiles are half and half; the dark part is 82% (65% for the retired couple with guesses added), so it runs under most of
  the right-hand tile "Could be cut". It looks like the app's own progress bar at 82%.
- Seen at 320: the tiles stack (measured: both at x 14, y 536 and y 645; side by side down to 344 px) and the bar lies
  under the second one, "Could be cut $1,058", 82% full. Left and right no longer mean anything.
- Evidence: `shots/m-exp320.png`, `shots/c-exp-family-new-top.png`, `shots/m-exp-guess.png`, `b8.json`.
- Fix: a bar inside each tile, that tile's own share of the month ("82% of your month", "18% of your month" as the spoken
  words), the way Goals puts its bar inside "Saved so far". It reads the same stacked.

### a1-P3 (3) Debts: the shut row says "all by Oct 2031" right under the page's warning that a card "never pays off"
- Steps: Riley with the Visa card's payment set to $50 (interest is about $109 a month). Debts, 390 px.
- Seen, top to bottom: "Visa card: the payment does not even cover the interest, so it never pays off. Raise the payment.";
  the row "$50 a month · never pays off at this payment"; then "When each debt ends · all by Oct 2031". The calm line
  answers the alarm with the opposite. The truth (it ends only because other payments move onto it) is inside the row.
- Evidence: `shots/m-debts-never.png`, `shots/debts-open-never-new-390-fv.png`, `b6.json`.
- Fix: for a debt that ends only on the plan, the status says so: "1 only on your plan" (19 characters).

### a1-P4 (3) Debts, same household, row open: the longest debt has the shorter blue bar
- Seen: Mastercard "4 years 7 months from now", blue to 93% of the width. Visa card "4 years 11 months from now", blue to
  87% and then a red end. The intro says "The longer the bar, the longer it takes"; the blue of the later debt stops
  before the blue of the earlier one.
- Evidence: `shots/debts-open-never-new-390-fv.png`; measured fills in `b6.json` ("86.96% accent ; 13.04% bad" against "93.2% accent").
- Fix: when a bar has a red end, draw every bar on the scale that leaves room for it (longest plus the red cap), so each
  blue length is still its months.

### a1-P5 (2) Debts: "The lighter end of a bar is the time your payoff plan saves" does not match the picture in two cases
- Dark mode (Riley, row open): the saved end is the darker, dimmer one; the bright end is the plan's time.
- The household of P3: the sentence is shown, and no bar has a lighter end (three plain bars and one with a red end).
- Evidence: `shots/debts-open-riley-new-390-dark-fv.png`, `shots/debts-open-never-new-390-fv.png`.
- Fix: "The faded end of a bar is the time your payoff plan saves.", said only when some bar has one.

### a1-P6 (2) Expenses: the bar under each bill has no figure and no key, and looks like the Goals progress bar
- Steps: the family (one bill per kind), Expenses; then the same with a second grocery bill, so "Where it goes" shows.
- Seen: 12 bars under 12 bills, nine of them slivers of 1% to 8%; the page is 119 px longer (79 px for Jordan). The same
  bar in "Where it goes" has "a month · 33%" beside it; under a bill it has nothing, so a person can take it for "how
  much of this bill is paid". The list is already sorted by amount, so only the mortgage's bar says something new.
- Evidence: `shots/exp-family-new-390-full.png` against `shots/exp-family-old-390-full.png`, `shots/m-exp-shared.png`.
- Fix: write the share where "Where it goes" writes it ("a month · 34%"), so both states of the page read alike.

### a1-P7 (2) Net worth: a percent that is mostly newly added accounts reads as growth
- Steps: a plan with $19,000 saved on 9/1/2026 and $118,700 today (accounts added since). Net worth.
- Seen: "+$99,700 since 9/1/2026 (+524.7%)". The old app said the dollars only. The percent is hidden from 1,000% up.
- Evidence: `b8.json` ("nw guessed new").
- Fix: leave the percent out above 100%; the dollar change still says it.

### a1-P8 (2) Net worth, Over time: the shut row says only "6"; the date of the last save is gone from under the button
- Seen: old, right under "Save today's totals": "11/1/2026 $285,600". New: "Saved totals 6". A person deciding whether
  to save this month has to scroll to the top or open the row.
- Evidence: `shots/c-nw-familyHist-old-overtime.png`, `shots/c-nw-familyHist-new-overtime.png`.
- Fix: status "6, last 11/1/2026" (17 characters).

### a1-P9 (1) Net worth: the taller tile leaves the lower half of "You own" blank
- Seen at 390 px: the Net worth tile grows by the line; its neighbour stretches to match with nothing in it, and the
  Accounts card starts 43 px lower. Cosmetic.
- Evidence: `shots/nw-family-new-390-fv.png` against `shots/nw-family-old-390-fv.png`.

## Checked and fine

- Net worth: level history ("No change since 9/1/2026", a level line); a fall (the line falls, percent "-10.8%" is right);
  a $120 change (line nearly level, no percent); below zero (no percent, line rises); crossing zero (dashed zero line);
  36 points at 390 and six at 320; no history or one point saved today: no line. Dashboard and Net worth say the same change.
- Debts: one debt, and two debts that both never end: no row, page as before. A loan with no rate: "4 of 5 have a date",
  "not known yet", "Add its rate and payment above." Months and dates agree with the rows above (checked by hand for Riley).
- Goals: reached and over-reached green, no amount no bar, $0 of $500 an empty track, 320, dark, Largest, hidden.
- Expenses: our guesses draw grey beside "Our guess for now"; never both sets of bars; a tap on a bar opens the bill.
