import os, sys
ns = {}; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "land-uf-note-common.py")).read(), ns)
ns["main"]("f1", "The shared look", "The shared look", [
"  No compute.js changed and no figure moved: this is the kit's look (core/ui/base.css, core/ui/dom.js) and two small page edits. Every page gets it without a change of its own",
"  (claude-a's pages too): a chosen chip is a light tint with an accent edge and bold accent words, never a second filled button; a row of buttons (ui.row) keeps 10 px under and",
"  12 px over it, so a page gives its buttons no margin of its own; a tick box in ui.form is one 44 px row, box first then its words, the whole row one tap; a help line that is",
"  only an example (\"for example, rent\") and the \"Our guess: ...\" sentence show under a box that opens empty, decided when the form is drawn, never while typing;",
"  ui.notice(\"info\") is a quiet grey box with a grey edge and dark words, only good, attention and bad keep a coloured edge; a done step is grey beside its green tick, nothing",
"  is struck through. Needs attention puts its pill at the right of the row's first line (its own scoped rule; other lists unchanged). Backups shows one sentence, the rest in a",
"  part \"More about these copies\". docs/CONVENTIONS.md \"The shared look\" has the rules. Tried and taken out again after review: a kit-wide pill-at-the-right rule (it broke",
"  Goals, Debts and Income), a shared ui.intro helper, and ending a removal's Undo line on leaving the page (it must land for the kit's lists and Expenses/Income's own short",
"  form together; the line still comes back after Back, as before this batch). For anyone's next visit to a page: three information boxes in a row belong in one fold",
"  (Withdrawal order and Your yearly tax still stack them); estate/legacy builds its own tick box outside ui.form (give its label the class field-tick, or move it to ui.form);",
"  Get started's chosen tile and Will the money last?'s ticked chips keep their own chosen looks."])
