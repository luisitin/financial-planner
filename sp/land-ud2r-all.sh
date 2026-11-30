#!/bin/bash
SP=$SP
cd $SP/land || exit 1
git fetch -q origin claude/creative-build-b531q0
TIP=$(git ls-remote origin claude/creative-build-b531q0 | cut -f1)
git checkout -q --detach $TIP || { echo "PREP: checkout"; exit 1; }
[ -z "$(git status --short)" ] || { echo "PREP: land tree not clean"; git status --short | head -5; exit 1; }
[ -z "$(git -C $SP/uxb/ud2/d1/wt status --short)" ] || { echo "PREP: track worktree not clean"; git -C $SP/uxb/ud2/d1/wt status --short | head -5; exit 1; }
C=$(git -C $SP/uxb/ud2/d1/wt rev-list --reverse 521adb8..HEAD); echo "picking d1: $(echo "$C" | grep -c .)"
bash $SP/pick2.sh $C 2>&1 | grep -v "^ok\|^union CHANGELOG" | cut -c1-200
[ -z "$(git status --short)" ] || { echo "PREP: pick stuck"; git status --short | head -8; exit 1; }
n=$(git log --oneline $TIP..HEAD | wc -l); [ "$n" = "7" ] || { echo "PREP: expected 7 commits, have $n"; exit 1; }
INV=$(for f in modules/*/*/invariance*.json; do echo $(dirname $f)/module.test.mjs; done | sort -u)
echo "== wide pre-check: $(ls tests/*invariance*.test.mjs | wc -l) invariance tests, $(echo "$INV" | wc -l) modules with stored digests, the guide, the glossary"
node --test --test-concurrency=3 tests/*invariance*.test.mjs $INV modules/overview/guide/module.test.mjs modules/ai/glossary/module.test.mjs > $SP/land-ud2r-pre.log 2>&1
grep -E "^# (tests|pass|fail)" $SP/land-ud2r-pre.log | tr '\n' ' '; echo
if ! grep -q "^# fail 0" $SP/land-ud2r-pre.log; then echo "PRECHECK FAILED"; python3 $SP/fails.py $SP/land-ud2r-pre.log | cut -c1-460 | head -40; exit 1; fi
RESUME=1 bash $SP/land-track.sh ud2 d1 $SP/land-ud2r-note.py "Usability batch ud: the way on leads to the next page of the topic, then back to the plan by name"
tail -8 $SP/land-ud2-d1.log | cut -c1-260; grep -E "^# (tests|pass|fail)" $SP/land-ud2-d1-test.log | tail -3
grep -q "^# fail 0" $SP/land-ud2-d1-test.log || python3 $SP/fails.py $SP/land-ud2-d1-test.log | cut -c1-460 | head -40
git -C $SP/land ls-remote origin claude/creative-build-b531q0 main | cat
