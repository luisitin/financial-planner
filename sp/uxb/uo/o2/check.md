# Check of a0fb24d (p9-hsa-form-first)
- Finding closed: on a 390 px phone, with nothing typed, the first screen is the question (4 chips, none on), one money box with help, More details (optional), a filled Save at y=705 of 844. Scroll width 390, 1 filled button, no page errors. Same for empty, sam, family and freelancer plans.
- No / Not sure each give a sentence; the FSA-only household reads "Your FSA saves you about $771 of tax this year"; it survives a reload.
- Chip does not look applied before Save (plan hsa undefined after tapping a chip). Save with no chip: held, with a plain message.
- After Save: answer leads, green "Saved. ..." with Undo (works), amber over-limit warning stays, the part stays open "set by you" (R17).
- Diff: only modules/taxes/hsa-fsa/**, tests/uo-o2-hsa-first.test.mjs, tests/first-view.known.json (entry removed, budget goes down), CHANGELOG (+1 line). compute.js: additive (new export coverLimits + import). Pinned test line changed with a comment. One commit, trailer Agent: claude-b + the two trailer lines, no model named.
- Tests: all listed suites run in one go: 33109 pass, 0 fail, 12 TODO (claude-a lane). npm run check OK, leak guard OK. The first combined run showed one "not ok 334 retirement/projection (answer)" that I could not reproduce (each file alone and a full second run all pass): looks like a flaky timing test.
- Minor: Not sure + empty box saves "Saved." and shows no chip; at 320x568 Save is below the first screen; after Save the page keeps its scroll so the headline is partly above the view; hero still says "Type what goes in below."
- No Owner chose line or R9 row 10 undone.
