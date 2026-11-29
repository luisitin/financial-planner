#!/bin/bash
# land-auto.sh : unattended landing of ub/b1 (2 commits). Every step stops the script before anything is pushed if it fails.
SP=$SP
exec > $SP/land-ub1.log 2>&1
cd $SP/land || exit 1
echo "start $(TZ=America/Chicago date)"
git fetch -q origin claude/creative-build-b531q0 main
TIP=$(git ls-remote origin claude/creative-build-b531q0 | cut -f1)
[ "$TIP" = "$(git ls-remote origin main | cut -f1)" ] || { echo "STOP: branch and main differ before the start"; exit 1; }
git checkout -q --detach $TIP || { echo "STOP: checkout"; exit 1; }
[ -z "$(git status --short)" ] || { echo "STOP: land tree not clean"; git status --short | head; exit 1; }
C=$(git -C $SP/uxb/ub/b1/wt rev-list --reverse 43cb4f0..74dfbc9)
bash $SP/pick2.sh $C || { echo "STOP: pick"; exit 1; }
[ "$(git log --oneline $TIP..HEAD | wc -l)" = "2" ] || { echo "STOP: expected 2 commits"; exit 1; }
if { git diff $TIP..HEAD | grep -E "^\+" ; git log --format=%B $TIP..HEAD; } | grep -iqE "fable|opus|sonnet|haiku|claude-[a-z]+-[0-9]"; then echo "STOP: a model name in the diff or messages"; exit 1; fi
L=$(git diff --name-only $TIP..HEAD -- modules/goals/emergency-fund modules/goals/vehicle modules/goals/travel modules/goals/charitable modules/debt/student-loans modules/debt/consolidation modules/taxes/state modules/taxes/self-employment modules/taxes/filing-status modules/taxes/documents modules/balance/projection modules/balance/statement modules/cashflow/statement modules/registry.js tests/golden tests/first-view.known.json)
[ -z "$L" ] || { echo "STOP: lanes or known.json touched: $L"; exit 1; }
npm run registry >/dev/null 2>&1; [ -z "$(git status --short)" ] || { echo "STOP: registry changed"; git status --short | head -3; exit 1; }
npm run -s check || { echo "STOP: check"; exit 1; }
node tools/leak-guard.mjs --worktree || { echo "STOP: leak guard"; exit 1; }
echo "tests start $(TZ=America/Chicago date)"
npm test > $SP/land-ub1-test.log 2>&1; rc=$?
echo "tests rc=$rc: $(grep -E '^# tests ' $SP/land-ub1-test.log | tail -1) $(grep -E '^# fail ' $SP/land-ub1-test.log | tr '\n' ' ')"
if [ $rc -ne 0 ] || grep -E "^# fail " $SP/land-ub1-test.log | grep -qv "^# fail 0$" || ! grep -q "^# fail 0$" $SP/land-ub1-test.log; then echo "STOP: tests failed; nothing pushed"; grep -n "^not ok" $SP/land-ub1-test.log | grep -vi "# todo" | head -8; exit 1; fi
[ -z "$(git status --short)" ] || { echo "STOP: tree changed during tests"; git status --short | head -3; exit 1; }
bash $SP/land-go.sh $SP/land-ub1-note.py "Usability review batch ub, track b1 landed: notes and design log"
if [ "$(git ls-remote origin main | cut -f1)" != "$(git rev-parse HEAD)" ]; then bash $SP/land-main.sh; fi
echo "END main=$(git ls-remote origin main | cut -c1-7) head=$(git rev-parse --short HEAD) at $(TZ=America/Chicago date)"
