# Track b3 build log (claude-b)

Worktree: $SP/uxb/ub/b3/wt (detached, base 43cb4f0)
Scripts (scratch): $SP/uxb/ub/b3/scripts/ (hh.mjs Ana+Bo households; now.mjs; dump.mjs; inv.mjs old-vs-new; shots.mjs)
Shots: $SP/uxb/ub/b3/shots/

## Item 1 j2-F35 -- DONE, commit 28f181e
- Reproduced: base partners Ana+Bo: tax 18,934 one Single return, "You would owe about $5,744 in April", spare 4,562; note "Married couples usually file together". shots item1-federal-before.png, item1-plan-before.png.
- After: two Single returns 6,570 + 4,420 = 10,990; spare 5,224 (spouses 5,319); Federal head "Each of you files your own tax return", no Fix-paychecks button; Your plan tax row same words, no tax in In short. shots item1-*-after.png.
- Files: core/math/tax.js (isSeparateReturns, separateTax single parts), taxes/federal compute.js (partners, partnersAnswer, notes), minimum-tax.js, view.js, README; plan/compute.js taxes row; setup/compute.js "couple" later row (only when a pay names no one).
- Checks: tests/ub-b3-plan.test.mjs 6/6; federal+golden-federal+golden-estimated+minimum-tax-invariance+c11-invariance+filing-status+withholding+core/math tests: 18355 pass 0 fail; plan, setup, budget-percent, quick module tests pass (setup test pinned the old "couple" row: changed on purpose); check OK; leak-guard OK.
- Invariance: tests/ub-b3-plan.json written from 43cb4f0 (52 households; none is unmarried partners); scripts/inv.mjs: 17 households, differences only in the two partner households.
- Not done (other files): Withholding check, Needs attention (alerts), Dashboard and Quick answers still show one April figure (now the two returns' balances added) for partners: withholding/compute byReturn is gated on married_separate and its safe-harbour uses the MFS line; a per-return April for partners needs that module (smallest change: gate `fed.partners` too, harbour status "single", and words without "filing separately"). Head of household for the partner with the child is not counted. Extra Medicare 0.9% still on household pay.

## Items 2-10 -- DONE (commits 456eec7, f730ef8, dd2a4ea, c9601ee, 85c5806, 00353cf (items 7, 8, 9), d4f5ce6)
- Before/after shots in shots/ (item2..item10, item7/8/9 added on resume). Figures: tests/ub-b3-plan.test.mjs "items 2-11" compares every invented household's figures with digests written from 43cb4f0 (tests/ub-b3-plan.json): equal.

## Resume (run 2)
- Item 11: (1) match wording done (setup/compute.js revealWords, setup README, tests). Commit 55e7dc7.
  Reverted my uncommitted federal "standard is best" edit: federal/** is mine for item 1 only.
- Found on resume: items 2-10 had broken older digest tests (one-answer-invariance, month-agree-invariance, one-answer, wording-verify, first-view S11).
  Repaired in 55e7dc7 / 7cd5861: tests/ub-b3-words-back.mjs puts the match words back; Your plan's whole output is left out of the older digests (its figures are in ub-b3-plan); one-answer and wording-verify read the age now named; S11 test added to plan module.test; first-view plan words 270 -> 230 (measured 266 before, 230 after).
- Checks (all named files, concurrency 2): overview/*/module.test 656/656; 40 importer + shared files (first-view*, more, modules, wording*, static-host) 0 fail (TODO rows are claude-a's); 27 more tests reaching tax/plan/setup incl. golden-*, c11-, minimum-tax-, sweep-x3-invariance: 186605 pass 0 fail; 15 other module tests importing setup/tax 698/698; npm run -s check OK; leak-guard --worktree OK.
- First view (node qa/first-view-node.mjs): overview/plan 266 -> 230 words; overview/dashboard 196 = 196; overview/start 170 = 170; taxes/federal unchanged.
- Look: shots item7/8/9/11 before+after; final-plan-dark, final-plan-big (largest), final-blank-plan (320, empty), final-partners-plan (dark). Read: rows read on a phone, one filled button, What to do next second. The "hide amounts" shot did not hide (my selector found no button); not re-tried.

## Not done
- j1-words (2) "The move below comes first ...": overview/dashboard/compute.js (track b4) rewrites that exact sentence by regex; changing it in setup/compute.js alone would change the Dashboard. Needs b4 and b3 together: headline "Your month works. Next: <first move>, then a bigger emergency fund." and the Dashboard's regex.
- j1-words (3)(4)(7)(8) live in setup/view.js (b1) and start/view.js; (6) in dashboard (b4); (9) "standard is better" in taxes/federal/view.js (mine for item 1 only): proposed "the standard one is best".
- p1-06 second half: the sum a person can follow belongs on the page the row opens (Next best action / Dashboard), not my files.
- retirement/contributions view.js comment and README still quote the old match words (another module).
- Item 1 leftovers (from run 1): Withholding check, Needs attention, Dashboard, Quick answers still show one April figure for partners; head of household for the partner with the child not counted; extra Medicare 0.9% on household pay.
