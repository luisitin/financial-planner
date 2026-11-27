# b1 fix (claude-b, 2026-11-27): the two critics' findings

Worktree: uxb/ub/b1/wt, on top of 43cb4f0. Server 9931 (stopped). Walk scripts and shots: uxb/ub/b1/fx/ (w1..w6, shots/).
Every fix is in modules/overview/setup/view.js or modules/overview/start/view.js (no compute.js, no core/ change this round),
folded into c6f059d (now 74dfbc9). New tests: tests/ub-b1-fix.test.mjs (13).

| id | sev | result | what now (evidence) |
|---|---|---|---|
| b1-P1 | 5 | fixed | "Type my own" is the screen's own money box, opening empty with our $90 in gray and the cursor in it; typing 150 saves min 150; "1o0" is said in red and Continue stops on the box (fx/w1.mjs: `own on open ""`, `debts [{min:150}]`). Two pills of one size ("Minimum, about $90" / "Type my own", 15 px). Test: cardOwnStart + typeKeys. |
| b1-P2 | 3 | fixed | Chosen line reads "I work for myself, Change"; the quiet row is "Switch to: an employer pays me"; the estimated tax is the quiet row "Already sent tax to the IRS this year?" (shots/p2-self.png). |
| b1-P3 | 3 | fixed | Rent 1,200 then whole month 1,000: "That is less than your rent. Is $1,000 what you spend on top of rent?" with "Yes, add them" (box becomes 2,200) / "No, I'll fix it"; the "groups below" note is not shown then; the spoken name is the label (shots/p3-rent-ask.png). |
| b1-P4 | 3 | fixed | The debt line follows "That's ..." and the have-line; a guessed rate says "(our guess)"; cash at the target drops "then build to N" (test with a car loan at 11.2%). |
| b1-P5 | 3 | fixed | Pay only: the left-over row reads "Not yet. Needs your spending. With our spending guesses: about $100 short." with "Add it ›" like its neighbours (fx/w4.mjs). The Dashboard's SPARE_WAITS words are unchanged (its test reads them). |
| b1-P6 | 3 | fixed | "2o" stays, red "Type the rate in numbers, like 22.", Continue goes to the box (shots/p6-rate-typo.png, g2-continue-on-typo.png). |
| b1-P7 | 2 | fixed in part | After "I work" Riley's Continue is at 756-808 (was 809-861): "Amounts are before tax." dropped (each box says it), the why-line shortened, trio gap 6 px. A loan shows its payment; owed, rate and year are one quiet row "2 more numbers · our guesses", open while one is typed; Ana and Bo's loans screen once answered 2,108 -> 1,009 px to Continue's foot. Still long: Ana and Bo's question 2 with both working and question 3 (two people a screen; j2 idea 4, not done), "About how much is in each?". |
| b1-P8 | 2 | fixed | No ticked line; one quiet link under the boxes "Easier to say what's left over each month?" (and back "Easier to say what you spend?"); the rent is a full-width box like the one under it. |
| b1-P9 | 2 | fixed | The hidden guess line is really hidden (.su-sub[hidden]); no amber notice is left behind (G2); each box has its own example (pay 80,000, rent 1,200, card owed 3,000, card payment 300, month 2,500, other money 500); "-500" in a box that takes no minus says "Type the amount without a minus sign". |
| b1-P10 | 2 | fixed | The shut rows' status follows the answer as it changes: "$500 a month", "Yes", "$1,200 so far" (fx/w2.mjs). |
| b1-P11 | 2 | fixed | "We took $15,000 as a year: about $16,250 a year before tax. One paycheck? Tap how often." |
| b1-P12 | 2 | fixed | "Or jump straight to one topic"; "Question 2 has one thing left to tap." / "Question 2 has an amount to fix."; Finish later with a complete answer shows "Saved: about $4,000 a month before tax." on Get started and the card says "Question 3 of 7 ... Next: your ages."; "Not a year's pay? Tap how often it comes." |
| b1-P13 | 2 | fixed | "Add your state ›" sits under "No state tax yet." in the left-over row and opens question 1 with the state box focused in the middle of the screen (SELECT at 557-609 of 844). |
| b1-P14 | 2 | fixed | Lee (35, not working) gets "We'll estimate it, Change" and no "Already retired"; "unsure" (the start for someone not working, which saves our usual figure) is said without a number, so nothing saved changes. |
| b1-P15 | 1 | fixed | At Larger and Largest text on a phone the word "Question" goes: bar 154 px / 138 px (was 87 / 62). |
| b1-P16 | 1 | fixed | 10 px above the steps row; "home, food, car…"; space under the live line; no "Amounts are before tax." on arrival; a folding trio keeps its height 450 ms, so a second tap lands on the trio, not on "Any other money coming in?" (fx/w2.mjs: under the thumb at 120 ms is the trio). |
| b1-G1 | 3 | fixed | Real and worse than reported: Finish later with "4o" saved our pay guess (the letter read as blank). Now a slip saves nothing on that screen; the kept screen survives Get started's own tap ("held"); pickup shows ['4o',''] with I work and A month chosen and the red line. |
| b1-G2 | 2 | fixed | Continue over a slip scrolls the box to the middle and puts the cursor in it; the red line is under it; no amber notice. |
| b1-G3 | 1 | fixed | Counted by the whole button in view, after the screen settles: 34 of 41 (Riley 21 of 21, Ana and Bo 13 of 20); c6f059d 31 of 41; old app 7 of 41 (fx/measure2.mjs, fx/measure-fix3.log). Misses: Ana q2 tapped/answered, q3 arrive/answered, q4b arrive, q5b answered, q7b arrive. |
| b1-G4 | 1 | left | Trailers kept as before (Agent: claude-b, Co-Authored-By: Claude, Claude-Session): the task forbids a model name in commit messages. Lead to decide. |

## Checks
- node --test --test-concurrency=2 on ub-b1-fix, ub-b1-questions, setup/start/guide/plan/dashboard module tests, ui-checks,
  left2-fix1, followups-leftover2, followups-path, guess-likely, user-view, demo, first-view/1-6, more, modules, wording*,
  static-host, one-answer*, guesses-saving, guess-sanity-fixes, loans-escrow: 1088 tests, 1075 pass, 0 fail, 12 todo
  (claude-a's wording list, as before). tests/first-view.known.json untouched.
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.
- Tests whose pinned words changed on purpose: setup/module.test.mjs (lw?.touch count 2->3; head help null; why-line
  without "it matters most"; the quiet rows' says; part count 3->5), start/module.test.mjs ("Or jump straight to one
  topic"), ub-b1-questions.test.mjs (held words, "Not a year's pay?", slip handling, self row words, card pills, start fold).
- Looked at on a phone: card own box, rate slip, Continue on slip, after "I work", self-employed, bank year, Finish later
  saved, rent ask, first answer screen with Add your state, state box landing, Ana and Bo's loans folded, pay-only answer
  screen, Pat and Lee question 3; 320 px dark for card, money and spending (no sideways scroll, one filled button).

## Final commits
- 15f5d09 Form kit: say when a money box holds a letter (unchanged)
- 74dfbc9 Get started and the seven questions: shorter, forgiving, Continue in sight
