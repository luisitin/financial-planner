# p11 findings

## p11-import-account-guess (sev 4, few, S)
Import (and Check a statement, Read a statement) preselect the first account and list accounts that cannot have a bank file
- Evidence: Import with a file chosen shows 'Which account is this file from?' already set to 'Chase checking', with Ana's 401(k), Bo's Roth IRA, Brokerage, Mortgage and Car loan in the same list. A card file imported with one tap lands on checking and every amount is attributed to the wrong account. Same list on ledger edit and Check a statement ('Ally savings (0 transactions)', "Ana's 401(k) (0 transactions)"). Screens: $SP/uxr/r1/p11/shots/imp-1.png, $SP/uxr/r1/p11/shots/data-transactions-reconcile.png
- Fix: List only checking, savings and card accounts. If more than one, start on 'Pick the account...' and keep 'Import 10 transactions' disabled with 'Pick the account first' until chosen. Guess from the file name or header and say it: 'This looks like your Visa card file. Right?' (Change). In Reconcile list only accounts that have transactions.

## p11-categorize-no-undo (sev 4, one, M)
Filing a payee writes a lasting rule, says nothing about it and cannot be undone
- Evidence: After tapping OK the only feedback is 'Kroger Dayton filed under Groceries (2 transactions).' Rules then shows '1 rule' ("kroger" -> Groceries) that nobody was told about; a wrong tap changes future imports too. No Undo, unlike Ledger comments and Rules merges. The notice is at the top of the page while the filed row (lower down) vanishes and the list jumps. Screen: $SP/uxr/r1/p11/shots/cat-2.png
- Fix: Notice: 'Kroger Dayton filed under Groceries (2 transactions). Future ones go there too.' with an Undo (ui.undoable, as ledger/view.js does) that removes the rule and restores the lines. Keep the next row in the same place (scroll anchor) rather than reflowing.

## p11-native-confirm (sev 3, app, M)
Deletes and bulk actions use the browser's own confirm box, and deleting a transaction has no Undo
- Evidence: Ledger 'Delete this transaction', Categorize 'File all 8 suggested' and Rules remove all call ui.confirm = window.confirm (core/ui/dom.js:427): a grey system box with different wording per phone, no app styling, and (in a home-screen app) sometimes suppressed. After a delete the notice offers no Undo. Playwright's auto-dismiss left the row in place on my tap.
- Fix: Replace with an in-page two-step: the button turns into 'Delete? Yes, delete / Keep it' in place, or delete at once and show 'Deleted Green Cart Grocery, $129.12. Undo' (the pattern already used elsewhere). One shared ui.confirm replacement fixes every page.

## p11-categorize-filled-ok (sev 3, one, S)
Categorize shows nine filled buttons at once: one per payee plus 'File all'
- Evidence: With 8 payees the first two screens carry 'File all 8 suggested' and eight blue 'OK' buttons (census: 9 filled). The one filled button per screen rule is broken exactly where the eye needs to find the main action, and 'OK' does not say what it does. Screens: $SP/uxr/r1/p11/shots/data-transactions-categorize.png, $SP/uxr/r1/p11/shots/cat-2.png
- Fix: Row button outlined and worded 'Use' (or 'Save'); only 'File all N suggested' stays filled. Better: show the suggestion as a tappable chip row (suggested one first, 2 likely others, 'More...') instead of a 31-option select plus OK.

## p11-path-next-wrong (sev 4, many, M)
The way on at the end of every page is the generic 'Continue your plan: step 2 of 8', not the next part of what the person is doing
- Evidence: Seen on Import, Ledger, Categorize, Categories, Rules, Transfers, Duplicates, Reconcile, Statements, Notes, Reader, Assistant, Critic, Categorizer: the same row 'Continue your plan: step 2 of 8 >' (and 'Set up my plan >' on an empty plan). After Import -> Categorize -> Rules -> Transfers -> Duplicates -> Check a statement there is no neighbour link; a person on 'Ask the plan' or Rules is told they are on step 2. It names no destination.
- Fix: Keep the one quiet row (decision stands) but name the place and make the group a chain: Import 'Next: sort the 12 waiting (Categorize) >', Categorize (all done) 'Next: see where the money goes >', Rules 'Next: Transfers >', Transfers 'Next: Duplicates >', Duplicates 'Next: Check a statement >'. For helper pages use 'More on this': Ask the plan -> Plan health, Critic -> Needs attention. Put a 'next' id in module.js and let the shell build the row.

## p11-file-word (sev 3, few, S)
'File' as a verb for choosing a category is ambiguous, and Categorize is the only verb-named page in its group
- Evidence: '12 to file', 'File them in a few taps', 'File all 8 suggested', '120 of 132 filed so far', 'Not filed yet (8)'. A layperson reads 'file' as submit or archive. Siblings are nouns (Import, Ledger, Categories, Rules).
- Fix: '12 need a category', 'Give them a category in a few taps', 'Use all 8 suggestions', '120 of 132 have a category'. Rename the page 'Sort transactions' in the menu and top bar.

## p11-two-sorters (sev 3, few, M)
Two pages do the same job, and the AI one has two filled buttons and mixed counts
- Evidence: ai/categorizer ('Categorizer' in the bar, 'Sort many transactions at once' on the page) repeats Categorize's job. Its first view has 'Not filed yet (8)' as a filled pill beside 'Recheck everything (10)', then 'Ask the AI about 8 payees' filled: two filled. Counts mix units: (8) payees, '12 transactions have no category yet, from 8 payees', (10). Screen: $SP/uxr/r1/p11/shots/data-ai-categorizer.png
- Fix: Make it one row on Categorize ('Let the AI suggest the rest'), shown only when the helper answers; the suggestions land as the pre-filled chips on Categorize. If the page stays: toggle chips outlined with a tick when on, one filled 'Ask the AI about 8 payees', and 'Recheck everything (132 transactions)'.

## p11-reconcile-form (sev 3, one, S)
Check a statement opens as a full eight-box form with the overdrawn question twice and redundant help
- Evidence: First view: intro of 45 words, Account, two dates, two balances, and two unticked boxes each reading 'This balance was below zero (overdrawn)' with the label above a lone checkbox (misaligned from every other form), plus help 'often called "Ending balance"' under a box already labelled Ending balance. Screen: $SP/uxr/r1/p11/shots/data-transactions-reconcile.png
- Fix: Intro one sentence: 'Type four things from your statement and I will check them against your transactions.' Allow a minus sign in the balance and fold the overdrawn tick inside 'More options'; delete the self-echo help line; put the checkbox inline left of its label. Result line first: 'Matches' or 'Off by $X'.

## p11-statements-nohelper (sev 3, one, S)
Read a statement shows two warnings and a full form on a phone that cannot use it, and overflows at 320 px
- Evidence: Hero pill 'AI unreachable: only PDFs with real text can be read', amber box 'This page needs your computer: the pill at the top should say Saved on your computer...', then steps 1 to 3 anyway (empty plan: 'Add the account the statement belongs to first: Net worth', link measured 70x19 px). At 320 px width scrollWidth is 353 (horizontal scroll); the only page of mine that overflows.
- Fix: No computer: one amber notice 'This needs your computer. Use a bank file instead' with a filled 'Import a bank file' and nothing else. Fix the 320 px overflow (the select or file row); make the add-account link a 44 px outlined button.

## p11-titles-mismatch (sev 2, few, S)
Top-bar names, on-page titles and near-identical page names disagree
- Evidence: Bar vs page: Ledger / 'Your transactions'; Import / 'Import a bank file'; Categorizer / 'Sort many transactions at once'; Statement reader / 'Read a statement'; Glossary / 'Money words, in plain English'; Duplicates / 'No duplicates'; Check a statement / 'Your statement'. Three 'read' pages (Read a statement, Read a document, 'Read my note') and two 'statement' pages (Check a statement vs Read a statement) are easy to confuse.
- Fix: One name per page, used in menu, bar and h1. Suggested: 'Import a bank file', 'Your transactions', 'Sort transactions', 'Statement from a PDF or photo', 'Check a statement against my records', 'Money words', 'Check for double entries'. Distinguish the two statement pages in the first words of their purpose lines.

## p11-ledger-tiles (sev 3, one, S)
Ledger's first screen is three tiles of half-sentences, and the uncategorized count is told three times
- Evidence: Tiles: '$27,426 Money in all time', '$13,948 Money out transfers between your accounts not counted' (unequal tile heights, the note wraps to 3 lines), '$13,478 Kept 132 transactions, 12 uncategorized'; then 'Showing all months . all accounts . all categories'; then an info box '12 transactions have no category yet. File them in a few taps'; plus 'Uncategorized (12)' in the filter. 'all time' for six months of lines. Screen: $SP/uxr/r1/p11/shots/data-transactions-ledger.png
- Fix: One sentence answer: 'Since May you took in $27,426, spent $13,948 and kept $13,478.' Footnote under the tiles: 'Moves between your own accounts are left out.' Drop the 12 from the tile; keep the one info box as the only mention. Date range replaces 'all time'.

## p11-cents-mixed (sev 2, few, S)
Cents appear and disappear within one section
- Evidence: Ledger tiles '$27,426', rows '-$129.12'; Transfers '$338.00 from Chase checking to Visa card'; Categorize '-$106 in total'; Categories 'must pay'. Same transaction type shows whole dollars on one page and cents on the next.
- Fix: Rows that are single transactions show cents; totals and headings whole dollars; Transfers headline '$338 from Chase checking to Visa card'.

## p11-transfers-wall (sev 2, one, S)
Transfers lists six identical sentences with a large Unlink button each when there is nothing to do
- Evidence: '$338.00 from Chase checking to Visa card ... out: Card Payment . in: Payment Thank You' repeated six times (about 200 px each) plus six outlined 44 px 'Unlink' buttons. The hero already says '6 transfers linked, 0 likely pairs waiting', which is the answer. Screen: $SP/uxr/r1/p11/shots/data-transactions-transfers.png
- Fix: When 0 pairs wait: 'All 6 card payments are linked. Nothing to do.' and the list folds behind 'See the 6 linked transfers' (summary says 'Chase checking to Visa card'). Unlink becomes a quiet text row inside each item.

## p11-import-empty-roundtrip (sev 3, few, M)
Empty Import sends the person away with a instruction to remember
- Evidence: 'First, add the account this file comes from' + 'Add the account', then 'After saving it, tap "Now import the bank file" to come back here.' The person must leave, add an account somewhere, then find a button. Same on Ledger ('Add your checking account or card') and Reader. Screen: $SP/uxr/r1/p11/shots/emp-transactions-import.png
- Fix: Ask for the account inline on Import: two boxes (name, what kind: checking, savings, card) and 'Add and choose my file'. No round trip.

## p11-import-after-file (sev 2, one, S)
After a file is chosen, Import still shows the how-to text above the real step
- Evidence: With chase-checking.csv chosen the hero keeps 'If your bank offers "Quicken" ... Files from older Quicken (.qif), European banks (.xml), YNAB, Monarch or Mint work too' (44 words) and the privacy line before 'Check and import'; the fold reads 'Columns worked out for you. Change them' (wraps two lines, looks like a sentence). Screen: $SP/uxr/r1/p11/shots/imp-1.png
- Fix: Once a file is chosen, shrink the hero to 'chase-checking.csv - Choose another file' and put 'Check and import' first. Fold label 'Columns' with status 'worked out for you'.

## p11-assistant-down (sev 3, few, S)
Ask the plan opens on an error and its filled button leads away; 'Ollama' is developer wording
- Evidence: With no helper the first view is an amber box 'The AI helper on your computer is not answering right now. On your computer, open Ollama and leave it running, then try again.' Filled button 'See your plan's own answers', outlined 'Try again', fold 'Show details'. No box to type in. Screen: $SP/uxr/r1/p11/shots/fam-ai-assistant.png
- Fix: Say it once: 'Your AI helper is switched off.' (one line), filled 'Try again', outlined 'See your plan's own answers', and the 'open Ollama and leave it running' step inside 'How to switch it on'. Same treatment on Critic, Explain, Categorizer.

## p11-glossary-first-view (sev 3, one, S)
Glossary spends its first one and a half screens on two chip clusters before any word
- Evidence: Search box, 'Words for your plan' (10 chips wrapping to 5 lines), 'Browse by topic' (7 chips on 3 lines), then 222 rows: page height 11,775 px with no way back up and no Next. Screen: $SP/uxr/r1/p11/shots/fam-ai-glossary.png
- Fix: Search, then 'Words for your plan' limited to 5 chips with 'More' ; fold 'Browse by topic' as one quiet row; add a 'Back to top' link after each letter block and a 'More on this' row at the foot.

## p11-notes-hero (sev 2, one, S)
Voice notes opens with its longest hero, in a different style, and the button name is jargon
- Evidence: 62 words with four quoted examples in straight quotes, plain white card instead of the tinted hero siblings use, title 'Voice notes' though typing is the default, primary button 'Read my note'. Screen: $SP/uxr/r1/p11/shots/fam-ai-notes.png
- Fix: Hero: 'Tell the plan what happened.' The four examples become tappable chips that fill the box ('I spent 42 dollars at Corner Market yesterday'). Buttons 'Check my note' (filled) and 'Speak instead'. Use the standard hero.

## p11-rules-empty (sev 2, one, S)
With no rules, Rules shows an empty add form and the explanation, not the rule the app is about to write for you
- Evidence: Hero 53 words; '0 rules. 12 transactions still uncategorized.'; then 'Add a rule' form with 'e.g. netflix' and a 31-item category list. The text itself says people rarely type rules. Screen: $SP/uxr/r1/p11/shots/data-transactions-rules.png
- Fix: Owner chose forms open while a list is empty (2026-09-15): if kept, shorten the hero to 'Rules sort future imports for you. They appear here as you sort payees.' and make the filled action 'Sort the 12 waiting' (link to Categorize) with the form as the outlined '+ Add a rule' fold.

## p11-categories-long (sev 2, one, S)
Categories is a 1,650 px list of 27 rows, each with 'Edit >', for a page most people never need
- Evidence: Six spending rows, '13 more categories', six income rows, '3 more categories', a card named 'Transfer between my accounts' holding one row of the same name ('12 transactions, $0' once data exists). Screen: $SP/uxr/r1/p11/shots/fam-transactions-categories.png
- Fix: Open on 'The usual 27 categories are set up. Most people change nothing.' with two quiet rows 'Spending (19)' and 'Income (8)' and the filled '+ Add a category'; list inside the folds.

## p11-explain-picker (sev 2, one, S)
Explain a page asks for one choice from a flat list of over 100 pages
- Evidence: 'Which page?' select runs from Dashboard to Required withdrawals; 'Emergency fund' appears twice and bar names differ from page names. A person starting from a page must hunt for it.
- Fix: Preselect the page the person came from ('Explain Net worth' button as now), add a search or group the list by menu section, and disambiguate duplicates ('Emergency fund (money now)').

## p11-duplicates-dead-end (sev 2, one, S)
Duplicates is a page whose whole content is 'No duplicates'
- Evidence: The h1 states the answer as the title ('No duplicates'), the empty body says 'Nothing on file yet. Import a bank file first.' with no button; with data it is one sentence and nothing to do.
- Fix: Title 'Double entries'; empty body gets one outlined 'Import a bank file'; with a clean result show 'Checked 132 transactions: no double entries.' and fold the page into a line on Import after each import.

## Scores
- transactions/import: 3 Clean one-button first view, but silently picks the account and the empty plan sends you away and back.
- transactions/ledger: 3 Real data reads well but the tiles are half-sentences and the same uncategorized count is told three times.
- transactions/categorize: 3 Progress bar and File all are good; nine filled buttons, 'file' wording and no Undo on a rule-writing tap.
- transactions/categories: 3 Fine and calm, but a long list for a rarely used page.
- transactions/rules: 3 Plain, but opens on an empty form when the real work is on Categorize.
- transactions/transfers: 3 Hero answer is right; six repeated sentences and Unlink buttons bury it.
- transactions/duplicates: 3 Honest but a dead end with the answer used as the title.
- transactions/reconcile: 2 A full form with a duplicated overdrawn question and misaligned checkboxes; result line not first.
- transactions/statements: 2 Two warnings plus a form that cannot work on a phone alone; overflows sideways at 320 px.
- ai/glossary: 3 Search box is lovely; two chip clusters and an 11,000 px list with no way back up.
- ai/notes: 3 Useful idea, heaviest hero in the group and jargon button.
- ai/reader: 4 Short, one button, text stays private; names a document type picker clearly.
- ai/assistant: 2 Opens on an error with the filled button leading away, and 'Ollama'.
- ai/explain: 3 Good empty state ('Nothing to explain yet'); flat 100-item picker.
- ai/critic: 4 One sentence, one filled button, a quiet 'What the AI will read' fold.
- ai/categorizer: 2 Duplicate of Categorize with two filled buttons and counts in two units.
