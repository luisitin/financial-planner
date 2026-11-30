# uf / f3 fix (claude-b): the critics' findings

Worktree scratchpad/uxb/uf/f3/wt on b6bfb65. Each fix folded into the commit of its page (fixup + autosquash); the
CHANGELOG line and body of each commit rewritten to say what is now built (subjects and the last three lines kept).
Scripts: s/ (seqscan.mjs, prio.mjs, moved.mjs, fc.mjs, fixshots.mjs, cl-filter.py, msg-filter.py). Pictures: shots/fix-*.png.

| id | verdict | what |
|---|---|---|
| f3-P1 (5) | fixed | Reproduced with crit-person/seqscan.mjs: 19 households read "does not lower ... run out at 77, against run out at 87". `orderSays` now ranks runs by `rankOf` (lasts > runs out; later age better; then what is left) with five cases: sameOut (all run out within 2 years: "Your savings run out at about 66 whichever order ... The order is not what decides it: Will the money last? shows what would help."), someOut (each order's ending with its age: 09 "With the bad years first, your savings run out at 77; in the order they really came, at 87; with the good years first, about $3.8 million is left. Bad years early, while you take money out, hurt most."), small, notWorse (only when every run lasts), matters. Test: tests/uf-f3-sentences.test.mjs checks every age in the sentence is a run's failAge, every run that runs out is said, "hurt" only when bad years first rank lowest, all five cases seen. |
| f3-P9 (2) | fixed | Title "Does the order of good and bad years matter?" (all three states); amounts rounded ("about $1.8 million"); the family leads with the drop ("you end with less than half as much: about $1.8 million, against about $4.6 million with the good years first"). The reviewer's reason "your income pays your spending" is NOT said: it is false for these households (the retired couple takes $615,912 out over 29 years, s/wd.mjs: every household withdraws); notWorse says instead "Bad years early hurt most when what you take out each year is large next to your savings." |
| f3-P8 (3) | fixed | The filled "Plan to 2064 instead of 2062" stands in the first card right under "Your plan runs to 2062 now, 2 years short of that." ("past that" when longer); one adult the same with ages; cards keep only "Change ages on People". Not coloured amber (no amber text class in base.css; no new global CSS): the gap is said in words. Test in uf-f3-sentences. |
| f3-P14 (1) | fixed | The "1 in 10 reach" tile has no caption; "pick your health below" only when a person is listed. |
| f3-P6 (3) | fixed | While the careful answer is worked out only the title and sentence are drawn; the lines under them, both buttons and the quiet rows are appended once the answer lands (`showRest`), so nothing a thumb aims at moves and no band is held. Measured in the browser (fix-text.json fireYs). module.test N3 rewritten: no button and no row while waiting, one filled button after. |
| f3-P12 (2) | fixed | "Pat could stop work now if Lee works until 65" (condition); "You have about $556,100 today, savings and investments together."; later stop "Robin would have about $384,800 by 2036, in today's dollars."; what is not counted (dividends, a loan you made, a trust) and the spending-rule note moved into How this is worked out. |
| f3-P13 (2) | fixed | One block in the hero: "Only Brokerage is measured: it holds 16% of your investments; your other 3 accounts need one more saved balance." with "Save today's totals on Net worth" inside it; the repeating notice is not drawn; tile "Brokerage earned"; "You earned" only when a point or more apart; a lone button keeps a 1em gap. |
| f3-P2 (4) | fixed | With enough new money "The trades" lists what it buys ("with your new money"); the full rebalance is a closed row "Without the new money". With some new money the hero says "the trades below move $X". Test with newMoney 600000. |
| f3-P10 (2) | fixed | compute's notes are drawn before the trades, in plain words (`plainNote`: "have no kind of investment picked yet ... pick one for each on Holdings"); cash row "Keep as cash · from what the sales free up". |
| f3-G2 (2) | left (judgement, for the lead) | Rebalance keeps no filled button on its answer: nothing on it is done in the app (the trades are made at the bank), the optional box is outlined, and Next is drawn by the shell, which this track may not change. Written in design-log.md item 6 for the lead to accept or overrule. |
| f3-P3 (4) | fixed | `answerOf(d, money)` counts on time / late / nothing and names each non-zero ("With the amounts below, 1 arrives on time, 1 arrives late and 2 get nothing."); one goal at $0: "Your goal cannot arrive on time / There is nothing left for it."; a passed date is the title ("Japan trip's date has passed") and first sentence, never "every goal" or "no dates"; singular words for one goal. Test: the critic's three cases + every household (sayTrue). |
| f3-P7 (3) | fixed | Title says today ("All 4 goals are behind today"), sentence the move ("These amounts get every one there on time."; the $1,548 left over stays in its tile: saying it in the sentence raised the first-view figures 14 -> 15, which may only go down), filled "Use these amounts" in the hero. A passed date: title "Japan trip's date has passed", sentence "$6,800 is still to go for it: give it a new date on Goals, ...". |
| f3-P11 (2) | fixed | How the amounts are chosen is its own "How this is worked out" row; the own part's Save is outlined; "Both goals", "Short of what it needs". |
| f3-P5 (3) | fixed, in part | One quiet line under the day list names what is left out and the line said to hold it, with "Settle them on Bills ›"; Bills' "Next due" names only a bill Bills counts. Not done: "leave a charge out only up to the size of the line" — it would make Forecast disagree with Bills again (the brief's rule: same pairing, same function); left for the lead with G1. |
| f3-G1 (3) | fixed (said) / for the lead | The movement is real and intended by the shared pairing: every household with such a pair (33 plans, list from s/moved.mjs) and cardGapPlan (spending $22,885.30 -> $16,147.90, lowest $15,255 Dec 10 -> $15,700 today). Now said in the forecast README and the CHANGELOG line. For the lead: whether a typed line smaller than the bank's charges of its kind should hold them all (Groceries $953 beside about $1,916 of Kroger), decided for both pages at once. |
| f3-P4 (4) | left, for the lead | Real and pre-existing: step 2's word match finds "water" inside "Tidewater", so Tidewater Power $62 stands for "Electric, water, gas" $260 on Forecast while Bills counts $260. A compute change outside the brief's pairing; evidence in forecast README and design-log.md item 1. |
| f3-G3 (1) | not a problem | fire 2 -> 3 parts and sequence-risk 0 -> 1 are the new "How this is worked out" rows; the known-counts file only went down. Prioritizer gains a "how" row (2 parts); see checks for the counts. |

## For the lead
- f3-P4 word match (forecast step 2, "water" in "tidewater") and the G1 question (a typed line smaller than the bank charges it is said to hold) — decide for Bills and Forecast together.
- G2: Rebalance has no filled button on its answer (judgement logged in design-log.md item 6).
- DESIGN_LOG entries: design-log.md (kept true to what is built).

## Checks (final tree)
- Changed modules + every importer + first-view shards + more, modules, static-host, wording*, uf-f3-* and the invariance
  tests (60 files, s/runlist.txt, s/fix-tests.log): 14485 tests, 14470 pass, 14 todo (claude-a's lane and two pre-existing
  subscriptions hand-overs), 1 fail (goals/prioritizer first-view: figures 15 > 14 and S7) -> fixed (figure out of the
  sentence; both quiet rows hold 40+ words), then prioritizer module + uf-f3-round2 + first-view shards + ue-e1 + wording-review
  again: 198 pass, 0 fail. qa/first-view-node.mjs on the 7 pages: no structure finding; prioritizer 152 words / 14 figures.
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.
- Phone (s/fixshots.mjs, port 9791, stopped): 8 pages x households at 390 light and 320 dark; no sideways scroll on any
  (scrollWidth = width); one filled button or none per first view; Financial independence: the filled button appears once
  (family at y 446 when the answer lands, nothing drawn under the sentence before), Pat and Lee y 337. Read: shots/top/*.

## Final commits (oldest first)
b4e7175 Forecast, 920d222 Order of returns, 989a399 Longevity, 29ddbf5 Financial independence, 1ed5312 Performance,
7d74ac8 Rebalance, f3db0d8 Goal prioritizer, 9c510b4 Rebalance (row title). CHANGELOG lines and bodies rewritten to what is
built (git filter-branch tree/msg filter, s/cl-filter.py and s/msg-filter.py); subjects and trailers kept.
