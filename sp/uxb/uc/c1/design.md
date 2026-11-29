# uc/c1 Will the money last? (retirement/projection) -- design

Worktree: $SP/uxb/uc/c1/wt (detached at 0ab3d75). Base copy for before pictures: $SP/uxb/uc/base on port 9709.
Files: modules/retirement/projection/{view.js, compute.js (new pure helpers and words only), README.md, module.test.mjs},
modules/retirement/levers.js (rests-on words only), tests pinning the words, tests/uc-c1-money-lasts.test.mjs (new),
tests/uc-c1-invariance.test.mjs + .json (new), CHANGELOG.md.

Baseline: first view 156 words / 6 figures / 0 boxes / 0 tiles / 1 filled / 5 parts; empty 95/0/0/0/1/1 (not in known file:
under the answer budget 160/8). 314 tests in the 12 files that draw this view pass on base.

## Reproduced (before pictures, $SP/uxb/uc/c1/shots/before-*.png)
- patLee: "The money lasts" / 41-word sentence with $74,604 a year on top of health insurance, $30,600 (our estimate) / rests-on
  line (9 numbers ...) / filled button touching the next paragraph / bad-run line in years / "Retirement starts in 2030 (Pat at
  65); the plan runs to 2062. Change the age ›" / spending note. No picture. Deeper pages inside "5 more numbers".
- ruth: "Retirement starts in 2026 (nobody in the plan works now)"; "you plan to spend $30,600 (our estimate)".
- sam on the path: "We don't know yet" x3, filled "Add what you own ›".
- retiredCouple: Social Security card with its own filled button above the answer.

## What the person sees after (exact words)
1 Headline with the age (verdict core kept for "Before your change", so moving an age is not a "turned headline"):
  working: "The money lasts if you stop at 65" / "... if Pat stops at 62 and Lee at 60" (couple, years differ) /
  "... if Pat and Lee stop in 2031" never (always ages). "(our guess)" after it (small, muted) while the stopping adult has no
  typed retirementAge. tight: "It lasts, just, if you stop at 65"; short: "Runs out at 88 if you stop at 65"; bad-run turns:
  "It lasts in most cases, not all, if ..." / "Lasts in about 5 of 10 pretend futures if ...".
  nobody works: "Your money lasts past age 95" (couple: "Your money lasts until Ruth is 100"), "Runs short at 88"
  ("Runs short when Ruth is 88"). Line: "We plan to age 95 (the year 2049). Plan to a different age ›" (couple: "We plan until
  Pat is 97 and Lee 95 (the year 2062)."). No "Retirement starts in ... (nobody in the plan works now)".
2 One sentence in months: "You plan to spend about $2,550 a month. Even in a bad run of years your money could pay about $5,700
  a month." (retired: "You spend about $2,550 a month today. ..."; working with today's figure: "You plan to spend about $2,550
  a month, what you spend today."). Then the line chart at 120 px; the average-markets figure ("If markets do as well as
  average, it could pay about $6,200 a month ($74,600 a year).") and the chance line move into the fold "4 more numbers" with the
  four tiles. "This answer rests on ..." leaves the hero: status of "What this answer rests on" ("2 guesses, 2 missing" when
  both fit in 20 characters, else the more serious). Deeper pages: links() "More on this" at the foot ("Could you stop
  sooner?", "How likely is it to last?", "What matters most to the answer?", "How do two plans compare?", "What if history
  repeated?"; "Money before 59½" replaces "How do two plans compare?" when it applies: at most five). Filled button keeps
  "Check the numbers behind this ↓", margin-bottom 12 px.
3 Under the answer: "Stop work at" chips (60, 62, 65 (now), 67, Type my own) for the first working adult; with two working
  adults the reading under them "Both stop in 2031 (Pat 62, Lee 60)" and a quiet "Different years" that shows a second row for
  the partner. A tap redraws the headline, sentence and chart in place from compute() of a copy of the plan (nothing saved),
  with "Trying: Pat stops at 62. Nothing is saved." and outlined "Keep 62" + quiet "Back to my plan". Keep writes
  household.people[].retirementAge through ui.undoable and the next draw shows ui.notice("ok", "Saved: Pat stops at 62 and Lee
  at 60. Your retirement answer: ...", { undo }).
4 "Spend a month" chips: "As today ($2,550)", "+$500", "+$1,000", "Type my own": tried the same way; Keep writes through
  saveSpendingFigure. In Retirement settings the box shows today's figure as the gray preview ("$2,550, what you spend today")
  through the form kit's `guess`, and its help says it in months first ("about $2,550 a month ($30,600 a year)").
5 Undo: Retirement settings save, Things that will happen add/edit/goals, the left-over answers (save, still right, lower),
  "won't get Social Security" and the two Keeps go through ui.undoable and their green line carries the kit's Undo.
6 Nothing saved: headline "Nothing saved for retirement yet"; sentence from pure startWords/startSaving ("At 24 that is
  common. $100 a month from now would be about $X at 65 in today's dollars."), chips "$50 / $100 / $200 a month" redraw it;
  on the path (?guide=plan) no filled button (the shell's Next); off it filled "Start saving ›" to What you save for
  retirement; quiet "I do have some: add it ›" to Net worth.
7 Social Security not counted: drawn under the answer as one row "Sam's Social Security is not counted yet. Add it ›" and a
  quiet button "Sam won't get it" (saves guide.setup.ss[id] = "none" with Undo); amber (notice warn) only when the answer
  would change (lastsWithoutSs false), otherwise a plain small line. Other pages that draw ssNotice: not done (ss-notice.js is
  not mine).
8 roundShown(n): nearest $100 under $100,000, nearest $1,000 above, for projected figures on screen.
9 healthOnceWords: "Health insurance is counted separately (about $X a month before 65)." / "(Medicare, about $X a month from
  65)"; "on top of health insurance" dropped from this page's sentences and tiles.
10 levers.js: growth note for nobody working "Nobody can choose this. What you control is how much you spend."; "Check ›" ->
  "See where this comes from ›" (usual/guess) / "Change it ›" (yours). View intro: "The numbers behind this answer, and what
  changing one would do. "Usual figure" means we filled it in; you can make it yours. All in today's dollars." and the effect
  lines drop "(today's dollars)".
11 retired: "what you spend today" (item 2 sentence).

## Proof nothing else moved
- tests/uc-c1-invariance.test.mjs: compute() of retirement/projection with { today, showHealth, estimates } over every qa
  fixture plan, the 14 household bases, phone and round8 households and the empty plan: digests written from 0ab3d75 (base
  copy) and compared; plus levers leverList figures (rows value/short) unchanged except note/act labels.
- Trying never writes: test with a recording store: chips tapped, Back to my plan, no store.update.
- first-view counts before/after with qa/first-view-node.mjs.
