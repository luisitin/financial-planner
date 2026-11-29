# d2 build log (claude-b) -- Debts in one place
Worktree: d2/wt (detached from c4e226f). Base: ../base on port 9759; mine on 9750. Tools: d2/tools/*.mjs (before.mjs shots,
oldflow.mjs / newflow.mjs: the add flows in the browser, writing the saved plan; cmp.py compares two saved plans, ids aside).

## Item 1 (j2-F19, p4-cards-add-3pages): DONE
Reproduced: shots/1-before.png (empty Debts: "Add each loan, credit card and the mortgage as an account on the Net worth page").
Built: short form on Debts (add-debt.js + view.js), Credit cards' first-card button -> the form, "+ Add another card" -> the form.
Proof the saved plan is identical (old two-form flow on base vs new form on wt, cmp.py, ids normalised):
 blank plan typed card; renter typed student loan; family mortgage rate+payment left to guesses; family student loan all boxes
 left to guesses: only meta.createdAt/updatedAt/rev differ. (old-*.json / new-*.json in d2/)
Shots: shots/new-balance_liabilities-blank.png, shots/1-walk-blank-form.png, shots/1-walk-blank-added.png
First view (qa/first-view-node): plan worst 219/24/0 -> 217/24/3 (w/f/b; boxes within the list budget 5), empty 57/0/0 -> 98/1/3
 (budget 100/1/5, passes). figs unchanged (24 in first-view.known.json).
Tests: tests/ud-d2-debts.test.mjs (5), liabilities + credit-cards module tests pass. Pinned word changed: liabilities
 module.test "+ Add a loan or card" -> "+ Add another debt".
Not done in item 1: editing what you owe still happens on Net worth (the Debts row form edits rate and payments); removing a debt
 is still Net worth's Delete. For the lead: the guide's "debts" journey step "add" (modules/overview/guide/journeys.js, not my
 file) still sends to Net worth: old ask "Add every card, loan and mortgage with what you owe today (if accounts are listed
 already, tap + Add another account first), choose its kind under Type, like Credit card or Mortgage, then tap Add account."
 page balance/net-worth. Suggested new: page balance/liabilities, ask "Pick the kind, type what you owe, what you pay a month
 and the rate, then tap Add it (if debts are listed already, tap + Add another debt first)."

## Items 2, 3, 8 (payoff): DONE (one commit)
Reproduced: shots/2-before.png (family "Debt-free by March 2039", rollover in small print), 3-before/8-before (renter: gray
"$100 more a month..." line, ticks, five-figure hero). After: 2-after.png, 2-after-320.png, 2-after-dark-saved.png, 3-after.png
(chip tapped, green line + Undo), 8-after.png.
Walk (tools/walk-payoff.mjs): renter +$100 -> "Saved: $100 more a month. Debt-free by March 2030, $2,961 less interest." Undo ->
 "Undone: Debt-free by July 2030 now."; Type my own "abc" -> held at box, nothing saved; reload ok; family dark Save plan -> "Debt-free by March 2039".
compute.js: two NEW exports (ownWay, extraEffect); compute() untouched (proved by tools/inv.mjs below).
First view: payoff plan worst 165/7/2 -> 143/8/0 (budget 160/8/1): entry removed from tests/first-view.known.json (counts down).
Decisions: Save plan stays (journeys.js ownAction "Save plan", not my file) and stays filled as before (one filled button);
 order moved into "How this is worked out" as chips (S4/S7/S15 refused a "More options" fold holding a select);
 under the plain case chips show month only (R4 eight figures); "Your plan" card renamed "Pay more each month".
Pinned words changed on purpose: payoff module.test round-8 test rewritten for chips (same figures: $5,865 Dec 2029, $6,058
 snowball), gap #3 first-view regexes (hero, 📅, parts line, "29%"), S11 (+$100 chip instead of typed 75 + Save plan);
 liabilities module.test "29.0%"/"9.0%"/"27.0%" -> as typed.

## Item 4 (refinance): DONE
shots/4-before.png, 4-after.png (family, offer 5.5%/30y/$6,000). First view unchanged (60/4/4; households have no offer).
Pinned words changed: refinance module.test 3 regexes (hero now carries the sentence; green line "Compared: 5.25% over 20 years.").
Invariance: tests/ud-d2-invariance.test.mjs (+ .json digests written from the base copy at c4e226f, 336 cells: 48 households x 7
 computes): passes on the worktree.

## Item 5 (ratios): DONE
shots/5-before.png, 5-after.png (renter). First view: plan worst 71/4 -> 108/7 (budget 160/8, ok; no known entry).
Decision: meaning lines and the renter's long home-lender note stay in the fold (with them the renter's first view was 191 words /
 14 figures, over the answer budget 160/8); a bad grade is an amber pill (the kit has no red pill, base.css not mine).
Pinned words changed: ratios module.test family first view (card line words, verdict card), renter note asserted in the fold.


## Item 6 (mortgage): DONE
shots/6-before.png, 6-after.png (family). First view plan worst 220/24/2 -> 124/5/2; known.json mortgage entry lowered to {boxes:2}.
Pinned words changed: mortgage module.test S11 (year list now one shut row 'Year by year N years').


## Item 7 (empty debt pages): DONE
shots/7-before.png (renter: 'Add the mortgage as an account on the Net worth page...'), 7-after.png. Payoff's empty button already
 went to Debts (now the form). First view unchanged / lower (mortgage empty 50 -> 37 words, refinance 56 -> 29).
Pinned words changed: mortgage module.test C10 empty sentence; refinance share test renter sentence.


## Item 11 (More on this): DONE for Mortgage and Refinance; Credit score already had it once a score exists (not real there).
First view: mortgage 124 -> 144 words (budget 160), refinance 60 -> 81 words (budget 160): the card the item asks for; no known
 entry raised. shots: 11-after = the bottom of 6-after/4-after (Mortgage family, Refinance family).


## Items 9 and 12 (credit cards): DONE (one commit)
shots/9-before.png (= 12-before), 9-after.png (renter). First view renter 280/36 -> 274/36 (known entry 280/36, not raised).
Decision: a separate "Card limits in use" row made 6 sections (budget 5), so the share stays in the lede and the under-30% line
 sits under the list; "under 30% is what lenders like" dropped from the lede to keep 36 figures (the line under the list says 30%).
Pinned words changed: credit-cards module.test card row text (name + amount first), the 0% line "(an example: ...)" x2.
Not done (other builder's file): Consolidation's own 0% default (18 months, 4% fee, then 24%) is unchanged; for the lead: make it
 read the same example and say "an example" (modules/debt/consolidation, not mine).

## Item 10 (credit score): NOT DONE (ran out of room; stopped after whole items)
p4-score-notsure, p4-score-no-edit, p4-score-checkbox-layout, p4-score-jargon are untouched. Item 11's Credit score half was
 already true (its "More on this" shows once a score is saved).

## Looks (beyond each item's before/after)
320 px sweep (tools/ovf.mjs): 7 debt pages x blank, renterDebt, family: no sideways scroll, no page errors.
Dark 320: shots/new-balance_liabilities-blank-320dark.png, -renterDebt-320dark, new-debt_ratios-*-320dark; payoff dark saved
 2-after-dark-saved.png; payoff 320 2-after-320.png. Largest text size and amounts hidden: not looked at (not done).

## For the lead
- journeys.js (not mine), "debts" journey step "add": old ask "Add every card, loan and mortgage with what you owe today (if
  accounts are listed already, tap + Add another account first), choose its kind under Type, like Credit card or Mortgage, then
  tap Add account." on balance/net-worth -> suggested: page balance/liabilities, ask "Pick the kind, type what you owe, what you
  pay a month and the rate, then tap Add it (if debts are listed already, tap + Add another debt first)." The old ask still
  names buttons Net worth draws, so the guide test passes either way.
- journeys.js step "Your debts" ownAction "Save plan" and its asks: unchanged and still true (Save plan is still drawn).
- Consolidation (another builder's page) keeps its own 0% default (18 months, 4% fee): make it the same example and say so.
- Net worth (not mine) still has its own "Add something you owe"; editing what you owe and removing a debt stay there.

## Final checks (2026-11-29)
node --test over 13 first-view/more/modules/wording/static-host files + every touched module + golden-debt, debt-pages, payoff,
 ud-d2-debts (15), ud-d2-invariance, glossary, guide, one-answer, worked-balance, year-change, chance-draws invariance, crypto,
 categories: pass 16866, fail 0 (todo rows are claude-a's lanes). npm run -s check: OK. leak-guard --worktree: OK.
