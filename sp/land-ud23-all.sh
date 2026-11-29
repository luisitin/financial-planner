#!/bin/bash
SP=$SP
G="git -c user.name=Claude -c user.email=noreply@anthropic.com"
cd $SP/land || exit 1
python3 - <<'PY' || { echo "PREP: notes or changelog edit failed"; exit 1; }
SP="$SP"
def sub1(p, old, new):
    s=open(p).read(); assert s.count(old)==1, (p, old[:60], s.count(old)); open(p,"w").write(s.replace(old,new))
sub1(SP+"/land-ud3-note.py", 'names=subprocess.run(["git","-C",root,"diff","--name-only","38c3fd8..HEAD"],capture_output=True,text=True).stdout.split()', 'names=subprocess.run(["git","-C",SP+"/uxb/ud/d3/wt","diff","--name-only","c4e226f..HEAD"],capture_output=True,text=True).stdout.split()')
sub1(SP+"/land-ud3-note.py", "(that part of the ud claim above is free again; the way on and Debts in one place stay claimed)", "(landed together with track d2, next message)")
sub1(SP+"/land-ud2-note.py", 'names=subprocess.run(["git","-C",root,"diff","--name-only",tip+"..HEAD"],capture_output=True,text=True).stdout.split()', 'names=subprocess.run(["git","-C",SP+"/uxb/ud/d2/wt","diff","--name-only","c4e226f..HEAD"],capture_output=True,text=True).stdout.split()')
L=open("CHANGELOG.md").read().split("\n")
i=next(k for k,l in enumerate(L) if l.startswith("- ["))
assert any("Unreleased" in l for l in L[:i]), "no Unreleased heading above the first line"
L.insert(i, '- [design:claude-b] Batch ud at landing: the stored-digest tests of the whole-app sweep (x3), of usability track a2 and of the Glossary read the changed words of track d3 back before they compare (a goal is "by" a date; two pages were renamed), so every figure is still compared and no stored digest was rewritten.')
open("CHANGELOG.md","w").write("\n".join(L))
PY
git add CHANGELOG.md tests/sweep-x3-invariance.test.mjs tests/ua-a2-invariance.test.mjs modules/ai/glossary/module.test.mjs
$G commit -q -m "Batch ud at landing: three older stored-digest tests read the track's changed words back

Track d3 says a goal is \"by\" a date on the Timeline and renames two Overview pages. The whole-app
sweep's test, track a2's test and the Glossary's page digest pin those words. They now put the old
words back before they hash (tests/ud-d3-words-back.mjs; the two old page names in the Glossary's
test), and the stored digests are met again as they stand: nothing else in those outputs moved.

Agent: claude-b
$(cat $SP/handover/trailer.txt)" || { echo "PREP: commit failed"; exit 1; }
[ -z "$(git status --short)" ] || { echo "PREP: tree not clean after the lead commit"; git status --short | head -5; exit 1; }
C=$(git -C $SP/uxb/ud/d2/wt rev-list --reverse c4e226f..HEAD); echo "picking d2: $(echo "$C" | grep -c .)"
bash $SP/pick2.sh $C 2>&1 | grep -v "^ok\|^union CHANGELOG" | cut -c1-200
[ -z "$(git status --short)" ] || { echo "PREP: pick of d2 stuck"; git status --short | head -8; exit 1; }
n=$(git log --oneline 38c3fd8..HEAD | wc -l); [ "$n" = "21" ] || { echo "PREP: expected 21 commits, have $n"; exit 1; }
INV=$(for f in modules/*/*/invariance*.json; do echo $(dirname $f)/module.test.mjs; done | sort -u)
echo "== wide pre-check: $(ls tests/*invariance*.test.mjs | wc -l) invariance tests, $(echo "$INV" | wc -l) modules with stored digests, the guide"
node --test --test-concurrency=3 tests/*invariance*.test.mjs $INV modules/overview/guide/module.test.mjs > $SP/land-ud23-pre.log 2>&1
grep -E "^# (tests|pass|fail)" $SP/land-ud23-pre.log | tr '\n' ' '; echo
if ! grep -q "^# fail 0" $SP/land-ud23-pre.log; then echo "PRECHECK FAILED"; python3 $SP/fails.py $SP/land-ud23-pre.log | cut -c1-460 | head -40; exit 1; fi
RESUME=1 bash $SP/land-track.sh ud d3,d2 $SP/land-ud23-note.py "Usability batch ud: Overview's other pages lead with the answer; Debts in one place, with one short form"
tail -8 $SP/land-ud-d3-d2.log | cut -c1-260; grep -E "^# (tests|pass|fail)" $SP/land-ud-d3-d2-test.log | tail -3
grep -q "^# fail 0" $SP/land-ud-d3-d2-test.log || python3 $SP/fails.py $SP/land-ud-d3-d2-test.log | cut -c1-460 | head -40
git -C $SP/land ls-remote origin claude/creative-build-b531q0 main | cat
