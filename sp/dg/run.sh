#!/bin/bash
SP=$SP
FILES="modules/investments/crypto/module.test.mjs modules/transactions/categories/module.test.mjs tests/chance-draws-invariance.test.mjs tests/year-change-invariance.test.mjs tests/worked-balance-invariance.test.mjs"
cd $SP/land || exit 1
rm -f $SP/dg/base.* $SP/dg/new.*
echo "== pass 1: write the digests again on the new code"; PRINT=1 node --test $FILES > $SP/dg/print1.log 2>&1; grep -E "^# (tests|pass|fail)" $SP/dg/print1.log | tr '\n' ' '; echo
python3 $SP/dg/cells.py $SP/land
echo "== pass 2: the old code says what was behind the old digests"; (cd $SP/uxb/ud/base && git rev-parse --short HEAD && NODE_OPTIONS="--import=$SP/dg/hook.mjs" RAWOUT=$SP/dg/base RAWNEED=$SP/dg/need.txt node --test $FILES > $SP/dg/base.log 2>&1; grep -E "^# (tests|pass|fail)" $SP/dg/base.log | tr '\n' ' '; echo)
echo "== pass 3: the new code says what is behind the new digests"; PRINT=1 NODE_OPTIONS="--import=$SP/dg/hook.mjs" RAWOUT=$SP/dg/new RAWNEED=$SP/dg/need.txt node --test $FILES > $SP/dg/new.log 2>&1; grep -E "^# (tests|pass|fail)" $SP/dg/new.log | tr '\n' ' '; echo
cat $SP/dg/base.* 2>/dev/null | wc -l; cat $SP/dg/new.* 2>/dev/null | wc -l
git -C $SP/land diff --stat -- '*.json' | tail -8
echo DONE
