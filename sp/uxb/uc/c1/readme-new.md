## The first view after the usability review of 2026-11-26 (track uc/c1)
What a person meets, top to bottom (`view.js`; the words are pure helpers in `compute.js`, tested in
`tests/uc-c1-money-lasts.test.mjs`; no figure changed: `tests/uc-c1-invariance.test.mjs` holds compute() and the lever rows to
commit 0ab3d75 for every invented household):
1. **The headline with the age it is about** (`stopWho`, `headWords`): "The money lasts if you stop at 65", "... if Pat stops at
   62 and Lee at 60", "Runs out at 88 if you stop at 65", "(our guess)" while the stopping adult's age is the plan's own 65 (no
   `retirementAge` typed). Nobody working: "Your money lasts past age 95" / "Your money lasts until Ruth is 100" / "Runs short
   at 88". The verdict's own words (the core) are what "Before your change" compares, so a new age is not a new verdict.
2. **One sentence in months** (`spendWords`, `badRunWords`): "You plan to spend about $2,550 a month, what you spend today. Even
   in a bad run of years your money could pay about $5,700 a month." When the bad-run figure is below the planned month the
   sentence warns: "In a bad run of years your money could pay only about $6,600 a month, $400 less than you plan." (the gap is
   the planned month as shown, to $10, less the bad-run month as shown, to $100, so a person who subtracts gets the same). A
   retired household: "You spend about $2,550 a month today." A short answer: the run-out year and the most it can pay a month.
3. **Health insurance said once** (`healthOnceWords`): "Health insurance is counted separately (about $470 a month before 65)."; a
   wide range (top more than 1.25 times the bottom) by its top: "(up to about $2,730 a month before 65)".
4. **The money over the years, small** (the line chart at 120 units tall, under the words "Your savings each year, in today's
   dollars"; charts.js leaves out a year label closer than 42 units to the last one) and **how long the plan runs in ages**
   (`planToWords`): "We plan to age 95 (the year 2049). Plan to a different age ›" (to Longevity).
5. **Social Security not counted yet**, its own row under the answer: "Sam's Social Security is not counted yet. Add it ›" on the
   first line and a quiet "Sam won't get it" under it (saves `guide.setup.ss[id] = "none"`, as ss-notice.js does, with Undo).
   Amber only when the headline would change with it (`lastsWithoutSs`; never under "Nothing saved for retirement yet"). Monte
   Carlo, How much to take out and Roth conversions still draw ss-notice.js.
6. **The one filled button** "Check the numbers behind this ↓", with 12 px above and under it, before the tries, so it is on the
   first screen of a couple at 390 px.
7. **"Stop work at" and "Spend each month"** chips: a try, never saved. A tap works out `compute()` on a copy of the plan and
   draws that answer in place of the real one ("Trying: ... Nothing is saved unless you keep it."). The try's headline is checked
   against bad years first, by the same rule as the page's own (`turnedHead`: under 6 in 10 "Lasts in about N of 10 pretend
   futures", under 9 in 10 "It lasts in most cases, not all"), with careful.js `whenWorked` on the key `carefulKey` uses, so a
   kept try has its answer at once and says the same headline. Right under the row tapped, one live line says the result, with
   the outlined "Keep ..." and "Back to my plan" under it; the tapped chip keeps the focus.
   Two adults still working: one row moves both only when the plan already has them stopping in the same year and the partner's
   age is our guess ("Both stop in 2027 (Pat 62, Lee 62). Different years"); otherwise each row moves only the person it names
   (the partner's own row one quiet tap away, "Change Lee's age too") and "Both in the same year" lines them up again. A
   "(now)" chip puts back the plan's own age (both, in the same-year reading). `stopChips`: 60, 62, 65, 67 and the plan's age
   after the person's age now; past 67 the three years after the plan's own. Keep names what it writes ("Keep 62" for one adult,
   "Keep Pat 62, Lee 60", "Keep $3,050 a month") and writes `household.people[].retirementAge` and `saveSpendingFigure` through
   `ui.undoable`; the next drawing's green line uses the headline's words ("Saved: Pat stops at 62. Now: the money lasts if ...
   About $9,400 less left at 97 than before, if markets do as well as average.") with Undo, and the hero's "before your change"
   lines stay out of that drawing. Spending is one quiet tap away for a household where someone works ("Try other spending");
   its chips are "As today" (or "$3,000 (now)" for a typed figure), "+$500", "+$1,000" and "Type my own" (an empty box with
   today's figure grey). The app's own presets stay readable with amounts hidden (`data-not-money`, core/look.js).
Then the card "What this answer rests on" (its line is `restsStatus`: "2 not counted", the tags' own word, else "2 we guessed",
"our guess", "6 numbers": one count, never over 20 characters), the parts ("4 more numbers": the average-markets answer "If
markets do as well as average, it could pay about $6,200 a month ($74,600 a year).", the chance at the plan's figure and the four
tiles, the bad-run one month first "$5,600 a month ($67,900 a year)"; "Things that will happen"; "How this is worked out"),
Retirement settings, and **"More on this"** at the foot (links(): "Could you stop sooner?", "How likely is it to last?", "What
matters most?", "How do two plans compare?" or "Money before 59½?", "What if history repeated?"; one shut row on the path).
