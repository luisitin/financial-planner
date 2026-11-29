# d2 recheck (skeptic), worktree wt at ddc04c5

Checks: 40+ test files, 17124 tests, 0 fail (recheck/tests.log); npm run -s check OK; leak-guard OK; first-view.known.json only went down.
Browser (390 and 320, 11 pages): no sideways scroll, no small targets, no page errors; reload and Back keep the plan.

Closed (verified in browser): d2-P1 (typed 60 + Save plan saves 60), P2, P3, P4, P5 (Save plan gone once saved; red box refused, plan untouched), P6, P7, P8, P9, P10, P11/G1, P12, P13, P14, P15, P16, P17, P18, P19, P20, G3, G4. G2 left by design (accepted), G5 not real.

NEW (severity 3): Pay off debts, one-card household with no plan: Type my own, type 60, tap Save plan with a real touch. The plan saves 60 and a green line with an Undo appears, but Undo does nothing: plan stays 60, same line stays. Cause: the box's blur/commit path (pickExtra) sets pendingUndo although undoable() returned null (the Save plan click had already written 60). Works for the renter and family (Undo restores {}). Enter and tapping elsewhere work. Repro: recheck/u2.mjs. Fix: in pickExtra only set pendingUndo (and the Undo notice) when undoable returned a function; else show the line without Undo.
