# e1 design: Remove with Undo, everywhere

Base 521adb8. Worktree uxb/ue/e1/wt. Findings read in full: j2-F14, p2-remove-browser-dialog-no-undo, p5-remove-native-confirm,
p6-native-confirm, p10-02, p11-native-confirm, p11-categorize-no-undo, p13-erase-copy. Decided pattern: Expenses/Income
(batch uc, DESIGN_LOG 2026-11-26 "Remove at once, with Undo"): the row goes at once; a green line says what went, in the
person's own words; one outlined Undo (ui.undoable + ui.notice(..., { undo, undone })); "X is back." after.

## What the person sees now
A tap on Remove (or "Delete this transaction", "File all 8 suggested", "Use these amounts", "Reset to defaults"...) opens the
phone's own grey pop-up, titled with the web address ("127.0.0.1 says"), with OK / Cancel. It names little ("Remove this
rule?"), looks like an error, and after OK the thing is gone for good: the green line (where there is one) has no Undo and
usually goes after 4-5 seconds.

## The helper (item 1)
`ui.removeWithUndo(store, mutate, name, { text, back } = {})` in core/ui/dom.js (additive; nothing else in the kit changes).
- makes the change at once through `ui.undoable` (one store.update); returns null when the tap changed nothing;
- else `{ name, text, back, undo, opts(set), notice(set) }`: `text` = "`<name>` removed." (or the page's own `text`),
  `back` = "`<name>` is back." (or the page's own); `opts(set)` = the notice options `{ undo, undone }` where `undone` calls
  `set(ui.undoneWords(r, back))` so the page shows "X is back." on its next draw; `notice(set)` = the drawn green line
  `ui.notice("ok", text, opts(set))`.
- a page keeps the returned object in its module-level `pending` and draws `pending.notice((t) => { pending = t; })` on the
  next render, where it drew its confirmation before; a green line with an Undo has no timer (it lives until the next draw).
- Undo puts back exactly what that tap took (same id, same place, the rows that went with it), works once and only on the
  same page (ui.undoable's rules).
Rule written in docs/CONVENTIONS.md, replacing "Every Remove asks first":
**A Remove happens at once and says so with an Undo** (`ui.removeWithUndo`); `ui.confirm` only for what an Undo cannot put
back (erasing the whole plan or this device's copy, a backup or a file laid over the plan), and its words say plainly what
will be lost and how to keep it.
Test: tests/ue-e1-remove-undo.test.mjs (plan after Undo deep-equal to before; the line names the thing; Undo works once;
null when nothing changed; words after Undo).

## Per group: what they will see (exact words; figures from the invented households)
(2) Transactions
- Ledger "Delete this transaction": at once; "Deleted Green Cart Grocery, $129.12 on 11/03/2026." + Undo; "Green Cart Grocery is back."
- Rules "Remove this rule": "Rule removed: “kroger” → Groceries. Transactions it already filed keep their category." + Undo; "The rule is back."
- Categories Remove / Hide / nest / merge: no pop-up; the question's facts move into the green line ("Coffee removed. 3
  transactions that used it have no category now." / the nest and merge lines already said) + Undo.
- Categorize (p11-categorize-no-undo): a row filed: "Filed under Groceries: 2 transactions from Corner Market. Every Corner Market
  Dayton from now on goes there too." + Undo (takes back the category on the lines and the rule); "Corner Market is back on
  the list to file, and the rule is gone." Drawn where the row stood in the list. "File all 8 suggested": at once,
  "Filed 8 transactions from 3 payees. From now on, new ones from them go to the same places." + Undo.
- Import's Past imports "Undo" (removes a file): at once; "Removed the 42 transactions from chase.csv." (+ balance words, as
  now) + Undo that brings the file, its lines, the balance and its categories back.
- Statements "Undo": same as Import, with a green line it never had.
- Duplicates "Remove the copy" / "Remove all 3 copies": at once with Undo; "The copies are back."
- Transfers "Link" / "Link all 4": at once with Undo; "Back as they were: not linked."
- Reconcile "Remove": at once with Undo; "The check is back."
(3) Insurance: policies, health: "Ana's term life removed." + Undo.
(4) Goals: goals "Replace Bo's car removed." + Undo; prioritizer "Use these amounts": at once, the green line names the
  goals and amounts it changed, + Undo.
(5) Investments: tax-lots "Lot of VTI (200 shares, bought 3/10/2021) removed. The shares stay on Holdings." holdings "VTI
  and its 2 lots removed from Brokerage." crypto (sale removed; staking reward "Use this" at once with Undo), employer-stock.
(6) Household: contacts, life-events, calendar, documents, kids-money (Add to spending: at once with Undo, the sentence that
  was the question becomes the green line), people (the retired question is a real question, not a removal: kept).
(7) Estate: inheritance, digital, legacy, gifting. (8) Career: business (Use these costs: at once with Undo), equity (shares,
  grants, deferred plan), offer-compare. (9) Retirement: annuities, pensions; monte-carlo and withdrawal-order "Use this ..."
  already carry an Undo: the pop-up goes, the green line says what changed. (10) Scenarios compare (remove a what-if),
  goal-seek (Use age N: at once with its Undo), taxes hsa-fsa receipt, capital-gains sale, AI categorizer (File all /
  change a rule: at once with Undo).
(11) System: assumptions "Reset to defaults" and diagnostics "Fix" become undoable (no pop-up). Backups restore and Settings'
  erase / replace from file keep a confirmation (an Undo cannot bring a plan back once it is replaced on every device), in
  plain words that say what is lost. p13-erase-copy: the red button becomes "Erase my plan from this phone", moved out of
  the row beside Download into its own quiet fold "Start over" at the end of the section, with one line "Download a copy
  first: once erased, it cannot be brought back."; the question: "Erase your plan from this phone? Everything you typed here
  is deleted from this phone and cannot be brought back. Download a copy first if you may want it."

## Files
core/ui/dom.js (one export), docs/CONVENTIONS.md, the view.js + README.md + tests of the pages above; tests/ue-e1-remove-undo.test.mjs
(helper + a generic drive over the converted pages: render in fake DOM, tap Remove, no confirm asked, plan changed, tap Undo,
plan deep-equal to before), tests/ue-e1-words-back.mjs if a stored digest pins changed words.

## Tests that pin present behaviour (grep before change)
goals/goals module.test (stand-in ui without undoable), kids-money, business, equity module.tests (ui.confirm stand-ins
counting questions), tests/uc-c2-your-month (cashflow, not touched). Each one changed on purpose is listed in decisions.

## How nothing else moves
No compute.js in the diff (git diff 521adb8 --stat -- '*compute.js' empty). The views' writes are the same mutations as
before, wrapped in ui.undoable. first-view counts before and after with qa/first-view-node.mjs. The wide list at the end.
