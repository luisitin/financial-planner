import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ns = {}; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "land-ue-note-common.py")).read(), ns)
ns["main"]("e1", "Remove with Undo everywhere", "Remove with Undo, everywhere", [
"  No figure moved: no compute.js is in the diff. What changed for a person: on 43 pages taking one thing out of the plan no longer asks through the phone's grey pop-up. It goes at once and a",
"  green line where the row stood names it with one Undo (\"Deleted Green Cart Grocery, $36.32 on 10/4/2026.\", \"VTI and its 2 lots removed from Brokerage.\"), then \"... is back.\". A second",
"  removal while the first Undo is unused takes it along: \"Pat Example and Kim Sample removed.\", one Undo for both. Bulk and one-tap writes that asked first (File all, Link all, Use these",
"  amounts, Reset to defaults, Use this mix, Use age N) happen at once with the same Undo. Settings: \"Erase my plan from this phone\" sits apart, last, and keeps its question.",
"  The kit: ui.removeWithUndo(store, mutate, name, { text, back, at }) and ui.atRow(rows, line, index) in core/ui/dom.js, class .row-line in core/ui/base.css; the rule is in",
"  docs/CONVENTIONS.md (\"A Remove happens at once and says so, with an Undo\") and the newest docs/DESIGN_LOG.md entry. ui.confirm stays only for what an Undo cannot bring back.",
"  claude-a: goals/travel still asks \"Remove ...?\" through the pop-up; when you next touch it, one call of ui.removeWithUndo replaces the question (tests/ue-e1-remove-undo.test.mjs shows",
"  how a page is driven). codex, claude-a: new pages follow the rule; a row's own button never says \"Undo\". Not converted yet, and mine in the two tracks still to land or after them:",
"  balance/accounts, assets, liabilities, net-worth, cashflow/recurring, shared-costs, property/home, rental, retirement/contributions."])
