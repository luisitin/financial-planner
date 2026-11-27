# a1 recheck (skeptic), worktree wt, head c9c91c6 on 43cb4f0

Checks: node --test (liabilities, net-worth, expenses, goals, spark, look, one-figure-invariance, place, left2-fix1, followups-leftover2, guesses, setup, first-view/*, more, modules, wording*, static-host): 1078 tests, 1066 pass, 0 fail, 12 todo. npm run -s check OK. leak-guard --worktree OK. first-view.known.json only went down (net-worth figs 22 -> 20).
Walks (recheck/walk.mjs, walk2.mjs; shots recheck/*.png): 390 and 320 px on Net worth, Debts (renter, Visa $50), Expenses, Goals: no horizontal scroll, no page errors. Net worth: Saved totals row opens, Remove keeps it open, status follows ("3, last 11/1/2026" -> "2, last 9/1/2026" -> "3, last <today>").

| id | verdict | evidence |
|---|---|---|
| a1-P1 | closed | tile shows "1/1/2026" left and "today" right under the line (page text, not in the svg), 390 and 320 px. |
| a1-P2 | closed | no two-tile bar; a bar in each tile, aria "82% of your month" / "18% of your month"; stacked at 320 px each tile carries its own (262 px wide). |
| a1-P3 | closed | status reads "1 only on your plan". |
| a1-P4 | closed | blue lengths 80%, 81%, 93% (Mastercard) then Visa 87% of scale plus red end; rank order of blue now follows months (55 vs 59 months). |
| a1-P5 | closed | key only says what is drawn ("A red end: ..." with only the red-ended bar; "faded end" in the renter case which has faded ends). |
| a1-P6 | closed, residual sev 1 | fixed another way (trackless bar, biggest bill full width) because the figure would raise first-view counts. Bars still carry no figure; their width is relative to the biggest bill while the spoken words say the share of the month. Acceptable, no longer looks like a progress bar. |
| a1-P7 | closed | big-jump case reads "+$267,100 since 10/1/2026" with no percent. |
| a1-P8 | closed | status "3, last 11/1/2026". |
| a1-P9 | open, sev 1 | tile taller than its neighbour; left on purpose. |
| a1-G1 | open, sev 1 | bare px (8, 200) in spark.js inline styles are drawing geometry, not text. |
| a1-G2 | closed | by P2. |
| a1-G3 | noted | netWorthPage digests re-baselined for three fixtures; figure digests unchanged. Lead should know. |
| a1-G4 | closed | intended; row is a more.js part, stays open after Remove. |

No new problems of severity 2 or more found. Note: reloading a sandbox page empties the pretend plan (same in the old app, not a regression).
