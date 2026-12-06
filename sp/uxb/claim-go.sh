#!/bin/bash
# claim-go.sh <claim.py> "<subject>": a workboard-only commit on the tip, check, leak guard, gate, push branch, prime, push main, live-check
set -u
SP=$SP
cd $SP/land || exit 1
G="git -c user.name=Claude -c user.email=noreply@anthropic.com"
git fetch -q origin claude/creative-build-b531q0
TIP=$(git ls-remote origin claude/creative-build-b531q0 | cut -f1)
[ "$(git ls-remote origin main | cut -f1)" = "$TIP" ] || { echo "STOP: main and the branch differ"; exit 1; }
git checkout -q --detach $TIP || exit 1
[ -z "$(git status --short)" ] || { echo "STOP: land tree not clean"; exit 1; }
python3 "$1" . "$(date -u '+%Y-%m-%d %H:%M')" || exit 1
[ "$(git status --short | tr -d ' ')" = "Mdocs/WORKBOARD.md" ] || { echo "STOP: more than the workboard changed"; git status --short; exit 1; }
npm run -s check || { echo "STOP: check"; exit 1; }
node tools/leak-guard.mjs --worktree || { echo "STOP: leak guard"; exit 1; }
git add docs/WORKBOARD.md
$G commit -q -m "$2

Agent: claude-b
$(cat $SP/handover/trailer.txt)" || exit 1
echo "new $(git rev-parse --short HEAD)"
node tools/main-gate.mjs || { echo "STOP: gate"; exit 1; }
git push -q origin HEAD:claude/creative-build-b531q0 || { echo "STOP: push branch"; exit 1; }
bash $SP/land-main.sh
git ls-remote origin claude/creative-build-b531q0 main | cut -c1-60
