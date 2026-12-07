#!/bin/bash
# land-mix-resume.sh <tracks comma list> <expected commits> "<subject>" <note.py>: the land tree already holds the picks (a conflict
# was resolved by hand); the rest of land-mix-run.sh from the count check on.
SP=$SP
TR=$1; N=$2; SUBJ=$3; NOTE=$4; TAG=mix-$(echo $TR | tr ',' '-')
echo '{"batch":"mix","base":"unused"}' > $SP/uxb/mix-args.json
cd $SP/land || exit 1
TIP=$(git ls-remote origin claude/creative-build-b531q0 | cut -f1)
[ -z "$(git status --short)" ] || { echo "PREP: land tree not clean"; git status --short | head -5; exit 1; }
git merge-base --is-ancestor $TIP HEAD || { echo "PREP: the land tree is not on the tip"; exit 1; }
n=$(git log --oneline $TIP..HEAD | wc -l); [ "$n" = "$N" ] || { echo "PREP: expected $N commits, have $n"; exit 1; }
INV=$(for f in modules/*/*/invariance*.json; do echo $(dirname $f)/module.test.mjs; done | sort -u)
echo "== wide pre-check"
node --test --test-concurrency=3 tests/*invariance*.test.mjs $INV modules/overview/guide/module.test.mjs modules/ai/glossary/module.test.mjs > $SP/land-$TAG-pre.log 2>&1
grep -E "^# (tests|pass|fail)" $SP/land-$TAG-pre.log | tr '\n' ' '; echo
if ! grep -q "^# fail 0" $SP/land-$TAG-pre.log; then echo "PRECHECK FAILED"; python3 $SP/fails.py $SP/land-$TAG-pre.log | cut -c1-460 | head -40; exit 1; fi
RESUME=1 bash $SP/land-track-us.sh mix $TR $NOTE "$SUBJ"
tail -8 $SP/land-$TAG.log | cut -c1-260; grep -E "^# (tests|pass|fail)" $SP/land-$TAG-test.log | tail -3
grep -q "^# fail 0" $SP/land-$TAG-test.log || python3 $SP/fails.py $SP/land-$TAG-test.log | cut -c1-460 | head -40
git -C $SP/land ls-remote origin claude/creative-build-b531q0 main | cat
