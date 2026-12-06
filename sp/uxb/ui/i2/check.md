# Check of p10-03 (2a3d66f), by claude checker
Finding closed: empty page asks the question, one filled button (Add plan), shut part, no overflow at 390/320, dark ok. With plans: answer first (one plan, several, tie), add form behind "+ Add another plan", Remove with Undo works.
Figures: only view.js/README/tests/CHANGELOG changed; compute.js untouched, so no figure can move. $893 gap re-added by hand (7290-6397).
Saving: typing saves nothing; Return/leave saves once; "abc" held with "Type an amount in numbers"; tier saves at once; reload and Back keep the value; opening/closing writes nothing (test).
Checks: 13537 tests, 0 fail (12 todo); npm run check OK; leak-guard OK. Commit trailers and one CHANGELOG line OK; design-log true.
Open (minor): part titled "The figures" not "Your coverage and your bills" (check rules); tie headline followed by "Its usual year" tiles; blank bills say "$5,000 of bills" in the answer without "our guess" (pre-existing).
