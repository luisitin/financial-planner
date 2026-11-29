# Critic (guard) report, ud/d3 (c4e226f..c94b800)

Question: did anything move that should not have?

## Findings
- d3-G1 (sev 3): 22 existing tests fail in the worktree and pass at c4e226f. The builder did not run the importers' tests.
  - tests/one-answer-invariance.test.mjs: 20 cases, "timeline moved" or "alerts moved" (every household), plus the dependent "search's ceiling" case.
  - modules/transactions/categories/module.test.mjs: "gap next-60 #16 invariance ... at ce79d70".
  - modules/balance/net-worth/module.test.mjs #35: pinned list of files that read pathSnapshots. monthly-review/compute.js now imports balance/net-worth/path.js, so the list gained a file.
  - The one-answer and categories failures are word changes (goal detail, two alerts details) against digests that were not stripped. The net-worth one is an allow-list.
  - Same three files at c4e226f: 182 pass, 0 fail.
- d3-G2 (sev 2): the rename leaves the old name in visible links.
  - goals/prioritizer/view.js:87 has a button "Next best action" to #/overview/next-best-action.
  - goals/goals/view.js:174-175 says "on Next best action".
  - debt/payoff/view.js:134 and ai/critic/view.js:140,142 also use the old name.
  - Menu and top bar now read "What to do with spare money". The same fork exists for "How am I doing" where it is still unquestioned.
- d3-G3 (sev 1): first-view counts. alerts plan words rose 265 to 269 (known 270, unchanged; the empty entry was removed, which is lower). timeline plan 981 to 986 (not in known.json). monthly-review dropped to 195 (known 210 not lowered; the check says "lower me"). Quick plan words 419 to 337 (known entry now 340, lower). Benchmarks, NBA, guesses all lower. No entry rose above its recorded count; the builder should say why alerts/timeline words rose (the new sentence).
- d3-G4 (sev 1): top bar title "What to do with spare money" wraps to two lines at 390 px (one line before).

## Verified clean
- No shared file in the diff (no core/, index.html, server/). Twenty-one consumers (dashboard, plan, health-score, setup, guide, goals, prioritizer, net-worth, liquidity, payoff, human-capital, fire, contributions, benefits, education, house, categories, annual-review, audit, backups, settings) x family and sam at 390 px: 42 pairs old vs new, page text identical, no overflow, no page error.
- compute.js changes are words plus the new saveTotals helpers (monthly-review) and goalLine helpers (timeline). tests/ud-d3-invariance.test.mjs passes (compares 14 computes over all invented households). Goal amounts round to $100 in the old timeline too (a $40 goal read "$0 due" before); not a regression.
- saveTotals vs Net worth's own button: both apps, family/sam/ruth, whole plan equal after save (minus meta). Undo restores netWorthHistory, pathSnapshots, accounts[].history (accounts equal; only meta differs, as with any save). Notice reads "Saved: $287,100 on November 29." with an Undo.
- Opening every part on all seven changed pages, 4 households x 390 light / 320 dark: plan in storage never changed; no horizontal overflow; no fixed bar; no page error. The "covered by header" census lines are post-scroll artefacts. Filled-button count per page equals the old app everywhere (alerts on an empty plan gains the intended "Set up my plan").
- Tests run, all green except d3-G1: 7 modules + tests/ud-d3-*, guess-verdicts, wording-review, more, modules, static-host, wording* (948 pass, 12 todo for the other builder's lane); 85 importer module tests (2102 pass, 24 fail = d3-G1). npm run -s check OK, leak-guard OK.
- Pinned-word edits in tests (guess-verdicts, wording-review) are only the intended reordering and the NBA done-step wording.
- Rules: no hand-written details; new CSS scoped (.al-root, .bm-root, .mr-root, .nb-root, .qk-root); sizes in --fs-* tokens; colours are tokens (dark adapts through the token blocks); `.pill.bad` is scoped to .al-root; no dynamic import() in app code (only in a test); no model name; none of the thirteen other-builder folders touched; every commit ends with Agent / Co-Authored-By / Claude-Session lines.
- Ports 9760 and 9761 stopped by pid.
- Not covered by the diff: All pages (overview/pages) is untouched although the brief's title names it; health-score's "when its turn comes" copy still stands (other track).
