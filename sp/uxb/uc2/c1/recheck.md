# uc2/c1 re-check of round 2 (skeptic), worktree wt at b7118a5 (on c4e226f)

Measured myself (recheck/walk.mjs, n1.mjs, n1b.mjs, c3.mjs, sam.mjs; shots in recheck/shots/wt/). Ports 9700-9707, all servers stopped by the kit.

| id | verdict | evidence |
|---|---|---|
| r2-P4 | closed at 390; OPEN at 320 (sev 2) | Filled button, settled state: Pat and Lee 390 off 558-602, on path 642-686; family 390 493-537 / 577-621; Ruth 390 387-431 / 471-515: all whole on 844. At 320x568: Pat and Lee 584-647 off, 668-731 on path (old app 464-527 / 548-611); family 551-614 (old 380-443); Ruth 413-476 whole (= old). So the lead's "320: no lower than the old app" is NOT met for Pat and Lee (+120 px) and the family (+171 px); fix.md says so honestly. |
| r2-N1 | closed (hole), residual sev 1 | Family Keep 62, reload: waiting card reads "What your money could pay in a bad run of years is being worked out." No "about  a month" in 10 samples at 250 ms, nor for Pat and Lee, Ruth, retired couple (checked for empty figures). Residual: the card is not the same height when the figure lands for the family and Pat and Lee: 688 -> 721 px, button 461 -> 493 (+32 px); Ruth and the retired couple do not move. Try state also grows 866 -> 966. |
| r2-C3P6 | closed | Empty plan: one line of purpose, "This page needs 3 things first", one filled "Add the people in your home ›", three-line checklist, Retirement settings, no wall of words. People but nothing owned: "1 of 3 done", filled "Add what you own ›". "What you spend" tap leaves the route and focuses the spendingMonthly box in place. 390 and 320 (path) no sideways scroll. Sam's nothing-saved view unchanged. |
| r2-P10 | closed | Family, Pat and Lee, Sam without Social Security, 390 and 320, usual and Largest: both links always share one line (linkAlone false in all 12 runs). |
| r2-P11 | closed | Smallest gap between year labels: retired couple 35 px (labels 2026 2038 2044 2054), Ruth 38 (390) / 30 (320), Pat and Lee 73 / 58, family 79 / 62. Chart words at Largest left as they are (said in fix.md). |
| r2-BASE | closed | 87 files (projection module test, every file importing levers.js, charts.js, needs.js or the projection, uc-c1-*, one-answer*, month-agree-invariance*, worked-balance-invariance, look): 2024 pass, 0 fail. No digest rewritten; worked-balance-invariance passes unchanged, so no cell to report. |
| r2-P18 | left, as said | Start saving opens Retirement contributions with no input read from the route; Sam's $200 is not carried. Contributions view reads no query. Sev 1. |

Other checks: first-view*, more, modules, wording*, static-host: 435 pass, 0 fail, 12 todo (as before). first-view.known.json and tests/golden untouched by the track. `npm run -s check` OK. `node tools/leak-guard.mjs --worktree` OK. No page errors in any walk. Sideways scroll only the shell's known 349 px at 320 + Largest. Reload and Back after a Keep (Pat and Lee) fine; Sam's Back from Start saving returns to the page.

Not seen as a regression: waiting-state headline still says "Checking your plan against bad years..." (pre-existing words) with a blank gap under the sentence (held height).
