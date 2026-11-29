#!/bin/bash
SP=$SP
cd $SP/uxb/uc2/c1/wt || exit 1
echo "== pre-check in the track's worktree: the guide's button names and the stored-digest tests"
node --test --test-concurrency=2 modules/overview/guide/module.test.mjs tests/one-answer-invariance.test.mjs tests/worked-balance-invariance.test.mjs tests/year-change-invariance.test.mjs tests/chance-draws-invariance.test.mjs modules/investments/crypto/module.test.mjs modules/transactions/categories/module.test.mjs > $SP/land-uc2-pre.log 2>&1
grep -E "^# (tests|pass|fail)" $SP/land-uc2-pre.log | tr '\n' ' '; echo
if ! grep -q "^# fail 0" $SP/land-uc2-pre.log; then echo "PRECHECK FAILED"; grep "^not ok" $SP/land-uc2-pre.log | grep -v "# TODO" | head -10; exit 1; fi
bash $SP/land-track.sh uc2 c1 $SP/land-uc2-note.py "Usability batch uc: Will the money last? says its age, tries a figure without saving, and keeps its button on the first screen"
tail -12 $SP/land-uc2-c1.log | cut -c1-260; grep -E "^# (tests|pass|fail)" $SP/land-uc2-c1-test.log | tail -3; grep "^not ok" $SP/land-uc2-c1-test.log | grep -v "# TODO" | head -8 | cut -c1-200
git -C $SP/land ls-remote origin claude/creative-build-b531q0 main | cat
