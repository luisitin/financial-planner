#!/bin/bash
SP=$SP
cd $SP/land || exit 1
[ "$(git log --oneline 38c3fd8..HEAD | wc -l)" = "11" ] || { echo "PRE: wrong commit count"; exit 1; }
echo "== pre-check on the live tip plus the track"
node --test --test-concurrency=2 modules/overview/guide/module.test.mjs tests/one-answer-invariance.test.mjs tests/worked-balance-invariance.test.mjs tests/year-change-invariance.test.mjs tests/chance-draws-invariance.test.mjs modules/investments/crypto/module.test.mjs modules/transactions/categories/module.test.mjs > $SP/land-ud3-pre.log 2>&1
grep -E "^# (tests|pass|fail)" $SP/land-ud3-pre.log | tr '\n' ' '; echo
if ! grep -q "^# fail 0" $SP/land-ud3-pre.log; then echo "PRECHECK FAILED"; grep "^not ok" $SP/land-ud3-pre.log | grep -v "# TODO" | head -10 | cut -c1-200; exit 1; fi
RESUME=1 bash $SP/land-track.sh ud d3 $SP/land-ud3-note.py "Usability batch ud: Overview's other pages lead with the answer and one action"
tail -12 $SP/land-ud-d3.log | cut -c1-260; grep -E "^# (tests|pass|fail)" $SP/land-ud-d3-test.log | tail -3; grep "^not ok" $SP/land-ud-d3-test.log | grep -v "# TODO" | head -8 | cut -c1-200
git -C $SP/land ls-remote origin claude/creative-build-b531q0 main | cat
