# Categorise  (`transactions/categorize`)

**Status:** usable (phase 3)
**Purpose:** File the transactions that have no category yet, one payee at a time, with suggestions (rules, history, optionally the AI).

## Inputs
Plan sections read (`needs`): `transactions`, `rules`, `categories`. Writes: `transactions` (category, payee), `rules` (one per confirmed payee).

## Outputs
`compute(plan)` -> `{ groups[] ({ key, payee, rawPayee, count, total, ids, first, last, in, suggestion }), uncategorised, total, done, share }`.
`buildPrompt(plan, groups)` -> `{ system, user, max }`; `parseSuggestions(plan, text)` -> `{ [normalised payee]: { category, confidence } }`.

## How suggestions are made
1. A rule that matches the group's first transaction ("a rule matches").
2. Else the category the same normalised payee received before, most frequent wins ("N earlier were filed there").
3. Else, on request, the AI on the PC: the prompt lists category ids with meanings and the raw payee texts only (never amounts, dates or account names). The answer must be JSON; ids not in the category list are dropped. Confidence is shown; nothing is filed until the person picks or presses File / "File all suggested".

Picking a category on a row files every transaction of that payee, renames the payee to its pretty form, and saves a rule (`ruleFor`) so next month's import files itself.

### Guesses from the line itself (2026-11-01, round 2 of the owner's experience list)
A first bank file had nothing to go on: every payee showed "Pick a category...". When no rule and no earlier filing says,
two guesses fill in, each marked `guess: true` and shown as "suggested" with its reason, confirmed with File or the bulk button:
- `transferGuess`: money out to your own savings ("transfer ... sav", "to sav" or "to savings" as a whole word, so "ZELLE TO
  SAVANNAH" is not) when the plan has a savings account, or a card's payment ("crd" or "card" ... "autopay"/"pmt", "payment thank
  you"; never a line that says loan, mortgage or credit union, which are loan payments and count as spending) when it has a credit card: "Transfer between my accounts", so it is not counted as
  spending (the repo's sample file counted $500 moved to savings and a $640 card payment as August spending).
  Since 2026-11-02 also money in on a card account (every line of the group on a card, Ledger `isCardAccount`) with a
  payment's words (payment, pymt, pmt, autopay, epay) and no refund, return, reversal, cash back, reward or interest in it:
  the card's own line for the payment from checking ("AUTOMATIC PAYMENT - THANK"), "it looks like a payment to the card from
  your other accounts". Unfiled, it counted as $8,041 of income once the sample family's Visa file was in.
- `shopGuess`: a short list of well-known shops and billers (`SHOPS`: grocers, fuel and rides, streaming, coffee and fast food,
  phone and internet, power, insurers, pharmacies), matched on whole words of the normalised line ("shell" is not "Shelley"),
  longest name first across the kinds ("uber eats" is eating out before "uber trip" is a ride), and only names that are one kind of
  business ("frontier comm", not "frontier", an airline too; "spectrum internet", not "spectrum", a health system too).
- Payees are grouped by `payeeWords`, so "PAYPAL *NETFLIX" and "PAYPAL *EBAY" are two rows and two rules. The "Filed N
  transactions" confirmation shows on the next render whatever it is, "All filed" included, and only once.
  Shops that sell everything (Target, Amazon, Walmart) are left out on purpose. The list is my own, from common US brands.
The bulk "File all N suggested" confirms in green with the count. The AI button shows only while the AI helper answers.

## Edge cases
No transactions: points to Import. Nothing uncategorised: "All filed". The AI turned off or unreachable: a plain notice, the page keeps working. Duplicate rule (same text, same category): hits are added instead of a second rule.

## Tests
`module.test.mjs`: grouping and ordering, history and rule suggestions, money-in flag, prompt contents (no amounts, no accounts, no transfer), answer parsing and rejection of unknown ids.

## Ideas / not yet
- Show the AI's reason per row; learn from corrections (`ai/categorizer` page for bulk runs with a review table).

## Flagged to look at later (gap #32, 2026-11-14, claude-b)
A transaction can be flagged on the Transactions page (its edit form, under "More details (optional)"). This page lists
the flagged lines in one folded card under its first card, "Flagged to look at later · 2 lines" (`core/ui/more.js`
`part`, kind "item"); with none flagged the card is not drawn and the page is what it was. Each row has the payee, the
amount, the date, category, mark and note, "Open it" (the Transactions page on that month with that line's own form open:
`flaggedHref`, `?edit=<id>`) and "Take the flag off", which writes only `flag`, confirms itself ("The flag is off Corner cafe, 11/3.":
`unflagSaid`) and leaves the card open. Both buttons are outlined. A flag changes no figure.

- `compute(plan).flagged`: ledger `flagged(plan)`, newest first; the key is absent when nothing is flagged.
- A line left out of the totals (ledger `leftOutIn`: to be paid back, the money back, left out of reports) waits for no
  category: it is not in `groups` or `uncategorised` and counts as filed in `done` / `share`.

Tests ("gap #32"): the flag in the inbox, newest first, the rest of the answer unchanged (spec test 3); a left-out line
not waiting; the three sentences and the link; on the page: shut by default, no filled button, the flag taken off and
nothing else written, the card staying open once.

## Remove with Undo (usability batch ue, track e1, 2026-11-26)
Filing a payee (a pick or File) and "File all N suggested" happen at once with an Undo (ui.undoable; p11-categorize-no-undo, p11-native-confirm). The green line stands where the payee's row was and says the rule it wrote: "Filed under Groceries: 2 transactions from Corner Market. Every Corner Market from now on goes there too." Its Undo takes back both the categories and the rule ("Corner Market is back on the list to file, and the rule is gone."). The bulk one: "Filed 8 transactions from 3 payees. From now on, new ones from them go to the same places. Change any on the Transactions page." (`filedWords`, `filedBackWords`, `filedAllWords` in view.js).

After a filing's Undo, "<payee> is back on the list to file, and the rule is gone." stands where the row came back and brings itself into view (e1-P9).

## One filled button, the owner's line, cents (usability batch un, n2, 2026-11-26)
- One filled button on the screen (p11-categorize-filled-ok): "File all N suggested" while any row has a suggestion; each
  suggested row's own button is outlined and says "File" (aria-label "File <payee> under <category>"), in place of a filled
  "OK" per row. With no suggestion, "Ask the AI to suggest" is the filled one (it is shown only when the helper answers); once
  the AI's suggestions are in, "File all N suggested" takes over as the filled button. Nothing to file: "All filed" with the
  filled "See where the money went".
- A filing says the owner's line (design log 2026-09-16, Pass 3 round 3) with its Undo: "Pine Street Diner filed under Gifts
  and giving (3 transactions). Every Pine Street Diner from now on goes there too." (`filedWords`; the words after the first
  sentence and the Undo as before). "File all" keeps its count and Undo (`filedAllWords`).
- A row's grey line (p11-cents-mixed, `groupWords(g, { money, date })` in compute.js): one transaction is a single line, so
  cents and its day ("-$36.32 on 10/4/2026"); two or more a total in whole dollars and their span ("-$106 in total ·
  5/14/2026 to 9/17/2026").

## Sure or a guess, the bulk, pay, every Undo kept, a wrong import taken back (usability job va/a3, 2026-12-08)
Findings p11-categorize-bulk, j7-file-all-count, j7-select-files-at-once, j7-payroll-no-suggestion, j7-import-no-undo,
j7-rule-invisible, j7-next-drift.
- **Sure or a guess.** compute.js marks a suggestion `sure: true` when it comes from a rule ("a rule matches") or from
  earlier filings of the same payee ("2 earlier were filed there"); the shop, move and pay guesses keep `guess: true`, and the
  AI's are guesses too. A sure row's pill reads "suggested: Groceries" (accent); a guess "a guess: Transport" (plain pill,
  `pillWords`). The grey reason under it stays.
- **The bulk.** The one filled button stands in the first card under "N of M filed so far." With one or more sure payees it
  reads "File the 2 sure ones (7 transactions)" and files only those; with none but guesses "File the 3 guesses (5
  transactions)" and files every guess (`bulkWords`). Each guess keeps its own outlined File. Green line: `filedAllSaid`
  ("Filed 7 transactions from 2 payees. ... Change any on the Ledger."); `filedAllWords` (it said "the Transactions page", a
  title no page has) stays exported, unchanged, for any reader. "Ask the AI to suggest" stays in the second card, outlined
  whenever the bulk shows.
- **Pay from a job** (`payGuess(raw, plan, isIn = true)`): a money-in payee whose words (payeeWords, whole words) hold
  "payroll", "salary", "paycheck", "direct dep" / "direct deposit" or "dir dep" gets `{ category: "income-salary", label,
  why: "it looks like pay from a job", guess: true }`, only while the plan's category list (categoriesOf) has income-salary.
  Tried after transferGuess and before shopGuess; money out ("PAYROLL REFUND" -20) never. Rule of thumb only: no source
  beyond the words US banks print on a payroll deposit (ACH "PAYROLL", "DIR DEP").
- **Every filing keeps its Undo while you stay on the page.** apply() and applyAll() use ui.removeWithUndo (name: the payee,
  or "3 payees"; text: filedWords / filedAllSaid; back: filedBackWords). A second filing while the first Undo is unused takes
  it along ("... Undo also puts back Corner Market."); one Undo puts both payees and both rules back. The line stands where
  the row stood.
- **The rule is seen.** A filing that writes a rule carries a quiet "See your rules ›" (#/transactions/rules) on its line.
- **A wrong import taken back.** `say(text, { importId, fileName, added })` (Import passes it; `say(text)` is as before): the
  "Added 10 transactions from chase-checking.csv." line carries an Undo that runs import/compute.js removeImport inside
  ui.undoable on this page, then says `takenBackWords`: "The 10 transactions from chase-checking.csv are out again; you can
  import the file again." The Undo goes with the next change (trade-off e1-G2); Past imports' Remove stays the lasting way.
- **The way back to the check-in.** The page reads ctx.route.query: opened with from=review&review=YYYY-MM, its links ("See
  where the money went", "See your rules ›", "Import a bank file") carry the same two keys.
- The empty page's hero reads "No transactions to file yet" over "Once a bank file is in, this page lists the transactions
  with no category, grouped by payee, so you can file dozens in a few taps."
Tests: tests/va-a3-categorize-sure-undo.test.mjs. Older digests of compute() (rules/module.test.mjs gap #42) take the sure
flag and the pay guess back out first (tests/va-a3-words-back.mjs).
