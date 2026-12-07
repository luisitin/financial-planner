# Check of 0682408 (Holdings names each holding it cannot count)

Verdict: ready to land. The finding is closed; no "Owner chose" line is undone.

Diff scope: CHANGELOG.md (+1 line), holdings README.md and view.js, tests/first-view.known.json (one entry removed, nothing raised),
tests/um-m4-holdings.test.mjs (lines 39 and 41 only, each with a comment), new tests/uw-w2-holdings-named.test.mjs. compute.js and
first.js untouched. Commit message ends "Agent: claude-b" + the two trailer lines; no model named.

Tests run (907 tests: 895 pass, 0 fail, 12 todo): every investments module test, crypto, ai/explain, transactions/import, overview/guide,
ai/glossary, uw-w2, um-m4, ur-r2, investments, first-view*, first-view/*, more, modules, wording*, static-host. npm run check OK.
leak-guard OK. Invariance: compute.js is unchanged so figures cannot move. The full invariance run did not finish in my time
limit (the 32 files printed 11 ok, 0 not ok before it stopped); the two that mention holdings words (worked-balance, leftover) did not finish
in 300 s either; no failures seen.

Browser (static server on 10712, stopped): VTI-only family reads "VTI has no price yet"; no $0; no tiles; the notice button opens the form with the cursor
in the price box; a blank save shows the red message at the price box; a typed price saves, shows "VTI saved.", and survives reload and Back.
320 px dark, two unpriced: no overflow. Investments fixture: ACME notice word for word, "not counting ACME", hero add opens the foot form at the first box.
Households and the empty plan: form open, first card short, one filled button.

Low notes: design-log heading is dated 2026-11-26 though the work is 2026-12-07; the VTI-only first view has no filled button (only the outlined
"Add VTI's price"), as the brief decided.
