# Check of uw-w3 (Crypto)
Verdict: not ready to land. HEAD is still 94f61ef (the base): no commit exists, the work is uncommitted in the worktree.
- Commit rule fails: no commits, so no "Agent: claude-b" line, no trailer lines, no one-CHANGELOG-line-per-commit to check.
- Diff (uncommitted) touches only allowed files: crypto compute/view/README/module.test, CHANGELOG (1 line), first-view.known.json (crypto entry removed), 2 new tests files.
- compute.js: taxOf lifted out, costGaps added; compute() key order kept.
- Ran: crypto, holdings, tax-lots module tests, tests/uw-w3-*, first-view*, more, modules, static-host: 312 pass, 0 fail. npm run check OK. leak-guard OK.
- Not done: live app walk-through at 390/320 px, wide test list (invariance tests of other folders, guide, glossary, wording*).
- design-log.md matches the described build.
