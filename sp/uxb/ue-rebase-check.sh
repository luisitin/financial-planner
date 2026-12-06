#!/bin/bash
SP=$SP
for t in e1 e2 e3; do
  cd $SP/uxb/ue/$t/wt || exit 1
  INV=$(for f in modules/*/*/invariance*.json; do echo $(dirname $f)/module.test.mjs; done | sort -u)
  CH=$(git diff --name-only 6a1ff21..HEAD | grep 'module.test.mjs$\|^tests/.*\.test\.mjs$' | sort -u)
  node --test --test-concurrency=3 tests/*invariance*.test.mjs $INV modules/overview/guide/module.test.mjs modules/ai/glossary/module.test.mjs tests/ud-d1*.test.mjs tests/first-view*.test.mjs tests/more.test.mjs tests/modules.test.mjs tests/wording*.test.mjs tests/static-host.test.mjs $CH > $SP/uxb/ue/$t/rebase-check.log 2>&1
  echo "$t: $(grep -E '^# (tests|pass|fail)' $SP/uxb/ue/$t/rebase-check.log | tr '\n' ' ')"
  grep -q "^# fail 0" $SP/uxb/ue/$t/rebase-check.log || python3 $SP/fails.py $SP/uxb/ue/$t/rebase-check.log | cut -c1-420 | head -30
  npm run -s check > $SP/uxb/ue/$t/rebase-npmcheck.log 2>&1; echo "$t check rc=$?"; tail -3 $SP/uxb/ue/$t/rebase-npmcheck.log | cut -c1-200
done
