# Transfers  (`transactions/transfers`)

**Status:** usable (phase 3)
**Purpose:** Link money moved between your own accounts so it is not counted as spending or income.

## Inputs
Plan sections read (`needs`): `transactions`, `accounts`. Writes: `transactions` (`transferId`, category `transfer`).

## Outputs
`compute(plan)` -> `{ pairs[] (suggested: { out, in, gap, score }), linked[] ({ transferId, out, in, n }), count, suggested, total }`.

## Formulas
`findPairs(txs, { days = 4 })`: for every money-out line not yet linked, money-in lines in a *different* account with the same absolute amount (to the cent) within `days`; score = (days - gap) + 3 x (each side whose text says transfer/payment/autopay/zelle/venmo/deposit/to/from...); best score first; each transaction used at most once.
Linking sets the same `transferId` on both and category `transfer`; unlinking removes both and clears the category. The Ledger, Income statement and Spending pages exclude anything `isTransfer`.

## Edge cases
Same-account pairs (a refund) are never suggested. A credit-card payment (checking -> card) is a transfer, and is the usual first suggestion. If a transfer's two halves land in different months they still pair within the day window.

## Tests
`module.test.mjs`: the sample plan's linked and unlinked pairs, the day window, one use per transaction, wording rank.

## Ideas / not yet
- Suggest a transfer when only one side is on file (the other account not imported yet) and mark it "transfer, other side missing".

## Remove with Undo (usability batch ue, track e1, 2026-11-26)
"Link" and "Link all N" happen at once (no pop-up); the green line carries one Undo (ui.undoable) that unlinks them as they were (split parts included): "Not linked, as before."

Unlink (e1-P5) happens at once with the same Undo as Link: "Linked again: $250.00 from Chase checking to Visa card, as before."

## The first card is the answer (usability batch va, track a7, 2026-11-26)
Findings p11-answer-lines, p11-transfers-list, j71. Headline: "Nothing to link yet" (no lines), `N likely transfers to link`,
`N transfers linked, none waiting` or "No transfers found". One lede: "Money moved between your own accounts shows twice; linking
the two sides keeps it out of income and spending." One filled button: "Import a bank file" (no lines), a lone pair's "Link",
`Link all N` above the list for several (each row's "Link" then outlined), or "See where the money went". "Linked transfers"
is unchanged. Tests: tests/va-a7-tx-answers.test.mjs.
