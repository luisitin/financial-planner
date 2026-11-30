# e2 recheck (skeptic), worktree e2/wt at bfc123e

All 19 findings re-run on the current code: all closed. Checks: 961 tests, 947 pass, 0 fail, 14 todo (ten module tests, categories, ue-e2-*, uc-c3, ud-d1*, first-view*, more, modules, wording*, static-host); npm run -s check OK; leak-guard OK. first-view.known.json only went down.

Evidence (logs in recheck/logs, shots in recheck/shots):
- P1 closed: quick-spot new 0/0 at 400 and 1,100 ms: 5 of 5 taps added an envelope, the thumb stayed on "Use it" each time (also third row, with an envelope first). Green line with Undo sits at the foot of the suggestions card.
- P2 closed: chips are div.field, not label; gap tap and label-word tap leave "One time" chosen.
- P3 closed: amber line says both are counted until settled; "They are the same pay" on Forecast with Undo (renter 90 days in: $22,025 -> $7,652); family no longer gets a false alarm (deposit "counted as Bo's salary").
- P4 closed: Subscriptions adds in place (Undo, "+ Add another subscription"); "Change Streaming on Expenses" opens Streaming's form with a back link to Subscriptions.
- P5 closed: Bills $4,768 with and without the file; "maybe part of" charges left out and said so. P6, P7, P8 (Undo), P9 (no small targets), P10 (short hero, next due line), P11 (words), P12 (plan-says sentence, bank file outlined), P13, P14 (3 boxes, rest under "More options"), G1 (Car insurance saved with nextDue, counted on Expenses from today; test), G2 (documented), G3, G4 ($10,799 = 6,257 + 4,542), G5 (not real) all confirmed.
- Walks: 390 and 320 (dark) on Bills, Forecast, Subscriptions, Spending, Income statement, 50/30/20, Irregular expenses, Sharing costs, Budget, Paycheck: no sideways scroll, no small targets, no filled button beyond the chosen chips. Save, reload, Back fine on Irregular expenses; Not a regular bill and Undo fine.

New observation (pre-existing, not from this round, severity 2): Forecast (compute unchanged) still lists both "Streaming $48" and the found "Streamwell $15.99" and "Ironworks Gym $39" for the family, while it pairs Tidewater Power with "Electric, water, gas" and drops the $260. Bills now leaves those found charges out. Worth a later look.
No server left running.
