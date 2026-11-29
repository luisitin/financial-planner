#!/bin/bash
# pick2.sh <commit>...: like pick.sh, but a conflict only in qa/first-view-lib.mjs (PINNED_TITLES) is union-resolved too
SP=$SP
G="git -c user.name=Claude -c user.email=noreply@anthropic.com"
for c in "$@"; do
  out=$(bash $SP/pick.sh "$c" 2>&1); echo "$out" | grep -E "^(ok|CONFLICT|union|cannot)" ; 
  if echo "$out" | grep -q "^CONFLICT"; then
    u=$(git diff --name-only --diff-filter=U)
    if [ "$u" = "qa/first-view-lib.mjs" ]; then
      python3 $SP/mg/union-conflict.py qa/first-view-lib.mjs >/dev/null && ! grep -q "<<<<<<<\|>>>>>>>" qa/first-view-lib.mjs && git add qa/first-view-lib.mjs && $G -c core.editor=true cherry-pick --continue >/dev/null && echo "ok $c (union PINNED_TITLES)" || { echo "stuck $c"; exit 1; }
    else echo "stuck $c on: $u"; exit 1; fi
  fi
done
