#!/bin/bash
# land-uh-run.sh <track[,track]> <expected commits in all> "<subject>" <note.py>: pick the tracks onto the tip, wide pre-check, then land-track.sh
SP=$SP
TR=$1; N=$2; SUBJ=$3; NOTE=$4; BASE=94c4294; TAG=uh-$(echo $TR | tr ',' '-')
cd $SP/land || exit 1
git fetch -q origin claude/creative-build-b531q0
TIP=$(git ls-remote origin claude/creative-build-b531q0 | cut -f1)
git checkout -q --detach $TIP || { echo "PREP: checkout"; exit 1; }
[ -z "$(git status --short)" ] || { echo "PREP: land tree not clean"; git status --short | head -5; exit 1; }
for T in $(echo $TR | tr ',' ' '); do
  [ -z "$(git -C $SP/uxb/uh/$T/wt status --short)" ] || { echo "PREP: $T worktree not clean"; exit 1; }
  C=$(git -C $SP/uxb/uh/$T/wt rev-list --reverse $BASE..HEAD); echo "picking $T: $(echo "$C" | grep -c .) onto $(git rev-parse --short HEAD)"
  bash $SP/pick2.sh $C 2>&1 | grep -v "^ok\|^union CHANGELOG" | cut -c1-200
  [ -z "$(git status --short)" ] || { echo "PREP: pick stuck ($T)"; git status --short | head -8; exit 1; }
done
n=$(git log --oneline $TIP..HEAD | wc -l); [ "$n" = "$N" ] || { echo "PREP: expected $N commits, have $n"; exit 1; }
INV=$(for f in modules/*/*/invariance*.json; do echo $(dirname $f)/module.test.mjs; done | sort -u)
echo "== wide pre-check"
node --test --test-concurrency=3 tests/*invariance*.test.mjs $INV modules/overview/guide/module.test.mjs modules/ai/glossary/module.test.mjs > $SP/land-$TAG-pre.log 2>&1
grep -E "^# (tests|pass|fail)" $SP/land-$TAG-pre.log | tr '\n' ' '; echo
if ! grep -q "^# fail 0" $SP/land-$TAG-pre.log; then echo "PRECHECK FAILED"; python3 $SP/fails.py $SP/land-$TAG-pre.log | cut -c1-460 | head -40; exit 1; fi
RESUME=1 bash $SP/land-track.sh uh $TR $NOTE "$SUBJ"
tail -8 $SP/land-$TAG.log | cut -c1-260; grep -E "^# (tests|pass|fail)" $SP/land-$TAG-test.log | tail -3
grep -q "^# fail 0" $SP/land-$TAG-test.log || python3 $SP/fails.py $SP/land-$TAG-test.log | cut -c1-460 | head -40
git -C $SP/land ls-remote origin claude/creative-build-b531q0 main | cat
