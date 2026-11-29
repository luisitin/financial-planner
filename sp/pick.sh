#!/bin/bash
# pick.sh <commit>... : cherry-pick in the current worktree; union-merge the append-only docs, regenerate the registry.
G="git -c user.name=Claude -c user.email=noreply@anthropic.com"
for c in "$@"; do
  if $G cherry-pick "$c" >/dev/null 2>&1; then echo "ok $c"; continue; fi
  for f in $(git diff --name-only --diff-filter=U); do
    case "$f" in
      CHANGELOG.md|docs/DATA_MODEL.md|docs/MODULE_CATALOG.md|docs/WORKBOARD.md|docs/TEAM.md|*.md)
        git show :1:"$f" > /tmp/pk.base; git show :2:"$f" > /tmp/pk.ours; git show :3:"$f" > /tmp/pk.theirs
        git merge-file --union -p /tmp/pk.ours /tmp/pk.base /tmp/pk.theirs > "$f"; git add "$f"; echo "union $f (review it)";;
      modules/registry.js) git checkout --ours "$f" 2>/dev/null; npm run -s registry >/dev/null; git add "$f"; echo "registry regenerated";;
      *) echo "CONFLICT $c in $f"; exit 1;;
    esac
  done
  $G -c core.editor=true cherry-pick --continue >/dev/null || { echo "cannot continue $c"; exit 1; }
  echo "ok $c (with merges)"
done
