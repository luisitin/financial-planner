#!/bin/bash
# land-uf-run.sh <track> <expected commits> "<subject>": pick the track onto the tip, wide pre-check, then land-track.sh
SP=$SP
T=$1; N=$2; SUBJ=$3; BASE=$(python3 -c "import json;print(json.load(open('$SP/uxb/uf-args.json'))['base'])")
cd $SP/land || exit 1
git fetch -q origin claude/creative-build-b531q0
TIP=$(git ls-remote origin claude/creative-build-b531q0 | cut -f1)
git checkout -q --detach $TIP || { echo "PREP: checkout"; exit 1; }
[ -z "$(git status --short)" ] || { echo "PREP: land tree not clean"; git status --short | head -5; exit 1; }
[ -z "$(git -C $SP/uxb/uf/$T/wt status --short)" ] || { echo "PREP: track worktree not clean"; git -C $SP/uxb/uf/$T/wt status --short | head -5; exit 1; }
C=$(git -C $SP/uxb/uf/$T/wt rev-list --reverse $BASE..HEAD); echo "picking $T: $(echo "$C" | grep -c .) onto $(echo $TIP | cut -c1-7)"
bash $SP/pick2.sh $C 2>&1 | grep -v "^ok\|^union CHANGELOG" | cut -c1-200
[ -z "$(git status --short)" ] || { echo "PREP: pick stuck"; git status --short | head -8; exit 1; }
n=$(git log --oneline $TIP..HEAD | wc -l); [ "$n" = "$N" ] || { echo "PREP: expected $N commits, have $n"; exit 1; }
INV=$(for f in modules/*/*/invariance*.json; do echo $(dirname $f)/module.test.mjs; done | sort -u)
echo "== wide pre-check: $(ls tests/*invariance*.test.mjs | wc -l) invariance tests, $(echo "$INV" | wc -l) modules with stored digests, the guide, the glossary"
node --test --test-concurrency=3 tests/*invariance*.test.mjs $INV modules/overview/guide/module.test.mjs modules/ai/glossary/module.test.mjs > $SP/land-uf-$T-pre.log 2>&1
grep -E "^# (tests|pass|fail)" $SP/land-uf-$T-pre.log | tr '\n' ' '; echo
if ! grep -q "^# fail 0" $SP/land-uf-$T-pre.log; then echo "PRECHECK FAILED"; python3 $SP/fails.py $SP/land-uf-$T-pre.log | cut -c1-460 | head -40; exit 1; fi
RESUME=1 bash $SP/land-track.sh uf $T $SP/land-uf-$T-note.py "$SUBJ"
tail -8 $SP/land-uf-$T.log | cut -c1-260; grep -E "^# (tests|pass|fail)" $SP/land-uf-$T-test.log | tail -3
grep -q "^# fail 0" $SP/land-uf-$T-test.log || python3 $SP/fails.py $SP/land-uf-$T-test.log | cut -c1-460 | head -40
git -C $SP/land ls-remote origin claude/creative-build-b531q0 main | cat
