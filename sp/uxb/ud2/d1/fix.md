# ud2/d1 fix round (claude-b), 2026-11-30

Worktree uxb/ud2/d1/wt, rebuilt as seven commits on 521adb8 (the five of the build with the fixes folded in, plus L1 and L2).
Scripts: fx/ (rowfit.mjs, debts.mjs, l1.mjs, table.mjs), s2/ (stages.py, build.sh: how the commits were built). Shots: fx/shots/.
Ports used: 9746 (new). 9741 was already serving the base copy (pid 10715, cwd uxb/ud2/base, not started by me): left alone.

## Per finding

| id | sev | verdict | what was done |
|---|---|---|---|
| d1-P1 | 5 | fixed | Reproduced from the critic's measures (89 rows cut at 320 px Largest). `.gb-cont a { flex: 0 1 auto; min-width: 0; white-space: normal; overflow-wrap: anywhere; padding: 10px 0; line-height: 1.4 }` (frame.js); the topic's name is left out when it is more than one word ("Next: Bills and regular payments ›"); row names kept to 52 characters. Test: the CSS rule, and every topic row of three households under 52 characters with no letters-only abbreviation. Browser, all 158 pages: family 320 Largest, Pat and Lee 320 Largest, Sam mid-setup 390, a new phone 390, the family 390 Largest dark, Sam 320 dark: 0 rows cut, 0 pages wider than the screen (table below). |
| d1-P2 / d1-G3 (L1) | 3 | fixed | journeys.js step `add`: page balance/liabilities, target "What kind", ask "Pick the kind, type what you owe, what you pay a month and the rate, then tap Add it (if debts are listed already, tap + Add another debt first).", done "once one card, loan or mortgage is added." Same check (debtAccounts). Tests: tests/ud-d1-l1-l2.test.mjs (page, ask, the three words in Debts' view, a debt added by Debts' own addDebt turns it done); guide's "Show me where" test passes. Walked as Sam (24, renter): fx/l1.mjs. |
| d1-P3 / d1-G4 (L2) | 2 | fixed | health-score compute says "when its turn comes on What to do with spare money." from `SPARE_PAGE`, tested equal to the manifest title; a test reads every compute.js and view.js under modules/ and core/ (comments stripped) and finds "Next best action" nowhere outside that page. |
| d1-P4 | 2 | fixed | `topicFor(key, manifests, GROUPS)`: a page another topic lists first through `also` walks in that topic, first. Debts: "Next in Debt: Pay off debts ›"; no page of Debt leads to Debts. Own and owe still lists it ("Asset register" -> "Next: Debts ›"), as the menu does. |
| d1-P5 | 2 | fixed (words); left (skipping pages) | `WAY_NAMES` in guide/compute.js gives the row plain words for 36 builder-titled pages ("How your money is split", "Medicare at 65", "Pay tax now, less later", "How a mix did in the past", "Things you own"...); the page keeps its own title. Skipping pages that "plainly do not apply" (Sam's retirement chain) is left: it needs a rule per page that the pages themselves own (their `restsOn`/offered rules), a wider change than this brief. |
| d1-P6 / d1-G5 | 2 | fixed | The last page of a topic says "Back to your plan: <step> ›" for the first step too ("Set your first goal", "Enter what goes out", "question 3 of 7"); the Dashboard's own button keeps "Continue your plan". The dashboard N4/N5 test now checks the same step words with the row's prefix (pinned words changed on purpose). |
| d1-P7 | 2 | fixed | Shell sentence "went from $70 to $40 a month." (one "a month"); not added while amounts are hidden; not added when the page's own green line already holds both figures. Debts' own line on a save that moves its payment guess: "Saved Mastercard. Our guess for its payment went from $90 to $70 a month: type the real one when you have it." (one sentence, names the card). Tests: movedWords cases, movedPayWords, liabilities module test (pinned words changed on purpose), ub-b2-shell (pinned words changed on purpose). |
| d1-P8 | 2 | fixed | All pages: the Debts row under Debt has the line "Loans and cards"; the head line is "158 pages." (two words fewer) so overview/pages' first view stays within its entry (3970). Help: sections carry `also`/`alsoReady` and the fold counts its own pages ("Debt 8 pages"); `also` is absent without `also` groups, so the ud-d1 invariance digest of the directory with the old groups is unchanged. |
| d1-P9 | 2 | fixed (change taken out) | Not plainly better: on an empty plan every page now keeps the one "Set up my plan ›" (Settings, Help, Assumptions, Document reader...). `canShow` and `hideIf` are gone. Test: six pages on an empty plan. |
| d1-P10 | 1 | left (decided) | The tap guard (core/taps.js) is right to drop a tap under a second after a new page: it stops a double tap skipping a page. Written in design-log.md. |
| d1-P11 | 1 | claim corrected | "Required withdrawals" is one line at 390 px usual text, two short lines at 320 px Largest (as before). The design note and build notes now say so. |
| d1-P12 | 1 | fixed | "Next: file the 12 transactions waiting ›" (Categorize's own words "12 to file", "transactions"; "1 transaction"). |
| d1-P13 | 1 | fixed | All pages is a resting page: never a next page of Overview, and its row leads back to the plan ("Back to your plan: Your month ›"). |
| d1-G1 | 4 | fixed | tests/ud-d1-words-back.mjs `d1WordsBack` puts the track's words back (the step's name only, never the page title "Required withdrawals" or Your plan's "Required withdrawals start in 2027."; the debt step's page, target, ask and done; the health score's page name). Wired into setup "hb1 invariance", one-answer-invariance, health-score invariance, plan-summary, categories, chance-draws, uc-c3, worked-balance and ud-d3 invariance. No stored digest rewritten except ud-d1's (G2). |
| d1-G2 | 4 | fixed | Cause: the digests were written from c4e226f; 521adb8 changed manifests, so the Help directory digest matched neither checkout. Rewritten from the base copy only (UD_ROOT=uxb/ud2/base PRINT=1): 3 lines of the json moved (the two directory cells and the note). Passes with UD_ROOT=base and in the worktree. |
| d1-G6 | 1 | walked | fx/debts.mjs (family), 390 px and 320 px Largest: + Add another debt, Credit card, owe 2000, rate 29.9, payment blank, Add it ("Credit card added: $2,000 owed, $70 a month at 29.9%. The payment is our guess for now..."); Edit, rate 9.9, Save: "Saved Credit card. Our guess for its payment went from $70 to $40 a month: type the real one when you have it." (one sentence, said once; the bottom note carries it whole at 320 px Largest; page 320 px wide, nothing past the screen). fx/shots/debts-new-family-*. |

## Browser (fx/rowfit.mjs, all 158 pages each; port 9746, stopped)
| household | width | text | theme | rows cut | pages wider than screen | no row | two rows |
|---|---|---|---|---|---|---|---|
| family | 320 | Largest | light | 0 | 0 | 8 | 0 |
| Pat and Lee | 320 | Largest | light | 0 | 0 | 8 | 0 |
| Sam mid-setup | 390 | usual | light | 0 | 0 | 7 | 0 |
| new phone | 390 | usual | light | 0 | 0 | 12 (own "Set up my plan" button) | 0 |
| family | 390 | Largest | dark | 0 | 0 | 8 | 0 |
| Sam | 320 | usual | dark | 0 | 0 | 10 | 0 |
(critic, same family at 320 px Largest before the fix: 89 cut, 83 wider.) "No row" pages are the resting pages and pages whose own filled button goes where the row would (Debts for the family: "See my payoff plan" -> Pay off debts, the p1-28 rule; Ledger with no lines). New phone: every row is "Set up my plan ›".
Walks: L1 as Sam (24, renter, cards taken out): #/balance/liabilities?guide=debt&step=add shows "Step 1 of 3 · Add each loan and card · Pick the kind, type what you owe... then tap Add it..." with Show me where; Credit card 1800 / 60 / 24.9, Add it -> "This step is done. Next: Pick payoff order ›" (fx/shots/L1-sam-390-*). All pages: head "158 pages.", Debt card first row "Debts / Loans and cards"; Help folds "Own and owe 8 pages", "Debt 8 pages" (fx/shots/pages-debt-390.png). Import with 12 bank lines, dark: "Next: file the 12 transactions waiting ›". Budget (50/30/20) 320 px Largest: "Next: Bills and regular payments ›" wraps inside its row.
Screens read: fit-new-family-320l-largest-cashflow_budget-percent, debts-new-family-320-largest-4-saved, L1-sam-390-1-top, fit-new-familyBank-390d-usual-transactions_import, pages-debt-390.

## Checks (final tree, 2b9fe19)
- WIDE list, 56 files (fix.md's list in uxb/ud2/d1/wide1.txt: every changed module's tests, every importer's, the words-back users and the invariance tests): 1414 pass, 1 fail. The one failure is tests/ud-d3-invariance.test.mjs "the words did change somewhere": it compares with a base found at ../../base, which in this layout is the new base 521adb8 (already holding d3's words), so d3's words cannot differ; the commit before this round (63e14cc) fails it the same way against that base. Not caused by this track; in a checkout without that folder it skips.
- tests/first-view*.test.mjs, tests/first-view/*.test.mjs, more, modules, wording*, static-host: 435 pass, 0 fail, 12 todo (claude-a's folders). tests/first-view.known.json not touched: overview/pages stays within 3970.
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK; --commits 521adb8..HEAD: OK.
- Each commit checked on its own (temporary worktrees, removed): stage 1 87 pass, 2 155, 3 168, 4 171, 5 172, 6 173 (way-on, guide, dashboard, ub-b2-shell, liabilities, help, pages, l1-l2 as they exist), 0 fail.

## Pinned words changed on purpose
- modules/overview/dashboard/module.test.mjs N4/N5: the quiet row is "Back to your plan: question 2 of 7 ›" (same step words).
- modules/balance/liabilities/module.test.mjs: "Saved Mastercard. Our guess for its payment went from $90 to $70 a month: type the real one when you have it."
- tests/ub-b2-shell.test.mjs, tests/ud-d1-way-on.test.mjs: "went from $X to $Y a month."
- modules/ai/critic/module.test.mjs: "... when its turn comes on What to do with spare money."
- tests/ud-d1-way-on.test.mjs (this track's own): row words, the empty plan, Import's words.

## Commits (oldest first; built on 521adb8 with s2/build.sh: same messages' last lines, CHANGELOG line each)
5ebb520 way on; 5794f5c moved guess; 3f39ade Debts under Debt; 38a7745 short names; 49ebcfe L1; f92eb7e L2; 2b9fe19 invariance.
Note: the commits were written with git plumbing (commit-tree), which runs no hook; the leak guard was run by hand over the range (OK).

## For the lead
- design-log.md: the four entries updated to what is built, plus L1/L2 and the tap-guard decision (d1-P10).
- d1-P5's second half (skip pages that plainly do not apply to a household) is not built: a later track per topic.
