## 2026-11-26  uf-f3 item 1: Forecast counts a regular payment once, as Bills does (b2 re-check, e2 recheck P3 note)
Finding: for the invented family with a bank file, Forecast listed the typed "Streaming" ($48) and the bank's Streamwell ($15.99) and Ironworks Gym ($39) every month, which Bills already calls 'Maybe part of "Streaming"' and leaves out.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Forecast asks Bills' own pairing (recurring/compute.js billsOf with the maybe test, moved there as kindRowsOf / mayHoldOf); a bank charge a counted typed line holds is left out, a charge that covers a typed line keeps standing for it.
Changed: modules/cashflow/forecast (compute, view how words, README), modules/cashflow/recurring (compute export, view uses it). Family: 90-day spending $16,299.97 -> $16,135.00, lowest day $11,242 (Dec 12) -> $11,297 (Dec 6).
Rule: two pages that count the same payments ask the same function; a figure on one page never counts a payment the other page says is already inside a line.

## 2026-11-26  uf-f3 item 2: Order of returns (p8-seq-contradicts)
Finding: "Worst years first" ended highest ($980,116) under an intro saying bad early years hurt.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the lede comes from the page's own three runs (hardly changes / bad years first do not lower it / bad years first hurt, with the figures); the runs move under How this is worked out.
Changed: modules/retirement/sequence-risk/view.js, README.
Rule: a page's first sentence is true to its own numbers for every household; a general lesson the household's figures do not show is said as general ("Order matters most for people who ..."), never as theirs.

## 2026-11-26  uf-f3 item 3: Longevity (p7-longevity-contradict)
Finding: "about 100 (Ruth's age)" beside Ruth's own 1 in 10 age of 96, and cards saying "the plan runs to 100" and "90".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Plan for the money to last until Ruth would be about 100, in 2054: by then the chance that either of you is still alive is 1 in 10 or less." and the plan's end once: "Your plan runs to 2054 now."
Changed: modules/retirement/longevity/view.js, README.
Rule: a fact about the whole plan (where it ends) is said once, at the top, never per person.

## 2026-11-26  uf-f3 item 4: Financial independence (p7-fire-patlee-headline)
Finding: "Pat could stop work now" beside "with Lee stopping at 65", a blank band of about 100 px, an 80-word paragraph.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the title names who keeps working ("..., with Lee working until 65"); two short lines (what you would have, what Social Security pays); How this is worked out as a quiet row; the held height is let go once the answer is in.
Changed: modules/retirement/fire/view.js, README.
Rule: a title says "now" for a household only when it is true for everyone in it; a page that works its answer out after the first paint may hold room while waiting but never leaves a blank band once the answer is in (what is below may only move up).

## 2026-11-26  uf-f3 item 5: Performance (p6-perf-headline)
Finding: "+15.0% a year" is about one account holding 16% of the money, but reads as all of it.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: when only some accounts are measured, the title names them ("Brokerage: +15.0% a year") and the first line says how much of the whole they hold ("Only Brokerage counts here: it holds 16% of your investments.").
Changed: modules/investments/performance/words.js, view.js, README.
Rule: a headline figure about part of the money names that part and says its share of the whole.

## 2026-11-26  uf-f3 item 6: Rebalance (p6-rebalance-first-view)
Finding: the one filled button belonged to the optional new-money box, the trades sat two screens down, and each trade repeated its verb in an amber or green pill.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the answer first ("4 kinds of investment are off target. Moving $179,850 fixes it, all in accounts where a sale costs no tax."), the trades right under it as stacked records without pills, "I have new money to invest" as a quiet row (saved at once, green line naming the new answer, Undo), where sells come from under "How this is worked out"; no filled button on the answer.
Changed: modules/investments/rebalance/view.js, README, module.test.mjs.
Rule: an optional box never holds the page's filled button; a page whose answer needs no tap has none. A pill never repeats the word beside it, and green/amber are not used to tell buy from sell.

## 2026-11-26  uf-f3 item 7: Goal prioritizer (p5-prioritizer-on-time)
Finding: every goal said "on time" in green while the same row said it gets far less than it needs; "Left over $1,548, every dated goal on time" read as already true; the page had no answer.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a one-sentence answer ("Every goal can arrive on time" / "All 4 get less than they need today; with the amounts below, all arrive on time."); each row says "behind today" in amber before "on time with this amount" in green; tiles "You can put toward goals" and "Left after every goal"; how the amounts are chosen and the money-for-goals box in one quiet part "Set my own numbers"; "Use these amounts" kept as batch ue made it.
Changed: modules/goals/prioritizer/view.js, README, module.test.mjs; tests/first-view.known.json (figures 15 -> 14).
Rule: a suggestion is never coloured as if it were already true: say what is true today first, then what the suggestion would do, each in its own colour.
