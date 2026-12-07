# Check of un/n2 (a6588f6, 103a0b9)
Closed: Categorize shows one filled button (File all N suggested), rows outlined "File", filed line in owner's words with Undo, cents for single lines; Ledger totals are one sentence over the real span, uncategorised counted once. 390/320 px, dark, empty plan checked: no overflow.
Diff: only allowed files + CHANGELOG (1 line each) + ue-e1 regex (commented why). compute.js changes are pure appended exports (groupWords, spanOf, totalsWords); compute() untouched. Commit trailers correct, no model named.
Tests: module tests (categorize, ledger, guide, glossary, 9 importers) all pass; un-n2, first-view, more, modules, wording, static-host, ue-e1: 530 pass, 0 fail, 12 todo (claude-a lane); check OK; leak-guard OK. Wide invariance run did not finish in my time limit (diff is additive only).
Minor: design-log.md names tests/un-n2-categorize-ledger.test.mjs; real files are un-n2-categorize.test.mjs and un-n2-ledger.test.mjs. With AI off and no suggestions, no filled button on Categorize.
No Owner chose line undone.
