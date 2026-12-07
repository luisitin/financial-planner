# Check of un/n4 (offer-compare first view), head 3e2381c
- Finding closed: family no offer 1,079 px (was 2,893), one filled button "Add the offer"; with offers "Which pays more" first; empty plan: "Add my pay" is the one filled button, form open and outlined (R20/F3 kept).
- Walked: family, 1/2/3 offers, dark, 320 px, blank plan with offers, 15 households; no overflow, no errors; add -> reload -> change -> save -> Back -> remove -> Undo all work.
- Diff: only offer-compare, new tests, CHANGELOG (one line), 3 test files adjusted with comments. compute.js additions only; worked-balance digest unchanged (n4Back strips added fields).
- Tests: 1005 run, 991 pass, 12 to-do (claude-a), 1 skipped, 1 fail = first-view retirement/projection under heavy machine load (other checkers running); shard 5 passes alone (22 pass, 0 fail). check OK, leak-guard OK.
- Commit trailer: Agent: claude-b + the two trailer lines; no model named.
- Open (severity 2): no job on file + offers lists a row "Your job now $0 a year kept". Design log "Changed" omits worked-balance-invariance.test.mjs and un-n4-words-back.mjs.
