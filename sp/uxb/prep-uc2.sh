#!/bin/bash
# prep-uc2.sh: after tracks c2 and c3 have landed: a worktree at the new tip with track c1's commit picked, a base copy, the round-2 script
SP=$SP
cd $SP/land || exit 1
TIP=$(git ls-remote origin claude/creative-build-b531q0 | cut -f1)
[ "$TIP" = "$(git ls-remote origin main | cut -f1)" ] || { echo "STOP: branch and main differ"; exit 1; }
mkdir -p $SP/uxb/uc2/c1
git worktree add -q --detach $SP/uxb/uc2/base $TIP || exit 1
git worktree add -q --detach $SP/uxb/uc2/c1/wt $TIP || exit 1
cd $SP/uxb/uc2/c1/wt && bash $SP/pick2.sh $(git -C $SP/uxb/uc/c1/wt rev-list --reverse 0ab3d75..HEAD) || { echo "STOP: pick"; exit 1; }
for f in design.md build.md critic-guard.md critic-person.md design-log.md; do cp $SP/uxb/uc/c1/$f $SP/uxb/uc2/c1/; done
cp $SP/uxb/uc/c1/fix.md $SP/uxb/uc2/c1/fix-round1.md; cp $SP/uxb/uc/c1/recheck.md $SP/uxb/uc2/c1/recheck-round1.md
python3 $SP/uxb/mk-uc2.py ${TIP:0:7} && git -C $SP/uxb/uc2/c1/wt log --oneline -2 | cat && git -C $SP/uxb/uc2/c1/wt status --short | head -5
