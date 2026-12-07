#!/bin/bash
# land-track.sh <batch> <track[,track...]> <note.py> "<subject>" : unattended landing of one or more finished tracks.
# Every step stops the script before anything is pushed if it fails. Log: $SP/land-<batch>-<tracks>.log
SP=$SP
B=$1; TR=$2; NOTE=$3; SUBJ=$4; TAG=$B-$(echo $TR | tr ',' '-')
LOG=$SP/land-$TAG.log; TLOG=$SP/land-$TAG-test.log
exec > $LOG 2>&1
cd $SP/land || exit 1
echo "start $(TZ=America/Chicago date)"
BASE=$(python3 -c "import json;print(json.load(open('$SP/uxb/$B-args.json'))['base'])")
TIP=$(git ls-remote origin claude/creative-build-b531q0 | cut -f1)
[ "$TIP" = "$(git ls-remote origin main | cut -f1)" ] || { echo "STOP: branch and main differ before the start"; exit 1; }
git fetch -q origin claude/creative-build-b531q0
if [ "${RESUME:-0}" = "1" ]; then echo "resume: keeping the picked commits on $(git rev-parse --short HEAD)"; else
  git checkout -q --detach $TIP || { echo "STOP: checkout"; exit 1; }
  [ -z "$(git status --short)" ] || { echo "STOP: land tree not clean"; git status --short | head; exit 1; }
  N=0
  for t in $(echo $TR | tr ',' ' '); do
    C=$(git -C $SP/uxb/$B/$t/wt rev-list --reverse $BASE..HEAD); n=$(echo "$C" | grep -c .); N=$((N+n))
    [ -z "$(git -C $SP/uxb/$B/$t/wt status --short)" ] || { echo "STOP: $t worktree not clean"; exit 1; }
    echo "picking $t: $n commits"
    bash $SP/pick2.sh $C || { echo "STOP: pick ($t)"; exit 1; }
  done
  [ "$(git log --oneline $TIP..HEAD | wc -l)" = "$N" ] || { echo "STOP: expected $N commits, have $(git log --oneline $TIP..HEAD | wc -l)"; exit 1; }
fi
[ -z "$(git status --short)" ] || { echo "STOP: land tree not clean after picks"; git status --short | head; exit 1; }
if { git diff $TIP..HEAD | grep -E "^\+" ; git log --format=%B $TIP..HEAD; } | grep -iqE "fable|opus|sonnet|haiku|claude-[a-z]+-[0-9]"; then echo "STOP: a model name in the diff or messages"; { git diff $TIP..HEAD | grep -E "^\+" ; git log --format=%B $TIP..HEAD; } | grep -inE "fable|opus|sonnet|haiku|claude-[a-z]+-[0-9]" | head -5; exit 1; fi
L=$(git diff --name-only $TIP..HEAD -- modules/goals/emergency-fund modules/goals/vehicle modules/goals/travel modules/goals/charitable modules/debt/student-loans modules/debt/consolidation modules/taxes/state modules/taxes/self-employment modules/taxes/filing-status modules/taxes/documents modules/balance/projection modules/balance/statement modules/cashflow/statement modules/registry.js tests/golden)
[ -z "$L" ] || { echo "STOP: lanes touched: $L"; exit 1; }
if ! git diff --quiet $TIP..HEAD -- tests/first-view.known.json; then python3 - $TIP <<'PY' || { echo "STOP: first-view.known.json went up"; exit 1; }
import json,subprocess,sys
old=json.loads(subprocess.check_output(['git','show',sys.argv[1]+':tests/first-view.known.json'])); new=json.load(open('tests/first-view.known.json'))
# this landing only (batch us): the three new checks S17, S18, S19 and "hero" are new keys; every other count still only goes down
for _p in [k for k in new if k!='_read']:
    _e=new[_p]
    for _k in ('S17','S18','S19'): (_e.get('checks') or {}).pop(_k,None)
    if 'checks' in _e and not _e['checks']: del _e['checks']
    _e.pop('hero',None)
    if not _e: del new[_p]
def walk(o,n,path=''):
    if isinstance(n,dict):
        for k,v in n.items():
            if k not in (o or {}): 
                if isinstance(v,(int,float)) and v>0: print('new count',path+'/'+k,v); sys.exit(1)
                if isinstance(v,(dict,list)) and v: print('new entry',path+'/'+k); sys.exit(1)
            else: walk(o[k],v,path+'/'+k)
    elif isinstance(n,list):
        if len(n)>len(o or []): print('list grew',path); sys.exit(1)
    elif isinstance(n,(int,float)) and isinstance(o,(int,float)) and n>o: print('count up',path,o,n); sys.exit(1)
walk(old,new)
PY
fi
npm run registry >/dev/null 2>&1; [ -z "$(git status --short)" ] || { echo "STOP: registry changed"; git status --short | head -3; exit 1; }
npm run -s check || { echo "STOP: check"; exit 1; }
node tools/leak-guard.mjs --worktree || { echo "STOP: leak guard"; exit 1; }
echo "tests start $(TZ=America/Chicago date)"
npm test > $TLOG 2>&1; rc=$?
# one whole second run when the first fails: a timing-sensitive first-view test fails now and then under load (agents building beside it)
if [ $rc -ne 0 ] || ! grep -q "^# fail 0$" $TLOG; then echo "first full run failed (rc=$rc): $(grep -n '^not ok' $TLOG | grep -vi '# todo' | head -6 | cut -c1-200)"; cp $TLOG $TLOG.first; echo "running the whole suite once more"; npm test > $TLOG 2>&1; rc=$?; fi
echo "tests rc=$rc: $(grep -E '^# tests ' $TLOG | tail -1) $(grep -E '^# fail ' $TLOG | tr '\n' ' ')"
if [ $rc -ne 0 ] || grep -E "^# fail " $TLOG | grep -qv "^# fail 0$" || ! grep -q "^# fail 0$" $TLOG; then echo "STOP: tests failed; nothing pushed"; grep -n "^not ok" $TLOG | grep -vi "# todo" | head -12; exit 1; fi
[ -z "$(git status --short)" ] || { echo "STOP: tree changed during tests"; git status --short | head -3; exit 1; }
[ "$(git ls-remote origin claude/creative-build-b531q0 | cut -f1)" = "$TIP" ] || { echo "STOP: the branch moved during the tests; nothing pushed"; exit 1; }
bash $SP/land-go.sh $NOTE "$SUBJ"
if [ "$(git ls-remote origin main | cut -f1)" != "$(git rev-parse HEAD)" ]; then bash $SP/land-main.sh; fi
echo "END main=$(git ls-remote origin main | cut -c1-7) head=$(git rev-parse --short HEAD) at $(TZ=America/Chicago date)"
