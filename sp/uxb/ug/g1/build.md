# ug/g1 build notes (p11-import-account-guess)
- base 05b262a; invariance digest of prepareImport over qa/fixtures/*.csv x family accounts (+ none) taken at base before any edit: 24f89846...
- helper: import/compute.js bankFileAccounts / guessFileAccount (distinct own-name words; file name first, then lines above first dated line).
- Import CSV path: no first-account default; disabled Import + "Pick the account first"; guess line as field help; one account -> sentence + add link. YNAB/Monarch/Mint (byName) path keeps its own "Pick one" + fieldError behaviour, now with the shared list. OFX/QIF/CAMT path unchanged (its own kind-aware guess).
- Statements: same list, placeholder, Read off until file+account, guess by file name (sets kind).
- Reconcile: options = accounts with lines via helper.
- Ledger hand-entry list left alone (not a one-line change: the default account line too).
- Walk: scratchpad/uxb/ug/g1/walk (ports 9761, 9762, stopped by pid via kit serve().stop()).
