# um/m4 build notes (p6-holdings-first-view, p6-holdings-add-errors)
- Empty-form case checked in code: required boxes -> kit's "invalid" listener draws words at each box and a count line; walk with a 1 s wait shows them (shots/before-empty.png). Reviewer's second tap fell inside the 0.8 s tap guard.
- Net worth counts account.balance (countedBalance); holdings never feed it. No one-tap "use holdings" save exists -> link to Net worth ?edit=<id>&back=investments/holdings.
- compute additions: byAccount[].differs, gapWarnings.
- Seen but not mine: at 320 px a long class pill ("Balanced or target-date fund") overlaps the gain under the value in a holding row (row layout, pre-existing).
