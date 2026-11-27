# a1 build log (F-024, the numbers drawn)

## Restart 2026-11-27
An earlier run was cut off with no build.md and no commits. Found in the worktree (uncommitted): core/ui/spark.js +
tests/spark.test.mjs (new), the four views changed, liabilities and net-worth module tests extended, qa/first-view-lib.mjs
PINNED_TITLES +2. Before/after shots in a1/shots (after shots taken 17:40-17:43; debts code probed later at 17:51).
fv-before.json / fv-after.json taken. Not yet: expenses and goals tests, S11 test on liabilities, READMEs, CHANGELOG,
design-log.md, checks, commits.

## Done this run (2026-11-27)
- Fixed two liabilities tests whose expectations were wrong (a fixture date 2031 not 2030 for 48 months; a regex that stopped at the first "·").
- Wrote the expenses tests (share words, family's 12 bill bars + split bar, Where-it-goes case with no bill bars, ended bill) and the goals tests (progress words; family labels; reached = var(--ok); no bar without an amount).
- tests/one-figure-invariance.json: three netWorthPage digests rewritten (card-gap, family, held: the plans with a saved total); every figure digest equal (checked by diffing the PRINT output before writing).
- tests/first-view.known.json: balance/net-worth plan figs 22 -> 20 (lowered, as the tool said "lower me").
- READMEs (four), CHANGELOG (five lines), design-log.md.
- Commits: 6f804c0 helper, 49b1d80 net worth, 614ae9e debts, ec3377d expenses, 562f404 goals.

## Checks (2026-11-27)
- node --test spark + four module tests: 37 + 171 pass (liabilities 37/37, nw+exp+goals+spark 171/171 after the new tests: exp 25, goals incl. 2 new).
- importers: overview/guesses, overview/setup, followups-leftover2, left2-fix1, one-figure-invariance, place, wording-left: 419 pass after the digest update (1 failed before it: the intended page-words change).
- first-view shards 1-6, more, modules, wording*, static-host: 435 pass, 0 fail (todo lines are claude-a's).
- tests/look.test.mjs 19 pass. npm run -s check: OK. leak-guard --worktree: OK.
- first-view-node: liabilities 239->219 words (renter), 187->167 (family); net worth family 205->200 words, 22->20 figs; expenses and goals equal. Parts 0->1 on Net worth and Debts (the new quiet rows, within the budget 5).
- no compute.js in the diff (git diff --stat 43cb4f0 -- '*compute.js' empty).
- Browser: 56 after shots (4 pages x family, history, renter, retired, sam, blank, 320, dark, 320 dark, largest, hide, more): no horizontal scroll, no page errors. Read: nw top before/after, nw hide 320, debts family shut, debts renter open, expenses family, goals 320 dark.
- Walk (walk.mjs, port 9912): Net worth open, tap Saved totals, Save today's totals ("..., saved today"), reload (row stays open, R17), Debts open the row, Expenses, Goals, Back, Back: no errors.

## Shared piece
core/ui/spark.js is new and imported only by the four views (grep), so no other page can move; the twelve-page comparison is not needed beyond the four pages and was not run.

## Not done
- Expenses' two hand-written folds are not converted to more.js (another lane's opt work).
