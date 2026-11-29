#!/bin/bash
SP=$SP
while pgrep -f "land-ud3-run.sh" >/dev/null; do sleep 20; done
T=$(git -C $SP/land ls-remote origin main | cut -f1); Bt=$(git -C $SP/land ls-remote origin claude/creative-build-b531q0 | cut -f1)
if grep -q "^STOP" $SP/land-ud-d3.log || [ "$T" = "38c3fd8b83682b0573e77d1d8c13617c68702094" ] || [ "$T" != "$Bt" ]; then echo "CHAIN: the Overview track did not land; Debts not started"; tail -6 $SP/land-ud-d3.log | cut -c1-240; grep -E "^# (tests|pass|fail)" $SP/land-ud3-pre.log $SP/land-ud-d3-test.log 2>/dev/null | tail -6; grep -h "^not ok" $SP/land-ud3-pre.log $SP/land-ud-d3-test.log 2>/dev/null | grep -v "# TODO" | head -12 | cut -c1-220; exit 1; fi
echo "d3 live as ${T:0:7}: $(grep '^END' $SP/land-ud-d3.log | cut -c1-120); $(grep -E '^# (tests|fail)' $SP/land-ud-d3-test.log | tr '\n' ' ')"
cd $SP/uxb/ud/d2/wt || exit 1
{ [ -z "$(git status --short)" ] && [ "$(git rev-parse --short HEAD)" = "ddc04c5" ]; } || { echo "CHAIN: d2 worktree not as expected"; exit 1; }
node --test --test-concurrency=2 modules/overview/guide/module.test.mjs tests/one-answer-invariance.test.mjs tests/worked-balance-invariance.test.mjs tests/year-change-invariance.test.mjs tests/chance-draws-invariance.test.mjs modules/investments/crypto/module.test.mjs modules/transactions/categories/module.test.mjs > $SP/land-ud2-pre.log 2>&1
grep -E "^# (tests|pass|fail)" $SP/land-ud2-pre.log | tr '\n' ' '; echo
if ! grep -q "^# fail 0" $SP/land-ud2-pre.log; then echo "PRECHECK FAILED (d2)"; grep "^not ok" $SP/land-ud2-pre.log | grep -v "# TODO" | head -10 | cut -c1-200; exit 1; fi
bash $SP/land-track.sh ud d2 $SP/land-ud2-note.py "Usability batch ud: Debts in one place, one short form and a payoff answer you can repeat"
tail -8 $SP/land-ud-d2.log | cut -c1-260; grep -E "^# (tests|pass|fail)" $SP/land-ud-d2-test.log | tail -3; grep "^not ok" $SP/land-ud-d2-test.log | grep -v "# TODO" | head -10 | cut -c1-220
git -C $SP/land ls-remote origin claude/creative-build-b531q0 main | cat
