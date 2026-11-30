# uf / f3 design (claude-b, round 1: items 1 to 4)

Worktree: scratchpad/uxb/uf/f3/wt (detached at b6bfb65). Base copy for before pictures: scratchpad/uxb/uf/base on port 9799.
Reproduced on the base (shots/*-before-*.png, shots/before-text.json): all four are real.

## 1. Forecast counts a regular payment once, as Bills does (cashflow/forecast)
Now (family + bank file, the e2 recheck recipe, today 2026-11-30): Dec 1 "-$48 Streaming" (typed on Expenses), Dec 7
"-$15.99 Streamwell · from your bank", Dec 12 "-$39.00 Ironworks Gym · from your bank" (and the same each month). Bills
(cashflow/recurring billsOf with its `maybe` test) counts "Streaming" and leaves both found charges out ('Maybe part of
"Streaming" on Expenses'). Forecast pairs Tidewater Power with "Electric, water, gas" (by the word "water"), not these.
Will see: the same day list without the two found charges (Streaming $48 stays on the 1st, as Bills counts it). How this is
worked out says "2 of them are counted inside a line on Expenses, as Bills counts them".
Rule (the same pairing from the same function): Forecast asks recurring/compute's billsOf (with the `maybe` test, which moves
from recurring/view.js into recurring/compute.js as `mayHoldOf(plan, d)`, the view importing it: one function for both
pages). A found outgoing charge that billsOf leaves out (held: already a line on Expenses or a payment on Debts; maybe: may
be inside a line of its kind) is left out of the forecast when the line that holds it is counted there (not itself covered
by a bank charge) and the charge covers no typed line itself. Forecast's own word/amount cover stays as it is (so the power
bill keeps its pairing: Tidewater Power $62 on the 18th, "Electric, water, gas" not on the 1st).
Files: modules/cashflow/forecast/compute.js, view.js (how words), README; modules/cashflow/recurring/compute.js (additive
export mayHoldOf), recurring/view.js (uses it; one line). Figures move for the family: Dec 7, Dec 12, Jan 7, Jan 12, Feb 7,
Feb 12 lose $15.99 / $39.00; spending over 90 days -$164.97; lowest day and end +$54.99 a month.
Proof: tests/uf-f3-forecast.test.mjs (family + bank file: the exact days and totals; Bills and Forecast count the same
found charges), tests/uf-f3-invariance.test.mjs (forecast compute against digests written from b6bfb65 over every invented
household, with and without bank lines: every household without such a pair is byte-identical; the ones that move are
listed by name in the test, each with the reason). Recurring compute output unchanged (same invariance test).

## 2. Order of returns (retirement/sequence-risk, p8-seq-contradicts)
Now (retiredCouple): intro "Same average; very different endings." over "Worst years first $980,116" > "As it happened
$898,517" > "Best years first $887,834". patLee: 1,200,219 / 1,198,091 / 1,197,931.
Will see: h1 "Why the order of returns matters", then one lede from the page's own endings (view helper `orderSays(d)`):
- small (the three historical endings within 3% of the highest, none runs out): "For you, the order of good and bad years
  hardly changes where you end up: between $1,197,931 and $1,200,219 whichever order they come in. Order matters most for
  people who must take money out of savings while markets are down."
- notWorse (bad years first does not end below the real order): "For you, putting the bad years first does not lower where
  you end up: $980,116, against $898,517 in the order they really came. Order matters most for people who must take money
  out of savings while markets are down."
- matters: "For you, the same years with the bad ones first would leave $1,788,146, against $4,628,961 with the good ones
  first. Bad years early in retirement, while you take money out, hurt far more than the same years later." (a run that
  runs out says "would run out at 84").
The four runs, the years and averages, and the "sequence-of-returns" note move into one quiet part "The same years in four
orders" (more.js part, kind more, pinned title). Files: sequence-risk/view.js, README. Tests pinning: tests/sweep-x3.test.mjs
"Same years, three orders" (changed on purpose, listed). No compute change.

## 3. Longevity (retirement/longevity, p7-longevity-contradict)
Now (retiredCouple): "Plan for at least one of you being alive to about 100 (Ruth's age): that is when the chance drops
under 1 in 10." Ruth's card "96 1 in 10 reach / the plan runs to 100", Sam's "the plan runs to 90".
Will see: "Plan for the money to last until Ruth would be about 100, in 2054: by then the chance that either of you is
still alive is 1 in 10 or less." then "Your plan runs to 2054." (or "Your plan runs to 2049 now." with the button as before).
One adult: "Plan to about 95, in 2097: by then the chance of still being alive is 1 in 10 or less." + "Your plan runs to 95
(2097)." The cards' stat note "the plan runs to N" becomes "1 in 10 live this long" (the plan end is said once, at the top).
Files: longevity/view.js, README. compute.js unchanged (its `suggestion` string is no longer drawn; left for its readers).

## 4. Financial independence (retirement/fire, p7-fire-patlee-headline)
Now (patLee): "Pat could stop work now", a ~100 px blank band (the lede holds the long placeholder's height), "The household
would have about $556,100 at retirement in 2026 ...", an 80-word muted paragraph.
Will see: "Pat could stop work now, if Lee works until 65" (the title names who keeps working; "now" alone only when
nobody else is still working); lede "Stopping now, the money lasts even in a bad run of years."; line 2 "You would have
about $556,100 now, savings and investments together." (a later year: "when Pat stops in 2031, in today's dollars");
the muted line keeps only what is counted (Social Security, pensions); "Worked out year by year ..." moves into a "How this
is worked out" part. No blank band: the placeholder is as short as the answer (the waiting words are one line, the
average-market sentence is drawn only with the answer), and the held height is on the hero's text block, so nothing
below moves and no gap sits mid-card.
Files: fire/view.js, README. Tests pinning words: grep in fire/module.test.mjs, tests/left2-fix1, followups-leftover2,
odds-words (source checks), first-view-lib pins RULE_TITLE/LADDER_TITLE (kept).

## Proof nothing else moved
No compute.js in the diff except forecast (item 1, intended) and recurring (additive export only); invariance test over
every invented household for forecast + recurring + sequence-risk + longevity + fire computes against digests written
from b6bfb65. First-view counts before/after with qa/first-view-node.mjs.

# Round 2 (items 5 to 7)

## 5. Performance (investments/performance, p6-perf-headline)
Now (investor household): "+15.0% a year" while only Brokerage ($151,000 of $971,000) has two saved balances.
Will see: title "Brokerage: +15.0% a year" (several: "2 accounts: +5.0% a year"); lede first "Only Brokerage counts here: it
holds 16% of your investments." then the old lede. Every account counted: unchanged. Files: performance/words.js, view.js,
README. Tests pinning: module.test.mjs h1 /a year so far/ (kept true: all accounts measured there). Proof: no compute.js.

## 6. Rebalance (investments/rebalance, p6-rebalance-first-view)
Now: hero + two paragraphs + notice + "With new money first" card with the only filled button; trades two screens down.
Will see: "Time to rebalance" / "4 kinds of investment are off target. Moving $179,850 fixes it, all in accounts where a sale
costs no tax."; "The trades" records right under; then the notes; then one parts card: "I have new money to invest" (none
yet), "Try a trade", "How this is worked out"; Rules of thumb. Files: rebalance/view.js, README, module.test.mjs (states
filter). Proof: no compute.js; answerWords checked against compute for every household (tests/uf-f3-round2.test.mjs).

## 7. Goal prioritizer (goals/prioritizer, p5-prioritizer-on-time)
Now (family): no hero; tiles "For goals each month $4,834" / "Left over $1,548 every dated goal on time"; rows "needs $1,189
a month · gets $400 now" with green "on time (6/30/2027)".
Will see: "Every goal can arrive on time" / "All 4 get less than they need today; with the amounts below, all arrive on
time."; tiles "You can put toward goals" / "Left after every goal"; rows "behind today" (amber) · "on time with this amount
(6/30/2027)" (green); card "The amounts we suggest" with "Use these amounts" (kept); one quiet part "Set my own numbers"
(how the amounts are chosen + the money-for-goals box). Files: prioritizer/view.js, README, module.test.mjs (S11),
tests/first-view.known.json (15 -> 14). Tests pinning words: wording-review (help text kept), ue-e1 (green line kept).
Proof: no compute.js; answerOf and rowStates checked against compute for every household.
