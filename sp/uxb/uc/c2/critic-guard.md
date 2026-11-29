# c2 critic (guard)
Diff touches only modules/cashflow/expenses (view.js, new short-form.js, tests, README), modules/cashflow/income (view.js, tests, README), overview/guesses test, tests/*, tests/first-view.known.json, CHANGELOG. No compute.js, no core/, no index.html, none of the thirteen foreign folders.
Tests: 206 pass (changed modules + importers + uc-c2 test); first-view/more/modules/wording/static-host: 694 pass, 0 fail (todo lines are claude-a's); npm run check OK; leak-guard OK.
First-view counts only fall (expenses 31->24 figs, empty boxes gone; income 23->21).
Browser (old 0ab3d75 vs new, 6 households x 2 pages x 390/320/dark): no page error, no horizontal overflow, no fixed bar but the shell drawer, no tap target under 44 px except the empty-form "I must pay this" checkbox (20 px, a box in an existing label).
Verified: list sums to headline (family: 13 lines, $5,826); opening/closing parts leaves the plan unchanged; Remove then Undo restores the plan exactly (only meta.updatedAt/rev differ); one-number confirm writes nothing until "Add that line", Keep my bills writes nothing, Undo restores exactly; Start with $2,910 writes only on tap and has Undo.
Findings: see structured output (all low).
