# uf/f4 fix: P4 (Forecast and Bills pair outgoing charges the same way)

## What is built
- modules/cashflow/forecast/compute.js: new `standInsOf(plan, rec, exp, found, typed)`. In step 2 an OUTGOING typed line
  (kind "expense": Expenses lines, debtLines rows, debtPlanLine row) is covered only when `rec.inPlan` names it: its
  `expenseId`, or its `debtId`. Income keeps Forecast's own word test, same-money test and pay-deposit pairing, unchanged.
  A line a charge stands for is added to `countedIds`, so `pairedCharges` (step 2b, unchanged) leaves out a charge that may
  be inside it (this is what puts Tidewater Power in "Left out" beside "Electric, water, gas").
- Debts mapping: inPlan's `debtId` is a plan.debts id; the Debts (liabilities) row id is that debt's `accountId`. So a charge
  stands for Forecast's `debt-<accountId>` line (payment kept only on Debts), else for the Expenses line Expenses matched to
  that row (`exp.debtMatches[accountId]`: card-gap's Toyota charge stands for "Car payment").
- "Other loan payments" rest row (Forecast's single `debt-all` line, "Loan and card payments (from Debts)") and the plan
  row (`debt-plan-extra`, the extra on Pay off debts): nothing stands for them; they are sums no single charge pays, so they
  are always counted by themselves. A debt with no id (hand-made test plans only; saved debts always carry one) is not matched.
- `pairing: false` takes the old path for every line (stored digests met: tests/uf-f3-invariance.json, month-agree,
  ue-e2, worked-balance).

## Tests
- tests/uf-f4-pairing.test.mjs (new): over all 144 households of tests/uf-f3-plans.mjs: (i) found charges counted on their
  own dates = Bills' found rows + stand-ins; (ii) every live typed bill with a date ahead counted once (itself xor its stand-in),
  and a debt Bills says a charge pays is not paid again from Debts; (iii) left out = billsOf().maybe; (iv) pairing:false
  equals the stored pre-batch digest; plus the family ($260 on the 1st, Tidewater left out and named, 3 left out, $16,729.00,
  lowest Dec 6 $11,037.00).
- tests/uf-f3-forecast.test.mjs: family figures, gone/came events, left-out words and the "3 charges" how-words updated (comments).
- tests/uf-f3-invariance.test.mjs: "only spending comes down" narrowed to "only spending moves" (comment: a bill a charge stood
  for by the word test comes back, so spending can go up). The stored JSON is unchanged and still met.
- modules/cashflow/forecast/module.test.mjs, "a Debts line is covered by the bank's payment under the lender's name": the old
  assertions now run under pairing:false; the new count is pinned beside them (Navient stands for the student loan; Chase
  autopay is a bill of its own on Bills, so the Visa payment is counted too).

## What moved against the commit as it stood (HEAD 3ecf6c9), 90-day spending and lowest day (s/rec.mjs, s/evdiff.mjs)
- familyPlan + regular charges: $16,135.00 -> $16,729.00; lowest $11,297 Dec 6 -> $11,037 Dec 6. Tidewater Power ($62, 18th) no longer stands for "Electric, water, gas" ("water" in "tidewater"); the $260 line is counted on the 1st and Tidewater is left out.
- heldPlan + regular charges: same as the family ($16,135.00 -> $16,729.00; $11,297 -> $11,037, Dec 6), same reason.
- cardGapPlan: $16,147.90 -> $16,123.60; lowest $15,700 today (same). Dayton Power Light ($188.10) left out beside "Electric, water, gas", which City of Dayton Water stands for (now counted as counted); "Car and home insurance" ($540, Feb 1) counted again: the mortgage charge's word "home" covered it before, Bills does not pair them.
- cardGapPlan + bank lines: same as cardGapPlan, same reason.
- cardGapPlan + regular charges: $16,661.68 -> $16,520.92; lowest $15,700 today (same). Dayton Power Light ($164.92) and Tidewater Power left out beside "Electric, water, gas"; "Car and home insurance" counted again.
- 01-single-adult + regular charges: $9,105.00 -> $9,102.00; lowest $6,965 Dec 6 -> $6,966 Dec 12. Bills says Ironworks Gym ($39) is the typed "Streaming" ($40) by amount: the gym is counted on the 12th instead of Streaming on the 1st, and is no longer left out.
- 10-student-and-starter + regular charges: $7,305.00 -> $7,311.00; lowest -$85 Dec 6 -> -$25 Dec 6. Bills says Tidewater Power ($62) is the typed "Utilities (share)" ($60) by amount: Tidewater counted on the 18th instead of $60 on the 1st, no longer left out.
- Every other household: unchanged (137 of 144).

## Checks
See the structured result (narrow list, check, leak guard, wide list).

## Screens (shots/f4-forecast.png, shots/f4-bills.png, 390 px, family with bank file, port 9781)
Forecast: "-$260 Electric, water, gas" on Tue Dec 1; lowest Sun Dec 6 $11,037; $16,729 out; Left out line names Streamwell,
Ironworks Gym and Tidewater Power (3). Bills: "Electric, water, gas $260" in the list; "3 more charges your bank shows ($117
a month) may already be in these". Same bills, same three left out. No sideways scroll.

## Not done
- The charges one typed line may hold can add up to more than the line (Streamwell $15.99 and Ironworks Gym $39 against
  "Streaming" $48; card-gap Kroger about $1,916 a month against Groceries $953). That is Bills' own pairing; changing it changes
  Bills' total. Left for the lead, for both pages at once.
- Bills ties a charge to a debt by the account's name only, not the lender ("CHASE CREDIT CRD AUTOPAY" does not pay "Visa
  card" on Bills), so both pages now count the autopay and the Visa payment; Forecast's old count tied them by the lender.
  Changing it is a Bills change (inPlanOf), outside this fix.
