# Check of 8650e83 (p8-pension-double-count, p8-add-feedback-position)
Verdict: closed, ready to land.
- Walked retiredCouple at 390 and 320 dark: Fill in Sam's pension fills form (nothing written until Add pension); same-pension add says counted once, different says two pensions $39,600 a year, both with Undo under the title; amber line in totals card; empty, family, patLee show nothing extra; no horizontal overflow (320).
- Diff: only pensions/**, tests/ul-l1-pensions.test.mjs, CHANGELOG (1 line). compute.js additive; projection not edited; empty/no-birthdate plans do not throw.
- Tests: 703, 691 pass, 0 fail, 12 todo (claude-a lane). check OK; leak-guard OK. No digests changed. Trailers: Agent: claude-b + two trailer lines, no model named.
- design-log.md matches the build. No Owner chose line undone.
