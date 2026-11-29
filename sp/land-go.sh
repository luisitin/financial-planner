#!/bin/bash
# land-go.sh <note.py> <subject> : notes, checks, commit, gate, push branch, prime, push main, live-check. Stops at the first failure.
set -u
SP=$SP
cd $SP/land || exit 1
G="git -c user.name=Claude -c user.email=noreply@anthropic.com"
OLD=$(git ls-remote origin main | cut -f1); echo "old main ${OLD:0:7}"
step(){ echo "== $1"; shift; "$@" || { echo "STOP at: $*"; exit 1; }; }
step notes python3 "$1" . "$(date -u '+%Y-%m-%d %H:%M')" $SP
dups=$(sed -n '/^## Unreleased/,/^## \[/p' CHANGELOG.md | sort | uniq -d | grep -c "^- "); echo "changelog duplicate lines: $dups"
step check npm run -s check
step leak node tools/leak-guard.mjs --worktree
git add -A docs CHANGELOG.md
step commit $G commit -q -m "$2

Agent: claude-b
$(cat $SP/handover/trailer.txt)"
NEW=$(git rev-parse HEAD); echo "new ${NEW:0:7}"
step gate node tools/main-gate.mjs
step push-branch git push -q origin HEAD:claude/creative-build-b531q0
step prime env NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --prime --ref $OLD --timeout 25
step push-main git push -q origin HEAD:main
echo "== live-check"; NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --from $OLD --ref $NEW; rc=$?
if [ $rc -ne 0 ]; then echo "live-check rc=$rc, once more"; sleep 60; NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --from $OLD --ref $NEW; rc=$?; fi
echo "LIVE rc=$rc new=${NEW:0:7} at $(TZ=America/Chicago date '+%a %d %b %I:%M %p CST')"
