Check of 2e648e4 (ux x1, property)

Closed: p10-01 (headline), p10-02 (tiles and repeated figure gone, liability text in a shut part), p10-03 (no renters check on a plan with no account and no person).
Diff: only view.js, README.md, module.test.mjs, tests/ur-r2 status test, new tests/ux-x1-property.test.mjs, CHANGELOG (one line). compute.js, um-m2, first-view.known.json, docs untouched.
Commit trailer: Agent: claude-b + trailer.txt's two lines, no model name.
Tests: 763 run, 750 pass, 0 fail, 1 skipped, 12 todo (includes all invariance tests). npm run check exit 0. leak-guard OK. first-view-node insurance/property: no structure findings.
Rendered edge states (fake DOM, not a real phone/server; no screenshots taken): umbrella only, covered, car only, known home limit all read as the brief says.
Findings (sev 2 and below):
- A plan with a policy but no account and no person (blank plan) gets the lead button "Add the renters policy" while the renters check is hidden from the list; headline then "It could reach $0, your net worth". Rare.
- design-log.md says "under the headline" and is true to what is built.
