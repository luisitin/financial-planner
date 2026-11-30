# uf / f3: critic, the person on a phone

Worktree `uxb/uf/f3/wt` (8 commits on b6bfb65) against the read-only base `uxb/uf/base`. Both apps were served
(new on 9796, old on 9797, both stopped), opened as a phone in the sandbox with the kit, and read side by side.
Nothing in the worktree was edited (`git status` clean). All seven items are in the worktree, so all seven were judged.

Everything below is under `$SP/uxb/uf/f3/crit-person/`:
scripts (`cap1.mjs`, `cap2.mjs`, `walk*.mjs`, `sent.mjs`, `seqscan.mjs`, `prioscan.mjs`, `rebscan.mjs`), `logs/`, `shots/`
(first pass, 390 px), `shots/v/` (320 px, dark, Largest, amounts hidden), `shots/w/` (walks).

## Verdict

Not ready to land as it is. Four of the seven pages are plainly better for the household their reviewer used, but the
batch's own rule ("the first sentence is true to the page's own numbers for every invented household") is broken on
three of them, and one page (Order of returns) now tells 19 invented households something its own rows contradict.

| Item | Reviewer's household | Other households | Verdict |
|---|---|---|---|
| 1 Forecast | better (Streaming once) | renter, Sam with a bank file: all three charges gone | better in part; the two pages still disagree on electricity |
| 2 Order of returns | plainly better (retired couple, Pat and Lee, the family) | **worse**: 19 households whose savings run out get a false, broken sentence | fix before landing |
| 3 Longevity | plainly better | fine in all 17 shapes | better |
| 4 Financial independence | plainly better (no blank band, Lee named) | fine; small word slips | better, but the buttons now jump |
| 5 Performance | better title | only one household can show it | a little better |
| 6 Rebalance | plainly better | **new contradiction** when new money is enough | fix before landing |
| 7 Goal prioritizer | better | sentence against its rows in 3 cases | fix before landing |

What was checked and is fine: no sideways scroll and no tap target under 44 px on any changed page at 390 and 320 px,
light and dark, Largest text, amounts hidden, folds open (`logs/cap2-new.out`, 60 rows); every empty state reads exactly
as before (`logs/*-blank-*.txt`, `-sam-`, `-jordan-` identical old and new, Longevity's gray line aside); Bills is
unchanged word for word, fold included; reload keeps place, the open part and the saved figure on Rebalance and the
prioritizer; Back keeps typing ("777", "1,234"); the saves on Rebalance and the prioritizer confirm themselves in view,
in the answer's own words, with Undo that works; a bad amount ("abc") says "Type an amount in numbers, like 4,500."
with the thumb in the box; the builder's 80 tests pass (`logs/tests.log`).

## Before and after, item by item

1. **Forecast** (family with its bank file; `shots/cashflow_forecast-familyBank-{old,new}-full.png`). Better: "Streaming"
   is no longer followed by Streamwell on the 7th and Ironworks Gym on the 12th. The figures move exactly as the
   brief says: out $16,300 to $16,135, end $32,458 to $32,623, lowest $11,242 on December 12 to $11,297 on December 6.
   Family without a bank file and the empty plan: identical. Not plainly better as a whole: see P4 and P5.
2. **Order of returns** (`shots/retirement_sequence-risk-retiredCouple-{old,new}.png`). For the retired couple and Pat and
   Lee: plainly better; the sentence matches the rows and the first view is one sentence and one row. For anyone whose
   savings run out: worse than before (P1).
3. **Longevity** (`shots/retirement_longevity-patLee-{old,new}.png`). Plainly better: one age, one year, "1 in 10 or
   less" agrees with the 8% row, the plan's end once. The hero is 37 px taller (287 to 324).
4. **Financial independence** (`shots/retirement_fire-patLee-{old,new}.png`). Plainly better: the blank band is gone,
   the title names Lee, the 80-word paragraph is two lines and a quiet row.
5. **Performance** (`shots/investments_performance-full-{old,new}.png`). The title "Brokerage: +15.0% a year" is honest
   now. The rest of the page is as it was.
6. **Rebalance** (`shots/investments_rebalance-full-old.png`, `-new-full.png`). Plainly better with no new money: the
   answer, then the six trades, on the first screen; the optional box is a quiet row; the pills are gone.
7. **Goal prioritizer** (`shots/goals_prioritizer-family-{old,new}-full.png`). Better: "behind today" in amber before
   "on time with this amount" in green; after "Use these amounts" the page says "Your goals are on track".

## Findings

### f3-P1 (5) Order of returns: for a household whose savings run out, the first sentence is false and broken
Steps: open Order of returns as the invented household `09-near-retirement` (qa/households), 390 px.
New: "For you, putting the bad years first does not lower where you end up: run out at 77, against run out at 87 in the
order they really came. Order matters most for people who must take money out of savings while markets are down."
One tap down, its own rows: As it happened "runs out at 87", Worst years first "runs out at 77", Best years first
"$3,757,421". Old: "Same average; very different endings." over the same rows, in view. So the old page was true here
and the new one says the opposite.
Evidence: `shots/retirement_sequence-risk-a09-new-open-full.png`, `-a09-old.png`, `logs/walk5.out`. `seqscan.mjs` over
every invented household: 19 get "does not lower ... run out at A, against run out at B"; in 9 the bad years first run
out sooner (02 couple 71 against 75, 04 two parents 69/71, 05 69/70, 09 77/87, 12 high net worth 75/81, 14 77/91,
phone robin 78/84, early retiree 56/57, first required withdrawal 84/88) and in 7 of those the good years first never
run out ($0.4 to $6.3 million left). In the other 10 the real order and the bad years first run out in the same year
or a year apart (Maya: 66 and 66, good years first 67) and the page reassures instead of saying that the money runs out
(`shots/v/retirement_sequence-risk-a01-new-390dark-open-full.png`).
Cause: `orderSays` treats every run that runs out as the same ending, so "worst >= real" is true. The builder's test
compares ending balances only, so it passes.
Fix: order the runs by (lasts or not, age it runs out, what is left). Any run out: lead with it. "With the bad years
first your savings run out at 77; in the order they really came, at 87; with the good years first $3.76 million is
left. Bad years early hurt most." All the same age: "Your savings run out at about 66 whichever order the years come
in. The order is not what decides it: Will the money last? shows what would help." Add a test on the ages.

### f3-P2 (4) Rebalance: "nothing has to be sold", then a card "The trades" that starts with three sales
Steps: Rebalance as the invented investor plan; New money to invest; type 600000; Show what it buys; scroll to the top.
Hero: "New money alone puts you back on target ... Putting your $600,000 of new money into the kinds that are short
fixes it: nothing has to be sold." Directly under it: "The trades / Sell FXAIX $73,250 / Sell VTIAX $40,100 / Sell VNQ
$66,500 ...". What the new money buys (the real answer) is inside the fold. The old page listed the new-money buys
first and called the other list "The full rebalance", two screens down.
Evidence: `shots/w/rebal-new-4b-enough-top.png`, `shots/w/rebal-old-4-enough-full.png`, `logs/walk-rebal2.out`.
Fix: when new money is enough, "The trades" is the four buys with the new money; the full rebalance is not drawn (or
is one quiet row "Without the new money"). With some new money, say where it goes first, then the rest.

### f3-P3 (4) Goal prioritizer: the new sentence disagrees with its own rows in three cases
a. `13-in-crisis` (qa/households): "Your goal cannot arrive on time / There is not enough for all of them. With the
   amounts below, it arrives late." Tiles: "$0 You can put toward goals". Row: "behind today · nothing left for it,
   $0 a month". At $0 it never arrives; and "all of them" is one goal. `shots/goals_prioritizer-a13-new.png`.
b. The family with $2,000 a month for goals: "1 of 4 goals arrives on time and the rest arrive late", while two of the
   three rows say "nothing left for it, $0". `shots/goals_prioritizer-family-2000-new-full.png`.
c. The family with the Japan trip's date moved to last June: "Every goal can arrive on time ... all arrive on time",
   and under the list "Japan trip: its date has passed, with $6,800 still to go." With that as the only goal: "Your
   goals have no dates yet ... Give a goal a date", over an empty card "The amounts we suggest".
   `shots/goals_prioritizer-family-pastdue1-new-full.png`, `-pastdue-only-new-full.png`, `logs/walk6.out`.
Fix: count three outcomes (on time, late, nothing) and say each that is not zero ("1 arrives on time, 1 a month late,
2 get nothing"); one goal with nothing: "There is nothing left for it"; a passed date is said in the hero and never
under "every goal" or "no dates".

### f3-P4 (4, was there before, for the lead) Forecast and Bills still disagree for the family: electricity is $260 on one, $62 on the other
Steps: the family with its bank file; open Bills, then Forecast.
Bills counts "Electric, water, gas $260 a month" and calls Tidewater Power "Maybe part of 'Electric, water, gas'".
Forecast has no "Electric, water, gas" on December 1 and counts "-$62.00 Tidewater Power" on the 18th instead: $198 a
month less going out, $594 over the 90 days, on the page that answers "will I run short". The typed line is dropped
because "tidewater" contains the word "water". The builder kept this on purpose (README: the charge "stands for that
line"), so "the two pages cannot disagree" is not yet true for the brief's own household. Also Forecast's fold says "2
charges ... as on Bills" where Bills says "3 more charges your bank shows ($117 a month)".
Evidence: `shots/cashflow_forecast-familyBank-new-full.png`, `logs/cashflow_recurring-familyBank-new.txt`,
`logs/walk4.out`. Not changed here because the brief says a wrong compute goes to the lead.

### f3-P5 (3) Forecast: charges vanish without a word where the eye is, and the gym is treated as part of "Streaming"
- The only mention is inside the closed "How this is worked out", in a 100-word paragraph, with no names: "2 charges
  your bank shows may already be in lines on Expenses, so they are counted once, in those lines, as on Bills."
  `shots/w/forecast-familyBank-how.png`.
- Ironworks Gym $39 and Streamwell $15.99 are both taken as inside "Streaming" $48: together $54.99, more than the line.
- Bills still opens with "Next due: Streamwell, $15.99, in 7 days"; Forecast now shows nothing on December 7. Before,
  the two agreed on that day.
- Renter and Sam with a bank file lose all three charges ($351 over 90 days each; the renter's lowest point goes from
  -$1,815 to -$1,760, Sam's from -$405 to -$350): consistent with Bills, but said nowhere in view.
Fix: one quiet line under the day list: "Left out: Streamwell $15.99 and Ironworks Gym $39 a month, which may already
be in 'Streaming'. Settle them on Bills ›". Leave a charge out only up to the size of the line said to hold it.

### f3-P6 (3) Financial independence: the two buttons now jump when the answer arrives
Steps: open the page fresh as Pat and Lee and watch "Will the money last?".
New: the button sits at y 413 while "Working out when Pat could stop work..." shows, then moves to y 337 (76 px up)
when the answer lands, 0.15 s later here and 1.1 s later with the processor slowed six times. Investor plan: 433 to
389; the family: 439 to 446 (down, against the builder's own "only up"). Old: 539 and 539, no move. A thumb aimed at
the filled button lands on "What would change it". Layout shift 0.075 against 0.026.
This re-opens review round 1 N3 and goes against the design log's rule of 2026-11-26: while a figure is worked out the
sentence stands "at the height the filled sentence will take".
Evidence: `logs/walk3.out`, `logs/walk4.out` (FIRE lines).
Fix: keep the blank band gone another way: hold the waiting text at the usual answer's height (two title lines, one
line under), or draw the buttons only when the answer is in.

### f3-P7 (3) Goal prioritizer: the headline says what could be, not what is; the filled button left the first screen
"Every goal can arrive on time" is the big line while all four goals are behind today; the design log (2026-11-26, Pay
off debts) says a headline states what is true if nothing changes and the better way is the move under it. The filled
"Use these amounts" moved from y 782 to y 963 at 390 x 844, below the first screen.
Fix: "All 4 goals are behind today" / "These amounts get every one there on time, with $1,548 a month to spare." /
[Use these amounts] in the hero.

### f3-P8 (3) Longevity: the top now says the plan is two years short, and the one-tap fix is three screens down
Pat and Lee: "Plan for the money to last until ... 2064" / "Your plan runs to 2062 now." The button "Plan to 2064
instead of 2062" is at y 2267 of 2505, outlined, after two people's cards. Before, the sentence and the button stood
together at the bottom. `logs/walk3.out` (LONGEVITY lines), `shots/retirement_longevity-patLee-new.png`.
Fix: put the button in the hero, under "Your plan runs to 2062 now" (amber when short).

### f3-P9 (2) Order of returns: the title still says the opposite, and the sentence gives no reason
- "Why the order of returns matters" stands over "For you ... does not lower" and "hardly changes" (the log's rule: a
  title fits every household). Better: "Does the order of good and bad years matter for you?".
- The reviewer's reason is missing ("Your income pays your spending"); a retired couple reads "people who must take
  money out of savings" as themselves.
- The family: "the bad ones first would leave $1,788,146" beside a plan that ends at $871,107 on steady growth: reads
  as good news. Say the drop ("less than half"), and round ("about $1.8 million").

### f3-P10 (2) Rebalance: small things
- The blue line "$90,000 of holdings have no asset class yet and are left out" moved from above the answer to under the
  trades: the caveat now comes after the list it qualifies. "asset class" is jargon ("kind of investment").
- With some new money the hero says "the full rebalance below"; the card is called "The trades".
- "Buy Cash · Sam's 401(k) · pick a fund of this kind".

### f3-P11 (2) Goal prioritizer: small things
- "How the amounts are chosen: must-haves first..." is now inside "Set my own numbers"; nobody looks there for why.
  It belongs in "How this is worked out". The old fold's name, "How much for goals", said what it holds.
- With that part open there are two filled buttons on one screen ("Use these amounts" y 893, "Save" y 1334); the same
  batch outlined the optional save on Rebalance.
- One goal: "Your goals have no dates yet", "Short of what they need". Two goals: "the rest arrive late".

### f3-P12 (2) Financial independence: words
- "You would have about $556,100 now": they have it. "You have about $556,100 today."
- "Robin would have about $384,800 when Robin stops work in 2036"; "Stopping at 69, the household would have about
  $5,135,500 when Victoria stops work in 2043".
- ", with Lee working until 65" reads as a side note; it is the condition: "if Lee works until 65".
- The retired couple's gray paragraph is still 70 words (dividends, "a loan you made, a trust").

### f3-P13 (2) Performance: the same thing is said twice, and the rest was left
- Hero "Only Brokerage counts here: it holds 16% of your investments." and, right under, the blue "Sam's 401(k), Lee's
  IRA, Sam's Roth are left out". The hero grew from 26 to 37 words; at 320 px the first screen is these two blocks.
  One block: "Brokerage: +15.0% a year. That is 16% of your investments; the other 3 accounts need one more saved
  balance." with the button in it. "counts here" is odd: "is measured".
- The tiles still say "+15.0% Investments earned" without the account, "+15.1% You earned" repeats it, and the
  outlined button still touches the card below (0 px gap, old and new).

### f3-P14 (1) Longevity: a caption that repeats its label
"95 / 1 in 10 reach / one in ten live this long". Drop the caption or say "of people like Pat". On an empty plan the
gray line says "pick your health below" with nothing below.

## For the lead
- f3-P1's test gap: `tests/uf-f3-sentences.test.mjs` should compare the age a run runs out, not only what is left.
- f3-P4: the word match in Forecast's step 2 ("water" inside "tidewater") drops a $260 line for a $62 charge.
- A rule worth writing down: a sentence that counts outcomes names each one that is not zero.
