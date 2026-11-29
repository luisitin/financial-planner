#!/bin/bash
# prep-ud2.sh: after tracks d2 and d3 have landed: a worktree at the new tip with track d1's commits picked, a base copy, the round's script
SP=$SP
cd $SP/land || exit 1
TIP=$(git ls-remote origin claude/creative-build-b531q0 | cut -f1)
[ "$TIP" = "$(git ls-remote origin main | cut -f1)" ] || { echo "STOP: branch and main differ"; exit 1; }
mkdir -p $SP/uxb/ud2/d1
git worktree add -q --detach $SP/uxb/ud2/base $TIP || exit 1
git worktree add -q --detach $SP/uxb/ud2/d1/wt $TIP || exit 1
cd $SP/uxb/ud2/d1/wt && bash $SP/pick2.sh $(git -C $SP/uxb/ud/d1/wt rev-list --reverse c4e226f..HEAD) || { echo "STOP: pick"; git status --short | head -8; exit 1; }
for f in design.md build.md design-log.md; do cp $SP/uxb/ud/d1/$f $SP/uxb/ud2/d1/; done
python3 $SP/uxb/mk-ud2.py ${TIP:0:7} && git log --oneline -6 | cut -c1-100 && git status --short | head -5
