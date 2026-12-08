# Check a statement  (`transactions/reconcile`)

**Status:** usable (phase 3; built by claude-b from codex's idle lane)
**Purpose:** Compares a statement's ending balance with your ledger and helps you find what explains any gap.

## Inputs
Plan sections read (`needs`): `accounts`, `transactions`, `reconciliations`. Writes (`writes`): `reconciliations`
(a record when a statement matches; removing one leaves the transactions alone).
`reconcile(plan, { accountId, from, to, startBalance, endBalance })`: the statement's first and last day and its
starting and ending balance, as printed. What is typed is kept in the page (module state) until it is saved; checking
changes nothing.

## Outputs
`reconcile(...)` -> `{ ready, why ("account"|"dates"|"balances"), account, liability, startBalance, endBalance (as
read), minus (a debt's balances typed with a minus sign, read as what is owed), lines (the account's transactions
from the first to the last day, by date, each with `running`, the balance after it, and `dayEnd`, true on the last
line of its day), statementChange, ledgerChange, gap, fix, matches, newest (the account's latest transaction date, or
null), overlaps (this account's saved checks sharing a day with the statement, each with `same` when it has the same
dates), hints: [{ kind, text, ids, amount }] }`.
`compute(plan)` -> `{ accounts: [{ id, name, type, label, liability, lines, last }], records (latest last day first,
with the account's name and `liability`), ready (an account with transactions) }`.
Also exported: `recordOf(result, input, { id, today })`, `saveRecord(list, record)`, `nextStart(plan, accountId)`,
`digitSwaps(cents)`, `NEAR_DAYS`, `MAX_HINTS`, `suggestPeriod(plan, accountId, today)` (below).

## Formulas
All in cents, so sums do not drift.
- **The statement's change** = ending balance − starting balance.
- **A debt typed with a minus sign**: for a credit card or a loan, when both balances are typed at or below 0 (one
  below), they are read as what is owed (`Math.abs`, as Net worth's `countedBalance` reads a debt), unless the
  numbers as typed already agree with the transactions (a card in credit at both ends). A credit at one end only is
  read as typed.
- **The ledger's change** = Σ amounts of the account's transactions dated from the first day to the last, both days
  in. For a debt (a credit card, a loan: `isLiability` in `balance/net-worth`) the balance is what you owe, which moves
  the other way: change = −Σ amounts (spending, stored as money out, raises what you owe).
- **Gap** = statement change − ledger change; it matches when the gap is 0 to the cent. **The line that would close
  it** (`fix`, signed as the ledger stores amounts, money in +) = the gap for an account you own, −gap for a debt.
- **Running balance** = the starting balance, then + each amount in date order (− for a debt); lines of one day keep
  the order they are on file. The order inside a day is not the bank's, so the page shows the balance only at the end
  of each day (`dayEnd`), which does not depend on it.
- **What could explain a gap** (at most 3 of each kind, `MAX_HINTS`; a line named by one kind is not offered again by
  a later one, and only when its hint was shown), in this order:
  1. *Entered twice*: a pair from the Duplicates page's finder (`transactions/duplicates` `findDuplicates`: same
     account, same amount, at most a day apart, the same description) whose copy is dated in the statement and whose
     amount is −`fix`. The finder also sees the day before the first day, for a pending line that posted again.
  2. *Over the edge*: a line on file dated up to 3 days (`NEAR_DAYS`) after the last day, or before the first, whose
     amount is `fix` (the bank counted it in this statement); or a line inside, in the last or first 3 days, whose
     amount is −`fix` (the bank put it on the next or the previous statement). Card and bank posting dates can trail
     the day of the purchase by a few days. Days inside another statement of the account already saved as matching
     are left out: their lines were counted there.
  3. *One line of the difference*: a line inside whose amount is −`fix`: on file but maybe not on the statement
     (still pending, or another account's).
  4. *Under another account*: a line of another account (not a transfer between your own) dated in the statement
     whose amount is `fix`: it may belong to this one. Its account is named.
  5. *The wrong sign*: a line whose amount × −2 is `fix` (money in entered as money out moves the balance by twice
     the amount).
  6. *Two lines* that add up to −`fix` (a line of 0, such as a card check, is no part of a pair).
  7. *Two digits swapped*: swapping two different digits of a number changes it by a multiple of 9, so only a gap
     that divides by 9 (in cents) is looked at. Then a line is named when one of its amounts with two digits the
     other way round (`digitSwaps`: any two digits, never a new leading 0) closes the gap: Kroger typed 86.04 for the
     statement's 86.40. The two balances typed on the page are checked the same way (2130.77 typed for 2103.77).
     A fact of arithmetic, said as a possibility; a gap that merely divides by 9 says nothing.
  8. *The starting balance*: the statement starts the day after the last saved check, and the starting balance typed
     differs from that check's ending balance by exactly the gap.
  9. *A missing line* of the gap (money in or out by the sign of `fix`), always last: import the statement or add it.
  Each hint links to the page that fixes it (Duplicates; the account's Ledger; Import), except *over the edge* (the
  bank's dates) and *the starting balance* (the form above).
- **Saved checks**: when it matches, "Save as checked" saves `{ id, accountId, from, to, startBalance, endBalance,
  lines, at }` in `reconciliations` (an optional plan section, `docs/DATA_MODEL.md`), with the balances as read (a
  debt as what is owed). A saved check of the same account and dates is replaced (`saveRecord`); one that shares only
  some days is kept, and the page says so before saving. The next statement for that account starts the day after the
  latest saved one's last day, at its ending balance (`nextStart`); on a tie for the last day the one saved later
  wins.

## Edge cases
- No account with transactions: a hero pointing to Import.
- The last day before the first, a date not typed, or a balance missing: a notice says what to fix; a one-day
  statement works.
- No transactions in the app for the statement's days and a difference: a notice to bring in the statement first,
  instead of a list of ideas. Transactions that stop before the last day: a line names the newest one.
- After Check the page scrolls to the answer (or to the error), just under the top bar.
- An account switched in the form: it fills in where that account's last saved statement ended (or blank).
- Removing the latest saved check of the account in the form, before anything was checked: the form fills in again
  without it.
- A saved check whose account was removed: shown as "An account no longer in the plan" and can be removed.
- A credit balance on a card (it owes you), or an overdrawn account: type a minus sign, or tick the balance's line under
  "A balance below zero?".

## Tests
`module.test.mjs` (14): a matching checking statement (change, running balance, both days counted, a shorter period);
the balance at each day's end (the order on file, the same end either way); a card (what you owe moving the other way,
the line that would close a gap, the double charge first and named once); a card typed with minus signs (read as owed,
kept as typed when it agrees, a credit at one end, an overdraft); each kind of hint (one line of the gap and a missing
line, entered twice and neither copy offered again, a pending copy from the day before, the wrong sign, two lines, a
line of 0, the missing line last); two digits swapped (the swaps of a number, a line, a card line, a typed balance, and
no hint for gaps that only divide by 9); the edges and their 3 days on both sides; a saved statement's days left out;
another account's line and the starting balance; at most three of a kind and a line the cap left out; the newest
transaction; what it needs; the saved record, the next statement's start, the newest saved on a tie and `compute`;
saving again (replace, keep, overlaps).

## Ideas / not yet
- Tick lines off as they are matched against the statement, and keep the ticks.
- Read the statement's dates and balances from the Statement reader when a PDF was imported.
- With the account's balance and its date, check the end balance without the starting one.
- Keep which transactions a saved check covered (or the ledger's change), so a later edit inside a checked statement
  can be flagged.

## Balances below zero (stress test T8, 2026-11-11)
The two balance boxes keep the phone's number pad (it has no minus key); under each, a tick box asks the rare case in words:
"This balance was below zero (overdrawn)", or for a card "The card owed me money (a credit balance)". Ticked, or a typed
minus, makes the balance negative (the Ledger's `signedAmount`).

## Which accounts (ug/g1, p11-import-account-guess, 2026-11-26)
The Account box lists only the accounts that hold transactions (`bankFileAccounts(plan)` from `../import/compute.js`, which
keeps every account with lines, filtered to those with lines): a statement is checked against the lines on file, so "Ally
savings (0 transactions)" or "Ana's 401(k) (0 transactions)" was a choice that could only end in "no transactions". With
none, the page opens on its plain first step, "Once your bank's transactions are in the app, ..." with "Import a bank file".

## Remove with Undo (usability batch ue, track e1, 2026-11-26)
"Remove" on a saved check removes it at once (no pop-up); the green line says what stays ("Removed the check of Chase checking's statement from Sep 1 to Sep 30. Your transactions are unchanged.") with one Undo (`ui.removeWithUndo`) that stays until the next change.

A removed check's green line stands where its row stood, in "Statements checked" (kept open), and so does the line after its Undo (e1-P6).

## Shorter, the answer first (usability track uo/o4, p11-reconcile-form, 2026-11-26)
- One sentence on top: "Type four things from your statement (its first and last day, its starting and ending balance) and
  this page checks them against your transactions." With one account that holds transactions, no Account box: its name is
  in that sentence ("from your Chase checking statement").
- Below zero: a typed minus sign, or a tick. The two ticks wait under one quiet line, "A balance below zero?", each on its
  own words' row and naming its balance ("The starting balance was below zero (overdrawn)", "The ending balance ...";
  for a card "The card owed me money at the start / at the end (a credit balance)"). The fold opens by itself when a
  checked balance was below zero. A typed minus, a tick, or both: the balance is below zero (`signedAmount`); the sum is
  the same either way (tests/uo-o4-statement-pages.test.mjs).
- No help that repeats its label (the checking account's "often called Ending balance" went; the card's "New balance"
  help stays, as it says something new).
- The answer leads: "It matches: your transactions agree with the statement", or "Off by $58.88: the statement ends
  lower"; the ideas card is called "Where to look".

## Where the account stands, the days filled in, the answer first (usability batch va, track a8, p11-reconcile-form-first, 2026-11-26)
- Nothing on file: "Nothing to check yet", one line ("Once your bank's transactions are in the app, this page checks them against a
  statement and shows what could explain any difference.") and the filled "Import a bank file".
- With lines, the first card's heading is where the account stands, from the page's own figures: "Chase checking was last
  checked up to 9/30/2026, ending at $2,103.77." or "Chase checking has not been checked against a statement yet." Then the
  "Type four things ..." sentence, unchanged. The card title "Your statement" and the "Last statement checked" line went
  (the heading says it); "The first day and starting balance below are filled in from it; make sure they match your new
  statement." stays, only when they were.
- `suggestPeriod(plan, accountId, today)` -> `{ from, to, month ("YYYY-MM") } | null`, pure. With a saved check: from =
  `nextStart`'s first day, to = the last day of the month that day falls in, when that month has ended before `today`
  (else null, and the form keeps `nextStart`'s first day alone). Without one: the latest calendar month that ended before
  `today` in which the account has a line, its first to its last day. The page fills only the date boxes still empty with
  it and says once, under the last day: "Filled in for October; change them to your statement's own dates." (the year
  is added when it is not this year). A card's statement rarely ends on the month's last day, so the words invite a
  change; a wrong cycle shows as a gap, never as a write. A balance is never filled from a guess, only from a saved check.
- After Check the answer card is drawn first (scrolled to as before), then "Where to look", then the form, still open to
  change a number, then the lines. Pressing Check still writes nothing.
- Tests: tests/va-a8-answer-first.test.mjs.
