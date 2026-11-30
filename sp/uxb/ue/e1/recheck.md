# Re-check of track e1 (Remove with Undo, everywhere), head 779aa28, 2026-11-30

Closed: e1-P1 to e1-P10, e1-G1 (narrowed), e1-G3. Ready to land: yes (landed as af8ccc3).

## New problems
- Severity 1. After a removal, leaving the page and coming Back redraws the old green line ("Pat Example removed. Undo").
  The Undo still works and the plan stays right. Evidence: after Back the line is shown and the Undo restores the
  contact (2 contacts). Seen on Household > Contacts; the line is the kit's (ui.removeWithUndo in core/ui/dom.js).

## Left open (small)
- e1-P5c (2): retirement/contributions "Remove this contribution" has no Undo and names nothing.
- e1-G1b (2): balance/accounts, assets, liabilities, net-worth, cashflow/recurring, shared-costs, property/home, rental and
  goals/travel were listed as not converted (batch ue's other two tracks converted most of them with their own code).
- e1-G2 (2): an Undo lives only on its page and ends when the person leaves it (accepted, in the design log).
- e1-G4 (1): "File all N suggested" writes lasting rules in one tap; the green line gives the count and an Undo.
