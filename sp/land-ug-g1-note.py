import os, sys
ns = {}; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "land-ug-note-common.py")).read(), ns)
ns["main"]("g1", "The right account", "a bank file never goes to an account the person did not choose", [
"  No figure moved: transactions/import's compute only gained pure helpers (bankFileAccounts, guessFileAccount); the readers give the same rows for the same file and account.",
"  What changed for a person, with the invented family: Import's \"Which account is this file from?\" offers only checking, savings, cash and card accounts (and any account",
"  that already holds transactions), starts on \"Pick the account\", and \"Import 10 transactions\" stays off with \"Pick the account first\" beside it until one is chosen. A file",
"  whose name or first lines name exactly one account is guessed and said (\"This looks like your Visa card file.\"), with the box right there to change it. With one such",
"  account the page says where the file goes instead of asking. Read a statement uses the same list and rule; Check a statement lists only accounts that hold transactions.",
"  The owner's choices of 2026-09-16 (Import flow) and 2026-09-15 (Statement reader) stand as built. tests/worked-balance-invariance reads Import's page back through",
"  tests/ug-g1-words-back.mjs for the two invented plans that hold no account a bank file can belong to (they now open on \"First, add the account this file comes from\").",
"  Left for later, mine: the ledger's own add and edit form still starts on the plan's first account; the turned-off button shows a count before an account is picked;",
"  Read a statement scrolls sideways at 320 px because of its status pill (there before)."])
