#!/bin/bash
# pick2.sh <commit>...: like pick.sh, but a conflict only in qa/first-view-lib.mjs (PINNED_TITLES) is union-resolved too,
# and one in tests/first-view.known.json is merged page by page (mg/known-merge.py refuses when both sides changed a page).
SP=$SP
G="git -c user.name=Claude -c user.email=noreply@anthropic.com"
for c in "$@"; do
  out=$(bash $SP/pick.sh "$c" 2>&1); echo "$out" | grep -E "^(ok|CONFLICT|union|cannot)" ; 
  if echo "$out" | grep -q "^CONFLICT"; then
    u=$(git diff --name-only --diff-filter=U); how=""
    for f in $u; do
      case "$f" in
        qa/first-view-lib.mjs) python3 $SP/mg/union-conflict.py $f >/dev/null && ! grep -q "<<<<<<<\|>>>>>>>" $f && git add $f && how="$how union-titles" || { echo "stuck $c on: $f"; exit 1; };;
        tests/first-view.known.json) python3 $SP/mg/known-merge.py && node -e 'JSON.parse(require("fs").readFileSync("tests/first-view.known.json","utf8"))' && git add $f && how="$how known-by-page" || { echo "stuck $c on: $f"; exit 1; };;
        *) echo "stuck $c on: $u"; exit 1;;
      esac
    done
    $G -c core.editor=true cherry-pick --continue >/dev/null && echo "ok $c ($how )" || { echo "stuck $c"; exit 1; }
  fi
done
