# d2 fix (claude-b, 2026-11-29): the critics' findings on "Debts in one place"

Worktree d2/wt, on c4e226f. Reproduced with the critic's own walk (crit-person/w5.mjs: P1 and P9 exactly as reported) and
read in code for the rest; checked after in the browser with tools/fixwalk.mjs (shots in d2/fixshots/).

| id | outcome | what now |
|----|---------|----------|
| d2-P1 (5) | fixed | "Save plan" reads the "Type my own" box at the tap; when leaving the box already saved it, the old button writes nothing over it; a box it cannot read is refused with the box's own words. Browser: typed 60 + tap -> extra 60, green "Saved: $60 more a month ..." (fixshots/P1-oneCard-60-save.png). Test: ud-d2 "d2-P1". |
| d2-P2 (4) | fixed | Under the plain case a normal line before the chips: "Each of these also keeps the Car loan's payment going onto the Mortgage, as above."; the green line names both parts and the saving against today: "Saved: $50 more a month and the Car loan's $450 kept going. Debt-free by July 2038, $13,988 less interest than now." (j2 pair). |
| d2-P3 (4) | fixed | When the whole loan costs more, the both-sides sentence is the hero headline, the verdict the line under it, and the same sentence amber first in "What this offer does" (in view after Compare: fixshots/P3-refi-after-compare.png). |
| d2-P4 (3) | fixed | Undo that leaves no plan: "Undone: back to what you pay now. Car loan gone by October 2029. Mortgage gone by May 2041." |
| d2-P5 (3) | fixed | "Save plan" only until a plan is saved; red box refused (plan unchanged, box keeps "abc", red line "Type an amount in numbers, like 4,500.": fixshots/P5b-red.png). |
| d2-P6 (3) | fixed | "None" always in the row, lit at $0 (and under the plain case); "Yours: $N" only for a typed amount. |
| d2-P7 (3) | fixed | Debts (second date, "all by", bars) and Mortgage ("On your payoff plan ...") use the plan's dates only once a plan is saved. |
| d2-P8 (3) | fixed | "What you owe" is required (no guess): an untouched "Add it" adds nothing and says "Type what you owe today, like 2,400."; quiet "I owe nothing" on the empty page (writes nothing; Get started's "I don't owe anything" reads the same), "+ Add a debt" after it. |
| d2-P9 (3) | fixed | A kind tap changes the form in place (same boxes, credit limit hidden for a loan): no "not put back" notice; gray payment from the typed $9,000 ($300, the figure saved). |
| d2-P10 (3) | fixed | Open form and kind kept per tab for an hour (sessionStorage, try/catch): reload -> form open, Car loan, 8,000 kept (browser). |
| d2-P11 (3) | fixed | Item 10 built: plain words (VANTAGE_PLAIN), "Not sure" = what both kinds call it, Change it / Remove with Undo, ticks on one row with each company's site, no "bureau"/"subprime"; More on this before a score (one row). New commit. |
| d2-P12 (2) | fixed | Rows numbered 1, 2, 3; no calendar picture. |
| d2-P13 (2) | fixed | One debt: status "the sums", no orders block, no order named in the green line. |
| d2-P14 (2) | fixed | Credit cards and Debts: "Open my payoff plan" and "+ Add another ..." in one ui.row (wrap with the row's gap at 320 px). |
| d2-P15 (2) | fixed | Amounts hidden: "+50 dollars: Jul 2030, saves $•••". |
| d2-P16 (2) | fixed, one part left | Move card "Pay them off sooner without paying more than today"; ratios: worst verdict leads in its row's words, lede says the debt payments in full; fold status "what each one means" ("what each figure means" is over the 20-character status limit); no-debts sentence as suggested. Left: the button stays "Save plan" (the guide's ask, journeys.js, not my file, says "tap Save plan"); for the lead: rename both together to "Plan it this way" if wanted. |
| d2-P17 (2) | fixed | Gray "Our guess" line only while its box is empty; help as full sentences; Car loan's own rate words ("the average bank rate on a two-year loan, often higher than a car loan's: type yours if you know it"). The form's length at 320 px: one box fewer on the first screen of the form is not possible without dropping a question the answer needs; with the owed box no longer guessed the payment line is shorter. |
| d2-P18 (2) | fixed | 0% status "example: 15 months"; pills "29% interest" (rate as typed); card folds: status on none (adding one on each raised the first view over its known counts). The 320 px Largest title still wraps to three lines (shorter status gives it more room; base.css is shared). |
| d2-P19 (2) | fixed | Payoff empty: two short sentences, button to the short form with back=debt/payoff (or the first debt missing its rate). |
| d2-P20 (1) | fixed | The lone biweekly tile's card is titled "Another way". |
| d2-G1 (3) | fixed | = d2-P11. |
| d2-G2 (2) | left, by design | Under the plain case the chips keep month only: a saving there would mix the extra with the roll-over (the very confusion of d2-P2) and the first view would go to 10 figures (budget 8); the green line says the saving at the tap. Chips with a saved plan show month and saving. |
| d2-G3 (2) | fixed | One debt: "1 debt at 3.75%"; several: "average rate" to one decimal (a weighted average, not a typed figure). |
| d2-G4 (2) | fixed | = d2-P5. |
| d2-G5 (1) | not real | The path's step count depends on the household's steps (the family has more: home, children): same step, different totals by design; not this track's file. |

Also changed on purpose (pinned words): payoff module.test (numbers for 📅; no filled button once saved; gap #29 start stamped by a chip),
liabilities module.test (family "When each debt ends" unsaved vs saved), credit-cards module.test ("29% interest"), refinance
module.test (headline is the both-sides sentence), ratios module.test (worst verdict leads; status; no-debts words),
credit-score module.test ("Not sure" now gives words; plain VantageScore words; ticks row; More on this before a score),
tests/pages-followup-b.test.mjs line 129 (item 9's lede sits between the instruction and the "not one of the cards" line: it
failed since 56f35ac). tests/first-view.known.json: debt/credit-cards figs 36 -> 35 (down only).

For the lead (not my files): journeys.js "Save plan" asks unchanged; the builder's earlier notes stand (guide "add" step, Consolidation's 0% default).

Checks: node --test over 40 files (every changed module, importers, first-view shards, more, modules, wording*, static-host,
ud-d2-debts, ud-d2-invariance): 935 tests, 923 pass, 0 fail, 12 todo (claude-a's lane). npm run -s check: OK.
leak-guard --worktree: OK. Browser (390, 320 dark, 320 Largest, amounts hidden): no sideways scroll, no page errors, no small targets.

Final commits (oldest first): aaa2343 8fdade8 8ae9b02 1023fb0 f0bb0e3 9a756ef 5e97844 9055c33 ddc04c5
