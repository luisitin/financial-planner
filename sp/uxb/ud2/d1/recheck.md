# ud2/d1 recheck (skeptic), head 2b9fe19 on 521adb8, 2026-11-30

Closed (re-run, not trusted): P1, P2/G3, P3/G4, P4, P6/G5, P7, P8, P9, P12, P13, G1, G2, G6.
Left on purpose (written down by builder, not severity 3): P5 second half (skip pages), P10 (tap guard), P11 (claim corrected).

Evidence
- P1: rowfit on all 158 pages, family 320 Largest: 0 clipped; Sam 390 Largest: 0 clipped, no page wider than 390. "Next: Bills and regular payments" wraps inside its row (H70) at 320 Largest. Estate documents 390 Largest: bottom note 14..376, row link ends 307 inside 376. Debts 320 Largest after save: page 320 wide, no element past the screen, one-sentence note. (overview/pages showed 334 in the long walk only; on a fresh load it is 320, the same as the old app: carry-over from the page before in the walk. reports/plan-summary is 344 in the old app too.)
- P2: #/balance/liabilities?guide=debt&step=add as Sam (24): "Pick the kind, type what you owe ... tap Add it (if debts are listed already, tap + Add another debt first)"; Credit card 1800/60/24.9 turns the step done ("Next: Pick payoff order").
- P3: only SPARE_PAGE constant says the page; remaining "Next best action" are comments.
- P4: Debts for family has its own button (no row); topic chain test says nothing in Debt leads to Debts. P6/G5: Sam 390 Largest: crypto, consolidation, hsa-fsa, overview/pages all "Back to your plan: Set your first goal". P7: family Debts add Credit card, edit rate: "Saved Credit card. Our guess for its payment went from $70 to $40 a month: type the real one when you have it." (one sentence, 390 and 320 Largest). P8: All pages Debts "Loans and cards", head "158 pages."; Help section counts add to 158. P9: new phone Settings and Help: "Set up my plan ›". 
- Tests: the 56-file wide list 1414 pass / 1 fail; first-view*, more, modules, wording*, static-host 435 pass 0 fail (12 todo of claude-a); npm run check OK; leak-guard --worktree OK.
- The one failure: tests/ud-d3-invariance.test.mjs "the words did change somewhere": it compares with ../../base, which here is 521adb8 and already holds d3's words, so they cannot differ (same before this round, per builder; logic confirmed). In the real checkout there is no ../../base, so it skips. Severity 1: make the test skip or take UD_D3_BASE when base is not older.

Ports 9742, 9743 used and stopped. Scratch: recheck/ (rowfit, debts, estate, txt scripts, shots).
