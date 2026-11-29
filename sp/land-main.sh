#!/bin/bash
# land-main.sh : after the gate passed and the branch is pushed: prime (up to 3 tries), push main, live-check (up to 2 tries)
SP=$SP
cd $SP/land || exit 1
OLD=$(git ls-remote origin main | cut -f1); NEW=$(git rev-parse HEAD)
[ "$(git ls-remote origin claude/creative-build-b531q0 | cut -f1)" = "$NEW" ] || { echo "STOP: branch tip is not HEAD"; exit 1; }
echo "old ${OLD:0:7} new ${NEW:0:7}"
ok=1
for i in 1 2 3; do
  out=$(NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --prime --ref $OLD --timeout 25 2>&1); rc=$?
  echo "$out" | grep -v "UNDICI\|trace-warnings" | tail -6
  if [ $rc -eq 0 ]; then ok=0; break; fi
  if echo "$out" | grep "^  - " | grep -qv "HTTP 50[0-9]"; then echo "STOP: prime failed on something other than a 5xx"; exit 1; fi
  echo "prime try $i: only 5xx from Pages, waiting 90 s"; sleep 90
done
[ $ok -eq 0 ] || { echo "STOP: prime kept failing"; exit 1; }
echo "== push main"; git push -q origin HEAD:main 2>&1 | tail -3
[ "$(git ls-remote origin main | cut -f1)" = "$NEW" ] || { echo "STOP: main did not move"; exit 1; }
echo "main moved at $(TZ=America/Chicago date '+%a %d %b %I:%M %p CST')"
for i in 1 2; do
  out=$(NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --from $OLD --ref $NEW 2>&1); rc=$?
  echo "$out" | grep -v "UNDICI\|trace-warnings" | tail -8
  [ $rc -eq 0 ] && break; echo "live-check try $i rc=$rc"; sleep 90
done
echo "LIVE rc=$rc new=${NEW:0:7} at $(TZ=America/Chicago date '+%a %d %b %I:%M %p CST')"
