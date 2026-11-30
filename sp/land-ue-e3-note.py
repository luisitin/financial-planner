import os, sys
ns = {}; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "land-ue-note-common.py")).read(), ns)
ns["main"]("e3", "What you own, and your home", "What you own, and your home", [
"  One compute.js changed, on purpose: goals/house now counts what selling the current home leaves, for a household that owns. Older stored digests read the changed type names back through tests/ue-e3-words-back.mjs; Net worth's redrawn page text is left out of two stored-digest",
"  tests (tests/one-figure-invariance, tests/worked-balance-invariance), its compute digests stay in. What changed for a person, with the invented family: Net worth opens on the",
"  answer (\"$287,100\", then \"You own $572,700 and owe $285,600.\"), lists what you own and what you owe apart, opens a row's form under that row, and Delete acts at once with an",
"  Undo. Its rows keep Edit and Delete in sight: the owner's choice of 2026-09-15 stands (docs/OPTIONAL.md R9 row 10). Its cash line is Cash on hand's own figure and words.",
"  Cash on hand says the answer once (\"0.9 months covered\") and the months to aim for change in place (3, 6, 12 or your own). What you own picks no kind for you and asks four",
"  things first. Your home says what a year of owning leaves out and labels the figures ahead. A big purchase and Renovation say what is missing instead of answering zeros. The",
"  home goal for a family that owns counts what selling leaves ($92,200, Your home's own figure). Life insurance gives one line each when two people are short.",
"  One list of account type names is used everywhere (\"Roth (tax-free later)\", \"A home or land\"). Removals on What you own, Accounts, Rental and Your home's jobs act at once with Undo.",
"  claude-a: balance/statement still works out its own months covered; balance/liquidity exports runwayMonths and the words \"covers N months of the bills you have to pay\" when you",
"  next touch it. For later, mine: Get started should ask an owner \"Would you sell your home to buy the next one?\" (until then the home goal assumes yes and says so); Account",
"  detail's Undo line stands at the top after leaving and coming Back; docs/CONVENTIONS.md still lists balance/accounts, assets, net-worth, property/home and rental as not",
"  converted to the kit's ui.removeWithUndo: they remove at once with an Undo through their own code; moving them onto the kit's call is a later small change."])
