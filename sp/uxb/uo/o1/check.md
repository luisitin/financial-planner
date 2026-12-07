# Check of 6e5a280 (Social Security first view)
- Finding closed: hero is yearly figure plus one line ("Pat's $3,044 a month from 67, Lee's $1,844 a month from 67."); survivor/top-up in shut row "If one of you dies"; "not set yet" on Sam's row, opens at amount box; Future earnings select options short (258 px wide at 320, no overflow); won't-get-it said with Undo. No horizontal scroll at 390/320, dark ok.
- Owner's pass-4 folds stand (first open, saved stays open, green Saved).
- Diff only: social-security view.js/README/module.test.mjs, new test, one CHANGELOG line. compute.js untouched. Trailer and Agent line correct, no model named.
- Tests: all listed runs 860 tests, 0 fail (one earlier run showed a single flaky 'retirement/projection (answer)' failure that did not recur in the individual or repeat runs). check OK, leak-guard OK.
- Open (sev 2): retiredCouple hero still says "Type the monthly amount..." though Ruth is paid (pre-existing). tests/first-view.known.json words 230 -> ~190 not lowered (lead).
