# Annual review pack  (`reports/annual-review`)

**Status:** usable (phase 9)
**Purpose:** The year in one pack: net worth from start to end, the money in and out, where it went, the months you reviewed and their notes, the goals, and what next year holds.

## Inputs
`reviews` (Monthly review), `netWorthHistory`, `transactions` (through Income statement and Where the money goes), Goals, Plan health score, Life timeline, Next best action. Params: `today`, `year` (default `defaultYear`: last year in January and February, else this year so far). Writes nothing. `heavy: true` (the health score runs the stress tests).

## Outputs
`{ ready, missing, year, today, partial, reviews, netWorth, money, categories, goals, health, ahead }`.

## The pack
An opening (the net-worth change, money in and out with the share kept, months reviewed, the health score), net worth (from the last point saved before the year, or the year's first, to its last; a chart from three points), money in and out by month from the bank files and the year's spending by category (the top ten), the months reviewed with their notes, goals reached and open, and what next year holds (the timeline's moments dated next year, the next steps from Next best action and the health score's biggest gains). Prints through `../report-kit.js`.

## Net worth through the year (2026-11-02, round 4)
The year so far ends at today's balances (balance/net-worth `compute`, the Dashboard's figure), dated today and labelled
"Today": "from $257,000 on January 1, 2026 to $287,100 today: up $30,100". It used to end at the last saved total, which
for most people (who never press "Save today's totals") was the start point itself: "up $0". The start is the last total
saved before the year, else the year's first. A year that is over ends at its last saved total and says when that was if
it is not from December (`lastSaved`). With no saved total at all, the review gives today's figure and no change.

## A card whose file is missing (2026-11-02)
The money in and out comes from the Income statement and where it went from Where the money goes, so a card with no lines
of its own that money went to (Transactions > Ledger `missingCardFiles`) counts here as its payments, the line "Visa card,
details not imported yet", the same as on those pages. `money.cards` is that part of what went out; the opening says "$8,681
of what went out was paid to a card whose own file isn't in, so it counts as one line until that file is imported." The
sample family's year: out $26,132 (was $17,450), 41% kept (was 61%).
Review (2026-11-02): `money.cardMonths: [{ cardId, name, total, months }]` (from the Income statement's `rows[].cardsBy`), so
the opening names the card and the months: after the Visa's file is in from August, "$640 of what went out in July went to
the Visa card; its July file isn't in, so it counts as one line until you import it." (several months: "from July to October
... its files for those months aren't in").

## Re-check (2026-11-02)
- `cardMonths[].first`: the card's first line ever (null with none). When every month a card stood in for is on or before
  that line's month, the page says the payments went to it "before its file starts on 8/20; it counts as one line a month
  until you import the days before" (it said "its files for those months aren't in" of an August whose file is in from the
  20th). Under the re-check's rule 2 a payment stands in only for a month the card has no lines in, or before its first line,
  so a September whose file misses 9/11 to 9/19 no longer counts its autopay on top: the Visa file 8/1 to 10/10 gives a year
  of $20,220.47 out with only July's $640.22 standing in (it was $22,830.77 with $3,250.52).
- `money.gaps: [{ why, yms }]`: the Income statement's `missing` reasons for the year's months, grouped. The page adds "Chase
  checking has no lines from 7/31 to 8/2, so July and August leave out what happened then." (up to two).
- Re-check 4 (2026-11-02): `money.gaps[].unsure` marks a month left out because a payment went to one of two cards and
  neither file is in; the page says the sentence ("$2,610 went to one of your Chase cards in October; bring in the card files
  to see what it bought"). Such a payment is in no card's total: Freedom and Sapphire at Chase on plan3 give $17,450.25 out
  (the lines alone), not $26,131.54. Money out and kept are the Income statement's and the Ledger's (plan3: $44,234 in,
  $26,131.54 out, $18,102.46 kept on all three; Ledger test "pages 3"). A Discover savings transfer is never the Discover
  card's: $26,131.54 out, $8,681.29 to the card.

## Savings against your earlier plan (gap design #35, 2026-11-14)
`compute()` adds `path` (the result of `against(plan, today)` in `modules/balance/net-worth/path.js`, where the formulas
are) when Net worth has kept a path at least six months old, and only for the year a review of today is about (the year so
far, or in January and February the year just ended). The key is absent otherwise, so a plan with no kept path gives the
output of before, byte for byte (tested here and over every household in Net worth's module test). The sheet then has one
section, "Savings against your earlier plan": the sentence of the case ("Your savings are $12,400 ahead of where last
November's plan put them, about 3 months of your usual saving."), followed in the same paragraph by "This is savings only:
a home or a car is not counted, so it can move differently from the net worth above." (the Net worth section just above can
be up while savings are behind); where that plan put the savings by today, the savings today, and a line saying both are
in today's dollars and what counts as savings. When the oldest counted balance is more than a month old, one more line says
the comparison is about the balances on file and from which day, and the figure is labelled "Your savings on file".

## Tests
`module.test.mjs`: the default year; the net-worth start from the point before the year, the year's reviews, next year's moments; the bank files' months and category shares. The sample family's Visa: `money.cards` = $640.22 + $2,450.22 + $2,980.55 + $2,610.30, the same in where it went, which adds up to what went out (2026-11-02). Re-check: finding 2 ($20,220.47 with $640.22 standing in; the file with a gap, $20,580.47), the year's gaps on plan3 and with a Visa file from 8/20 (July and August, $3,090.44, first line 8/20). Re-check 4: money 2 (a Discover savings transfer: $26,131.54, $8,681.29) and money 4 ($17,450.25, the four months' sentences).

## Ideas / not yet
- Last year's pack frozen and kept (so a later edit does not rewrite history); the year's tax return beside the estimate; investment returns for the year (Performance).

## Review 2026-11-06
- **Every report finishes (fix round 6).** The page draws its compute's answer through `settleReport` (report-kit): a
  compute that failed (the shell's `{ error }`), a drawing that throws or a remote call that rejects shows "The year in review
  could not be put together from this plan: something in it stopped the figures being worked out. Check the birth dates
  and the ages on the People page, then reload the page." in place of the loading line. A scan of all 1,406 qa households
  and the fixtures found no other report that hung; for the four "older than 120" households (born 1900) this page's
  compute fails inside the retirement projection, and the page read "The review needs .". Test: reports/tax "every report finishes
  when its figures cannot be worked out (settleReport)".

## Our guesses, marked (smart guesses C8, 2026-11-14; tests `tests/guess-reports.test.mjs`)
A figure this report prints that rests on our guesses is marked "(our guess)", "(partly our guesses)" or "(our estimate)"
(`../guess-marks.js`, report-kit `marked`; the rules and words are in reports/plan-summary/README.md, "Our guesses, marked").
The compute's `ours` key (the export's "Our guesses" file) is there only while one is, so a plan with no guess is unchanged.

## Before there is anything to review (usability review 2026-11-26, p12-02)

With no account and no bank file the page is the reports' gate: (words since the fix round below) "Your year in review", "Your yearly review needs the
basics first: your accounts on the Net worth page." and one filled "Add what you own ›"; no year chips, no print button,
no score. While Plan health shows no score yet (`health.notYet`: "spending" or "parts", from the score's new `notYet`)
the opening says "The plan's health score: not yet (it needs what you spend)." instead of a number.

Fix round (c3 P18): one name on the screen, the page's title: the gate's heading is "Annual review pack" and its line "This
review needs the basics first: your accounts on the Net worth page."

## The answer first (usability review 2026-11-26, p12-04, p12-18)
Under the year chips, a card before the sheet (`section.card.accent.hero.ar-answer`, never printed): a headline, "The short
version" (one to four lines under 20 words), the bank files' caveats in one quiet line (`cardSay` + `gapSay`, and a finished
year's last saved date, the words the sheet's opening carries), then the one filled "Print or save as PDF" (`printSheet`; the
kit's own print row is removed). The words come from `reviewAnswer(d, { money, pct, longDate })` in `view.js`, from the
compute's own figures, nothing summed in the view:
- headline: `netWorth.change` with `netWorth.first.date` and `netWorth.last` ("Your net worth is up $30,100 since January 1,
  2026, to $287,100"; a finished year "In 2025 your net worth went up $X, to $Y"); else `money.rate` and `money.in` ("In 2026 so
  far you kept 41% of the $44,234 that came in"; `money.in` and `money.out` when the rate is unknown or below zero); else
  `netWorth.last` ("Your net worth today is $X", "You owe $X more than you own today"); else "Nothing from 2025 is in the plan yet".
  "(partly our guesses)" ends a net-worth headline when `ours` is set.
- lines: money in and out; `reviews.count` of the months so far ("0 of 11 months checked in on yet"); the goals open and
  reached; the plan's health in the sheet's sentence (`healthWords`); with no change, "Save your totals each month on Net worth
  and next year's review shows the change." At most four: the least needed is left to the sheet.
The sheet's opening paragraph stays for paper and is hidden on screen. The year chips only redraw the page (`ctx.redraw`):
opening a year writes nothing to the plan. Sections with nothing in them are left out of the sheet ("The months reviewed",
"Goals", "What <year> holds") and named in one line before the foot: "Not in this review yet: months you checked in on (the
Monthly check-in page walks through one in ten minutes), goals and next year's moments." With no goal reached, Goals lists the
open ones and then "None reached yet." With no total saved this year the opening says "No totals were saved on Net worth this
year: save one each month and next year's review will show the change."
Tests: `module.test.mjs` "the answer" and "opening a year writes nothing", `tests/up-p1-reports-statements-review.test.mjs`.

## No wait notes as steps, a months line that is a way on (usability review 2026-11-26, p12-09; tests `tests/va-a9-reports-true.test.mjs`)
- compute: a next step taken from a Plan health part not scored yet (`share === null` or status "unknown") carries `wait: true`
  (an addition; the step list is otherwise as before). Its detail is a wait note ("Scored as soon as the retirement part above
  is."), so the sheet's "What N holds" leaves `wait` steps out; with nothing left and no moments the section is not drawn and
  "next year's moments" is named in "Not in this review yet".
- The answer's months line: none yet reads "No month checked in on yet: the Monthly check-in takes ten minutes." (it read "0 of 12
  months checked in on yet."); otherwise "3 of 11 months checked in on.". The sheet's "N of M months were reviewed" stays.
- Older digests take `wait` back out with `tests/va-a9-words-back.mjs` (`a9Back`, and `a9StepsBack` inside
  `tests/health-score-words.mjs` `stepsBack`).
